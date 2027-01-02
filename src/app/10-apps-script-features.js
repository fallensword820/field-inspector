/* ---------- Email signing through the company's own Google Apps Script web app (src/signing.gs) ---------- */
const SIGN_GS=/*SIGN_GS*/'';
/* The signing page on the app's own address (src/sign.html), for the "What the client sees" preview */
const SIGN_HTML=/*SIGN_HTML*/'';
/* The "please sign" email (Jacob 2026-12-16, keep it out of spam). The words are set in Office settings > Email signing > Email to clients;
   the preview runs the very same letter_() from signing.gs that sends it, so what he sees is what the client gets. */
const esGS=(()=>{let g=null;return()=>{if(g)return g;try{g=new Function('Session','Utilities',SIGN_GS.replace('__SECRET__','')+';return {letter:letter_,page:page_,pdf:pdfHtml_,rec:rec_,mask:mask_,help:pageHelp_,subj:SUBJ0,body:BODY0}')({getEffectiveUser:()=>({getEmail:()=>''}),getScriptTimeZone:()=>Intl.DateTimeFormat().resolvedOptions().timeZone},{formatDate:d=>d.toLocaleDateString('en-US',{dateStyle:'long'})+' at '+d.toLocaleTimeString('en-US',{timeStyle:'short'})})}catch(e){g={letter:null,subj:'',body:''}}return g}})();
/* Signing page on the app's own address (docs/sign/, from src/sign.html) instead of script.google.com. Built 2026-12-16 "for later use": off until switched on. */
const esPage=()=>OFF.signPage&&!EMBEDDED&&location.protocol==='https:'?new URL('sign/',location.href).href:'';
const esMail=()=>{const m=OFF.esMail||{},g=esGS();return {subj:(m.subj||'').trim()?m.subj:g.subj,body:(m.body||'').trim()?m.body:g.body}};
const esPrevUrl=()=>OFF.signPage?(esPage()||'https://fieldinspector-daa5b.web.app/sign/')+'#t=Xk7…&s=AKfy…':((OFF.signUrl||'').trim()||'https://script.google.com/macros/s/AKfy…/exec')+'?t=Xk7…';
function esPrev(){const g=esGS();if(!g.letter)return '<div class="muted">Preview not available here.</div>';const m=esMail(),d=new Date(Date.now()+2*864e5);d.setHours(9,0,0,0);
  const u=esPrevUrl();
  const L=g.letter({client:'Pat Client',address:'123 Main St, Anytown',date:`${longDay(ymd(d))} at 9:00 AM`,company:REP.company||REP.inspectorName||'Your Company',inspector:REP.inspectorName||'',phone:REP.phone||'',email:REP.email||'',subject:m.subj,body:m.body},u);
  return `<div class="eshd"><b>From:</b> ${esc(REP.company||REP.inspectorName||'Your Company')} (the company Gmail)<br><b>To:</b> Pat Client<br><b>Subject:</b> ${esc(L.subject)}</div>${L.html}`}
/* Agreement for the other clients on a job (Jacob 2026-12-17): client 1 signs as before; each extra client can also be emailed
   their own signing link (own token, own signed copy). Kept in j.esignX: [{token,to,name,sentAt,url,agree:{name,at},doc:{pdf}}]. */
const esX=(j,email)=>(j.esignX||[]).find(x=>(x.to||'').toLowerCase()===String(email||'').trim().toLowerCase());
function esXHTML(j){const L=(j.clients2||[]).filter(pOK);if(!L.length||S.jobNew||j.status==='cancelled')return '';
  const dt=t=>esc(new Date(t).toLocaleString([],{dateStyle:'medium',timeStyle:'short'}));
  return `<div class="xsign"><div class="muted" style="margin-bottom:4px">Other clients (optional: each signs their own copy)</div>${L.map(c=>{const em=(c.email||'').trim(),x=em&&esX(j,em),nm=esc(c.name||em||'Client');
    if(x&&x.agree)return `<div class="xsrow"><span class="grow"><b>${nm}</b><br><span class="pill ok">Signed</span> <span class="muted">${dt(x.agree.at)}</span></span>${x.doc&&x.doc.pdf?`<a class="btn" style="text-decoration:none" href="${esc(x.doc.pdf)}" target="_blank" rel="noopener">&#128196; PDF</a>`:''}</div>${esDelivHTML(x.doc,x.token,x.to)}`;
    if(!ESIGN.on())return `<div class="xsrow"><span class="grow"><b>${nm}</b><br><span class="muted">Set up Email signing in Office settings to send them a copy.</span></span></div>`;
    if(!/^\S+@\S+\.\S+$/.test(em))return `<div class="xsrow"><span class="grow"><b>${nm}</b><br><span class="muted">Add their email above to send them the agreement.</span></span></div>`;
    return `<div class="xsrow"><span class="grow"><b>${nm}</b><br>${x?`<span class="pill warn">Waiting</span> <span class="muted">sent ${dt(x.sentAt)}${agOld(j,x)?'. <b>Still has the old agreement.</b>':''}</span>`:'<span class="muted">Not sent</span>'}</span><button class="btn" data-a="o-esend2" data-e="${esc(em)}">${x?'Email again':'Also send to sign'}</button></div>`}).join('')}</div>`}
/* Signing script 2026-12-17: the signed copy email or PDF can fail after the client signed. The status says so (mail 'failed',
   mailErr, pdfErr); the job shows it with a Resend button (script action 'resend' makes a missing PDF and emails the copy again). */
const esWhy=m=>/too many times|quota|limit/i.test(m||'')?'Google\'s daily email limit was reached. Try again tomorrow':/invalid email|recipient/i.test(m||'')?'the client\'s email address was refused. Check it, then resend':(m||'unknown reason');
const esDeliv=st=>st.mail==='failed'||st.pdfErr?{mailFail:st.mail==='failed'?esWhy(st.mailErr):'',pdfErr:st.pdf?'':(st.pdfErr||'')}:{};
function esDelivHTML(doc,tok,to){if(!doc||!(doc.mailFail||doc.pdfErr))return '';
  return `<div class="esfail"><span class="pill warn">Needs attention</span> ${doc.mailFail?`The signed copy was <b>not emailed</b>${to?' to '+esc(to):''} (${esc(doc.mailFail)}).`:''}${doc.pdfErr?` The signed PDF was <b>not made</b> (${esc(doc.pdfErr)}).`:''} The signature itself is saved.
    ${ESIGN.on()?`<div class="row" style="margin-top:6px"><button class="btn grow" data-a="o-eresend" data-t="${esc(tok)}">Resend signed copy</button></div>`:''}</div>`}
/* Close emailed signing links (Jacob 2026-12-17): when the client signs in person on the device, or the job is cancelled, voided
   or deleted, the script is told to close the link, so a later tap on the emailed link says "already signed in person" / "cancelled"
   instead of taking a second signature. Kept in a small queue on this device (localStorage escq) until there is signal.
   Emailing the link again opens it. Other clients' own links (esignX) close only on cancel. */
const esOpenToks=(j,all)=>[j.esign&&!(j.agree&&j.agree.at&&j.agree.remote)?j.esign.token:'',...(all?(j.esignX||[]).filter(x=>!x.agree).map(x=>x.token):[])].filter(Boolean);
const ESQC={get(){try{return JSON.parse(localGet('escq')||'[]')}catch(e){return []}},put(L){localSet('escq',JSON.stringify(L))},
  add(toks,why){if(!toks.length)return;this.put([...this.get().filter(x=>!toks.includes(x.token)),...toks.map(token=>({token,why}))]);this.flush()},
  drop(toks){if(toks.length)this.put(this.get().filter(x=>!toks.includes(x.token)))},
  busy:false,async flush(){if(this.busy||!ESIGN.on()||!navigator.onLine)return;const L=this.get();if(!L.length)return;this.busy=true;
    try{for(const x of L){try{await ESIGN.call({action:'close',token:x.token,why:x.why});this.drop([x.token])}catch(e){break}}}finally{this.busy=false}}};
/* What goes to the signing script for a job: the agreement text and the email's words. Sending and the preview both use this. */
function esMsg(j){const ins=insOf(j),c=j.client||{},m=esMail();
  return {client:cNames(j)||c.name||'',code:!!OFF.signCode,address:addrOf(j),date:`${longDay(j.date)} at ${t12(j.start)}`,company:REP.company||REP.inspectorName||'',inspector:ins?ins.name:(REP.inspectorName||''),phone:REP.phone||'',email:REP.email||'',subject:m.subj,body:m.body,
    text:agreeFill(agText(agIdsForJob(j)),{info:{client:cNames(j)||c.name,address:j.address,city:j.city,date:j.date,inspector:ins?ins.name:''}},agJobFee(j)||money(0))}}
/* ---------- "What the client sees" (Jacob 2026-12-22): the email, the signing page and the signed copy ----------
   Runs the same code that makes the real ones (signing.gs letter_/page_/pdfHtml_ and src/sign.html), so the preview matches. Nothing is sent.
   S.agp={job:true} shows the open job; {svc} an inspection type or {ag} one agreement, with a sample client. tab: mail / page / pdf. */
function agpMsg(){const o=S.agp||{};if(o.job&&S.job)return esMsg(S.job);
  const d=new Date(Date.now()+2*864e5),day=ymd(d),sv=OFF.services.find(x=>x.id===o.svc),m=esMail(),insp=REP.inspectorName||(OFF.inspectors[0]||{}).name||'';
  const ids=o.ag?[o.ag]:sv?agIdsForSvc(sv.id):['std'],fee=sv&&+sv.price?money(+sv.price):REP.fee||'$450';
  return {client:'Pat Client',code:!!OFF.signCode,address:'123 Main St, Anytown',date:`${longDay(day)} at 9:00 AM`,company:REP.company||REP.inspectorName||'Your Company',inspector:insp,phone:REP.phone||'',email:REP.email||'',subject:m.subj,body:m.body,
    text:agreeFill(RLS.words(agText(ids),fee,fee),{info:{client:'Pat Client',address:'123 Main St',city:'Anytown',date:day,inspector:insp}},fee)}}
