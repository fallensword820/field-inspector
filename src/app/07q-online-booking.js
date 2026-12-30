/* ---------- Online booking (Jacob 2026-12-30) ----------
   "Online booking. On and off feature. Company will call to confirm inspection. Add to hold on calendar."
   src/book.html is the page (built to book/), src/requests.gs (the website request script) finds the open times on the inspectors' Google Calendars and
   holds one: an event on the calendar plus a row in the Requests sheet with insp, dur, cal and ev. WEB.take turns each new row into a job on hold with the id
   job-<request id>, so two devices make the same job, and it takes over the calendar event (j.ev) instead of making a second one. j.online = came from the page.
   Row status: new -> held (the job exists) -> booked (Confirm booking) or closed (cancelled or deleted; the script takes the hold off the calendar).
   OFF.book {days,times,notice,ahead,max,gap,ins,svcs:{id:{off,m}},price,zips,mail,note} are the rules; WEB.push sends them to the script, with OFF._u so an older
   device can't put back older rules. Off (the default) closes the page too. */
const WREQV=2;/* same number as VERSION in requests.gs */
const BOOK_HTML=/*BOOK_HTML*/'';
const WEB={
  on(){return FEAT.on('book')},
  cfg(){const b=OFF.book||{},n=(k,d,lo,hi)=>has(b[k])?Math.min(hi,Math.max(lo,+b[k])):d;return {days:Array.isArray(b.days)?b.days:[1,2,3,4,5],times:Array.isArray(b.times)?b.times:['09:00','13:00'],notice:n('notice',24,0,720),ahead:n('ahead',30,1,90),max:n('max',2,1,10),gap:n('gap',60,0,240),ins:b.ins||{},svcs:b.svcs||{},price:b.price!==false,zips:String(b.zips||''),mail:!!b.mail,note:String(b.note||'')}},
  /* how long each service adds: the usual length for an inspection, less for add-ons */
  mins(s){const m=(this.cfg().svcs[s.id]||{}).m;if(has(m))return Math.max(0,+m);return /radon|water|termite|wdi|mold/i.test(s.name||'')?30:/sewer|septic/i.test(s.name||'')?60:/pre-?drywall|re-?inspect/i.test(s.name||'')?120:+OFF.dur||180},
  svcs(){return OFF.services.filter(s=>(s.name||'').trim()&&!(this.cfg().svcs[s.id]||{}).off)},
  insps(){return OFF.inspectors.filter(x=>x.name&&this.cfg().ins[x.id]!==false)},
  rules(sim){const c=this.cfg();if(!this.on()&&!sim)return {on:false,co:REP.company||'',phone:REP.phone||''};
    return {on:true,co:REP.company||REP.inspectorName||'',phone:REP.phone||'',tz:offTZ(),days:c.days,times:[...c.times].sort(),notice:c.notice,ahead:c.ahead,max:c.max,gap:c.gap,ins:this.insps().map(x=>({id:x.id,name:x.name,cal:sim?'sim:'+x.id:x.calId||''})).filter(x=>x.cal),
      svcs:this.svcs().map(s=>({id:s.id,n:s.name,p:+s.price||0,m:this.mins(s)})),price:c.price,zips:c.zips.match(/\b\d{5}\b/g)||[],mail:c.mail,note:c.note,notify:REP.email||'',src:LSRC.on()?AB.live('src').map(x=>x.name):[]}},
  id(){return (WREQ.url().match(/\/s\/([A-Za-z0-9_-]{20,120})\/exec/)||[])[1]||''},
  link(){const id=this.id();return id&&!EMBEDDED&&location.protocol==='https:'?new URL('book/',location.href.split(/[?#]/)[0]).href+'#s='+id:''},
  old(){return WREQ.ready()&&+(localGet('wreqv')||WREQV)<WREQV},
  /* what is still missing before the page can work; '' = ready */
  todo(){return !WREQ.on()||!WREQ.ready()?'script':this.old()?'old':!this.rules().ins.length?'cal':!this.cfg().times.length||!this.cfg().days.length?'times':!this.svcs().length?'svcs':''},
  async call(b){let r;try{r=await fetchT(WREQ.url(),{method:'POST',body:JSON.stringify({...b,key:WREQ.cfg().key})})}catch(e){throw new Error('Could not reach the request script.')}
    const j=await r.json().catch(()=>null);if(!j)throw new Error('The request script did not answer.');if(j.error)throw new Error(j.error==='wrong key'?'The request script has a different key.':j.error);return j},
  sig(){return JSON.stringify(this.rules())+'|'+(OFF._u||0)},
  sentOK(){return localGet('booksig')===this.sig()},
  /* the rules go to the script when they changed, and "off" goes once after it was on */
  async push(){if(!WREQ.ready()||this.old()||!navigator.onLine||EMBEDDED||this.sentOK()||!this.on()&&!localGet('booksig'))return;const s=this.sig();await this.call({action:'cfg',cfg:{...this.rules(),rev:+OFF._u||0}});localSet('booksig',s)},
  /* after each look at the website requests */
  async after(j){localSet('wreqv',String(j.v||1));let n=0;if(this.on())for(const r of WREQ.rows().filter(r=>r.status==='new'&&r.ev&&r.insp))if(await this.take(r))n++;
    /* confirmed, cancelled or taken off Google Calendar on another device: the row follows. A job this device doesn't have yet is left alone. */
    for(const r of WREQ.rows().filter(r=>r.status==='held')){const x=await DB.get('jobs','job-'+r.id);if(x&&(x.status==='cancelled'||!x.hold))await WREQ.mark(r.id,x.status==='cancelled'?'closed':'booked',x.id)}
    try{await this.push()}catch(e){console.warn('booking rules',e)}return n},
  job(r,sim){const x=wrFill(newJob(r.date),r);x.id='job-'+r.id;x.date=r.date;x.start=/^\d\d:\d\d$/.test(r.time)?r.time:x.start;x.dur=+r.dur||x.dur;x.insp=inspById(r.insp)?r.insp:x.insp;delete x.insps;x.yearBuilt=r.year||'';x.sqft=String(r.sqft||'').replace(/\D/g,'');
    x.hold=true;x.online=1;x.reqMarked=true;x.calDirty=true;x.updatedAt=Date.now();x.notes=x.notes.replace('Website request','Booked online');if(!sim&&r.ev&&r.cal)x.ev={cal:r.cal,id:r.ev};return x},
  async take(r,sim){let x=await DB.get('jobs','job-'+r.id),made=false;
    if(!x){x=this.job(r,sim);await putO('jobs',x,true);made=true}else if(x.status==='cancelled'&&!x.void){/* reopened under Website requests */x.status='booked';x.hold=true;x.calDirty=true;await putO('jobs',x,true)}
    if(!sim)await WREQ.mark(r.id,x.hold?'held':'booked',x.id);if(made)toast(`Online booking: ${(x.client||{}).name}, ${shortDay(x.date)} at ${t12(x.start)}. On hold until you call to confirm.`);return made},
  /* the job was confirmed, cancelled, restored or deleted: tell the script */
  async tell(j,st){if(!j||!j.online||!j.fromReq||j.webSt===st)return;j.webSt=st;if(st!=='gone'&&await DB.get('jobs',j.id))await putO('jobs',j,true);if(WREQ.rows().some(r=>r.id===j.fromReq)||WREQ.ready())WREQ.mark(j.fromReq,st==='gone'?'closed':st,j.id).catch(()=>{})},
  waiting(jobs){return jobs.filter(j=>j.online&&j.hold&&j.status!=='cancelled'&&j.date>=today()).sort((a,b)=>(a.createdAt||0)-(b.createdAt||0))},
  tel(j){return String((j.client||{}).phone||'').replace(/[^\d+]/g,'')},
  row(j){const p=this.tel(j);return `<div class="li ctfr" style="gap:8px"><button type="button" class="ctfo" data-a="o-job" data-id="${esc(j.id)}"><span class="t">${esc((j.client||{}).name||'(no name)')}</span> <span class="muted">${esc((j.client||{}).phone||'')}</span><br><span class="muted">${esc(shortDay(j.date))} at ${esc(t12(j.start))} · ${esc(j.address||'')}</span></button>${p?`<a class="btn small primary" href="tel:${esc(p)}" style="text-decoration:none">&#128222; Call</a>`:''}</div>`},
  /* on the booking itself */
  banner(j){if(!j.online||!j.hold||j.status==='cancelled')return '';const p=this.tel(j);return `<div class="banner" id="webhold"><b>Booked online. Call to confirm.</b><div>${esc([(j.client||{}).name,(j.client||{}).phone].filter(Boolean).join(', '))}</div><div class="row">${p?`<a class="btn small primary" href="tel:${esc(p)}" style="text-decoration:none">&#128222; Call</a><a class="btn small" href="sms:${esc(p)}" style="text-decoration:none">Text</a>`:''}</div><div>When they say yes, tap <b>Confirm booking</b>. If they don't want it, tap <b>Cancel job</b> and the time opens up again.</div></div>`},
  /* ---- Try it: the real page and the real script, with a stand-in for Google made from the app's own schedule ---- */
  sim(jobs){const rows=[],P={},tz=offTZ(),fmt=(d,z,f)=>{const w=tzWall(d,z);if(f==='yyyy-MM-dd')return w.date;return longDay(w.date)+' at '+t12(w.time)};
    const utc=(ymdS,hm)=>{let t=Date.parse(ymdS+'T'+hm+':00Z');for(let k=0;k<3;k++){const w=tzWall(new Date(t),tz);t+=Date.parse(ymdS+'T'+hm+':00Z')-Date.parse(w.date+'T'+w.time+':00Z')}return new Date(t)};
    const made=[],ev=(s,e,t,all)=>({isAllDayEvent:()=>!!all,getAllDayStartDate:()=>s,getAllDayEndDate:()=>e,getStartTime:()=>s,getEndTime:()=>e,getTitle:()=>t,getId:()=>'sim@google.com',deleteEvent(){}});
    const evs=id=>{const L=[];for(const j of jobs){if(j.status==='cancelled'||!j.date||!(isOff(j)?j.insp===id:jIns(j).includes(id)))continue;
        if(isOff(j)){for(const d of offDays(j))if(d>=today())L.push(j.allDay?ev(utc(d,'00:00'),utc(ymd(new Date(parseYmd(d).getTime()+36*36e5)),'00:00'),'Time off',true):ev(utc(d,j.start||'08:00'),new Date(utc(d,j.start||'08:00').getTime()+(+j.dur||60)*6e4),'Time off'));continue}
        if(j.date<today())continue;const s=utc(j.date,j.start||'09:00');L.push(ev(s,new Date(s.getTime()+(+j.dur||180)*6e4),(j.hold?'HOLD ':'')+(isPick(j)?'Radon pickup: ':isWork(j)?'Work: ':'Inspection: ')))}return [...L,...made.filter(x=>x.id===id).map(x=>x.e)]};
    const sheet={getLastColumn:()=>99,getDataRange:()=>({getValues:()=>[sheet.head,...rows]}),appendRow:r=>rows.push(r),getRange:()=>({setNumberFormat(){},setValues(){},setValue(){}})};
    const g={PropertiesService:{getScriptProperties:()=>({getProperty:k=>P[k]??null,setProperty:(k,v)=>{P[k]=v}})},Utilities:{formatDate:fmt,parseDate:s=>utc(s.slice(0,10),s.slice(11))},Session:{getScriptTimeZone:()=>tz},LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
      SpreadsheetApp:{getActiveSpreadsheet:()=>({getSheetByName:()=>sheet})},ContentService:{createTextOutput:s=>({setMimeType:()=>JSON.parse(s)}),MimeType:{}},HtmlService:{},MailApp:{sendEmail(){}},
      CalendarApp:{getCalendarById:c=>({getEvents:()=>evs(c.slice(4)),createEvent:(t,s,e)=>{const x=ev(s,e,t);made.push({id:c.slice(4),e:x});return x}})}};
    const api=new Function(...Object.keys(g),REQ_GS.replace('__KEY__','sim')+';return {doPost,HEAD}')(...Object.values(g));sheet.head=api.HEAD;
    const post=b=>api.doPost({postData:{contents:JSON.stringify(b)}});post({action:'cfg',key:'sim',cfg:{...this.rules(true),rev:1}});
    return {post,rows:()=>rows.map(r=>Object.fromEntries(api.HEAD.map((k,i)=>[k,r[i]])))}},
  async tryIt(){if(!BOOK_HTML||!REQ_GS)return;const demo=typeof DEMO!=='undefined',S1=this.sim(await DB.view('jobs')),o=document.createElement('div');o.className='overlay';
    o.innerHTML=`<div class="dialog" role="dialog" aria-modal="true" aria-label="Try online booking" style="width:min(720px,calc(100vw - 16px));max-width:none;height:calc(100*var(--vh) - 24px);display:flex;flex-direction:column"><div class="row" style="align-items:center"><span class="grow"><b>Try it</b><br><span class="muted">${demo?'This is what people see. In the test version, holding a time puts a fake hold on the Schedule.':'This is what people see, with your real open times. Nothing is saved or sent.'}</span></span><button type="button" class="btn" data-x>Close</button></div><iframe id="webf" title="Booking page" sandbox="allow-scripts allow-forms" style="flex:1;width:100%;border:1px solid var(--line);border-radius:10px;background:#eef1f4;min-height:0"></iframe></div>`;
    const f=o.querySelector('#webf'),on=async e=>{if(e.source!==f.contentWindow||!e.data||!e.data.bk)return;let r;try{r=S1.post(e.data.b)}catch(err){console.warn('try booking',err);r={error:'busy'}}
      if(r.ok&&e.data.b.action==='book'&&demo){await this.take(S1.rows().pop(),true);o.dataset.made='1'}f.contentWindow.postMessage({bk:e.data.bk,r},'*')};
    addEventListener('message',on);o.addEventListener('click',e=>{if(e.target===o||e.target.closest('[data-x]')){removeEventListener('message',on);o.remove();if(o.dataset.made)rerender()}});document.body.appendChild(o);
    f.srcdoc=BOOK_HTML.replace('<script>',()=>'<script>window.__PREVIEW=1<\/script><script>')},
  setHTML(){const c=this.cfg(),st=this.todo(),L=this.link(),NM={script:'Not ready yet: set up Website requests first (step 1).',old:'Not ready yet: the Google script is an older copy (steps 2 and 3).',cal:'Not ready yet: no inspector has a Google Calendar. Connect Google and sync once (step 4).',times:'Not ready yet: pick at least one day and one start time.',svcs:'Not ready yet: tick at least one service.'};
    const num=(k,l,x='')=>`<label class="f">${l}<input type="number" inputmode="numeric" data-book="${k}" value="${c[k]}" ${x}></label>`;
    return `<div class="card" id="st-book"><b>Online booking</b><div class="muted">People pick an open time on your booking page. It goes on hold on your calendar, you get an email, and you call to confirm. Nothing is booked until you tap Confirm booking.</div>
     <div class="${st?'anwarn':'banner'}" id="bookst">${st?NM[st]:this.sentOK()?'<b>Ready.</b> Your booking page is open.':'<b>Almost ready.</b> The newest settings go to the page at the next check, within a minute or two of having signal.'}</div>
     <div class="row" style="flex-wrap:wrap"><button type="button" class="btn grow primary" data-web="try">Try it</button>${!st&&L?'<button type="button" class="btn grow" data-web="link">Copy link</button><button type="button" class="btn grow" data-web="html">Copy button for website</button>':''}</div>
     <details${st?' open':''} data-det="booksteps"><summary style="font-weight:600;cursor:pointer">How to set it up (on a computer)</summary><ol class="muted" style="margin:6px 0;padding-left:20px;line-height:1.6"><li>Turn on <b>Website requests</b> and finish its steps. <button type="button" class="linkbtn" data-a="o-offset" data-st="st-wreq">Open</button></li><li>If you set that up before today, tap <button type="button" class="linkbtn" data-a="o-wrgs">Copy setup script</button>, open the project at <b>script.google.com</b>, paste it over everything, and save.</li><li>At the top of the editor pick <b>allow</b>, click <b>Run</b>, and let it use your calendar. Then <b>Deploy</b>, <b>Manage deployments</b>, the pencil, Version: <b>New version</b>, <b>Deploy</b>. The web address stays the same.</li><li>Google must be connected in the app, so jobs are on each inspector's Google Calendar. That is how the page knows what is open.</li><li>Tap <b>Copy button for website</b>, or send people the link.</li></ol></details>
     <div class="f fld"><span>Days</span><div class="seg">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((d,i)=>`<button type="button" class="${c.days.includes(i)?'on':''}" data-web="day" data-v="${i}" aria-pressed="${c.days.includes(i)}">${d}</button>`).join('')}</div></div>
     <div class="f fld"><span>Start times people can pick</span><div class="qchips">${[...c.times].sort().map(t=>`<button type="button" class="qchip on" data-web="tdel" data-v="${t}" data-x2="${t12(t)}" title="Tap twice to remove">${t12(t)} &times;</button>`).join('')}</div><div class="row" style="gap:8px"><input type="time" id="booktime" aria-label="New start time" style="width:150px"><button type="button" class="btn" data-web="tadd">+ Add time</button></div></div>
     <div class="grid2">${num('notice','Hours of notice you need','min="0" max="720"')}${num('ahead','How many days ahead','min="1" max="90"')}${num('max','Most a day for each inspector','min="1" max="10"')}${num('gap','Minutes between jobs (drive time)','min="0" max="240" step="5"')}</div>
     ${OFF.inspectors.length>1?`<div class="f fld"><span>Who can be booked online</span>${OFF.inspectors.map(x=>`<label class="abck"><input type="checkbox" data-bookins="${esc(x.id)}"${c.ins[x.id]===false?'':' checked'}><span>${esc(x.name||'(no name)')}</span></label>`).join('')}</div>`:''}
     <div class="f fld"><span>Services on the page, and the minutes each one adds</span>${OFF.services.map(s=>`<div class="row" style="gap:8px;align-items:center"><label class="abck grow"><input type="checkbox" data-booksv="${esc(s.id)}"${(c.svcs[s.id]||{}).off?'':' checked'}><span>${esc(s.name||'(no name)')}</span></label><input type="number" inputmode="numeric" min="0" max="600" step="5" data-bookm="${esc(s.id)}" value="${this.mins(s)}" style="width:86px" aria-label="Minutes for ${esc(s.name)}"></div>`).join('')}</div>
     <label class="abck"><input type="checkbox" data-bookck="price"${c.price?' checked':''}><span>Show prices as “from $”<span class="muted" style="display:block">Travel, age and size fees aren't figured on the page. It says you go over the final price when you call.</span></span></label>
     <label class="abck"><input type="checkbox" data-bookck="mail"${c.mail?' checked':''}><span>Email them that the time is on hold and you will call</span></label>
     <label class="f">Only these ZIP codes (blank = anywhere)<textarea data-bookt="zips" rows="2" placeholder="46032, 46033, 46060">${esc(c.zips)}</textarea></label>
     <label class="f">Extra words at the top of the page (optional)<input type="text" data-bookt="note" maxlength="200" value="${esc(c.note)}"></label>
     <div class="muted">A job you book with no signal doesn't block its time on the page until that device syncs.</div></div>`},
  async set(f){const b=JSON.parse(JSON.stringify(OFF.book||{}));if(f(b)===false)return;OFF.book=b;await saveOff();await rerender()}};
$app.addEventListener('click',async e=>{const b=e.target.closest('[data-web]');if(!b||!can('office'))return;const a=b.dataset.web,v=b.dataset.v,c=WEB.cfg();
  if(a==='try')await WEB.tryIt();
  else if(a==='link')await wrCopy(WEB.link(),'booking-link.txt','Link copied');
  else if(a==='html')await wrCopy(`<a href="${WEB.link()}" target="_blank" rel="noopener" style="display:inline-block;background:#1f5fa8;color:#fff;font-weight:700;padding:14px 22px;border-radius:10px;text-decoration:none">Book an inspection</a>`,'booking-button.txt','Copied. Paste it into your website as custom HTML.');
  else if(a==='day')await WEB.set(x=>{const n=+v;x.days=c.days.includes(n)?c.days.filter(y=>y!==n):[...c.days,n].sort()});
  else if(a==='tdel')await WEB.set(x=>{x.times=c.times.filter(y=>y!==v)});
  else if(a==='tadd'){const t=(document.getElementById('booktime')||{}).value;if(!/^\d\d:\d\d$/.test(t||'')){toast('Pick a time first');return}await WEB.set(x=>{x.times=[...new Set([...c.times,t])].sort()})}});
$app.addEventListener('change',async e=>{const t=e.target,d=t.dataset||{};if(!can('office'))return;
  if(d.book)await WEB.set(x=>{x[d.book]=t.value===''?'':Math.round(+t.value)||0;OFF.book=x;x[d.book]=WEB.cfg()[d.book]});
  else if(d.bookck)await WEB.set(x=>{x[d.bookck]=t.checked});
  else if(d.bookt)await WEB.set(x=>{x[d.bookt]=t.value.trim()});
  else if(d.bookins)await WEB.set(x=>{x.ins={...(x.ins||{})};if(t.checked)delete x.ins[d.bookins];else x.ins[d.bookins]=false});
  else if(d.booksv)await WEB.set(x=>{x.svcs={...(x.svcs||{})};const y={...(x.svcs[d.booksv]||{})};if(t.checked)delete y.off;else y.off=1;x.svcs[d.booksv]=y});
  else if(d.bookm)await WEB.set(x=>{x.svcs={...(x.svcs||{})};x.svcs[d.bookm]={...(x.svcs[d.bookm]||{}),m:t.value===''?'':Math.max(0,Math.min(600,Math.round(+t.value)||0))}})});
