/* ---------- Quotes (Jacob 2026-12-09): price a job, email it, track which quotes turn into jobs ----------
   A quote has the same shape as a job (client, agent, property, services, discounts, travel), so the job's pricing
   and the job editor's fields work on it unchanged. Quotes live in their own 'quotes' store and sync with the office data. */
const Q0={validDays:30,followDays:3,maxFollow:2,homeNudge:true,
  intro:'Thanks for reaching out. Here is your quote for the inspection at {address}:',
  closing:'Reply to this email or call {phone} to book. I can usually get you on the schedule within a few days.',
  follow:'Hi {first},\n\nJust checking in on the inspection quote I sent for {address} ({total}). I still have openings this week. Reply or call {phone} and I will get you on the schedule.\n\nThe quote is good until {expires}.'};
const qsOf=()=>({...Q0,...(OFF.quote||{})});
/* A loan type with "termite inspection is free" ticked (VA, as standard; More > Loan and utilities) gets the termite service from Pricing with a 100% discount,
   so the client sees what it's worth */
function qLoanSet(q,v){WSL.loan(q,v,true);if(!WSL.free1(q))return;if(!WSL.has(q,'wdi'))WSL.yes(q,'wdi');else WSL.free(q)}
const QLOST=['Price','Went with another inspector','Deal fell through','No reply','Other'];
const qClone=x=>JSON.parse(JSON.stringify(x));
const qDay=t=>t?ymd(new Date(t)):'';
const qExp=q=>{if(!q.sentAt)return '';const d=new Date(q.sentAt);d.setDate(d.getDate()+(+q.validDays||qsOf().validDays));return ymd(d)};
const qLast=q=>Math.max(q.sentAt||0,...(q.follows||[]));
/* draft, waiting, follow (a follow-up is due), expired, booked, lost */
function qState(q){if(q.status==='booked')return 'booked';if(q.status==='lost')return 'lost';if(!q.sentAt)return 'draft';if(qExp(q)<today())return 'expired';
  const Qs=qsOf();if((q.follows||[]).length<(+Qs.maxFollow||0)&&Date.now()-qLast(q)>=(+Qs.followDays||3)*864e5)return 'follow';return 'waiting'}
const QST={draft:['Not sent yet','na'],waiting:['Waiting on reply','na'],follow:['Follow up','warn'],expired:['Expired','bad'],booked:['Booked','ok'],lost:['Not booked','bad']};
const qOpen=q=>['draft','waiting','follow'].includes(qState(q));
const qAgo=t=>{const d=Math.floor((parseYmd(today())-parseYmd(qDay(t)))/864e5);return d<=0?'today':d===1?'yesterday':d+' days ago'};
const qWhen=q=>{const s=qState(q),e=qExp(q);if(s==='draft')return 'Started '+qAgo(q.createdAt)+', tap to finish and send';if(s==='booked')return 'Booked '+(q.bookedAt?qAgo(q.bookedAt):'');if(s==='lost')return 'Not booked'+(q.lostWhy?': '+q.lostWhy:'');
  if(s==='expired')return 'Expired '+fmtDate(e);const n=Math.round((parseYmd(e)-parseYmd(today()))/864e5);return 'Sent '+qAgo(q.sentAt)+((q.follows||[]).length?` · followed up ${q.follows.length}×`:'')+(n<=5?` · expires in ${n} day${n===1?'':'s'}`:'')};
const qFill=(t,q)=>String(t||'').replace(/\{(\w+)\}/g,(m,k)=>({first:((q.client||{}).name||'').trim().split(' ')[0]||'there',client:(q.client||{}).name||'',address:addrOf(q)||'the property',total:money(jobTotal(q)),
  expires:qExp(q)?fmtDate(qExp(q)):fmtDate(ymd(new Date(Date.now()+(+q.validDays||qsOf().validDays)*864e5))),phone:REP.phone||'',company:REP.company||'',inspector:REP.inspectorName||''}[k]??m));
async function qNextNo(){const n=(await DB.all('quotes')).reduce((m,x)=>Math.max(m,+(String(x.no||'').replace(/\D/g,''))||0),1000);return 'Q-'+(n+1)}
async function newQuote(){return {id:'q-'+uid(),kind:'quote',no:await qNextNo(),address:'',city:'',yearBuilt:'',sqft:'',miles:'',travelManual:'',priceManual:'',...(OFF.travelOff?{noTravel:true}:{}),...(OFF.ageOff?{noAge:true}:{}),
  client:{name:'',phone:'',email:''},realtor:{name:'',email:'',phone:'',company:''},services:OFF.services.length?[{...OFF.services[0]}]:[],discounts:[],
  note:'',validDays:qsOf().validDays,status:'open',follows:[],createdAt:Date.now(),by:WHO()}}
const qWorth=q=>!!(((q.client||{}).name||'').trim()||((q.client||{}).email||'').trim()||((q.client||{}).phone||'').trim()||(q.address||'').trim());
let qTimer=null;
function qSaveSoon(){const q=S.job;if(!q||q.kind!=='quote')return;clearTimeout(qTimer);qTimer=setTimeout(()=>qSave(q),500)}
async function qSave(q){q=q||S.job;if(!q||q.kind!=='quote'||!qWorth(q))return false;if(q.fromReq&&!q.reqMarked){q.reqMarked=true;WREQ.mark(q.fromReq,'quoted',q.id).catch(()=>{})}clearTimeout(qTimer);CSZ.fix(q);q.total=jobTotal(q);q.updatedAt=Date.now();await qPut(q);if(S.job===q)S.jobDirty=false;return true}
/* Saves a copy; the open quote then carries on from what was stored, unless more was typed meanwhile (then the next save combines them) */
async function qPut(q){const c=qClone(q),was=JSON.stringify(q);await putO('quotes',c);if(JSON.stringify(q)===was)OM.into(q,qClone(c))}
/* Called after a job made from a quote is saved: the quote counts as booked */
async function quoteBooked(j){const q=await DB.get('quotes',j.fromQuote);if(!q)return;const was=q.status;
  const tot=jobTotal(j),same=was==='booked'&&q.bookedTotal===tot;if(same)return;
  q.status='booked';q.jobId=j.id;q.bookedAt=q.bookedAt||Date.now();q.bookedTotal=tot;q.updatedAt=Date.now();await putO('quotes',q)}
function quoteText(q){const Qs=qsOf();
  return `Hi ${qFill('{first}',q)},\n\n${qFill(Qs.intro,q)}\n\n${jobLines(q).map(l=>`  ${l.n}: ${money(l.v)}`).join('\n')}\n  Total: ${money(jobTotal(q))}\n\n${q.loan?`Buying with: ${WSL.lbl(q,'loan')}${WSL.free1(q)?`. The termite inspection is free with ${WSL.aLoan(q)}.`:''}\n\n`:''}${q.note?q.note.trim()+'\n\n':''}This quote is good until ${qFill('{expires}',q)}.\n\n${qFill(Qs.closing,q)}\n\n${[REP.inspectorName,REP.company,REP.phone].filter(Boolean).join('\n')}`}
async function quoteHTML(q){const R=rcOf(q),A=R.accent||'#16324f',logo=R.logo&&REP.logo?await photoURL(REP.logo):'',c=q.client||{},r=q.realtor||{};
  const contact=[REP.phone,REP.email,REP.website].filter(Boolean).map(esc).join(' · ');
  return `<div class="paper pdfdoc rcpt" style="font-size:11pt;${rcFF(R.font)}"><div class="rch" style="border-bottom-color:${esc(A)}"><div>${logo?`<img src="${logo}" alt="" style="max-height:${RCLOGO[R.logoSize]||70}px;max-width:260px;display:block;margin-bottom:6px">`:''}<div style="font-weight:800;font-size:1.25em;${rcS(R,'cName')}">${esc(REP.company||REP.inspectorName||'')}</div>
    <div class="pmuted" style="margin:0;${rcS(R,'cInfo')}">${[R.addr&&rcRich(R,'addr'),R.showContact&&contact,R.extra&&rcRich(R,'extra')].filter(Boolean).join('<br>')}</div></div>
   <div style="text-align:right"><div style="font-weight:800;font-size:1.6em;letter-spacing:.06em;color:${esc(A)};${rcS(R,'cTitle')}">QUOTE</div><div style="white-space:nowrap;${rcS(R,'cNo')}">No. ${esc(q.no||'')}</div><div>${esc(new Date(q.sentAt||Date.now()).toLocaleDateString([],{dateStyle:'long'}))}</div></div></div>
   <div style="${rcS(R,'cBody')}"><table class="pkv" style="margin-top:14px"><tr><th>Prepared for</th><td>${jClients(q).map(c=>`${esc(c.name||'')}${c.phone?'<br>'+esc(c.phone):''}${c.email?'<br>'+esc(c.email):''}`).join('<br><br>')}</td></tr>
    <tr><th>Property</th><td>${esc(addrOf(q))}${q.yearBuilt||q.sqft?`<br><span class="pmuted" style="margin:0">${[q.yearBuilt&&'Built '+q.yearBuilt,q.sqft&&Number(q.sqft).toLocaleString()+' sq ft'].filter(Boolean).join(' · ')}</span>`:''}</td></tr>
    ${R.showAgent&&r.name?`<tr><th>Agent</th><td>${esc([r.name,r.company].filter(Boolean).join(', '))}</td></tr>`:''}${q.loan?`<tr><th>Buying with</th><td>${esc(WSL.lbl(q,'loan'))}${WSL.free1(q)?' (termite inspection free)':''}</td></tr>`:''}</table>
   <table class="rct"><thead><tr><th>Service</th><th style="text-align:right">Price</th></tr></thead><tbody>${jobLines(q).map(l=>`<tr><td>${esc(l.n)}</td><td style="text-align:right">${money(l.v)}</td></tr>`).join('')||'<tr><td colspan="2" class="pmuted">No services picked yet.</td></tr>'}</tbody>
    <tfoot><tr class="rtot"><td>Total</td><td style="text-align:right">${money(jobTotal(q))}</td></tr></tfoot></table></div>
   ${q.note?`<div style="margin-top:14px;${rcS(R,'cNotes')}">${ml(q.note)}</div>`:''}
   <div style="margin-top:12px"><b>This quote is good until ${esc(qFill('{expires}',q))}.</b> ${esc(qFill(qsOf().closing,q))}</div>
   ${R.thanks?`<div class="pmuted" style="text-align:center;margin-top:18px;${rcS(R,'cThanks')}">${rcRich(R,'thanks')}</div>`:''}</div>`}