const agpSig=()=>{const c=document.createElement('canvas');c.width=360;c.height=110;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,360,110);x.fillStyle='#0b1d30';x.font='italic 46px "Segoe Script","Brush Script MT",cursive';x.fillText('Pat Client',24,72);return c.toDataURL('image/png')};
/* The page for the frame. It has no access to the app (sandbox) and only reports its height, so the whole page shows without a second scroll bar. */
function agpDoc(M,tab){const g=esGS(),js=x=>JSON.stringify(x).replace(/</g,'\\u003c');
  const size=`<script>(function(){var s=function(){parent.postMessage({agph:Math.ceil(document.body.getBoundingClientRect().height)},'*')};addEventListener('load',s);new ResizeObserver(s).observe(document.body)})()<\/script>`;
  const d={company:M.company,address:M.address,date:M.date,client:M.client,phone:M.phone,text:M.text,to:S.agp.job&&S.job&&((S.job.client||{}).email||'').trim()||'client@example.com'};d.needCode=M.code;d.toMask=g.mask(d.to);
  if(tab==='pdf'){const at=new Date().toISOString();return g.pdf({...d,name:M.client||'Client',sig:agpSig(),sentAt:at,signedAt:at,token:'(made when it is sent)',...SIGP.sample(at,d.to,M.code)}).replace(/^<html>/,'<!doctype html><html>').replace('</style>','body{margin:0;padding:28px;box-sizing:border-box;overflow-wrap:anywhere}</style>').replace('</body>',()=>size+'</body>')}
  if(OFF.signPage&&SIGN_HTML)return SIGN_HTML.replace('<script>',()=>`<script>window.__PREVIEW=${js({...d,ok:true,signed:null,closed:''})}<\/script><script>`).replace('</body>',()=>size+'</body>').replace('</style>','body{display:flow-root}</style>');
  /* the page the Google script serves: its google.script.run answers "signed" here without saving anything */
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{display:flow-root}</style><script>var google={script:{run:{withSuccessHandler:function(f){this.f=f;return this},withFailureHandler:function(){return this},opened:function(){},sendCode:function(){this.f(${js(d.toMask)})},sign:function(){this.f('ok')}}}}<\/script>`+g.page({data:d},'preview')+size}
function vAgPrev(){const o=S.agp=S.agp||{svc:(OFF.services[0]||{}).id},g=esGS(),job=o.job&&S.job,M=agpMsg(),tab=o.tab||'mail',pc=o.w?o.w==='pc':innerWidth>=700;
  const T=[['mail','Email'],['page','Signing page'],['pdf','Signed copy (PDF)']],v=o.ag?'a:'+o.ag:'s:'+(o.svc||'');
  let body='';
  if(!g.letter)body='<div class="card muted">Preview not available here.</div>';
  else if(tab==='mail'){const L=g.letter(M,esPrevUrl()),to=job?((S.job.client||{}).email||'').trim():'';
    body=`<div class="esprev" id="agpmail"><div class="eshd"><b>From:</b> ${esc(M.company)} (the company Gmail)<br><b>To:</b> ${esc(M.client||'Client')}${job?` ${to?'&lt;'+esc(to)+'&gt;':'<b style="color:#b3261e">(no email on this job yet)</b>'}`:''}<br><b>Subject:</b> ${esc(L.subject)}</div>${L.html}</div>`}
  else body=`<iframe id="agpf" title="${tab==='pdf'?'Signed copy':'Signing page'} preview" sandbox="allow-scripts" srcdoc="${esc(agpDoc(M,tab))}"></iframe>`;
  const note={mail:'Tap "Review and sign" in the email to go on to the signing page. '+(can('office')?'<button type="button" class="linkbtn" data-a="agp-words">Change the email\'s words</button>':''),
    page:'Opens from the link in the email. You can try signing it here; nothing is saved or sent.'+(OFF.signPage?'':' On the real page, Google may add its own thin line at the top saying the page was made with Apps Script.'),
    pdf:'Emailed to the client and to the company after they sign. The signature here is a sample. Google makes the real PDF, so page breaks can differ a little.'}[tab];
  return topbar('What the client sees',job?(S.job.address||''):'')+`<main class="agpv">
   <div class="card">${job?`<div><b>This job</b><div class="muted">${esc(agIdsForJob(S.job).map(x=>agById(x).name||'(no name)').join(', '))}</div></div>`
     :`<label class="f">Show it for<select id="agpsel" data-agpsel><optgroup label="An inspection (all of its agreements)">${OFF.services.map(x=>{const n=agIdsForSvc(x.id).length;return `<option value="s:${esc(x.id)}"${v==='s:'+x.id?' selected':''}>${esc(x.name||'(no name)')} (${n} agreement${n===1?'':'s'})</option>`}).join('')}</optgroup><optgroup label="One agreement by itself">${AGS().map(a=>`<option value="a:${esc(a.id)}"${v==='a:'+a.id?' selected':''}>${esc(a.name||'(no name)')}</option>`).join('')}</optgroup></select></label><div class="muted">Uses a made-up client and address.</div>`}
    <div class="seg" role="group" aria-label="What to show">${T.map(([k,l])=>`<button type="button" class="${tab===k?'on':''}" data-a="agp-tab" data-v="${k}" aria-pressed="${tab===k}">${l}</button>`).join('')}</div>
    ${innerWidth>=700?`<div class="seg" role="group" aria-label="Screen size"><button type="button" class="${pc?'':'on'}" data-a="agp-w" data-v="phone" aria-pressed="${!pc}">&#128241; On a phone</button><button type="button" class="${pc?'on':''}" data-a="agp-w" data-v="pc" aria-pressed="${pc}">&#128187; On a computer</button></div>`:''}
    <div class="muted">${note}</div>${ESIGN.on()?'':'<div class="muted">Email signing is not set up yet. This is what clients will get once it is.</div>'}</div>
   <div class="agpbox${pc?' pc':''}">${body}</div></main>`}
addEventListener('message',e=>{const f=document.getElementById('agpf');if(f&&e.source===f.contentWindow&&e.data&&+e.data.agph>0)f.style.height=Math.min(60000,Math.ceil(+e.data.agph)+2)+'px'});
$app.addEventListener('click',async e=>{const l=e.target.closest('#agpmail a[href]');if(l){e.preventDefault();e.stopPropagation();S.agp.tab='page';await rerender();return}
  const b=e.target.closest('[data-a^="agp-"]');if(!b)return;const a=b.dataset.a,v=b.dataset.v;
  if(a==='agp-tab'){S.agp.tab=v;await rerender()}else if(a==='agp-w'){S.agp.w=v;await rerender()}
  else if(a==='agp-words')mgOpen('google','sign');
  else if(a==='agp-open'){S.agp=b.dataset.job?{job:true}:b.dataset.ag?{ag:b.dataset.ag,tab:'page'}:{svc:(OFF.services[0]||{}).id};go('agprev')}});
$app.addEventListener('change',e=>{if(e.target.dataset.agpsel===undefined)return;const v=e.target.value,k=v.slice(2);S.agp={...S.agp,svc:v[0]==='s'?k:'',ag:v[0]==='a'?k:''};rerender()});
const ESIGN={busy:false,last:0,
  on:()=>!!(OFF.signUrl&&OFF.signSecret),
  async call(body){if(!OFF.signUrl)throw new Error('Paste the Web app URL in Office settings first.');if(!OFF.signSecret)throw new Error('Tap Copy setup script first, then deploy it.');
    if(!navigator.onLine)throw new Error('No signal. Try again when you have signal.');let r,j;
    try{r=await fetchT(OFF.signUrl.trim(),{method:'POST',body:JSON.stringify({...body,secret:OFF.signSecret})})}catch(e){throw new Error('Could not reach the signing script. Check the Web app URL, and that access is set to Anyone.')}
    try{j=await r.json()}catch(e){throw new Error('The signing script did not answer. Check it is deployed as a Web app with access for Anyone.')}
    if(j.error)throw new Error(j.error==='wrong key'?'The signing script has an old key. Tap Copy setup script, paste it over the old one, and deploy a new version.':j.error);if(/^(ping|send|status)$/.test(body.action))localSet('sgver',String(j.v||1),true);return j},
  /* The script at script.google.com is a copy: an older one doesn't record the newer proof of signing */
  old(){return this.on()&&+(localGet('sgver')||SGVER)<SGVER},
  pending:async()=>(await DB.all('jobs')).filter(j=>RLS.waits(j).length||(j.status!=='cancelled'&&((j.esign&&!(j.agree&&j.agree.at))||(j.esignX||[]).some(x=>!x.agree)))),
  /* No signal: the agreement waits on this device (localStorage esq) and goes out by itself when signal returns */
  wq(){try{return JSON.parse(localGet('esq')||'{}')}catch(e){return {}}},
  waiting(id){return !!this.wq()[id]},
  hold(j){const q=this.wq();q[j.id]=Date.now();localSet('esq',JSON.stringify(q))},
  drop(id){const q=this.wq();delete q[id];localSet('esq',JSON.stringify(q))},
  async sendOrHold(j){if(!navigator.onLine){this.hold(j);return 'queued'}
    try{await this.send(j);this.drop(j.id);return 'sent'}catch(e){if(!navigator.onLine||/Failed to fetch|NetworkError|Load failed|Could not reach/i.test(e.message)){this.hold(j);return 'queued'}throw e}},
  async flushWait(){if(EMBEDDED||!navigator.onLine||this.flushing)return 0;const q=this.wq(),ids=Object.keys(q);if(!ids.length)return 0;this.flushing=true;let n=0;
    try{for(const id of ids){const j=await DB.get('jobs',id),to=((j&&j.client||{}).email||'').trim();
      if(!j||j.status==='cancelled'||(j.agree&&j.agree.at)||(j.esign&&j.esign.sentAt>q[id])||!/^\S+@\S+\.\S+$/.test(to)){this.drop(id);continue}
      try{await this.send(j);await putO('jobs',j,true);this.drop(id);n++;if(S.job&&S.job.id===id&&!S.jobDirty)S.job=j}catch(e){console.warn('agreement wait',e);if(!navigator.onLine)break}}}finally{this.flushing=false}
    if(n){toast(n===1?'Signal is back: the waiting agreement was emailed':`Signal is back: ${n} waiting agreements were emailed`);if(['job','sched','home'].includes(S.view))rerender()}return n},
  /* Email the agreement to one of the other clients on the job */
  async sendX(j,p){const em=String(p.email||'').trim(),old=esX(j,em);
    const token=old&&old.token||Array.from(crypto.getRandomValues(new Uint8Array(24)),x=>'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x%57]).join('');
    ESQC.drop([token]);
    const r=await this.call({action:'send',token,job:j.id,to:em,...esMsg(j),client:p.name||'',page:esPage()});
    const e={token,to:em,name:p.name||'',ids:agIdsForJob(j),sentAt:Date.now(),url:r.url||''};j.esignX=(j.esignX||[]).filter(x=>x!==old);j.esignX.push(e)},
  async send(j){const c=j.client||{};
    const token=j.esign&&j.esign.token||Array.from(crypto.getRandomValues(new Uint8Array(24)),x=>'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x%57]).join('');
    ESQC.drop([token]);
    const r=await this.call({action:'send',token,job:j.id,to:c.email.trim(),...esMsg(j),page:esPage()});
    j.esign={token,to:c.email.trim(),ids:agIdsForJob(j),sentAt:Date.now(),url:r.url||''};j.calDirty=true},
  /* Returns how many jobs came back signed */
  async poll(force){if(!this.on()||!navigator.onLine||this.busy)return 0;await ESQC.flush();if(!force&&Date.now()-this.last<60000)return 0;
    const list=await this.pending();if(!list.length)return 0;this.busy=true;this.last=Date.now();let n=0;
    try{const r=await this.call({action:'status',tokens:list.flatMap(j=>[...RLS.waits(j).map(x=>x.esign.token),...(j.status==='cancelled'?[]:[j.esign&&!(j.agree&&j.agree.at)?j.esign.token:'',...(j.esignX||[]).filter(x=>!x.agree).map(x=>x.token)])]).filter(Boolean)});
      for(const j0 of list){n+=await RLS.got(j0,r.status);if(j0.status==='cancelled')continue;for(const x0 of (j0.esignX||[]).filter(x=>!x.agree)){const st=r.status&&r.status[x0.token];if(!st||!st.at||st.mail==='pending')continue;const j=await DB.get('jobs',j0.id),x=j&&(j.esignX||[]).find(y=>y.token===x0.token);if(!x||x.agree)continue;
          x.agree={name:st.name,at:Date.parse(st.at)||Date.now()};x.doc={pdf:st.pdf||'',...esDeliv(st)};j.calDirty=true;await putO('jobs',j,true);n++;if(S.job&&S.job.id===j.id)S.job.esignX=j.esignX;toast(`${st.name} signed the agreement for ${j.address||'the inspection'}`)}
        if(!j0.esign||(j0.agree&&j0.agree.at))continue;
        await SIGP.opened(j0,r.status&&r.status[j0.esign.token]);
        const st=r.status&&r.status[j0.esign.token];if(!st||!st.at||st.mail==='pending')continue;const j=await DB.get('jobs',j0.id);if(!j||(j.agree&&j.agree.at))continue;
        j.agree={name:st.name,at:Date.parse(st.at)||Date.now(),remote:true};j.agreeDoc={text:st.text,sig:st.sig,pdf:st.pdf||'',...(st.proof?{proof:st.proof}:{}),...esDeliv(st)};j.calDirty=true;await putO('jobs',j,true);n++;
        if(S.job&&S.job.id===j.id){S.job.agree=j.agree;S.job.agreeDoc=j.agreeDoc}
        await linkAgree(j);toast(`${st.name} signed the agreement for ${j.address||'the inspection'}`)}}
    finally{this.busy=false}
    return n}
};
/* ---------- Website inspection requests (Jacob 2026-12-11) ----------
   The company website's "Request an inspection" form posts to a Google Apps Script web app (src/requests.gs) that the
   company account deploys once; it saves each request as a row in a Google Sheet. The app reads new requests from that
   script with a secret key (OFF.webReq.key, never in the public code), lists them in an inbox, and books or quotes them in
   one tap. Booking marks the row booked. Works with no Google sign-in in the app. Off until "Enable" is on in Office settings. */
const REQ_GS=/*REQ_GS*/'';
const WREQ={busy:false,last:0,err:'',
  cfg:()=>OFF.webReq||{},on(){return !!this.cfg().on},url(){return (this.cfg().url||'').trim()},ready(){return this.on()&&!!this.url()&&!!this.cfg().key},
  cache(){try{return JSON.parse(localGet('wreq')||'')||{rows:[]}}catch(e){return {rows:[]}}},
  rows(){return this.cache().rows||[]},fresh(){return this.on()?this.rows().filter(r=>r.status==='new'):[]},
  async api(params){const u=new URL(this.url());u.searchParams.set('key',this.cfg().key);for(const [k,v] of Object.entries(params))u.searchParams.set(k,v);let r,j;
    try{r=await fetchT(u.toString(),{redirect:'follow'})}catch(e){throw new Error('Could not reach the request script. Check the Web app URL, and that access is set to Anyone.')}
    try{j=await r.json()}catch(e){throw new Error('The request script did not answer. Check it is deployed as a Web app with access for Anyone.')}
    if(j.error)throw new Error(j.error==='wrong key'?'The request script has a different key. Tap Copy setup script, paste it over the old one, and deploy a new version.':j.error);return j},
  q(){try{return JSON.parse(localGet('wreqq')||'[]')}catch(e){return []}},
  async flush(){let q=this.q();while(q.length){await this.api({action:'mark',...q[0]});q=this.q().slice(1);localSet('wreqq',JSON.stringify(q))}},
  /* Returns true when the list changed */
  async poll(force){if(!this.ready()||EMBEDDED||!navigator.onLine||this.busy)return false;if(!force&&Date.now()-this.last<120000)return false;
    this.busy=true;this.last=Date.now();const before=JSON.stringify(this.rows());
    try{await this.flush();const j=await this.api({action:'list'});const pend=new Map(this.q().map(x=>[x.id,x]));
      const rows=(j.rows||[]).map(r=>pend.has(r.id)?{...r,status:pend.get(r.id).status,job:pend.get(r.id).job}:r).sort((a,b)=>String(b.received).localeCompare(String(a.received)));
      localSet('wreq',JSON.stringify({at:Date.now(),rows,blocked:j.blocked||0,overlimit:j.overlimit||0,dupes:j.dupes||0,limit:j.limit||0}));this.err='';await WEB.after(j)}
    catch(e){this.err=e.message||String(e)}finally{this.busy=false}
    return JSON.stringify(this.rows())!==before},
  async mark(id,status,job=''){const c=this.cache();const r=(c.rows||[]).find(x=>x.id===id);if(r){r.status=status;r.job=job;r.handled=new Date().toISOString();localSet('wreq',JSON.stringify(c))}
    const q=this.q().filter(x=>x.id!==id);q.push({id,status,job});localSet('wreqq',JSON.stringify(q));
    if(navigator.onLine&&this.ready())try{await this.flush()}catch(e){this.err=e.message}}
};
/* Check for new requests every minute while the app is open */
setTimeout(function wrTick(){if(!document.hidden)WREQ.poll().then(ch=>{if(ch&&['home','sched','wreq'].includes(S.view)&&!document.querySelector('.overlay')&&!(document.activeElement&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)))rerender()});setTimeout(wrTick,60000)},4000);
const wrWhen=r=>{const tl={morning:'morning',afternoon:'afternoon',evening:'evening'}[String(r.time||'').toLowerCase()]||r.time||'';return [r.date&&/^\d{4}-\d\d-\d\d$/.test(r.date)?longDay(r.date):r.date,tl].filter(Boolean).join(', ')||'Any day'};
const wrAgo=t=>{const m=Math.round((Date.now()-Date.parse(t))/6e4);return isNaN(m)?'':m<60?`${Math.max(1,m)} min ago`:m<1440?`${Math.round(m/60)} hr ago`:`${Math.round(m/1440)} day${Math.round(m/1440)===1?'':'s'} ago`};
/* Fill a new job or quote from a request */
function wrFill(x,r){x.client={...(x.client||{}),name:r.name||'',phone:r.phone||'',email:r.email||''};x.address=r.address||'';{const p=CSZ.parse(r.city);x.city=CSZ.norm(CSZ.join({...p,zip:r.zip||p.zip}))};
  if(r.agent||r.agent_phone)x.realtor={...(x.realtor||{}),name:r.agent||'',phone:r.agent_phone||''};
  const want=String(r.services||'').split(/[,;\n]/).map(s=>s.trim().toLowerCase()).filter(Boolean),svc=OFF.services.filter(s=>want.includes((s.name||'').trim().toLowerCase()));
  if(svc.length)x.services=svc.map(s=>({...s}));
  if(/^\d{4}-\d\d-\d\d$/.test(r.date||'')&&r.date>=today())x.date=r.date;
  const t=String(r.time||'').toLowerCase();if(/^\d\d:\d\d$/.test(t))x.start=t;else if(t==='morning')x.start='09:00';else if(t==='afternoon')x.start='13:00';else if(t==='evening')x.start='16:00';
  x.notes=[x.notes,'Website request'+(r.role?' from the '+String(r.role).toLowerCase():'')+(r.notes?': '+r.notes:'')].filter(Boolean).join('\n');x.fromReq=r.id;if(LSRC.on()){const s=LSRC.find(r.source);if(s)x.src=s}return x}
const wrCard=r=>{const st=r.status;return `<div class="card wrcard"><div class="row" style="align-items:baseline"><b class="grow" style="font-size:17px">${esc(r.name||'(no name)')}</b><span class="muted">${esc(wrAgo(r.received))}</span></div>
   <div><b>${esc(r.address||'')}</b>${r.city||r.zip?`, ${esc([r.city,r.zip].filter(Boolean).join(' '))}`:''}</div>
   <div class="muted">Wants: ${esc(wrWhen(r))}${r.services?` · ${esc(r.services)}`:''}${r.role?` · ${esc(r.role)}`:''}${r.source?` · Found you: ${esc(r.source)}`:''}</div>
   ${r.agent||r.agent_phone?`<div class="muted">Agent: ${esc([r.agent,r.agent_phone].filter(Boolean).join(', '))}</div>`:''}${r.notes?`<div style="white-space:pre-wrap">“${esc(r.notes)}”</div>`:''}
   <div class="row" style="flex-wrap:wrap;gap:6px">${r.phone?`<a class="btn" href="tel:${esc(r.phone)}">&#128222; ${esc(r.phone)}</a>`:''}${r.email?`<a class="btn" href="mailto:${esc(r.email)}">&#9993; Email</a>`:''}</div>
   ${st==='new'?`<div class="row" style="flex-wrap:wrap;gap:6px"><button class="btn primary grow" data-a="o-wrbook" data-id="${esc(r.id)}">Book inspection</button><button class="btn grow" data-a="o-wrquote" data-id="${esc(r.id)}">Make a quote</button><button class="btn" data-a="o-wrclose" data-id="${esc(r.id)}">Close</button></div>`
     :`<div class="row" style="align-items:center"><span class="pill ${st==='booked'?'ok':st==='quoted'?'':'warn'} grow" style="flex:none">${st==='booked'?'Booked':st==='quoted'?'Quoted':st==='held'?'On hold, call to confirm':'Closed'}${r.handled?' '+esc(fmtDate(String(r.handled).slice(0,10))):''}</span><span class="grow"></span>${(st==='booked'||st==='held')&&r.job?`<button class="btn" data-a="o-job" data-id="${esc(r.job)}">Open job</button>`:''}${st==='held'?'':`<button class="btn" data-a="o-wropen" data-id="${esc(r.id)}">Reopen</button>`}</div>`}</div>`};
async function vWReq(){const all=WREQ.rows(),nw=all.filter(r=>r.status==='new'),old=all.filter(r=>r.status!=='new'),c=WREQ.cache();
  return oTop('Website requests')+`<main>
   ${!WREQ.on()?`<div class="card"><b>Website requests are off.</b><div class="muted">Turn them on in More &gt; Google and automations.</div><button class="btn" data-a="o-offset" data-st="st-wreq">Turn on</button></div>`:!WREQ.ready()?`<div class="card"><b>Almost set up.</b><div class="muted">Finish the setup in Office settings: deploy the script and paste its Web app URL.</div><button class="btn" data-a="o-offset">Office settings</button></div>`:''}
   <div class="row" style="align-items:center"><span class="muted grow">${WREQ.busy?'Checking…':c.at?`Checked ${esc(wrAgo(new Date(c.at).toISOString()))}`:'Not checked yet'}${WREQ.q().length?` · ${WREQ.q().length} change${WREQ.q().length===1?'':'s'} waiting for signal`:''}</span><button class="btn" data-a="o-wrcheck">&#10227; Check now</button></div>
   ${WREQ.err?`<div class="anwarn">${esc(WREQ.err)}</div>`:''}
   ${c.overlimit?`<div class="banner"><b>Daily limit reached.</b> ${c.overlimit} more request${c.overlimit===1?' was':'s were'} not saved today (limit ${c.limit} a day). If these are real customers, raise DAILY_LIMIT in the request script.</div>`:''}
   ${c.blocked||c.dupes?`<div class="muted">Spam guard today: ${c.blocked||0} blocked as spam${c.dupes?`, ${c.dupes} duplicate${c.dupes===1?'':'s'} skipped`:''}.</div>`:''}
   <h2>New (${nw.length})</h2>${nw.map(wrCard).join('')||'<div class="empty">No new requests.</div>'}
   ${old.length?`<details data-det="wrold" ${OPEN.has('wrold')?'open':''}><summary style="font-weight:700;cursor:pointer;margin:12px 0 6px">Handled in the last 60 days (${old.length})</summary>${old.map(wrCard).join('')}</details>`:''}
  </main>`}
async function wrHome(){if(!WREQ.on())return '';const nw=WREQ.fresh();if(!nw.length)return '';
  return `<section class="hgrp"><h2>Website requests (${nw.length} new)</h2><div class="list">${nw.slice(0,3).map(r=>`<button class="li" data-a="o-wreq"><span class="grow"><b>${esc(r.name||'(no name)')}</b> <span class="muted">· ${esc(wrAgo(r.received))}</span><br><span class="muted">${esc(r.address||'')} · ${esc(wrWhen(r))}</span></span><span class="pill warn">New</span></button>`).join('')}</div>${nw.length>3?`<button class="btn block" data-a="o-wreq">See all ${nw.length}</button>`:''}</section>`}
/* The form for the company website. It posts to the script and shows a thank-you without leaving the page. */
function wrFormHTML(){const u=WREQ.url()||'PASTE-YOUR-WEB-APP-URL-HERE',co=REP.company||'us',svcs=OFF.services.filter(s=>(s.name||'').trim());
  return `<!-- Field Inspector: Request an inspection form. Paste this where the form should appear on your website. -->
<form id="fi-req" action="${u}" method="post" target="_blank" style="max-width:520px;font-family:inherit;display:grid;gap:10px">
  <style>#fi-req label{display:grid;gap:4px;font-weight:600}#fi-req input,#fi-req select,#fi-req textarea{font:inherit;padding:10px;border:1px solid #bbb;border-radius:8px;font-weight:400}
  #fi-req .two{display:grid;grid-template-columns:1fr 1fr;gap:10px}#fi-req button{font:inherit;font-weight:700;padding:12px;border:0;border-radius:8px;background:#1f5fa8;color:#fff;cursor:pointer}
  #fi-req .svc{display:flex;flex-wrap:wrap;gap:6px 16px;font-weight:400}#fi-req .svc label{display:flex;gap:6px;align-items:center;font-weight:400}</style>
  <div class="two"><label>First name *<input name="first" required autocomplete="given-name"></label><label>Last name *<input name="last" required autocomplete="family-name"></label></div><input type="hidden" name="name">
  <div class="two"><label>Phone *<input name="phone" type="tel" required autocomplete="tel"></label><label>Email<input name="email" type="email" autocomplete="email"></label></div>
  <label>Property address *<input name="address" required autocomplete="street-address"></label>
  <div class="two"><label>City<input name="city" autocomplete="address-level2"></label><label>ZIP<input name="zip" inputmode="numeric" autocomplete="postal-code"></label></div>
  <div class="two"><label>Preferred date<input name="date" type="date"></label><label>Time of day<select name="time"><option value="">Any time</option><option>Morning</option><option>Afternoon</option></select></label></div>
${svcs.length?`  <fieldset style="border:0;padding:0;margin:0"><legend style="font-weight:600;margin-bottom:4px">Services</legend><div class="svc">${svcs.map(s=>`<label><input type="checkbox" class="fi-svc" value="${esc(s.name)}"> ${esc(s.name)}</label>`).join('')}</div></fieldset>
  <input type="hidden" name="services">
`:''}  <label>I am the<select name="role"><option>Buyer</option><option>Seller</option><option>Agent</option><option>Homeowner</option></select></label>
  <div class="two"><label>Agent first name<input name="agent_first"></label><label>Agent last name<input name="agent_last"></label></div><input type="hidden" name="agent">
  <label>Agent phone<input name="agent_phone" type="tel"></label>
${LSRC.form()}  <label>Anything we should know?<textarea name="notes" rows="3"></textarea></label>
  <input name="website" tabindex="-1" autocomplete="off" style="position:absolute;left:-5000px" aria-hidden="true"><input type="hidden" name="t">
  <button type="submit">Request inspection</button>
  <p id="fi-req-msg" role="status" style="margin:0"></p>
</form>
<scr${''}ipt>
(function(){var f=document.getElementById('fi-req');f.querySelector('[name=t]').value=Date.now();f.addEventListener('submit',function(e){e.preventDefault();
  f.elements['name'].value=(f.elements['first'].value.trim()+' '+f.elements['last'].value.trim()).trim();
  f.elements['agent'].value=(f.elements['agent_first'].value.trim()+' '+f.elements['agent_last'].value.trim()).trim();
  var s=f.querySelector('[name=services]');if(s)s.value=[].map.call(f.querySelectorAll('.fi-svc:checked'),function(x){return x.value}).join(', ');
  var b=f.querySelector('button');b.disabled=true;b.textContent='Sending…';
  fetch(f.action,{method:'POST',mode:'no-cors',body:new URLSearchParams(new FormData(f))}).then(function(){
    f.innerHTML='<p style="font-size:18px">Thank you. ${esc(co).replace(/'/g,'&#39;')} got your request and will contact you soon to confirm a time.</p>';
  }).catch(function(){b.disabled=false;b.textContent='Request inspection';document.getElementById('fi-req-msg').textContent='Could not send. Please call us instead.'});});})();
