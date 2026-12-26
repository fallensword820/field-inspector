/* ---------- Mold equipment and supplies (Jacob 2026-12-22): More > Equipment > Mold ----------
   REP.mold (part of Report settings, so it syncs to every device) holds four lists keyed by id. Every row has at (last change) and
   deleted rows stay as {del:true}; sync joins both devices' rows (Sync.pull > EQ.join), so two phones can log supplies without signal.
   gear {type,serial,cal,due,exp,mailed}    a pump, meter... with calibration and expiration dates (YYYY-MM-DD)
   sup  {name,low}                          a supply that runs out, and the number that counts as running low
   log  {s,k,n,exp,c,job,date,addr,who}     k: 'count' = what is on the shelf now, 'add' = bought, 'use' = used on a job (id 'use:<job>:<supply>')
   svc  {on}                                services set by hand to need the mold equipment or not (otherwise the service name decides)
   What is left = the last count + bought since - used since. c (when the row was first made) decides what came after a count. */
const EQ={
  SUP0:[['cass','Air cassettes'],['swab','Mold swabs']],
  cfg(){const M=REP.mold=REP.mold||{};for(const k of ['gear','sup','log','svc'])if(!M[k]||typeof M[k]!=='object')M[k]={};
    for(const [id,name] of EQ.SUP0)if(!M.sup[id])M.sup[id]={name,low:10,at:0};return M},
  list(k){return Object.entries(EQ.cfg()[k]).filter(([,x])=>x&&!x.del).map(([id,x])=>({id,...x}))},
  gear(){return EQ.list('gear').sort((a,b)=>(a.c||0)-(b.c||0))},
  sups(){return EQ.list('sup').sort((a,b)=>(a.c||0)-(b.c||0))},
  async set(k,id,o){const L=EQ.cfg()[k];L[id]={...(L[id]||{}),...o,at:Date.now()};await saveRepNow()},
  async drop(k,id){EQ.cfg()[k][id]={del:true,at:Date.now()};await saveRepNow()},
  join(cur,rec){const A=cur&&cur.mold;if(!A)return false;const B=rec.mold=rec.mold||{};let more=false;
    for(const k of ['gear','sup','log','svc']){const a=A[k]||{},b=B[k]=B[k]||{};for(const id in a)if(!b[id]||(a[id].at||0)>(b[id].at||0)){b[id]=a[id];more=true}}return more},
  /* one date: {k: 0 ok, 1 = 30 days, 2 = 7 days, 3 = past} */
  due(date,soon,past){const n=RNS.days({due:date});if(n===null)return null;
    return n<0?{k:3,t:`${past} ${fmtDate(date)}`}:n<=30?{k:n<=7?2:1,t:`${soon} ${n?`in ${n} day${n>1?'s':''}`:'today'} (${fmtDate(date)})`}:{k:0,t:`${soon} ${fmtDate(date)}`}},
  label:d=>[d.type,d.serial&&'#'+d.serial].filter(Boolean).join(' ')||'Equipment',
  gst(d){if(d.mailed)return {k:-1,pill:'Mailed off',txt:`Mailed off for calibration ${fmtDate(d.mailed)}`};
    const c=EQ.due(d.due,'Calibration due','Out of calibration since'),e=EQ.due(d.exp,'Expires','Expired'),L=[c,e].filter(Boolean),k=Math.max(0,...L.map(x=>x.k));
    return {k,none:!L.length,txt:L.map(x=>x.t).join(' · ')||'No calibration or expiration date',bad:L.filter(x=>x.k>0).map(x=>x.t).join(' · '),
      pill:!L.length?'No date':k===3?(c&&c.k===3?'Out of calibration':'Expired'):k===2?'Due in 7 days':k===1?'Due in 30 days':'OK',sig:`${k}|${d.due||''}|${d.exp||''}`}},
  /* {left: null until the first count, exp: soonest expiration of what is left}. Goes through the history in order; the ones that expire first are taken to be used first. */
  stock(id){const L=EQ.list('log').filter(x=>x.s===id).sort((a,b)=>a.c-b.c),B=L.filter(x=>x.k!=='use');if(!B.length)return {left:null,since:0};
    let lots=[],short=false;const sum=()=>lots.reduce((n,l)=>n+l.n,0),put=(n,exp)=>{if(n>0){lots.push({n,exp:exp||''});lots.sort((a,b)=>(a.exp||'9999').localeCompare(b.exp||'9999'))}},
      take=n=>{while(n>0&&lots.length){const d=Math.min(n,lots[0].n);lots[0].n-=d;n-=d;if(!lots[0].n)lots.shift()}return n};
    for(const x of L){const n=Math.max(0,+x.n||0);if(x.c<B[0].c)continue;
      if(x.k==='add')put(n,x.exp);else if(x.k==='use')short=take(n)>0||short;
      else{short=false;if(x.exp){lots=[];put(n,x.exp)}else{const d=n-sum();if(d<0)take(-d);else put(d)}}}
    const exp=(lots.find(l=>l.exp)||{}).exp||'';
    return {left:sum(),short,exp,expN:lots.filter(l=>exp&&l.exp===exp).reduce((n,l)=>n+l.n,0),since:B[0].c,stamp:B[B.length-1].c}},
  sst(s){const q=EQ.stock(s.id),low=+s.low||0;if(q.left===null)return {...q,k:0,none:true,pill:'Not counted',txt:'Tap Count and type how many you have.',bad:''};
    const lv=q.left<=0?3:q.left<=low?1:0,e=q.exp?EQ.due(q.exp,`${q.expN} expire${q.expN===1?'s':''}`,`${q.expN} expired`):null,k=Math.max(lv,e?e.k:0);
    const bad=[lv===3?'none left':lv?`${q.left} left, running low`:'',e&&e.k>0?e.t:''].filter(Boolean).join(' · ');
    return {...q,k,bad,pill:lv===3?'Out':lv?'Low':e&&e.k===3?'Expired':e&&e.k?'Expires soon':'OK',
      txt:[`Low at ${low}`,e?e.t:'',q.short?'More were used than counted. Tap Count.':''].filter(Boolean).join(' · '),sig:`${lv}|${e?e.k:0}|${q.exp}|${q.stamp}`}},
  cls:s=>s.k===-1?'na':s.none?'warn':s.k>=2?'bad':s.k===1?'warn':'ok',
  /* Which jobs need it */
  RX:/\bmou?ld\b|microbial|\bair (sampl|quality)/i,
  svcOn(x){const o=x&&x.id&&EQ.cfg().svc[x.id];return o&&!o.del?!!o.on:EQ.RX.test((x&&x.name)||'')},
  isMold:j=>isJob(j)&&(j.services||[]).some(EQ.svcOn),
  mine(j){if(localGet('mestaff')&&(OFF.staff||[]).some(x=>x.id===localGet('mestaff')))return false;const me=localGet('myinsp');if(!me||!inspById(me))return true;const l=jIns(j);return !l.length||l.includes(me)},
  used(j){return EQ.sups().map(s=>({s,u:EQ.cfg().log[`use:${j.id}:${s.id}`]})).filter(x=>x.u&&!x.u.del)},
  usedTxt(j){const U=EQ.used(j);if(!U.length)return '';return U.filter(x=>+x.u.n).map(x=>`${x.u.n} ${x.s.name.toLowerCase()}`).join(', ')||'none'},
  /* jobs of the last 7 days that are over and have no supplies logged yet (only once a supply has been counted) */
  ask(all){const f=new Date();f.setDate(f.getDate()-7);const from=ymd(f),t=today(),since=Math.min(...EQ.sups().map(s=>EQ.stock(s.id)).filter(q=>q.left!==null).map(q=>q.since));
    if(!isFinite(since))return [];return all.filter(j=>j.date>=from&&j.date<=t&&j.status!=='cancelled'&&!j.hold&&EQ.isMold(j)&&EQ.mine(j)&&jobEnd(j)<=new Date()&&jobEnd(j).getTime()>since&&!EQ.used(j).length).sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start))},
  hid(k){try{return JSON.parse(localGet(k)||'{}')||{}}catch(e){return {}}},
  packHTML(){const G=EQ.gear().filter(d=>!d.mailed).map(d=>{const s=EQ.gst(d);return `<li>${esc(EQ.label(d))}${s.k===3?` <b style="color:var(--bad)">(${esc(s.pill.toLowerCase())})</b>`:''}</li>`}),
    P=EQ.sups().map(s=>{const q=EQ.sst(s);return `<li>${esc(s.name)}${q.left===null?'':` (${q.left} left${q.k&&q.left&&q.left<=(+s.low||0)?', running low':''})`}</li>`});
    return `<ul class="eqpack">${[...G,...P].join('')}</ul>`},
  /* Schedule and Home: take the equipment today, log what was used, and dates or supplies that need attention */
  async banner(all){all=all||await DB.view('jobs');EQ.day=today();const now=new Date(),got=EQ.hid('eqgot'),out=[];
    for(const j of all.filter(j=>j.date===today()&&j.status!=='cancelled'&&!got[j.id+j.date]&&EQ.isMold(j)&&EQ.mine(j)&&jobEnd(j)>now).sort((a,b)=>(a.start||'').localeCompare(b.start||'')))
      out.push(`<div class="banner eqtoday"><b>&#129514; Take the mold equipment today</b><div>${esc([t12(j.start),j.address,cNames(j)].filter(Boolean).join(' · '))}</div>${EQ.packHTML()}<div class="row"><button type="button" class="btn small primary" data-eq="got" data-id="${esc(j.id+j.date)}">Got it</button><button type="button" class="btn small" data-a="o-job" data-id="${esc(j.id)}">Open job</button></div></div>`);
    for(const j of EQ.ask(all).slice(0,3))out.push(`<div class="banner"><b>&#129514; How many cassettes and swabs did you use?</b><div>${esc([shortDay(j.date),j.address||'(no address)'].join(' · '))}</div><div class="row" style="gap:8px;margin-top:6px"><button type="button" class="btn small primary" data-eq="use" data-id="${esc(j.id)}">Log supplies used</button><button type="button" class="btn small" data-eq="none" data-id="${esc(j.id)}">None used</button></div></div>`);
    const X=EQ.hid('eqdis'),L=EQ.alerts().filter(x=>X[x.id]!==x.sig);
    if(L.length)out.push(`<div class="banner${L.some(x=>x.k>=2)?' eqbad':''}"><b>&#129514; Mold equipment and supplies</b>${L.map(x=>`<div>${esc(x.n)}: ${esc(x.t)}</div>`).join('')}<div class="row" style="gap:8px;margin-top:6px"><button type="button" class="btn small" data-eq="dis">Dismiss</button><button type="button" class="btn small" data-a="o-offset" data-st="st-mold">Mold equipment</button></div><div class="muted" style="font-size:13px">Dismiss hides this on this device until something changes.</div></div>`);
    return out.join('')},
  alerts(){return [...EQ.gear().map(d=>({id:d.id,n:EQ.label(d),...EQ.gst(d)})),...EQ.sups().map(s=>({id:s.id,n:s.name,...EQ.sst(s)}))].filter(x=>x.k>0).map(x=>({id:x.id,n:x.n,t:x.bad,k:x.k,sig:x.sig})).sort((a,b)=>b.k-a.k)},
  async logUse(j,vals){const M=EQ.cfg(),now=Date.now();for(const id in vals){const key=`use:${j.id}:${id}`,o=M.log[key];
      M.log[key]={s:id,k:'use',n:vals[id],c:o&&!o.del?o.c:now,job:j.id,date:j.date,addr:j.address||'',who:WHO(),at:now}}await saveRepNow()},
  /* How many were used on a job */
  useDlg(j){return new Promise(res=>{const S0=EQ.sups(),o=document.createElement('div');o.className='overlay';
    o.innerHTML=`<div class="dialog" role="dialog" aria-modal="true" aria-label="Supplies used"><b>Supplies used on this job</b><div class="muted">${esc(j.address||'(no address)')}</div>
      ${S0.map(s=>{const u=EQ.cfg().log[`use:${j.id}:${s.id}`],q=EQ.stock(s.id);return `<div class="row eqstep"><span class="grow"><b>${esc(s.name)}</b><br><span class="muted">${q.left===null?'Not counted yet':q.left+' left now'}</span></span><button type="button" class="btn" data-d="-1" aria-label="One less, ${esc(s.name)}">&minus;</button><input type="number" inputmode="numeric" min="0" data-s="${esc(s.id)}" value="${u&&!u.del?+u.n||0:0}" aria-label="${esc(s.name)} used"><button type="button" class="btn" data-d="1" aria-label="One more, ${esc(s.name)}">+</button></div>`}).join('')}
      <div class="row"><button type="button" class="btn grow" data-x>Cancel</button><button type="button" class="btn primary grow" data-ok>Save</button></div></div>`;
    document.body.appendChild(o);const end=v=>{o.remove();res(v)};
    o.onclick=async e=>{const b=e.target.closest('button');if(e.target===o||(b&&b.dataset.x!==undefined))return end(false);if(!b)return;
      if(b.dataset.d){const i=b.parentNode.querySelector('input');i.value=Math.max(0,(+i.value||0)+ +b.dataset.d);return}
      const v={};for(const i of o.querySelectorAll('input'))v[i.dataset.s]=Math.max(0,Math.round(+i.value||0));await EQ.logUse(j,v);end(true)}})},
  /* Bought more, or counted the shelf */
  qtyDlg(s,k){return new Promise(res=>{const o=document.createElement('div');o.className='overlay';
    o.innerHTML=`<div class="dialog" role="dialog" aria-modal="true"><b>${k==='add'?`Add ${esc(s.name.toLowerCase())} you bought`:`Count your ${esc(s.name.toLowerCase())}`}</b><div class="muted">${k==='add'?'Added to what you have now.':'Type how many you have right now. The count starts over from this number.'}</div>
      <label class="f">${k==='add'?'How many':'How many on hand'}<input type="number" inputmode="numeric" min="0" id="eqn"></label><label class="f">Expiration date (optional)<input type="date" id="eqx"></label>
      <div class="row"><button type="button" class="btn grow" data-x>Cancel</button><button type="button" class="btn primary grow" data-ok>Save</button></div></div>`;
    document.body.appendChild(o);const n=o.querySelector('#eqn');n.focus();const end=v=>{o.remove();res(v)};
    o.onclick=async e=>{const b=e.target.closest('button');if(e.target===o||(b&&b.dataset.x!==undefined))return end(false);if(!b)return;
      const v=Math.round(+n.value);if(n.value.trim()===''||!(v>=0)||(k==='add'&&!v)){toast('Type how many');n.focus();return}
      await EQ.set('log',(k==='add'?'add-':'cnt-')+uid(),{s:s.id,k,n:v,exp:o.querySelector('#eqx').value||'',c:Date.now(),date:today(),who:WHO()});end(true)}})}};