/* Quote editor */
async function vQuote(){if(S.jobReload){const x=await DB.get('quotes',S.jobReload);S.jobReload='';if(x)S.job=qClone(x)}
  const q=S.job;if(!q||q.kind!=='quote'){S.view='quotes';return vQuotes()}
  if(S.jobDirty)qSaveSoon();
  const f=(k,l,t='text',ph='')=>`<label class="f">${l}<input type="${t}" data-j="${k}" value="${esc(k.split('.').reduce((o,x)=>o&&o[x],q)??'')}" placeholder="${esc(ph)}" ${t==='number'?'inputmode="decimal" step="any"':''}></label>`;
  const st=qState(q),[sl,sc]=QST[st],fin=st==='booked'||st==='lost';
  return topbar('Quote '+(q.no||''),q.address||'')+`<main>
  <div class="card"><div class="row" style="gap:8px;align-items:center"><span class="pill ${sc}">${sl}</span><span class="muted grow">${esc(qWhen(q))}</span></div>
   ${st==='follow'?`<div class="banner" style="margin-top:6px">No answer yet. <button class="linkbtn" data-a="q-follow" data-id="${q.id}">Send a follow-up email</button></div>`:''}
   ${st==='booked'&&q.jobId?`<button class="btn" data-a="o-job" data-id="${esc(q.jobId)}">Open the job</button>`:''}</div>
  ${fin?'':'<button class="btn pastebtn" data-a="o-paste">&#128203; Paste a text message</button>'}
  <div class="card" data-ck="client"><b>Client</b>${FLN.html((q.client||{}).name,'data-j="client.name"')}<div class="qchips" id="csugg"></div>
   <div class="grid2">${f('client.phone','Phone','tel')}${f('client.email','Email','email')}</div>${xPeopleHTML(q,f,'clients2')}${LSRC.html(q)}</div>
  <div class="card"><b>Property</b>${f('address','Address','text','123 County Rd 4')}${CSZ.html(q.city,'data-j="city"')}
   <div class="grid2">${f('yearBuilt','Year built','number','e.g. 1978')}${f('sqft','Square feet','number','e.g. 1850')}</div>
   ${ZP.html()}
   ${!showTrav(q)&&!mapsOn()?'':`<div class="row" style="align-items:flex-end"><div class="grow">${f('miles','Miles from the office (one way)','number','e.g. 32')}</div><button class="btn" data-a="o-miles">&#128663; Get miles</button></div>
   <div class="muted" id="jmilesnote">${OFF.mapsKey?'Miles fill in from Google Maps when you have signal.':OFF.travelOff?'Type the miles.':'Type the miles. The travel fee comes from your Pricing page.'}</div>`}</div>
  <div class="card"><b>Agent (optional)</b><div class="muted">Kept for the booking. The agent is not sent the quote.</div>${FLN.html((q.realtor||{}).name,'data-j="realtor.name"',{ag:1,find:1})}<div id="rsugg"></div>
   <div class="grid2">${f('realtor.email','Email','email')}${f('realtor.phone','Phone','tel')}</div>${xPeopleHTML(q,f,'realtors2',true)}</div>
  ${WSL.on('loan')?`<div class="card"><b>How are they buying the home?</b>
   <div class="seg" role="group" aria-label="How are they buying">${AB.show('loan',q).map(x=>`<button type="button" class="${q.loan===x.id?'on':''}" data-a="q-loan" data-v="${esc(x.id)}" aria-pressed="${q.loan===x.id}">${esc(x.name)}</button>`).join('')}</div>
   ${WSL.free1(q)?'<div class="muted">'+esc(WSL.loanName(q))+': a termite inspection is added free. It shows on the quote at its normal price with the same amount taken off.</div>':''}</div>`:''}
  <div class="card"><b>Services and price</b>
   <div class="qchips">${OFF.services.map(s=>`<button type="button" class="qchip${(q.services||[]).some(x=>x.id===s.id)?' on':''}" data-a="o-svc" data-id="${s.id}">${esc(s.name)} · ${money(s.price)}</button>`).join('')}<button type="button" class="qchip add" data-a="o-custom">+ Other item</button></div>
   ${svcRowsHTML(q)}
   ${await dscJobHTML(q)}
   ${handHTML(q,f)}
   <div id="jsum" class="jsum">${jobSumHTML(q)}</div>
   <label class="f">Note to the client (optional)<textarea data-j="note" rows="2" placeholder="e.g. Radon results come 48 hours after pickup.">${esc(q.note||'')}</textarea></label>
   <label class="f">Quote good for (days)<input type="number" inputmode="numeric" data-j="validDays" data-num value="${esc(q.validDays)}" style="width:110px"></label></div>
  <div class="row"><button class="btn primary grow" data-a="q-email">&#9993; Email quote</button>${EMBEDDED?'':'<button class="btn grow" data-a="q-pdf">&#128196; Save PDF</button>'}</div>
  <div class="muted">Email opens your mail app with the price list written out, sent only to the client. It goes out once you have signal. Save PDF makes a page in your Receipt design to attach instead.${q.sentAt?'':' <button class="linkbtn" data-a="q-sent">Already told them by phone or text? Mark it sent</button>'}</div>
  ${fin?'':`<div class="row"><button class="btn grow primary" data-a="q-book">&#128197; Book it</button><button class="btn grow" data-a="q-lost">Not booked</button></div>`}
  ${S.qLostPick&&!fin?`<div class="card"><b>Why didn't they book?</b><div class="qchips">${QLOST.map(r=>`<button type="button" class="qchip" data-a="q-lostwhy" data-v="${esc(r)}">${esc(r)}</button>`).join('')}</div><div class="muted">This goes into Quote tracking, so you can see why quotes are lost.</div></div>`:''}
  ${fin?`<button class="btn" data-a="q-reopen">Reopen this quote</button>`:''}
  <button class="btn" data-a="q-del" style="color:var(--bad)">Delete quote</button></main>`}

/* Quote list */
function qRow(q){const [sl,sc]=QST[qState(q)];return `<div class="li" style="gap:8px"><button class="grow" data-a="q-open" data-id="${q.id}" style="all:unset;cursor:pointer;flex:1;min-width:0"><div class="t">${esc((q.client||{}).name||'(no name)')} <span class="pill ${sc}">${sl}</span></div>
  <div class="muted">${esc(q.no||'')} · ${esc(q.address||'(no address)')} · <b>${money(q.status==='booked'&&has(q.bookedTotal)?q.bookedTotal:jobTotal(q))}</b></div><div class="muted">${esc(qWhen(q))}</div></button>
  ${qState(q)==='follow'?`<button class="btn small" data-a="q-follow" data-id="${q.id}">Follow up</button>`:qOpen(q)?`<button class="btn small" data-a="q-bookid" data-id="${q.id}">&#128197; Book it</button>`:''}</div>`}
async function vQuotes(){const all=(await DB.view('quotes')).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0)),tab=S.qTab||'open',qq=(S.qQ||'').trim().toLowerCase();
  const T=[['open','Open',q=>qOpen(q)],['follow','Follow up',q=>qState(q)==='follow'],['booked','Booked',q=>qState(q)==='booked'],['closed','Not booked',q=>['lost','expired'].includes(qState(q))],['all','All',()=>true]];
  const flt=T.find(t=>t[0]===tab)[2],txt=q=>[q.no,q.address,q.city,(q.client||{}).name,(q.client||{}).email,(q.client||{}).phone,(q.realtor||{}).name,...(q.services||[]).map(x=>x.name)].join(' ').toLowerCase();
  const list=all.filter(flt).filter(q=>!qq||qq.split(/\s+/).every(w=>txt(q).includes(w)));
  return topbar('Quotes',`${all.filter(qOpen).length} open`)+`<main>
  <button class="btn primary block" data-a="q-new">+ New quote</button>
  <input type="search" data-qq value="${esc(S.qQ||'')}" placeholder="Search quotes" aria-label="Search quotes">
  <div class="seg" role="group" aria-label="Which quotes">${T.map(([k,l,fn])=>`<button class="${k===tab?'on':''}" data-a="q-tab" data-v="${k}">${l} (${all.filter(fn).length})</button>`).join('')}</div>
  <div id="qres" class="list">${list.map(qRow).join('')||'<div class="empty">No quotes here.</div>'}</div>
  <button class="btn block" data-a="q-track">&#128200; Quote tracking and automatic follow-ups</button></main>`}

/* Quote tracking (in More/settings): everything here is counted automatically from the quotes */
function qRange(k){const t=parseYmd(today()),y=t.getFullYear(),m=t.getMonth(),f=d=>ymd(d);
  return k==='month'?[f(new Date(y,m,1)),f(new Date(y,m+1,0))]:k==='90'?[f(new Date(t.getTime()-89*864e5)),today()]:k==='year'?[f(new Date(y,0,1)),f(new Date(y,11,31))]:k==='12m'?[f(new Date(y,m-11,1)),f(new Date(y,m+1,0))]:['0000-01-01','9999-12-31']}
async function vQTrack(){const Qs=qsOf(),rk=S.qRange||'12m',[from,to]=qRange(rk),all=await DB.view('quotes'),jobs=new Map((await DB.view('jobs')).map(j=>[j.id,j]));
  const sent=all.filter(q=>q.sentAt&&qDay(q.sentAt)>=from&&qDay(q.sentAt)<=to),bk=sent.filter(q=>q.status==='booked'),lost=sent.filter(q=>['lost','expired'].includes(qState(q))),open=all.filter(q=>['waiting','follow'].includes(qState(q))),due=all.filter(q=>qState(q)==='follow');
  const val=q=>{const j=q.jobId&&jobs.get(q.jobId);return j?jobTotal(j):has(q.bookedTotal)?+q.bookedTotal:jobTotal(q)};
  const quoted=sent.reduce((s,q)=>s+jobTotal(q),0),won=bk.reduce((s,q)=>s+val(q),0),cxl=bk.filter(q=>{const j=q.jobId&&jobs.get(q.jobId);return j&&j.status==='cancelled'}).length;
  const days=bk.filter(q=>q.bookedAt).map(q=>Math.max(0,(q.bookedAt-q.sentAt)/864e5)),avgD=days.length?days.reduce((a,b)=>a+b,0)/days.length:0,afterF=bk.filter(q=>(q.follows||[]).some(t=>t<=(q.bookedAt||Infinity))).length;
  const pct=(a,b)=>b?Math.round(a/b*100)+'%':'–';
  const kpi=(l,v,s='')=>`<div class="kpi"><div class="l">${l}</div><div class="v">${v}</div>${s?`<div class="s">${s}</div>`:''}</div>`;
  const grp=(fn)=>{const m=new Map();for(const q of sent)for(const [k,l] of fn(q)){if(!k)continue;const g=m.get(k)||{k,lbl:l,n:0,b:0,amt:0};g.n++;if(q.status==='booked'){g.b++;g.amt+=val(q)}m.set(k,g)}return [...m.values()].sort((a,b)=>b.n-a.n)};
  const rate=(rows,max=8)=>rows.length?rows.slice(0,max).map(r=>`<div class="brow" title="${esc(r.lbl)}: ${r.b} of ${r.n} booked"><span class="nm">${esc(r.lbl)}</span><span class="bar"><i style="width:${Math.max(1.5,r.b/r.n*100).toFixed(1)}%"></i></span><span class="n"><b>${pct(r.b,r.n)}</b> · ${r.b}/${r.n}</span></div>`).join(''):'<div class="muted">No quotes sent in this range.</div>';
  const why=(()=>{const m=new Map();for(const q of lost){const k=qState(q)==='expired'?'Expired with no answer':q.lostWhy||'No reason picked';m.set(k,(m.get(k)||0)+1)}const top=Math.max(1,...m.values());
    return m.size?[...m.entries()].sort((a,b)=>b[1]-a[1]).map(([k,n])=>`<div class="brow"><span class="nm">${esc(k)}</span><span class="bar"><i style="width:${(n/top*100).toFixed(1)}%;background:var(--bad)"></i></span><span class="n"><b>${n}</b></span></div>`).join(''):'<div class="muted">No lost quotes in this range.</div>'})();
  const mon=(()=>{const m=new Map();for(const q of sent){const k=qDay(q.sentAt).slice(0,7),g=m.get(k)||{k,n:0,b:0};g.n++;if(q.status==='booked')g.b++;m.set(k,g)}const rows=[...m.values()].sort((a,b)=>a.k.localeCompare(b.k)),top=Math.max(1,...rows.map(r=>r.n));
    const mn=k=>{const [y,mo]=k.split('-').map(Number);return new Date(y,mo-1,1).toLocaleDateString([],{month:'short',year:'2-digit'})};
    return rows.length?rows.map(r=>`<div class="brow" title="${mn(r.k)}: ${r.n} sent, ${r.b} booked"><span class="nm">${mn(r.k)}</span><span class="bar" style="position:relative"><i style="width:${(r.n/top*100).toFixed(1)}%;background:color-mix(in srgb,var(--accent) 30%,transparent);position:absolute;left:0;top:0;bottom:0"></i><i style="width:${(r.b/top*100).toFixed(1)}%;position:absolute;left:0;top:0;bottom:0"></i></span><span class="n"><b>${r.b}</b> of ${r.n}</span></div>`).join('')+'<div class="muted">Dark = booked, light = sent.</div>':'<div class="muted">No quotes sent in this range.</div>'})();
  const o=(k,l,ph='')=>`<label class="f">${l}<input type="number" inputmode="numeric" data-off="quote.${k}" data-num value="${esc(Qs[k])}" placeholder="${esc(ph)}" style="width:110px"></label>`;
  const tx=(k,l,rows=2)=>`<label class="f">${l}<textarea data-off="quote.${k}" rows="${rows}">${esc(Qs[k])}</textarea></label>`;
  const R=[['month','This month'],['90','Last 90 days'],['12m','Last 12 months'],['year','This year'],['all','All time']];
  return oTop('Quote tracking')+`<main>
  <div class="muted">Counted automatically from your quotes. Nothing to type: a quote counts as sent when you tap Email quote, booked when its job is saved, and lost when you tap Not booked or it expires.</div>
  <label class="f">Dates<select data-qr>${R.map(([k,l])=>`<option value="${k}" ${rk===k?'selected':''}>${l}</option>`).join('')}</select></label>
  <div class="kpis">${kpi('Quotes sent',String(sent.length),`${money(Math.round(quoted))} quoted`)}${kpi('Booked',String(bk.length),`${money(Math.round(won))} in jobs`)}
   ${kpi('Booking rate',pct(bk.length,sent.length),`${pct(won,quoted)} of the dollars quoted`)}${kpi('Not booked',String(lost.length),'lost or expired')}
   ${kpi('Waiting on reply',String(open.length),money(Math.round(open.reduce((s,q)=>s+jobTotal(q),0)))+' still open')}${kpi('Follow-ups due',String(due.length),due.length?'<button class="linkbtn" data-a="q-listdue">Show them</button>':'all caught up')}
   ${kpi('Days to book',bk.length?avgD.toFixed(1):'–','on average, after sending')}${kpi('Booked after a follow-up',String(afterF),bk.length?pct(afterF,bk.length)+' of booked quotes':'')}</div>
  ${cxl?`<div class="muted">${cxl} booked quote${cxl===1?' was':'s were'} cancelled later.</div>`:''}
  <div class="card"><b>Sent and booked by month</b>${mon}</div>
  <div class="card"><b>Booking rate by service</b><div class="muted">Out of the quotes that had that service.</div>${rate(grp(q=>(q.services||[]).map(x=>[(x.name||'Other').trim().toLowerCase(),x.name||'Other'])))}</div>
  <div class="card"><b>Booking rate by how they're buying</b>${rate(grp(q=>[[q.loan||'none',WSL.lbl(q,'loan')||'Not picked']]))}</div>
  <div class="card"><b>Booking rate by agent</b>${rate(grp(q=>[[(q.realtor||{}).name?(q.realtor.name||'').trim().toLowerCase():'none',(q.realtor||{}).name||'No agent']]))}</div>
  <div class="card"><b>Why quotes were not booked</b>${why}</div>
  <div class="card"><b>Automatic follow-ups</b><div class="muted">The app reminds you to follow up on quotes with no answer: on the home screen and in Quotes. Tapping Follow up opens an email already written for you.</div>
   <div class="grid2">${o('followDays','Remind me after (days)','3')}${o('maxFollow','Follow-ups per quote (0 = off)','2')}</div>
   ${o('validDays','New quotes are good for (days)','30')}
   <label style="display:flex;gap:10px;align-items:center;margin:6px 0"><input type="checkbox" data-qhome ${Qs.homeNudge?'checked':''} style="width:auto;flex:none"><span>Show follow-up reminders on the home screen</span></label>
   <div class="muted">A quote that passes its date moves to Not booked (expired) by itself.</div></div>
  <div class="card"><b>Email wording</b><div class="muted">Fill-ins: {first} {client} {address} {total} {expires} {phone} {company}</div>
   ${tx('intro','Opening line of the quote email')}${tx('closing','Closing line')}${tx('follow','Follow-up email',5)}</div></main>`}

async function qOpenId(id){const q=await DB.get('quotes',id);if(!q){toast('That quote is gone');return}S.job=qClone(q);S.jobNew=false;S.jobDirty=false;S.qLostPick=false;go('quote')}
async function qBook(q){await qSave(q);const n=newJob(today());Object.assign(n,{address:q.address||'',city:q.city||'',yearBuilt:q.yearBuilt||'',sqft:q.sqft||'',miles:q.miles||'',mins:q.mins||0,milesFor:q.milesFor||'',
  client:qClone(q.client||{}),realtor:qClone(q.realtor||{}),clients2:qClone(q.clients2||[]),realtors2:qClone(q.realtors2||[]),services:qClone(q.services||[]),discounts:qClone(q.discounts||[]),travelManual:q.travelManual??'',priceManual:q.priceManual??'',notes:[q.loan&&'Buying with: '+WSL.lbl(q,'loan'),q.note].filter(Boolean).join('\n'),loan:q.loan||'',fromQuote:q.id});if(q.src)n.src=q.src;if(noTrav(q))n.noTravel=true;else delete n.noTravel;if(q.noAge||OFF.ageOff&&!ageAdd(q))n.noAge=true;else delete n.noAge;
  if(q.clientId)n.clientId=q.clientId;if(q.realtorId)n.realtorId=q.realtorId;
  S.accNote=false;S.job=n;S.jobNew=true;S.jobDirty=true;go('job');if(S.view==='job')S.stack[S.stack.length-1].job=q;toast('Quote filled in. Pick the date and time, then tap Book it.')}
/* Quote emails (first send, resend, follow-up) go to the client only, never the agent (Jacob 2026-12-29) */
function qMailURL(q,subject,body){return `mailto:${encodeURIComponent(pEmails(jClients(q)))}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`}
function qMail(q,subject,body){location.href=qMailURL(q,subject,body)}
async function qFollow(q){if(!q)return;qMail(q,'Following up: inspection quote for '+(q.address||'your property'),qFill(qsOf().follow,q)+`\n\n${[REP.inspectorName,REP.company,REP.phone].filter(Boolean).join('\n')}`);
  (q.follows=q.follows||[]).push(Date.now());q.updatedAt=Date.now();await qPut(q);toast('Follow-up written. Send it from your mail app.')}
/* Home screen: Quotes buttons and the follow-up reminder.
   Jacob 2026-12-24: tap the heading to minimize the list. Minimized, the heading shows a red !!! on yellow, so due follow-ups are not forgotten. Remembered per device (fi_qduemin). */
async function quoteHome(){const all=await DB.view('quotes'),open=all.filter(qOpen).length,due=qsOf().homeNudge?all.filter(q=>qState(q)==='follow').sort((a,b)=>qLast(a)-qLast(b)):[],qMin=localGet('qduemin')==='1';
  return `<div class="row"><button class="btn grow" data-a="q-new">+ Quote</button><button class="btn grow" data-a="q-list">&#128172; Quotes${open?` (${open} open)`:''}</button></div>
  ${due.length?`<section class="hgrp qdue${qMin?' min':''}"><h2 class="hfold"><button type="button" data-a="q-duemin" aria-expanded="${!qMin}" title="${qMin?'Tap to open':'Tap to minimize'}"><span>Quotes to follow up (${due.length})</span><span class="hbang" role="img" aria-label="Needs attention">!!!</span><span class="cbchev" aria-hidden="true">${qMin?'\u25B8':'\u25BE'}</span></button></h2><div class="list">${due.slice(0,5).map(qRow).join('')}</div>${due.length>5?`<button class="btn block" data-a="q-listdue">Show all ${due.length}</button>`:''}</section>`:''}`}

$app.addEventListener('click',async e=>{const b=e.target.closest('[data-a^="q-"]');if(!b)return;const a=b.dataset.a,q=S.job&&S.job.kind==='quote'?S.job:null;
  switch(a){
  case 'q-new':S.job=await newQuote();S.jobNew=true;S.jobDirty=false;S.qLostPick=false;go('quote');break;
  case 'q-list':S.qTab='open';go('quotes');break;
  case 'q-listdue':S.qTab='follow';if(S.view==='quotes')await rerender();else go('quotes');break;
  case 'q-duemin':{const c=b.closest('.hgrp'),on=!c.classList.contains('min');localSet('qduemin',on?'1':'');c.classList.toggle('min',on);b.setAttribute('aria-expanded',String(!on));b.title=on?'Tap to open':'Tap to minimize';b.querySelector('.cbchev').textContent=on?'\u25B8':'\u25BE';break}
  case 'q-tab':S.qTab=b.dataset.v;await rerender();break;
  case 'q-track':go('qtrack');break;
  case 'q-open':await qOpenId(b.dataset.id);break;
  case 'q-bookid':{const x=await DB.get('quotes',b.dataset.id);if(x)await qBook(x);break}
  case 'q-book':if(!q)break;if(!qWorth(q)){toast('Add the client or the address first');break}await qBook(q);break;
  case 'q-email':{if(!q)break;if(!qWorth(q)){toast('Add the client first');break}if(!((q.client||{}).email||'').trim())toast('No client email yet. Your mail app opens so you can type it.');
    const first=!q.sentAt;if(first)q.sentAt=Date.now();q.lastSent=Date.now();q.sends=(q.sends||0)+1;if(q.status!=='booked')q.status='open';await qSave(q);
    qMail(q,`Inspection quote ${q.no||''}: ${q.address||''}`.trim(),quoteText(q));setTimeout(()=>{if(S.view==='quote')rerender()},400);break}
  case 'q-sent':if(!q)break;if(!qWorth(q)){toast('Add the client first');break}q.sentAt=Date.now();q.sentVia='phone';await qSave(q);toast('Marked as sent');await rerender();break;
  case 'q-pdf':if(!q)break;await qSave(q);await printDoc({html:await quoteHTML(q),addr:addrOf(q),company:REP.company||'',title:`${q.no||'Quote'} ${(q.address||'').replace(/[^\w\- ]+/g,'').trim()} quote`,firstHeader:false});break;
  case 'q-follow':{const x=q&&q.id===b.dataset.id?q:await DB.get('quotes',b.dataset.id);await qFollow(x);if(q&&x===q)S.jobDirty=false;await rerender();break}
  case 'q-loan':if(!q)break;qLoanSet(q,b.dataset.v);S.jobDirty=true;await rerender();break;
  case 'q-lost':S.qLostPick=!S.qLostPick;await rerender();break;
  case 'q-lostwhy':if(!q)break;q.status='lost';q.lostWhy=b.dataset.v;q.lostAt=Date.now();S.qLostPick=false;await qSave(q);toast('Marked not booked');await rerender();break;
  case 'q-reopen':if(!q)break;q.status='open';delete q.lostWhy;delete q.lostAt;if(q.sentAt&&qExp(q)<today())q.sentAt=Date.now();await qSave(q);await rerender();break;
  case 'q-del':if(!q)break;if(!(await ask('Delete this quote? It also comes out of Quote tracking.','Delete')))break;clearTimeout(qTimer);if(await DB.get('quotes',q.id))await delO('quotes',q.id);S.jobDirty=false;toast('Quote deleted');back();break;
  }});
$app.addEventListener('input',e=>{const t=e.target;if(t.dataset.qq!==undefined){S.qQ=t.value;clearTimeout(S.qqT);S.qqT=setTimeout(()=>swapParts(['qres']),250)}
  if(t.dataset.j!==undefined&&S.view==='quote')qSaveSoon()});
$app.addEventListener('change',async e=>{const t=e.target;if(t.dataset.qr!==undefined){S.qRange=t.value;await rerender()}
  if(t.dataset.qhome!==undefined){OFF.quote={...(OFF.quote||{}),homeNudge:t.checked};saveOffSoon();toast('Saved')}
  if(t.dataset.auck!==undefined){const a=OFF.auto=OFF.auto||{},p=t.dataset.auck.split('.');
    if(p.length===1){a[p[0]]=t.checked;if(p[0]==='on'&&t.checked&&!a.key)a.key=wrKey()}else{a[p[0]]={...(a[p[0]]||{}),[p[1]]:t.checked};if(p[1]==='on'&&t.checked)a[p[0]].since=Date.now()}
    await saveOff();await rerender();if(p[0]==='on'&&t.checked&&AUTO.ready())AUTO.all(true).catch(()=>{});return}
  if(t.dataset.jnoauto!==undefined){if(S.job){S.job.noAuto=t.checked;S.jobDirty=true}return}
  if(t.dataset.jnorev!==undefined){if(S.job){S.job.noReview=t.checked;S.jobDirty=true}return}
  if(t.dataset.signcode!==undefined){OFF.signCode=t.checked;await saveOff();await rerender();return}
  if(t.dataset.agloc!==undefined){OFF.agLoc=t.checked;await saveOff();await rerender();return}
  if(t.dataset.signpage!==undefined){OFF.signPage=t.checked;await saveOff();await rerender();return}
  if(t.dataset.wron!==undefined){OFF.webReq={...(OFF.webReq||{}),on:t.checked};if(t.checked&&!OFF.webReq.key)OFF.webReq.key=wrKey();await saveOff();await rerender();if(t.checked)WREQ.poll(true).then(ch=>{if(ch)rerender()});return}
  if(t.dataset.mjobs!==undefined){OFF.mileJobs=t.checked;await saveOff();await rerender()}
  if(t.dataset.mrate!==undefined){(OFF.mileRates=OFF.mileRates||{})[t.dataset.mrate]=t.value===''?'':+t.value;await saveOff();toast('Rate saved')}});
/* Bookkeeping page settings */
$app.addEventListener('change',async e=>{const t=e.target;if(S.view!=='books')return;
  if(t.dataset.bky!==undefined){S.bkY=+t.value;await rerender();return}
  if(!can('office'))return;const B=bkOf();
  if(t.dataset.bkmile!==undefined){B.mileReimb=t.checked;bkSave(B);await saveOff();toast(t.checked?'Job miles now count as a business expense':'Job miles left out until paid back');await rerender()}
  if(t.dataset.bkform!==undefined){B.form=t.value;bkSave(B);await saveOff();toast(t.value==='scorp'?'Using Form 1120-S (S corp)':'Using Schedule C');await rerender()}
  if(t.dataset.bk!==undefined){B[t.dataset.bk]=t.value===''?BK0[t.dataset.bk]:+t.value;bkSave(B);await saveOff();toast('Saved');await rerender()}
  if(t.dataset.bkpfx!==undefined){const v=t.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,3);B.invPfx={...(B.invPfx||{}),[t.dataset.bkpfx]:v};if(!v)delete B.invPfx[t.dataset.bkpfx];bkSave(B);await saveOff();toast('Saved');await rerender()}
  if(t.dataset.bkt!==undefined){const k=t.dataset.bkt;B.tax={...B.tax,[k]:k==='on'?t.checked:k==='rate'?(t.value===''?'':+t.value):t.value};bkSave(B);await saveOff();toast(k==='on'?(t.checked?'Sales tax on for new jobs':'Sales tax off'):'Saved');await rerender()}});
