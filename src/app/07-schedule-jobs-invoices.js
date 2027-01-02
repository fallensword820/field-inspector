/* ---------- Views ---------- */
const oStatus=()=>`<span class="sub" data-ost>${esc(OG.label())}</span>`;
const oTop=(title,right='')=>topbar(title,'x','back',right).replace(/<span class="sub">x<\/span>/,oStatus());
function jobLi(j,showDate){if(isOff(j)){const col=offColor(j);
    return `<button class="li jobli offli" data-a="o-off" data-id="${j.id}" style="border-left:6px solid ${col}"><div class="grow"><div class="t">Time off · ${esc(offName(j))}${offStaff(j)?' (office)':''}</div><div class="muted">${esc(offWhen(j))}${j.note?' · '+esc(j.note):''}</div></div><span class="pill na">Unavailable</span></button>`}
  const ins=insOf(j),c=j.client||{},cx=j.status==='cancelled',col=cx?CX_GRAY:inspColor(jIns(j)[0]);
  if(isWork(j))return `<button class="li jobli${cx?' cx':''}" data-a="o-work" data-id="${j.id}" style="border-left:6px solid ${col}">
   <div class="grow"><div class="t">${showDate?esc(shortDay(j.date))+' · ':''}${esc(t12(j.start))} · ${esc(workName(j))}</div>
   <div class="muted">${[addrOf(j),ins?ins.name:'No inspector',+j.rtMiles>0?j.rtMiles+' mi round trip':has(j.rtMiles)?'No driving':'',j.rep?'Repeats '+repShort(j):''].filter(Boolean).map(esc).join(' · ')}</div></div>
   <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px"><span class="pill na">${cx?'Cancelled':'Work'}</span>${workNoMi(j)?'<span class="pill warn">Add miles</span>':''}</div></button>`;
  if(isPick(j))return `<button class="li jobli${cx?' cx':''}" data-a="o-job" data-id="${j.id}" style="border-left:6px solid ${col}">
   <div class="grow"><div class="t">${showDate?esc(shortDay(j.date))+' · ':''}${esc(t12(j.start))} · Radon pickup · ${esc(j.address||'(no address)')}</div>
   <div class="muted">${[c.name,ins?ins.name:'No inspector',accOK(j)?accLbl(j)+(j.access.note?': '+j.access.note:''):''].filter(Boolean).map(esc).join(' · ')}</div></div>
   <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px">${cx?'<span class="pill na">Cancelled</span>':'<span class="pill na">Pickup</span>'}${accWarn(j)?'<span class="pill bad">Access?</span>':''}</div></button>`;
  if(j.hold&&!cx)return `<button class="li jobli hold" data-a="o-job" data-id="${j.id}" style="border-left:6px dashed ${col}">
   <div class="grow"><div class="t">${showDate?esc(shortDay(j.date))+' · ':''}${esc(t12(j.start))} · ${esc(j.address||'(no address yet)')}</div>
   <div class="muted">${[(j.realtor||{}).name?'Held for '+j.realtor.name:'',c.name,ins?ins.name:'No inspector'].filter(Boolean).map(esc).join(' · ')}</div></div><span class="pill warn">Hold</span></button>`;
  return `<button class="li jobli${cx?' cx':''}" data-a="o-job" data-id="${j.id}" style="border-left:6px solid ${col}">
   <div class="grow"><div class="t">${showDate?esc(shortDay(j.date))+' · ':''}${esc(t12(j.start))} · ${esc(j.address||'(no address)')}</div>
   <div class="muted">${[c.name,ins?ins.name:'No inspector',(j.services||[]).map(x=>x.name).filter(Boolean).join(', ')].filter(Boolean).map(esc).join(' · ')}</div>${needLine(j)}</div>
   <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px">${cx?`<span class="pill na">${j.void?'Void':'Cancelled'}</span>`:j.visit&&!(j.services||[]).length?'<span class="pill na">Property visit</span>':`<span class="count">${money(jobTotal(j))}</span>${payPill(j)}`}${!cx&&j.agree&&j.agree.at?'<span class="pill ok">Signed</span>':''}${accWarn(j)?'<span class="pill bad">Access?</span>':''}</div></button>`}
/* 6 + 8. Directions and the day's route */
const navURL=a=>'https://www.google.com/maps/dir/?api=1&travelmode=driving&destination='+encodeURIComponent(a);
const radonCount=j=>(j.services||[]).reduce((n,x)=>n+(/radon/i.test(x.name||'')?Math.max(1,+x.qty||1):0),0);
async function vRoute(){const R=S.route||(S.route={day:today(),who:localGet('myinsp')||''});
  const all=await DB.view('jobs'),list=all.filter(j=>!isOff(j)&&j.status!=='cancelled'&&j.date===R.day&&(!R.who||jIns(j).includes(R.who))).sort((a,b)=>(a.start||'').localeCompare(b.start||''));
  const offs=all.filter(j=>isOff(j)&&offDays(j).includes(R.day)&&(!R.who||j.insp===R.who));
  const insp=list.filter(isJob),picks=list.filter(isPick),rad=insp.reduce((n,j)=>n+radonCount(j),0);
  const stops=[OFF.address||'',...list.map(addrOf)];let need=false;
  for(let k=0;k<stops.length-1;k++)if(stops[k]&&stops[k+1]&&dtGet(stops[k],stops[k+1])==null)need=true;
  if(need&&!S.rtFetching){S.rtFetching=1;(async()=>{let got=false;for(let k=0;k<stops.length-1;k++)if(stops[k]&&stops[k+1]&&dtGet(stops[k],stops[k+1])==null)got=(await dtFetch(stops[k],stops[k+1]))||got;S.rtFetching=0;if(got&&S.view==='route')rerender()})()}
  const leg=(a,b)=>{if(!a||!b)return '';const m=dtGet(a,b);return `<div class="rtleg">&#128663; ${m==null?'Drive time unknown'+((OFF.mapsKey||'').trim()?'':' (add the Google Maps key in More &gt; Booking and prices)'):'About '+durText(m)+' drive'}</div>`};
  const d=parseYmd(R.day),lbl=R.day===today()?'Today':d.toLocaleDateString([],{weekday:'long',month:'short',day:'numeric'});
  const way=list.map(addrOf).filter(Boolean),full=way.length?'https://www.google.com/maps/dir/?api=1&travelmode=driving&destination='+encodeURIComponent(way[way.length-1])+(way.length>1?'&waypoints='+encodeURIComponent(way.slice(0,-1).slice(0,9).join('|')):''):'';
  const chips=[{id:'',name:'Everyone',color:'#5f6b77'},...OFF.inspectors.map(x=>({id:x.id,name:x.name||'(no name)',color:x.color}))];
  return oTop('Route')+`<main>
   ${OFF.inspectors.length?`<div class="qchips">${chips.map(x=>`<button class="qchip ichip${R.who===x.id?' on':''}" data-a="rtwho" data-id="${x.id}" style="${R.who===x.id?`background:${x.color};border-color:${x.color};color:${inkOn(x.color)}`:''}"><span class="dot" style="background:${x.color}"></span>${esc(x.name)}</button>`).join('')}</div>`:''}
   <div class="calhead"><button class="iconbtn" data-a="rtday" data-v="-1" aria-label="Previous day">&#8249;</button><b class="grow" style="text-align:center">${esc(lbl)}</b><button class="iconbtn" data-a="rtday" data-v="1" aria-label="Next day">&#8250;</button></div>
   ${R.day!==today()?'<button class="btn small" data-a="rtday" data-v="0">Back to today</button>':''}
   <div class="card"><div class="rtsum"><div><b>${insp.length}</b><span>inspection${insp.length===1?'':'s'}</span></div><div><b>${rad}</b><span>radon monitor${rad===1?'':'s'} to bring</span></div><div><b>${picks.length}</b><span>radon pickup${picks.length===1?'':'s'}</span></div></div>
    ${full?`<a class="btn primary" href="${full}" target="_blank" rel="noopener" style="text-decoration:none;text-align:center">Open the whole route in Google Maps</a>`:''}</div>
   ${offs.map(j=>jobLi(j)).join('')}
   ${list.length?`${OFF.address?`<div class="muted">Start: office, ${esc(OFF.address)}</div>`:''}${list.map((j,k)=>`${leg(k?addrOf(list[k-1]):OFF.address,addrOf(j))}<div class="rtstop"><div class="rtn">${k+1}</div><div class="grow" style="min-width:0">${jobLi(j)}${radonCount(j)&&!isPick(j)?`<div class="muted" style="margin:2px 0 0 4px">&#9762; ${radonCount(j)} radon monitor${radonCount(j)===1?'':'s'}</div>`:''}${isPick(j)?'<div class="muted" style="margin:2px 0 0 4px">Pick up the radon monitor</div>':''}</div>${addrOf(j)||OMW.shows(j)?`<div class="rtb">${addrOf(j)?`<a class="btn small" href="${navURL(addrOf(j))}" target="_blank" rel="noopener" style="text-decoration:none;text-align:center">Go</a>`:''}${OMW.btn(j,true)}</div>`:''}</div>`).join('')}`
     :'<div class="empty">Nothing booked this day.</div>'}
  </main>`}
async function todayCard(){const t=today(),all=await DB.view('jobs'),list=all.filter(j=>!isOff(j)&&j.date===t&&j.status!=='cancelled').sort((a,b)=>(a.start||'').localeCompare(b.start||''));
  const offs=all.filter(j=>isOff(j)&&offDays(j).includes(t));
  return `<div class="row"><button class="btn grow primary" data-a="o-sched">&#128197; Schedule</button><button class="btn grow" data-a="o-crm">&#128101; Clients &amp; agents</button></div>
   ${await quoteHome()}
   ${await wrHome()}
   <button class="btn block" data-a="o-route">&#128506; Today's route${list.length?` (${list.length} stop${list.length===1?'':'s'})`:''}</button>
   ${list.length||offs.length?`<section class="hgrp"><h2>Today</h2><div class="list">${offs.map(j=>jobLi(j)).join('')}${list.map(j=>jobLi(j)).join('')}</div></section>`:''}
   ${(()=>{const h=all.filter(j=>isJob(j)&&j.hold&&j.status!=='cancelled'&&j.date>=t).sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));return h.length?`<section class="hgrp"><h2>On hold, waiting for details (${h.length})</h2><div class="list">${h.map(j=>jobLi(j,true)).join('')}</div></section>`:''})()}`}

/* Schedule start view (per device): which view the calendar opens in, and whether the app opens on the Schedule */
const CAL_MODES=[['day','Today'],['3day','3 days'],['week','Week'],['month','Month']];
const ARW=(dir,dbl)=>`<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"${dir<0?' style="transform:scaleX(-1)"':''}>${dbl?'<path d="M5 5l7 7-7 7M13 5l7 7-7 7"/>':'<path d="M9 5l7 7-7 7"/>'}</svg>`;
const calDefault=()=>{const v=localGet('calview');return CAL_MODES.some(x=>x[0]===v)?v:(innerWidth>=900?'week':'day')};
const openSched=()=>localGet('opensched')!=='0';
function calInit(){return S.cal||(S.cal=weekSnap({mode:calDefault(),day:today(),who:'',cx:true}))}
/* Pick a job's date and time on the Schedule (Jacob 2026-12-22): the job's Date box opens this, wherever it is tapped (2027-01-01: the button covers the whole box; the date can still be typed after Tab), instead of the phone's month picker.
   S.calPick = {id, date, start, dur, cal (the Schedule's own view, put back after), y (job screen scroll)}. The job stays in S.job, so unsaved typing is kept; nothing is saved until its Save button. */
const dateBox=j=>`<div class="f fld" style="gap:4px"><label for="jdatepk">Date</label><span class="dpick"><input type="date" id="jdate" aria-label="Date" data-j="date" value="${esc(j.date||'')}"><button type="button" class="dpbtn" id="jdatepk" data-a="o-calpick" aria-label="Pick the date on my schedule" title="Pick on my schedule"><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M4 5.5h16V20H4zM4 10h16M8 3v4M16 3v4"/></svg></button></span></div>`;
async function calPickStart(){const j=S.job,day=j.date||today();S.calPick={id:j.id,date:day,start:j.start||OFF.start||'09:00',dur:+j.dur||180,cal:S.cal,y:scrollY};
  S.cal=weekSnap({mode:innerWidth>=900?'week':'3day',day,who:'',cx:false});
  /* a late start can sit below the buttons: bring its block into view */
  await go('sched');const g=document.querySelector('.tghost'),bar=document.querySelector('.stickybar');if(g&&bar){const r=g.getBoundingClientRect(),over=Math.min(r.bottom,r.top+150)-bar.getBoundingClientRect().top+10;if(over>0)scrollBy(0,over)}}
/* The time under a tap in a day column (.tcol): the top half of an hour is :00, the bottom half :30 */
const slotTime=(col,e)=>{const R=col.getBoundingClientRect(),h=(e.clientY-R.top)/R.height*parseFloat(col.style.height)/(+col.dataset.px),n=Math.min(47,Math.max(0,+col.dataset.h0*2+Math.floor(h*2)));return pad2(n>>1)+(n%2?':30':':00')};
/* Who a tapped time is booked for. One name picked at the top of the Schedule: that person, even when they are off or busy (the warning shows).
   Otherwise this device's inspector, or when they are off or busy, one who is free. Returns {id, why}; why is set when somebody else was picked. */
function slotWho(j,all){const who=(S.cal||{}).who;if(who&&inspById(who))return {id:who,why:''};
  const bad=id=>clashes({...j,insp:id,insps:undefined},all),mine=j.insp?bad(j.insp):[];if(j.insp&&!mine.length)return {id:j.insp,why:''};
  const free=OFF.inspectors.filter(x=>x.id!==j.insp&&!bad(x.id).length);
  if(j.insp)return free.length?{id:free[0].id,why:mine[0]}:{id:j.insp,why:''};
  /* Nobody set on this device: pick only when there is just one free person left */
  return free.length===1&&OFF.inspectors.length>1?{id:free[0].id,why:'Nobody else is free'}:{id:'',why:''}}
/* Tapping an open time goes straight to a new inspection at that day and time (Jacob 2026-12-23). The buttons at the top of that screen (slotBar)
   turn it into a visit or a hold, or open the work or time off box for the same time. S.slotJob = the booking that was started by a tap. */
async function slotBook(col,e){const j=newJob(col.dataset.d);j.start=slotTime(col,e);const w=slotWho(j,await DB.all('jobs'));if(S.view!=='sched')return;j.insp=w.id;
  S.accNote=false;S.job=j;S.jobNew=true;S.jobDirty=false;S.slotJob={id:j.id,keep:null,who:w.id&&w.id===(S.cal||{}).who?w.id:'',why:w.why,at:[w.id,j.date,j.start].join()};go('job')}
/* Says why somebody else was picked, until the person, day or time is changed */
const slotWhy=j=>slotOn(j)&&S.slotJob.why&&S.slotJob.at===[jIns(j).join(),j.date,j.start].join()?`<div class="banner" id="slotwhy">${esc((inspById(j.insp)||{}).name||'')} is picked. ${esc(S.slotJob.why)}.</div>`:'';
const slotOn=j=>!!(S.jobNew&&S.slotJob&&S.slotJob.id===j.id);
function slotBar(j){if(!slotOn(j))return '';const k=j.hold?'hold':j.visit?'visit':'insp';
  return `<div class="seg slotbar" role="group" aria-label="What to put at this time">${[['insp','Inspection'],['visit','Visit'],['hold','Hold'],['work','Work'],['off','Time off']].map(([v,l])=>`<button type="button" class="${k===v?'on':''}" aria-pressed="${k===v}" data-a="o-slotk" data-v="${v}">${l}</button>`).join('')}</div>`}
async function slotKind(v){const j=S.job;if(!j||!slotOn(j))return;
  if(v==='work'||v==='off'){const at={date:j.date||today(),start:j.start||OFF.start||'09:00',...(S.slotJob.who?{insp:S.slotJob.who}:{})};
    const ok=v==='work'?await workDialog(null,{...at,...((j.address||'').trim()?{address:addrOf(j)}:{})}):await offDialog(null,{...at,allDay:false});
    /* Saved: this booking is not needed any more, but anything typed in it is asked about first */
    if(ok&&S.job===j&&S.view==='job'&&(await leaveOK()))back();return}
  /* A visit starts with no services and one hour; going back brings the services and length back */
  const K=S.slotJob;if(v==='visit'&&!j.visit){K.keep={services:j.services,dur:j.dur};j.visit=true;j.services=[];j.dur=60}
  else if(v!=='visit'&&j.visit){delete j.visit;if(K.keep){if(!(j.services||[]).length)j.services=K.keep.services;if(+j.dur===60)j.dur=K.keep.dur}K.keep=null}
  if(v==='hold')j.hold=true;else delete j.hold;await rerender()}
/* What a tap means while picking. Returns false for taps the Schedule handles as usual (views, arrows, inspector chips). */
function calPickTap(a,b,e){const P=S.calPick;
  if(a==='o-slot'){P.date=b.dataset.d;P.start=slotTime(b,e);rerender();return true}
  if(a==='o-day'){P.date=b.dataset.d;if(S.cal.mode==='month')S.cal.day=P.date;rerender();return true}
  if(a==='o-mode'&&S.cal.mode!==b.dataset.v){S.cal.mode=b.dataset.v;S.cal.day=P.date;weekSnap(S.cal);rerender();return true}
  if(a==='o-calpickok'){calPickUse();return true}
  return !['o-today','o-nav','o-ifilt','o-tightx','o-tightall','o-sync','syncnow','slightoff','o-mode'].includes(a)}
function calPickEnd(){if(S.calPick){S.cal=S.calPick.cal;S.calPick=null}}
/* The picker only counts while the job screen is right behind it; anything else drops back to the normal Schedule */
function calPickOn(){const P=S.calPick;if(P&&!(S.job&&S.job.id===P.id&&(S.stack[S.stack.length-1]||{}).view==='job'))calPickEnd();return S.calPick||null}
function calPickUse(){const P=S.calPick,j=S.job;if(P.date!==j.date||P.start!==j.start){j.date=P.date;j.start=P.start;if(isPick(j))j.auto=false;S.jobDirty=true;toast(`${shortDay(P.date)} at ${t12(P.start)}. Tap ${j.hold&&j.status!=='cancelled'?'Save hold':S.jobNew?'Book it':'Save'} to keep it.`)}back()}
/* The hours and day columns of the time views. by = Map day -> what is on it, days = the days on show, sdays = the days drawn (a page before and after too),
   P = the booking whose time is being picked, drawn as the yellow block that can be dragged (07b-booking-day.js). Also draws the day beside an open booking. */
function calGrid(by,days,sdays,{wk,one,P}){const t=today();
  const mins=hm=>{const [h,m]=(hm||'09:00').split(':').map(Number);return h*60+(m||0)};let h0=7,h1=21;
  for(const k of sdays)for(const j of [...(by.get(k)||[]),...(P&&P.date===k?[P]:[])]){if(j.allDay)continue;const a=mins(j.start);h0=Math.min(h0,Math.floor(a/60));h1=Math.max(h1,Math.ceil((a+(+j.dur||180))/60))}
  /* An all-day time off has its name at the top of the column: keep the first hour clear so an early job can't cover it (two hours where the name may run down the block) */
  if(sdays.some(k=>{const l=by.get(k)||[];const n=l.filter(j=>isOff(j)&&j.allDay).length;return n&&l.some(j=>!j.allDay&&mins(j.start)<(h0+(wk||n>1?2:1))*60)}))h0=Math.max(0,h0-1);
  h1=Math.min(h1,24);const PX=48,H=(h1-h0)*PX;
  /* Everyone's time off shows (Jacob 2026-12-22): people off all day split the column side by side behind the jobs;
     part-day time off takes a lane beside whatever overlaps it, so no block covers another. */
  const offBlk=(o,i,n)=>{const c=offColor(o),nm=offName(o),len=nm.split(' ')[0].length,vert=one?'':(wk&&(n>2||n>1&&len>5)?' vert':'')+((wk?n>1||len>5:n>2||n>1&&len>5)?' vph':''),top=o.allDay?0:(mins(o.start)-h0*60)/60*PX,ht=o.allDay?H:Math.max(22,Math.min((+o.dur||180)/60*PX,H-top));
    return `<button class="toff${vert}" data-a="o-off" data-id="${o.id}" title="${esc('Time off: '+nm+(o.note?' – '+o.note:''))}" style="top:${top}px;height:${ht}px;left:${i*100/n}%;width:${100/n}%;--ic:${c}"><span>Off ${esc(wk||n>1?nm.split(' ')[0]:nm)}${(one||!wk&&n<2)&&o.note?' · '+esc(o.note):''}</span></button>`};
  let cols='';for(const k of sdays){const dayAll=by.get(k)||[],js=dayAll.filter(j=>!isOff(j)),offs=dayAll.filter(isOff),lane=new Map(),ends=[];
    const full=offs.filter(o=>o.allDay),part=offs.filter(o=>!o.allDay);
    for(const j of [...js,...part].sort((x,y)=>mins(x.start)-mins(y.start))){const a=mins(j.start);let l=ends.findIndex(x=>x<=a);if(l<0){l=ends.length;ends.push(0)}ends[l]=a+(+j.dur||180);lane.set(j,l)}
    const n=Math.max(1,ends.length),offHTML=full.map((o,i)=>offBlk(o,i,full.length)).join('')+part.map(o=>offBlk(o,lane.get(o),n)).join('');let now='';if(k===t){const m=new Date().getHours()*60+new Date().getMinutes();if(m>=h0*60&&m<=h1*60)now=`<div class="tnow" style="top:${(m-h0*60)/60*PX}px"></div>`}
    cols+=`<div class="tcol${k===t?' today':''}" data-a="o-slot" data-d="${k}" data-h0="${h0}" data-px="${PX}" title="${P?'Tap a time to pick it':'Tap an open time to book an inspection'}" style="height:${H}px">${now}${offHTML}${js.map(j=>{const a=mins(j.start),who=(j.client&&j.client.name)||'',ins=insOf(j);
      const txt=wk?`<b>${esc(tShort(j.start))}</b>${isPick(j)?'Pickup':esc(who.split(' ').slice(-1)[0]||j.address||'')}`:`<b>${esc(tShort(j.start))} ${isPick(j)?'Radon pickup · ':''}${esc(j.address||'')}</b>${esc(who)}${ins?' · '+esc(ins.name):''}${accWarn(j)?'<i>Access not confirmed</i>':j.access&&j.access.how?`<i>${esc(accLbl(j))}${j.access.note?': '+esc(j.access.note):''}</i>`:''}`;
      const wt=isWork(j)?(wk?`<b>${esc(tShort(j.start))}</b>${esc(j.what||'Work')}`:`<b>${esc(tShort(j.start))} ${esc(workName(j))}</b>${[ins&&ins.name,+j.rtMiles>0?j.rtMiles+' mi':''].filter(Boolean).map(esc).join(' · ')}${workNoMi(j)?'<i>Add miles</i>':''}`):'';
      const short=(+j.dur||180)<=45,line=wt?(short?`<b>${esc(tShort(j.start))} ${esc(wk?j.what||'Work':workName(j))}</b>`:wt):short?`<b>${esc(tShort(j.start))} ${isPick(j)?'Pickup':''}${!wk?' · '+esc(j.address||''):''}</b>`:txt;
      const top=(a-h0*60)/60*PX+1,over=a+(+j.dur||180)>24*60,ht=Math.max(22,Math.min((+j.dur||180)/60*PX-2,H-top-1));
      return `<button data-a="${isWork(j)?'o-work':'o-job'}" data-id="${j.id}" title="${esc(tShort(j.start)+' '+(isWork(j)?workName(j)+' ':isPick(j)?'Radon pickup ':'')+(j.address||'')+' '+who+(over?' (ends '+endT(j)+' next day)':''))}" style="top:${top}px;height:${ht}px;${over?'border-bottom:3px dashed rgba(255,255,255,.85);':''}left:calc(${lane.get(j)*100/n}% + ${wk?1:2}px);width:calc(${100/n}% - ${wk?2:4}px);background:${jobBg(j)};color:${jobInk(j)};--ic:${inspColor(jIns(j)[0])}${isWork(j)&&jIns(j).length>1?`;--ic2:${inspColor(jIns(j)[1])}`:''}" class="tev${short?' short':''}${jobMix(j)?' mix':''}${j.hold?' hold':''}${isWork(j)?' work'+(jIns(j).length>1?' two':''):''}${j.status==='cancelled'?' cx':''}">${j.hold?'<b>HOLD</b>':''}${j.visit?'<b>VISIT</b>':''}${line}${over&&!short&&!wk?`<i>Continues to ${esc(endT(j))}</i>`:''}</button>`}).join('')}${P&&P.date===k?`<div class="tghost${/* beside a job it overlaps, so both can be read */js.some(j=>mins(j.start)<mins(P.start)+P.dur&&mins(P.start)<mins(j.start)+(+j.dur||180))?' half':''}${P.dur<90?' tiny':''}" title="Drag to change the time" style="top:${(mins(P.start)-h0*60)/60*PX}px;height:${Math.max(24,Math.min(P.dur/60*PX,H-(mins(P.start)-h0*60)/60*PX))}px"><b><span data-gt>${esc(tShort(P.start))}</span>${wk?'':` <span data-gn>${esc(S.job.address||'This job')}</span>`}</b></div>`:''}</div>`}
  const hrs=Array.from({length:h1-h0},(_,i)=>`<div style="height:${PX}px" class="thr">${i?`<span>${tShort(pad2(h0+i)+':00')}</span>`:''}</div>`).join('');
  return `<div class="tg tgs${wk?' w7':''}"><div class="tghr" style="width:${wk?32:38}px"><div class="tgh0"></div><div>${hrs}</div></div><div class="tgvp"><div class="tgstrip" style="grid-template-columns:repeat(${sdays.length},minmax(0,1fr))">${sdays.map(k=>{const x=parseYmd(k);return `<button class="tgh${k===t?' today':''}" data-a="o-day" data-d="${k}" aria-label="${esc(longDay(k))}"${days.includes(k)?'':' tabindex="-1"'}>${wk?x.toLocaleDateString([],{weekday:'narrow'}):x.toLocaleDateString([],{weekday:'short'})}<b>${x.getDate()}</b></button>`}).join('')}${cols}</div></div></div>`}