/* More > Equipment > Mold */
function eqSetCard(){const G=EQ.gear(),P=EQ.sups(),types=[...new Set(['Air sampling pump','Pump calibrator','Moisture meter','Infrared camera',...G.map(d=>d.type).filter(Boolean)])],sep='border-top:1px solid var(--line)';
  const pill=s=>`<span class="pill ${EQ.cls(s)}">${esc(s.pill)}</span>`,names=Object.fromEntries(Object.entries(EQ.cfg().sup).map(([k,x])=>[k,x.name||'Supply']));
  const H=EQ.list('log').sort((a,b)=>b.c-a.c),hl=x=>x.k==='count'?`Counted ${x.n}`:x.k==='add'?`Added ${x.n}`:`Used ${x.n}`;
  return `<div class="card" id="st-mold"><b>&#129514; Mold equipment</b><div class="muted">You get a reminder 30 days and 7 days before calibration is due or something expires. On the day of a mold job, the Schedule reminds the inspector to take this equipment.</div>
   ${G.map(d=>{const s=EQ.gst(d),mail=`<button type="button" class="btn small${d.mailed?' primary':''}" data-eq="${d.mailed?'back':'mail'}" data-id="${esc(d.id)}">${d.mailed?'Back from calibration':'Mailed off'}</button>`,f=(k,l,t='text',x='')=>`<label class="f">${l}<input type="${t}" data-eqg="${esc(d.id)}:${k}" value="${esc(d[k]||'')}" ${x}></label>`;
     if(S.eqEd!==d.id)return `<div class="row" style="gap:8px;align-items:center;${sep};padding:6px 0 0;${d.mailed?'opacity:.75':''}"><span class="grow" style="min-width:0"><b>${esc(EQ.label(d))}</b><br><span class="muted" style="font-size:13px">${esc(s.txt)}</span></span>${pill(s)}</div><div class="row" style="gap:8px;justify-content:flex-end;margin:-2px 0 4px">${mail}<button type="button" class="btn small" data-eq="ed" data-id="${esc(d.id)}">Edit</button></div>`;
     return `<div class="card" style="background:var(--surface-2)"><div class="row" style="gap:8px;align-items:center"><b class="grow">${esc(EQ.label(d))}</b>${pill(s)}</div>
      <div class="grid2">${f('type','What it is','text','placeholder="Air sampling pump" list="eqtypes"')}${f('serial','Serial number (optional)')}${f('cal','Calibration date','date')}${f('due','Calibration due','date')}${f('exp','Expiration date (if it has one)','date')}</div>
      <div class="muted">${esc(s.txt)}</div><div class="row" style="gap:8px;flex-wrap:wrap"><button type="button" class="btn small primary" data-eq="ed" data-id="">Done</button>${mail}<button type="button" class="btn small danger" data-eq="del" data-id="${esc(d.id)}">Delete</button></div></div>`}).join('')}
   <datalist id="eqtypes">${types.map(t=>`<option value="${esc(t)}">`).join('')}</datalist>
   <button type="button" class="btn" data-eq="add">+ Add mold equipment</button></div>
  <div class="card" id="st-supplies"><b>&#128230; Mold supplies</b><div class="muted">Count what you have once. After a mold job, enter how many you used and the number goes down by itself. You get a warning when it reaches your low number.</div>
   ${P.map(s=>{const q=EQ.sst(s);return `<div style="${sep};padding:8px 0 2px"><div class="row" style="gap:8px;align-items:center"><span class="grow" style="min-width:0"><b>${esc(s.name)}</b><br><span class="muted" style="font-size:13px">${esc(q.txt)}</span></span>${q.left===null?'':`<span class="eqleft">${q.left}<small> left</small></span>`}${pill(q)}</div>
     ${S.eqSup===s.id?`<div class="grid2" style="margin-top:6px"><label class="f">Name<input type="text" data-eqs="${esc(s.id)}:name" value="${esc(s.name)}"></label><label class="f">Warn me at this many left<input type="number" inputmode="numeric" min="0" data-eqs="${esc(s.id)}:low" value="${esc(s.low??'')}"></label></div>`:''}
     <div class="row" style="gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:6px"><button type="button" class="btn small${q.left===null?'':' primary'}" data-eq="stock" data-id="${esc(s.id)}">+ Bought more</button><button type="button" class="btn small${q.left===null?' primary':''}" data-eq="count" data-id="${esc(s.id)}">Count</button>${S.eqSup===s.id?`<button type="button" class="btn small danger" data-eq="sdel" data-id="${esc(s.id)}">Delete</button><button type="button" class="btn small" data-eq="sed" data-id="">Done</button>`:`<button type="button" class="btn small" data-eq="sed" data-id="${esc(s.id)}">Edit</button>`}</div></div>`}).join('')}
   <button type="button" class="btn" data-eq="sadd">+ Add another supply</button>
   ${H.length?`<details class="card" style="background:var(--surface-2)"${OPEN.has('eqlog')?' open':''} data-det="eqlog"><summary><b>Supply history (${H.length})</b></summary>${H.slice(0,60).map(x=>`<div class="row" style="gap:8px;align-items:center;${sep};padding:4px 0"><span class="grow" style="min-width:0"><b>${esc(names[x.s]||'Supply')}</b>: ${esc(hl(x))}<br><span class="muted" style="font-size:13px">${esc([fmtDate(x.date),x.addr,x.exp&&'expires '+fmtDate(x.exp),x.who].filter(Boolean).join(' · '))}</span></span><button type="button" class="mini" data-eq="ldel" data-id="${esc(x.id)}" data-x2="this line" title="Tap twice to remove" aria-label="Remove this line" style="color:var(--bad)">&times;</button></div>`).join('')}</details>`:''}</div>
  <div class="card"><b>Which services need the mold equipment</b><div class="muted">Jobs with these services get the reminder and ask for supplies used. Services with "mold" or "air quality" in the name are picked by themselves.</div>
   <div class="qchips">${OFF.services.filter(x=>x.name).map(x=>`<button type="button" class="qchip${EQ.svcOn(x)?' on':''}" data-eq="svc" data-id="${esc(x.id)}" aria-pressed="${EQ.svcOn(x)}">${esc(x.name)}</button>`).join('')||'<span class="muted">Add services under Booking and prices first.</span>'}</div></div>`}
