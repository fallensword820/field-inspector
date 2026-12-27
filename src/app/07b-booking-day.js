/* ---------- The booking's day beside the open job, and dragging its time (Jacob 2026-12-23) ----------
   Big screens: the left side of the job screen shows one day with everyone's jobs and time off, and this booking as a yellow block.
   Tap a time or drag the block to move the booking. The arrows only look at another day; nothing moves until a time is tapped there.
   The same block can be dragged in the full calendar behind the Date box's calendar button (S.calPick). Nothing is saved until Save.
   "1 day | 3 days" (Jacob 2026-12-27) is remembered on each device (localStorage ds3); 3 days has its own panel width. The arrows move one day in both.
   S.daySide = {id, day (first day on show), at (the booking's date when day was set), y (scroll)}. */
const ds3=()=>localGet('ds3')==='1',dsClass=()=>ds3()?'bookw d3':'bookw';
const dsDays=day=>Array.from({length:ds3()?3:1},(_,k)=>{const x=parseYmd(day);x.setDate(x.getDate()+k);return ymd(x)});
function daySideOf(j){let D=S.daySide;const at=j.date||'';if(!D||D.id!==j.id)D=S.daySide={id:j.id,day:at||today(),at,y:null};
  /* the booking moved to another day (typed, pasted, picked): show that day */
  else if(D.at!==at){D.at=at;if(at&&!dsDays(D.day).includes(at))D.day=at;D.y=null}return D}
function daySide(j,all){const D=daySideOf(j),day=D.day,days=dsDays(day),three=days.length>1,open=all.filter(x=>x.id!==j.id&&x.status!=='cancelled').sort((a,b)=>(a.start||'').localeCompare(b.start||''));
  const by=new Map(days.map(k=>[k,open.filter(x=>isOff(x)?offDays(x).includes(k):x.date===k)])),md=k=>parseYmd(k).toLocaleDateString([],{month:'short',day:'numeric'});
  const away=j.date&&!days.includes(j.date),live=j.status!=='cancelled';
  const P=live&&!away&&j.date&&j.start?{date:j.date,start:j.start,dur:+j.dur||180}:null;
  return `<aside class="dayside calpick" aria-label="Schedule for ${esc(longDay(day))}${three?' to '+esc(longDay(days[2])):''}">
   <div class="calhead"><button class="calarw" type="button" data-a="o-dsnav" data-v="-1" aria-label="Look at the day before" title="Day before">${ARW(-1)}</button><b class="grow" style="text-align:center">${three?esc(md(day)+' – '+md(days[2])):(day===today()?'Today, ':'')+esc(shortDay(day))}</b><button class="calarw" type="button" data-a="o-dsnav" data-v="1" aria-label="Look at the day after" title="Day after">${ARW(1)}</button></div>
   <div class="seg dsseg" role="group" aria-label="Days to show">${[[1,'1 day'],[3,'3 days']].map(([n,l])=>`<button type="button" class="${three===(n>1)?'on':''}" aria-pressed="${three===(n>1)}" data-a="o-dsdays" data-v="${n}">${l}</button>`).join('')}</div>
   ${away?`<div class="banner" style="margin:0">This booking is on ${esc(shortDay(j.date))}. ${live?'Tap a time to move it here. ':''}<button type="button" class="linkbtn" data-a="o-dsnav" data-v="0">Back to ${esc(shortDay(j.date))}</button></div>`:live?`<div class="muted">Drag the yellow block or tap a time.${three?' Tap a day at the top to keep the same time.':''}</div>`:''}
   <div class="daybody">${calGrid(by,days,days,{wk:false,one:!three,P})}</div></aside>`}
/* Keeps the day where it was scrolled; the first time it opens at the booking */
function daySideScroll(){const el=document.querySelector('.dayside .daybody'),D=S.daySide;if(!el||!D)return;
  if(D.y===null){const g=el.querySelector('.tghost');D.y=g?Math.max(0,g.offsetTop-70):0}el.scrollTop=D.y}
$app.addEventListener('scroll',e=>{if(S.daySide&&e.target.classList&&e.target.classList.contains('daybody'))S.daySide.y=e.target.scrollTop},true);
async function daySideDraw(){const j=S.job,was=document.querySelector('.dayside');if(!j||!was)return;const all=await DB.view('jobs'),el=document.querySelector('.dayside');
  if(!el||S.job!==j||S.view!=='job')return;el.outerHTML=daySide(j,all);daySideScroll()}
function daySideName(){const n=document.querySelector('.dayside .tghost [data-gn]');if(n)n.textContent=(S.job.address||'This job')}
function daySideTap(a,b,e){const j=S.job;if(!j||j.status==='cancelled'&&a!=='o-dsnav'&&a!=='o-dsdays')return;
  if(a==='o-dsnav'){const D=daySideOf(j),n=+b.dataset.v;if(!n)D.day=j.date;else{const d=parseYmd(D.day);d.setDate(d.getDate()+n);D.day=ymd(d)}D.y=n?D.y:null;daySideDraw()}
  else if(a==='o-dsdays'){const n=b.dataset.v==='3';if(n===ds3())return;const D=daySideOf(j);
    /* back to one day: the booking's own day if it was on show */
    if(!n&&j.date&&dsDays(D.day).includes(j.date))D.day=j.date;localSet('ds3',n?'1':'',true);D.y=null;
    const w=document.querySelector('.bookw');if(w){w.className=dsClass();SPLIT.add()}daySideDraw()}
  else if(a==='o-day')jobMove(b.dataset.d,j.start||OFF.start||'09:00');
  else if(a==='o-slot')jobMove(b.dataset.d,slotTime(b,e))}