async function vSched(){const P=calPickOn(),C=calInit();
  /* While picking, the job being moved shows as the outlined block, not at its old saved time */
  const all=(await DB.view('jobs')).filter(j=>!P||j.id!==P.id),noIns=all.some(j=>!isOff(j)&&!jIns(j).some(inspById));
  /* One tap on a name shows only that inspector (green ring, the others fade); tapping it again shows everyone (Jacob 2026-12-22) */
  if(C.who&&(C.who==='none'?!noIns:!inspById(C.who)))C.who='';
  const shown=id=>!C.who||C.who===(inspById(id)?id:'none'),vis=j=>(isOff(j)?(offStaff(j)?!C.who:shown(j.insp||'none')):(jIns(j).length?jIns(j).some(shown):shown('none')))&&(C.cx||j.status!=='cancelled');
  const by=new Map(),add=(k,j)=>{if(!by.has(k))by.set(k,[]);by.get(k).push(j)};for(const j of all)if(vis(j)){if(isOff(j))offDays(j).forEach(k=>add(k,j));else add(j.date,j)}
  for(const l of by.values())l.sort((a,b)=>(isOff(b)-isOff(a))||((a.allDay?'':a.start)||'').localeCompare((b.allDay?'':b.start)||''));
  const d=parseYmd(C.day),t=today();let body='',label='',hasT=true,tight='';const none=`<div class="empty">${P?'Nothing else booked.':'Nothing booked. Tap <b>Book inspection</b> below.'}</div>`;
  if(C.mode==='month'){const first=new Date(d.getFullYear(),d.getMonth(),1),s=new Date(first);s.setDate(1-first.getDay());label=first.toLocaleDateString([],{month:'long',year:'numeric'});hasT=t.slice(0,7)===ymd(first).slice(0,7);
    let cells='';for(let k=0;k<42;k++){const x=new Date(s);x.setDate(s.getDate()+k);if(k===35&&x.getMonth()!==d.getMonth())break;/* a sixth row only when the month needs it, then filled with next month's first days (Jacob 2026-12-30) */const key=ymd(x),js=by.get(key)||[];
      cells+=`<button class="mday${x.getMonth()!==d.getMonth()?' out':''}${key===(P?P.date:C.day)?' sel':''}${key===t?' today':''}" data-a="o-day" data-d="${key}" aria-label="${esc(longDay(key))}, ${js.length} job${js.length===1?'':'s'}">
       <span class="dn">${x.getDate()}</span>${P&&P.date===key?`<span class="evb gchip" title="Drag to another day">${esc(tShort(P.start))}</span>`:''}${js.slice(0,3).map(j=>isOff(j)?`<span class="evb off" style="--ic:${offColor(j)}"><span class="ofw">Off </span>${esc(offName(j).split(' ')[0])}</span>`:`<span class="evb${j.status==='cancelled'?' cx':''}${jobMix(j)?' mix':''}${j.hold?' hold':''}${isWork(j)?' work'+(jIns(j).length>1?' two':''):''}" style="background:${jobBg(j)};color:${jobInk(j)};--ic:${inspColor(jIns(j)[0])}${isWork(j)&&jIns(j).length>1?`;--ic2:${inspColor(jIns(j)[1])}`:''}">${esc(tShort(j.start))} ${j.hold?'Hold ':''}${j.visit?'Visit ':''}${isWork(j)?esc(j.what||'Work'):isPick(j)?'Pickup':esc((j.client&&j.client.name||j.address||'').split(' ').slice(-1)[0])}</span>`).join('')}${js.length>3?`<span class="more">+${js.length-3} more</span>`:''}</button>`}
    const dl=by.get(C.day)||[];tight=tightBanner(dl);
    body=`<div class="mgrid">${['S','M','T','W','T','F','S'].map(x=>`<div class="dow">${x}</div>`).join('')}${cells}</div>
     <h2 id="daylist">${esc(longDay(C.day))}</h2><div class="list">${dl.map(j=>jobLi(j)).join('')||none}</div>`}
  else{const wk=C.mode==='week',one=C.mode==='day',s0=new Date(d);
    const span=wk?7:one?1:3,days=Array.from({length:span},(_,k)=>{const x=new Date(s0);x.setDate(s0.getDate()+k);return ymd(x)});
    const sdays=Array.from({length:span*3},(_,k)=>{const x=new Date(s0);x.setDate(s0.getDate()+k-span);return ymd(x)});
    const e=parseYmd(days[days.length-1]);hasT=days.includes(t);label=one?(days[0]===t?'Today, ':'')+longDay(days[0]):`${s0.toLocaleDateString([],{month:'short',day:'numeric'})} – ${e.toLocaleDateString([],{month:'short',day:'numeric',year:'numeric'})}`;
    tight=tightBanner(days.flatMap(k=>by.get(k)||[]));
    body=`${calGrid(by,days,sdays,{wk,one,P})}<div class="muted" style="margin-top:6px">${P?`Tap a time, or drag the yellow block. ${one?'':'Tap a day at the top to keep the same time on that day. '}`:`Tap an open time to book an inspection. Tap a job, or the name on a time off, to open it. ${one?'':'Tap a day to see its list. '}`}${one?'Slide left or right for the next or previous day.':'Slide to move a day at a time, or flick to move further.'}</div>${one?(()=>{const dl=(by.get(days[0])||[]).filter(x=>!isOff(x));const nw=dl.filter(isWork).length,nj=dl.length-nw;return `<h2 id="daylist">${nj||!nw?`${nj} job${nj===1?'':'s'}`:''}${nj&&nw?', ':''}${nw?`${nw} work appointment${nw===1?'':'s'}`:''}</h2><div class="list">${dl.map(j=>jobLi(j)).join('')||none}</div>`})():''}`}
  const insps=[...OFF.inspectors.map(x=>({id:x.id,name:x.name||'(no name)',color:x.color})),...(noIns?[{id:'none',name:'No inspector',color:'#5f6b77'}]:[])];
  const chips=`${insps.map(x=>`<button class="qchip ichip${C.who?(C.who===x.id?' on inspon':' faded'):' on'}" aria-pressed="${C.who===x.id}" title="${C.who===x.id?'Tap to show everyone':'Tap to show only '+esc(x.name)}" data-a="o-ifilt" data-id="${x.id}" style="${C.who&&C.who!==x.id?'':`background:${x.color};border-color:${x.color};color:${inkOn(x.color)}`}"><span class="dot" style="background:${x.color}"></span>${x.id==='none'?esc(x.name):chipName(x.name)}</button>`).join('')}`,modes=`<div class="row calmodes"><div class="seg">${CAL_MODES.map(([k,l])=>`<button class="${C.mode===k?'on':''}" data-a="${k==='day'?'o-today':'o-mode'}" data-v="${k}">${l}</button>`).join('')}</div><label class="muted calcx"><input type="checkbox" data-ocx ${C.cx?'checked':''}><span>Show cancelled</span></label></div>`,grid=`<div id="caltight" class="caltight"${(C.q||'').trim()?' hidden':''}>${tight}</div><div class="calhead" id="calhead"${(C.q||'').trim()?' hidden':''}>${C.mode==='3day'||C.mode==='week'?`<button class="calarw" data-a="o-nav" data-v="-1" data-big="1" aria-label="Back ${C.mode==='week'?'a week':'3 days'}" title="Back ${C.mode==='week'?'a week':'3 days'}">${ARW(-1,true)}</button>`:''}<button class="calarw" data-a="o-nav" data-v="-1" aria-label="Back ${C.mode==='month'?'a month':'a day'}" title="Back ${C.mode==='month'?'a month':'a day'}">${ARW(-1)}</button><b class="grow" style="text-align:center">${esc(label)}${hasT?'':` <button class="linkbtn" data-a="o-today" style="font-size:13px">Go to today</button>`}</b><button class="calarw" data-a="o-nav" data-v="1" aria-label="Forward ${C.mode==='month'?'a month':'a day'}" title="Forward ${C.mode==='month'?'a month':'a day'}">${ARW(1)}</button>${C.mode==='3day'||C.mode==='week'?`<button class="calarw" data-a="o-nav" data-v="1" data-big="1" aria-label="Forward ${C.mode==='week'?'a week':'3 days'}" title="Forward ${C.mode==='week'?'a week':'3 days'}">${ARW(1,true)}</button>`:''}</div>
   <div id="calbody" class="calbody"${(C.q||'').trim()?' hidden':''}>${body}</div>`;
  if(P)return topbar('Pick a date and time',S.job.address||'')+`<main class="calpick">
   <div class="banner">${S.job.date?`Now ${esc(shortDay(S.job.date))}${S.job.start?' at '+esc(t12(S.job.start)):''}, ${esc(durText(P.dur))}. `:''}Drag the yellow block or tap an open time.</div>
   ${insps.length?`<div class="qchips">${chips}</div>`:''}
   ${modes}
   ${grid}</main>
   <nav class="stickybar"><button class="btn" data-a="back" style="flex:0 0 auto">Cancel</button><button class="btn primary" data-a="o-calpickok">Use ${esc(shortDay(P.date))}, ${esc(t12(P.start))}</button></nav>`;
  return oTop('Schedule')+`<main>${browserBanner()}${await oBanner()}${await SREM.banner(all)}${OFFR.banner()}${RNS.banner()}${await EQ.banner(all)}${WREQ.fresh().length?`<button class="btn block wrbtn" data-a="o-wreq">&#128229; ${WREQ.fresh().length} new website request${WREQ.fresh().length===1?'':'s'}</button>`:''}
   ${insps.length?`<div class="qchips">${chips}${officeChips()}</div>`:officeChips()?`<div class="qchips">${officeChips()}</div>`:''}
   ${calLegend(C)}
   ${modes}
   <input type="search" data-calq value="${esc(C.q||'')}" placeholder="Search past and upcoming jobs: client, address, agent, phone…" aria-label="Search jobs">
   ${await calSearch(all)}
   ${grid}</main>
   <nav class="stickybar schedbar"><button class="btn" data-a="o-off" data-id="" style="flex:0 0 auto">Time off</button><button class="btn" data-a="o-newjob" data-visit="1" style="flex:0 0 auto">+ Visit</button><button class="btn" data-a="o-work" data-id="" aria-label="Add a work appointment" style="flex:0 0 auto">+ Work</button><button class="btn primary" data-a="o-newjob" aria-label="Book inspection">+ <span class="wd">Book </span>Inspection</button></nav>`}
/* Office staff beside the inspectors: says "This device" when this device is set to that person, so nobody has to look in settings; nothing extra otherwise, since "OFF" read as time off (Jacob 2026-12-22).
   Different from the inspector chips, which only pick whose schedule shows. */
function officeChips(){const L=OFF.staff||[],cur=localGet('mestaff');
  return L.map(x=>{const on=cur===x.id,n=x.name||'Office';return `<button class="offchip${on?' on':''}" aria-pressed="${on}" data-a="o-office" data-id="${esc(x.id)}" title="${on?`This device is set to ${esc(n)}. Tap to turn off.`:`This device is set to ${esc(WHO())}. Tap to use it as ${esc(n)}.`}"><span aria-hidden="true">&#127911;</span>${esc(n.split(' ')[0])}${on?'<b>This device</b>':''}</button>`}).join('')}
/* With office staff in the row, phones show inspectors by first name so it stays on one line (full names when two share a first name) */
function chipName(n){const p=String(n||'').trim().split(/\s+/),f=OFF.inspectors.map(x=>String(x.name||'').trim().split(/\s+/)[0]);
  return (OFF.staff||[]).length&&p.length>1&&new Set(f).size===f.length?`${esc(p[0])}<span class="lastn">&nbsp;${esc(p.slice(1).join(' '))}</span>`:esc(n)}
/* Small color key under the inspector chips (Jacob 2026-12-22: swapped with the date arrows, which sit right above the calendar). Inspector colors are the name chips at the top. */
function calLegend(C){const ic=OFF.inspectors.map(x=>x.color).filter(Boolean),a=ic[0]||'#2f6fb0',b=ic[1]||'#e0892b';
  const sw=(bg,extra='')=>`<span class="lgsw" style="background:${bg};${extra}"></span>`;
  const it=[[sw(a),'Inspector color (chips above)'],[sw(`linear-gradient(to right,${a} 50%,${b} 50%)`),'Two inspectors'],
    [sw(`linear-gradient(to bottom,transparent 50%,${ACC_RED} 50%),${a}`),'Red bottom: access not confirmed'],
    [sw('#5f6b77'),'No inspector yet'],[sw('var(--surface)',`border:2px dashed ${a}`),'Hold'],
    [sw(`repeating-linear-gradient(135deg,var(--surface-2) 0 3px,color-mix(in srgb,${a} 35%,var(--surface-2)) 3px 6px)`,`border-left:3px solid ${a}`),'Time off'],
    [sw(`color-mix(in srgb,${a} 14%,var(--surface))`,`border:1px solid ${a};border-left:4px solid ${a}`),'Work appointment'],
    ...(C.cx?[[sw(CX_GRAY),'<s>Cancelled</s>']]:[])];
  return `<div class="callegend" aria-label="Calendar color key">${it.map(([s,l])=>`<span class="clk">${s}${l}</span>`).join('')}</div>`}
/* Calendar search: every job, past and upcoming, newest first (ignores the inspector and cancelled filters so nothing is missed) */
async function calSearch(all){const q=((S.cal&&S.cal.q)||'').trim().toLowerCase();if(!q)return '<div id="calres"></div>';
  const ws=q.split(/\s+/),t=today(),hit=all.filter(j=>(isJob(j)||isWork(j))&&ws.every(w=>(jobText(j)+' '+(j.date||'')+' '+fmtDate(j.date||'')).toLowerCase().includes(w)));
  const up=hit.filter(j=>(j.date||'')>=t).sort((a,b)=>((a.date||'')+(a.start||'')).localeCompare((b.date||'')+(b.start||''))),past=hit.filter(j=>(j.date||'')<t).sort((a,b)=>((b.date||'')+(b.start||'')).localeCompare((a.date||'')+(a.start||'')));
  const grp=(h,l)=>l.length?`<h2>${h} (${l.length})</h2><div class="list">${l.slice(0,100).map(j=>jobLi(j,true)).join('')}</div>${l.length>100?'<div class="muted">Showing the first 100. Add another word to narrow it down.</div>':''}`:'';
  return `<div id="calres">${hit.length?grp('Upcoming',up)+grp('Past',past):'<div class="empty">No jobs match. Try a last name, street or phone number.</div>'}</div>`}
/* Double bookings (red, always first and never folded away; Jacob 2026-12-24) and tight spots (not enough time to drive between visits) for the shown days, at the top under the search box, each with its own dismiss button (Jacob 2026-12-23).
   A dismissed one is remembered on this device. Its key holds the day, times, inspectors and drive time, so a change to any of them shows it again. The job screen always shows it. */
const TIGHT={MAX:2,all:'',
  key:g=>g.over?['over',g.from.id,g.to.id,g.to.date,g.from.start,g.from.dur||'',g.to.start,g.to.dur||'',g.who.slice().sort().join('+')].join('|'):[g.from.id,g.to.id,g.to.date,g.from.start,g.from.dur||'',g.to.start,g.who.slice().sort().join('+'),g.drive==null?'':g.drive].join('|'),
  get(){try{return JSON.parse(localGet('tightx')||'{}')||{}}catch(e){return {}}},
  /* k: day of the visit, so old ones are cleared out after two months */
  set(k,day){const o=this.get(),old=new Date();old.setDate(old.getDate()-60);const min=ymd(old);if(day)o[k]=day;else delete o[k];
    for(const x in o)if(x!==k&&o[x]<min)delete o[x];localSet('tightx',JSON.stringify(o))},
  async dismiss(k,day){this.set(k,day);await rerender();UNDO.show('Warning dismissed',async()=>{this.set(k);if(S.view==='sched')await rerender()})}};
function tightBanner(list){const x=TIGHT.get(),g=[...dayOver(list),...dayTight(list.filter(j=>!isOff(j)))].filter(t=>!x[TIGHT.key(t)]).sort((a,b)=>!!b.over-!!a.over||(a.to.date+a.to.start).localeCompare(b.to.date+b.to.start));
  const all=TIGHT.all===S.cal.mode+S.cal.day,min=Math.max(TIGHT.MAX,g.filter(t=>t.over).length),more=g.length-min;
  return (all?g:g.slice(0,min)).map(t=>`<div class="banner tight${t.over?' over':''}" role="note"><span class="grow">${t.over?'&#9888;&#65039; <b>Double-booked':'&#9201; <b>'}${t.over?', ':''}${esc(shortDay(t.to.date))}</b> · ${esc(t.over?overText(t):gapText(t))}</span><button class="btn small tightx" data-a="o-tightx" data-k="${esc(TIGHT.key(t))}" data-d="${esc(t.to.date)}" aria-label="Dismiss this warning">Dismiss</button></div>`).join('')+
    (more>0?`<button class="btn small block" data-a="o-tightall" aria-expanded="${all}">${all?'Show fewer warnings':`Show ${more} more warning${more===1?'':'s'}`}</button>`:'')}
async function oBanner(){if(EMBEDDED)return '<div class="banner">Preview: scheduling works here, but Google Calendar and Maps need the installed app.</div>';
  if(!OG.on())return `<div class="banner">Not connected to the company Google account yet, so jobs stay on this device and are not on Google Calendar.${mePerson()?'':' Once connected, this device asks who you are.'} <button class="linkbtn" data-a="o-offset" data-st="st-google" style="font-size:13px">Set it up in More &gt; Google and automations</button></div>`;
  /* An ran-out sign-in renews quietly on the next tap; only ask for the account picker when that did not work */
  if(!OG.token()&&gAuthBad())return `<div class="banner row" style="gap:8px"><span class="grow">Google could not renew the sign-in by itself. Pick the company account once to continue.</span><button class="btn small primary" data-a="o-gconnect">Sign in</button></div>`;
  if(OS.err&&OS.part)return `<div class="banner"><b>Weak signal.</b> Schedule synced ${esc(new Date(OS.qlast()).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}))}. Everything else (clients, quotes, inspections, photos) syncs by itself when signal improves.</div>`;
  return OS.err?`<div class="banner">Last sync had a problem: ${esc(OS.err)}</div>`:''}

const newJob=date=>({id:'job-'+uid(),date:date||today(),start:OFF.start||'09:00',dur:+OFF.dur||180,insp:OFF.inspectors.length===1?OFF.inspectors[0].id:(localGet('myinsp')&&inspById(localGet('myinsp'))?localGet('myinsp'):''),
  address:'',city:'',client:{name:'',phone:'',email:''},realtor:{name:'',email:'',phone:'',company:''},services:OFF.services.length?[{...OFF.services[0]}]:[],miles:'',travelManual:'',priceManual:'',...(OFF.travelOff?{noTravel:true}:{}),...(OFF.ageOff?{noAge:true}:{}),
  pay:{status:'unpaid',method:'',amount:'',date:'',note:''},notes:'',status:'booked',taxRate:bkOf().tax.on&&has(bkOf().tax.rate)?+bkOf().tax.rate:'',createdAt:Date.now()});
async function dscJobHTML(j){const P=OFF.discounts||[],D=j.discounts||[],ret=await isReturnClient(j);
  const sug=ret?P.filter(p=>p.auto==='return'&&!D.some(d=>d.id===p.id)):[];
  const open=!!ckOpen().dsc,sm=D.length?D.map(d=>dscName(d)+' '+money(-dscAmt(j,d))).join(' \u00B7 '):'None';
  return `<div class="f fld dscfold" style="margin-top:8px"><div class="row" style="gap:8px;align-items:center"><span class="grow"><b>Discounts</b> <span class="muted dscsum"${open?' hidden':''}>${esc(sm)}</span></span><button type="button" class="mini" data-dscfold aria-expanded="${open}" aria-label="${open?'Hide discounts':'Show discounts'}" style="font-size:20px;font-weight:700;min-width:44px">${open?'&minus;':'+'}</button></div>
   ${sug.map(p=>`<div class="banner" style="margin:4px 0">Return client. <button class="linkbtn" data-a="o-dsc" data-id="${p.id}">Add ${esc(dscName(p))} (${esc(dscVal(p))})</button></div>`).join('')}
   <div class="dscbody"${open?'':' hidden'}><div class="qchips">${P.map(p=>{const on=D.some(d=>d.id===p.id);return `<button type="button" class="qchip${on?' on':''}" data-a="o-dsc" data-id="${p.id}" aria-pressed="${on}">${esc(dscName(p))} · ${esc(dscVal(p))}${p.on&&p.on!=='job'?' off '+esc(dscOnLbl(p.on)):''}</button>`}).join('')}<button type="button" class="qchip add" data-a="o-dscx">+ Other discount</button></div>
   ${D.map((d,ix)=>{const a=dscAmt(j,d),opts=[['job','Whole job'],['termite','Termite inspection'],...(j.services||[]).filter(x=>x.id).map(x=>[x.id,x.name||'Service'])].filter((o,k,l)=>l.findIndex(y=>y[0]===o[0])===k);
     return `<div class="svc" style="flex-wrap:wrap"><input type="text" data-j="discounts.${ix}.name" value="${esc(d.name||'')}" placeholder="Discount" class="grow" aria-label="Discount name" style="min-width:140px">
      <select data-j="discounts.${ix}.kind" aria-label="Dollars or percent" style="width:auto"><option value="amt" ${d.kind!=='pct'?'selected':''}>$</option><option value="pct" ${d.kind==='pct'?'selected':''}>%</option></select>
      <input type="number" inputmode="decimal" step="any" data-j="discounts.${ix}.value" data-num value="${esc(d.value)}" aria-label="Discount amount" style="width:80px">
      <select data-j="discounts.${ix}.on" aria-label="Discount applies to" style="width:auto;max-width:170px">${opts.map(o=>`<option value="${esc(o[0])}" ${d.on===o[0]?'selected':''}>Off ${esc(o[1])}</option>`).join('')}</select>
      <button class="mini" data-a="o-dscdel" data-ix="${ix}" data-x2="this discount" title="Tap twice to remove" aria-label="Remove ${esc(dscName(d))}" style="color:var(--bad)">&times;</button>
      ${!a&&+d.value?`<div class="muted" style="flex-basis:100%;font-size:13px">$0 right now: ${dscBase(j,d)>0?'the discounts above already bring it to $0':d.on==='job'||!d.on?'there is no price on this job yet':d.on==='termite'?'no termite service is on this job':'that service is not on this job'}.</div>`:''}</div>`}).join('')}</div></div>`}
/* Discounts fold (Jacob 2026-12-24): minimized behind a + button; the heading line lists the discounts on the job. Open/closed is kept per job copy like the cards (ckOpen().dsc). */
$app.addEventListener('click',e=>{const b=e.target.closest('[data-dscfold]');if(!b)return;const w=b.closest('.dscfold'),bd=w&&w.querySelector('.dscbody');if(!bd)return;
  const k=b.dataset.dscfold||'dsc',nm=b.dataset.nm||'discounts',open=bd.hidden;bd.hidden=!open;ckOpen()[k]=open?1:0;const sm=w.querySelector('.dscsum');if(sm){if(HANDF[k])sm.innerHTML=HANDF[k].sum(S.job);sm.hidden=open}
  b.innerHTML=open?'&minus;':'+';b.setAttribute('aria-expanded',open);b.setAttribute('aria-label',(open?'Hide ':'Show ')+nm);if(open&&HANDF[k]){const x=bd.querySelector('input');if(x)x.focus()}});
/* Travel fee and total by hand fold the same way (Jacob 2026-12-30), on bookings and quotes. An amount typed by hand shows on the closed line. */
const handSum=(v,none)=>has(v)?`<span class="pill warn">${money(+v)}</span>`:none;
const HANDF={travf:{n:'Travel fee by hand',k:'travelManual',sum:j=>handSum(j.travelManual,noTrav(j)?'none':'auto'),hint:j=>noTrav(j)?'Blank = none':'Blank = from the fee table',ph:j=>noTrav(j)?'none':'auto'},
  totf:{n:'Total by hand',k:'priceManual',sum:j=>handSum(j.priceManual,'auto'),hint:()=>'Blank = add it up',ph:()=>'auto'}};
const handFold=(j,f,id)=>{const h=HANDF[id],open=!!ckOpen()[id],nm=h.n.toLowerCase();
  return `<div class="f fld dscfold" style="margin-top:8px"><div class="row" style="gap:8px;align-items:center"><span class="grow"><b>${h.n}</b> <span class="muted dscsum"${open?' hidden':''}>${h.sum(j)}</span></span><button type="button" class="mini" data-dscfold="${id}" data-nm="${nm}" aria-expanded="${open}" aria-label="${open?'Hide':'Show'} ${nm}" style="font-size:20px;font-weight:700;min-width:44px">${open?'&minus;':'+'}</button></div>
   <div class="dscbody"${open?'':' hidden'}>${f(h.k,h.hint(j),'number',h.ph(j))}</div></div>`};
const handHTML=(j,f)=>(showTrav(j)?handFold(j,f,'travf'):'')+handFold(j,f,'totf');
/* Off hides the travel fee box on bookings and quotes, unless this one already has a travel fee (Jacob 2026-12-30) */
const showTrav=j=>!OFF.travelOff||has(j.travelManual)||!noTrav(j);
function jobSumHTML(j){const calc=jobCalc(j),tr=jobTravel(j),auto=travelFee(j.miles);
  return `<div class="sumrow"><span>Services${modsApply(j)&&(jobAgeFee(j)||jobSizeFee(j))?' (with home age and size add-ons)':''}</span><span class="price">${money(jobSub(j)+jobAgeFee(j)+jobSizeFee(j))}</span></div>
   ${noTrav(j)&&!has(j.travelManual)?'':`<div class="sumrow"><span>Travel${has(j.miles)?` (${esc(j.miles)} mi)`:''}${has(j.travelManual)?' · set by hand':''}</span><span class="price">${money(tr)}</span></div>`}
   ${(j.discounts||[]).map(d=>`<div class="sumrow" style="color:var(--ok,#2e7d4f)"><span>${esc(dscName(d))}${d.kind==='pct'?' ('+esc(dscVal(d))+(d.on!=='job'?' off '+esc(dscOnLbl(d.on)):'')+')':''}</span><span class="price">${money(-dscAmt(j,d))}</span></div>`).join('')}
   ${has(j.priceManual)?`<div class="sumrow muted"><span>Calculated price</span><span class="price">${money(calc)}</span></div><div class="sumrow muted"><span>Adjustment</span><span class="price">${money(+j.priceManual-calc)}</span></div>`:''}
   <div class="sumrow tot"><span>Total</span><span class="price">${money(jobTotal(j))}</span></div>
   ${has(j.travelManual)&&has(j.miles)&&!noTrav(j)?`<div class="muted">The fee table says ${money(auto)} for ${esc(j.miles)} miles.</div>`:''}
   ${jobPaid(j)?`<div class="sumrow"><span>Paid</span><span class="price">${money(jobPaid(j))}</span></div><div class="sumrow" style="font-weight:700"><span>Balance due</span><span class="price">${money(jobDue(j))}</span></div>`:''}
   ${jobTotal(j)<0?'<div class="banner">The total is below zero. Check the total typed by hand.</div>':''}
   ${jobPaid(j)-jobTotal(j)>.004?`<div class="banner">Paid ${money(jobPaid(j)-jobTotal(j))} more than the total. Check the amount paid.</div>`:''}`}
/* Service lines on a job or quote: name, price, and under it how the price was worked out (Jacob 2026-12-15) */
function svcBdHTML(j,ix){const x=j.services[ix],o=svcOf(x),mods=lnMods(j,ix),calc=lnCalc(j,ix);if(!o&&!mods.length&&!lnManual(x))return '';
  const how=[`Base ${money(+x.price||0)}`,...mods.map(m=>`${esc(m.n)} ${money(m.v)}`)].join(' + ')+(mods.length?` = <b>${money(calc)}</b>`:'');
  const drift=o&&has(o.price)&&+o.price!==(+x.price||0)?` · Pricing now says ${money(o.price)} <button type="button" class="linkbtn" data-a="o-lnbase" data-ix="${ix}">Use ${money(o.price)}</button>`:'';
  return lnManual(x)?`<span class="pill warn">Typed by hand</span> Calculated: ${how}${mods.length?'':` = <b>${money(calc)}</b>`} <button type="button" class="linkbtn" data-a="o-lncalc" data-ix="${ix}">Use calculated ${money(calc)}</button>${drift}`:how+drift}
function svcRowsHTML(j){return (j.services||[]).map((x,ix)=>{const o=svcOf(x),man=lnManual(x),bd=svcBdHTML(j,ix);
  return `<div class="svcln"><div class="svc"><input type="text" data-j="services.${ix}.name" value="${esc(x.name)}" placeholder="Item" class="grow" aria-label="Item name"><span class="muted">$</span>${o||man
    ?`<input type="number" inputmode="decimal" step="any" data-lnp="${ix}" value="${esc(lnTot(j,ix))}" class="${man?'lnman':''}" aria-label="Price for ${esc(x.name)} (type to set it by hand)" style="width:100px">`
    :`<input type="number" inputmode="decimal" step="any" data-j="services.${ix}.price" data-num value="${esc(x.price)}" aria-label="Price for ${esc(x.name)}" style="width:100px">`}<button class="mini" data-a="o-lndel" data-ix="${ix}" data-x2="this service" title="Tap twice to remove" aria-label="Remove ${esc(x.name)}" style="color:var(--bad)">&times;</button></div>
   ${bd?`<div class="svcbd muted" data-lnbd="${ix}">${bd}</div>`:''}</div>`}).join('')}
/* Live update while typing: breakdowns, line prices that aren't typed by hand, and the summary */
function priceRefresh(j){const s=document.getElementById('jsum');if(s)s.innerHTML=jobSumHTML(j);
  document.querySelectorAll('[data-lnbd]').forEach(el=>{const i=+el.dataset.lnbd;if(j.services[i])el.innerHTML=svcBdHTML(j,i)});
  document.querySelectorAll('[data-lnp]').forEach(el=>{const i=+el.dataset.lnp,x=j.services[i];if(!x||el===document.activeElement)return;el.value=lnTot(j,i);el.classList.toggle('lnman',lnManual(x))})}
const sugg=(list,q,a)=>{q=(q||'').trim().toLowerCase();if(q.length<2)return '';const m=list.filter(x=>(x.name||'').toLowerCase().includes(q)||(x.email||'').toLowerCase().includes(q)||(x.phone||'').replace(/\D/g,'').includes(q.replace(/\D/g,'')||'~')).slice(0,5);
  return m.length?`<span class="muted" style="align-self:center">Saved:</span>`+m.map(x=>`<button type="button" class="qchip" data-a="${a}" data-id="${x.id}">${esc(x.name)}${x.company?' · '+esc(x.company):''}${x.phone?' · '+esc(x.phone):''}</button>`).join(''):''};
/* Saved-agent picker under the agent name: shows matches as you type, tap one to fill email, phone and brokerage */
const agentList=(list,q)=>{q=(q||'').trim().toLowerCase();if(q.length<1)return '';const dq=q.replace(/\D/g,'');
  const m=list.filter(x=>[x.name,x.email,x.company].some(v=>(v||'').toLowerCase().includes(q))||(dq.length>=3&&(x.phone||'').replace(/\D/g,'').includes(dq)))
    .sort((a,b)=>((b.name||'').toLowerCase().startsWith(q))-((a.name||'').toLowerCase().startsWith(q))||(a.name||'').localeCompare(b.name||'')).slice(0,6);
  return m.length?`<div class="sugglist" role="listbox" aria-label="Saved agents">${m.map(x=>`<button type="button" class="li" role="option" data-a="o-rsel" data-id="${x.id}"><div class="grow"><div class="t">${esc(x.name||'(no name)')}</div><div class="muted">${[x.company,x.phone,x.email].filter(Boolean).map(esc).join(' · ')}</div></div><span class="pill ok">Use</span></button>`).join('')}</div>`
    :(q.length>=2?'<div class="muted">New agent. Saved to your agent list when you save this job.</div>':'')};
/* Return client check: when the client typed matches a saved client, ask once whether it's a return client */
async function returnCheck(){const j=S.job;if(!j||j.clientId)return;const c=j.client||{},nm=(c.name||'').trim().toLowerCase(),ph=(c.phone||'').replace(/\D/g,''),em=(c.email||'').trim().toLowerCase();if(!nm&&!ph&&!em)return;
  const all=await DB.all('clients');const hit=all.find(x=>(em&&(x.email||'').trim().toLowerCase()===em)||(ph.length>=7&&(x.phone||'').replace(/\D/g,'').slice(-10)===ph.slice(-10))||(nm.includes(' ')&&(x.name||'').trim().toLowerCase()===nm));
  if(!hit)return;S.retAsked=S.retAsked||{};const key=j.id+'|'+hit.id;if(S.retAsked[key])return;S.retAsked[key]=1;
  const past=(await DB.all('jobs')).filter(x=>x.clientId===hit.id&&x.id!==j.id&&!isOff(x)).sort((a,b)=>(b.date||'').localeCompare(a.date||''))[0];
  const ok=await ask(`Return client? ${hit.name||''}${hit.phone?' · '+hit.phone:''}${hit.email?' · '+hit.email:''} is already saved${past?`, last inspection ${fmtDate(past.date)} at ${past.address||'(no address)'}`:''}. Use their saved info?`,'Yes, return client',false);
  if(!ok||S.job!==j)return;j.clientId=hit.id;j.client={name:hit.name||c.name||'',phone:hit.phone||c.phone||'',email:hit.email||c.email||''};S.jobDirty=true;await rerender();toast('Linked to return client '+(hit.name||''))}
/* Paste a text message into a booking (Jacob 2026-12-17). Sorts the text into fields on this device: works offline, nothing is sent anywhere.
   Returns only what it found: {name,phone,email,address,city,yearBuilt,sqft,date,dateText,start,startText,realtor:{name,phone,email,company},svc:[service ids],notes}. */
const PB=(()=>{
  const SUF='st|street|rd|road|ave|av|avenue|dr|drive|ln|lane|ct|court|blvd|boulevard|way|pl|place|cir|circle|hwy|highway|pike|trl|trail|pkwy|parkway|ter|terrace|xing|crossing|cv|cove|holw|hollow|grv|grove|ridge|run|pt|point|loop|bend|sq|square';
  const DIR='(?:n|s|e|w|ne|nw|se|sw|north|south|east|west)\\.?';
  const ADDR=new RegExp(`\\b\\d{1,6}[a-z]?[ \\t]+(?:${DIR}[ \\t]+)?(?:(?:county|state|us|co\\.?)[ \\t]+(?:road|rd|hwy|highway|route|rte)[ \\t]*\\d+[a-z]?(?:[ \\t]+${DIR}(?![a-z]))?|(?:cr|sr)[ \\t]*\\d+(?:[ \\t]+${DIR}(?![a-z]))?|[a-z0-9'-]+(?:[ \\t]+[a-z0-9'-]+){0,3}?[ \\t]+(?:${SUF})\\b\\.?(?:[ \\t]+(?:${SUF})\\b\\.?)?(?:[ \\t]+${DIR}(?![a-z]))?)(?:[ \\t]*,?[ \\t]*(?:apt|unit|lot|suite|ste|#)\\.?[ \\t]*#?[ \\t]*[a-z0-9-]+)?`,'gi');
  const STATES='AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY|Indiana|Ohio|Illinois|Kentucky|Michigan';
  const CITY=new RegExp(`^[ \\t]*[,\\n]?\\s*(?:in[ \\t]+)?([A-Za-z][A-Za-z.' -]{1,28}?),?[ \\t]+(${STATES})\\b(?:,?[ \\t]*(\\d{5})(?:-\\d{4})?)?`,'i');
  const CITYZIP=/^[ \t]*,?\s*([A-Za-z][A-Za-z.' -]{1,28}?),?[ \t]+(\d{5})(?:-\d{4})?\b/;
  const PHONE=/(?:\+?1[\s.-]?)?\(?\b(\d{3})\)?[\s.-]?(\d{3})[\s.-]?(\d{4})\b(?:[ \t]*(?:x|ext\.?)[ \t]*\d+)?/gi;
  const EMAIL=/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
  const NM="(?:[A-Z][a-z'-]+|[A-Z]\\.)",NAME=`([A-Z][a-z'-]+(?:[ \\t]+(?:&|and)[ \\t]+[A-Z][a-z'-]+)?(?:[ \\t]+${NM}){1,2})`;
  const AGW=/\b(agent|realtor|realty|real estate|broker|brokerage|re\/?max|keller williams|coldwell|century 21|berkshire|exp realty|tucker|homes|properties|realtors)\b/i;
  const MON=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'],WD=['sun','mon','tue','wed','thu','fri','sat'];
  const FILL=new Set("a an the and or but so to of for at in on is are am be was it its this that i im i'm me my we our us you your can could would will like want wants need needs needed looking please pls thanks thank thx ty hi hey hello good morning afternoon evening also too just get set up schedule book booking do does done work works working with about around time date day see if let know when available availability any some house home inspection inspections inspect property buyer buyers client clients customer name phone cell number email address info ok okay great sure yes yeah there here them they their call text me hope husband wife spouse partner son daughter mom dad".split(' '));
  const ymd=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const cap=s=>s.toLowerCase().replace(/(^|[\s(/-])([a-z])/g,(x,a,b)=>a+b.toUpperCase());
  const fmtAddr=s=>cap(s.replace(/\s+/g,' ').trim()).replace(/\b(Nw|Ne|Sw|Se|Cr|Sr|Us)\b/g,x=>x.toUpperCase()).replace(/\b(\d+)(St|Nd|Rd|Th)\b/g,(x,n,y)=>n+y.toLowerCase());
  const fmtPh=(a,b,c)=>`(${a}) ${b}-${c}`;
  const nameish=s=>{s=s.replace(/[.,!:;\s-]+$/,'').trim();const w=s.split(/\s+/);return w.length>=2&&w.length<=5&&s.length<=40&&new RegExp(`^${NAME}$`).test(s)&&!w.some(x=>FILL.has(x.toLowerCase())&&!/^(and|&)$/i.test(x))};
  function onDate(m,d,y,now){if(m<1||m>12||d<1||d>31)return '';const yr=y?(y<100?2000+y:y):now.getFullYear();let dt=new Date(yr,m-1,d);
    if(!y&&dt<new Date(now.getFullYear(),now.getMonth(),now.getDate()))dt=new Date(yr+1,m-1,d);return dt.getMonth()===m-1?ymd(dt):''}
  return function parse(text,services,now){now=now||new Date();const o={realtor:{}},MK='\u0001',MKG=new RegExp(MK,'g');
    let t=String(text||'').replace(/\r/g,'').replace(/[\u2018\u2019]/g,"'").replace(/[\u201c\u201d]/g,'"').replace(/\u00a0/g,' ');
    t=t.replace(/(^|[\n.!?][ \t]*)(?:[Hh]i|[Hh]ey|[Hh]ello|HI|HEY|[Gg]ood (?:morning|afternoon|evening))\b[ \t]*(?:(?!This\b|I\b|Im\b)[A-Z][a-z]+)?[ \t]*[,!.]?[ \t]*/g,'$1');
    // 1) Agent: lines (or sentences) about the agent give the agent's name, phone, email and company
    let agBlock=false,cur=null;const pk=x=>!!(x&&(x.name||x.phone||x.email)),newAg=()=>{const x={};(o.xa=o.xa||[]).push(x);return x};
    t=t.split('\n').map(line=>{if(!line.trim()){agBlock=false;cur=null;return line}
      if(/^\s*(?:buyer'?s?|listing|selling)?\s*(?:agent|realtor)(?:\s+info)?\s*:?\s*$/i.test(line)){agBlock=true;cur=pk(o.realtor)?newAg():o.realtor;return MK}
      if(/^\s*(?:client|buyer|customer|contact)(?:\s+info)?\s*:?\s*$/i.test(line)){agBlock=false;cur=null;return MK}
      return line.split(/(?<=[.!?;])\s+|\s+(?=and\s+(?:the|my|our|their|his|her)\s+(?:listing\s+|selling\s+|buyer'?s?\s+)?(?:agent|realtor)\b)/i).map(s=>{
        const lab=s.match(/^\s*(?:buyer'?s?\s+|listing\s+|selling\s+)?(?:agent|realtor)(?:\s+name)?\s*[:\-–]\s*/i);
        if(!agBlock&&!lab&&!/\b(?:my|our|the|their|buyer'?s?|listing|selling)\s+(?:agent|realtor)\b|\b(?:agent|realtor)\s+is\b|\bagent'?s\b/i.test(s)&&!(AGW.test(s)&&/@|\d{3}[\s.)-]*\d{3}[\s.-]?\d{4}/.test(s)&&!/client|buyer|customer|my (?:cell|phone|email)/i.test(s))&&!(AGW.test(s)&&/\b(?:this is|i'm|i am|my name is)\s+[A-Z]\w+\s+[A-Z]\w+,?\s+(?:with|from|at|of)\b/i.test(s)))return s;
        const r=agBlock&&cur?cur:!pk(o.realtor)?o.realtor:lab||!cur?(cur=newAg()):cur;let x=s;
        x=x.replace(EMAIL,m=>{if(r.email)return m;r.email=m.toLowerCase();return MK});
        x=x.replace(PHONE,(m,a,b,c)=>{if(r.phone)return m;r.phone=fmtPh(a,b,c);return MK});
        if(lab)x=x.replace(lab[0],MK);
        const nm=x.match(new RegExp(`(?:^|${MK}|\\b(?:agent|realtor)\\s+(?:is\\s+)?|\\bis\\s+)[ \\t]*${NAME}(?:(?:[ \\t]*,|[ \\t]*,?[ \\t]+(?:with|from|of|at|-|–))[ \\t]+([A-Z][\\w&'/. -]{1,40}?))?(?=[ \\t]*(?:[,.;(${MK}]|\\d|$))`));
        if(nm&&!r.name){r.name=nm[1].trim();if(nm[2]&&!r.company)r.company=nm[2].trim();x=x.replace(nm[0],m=>m.replace(nm[1],MK).replace(nm[2]||'\u0002',MK))}
        else if(agBlock&&!r.name&&nameish(x.replace(MKG,' '))){r.name=x.replace(MKG,' ').replace(/[.,!:;\s-]+$/,'').trim();x=MK}
        else if(agBlock&&r.name&&!r.company&&!/\d/.test(x)&&/\b(realty|real estate|realtors?|group|homes|properties|re\/?max|keller|coldwell|century|berkshire|exp|tucker|brokerage)\b/i.test(x)){r.company=x.replace(MKG,' ').trim();x=MK}
        const co=x.match(/^\s*(?:company|brokerage|agency|office)\s*[:\-–]\s*(.+)$/i);if(co){if(!r.company)r.company=co[1].trim();x=MK}
        if(/^[\s\W]*(?:(?:my|our|the)\s+)?(?:agent|realtor)?\s*(?:is)?[\s\W]*$/i.test(x.replace(MKG,'')))x=MK;
        return x}).join(' ')}).join('\n');
    // Agents found more than once: a second agent with no name is the same agent (fill in what the first is missing)
    o.xa=(o.xa||[]).filter(x=>{if(pk(x)&&x.name)return true;for(const k of ['phone','email','company'])if(x[k]&&!o.realtor[k])o.realtor[k]=x[k];return false});
    // 2) Client email and phone (the first ones left). More phones or emails on another line are another client (named on that line, or "Amy's cell")
    o.xc=[];
    t=t.split('\n').map(line=>{let q=null;const get=()=>q||(q={},o.xc.push(q),q);
      line=line.replace(EMAIL,m=>{m=m.toLowerCase();if(!o.email){o.email=m;return MK}if(m===o.email)return MK;const z=get();if(z.email)return m;z.email=m;return MK});
      line=line.replace(PHONE,(m,a,b,c)=>{const f=fmtPh(a,b,c);if(!o.phone){o.phone=f;return MK}if(f===o.phone)return MK;const z=get();if(z.phone)return m;z.phone=f;return MK});
      if(q){const ps=line.match(/\b([A-Z][a-z]+)'s\b/),rest=line.replace(MKG,' ').replace(/^\s*(?:phone|cell|mobile|email|e-mail|tel|ph)\s*[:\-–]?\s*/i,'').replace(/\s+/g,' ').trim();
        if(nameish(rest)){q.name=rest.replace(/[.,!:;\s-]+$/,'');line=MK}else if(ps){q.name=ps[1];line=line.replace(ps[0],MK)}}
      return line}).join('\n');
    // 3) Address, then the city, state and ZIP right after it
    t=t.replace(/^[ \t]*(?:property(?:\s+address)?|address|addr|location)[ \t]*[:\-–][ \t]*/gim,MK+' ');
    ADDR.lastIndex=0;let am;while((am=ADDR.exec(t))){const s=am[0];if(/^\d+\s*(?:bed|bath|br|ba|car|acre|year|yr|min|hour|hr|sq|day|week|am|pm)/i.test(s))continue;
      o.address=fmtAddr(s.replace(/[.,]$/,''));const rest=t.slice(am.index+s.length);let c=rest.match(CITY),cl=0;
      if(c&&!/\d/.test(c[1])&&c[1].trim().split(/\s+/).length<=3){o.city=`${cap(c[1].trim())}, ${c[2].length===2?c[2].toUpperCase():cap(c[2])}${c[3]?' '+c[3]:''}`;cl=c[0].length}
      else if((c=rest.match(CITYZIP))&&c[1].trim().split(/\s+/).length<=3){o.city=`${cap(c[1].trim())} ${c[2]}`;cl=c[0].length}
      else if((c=rest.match(/^[ \t]*,[ \t]*([A-Z][a-z]+(?:[ \t]+[A-Z][a-z]+)?)(?=[ \t]*(?:[.?!;\n]|$))/))){o.city=c[1];cl=c[0].length}
      t=t.slice(0,am.index)+MK+t.slice(am.index+s.length+cl);break}
    if(!o.city)t=t.replace(/^\s*city(?:,?\s*state)?(?:,?\s*zip)?\s*[:\-–]\s*(.+)$/im,(m,v)=>{o.city=v.trim();return MK});
    // 4) Year built and square feet
    t=t.replace(/\b(?:built(?:\s+in)?|year\s*built|yr\.?\s*built)\s*[:\-]?\s*((?:18|19|20)\d\d)\b|\b((?:18|19|20)\d\d)\s+(?:build|built)\b/i,(m,a,b)=>{o.yearBuilt=a||b;return MK});
    t=t.replace(/\b(\d{1,2},\d{3}|\d{3,5})\s*(?:sq\.?\s*(?:ft|feet)|square\s*(?:ft|feet|foot)|sf|sqft)(?![a-z])|\b(?:sq\.?\s*ft\.?|square\s*(?:feet|footage)|sqft)\s*[:\-]?\s*(\d{1,2},\d{3}|\d{3,5})\b/i,(m,a,b)=>{o.sqft=(a||b).replace(',','');return MK});
    // 5) Date and time
    const day0=new Date(now.getFullYear(),now.getMonth(),now.getDate());
    t=t.replace(/\b(?:on\s+)?(?:(?:sun|mon|tue|tues|wed|thu|thur|thurs|fri|sat)[a-z]*,?\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b(?!\s*(?:bath|ba)\b)/i,(m,a,b,y)=>{const d=onDate(+a,+b,y?+y:0,now);if(!d)return m;o.date=d;o.dateText=m.trim();return MK});
    if(!o.date)t=t.replace(/\b(?:on\s+)?(?:(?:sun|mon|tue|tues|wed|thu|thur|thurs|fri|sat)[a-z]*,?\s+)?(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?\b(?:,?\s*(\d{4}))?/i,(m,mo,d,y)=>{const r=onDate(MON.indexOf(mo.slice(0,3).toLowerCase())+1,+d,y?+y:0,now);if(!r)return m;o.date=r;o.dateText=m.trim();return MK});
    if(!o.date)t=t.replace(/\b(?:on\s+)?(today|tomorrow|(?:this\s+|next\s+)?(sun|mon|tue|wed|thu|fri|sat)(?:day|sday|nesday|rsday|urday|s|t|r|rs|urs)?)\b/i,(m,w,wd)=>{const d=new Date(day0);
      if(/tomorrow/i.test(w))d.setDate(d.getDate()+1);else if(!/today/i.test(w)){let k=(WD.indexOf(wd.toLowerCase())-d.getDay()+7)%7||7;if(/next/i.test(w)&&k<=2)k+=7;d.setDate(d.getDate()+k)}
      o.date=ymd(d);o.dateText=m.trim();return MK});
    t=t.replace(/\b(?:at\s+|@\s*|around\s+|by\s+)?(\d{1,2})(?::(\d\d))?\s*(a\.?m\.?|p\.?m\.?)(?![a-z])|\b(?:at|@|around)\s+(\d{1,2}):(\d\d)\b/i,(m,h1,m1,ap,h2,m2)=>{let h=+(h1||h2);const mi=+(m1||m2||0);ap=(ap||'').toLowerCase().replace(/\./g,'');
      if(!ap&&h<7)h+=12;if(ap==='pm'&&h<12)h+=12;if(ap==='am'&&h===12)h=0;if(h>23||mi>59)return m;o.start=`${String(h).padStart(2,'0')}:${String(mi).padStart(2,'0')}`;o.startText=m.trim();return MK});
    if(!o.start)t=t.replace(/\b(?:in\s+the\s+)?(morning|afternoon|evening)\b/i,(m,w)=>{o.start={morning:'09:00',afternoon:'13:00',evening:'16:00'}[w.toLowerCase()];o.startText=w;return MK});
    // 6) Client name: "Name: ...", "this is ...", "buyer is ...", or a line that is only a name
    t=t.replace(new RegExp(`^\\s*(?:client|buyer|buyers|customer|name|client name|buyer name|full name)s?\\s*[:\\-–]\\s*${NAME}`,'im'),(m,n)=>{o.name=n;return MK});
    if(!o.name)t=t.replace(new RegExp(`\\b(?:[Mm]y name is|[Tt]his is|I'?m|I am|[Nn]ame is|[Nn]ame's|[Bb]uyers? (?:is|are|will be)|[Cc]lient (?:is|will be)|[Cc]lient|[Bb]uyers?|[Cc]ustomer(?: is)?|[Ff]or my (?:client|buyer)s?)[ \\t]*[:\\-–]?[ \\t]*${NAME}`),(m,n)=>{o.name=n;return MK});
    if(!o.name){const L=t.split('\n');out:for(let i=0;i<L.length;i++){const P=L[i].split(/(?<=[.!?])\s+/);for(let k=0;k<P.length;k++){const s=P[k].replace(MKG,' ').trim();if(nameish(s)){o.name=s.replace(/[.,!:;\s-]+$/,'');P[k]=MK;L[i]=P.join(' ');break out}}}t=L.join('\n')}
    // 7) Services named in the text
    const T=String(text||'').toLowerCase(),used=new Set();
    o.svc=(services||[]).filter(s=>{const n=(s.name||'').toLowerCase().trim();if(!n)return false;
      const w=n.split(/[^a-z]+/).filter(x=>x.length>=4&&!['inspection','inspect','test','testing','home','house','full','standard','residential','basic','fee','service','check','report','sample'].includes(x));
      const hit=T.includes(n)||(w.length&&w.every(x=>new RegExp('\\b'+x).test(T)));if(hit)n.split(/[^a-z]+/).forEach(x=>x&&used.add(x));return hit}).map(s=>s.id);
    // 8) Notes: every sentence that still says something (greetings, thanks and the pieces above are left out)
    [o.name,o.realtor.name,o.realtor.company,o.city,...o.xc.map(x=>x.name),...o.xa.map(x=>[x.name,x.company].join(' '))].forEach(v=>String(v||'').toLowerCase().split(/[^a-z]+/).forEach(x=>x&&used.add(x)));
    const notes=[];
    for(const line of t.split('\n'))for(let s of line.split(/(?<=[.!?])\s+/)){
      s=s.replace(new RegExp(`\\b(?:at|on|in|for|by)[ \\t]*(?=${MK})`,'gi'),'').replace(new RegExp(`[ \\t]*${MK}[ \\t]*`,'g'),' ').replace(/\(\s*\)/g,'').replace(/\s+([,.!?;:])/g,'$1').replace(/([,;:])(?=[,.;:!?])/g,'').replace(/^[\s,;:|\-–.]+|[\s,;:|\-–]+$/g,'').replace(/\s{2,}/g,' ').trim();
      const words=(s.toLowerCase().match(/[a-z0-9#']+/g)||[]).map(w=>w.replace(/'s$/,''));
      if(words.some(w=>w.length>=2&&!FILL.has(w)&&!used.has(w)&&!/^(cell|mobile|phone|email|address|addr|agent|agents|realtor|listing|selling|at|on|is)$/.test(w)))notes.push(s)}
    o.notes=notes.join('\n');
    // "Rob and Kim Green" plus a line for Kim: Rob Green is client 1, Kim Green client 2. A first name alone ("Mark's cell") gets client 1's last name.
    const jm=(o.name||'').match(/^(\S+)\s+(?:&|and)\s+(\S+)\s+(.+)$/),last=(o.name||'').trim().split(/\s+/).slice(-1)[0];
    if(jm){const f=o.xc.find(x=>x.name&&x.name.split(/\s+/)[0].toLowerCase()===jm[2].toLowerCase());if(f)o.name=jm[1]+' '+jm[3]}
    if(last&&/\s/.test(o.name||''))for(const x of o.xc)if(x.name&&!/\s/.test(x.name.trim()))x.name+=' '+last;
    return o}})();
/* Paste dialog: shows what was found, each line can be fixed or unticked, then fills the booking (or quote) */
async function pasteDlg(){const j=S.job;if(!j)return;const isQ=S.view==='quote';let clip='';
  try{if(navigator.clipboard&&navigator.clipboard.readText)clip=(await navigator.clipboard.readText())||''}catch(e){}
  const clients=await DB.all('clients').catch(()=>[]),agents=await DB.all('realtors').catch(()=>[]),jobs=await DB.all('jobs').catch(()=>[]);
  const nl=v=>(v||'').trim().toLowerCase(),dg=s=>(s||'').replace(/\D/g,'').slice(-10),find=(l,ph,em)=>l.find(x=>(em&&(x.email||'').trim().toLowerCase()===em)||(dg(ph).length===10&&dg(x.phone)===dg(ph)));
  const o=document.createElement('div');o.className='overlay';
  o.innerHTML=`<div class="dialog pastedlg" role="dialog" aria-modal="true" aria-label="Paste a text message"><b style="font-size:17px">Paste a text message</b>
   <textarea id="pbtext" rows="5" placeholder="Long-press here and tap Paste. Name, phone, email, address and the rest get sorted into the booking.">${esc(clip)}</textarea>
   <div id="pbout"></div>
   <div class="row pbbar"><button type="button" class="btn grow" data-x="0">Cancel</button><button type="button" class="btn grow primary" data-x="1" disabled>Fill in ${isQ?'quote':'booking'}</button></div></div>`;
  document.body.appendChild(o);const ta=o.querySelector('#pbtext'),out=o.querySelector('#pbout'),okb=o.querySelector('[data-x="1"]');let R=null,rows=[];
  const cur=k=>String(k.split('.').reduce((a,x)=>a&&a[x],j)??'');
  const draw=()=>{R=PB(ta.value,OFF.services,new Date());const r=R,ag=r.realtor,nl=v=>(v||'').trim().toLowerCase();
    if(r.name&&!ag.name){const a=agents.find(x=>nl(x.name)===nl(r.name));if(a){ag.name=r.name;delete r.name}}
    const cHit=isQ?null:find(clients,r.phone,r.email),aHit=isQ?null:(ag.phone||ag.email)&&find(agents,ag.phone,ag.email)||(ag.name&&agents.find(x=>nl(x.name)===nl(ag.name)))||null;
    rows=[['client.name','Client name',r.name||(cHit&&cHit.name)||''],['client.phone','Client phone',r.phone],['client.email','Client email',r.email],
      ...r.xc.flatMap((x,n)=>{const N=(j.clients2||[]).length+2+n,sv=find(clients,x.phone,x.email);return [['+c'+n+'.name',`Client ${N} name${sv?' (saved client)':''}`,x.name||(sv&&sv.name)||'','','',!x.name&&!sv],['+c'+n+'.phone',`Client ${N} phone`,x.phone,'tel','',!x.name&&!sv],['+c'+n+'.email',`Client ${N} email`,x.email,'email','',!x.name&&!sv]]}),
      ['address','Address',r.address],['city','City, state, ZIP',CSZ.norm(r.city)],
      ...(isQ?[]:[['date','Date',r.date,'date',r.dateText],['start','Start time',r.start,'time',r.startText]]),['yearBuilt','Year built',r.yearBuilt],['sqft','Square feet',r.sqft],
      ['realtor.name','Agent name',ag.name],['realtor.phone','Agent phone',ag.phone],['realtor.email','Agent email',ag.email],...(isQ?[]:[['realtor.company','Agent brokerage',ag.company]]),
      ...r.xa.flatMap((x,n)=>{const N=(j.realtors2||[]).length+2+n,sv=find(agents,x.phone,x.email)||(x.name&&agents.find(a=>nl(a.name)===nl(x.name)));return [['+a'+n+'.name',`Agent ${N} name${sv?' (saved agent)':''}`,x.name||(sv&&sv.name)||''],['+a'+n+'.phone',`Agent ${N} phone`,x.phone,'tel'],['+a'+n+'.email',`Agent ${N} email`,x.email,'email'],...(isQ?[]:[['+a'+n+'.company',`Agent ${N} brokerage`,x.company||(sv&&sv.company)||'']])]})].filter(x=>x[2]);
    const last=cHit&&jobs.filter(x=>x.clientId===cHit.id&&x.id!==j.id&&!isOff(x)).sort((a,b)=>(b.date||'').localeCompare(a.date||''))[0];
    const svc=r.svc.filter(id=>!(j.services||[]).some(x=>x.id===id)).map(id=>OFF.services.find(s=>s.id===id)).filter(Boolean);
    out.innerHTML=!ta.value.trim()?'':!rows.length&&!r.notes?'<div class="muted">Nothing found yet.</div>':`<div class="muted" style="margin-bottom:4px">Found these. Fix anything that's wrong, or untick it to leave it out.</div>
     ${cHit&&!j.clientId?`<label class="pbrow pbhit"><input type="checkbox" data-pb="link" checked><span><b>Saved client: ${esc(cHit.name||'')}</b><br><span class="muted">${esc([cHit.phone,cHit.email].filter(Boolean).join(' · '))}${last?` · ${last.date>today()?'booked':'last job'} ${esc(fmtDate(last.date))}${last.address?' at '+esc(last.address):''}`:''}. Link this booking to them.</span></span></label>`:''}
     ${rows.map(([k,l,v,t,src,off],i)=>{const c=k[0]==='+'||S.jobNew&&(k==='date'||k==='start')?'':cur(k),same=c.trim()&&c.trim().toLowerCase()===String(v).trim().toLowerCase();return `<label class="pbrow"><input type="checkbox" data-pbi="${i}" ${same||off?'':'checked'}><span class="grow"><span class="muted">${esc(l)}${src?` <i>("${esc(src)}")</i>`:''}</span>
       ${/^(client|realtor|\+[ca]\d+)\.name$/.test(k)?FLN.html(v,`data-pbv="${i}"`,{bare:1,ag:/^(realtor|\+a)/.test(k)}):`<input type="${t||'text'}" data-pbv="${i}" value="${esc(v)}">`}${c.trim()&&!same?`<span class="muted pbold">Replaces: ${esc(t==='date'?fmtDate(c):c)}</span>`:''}</span></label>`}).join('')}
     ${aHit&&!j.realtorId?`<label class="pbrow pbhit"><input type="checkbox" data-pb="alink" checked><span><b>Saved agent: ${esc(aHit.name||'')}</b><br><span class="muted">${esc([aHit.company,aHit.phone,aHit.email].filter(Boolean).join(' · '))}. Link this booking to them.</span></span></label>`:''}
     ${svc.length?`<label class="pbrow"><input type="checkbox" data-pb="svc" checked><span class="grow"><span class="muted">Add services</span>${svc.map(s=>esc(s.name)).join(', ')}</span></label>`:''}
     ${r.notes?`<label class="pbrow"><input type="checkbox" data-pb="notes" checked><span class="grow"><span class="muted">Everything else goes in ${isQ?'the quote note':'Notes'}</span><textarea data-pb="ntext" rows="${Math.min(5,r.notes.split('\n').length+1)}">${esc(r.notes)}</textarea></span></label>`:''}`;
    okb.disabled=!rows.length&&!r.notes&&!svc.length;o._x={cHit,aHit,svc}};
  let tm;ta.addEventListener('input',()=>{clearTimeout(tm);tm=setTimeout(draw,150)});draw();if(!clip)setTimeout(()=>ta.focus(),50);
  o.addEventListener('click',async e=>{const b=e.target.closest('[data-x]');if(!b&&e.target!==o)return;if(!b||b.dataset.x!=='1'){o.remove();return}
    const q=s=>o.querySelector(s),on=s=>{const x=q(s);return !!(x&&x.checked)},{cHit,aHit,svc}=o._x;let n=0;
    if(cHit&&on('[data-pb="link"]')){j.clientId=cHit.id;j.client={name:cHit.name||'',phone:cHit.phone||'',email:cHit.email||''};n++}
    if(aHit&&on('[data-pb="alink"]')){j.realtorId=aHit.id;j.realtor={...(j.realtor||{}),name:aHit.name||'',email:aHit.email||'',phone:aHit.phone||'',company:aHit.company||''};n++}
    const NP={c:[],a:[]};
    rows.forEach(([k],i)=>{if(!on(`[data-pbi="${i}"]`))return;const v=q(`[data-pbv="${i}"]`).value.trim();if(!v)return;
      const xm=k.match(/^\+([ca])(\d+)\.(\w+)$/);if(xm){(NP[xm[1]][+xm[2]]=NP[xm[1]][+xm[2]]||{})[xm[3]]=v;return}const p=k.split('.');let t=j;for(const x of p.slice(0,-1))t=t[x]=t[x]||{};if(k==='yearBuilt')setYear(j,v);else t[p[p.length-1]]=v;n++;
      if(k==='client.name'&&j.clientId&&!(cHit&&on('[data-pb="link"]')))delete j.clientId;if(k==='realtor.name'&&j.realtorId&&!(aHit&&on('[data-pb="alink"]')))delete j.realtorId});
    for(const [w,k,L] of [['c','clients2',clients],['a','realtors2',agents]])for(const x of NP[w].filter(Boolean)){const sv=find(L,x.phone,x.email)||(w==='a'&&x.name&&L.find(a=>nl(a.name)===nl(x.name)));
      const P=w==='a'?{name:'',email:'',phone:'',company:'',...x}:{name:'',phone:'',email:'',...x};if(sv&&(!x.name||nl(sv.name)===nl(x.name)||w==='c'))P.id=sv.id;
      if(jClients(j).concat(jAgents(j)).some(y=>(P.email&&nl(y.email)===nl(P.email))||(P.phone&&dg(y.phone)===dg(P.phone)&&dg(P.phone).length===10)))continue;(j[k]=j[k]||[]).push(P);n++}
    if(svc.length&&on('[data-pb="svc"]')){j.services=j.services||[];for(const s of svc)j.services.push({id:s.id,name:s.name,price:s.price});if(j.visit)delete j.visit;n++}
    if(on('[data-pb="notes"]')){const v=q('[data-pb="ntext"]').value.trim(),nk=isQ?'note':'notes';if(v&&!(j[nk]||'').includes(v)){j[nk]=[j[nk],v].filter(x=>(x||'').trim()).join('\n');n++}}
    o.remove();if(!n){toast('Nothing filled in');return}S.jobDirty=true;if(isQ)qSaveSoon();await rerender();
    toast(isQ?'Filled in. Check the quote.':`Filled in. Check it, then tap ${S.jobNew?'Book it':'Save'}.`);
    if(j.address&&OFF.mapsKey&&!has(j.travelManual)&&(!has(j.miles)||j.milesFor&&j.milesFor!==addrOf(j))&&navigator.onLine)fillMiles(true)})}
function insChips(j){return `<div class="f fld"><span>Inspectors <span class="muted" style="font-weight:400">(${jIns(j).length>1?'the first is the lead; both can work on the inspection together':'tap another one to add a second inspector'})</span></span>${OFF.inspectors.length?`<div class="qchips">${OFF.inspectors.map(x=>{const on=jIns(j).includes(x.id),lead=on&&jIns(j).length>1&&jIns(j)[0]===x.id;return `<button type="button" class="qchip ichip${on?' on':''}" data-a="o-jins" data-id="${x.id}" aria-pressed="${on}" style="${on?`background:${x.color};border-color:${x.color};color:${inkOn(x.color)}`:''}"><span class="dot" style="background:${x.color}"></span>${esc(x.name||'(no name)')}${lead?' · lead':on&&jIns(j).length>1?' · second':''}</button>`}).join('')}</div>`
     :'<div class="muted">Add your inspectors under More &gt; Company and people so each one gets a color and a Google Calendar. <button class="linkbtn" data-a="o-offset" data-st="st-insp">Add inspectors</button></div>'}</div>`}
function accCard(j){accShown=accState(j);return `<div class="card" id="jaccess" data-ck="access"><div class="row" style="gap:8px"><b class="grow">Access</b><span id="jaccst">${accPill(j)}</span></div>
   <div class="muted">Once the seller or listing agent confirms how to get in, tap how. It then shows in full color on the calendar instead of half red. If the day or time changes, it has to be confirmed again.</div>
   <div id="jaccmv">${accMvHTML(j)}</div><div id="jaccbt">${AB.html('acc',j)}</div>
   ${S.accNote||(j.access&&j.access.note)?`<label class="f">Access note (code, lockbox, showing time, gate…)<textarea data-j="access.note" id="jaccnote" rows="3" placeholder="Paste the code or access instructions">${esc((j.access&&j.access.note)||'')}</textarea></label>
     <div class="muted">Shown on the calendar and at the top of the Google Calendar event.</div>`:'<button class="btn small" data-a="o-accnote" style="align-self:flex-start">+ Add note</button>'}
   ${utilsHTML(j)}${WSL.utilHTML(j)}</div>`}
/* Miles from the office stay off the booking screen until a Google Maps key is saved (Jacob 2026-12-29). Only the boxes are hidden: miles already on a job stay
   on it and still count for its travel fee and the mileage log. */
const mapsOn=()=>!!(OFF.mapsKey||'').trim();
async function vJob(){if(S.jobReload){const x=await DB.get('jobs',S.jobReload);S.jobReload='';if(x)S.job=JSON.parse(JSON.stringify(x))}const all=await DB.view('jobs');if(!S.jobNew)accStamp(S.job,S.job);if(isPick(S.job))return vPick(all);const j=S.job,ins=insOf(j),f=(k,l,t='text',ph='')=>`<label class="f">${l}<input type="${t}" data-j="${k}" value="${esc(k.split('.').reduce((o,x)=>o&&o[x],j)??'')}" placeholder="${esc(ph)}" ${t==='number'?'inputmode="decimal" step="any"':''}></label>`;
  const durs=[60,90,120,150,180,210,240,300,360,480];if(!durs.includes(+j.dur))durs.push(+j.dur);durs.sort((a,b)=>a-b);
  const insp=j.inspectionId&&await DB.get('inspections',j.inspectionId);const p=j.pay||(j.pay={status:'unpaid'});
  const more=[];for(const id of j.moreInsp||[]){const x=await DB.get('inspections',id);more.push(x?{id,name:x.templateName}:{id,name:''})}
  return topbar(j.visit?(S.jobNew?'Book property visit':'Property visit'):S.jobNew?(j.hold?'Hold a time':j.reOf?'Book re-inspection':'Book inspection'):(j.reOf?'Re-inspection':'Inspection job'),j.address||'')+`<div class="${dsClass()}">${daySide(j,all)}<main>
  ${slotBar(j)}${LK.note(j)}
  ${j.status!=='cancelled'?`<button class="btn pastebtn" data-a="o-paste">&#128203; Paste a text message${S.jobNew?' to fill this in':''}</button>`:''}
  ${slotOn(j)&&j.hold?'<div class="banner">Blocks this time on the calendar. A name or address is optional and can be added later.</div>':j.hold&&!j.online&&j.status!=='cancelled'?'<div class="banner">This time slot is <b>on hold</b>. It blocks the time on the calendar. Fill in the details when you get them, then tap <b>Confirm booking</b>.</div>':''}
  ${j.status==='cancelled'?'<div class="banner">This job is cancelled. It is not on Google Calendar. Tap <b>Restore job</b> at the bottom to book it again.</div>':''}
  ${j.visit?`<label class="card row" style="gap:8px;align-items:center;flex-direction:row"><input type="checkbox" data-jvisit ${j.visit?'checked':''}> <span><b>Property visit</b><br><span class="muted">For when the client decides what they want on site. Add the services later, then untick this.</span></span></label>`:''}
  ${WEB.banner(j)}
  ${S.jobNew?'':needCard(j)}
  ${S.jobNew?'':OMW.btn(j)}
  <div class="card" data-ck="when"><b>When</b><div class="grid2">${dateBox(j)}${f('start','Start time','time')}</div>
   <label class="f">How long<select data-j="dur">${durs.map(m=>`<option value="${m}" ${+j.dur===m?'selected':''}>${durText(m)}</option>`).join('')}</select></label>
   ${insChips(j)}
   <div id="jclash">${await clashHTML(j,all)}</div></div>
  <div class="card" data-ck="prop"><b>Property</b>${f('address','Address','text','123 County Rd 4')}${CSZ.html(j.city,'data-j="city"')}
   ${mapsOn()?`<div class="row" style="align-items:flex-end"><div class="grow">${f('miles','Miles from the office (one way)','number','e.g. 32')}</div><button class="btn" data-a="o-miles">&#128663; Get miles</button></div>
   <div class="muted" id="jmilesnote">${j.mins?`About ${durText(j.mins)} drive from the office. `:''}Miles fill in from Google Maps when you enter the address.</div>`:''}
   ${jIns(j).length>1&&(mapsOn()||has(j.miles))?`<div class="f fld" id="jdrove" style="margin-top:8px"><span>Who drove <span class="muted" style="font-weight:400">(each one gets the round trip in their own mileage log)</span></span><div class="qchips">${jIns(j).map(id=>{const x=inspById(id)||{},on=jDrivers(j).includes(id),c=inspColor(id);return `<button type="button" class="qchip ichip${on?' on':''}" data-a="o-jdrove" data-id="${esc(id)}" aria-pressed="${on}" style="${on?`background:${c};border-color:${c};color:${inkOn(c)}`:''}"><span class="dot" style="background:${c}"></span>${esc(x.name||'(no name)')}</button>`}).join('')}</div><div class="muted">Rode together? Untap the one who rode along.</div></div>`:''}
   <div class="grid2">${f('yearBuilt','Year built','number','e.g. 1978')}${f('sqft','Square feet','number','e.g. 1850')}</div>
   ${(S.job.address||'').trim()?`<a class="btn" href="${navURL(addrOf(S.job))}" target="_blank" rel="noopener" style="width:100%;text-decoration:none;text-align:center">&#128663; Navigate (Google Maps)</a>`:''}
   ${ZP.html()}</div>
  ${accCard(j)}
  <div class="card" data-ck="client"><b>Client</b>${FLN.html((j.client||{}).name,'data-j="client.name"')}<div class="qchips" id="csugg"></div>
   <div class="grid2">${f('client.phone','Phone','tel')}${f('client.email','Email','email')}</div>
   ${j.clientId?`<div class="muted">Saved client. Changes here also update the client's card. <button class="linkbtn" data-a="o-cunlink">Make this a new client instead</button></div>`:''}
   ${xPeopleHTML(j,f,'clients2')}${LSRC.html(j)}</div>
  <div class="card" data-ck="agent"><b>Real estate agent</b>${FLN.html((j.realtor||{}).name,'data-j="realtor.name"',{ag:1,find:1})}<div id="rsugg"></div>
   <div class="grid2">${f('realtor.email','Email','email')}${f('realtor.phone','Phone','tel')}</div>${f('realtor.company','Brokerage','text','optional')}
   ${j.realtorId?`<div class="muted">Saved agent. <button class="linkbtn" data-a="o-runlink">Make this a new agent instead</button></div>`:''}
   ${xPeopleHTML(j,f,'realtors2',true)}
   ${(j.realtor||{}).name?`<label class="row" style="gap:8px;align-items:center;margin-top:6px"><input type="checkbox" data-jchk="agentCopy" ${agCopyOn(j,j.realtorId&&await DB.get('realtors',j.realtorId))?'checked':''}> Send ${esc(j.realtor.name.split(' ')[0])} a copy of the report</label>`:''}
   ${j.repSent?`<div class="muted">&#9993; Report emailed ${esc(new Date(j.repSent.at).toLocaleString([],{dateStyle:'medium',timeStyle:'short'}))} to ${esc([j.repSent.to,j.repSent.cc].filter(Boolean).join(' and '))}.</div>`:''}</div>
  <div class="card" data-ck="svc"><b>Services and price</b>
   ${WSL.loanHTML(j)}
   <div class="qchips">${OFF.services.map(s=>`<button type="button" class="qchip${(j.services||[]).some(x=>x.id===s.id)?' on':''}" data-a="o-svc" data-id="${s.id}">${esc(s.name)} · ${money(s.price)}</button>`).join('')}<button type="button" class="qchip add" data-a="o-custom">+ Other item</button></div>
   ${svcRowsHTML(j)}
   ${await dscJobHTML(j)}
   ${handHTML(j,f)}
   ${bkOf().tax.on||taxRateOf(j)?f('taxRate',`${esc(bkOf().tax.name||'Sales tax')} % on this job (blank = none)`,'number',bkOf().tax.rate||'7'):''}
   <div id="jsum" class="jsum">${jobSumHTML(j)}</div></div>
  ${can('pay')?`  <div class="card" data-ck="pay"><b>Payment</b>
   ${billsOf(j).length?`<div class="row" style="gap:8px"><b class="grow">Client's invoice</b><span class="price">${money(billTotal(j,'main'))}</span></div>`:''}
   <div class="seg">${[['unpaid','Unpaid'],['partial','Part paid'],['paid','Paid']].map(([k,l])=>`<button class="${p.status===k?'on':''}" data-a="o-pay" data-v="${k}">${l}</button>`).join('')}</div>
   ${p.status!=='unpaid'?`<div class="seg">${PAYM.map(m=>`<button class="${p.method===m?'on':''}" data-a="o-pm" data-v="${m}">${m}</button>`).join('')}</div>
    <div class="grid2">${f('pay.amount','Amount paid','number',money(billTotal(j,'main')))}${f('pay.date','Date paid','date')}</div>${f('pay.note','Payment note (receipt or transaction number)','text','optional')}`:'<div class="muted">Mark it paid once the Square or PayPal payment comes in.</div>'}
   ${payMoreHTML(j,'main')}
   ${jobDue(j)>0&&j.date?`<div class="muted">Invoice ${esc(rcptNo(j))} · due by ${esc(fmtDate(jDueDate(j)))}${pastDue(j)?` · <b style="color:var(--bad)">${daysLate(j)} day${daysLate(j)===1?'':'s'} past due</b>`:''}</div>`:j.invNo?`<div class="muted">Invoice ${esc(j.invNo)}</div>`:''}
   ${j.void?`<div class="anwarn">Voided ${esc(new Date(j.void.at).toLocaleDateString())} by ${esc(j.void.by||'')}. It stays in your records.</div>`:''}
   <label class="row muted" style="gap:8px;align-items:center"><input type="checkbox" data-rin="main" ${j.rcptOff?'':'checked'}> Put this receipt in the inspection report</label>
   <div class="row"><button class="btn grow" data-a="o-receipt" data-b="main">${billIsReceipt(j,'main')?'Receipt':'Invoice / receipt'}</button><button class="btn grow" data-a="o-confirm">Email confirmation</button></div>
   ${billsOf(j).map((b,bi)=>{const bp=b.pay||{};return `<div class="tplsec" style="margin-top:10px"><div class="row" style="gap:8px"><b class="grow">Invoice ${bi+2}: ${esc(billToLbl(b))}</b><span class="price">${money(billTotal(j,b.id))}</span><button class="mini" data-a="o-billdel" data-b="${b.id}" data-x2="this invoice" title="Tap twice to remove" aria-label="Remove this invoice" style="color:var(--bad)">&times;</button></div>
     <div class="seg" role="group" aria-label="Who pays this invoice">${BILLTO.map(([k,l])=>`<button type="button" class="${(b.to||{}).kind===k?'on':''}" data-a="o-billto" data-b="${b.id}" data-v="${k}">${l}</button>`).join('')}</div>
     ${f(`bills.${bi}.to.name`,'Name','text',(b.to||{}).kind==='seller'?'Seller name':'Name')}<div class="grid2">${f(`bills.${bi}.to.phone`,'Phone','tel')}${f(`bills.${bi}.to.email`,'Email','email')}</div>
     <label class="f">Mailing address (optional)<textarea data-j="bills.${bi}.to.addr" rows="2">${esc((b.to||{}).addr||'')}</textarea></label>
     <div class="muted">What goes on this invoice (tap to move it off the client's invoice)</div>
     <div class="qchips">${jobLines(j).filter(l=>!l.of).map(l=>{const o=billFor(j,l.k),on=!!o&&o.id===b.id;return `<button type="button" class="qchip${on?' on':''}" data-a="o-billitem" data-b="${b.id}" data-k="${esc(l.k)}" aria-pressed="${on}">${esc(l.n)} · ${money(l.v)}${o&&!on?` (invoice ${billsOf(j).indexOf(o)+2})`:''}</button>`}).join('')}</div>
     <div class="seg">${[['unpaid','Unpaid'],['partial','Part paid'],['paid','Paid']].map(([k,l])=>`<button class="${(bp.status||'unpaid')===k?'on':''}" data-a="o-bpay" data-b="${b.id}" data-v="${k}">${l}</button>`).join('')}</div>
     ${bp.status&&bp.status!=='unpaid'?`<div class="seg">${PAYM.map(m=>`<button class="${bp.method===m?'on':''}" data-a="o-bpm" data-b="${b.id}" data-v="${m}">${m}</button>`).join('')}</div>
      <div class="grid2">${f(`bills.${bi}.pay.amount`,'Amount paid','number',money(billTotal(j,b.id)))}${f(`bills.${bi}.pay.date`,'Date paid','date')}</div>`:''}
     ${payMoreHTML(j,b.id)}
     <label class="row muted" style="gap:8px;align-items:center"><input type="checkbox" data-rin="${b.id}" ${b.inReport?'checked':''}> Put this receipt in the inspection report</label>
     <button class="btn" data-a="o-receipt" data-b="${b.id}">${billIsReceipt(j,b.id)?'Receipt':'Invoice / receipt'}</button></div>`}).join('')}
   <button class="btn" data-a="o-billadd" style="margin-top:6px">+ Separate invoice for someone else</button>
   <div class="muted">For example a termite inspection the seller pays for. Pick what goes on it; it comes off the client's invoice and gets its own receipt.</div></div>`:`<div class="card" data-ck="pay"><div class="row" style="gap:8px"><b class="grow">Payment</b>${payPill(j)}</div><div class="muted">Your role can't record payments or open invoices.</div></div>`}
  <div class="card" data-ck="agree"><b>Agreement</b>
   ${j.agree&&j.agree.at||j.status==='cancelled'?'':`<div class="f fld"><span>${agIdsForJob(j).length>1?'Agreements':'Agreement'} to sign</span>${agUsed(agIdsForJob(j),'o-jag')}<div class="muted">${j.agreeIds&&j.agreeIds.length?'Picked by hand. <button type="button" class="linkbtn" data-a="o-jagauto">Pick by service again</button>':'Picked from the services on this job.'}${agIdsForJob(j).length>1?' The client signs them together, with one signature.':''}</div></div>`}
   <div class="row" style="gap:6px">${j.agree&&j.agree.at?`<span class="pill ok">Agreement signed</span><span class="muted">by ${esc(j.agree.name)}, ${esc(new Date(j.agree.at).toLocaleString([],{dateStyle:'medium',timeStyle:'short'}))}</span>`:'<span class="pill warn">Agreement not signed</span>'}</div>
   ${!(j.agree&&j.agree.at)&&ESIGN.waiting(j.id)?`<div class="muted"><span class="pill warn">Waiting for signal</span> The agreement emails to ${esc(((j.client||{}).email||'').trim())} by itself when this device has signal.</div>`:''}
   ${!(j.agree&&j.agree.at)&&j.esign?`<div class="muted">Signing link emailed to ${esc(j.esign.to)} ${esc(new Date(j.esign.sentAt).toLocaleString([],{dateStyle:'medium',timeStyle:'short'}))}. Waiting for the client to sign.</div>${SIGP.openLine(j.esign)}${agOld(j,j.esign)?`<div class="banner agold">The client's link still has the old agreement (${esc(j.esign.ids.map(x=>(agById(x)||{name:'deleted agreement'}).name||'(no name)').join(', '))}). Email the new one so they don't sign the wrong one. The link they already have will then show it too.</div>`:''}`:''}
   ${j.agree&&j.agree.remote?(j.agreeDoc&&j.agreeDoc.mailFail?'<div class="muted">Signed by email link. The signed copy is in the inspection.</div>':'<div class="muted">Signed by email link. The signed copy is in the inspection and was emailed to the client and to the company account.</div>'):''}
   ${j.agree&&j.agree.remote&&j.esign?esDelivHTML(j.agreeDoc,j.esign.token,j.esign.to):''}
   ${j.agree&&j.agree.at?`<div class="row" style="flex-wrap:wrap">${j.agreeDoc&&j.agreeDoc.pdf?`<a class="btn grow" style="text-decoration:none;text-align:center" href="${esc(j.agreeDoc.pdf)}" target="_blank" rel="noopener">&#128196; Open signed PDF (Google Drive)</a>`:''}${EMBEDDED?'':'<button class="btn grow" data-a="o-agpdf">&#11015; Save signed PDF</button>'}</div><div class="muted">${j.agree.remote?'A signed agreement can\'t be switched.':'A signed agreement can\'t be switched. To use a different one, open the inspection, then Pre-inspection agreement, and tap Remove signature.'}</div>`:''}
   ${!(j.agree&&j.agree.at)&&j.status!=='cancelled'?(ESIGN.on()?`<div class="row"><button class="btn grow${j.esign&&!agOld(j,j.esign)?'':' primary'}" data-a="o-esend">${agOld(j,j.esign)?'Email the new agreement':j.esign?'Email the link again':'Email agreement to sign'}</button>${j.esign?'<button class="btn grow" data-a="o-echeck">Check now</button>':''}</div>`
     :'<div class="muted">To have clients sign by email before the inspection, set up Email signing in Office settings.</div>'):''}
   ${!(j.agree&&j.agree.at)&&j.status!=='cancelled'?'<button type="button" class="btn" data-a="agp-open" data-job="1">&#128065; Preview what the client sees</button>':''}
   ${esXHTML(j)}
   ${!S.jobNew&&!(j.agree&&j.agree.at)&&j.status!=='cancelled'&&!(j.inspectionId&&!insp&&!more.length)?'<button class="btn'+(ESIGN.on()&&!j.esign?'':' primary')+'" data-a="o-signnow">Have client sign now</button>':''}</div>
  ${eqJobCard(j)}
  <div class="card" data-ck="insp" data-cks="${esc((()=>{const nm=[insp&&insp.templateName,...more.map(m=>m.name)].filter(Boolean);return S.jobNew?'Not started':nm.length?'Started \u00B7 '+nm.join(', '):j.inspectionId?'Started on another device':'Not started'})())}"><b>Inspection</b>
   ${S.jobNew?'<div class="muted">Save the job first.</div>':insp||more.length?`<div class="row"><button class="btn grow" data-a="o-openinsp" data-id="${insp?insp.id:''}">Open ${esc(insp?insp.templateName:'inspection')}</button></div>
     ${more.map(m=>m.name?`<button class="btn" data-a="o-openinsp" data-id="${m.id}">Open ${esc(m.name)}</button>`:'<div class="muted">Another inspection for this job was started on another device.</div>').join('')}
     <button class="btn" data-a="o-startmore">+ Start another inspection (for example, septic)</button>`
     :j.inspectionId?`<div class="muted">The inspection for this job was started on another device.</div><div class="row">${Sync.on()?`<button class="btn grow primary" data-shr="get" data-id="${esc(j.inspectionId)}">Get it and open</button>`:''}<label class="btn grow" for="shrFile">Open a file from that device</label></div><input type="file" id="shrFile" accept=".json,.txt,application/json,text/plain" hidden>`:`<div class="row"><button class="btn grow primary" data-a="o-startinsp">Start inspection</button></div>
     <div class="muted">Fills in the address, client, date, inspector and fee for you.</div>`}</div>
  ${await visitsCard(j,all)}
  <div class="card"><label class="f">Notes (lockbox, access, pets…)<textarea data-j="notes" rows="3">${esc(j.notes||'')}</textarea></label>${autoCfg().on?`<label style="display:flex;gap:8px;align-items:center;margin-top:6px"><input type="checkbox" data-jnoauto ${j.noAuto?'checked':''} style="width:auto;flex:none"><span>No automatic emails for this job</span></label>`:''}${autoCfg().on&&autoCfg().review.on?`<label style="display:flex;gap:8px;align-items:center;margin-top:6px"><input type="checkbox" data-jnorev ${j.noReview?'checked':''} style="width:auto;flex:none"><span>Don't ask this client for a Google review</span></label>`:''}</div>
  ${S.jobNew?needCard(j):''}
  ${S.jobNew?'':`<div class="row"><button class="btn grow" data-a="o-jcancel">${j.status==='cancelled'?'Restore job':'Cancel job'}</button><button class="btn danger" data-a="o-jdel">Delete</button></div>`}
  ${!S.jobNew&&(j.log||[]).length?`<details class="card"><summary style="font-weight:600;cursor:pointer">Change history (${j.log.length})</summary><div class="lglist">${j.log.slice().reverse().map(e=>logLi(e)).join('')}</div></details>`:''}
  ${j.ev&&!S.jobNew?`<div class="muted">On Google Calendar${ins?' in '+esc(ins.name)+"'s calendar":''}.${j.calDirty?' Changes are waiting to sync.':''}</div>`:''}
  </main></div><nav class="stickybar"><button class="btn" data-a="back">Close</button>${slotOn(j)&&j.hold?'<button class="btn primary" data-a="o-jhold">Hold this time</button></nav>':`${(S.jobNew||j.hold)&&j.status!=='cancelled'?`<button class="btn" data-a="o-jhold">${j.hold?'Save hold':'Save as hold'}</button>`:''}<button class="btn primary" data-a="o-jsave">${S.jobNew||j.hold?(j.hold?'Confirm booking':'Book it'):'Save'}</button></nav>`}`}
/* Booking warnings: the inspector is busy or off at that time (clash), or there is not enough time to drive between visits (tight) */
/* Radon pickup, re-inspections, and the first inspection (for a re-inspection) */
async function visitsCard(j,all){all=all||await DB.view('jobs');const h=pkHours(j),pk=all.find(x=>isPick(x)&&x.parentId===j.id),re=all.filter(x=>isJob(x)&&x.reOf===j.id).sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start)),orig=j.reOf&&all.find(x=>x.id===j.reOf);
  const parts=[];
  if(j.reOf)parts.push(`<div class="muted">This is a re-inspection${orig?' of':'. The first inspection was deleted.'}</div>${orig?`<div class="list">${jobLi(orig,true)}</div>`:''}`);
  if(h||pk)parts.push(`<div class="row" style="gap:8px"><b class="grow">Radon pickup</b>${pk?accPill(pk):''}</div>`+
    (pk?`<div class="list">${jobLi(pk,true)}</div><div class="muted">${pk.auto?`Set ${h} hours after the start, and moves with this job until you change it. `:'Moved by hand, so it stays put when this job moves. '}Tap it to change the time, inspector or access.</div>${clashes(pk,all).length||tightGaps(pk,all).length?await clashHTML(pk,all):''}`
     :h&&j.noPick?`<div class="muted">No pickup visit for this job.</div><button class="btn small" data-a="o-pkadd" style="align-self:flex-start">+ Add pickup visit</button>`
     :h?`<div class="muted">A ${durText(30)} pickup visit is added ${h} hours after the start (${(()=>{const d=new Date(jobStart(j).getTime()+h*36e5);return shortDay(ymd(d))+' at '+t12(pad2(d.getHours())+':'+pad2(d.getMinutes()))})()}) when you ${S.jobNew?'book':'save'}, with ${esc((inspById(jIns(j)[0])||{}).name||'the lead inspector')}. You can change it after.</div>`:''));
  if(re.length)parts.push(`<b>Re-inspections</b><div class="list">${re.map(x=>jobLi(x,true)).join('')}</div>`);
  if(!S.jobNew&&isJob(j)&&j.status!=='cancelled')parts.push(`<button class="btn" data-a="o-reinsp">&#8635; Book re-inspection</button><div class="muted">Makes a new job at this address with the same client, agent and inspector. You pick the date.</div>`);
  return parts.length?`<div class="card" id="jvisits">${parts.join('')}</div>`:''}
/* The radon pickup visit: when, who, and access */
async function vPick(all){const j=S.job,par=j.parentId&&await DB.get('jobs',j.parentId),c=j.client||{},f=(k,l,t='text')=>`<label class="f">${l}<input type="${t}" data-j="${k}" value="${esc(j[k]??'')}"></label>`;
  const durs=[15,30,45,60,90];if(!durs.includes(+j.dur))durs.push(+j.dur);durs.sort((a,b)=>a-b);
  return topbar('Radon pickup',j.address||'')+`<div class="${dsClass()}">${daySide(j,all)}<main>
  ${j.status==='cancelled'?`<div class="banner">This pickup is cancelled${par&&par.status==='cancelled'?' because the inspection job is cancelled':''}. It is not on Google Calendar.</div>`:''}
  <div class="card" data-ck="when"><b>When</b><div class="grid2">${dateBox(j)}${f('start','Start time','time')}</div>
   <label class="f">How long<select data-j="dur">${durs.map(m=>`<option value="${m}" ${+j.dur===m?'selected':''}>${durText(m)}</option>`).join('')}</select></label>
   ${insChips(j)}<div id="jclash">${await clashHTML(j,all)}</div>
   ${j.auto&&par?'<div class="muted">Moves with the inspection job until you change the date or time here.</div>':''}</div>
  ${accCard(j)}
  ${par&&accOK(par)&&!(j.access&&j.access.how===par.access.how&&(j.access.note||'')===(par.access.note||''))?`<button class="btn" data-a="o-pkacc">Use the same access as the inspection (${esc(accLbl(par))})</button>`:''}
  <div class="card"><b>Property</b><div>${esc(addrOf(j)||'(no address)')}</div><div class="muted">${[c.name,c.phone].filter(Boolean).map(esc).join(' · ')}</div>
   ${par?`<div class="list">${jobLi(par,true)}</div>`:'<div class="muted">The inspection job for this pickup was deleted.</div>'}</div>
  <div class="card"><label class="f">Notes<textarea data-j="notes" rows="3" placeholder="Where the monitor is, gate code…">${esc(j.notes||'')}</textarea></label></div>
  <div class="row"><button class="btn grow" data-a="o-jcancel">${j.status==='cancelled'?'Restore pickup':'Cancel pickup'}</button><button class="btn danger" data-a="o-jdel">Delete</button></div>
  ${(j.log||[]).length?`<details class="card"><summary style="font-weight:600;cursor:pointer">Change history (${j.log.length})</summary><div class="lglist">${j.log.slice().reverse().map(e=>logLi(e)).join('')}</div></details>`:''}
  ${j.ev?`<div class="muted">On Google Calendar.${j.calDirty?' Changes are waiting to sync.':''}</div>`:''}
  </main></div><nav class="stickybar"><button class="btn" data-a="back">Close</button><button class="btn primary" data-a="o-jsave">Save</button></nav>`}
async function clashHTML(j,all){all=all||await DB.view('jobs');const c=clashes(j,all),t=tightGaps(j,all);
  if(!EMBEDDED&&(OFF.mapsKey||'').trim()&&navigator.onLine){const miss=nearVisits(j,all).filter(v=>addrOf(v.from)&&addrOf(v.to)&&dtGet(addrOf(v.from),addrOf(v.to))==null);
    if(miss.length)Promise.all(miss.map(v=>dtFetch(addrOf(v.from),addrOf(v.to)))).then(r=>{if(r.some(Boolean)&&S.job&&S.job.id===j.id)clashHTML(S.job).then(h=>{const el=document.getElementById('jclash');if(el)el.innerHTML=h})})}
  return slotWhy(j)+(c.length?`<div class="banner">${c.map(esc).join('<br>')}</div>`:'')+(t.length?`<div class="banner tight">${t.map(g=>'&#9201; '+esc(gapText(g))).join('<br>')}</div>`:'')}
function clashes(j,all){const ids=jIns(j);if(!ids.length||!j.date||j.status==='cancelled')return [];const a=jobStart(j),b=jobEnd(j),out=[];
  for(const x of all){if(x.id===j.id||x.status==='cancelled')continue;
    if(isOff(x)){if(!ids.includes(x.insp)||!offDays(x).includes(j.date))continue;
      if(!x.allDay){const xs=jobStart({...x,date:j.date}),xe=jobEnd({...x,date:j.date});if(!(xs<b&&xe>a))continue}
      out.push(`${(inspById(x.insp)||{}).name||'This inspector'} is off ${x.allDay?'all day':`${t12(x.start)}–${endT(x)}`}${x.note?' ('+x.note+')':''}`);continue}
    const sh=jIns(x).filter(y=>ids.includes(y));if(!sh.length||x.date!==j.date||!(jobStart(x)<b&&jobEnd(x)>a))continue;
    out.push(`${sh.map(y=>(inspById(y)||{}).name||'Inspector').join(' & ')} already ${sh.length>1?'have':'has'} ${t12(x.start)}–${endT(x)} ${isWork(x)?`for ${workName(x)}`:`at ${isPick(x)?'the radon pickup at ':''}${x.address||'(no address)'}`}`)}
  return out}

/* Clients and agents */
/* Email the report: opens the email app with the client in To and the agent in CC (the report file is attached by hand) */
async function jobOfInsp(i){if(i.jobId){const j=await DB.get('jobs',i.jobId);if(j)return j}return (await DB.all('jobs')).find(j=>j.inspectionId===i.id||(j.moreInsp||[]).includes(i.id))||null}
async function repMailDlg(i){const j=await jobOfInsp(i),c=(j&&j.client)||{},r=(j&&j.realtor)||{},ag=j&&j.realtorId?await DB.get('realtors',j.realtorId):null,I=i.info||{},sv=v=>Array.isArray(v)?v.join(', '):String(v||'');
  const to=(j&&pEmails(jClients(j)))||sv(I.email),nm=(j&&cFirsts(j))||sv(I.client),addr=j?addrOf(j):[sv(I.address),sv(I.city)].filter(Boolean).join(', '),rEm=[r.email||(ag&&ag.email)||'',...(j?(j.realtors2||[]).map(x=>(x.email||'').trim()):[])].filter(Boolean).join(','),cc0=j?agCopyOn(j,ag):!!rEm;
  const P=j?[...jClients(j).map((x,k)=>({w:'to',name:x.name,email:String(x.email||'').trim(),role:k?'Client '+(k+1):'Client'})),...jAgents(j).map((x,k)=>({w:'cc',name:x.name,company:x.company,email:String(x.email||(k===0&&ag&&ag.email)||'').trim(),role:k?'Agent '+(k+1):'Agent'}))]:[];
  const body=`${nm?'Hi '+(j?nm:nm.split(/[ ,&]/)[0]):'Hello'},\n\nThank you for choosing ${REP.company||'us'}. Your inspection report for ${addr||'the property'} is attached.\n\nPlease read the whole report, including the Summary, and call me with any questions.\n\n${[REP.inspectorName,REP.company,REP.phone].filter(Boolean).join('\n')}`;
  const o=document.createElement('div');o.className='overlay';o.innerHTML=`<form class="dialog" style="max-width:560px"><b>Email the report</b>
    ${P.length?`<div><b style="font-size:14px">Who gets it</b>${P.map((x,k)=>`<label class="rmp"><input type="checkbox" data-rp="${k}" ${x.email&&(x.w==='to'||cc0)?'checked':''} ${x.email?'':'disabled'}><span class="grow"><b>${esc(x.name||x.email||'(no name)')}</b> <span class="muted">${esc(x.role)}${x.company?' · '+esc(x.company):''}</span><br><span class="muted">${x.email?esc(x.email)+(x.w==='cc'?' (copy)':''):'No email saved'}</span></span></label>`).join('')}
     <label class="f" style="margin-top:6px">Someone else (optional)<input type="email" multiple id="rm_more" placeholder="name@email.com"></label></div>`:`
    <label class="f">To (client)<input type="email" multiple id="rm_to" value="${esc(to)}" placeholder="client@email.com"></label>
    ${r.name||rEm?`<label class="row" style="gap:8px;align-items:center"><input type="checkbox" id="rm_ccon" ${cc0?'checked':''}> Copy the agent${r.name?', '+esc(r.name):''}${r.company?' ('+esc(r.company)+')':''}</label>
    <label class="f">Agent email (CC)<input type="email" multiple id="rm_cc" value="${esc(rEm)}" placeholder="agent@email.com"></label>`:'<div class="muted">No agent on this job.</div>'}`}
    <label class="f">Subject<input type="text" id="rm_sub" value="${esc('Inspection report: '+(addr||'your property'))}"></label>
    <label class="f">Message<textarea id="rm_body" rows="8">${esc(body)}</textarea></label>
    <div class="muted">Your email app opens with this filled in. Attach the report PDF you saved, then send.</div>
    <div class="row" style="flex-wrap:wrap"><button type="button" class="btn grow" data-x>Cancel</button>${EMBEDDED?'':'<button type="button" class="btn grow" data-pdf>Save PDF first</button>'}<button class="btn primary grow">Open email</button></div></form>`;
  document.body.appendChild(o);const q=x=>o.querySelector(x);
  q('[data-x]').onclick=()=>o.remove();
  if(q('[data-pdf]'))q('[data-pdf]').onclick=async()=>{try{await exportPDF(i)}catch(err){toast('PDF failed: '+err.message)}};
  q('form').onsubmit=async ev=>{ev.preventDefault();let T,C,on;
    if(P.length){const pk=P.filter((x,k)=>{const c=q(`[data-rp="${k}"]`);return c&&c.checked&&x.email});T=[...pk.filter(x=>x.w==='to').map(x=>x.email),...q('#rm_more').value.split(/[,;\s]+/).filter(Boolean)].join(',');C=pk.filter(x=>x.w==='cc').map(x=>x.email).join(',');on=pk.some(x=>x.w==='cc')}
    else{T=q('#rm_to').value.trim();on=q('#rm_ccon')?q('#rm_ccon').checked:false;C=on&&q('#rm_cc')?q('#rm_cc').value.trim():''}
    if(!T&&!C){toast(P.length?'Tick someone to send it to':'Type the client\'s email');return}
    if(!T&&!C){toast('Type the client\'s email');return}o.remove();
    location.href=`mailto:${encodeURIComponent(T)}?${C?'cc='+encodeURIComponent(C)+'&':''}subject=${encodeURIComponent(q('#rm_sub').value)}&body=${encodeURIComponent(q('#rm_body').value)}`;
    if(i.test||i.example)return;const rec={at:Date.now(),to:T,cc:C,by:WHO()};
    if(j){const x=await DB.get('jobs',j.id);if(x){x.repSent=rec;if(q('#rm_ccon')||P.some(p=>p.w==='cc'&&p.email))x.agentCopy=on;await putO('jobs',x)}}
    i.repSent=rec;if(S.insp&&S.insp.id===i.id){S.insp.repSent=rec;await saveInsp();await rerender()}else await DB.put('inspections',i)};
  setTimeout(()=>{const f=q('#rm_to');if(f)f.focus()},50)}
/* Does this job's agent get a copy of the report? The job's own tick wins, else the agent card's setting (on by default) */
const agCopyOn=(j,ag)=>j.agentCopy!==undefined?!!j.agentCopy:!(ag&&ag.noCopy);
/* Referral numbers for one agent's jobs (cancelled jobs already left out) */
function agStats(js,yr=today().slice(0,4)){const t=today(),done=js.filter(j=>(j.date||'')<=t),y=js.filter(j=>(j.date||'').startsWith(yr));
  return {n:js.length,yr:y.length,tot:js.reduce((s,j)=>s+jobTotal(j),0),yrTot:y.reduce((s,j)=>s+jobTotal(j),0),last:done.map(j=>j.date).sort().pop()||'',up:js.filter(j=>(j.date||'')>t).length,sent:js.filter(j=>j.repSent&&j.repSent.cc).length,done:done.length}}
/* Clients & agents opens with the last 30 days (Jacob 2026-12-26): added, or with a job or quote dated or made since then (coming up counts too).
   Search always looks at everyone. Long lists show CRMAX names until "Show all". */
const CRMAX=200;
async function vCrm(){const tab=S.crmTab||'clients',q=(S.crmQ||'').toLowerCase(),jobs=await DB.view('jobs');
  const every=await DB.view(tab),list=every.filter(x=>!q||[x.name,x.email,x.phone,x.company].some(v=>String(v||'').toLowerCase().includes(q)));
  const key=tab==='clients'?'clientId':'realtorId';
  const byC=new Map(),xk=tab==='clients'?'clients2':'realtors2';for(const j of jobs)if(j.status!=='cancelled')for(const id of new Set([j[key],...(j[xk]||[]).map(x=>x.id)].filter(Boolean))){if(!byC.has(id))byC.set(id,[]);byC.get(id).push(j)}
  const AG=tab==='realtors',yr=today().slice(0,4),stM=new Map(),st=x=>{let g=stM.get(x.id);if(!g)stM.set(x.id,g=agStats(byC.get(x.id)||[],yr));return g},srt=AG?S.agSort||'jobs':NSORT.get();
  NSORT.by(list,srt==='last'?'last':'name');
  if(AG&&srt!=='name'&&srt!=='last')list.sort((a,b)=>{const A=st(a),B=st(b);return srt==='year'?B.yr-A.yr||B.n-A.n:srt==='recent'?(B.last||'').localeCompare(A.last||''):B.n-A.n||B.yr-A.yr});
  const t30=Date.now()-30*864e5,d30=ymd(new Date(t30)),qd=new Set((await DB.view('quotes')).filter(x=>x[key]&&Math.max(x.createdAt||0,x.sentAt||0)>=t30).map(x=>x[key]));
  const isNew=x=>(x.createdAt||0)>=t30||qd.has(x.id)||(byC.get(x.id)||[]).some(j=>(j.date||'')>=d30||(j.createdAt||0)>=t30);
  const part=S.crmAll?list:q?list:list.filter(isNew),shown=S.crmAll?part:part.slice(0,CRMAX),w=tab==='clients'?'clients':'agents',N=n=>n.toLocaleString();
  const note=!every.length||(q&&shown.length===part.length)?'':S.crmAll?`All ${N(list.length)} ${w}.`:q?`Showing ${N(shown.length)} of ${N(part.length)} matches. Keep typing to narrow it down.`:`Last 30 days: ${N(part.length)} of ${N(every.length)} ${w}${shown.length<part.length?`, first ${CRMAX} shown`:''}. Search finds everyone.`;
  const rows=shown.map(x=>{const js=byC.get(x.id)||[],g=st(x);return `<button class="li" data-a="o-copen" data-k="${tab}" data-id="${x.id}"><div class="grow"><div class="t">${esc(x.name||'(no name)')}</div>
    <div class="muted">${[x.company,x.phone,x.email].filter(Boolean).map(esc).join(' · ')}</div>${AG&&g.n?`<div class="muted" style="font-size:13px">${g.yr} this year · last job ${esc(shortDay(g.last))}${g.up?` · ${g.up} coming up`:''}</div>`:''}</div><div style="text-align:right"><span class="count">${js.length} job${js.length===1?'':'s'}</span>${AG&&js.length?`<div class="count">${money(g.tot)}</div>`:''}</div></button>`}).join('');
  const agAll=AG?agStats([...byC.values()].flat(),yr):null,agN=AG?list.filter(x=>st(x).yr).length:0;
  return oTop('Clients & agents')+`<main>
   <div class="seg"><button class="${tab==='clients'?'on':''}" data-a="o-crmtab" data-v="clients">Clients</button><button class="${tab==='realtors'?'on':''}" data-a="o-crmtab" data-v="realtors">Real estate agents</button></div>
   <input type="search" data-crmq value="${esc(S.crmQ||'')}" placeholder="Search by name, phone or email">
   ${AG?`<div class="card"><b>Agent referrals in ${yr}</b><div class="agstats">${[[agAll.yr,'jobs from agents'],[agN,'agents sent jobs'],[money(agAll.yrTot),'from agent jobs']].map(([v,l])=>`<div><div class="v">${v}</div><div class="muted">${l}</div></div>`).join('')}</div></div>
   <div class="seg" role="group" aria-label="Sort agents">${[['jobs','Most jobs'],['year','This year'],['recent','Recent'],['last','Last name'],['name','First name']].map(([k,l])=>`<button class="${srt===k?'on':''}" data-a="o-agsort" data-v="${k}" aria-pressed="${srt===k}">${l}</button>`).join('')}</div>`:`<div class="seg" role="group" aria-label="Sort clients"><span class="muted" style="align-self:center">Sort by</span>${[['last','Last name'],['name','First name']].map(([k,l])=>`<button class="${srt===k?'on':''}" data-a="o-clisort" data-v="${k}" aria-pressed="${srt===k}">${l}</button>`).join('')}</div>`}
   ${q?'':await CTF.listCard(tab,jobs)}
   <div class="row"><button class="btn grow" data-a="o-cadd">+ Add ${tab==='clients'?'client':'agent'}</button><label class="btn grow" for="ciFile">Import from a file</label></div>
   <input type="file" id="ciFile" accept=".csv,.vcf,.txt,text/csv,text/vcard,text/x-vcard,text/comma-separated-values" hidden>
   ${list.length?'':`<div class="muted">Have a contact list already? Export it as a CSV file (Google Contacts: Export, Google CSV; Outlook: Export contacts) or a .vcf file from your phone's Contacts app, then tap <b>Import from a file</b>.</div>`}
   <div id="crmres">${note?`<div class="row crmnote"><span class="muted grow">${note}</span>${S.crmAll?`<button class="btn small" data-a="o-crmall" data-v="">Last 30 days</button>`:shown.length<list.length?`<button class="btn small" data-a="o-crmall" data-v="1">Show all</button>`:''}</div>`:''}<div class="list">${rows||`<div class="empty">${q?'No match.':every.length?`No ${w} in the last 30 days.`:tab==='clients'?'No clients yet. They are added when you book an inspection.':'No agents yet. They are added when you book an inspection.'}</div>`}</div>
   ${tab==='realtors'&&list.length?`<div class="muted">The number on the right is how many jobs each agent has sent you, and their total. Cancelled jobs don't count.</div>`:''}</div></main>`}
async function vContact(){const {k,r}=S.contact,isC=k==='clients',f=(key,l,t='text')=>`<label class="f">${l}<input type="${t}" data-ct="${key}" value="${esc(r[key]||'')}"></label>`;
  const js=S.contactNew?[]:(await DB.view('jobs')).filter(j=>j[isC?'clientId':'realtorId']===r.id).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  const tel=(r.phone||'').replace(/[^\d+]/g,'');
  return topbar(isC?'Client':'Real estate agent',r.name||'')+`<main>${byLine(r)}<div class="card">${FLN.html(r.name,'data-ct="name"',{ag:!isC})}<div class="grid2">${f('phone','Phone','tel')}${f('email','Email','email')}</div>${isC?'':f('company','Brokerage')}
   <label class="f">Notes<textarea data-ct="notes" rows="3">${esc(r.notes||'')}</textarea></label>
   ${isC?'':`<label class="row" style="gap:8px;align-items:center"><input type="checkbox" data-ct="noCopy" data-inv ${r.noCopy?'':'checked'}> Send this agent a copy of the report</label><div class="muted" style="margin-top:-4px">When you email a report, this agent is copied (CC) unless you untick it on that job.</div>`}
   ${tel||r.email?`<div class="row">${tel?`<a class="btn grow" href="tel:${esc(tel)}">Call</a><a class="btn grow" href="sms:${esc(tel)}">Text</a>`:''}${r.email?`<a class="btn grow" href="mailto:${esc(r.email)}">Email</a>`:''}</div>`:''}</div>
   ${CTF.card(r)}
   ${!isC&&js.length?(()=>{const g=agStats(js.filter(j=>j.status!=='cancelled'));return `<div class="card"><b>Referrals</b><div class="agstats">${[[g.n,'jobs in all'],[g.yr,'this year'],[money(g.tot),'total'],[g.last?parseYmd(g.last).toLocaleDateString([],{month:'short',day:'numeric'}):'None yet','last job']].map(([v,l])=>`<div><div class="v">${esc(String(v))}</div><div class="muted">${l}</div></div>`).join('')}</div>${g.done?`<div class="muted">${g.sent} of ${g.done} finished jobs had the report emailed with this agent copied.${g.up?` ${g.up} job${g.up===1?'':'s'} coming up.`:''}</div>`:''}</div>`})():''}
   ${isC?await CTF.extra(r,js):''}
   ${js.length?`<h2>Jobs (${js.length})</h2><div class="list">${js.map(j=>jobLi(j,true)).join('')}</div>`:''}
   <div class="row"><button class="btn primary grow" data-a="o-csave">Save</button>${S.contactNew?'':'<button class="btn danger" data-a="o-cdel">Delete</button>'}</div></main>`}

/* Office settings */
/* Office settings card: Stay signed in to Google (src/stay.gs) */
function stayCard(o){const lk=STAY.ready();
  return `<div class="card" id="st-stay"><b>Stay signed in to Google</b>
   <div class="muted">${lk?(STAY.err?`<span style="color:var(--bad)">${esc(STAY.err)}</span>`:'On for this device. Google sign-in renews by itself in the background, even after the app was closed.')
     :STAY.url()?'The script is set up. Tap <b>Link this device</b> on each phone and computer once.':'Without this, Google\'s sign-in lasts an hour and renews on your next tap (a Google window may flash). With it, devices stay signed in for months.'}</div>
   <details ${STAY.url()?'':'open'}><summary style="font-weight:600;cursor:pointer">${STAY.url()?'Setup steps':'How to set it up (10 minutes, on a computer)'}</summary><ol class="muted" style="margin:6px 0;padding-left:20px;line-height:1.6">
    <li>Tap <b>Copy setup script</b>. Signed in to the <b>company</b> Google account, go to <b>script.google.com</b>, click <b>New project</b>, delete what is in the editor and paste.</li>
    <li>In another tab open <b>console.cloud.google.com</b> &gt; <b>APIs &amp; Services</b> &gt; <b>Credentials</b>, click the OAuth client whose ID ends in <b>${esc(Sync.cid().split('-').pop().slice(0,12))}</b>, and copy its <b>Client secret</b>. Paste it between the quotes on the line <b>const CLIENT_SECRET = ''</b>, then click the save icon. Keep the secret private.</li>
    <li>Click <b>Deploy</b>, <b>New deployment</b>, the gear, <b>Web app</b>. Set <b>Execute as: Me</b> and <b>Who has access: Anyone</b>. Click <b>Deploy</b> and allow access (if Google warns, click <b>Advanced</b>, then <b>Go to … (unsafe)</b>; it is your own script).</li>
    <li>Copy the <b>Web app URL</b>, paste it below and tap <b>Test</b>.</li>
    <li>On every phone and computer: tap <b>Link this device</b> and pick the company account. Done; it renews by itself from then on.</li>
    <li>For this to last more than 7 days, the Google sign-in screen must not be in "Testing": in the Cloud console, <b>Google Auth Platform</b> &gt; <b>Audience</b>, it must say <b>Internal</b> or <b>In production</b>.</li></ol></details>
   <div class="row"><button class="btn grow" data-a="o-stgs">Copy setup script</button><button class="btn" data-a="o-stgsdl">Save as file</button></div>
   ${o('stay.url','Web app URL','url','https://script.google.com/macros/s/…/exec','autocapitalize="off" spellcheck="false" autocomplete="off"')}
   <div class="row"><button class="btn" data-a="o-sttest">Test</button>${lk?'<button class="btn grow" data-a="o-stdevs">Linked devices</button><button class="btn" data-a="o-stunlink">Unlink this device</button>':`<button class="btn grow primary" data-a="o-stlink" ${STAY.url()?'':'disabled'}>Link this device</button>`}</div>
   <div id="stdevs"></div></div>`}
async function vOffSet(raw){const TPLS=(await DB.view('templates')).sort((a,b)=>a.name.localeCompare(b.name));const o=(k,l,t='text',ph='',extra='')=>`<label class="f">${l}<input type="${t}" data-off="${k}" ${t==='number'?'data-num inputmode="decimal" step="any"':''} value="${esc(k.split('.').reduce((a,x)=>a&&a[x],OFF)??'')}" placeholder="${esc(ph)}" ${extra}></label>`;
  const ex=[10,30,45,70].map(m=>`${m} mi: ${money(travelFee(m))}`).join(' · ');
  const P=S.view==='pricing';
  const PR=`
  <!--§prnote--><div class="muted">Everything that sets a job's price. Receipt and invoice look is under Receipt design.</div>
  <!--§svc--><div class="card" id="st-svc"><b>Services and prices</b><div class="muted">Tap these when booking. You can still change a price on any job.</div>
   ${OFF.services.map((x,ix)=>`<div class="svc"><input type="text" class="grow" data-off="services.${ix}.name" value="${esc(x.name)}" placeholder="Service" aria-label="Service name"><span class="muted">$</span><input type="number" inputmode="decimal" step="any" data-off="services.${ix}.price" data-num value="${esc(x.price)}" style="width:100px" aria-label="Price"><button class="mini" data-a="o-sup" data-ix="${ix}" aria-label="Move up" ${ix?'':'disabled'}>&#8593;</button><button class="mini" data-a="o-sdel" data-ix="${ix}" data-x2="this service" title="Tap twice to remove" aria-label="Remove" style="color:var(--bad)">&times;</button></div>
    <label class="row muted" style="gap:6px;margin:-2px 0 6px 4px;font-size:13px"><input type="checkbox" data-smods="${ix}" ${x.mods!==false?'checked':''}> Add the home age and size add-ons when booked</label>
    <label class="row muted" style="gap:6px;margin:-2px 0 6px 4px;font-size:13px;align-items:center">Inspection template<select data-off="services.${ix}.tpl" style="width:auto;padding:4px 6px;font-size:13px" aria-label="Template for ${esc(x.name)}"><option value="">Ask when starting</option>${TPLS.map(t=>`<option value="${t.id}" ${x.tpl===t.id?'selected':''}>${esc(t.name)}</option>`).join('')}</select></label>
    <div class="row muted" style="gap:6px;margin:-2px 0 6px 4px;font-size:13px;flex-wrap:wrap"><label class="row" style="gap:6px"><input type="checkbox" data-spick="${ix}" ${svcPick(x)?'checked':''}> Needs a pickup visit</label>${svcPick(x)?`<input type="number" inputmode="numeric" data-off="services.${ix}.pickup" data-num value="${esc(svcPick(x))}" style="width:70px" aria-label="Hours until pickup"> hours after the start`:''}</div>`).join('')}
   <button class="btn block" data-a="o-sadd">+ Add service</button></div>
  <!--§disc--><div class="card"><b>Discounts</b><div class="muted">Tap one on a job to take it off the price. It shows on the receipt and invoice as its own line. Dollars or percent, off the whole job or off one service. You can still change the amount on any job.</div>
   ${(OFF.discounts||[]).map((x,ix)=>`<div class="tplsec"><div class="row"><input type="text" class="grow" data-off="discounts.${ix}.name" value="${esc(x.name||'')}" placeholder="Discount name, e.g. Veteran discount" aria-label="Discount name"><button class="mini" data-a="o-ddel" data-ix="${ix}" data-x2="this discount" title="Tap twice to remove" aria-label="Remove ${esc(x.name||'discount')}" style="color:var(--bad)">&times;</button></div>
     <div class="row" style="gap:6px;margin-top:6px;flex-wrap:wrap;align-items:center"><select data-off="discounts.${ix}.kind" style="width:auto" aria-label="Dollars or percent"><option value="amt" ${x.kind!=='pct'?'selected':''}>$ off</option><option value="pct" ${x.kind==='pct'?'selected':''}>% off</option></select>
      <input type="number" inputmode="decimal" step="any" data-off="discounts.${ix}.value" data-num value="${esc(x.value)}" style="width:90px" aria-label="Amount">
      <select data-off="discounts.${ix}.on" style="width:auto;max-width:220px" aria-label="Applies to"><option value="job" ${x.on==='job'||!x.on?'selected':''}>the whole job</option><option value="termite" ${x.on==='termite'?'selected':''}>any termite inspection</option>${OFF.services.map(s=>`<option value="${s.id}" ${x.on===s.id?'selected':''}>${esc(s.name)}</option>`).join('')}</select></div>
     <label class="row muted" style="gap:6px;margin-top:4px;font-size:13px"><input type="checkbox" data-dauto="${ix}" ${x.auto==='return'?'checked':''}> Suggest it for return clients</label></div>`).join('')}
   <button class="btn block" data-a="o-dadd">+ Add discount</button></div>
  <!--§travel--><div class="card"><div class="row" style="gap:8px;align-items:center"><b class="grow">Travel fee by distance</b><div class="seg" role="group" aria-label="Travel fee by distance">${[['1','On'],['','Off']].map(([v,l])=>`<button type="button" class="${!OFF.travelOff===!!v?'on':''}" data-a="o-travon" data-v="${v}" aria-pressed="${!OFF.travelOff===!!v}">${l}</button>`).join('')}</div></div>
   ${OFF.travelOff?'<div class="muted">Off. New bookings and quotes get no travel fee, and the travel fee box is hidden on them. To charge for travel on one job, tap + Other item and name it Travel. The prices you set are kept for when you turn it back on, and jobs already booked keep their price.</div>':''}
   ${o('address','Office address (miles are measured from here)','text','123 Main St, Town, IN 46000')}
   ${OFF.travelOff?'':`${OFF.tiers.map((x,ix)=>`<div class="svc"><span class="muted">Up to</span><input type="number" inputmode="decimal" data-off="tiers.${ix}.miles" data-num value="${esc(x.miles)}" style="width:80px" aria-label="Miles"><span class="muted">miles:</span><span class="muted">$</span><input type="number" inputmode="decimal" data-off="tiers.${ix}.fee" data-num value="${esc(x.fee)}" style="width:90px" aria-label="Fee"><button class="mini" data-a="o-tdel" data-ix="${ix}" data-x2="this price" title="Tap twice to remove" aria-label="Remove" style="color:var(--bad)">&times;</button></div>`).join('')}
   <button class="btn block" data-a="o-tadd">+ Add a distance</button>
   <div class="svc" style="flex-wrap:wrap"><span class="muted">Past the last distance, add $</span><input type="number" inputmode="decimal" data-off="stepFee" data-num value="${esc(OFF.stepFee)}" style="width:80px" aria-label="Extra fee"><span class="muted">for every</span><input type="number" inputmode="decimal" data-off="stepMiles" data-num value="${esc(OFF.stepMiles)}" style="width:70px" aria-label="Extra miles"><span class="muted">more miles</span></div>
   <div class="muted" id="feeex">Examples: ${ex}</div>`}</div>
  <!--§age--><div class="card"><div class="row" style="gap:8px;align-items:center"><b class="grow">Home age add-on</b><div class="seg" role="group" aria-label="Home age add-on">${[['1','On'],['','Off']].map(([v,l])=>`<button type="button" class="${!OFF.ageOff===!!v?'on':''}" data-a="o-ageon" data-v="${v}" aria-pressed="${!OFF.ageOff===!!v}">${l}</button>`).join('')}</div></div>
   ${OFF.ageOff?'<div class="muted">Off. New bookings and quotes get no extra charge for an older home. The prices you set are kept for when you turn it back on, and jobs already booked or quoted keep their price.</div>':`<div class="muted">Added to the price from the job's Year built. The highest age the house reaches is used. Leave empty for no age add-on.</div>
   ${(OFF.ageTiers||[]).map((x,ix)=>`<div class="svc"><input type="number" inputmode="numeric" data-off="ageTiers.${ix}.age" data-num value="${esc(x.age)}" style="width:80px" aria-label="Years old"><span class="muted">years or older: add $</span><input type="number" inputmode="decimal" data-off="ageTiers.${ix}.fee" data-num value="${esc(x.fee)}" style="width:90px" aria-label="Fee"><button class="mini" data-a="o-adel" data-ix="${ix}" data-x2="this price" title="Tap twice to remove" aria-label="Remove" style="color:var(--bad)">&times;</button></div>`).join('')}
   <button class="btn block" data-a="o-aadd">+ Add an age</button>${OLDP.line()}
   <div class="muted" id="ageex">${modEx().age}</div>`}</div>
  <!--§size--><div class="card"><b>Home size add-on (square feet)</b><div class="muted">Added to the price from the job's Square feet. Leave empty for no size add-on.</div>
   ${(OFF.sqftTiers||[]).map((x,ix)=>`<div class="svc"><span class="muted">Up to</span><input type="number" inputmode="numeric" data-off="sqftTiers.${ix}.sqft" data-num value="${esc(x.sqft)}" style="width:90px" aria-label="Square feet"><span class="muted">sq ft: add $</span><input type="number" inputmode="decimal" data-off="sqftTiers.${ix}.fee" data-num value="${esc(x.fee)}" style="width:90px" aria-label="Fee"><button class="mini" data-a="o-qdel" data-ix="${ix}" data-x2="this price" title="Tap twice to remove" aria-label="Remove" style="color:var(--bad)">&times;</button></div>`).join('')}
   <button class="btn block" data-a="o-qadd">+ Add a size</button>
   ${(OFF.sqftTiers||[]).length?`<div class="svc" style="flex-wrap:wrap"><span class="muted">Past the last size, add $</span><input type="number" inputmode="decimal" data-off="sqftStepFee" data-num value="${esc(OFF.sqftStepFee)}" style="width:80px" aria-label="Extra fee"><span class="muted">for every</span><input type="number" inputmode="numeric" data-off="sqftStepSize" data-num value="${esc(OFF.sqftStepSize)}" style="width:80px" aria-label="Extra square feet"><span class="muted">more sq ft</span></div>`:''}
   <div class="muted" id="sqftex">${modEx().sqft}</div></div>
  <!--§rcbtn--><button class="btn block" data-a="o-rcset">&#129534; Invoice and receipt design (logo, colors, how to pay)</button>
  `;
  const OF=`
  <!--§google--><div class="card" id="st-google"><b>Company Google account</b>
   ${EMBEDDED?'<div class="muted">Google works in the installed app, not this preview.</div>':!Sync.cid()?`<div class="muted">Paste the Google Client ID from the one-time Google Cloud setup.</div><div class="row"><input id="gbcid" placeholder="ends in .apps.googleusercontent.com" style="flex:1;min-width:0" autocapitalize="off" spellcheck="false"><button class="btn" data-a="gbcid">Save</button></div>`
    :OG.on()?`<div class="muted">Connected${OG.acct()?' as <b>'+esc(OG.acct())+'</b>':''}. <span data-ost>${esc(OG.label())}</span></div>${OS.err?`<div style="color:var(--bad)">${esc(OS.err)}</div>`:''}
      <div class="row">${OG.token()?'<button class="btn grow" data-a="o-sync">Sync now</button>':'<button class="btn grow primary" data-a="o-gconnect">Sign in again</button>'}<button class="btn" data-a="o-gdisc">Disconnect</button></div>`
    :`<div class="muted">Sign in with the <b>company</b> Google account on every phone and computer that books jobs. Clients, agents, jobs and these settings then stay the same on all of them, and jobs go on Google Calendar.</div><button class="btn primary block" data-a="o-gconnect">Connect company Google account</button><div class="muted">Google then asks which account to use. If the company account is not in the list, tap <b>Use another account</b> and sign in to it.</div>`}</div>
  <!--§stay-->${OG.on()&&!EMBEDDED?stayCard(o):''}
  <!--§isync-->${OG.on()&&!EMBEDDED?`<div class="card" id="st-sync"><b>Inspections and photos</b><div class="muted">${Sync.on()?'Synced between every device signed in to the company account. ':'Not synced on this device. '}Inspections, photos, templates and report settings. A phone needs signal to send its photos.</div>
   <div class="seg"><button class="${Sync.on()?'on':''}" data-a="o-isync" data-v="1">Sync inspections</button><button class="${Sync.on()?'':'on'}" data-a="o-isync" data-v="0">Keep on this device only</button></div></div>`:''}
  <!--§sign--><div class="card" id="st-sign"><b>Email signing</b>
   ${OFF.signUrl?`<div class="muted">On. Clients get a "Review and sign" email from the company Gmail. The signed agreement comes back to the job and inspection.</div>`:'<div class="muted">Lets clients sign the agreement on their own phone before the inspection. One-time setup on a computer:</div>'}
   <details ${OFF.signUrl?'':'open'}><summary style="font-weight:600;cursor:pointer">${OFF.signUrl?'Setup steps':'How to set it up (5 minutes)'}</summary><ol class="muted" style="margin:6px 0;padding-left:20px;line-height:1.6">
    <li>Tap <b>Copy setup script</b> below.</li><li>On a computer signed in to the <b>company</b> Google account, go to <b>script.google.com</b> and click <b>New project</b>.</li>
    <li>Delete what is in the editor, paste, and click the save icon.</li><li>Click <b>Deploy</b>, then <b>New deployment</b>. Click the gear, pick <b>Web app</b>. Set <b>Execute as: Me</b> and <b>Who has access: Anyone</b>. Click <b>Deploy</b>.</li>
    <li>Google asks for access. Click <b>Authorize access</b>, choose the company account. If it says Google hasn't verified the app, click <b>Advanced</b>, then <b>Go to … (unsafe)</b>; it is your own script. Click <b>Allow</b>.</li>
    <li>Copy the <b>Web app URL</b> and paste it below, then tap <b>Test</b>.</li></ol></details>
   <div class="row"><button class="btn grow" data-a="o-gscopy">Copy setup script</button><button class="btn" data-a="o-gsdl">Save as file</button></div>
   ${o('signUrl','Web app URL','url','https://script.google.com/macros/s/…/exec','autocapitalize="off" spellcheck="false" autocomplete="off"')}
   ${SIGP.oldNote()}<button class="btn" data-a="o-gstest">Test</button>
   <label style="display:flex;gap:10px;align-items:flex-start;margin:10px 0 4px;font-weight:600"><input type="checkbox" data-signpage ${OFF.signPage?'checked':''} style="width:auto;flex:none;margin-top:3px"><span>Signing page on the app's own address<br><span class="muted" style="font-weight:400">Clients sign at ${esc((esPage()||'https://fieldinspector-daa5b.web.app/sign/').replace(/^https:\/\//,''))} instead of a script.google.com page with Google's grey warning bar. Your signing script still keeps the agreement, makes the PDF and emails the copies. Needs the newest signing script: tap Copy setup script and deploy a new version first.</span></span></label>
   <details data-det="es-mail" ${OPEN.has('es-mail')?'open':''}><summary style="font-weight:600;cursor:pointer;margin-top:8px">Email to clients</summary>
    <div class="muted">The email clients get with the signing link. A short, personal note from the company Gmail is the least likely to land in spam.</div>
    <label class="f">Subject<input type="text" data-off="esMail.subj" value="${esc(esMail().subj)}"></label><label class="f">Message<textarea data-off="esMail.body" rows="11">${esc(esMail().body)}</textarea></label>
    <div class="muted">Fill-ins: {first} {client} {address} {when} {inspector} {company} {phone} {email} {link}. {link} becomes the "Review and sign" button. A line whose fill-in is blank is left out.</div>
    <div style="font-weight:600;margin-top:8px">Preview</div><div class="esprev" id="esprev">${esPrev()}</div>
    <button class="btn" data-a="o-esreset">Back to the original text</button>
    <div style="font-weight:600;margin-top:10px">Keeping it out of spam</div><ul class="muted estips">
     <li>It goes out from the company Gmail, with the same words in the plain and formatted parts and the full link shown under the button.</li>
     <li>Keep the message personal and short. Avoid ALL CAPS, "urgent", extra links and link shorteners.</li>
     <li>The company Gmail is new, so Gmail doesn't know it yet. For the first few weeks, send to yourself first, and ask early clients to reply, add you to contacts or tap "Not spam" if it lands there. Replies build trust fastest.</li></ul></details></div>
  <!--§wreq--><div class="card" id="st-wreq"><b>Website inspection requests</b>
   <label style="display:flex;gap:10px;align-items:center;margin:6px 0;font-weight:600"><input type="checkbox" data-wron ${WREQ.on()?'checked':''} style="width:auto;flex:none"><span>Enable "Request an inspection" from our website</span></label>
   ${WREQ.on()?`<div class="muted">People fill in a form on your website. Their request shows up here under Website requests, and one tap books it or turns it into a quote. No Google sign-in is needed in the app.</div>
   <details ${WREQ.url()?'':'open'}><summary style="font-weight:600;cursor:pointer">${WREQ.url()?'Setup steps':'How to set it up (10 minutes, on a computer)'}</summary><ol class="muted" style="margin:6px 0;padding-left:20px;line-height:1.6">
    <li>Tap <b>Copy setup script</b>.</li><li>Signed in to the <b>company</b> Google account, go to <b>script.google.com</b> and click <b>New project</b>. Delete what is in the editor, paste, and click the save icon.</li>
    <li>Optional: to get an email for each request, put your address between the quotes on the line that starts with <b>const NOTIFY</b>.</li>
    <li>Click <b>Deploy</b>, <b>New deployment</b>, the gear, <b>Web app</b>. Set <b>Execute as: Me</b> and <b>Who has access: Anyone</b>. Click <b>Deploy</b> and allow access (if Google warns, click <b>Advanced</b>, then <b>Go to … (unsafe)</b>; it is your own script).</li>
    <li>Copy the <b>Web app URL</b>, paste it below and tap <b>Test</b>. The requests are saved in a Google Sheet named "Field Inspector website requests" in the company Drive.</li>
    <li>Tap <b>Copy website form</b> and paste it into your website where the form should go (in Wix, Squarespace or WordPress, use an "Embed HTML" or "Custom code" block).</li></ol></details>
   <div class="row"><button class="btn grow" data-a="o-wrgs">Copy setup script</button><button class="btn" data-a="o-wrgsdl">Save as file</button></div>
   ${o('webReq.url','Web app URL','url','https://script.google.com/macros/s/…/exec','autocapitalize="off" spellcheck="false" autocomplete="off"')}
   ${o('webReq.key','Key (the script has it too; type the same key on your other devices until Google sync is on)','text','','autocapitalize="off" spellcheck="false" autocomplete="off"')}
   <button class="btn" data-a="o-wrtest">Test</button>
   <div class="row"><button class="btn grow" data-a="o-wrform">Copy website form</button><button class="btn" data-a="o-wrformdl">Save as file</button></div>
   <button class="btn block" data-a="o-wreq">&#128229; Open website requests</button>`:'<div class="muted">Off. Turn it on to put a request form on your website that feeds new requests into the app.</div>'}</div>
  <!--§auto-->${autoCard(o)}
  <!--§pin-->${pinCard()}<!--§roles-->${rolesCard()}
  <!--§tz--><div class="card" id="st-tz"><b>Office time zone</b><div class="muted">Job times on every device and in Google Calendar use this time zone, even if a phone or computer is set to another one.</div>
   <label class="f">Time zone<select data-off="tz"><option value="" ${OFF.tz?'':'selected'}>Same as this device (${esc(devTZ()||'unknown')})</option>${[...TZS,...(devTZ()&&!TZS.some(z=>z[0]===devTZ())?[[devTZ(),devTZ()]]:[])].map(([v,l])=>`<option value="${esc(v)}" ${OFF.tz===v?'selected':''}>${esc(l)}</option>`).join('')}</select></label>
   ${tzOff()?`<div class="banner">This device is set to a different time zone (${esc(devTZ())}). Job times here follow the office time zone.</div>`:''}</div>
  <!--§insp--><div class="card" id="st-insp"><b>Inspectors</b><div class="muted">Each inspector gets their own Google Calendar in this color. Add an inspector's own Gmail to have their calendar show on their phone too.</div>
   ${OFF.inspectors.map((x,ix)=>`<div class="tplsec"><div class="row"><span class="dot" style="background:${x.color};width:22px;height:22px"></span><input type="text" class="grow" data-off="inspectors.${ix}.name" data-insp value="${esc(x.name)}" placeholder="Inspector name" aria-label="Inspector name"><button class="mini" data-a="o-idel" data-ix="${ix}" data-x2="this person" title="Tap twice to remove" aria-label="Remove ${esc(x.name)}" style="color:var(--bad)">&times;</button></div>
     <input type="text" data-off="inspectors.${ix}.license" value="${esc(x.license||'')}" placeholder="License number" aria-label="${esc(x.name||'Inspector')} license number" style="margin-top:6px">
     <div class="swrow">${ICOL.map(c=>`<button class="sw${x.color===c?' on':''}" style="background:${c}" data-a="o-icol" data-ix="${ix}" data-v="${c}" aria-label="Color ${c}"></button>`).join('')}<label class="sw palplus" aria-label="Pick any color"><input type="color" data-icolor="${ix}" value="${esc(x.color)}"></label></div>
     <input type="email" data-off="inspectors.${ix}.share" value="${esc(x.share||'')}" placeholder="Their own Gmail (optional)" aria-label="Inspector's own email">
     <div class="muted">${x.calId?'Google Calendar made'+(x.shared?', shared with '+esc(x.shared):''):'Calendar is made at the next sync'}</div>
     <label class="row muted" style="gap:6px"><input type="radio" name="myinsp" data-myinsp="${x.id}" ${localGet('myinsp')===x.id?'checked':''}> This is me on this device (new jobs start with this inspector)</label></div>`).join('')}
   <button class="btn block" data-a="o-iadd">+ Add inspector</button></div>
  <!--§staff--><div class="card" id="st-staff"><b>Office staff</b><div class="muted">People who book and change jobs but don't inspect, like whoever answers the phones. On their phone or computer they tap "This is me", so the Change log shows who booked or changed each job.</div>
   ${(OFF.staff||[]).map((x,ix)=>`<div class="tplsec"><div class="row"><input type="text" class="grow" data-off="staff.${ix}.name" value="${esc(x.name||'')}" placeholder="Name" aria-label="Staff name"><button class="mini" data-a="o-stdel" data-ix="${ix}" data-x2="this person" title="Tap twice to remove" aria-label="Remove ${esc(x.name||'staff')}" style="color:var(--bad)">&times;</button></div>
     <input type="text" data-off="staff.${ix}.role" value="${esc(x.role||'')}" placeholder="Job title (optional), e.g. Office" aria-label="Staff job" style="margin-top:6px">
     <label class="row muted" style="gap:6px"><input type="radio" name="myinsp" data-mestaff="${x.id}" ${localGet('mestaff')===x.id?'checked':''}> This is me on this device</label></div>`).join('')}
   <button class="btn block" data-a="o-stadd">+ Add staff</button>
   <div class="muted" style="margin-top:6px">This device is: <b>${esc(WHO())}</b></div></div>
  <!--§prbtn--><button class="btn block" data-a="o-pricing">&#128178; Pricing: services, prices, discounts, travel fee and add-ons</button>
  <!--§maps--><div class="card" id="st-maps"><b>Google Maps (driving miles)</b><div class="muted">Paste the Maps key from Google Cloud. Until a key is added, the miles box stays off the booking screen.</div>
   ${o('mapsKey','Google Maps key','text','AIza…','autocapitalize="off" spellcheck="false" autocomplete="off"')}
   <div class="row"><input type="text" id="mtest" placeholder="Test address" class="grow" style="flex:1"><button class="btn" data-a="o-mtest">Test</button></div></div>
  <!--§addr-->${AD.setHTML()}
  <!--§need-->${needSetHTML()}
  ${WSL.setHTML()}
  ${FEAT.setHTML()}
  <!--§bookdef--><div class="card"><b>Booking defaults</b><div class="grid2">${o('start','Usual start time','time')}<label class="f">Usual length<select data-off="dur" data-num>${[60,90,120,150,180,210,240,300].map(m=>`<option value="${m}" ${+OFF.dur===m?'selected':''}>${durText(m)}</option>`).join('')}</select></label></div>
   <label class="f">Buffer between jobs (minutes)<input type="number" inputmode="numeric" data-off="buffer" data-num value="${esc(OFF.buffer??15)}" placeholder="15"></label>
   <div class="muted">You get a warning when an inspector has less than the drive time plus this buffer between two visits. ${(OFF.mapsKey||'').trim()?'Drive times come from Google Maps.':'Add a Google Maps key above to count the drive time too; without it only the buffer is checked.'}</div></div>
  `;
  if(raw)return PR+OF;
  return P?oTop('Pricing')+'<main>'+PR+'</main>':oTop('Office settings')+'<main>'+byLine(await DB.get('settings','office'))+setupNudge()+OF+'</main>'}

/* Receipt / invoice */
/* ---------- Invoices and receipts ---------- */
/* Every price line of a job. A line can go on its own invoice to someone else (a termite inspection billed to the seller); the rest stay on the client's invoice ('main'). */
/* Client-facing lines (receipts, invoices, confirmation email): travel, home age, size and any price adjustment are added into the
   home inspection's own price, so it reads "Home inspection $525" rather than "$400 + square footage fee". */
function jobLines(j){const L=(j.services||[]).map((x,i)=>({k:'s:'+(x.id||i),n:x.name||'Service',v:lnSub(x)}));
  if(L.length){const sv=j.services||[],modOn=x=>{const o=OFF.services.find(y=>y.id===x.id);return o&&o.mods!==false};let m=sv.findIndex(x=>modOn(x)&&/inspection/i.test(x.name||''));if(m<0)m=sv.findIndex(modOn);if(m<0)m=sv.findIndex(x=>/inspection/i.test(x.name||''));if(m<0)m=0;
    const mods=jobTravel(j)+jobAgeFee(j)+jobSizeFee(j)+(has(j.priceManual)?+j.priceManual-jobCalc(j):0);L[m].v=Math.round((L[m].v+mods)*100)/100;return dscLines(j,L)}
  if(jobTravel(j))L.push({k:'t',n:`Travel${has(j.miles)?` (${j.miles} miles)`:''}`,v:jobTravel(j)});
  if(jobAgeFee(j))L.push({k:'a',n:ageLbl(j),v:jobAgeFee(j)});if(jobSizeFee(j))L.push({k:'z',n:sizeLbl(j),v:jobSizeFee(j)});
  if(has(j.priceManual)&&Math.abs(+j.priceManual-jobCalc(j))>.004)L.push({k:'adj',n:'Price adjustment',v:+j.priceManual-jobCalc(j)});return dscLines(j,L)}
/* A discount on one service goes on the same invoice as that service (of = the service line's key) */
function dscLines(j,L){for(const d of j.discounts||[]){const a=dscAmt(j,d);if(!a)continue;const sv=d.on!=='job'&&d.on?dscSvcs(j,d)[0]:null,ix=sv?(j.services||[]).indexOf(sv):-1;
  L.push({k:'d:'+d.id,n:dscName(d),v:-a,of:ix>=0?'s:'+(sv.id||ix):''})}return L}
const billsOf=j=>Array.isArray(j&&j.bills)?j.bills:[];
const billFor=(j,k)=>billsOf(j).find(b=>(b.items||[]).includes(k));
const billLines0=(j,bid)=>jobLines(j).filter(l=>{const b=billFor(j,l.of||l.k);return bid==='main'?!b:!!b&&b.id===bid});
/* Sales tax (Bookkeeping): a tax line on each invoice's own items when the job carries a rate */
const billLines=(j,bid)=>{const L=billLines0(j,bid),t=taxRateOf(j);if(!t)return L;const a=r2(L.reduce((s,l)=>s+l.v,0)*t/100);return a>0?[...L,{k:'tax',n:`${bkOf().tax.name||'Sales tax'} (${t}%)`,v:a,tax:true}]:L};
/* Bookkeeping asks for the same bill many times: BILLM remembers the answers while one screen is drawn, only for the shared records of
   DB.view (those never change; an open booking does). */
const BILLM={m:null,n:0,get(j,k,f){if(!this.m||!DB.shared.has(j))return f();let o=this.m.get(j);if(!o)this.m.set(j,o={});return k in o?o[k]:o[k]=f()},
  async during(f){if(!this.n++)this.m=new WeakMap();try{return await f()}finally{if(!--this.n)this.m=null}}};
const billTotal=(j,bid)=>BILLM.get(j,'t:'+bid,()=>Math.round(billLines(j,bid).reduce((s,l)=>s+l.v,0)*100)/100);
const billPay=(j,bid)=>bid==='main'?(j.pay||{}):((billsOf(j).find(b=>b.id===bid)||{}).pay||{});
function billPaid0(j,bid){const p=billPay(j,bid);return p.status==='paid'?(has(p.amount)?+p.amount:billTotal(j,bid)):p.status==='partial'?(+p.amount||0):0}
/* Paid = the first payment plus any more payments (refunds are kept apart: they lower income, not what was paid toward the bill) */
const billPaid=(j,bid)=>Math.round((billPaid0(j,bid)+payExtra(billPay(j,bid),'pay'))*100)/100;
const billDue=(j,bid)=>Math.max(0,Math.round((billTotal(j,bid)-billPaid(j,bid))*100)/100);
const billNo=(j,bid)=>{const i=billsOf(j).findIndex(b=>b.id===bid);return rcptNo(j)+(i>=0?'-'+(billsOf(j)[i].no||i+2):'')};
const BILLTO=[['seller','Seller'],['listing','Listing agent'],['agent',"Buyer's agent"],['other','Someone else']];
const billToLbl=b=>b?(BILLTO.find(x=>x[0]===(b.to||{}).kind)||['','Bill to'])[1]:'Client';
const billTo=(j,bid)=>{const b=billsOf(j).find(x=>x.id===bid);return b?{...(b.to||{})}:{name:(j.client||{}).name||'',phone:(j.client||{}).phone||'',email:(j.client||{}).email||''}};
const billIsReceipt=(j,bid)=>billTotal(j,bid)>0&&billDue(j,bid)===0;
const billFile=(j,bid)=>`${j.date||today()} ${(j.address||'job').replace(/[^\w\- ]+/g,'').trim()} ${billIsReceipt(j,bid)?'receipt':'invoice'}${bid==='main'?'':' '+billToLbl(billsOf(j).find(b=>b.id===bid)).toLowerCase().replace(/[^a-z ]/g,'')}`;
/* Receipt design (Settings): logo, color, titles and your own text. Same for every receipt and invoice. */
const RCPT0={logo:true,logoSize:'M',accent:'#16324f',title:'INVOICE',titlePaid:'RECEIPT',addr:'',showContact:true,showLicense:true,extra:'',showProp:true,showInsp:true,showAgent:true,notes:'',payTo:'',thanks:'Thank you for your business.',terms:'',stamp:true};
/* Each inspector can have their own receipt (Jacob 2026-12-27). REP.rcpt is shared by everyone; REP.rcptBy={inspector id:{only what differs}} goes on top,
   so a change for everyone still reaches an inspector who only has, say, their own color. A job (or quote) uses its first inspector, the lead. */
const rcOwn=id=>(id&&REP.rcptBy&&REP.rcptBy[id])||{},rcHas=id=>Object.keys(rcOwn(id)).length>0;
const rcFor=id=>({...RCPT0,...(REP.rcpt||{}),...rcOwn(id)});
const rcOf=j=>rcFor(j?jIns(j)[0]:'');
/* One setting on the Receipt design page, for everyone or for the inspector picked there. Set to what everyone has = nothing of their own. */
function rcPut(k,v){const id=S.rcWho;if(!id)REP.rcpt={...RCPT0,...(REP.rcpt||{}),[k]:v};
  else{const own={...rcOwn(id),[k]:v};if(JSON.stringify(rcFor('')[k]??'')===JSON.stringify(v??''))delete own[k];const o={...REP.rcptBy};if(Object.keys(own).length)o[id]=own;else delete o[id];REP.rcptBy=o}
  saveRepSoon()}
/* License line: with two inspectors each number says whose it is */
const rcLic=j=>{const l=jIns(j).map(inspById).filter(x=>x&&x.license);return l.length>1?l.map(x=>`${x.license} (${x.name||'no name'})`).join(', '):jLic(j)};
/* Text styles on invoices/receipts (colors Jacob 2026-12-09). '' = the normal color. */
const RCTC=[['cTitle','INVOICE / RECEIPT title'],['cNo','Number and date'],['cName','Company name'],['cInfo','Address, phone and other lines under your name'],['cBody','Bill to, job details and amounts'],['cPay','How to pay'],['cNotes','Note under the amounts'],['cThanks','Thank-you line'],['cTerms','Small print']];
const rcC=(R,k)=>/^#[0-9a-f]{6}$/i.test(R[k]||'')?R[k]:'';
/* Font and bold of each part (Jacob 2026-12-27): R.font is the whole receipt's font, R.f_<part> the part's own; R.b_<part> true or false, '' = as usual */
const RCBOLD=new Set(['cTitle','cName']),rcB=(R,k)=>typeof R['b_'+k]==='boolean'?R['b_'+k]:RCBOLD.has(k);
const rcFont=f=>FONTS.includes(f)&&f?f:'',rcFF=f=>rcFont(f)?`font-family:'${f}',sans-serif;`:'';
const rcS=(R,k)=>(rcC(R,k)?`color:${rcC(R,k)};`:'')+rcFF(R['f_'+k])+(typeof R['b_'+k]==='boolean'?`font-weight:${R['b_'+k]?800:400};`:'');
/* the same for a Word run; d = the part's normal color */
const rcR=(R,k,d)=>({...(rcC(R,k)?{color:rcC(R,k).slice(1).toUpperCase()}:d?{color:d}:{}),...(rcFont(R['f_'+k])?{font:R['f_'+k]}:{}),...(typeof R['b_'+k]==='boolean'?{bold:R['b_'+k]}:{})});
/* Typed text can have styled words: R.payTo is the plain text, R.payToR the runs ({t,color,hl,b,u,font}), used only while they still say the same.
   What a word doesn't set comes from its part. */
const rcRuns=(R,k)=>Array.isArray(R[k+'R'])&&runsText(R[k+'R'])===R[k]?R[k+'R']:plainRuns(R[k]);
const rcRich=(R,k)=>rcRuns(R,k).map(p=>p.map(r=>`<span style="${rcFF(r.font)}${r.color?`color:#${colOf(r.color).hex};`:''}${r.hl?`background:${hlCss(r.hl)};`:''}${r.b?'font-weight:700;':''}${r.u?'text-decoration:underline;':''}">${esc(r.t)}</span>`).join('')).join('<br>');
const RCLOGO={S:45,M:70,L:100};
const ml=t=>esc(t||'').replace(/\n/g,'<br>');
async function receiptHTML(j,bid='main',o={}){const R=o.who===undefined?rcOf(j):rcFor(o.who),b=billsOf(j).find(x=>x.id===bid),p=billPay(j,bid),c=j.client||{},r=j.realtor||{},ins=insOf(j),A=R.accent||'#16324f';
  const logo=R.logo&&REP.logo?await photoURL(REP.logo):'',lines=billLines(j,bid),tot=billTotal(j,bid),paid=billPaid(j,bid),due=billDue(j,bid),to=billTo(j,bid);
  const contact=[REP.phone,REP.email,REP.website].filter(Boolean).map(esc).join(' · ');
  const inner=`<div class="rch" style="border-bottom-color:${esc(A)}"><div>${logo?`<img src="${logo}" alt="" style="max-height:${RCLOGO[R.logoSize]||70}px;max-width:260px;display:block;margin-bottom:6px">`:''}<div style="font-weight:800;font-size:1.25em;${rcS(R,'cName')}">${esc(REP.company||REP.inspectorName||'')}</div>
     <div class="pmuted" style="margin:0;${rcS(R,'cInfo')}">${[R.addr&&rcRich(R,'addr'),R.showContact&&contact,R.showLicense&&rcLic(j)&&'License '+esc(rcLic(j)),R.extra&&rcRich(R,'extra')].filter(Boolean).join('<br>')}</div></div>
    <div style="text-align:right"><div style="font-weight:800;font-size:1.6em;letter-spacing:.06em;color:${esc(A)};${rcS(R,'cTitle')}">${esc(billIsReceipt(j,bid)?R.titlePaid:R.title)}</div><div style="white-space:nowrap;${rcS(R,'cNo')}">No. ${esc(billNo(j,bid))}</div><div style="${rcS(R,'cNo')}">${esc(new Date().toLocaleDateString([],{dateStyle:'long'}))}</div></div></div>
   <div style="${rcS(R,'cBody')}"><table class="pkv" style="margin-top:14px;${rcS(R,'cBody')}"><tr><th>Bill to</th><td>${b?`<span class="pmuted" style="margin:0">${esc(billToLbl(b))}</span><br>`:''}${esc(to.name||'')}${to.addr?'<br>'+ml(to.addr):''}${to.phone?'<br>'+esc(to.phone):''}${to.email?'<br>'+esc(to.email):''}</td></tr>
    ${R.showProp?`<tr><th>Property</th><td>${esc(addrOf(j))}</td></tr>`:''}${R.showInsp?`<tr><th>Inspection</th><td>${esc(longDay(j.date))}, ${esc(t12(j.start))}${ins?' · '+esc(ins.name):''}</td></tr>`:''}
    ${R.showAgent&&!b&&r.name?`<tr><th>Agent</th><td>${esc([r.name,r.company].filter(Boolean).join(', '))}</td></tr>`:''}</table>
   <table class="rct" style="${rcS(R,'cBody')}"><thead><tr><th>Description</th><th style="text-align:right">Amount</th></tr></thead><tbody>${lines.map(l=>`<tr><td>${esc(l.n)}</td><td style="text-align:right">${money(l.v)}</td></tr>`).join('')||'<tr><td colspan="2" class="pmuted">Nothing on this invoice yet.</td></tr>'}</tbody>
    <tfoot><tr class="rtot"><td>Total</td><td style="text-align:right">${money(tot)}</td></tr>
     ${payList(j,bid).filter(x=>x.kind!=='refund').map(x=>`<tr><td>${esc(payLbl(x))}</td><td style="text-align:right">${money(-x.amt)}</td></tr>`).join('')}
     <tr class="rtot"><td>Balance due</td><td style="text-align:right">${money(due)}</td></tr>
     ${due&&j.date?`<tr><td colspan="2" class="pmuted">Due by ${esc(longDay(jDueDate(j)))}</td></tr>`:''}
     ${payList(j,bid).filter(x=>x.kind==='refund').map(x=>`<tr><td>${esc(payLbl(x))}</td><td style="text-align:right">${money(refAll(x))}</td></tr>`).join('')}</tfoot></table></div>
   ${R.stamp&&tot?`<div class="rstamp ${due?'due':'ok'}">${due?(paid?'PARTLY PAID':'UNPAID'):'PAID IN FULL'}</div>`:''}
   ${due&&R.payTo?`<div style="margin-top:16px;${rcS(R,'cPay')}"><b>How to pay</b><br>${rcRich(R,'payTo')}</div>`:''}
   ${R.notes?`<div style="margin-top:12px;${rcS(R,'cNotes')}">${rcRich(R,'notes')}</div>`:''}
   ${R.thanks?`<div class="pmuted" style="text-align:center;margin-top:18px;${rcS(R,'cThanks')}">${rcRich(R,'thanks')}</div>`:''}
   ${R.terms?`<div class="pmuted" style="font-size:.8em;margin-top:12px;${rcS(R,'cTerms')}">${rcRich(R,'terms')}</div>`:''}`;
  return o.inner?(rcFont(R.font)?`<div style="${rcFF(R.font)}">${inner}</div>`:inner):`<div class="paper pdfdoc rcpt" style="font-size:11pt;${rcFF(R.font)}">${inner}</div>`}
const rcptIds=j=>['main',...billsOf(j).map(b=>b.id)];
async function vReceipt(){const j=S.job,ids=rcptIds(j),bid=ids.includes(S.rcptBill)?S.rcptBill:'main';
  const nm=id=>id==='main'?'Client'+((j.client||{}).name?': '+j.client.name:''):(b=>billToLbl(b)+((b.to||{}).name?': '+b.to.name:''))(billsOf(j).find(x=>x.id===id));
  return topbar(billIsReceipt(j,bid)?'Receipt':'Invoice',j.address||'')+`<main>
  ${ids.length>1?`<div class="seg" role="group" aria-label="Which invoice">${ids.map(id=>`<button class="${id===bid?'on':''}" data-a="o-rbill" data-v="${id}">${esc(nm(id))}</button>`).join('')}</div>`:''}
  ${await receiptHTML(j,bid)}
  <div class="row">${EMBEDDED?'':'<button class="btn primary grow" data-a="o-rpdf">Save PDF / print</button>'}<button class="btn grow${EMBEDDED?' primary':''}" data-a="o-rword">Save Word file</button></div>
  <div class="row"><button class="btn grow" data-a="o-remail">Email it</button>${navigator.share?'<button class="btn grow" data-a="o-rshare">Share</button>':''}</div>
  <button class="btn" data-a="o-rcset">&#9998; Receipt design: logo, color and your own text</button>
  <div class="muted">Email opens your mail app with the receipt written out. To attach the file instead, save the PDF or Word file first, then attach it.</div></main>`}
function receiptText(j,bid='main'){const R=rcOf(j),p=billPay(j,bid),paid=billPaid(j,bid),rec=billIsReceipt(j,bid),to=billTo(j,bid);
  return `${rec?'Receipt':'Invoice'} ${billNo(j,bid)}\n${REP.company||''}\n\nBill to: ${to.name||''}\nProperty: ${addrOf(j)}\nInspection: ${longDay(j.date)}, ${t12(j.start)}\n\n${billLines(j,bid).map(l=>`  ${l.n}: ${money(l.v)}`).join('\n')}\n  Total: ${money(billTotal(j,bid))}\n`+
    payList(j,bid).filter(x=>x.kind!=='refund').map(x=>`  ${payLbl(x)}: ${money(x.amt)}\n`).join('')+`  Balance due: ${money(billDue(j,bid))}\n`+(billDue(j,bid)&&j.date?`  Due by ${longDay(jDueDate(j))}\n`:'')+payList(j,bid).filter(x=>x.kind==='refund').map(x=>`  ${payLbl(x)}: ${money(refAll(x))}\n`).join('')+`\n${rec?'PAID IN FULL. ':''}${!rec&&R.payTo?'How to pay: '+R.payTo+'\n\n':''}${R.thanks||''}\n${[REP.inspectorName,REP.phone,REP.email].filter(Boolean).join('\n')}`}
/* The receipt as Word paragraphs and tables: on its own, or as a page in the Word report */
async function rcptDocx(j,bid){const {Paragraph,TextRun,Table,TableRow,TableCell,WidthType,ImageRun,BorderStyle,AlignmentType,ShadingType}=window.docx;
  const R=rcOf(j),A=String(R.accent||'#16324f').replace('#','').toUpperCase(),MUTED='5F6B77',b=billsOf(j).find(x=>x.id===bid),p=billPay(j,bid),c=j.client||{},r=j.realtor||{},ins=insOf(j);
  const tot=billTotal(j,bid),paid=billPaid(j,bid),due=billDue(j,bid),to=billTo(j,bid);
  const NB={style:BorderStyle.NONE,size:0,color:'FFFFFF'},NOB={top:NB,bottom:NB,left:NB,right:NB,insideHorizontal:NB,insideVertical:NB},HAIR={style:BorderStyle.SINGLE,size:4,color:'D5DBE2'};
  /* T0: a run in the receipt's font. T: a run in the job details and amounts. rich: typed text, with its styled words. */
  const BC=rcR(R,'cBody'),WF=rcFont(R.font)?{font:R.font}:{};
  const T0=(t,o={})=>new TextRun({text:String(t),...WF,...o}),T=(t,o={})=>T0(t,{...BC,...o});
  const rich=(k,o={},po={})=>rcRuns(R,k).map(l=>P(l.length?l.map(r=>T0(r.t,{...o,...(r.font?{font:r.font}:{}),...(r.color?{color:colOf(r.color).hex}:{}),...hlWord(r.hl),...(r.b?{bold:true}:{}),...(r.u?{underline:{}}:{})})):[T0('')],po));
  const P=(runs,o={})=>new Paragraph({spacing:{after:40},...o,children:Array.isArray(runs)?runs:[T(runs)]});
  const multi=(t,o={},po={})=>String(t||'').split('\n').map(l=>P([T(l,o)],po));
  const cell=(children,w,o={})=>new TableCell({width:{size:w,type:WidthType.PERCENTAGE},margins:{top:70,bottom:70,left:110,right:110},children:children.length?children:[P('')],...o});
  const left=[],IC=rcR(R,'cInfo',MUTED);
  if(R.logo&&REP.logo){const lg=await DB.get('photos',REP.logo);if(lg){let h=Math.round((RCLOGO[R.logoSize]||70)*.95),w=h*2;try{const bm=await createImageBitmap(lg.blob);w=Math.round(bm.width*h/bm.height);if(w>260){h=Math.round(h*260/w);w=260}}catch(e){}
    left.push(new Paragraph({spacing:{after:60},children:[new ImageRun({type:/png/.test(lg.blob.type)?'png':'jpg',data:await lg.blob.arrayBuffer(),transformation:{width:w,height:h}})]}))}}
  left.push(P([T0(REP.company||REP.inspectorName||'',{bold:true,size:28,...rcR(R,'cName','1B2530')})]));
  if(R.addr)left.push(...rich('addr',{size:18,...IC}));
  const ct=[REP.phone,REP.email,REP.website].filter(Boolean).join(' · ');if(R.showContact&&ct)left.push(P([T0(ct,{size:18,...IC})]));
  if(R.showLicense&&rcLic(j))left.push(P([T0('License '+rcLic(j),{size:18,...IC})]));
  if(R.extra)left.push(...rich('extra',{size:18,...IC}));
  const RA={alignment:AlignmentType.RIGHT};
  const right=[P([T0(billIsReceipt(j,bid)?R.titlePaid:R.title,{bold:true,size:36,...rcR(R,'cTitle',A)})],RA),P([T0('No. '+billNo(j,bid),rcR(R,'cNo','1B2530'))],RA),P([T0(new Date().toLocaleDateString([],{dateStyle:'long'}),rcR(R,'cNo','1B2530'))],RA)];
  const out=[new Table({width:{size:100,type:WidthType.PERCENTAGE},borders:{...NOB,bottom:{style:BorderStyle.SINGLE,size:14,color:A}},rows:[new TableRow({children:[cell(left,62),cell(right,38)]})]}),P('',{spacing:{after:160}})];
  const th=t=>cell([P([T(t,{bold:true})])],24,{shading:{type:ShadingType.CLEAR,fill:'EEF1F4',color:'auto'}});
  const kv=[[ 'Bill to',[...(b?[P([T(billToLbl(b),{color:MUTED,size:18})])]:[]),P([T(to.name||'',{bold:true})]),...(to.addr?multi(to.addr):[]),...[to.phone,to.email].filter(Boolean).map(x=>P(x))]]];
  if(R.showProp)kv.push(['Property',[P(addrOf(j))]]);if(R.showInsp)kv.push(['Inspection',[P(`${longDay(j.date)}, ${t12(j.start)}${ins?' · '+ins.name:''}`)]]);
  if(R.showAgent&&!b&&r.name)kv.push(['Agent',[P([r.name,r.company].filter(Boolean).join(', '))]]);
  out.push(new Table({width:{size:100,type:WidthType.PERCENTAGE},borders:{top:HAIR,bottom:HAIR,left:NB,right:NB,insideHorizontal:HAIR,insideVertical:NB},rows:kv.map(([k,v])=>new TableRow({children:[th(k),cell(v,76)]}))}),P('',{spacing:{after:160}}));
  const amt=(t,o={})=>cell([P([T(t,o)],RA)],25),row=(a,b2,o={},sh)=>new TableRow({children:[cell([P([T(a,o)])],75,sh?{shading:sh}:{}),cell([P([T(b2,o)],RA)],25,sh?{shading:sh}:{})]});
  const HS={type:ShadingType.CLEAR,fill:'EEF1F4',color:'auto'};
  const rows=[row('Description','Amount',{bold:true},HS),...billLines(j,bid).map(l=>row(l.n,money(l.v))),row('Total',money(tot),{bold:true})];
  for(const x of payList(j,bid).filter(x=>x.kind!=='refund'))rows.push(row(payLbl(x),money(-x.amt)));
  rows.push(row('Balance due',money(due),{bold:true}));if(due&&j.date)rows.push(row('Due by '+longDay(jDueDate(j)),'',{color:MUTED}));
  for(const x of payList(j,bid).filter(x=>x.kind==='refund'))rows.push(row(payLbl(x),money(refAll(x))));
  out.push(new Table({width:{size:100,type:WidthType.PERCENTAGE},borders:{top:HAIR,bottom:HAIR,left:NB,right:NB,insideHorizontal:HAIR,insideVertical:NB},rows}));
  if(R.stamp&&tot){const col=due?'B3261E':'2E7D4F',bd={style:BorderStyle.SINGLE,size:18,color:col,space:4};
    out.push(new Paragraph({alignment:AlignmentType.CENTER,spacing:{before:320,after:200},children:[T0(' '+(due?(paid?'PARTLY PAID':'UNPAID'):'PAID IN FULL')+' ',{bold:true,size:32,color:col,border:bd})]}))}
  const PC=rcR(R,'cPay','1B2530');
  if(due&&R.payTo)out.push(P([T0('How to pay',{...PC,bold:true})],{spacing:{before:200,after:40}}),...rich('payTo',PC));
  if(R.notes)out.push(P('',{spacing:{after:80}}),...rich('notes',rcR(R,'cNotes','1B2530')));
  if(R.thanks)out.push(...rich('thanks',rcR(R,'cThanks',MUTED),{alignment:AlignmentType.CENTER,spacing:{before:240,after:40}}));
  if(R.terms)out.push(P('',{spacing:{after:80}}),...rich('terms',{size:16,...rcR(R,'cTerms',MUTED)}));
  return out}
async function exportRcptWord(j,bid){try{await loadDocx()}catch(e){toast('Could not load the Word builder. Open the app once with signal so it can save it for offline use.');return}
  const {Document,Packer}=window.docx;
  const doc=new Document({creator:REP.company||'Field Inspector',title:(billIsReceipt(j,bid)?'Receipt ':'Invoice ')+billNo(j,bid),styles:{default:{document:{run:{font:'Calibri',size:22,color:'1B2530'}}}},
    sections:[{properties:{page:{size:LETTER,margin:{top:1080,bottom:1080,left:1080,right:1080}}},children:await rcptDocx(j,bid)}]});
  await saveBlob(billFile(j,bid)+'.docx',await Packer.toBlob(await FNT.word(doc)),'application/vnd.openxmlformats-officedocument.wordprocessingml.document')}
/* Which receipts go in this inspection's report, and where (Report design & layout) */
async function reportRcpts(insp,D){if(!D.rcptPos||D.rcptPos==='none'||!insp.jobId)return null;const j=await DB.get('jobs',insp.jobId);if(!j)return null;
  const ids=[...(j.rcptOff?[]:['main']),...billsOf(j).filter(b=>b.inReport).map(b=>b.id)].filter(id=>billTotal(j,id)>0);
  if(!ids.length)return null;let pos=D.rcptPos;if(pos.startsWith('sec:')&&!insp.sections.some(s=>s.name===pos.slice(4)||baseName(s)===pos.slice(4)))pos='end';if(pos==='summary'&&!D.summary)pos='overview';
  return {j,ids,pos,at:s=>pos==='sec:'+s.name||pos==='sec:'+baseName(s)}}
/* ---------- Moving things: every list with a ↑ button also gets ↓ and "Move to…" (top, or after any other entry) ---------- */
function moveDlg(title,names,from){return new Promise(res=>{const o=document.createElement('div');o.className='overlay';
  o.innerHTML=`<div class="dialog"><b>Move “${esc(title)}”</b><div class="muted">Pick where it goes.</div><div style="display:flex;flex-direction:column;gap:6px;max-height:calc(60*var(--vh));overflow:auto">${[from?'<button type="button" class="btn" data-to="0">To the top</button>':'',...names.map((n,i)=>i===from||i===from-1?'':`<button type="button" class="btn" data-to="${i+1}" style="text-align:left">After ${esc(n)}</button>`)].join('')}</div><button type="button" class="btn" data-mvx>Cancel</button></div>`;
  document.body.appendChild(o);o.addEventListener('click',e=>{const t=e.target.closest('[data-to],[data-mvx]');if(!t&&e.target!==o)return;o.remove();res(t&&t.dataset.to!=null?+t.dataset.to:null)})})}
/* Move comments (Edit templates, Jacob 2026-12-13): step 1 pick which comments (one or several) and the destination item, in this item or any
   other item of any section (with search); step 2 pick the spot in that item. "Keep a copy here too" copies instead of moving.
   An item with rows (Electric: Outlets, Lights, Ceiling Fan) shows one box per row with its own Top and Bottom (Jacob 2026-12-22), and the
   comment is filed under the row picked. cmtSpots = those boxes: L holds [comment, index] of the comments already there; a row's comments that
   belong to one of its options (e.g. Covering: Metal) are boxes of their own in subs. */
function cmtSpots(it,rest){const keys=mgKeys(it);if(!keys.length)return null;
  const at=k=>rest.filter(([c])=>(keys.includes(cm(c).mg)?cm(c).mg:'')===k);
  const rows=[...(matsOf(it).length?[{id:'m',n:matName(it)||'First row'}]:[]),...mrowsOf(it).map(r=>({id:r.id,n:r.name||'Unnamed row'}))];
  return [...rows.map(r=>({k:r.id+'|*',n:r.n,L:at(r.id+'|*'),subs:keys.filter(k=>k.split('|')[0]===r.id&&!k.endsWith('|*')).map(k=>({k,n:mgVal0(k),L:at(k)})).filter(x=>x.L.length)})),{k:'',n:'General comments',L:at(''),subs:[]}]}
function cmtMoveDlg(si,ii,ci){const T=S.tpl,src=T.sections[si].items[ii],txt=c=>cm(c).t||'(empty comment)';
  const st={sel:new Set([ci]),more:false,q:'',copy:false,dest:null,open:new Set([si])};
  return new Promise(res=>{const o=document.createElement('div');o.className='overlay';const d=document.createElement('div');d.className='dialog mvdlg';o.appendChild(d);
  const n=()=>st.sel.size,what=()=>n()===1?`“${esc(txt(src.comments[[...st.sel][0]]).slice(0,60))}${txt(src.comments[[...st.sel][0]]).length>60?'…':''}”`:`${n()} comments`;
  const itemBtn=(s2,i2)=>{const it=T.sections[s2].items[i2],same=s2===si&&i2===ii;return `<button type="button" class="btn mvit${same?' here':''}" data-dest="${s2}:${i2}"><span class="grow">${esc(it.name||'Unnamed item')}${same?' <span class="muted">(this item)</span>':''}</span><span class="muted">${(it.comments||[]).length}</span></button>`};
  const step1=()=>{const q=st.q.trim().toLowerCase();let list;
    if(q){const hits=[];T.sections.forEach((s,s2)=>s.items.forEach((it,i2)=>{if(hasWords((s.name||'')+' '+(it.name||''),q))hits.push(`<div class="mvsec">${esc(s.name)}</div>`+itemBtn(s2,i2))}));list=hits.join('')||'<div class="muted">No item matches.</div>'}
    else list=T.sections.map((s,s2)=>`<details class="mvgrp" data-s="${s2}"${st.open.has(s2)?' open':''}><summary>${esc(s.name||'Unnamed section')}${s2===si?' <span class="muted">(this section)</span>':''} <span class="muted">· ${s.items.length}</span></summary>${s.items.map((_,i2)=>itemBtn(s2,i2)).join('')}</details>`).join('');
    d.innerHTML=`<b>Move ${what()}</b>
    <div class="mvbody">
     <button type="button" class="btn small" data-more>${st.more?'&#9652; Done picking':'&#9745; Pick more comments'} (${n()} picked)</button>
     ${st.more?`<div class="mvpick">${src.comments.map((c,k)=>`<label class="mvck"><input type="checkbox" data-ck="${k}"${st.sel.has(k)?' checked':''}><span>${esc(txt(c))}</span></label>`).join('')}</div>`:''}
     <div class="muted">Where should ${n()===1?'it':'they'} go?</div>
     <button type="button" class="btn mvit" data-dest="${si}:${ii}"><span class="grow">&#8645; Keep in ${esc(src.name||'this item')}, change the ${mgKeys(src).length?'row or order':'order'}</span></button>
     <input type="search" data-mvq placeholder="Find an item or section…" value="${esc(st.q)}" aria-label="Find an item or section">
     <div class="mvlist">${list}</div></div>
    <label class="mvck"><input type="checkbox" data-copy${st.copy?' checked':''}><span>Keep a copy here too (copy instead of move)</span></label>
    <button type="button" class="btn" data-mvx>Cancel</button>`};
  const step2=()=>{const [s2,i2]=st.dest,dst=T.sections[s2].items[i2],same=dst===src,rest=(dst.comments||[]).map((c,k)=>[c,k]).filter(([,k])=>!(same&&!st.copy&&st.sel.has(k)));
    const spots=cmtSpots(dst,rest),end=g=>g.L.length?g.L[g.L.length-1][2]+1:rest.length;
    if(spots)for(const g of spots.flatMap(g=>[g,...g.subs]))g.L=g.L.map(x=>[...x,rest.indexOf(x)]);
    const to=(g,k,cls,h,al)=>`<button type="button" class="btn ${cls}"${al?` aria-label="${esc(al+g.n)}"`:''} data-to="${k}" data-mg="${esc(g.k)}">${h}</button>`;
    const tot=g=>g.L.length+(g.subs||[]).reduce((a,x)=>a+x.L.length,0);
    const box=(g,sub)=>`<div class="mvspot${sub?' sub':''}" role="group" aria-label="${esc(g.n)}"><div class="mvspoth"><b>${esc(g.n)}</b><span class="muted">${tot(g)||'No'} comment${tot(g)===1?'':'s'}</span></div>
      <div class="row">${g.L.length?to(g,g.L[0][2],'grow','&#8593; Top','Top of ')+to(g,end(g),'grow','&#8595; Bottom','Bottom of '):to(g,end(g),'grow',`Put ${n()===1?'it':'them'} here`,'Put here: ')}</div>
      ${g.L.length>1?`<details class="mvbtw"><summary>Between two comments</summary>${g.L.slice(0,-1).map(([c,,k])=>to(g,k+1,'mvafter',`<span>After: ${esc(txt(c))}</span>`)).join('')}</details>`:''}
      ${(g.subs||[]).length?`<details class="mvbtw"><summary>Only for one ${esc(g.n)} choice (${g.subs.length})</summary>${g.subs.map(x=>box(x,1)).join('')}</details>`:''}</div>`;
    d.innerHTML=`<b>Where in ${esc(dst.name||'this item')}?</b><div class="muted">${esc(T.sections[s2].name)} › ${esc(dst.name||'')} · ${st.copy?'copying':'moving'} ${n()===1?'1 comment':n()+' comments'}</div>
    <div class="mvlist">${spots?spots.map(g=>box(g)).join(''):`${rest.length?`<button type="button" class="btn" data-to="0">At the top</button>`:''}<button type="button" class="btn primary" data-to="${rest.length}">${rest.length?'At the bottom':'Put it here'}</button>
     ${rest.map(([c],k)=>k===rest.length-1?'':`<button type="button" class="btn mvafter" data-to="${k+1}"><span>After: ${esc(txt(c))}</span></button>`).join('')}`}</div>
    <div class="row"><button type="button" class="btn grow" data-back>&#8592; Back</button><button type="button" class="btn grow" data-mvx>Cancel</button></div>`;
    const sc=d.querySelector('.mvlist');if(sc)sc.scrollTop=0};
  const draw=()=>st.dest?step2():step1();
  const done=()=>{o.remove();res(null)};
  o.addEventListener('click',e=>{if(e.target===o)return done();const t=e.target.closest('button,[data-ck],[data-copy]');if(!t)return;
    if(t.matches('[data-mvx]'))return done();
    if(t.matches('[data-more]')){st.more=!st.more;return draw()}
    if(t.matches('[data-ck]')){const k=+t.dataset.ck;if(t.checked)st.sel.add(k);else st.sel.delete(k);if(!st.sel.size){st.sel.add(k);t.checked=true}const y=d.querySelector('.mvpick').scrollTop;draw();d.querySelector('.mvpick').scrollTop=y;return}
    if(t.matches('[data-copy]')){st.copy=t.checked;return}
    if(t.matches('[data-dest]')){st.dest=t.dataset.dest.split(':').map(Number);return draw()}
    if(t.matches('[data-back]')){st.dest=null;return draw()}
    if(t.matches('[data-to]')){o.remove();res({dest:st.dest,to:+t.dataset.to,mg:t.dataset.mg,sel:[...st.sel].sort((a,b)=>a-b),copy:st.copy})}});
  o.addEventListener('toggle',e=>{const g=e.target.closest&&e.target.closest('.mvgrp');if(g){const s2=+g.dataset.s;if(g.open)st.open.add(s2);else st.open.delete(s2)}},true);
  o.addEventListener('input',e=>{if(e.target.matches('[data-mvq]')){st.q=e.target.value;step1();const i=d.querySelector('[data-mvq]');i.focus();i.setSelectionRange(st.q.length,st.q.length)}});
  draw();document.body.appendChild(o)})}
async function cmtMove(k){const [si,ii,ci]=k.split(':').map(Number),T=S.tpl,src=T.sections[si].items[ii];
  const r=await cmtMoveDlg(si,ii,ci);if(!r)return;const dst=T.sections[r.dest[0]].items[r.dest[1]],same=dst===src;
  if(!same&&!r.copy&&r.sel.some(k2=>{const c=cm(src.comments[k2]);return c.sc&&(dst.comments||[]).some(x=>x&&x.sc===c.sc)})){toast('These two sections share this comment, so it is already there');return}
  src.comments=src.comments.map(cm);dst.comments=(dst.comments||[]).map(cm);
  let moving=r.sel.map(k2=>({...src.comments[k2]}));
  /* File it under the row picked. Each option keeps its own default comment, so a moved default only stays one where there is none yet. */
  const row=(r.mg||'').split('|')[0],taken=dst.comments.some((y,k2)=>y.def&&!(same&&r.sel.includes(k2))&&cSlot(dst,y)===(r.mg||''));
  moving=moving.map(c=>{const x={...c},was=same?cSlot(src,c):null;if(r.mg)x.mg=r.mg;else delete x.mg;if(was!==(r.mg||'')&&taken)delete x.def;return x});
  OPEN.add('tcr_'+dst.id+'_'+row);/* row is '' for General comments (TCGEN.det) */
  if(r.copy)moving=moving.map(c=>{const x={...c,uses:0};delete x.def;return x});
  /* A shared comment moved out of its list leaves this room only; the linked rooms keep theirs */
  if(!same){if(!r.copy&&shLinked(src))src.scx=[...new Set([...(src.scx||[]),...r.sel.map(k2=>src.comments[k2].sc).filter(Boolean)])];moving=moving.map(c=>{const x={...c};delete x.sc;delete x.own;delete x.osc;return x})}
  if(!r.copy)for(const k2 of [...r.sel].reverse())src.comments.splice(k2,1);
  const list=dst.comments;list.splice(Math.min(r.to,list.length),0,...moving);
  await rerender();
  const nm=moving.length===1?'1 comment':moving.length+' comments',rn=r.mg?mgName(dst,r.mg):r.mg===''?'General comments':'',in2=rn?' › '+rn:'';
  toast(same&&!r.copy?`Moved ${nm}${rn?' to '+rn:''}. Tap Save template to keep it.`:`${r.copy?'Copied':'Moved'} ${nm} to ${T.sections[r.dest[0]].name} › ${dst.name}${in2}. Tap Save template to keep it.`)}
/* Copy, duplicate or move an item (Edit templates, Jacob 2026-12-14): the whole item travels (comments with their styles, labels and defaults,
   material / type rows, location tags, data plate setting, and the section's always-in-report comments & photos pinned next to it).
   Step 1: Move or Copy, which template, which section (with search), or "Duplicate right below". Step 2: the spot in that section. */
async function itemMoveDlg(si,ii,mode){const T=S.tpl,src=T.sections[si].items[ii],nm=src.name||'this item';
  const all=(await DB.all('templates')).filter(x=>(!x.locked||x.id===T.id)).map(x=>x.id===T.id?T:x);if(!all.includes(T))all.unshift(T);
  const st={copy:mode==='copy',tid:T.id,q:'',dest:null};
  return new Promise(res=>{const o=document.createElement('div');o.className='overlay';const d=document.createElement('div');d.className='dialog mvdlg';o.appendChild(d);
  const tp=()=>all.find(x=>x.id===st.tid)||T;
  const step1=()=>{const t=tp(),q=st.q.trim().toLowerCase(),secs=t.sections.map((s,k)=>[s,k]).filter(([s])=>hasWords(s.name,q)||s.items.some(x=>hasWords((s.name||'')+' '+(x.name||''),q)));
    d.innerHTML=`<b>${st.copy?'Copy':'Move'} “${esc(nm)}”</b>
    <div class="mvbody">
     <div class="seg" role="group" aria-label="Move or copy"><button type="button" class="${st.copy?'':'on'}" data-mode="move">&#8645; Move</button><button type="button" class="${st.copy?'on':''}" data-mode="copy">&#10697; Copy</button></div>
     <div class="muted">${st.copy?'Makes a full copy: every comment with its color and style, material / type rows, location tags and pinned photos. The original stays.':'Takes the whole item with all its comments, materials and pinned photos.'}</div>
     ${T.locked||T.id===RE_TPL||src.npma?'':`<button type="button" class="btn mvit primary" data-share><span class="grow">&#128279; ${shPeers(T.sections,src).length?'Change the sections it is shared with':'Copy to several sections and keep them updated'}</span></button><button type="button" class="btn mvit" data-hidl><span class="grow">Hidden letter${src.hid?`: ${esc(src.hid)}`:' (keep the same name different)'}</span></button>`}
     ${st.copy?`<button type="button" class="btn mvit" data-dup><span class="grow">&#10697; Duplicate right below, in ${esc(T.sections[si].name||'this section')}</span></button>`:''}
     ${all.length>1?`<label class="f">Template<select data-mvt>${all.map(x=>`<option value="${x.id}"${x.id===st.tid?' selected':''}>${esc(x.name)}${x===T?' (this one)':''}</option>`).join('')}</select></label>`:''}
     <div class="muted">Which section should it go to?</div>
     <input type="search" data-mvq placeholder="Find a section or item…" value="${esc(st.q)}" aria-label="Find a section or item">
     <div class="mvlist">${secs.map(([s,k])=>{const here=t===T&&k===si;return `<button type="button" class="btn mvit${here?' here':''}" data-dest="${k}"><span class="grow">${esc(s.name||'Unnamed section')}${here?' <span class="muted">(this section)</span>':''}</span><span class="muted">${s.items.length} item${s.items.length===1?'':'s'}</span></button>`}).join('')||'<div class="muted">No section matches.</div>'}</div></div>
    <button type="button" class="btn" data-mvx>Cancel</button>`};
  const step2=()=>{const t=tp(),s=t.sections[st.dest],same=t===T&&st.dest===si,rest=s.items.map((x,k)=>[x,k]).filter(([,k])=>!(same&&!st.copy&&k===ii));
    d.innerHTML=`<b>Where in ${esc(s.name||'this section')}?</b><div class="muted">${t===T?'':esc(t.name)+' › '}${esc(s.name||'')} · ${st.copy?'copying':'moving'} “${esc(nm)}”</div>
    <div class="mvlist">${rest.length?`<button type="button" class="btn" data-to="0">At the top</button>`:''}<button type="button" class="btn primary" data-to="${rest.length}">${rest.length?'At the bottom':'Put it here'}</button>
     ${rest.map(([x],k)=>k===rest.length-1?'':`<button type="button" class="btn mvafter" data-to="${k+1}"><span>After: ${esc(x.name||'Unnamed item')}</span></button>`).join('')}</div>
    <div class="row"><button type="button" class="btn grow" data-back>&#8592; Back</button><button type="button" class="btn grow" data-mvx>Cancel</button></div>`;
    const sc=d.querySelector('.mvlist');if(sc)sc.scrollTop=0};
  const draw=()=>st.dest!=null?step2():step1();
  const done=v=>{o.remove();res(v)};
  o.addEventListener('click',e=>{if(e.target===o)return done(null);const t=e.target.closest('button');if(!t)return;
    if(t.matches('[data-mvx]'))return done(null);
    if(t.matches('[data-mode]')){st.copy=t.dataset.mode==='copy';return draw()}
    if(t.matches('[data-share]'))return done({share:true});
    if(t.matches('[data-hidl]'))return done({hidl:true});
    if(t.matches('[data-dup]'))return done({t:T,s:si,to:ii+1,copy:true,dup:true});
    if(t.matches('[data-dest]')){st.dest=+t.dataset.dest;return draw()}
    if(t.matches('[data-back]')){st.dest=null;return draw()}
    if(t.matches('[data-to]'))return done({t:tp(),s:st.dest,to:+t.dataset.to,copy:st.copy})});
  o.addEventListener('change',e=>{if(e.target.matches('[data-mvt]')){st.tid=e.target.value;st.q='';draw()}});
  o.addEventListener('input',e=>{if(e.target.matches('[data-mvq]')){st.q=e.target.value;step1();const i=d.querySelector('[data-mvq]');i.focus();i.setSelectionRange(st.q.length,st.q.length)}});
  draw();document.body.appendChild(o)})}
async function itemMove(si,ii,mode){const T=S.tpl,ssrc=T.sections[si],src=ssrc.items[ii];if(!src)return;
  const r=await itemMoveDlg(si,ii,mode);if(!r)return;if(r.share)return shLinkGo(si+':'+ii);if(r.hidl)return shHidGo(si+':'+ii);const t=r.t,sdst=t.sections[r.s],sameSec=sdst===ssrc;
  if(!r.copy&&sameSec){moveIn(ssrc.items,ii,r.to+(r.to>ii?1:0));await rerender();toast(`Moved ${src.name}. Tap Save template to keep it.`);return}
  /* Full copy with new ids (material row ids too, so the comments filed under them follow) */
  const c=JSON.parse(JSON.stringify(src));c.id=uid();
  const ids={};c.mrows=(c.mrows||[]).map(m=>{const n=uid();ids[m.id]=n;return {...m,id:n}});if(!c.mrows.length)delete c.mrows;
  c.comments=(c.comments||[]).map(cm).map(x=>{const y={...x};if(y.mg){const [a,...b]=y.mg.split('|');if(ids[a])y.mg=ids[a]+'|'+b.join('|')}return y});
  /* A copy put in another room stays linked (11b); a duplicate next to the original is for something different, so it is on its own */
  if(shLinked(c)&&(t!==T||r.copy&&sameSec))shUnlink(c);if(r.copy&&!c.share)delete c.hid;
  const mats=matsOf(src);if(!c.mats&&mats.length)c.mats=[...mats];if(!c.pcfg)c.pcfg=plateDef(src);
  const has=v=>sdst.items.some(x=>x!==src&&(x.name||'').trim().toLowerCase()===v.toLowerCase());
  if(r.dup||has(c.name||'')){let n=(src.name||'Item')+' (copy)',k=2;while(has(n))n=(src.name||'Item')+` (copy ${k++})`;c.name=n}
  /* Always-in-report comments & photos pinned above or below this item travel with it */
  const pin=x=>x===`before:${src.name}`||x===`after:${src.name}`,rn=x=>x.replace(/:.*$/,':'+c.name);
  const refs=(ssrc.refs||[]).filter(x=>pin(x.pos||''));
  if(refs.length&&!(sameSec&&!r.dup&&c.name===src.name)){const dupPh=async pid=>{const ph=pid&&await DB.get('photos',pid);if(!ph)return pid;const id='ref-'+uid();await DB.put('photos',{id,blob:ph.blob,ref:true});return id};
    const add=[];for(const x of refs){const y=JSON.parse(JSON.stringify(x));y.pos=rn(y.pos);if(y.pid)y.pid=await dupPh(y.pid);add.push(y)}
    sdst.refs=[...(sdst.refs||[]),...add];if(!r.copy)ssrc.refs=ssrc.refs.filter(x=>!refs.includes(x))}
  if(!r.copy&&pin(ssrc.refsPos||'')){if(!sdst.refsPos)sdst.refsPos=rn(ssrc.refsPos);ssrc.refsPos=''}
  sdst.items.splice(Math.min(r.to,sdst.items.length),0,c);
  if(!r.copy)ssrc.items.splice(ssrc.items.indexOf(src),1);
  if(t!==T){t.updatedAt=Date.now();await DB.put('templates',t)}
  await rerender();
  if(r.dup){const i=document.getElementById('ti_'+c.id);if(i){i.focus();i.select()}toast(`Duplicated as "${c.name}". Rename it, then tap Save template.`);return}
  const where=(t===T?'':t.name+' › ')+sdst.name;
  toast(t===T?`${r.copy?'Copied':'Moved'} "${c.name}" to ${where}. Tap Save template to keep it.`:r.copy?`Copied "${c.name}" to ${where}. Saved there.`:`Moved "${c.name}" to ${where}. Tap Save template here to finish the move.`)}
const moveIn=(a,from,to)=>{const x=a.splice(from,1)[0];if(to>from)to--;a.splice(to,0,x);return a};
/* Each kind of list: the array, a name for each entry, which entry the button is on, and how to save */
function mvList(k,ds){const T=S.tpl;
  if(k==='secup')return {a:S.insp.sections,ix:+ds.ix,nm:x=>x.name,save:async()=>{await saveInsp();await rerender()}};
  if(k==='tsup')return {a:T.sections,ix:+ds.si,nm:x=>x.name,save:async()=>render()};
  if(k==='tmrup'){const [si,ii,ri]=ds.k.split(':').map(Number);return {a:T.sections[si].items[ii].mrows,ix:ri,nm:x=>x.name||'Unnamed row',save:async()=>rerender()}}
  if(k==='tiup')return {a:T.sections[+ds.si].items,ix:+ds.ii,nm:x=>x.name,save:async()=>render()};
  if(k==='tcup'){const [si,ii,ci]=ds.k.split(':').map(Number);return {a:T.sections[si].items[ii].comments,ix:ci,nm:x=>(typeof x==='string'?x:x.t||'').slice(0,70),save:async()=>tiPatch(si+':'+ii)}}
  if(k==='tlup'){const L=lblOwn(T);OPEN.add('tlbl');return {a:L,ix:+ds.li,nm:x=>x.name,save:async()=>rerender()}}
  if(k==='cvup'){const D=designFrom(T),a=cvOf(D);return {a,ix:+ds.ix,nm:x=>CVK[x.k],save:async()=>{D.cv=a;T.design=D;await rerender()}}}
  if(k==='dzup'){const D=designFrom(T);return {a:D.order,ix:+ds.ix,nm:x=>BLOCKS[x],save:async()=>{T.design=D;await rerender()}}}
  if(k==='flup'){const D=designFrom(T),f=flowOf(D,T.sections.map(x=>x.name));return {a:f,ix:+ds.ix,nm:x=>FLOWB[x]||x.slice(4),save:async()=>{
    const order=f.filter(x=>x.startsWith('sec:')).map(x=>x.slice(4)),rank=n=>order.indexOf(n);T.sections=[...T.sections].sort((p,q)=>rank(p.name)-rank(q.name));D.flow=f;T.design=D;OPEN.add('dzflow');await rerender()}}}
  return null}
function addMoveBtns(root){for(const b of (root||$app).querySelectorAll('[data-a="secup"],[data-a="tsup"],[data-a="tiup"],[data-a="tcup"],[data-a="tmrup"],[data-a="tlup"],[data-a="cvup"],[data-a="dzup"],[data-a="flup"]')){if(b.dataset.mvd)continue;b.dataset.mvd=1;
  const mk=(lbl,dir,aria)=>{const n=document.createElement('button');n.type='button';n.className=b.className||'mini';n.innerHTML=lbl;n.setAttribute('aria-label',aria);for(const [k,v] of Object.entries(b.dataset))if(k!=='a'&&k!=='mvd')n.dataset[k]=v;n.dataset.a='mv';n.dataset.mvk=b.dataset.a;n.dataset.dir=dir;return n};
  if(b.dataset.a==='tiup')b.after(mk('&#8595;','1','Move down'));else b.after(mk('&#8595;','1','Move down'),mk('&#8645;','to','Move to…'))}}
/* Order of the report (per template): D.flow lists 'overview','prop','summary','docs','agree' and 'sec:<name>' slots.
   The slots are filled with the template's sections in the template's order, so moving a section here also moves it in the template.
   Without a saved order it starts from the older summary position setting (sumPos). The cover always comes first. */
/* Each section can start a new page or run on after the one before (D.np[name]); otherwise the template's default (D.newPage) */
const secNP=(s,D)=>{if(s&&s.np!=null)return !!s.np;const m=D.np||{},k=[s.name,baseName(s)].find(x=>m[x]!=null);return k!=null?!!m[k]:!!D.newPage};
const FLOWB={radon:'Radon results page',overview:'Overview page',prop:'Property information page',summary:'Summary',docs:'Additional information & documents',agree:'Signed agreement'};
function flowOf(D,names){names=[...new Set(names||[])];const has=k=>k==='radon'?!!D.radon:k==='prop'?D.propAt==='own':true;let f=Array.isArray(D.flow)?D.flow.filter(k=>(FLOWB[k]&&has(k))||k.startsWith('sec:')):null;
  if(!f){f=['overview',...names.map(n=>'sec:'+n),'docs','agree'];const sp=D.sumPos||'overview';const at=sp==='top'?0:sp==='end'?1+names.length:sp.startsWith('sec:')&&names.includes(sp.slice(4))?f.indexOf(sp)+1:1;f.splice(at,0,'summary')}
  if(D.radon&&!f.includes('radon'))f.unshift('radon');
  if(has('prop')&&!f.includes('prop'))f.splice(f.indexOf('overview')+1,0,'prop');
  for(const k of Object.keys(FLOWB))if(!f.includes(k)&&has(k))f.push(k);
  const out=[];let i=0,lastSlot=-1;for(const k of f){if(k.startsWith('sec:')){if(i<names.length){out.push('sec:'+names[i++]);lastSlot=out.length-1}}else out.push(k)}
  if(i<names.length)out.splice(lastSlot<0?Math.max(out.indexOf('overview'),out.indexOf('prop'))+1:lastSlot+1,0,...names.slice(i).map(n=>'sec:'+n));return out}
function flowPlan(insp,D){const f=flowOf(D,D._tn||insp.sections.map(baseName)),last=new Map();insp.sections.forEach((s,i)=>{last.set(baseName(s),i);last.set(s.name,i)});
  const start=[],after=new Map();let anchor=-1;
  for(const k of f){if(k.startsWith('sec:')){const n=k.slice(4);if(last.has(n))anchor=last.get(n);continue}
    if(anchor<0)start.push(k);else{if(!after.has(anchor))after.set(anchor,[]);after.get(anchor).push(k)}}
  if(!D.summary)for(const l of [start,...after.values()]){const x=l.indexOf('summary');if(x>=0){l.splice(x,1);if(insp.notes)l.splice(x,0,'summary')}}
  return {start,after}}
/* Where the summary goes: 'top' (before the overview), 'overview' (after it), 'sec:<name>' (after the last section with that name), 'end' (after the sections) */
const sumAt=(insp,D)=>{const p=D.sumPos||'overview';if(!p.startsWith('sec:'))return {pos:p,ix:-1};const n=p.slice(4);let ix=-1;insp.sections.forEach((s,k)=>{if(s.name===n||baseName(s)===n)ix=k});return ix<0?{pos:'end',ix:-1}:{pos:'sec',ix}};
const RCPOS=t=>[['none','Leave it out'],['overview','After the overview page'],['summary','Right after the summary'],...((t&&t.sections)||[]).map(s=>['sec:'+s.name,'After '+s.name]),['end','At the end (before the agreement)'],['last','Last page (after the agreement)']];
/* Receipt design page: your logo, color, titles and text, with a live preview */
const RC_SAMPLE=()=>({id:'sample-ab12',date:today(),start:'09:00',dur:180,address:'1450 County Road 12',city:'Millbrook, OH 44000',client:{name:'Sample Client',phone:'(555) 555-0100',email:'client@example.com'},
  realtor:{name:'Pat Agent',company:'Sample Realty'},services:[{id:'a',name:'Home inspection',price:400},{id:'b',name:'Radon test',price:150}],miles:'',travelManual:'',priceManual:'',pay:{status:'unpaid'}});
const RCNAMES={font:'Font',logo:'Logo',logoSize:'Logo size',accent:'Main color',title:'Titles',titlePaid:'Titles',addr:'Mailing address',showContact:'Phone, email and website',showLicense:'License',extra:'Other lines',showProp:'Property',showInsp:'Inspection date',showAgent:'Agent',stamp:'Stamp',payTo:'How to pay',notes:'Note',thanks:'Thank-you line',terms:'Small print'};
/* The job in the preview: with an inspector picked it is shown as theirs */
const rcPrevJob=()=>{const j=S.rcJob||RC_SAMPLE(),id=S.rcWho||(S.rcJob?'':(OFF.inspectors[0]||{}).id);return id&&!(S.rcJob&&jIns(j)[0]===id)?{...j,insp:id,insps:[id]}:j};
const rcPrev=()=>receiptHTML(rcPrevJob(),S.rcJob&&rcptIds(S.rcJob).includes(S.rcptBill)?S.rcptBill:'main',{who:S.rcWho||''});
function rcWhoCard(){const I=OFF.inspectors;if(S.rcWho&&!inspById(S.rcWho))S.rcWho='';if(!I.length)return '';const w=S.rcWho,nm=x=>x.name||'(no name)',part=k=>(RCTC.find(c=>c[0]===k.replace(/^[fb]_/,''))||[])[1],own=w?[...new Set(Object.keys(rcOwn(w)).map(k=>RCNAMES[k]||(part(k)?part(k)+' style':RCNAMES[k.replace(/R$/,'')])).filter(Boolean))]:[];
  const lic=x=>`<label class="f">${esc(nm(x))}'s license number<input type="text" data-off="inspectors.${I.indexOf(x)}.license" value="${esc(x.license||'')}" placeholder="License number"></label>`;
  return `<div class="card" id="rcwho"><b>Whose receipt?</b>
   ${I.length>1||w?`<div class="seg" role="group" aria-label="Whose receipt" style="flex-wrap:wrap">${[['','Everyone'],...I.map(x=>[x.id,nm(x)])].map(([v,l])=>`<button class="${w===v?'on':''}" data-a="o-rcwho" data-v="${esc(v)}" aria-pressed="${w===v}">${esc(l)}</button>`).join('')}</div>
   <div class="muted">${w?`What you change here is only for ${esc(nm(inspById(w)))}. Everything else stays the same as everyone's.`:"Changes here are for every inspector. Pick a name to give that inspector their own colors, text and license."} A job uses the receipt of its inspector. With two inspectors, it uses the first one's and prints both licenses.</div>`:''}
   ${(w?[inspById(w)]:I).map(lic).join('')}
   ${w?own.length?`<div><b>Only on ${esc(nm(inspById(w)))}'s receipt:</b> ${esc(own.join(', '))}</div><button class="btn small" data-a="o-rcreset">Make it the same as everyone's</button>`:`<div class="muted">Nothing is different yet, apart from the license number.</div>`:''}</div>`}
/* A color row like the template editor's. A color in use that is not in the list shows first, with a button to save it. */
const rcPal=(R,k,lead='')=>{const c=(R[k]||'').toLowerCase(),out=c&&!PAL.rc.includes(c)?`<span class="palown" data-v="${esc(c)}" style="display:inline-flex;gap:8px;align-items:center"><button type="button" class="sw on" style="background:${esc(c)}" data-a="o-rcv" data-k="${k}" data-v="${esc(c)}" aria-label="${esc(c)}, in use now"></button><button type="button" class="hlbtn" data-palsave="rc|${esc(c)}">Save this color</button></span>`:'';return palRow('rc','rc:'+k,c,lead+out)};
async function vRcptSet(){const who=rcWhoCard(),R=rcFor(S.rcWho);
  const tx=(k,l,ph='',rows=0)=>rows?`<label class="f">${l}<textarea data-rc="${k}" rows="${rows}" placeholder="${esc(ph)}">${esc(R[k]||'')}</textarea></label>`:`<label class="f">${l}<input type="text" data-rc="${k}" value="${esc(R[k]||'')}" placeholder="${esc(ph)}"></label>`;
  /* a typed box with font, color and bold for selected words */
  const rt=(k,l,ph='')=>`<div class="f fld rcrt${S.rcAa===k?' aa':''}"><span class="row" style="gap:8px;align-items:center"><span class="grow">${l}</span><button type="button" class="hlbtn${S.rcAa===k?' on':''}" data-a="o-rcaa" data-k="${k}" aria-expanded="${S.rcAa===k}">Aa Font, color, bold</button></span>${ph?`<span class="muted" style="font-weight:400">${ph}</span>`:''}${rteHTML('rc:'+k,rcRuns(R,k))}</div>`;
  const fs=(k,l)=>`<select data-rc="${k}" aria-label="${esc(l)}" style="width:auto;max-width:100%">${FNT.opts(`<option value="">${k==='font'?'Calibri (normal)':'Same as the receipt'}</option>`,R[k]||'',['Calibri'])}</select>`;
  const ck=(k,l)=>`<label class="row" style="gap:8px;align-items:center"><input type="checkbox" data-rc="${k}" ${R[k]?'checked':''}> ${l}</label>`;
  return topbar('Receipt design','Every invoice and receipt')+`<main style="max-width:1200px"><div class="dzgrid"><div class="dzctl">
  <div class="muted">Used for every invoice and receipt: on its own (PDF or Word), and inside the inspection report when the report design puts it there. Changes save as you go.</div>
  ${who}
  <div class="card"><b>Logo</b>${ck('logo','Show the company logo')}
   <div class="row" style="align-items:center;gap:8px">${REP.logo?`<img src="${S.logoURL||''}" alt="Logo" style="max-height:48px;max-width:140px;background:#fff;border-radius:4px;padding:2px">`:''}<label class="btn small" for="logo_in">${REP.logo?'Change logo':'+ Add logo'}</label></div>
   <input type="file" id="logo_in" data-logo accept="image/*" hidden>
   ${R.logo?`<div class="seg">${[['S','Small'],['M','Medium'],['L','Large']].map(([k,l])=>`<button class="${R.logoSize===k?'on':''}" data-a="o-rcv" data-k="logoSize" data-v="${k}">${l}</button>`).join('')}</div>`:''}</div>
  <div class="card"><b>Color</b><div class="muted">Title and the line under the top</div>
   ${rcPal(R,'accent')}</div>
  <div class="card"><b>Text styles</b><div class="muted">Tap a part to set its font, bold and color. The first circle is the normal color.</div>
   <div class="muted">Tap the rainbow circle to pick any color, or RGB to type its numbers; it is saved for next time. Edit colors removes the ones you don't use.</div>
   <label class="f">Font for the whole receipt${fs('font','Font for the whole receipt')}</label>
   ${RCTC.map(([k,l])=>`<details class="rcpart" data-det="rc-${k}"${OPEN.has('rc-'+k)?' open':''}><summary><span style="font-size:15px;font-weight:600;${rcS(R,k)}">${l}</span></summary><div class="row" style="gap:8px;align-items:center;flex-wrap:wrap;margin:6px 0">${fs('f_'+k,'Font: '+l)}<button type="button" class="hlbtn${rcB(R,k)?' on':''}" data-a="o-rcb" data-k="${k}" aria-pressed="${rcB(R,k)}" style="font-weight:800;min-width:44px;min-height:44px">B</button></div>${rcPal(R,k,`<button type="button" class="sw${rcC(R,k)?'':' on'}" style="background:var(--surface);border:2px dashed var(--line)" data-a="o-rcv" data-k="${k}" data-v="" aria-label="Normal color" title="Normal color"></button>`)}</details>`).join('')}</div>
  <div class="card"><b>Titles</b><div class="grid2">${tx('title','When money is owed','INVOICE')}${tx('titlePaid','When paid in full','RECEIPT')}</div></div>
  <div class="card"><b>Your business</b><div class="muted">Company name, phone, email and website come from More &gt; Company and people. License numbers are at the top of this page.</div>
   ${rt('addr','Mailing address')}${ck('showContact','Show phone, email and website')}${ck('showLicense','Show license number')}
   ${rt('extra','Other lines under your name','Tax ID, office hours, anything else')}</div>
  <div class="card"><b>What shows about the job</b>${ck('showProp','Property address')}${ck('showInsp','Inspection date and inspector')}${ck('showAgent',"Buyer's agent (client's invoice only)")}${ck('stamp','PAID / UNPAID stamp')}</div>
  <div class="card"><b>Your text</b><div class="muted">To style some of the words, tap "Aa Font, color, bold" on a box and select the words first.</div>
   ${rt('payTo','How to pay','Only shows while money is owed. Square or PayPal link, Zelle, checks payable to…')}
   ${rt('notes','Note under the amounts','Warranty, re-inspection policy, anything else')}
   ${rt('thanks','Thank-you line')}
   ${rt('terms','Small print at the bottom','Terms, late fees…')}</div>
  <button class="btn" data-a="o-rcreset">${S.rcWho?"Make it the same as everyone's":'Reset to default'}</button></div>
  <div class="dzprev"><h2>Preview${S.rcWho?': '+esc((inspById(S.rcWho)||{}).name||''):''}${S.rcJob?'':' (sample job)'}</h2><div id="rcprev">${await rcPrev()}</div></div></div></main>
  <nav class="stickybar"><button class="btn primary" data-a="back">Done</button></nav>`}
let rcPrevT=null;function rcPrevSoon(){clearTimeout(rcPrevT);rcPrevT=setTimeout(async()=>{const el=document.getElementById('rcprev');if(el&&S.view==='rcptset')el.innerHTML=await rcPrev()},250)}