<\/script>`}
const wrKey=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),x=>'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x%57]).join('');
async function wrCopy(text,file,msg){try{await navigator.clipboard.writeText(text);toast(msg)}catch(err){await saveBlob(file,new Blob([text],{type:'text/plain'}),'text/plain');toast('Saved as a file instead. Open it and copy everything.')}}
/* ---------- Automations (Jacob 2026-12-11): agreement reminders, invoice emails, Google review requests ----------
   2026-12-24: booking confirmation, inspection reminder with the fee, agent reminder, new time, cancelled, payment reminder, one-year check-in; preview.
   A Google Apps Script in the company account (src/automations.gs, deployed once) runs every 30 minutes and sends
   the emails from the company Gmail, even when the app is closed. The app sends it the jobs it needs (client, times,
   invoice lines, signing link) and these settings. No payment system: the invoice email carries the "How to pay" text.
   Off until Office settings > Automations is turned on; each automation has its own switch; practice mode logs only. */
const AUTO_GS=/*AUTO_GS*/'';
/* Same number as VERSION in automations.gs */
const AUVER=2;
const AUTO0={on:false,url:'',key:'',practice:true,
  confirm:{on:false,subj:'Your inspection is booked: {address}',
    body:'Hi {first},\n\nThank you for choosing {company}. Your inspection is booked:\n\n{address}\n{when}\nInspector: {inspector}\n\n{fee}\n\n{pay}\n\nIf anything here is wrong or you need a different time, reply to this email or call {phone}.\n\nThank you,\n{company}\n{phone}'},
  contract:{on:false,onBook:false,hours:48,subj:'Reminder: please sign your inspection agreement for {address}',
    body:'Hi {first},\n\nJust a reminder that your inspection at {address} is {when}. We still need the signed inspection agreement before then. It takes about a minute on your phone:\n{link}\n\nIf you have any questions, reply to this email or call {phone}.\n\nThank you,\n{company}\n{phone}'},
  remind:{on:false,hours:24,subj:'Reminder: your inspection is {when}',
    body:'Hi {first},\n\nThis is a reminder of your upcoming inspection:\n\n{address}\n{when}\nInspector: {inspector}\n\n{fee}\n\n{pay}\n\nPlease make sure the water, gas and electric are on, and that we can get to the attic, crawl space, electrical panel and water heater.\n\nNeed to change something? Reply to this email or call {phone}.\n\nSee you soon,\n{company}\n{phone}'},
  agent:{on:false,hours:24,subj:'Inspection reminder: {address}, {when}',
    body:'Hi {first},\n\nA reminder that we are inspecting {address} for {client}:\n\n{when}\nInspector: {inspector}\n\nPlease make sure we have access, the utilities are on, and the attic, crawl space and electrical panel can be reached.\n\nIf anything has changed, reply to this email or call {phone}.\n\nThank you,\n{company}\n{phone}'},
  moved:{on:false,agent:false,subj:'New time for the inspection at {address}',
    body:'Hi {first},\n\nThe inspection at {address} has a new time:\n\n{when}\nInspector: {inspector}\n\nIf this time does not work, reply to this email or call {phone}.\n\nThank you,\n{company}\n{phone}'},
  cancel:{on:false,agent:false,subj:'Cancelled: inspection at {address}',
    body:'Hi {first},\n\nThe inspection at {address} on {when} has been cancelled.\n\nIf this is a mistake, or you would like a new time, reply to this email or call {phone}.\n\nThank you,\n{company}\n{phone}'},
  invoice:{on:false,hours:2,unpaidOnly:false,pay:'',subj:'Invoice {invoice}: inspection at {address}',
    body:'Hi {first},\n\nThank you for choosing {company} for your inspection at {address}. Here is your invoice:\n\n{lines}\n\n{pay}\n\nQuestions? Reply to this email or call {phone}.\n{company}'},
  overdue:{on:false,days:7,every:7,times:3,subj:'Payment reminder: invoice {invoice}, {address}',
    body:'Hi {first},\n\nA friendly reminder that {due} is still owed for the inspection at {address}.\n\n{lines}\n\n{pay}\n\nIf you already sent it, thank you, and please ignore this email. Questions? Reply here or call {phone}.\n\nThank you,\n{company}\n{phone}'},
  review:{on:false,days:2,url:'',subj:'How did your inspection go, {first}?',
    body:'Hi {first},\n\nThank you for trusting {company} with your inspection at {address}. How did it go?\n\nIf you have any questions about the report, or there is anything we could have done better, just reply to this email.\n\nIf you have a minute, an honest Google review helps other home buyers find us:\n{link}\n\nThank you!\n{company}\n{phone}'},
  yearly:{on:false,months:11,subj:'Almost a year since your inspection at {address}',
    body:'Hi {first},\n\nIt has been almost a year since we inspected {address}. We hope the home is treating you well.\n\nIf the home was new, many builder warranties end after one year. An inspection before then can find items the builder still has to fix. For any home, a yearly check of the roof, drainage, furnace and water heater helps catch small problems early.\n\nTo book a visit, reply to this email or call {phone}.\n\nThank you,\n{company}\n{phone}\n\nDon\'t want emails like this? Reply "no thanks" and we won\'t send another.'}};
const AUKEYS=Object.keys(AUTO0).filter(k=>AUTO0[k]&&typeof AUTO0[k]==='object'),AUNEW=AUKEYS.filter(k=>!['contract','invoice','review'].includes(k));
/* A subject or message left empty goes back to the original text, so an empty email can't go out */
const autoCfg=()=>{const a=OFF.auto||{},c={...AUTO0,...a};for(const k of AUKEYS){const x=c[k]={...AUTO0[k],...(a[k]||{})};for(const f of ['subj','body'])if(!String(x[f]||'').trim())x[f]=AUTO0[k][f]}return c};
var AUTO={busy:false,err:'',log:null,logAt:0,cfgT:null,flT:null,
  on(){return !!autoCfg().on},linked(){const c=autoCfg();return !!(c.url||'').trim()&&!!c.key},ready(){return this.on()&&this.linked()},
  /* The script at script.google.com is a copy: an older one doesn't know the newer automations */
  old(){return this.linked()&&+(localGet('auver')||AUVER)<AUVER},
  async call(body){const c=autoCfg();if(!(c.url||'').trim())throw new Error('Paste the automation Web app URL first.');if(!navigator.onLine)throw new Error('No signal. Try again when you have signal.');let r,j;
    try{r=await fetchT(c.url.trim(),{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({...body,key:c.key})})}catch(e){throw new Error('Could not reach the automation script. Check the Web app URL, and that access is set to Anyone.')}
    try{j=await r.json()}catch(e){throw new Error('The automation script did not answer. Check it is deployed as a Web app with access for Anyone.')}
    if(j.error)throw new Error(j.error==='wrong key'?'The automation script has a different key. Tap Copy setup script, paste it over the old one, and deploy a new version.':j.error);return j},
  /* What the script needs to know about one job (the client's invoice only; separate invoices are not emailed) */
  pay(j){const st=jobStart(j),c=j.client||{};return {id:j.id,status:j.status==='cancelled'||!isJob(j)||j.visit?'cancelled':'booked',hold:!!j.hold,startMs:st.getTime(),endMs:st.getTime()+(+j.dur||180)*6e4,
    when:`${longDay(j.date)} at ${t12(j.start)}`,name:c.name||'',email:(c.email||'').trim(),address:addrOf(j),invoice:rcptNo(j),
    lines:billLines(j,'main').map(l=>[l.n,l.v]),total:billTotal(j,'main'),paid:billPaid(j,'main'),due:billDue(j,'main'),
    esignToken:(j.esign||{}).token||'',esignUrl:(j.esign||{}).url||'',signed:!!(j.agree&&j.agree.at),noReview:!!j.noReview,
    noAuto:!!j.noAuto,cx:j.status==='cancelled'&&isJob(j)&&!j.visit&&!j.hold,createdMs:+j.createdAt||0,inspector:jIns(j).map(x=>(inspById(x)||{}).name||'').filter(Boolean).join(' and '),
    agentName:(j.realtor||{}).name||'',agentEmail:((j.realtor||{}).email||'').trim()}},
  q(){try{return JSON.parse(localGet('autoq')||'{}')}catch(e){return {}}},
  touch(id,gone){if(!this.on())return;const q=this.q();q[id]=gone?'del':'up';localSet('autoq',JSON.stringify(q));clearTimeout(this.flT);this.flT=setTimeout(()=>this.flush().catch(()=>{}),3000)},
  async flush(){if(!this.ready()||EMBEDDED||!navigator.onLine||this.busy)return;const q=this.q(),ids=Object.keys(q);if(!ids.length)return;this.busy=true;
    try{const jobs=[],remove=[];for(const id of ids.slice(0,100)){const j=q[id]==='del'?null:await DB.get('jobs',id);if(j&&isJob(j))jobs.push(q[id]==='base'?{...this.pay(j),base:true}:this.pay(j));else remove.push(id)}
      await this.call({action:'jobs',jobs,remove});const q2=this.q();for(const id of ids.slice(0,100))if(q2[id]===q[id])delete q2[id];localSet('autoq',JSON.stringify(q2));this.err=''}
    catch(e){this.err=e.message}finally{this.busy=false}},
  /* Queue every job from 30 days ago on (first setup, or the "Send jobs now" button) */
  /* base: automations were just turned back on, so moves and bookings made meanwhile don't send late emails */
  async all(base){const from=ymd(new Date(Date.now()-30*864e5)),q=this.q();for(const j of await DB.all('jobs'))if(isJob(j)&&j.date>=from)q[j.id]=base?'base':'up';localSet('autoq',JSON.stringify(q));await this.flush()},
  /* Also when switched off, or the script would keep sending. No signal: autoTick tries again. */
  cfgSoon(){if(!this.linked()||EMBEDDED)return;localSet('aucfg','1');clearTimeout(this.cfgT);this.cfgT=setTimeout(()=>this.sendCfg().catch(e=>{this.err=e.message}),1500)},
  async sendCfg(){const c=autoCfg(),config={on:c.on,practice:c.practice!==false,pay:c.invoice.pay||''};for(const k of AUKEYS)config[k]=c[k];
    localSet('aucfg','');try{const r=await this.call({action:'config',config:{...config,company:REP.company||REP.inspectorName||'',phone:REP.phone||'',email:REP.email||'',signUrl:(OFF.signUrl||'').trim(),signSecret:OFF.signSecret||''}});
      localSet('auver',String(r.v||1))}catch(e){localSet('aucfg','1');throw e}}
};
setTimeout(function autoTick(){if(!document.hidden&&!EMBEDDED&&navigator.onLine&&localGet('aucfg')==='1'&&AUTO.linked())AUTO.sendCfg().catch(e=>{AUTO.err=e.message});if(!document.hidden&&AUTO.ready())AUTO.flush().catch(()=>{});setTimeout(autoTick,90000)},8000);
const auBox=(k,title,x,when,inner='')=>`<div class="tplsec aubox${x.on?' on':''}" id="au-${k}"><label class="auhd"><input type="checkbox" data-auck="${k}.on" ${x.on?'checked':''}><span><b>${title}</b><span class="muted">${when}</span></span></label>${x.on?`${inner}${auText(k,x)}`:''}</div>`;
const auNum=(k,v,w='70px')=>`<input type="number" inputmode="numeric" min="0" data-off="auto.${k}" data-num value="${esc(v)}" style="width:${w};display:inline-block;padding:6px" aria-label="${esc(k)}">`;
const AUFILL={contract:'{link}',review:'{link}',invoice:'{invoice} {lines} {total} {paid} {due} {pay}',overdue:'{invoice} {lines} {total} {paid} {due} {pay}',confirm:'{inspector} {fee} {pay}',remind:'{inspector} {fee} {total} {due} {pay}',agent:'{inspector}',moved:'{inspector}',cancel:'{inspector}',yearly:''};
const auText=(k,x)=>`<div class="row" style="flex-wrap:wrap;margin-top:6px"><button type="button" class="btn" data-a="au-prev" data-k="${k}">&#128065; Preview the email</button></div>
   <details data-det="au-${k}" ${OPEN.has('au-'+k)?'open':''}><summary style="cursor:pointer;font-weight:600;padding:10px 0">Change the email text</summary>
   <label class="f">Subject<input type="text" data-off="auto.${k}.subj" value="${esc(x.subj)}"></label><label class="f">Message<textarea data-off="auto.${k}.body" rows="10">${esc(x.body)}</textarea></label>
   <div class="muted">Fill-ins: {first} {client} {address} {when} {company} {phone} ${AUFILL[k]}</div><button class="btn" data-a="o-aureset" data-k="${k}">Back to the original text</button></details>`;
const auTick=(k,on,l)=>`<label class="autick"><input type="checkbox" data-auck="${k}" ${on?'checked':''}><span>${l}</span></label>`;
const auRow=h=>`<div class="row" style="align-items:center;gap:6px;flex-wrap:wrap;margin:6px 0">${h}</div>`;
/* Preview: runs the same fill_() and html_() from automations.gs that send the email */
const auGS=(()=>{let g=null;return()=>{if(!g)try{g=new Function(AUTO_GS+';return {fill:fill_,html:html_}')()}catch(e){g={}}return g}})();
function auMail(k,J){const g=auGS(),c=autoCfg(),x=c[k];if(!g.fill)return null;
  const cc={company:REP.company||REP.inspectorName||'Your Company',phone:REP.phone||'',email:REP.email||'',pay:c.invoice.pay||''},ag=k==='agent',j=ag?{...J,isAgent:true,clientName:J.name,name:J.agentName,email:J.agentEmail}:{...J};
  const link=k==='contract'?(J.esignUrl||esPrevUrl()):k==='review'?(x.url||'https://g.page/r/your-link/review'):'';j._btn=k==='contract'?'Review and sign':'Leave a Google review';
  return {to:j.name||(ag?'(no agent on this job)':'(no client name)'),email:j.email||'',subj:g.fill(x.subj,j,cc,link),html:g.html(g.fill(x.body,j,cc,link),link,j),from:cc.company}}
const auSample=()=>{const d=new Date(Date.now()+864e5);return {id:'x',name:'Pat Client',email:'pat@example.com',address:'123 Main St, Anytown',when:longDay(ymd(d))+' at 9:00 AM',invoice:'1001',lines:[['Home inspection',400],['Termite inspection',75]],total:475,paid:0,due:475,inspector:((OFF.inspectors||[])[0]||{}).name||REP.inspectorName||'',agentName:'Alex Agent',agentEmail:'alex@example.com'}};
const AUNAME={confirm:'Booking confirmation',contract:'Agreement reminder',remind:'Inspection reminder',agent:'Agent reminder',moved:'New time',cancel:'Cancelled',invoice:'Invoice',overdue:'Payment reminder',review:'How did it go',yearly:'One-year check-in'};
async function auPrevDlg(k){const after=['invoice','overdue','review','yearly'].includes(k),t=today(),L=(await DB.all('jobs')).filter(j=>isJob(j)&&!j.visit&&!j.hold&&(k==='cancel'||j.status!=='cancelled')&&((j.client||{}).name||(j.client||{}).email)&&(after?j.date<=t:j.date>=t))
    .sort((a,b)=>(a.date+a.start<b.date+b.start?-1:1)*(after?-1:1)).slice(0,20);
  const o=document.createElement('div');o.className='overlay';let at='';
  const draw=()=>{const J=at?AUTO.pay(L.find(j=>j.id===at)):auSample(),m=auMail(k,J);
    o.innerHTML=`<div class="dialog" role="dialog" aria-modal="true" aria-label="Email preview" id="auprev"><b>${esc(AUNAME[k])}: what they get</b>
     <label class="f">Show it for<select data-aupj><option value="">A sample client</option>${L.map(j=>`<option value="${esc(j.id)}" ${j.id===at?'selected':''}>${esc(shortDay(j.date)+' · '+((j.client||{}).name||'')+' · '+(j.address||''))}</option>`).join('')}</select></label>
     ${m?`<div class="esprev"><div class="eshd"><b>From:</b> ${esc(m.from)} (the company Gmail)<br><b>To:</b> ${esc(m.to)}${m.email?` &lt;${esc(m.email)}&gt;`:' <b style="color:#b3261e">(no email: nothing is sent)</b>'}<br><b>Subject:</b> ${esc(m.subj)}</div>${m.html}</div>`:'<div class="muted">Preview not available here.</div>'}
     <div class="muted">Nothing is sent from here.</div><button type="button" class="btn primary block" data-x>Close</button></div>`};
  draw();document.body.appendChild(o);
  o.addEventListener('change',e=>{if(e.target.dataset.aupj!==undefined){at=e.target.value;draw()}});
  o.addEventListener('click',e=>{if(e.target===o||e.target.closest('[data-x]')){o.remove();return}if(e.target.closest('.esprev a'))e.preventDefault()})}
$app.addEventListener('click',e=>{const b=e.target.closest('[data-a="au-prev"]');if(b)auPrevDlg(b.dataset.k)});
function autoCard(o){const c=autoCfg(),nOn=AUKEYS.filter(k=>c[k].on).length;
  return `<div class="card" id="aucard"><b>Automations</b>
   <label style="display:flex;gap:10px;align-items:center;margin:6px 0;font-weight:600"><input type="checkbox" data-auck="on" ${c.on?'checked':''} style="width:auto;flex:none"><span>Enable automations (emails that go out on their own)</span></label>
   ${!c.on?'<div class="muted">Off. Turn it on to pick which emails go out: booking confirmation, inspection reminder with the fee, agreement reminder, agent reminder, new time, cancelled, invoice, payment reminder, Google review request and a one-year check-in. They come from the company Gmail, even when the app is closed. No server or payment system is needed: a free Google script in the company account does it.</div></div>':`
   <div class="muted">A Google script in the company account checks every 30 minutes and sends these from the company Gmail. Each one has its own switch. Payments stay separate: emails only say what is owed and how to pay.</div>
   <label style="display:flex;gap:10px;align-items:center;margin:8px 0;font-weight:600" class="aupractice"><input type="checkbox" data-auck="practice" ${c.practice!==false?'checked':''} style="width:auto;flex:none"><span>Practice mode: nothing is emailed; each email is only written to the Sent log</span></label>
   ${AUTO.old()&&AUNEW.some(k=>c[k].on)?'<div class="anwarn">Your Google script is an older copy and does not know the newer emails yet. Tap <b>Copy setup script</b> below, paste it over the old one at script.google.com, then Deploy, Manage deployments, the pencil, <b>New version</b>, Deploy. Then tap <b>Test</b>.</div>':''}
   <div class="muted" style="margin-top:8px"><b>${nOn} of ${AUKEYS.length} on</b></div>
   ${['confirm','remind','invoice','overdue'].some(k=>c[k].on)?`<label class="f">How to pay (goes in the emails below when money is owed)<textarea data-off="auto.invoice.pay" rows="2" placeholder="e.g. Pay by check to Company Name, or by card at the inspection.">${esc(c.invoice.pay||'')}</textarea></label>`:''}
   <h3 class="auh">Before the inspection</h3>
   ${auBox('confirm','Booking confirmation',c.confirm,'Soon after a job is booked: day, time, inspector and fee')}
   ${auBox('contract','Agreement',c.contract,'A reminder to clients who have not signed',`
    ${auTick('contract.onBook',c.contract.onBook,'Email the agreement to sign as soon as a job is booked')}
    ${auRow(`<span>Remind clients who haven't signed</span>${auNum('contract.hours',c.contract.hours)}<span>hours before the inspection</span>`)}
    ${OFF.signUrl?'':'<div class="anwarn">Needs Email signing (above) set up first: the reminder links to the signing page.</div>'}`)}
   ${auBox('remind','Inspection reminder with the fee',c.remind,'Day, time, inspector, the fee from the job\'s invoice and how to pay',auRow(`<span>Send it</span>${auNum('remind.hours',c.remind.hours)}<span>hours before the inspection</span>`))}
   ${auBox('agent','Reminder to the real estate agent',c.agent,'Asks for access and utilities on. Never shows the fee',auRow(`<span>Send it</span>${auNum('agent.hours',c.agent.hours)}<span>hours before the inspection</span>`))}
   ${auBox('moved','New day or time',c.moved,'When you move a booked inspection',auTick('moved.agent',c.moved.agent,'Also tell the real estate agent'))}
   ${auBox('cancel','Inspection cancelled',c.cancel,'When you cancel a booked inspection',auTick('cancel.agent',c.cancel.agent,'Also tell the real estate agent'))}
   <h3 class="auh">After the inspection</h3>
   ${auBox('invoice','Invoice',c.invoice,'The invoice, with what is paid and what is owed',`
    ${auRow(`<span>Email it</span>${auNum('invoice.hours',c.invoice.hours)}<span>hours after the inspection ends</span>`)}
    ${auTick('invoice.unpaidOnly',c.invoice.unpaidOnly,'Only when something is still owed (paid jobs get nothing)')}`)}
   ${auBox('overdue','Payment reminder',c.overdue,'Only while money is still owed. Stops when you record the payment',auRow(`<span>Start</span>${auNum('overdue.days',c.overdue.days)}<span>days after the inspection, then every</span>${auNum('overdue.every',c.overdue.every)}<span>days, up to</span>${auNum('overdue.times',c.overdue.times)}<span>times</span>`))}
   ${auBox('review','How did it go? + Google review',c.review,'Asks how the inspection went, with your Google review link',`
    ${auRow(`<span>Ask</span>${auNum('review.days',c.review.days)}<span>days after the inspection</span>`)}
    ${o('auto.review.url','Your Google review link','url','https://g.page/r/…/review','autocapitalize="off" spellcheck="false"')}
    ${c.review.url?'':'<div class="anwarn">Nothing is sent until the review link is filled in.</div>'}
    <div class="muted">Find it in your Google Business Profile: "Ask for reviews". To skip a client, tick "Don't ask this client for a Google review" on their job.</div>`)}
   ${auBox('yearly','One-year check-in',c.yearly,'Offers a yearly or builder warranty inspection',`${auRow(`<span>Send it</span>${auNum('yearly.months',c.yearly.months)}<span>months after the inspection</span>`)}
    <div class="muted">This one is advertising, so U.S. rules want your mailing address in it: add it at the end of the email text. If a client answers "no thanks", tick "No automatic emails" on their job.</div>`)}
   <div class="muted" style="margin-top:6px">Emails after the inspection only go to jobs that end after you turn them on, so old clients never get a surprise. To leave out one client, tick "No automatic emails" on their job.</div>
   <details ${c.url?'':'open'}><summary style="font-weight:600;cursor:pointer;margin-top:8px">${c.url?'Setup steps':'How to set it up (10 minutes, on a computer)'}</summary><ol class="muted" style="margin:6px 0;padding-left:20px;line-height:1.6">
    <li>Tap <b>Copy setup script</b>.</li><li>Signed in to the <b>company</b> Google account, go to <b>script.google.com</b>, click <b>New project</b>, delete what is in the editor, paste, and click the save icon.</li>
    <li>Click <b>Deploy</b>, <b>New deployment</b>, the gear, <b>Web app</b>. Set <b>Execute as: Me</b> and <b>Who has access: Anyone</b>. Click <b>Deploy</b> and allow access (if Google warns, click <b>Advanced</b>, then <b>Go to … (unsafe)</b>; it is your own script).</li>
    <li>Copy the <b>Web app URL</b>, paste it below and tap <b>Test</b>. Leave <b>Practice mode</b> on until the Sent log looks right.</li></ol></details>
   <div class="row"><button class="btn grow" data-a="o-augs">Copy setup script</button><button class="btn" data-a="o-augsdl">Save as file</button></div>
   ${o('auto.url','Web app URL','url','https://script.google.com/macros/s/…/exec','autocapitalize="off" spellcheck="false" autocomplete="off"')}
   ${o('auto.key','Key (the script has it too; type the same key on your other devices until Google sync is on)','text','','autocapitalize="off" spellcheck="false" autocomplete="off"')}
   ${AUTO.err?`<div class="anwarn">${esc(AUTO.err)}</div>`:''}
   <div class="row" style="flex-wrap:wrap"><button class="btn" data-a="o-autest">Test</button><button class="btn grow" data-a="o-auall">Send jobs to the script now</button><button class="btn grow" data-a="o-aulog">Sent log</button></div></div>`}`}
async function vAuLog(){const L=AUTO.log;
  return oTop('Automation log')+`<main><div class="row" style="align-items:center"><span class="muted grow">${AUTO.busy?'Loading…':AUTO.logAt?`Loaded ${esc(wrAgo(new Date(AUTO.logAt).toISOString()))}`:''}${autoCfg().practice!==false?' · Practice mode is on: nothing is emailed':''}</span><button class="btn" data-a="o-aulog">&#10227; Refresh</button><button class="btn" data-a="o-aurun">Run now</button></div>
   ${AUTO.err?`<div class="anwarn">${esc(AUTO.err)}</div>`:''}
   <div class="list">${(L||[]).map(r=>`<div class="li" style="cursor:default"><span class="grow"><b>${esc(r.what)}</b> <span class="muted">· ${esc(r.to)}</span><br><span class="muted">${esc(r.subject)}</span>${/^failed/.test(r.mode)?`<br><span style="color:var(--bad)">${esc(r.mode.replace(/^failed: ?/,''))}</span>`:''}</span><span style="text-align:right"><span class="pill ${r.mode==='sent'?'ok':/^failed/.test(r.mode)?'warn':''}">${r.mode==='sent'?'Sent':/^failed/.test(r.mode)?'Not sent':'Practice'}</span><br><span class="muted">${esc(new Date(r.time).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}))}</span></span></div>`).join('')||`<div class="empty">${L?'Nothing sent yet.':'Tap Refresh to load the log from the script.'}</div>`}</div></main>`}
/* Put a signature that came back by email into the job's inspection (same photo id on every device) */
async function linkAgree(j){if(!j.agreeDoc||!j.agreeDoc.sig||!j.inspectionId||!j.esign)return;const insp=await DB.get('inspections',j.inspectionId);if(!insp||(insp.agreement&&insp.agreement.signedAt)||(insp.dev&&insp.dev!==devId()))return;
  const id='sig-'+j.esign.token;if(!(await DB.get('photos',id)))await DB.put('photos',{id,blob:await dataURLToBlob(j.agreeDoc.sig),inspectionId:insp.id});
  insp.agreement={text:j.agreeDoc.text,name:j.agree.name,fee:agJobFee(j)||money(0),sig:id,signedAt:j.agree.at,attach:true,remote:true,...(j.agreeDoc.proof?{proof:{...j.agreeDoc.proof,to:j.esign.to}}:{})};insp.updatedAt=Date.now();await DB.put('inspections',insp);
  if(S.insp&&S.insp.id===insp.id)S.insp=insp}
/* Deletes that happened offline reach Google Calendar at the next sync */
/* Take a deleted job's or time off's events off Google Calendar now, or at the next sync when offline */
function dropEvents(j){const evs=[j.ev,...Object.values(j.evx||{})].filter(Boolean);if(!evs.length)return;
  if(OG.token())for(const ev of evs)OG.api(CAL.evURL(ev.cal,ev.id),{method:'DELETE',soft:1}).catch(()=>{});
  else{const t=JSON.parse(localGet('oevdel')||'[]');t.push(...evs);localSet('oevdel',JSON.stringify(t))}}
/* Time off / unavailable: one inspector or office person, one day or a range, all day or set hours */
function offDialog(rec,preset){return new Promise(res=>{const C=S.cal||{};const isNew=!rec,me=meId(),ppl=[...OFF.inspectors,...(OFF.staff||[]).map((x,i)=>({...x,office:true,color:STAFF_COL[i%STAFF_COL.length]}))];
  const r=rec?JSON.parse(JSON.stringify(rec)):{id:'off-'+uid(),kind:'off',insp:ppl.some(x=>x.id===me)?me:((ppl[0]||{}).id||''),date:C.day&&C.day>=today()?C.day:today(),endDate:'',allDay:true,start:'08:00',dur:240,note:'',status:'booked',createdAt:Date.now(),...(preset||{})};
  /* A late start ends by midnight */
  if(preset){const [h,m]=r.start.split(':').map(Number);r.dur=Math.min(r.dur,1439-h*60-m)}
  if(!ppl.length){toast('Add your inspectors or office staff in More > Company and people first');res(false);return}
  const o=document.createElement('div');o.className='overlay';
  const draw=()=>{const end=localISO(jobEnd(r)).slice(11,16);
    o.innerHTML=`<form class="dialog"><b>${isNew?'Mark time off':'Time off'}</b>
     <div class="f fld"><span>Who is unavailable</span><div class="qchips">${ppl.map(x=>`<button type="button" class="qchip ichip${r.insp===x.id?' on':''}" data-ins="${x.id}" style="${r.insp===x.id?`background:${x.color};border-color:${x.color};color:${inkOn(x.color)}`:''}"><span class="dot" style="background:${x.color}"></span>${esc(x.name||'(no name)')}${x.office?' (office)':''}</button>`).join('')}</div></div>
     <div class="grid2"><label class="f">From<input type="date" id="of_d" value="${esc(r.date)}" required></label><label class="f">Through (optional)<input type="date" id="of_e" value="${esc(r.endDate||'')}"></label></div>
     <label class="row" style="gap:8px"><input type="checkbox" id="of_all" ${r.allDay?'checked':''}> All day</label>
     <div class="f fld"><span>Repeats</span><div class="qchips">${(()=>{const d=parseYmd(r.date);return [['','Does not repeat'],['weekly',`Weekly on ${WDN[d.getDay()]}`],['monthly',`Monthly on day ${d.getDate()}`],['monthlyNth',`Monthly on the ${ORD[nthOf(d)]} ${WDN[d.getDay()].slice(0,3)}`]]})().map(([k,l])=>`<button type="button" class="qchip${(r.rep||'')===k?' on':''}" data-rep="${k}">${l}</button>`).join('')}</div></div>
     ${r.rep?`<label class="f">Repeat until (optional)<input type="date" id="of_u" value="${esc(r.repUntil||'')}"></label><div class="muted">With no end date it repeats for 2 years.</div>`:''}
     ${r.allDay?'':`<div class="grid2"><label class="f">Start<input type="time" id="of_s" value="${esc(r.start)}"></label><label class="f">End<input type="time" id="of_t" value="${esc(end)}"></label></div>`}
     <label class="f">Note (optional)<input type="text" id="of_n" value="${esc(r.note||'')}" placeholder="Vacation, doctor, training…"></label>
     <div class="muted">${offStaff(r)?'Shows on the calendar in the app. Inspections can still be booked during this time.':'Shows on the calendar and on their Google Calendar. Booking them during this time gives a warning.'}</div>
     <div class="row">${isNew?'':'<button type="button" class="btn danger" data-del>Delete</button>'}<button type="button" class="btn grow" data-x>Cancel</button><button class="btn primary grow">Save</button></div></form>`};
  const read=()=>{const q=id=>o.querySelector(id);r.date=q('#of_d').value||r.date;if(q('#of_u'))r.repUntil=q('#of_u').value&&q('#of_u').value>=r.date?q('#of_u').value:'';r.endDate=q('#of_e').value&&q('#of_e').value>r.date?q('#of_e').value:'';r.note=q('#of_n').value.trim();
    if(q('#of_s')){r.start=q('#of_s').value||r.start;const [h,m]=(q('#of_t').value||'').split(':').map(Number),[sh,sm]=r.start.split(':').map(Number);if(!isNaN(h))r.dur=Math.max(15,(h*60+m)-(sh*60+sm))}};
  draw();document.body.appendChild(o);
  o.addEventListener('click',async e=>{const ib=e.target.closest('[data-ins]');if(ib){read();r.insp=ib.dataset.ins;draw();return}
    const rb=e.target.closest('[data-rep]');if(rb){read();r.rep=rb.dataset.rep;if(!r.rep)r.repUntil='';draw();return}
    if(e.target.closest('[data-x]')){o.remove();res(false);return}
    if(e.target.closest('[data-del]')){if(!(await ask(r.rep?'Delete this repeating time off? Every repeat is removed, and it also comes off Google Calendar.':'Delete this time off? It also comes off Google Calendar.','Delete')))return;o.remove();await delO('jobs',r.id);dropEvents(rec);OS.soon(800);toast('Time off deleted');res(true)}});
  o.addEventListener('change',e=>{if(e.target.id==='of_all'){read();r.allDay=e.target.checked;draw()}if(e.target.id==='of_d'&&r.rep){read();draw()}});
  o.addEventListener('submit',async e=>{e.preventDefault();read();if(!r.insp){toast('Pick who is unavailable');return}if(!r.allDay&&!(r.dur>0)){toast('The end time must be after the start');return}
    r.calDirty=true;o.remove();await putO('jobs',r);OS.soon(800);toast('Time off saved');res(true)})})}
/* Work appointment: somewhere to be for the business that is not an inspection. Its round trip miles go in the mileage log by themselves. */
const WORKFOR=['Supply store','Meet an agent','Client meeting','Bank or post office','Vehicle service','Training or class','Office errand'];
/* Paste a text or email into a work appointment (Jacob 2026-12-21). Uses the booking paste reader (PB) for the address, date and start time, and adds
   what a meeting text needs: an end time, the place's name and what it is for. Works offline, nothing is sent anywhere. */
function workParse(text,now){let t=String(text||'').replace(/\r/g,'').replace(/\u00a0|\u202f/g,' ').replace(/[\u2018\u2019]/g,"'"),subj='',end='';const p2=n=>String(n).padStart(2,'0');
  /* Email headers and "On Monday ... wrote:" hold the day it was SENT, not the day to meet */
  const mail=/^[ \t>]*(?:from|sent|to)[ \t]*:.*(?:@|\d{4})/im.test(t);
  t=t.replace(/^[ \t>]*(?:subject|re|title)[ \t]*:[ \t]*(.+)$/gim,(m,v)=>{if(!subj)subj=v.replace(/^(?:(?:re|fwd?|updated invitation|invitation)\s*:\s*)+/i,'').trim();return v+'.'});
  t=t.replace(/^[ \t>]*(?:from|sent|to|cc|bcc|reply-to)[ \t]*:.*$/gim,'').replace(/^[ \t>]*on\b.{5,140}\bwrote:[ \t]*$/gim,'');if(mail)t=t.replace(/^[ \t>]*date[ \t]*:.*$/gim,'');
  t=t.replace(/^[ \t]*>+[ \t]?/gm,'').replace(/^[ \t]*(?:when|time|date)[ \t]*:[ \t]*/gim,'').replace(/\b(?:12[ \t]+)?noon\b/gi,'12:00 pm');
  /* 2-3:30pm, 11 am to 1 pm, 2:00 - 3:00 */
  t=t.replace(/\b(?:from[ \t]+|at[ \t]+|between[ \t]+)?(\d{1,2})(?::(\d\d))?[ \t]*([ap])?\.?(?:m\b\.?)?[ \t]*(?:-|\u2013|\u2014|to|till|until|and)[ \t]*(\d{1,2})(?::(\d\d))?[ \t]*(?:([ap])\.?m\b\.?)?(?![\d\/-])/i,(m,h1,m1,a1,h2,m2,a2)=>{
    if(!a2&&!(m1&&m2))return m;let a=+h1,b=+h2;if(a>12||b>12||!a||!b)return m;const pm=(h,x)=>h%12+(x==='p'?12:0);a2=(a2||'').toLowerCase();a1=(a1||'').toLowerCase();
    b=a2?pm(b,a2):b<7||b===12?pm(b,'p'):b;let A=a1?pm(a,a1):a2?pm(a,a2):a<7||a===12?pm(a,'p'):a;const M=(h,x)=>h*60+(+x||0);if(!a1&&a2&&M(A,m1)>=M(b,m2))A-=12;if(A<0||M(b,m2)<=M(A,m1))return m;
    end=p2(b)+':'+(m2||'00');return ` at ${A%12||12}:${m1||'00'} ${A<12?'am':'pm'} `});
  const o=PB(t,[],now),ag=o.realtor||{},out={date:o.date||'',dateText:o.dateText||'',start:o.start||'',startText:o.startText||'',end:'',address:[o.address,o.city].filter(Boolean).join(', '),place:'',what:'',notes:o.notes||''};
  if(!out.start){const m=t.match(/\b(?:at|@|around)[ \t]+(\d{1,2})(?=[ \t]*(?:[.,!?;\n]|$|on\b|today|tomorrow|this\b|next\b|mon|tue|wed|thu|fri|sat|sun))/i),h=m?+m[1]:0;if(h>=1&&h<=12){out.start=p2(h<7?h+12:h)+':00';out.startText=m[0].trim()}}
  if(end&&out.start&&end>out.start)out.end=end;
  /* The place's name: a "Where:" line, or the capitalized words after "at" */
  const bad=/^(?:noon|monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|march|april|may|june|july|august|september|october|november|december|i|the|your|my|our)\b/i;
  const tidy=v=>v.replace(/\b\d{1,6}[a-z]?[ \t]+\S.*$/i,'').replace(/^the\s+/i,'').replace(/[\s,.;:!?@(-]+$/,'').trim();
  const w=t.match(/^[ \t]*(?:where|location|place|venue)[ \t]*:[ \t]*(.+)$/im);let pl=w?tidy(w[1]):'';
  if(!pl)for(const m of t.matchAll(/\b(?:at|@)[ \t]+(?:the[ \t]+)?([A-Z][\w&'-]*(?:[ \t]+(?:(?:of|and|&|the)[ \t]+)?[A-Z][\w&'-]*){0,4})/g))if(!bad.test(m[1])){pl=tidy(m[1]);break}
  if(pl&&pl.length<=60)out.place=pl;
  const K=[['Training or class',/\b(?:training|class|course|seminar|webinar|continuing education|lunch and learn|conference)\b/i],['Vehicle service',/\b(?:oil change|tires?|mechanic|dealership|vehicle|truck|brakes?|body shop)\b/i],['Bank or post office',/\b(?:bank|deposit|post office|usps|notary)\b/i],
    ['Supply store',/\b(?:home depot|lowe'?s|menards|hardware|supply|order is ready|ready for pickup|pick ?up your order)\b/i],['Meet an agent',/\b(?:agent|realtor|realty|broker|brokerage|real estate|listing)\b/i],['Client meeting',/\b(?:client|buyers?|homeowner|sellers?|customer)\b/i]];
  const hit=K.find(x=>x[1].test(t))||(ag.name||ag.company?K[4]:null);out.what=hit?hit[0]:subj&&subj.length<=60?subj:'';
  /* Who to call goes in the notes; the place and the subject are not repeated there */
  const ppl=[ag,...(o.xa||[]),{name:o.name,phone:o.phone,email:o.email},...(o.xc||[])].map(x=>[x.name,x.company,x.phone,x.email].filter(Boolean).join(', ')).filter(Boolean),low=x=>x.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  out.notes=[...ppl.length?['Contact: '+[...new Set(ppl)].join('; ')]:[],...out.notes.split('\n').map(x=>x.replace(/^\s*(?:where|location|place|venue)\s*:?\s*/i,'')).filter(x=>low(x)&&low(x)!==low(out.place)&&low(x)!==low(out.what))].join('. ').replace(/\.\. /g,'. ');
  return out}
/* Shows what was found; each line can be fixed or unticked. Gives back the ticked values, or null. */
async function workPasteDlg(r,isNew){let clip='';try{if(navigator.clipboard&&navigator.clipboard.readText)clip=(await navigator.clipboard.readText())||''}catch(e){}
  return new Promise(res=>{const o=document.createElement('div');o.className='overlay';let rows=[];
  o.innerHTML=`<div class="dialog pastedlg" role="dialog" aria-modal="true" aria-label="Paste a text or email" style="text-align:left"><b style="font-size:17px">Paste a text or email</b>
   <textarea id="wptext" rows="5" placeholder="Long-press here and tap Paste. The address, date, time and place get pulled out.">${esc(clip)}</textarea><div id="wpout"></div>
   <div class="row pbbar"><button type="button" class="btn grow" data-x="0">Cancel</button><button type="button" class="btn grow primary" data-x="1" disabled>Fill in</button></div></div>`;
  document.body.appendChild(o);const ta=o.querySelector('#wptext'),was={...r,end:localISO(jobEnd(r)).slice(11,16)};
  const draw=()=>{const p=workParse(ta.value,new Date());rows=[['what','What for',p.what],['date','Date',p.date,'date',p.dateText],['start','Start',p.start,'time',p.startText],['end','End',p.end,'time'],['place','Where',p.place],['address','Address',p.address],['notes','Notes',p.notes]].filter(x=>x[2]);
    o.querySelector('#wpout').innerHTML=!ta.value.trim()?'':!rows.length?'<div class="muted">Nothing found yet.</div>':`<div class="muted" style="margin-bottom:4px">Found these. Fix anything that's wrong, or untick it to leave it out.</div>${rows.map(([k,l,v,t,src],i)=>{const c=isNew&&/^(date|start|end)$/.test(k)?'':String(was[k]||'');
      return `<label class="pbrow"><input type="checkbox" data-wpi="${i}" ${c.toLowerCase()===v.toLowerCase()?'':'checked'}><span class="grow"><span class="muted">${esc(l)}${src?` <i>("${esc(src)}")</i>`:''}</span><input type="${t||'text'}" data-wpv="${i}" value="${esc(v)}">${c&&c.toLowerCase()!==v.toLowerCase()?`<span class="muted pbold">Replaces: ${esc(t==='date'?fmtDate(c):t==='time'?t12(c):c)}</span>`:''}</span></label>`}).join('')}`;
    o.querySelector('[data-x="1"]').disabled=!rows.length};
  let tm;ta.addEventListener('input',()=>{clearTimeout(tm);tm=setTimeout(draw,150)});draw();if(!clip)setTimeout(()=>ta.focus(),50);
  o.addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(!b&&e.target!==o)return;const v={};if(b&&b.dataset.x==='1')rows.forEach(([k],i)=>{const x=o.querySelector(`[data-wpv="${i}"]`).value.trim();if(x&&o.querySelector(`[data-wpi="${i}"]`).checked)v[k]=x});
    o.remove();res(b&&b.dataset.x==='1'&&Object.keys(v).length?v:null)})})}
const WORKREP=d=>[['','Does not repeat'],['weekly',`Weekly on ${WDN[d.getDay()]}`],['biweekly',`Every other ${WDN[d.getDay()]}`],['monthly',`Monthly on day ${d.getDate()}`],['monthlyNth',`Monthly on the ${ORD[nthOf(d)]} ${WDN[d.getDay()].slice(0,3)}`]];
const WORKKEEP=['kind','insp','insps','noDrive','start','dur','what','place','address','rtMiles','rtFor','notes','status','rep','repUntil','series'];
/* The dates after the first one. With no end date it repeats for a year; never more than 2 years. */
function workDates(r){if(!r.rep)return [];const s=parseYmd(r.date),y=n=>ymd(new Date(s.getFullYear()+n,s.getMonth(),s.getDate())),end=!r.repUntil?y(1):r.repUntil>y(2)?y(2):r.repUntil;return end>r.date?offStarts({...r,repUntil:end}).filter(d=>d>r.date):[]}
const workCopies=r=>workDates(r).map(date=>({...workCopy({},r,WORKKEEP),id:r.series+'-'+date,date,createdAt:Date.now(),updatedAt:Date.now(),calDirty:true}));
/* Later dates are removed together (bin 'me' = with Undo and Recently deleted, false = replaced by new ones): one line in the change log (from the caller), and calendar events come off at the next sync */
async function workDrop(list,bin){for(const x of list)await LK.del('jobs',x.id);const evs=[];for(const x of list){await OS.tomb('jobs',x.id);await DB.del('jobs',x.id,true,bin);evs.push(x.ev,...Object.values(x.evx||{}))}
  const E=evs.filter(Boolean);if(E.length){const t=JSON.parse(localGet('oevdel')||'[]');t.push(...E);localSet('oevdel',JSON.stringify(t))}}
/* Only this one, or this and the later ones? */
const workScope=(msg,one,later,danger)=>pick('Repeating appointment',msg,[['one',one,danger?'danger':'primary'],['later',later,danger?'danger':'']]);
/* Names to tap: picked ones are bold in their color, the rest fade once somebody is picked (Jacob 2026-12-22) */
const whoChips=(at,ids,on)=>`<div class="qchips wkwho">${ids.map(id=>{const x=inspById(id)||{},y=on.includes(id),c=inspColor(id);return `<button type="button" class="qchip ichip${y?' on':on.length?' faded':''}" data-${at}="${esc(id)}" aria-pressed="${y}" style="${y?`background:${c};border-color:${c};color:${inkOn(c)}`:''}"><span class="dot" style="background:${c}"></span>${esc(x.name||'(no name)')}</button>`}).join('')}</div>`;
/* insps is kept only for two or more people, like on a job; the first one is also insp */
function workPeople(r,l){if(l.length>1)r.insps=l;else delete r.insps;r.insp=l[0]||'';const no=(r.noDrive||[]).filter(x=>l.includes(x));if(l.length>1&&no.length)r.noDrive=no;else delete r.noDrive}
const WORKWHO=['insp','insps','noDrive'];
const workCopy=(to,from,keys)=>{for(const k of keys)if(from[k]===undefined)delete to[k];else to[k]=JSON.parse(JSON.stringify(from[k]));return to};
async function workDialog(rec,preset){const C=S.cal||{},isNew=!rec,all=await DB.all('jobs');
  const r=rec?JSON.parse(JSON.stringify(rec)):{id:'wk-'+uid(),kind:'work',insp:inspById(localGet('myinsp'))?localGet('myinsp'):OFF.inspectors.length===1?OFF.inspectors[0].id:'',date:C.day&&C.day>=today()?C.day:today(),start:OFF.start||'09:00',dur:60,what:'',place:'',address:'',rtMiles:'',rtFor:'',notes:'',rep:'',repUntil:'',series:'',status:'booked',createdAt:Date.now(),...(preset||{})};
  /* Places already used, newest first, so a regular stop is one tap */
  const past=[...new Map(all.filter(j=>isWork(j)&&j.place&&j.id!==r.id).sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start)).map(j=>[(j.place+'|'+(j.address||'')).toLowerCase(),j])).values()].reverse().slice(0,6);
  return new Promise(res=>{const o=document.createElement('div');o.className='overlay';const q=id=>o.querySelector(id);
  const draw=()=>{const y=(q('form')||{}).scrollTop||0,maps=!!(OFF.mapsKey||'').trim();
    o.innerHTML=`<form class="dialog" role="dialog" aria-modal="true" aria-label="Work appointment" style="text-align:left" autocomplete="off"><b>${isNew?'Add a work appointment':'Work appointment'}</b>
     <button type="button" class="btn pastebtn" data-wpaste style="margin-bottom:0">&#128203; Paste a text or email${isNew?' to fill this in':''}</button>
     ${r.status==='cancelled'?'<div class="banner">This was cancelled in Google Calendar, so its miles do not count. Saving puts it back.</div>':''}
     ${OFF.inspectors.length?`<div class="f fld"><span>Whose appointment is it${OFF.inspectors.length>1?' <span class="muted" style="font-weight:400">(tap everyone who is going)</span>':''}</span>${whoChips('ins',OFF.inspectors.map(x=>x.id),jIns(r))}</div>`:''}
     <label class="f">What for<input type="text" id="wk_w" value="${esc(r.what)}" placeholder="e.g. Supply store" required></label>
     <div class="qchips">${WORKFOR.map(x=>`<button type="button" class="qchip${r.what===x?' on':''}" data-wfor="${esc(x)}">${esc(x)}</button>`).join('')}</div>
     <label class="f">Date<input type="date" id="wk_d" value="${esc(r.date)}" required></label>
     <div class="grid2"><label class="f">Start<input type="time" id="wk_s" value="${esc(r.start)}" required></label><label class="f">End<input type="time" id="wk_t" value="${esc(localISO(jobEnd(r)).slice(11,16))}" required></label></div>
     <div class="f fld"><span>Repeats</span><div class="qchips">${WORKREP(parseYmd(r.date)).map(([k,l])=>`<button type="button" class="qchip${(r.rep||'')===k?' on':''}" data-rep="${k}">${l}</button>`).join('')}</div></div>
     ${r.rep?`<label class="f">Repeat until (optional)<input type="date" id="wk_u" value="${esc(r.repUntil||'')}"></label><div class="muted">With no end date it repeats for a year. Each date logs its own miles, so delete a date if you did not make that trip.</div>`:''}
     ${past.length?`<div class="f fld"><span>Places used before</span><div class="qchips">${past.map((j,i)=>`<button type="button" class="qchip" data-wpast="${i}">${esc(j.place)}${+j.rtMiles>0?` · ${esc(j.rtMiles)} mi`:''}</button>`).join('')}</div></div>`:''}
     <label class="f">Where<input type="text" id="wk_p" value="${esc(r.place)}" placeholder="e.g. Home Depot"></label>
     <label class="f">Address (for directions and miles)<input type="text" id="wk_a" value="${esc(r.address)}" placeholder="Street, town"></label>
     <div class="row" style="align-items:flex-end"><label class="f grow">Miles, round trip<input type="number" inputmode="decimal" step="0.1" min="0" id="wk_m" value="${esc(r.rtMiles)}" placeholder="e.g. 18"></label>${maps?'<button type="button" class="btn" data-wmaps>&#128205; From Maps</button>':''}</div>
     ${jIns(r).length>1?`<div class="f fld" id="wkdrove"><span>Who drove <span class="muted" style="font-weight:400">(each one gets the round trip in their own mileage log)</span></span>${whoChips('wdrove',jIns(r),jDrivers(r))}<div class="muted" style="font-weight:400">Riding together? Untap the one who rides along.</div></div>`:''}
     <div class="muted">${jIns(r).length>1?'Goes in the mileage log of each person who drove':"Goes in that person's own mileage log"} on that day. Leave blank to fill in later, or type 0 if there is no driving. Stopping on the way to an inspection? Type only the extra miles, because the job already counts its own drive.</div>
     <label class="f">Notes (optional)<input type="text" id="wk_n" value="${esc(r.notes||'')}"></label>
     <div class="row">${isNew?'':'<button type="button" class="btn danger" data-del>Delete</button>'}<button type="button" class="btn grow" data-x>Cancel</button><button class="btn primary grow">Save</button></div></form>`;q('form').scrollTop=y};
  const read=()=>{r.what=q('#wk_w').value.trim();r.date=q('#wk_d').value||r.date;r.start=q('#wk_s').value||r.start;r.place=q('#wk_p').value.trim();r.address=q('#wk_a').value.trim();r.notes=q('#wk_n').value.trim();if(q('#wk_u'))r.repUntil=q('#wk_u').value;
    const m=q('#wk_m').value;r.rtMiles=m===''?'':r2(m);
    const [h,mm]=(q('#wk_t').value||'').split(':').map(Number),[sh,sm]=r.start.split(':').map(Number);if(!isNaN(h))r.dur=(h*60+mm)-(sh*60+sm)};
  const later=()=>rec&&rec.series?all.filter(x=>isWork(x)&&x.series===rec.series&&x.id!==rec.id&&x.date>rec.date):[];
  /* Miles from Maps belong to the address they were looked up for */
  const lookup=async()=>{const a=r.address,x=await driveMiles(a);r.rtMiles=r2(x.miles*2);r.rtFor=a};
  draw();document.body.appendChild(o);
  o.addEventListener('click',async e=>{const t=s=>e.target.closest(s);let b;
    if(b=t('[data-wfor]')){read();r.what=b.dataset.wfor;draw();return}
    if(b=t('[data-ins]')){read();const l=jIns(r),id=b.dataset.ins;workPeople(r,l.includes(id)?l.filter(x=>x!==id):[...l,id]);draw();return}
    if(b=t('[data-wdrove]')){read();const id=b.dataset.wdrove,d=jDrivers(r),on=d.includes(id);if(on&&d.length===1){toast('Someone has to drive. Tap the other person first.');return}const no=jIns(r).filter(x=>x===id?on:!d.includes(x));if(no.length)r.noDrive=no;else delete r.noDrive;draw();return}
    if(b=t('[data-rep]')){read();r.rep=b.dataset.rep;if(!r.rep)r.repUntil='';draw();return}
    if(b=t('[data-wpast]')){read();const j=past[+b.dataset.wpast];Object.assign(r,{place:j.place,address:j.address||'',rtMiles:has(j.rtMiles)?j.rtMiles:'',rtFor:j.rtFor||'',what:r.what||j.what||''});draw();return}
    if(t('[data-wpaste]')){read();const v=await workPasteDlg(r,isNew);if(!v||!o.isConnected)return;const {end,...f}=v,a0=r.address;if(f.notes&&r.notes&&!f.notes.includes(r.notes))f.notes=r.notes+'. '+f.notes;Object.assign(r,f);
      if(end){const n=x=>{const [h,m]=x.split(':').map(Number);return h*60+m};if(n(end)>n(r.start))r.dur=n(end)-n(r.start)}
      if(r.address!==a0&&r.rtFor){r.rtFor='';r.rtMiles=''}draw();toast('Filled in. Check it, then tap Save.');
      if(r.address&&!has(r.rtMiles)&&(OFF.mapsKey||'').trim()&&navigator.onLine){const a=r.address;try{const x=await driveMiles(a);if(!o.isConnected)return;read();if(r.address===a&&!has(r.rtMiles)){r.rtMiles=r2(x.miles*2);r.rtFor=a;draw()}}catch(err){}}return}
    if(t('[data-wmaps]')){read();if(!r.address){toast('Enter the address first');return}toast('Asking Google Maps…');const a=r.address;try{const x=await driveMiles(a);if(!o.isConnected)return;read();if(r.address!==a)return;r.rtMiles=r2(x.miles*2);r.rtFor=a;draw()}catch(err){toast(err.message)}return}
    if(t('[data-x]')){o.remove();res(false);return}
    if(t('[data-del]')){const L=later();let sc='one';if(L.length){sc=await workScope(`This appointment repeats. ${L.length} later date${L.length===1?' is':'s are'} on the calendar.`,'Delete only this one','Delete this and all later ones',true);if(!sc)return}
      else if(!(await ask('Delete this work appointment? Its miles come out of the mileage log, and it also comes off Google Calendar.','Delete')))return;
      o.remove();const gone=[rec,...(sc==='later'?L:[])],evOf=x=>[x.ev,...Object.values(x.evx||{})].filter(Boolean);UNDO.skip=true;
      try{await workDrop(gone.slice(1),'me');await delO('jobs',r.id);if(gone.length>1&&OFF.dellog.length){OFF.dellog[OFF.dellog.length-1].title+=` and ${gone.length-1} later repeat${gone.length===2?'':'s'}`;await DB.put('settings',OFF)}}finally{UNDO.skip=false}
      dropEvents(rec);OS.soon(800);res(true);
      /* One Undo brings all of them back, and keeps their calendar events if those were not taken off yet */
      UNDO.show(gone.length>1?`${gone.length} work appointments deleted`:'Work appointment deleted',async()=>{const ids=new Set(gone.flatMap(evOf).map(e=>e.id)),t=JSON.parse(localGet('oevdel')||'[]').filter(e=>!ids.has(e.id));localSet('oevdel',JSON.stringify(t));for(const x of gone)await BIN.restore('jobs/'+x.id);await rerender()})}});
  o.addEventListener('change',e=>{if(e.target.id==='wk_a'&&r.rtFor&&e.target.value.trim()!==r.rtFor){read();r.rtFor='';r.rtMiles='';q('#wk_m').value=''}
    /* A new start keeps the length */
    if(e.target.id==='wk_s'&&e.target.value&&r.dur>0)q('#wk_t').value=localISO(jobEnd({...r,start:e.target.value})).slice(11,16);if(e.target.id==='wk_t')read();if(e.target.id==='wk_d'){read();draw()}});
  let busy=false;o.addEventListener('submit',async e=>{e.preventDefault();if(busy)return;busy=true;try{read();if(!r.what){toast('Say what it is for. The mileage log needs a reason.');return}if(!(r.dur>0)){toast('The end time must be after the start');return}
    if(!r.insp&&OFF.inspectors.length){toast('Pick whose appointment it is. Each person has their own mileage log.');return}
    if(r.rep&&r.repUntil&&r.repUntil<=r.date){toast('The repeat end date must be after the first date');return}
    /* A changed date or repeat, for this and later ones, lays the later dates out again; other changes are copied onto them. Earlier dates never change. */
    const LT=later(),repCh=!!rec&&((r.rep||'')!==(rec.rep||'')||(r.repUntil||'')!==(rec.repUntil||'')),dateCh=!!rec&&r.date!==rec.date,edit=[...WORKWHO,'start','dur','what','place','address','rtMiles','rtFor','notes'].filter(k=>rec&&String(r[k]??'')!==String(rec[k]??''));
    let sc='one';if(LT.length&&repCh){if(!(await ask(r.rep?`This changes the repeat from here on. The ${LT.length} later date${LT.length===1?' is':'s are'} set up again to match. Earlier ones stay.`:`Stop repeating? The ${LT.length} later date${LT.length===1?' is':'s are'} removed. Earlier ones stay.`,r.rep?'Change':'Stop repeating',false)))return;sc='later'}
    else if(LT.length&&(dateCh||edit.length)){sc=await workScope(`This appointment repeats. ${LT.length} later date${LT.length===1?' is':'s are'} on the calendar.`,'Change only this one','Change this and all later ones');if(!sc)return}
    const remake=repCh||(sc==='later'&&dateCh)||(!rec&&!!r.rep),pool=remake?all.filter(x=>!LT.includes(x)):all;
    const L=[...clashes({...r,status:'booked'},pool),...tightGaps({...r,status:'booked'},pool).map(gapText)];
    {const chk=remake?workCopies({...r,series:'x',status:'booked'}):sc==='later'&&edit.some(k=>['insp','insps','start','dur'].includes(k))?LT.map(x=>workCopy({...x},r,[...WORKWHO,'start','dur'])):[],bad=chk.filter(x=>clashes(x,pool).length);
      if(bad.length)L.push(`${bad.length} of the repeats overlap${bad.length===1?'s':''} another booking or time off: ${bad.slice(0,5).map(x=>shortDay(x.date)).join('; ')}${bad.length>5?' and more':''}.`)}if(L.length&&!(await ask(L.join(' ')+' Save it anyway?','Save anyway',false)))return;
    if(r.address&&!has(r.rtMiles)&&(OFF.mapsKey||'').trim()&&navigator.onLine)try{await lookup()}catch(err){}
    r.status='booked';r.calDirty=true;r.updatedAt=Date.now();o.remove();let n=0;
    if(remake){await workDrop(LT,false);r.series=r.rep?'ws-'+uid():''}await putO('jobs',r);
    if(remake){for(const x of workCopies(r)){await DB.put('jobs',x);n++}}
    else if(sc==='later')for(const {id} of LT){const x=await DB.get('jobs',id);if(!x)continue;workCopy(x,r,[...edit,...(edit.some(k=>WORKWHO.includes(k))?WORKWHO:[]),...(edit.includes('address')||edit.includes('rtMiles')?['address','rtMiles','rtFor']:[])]);x.calDirty=true;x.updatedAt=Date.now();await DB.put('jobs',x);n++}
    OS.soon(800);toast(n?`Saved, with ${n} later date${n===1?'':'s'}`:has(r.rtMiles)?'Work appointment saved':'Saved. Add the miles when you know them.');res(true)}finally{busy=false}})})}
async function flushEvDeletes(){const t=JSON.parse(localGet('oevdel')||'[]');if(!t.length||!OG.token())return;const left=[];
  for(const ev of t){try{await OG.api(CAL.evURL(ev.cal,ev.id),{method:'DELETE',soft:1})}catch(e){left.push(ev)}}localSet('oevdel',JSON.stringify(left))}

const VIEWS={devices:vDevices,errlog:vErrLog,bin:vBin,ihist:vIHist,docs:vDocs,agree:vAgree,sync:vSync,design:vDesign,agrset:vAgrSet,agprev:vAgPrev,home:vHome,new:vNew,insp:vInspection,sec:vSection,info:vInfo,report:vReport,proof:vProof,templates:vTemplates,cmtlib:vCmtLib,tpl:vTplEdit,menu:vMenu,mgrp:vMgrp,reports:vReports};Object.assign(VIEWS,OVIEWS);Object.assign(VIEWS,{npma:vNpma});
/* Only the newest render is shown, so a slow screen (like home after a sync) never covers a newer one */
let renderSeq=0;
/* A redraw keeps the box being typed in: its text, the cursor and the focus (a slow redraw can finish while someone is still typing) */
function typingNow(){const ae=document.activeElement;if(!ae||!$app.contains(ae)||!/^(INPUT|TEXTAREA)$/.test(ae.tagName)||/^(checkbox|radio|file|date|time|color|button|submit)$/.test(ae.type))return null;
  let sel=ae.id?'#'+CSS.escape(ae.id):'';if(!sel)for(const at of ae.attributes)if(at.name.startsWith('data-')){sel=`${ae.tagName.toLowerCase()}[${at.name}="${CSS.escape(at.value)}"]`;break}
  return sel?{sel,v:ae.value,s:ae.selectionStart,e:ae.selectionEnd,view:S.view,key:S.job&&S.job.id}:null}
function keepTyping(k){if(!k||k.view!==S.view||k.key!==(S.job&&S.job.id))return;const el=$app.querySelector(k.sel);if(!el)return;if(el.value!==k.v)el.value=k.v;el.focus({preventScroll:true});try{el.setSelectionRange(k.s,k.e)}catch(e){}}
async function render(){if(USES.q.size&&!HIST.VIEWS.includes(S.view))USES.flush();const n=++renderSeq;let h;BUSY.on();try{h=viewOK(S.view)?await VIEWS[S.view]():blockedHTML()}finally{BUSY.off()}if(n!==renderSeq)return;const tk=typingNow(),spots=CBOX.spots();$app.innerHTML=h;SPLIT.add();NAMEFIT.look();keepTyping(tk);addMoveBtns();if(S.view==='tpl')TCQ.apply($app);colorCards();roleHide();hoLock();NXW.look();takeSnap();HIST.look();THIST.look();DHIST.look();UR.paint();WAKE.sync();if(VOICE.rec&&!document.getElementById(VOICE.t))VOICE.stop();if(S.view==='agree'||S.view==='rel')sigPad();SIGP.look();if(S.view==='reports')rptSearch();if(S.view==='proof')S.pfP=proofLayout();if(S.view==='design'){const el=document.getElementById('dzcover');if(el)el.innerHTML=await coverHTML({address:'1450 County Road 12',city:'Millbrook, OH 44000',client:'Sample Client',date:today()},null,designFrom(S.tpl),{sample:true})}CBOX.bars();CBOX.back(spots);saveBar();PLACE.note();BKUP.note();if(S.view==='tpl'){tplNavSync();TLITE.start()}if(S.view==='job')daySideScroll();WHOME.look()}

