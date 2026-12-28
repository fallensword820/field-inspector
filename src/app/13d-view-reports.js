/* ---------- View reports: every saved Word and PDF report in one place (Jacob 2026-12-28) ----------
   RFILES keeps a copy of each report file the app makes: settings/_rf-<inspection id>-<key> {iid,k,label,name,blob,size,at,by,info,own}, on this
   device only (never synced, not in backup files). One copy per kind and inspection: making it again replaces it. Files the person adds
   (a proofread Word file, the PDF saved from the print screen) have own:1 and a key of their own, so they are never replaced.
   PDFs in Google Drive (RPT) are listed with them when there is signal. Test: tests/view-reports.mjs */
const RFILES={WDI:'Termite / WDI',
  type:k=>k==='pdf'?'application/pdf':'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  kind:r=>/\.pdf$/i.test(r.name||'')?'pdf':'word',
  id:(iid,k)=>`_rf-${iid}-${k}`,
  skip:i=>!i||i.example||i.test||/^(tmpex|exr-|tst-)/.test(String(i.id)),
  /* Never stops the report itself: without room the file is still saved or sent, only the copy here is missing */
  async keep(i,{k,label,name,blob,own}){if(this.skip(i))return null;const I=i.info||{},old=await DB.get('settings',this.id(i.id,k)),t=x=>Array.isArray(x)?x.join(', '):String(x||'');
    const r={id:this.id(i.id,k),iid:i.id,k,label,name,blob,size:blob.size,at:Date.now(),by:WHO(),info:{address:t(I.address),city:t(I.city),client:t(I.client),date:inf_date(i)},...(own?{own:1}:{}),...(old&&old.pid?{pid:old.pid,psz:old.psz}:{})};
    try{await this.room();await DB.put('settings',r,true);return r}catch(e){console.warn('report copy',e);toast('The report was made, but this device has no room to keep a copy in View reports.');return null}},
  /* Nearly full device: copies of big Word reports go first (oldest first, the newest 10 stay); the app can make those again */
  async room(){let e={};try{e=await navigator.storage.estimate()}catch(x){}if(!e.quota||e.usage/e.quota<.85)return;
    for(const r of (await DB.pre('_rf-')).filter(r=>r.k==='word').sort((a,b)=>b.at-a.at).slice(10))await DB.del('settings',r.id,true)},
  /* The WDI PDF goes to Google Drive by itself when "Keep final report PDFs in Google Drive" is on. It replaces only the file the app put there itself. */
  async toDrive(i,k){if(!RPT.on()||!RPT.ready()||this.skip(i))return;const r=await DB.get('settings',this.id(i.id,k));if(!r)return;
    try{const q=r.pid&&(await RPT.pending(i.id)).find(x=>x.pid===r.pid);if(q)await DB.del('settings',q.id,true);const ex=r.pid&&RPT.list(i).find(x=>x.id===r.pid&&x.size===r.psz);
      const s=await RPT.add(i,new File([r.blob],r.name,{type:'application/pdf'}),r.label,ex?ex.id:undefined);await DB.put('settings',{...r,pid:RPT.lastPid,psz:r.size},true);
      toast(s==='sent'?'PDF saved in Google Drive too.':'The PDF goes to Google Drive when there is signal.')}catch(e){console.warn('WDI PDF to Drive',e);toast('The PDF is saved on this device, but not in Google Drive: '+e.message)}},
  /* Files of an inspection in Recently deleted are hidden, and removed for good with it */
  async list(){const L=await DB.pre('_rf-');if(!L.length)return L;const bin=new Set((await BIN.all()).filter(b=>b.s==='inspections').map(b=>b.rid)),have=new Set((await IH.all()).map(x=>String(x.id))),arch=await ARCH.map(),out=[];
    for(const r of L){const id=String(r.iid);if(have.has(id)||arch[id]){if(r.gone){delete r.gone;await DB.put('settings',r,true)}out.push(r)}
      else if(bin.has(id)){if(!r.gone){r.gone=1;await DB.put('settings',r,true)}}else if(r.gone)await DB.del('settings',r.id,true);else out.push(r)}
    return out.sort((a,b)=>b.at-a.at)},
  /* After an inspection is removed from this device to save space: the big Word report can be made again, the rest stays */
  async archived(iid){await DB.del('settings',this.id(iid,'word'),true)},
  async fresh(f){for(const r of await DB.pre('_rf-'))if(r.at<=f)await DB.del('settings',r.id,true)},
  /* ----- adding a finished file by hand ----- */
  choose:()=>new Promise(res=>{const n=document.createElement('input');n.type='file';n.accept='.pdf,.docx,application/pdf,'+RFILES.type('word');n.style.display='none';document.body.appendChild(n);n.onchange=()=>{const f=n.files[0];n.remove();res(f||null)};n.oncancel=()=>{n.remove();res(null)};n.click()}),
  async add(i,label){const f=await this.choose();if(!f)return;const pdf=/\.pdf$/i.test(f.name),word=/\.docx$/i.test(f.name);if(!pdf&&!word){toast('Pick a Word file (.docx) or a PDF.');return}
    if(!label){label=await RPT.askLabel(i,{kept:1});if(!label)return}
    /* read now: the file on the phone may be gone later */
    const blob=new Blob([await f.arrayBuffer()],{type:this.type(pdf?'pdf':'word')}),k='own-'+uid(),r=await this.keep(i,{k,label,name:f.name,blob,own:1});if(!r)return;toast('Added to View reports');if(pdf)await this.toDrive(i,k);if(['reports','insp','npma'].includes(S.view))rerender()},
  /* The print screen never gives the app the PDF, so after a PDF report it asks for the saved file (when Google Drive is on, RPT.offer asks instead) */
  offer(i){if(this.skip(i)||localGet('rfnoask')==='1')return;const o=document.createElement('div');o.className='overlay';
    o.innerHTML=`<div class="dialog" role="dialog" aria-modal="true"><b>Keep this PDF in View reports?</b><div>Pick the PDF you just saved, and it will be listed with your other reports.</div>
      <label class="row" style="gap:8px;align-items:center"><input type="checkbox" id="rf_no"> Don't ask again</label><div class="row"><button class="btn grow" data-x>Not now</button><button class="btn primary grow" data-ok>Pick the PDF</button></div></div>`;
    const shut=()=>{if(o.querySelector('#rf_no').checked)localSet('rfnoask','1');o.remove()};
    document.body.appendChild(o);o.querySelector('[data-x]').onclick=shut;o.querySelector('[data-ok]').onclick=()=>{shut();this.add(i,RN.is(i)?'Radon':'Inspection report')}},
  /* ----- opening ----- */
  async save(id){const r=await DB.get('settings',id);if(r)await saveBlob(r.name,r.blob,this.type(this.kind(r)))},
  async view(id){const r=await DB.get('settings',id);if(!r)return;const o=document.createElement('div');o.className='overlay rfview';
    o.innerHTML=`<div class="dialog" role="dialog" aria-modal="true" aria-label="${esc(r.name)}"><div class="row rfbar"><b class="grow">${esc(r.info.address||r.name)}</b><button type="button" class="btn small primary" data-s>${RFILES.verb()}</button><button type="button" class="btn small" data-x>Close</button></div><div class="rfpages"><div class="empty">Opening…</div></div></div>`;
    document.body.appendChild(o);o.addEventListener('click',e=>{if(e.target===o||e.target.closest('[data-x]'))o.remove();else if(e.target.closest('[data-s]'))this.save(id)});
    const box=o.querySelector('.rfpages');
    try{const L=await loadPdfJs(),pdf=await L.getDocument({data:await r.blob.arrayBuffer()}).promise;box.innerHTML='';
      for(let k=1;k<=Math.min(pdf.numPages,150)&&o.isConnected;k++){const pg=await pdf.getPage(k),v0=pg.getViewport({scale:1}),v=pg.getViewport({scale:Math.min(3,Math.max(1.6,box.clientWidth*Math.min(2.5,devicePixelRatio||1)/v0.width))}),c=document.createElement('canvas');c.width=Math.round(v.width);c.height=Math.round(v.height);c.setAttribute('role','img');c.setAttribute('aria-label','Page '+k);box.appendChild(c);
        await pg.render({canvasContext:c.getContext('2d'),viewport:v}).promise}}
    catch(e){console.warn('view report',e);box.innerHTML=`<div class="empty">This PDF can't be shown here. Tap ${RFILES.verb()} to open it.</div>`}},
  phone:()=>/Android|iPhone|iPad/i.test(navigator.userAgent)&&!!navigator.canShare,
  verb:()=>RFILES.phone()?'Share':'Download'};
