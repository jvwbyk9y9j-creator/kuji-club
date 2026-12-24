-- Run this entire file in Supabase SQL Editor.
-- For an existing installation, also run: alter table public.kujis add column if not exists blind_mode boolean not null default false;
create extension if not exists pgcrypto;
create table if not exists public.kujis (
 id uuid primary key default gen_random_uuid(), title text not null, description text,
 cover_url text, blind_mode boolean not null default false, active boolean not null default false, created_at timestamptz not null default now()
);
create table if not exists public.kuji_tiers (
 id uuid primary key default gen_random_uuid(), kuji_id uuid not null references public.kujis(id) on delete cascade,
 label text not null, prize_name text not null, prize_description text, prize_image_url text,
 total_count integer not null check(total_count > 0), sort_order integer not null default 0,
 unique(kuji_id,label)
);
create table if not exists public.kuji_draws (
 id uuid primary key default gen_random_uuid(), kuji_id uuid not null references public.kujis(id),
 tier_id uuid not null references public.kuji_tiers(id), user_id uuid references auth.users(id),
 created_at timestamptz not null default now()
);
create index if not exists kuji_draws_kuji_idx on public.kuji_draws(kuji_id);
alter table public.kujis enable row level security;
alter table public.kuji_tiers enable row level security;
alter table public.kuji_draws enable row level security;
-- Only authenticated admins can create/edit kuji configuration. Add admin emails to app_admins below.
create table if not exists public.app_admins(user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.app_admins enable row level security;
create policy "admins read admin list" on public.app_admins for select to authenticated using (user_id=auth.uid());
create policy "public read active kuji" on public.kujis for select using (active=true);
create policy "admin manage kujis" on public.kujis for all to authenticated using (exists(select 1 from public.app_admins a where a.user_id=auth.uid())) with check (exists(select 1 from public.app_admins a where a.user_id=auth.uid()));
create policy "admin manage tiers" on public.kuji_tiers for all to authenticated using (exists(select 1 from public.app_admins a where a.user_id=auth.uid())) with check (exists(select 1 from public.app_admins a where a.user_id=auth.uid()));
-- No direct public access to tier contents or draw rows. Counts and prize reveal are exposed through controlled RPCs.
create or replace view public.kuji_tier_counts as
 select t.id,t.kuji_id,t.label,t.total_count,
 greatest(t.total_count-count(d.id)::integer,0) as remaining_count,t.sort_order
 from public.kuji_tiers t left join public.kuji_draws d on d.tier_id=t.id
 group by t.id;
 grant select on public.kuji_tier_counts to anon, authenticated;
create or replace function public.draw_kuji(p_kuji_id uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare chosen public.kuji_tiers%rowtype; new_draw uuid;
begin
 if not exists(select 1 from public.kujis where id=p_kuji_id and active=true) then raise exception '현재 진행 중인 쿠지가 없습니다.'; end if;
 -- Lock the kuji row so simultaneous requests serialize and cannot oversell a tier.
 perform 1 from public.kujis where id=p_kuji_id for update;
 select t.* into chosen from public.kuji_tiers t
 where t.kuji_id=p_kuji_id and t.total_count>(select count(*) from public.kuji_draws d where d.tier_id=t.id)
 order by random() limit 1;
 if not found then raise exception '쿠지가 모두 소진됐습니다.'; end if;
 insert into public.kuji_draws(kuji_id,tier_id,user_id) values(p_kuji_id,chosen.id,auth.uid()) returning id into new_draw;
 return jsonb_build_object('id',new_draw,'tier_label',chosen.label);
end; $$;
grant execute on function public.draw_kuji(uuid) to anon,authenticated;
create or replace function public.reveal_prize(p_draw_id uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare d public.kuji_draws%rowtype; t public.kuji_tiers%rowtype;
begin
 select * into d from public.kuji_draws where id=p_draw_id;
 if not found then raise exception '추첨 기록을 찾을 수 없습니다.'; end if;
 if d.user_id is not null and d.user_id<>auth.uid() then raise exception '본인의 추첨 결과만 확인할 수 있습니다.'; end if;
 select * into t from public.kuji_tiers where id=d.tier_id;
 return jsonb_build_object('prize_name',t.prize_name,'prize_description',t.prize_description,'prize_image_url',t.prize_image_url);
end; $$;
grant execute on function public.reveal_prize(uuid) to anon,authenticated;