/* ---------- Import contacts from a file (Jacob 2026-12-17) ----------
   CSV from Google Contacts, Outlook, another program or a spreadsheet, or a .vcf (vCard) file from a phone's Contacts app.
   Review screen: pick who to bring in, client or agent, and what to do with people already saved: ignore, merge (fill in blanks), replace, or add as new. */
function ciCsv(txt){txt=txt.replace(/^\uFEFF/,'');const L0=(txt.split(/\r?\n/)[0]||''),cnt=c=>L0.split(c).length;
  const D=[',',';','\t'].sort((a,b)=>cnt(b)-cnt(a))[0];const rows=[];let row=[],f='',q=false;
  for(let i=0;i<txt.length;i++){const c=txt[i];
    if(q){if(c==='"'){if(txt[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
    else if(c==='"'&&f==='')q=true;else if(c===D){row.push(f);f=''}
    else if(c==='\n'||c==='\r'){if(c==='\r'&&txt[i+1]==='\n')i++;row.push(f);f='';if(row.some(x=>x.trim()))rows.push(row);row=[]}
    else f+=c}
  row.push(f);if(row.some(x=>x.trim()))rows.push(row);return rows}
function vcfParse(txt){const qp=s=>{try{return new TextDecoder().decode(new Uint8Array((s.replace(/=\r?\n/g,'').match(/=[0-9A-F]{2}|[^=]/gi)||[]).flatMap(x=>x.length===3&&x[0]==='='?[parseInt(x.slice(1),16)]:[...new TextEncoder().encode(x)])))}catch(e){return s}};
  const lines=txt.replace(/\r\n/g,'\n').replace(/\n[ \t]/g,'').replace(/=\n/g,'=\r\n').split('\n'),out=[];let c=null;
  const un=v=>v.replace(/\\n/gi,'\n').replace(/\\([,;\\])/g,'$1');
  for(let i=0;i<lines.length;i++){let ln=lines[i];
    if(/^BEGIN:VCARD/i.test(ln)){c={tel:[],email:[]};continue}if(!c)continue;if(/^END:VCARD/i.test(ln)){out.push(c);c=null;continue}
    while(/ENCODING=QUOTED-PRINTABLE/i.test(ln)&&/=\r?$/.test(ln)&&i+1<lines.length)ln=ln.replace(/=\r?$/,'')+lines[++i];
    const m=ln.match(/^([^:]+):(.*)$/);if(!m)continue;const pr=m[1].toUpperCase(),key=pr.split(';')[0].replace(/^ITEM\d+\./,'');let v=m[2].replace(/\r$/,'');if(/QUOTED-PRINTABLE/.test(pr))v=qp(v);
    if(key==='FN')c.fn=un(v);else if(key==='N'){const p=v.split(';').map(un);c.n=[p[1],p[2],p[0]].filter(x=>x&&x.trim()).join(' ')}
    else if(key==='TEL'){(/CELL|MOBILE/.test(pr)?c.tel.unshift.bind(c.tel):c.tel.push.bind(c.tel))(v.trim())}else if(key==='EMAIL')c.email.push(v.trim());
    else if(key==='ORG')c.org=un(v).split(';').filter(Boolean).join(', ');else if(key==='NOTE')c.note=un(v);else if(key==='CATEGORIES')c.cat=un(v)}
  return [['Name','Phone','Other phone','Email','Other email','Company','Notes','Labels'],...out.map(c=>[c.fn||c.n||'',c.tel[0]||'',c.tel.slice(1).join(', '),c.email[0]||'',c.email.slice(1).join(', '),c.org||'',c.note||'',c.cat||''])]}
/* Which columns hold what. phone and email are lists: the first one filled in wins, the rest are kept as "other". */
const CI_F=[['name','Full name'],['first','First name'],['last','Last name'],['phone','Phone'],['email','Email'],['company','Brokerage / company'],['notes','Notes'],['labels','Labels / groups']];
function ciGuess(h){const H=h.map(x=>String(x||'').trim().toLowerCase()),one=(...re)=>{for(const r of re){const i=H.findIndex(x=>r.test(x));if(i>=0)return [i]}return []},
  all=(ok,bad,pri=[])=>{const ix=H.map((x,i)=>ok.test(x)&&!bad.test(x)?i:-1).filter(i=>i>=0);return ix.sort((a,b)=>{const p=x=>{const k=pri.findIndex(r=>r.test(H[x]));return k<0?99:k};return p(a)-p(b)||a-b})};
  return {name:one(/^(name|full name|display name|contact name|contact)$/,/^(file as)$/),first:one(/^(first name|given name|first)$/),last:one(/^(last name|family name|surname|last)$/),
   phone:all(/phone|mobile|cell|tel/,/type|label|fax|pager/,[/mobile|cell/,/^phone 1 - value$|^phone$|primary/]),email:all(/e-?mail/,/type|label|display/),
   company:one(/^(organization name|organization 1 - name|company|brokerage|company name|business|office|organization)$/),notes:one(/^notes?$/),labels:one(/^(labels|group membership|categories)$/)}}
const CI_AG=/\b(realty|real estate|realtors?|broker(age)?|re\/?max|remax|keller|kw|coldwell|century ?21|berkshire|exp|tucker|sotheby'?s|compass|howard hanna|carpenter|homes|properties|agent|listing)\b/i;
const ciD=s=>String(s||'').replace(/\D/g,'').slice(-10),ciN=s=>String(s||'').trim().toLowerCase().replace(/\s+/g,' '),ciE=s=>String(s||'').trim().toLowerCase();
function ciPhoneFmt(p){p=String(p||'').split(':::')[0].trim();const d=p.replace(/\D/g,'').replace(/^1(?=\d{10}$)/,'');return d.length===10?`(${d.slice(0,3)}) ${d.slice(3,6)}-${d.slice(6)}`:p}
function ciMatch(p,L){const e=ciE(p.email),d=ciD(p.phone),n=ciN(p.name);
  let r=e&&L.find(x=>ciE(x.email)===e);if(r)return {rec:r,by:'email'};r=d.length===10&&L.find(x=>ciD(x.phone)===d);if(r)return {rec:r,by:'phone'};
  r=n&&L.find(x=>ciN(x.name)===n);return r?{rec:r,by:'name'}:null}
/* What merging (fill in blanks) or replacing would change on a saved card */
function ciDiff(p,rec,how){const F=['name','phone','email','company','notes'],ch=[];for(const f of F){const v=p[f];if(!v)continue;const o=rec[f]||'';
    if(f==='notes'){if(!o.includes(v))ch.push(f);continue}
    if(how==='replace'?o!==v:!o)ch.push(f);else if(how==='merge'&&o&&(f==='phone'?ciD(o)!==ciD(v):f==='email'?ciE(o)!==ciE(v):false))ch.push('other '+f)}
  if(how==='merge'&&(p.op||[]).some(x=>ciD(x)!==ciD(rec.phone))&&!ch.includes('other phone'))ch.push('other phone');
  return ch.map(x=>x.replace('company','brokerage').replace(/^other (phone|email)$/,'other $1 (in notes)'))}
function ciBuild(){const C=S.ci,M=C.map,g=(r,ix)=>{for(const i of ix||[]){const v=String(r[i]||'').split(':::')[0].trim();if(v)return v}return ''},
   rest=(r,ix,f)=>(ix||[]).flatMap(i=>String(r[i]||'').split(':::')).map(x=>x.trim()).filter(Boolean).filter(x=>f(x));
  let P=C.rows.map((r,i)=>{const name=g(r,M.name)||[g(r,M.first),g(r,M.last)].filter(Boolean).join(' '),phone=ciPhoneFmt(g(r,M.phone)),email=g(r,M.email),
     p={i,name,phone,email,company:g(r,M.company),notes:g(r,M.notes),labels:(M.labels||[]).map(i=>String(r[i]||'')).join(' ').split(':::').map(x=>x.replace(/\* ?myContacts|\bmyContacts\b|\* ?starred/gi,'').trim()).filter(Boolean).join(', ').replace(/^[\s:,;]+|[\s:,;]+$/g,'')};
    p.op=rest(r,M.phone,x=>ciD(x)!==ciD(phone)).map(ciPhoneFmt);p.oe=rest(r,M.email,x=>ciE(x)!==ciE(email));
    if(!g(r,M.name)&&g(r,M.first)&&g(r,M.last))p.fl=[g(r,M.first),g(r,M.last)];
    p.ag=CI_AG.test([p.company,p.labels,(email.split('@')[1]||'')].join(' '))||/\b(realtor|agent|broker)\b/i.test(name);return p}).filter(p=>p.name||p.phone||p.email);
  /* Same person twice in the file (same email or phone): fold into one */
  const seen=new Map(),out=[];C.inFile=0;
  for(const p of P){const ks=[ciE(p.email)&&'e'+ciE(p.email),ciD(p.phone).length===10&&'p'+ciD(p.phone)].filter(Boolean),hit=ks.map(k=>seen.get(k)).find(Boolean);
    if(hit){for(const f of ['name','phone','email','company','notes','labels'])if(!hit[f]&&p[f])hit[f]=p[f];hit.op.push(...p.op);hit.oe.push(...p.oe);hit.ag=hit.ag||p.ag;C.inFile++}
    else{out.push(p);ks.forEach(k=>seen.set(k,p))}}
  for(const p of out){if(!p.name)p.name=p.email||p.phone;p.kind=C.as==='auto'?(p.ag?'realtors':'clients'):C.as;p.on=true;ciMatchOne(p)}
  C.P=out}
function ciMatchOne(p){const C=S.ci,m=ciMatch(p,C.ex[p.kind]);p.m=m;const o=C.ex[p.kind==='clients'?'realtors':'clients'],m2=!m&&ciMatch(p,o);p.other=m2&&m2.by!=='name'?m2.rec.name:''}
const ciAct=p=>p.m?(p.act||S.ci.dup):'add';
async function ciOpen(file){const txt=await file.text();let rows;
  if(/^\s*BEGIN:VCARD/i.test(txt))rows=vcfParse(txt);else rows=ciCsv(txt);
  if(!rows||rows.length<2){toast('No contacts found in that file. Use a .csv or .vcf contacts file.');return}
  const head=rows[0].map(x=>String(x).trim()),body=rows.slice(1),map=ciGuess(head);
  if(!map.name.length&&!map.first.length&&!map.last.length){toast('Could not find a name column. Pick the columns on the next screen.')}
  S.ci={file:file.name,head,rows:body,map,as:(S.crmTab||'clients')==='realtors'?'realtors':'auto',dup:'skip',show:'all',q:'',n:200,
    ex:{clients:await DB.all('clients').catch(()=>[]),realtors:await DB.all('realtors').catch(()=>[])}};
  if(/agent|realtor/i.test(file.name))S.ci.as='realtors';ciBuild();go('cimp')}
function ciShown(){const C=S.ci,q=ciN(C.q);return C.P.filter(p=>(C.show==='all'||(C.show==='dup'?!!p.m:C.show==='off'?!p.on:p.kind===C.show))&&(!q||ciN([p.name,p.phone,p.email,p.company,p.labels].join(' ')).includes(q)))}
function ciCounts(){const C=S.ci,on=C.P.filter(p=>p.on),a={add:0,merge:0,replace:0,skip:0,new:0};for(const p of on)a[ciAct(p)]++;return {on:on.length,...a}}
function ciBtnText(){const k=ciCounts(),n=k.add+k.new,parts=[n&&`add ${n}`,k.merge&&`merge ${k.merge}`,k.replace&&`replace ${k.replace}`].filter(Boolean);
  return parts.length?'Import: '+parts.join(', ')+(k.skip?` (ignore ${k.skip})`:''):'Nothing to import'}
function ciRow(p){const C=S.ci,act=ciAct(p),diff=p.m&&act!=='skip'&&act!=='new'?ciDiff(p,p.m.rec,act):[];
  const bys={email:'same email',phone:'same phone',name:'same name'};
  return `<div class="cirow${p.on?'':' off'}" data-cirow="${p.i}"><label class="cichk"><input type="checkbox" data-cion="${p.i}" ${p.on?'checked':''} aria-label="Import ${esc(p.name)}"></label>
   <div class="grow" style="min-width:0"><div class="t">${esc(p.name)}</div><div class="muted">${[p.company,p.phone,p.email].filter(Boolean).map(esc).join(' · ')}${p.labels?` · <i>${esc(p.labels)}</i>`:''}</div>
   ${p.m?`<div class="cidup"><span class="citag">Already saved (${bys[p.m.by]}): ${esc(p.m.rec.name||'')}</span>
     <select data-ciact="${p.i}" aria-label="What to do with ${esc(p.name)}">${[['skip','Ignore'],['merge','Merge'],['replace','Replace'],['new','Add as new']].map(([v,l])=>`<option value="${v}" ${act===v?'selected':''}>${l}${!p.act&&C.dup===v?' (default)':''}</option>`).join('')}</select>
     ${act==='merge'||act==='replace'?`<span class="muted">${diff.length?(act==='merge'?'Fills in ':'Changes ')+diff.join(', '):'Nothing new to add'}</span>`:''}</div>`:''}
   ${p.other?`<div class="muted" style="color:var(--warn)">Also saved as ${p.kind==='clients'?'an agent':'a client'}: ${esc(p.other)}</div>`:''}</div>
   <button class="btn small ${p.kind==='realtors'?'primary':''}" data-a="o-cikind" data-i="${p.i}" title="Switch between client and agent">${p.kind==='realtors'?'Agent':'Client'}</button></div>`}
async function vCImp(){const C=S.ci;if(!C)return oTop('Import contacts')+'<main><div class="empty">Open a file from Clients &amp; agents.</div></main>';
  if(C.done){const d=C.done;return oTop('Import contacts')+`<main><div class="card"><b>Done</b><div>${[[d.add,'added'],[d.merge,'merged'],[d.replace,'replaced'],[d.skip,'ignored (already saved)']].filter(x=>x[0]).map(([n,l])=>`${n} ${l}`).join(', ')||'Nothing changed'}.</div>
     <div class="muted">From ${esc(C.file)}. Clients and agents sync to every device like the rest of the office data.</div>
     <div class="row"><button class="btn primary grow" data-a="o-cidone">Back to Clients &amp; agents</button>${d.undo?'<button class="btn" data-a="o-ciundo">Undo this import</button>':''}</div></div></main>`}
  const k=ciCounts(),dupN=C.P.filter(p=>p.m).length,agN=C.P.filter(p=>p.kind==='realtors').length,sh=ciShown(),opt=(f,sel)=>`<option value="-1">(none)</option>`+C.head.map((h,i)=>`<option value="${i}" ${sel.includes(i)?'selected':''}>${esc(h||'Column '+(i+1))}</option>`).join('');
  return oTop('Import contacts')+`<main>
   <div class="card"><b>${esc(C.file)}</b><div class="muted">${C.P.length} people found${C.inFile?`, ${C.inFile} listed twice in the file were joined`:''}. ${dupN?`${dupN} already saved.`:'None are saved yet.'}</div>
    <label class="f">Import as<select data-cias>${[['auto','Sort for me'],['realtors','All real estate agents'],['clients','All clients']].map(([v,l])=>`<option value="${v}" ${C.as===v?'selected':''}>${l}</option>`).join('')}</select></label>
    <label class="f">When someone is already saved<select data-cidup>${[['skip','Ignore them (keep what is saved)'],['merge','Merge: fill in missing phone, email, brokerage, notes'],['replace','Replace saved details with the file\'s'],['new','Add them again as a new card']].map(([v,l])=>`<option value="${v}" ${C.dup===v?'selected':''}>${l}</option>`).join('')}</select></label>
    <div class="muted">Sort for me: people whose brokerage, email or Google label says real estate become agents; the rest become clients. Tap Agent or Client on a person to switch. You can change any one person below. A matched person is someone with the same email, phone or name.</div>
    <details><summary style="font-weight:600;cursor:pointer">Columns in the file</summary><div class="muted">Only change these if names or numbers look wrong below.</div>
     <div class="grid2">${CI_F.map(([f,l])=>`<label class="f">${l}<select data-cimap="${f}">${(f==='phone'||f==='email')&&C.map[f].length>1?`<option value="auto" selected>Any ${l.toLowerCase()} column (${C.map[f].length})</option>`:''}${opt(f,(f==='phone'||f==='email')&&C.map[f].length>1?[]:C.map[f])}</select></label>`).join('')}</div></details></div>
   <div class="seg" role="group" aria-label="Show">${[['all',`All ${C.P.length}`],['realtors',`Agents ${agN}`],['clients',`Clients ${C.P.length-agN}`],['dup',`Already saved ${dupN}`],['off',`Unticked ${C.P.length-k.on}`]].map(([v,l])=>`<button class="${C.show===v?'on':''}" data-a="o-cishow" data-v="${v}" aria-pressed="${C.show===v}">${l}</button>`).join('')}</div>
   <input type="search" data-ciq value="${esc(C.q)}" placeholder="Search the file">
   <div id="cires"><div class="row"><button class="btn small" data-a="o-ciall" data-v="1">Tick all shown</button><button class="btn small" data-a="o-ciall" data-v="0">Untick all shown</button>${C.show!=='realtors'?`<button class="btn small" data-a="o-ciall" data-v="ag">Agents only</button>`:''}</div>
    <div class="list cilist">${sh.slice(0,C.n).map(ciRow).join('')||'<div class="empty">No one here.</div>'}</div>
    ${sh.length>C.n?`<button class="btn block" data-a="o-cimore">Show ${Math.min(200,sh.length-C.n)} more of ${sh.length-C.n}</button>`:''}</div>
   <div class="cibar"><button class="btn primary block" id="cigo" data-a="o-cigo" ${k.on?'':'disabled'}>${esc(ciBtnText())}</button></div></main>`}
async function ciGo(){const C=S.ci,k=ciCounts();if(!k.on)return;
  if(!(await ask(ciBtnText()+'?\nYou can undo it right after.','Import',false)))return;
  const d={add:0,merge:0,replace:0,skip:0,undo:{made:[],prior:[]}},changed=[];
  await FLN.save(C.P.filter(p=>p.on&&p.fl&&ciAct(p)!=='skip').flatMap(p=>FLN.learn([p.fl])).filter(x=>x[1]!==null));
  for(const p of C.P){if(!p.on)continue;const act=ciAct(p),st=p.kind;
    const extra=[p.op.length&&'Other phone: '+[...new Set(p.op)].join(', '),p.oe.length&&'Other email: '+[...new Set(p.oe)].join(', ')].filter(Boolean).join('\n');
    if(act==='skip'){d.skip++;continue}
    if(act==='add'||act==='new'){const r={id:(st==='clients'?'cl-':'ag-')+uid(),createdAt:Date.now(),imported:C.file};for(const f of ['name','phone','email','company'])if(p[f])r[f]=p[f];
      const n=[p.notes,extra].filter(Boolean).join('\n');if(n)r.notes=n;await putO(st,r);C.ex[st].push(r);d.undo.made.push([st,r.id]);d.add++;continue}
    const r0=await DB.get(st,p.m.rec.id)||p.m.rec,r={...r0};d.undo.prior.push([st,JSON.parse(JSON.stringify(r0))]);
    const addN=s=>{if(s&&!(r.notes||'').includes(s))r.notes=[r.notes,s].filter(Boolean).join('\n')};
    if(act==='replace'){for(const f of ['name','phone','email','company'])if(p[f])r[f]=p[f];addN(p.notes);addN(extra);d.replace++}
    else{for(const f of ['name','phone','email','company'])if(p[f]&&!r[f])r[f]=p[f];
      if(p.phone&&r.phone&&ciD(r.phone)!==ciD(p.phone))p.op.unshift(p.phone);if(p.email&&r.email&&ciE(r.email)!==ciE(p.email))p.oe.unshift(p.email);
      addN(p.notes);addN([p.op.filter(x=>ciD(x)!==ciD(r.phone)).length&&'Other phone: '+[...new Set(p.op.filter(x=>ciD(x)!==ciD(r.phone)))].join(', '),p.oe.filter(x=>ciE(x)!==ciE(r.email)).length&&'Other email: '+[...new Set(p.oe.filter(x=>ciE(x)!==ciE(r.email)))].join(', ')].filter(Boolean).join('\n'));d.merge++}
    if(JSON.stringify(r)!==JSON.stringify(r0)){await putO(st,r);changed.push([st,r])}else d.undo.prior.pop()}
  await ciJobs(changed);if(!d.undo.made.length&&!d.undo.prior.length)d.undo=null;C.done=d;await rerender();toast('Contacts imported')}
/* Booked jobs keep a copy of the client's and agent's details: bring merged or replaced details into them, like saving a contact card does */
async function ciJobs(list){if(!list.length)return;const by=new Map(list.map(([st,r])=>[st+'|'+r.id,[st,r]]));
  for(const x of await DB.all('jobs')){let ch=false;for(const [st,key,sk] of [['clients','clientId','client'],['realtors','realtorId','realtor']]){const h=x[key]&&by.get(st+'|'+x[key]);if(!h)continue;const r=h[1],snap=x[sk]||{};
      for(const f of ['name','phone','email','company'])if(r[f]!==undefined&&(f!=='company'||st==='realtors')&&snap[f]!==r[f]){snap[f]=r[f];ch=true}x[sk]=snap}
    if(ch){x.calDirty=true;await putO('jobs',x)}}}
async function ciUndo(){const d=S.ci&&S.ci.done;if(!d||!d.undo)return;if(!(await ask('Undo this import? People it added are removed and merged cards go back to how they were.','Undo')))return;
  for(const [st,id] of d.undo.made)await delO(st,id);const rest=[];for(const [st,r] of d.undo.prior){delete r._u;/* put back as it was, not combined with the import */await putO(st,r);rest.push([st,r])}await ciJobs(rest);
  d.undo=null;toast('Import undone');S.ci=null;back();}
$app.addEventListener('change',async e=>{const t=e.target,d=t.dataset;
  if(t.id==='ciFile'&&t.files[0]){const f=t.files[0];t.value='';try{await ciOpen(f)}catch(er){toast('Could not read that file.')}return}
  if(S.view!=='cimp'||!S.ci)return;const C=S.ci,P=i=>C.P.find(p=>p.i===+i);
  if(d.cion!==undefined){const p=P(d.cion);p.on=t.checked;const row=t.closest('.cirow');if(row)row.classList.toggle('off',!p.on);ciBar();return}
  if(d.ciact!==undefined){const p=P(d.ciact);p.act=t.value===C.dup?undefined:t.value;await rerender();return}
  if(d.cias!==undefined){C.as=t.value;ciBuild();await rerender();return}
  if(d.cidup!==undefined){C.dup=t.value;for(const p of C.P)delete p.act;await rerender();return}
  if(d.cimap!==undefined){if(t.value!=='auto')C.map[d.cimap]=+t.value<0?[]:[+t.value];ciBuild();await rerender();return}});
$app.addEventListener('input',e=>{const t=e.target;if(t.dataset.ciq===undefined||!S.ci)return;S.ci.q=t.value;S.ci.n=200;clearTimeout(S.ciT);S.ciT=setTimeout(()=>swapParts(['cires']),200)});
function ciBar(){const b=document.getElementById('cigo');if(b){b.textContent=ciBtnText();b.disabled=!ciCounts().on}}
const OVIEWS={books:()=>BILLM.during(vBooks),bmatch:()=>BILLM.during(()=>BM.vList()),stmt:()=>BILLM.during(()=>BM.vStmt()),mlock:()=>BILLM.during(()=>LK.view()),bsheet:()=>BILLM.during(()=>BS.vSheet()),bsopen:()=>BS.vOpen(),bsrec:()=>BS.vRecs(),aulog:vAuLog,wreq:vWReq,expenses:vExpenses,chlog:vChLog,route:vRoute,rcptset:vRcptSet,admin:()=>BILLM.during(vAdmin),sched:vSched,job:vJob,crm:vCrm,contact:vContact,cimp:vCImp,offset:vOffSet,pricing:vOffSet,receipt:vReceipt,rel:()=>RLS.view(),quote:vQuote,quotes:vQuotes,qtrack:vQTrack};
const setPath=(o,p,v)=>{const k=p.split('.');let x=o;for(let i=0;i<k.length-1;i++){if(x[k[i]]==null)x[k[i]]={};x=x[k[i]]}x[k[k.length-1]]=v};
async function upsertContact(store,idKey,snap,h){if(!snap||!snap.name||!snap.name.trim())return;const j=h||S.job;
  let rec=j[idKey]&&await DB.get(store,j[idKey]);
  if(!rec){const all=await DB.all(store),nm=snap.name.trim().toLowerCase();rec=all.find(x=>(x.name||'').trim().toLowerCase()===nm&&((snap.email&&x.email===snap.email)||(snap.phone&&x.phone===snap.phone)||(!snap.email&&!snap.phone)))}
  if(!rec)rec={id:(store==='clients'?'cl-':'ag-')+uid(),createdAt:Date.now()};
  let ch=false;for(const [k,v] of Object.entries(snap))if(v&&rec[k]!==v){rec[k]=v;ch=true}
  if(ch||!j[idKey])await putO(store,rec);j[idKey]=rec.id}
async function fillMiles(quiet){const j=S.job,dest=addrOf(j);if(!j.address){if(!quiet)toast('Enter the address first');return}
  try{if(!quiet)toast('Asking Google Maps…');const r=await driveMiles(dest);setMiles(j,r.miles);j.mins=r.mins;j.milesFor=dest;S.jobDirty=true;
    const el=document.querySelector('[data-j="miles"]');if(el)el.value=r.miles;
    const n=document.getElementById('jmilesnote');if(n)n.textContent=`About ${durText(r.mins)} drive from the office (${r.miles} miles).`;
    const s=document.getElementById('jsum');if(s)s.innerHTML=jobSumHTML(j)}catch(e){if(!quiet)toast(e.message)}}
async function saveJob(hold){const j=S.job,pk=isPick(j);if(!pk)CSZ.fix(j);
  if(!j.date){toast('Pick a date');return false}
  if(OFF.inspectors.length&&!jIns(j).length&&j.status!=='cancelled'&&!(await ask(`No inspector is picked, so this ${pk?'pickup':'job'} will not go on Google Calendar. Save anyway?`,'Save',false)))return false;
  const all=await DB.all('jobs');
  if(clashes(j,all).length&&!(await ask('This inspector is already busy or off at that time. Book it anyway?','Book anyway',false)))return false;
  {const t=tightGaps(j,all);if(t.length&&!(await ask('Tight schedule. '+t.map(gapText).join(' ')+' Book it anyway?','Book anyway',false)))return false}
  if(!pk&&j.status!=='cancelled'){const na=normAddr(j.address),old=all.find(x=>x.id===j.id);
    if(na&&(!old||old.date!==j.date||normAddr(old.address)!==na)){const same=all.filter(x=>x.id!==j.id&&x.status!=='cancelled'&&isJob(x)&&x.date===j.date&&normAddr(x.address)===na);
      if(same.length&&!(await ask(`${addrOf(j)} is already booked that day${same[0].start?' at '+same.map(x=>t12(x.start)).join(', '):''}${(same[0].client||{}).name?' for '+same[0].client.name:''}. Book another job there anyway?`,'Book anyway',false)))return false}}
  accStamp(all.find(x=>x.id===j.id),j);if(accNeedsAsk(j)){const r=await accAsk(j);if(!r)return false}
  if(!pk){
    if(j.address&&!has(j.miles)&&OFF.mapsKey&&navigator.onLine)await fillMiles(true);
    await upsertContact('clients','clientId',j.client);await upsertContact('realtors','realtorId',j.realtor);
    for(const [k,st] of [['clients2','clients'],['realtors2','realtors']]){j[k]=(j[k]||[]).filter(pOK);if(!j[k].length)delete j[k];else for(const x of j[k]){const {id,...snap}=x;await upsertContact(st,'id',snap,x)}}
    j.services=(j.services||[]).filter(x=>(x.name||'').trim()||+x.price||lnManual(x))}
  j.calDirty=true;j.updatedAt=Date.now();if(!pk)await giveInvNo(j);delete j.walk;
  await putO('jobs',j);if(j.insp)localSet('lastinsp',j.insp);S.jobDirty=false;S.jobNew=false;
  if(j.fromQuote)try{await quoteBooked(j)}catch(e){console.warn('quote',e)}
  {const c=autoCfg();if(c.on&&c.contract.on&&c.contract.onBook&&!j.noAuto&&!pk&&isJob(j)&&!j.visit&&!j.hold&&j.status!=='cancelled'&&!j.esign&&!(j.agree&&j.agree.at)&&/^\S+@\S+\.\S+$/.test(((j.client||{}).email||'').trim())&&ESIGN.on()){
    if(c.practice!==false)toast('Practice mode: the agreement was not emailed');else try{const r=await ESIGN.sendOrHold(j);if(r==='sent'){await putO('jobs',j);toast('Agreement emailed to '+j.client.email.trim())}else toast('No signal. The agreement is saved and emails by itself when signal returns.')}catch(e){toast('Agreement not sent: '+e.message)}}}
  if(j.fromReq&&!j.reqMarked){j.reqMarked=true;await putO('jobs',j);WREQ.mark(j.fromReq,'booked',j.id).catch(()=>{})}
  if(j.online&&!j.hold&&j.status!=='cancelled')await WEB.tell(j,'booked');
  if(!pk){const r=await syncPickup(j);if(r.what==='added')S.pkMsg=`Radon pickup added: ${shortDay(r.pk.date)} at ${t12(r.pk.start)}`;else if(r.what==='moved'&&r.pk.status!=='cancelled')S.pkMsg=`Radon pickup moved to ${shortDay(r.pk.date)} at ${t12(r.pk.start)}`;else if(r.what==='removed')S.pkMsg='Radon pickup removed';
    /* the pickup moved along: its access was for the old time too */
    if(r.what==='moved'&&accNeedsAsk(r.pk)&&await accAsk(r.pk,false)){r.pk.calDirty=true;r.pk.updatedAt=Date.now();await putO('jobs',r.pk)}}
  OS.soon(800);return true}
/* Keep the job's radon pickup in step: add it, move it with the job (until it is moved by hand), cancel or restore it with the job, remove it when no service needs it */
async function syncPickup(j,bg){const no={what:''};if(!isJob(j)||j.hold)return no;const h=pkHours(j),pk=(await DB.all('jobs')).find(x=>isPick(x)&&x.parentId===j.id);
  if(!h||j.noPick){if(pk&&!j.noPick){await delO('jobs',pk.id);dropEvents(pk);return {what:'removed'}}return no}
  if(!pk&&j.status==='cancelled')return no;
  const at=new Date(jobStart(j).getTime()+h*36e5),when={date:ymd(at),start:`${pad2(at.getHours())}:${pad2(at.getMinutes())}`};
  const r=pk||{id:'pk-'+j.id,kind:'pickup',parentId:j.id,dur:30,auto:true,insp:jIns(j)[0]||'',notes:'',status:'booked',createdAt:Date.now()},was=JSON.stringify(r),when0=r.date+' '+r.start;
  Object.assign(r,{address:j.address||'',city:j.city||'',client:{name:(j.client||{}).name||'',phone:(j.client||{}).phone||'',email:(j.client||{}).email||''}});
  if(r.auto)Object.assign(r,when);
  if(j.status==='cancelled')r.status='cancelled';else if(r.status==='cancelled'&&!r.cxSelf)r.status='booked';
  if(pk&&JSON.stringify(r)===was)return no;
  const moved=pk&&when0!==r.date+' '+r.start;r.calDirty=true;r.updatedAt=Date.now();await putO('jobs',r,bg);return {what:pk?(moved?'moved':'updated'):'added',pk:r}}

/* "Discard changes?" when leaving an unsaved job */

$app.addEventListener('click',async e=>{const b=e.target.closest('[data-a^="o-"]');if(!b)return;const a=b.dataset.a,j=S.job,C=calInit();
  if(S.view==='sched'&&S.calPick&&calPickTap(a,b,e))return;
  if(b.closest('.dayside')){daySideTap(a,b,e);return}
  switch(a){
  case 'o-sched':go('sched');break;
  case 'o-calpick':if(document.activeElement)document.activeElement.blur();await calPickStart();break;
  case 'o-crm':S.crmQ='';S.crmAll=false;go('crm');break;
  case 'o-admin':go('admin');break;
  case 'o-books':go('books');break;
  case 'o-bkpkg':{const y=S.bkY||(+today().slice(5,7)<=4?+today().slice(0,4)-1:+today().slice(0,4));try{await bkPackage(y)}catch(e){console.error(e);toast('Could not make the package: '+e.message)}break}
  case 'o-bkcont':{const B=bkOf(),L=[...(B.contractors||[])],c0=L.find(c=>c.id===b.dataset.id);if(!can('office')&&c0)break;const r=await contDlg(c0);if(!r)break;
    if(r==='del'){if(!(await ask(`Remove ${c0.name}? Expenses already paid to them keep their amounts.`,'Remove')))break;B.contractors=L.filter(c=>c.id!==c0.id)}else{const i=L.findIndex(c=>c.id===r.id);if(i>=0)L[i]=r;else L.push(r);B.contractors=L}
    bkSave(B);await saveOff();await rerender();break}
  case 'o-offset':if(MGID[b.dataset.st]==='equip')S.eqTab=b.dataset.st==='st-radon'?'radon':'mold';mgOpen(MGID[b.dataset.st]||'company',null,!!b.dataset.st);break;
  case 'o-pricing':mgOpen('booking',null,!!b.dataset.st);break;
  case 'o-sync':NET.forceNow();SGUARD.resume();if(!OG.token()&&STAY.ready())await STAY.fetch();if(!OG.token()&&RENEW.pending()){toast('Renewing Google sign-in… sync follows by itself.');OS.show();break}
    if(!OG.token()){if(RENEW.fail&&OG.acct())toast('Quiet renewal did not work. Pick the company account to sign in again.');try{await OG.connect()}catch(err){toast(err.message);break}}if(Sync.on())Sync.run();OS.run().then(()=>{if(OS.err&&OS.part)toast('Weak signal: your schedule is up to date. Everything else will sync when signal improves.');else if(OS.err)toast(OS.err);else toast('Synced with Google')});OS.show();break;
  case 'o-gconnect':try{await OG.connect();toast('Connected to Google. Syncing…');await rerender();Sync.show('idle','');Sync.soon(500);await OS.run();toast(OS.err||'Synced with Google');await rerender()}catch(err){toast(err.message)}break;
  case 'o-stgs':case 'o-stgsdl':{const gs=STAY_GS.replace('__CID__',Sync.cid());
    if(a==='o-stgs'){try{await navigator.clipboard.writeText(gs);toast('Script copied. Paste it at script.google.com')}catch(err){await saveBlob('field-inspector-stay.gs.txt',new Blob([gs],{type:'text/plain'}),'text/plain')}}
    else await saveBlob('field-inspector-stay.gs.txt',new Blob([gs],{type:'text/plain'}),'text/plain');break}
  case 'o-sttest':try{await saveOff();if(!STAY.url())throw new Error('Paste the Web app URL first.');let j;try{j=await (await fetchT(STAY.url(),{redirect:'follow'},30000)).json()}catch(err){throw new Error('Could not reach the script. Check the Web app URL, and that access is set to Anyone.')}
    if(j.app!=='field-inspector-stay')throw new Error('That URL is a different script. Copy the Web app URL of the stay-signed-in script.');
    toast(j.ready?'The script works.'+(j.linked?' A device is linked.':' Now tap Link this device.'):'The script works, but its Client secret is empty. Paste it, save, and deploy a new version.')}catch(err){toast(err.message)}break;
  case 'o-stlink':try{await saveOff();await STAY.link();toast('This device now stays signed in to Google.');OS.show();OS.soon(500);await rerender()}catch(err){toast(err.message)}break;
  case 'o-stunlink':if(await ask('Unlink this device? It then signs in to Google for an hour at a time again.','Unlink')){await STAY.unlink();await rerender()}break;
  case 'o-stdevs':{const box=document.getElementById('stdevs');if(!box)break;box.innerHTML='<div class="muted">Loading…</div>';
    try{const j=await STAY.call({a:'list',key:STAY.key()});if(j.error)throw new Error(j.error);
      box.innerHTML=`<div class="list">${(j.devices||[]).map(d=>`<div class="li row"><div class="grow"><b>${esc(d.name||'Device')}</b>${d.me?' (this device)':''}<div class="muted">Linked ${esc(new Date(d.added).toLocaleDateString())} · last used ${esc(agoText(d.last))}</div></div>${d.me?'':`<button class="btn small" data-a="o-strm" data-id="${esc(d.id)}">Remove</button>`}</div>`).join('')}</div>
       <button class="btn block" data-a="o-stoff" style="color:var(--bad)">Sign out every device</button><div class="muted">Remove a lost or stolen phone here. It can then no longer get a Google sign-in.</div>`}
    catch(err){box.innerHTML=`<div style="color:var(--bad)">${esc(err.message)}</div>`}break}
  case 'o-strm':if(await ask('Remove this device? It can no longer get a Google sign-in until it is linked again.','Remove')){try{const j=await STAY.call({a:'remove',key:STAY.key(),id:b.dataset.id});if(j.error)throw new Error(j.error);toast('Removed');document.querySelector('[data-a="o-stdevs"]')?.click()}catch(err){toast(err.message)}}break;
  case 'o-stoff':if(await ask('Sign out every device? Each one has to sign in again (and be linked again to stay signed in).','Sign out all')){try{const j=await STAY.call({a:'off',key:STAY.key()});if(j.error)throw new Error(j.error);localSet('ostaykey','');toast('Every device was signed out.');await rerender()}catch(err){toast(err.message)}}break;
  case 'o-gdisc':if(await ask('Disconnect this device from the company Google account? Jobs stay on this device but stop syncing and stop going to Google Calendar.','Disconnect')){OG.off();await rerender()}break;
  case 'o-mode':{const t=today(),e=parseYmd(C.day);e.setDate(e.getDate()+calSpan(C)-1);if(C.mode!=='month'&&t>=C.day&&t<=ymd(e))C.day=t;C.mode=b.dataset.v;weekSnap(C);render();break}
  case 'o-today':{if(b.dataset.v)C.mode=b.dataset.v;C.day=today();weekSnap(C);await render();
    const el=C.mode==='month'?document.getElementById('daylist'):document.querySelector('.tg'),see=document.querySelector('#caltight .banner')||el;
    if(el){const top=see.getBoundingClientRect().top+scrollY-(document.querySelector('header.top')||{offsetHeight:60}).offsetHeight-10;scrollTo({top:Math.max(0,top),behavior:'smooth'});el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),1200)}
    toast('Today: '+longDay(today()));break}
  case 'o-nav':await calGo(+b.dataset.v,!!b.dataset.big);break;
  case 'o-day':C.day=b.dataset.d;if(C.mode!=='month'){C.mode='day';await rerender()}else await calHold();break;
  case 'o-ifilt':{C.who=C.who===b.dataset.id?'':b.dataset.id;await rerender();break}
  case 'o-tightx':await TIGHT.dismiss(b.dataset.k,b.dataset.d);break;
  case 'o-tightall':{const k=C.mode+C.day;TIGHT.all=TIGHT.all===k?'':k;await rerender();break}
  case 'o-slot':if(e.target===b)slotBook(b,e);break;
  case 'o-slotk':await slotKind(b.dataset.v);break;
  case 'o-newjob':S.accNote=false;S.job=newJob(C.day&&C.day>=today()?C.day:today());if(b.dataset.visit){S.job.visit=true;S.job.services=[];S.job.dur=60}S.jobNew=true;S.jobDirty=false;go('job');break;
  case 'o-work':{const r=b.dataset.id?await DB.get('jobs',b.dataset.id):null;if(b.dataset.id&&!r){toast('That appointment is gone');await rerender();break}if(await workDialog(r))await rerender();break}
  case 'o-job':{{const w=await DB.get('jobs',b.dataset.id);if(isWork(w)){if(await workDialog(w))await rerender();break}}if(S.view==='job'&&j){if(j.id===b.dataset.id)break;if(S.jobNew){toast(isPick(j)?'Save this pickup first':'Book this job or close it first');break}if(S.jobDirty&&!(await saveJob()))break}
    const prev=S.view==='job'&&j?j:null;S.accNote=false;S.job=JSON.parse(JSON.stringify(await DB.get('jobs',b.dataset.id)));S.jobNew=false;S.jobDirty=false;go('job');if(prev)S.stack[S.stack.length-1].job=prev;if(S.job.esign&&!(S.job.agree&&S.job.agree.at))ESIGN.poll(true).then(n=>{if(n&&S.view==='job')rerender()}).catch(()=>{});break}
  case 'o-jag':{const cur=agIdsForJob(j),auto=agIdsForJob({...j,agreeIds:null}),ids=await agPickDlg(cur,auto);if(!ids||S.job!==j||agSame(ids,cur))break;
    /* links emailed before this was recorded: they have the agreements used until now */
    for(const e of [j.esign,...(j.esignX||[])])if(e&&!e.ids)e.ids=cur;
    if(agSame(ids,auto))delete j.agreeIds;else j.agreeIds=ids;j.agreeAt=Date.now();S.jobDirty=true;await rerender();toast(agOld(j,j.esign)?'Switched. The client still has the old one by email. Email the new one.':'Switched. Tap Save to keep it.');break}
  case 'o-jagauto':{const cur=agIdsForJob(j);for(const e of [j.esign,...(j.esignX||[])])if(e&&!e.ids)e.ids=cur;delete j.agreeIds;j.agreeAt=Date.now();S.jobDirty=true;await rerender();break}
  case 'o-jins':{const l=jIns(j),id=b.dataset.id,i=l.indexOf(id);if(i>=0)l.splice(i,1);else l.push(id);if(l.length>1)j.insps=l;else delete j.insps;j.insp=l[0]||'';S.jobDirty=true;await rerender();break}
  case 'o-jdrove':{const id=b.dataset.id,d=jDrivers(j),on=d.includes(id);if(on&&d.length===1){toast('Someone has to drive. Tap the other person first.');break}const no=jIns(j).filter(x=>x===id?on:!d.includes(x));if(no.length)j.noDrive=no;else delete j.noDrive;S.jobDirty=true;await rerender();break}
  case 'o-acc':{if(AB.cur('acc',j)===b.dataset.v){const a=j.access;a.how='';a.l='';a.at=Date.now();delete a.on;delete a.later}else accConfirm(j,b.dataset.v);S.jobDirty=true;await rerender();break}
  case 'o-accnote':S.accNote=true;await rerender();document.getElementById('jaccnote')?.focus();break;
  case 'o-off':{/* Only the name at the top of a time off block opens it (with a little room around it for a finger); the rest of the block is still an open slot (Jacob 2026-12-23). A keyboard press has no position, so it opens the time off. */
    if(b.classList.contains('toff')&&e.detail&&e.clientY>b.querySelector('span').getBoundingClientRect().bottom+12){slotBook(b.closest('.tcol'),e);break}
    const r=b.dataset.id?await DB.get('jobs',b.dataset.id):null;if(await offDialog(r))await rerender();break}
  case 'o-dsc':{const p=(OFF.discounts||[]).find(x=>x.id===b.dataset.id);if(!p)break;const D=j.discounts||(j.discounts=[]),i=D.findIndex(x=>x.id===p.id);
    if(i>=0)D.splice(i,1);else D.push({id:p.id,name:p.name,kind:p.kind,value:p.value,on:p.on||'job'});S.jobDirty=true;await rerender();break}
  case 'o-dscx':(j.discounts||(j.discounts=[])).push({id:'dsc-x-'+uid(),name:'',kind:'amt',value:'',on:'job'});S.jobDirty=true;await rerender();{const l=[...document.querySelectorAll('[data-j$=".name"][data-j^="discounts."]')].pop();if(l)l.focus()}break;
  case 'o-dscdel':j.discounts.splice(+b.dataset.ix,1);S.jobDirty=true;await rerender();break;
  case 'o-dadd':OFF.discounts.push({id:'dsc-'+uid(),name:'',kind:'amt',value:'',on:'job'});await saveOff();await rerender();{const l=[...document.querySelectorAll('[data-off^="discounts."][data-off$=".name"]')].pop();if(l)l.focus()}break;
  case 'o-ddel':{const x=OFF.discounts[+b.dataset.ix];if(!(await ask(`Remove ${x.name||'this discount'}? Jobs that already have it keep it.`,'Remove')))break;OFF.discounts.splice(+b.dataset.ix,1);await saveOff();await rerender();break}
  case 'o-svc':{const s=OFF.services.find(x=>x.id===b.dataset.id),i=(j.services||[]).findIndex(x=>x.id===s.id);if(i>=0)j.services.splice(i,1);else (j.services=j.services||[]).push({id:s.id,name:s.name,price:s.price});S.jobDirty=true;await rerender();break}
  case 'o-custom':(j.services=j.services||[]).push({id:'x-'+uid(),name:'',price:''});S.jobDirty=true;await rerender();{const el=document.querySelector(`[data-j="services.${j.services.length-1}.name"]`);if(el)el.focus()}break;
  case 'o-lndel':j.services.splice(+b.dataset.ix,1);S.jobDirty=true;await rerender();break;
  case 'o-lncalc':{const x=(j.services||[])[+b.dataset.ix];if(x){delete x.manual;S.jobDirty=true;await rerender()}break}
  case 'o-lnbase':{const x=(j.services||[])[+b.dataset.ix],o=x&&svcOf(x);if(o){x.price=o.price;S.jobDirty=true;await rerender()}break}
  case 'o-pay':{const p=j.pay=j.pay||{};p.status=b.dataset.v;if(p.status==='paid'){if(!has(p.amount))p.amount=billTotal(j,'main');if(!p.date)p.date=today()}if(p.status==='unpaid'){p.amount='';p.date=''}if(p.status==='partial'&&!p.date)p.date=today();S.jobDirty=true;await rerender();break}
  case 'o-pm':j.pay.method=b.dataset.v;S.jobDirty=true;await rerender();break;
  case 'o-pmore':{const bid=b.dataset.b,k=b.dataset.k,p=bid==='main'?(j.pay=j.pay||{}):((billsOf(j).find(x=>x.id===bid)||{}).pay);if(!p)break;
    if(k==='refund'){await RLS.add(j,bid);break}const x=await payDlg(billDue(j,bid));if(!x)break;(p.more=payMore(p).slice()).push(x);S.jobDirty=true;await rerender();toast('Payment recorded. Tap Save.');break}
  case 'o-pmdel':{const bid=b.dataset.b,p=billPay(j,bid),i=+b.dataset.i;if(!payMore(p)[i]||!(await ask('Remove this entry?','Remove')))break;p.more=payMore(p).filter((_,k)=>k!==i);S.jobDirty=true;await rerender();break}
  case 'o-miles':await fillMiles(false);break;
  case 'o-paste':await pasteDlg();break;
  case 'o-xadd':{const k=b.dataset.k;(j[k]=j[k]||[]).push(k==='realtors2'?{name:'',email:'',phone:'',company:''}:{name:'',phone:'',email:''});S.jobDirty=true;if(S.view==='quote')qSaveSoon();await rerender();
    const el=FLN.at(document.querySelector(`[data-j="${k}.${j[k].length-1}.name"]`));if(el)el.focus();break}
  case 'o-xdel':{const k=b.dataset.k,i=+b.dataset.i,x=(j[k]||[])[i];if(!x)break;if(pOK(x)&&!(await ask(`Remove ${x.name||'this person'} from this ${S.view==='quote'?'quote':'job'}?`,'Remove')))break;
    j[k].splice(i,1);if(!j[k].length)delete j[k];S.jobDirty=true;if(S.view==='quote')qSaveSoon();await rerender();break}
  case 'o-zillow':{const a=[j.address,j.city].map(x=>(x||'').trim()).filter(Boolean).join(', ');if(!(j.address||'').trim()){toast('Type the address first');break}
    const w=window.open(ZP.url(a),'_blank',ZP.win());if(w){try{w.opener=null}catch(e){}}else if(!EMBEDDED)toast('Your browser blocked the new tab. Allow pop-ups for this app and try again.');break}
  case 'o-csel':case 'o-rsel':{const isC=a==='o-csel',r=await DB.get(isC?'clients':'realtors',b.dataset.id);if(!r)break;
    if(isC){j.clientId=r.id;j.client={name:r.name||'',phone:r.phone||'',email:r.email||''}}else{j.realtorId=r.id;j.realtor={name:r.name||'',email:r.email||'',phone:r.phone||'',company:r.company||''}}S.jobDirty=true;await rerender();break}
  case 'o-cunlink':delete j.clientId;S.jobDirty=true;await rerender();break;
  case 'o-runlink':delete j.realtorId;S.jobDirty=true;await rerender();break;
  case 'o-jhold':if(S.saving)break;S.saving=true;try{S.job.hold=true;if(await saveJob(true)){toast('Time slot held'+(OG.on()?'. Going on Google Calendar as HOLD…':''));back()}}finally{S.saving=false}break;
  case 'o-jsave':if(S.saving)break;S.saving=true;{const wasHold=S.job&&S.job.hold;if(wasHold)delete S.job.hold;try{S.pkMsg='';if(!(await saveJob())){if(wasHold)S.job.hold=true}else{toast((OG.on()?'Saved. Going on Google Calendar…':'Saved')+(S.pkMsg?' '+S.pkMsg+'.':''));S.pkMsg='';back()}}finally{S.saving=false}}break;
  case 'o-jcancel':{const cx=j.status!=='cancelled',pk=isPick(j),pkn=pk?'pickup':'job';if(cx&&!(await ask(`Cancel this ${pkn}? It comes off Google Calendar. You can restore it later.${!pk&&pkHours(j)?' Its radon pickup is cancelled too.':''}`,'Cancel '+pkn)))break;
    j.status=cx?'cancelled':'booked';if(pk){if(cx)j.cxSelf=true;else delete j.cxSelf}else if(cx)ESQC.add(esOpenToks(j,true),'cancelled');else ESQC.drop(esOpenToks(j,true));j.calDirty=true;await putO('jobs',j);if(!pk)await WEB.tell(j,cx?'closed':j.hold?'held':'booked');if(!pk)await syncPickup(j);OS.soon(800);S.jobDirty=false;toast(pk?(cx?'Pickup cancelled':'Pickup restored'):(cx?'Job cancelled':'Job restored'));await rerender();break}
  case 'o-jdel':{const pk=isPick(j);if(!pk&&(j.invNo||jobPaid(j)>0||jobRefund(j)>0||voidPaid(j)>0)){if(!(await ask(`This job has invoice ${rcptNo(j)}${jobPaid(j)?' and payments':''}. To keep your tax records complete it will be voided instead of deleted: it comes off the calendar and stays in your records marked VOID.`,'Void job'))||!(await delPinCheck('This job will be voided.','Void job')))break;
    j.void={at:Date.now(),by:WHO()};j.status='cancelled';ESQC.add(esOpenToks(j,true),'cancelled');j.calDirty=true;await putO('jobs',j);await syncPickup(j);OS.soon(800);S.jobDirty=false;toast('Job voided');await rerender();break}
    if(await ask(pk?'Delete this radon pickup? It also comes off Google Calendar. The inspection job will not add it again unless you tap Add pickup visit.':'Delete this job for good? It also comes off Google Calendar.'+(pkHours(j)?' Its radon pickup is deleted too.':''))&&(pk||await delPinCheck('This job will be deleted.'))){ESQC.add(esOpenToks(j,true),'cancelled');await delO('jobs',j.id);dropEvents(j);await WEB.tell(j,'gone');
    if(pk){const par=j.parentId&&await DB.get('jobs',j.parentId);if(par){par.noPick=true;await putO('jobs',par)}}
    else for(const x of (await DB.all('jobs')).filter(x=>isPick(x)&&x.parentId===j.id)){await delO('jobs',x.id);dropEvents(x)}
    S.jobDirty=false;back();toast(pk?'Pickup deleted':'Job deleted')}break}
  case 'o-pkadd':{delete j.noPick;if(S.jobDirty){S.pkMsg='';if(await saveJob()){toast(S.pkMsg||'Saved');S.pkMsg=''}}else{await putO('jobs',j);const r=await syncPickup(j);if(r.pk)toast(`Radon pickup added: ${shortDay(r.pk.date)} at ${t12(r.pk.start)}`);OS.soon(800)}await rerender();break}
  case 'o-pkacc':{const par=await DB.get('jobs',j.parentId);if(!par||!accOK(par))break;j.access={how:par.access.how,l:accLbl(par),note:par.access.note||''};accConfirm(j,par.access.how);S.jobDirty=true;await rerender();break}
  case 'o-reinsp':{if(S.jobDirty&&!(await saveJob()))break;const p=j,sv=OFF.services.find(x=>/re-?\s?inspect/i.test(x.name||'')),d=parseYmd(p.date>today()?p.date:today());d.setDate(d.getDate()+7);
    const n=newJob(ymd(d));Object.assign(n,{start:p.start||n.start,dur:90,insp:jIns(p)[0]||n.insp,address:p.address||'',city:p.city||'',client:{...(p.client||{})},realtor:{...(p.realtor||{})},
      miles:p.miles??'',mins:p.mins||0,milesFor:p.milesFor||'',yearBuilt:p.yearBuilt||'',sqft:p.sqft||'',reOf:p.id,services:[sv?{id:sv.id,name:sv.name,price:sv.price}:{id:'x-'+uid(),name:'Re-inspection',price:''}],
      notes:`Re-inspection of the ${shortDay(p.date)} inspection.`});
    if(jIns(p).length>1)n.insps=[...jIns(p)];if(p.clientId)n.clientId=p.clientId;if(p.realtorId)n.realtorId=p.realtorId;
    S.accNote=false;S.job=n;S.jobNew=true;S.jobDirty=true;go('job');S.stack[S.stack.length-1].job=p;toast('Re-inspection filled in. Pick the date and time, then tap Book it.');break}
  case 'o-csv':await exportCSV();break;
  case 'o-taxcsv':await exportTaxCSV();break;
  case 'o-expcsv':await exportExpCSV();break;
  case 'o-milecsv':await exportMileCSV(b.dataset.id);break;
  case 'o-exp':go('expenses');break;
  case 'o-stimp':try{if(await stImport())await rerender()}catch(e){console.error(e);toast('Could not read that file: '+e.message)}break;
  case 'o-stundo':if(await stUndo(b.dataset.id))await rerender();break;
  case 'o-incadd':if(await incDlg(null))await rerender();break;
  case 'o-prun':if(await prDlg(b.dataset.id||''))await rerender();break;
  case 'o-ince':{const x=await DB.get('expenses',b.dataset.id);if(!x){toast('That income is gone');await rerender();break}if(await incDlg(x))await rerender();break}
  case 'o-expadd':case 'o-expmi':case 'o-expsnap':case 'o-expoop':if(await expDlg(null,{'o-expmi':'mile','o-expsnap':'snap','o-expoop':'oop'}[b.dataset.a]||''))await rerender();break;
  case 'o-expe':{const x=await DB.get('expenses',b.dataset.id);if(!x){toast('That expense is gone');await rerender();break}if(await expDlg(x,'',b.dataset.occ||''))await rerender();break}
  case 'o-reimb':await oopPayBack(b.dataset.p);await rerender();break;
  case 'o-agpdf':{if(!j)break;const d=await agreeDocOf(j);if(!d){toast('The signed agreement is not on this device yet. Open the inspection on the device it was signed on.');break}
    await printDoc({html:signedPdfHTML(d),addr:addrOf(j),company:REP.company||'',title:`${j.date} ${(j.address||'inspection').replace(/[^\w\- ]+/g,'').trim()} signed agreement`,firstHeader:true});break}
  case 'o-augs':case 'o-augsdl':{OFF.auto=OFF.auto||{};if(!OFF.auto.key){OFF.auto.key=wrKey();await saveOff()}const gs=AUTO_GS.replace('__KEY__',OFF.auto.key);
    if(a==='o-augs')await wrCopy(gs,'field-inspector-automations.gs.txt','Script copied. Paste it at script.google.com');else await saveBlob('field-inspector-automations.gs.txt',new Blob([gs],{type:'text/plain'}),'text/plain');break}
  case 'o-autest':try{await saveOff();const r=await AUTO.call({action:'ping'});await AUTO.sendCfg();await AUTO.all();AUTO.err='';toast('Automations work. Emails go out from '+(r.account||'the company account'));await rerender()}catch(err){AUTO.err=err.message;toast(err.message);await rerender()}break;
  case 'o-auall':try{await AUTO.sendCfg();await AUTO.all();toast(AUTO.err||'Jobs sent to the script')}catch(err){toast(err.message)}break;
  case 'o-aulog':{if(S.view!=='aulog')go('aulog');AUTO.busy=true;await rerender();try{AUTO.log=(await AUTO.call({action:'log'})).rows||[];AUTO.logAt=Date.now();AUTO.err=''}catch(err){AUTO.err=err.message}AUTO.busy=false;await rerender();break}
  case 'o-aurun':try{await AUTO.flush();await AUTO.call({action:'run'});AUTO.log=(await AUTO.call({action:'log'})).rows||[];AUTO.logAt=Date.now();AUTO.err='';toast('Checked every job')}catch(err){AUTO.err=err.message}await rerender();break;
  case 'o-esreset':if(!(await askReset('The email with the signing link goes back to the original subject and message. Your own wording is removed.')))break;delete OFF.esMail;await saveOff();await rerender();break;
  case 'o-aureset':{const k=b.dataset.k;if(!(await askReset('This email goes back to the original subject and message. Your own wording is removed.')))break;const x=OFF.auto[k]||{};delete x.subj;delete x.body;await saveOff();await rerender();break}
  case 'o-wreq':go('wreq');WREQ.poll(true).then(()=>{if(S.view==='wreq')rerender()});break;
  case 'o-wrcheck':{const p=WREQ.poll(true);await rerender();await p;await rerender();if(!WREQ.err)toast(WREQ.fresh().length?`${WREQ.fresh().length} new request${WREQ.fresh().length===1?'':'s'}`:'No new requests');break}
  case 'o-wrbook':case 'o-wrquote':{const r=WREQ.rows().find(x=>x.id===b.dataset.id);if(!r)break;
    if(a==='o-wrbook'){S.accNote=false;S.job=wrFill(newJob(today()),r);S.jobNew=true;S.jobDirty=true;go('job')}else{S.job=wrFill(await newQuote(),r);S.jobNew=true;S.jobDirty=true;S.qLostPick=false;go('quote')}break}
  case 'o-wrclose':if(!(await ask('Close this request without booking it? You can reopen it later.','Close',false)))break;await WREQ.mark(b.dataset.id,'closed');await rerender();break;
  case 'o-wropen':await WREQ.mark(b.dataset.id,'new');await rerender();break;
  case 'o-wrgs':case 'o-wrgsdl':{OFF.webReq=OFF.webReq||{};if(!OFF.webReq.key){OFF.webReq.key=wrKey();await saveOff()}const gs=REQ_GS.replace('__KEY__',OFF.webReq.key);
    if(a==='o-wrgs')await wrCopy(gs,'field-inspector-requests.gs.txt','Script copied. Paste it at script.google.com');else await saveBlob('field-inspector-requests.gs.txt',new Blob([gs],{type:'text/plain'}),'text/plain');break}
  case 'o-wrform':if(!WREQ.url()){toast('Paste the Web app URL first');break}await wrCopy(wrFormHTML(),'request-inspection-form.html.txt','Form copied. Paste it into your website');break;
  case 'o-wrformdl':await saveBlob('request-inspection-form.html',new Blob([wrFormHTML()],{type:'text/html'}),'text/html');break;
  case 'o-wrtest':{if(!WREQ.url()){toast('Paste the Web app URL first');break}if(!OFF.webReq.key){toast('Tap Copy setup script first, then deploy it');break}
    try{const j=await WREQ.api({action:'list'});toast(`Working. ${(j.rows||[]).filter(r=>r.status==='new').length} new request${(j.rows||[]).filter(r=>r.status==='new').length===1?'':'s'}.`);await WREQ.poll(true)}catch(err){toast(err.message)}break}
  case 'o-mryear':{const R=OFF.mileRates||(OFF.mileRates={}),ys=Object.keys(R).map(Number).filter(Boolean),y=String(ys.length?Math.min(...ys,+today().slice(0,4))-1:+today().slice(0,4));if(!has(R[y]))R[y]='';await saveOff();await rerender();break}
  case 'o-receipt':S.rcptBill=b.dataset.b||'main';go('receipt');break;
  case 'o-rbill':S.rcptBill=b.dataset.v;await rerender();break;
  case 'o-rword':await exportRcptWord(j,S.rcptBill||'main');break;
  case 'o-rcset':S.rcJob=S.view==='receipt'&&j?j:null;/* from a job: open on its inspector's receipt if they have their own */S.rcWho=S.rcJob&&rcHas(jIns(j)[0])?jIns(j)[0]:'';S.logoURL=REP.logo?await photoURL(REP.logo):'';go('rcptset');break;
  case 'o-rcaa':S.rcAa=S.rcAa===b.dataset.k?'':b.dataset.k;for(const x of document.querySelectorAll('.rcrt')){const y=x.querySelector('[data-a="o-rcaa"]'),on=y.dataset.k===S.rcAa;x.classList.toggle('aa',on);y.classList.toggle('on',on);y.setAttribute('aria-expanded',on)}break;
  case 'o-rcb':{const k=b.dataset.k,v=!rcB(rcFor(S.rcWho),k);rcPut('b_'+k,v===RCBOLD.has(k)?'':v);await rerender();break}
  case 'o-rcwho':S.rcWho=b.dataset.v;await rerender();break;
  case 'o-rcv':rcPut(b.dataset.k,b.dataset.v);await rerender();break;
  case 'o-rcreset':if(S.rcWho){const n=(inspById(S.rcWho)||{}).name||'This inspector';if(await askReset(`${n}'s receipt goes back to being the same as everyone's.`,'The license number stays.')){const o={...REP.rcptBy};delete o[S.rcWho];REP.rcptBy=o;saveRepSoon();await rerender()}break}
    if(await askReset('The receipt design everyone shares goes back to the default.','Your logo and company details stay, and so does what an inspector has of their own.')){REP.rcpt={};saveRepSoon();await rerender()}break;
  case 'o-billadd':{const tm=jobLines(j).filter(l=>/termite|wdi|wood.?destroy/i.test(l.n)&&!billFor(j,l.k)).map(l=>l.k);
    {const no=nextBillNo(j);(j.bills=billsOf(j)).push({id:'b-'+uid(),no,to:{kind:'seller',name:'',phone:'',email:'',addr:''},items:tm,pay:{status:'unpaid',method:'',amount:'',date:'',note:''},inReport:false})}S.jobDirty=true;await rerender();
    if(tm.length)toast('Termite moved to the new invoice');break}
  case 'o-billdel':{const i=billsOf(j).findIndex(x=>x.id===b.dataset.b);if(i<0)break;const vb=j.bills[i];const got=r2(billPaid(j,vb.id)-billRefund(j,vb.id));if(!(await ask(`Void invoice ${billNo(j,vb.id)}? Its items go back on the client's invoice. It stays in your records marked VOID, and its number is not used again.${got>0?`\n\n${money(got)} was paid on it and stays in your income. If you gave it back, tap Cancel and record the refund first. If it was never paid, tap Cancel and set it to Unpaid first.`:''}`,'Void it')))break;(j.voidBills=j.voidBills||[]).push({...vb,no:vb.no||i+2,total:billTotal(j,vb.id),tax:billTax(j,vb.id),lines:billLines(j,vb.id).map(l=>[l.n,l.v]),voidAt:Date.now(),voidBy:WHO()});j.bills.splice(i,1);if(!j.bills.length)delete j.bills;S.jobDirty=true;await rerender();break}
  case 'o-billto':{const x=billsOf(j).find(y=>y.id===b.dataset.b);if(!x)break;const t=x.to=x.to||{};t.kind=b.dataset.v;
    if(t.kind==='agent'&&!t.name&&j.realtor&&j.realtor.name)Object.assign(t,{name:j.realtor.name+(j.realtor.company?', '+j.realtor.company:''),phone:j.realtor.phone||'',email:j.realtor.email||''});S.jobDirty=true;await rerender();break}
  case 'o-billitem':{const x=billsOf(j).find(y=>y.id===b.dataset.b),k=b.dataset.k;if(!x)break;const o=billFor(j,k);
    if(o&&o.id===x.id)x.items=x.items.filter(y=>y!==k);else{if(o)o.items=o.items.filter(y=>y!==k);(x.items=x.items||[]).push(k)}S.jobDirty=true;await rerender();break}
  case 'o-bpay':{const x=billsOf(j).find(y=>y.id===b.dataset.b);if(!x)break;const p=x.pay=x.pay||{};p.status=b.dataset.v;
    if(p.status==='paid'){if(!has(p.amount))p.amount=billTotal(j,x.id);if(!p.date)p.date=today()}if(p.status==='unpaid'){p.amount='';p.date=''}if(p.status==='partial'&&!p.date)p.date=today();S.jobDirty=true;await rerender();break}
  case 'o-bpm':{const x=billsOf(j).find(y=>y.id===b.dataset.b);if(x){x.pay.method=b.dataset.v;S.jobDirty=true;await rerender()}break}
  case 'o-rpdf':{const bid=S.rcptBill||'main';await printDoc({html:await receiptHTML(j,bid),addr:addrOf(j),company:REP.company||'',title:billFile(j,bid),firstHeader:false});break}
  case 'o-remail':{const bid=S.rcptBill||'main',to=billTo(j,bid);location.href=`mailto:${encodeURIComponent(to.email||'')}?subject=${encodeURIComponent(`${billIsReceipt(j,bid)?'Receipt':'Invoice'} ${billNo(j,bid)}: inspection at ${j.address||''}`)}&body=${encodeURIComponent(receiptText(j,bid))}`;break}
  case 'o-rshare':{const bid=S.rcptBill||'main';try{await navigator.share({title:(billIsReceipt(j,bid)?'Receipt ':'Invoice ')+billNo(j,bid),text:receiptText(j,bid)})}catch(err){}break}
  case 'o-confirm':{const c=j.client||{},ins=insOf(j),r=j.realtor||{};
    const body=`Hi ${cFirsts(j)},\n\nYour home inspection is booked:\n\n  ${longDay(j.date)} at ${t12(j.start)}\n  ${addrOf(j)}${ins?'\n  Inspector: '+ins.name:''}\n\n${jobLines(j).map(x=>`  ${x.n}: ${money(x.v)}`).join('\n')}\n  Total: ${money(jobTotal(j))}\n\nPlease plan to sign the pre-inspection agreement before we start. Reply to this email with any questions.\n\n${[REP.inspectorName,REP.company,REP.phone].filter(Boolean).join('\n')}`;
    const cc=pEmails(jAgents(j));location.href=`mailto:${encodeURIComponent(pEmails(jClients(j)))}?${cc?'cc='+encodeURIComponent(cc)+'&':''}subject=${encodeURIComponent('Inspection confirmed: '+(j.address||'')+', '+shortDay(j.date))}&body=${encodeURIComponent(body)}`;break}
  case 'o-startinsp':case 'o-signnow':case 'o-startmore':{if(S.jobDirty&&!(await saveJob()))break;
    let insp=a==='o-startmore'?null:j.inspectionId&&await DB.get('inspections',j.inspectionId);
    if(!insp&&j.reOf&&a!=='o-startmore'){const oj=await DB.get('jobs',j.reOf),oi=oj&&oj.inspectionId&&await DB.get('inspections',oj.inspectionId);
      if(oi){const n=reinspFrom(oi,j.id,await DB.get('templates',RE_TPL));n.info={...n.info,date:j.date,time:t12(j.start),client:cNames(j)||n.info.client,phone:pPhones(jClients(j))||n.info.phone,email:(j.client||{}).email||n.info.email,inspector:(insOf(j)||{}).name||n.info.inspector};
        if(n.sections.length&&await ask(`Start a re-inspection of the ${fmtDate(oi.info.date)} report? It lists its ${n.sections.reduce((k,s)=>k+s.items.length,0)} Defect and Maintenance items.`,'Re-inspection',false)){await DB.put('inspections',n);j.inspectionId=n.id;await putO('jobs',j);insp=await DB.get('inspections',n.id)}}}
    if(!insp&&a!=='o-startmore'&&!j.inspectionId){const o=await SHR.before(j);if(o===null)break;if(o){await SHR.fetchOpen(o);break}}
    if(!insp){const tpls=(await DB.all('templates')).filter(t=>t.id!==RE_TPL).sort((x,y)=>x.name.localeCompare(y.name));let t=tpls[0];
      if(tpls.length>1){const used=[];for(const id of [j.inspectionId,...(j.moreInsp||[])].filter(Boolean)){const x=await DB.get('inspections',id);if(x)used.push(x.templateName)}
        const byS=(j.services||[]).map(x=>{const id=(OFF.services.find(y=>y.id===x.id)||{}).tpl;return id?tpls.find(t=>t.id===id):/drywall/i.test(x.name)?tpls.find(t=>/drywall/i.test(t.name)):/home inspection/i.test(x.name)?tpls.find(t=>t.id==='tpl-standard'):null}).filter(Boolean).filter(x=>!used.includes(x.name)),guess=byS[0]||(a==='o-startmore'?tpls.find(x=>!used.includes(x.name)):null)||((j.services||[]).some(x=>/drywall/i.test(x.name))?tpls.find(x=>/drywall/i.test(x.name)):tpls.find(x=>x.id==='tpl-standard'));
        t=await new Promise(res=>{const o=document.createElement('div');o.className='overlay';o.innerHTML=`<form class="dialog"><b>${a==='o-startmore'?'Start another inspection for this job':'Start the inspection'}</b><label class="f">Template<select id="si_t">${tpls.map(x=>`<option value="${x.id}" ${guess&&guess.id===x.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label>
          <div class="row"><button type="button" class="btn grow" data-x>Cancel</button><button class="btn primary grow">Start</button></div></form>`;document.body.appendChild(o);
          o.querySelector('[data-x]').onclick=()=>{o.remove();res(null)};o.querySelector('form').onsubmit=ev=>{ev.preventDefault();const v=o.querySelector('#si_t').value;o.remove();res(tpls.find(x=>x.id===v))}})}
      if(!t)break;const pk=await askSecs(t,{});if(!pk)break;const ins=insOf(j),c=j.client||{};
      insp={id:uid(),jobId:j.id,dev:devId(),templateName:t.name,info:{address:j.address||'',city:CSZ.norm(j.city),client:cNames(j),phone:pPhones(jClients(j)),email:c.email||'',date:j.date,time:t12(j.start),inspector:ins?ins.name:'',present:'',yearBuilt:String(j.yearBuilt||''),sqft:String(j.sqft||''),...(pk.foundation?{foundation:pk.foundation}:{})},
        ...TFL.start(t),notes:j.notes||'',createdAt:Date.now(),updatedAt:Date.now(),library:JSON.parse(JSON.stringify(t.sections)),sections:pk.sections,...(pk.units?{units:pk.units}:{}),agreement:{fee:agJobFee(j)||undefined}};
      await DB.put('inspections',insp);if(a==='o-startmore'&&j.inspectionId){j.moreInsp=[...(j.moreInsp||[]),insp.id];await putO('jobs',j)}else{j.inspectionId=insp.id;await putO('jobs',j);await linkAgree(j)}insp=await DB.get('inspections',insp.id)}
    {let ch=false;for(const k of ['yearBuilt','sqft'])if(j[k]&&!String(insp.info[k]||'').trim()){insp.info[k]=String(j[k]);ch=true}if(ch){insp.updatedAt=Date.now();await DB.put('inspections',insp)}}
    S.insp=insp;if(a==='o-signnow'){S.stack.push({view:S.view,sec:S.sec});S.view='insp';S.sec=0;go('agree')}else go('insp');break}
  case 'o-openinsp':{const x=await DB.get('inspections',b.dataset.id||j.inspectionId);if(!x){toast('That inspection is not on this device');break}S.insp=x;go('insp');break}
  case 'o-crmtab':S.crmTab=b.dataset.v;S.crmQ='';S.crmAll=false;render();break;
  case 'o-crmall':S.crmAll=!!b.dataset.v;rerender();break;
  case 'o-cikind':{const C=S.ci,p=C&&C.P.find(x=>x.i===+b.dataset.i);if(!p)break;p.kind=p.kind==='realtors'?'clients':'realtors';delete p.act;ciMatchOne(p);await rerender();break}
  case 'o-cishow':S.ci.show=b.dataset.v;S.ci.n=200;await rerender();break;
  case 'o-cimore':S.ci.n+=200;await rerender();break;
  case 'o-ciall':{const v=b.dataset.v;for(const p of ciShown())p.on=v==='ag'?p.kind==='realtors':v==='1';await rerender();break}
  case 'o-cigo':await ciGo();break;
  case 'o-ciundo':await ciUndo();break;
  case 'o-cidone':S.ci=null;back();break;
  case 'o-clisort':NSORT.set(b.dataset.v);rerender();break;
  case 'o-agsort':S.agSort=b.dataset.v;render();break;
  case 'o-cadd':S.contact={k:S.crmTab||'clients',r:{id:((S.crmTab||'clients')==='clients'?'cl-':'ag-')+uid(),createdAt:Date.now()}};S.contactNew=true;go('contact');break;
  case 'o-copen':S.contact={k:b.dataset.k,r:{...(await DB.get(b.dataset.k,b.dataset.id))}};S.contactNew=false;go('contact');break;
  case 'o-csave':{const {k,r}=S.contact;if(!(r.name||'').trim()){toast('Enter a name');break}await putO(k,r);
    const key=k==='clients'?'clientId':'realtorId',sk=k==='clients'?'client':'realtor';
    for(const x of await DB.all('jobs'))if(x[key]===r.id){const snap=x[sk]||{};let ch=false;for(const f of ['name','phone','email','company'])if(r[f]!==undefined&&(f!=='company'||k==='realtors')&&snap[f]!==r[f]){snap[f]=r[f];ch=true}if(ch){x[sk]=snap;x.calDirty=true;await putO('jobs',x)}}
    S.contactNew=false;toast('Saved');back();break}
  case 'o-cdel':{const {k,r}=S.contact;if(await ask(`Delete ${r.name||'this card'}? Jobs already booked keep the name and contact details.`)){await delO(k,r.id);back()}break}
  case 'o-chlog':S.chlog={who:'',q:''};go('chlog');break;
  case 'o-lgwho':S.chlog.who=b.dataset.v;S.chlog.n=0;render();break;
  case 'o-lgmore':S.chlog.n=(S.chlog.n||100)+100;render();break;
  case 'o-stadd':{if(!Array.isArray(OFF.staff))OFF.staff=[];OFF.staff.push({id:'stf-'+uid(),name:'',role:''});await saveOff();await rerender();const l=[...document.querySelectorAll('[data-off$=".name"][data-off^="staff."]')].pop();if(l)l.focus();break}
  case 'o-office':{if(await officeSwitch(b.dataset.id)){toast('This device is now '+WHO())}await rerender();break}
  case 'o-iam':{if(await becomePerson(b.dataset.id)){toast('Hi '+(mePerson()||{}).name);await rerender()}break}
  case 'o-pinshow':{if(!canSetPins()){toast('Only the owner or a manager can see PINs.');break}const me=mePerson();if(!me||!me.pinH){toast('Give yourself a PIN first.');break}
    const v=await pinAsk('Your own PIN','To see everyone\'s PINs.','Show',()=>PRST.app('login'));if(v===null)break;const why=await VAULT.unlock(me,v);if(why){toast(why);break}await rerender();break}
  case 'o-pinforgot':await PRST.app('login');break;
  case 'o-pinhide':VAULT.lock();await rerender();break;
  case 'o-pinout':if(await ask('Log out of this device? The next person enters their own PIN.','Log out',false))pinLogout();break;
  case 'o-ppin':await pinChange(b.dataset.id,b.dataset.rm!==undefined);break;
  case 'o-flog':await forceLogout(b.dataset.id);break;
  case 'o-roledef':{if(!(await askReset('Every role goes back to the suggested access. The boxes you ticked or cleared are undone.')))break;delete OFF.roles;await saveOff();await rerender();break}
  case 'o-stdel':{const x=OFF.staff[+b.dataset.ix];if(!(await ask(`Remove ${x.name||'this person'}? The Change log keeps their name on past changes.`,'Remove')))break;OFF.staff.splice(+b.dataset.ix,1);if(localGet('mestaff')===x.id)localSet('mestaff','');await saveOff();await rerender();break}
  case 'o-iadd':{const used=OFF.inspectors.map(x=>x.color);OFF.inspectors.push({id:'ins-'+uid(),name:'',color:ICOL.find(c=>!used.includes(c))||ICOL[0]});await saveOff();await rerender();
    const els=document.querySelectorAll('[data-insp]');els[els.length-1]?.focus();break}
  case 'o-idel':{const x=OFF.inspectors[+b.dataset.ix];if(!(await ask(`Remove ${x.name||'this inspector'}? Their jobs stay, with no inspector. Their Google Calendar stays in the company account until you delete it there.`,'Remove')))break;
    OFF.inspectors.splice(+b.dataset.ix,1);await saveOff();await rerender();break}
  case 'o-icol':{const x=OFF.inspectors[+b.dataset.ix];x.color=b.dataset.v;x.calDirty=!!x.calId||x.calDirty;await saveOff();await rerender();break}
  case 'o-sadd':OFF.services.push({id:'svc-'+uid(),name:'',price:''});await saveOff();await rerender();{const els=document.querySelectorAll('[data-off$=".name"][data-off^="services"]');els[els.length-1]?.focus()}break;
  case 'o-sdel':OFF.services.splice(+b.dataset.ix,1);await saveOff();await rerender();break;
  case 'o-sup':{const i=+b.dataset.ix,x=OFF.services;[x[i-1],x[i]]=[x[i],x[i-1]];await saveOff();await rerender();break}
  case 'o-travon':OFF.travelOff=!b.dataset.v;await saveOff();await rerender();toast(OFF.travelOff?'Travel fee by distance is off':'Travel fee by distance is on');break;
  case 'o-ageon':OFF.ageOff=!b.dataset.v;await saveOff();await rerender();toast(OFF.ageOff?'Home age add-on is off':'Home age add-on is on');break;
  case 'o-tadd':{const last=OFF.tiers[OFF.tiers.length-1];OFF.tiers.push({miles:last?(+last.miles||0)+15:25,fee:last?(+last.fee||0)+25:0});await saveOff();await rerender();break}
  case 'o-tdel':OFF.tiers.splice(+b.dataset.ix,1);await saveOff();await rerender();break;
  case 'o-aadd':{const L=OFF.ageTiers=OFF.ageTiers||[],last=L[L.length-1];L.push({age:last?(+last.age||0)+20:30,fee:last?(+last.fee||0)+25:25});await saveOff();await rerender();break}
  case 'o-adel':OFF.ageTiers.splice(+b.dataset.ix,1);await saveOff();await rerender();break;
  case 'o-qadd':{const L=OFF.sqftTiers=OFF.sqftTiers||[],last=L[L.length-1];L.push({sqft:last?(+last.sqft||0)+1000:2000,fee:last?(+last.fee||0)+50:0});await saveOff();await rerender();break}
  case 'o-qdel':OFF.sqftTiers.splice(+b.dataset.ix,1);await saveOff();await rerender();break;
  case 'o-isync':if(b.dataset.v==='1'){localSet('isync','');Sync.show('idle','');Sync.soon(300);toast('Inspections will sync with the company account')}else{if(!(await ask('Stop syncing inspections on this device? Nothing is deleted.','Stop',false)))break;localSet('isync','0');Sync.show('off','')}await rerender();break;
  case 'o-gscopy':case 'o-gsdl':{if(!OFF.signSecret){OFF.signSecret=Array.from(crypto.getRandomValues(new Uint8Array(24)),x=>'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x%57]).join('');await saveOff()}
    const gs=SIGN_GS.replace('__SECRET__',OFF.signSecret);
    if(a==='o-gscopy'){try{await navigator.clipboard.writeText(gs);toast('Script copied. Paste it at script.google.com')}catch(err){await saveBlob('field-inspector-signing.gs.txt',new Blob([gs],{type:'text/plain'}),'text/plain');toast('Saved as a file instead. Open it and copy everything.')}}
    else await saveBlob('field-inspector-signing.gs.txt',new Blob([gs],{type:'text/plain'}),'text/plain');break}
  case 'o-gstest':try{await saveOff();const r=await ESIGN.call({action:'ping'});toast(ESIGN.old()?'Email signing works, but the script is an older copy. Tap Copy setup script and deploy it again.':'Email signing works. Emails go out from '+(r.account||'the company account'));await rerender()}catch(err){toast(err.message)}break;
  case 'o-esend':{if(S.jobDirty&&!(await saveJob()))break;const to=((j.client||{}).email||'').trim();if(!/^\S+@\S+\.\S+$/.test(to)){toast('Add the client\'s email first');break}
    if(!(await ask(`Email the agreement to ${to} to sign? The fee shown is ${agJobFee(j)||money(0)}.`,'Send',false)))break;
    try{toast('Sending…');const r=await ESIGN.sendOrHold(j);if(r==='sent'){await putO('jobs',j);toast('Sent. The job updates when the client signs.')}else toast('No signal. Saved: it emails by itself when signal returns.');await rerender()}catch(err){toast(err.message)}break}
  case 'o-esend2':{if(S.jobDirty&&!(await saveJob()))break;const em=b.dataset.e,p=(j.clients2||[]).find(x=>(x.email||'').trim().toLowerCase()===em.toLowerCase());if(!p)break;
    if(!navigator.onLine){toast('No signal. Try again when you have signal.');break}
    if(!(await ask(`Email the agreement to ${p.name||em} (${em}) to sign their own copy? The fee shown is ${agJobFee(j)||money(0)}.`,'Send',false)))break;
    try{toast('Sending…');await ESIGN.sendX(j,p);await putO('jobs',j);toast('Sent. The job updates when they sign.');await rerender()}catch(err){toast(err.message)}break}
  case 'o-eresend':{const tok=b.dataset.t;b.disabled=true;b.textContent='Sending…';
    try{const r=await ESIGN.call({action:'resend',token:tok}),st=r.status||{},jj=await DB.get('jobs',j.id)||j,rl=RLS.all(jj).find(y=>y.esign&&y.esign.token===tok),x=(jj.esignX||[]).find(y=>y.token===tok);
      const doc={...esDeliv(st)};if(st.pdf)doc.pdf=st.pdf;
      if(rl){rl.doc={...(rl.doc||{}),...doc};delete rl.doc.mailFail;delete rl.doc.pdfErr;Object.assign(rl.doc,esDeliv(st))}
      else if(x){x.doc={...(x.doc||{}),...doc};delete x.doc.mailFail;delete x.doc.pdfErr;Object.assign(x.doc,esDeliv(st))}
      else if(jj.esign&&jj.esign.token===tok){jj.agreeDoc={...(jj.agreeDoc||{}),...doc};delete jj.agreeDoc.mailFail;delete jj.agreeDoc.pdfErr;Object.assign(jj.agreeDoc,esDeliv(st))}
      await putO('jobs',jj);if(S.job&&S.job.id===jj.id){S.job.agreeDoc=jj.agreeDoc;S.job.esignX=jj.esignX;S.job.rels=jj.rels}
      toast(st.mail==='sent'?'Signed copy emailed'+(st.pdf?' with the PDF':''):'Still could not email it: '+esWhy(st.mailErr))}catch(err){toast(err.message)}
    await rerender();break}
  case 'o-echeck':try{const n=await ESIGN.poll(true);if(!n)toast('Not signed yet');await rerender()}catch(err){toast(err.message)}break;
  case 'o-mtest':{const v=(document.getElementById('mtest').value||'').trim();if(!v){toast('Type an address to test');break}
    try{await saveOff();const r=await driveMiles(v);toast(`${r.miles} miles, about ${durText(r.mins)}.${OFF.travelOff?'':` Travel fee ${money(travelFee(r.miles))}.`}`)}catch(err){toast(err.message)}break}
  }});

$app.addEventListener('input',e=>{const t=e.target,d=t.dataset;
  if(d.jchk!==undefined&&S.job){S.job[d.jchk]=t.checked;S.jobDirty=true;return}
  if(d.lnp!==undefined&&S.job){const j=S.job,i=+d.lnp,x=(j.services||[])[i];if(!x)return;const v=t.value.trim();
    if(v===''||(+v===lnCalc(j,i)&&svcOf(x)))delete x.manual;else if(!svcOf(x)){x.price=+v;delete x.manual}else x.manual=+v;
    t.classList.toggle('lnman',lnManual(x));S.jobDirty=true;priceRefresh(j);return}
  if(d.j!==undefined&&S.job){const j=S.job;let v=t.value;if(d.num!==undefined||(t.type==='number'&&!d.j.startsWith('services.')))v=v===''?'':+v;if(d.j==='dur')v=+v;
    if(d.j.endsWith('.price'))v=v===''?'':+v;if(d.j==='miles')setMiles(j,v);else if(d.j==='yearBuilt')setYear(j,v);else setPath(j,d.j,v);S.jobDirty=true;
    if(['address','city'].includes(d.j)&&j.milesFor&&j.milesFor!==addrOf(j)){j.miles='';j.mins=0;j.milesFor='';const m=document.querySelector('[data-j="miles"]');if(m)m.value=''}
    {const m=d.j.match(/^(clients2|realtors2)\.(\d+)\.name$/);if(m&&j[m[1]]&&j[m[1]][+m[2]])delete j[m[1]][+m[2]].id}
    if(d.j==='client.name'){if(j.clientId)delete j.clientId;DB.all('clients').then(l=>{const el=document.getElementById('csugg');if(el)el.innerHTML=sugg(l,t.value,'o-csel')})}
    if(d.j==='realtor.name'){if(j.realtorId)delete j.realtorId;DB.all('realtors').then(l=>{const el=document.getElementById('rsugg');if(el)el.innerHTML=agentList(l,t.value)})}
    if(/^client\.(phone|email)$/.test(d.j)){clearTimeout(S.retT);S.retT=setTimeout(returnCheck,1200)}
    if(isPick(j)&&['date','start'].includes(d.j))j.auto=false;
    if(['date','start','dur'].includes(d.j))daySideDraw();else if(d.j==='address')daySideName();
    if(['date','start','dur'].includes(d.j)||d.j==='insp')clashHTML(j).then(h=>{const el=document.getElementById('jclash');if(el)el.innerHTML=h});
    priceRefresh(j);return}
  if(d.off!==undefined){let v=t.value;if(d.num!==undefined)v=v===''?'':+v;setPath(OFF,d.off,v);
    if(/^inspectors\.\d+\.name$/.test(d.off)){const x=OFF.inspectors[+d.off.split('.')[1]];if(x.calId)x.calDirty=true}
    if(/^inspectors\.\d+\.share$/.test(d.off)){const x=OFF.inspectors[+d.off.split('.')[1]];x.shared=x.shared&&x.shared===v.trim().toLowerCase()?x.shared:''}
    saveOffSoon();if(S.view==='rcptset')rcPrevSoon();if(/^esMail\./.test(d.off)){const pv=document.getElementById('esprev');if(pv)pv.innerHTML=esPrev()}const ex=document.getElementById('feeex');if(ex)ex.textContent='Examples: '+[10,30,45,70].map(m=>`${m} mi: ${money(travelFee(m))}`).join(' · ');const me=modEx();for(const k of ['age','sqft']){const el=document.getElementById(k+'ex');if(el)el.textContent=me[k]}return}
  if(d.icolor!==undefined){const x=OFF.inspectors[+d.icolor];x.color=t.value;if(x.calId)x.calDirty=true;saveOffSoon();return}
  if(d.ct!==undefined){S.contact.r[d.ct]=t.type==='checkbox'?(d.inv!==undefined?!t.checked:t.checked):t.value;return}
  if(d.rc!==undefined&&t.type!=='checkbox'){rcPut(d.rc,t.value);rcPrevSoon();return}
  if(d.anq!==undefined){(S.an=S.an||{range:'year',q:'',insp:''}).q=t.value;clearTimeout(S.anT);S.anT=setTimeout(()=>swapParts(['ancount','anres']),250);return}
  if(d.libq!==undefined){S.libq=t.value;clearTimeout(S.libT);S.libT=setTimeout(()=>swapParts(['libres']),250);return}
  if(d.lgn!==undefined&&S.lib){S.lib.groups[+d.lgn].name=t.value;libSaveSoon();return}
  if(d.lc!==undefined&&S.lib){const [gi,ci]=d.lc.split(':').map(Number);S.lib.groups[gi].comments[ci].t=t.value;libSaveSoon();return}
  if(d.lgq!==undefined){S.chlog.q=t.value;clearTimeout(S.lgT);S.lgT=setTimeout(()=>swapParts(['lgres']),200);return}
  if(d.calq!==undefined){calInit().q=t.value;clearTimeout(S.calT);S.calT=setTimeout(async()=>{await swapParts(['calres']);const cb=document.getElementById('calbody'),ch=document.getElementById('calhead'),ct=document.getElementById('caltight');if(ct)ct.hidden=!!t.value.trim();if(cb)cb.hidden=!!t.value.trim();if(ch)ch.hidden=!!t.value.trim()},200);return}
  if(d.rptq!==undefined){S.rptQ=t.value;clearTimeout(rptT);rptT=setTimeout(rptSearch,450);return}
  if(d.homeq!==undefined){S.homeQ=t.value;clearTimeout(S.homeT);S.homeT=setTimeout(async()=>{await swapParts(['homeres']);const hb=document.getElementById('homebody');if(hb)hb.hidden=!!t.value.trim()},200);return}
  if(d.crmq!==undefined){S.crmQ=t.value;clearTimeout(S.crmT);S.crmT=setTimeout(()=>swapParts(['crmres']),200);return}
});
$app.addEventListener('change',async e=>{const t=e.target,d=t.dataset;
  if(d.agimp!==undefined&&t.files&&t.files[0]){const f=t.files[0];t.value='';let txt;try{txt=await docxText(f)}catch(err){toast(err.message||'Could not read that file');return}
    if(!txt){toast('No text found in that Word file');return}
    const head=/\{client\}/.test(txt)?'':(await ask('Add a heading with the client, property, date, fee and inspector filled in automatically? (Your Word file has no blanks for them.)','Add heading',false))?AG_HEAD:'';txt=head+txt;
    if(d.agimp==='std'){if(REP.agreement&&REP.agreement.trim()&&!(await ask('Replace the standard agreement text with "'+f.name+'"?','Replace',false)))return;REP.agreement=txt}
    else if(d.agimp==='new'){REP.agreements=REP.agreements||[];const id='ag-'+uid();REP.agreements.push({id,name:f.name.replace(/\.docx$/i,''),text:txt,svcs:[]});OPEN.add('ag_'+id)}
    else{const a=(REP.agreements||[]).find(x=>x.id===d.agimp);if(!a)return;if(!(await ask('Replace this agreement\'s text with "'+f.name+'"?','Replace',false)))return;a.text=txt}
    await saveRepNow();await rerender();toast('Agreement loaded from '+f.name+'. Check it over, then turn it on for the inspections that need it.');return}
  if(d.jvisit!==undefined&&S.job){S.job.visit=t.checked;S.jobDirty=true;await rerender();return}
  if(d.tpcfg!==undefined){const [si,ii,k]=d.tpcfg.split(':'),ti=S.tpl.sections[+si].items[+ii];const c=ti.pcfg?{on:ti.pcfg.on,f:{...ti.pcfg.f}}:plateDef(ti);if(k==='on'){c.on=t.checked;if(c.on&&!Object.values(c.f).some(Boolean))c.f={brand:true,age:true,serial:true}}else c.f[k]=t.checked;ti.pcfg=c;await rerender();return}
  if(d.ttable!==undefined){S.tpl.sections[+d.ttable].table=t.checked;toast(t.checked?'This section prints as a table':'This section prints as normal items');return}
  if(d.uicolor!==undefined){localSet('uitheme',t.value);applyTheme();await rerender();return}
  if(d.icolor!==undefined){await saveOff();await rerender();return}
  if(d.ocx!==undefined){calInit().cx=t.checked;await rerender();return}
  if(d.rc!==undefined){rcPut(d.rc,t.type==='checkbox'?t.checked:t.value);if((t.type==='checkbox'&&d.rc==='logo')||t.tagName==='SELECT')await rerender();else rcPrevSoon();return}
  if(d.rin!==undefined&&S.job){const j=S.job;if(d.rin==='main'){if(t.checked)delete j.rcptOff;else j.rcptOff=true}else{const x=billsOf(j).find(y=>y.id===d.rin);if(x)x.inReport=t.checked}S.jobDirty=true;return}
  if(d.an!==undefined){(S.an=S.an||{range:'year',q:'',insp:''})[d.an]=t.value;await rerender();return}
  if(d.spick!==undefined){const x=OFF.services[+d.spick];if(x){x.pickup=t.checked?48:0;await saveOff();await rerender()}return}
  if(d.libfill!==undefined&&t.value&&S.lib){const tp=await DB.get('templates',t.value);let n=0;for(const sc of tp.sections)for(const it of sc.items)if((it.comments||[]).length)n+=libAdd(S.lib,`${sc.name}: ${it.name}`,(it.comments||[]).map(cm));await libPut(S.lib);await rerender();toast(`${n} comment${n===1?'':'s'} added to the library from ${tp.name}`);return}
  if(d.dauto!==undefined){const x=OFF.discounts[+d.dauto];if(x){if(t.checked)x.auto='return';else delete x.auto;await saveOff()}return}
  if(d.smods!==undefined){const x=OFF.services[+d.smods];if(x){if(t.checked)delete x.mods;else x.mods=false;await saveOff()}return}
  if(d.myinsp!==undefined||d.mestaff!==undefined){const ok=await becomePerson(d.myinsp??d.mestaff);if(ok)toast('This device is now '+WHO());await rerender();return}
  if(d.roleson!==undefined){if(t.checked){const me=mePerson();if(!me||personRole(me)!=='manager'){t.checked=false;toast('First set your own role to Manager and tap "This is me" on your name, so you keep full access.');return}
      if(!people2().some(x=>x.pinH&&personRole(x)==='manager')&&!(await ask('No manager has a PIN yet. Anyone could switch a phone to a manager. Turn roles on anyway? (You can set PINs below.)','Turn on'))){t.checked=false;return}}
    OFF.rolesOn=t.checked;await saveOff();toast(t.checked?'Roles are on':'Roles are off: everyone can do everything');await rerender();return}
  if(d.prole!==undefined){const x=OFF.inspectors.find(i=>i.id===d.prole)||(OFF.staff||[]).find(i=>i.id===d.prole);if(!x)return;const was=personRole({...x,kind:OFF.inspectors.includes(x)?'insp':'staff'});
    if(was==='manager'&&t.value!=='manager'&&!people2().some(p=>p.id!==x.id&&personRole(p)==='manager')){t.value='manager';toast('Keep at least one manager');return}
    const me=mePerson();if(OFF.rolesOn&&me&&me.id===x.id&&t.value!=='manager'&&!(await ask('This takes away your own access to Roles and access. Continue?','Continue'))){t.value=was;return}
    x.access=t.value;await saveOff();await rerender();return}
  if(d.rperm!==undefined){const [r,p]=d.rperm.split('.');OFF.roles=OFF.roles||{};OFF.roles[r]={...rolePerms(r),[p]:t.checked};await saveOff();roleHide();return}
  if(d.j&&['address','city'].includes(d.j)&&S.job&&S.job.address&&OFF.mapsKey&&!has(S.job.travelManual)&&(!has(S.job.miles)||S.job.milesFor&&S.job.milesFor!==addrOf(S.job)))fillMiles(true);
});
/* Mark the job when its client signs the agreement in the inspection (or the signature is removed) */
async function jobAgreeSync(insp){if(!insp||!insp.jobId)return;const j=await DB.get('jobs',insp.jobId);if(!j)return;const g=insp.agreement||{};
  j.agree=g.signedAt?{name:g.name,at:g.signedAt}:null;j.calDirty=true;await putO('jobs',j);
  if(j.esign&&j.esign.token&&!g.remote){if(g.signedAt)ESQC.add([j.esign.token],'onsite');else ESQC.drop([j.esign.token])}if(S.job&&S.job.id===j.id){S.job.agree=j.agree;if(!S.job.inspectionId)S.job.inspectionId=insp.id}}