const rfSize=n=>n>=1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';
/* S.rptI = {id,address}: only that inspection (opened from its own screen). S.rptK = '' | 'word' | 'pdf' */
async function vReports(){const one=S.rptI,here=one&&S.insp&&S.insp.id===one.id&&!RFILES.skip(S.insp);
  return topbar('View reports',one?one.address:'Saved Word and PDF reports')+`<main>
  ${one?`<div class="banner row" style="gap:8px;align-items:center"><span class="grow">Only <b>${esc(one.address||'this inspection')}</b></span><button type="button" class="btn small" data-rf="all">Show all reports</button></div>`:`<input type="search" id="rptq" data-rptq value="${esc(S.rptQ||'')}" placeholder="Address, client, date or kind of report" aria-label="Search reports">`}
  <div class="qchips" role="group" aria-label="Which files">${[['','All'],['word','Word'],['pdf','PDF']].map(([k,l])=>`<button type="button" class="qchip${(S.rptK||'')===k?' on':''}" data-rf="kind" data-k="${k}" aria-pressed="${(S.rptK||'')===k}">${l}</button>`).join('')}</div>
  <div id="rptres"><div class="empty">Loading…</div></div>
  ${here?'<button type="button" class="btn block" data-rf="add">+ Add a finished Word or PDF file</button>':''}
  <div class="muted">Each report made in the app is kept here on the device that made it. Changes you make in Word are not in the copy here: open the inspection's reports and add the finished file. ${RPT.on()?'PDFs in Google Drive show on every device with signal.':'To see PDFs on every device, turn on "Keep final report PDFs in Google Drive" in More.'}</div></main>`}