/* Moves the open booking without redrawing the screen, so typing and scrolling stay where they are */
async function jobMove(date,start){const j=S.job;if(!j)return;if(j.date===date&&j.start===start){daySideDraw();return}
  j.date=date;j.start=start;if(isPick(j))j.auto=false;S.jobDirty=true;if(S.daySide&&S.daySide.id===j.id){S.daySide.at=date;if(!dsDays(S.daySide.day).includes(date))S.daySide.day=date}
  const set=(k,v)=>{const i=document.querySelector(`main [data-j="${k}"]`);if(i)i.value=v};set('date',date);set('start',start);accDraw();
  await daySideDraw();const h=await clashHTML(j);if(S.job!==j||S.view!=='job')return;const el=document.getElementById('jclash');if(el)el.innerHTML=h;
  const c=document.querySelector('.card[data-ck="when"].min'),hd=c&&c.querySelector('[data-ckh]');if(hd)ckSetup(c,hd,true)}
/* ---- Dragging the block. 15-minute steps; sideways moves it to another day. Near the top or bottom edge the calendar scrolls. ---- */
let GD=null,gdAt=0;
$app.addEventListener('pointerdown',e=>{const g=e.target.closest('.tghost,.gchip');if(!g||e.button>0||GD||calBusy)return;
  GD={g,id:e.pointerId,x:e.clientX,y:e.clientY,cx:e.clientX,cy:e.clientY,off:e.clientY-g.getBoundingClientRect().top,chip:g.classList.contains('gchip'),on:false};
  try{g.setPointerCapture(e.pointerId)}catch(_){}});
function gdPlace(){const D=GD;if(!D||!D.on)return;
  /* a sync can redraw the screen in the middle of a drag: carry on with the new block */
  if(!D.g.isConnected){D.g=document.querySelector(D.chip?'.gchip':'.tghost');if(!D.g){gdStop();return}}
  if(D.chip){const c=[...document.querySelectorAll('.mday')].find(x=>{const r=x.getBoundingClientRect();return D.cx>=r.left&&D.cx<r.right&&D.cy>=r.top&&D.cy<r.bottom});
    if(c){D.date=c.dataset.d;for(const x of document.querySelectorAll('.mday.over'))if(x!==c)x.classList.remove('over');c.classList.add('over');if(D.g.parentNode!==c)c.querySelector('.dn').after(D.g)}return}
  const vp=D.g.closest('.tgvp').getBoundingClientRect(),cols=[...D.g.closest('.tgvp').querySelectorAll('.tcol')].filter(c=>{const r=c.getBoundingClientRect(),m=(r.left+r.right)/2;return m>vp.left&&m<vp.right});if(!cols.length)return;
  const col=cols.find(c=>D.cx<c.getBoundingClientRect().right)||cols[cols.length-1],R=col.getBoundingClientRect(),H=parseFloat(col.style.height),px=+col.dataset.px,h0=+col.dataset.h0;
  const q=Math.max(0,Math.min(Math.round((D.cy-D.off-R.top)/R.height*H/px*4),Math.round(H/px*4)-2)),m=h0*60+q*15;
  D.date=col.dataset.d;D.start=pad2(Math.floor(m/60))+':'+pad2(m%60);if(D.g.parentNode!==col)col.appendChild(D.g);
  D.g.classList.remove('half');D.g.style.top=q*px/4+'px';D.g.style.maxHeight=H-q*px/4+'px';D.g.querySelector('[data-gt]').textContent=tShort(D.start)}
function gdScroll(){const D=GD;if(!D||!D.on)return;const box=D.g.closest('.daybody'),r=box&&box.getBoundingClientRect(),bar=document.querySelector('#app .stickybar'),top=document.querySelector('#app header.top');
  const lo=r?r.top:top?top.getBoundingClientRect().bottom:0,hi=r?r.bottom:bar?bar.getBoundingClientRect().top:innerHeight,by=D.cy<lo+36?-7:D.cy>hi-36?7:0;
  if(by){if(box)box.scrollTop+=by;else scrollBy(0,by);gdPlace()}D.raf=requestAnimationFrame(gdScroll)}
function gdStop(){const D=GD;GD=null;if(D){cancelAnimationFrame(D.raf);if(D.on)gdAt=Date.now()}document.documentElement.classList.remove('gdrag');return D}
document.addEventListener('pointermove',e=>{const D=GD;if(!D||e.pointerId!==D.id)return;D.cx=e.clientX;D.cy=e.clientY;
  if(!D.on){if(Math.hypot(D.cx-D.x,D.cy-D.y)<6)return;D.on=true;document.documentElement.classList.add('gdrag');D.raf=requestAnimationFrame(gdScroll)}gdPlace()});
document.addEventListener('pointerup',e=>{if(!GD||e.pointerId!==GD.id)return;const D=gdStop();if(!D.on||!D.date)return;
  if(S.view==='sched'&&S.calPick){S.calPick.date=D.date;if(D.start)S.calPick.start=D.start;if(S.cal.mode==='month')S.cal.day=D.date;rerender()}
  else if(S.view==='job'&&D.start)jobMove(D.date,D.start)});
document.addEventListener('pointercancel',e=>{if(!GD||e.pointerId!==GD.id)return;if(gdStop().on){if(S.view==='sched')rerender();else daySideDraw()}});
/* The tap that ends a drag must not also pick the time under it */
document.addEventListener('click',e=>{if(Date.now()-gdAt<350&&e.target.closest('.tg,.mgrid')){e.preventDefault();e.stopImmediatePropagation()}},true);
