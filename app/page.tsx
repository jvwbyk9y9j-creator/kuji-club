'use client';
import { useEffect, useState } from 'react';
import { Gift, Sparkles, Ticket, Trophy, RefreshCw, ShieldCheck } from 'lucide-react';
import { supabase } from '@/lib/supabase';

type Kuji = { id:string; title:string; description:string|null; cover_url:string|null; active:boolean; blind_mode?:boolean };
type Tier = { id:string; label:string; total_count:number; remaining_count:number };
type Draw = { id:string; tier_label:string; revealed:boolean; prize_name?:string; prize_image_url?:string|null; prize_description?:string|null };
export default function Home() {
 const [kuji,setKuji]=useState<Kuji|null>(null), [tiers,setTiers]=useState<Tier[]>([]), [draw,setDraw]=useState<Draw|null>(null), [phase,setPhase]=useState<'idle'|'drawing'|'tier'|'revealing'|'prize'>('idle'), [busy,setBusy]=useState(false), [error,setError]=useState(''), [history,setHistory]=useState<Draw[]>([]);
 async function load(){ if(!supabase){setError('Supabase 연결 정보가 없습니다. .env.local 설정을 먼저 완료해 주세요.');return;} const {data:k}=await supabase.from('kujis').select('*').eq('active',true).order('created_at').limit(1).maybeSingle(); if(k){setKuji(k as Kuji); const {data:t}=await supabase.from('kuji_tier_counts').select('*').eq('kuji_id',k.id).order('sort_order');setTiers((t||[]) as Tier[]);} }
 useEffect(()=>{load();},[]);
 async function startDraw(){ if(!supabase||!kuji||busy)return;setBusy(true);setError('');setPhase('drawing');setDraw(null); try { await new Promise(r=>setTimeout(r,1250)); const {data,error:e}=await supabase.rpc('draw_kuji',{p_kuji_id:kuji.id}); if(e)throw e; setDraw(data as Draw);setPhase('tier'); await load(); }catch(e:any){setError(e.message||'추첨 중 오류가 발생했습니다.');setPhase('idle');}finally{setBusy(false);} }
 async function reveal(){if(!supabase||!draw||busy)return;setBusy(true);setPhase('revealing');try{await new Promise(r=>setTimeout(r,2400));const {data,error:e}=await supabase.rpc('reveal_prize',{p_draw_id:draw.id});if(e)throw e;setDraw({...draw,...data,revealed:true});setPhase('prize');setHistory(h=>[{...draw,...data,revealed:true},...h]);await load();}catch(e:any){setError(e.message||'상품 공개에 실패했습니다.');setPhase('tier');}finally{setBusy(false);}}
 return <main className="shell"><header className="top"><a className="brand" href="/">KUJI<span> CLUB</span></a><a className="adminLink" href="/admin"><ShieldCheck size={16}/> 관리자</a></header>
 <section className="hero"><div className="eyebrow"><Sparkles size={14}/> THE LOTTERY EXPERIENCE</div><h1>오늘의 행운을<br/><em>뽑아보세요.</em></h1><p>한 장의 티켓에 담긴 특별한 순간.<br/>등급을 확인하고, 마지막 상품을 공개하세요.</p><div className="heroMark">福</div></section>
 {kuji ? <section className="lottery"><div className="lotteryHead"><div><span className="tag">NOW PLAYING</span><h2>{kuji.title}</h2><p>{kuji.description||'행운의 주인공은 바로 당신일지도 몰라요.'}</p></div><div className="ticketIcon"><Ticket size={30}/></div></div>
 <div className="stock"><div><span>남은 쿠지</span><strong>{tiers.reduce((n,t)=>n+t.remaining_count,0).toLocaleString()}<small> / {tiers.reduce((n,t)=>n+t.total_count,0).toLocaleString()}장</small></strong></div><div className="stockBar"><i style={{width:`${tiers.reduce((n,t)=>n+t.total_count,0)?100*tiers.reduce((n,t)=>n+t.remaining_count,0)/tiers.reduce((n,t)=>n+t.total_count,0):0}%`}}/></div></div>
 <div className="tierGrid">{tiers.map(t=><div className="tier" key={t.id}><b>{t.label}</b><span>{t.remaining_count} <small>/ {t.total_count}</small></span></div>)}</div>
 {phase==='idle'&&<button className="drawBtn" disabled={busy||tiers.every(t=>t.remaining_count===0)} onClick={startDraw}><Gift size={19}/> 쿠지 뽑기 <span>DRAW</span></button>}
 {phase==='drawing'&&<div className="revealBox shaking"><div className="ticketBig">?</div><h3>행운을 확인하는 중...</h3><p>두근두근, 과연 어떤 등급일까요?</p></div>}
 {phase==='tier'&&draw&&<div className="revealBox tierResult"><span className="resultCaption">YOUR LUCKY TIER</span><div className="bigTier">{draw.tier_label}상</div><h3>축하합니다!</h3><p>당첨 등급이 결정됐어요.<br/>이제 상품을 확인해 보세요.</p><button className="revealBtn" onClick={reveal}>두구두구... 상품 확인하기 <Sparkles size={17}/></button></div>}
 {phase==='revealing'&&<div className="revealBox drum"><div className="drumText">두구두구두구...</div><div className="pulse">?</div><p>당신의 상품을 공개합니다</p></div>}
 {phase==='prize'&&draw&&<div className="revealBox prizeResult"><span className="resultCaption">CONGRATULATIONS · {draw.tier_label}상</span>{draw.prize_image_url?<img className={`prizeImage ${kuji?.blind_mode?'blindImage':''}`} src={draw.prize_image_url} alt={draw.prize_name||'당첨 상품'}/>:<div className="prizePlaceholder"><Gift size={48}/></div>}<h3>{draw.prize_name||'당첨 상품'}</h3><p>{draw.prize_description||'행운의 상품에 당첨되셨습니다!'}</p>{kuji?.blind_mode&&<span className="blindNotice">BLIND MODE · 상품 이미지 블라인드 적용</span>}<button className="drawBtn" onClick={()=>setPhase('idle')}>한 장 더 뽑기 <RefreshCw size={17}/></button></div>}
 </section>:<section className="empty"><Ticket size={36}/><h2>준비 중인 쿠지가 없습니다.</h2><p>관리자 페이지에서 쿠지를 등록해 주세요.</p></section>}
 {error&&<div className="error">{error}</div>}
 {history.length>0&&<section className="history"><h3><Trophy size={17}/> 이번 방문의 당첨 기록</h3>{history.map((h,i)=><div key={h.id+i}><b>{h.tier_label}상</b><span>{h.prize_name}</span></div>)}</section>}
 <footer>KUJI CLUB · YOUR MOMENT OF LUCK</footer></main>
}
