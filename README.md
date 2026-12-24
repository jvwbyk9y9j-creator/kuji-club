# KUJI CLUB — 공유형 온라인 쿠지 MVP

Next.js + Supabase 기반의 공유형 쿠지 사이트입니다. 일본 이치방쿠지 느낌의 다크/골드 UI, 등급 선공개 → 상품 후공개, 실시간 잔여 수량 조회, DB 트랜잭션 기반 중복/초과 추첨 방지를 포함합니다.

## 먼저 알아둘 점
- 이 프로젝트는 배포 가능한 **초기 MVP 소스**입니다. 공개 URL을 실제로 만들려면 본인 Supabase/Vercel 프로젝트 연결이 필요합니다.
- 상품 데이터는 테이블 직접 조회로 공개하지 않고 `reveal_prize` RPC를 호출했을 때만 전달합니다. 추첨은 DB 함수에서 쿠지 행을 잠근 뒤 처리하므로 동시 추첨으로 수량이 초과되지 않습니다.
- 익명 사용자의 결과 소유권을 더 강하게 보장하려면 Supabase 익명 로그인 또는 이메일 로그인 기반으로 전환하는 것을 권장합니다. 현재 익명 추첨은 결과 ID를 아는 사용자가 상품 공개 RPC를 호출할 수 있는 간단한 MVP 흐름입니다.
- 이미지 URL은 공개 이미지 주소를 사용합니다. 실제 운영 시 Supabase Storage 버킷을 연결하면 편리합니다.

## 실행 준비
1. Supabase에서 새 프로젝트를 만듭니다.
2. SQL Editor에서 `supabase/schema.sql` 전체를 실행합니다. 기존 DB를 이미 만들었다면 다음 마이그레이션도 실행합니다: `alter table public.kujis add column if not exists blind_mode boolean not null default false;`
3. Authentication → Users에서 관리자 계정을 생성합니다.
4. SQL Editor에서 아래 SQL을 실행해 해당 계정을 관리자로 등록합니다.

```sql
insert into public.app_admins(user_id)
select id from auth.users where email = '관리자이메일';
```

5. 프로젝트 루트에 `.env.local` 파일을 만들고 Supabase Project URL과 anon key를 입력합니다. 값은 Supabase Project Settings → API에서 확인합니다.

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

6. 터미널에서 실행합니다.

```bash
npm install
npm run dev
```

7. `http://localhost:3000/admin`에서 관리자 로그인 후 쿠지를 등록합니다.

## Vercel 배포
1. 이 폴더를 GitHub 저장소에 올립니다.
2. Vercel에서 해당 저장소를 Import합니다.
3. Environment Variables에 `.env.local`의 두 값을 등록합니다.
4. Deploy를 누르면 공유 가능한 HTTPS 주소가 생성됩니다.

## 현재 화면/기능
- `/` 사용자용 쿠지 화면
- `/admin` 관리자 로그인 및 쿠지 생성
- 등급별 상품명/설명/이미지 URL/수량 설정
- 관리자 블라인드 모드: 당첨 상품 이미지를 CSS 블러 처리해 공개
- 추첨 시 등급만 먼저 반환하고, 두 번째 버튼을 눌렀을 때 상품 정보 반환
- 등급별 잔여 수량 및 전체 잔여 수량 표시

## 운영 전 추가 권장사항
- 익명 사용자별 결과 소유권(로그인/익명 세션) 강화
- 추첨 이력 조회용 개인 기록 화면
- 라스트원 상품 및 마지막 티켓 처리
- 관리자 쿠지 수정/종료/초기화 기능
- Supabase Storage 이미지 업로드
- 이용약관/개인정보 처리방침 및 추첨 운영 규칙