let rptT=null,rptN=0;
async function rptSearch(){const el=document.getElementById('rptres');if(!el)return;const n=++rptN,q=(S.rptQ||'').trim(),one=S.rptI,kd=S.rptK||'';let drive=[],note='';
  const mine=(await RFILES.list()).filter(r=>(!one||r.iid===one.id)&&(!kd||RFILES.kind(r)===kd)&&(!q||hasWords([r.info.address,r.info.city,r.info.client,r.info.date,fmtDate(r.info.date),r.label,r.name,RFILES.kind(r)].join(' '),q)));
  if(n!==rptN)return;
  const draw=()=>{const G=new Map(),grp=(id,p)=>{if(!G.has(id))G.set(id,{p,at:0,rows:[]});return G.get(id)};
    for(const r of mine){const g=grp(r.iid,{a:r.info.address,c:r.info.client,d:r.info.date});g.at=Math.max(g.at,r.at);g.rows.push({r})}
    for(const f of drive){const p=f.appProperties||{},g=grp(p.iid||f.id,{a:p.a||f.name.replace(/\.pdf$/i,''),c:p.c,d:p.d||(f.createdTime||'').slice(0,10)}),x=g.rows.find(y=>y.r&&y.r.pid&&!y.f&&y.r.label===p.l&&y.r.size===+f.size);if(x)x.f=f;else g.rows.push({f})}
    const L=[...G.entries()].sort((a,b)=>String(b[1].p.d||'').localeCompare(String(a[1].p.d||''))||b[1].at-a[1].at);
    const row=({r,f})=>{const pdf=!r||RFILES.kind(r)==='pdf',D=f?`data-fid="${esc(f.id)}" data-link="${esc(f.webViewLink||'')}"`:'';
      return `<div class="rfrow"><span class="rfk ${pdf?'pdf':'word'}">${pdf?'PDF':'Word'}</span><span class="grow"><b>${esc(r?r.label:(f.appProperties||{}).l||'Inspection report')}</b><br><span class="muted">${r?`${r.own?'Added':'Made'} ${esc(new Date(r.at).toLocaleString([],{dateStyle:'medium',timeStyle:'short'}))} · ${rfSize(r.size)}${f?' · also in Google Drive':''}`:`${rfSize(+f.size||0)} · in Google Drive`}</span></span>
       <span class="row rfb">${r?`${pdf?`<button type="button" class="btn small primary" data-rf="view" data-id="${esc(r.id)}">View</button>`:''}<button type="button" class="btn small${pdf?'':' primary'}" data-rf="save" data-id="${esc(r.id)}">${RFILES.verb()}</button>`:`<button type="button" class="btn small primary" data-a="rptopen" ${D}>Open</button>`}${f?`<button type="button" class="btn small" data-a="rptlink" ${D} aria-label="Copy the Google Drive link">Link</button>`:''}${r?`<button type="button" class="btn small" data-rf="del" data-id="${esc(r.id)}" data-x2="this file" title="Tap twice to remove" aria-label="Remove ${esc(r.name)}">&times;</button>`:''}</span></div>`};
    el.innerHTML=(L.length?`<div class="list">${L.map(([,g])=>`<div class="card rfcard"><div><div class="t" style="font-weight:650">${esc(g.p.a||'(no address)')}</div><div class="muted">${esc(fmtDate(g.p.d||''))}${g.p.c?' · '+esc(g.p.c):''}</div></div>${g.rows.map(row).join('')}</div>`).join('')}</div>`
      :`<div class="empty">${q?'No report matches. Try a street name, last name or date.':kd||one?'No saved '+(kd==='pdf'?'PDF':kd==='word'?'Word':'')+' reports here yet.':'No saved reports yet. Make a Word or PDF report and it shows up here.'}</div>`)+(note?`<div class="muted">${note}</div>`:'')};
  if(!RPT.on()||kd==='word'){draw();return}
  if(!navigator.onLine)note='No signal: PDFs that are only in Google Drive are not shown.';else if(!RPT.ready())note='Connect Google (More, Google and automations) to see the PDFs in Google Drive.';else if(!RPT.token())note='Google sign-in needed to see the PDFs in Google Drive. Tap the sync light, then come back.';
  if(note){draw();return}note='Looking in Google Drive…';draw();
  try{drive=await RPT.find(q,one&&one.id);note=''}catch(e){note='Google Drive: '+esc(e.message)}if(n===rptN)draw()}
/* Opens the list: every report, or only the open inspection's */
function openReports(i){S.rptQ='';S.rptK='';S.rptI=i&&!RFILES.skip(i)?{id:i.id,address:(i.info||{}).address||''}:null;go('reports')}
$app.addEventListener('click',async e=>{const b=e.target.closest('[data-rf]');if(!b)return;const a=b.dataset.rf;
  if(a==='open'){await saveInsp();openReports(S.insp)}
  else if(a==='all'){S.rptI=null;rerender()}
  else if(a==='kind'){S.rptK=b.dataset.k;rerender()}
  else if(a==='add')await RFILES.add(S.insp);
  else if(a==='view')await RFILES.view(b.dataset.id);
  else if(a==='save')await RFILES.save(b.dataset.id);
  else if(a==='del'){const r=await DB.get('settings',b.dataset.id);if(r&&await ask(`Remove "${r.name}" from View reports?${r.own?' This copy can\'t be brought back.':' You can make it again from the inspection.'} Files in your Downloads or Google Drive stay.`,'Remove')){await DB.del('settings',r.id,true);await rerender()}}});