/* Job screen: what to take and what was used */
function eqJobCard(j){if(!EQ.isMold(j)||j.status==='cancelled')return '';const u=EQ.usedTxt(j);
  return `<div class="card" data-ck="mold" data-cks="${esc(u?'Used: '+u:S.jobNew?'Take on the day':'Supplies not logged')}"><b>Mold equipment</b><div class="muted">Take on the day of the job:</div>${EQ.packHTML()}
   ${S.jobNew?'':`<div>${u?`<b>Used on this job:</b> ${esc(u)}`:'<span class="muted">Supplies used are not logged yet.</span>'}</div><button type="button" class="btn${u?'':' primary'}" data-eq="use" data-id="${esc(j.id)}">${u?'Change supplies used':'Log supplies used'}</button>`}
   <button type="button" class="linkbtn" data-a="o-offset" data-st="st-mold" style="align-self:flex-start">Mold equipment and supplies</button></div>`}
$app.addEventListener('click',async e=>{const b=e.target.closest('[data-eq]');if(!b)return;const a=b.dataset.eq,id=b.dataset.id,M=EQ.cfg(),sup=()=>EQ.sups().find(s=>s.id===id);
  switch(a){
  case 'got':{const X=EQ.hid('eqgot'),K={};for(const k in X)if(k.slice(-10)>=today())K[k]=1;K[id]=1;localSet('eqgot',JSON.stringify(K));break}
  case 'dis':{const X={};for(const x of EQ.alerts())X[x.id]=x.sig;localSet('eqdis',JSON.stringify(X));toast('Reminder hidden on this device');break}
  case 'use':case 'none':{const j=S.view==='job'&&S.job&&S.job.id===id?S.job:await DB.get('jobs',id);if(!j)return;
    if(a==='none')await EQ.logUse(j,Object.fromEntries(EQ.sups().map(s=>[s.id,0])));else if(!(await EQ.useDlg(j)))return;
    toast(a==='none'?'Logged: none used':'Supplies updated');break}
  case 'add':{const n='eq-'+uid();S.eqEd=n;await EQ.set('gear',n,{type:'',serial:'',cal:'',due:'',exp:'',c:Date.now()});break}
  case 'ed':S.eqEd=id;break;
  case 'del':if(!(await ask(`Delete ${EQ.label(M.gear[id]||{})} from your mold equipment?`,'Delete')))return;await EQ.drop('gear',id);break;
  case 'mail':await EQ.set('gear',id,{mailed:today()});toast("Out of service until it's back.");break;
  case 'back':{const x=new Date();x.setFullYear(x.getFullYear()+1);S.eqEd=id;await EQ.set('gear',id,{mailed:'',cal:today(),due:ymd(x)});toast('Back in service. Check the new calibration dates.');break}
  case 'stock':case 'count':{const s=sup();if(!s||!(await EQ.qtyDlg(s,a==='stock'?'add':'count')))return;toast(`${s.name}: ${EQ.stock(id).left} left`);break}
  case 'sed':S.eqSup=id;break;
  case 'sadd':{const n='sup-'+uid();S.eqSup=n;await EQ.set('sup',n,{name:'New supply',low:10,c:Date.now()});break}
  case 'sdel':{const s=sup();if(!s||!(await ask(`Delete ${s.name} from your supplies?`,'Delete')))return;await EQ.drop('sup',id);break}
  case 'ldel':if(!(await ask('Remove this line? The number left is worked out again without it.','Remove')))return;await EQ.drop('log',id);break;
  case 'svc':{const x=OFF.services.find(y=>y.id===id);if(!x)return;await EQ.set('svc',id,{on:!EQ.svcOn(x)});break}
  default:return}
  await rerender()});
$app.addEventListener('input',e=>{const t=e.target,p=t.dataset.eqg!==undefined?['gear',t.dataset.eqg]:t.dataset.eqs!==undefined?['sup',t.dataset.eqs]:null;if(!p)return;
  const [id,f]=p[1].split(':'),d=EQ.cfg()[p[0]][id];if(!d||d.del)return;d[f]=f==='low'?Math.max(0,+t.value||0):t.value;d.at=Date.now();
  if(f==='cal'&&t.value>='2000'&&!d.due){const x=new Date(t.value+'T12:00:00');x.setFullYear(x.getFullYear()+1);d.due=ymd(x)}saveRepSoon()});
/* A date is drawn again once its year is complete, so typing the year on a PC isn't cut off */
$app.addEventListener('change',async e=>{const t=e.target;if((t.dataset.eqg!==undefined&&/:(cal|due|exp)$/.test(t.dataset.eqg)&&(!t.value||t.value>='2000'))||t.dataset.eqs!==undefined)await rerender()});
/* The app left open overnight: show today's reminder when it comes back on screen */
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&EQ.day&&EQ.day!==today()&&['sched','home'].includes(S.view)&&!document.querySelector('.overlay'))rerender()});
