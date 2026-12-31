/* ---------- Backups ----------
   Phone: a reminder on the home screen when there are changes not backed up for a day, with one-tap backup.
   PC (Chrome/Edge): pick a folder once and a dated backup is written there automatically each day (keeps the last 14). */
const BK={
  can:()=>!EMBEDDED&&'showDirectoryPicker' in window,
  async dir(){try{const r=await DB.get('settings','_bkdir');return r&&r.h||null}catch(e){return null}},
  /* remembered until something is saved again (DB.w), so Home doesn't read every job and client each time */
  async lastChange(){if(this._lc!=null&&this._lcAt>DB.w)return this._lc;const at=Date.now();let t=0;for(const i of await IH.all())if(!i.example)t=Math.max(t,i.updatedAt||0,i._u||0);for(const x of await DB.view('templates'))t=Math.max(t,x._u||x.updatedAt||0);for(const k of ['clients','realtors','jobs','quotes','expenses','receipts'])for(const x of await DB.view(k))t=Math.max(t,x._u||0);this._lc=t;this._lcAt=at;return t},
  last:()=>+localGet('lastbackup')||0,
  mins:()=>+localGet('bkint')||10,
  remH:()=>+localGet('bkrem')||24,
  /* PC folder: due every N minutes when something changed */
  async dueAuto(){const l=BKS.full();/* a data-only file saved by hand doesn't stand in for the folder, which has the photos */return Date.now()-l>=this.mins()*60e3-5000&&(await this.lastChange())>Math.max(l,1)},
  /* Phone reminder to save a backup file */
  async due(){const l=this.last();return Date.now()-l>=this.remH()*3600e3&&((await this.lastChange())>Math.max(l,1)||await BKS.photosAtRisk())},
  async choose(){const h=await showDirectoryPicker({id:'fi-backups',mode:'readwrite'});await DB.put('settings',{id:'_bkdir',h},true);localSet('bkpaused','');await this.write(h);return h},
  async write(h){const ph=await h.getDirectoryHandle('photos',{create:true}),have=new Set();for await(const [n,e] of ph.entries())if(e.kind==='file')have.add(n);
    const idx=(await DB.get('settings','_bkph'))||{id:'_bkph',map:{}};let k=0;
    for(const id of await photoKeysAll()){const r=await DB.get('photos',id);if(!r||!r.blob)continue;const u=String(r._u||1),fn=bkPhName(id);if(have.has(fn)&&idx.map[id]===u)continue;
      const f=await ph.getFileHandle(fn,{create:true}),w=await f.createWritable();await w.write(await phLine(id,r));await w.close();idx.map[id]=u;if(++k%25===0)await DB.put('settings',idx,true)}
    if(k)await DB.put('settings',idx,true);
    const blob=await backupBlob('folder');const put=async n=>{const f=await h.getFileHandle(n,{create:true});const w=await f.createWritable();await w.write(blob);await w.close()};
    const name='field-inspector-backup latest.json';await put(name);
    if(localGet('bkday')!==today()){await put(`field-inspector-backup ${today()}.json`);localSet('bkday',today())}
    BKS.mark(true);
    const old=[];for await(const [n,e] of h.entries())if(e.kind==='file'&&/^field-inspector-backup \d{4}-\d{2}-\d{2}\.json$/.test(n))old.push(n);old.sort();
    for(const n of old.slice(0,-14))try{await h.removeEntry(n)}catch(e){}return name},
  /* Runs quietly; if the browser needs permission again, the home screen shows a one-tap button */
  async auto(){if(!this.can()||this.busy)return;const h=await this.dir();if(!h||!(await this.dueAuto()))return;this.busy=1;
    try{if((await h.queryPermission({mode:'readwrite'}))!=='granted'){if(localGet('bkpaused')!=='1'){localSet('bkpaused','1');if(S.view==='home')render()}return}
      await this.write(h);localSet('bkpaused','')}catch(e){console.warn('auto backup',e)}finally{this.busy=0}},
  async resume(){const h=await this.dir();if(!h)return this.choose();if((await h.requestPermission({mode:'readwrite'}))!=='granted')return;localSet('bkpaused','');const n=await this.write(h);toast('Backup saved: '+n)}
};
/* Restore points: small copies of inspections and templates kept inside the app (no photos), every N minutes when something changed.
   Newest 12 are kept, plus the last one of each of the past 7 days. Ids start with _ so sync and backups skip them. */
const SNAP={
  last:()=>+localGet('snaplast')||0,
  async list(){return (await DB.pre('_snap-')).sort((a,b)=>b.t-a.t)},
  /* only when, why and how many: a restore point holds whole inspections, so reading them all just to show the list was slow. They never change once made. */
  seen:new Map(),async brief(){const keys=DB.db?await DB.run('settings','readonly',o=>o.getAllKeys(IDBKeyRange.bound('_snap-','_snap-\uffff'))):(await this.list()).map(r=>r.id),out=[];
    for(const k of keys){let b=this.seen.get(k);if(!b){const r=DB.db?await DB.run('settings','readonly',o=>o.get(k)):DB.mem.settings.get(k);if(!r)continue;b={id:k,t:r.t,why:r.why,ni:(r.inspections||[]).length,nt:(r.templates||[]).length};this.seen.set(k,b)}out.push(b)}
    return out.sort((a,b)=>b.t-a.t)},
  /* Stress-test fix 6: a restore point keeps inspections changed in the last 90 days (older ones are safe in Google Drive and backups), not the whole archive each time */
  async take(why=''){const ins=[];for(const r of await IH.all())if(!r.example&&(r.updatedAt||0)>Date.now()-90*864e5){const i=await DB.get('inspections',r.id);if(i)ins.push(i)}const tpls=await DB.all('templates');const t=Date.now();
    await DB.put('settings',{id:'_snap-'+t,t,why,inspections:ins,templates:tpls},true);this.seen.set('_snap-'+t,{id:'_snap-'+t,t,why,ni:ins.length,nt:tpls.length});localSet('snaplast',String(t));await this.prune()},
  async prune(){const all=await this.brief(),keep=new Set(all.slice(0,12).map(r=>r.id)),days=new Set();
    for(const r of all){const d=new Date(r.t).toDateString();if(!days.has(d)&&Date.now()-r.t<7*86400e3){days.add(d);keep.add(r.id)}}
    for(const r of all)if(!keep.has(r.id))await DB.del('settings',r.id,true)},
  async auto(force){if(this.busy)return;const l=this.last();if(!force&&Date.now()-l<BK.mins()*60e3-5000)return;if((await BK.lastChange())<=l)return;
    this.busy=1;try{await this.take()}catch(e){console.warn('restore point',e)}finally{this.busy=0}},
  async restore(id){const r=await DB.get('settings',id);if(!r)throw new Error('That restore point is gone');
    await this.take('Before restoring');LHIST.clear();LHIST.skip();for(const x of r.templates||[])await DB.put('templates',x);for(const x of r.inspections||[])await DB.put('inspections',x);
    if(S.insp){const cur=(r.inspections||[]).find(i=>i.id===S.insp.id);if(cur)S.insp=cur}return r}
};
/* Google Drive backup: saves the same backup file to a "Field Inspector Backups" folder in the user's own Drive.
   Uses the Client ID from sync setup and only the drive.file permission (the app sees only files it made). */
const DBK={
  FOLDER:'Field Inspector Backups',
  on(){return localGet('gbk')==='1'&&!!Sync.cid()},
  token(){if(OG.on())return OG.token();try{const t=JSON.parse(localGet('gbtok')||'null');return t&&t.exp>Date.now()+60000?t.t:null}catch(e){return null}},
  last:()=>+localGet('gblast')||0,
  async connect(){if(OG.on()){if(!OG.token())await OG.connect();localSet('gbk','1');return}if(!Sync.cid())throw new Error('Add the Google Client ID first.');await Sync.loadGIS();
    const r=await new Promise((res,rej)=>{const tc=google.accounts.oauth2.initTokenClient({client_id:Sync.cid(),scope:'https://www.googleapis.com/auth/drive.file',
      callback:x=>x&&x.access_token?res(x):rej(new Error((x&&(x.error_description||x.error))||'Google sign-in failed')),
      error_callback:e=>rej(new Error(e&&e.type==='popup_closed'?'The Google window was closed before finishing.':'Google sign-in did not open. Allow pop-ups for this site and try again.'))});
      tc.requestAccessToken({prompt:localGet('gbk')==='1'?'select_account':'select_account consent'})});
    localSet('gbtok',JSON.stringify({t:r.access_token,exp:Date.now()+(+r.expires_in||3600)*1000}));localSet('gbk','1')},
  off(){localSet('gbk','');localSet('gbtok','');localSet('gbfolder','')},
  async api(path,o={}){const t=this.token();if(!t)throw Object.assign(new Error('Google sign-in expired'),{auth:1});
    const r=await gFetch('https://www.googleapis.com/'+path,{...o,headers:{Authorization:'Bearer '+t,...(o.headers||{})}});
    if(r.status===401){localSet('gbtok','');throw Object.assign(new Error('Google sign-in expired'),{auth:1})}
    if(!r.ok){let m='',why='';try{const er=(await r.json()).error||{};m=er.message||'';why=((er.errors||[])[0]||{}).reason||''}catch(e){}throw new Error(gPlain(r.status,m,why))}return r},
  q:s=>encodeURIComponent(s),
  async folder(){let id=localGet('gbfolder');if(id){try{const j=await (await this.api('drive/v3/files/'+id+'?fields=id,trashed')).json();if(!j.trashed)return id}catch(e){if(e.auth)throw e}}
    const j=await (await this.api('drive/v3/files?fields=files(id)&q='+this.q(`name='${this.FOLDER}' and mimeType='application/vnd.google-apps.folder' and trashed=false`))).json();
    id=j.files&&j.files[0]&&j.files[0].id;
    if(!id)id=(await (await this.api('drive/v3/files?fields=id',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:this.FOLDER,mimeType:'application/vnd.google-apps.folder'})})).json()).id;
    localSet('gbfolder',id);return id},
  async files(fid){const j=await (await this.api('drive/v3/files?pageSize=200&fields=files(id,name)&q='+this.q(`'${fid}' in parents and trashed=false`))).json();return j.files||[]},
  async put(fid,list,name,blob){const ex=list.find(x=>x.name===name);
    if(ex){await this.api('upload/drive/v3/files/'+ex.id+'?uploadType=media',{method:'PATCH',headers:{'Content-Type':'application/json'},body:blob});return}
    const B='fi'+uid();const body=new Blob([`--${B}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({name,parents:[fid]})}\r\n--${B}\r\nContent-Type: application/json\r\n\r\n`,blob,`\r\n--${B}--`]);
    await this.api('upload/drive/v3/files?uploadType=multipart&fields=id',{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+B},body})},
  async run(){const fid=await this.folder(),list=await this.files(fid),blob=await backupBlob('none');
    await this.put(fid,list,'field-inspector-backup latest.json',blob);
    if(localGet('gbday')!==today()){await this.put(fid,list,`field-inspector-backup ${today()}.json`,blob);localSet('gbday',today())}
    const old=list.map(x=>x.name).filter(n=>/^field-inspector-backup \d{4}-\d{2}-\d{2}\.json$/.test(n)).sort();
    for(const n of old.slice(0,-13)){const x=list.find(y=>y.name===n);try{await this.api('drive/v3/files/'+x.id,{method:'DELETE'})}catch(e){}}
    localSet('gblast',String(Date.now()))},
  async auto(){if(EMBEDDED||!this.on()||this.busy||!navigator.onLine||!this.token())return;const l=this.last();
    if(Date.now()-l<BK.mins()*60e3-5000||(await BK.lastChange())<=l)return;this.busy=1;
    try{await this.run()}catch(e){console.warn('drive backup',e)}finally{this.busy=0}}
};
/* ---------- Setup to-do list (Jacob 2026-12-17) ----------
   Top of More. Lists the setup steps still left. Steps the app can check mark themselves done; the rest (verify prices,
   templates, wording) are ticked by hand. "Not needed" hides an optional step. Hand ticks are kept in OFF.setup, synced
   with the office settings, and kept per company Google account: a newly linked account (or a sister company later)
   starts with a fresh list. Ticks made before any account was connected move to the first account that connects. */
const STK=()=>{try{return OG.on()&&OG.acct()?OG.acct().toLowerCase():'local'}catch(e){return 'local'}};
function stMarks(){const all=OFF.setup&&typeof OFF.setup==='object'?OFF.setup:(OFF.setup={}),k=STK();
  if(!all[k]){all[k]=k!=='local'&&all.local&&!all.local._moved?{...all.local}:{};if(k!=='local'&&all.local){all.local._moved=1;delete all[k]._moved}}return all[k]}
/* g: group, id, t: title, d: what it is, auto(): true when the app can tell it's done (undefined = tick by hand),
   opt: can be marked "Not needed", show(): only listed when true, go: [action, card id], note(): extra line when not done */
const SETUP=()=>{const c=autoCfg(),ppl=(()=>{try{return people2().filter(p=>p.name)}catch(e){return []}})();return [
  {g:'Google',id:'google',t:'Connect the company Google account',d:'Keeps jobs, clients and settings the same on every device and puts jobs on Google Calendar.',auto:()=>OG.on(),go:['o-offset','st-google'],done:()=>OG.acct()?'Connected as '+OG.acct():''},
  {g:'Google',id:'sync',t:'Sync inspections and photos on this device',d:'Do this once on each phone, tablet and computer.',auto:()=>Sync.on(),go:['o-offset','st-sync'],show:()=>OG.on()},
  {g:'Google',id:'pdf',t:'Keep final report PDFs in Google Drive',d:'Find any past report from any device.',auto:()=>RPT.on(),opt:1,go:['o-offset','st-pdf']},
  {g:'Company',id:'biz',t:'Company name, phone and email',d:'Printed on reports, invoices and client emails.',auto:()=>!!(REP.company&&REP.phone&&REP.email),go:['repset','st-biz']},
  {g:'Company',id:'logo',t:'Company logo',d:'On the report cover and invoices.',auto:()=>!!REP.logo,opt:1,go:['repset','st-logo']},
  {g:'Company',id:'tz',t:'Office time zone',d:'Job times on every device and in Google Calendar.',auto:()=>!!OFF.tz,go:['o-offset','st-tz']},
  {g:'Company',id:'insp',t:'Add the inspectors',d:'Each gets a color and their own Google Calendar.',auto:()=>(OFF.inspectors||[]).some(x=>(x.name||'').trim()),go:['o-offset','st-insp']},
  {g:'Company',id:'staff',t:'Add office staff',d:'Whoever answers the phones and books jobs.',auto:()=>(OFF.staff||[]).some(x=>(x.name||'').trim()),opt:1,go:['o-offset','st-staff']},
  {g:'Company',id:'pin',t:'A PIN for each person',d:'Each person logs in with their own PIN.',auto:()=>ppl.length>0&&ppl.every(p=>p.pinH),opt:1,go:['o-offset','pincard'],note:()=>{const n=ppl.filter(p=>!p.pinH).length;return ppl.length&&n?`${n} of ${ppl.length} ${ppl.length===1?'person has':'people have'} no PIN yet`:''}},
  {g:'Company',id:'delpin',t:'Delete PIN',d:'Asked before an inspection, a booked job or a template can be deleted.',auto:()=>!!REP.delPin,go:['repset','st-delpin']},
  {g:'Company',id:'maps',t:'Google Maps key',d:'Fills in driving miles and the travel fee by itself.',auto:()=>!!(OFF.mapsKey||'').trim(),opt:1,go:['o-offset','st-maps']},
  {g:'Scripts',id:'sign',t:'Set up email signing',d:'Clients sign the agreement from an email link.',auto:()=>ESIGN.on(),opt:1,go:['o-offset','st-sign']},
  {g:'Scripts',id:'auto',t:'Set up and enable automations',d:'Reminders with the fee, invoices, review requests and more go out on their own.',auto:()=>AUTO.ready(),opt:1,go:['o-offset','aucard'],note:()=>c.on&&!AUTO.ready()?'Turned on, but the script is not set up yet':''},
  {g:'Scripts',id:'review',t:'Google review link',d:'The link in the review request email.',auto:()=>!!(c.review.url||'').trim(),opt:1,show:()=>c.on&&c.review.on,go:['o-offset','aucard']},
  {g:'Scripts',id:'wreq',t:'Enable web booking requests',d:'Your website\'s "Request an inspection" form lands in the app.',auto:()=>WREQ.ready(),opt:1,go:['o-offset','st-wreq'],note:()=>WREQ.on()&&!WREQ.ready()?'Turned on, but the script is not set up yet':''},
  {g:'Scripts',id:'wform',t:'Put the request form on your website',d:'Tap Copy website form, then paste it into your website.',opt:1,show:()=>WREQ.ready(),go:['o-offset','st-wreq']},
  {g:'Check over',id:'prices',t:'Verify services and prices',d:'Prices, discounts, travel fee, age and size add-ons.',go:['o-pricing','st-svc']},
  {g:'Check over',id:'tpls',t:'Verify templates',d:'Sections, items and pre-typed comments.',go:['templates','']},
  {g:'Check over',id:'agree',t:'Verify the agreement wording',d:'What clients sign before the inspection.',go:['agrset','st-agree']},
  {g:'Check over',id:'rcpt',t:'Verify invoices and receipts',d:'Logo, colors, text and how to pay.',go:['o-rcset','']}
].filter(x=>!x.show||x.show())};
/* state of one step: 'auto' done, 'tick' done by hand, 'skip' not needed, '' still to do */
function stState(x,M){if(x.auto&&x.auto())return 'auto';const m=M[x.id];if(m&&m.skip&&x.opt)return 'skip';if(m&&!m.skip&&!x.auto)return 'tick';return ''}
function stList(){const M=stMarks(),L=SETUP().map(x=>({...x,st:stState(x,M),m:M[x.id]}));return {L,left:L.filter(x=>!x.st),M}}
const stDate=t=>new Date(t).toLocaleDateString([],{month:'short',day:'numeric'});
function stRow(x){const done=!!x.st,why=x.st==='auto'?(x.done&&x.done())||'Done':x.st==='tick'?`Checked${x.m.by?' by '+esc(x.m.by):''} ${stDate(x.m.at)}`:x.st==='skip'?'Not needed':'',nt=!done&&x.note&&x.note();
  const box=x.auto?`<span class="stbox${done?' on':''}" aria-hidden="true">${x.st==='skip'?'&ndash;':done?'&#10003;':''}</span>`
    :`<button type="button" class="stbox${done?' on':''}" data-a="st-tick" data-id="${x.id}" aria-pressed="${x.st==='tick'}" aria-label="${x.st==='tick'?'Checked, tap to undo':'Tap when checked'}">${x.st==='skip'?'&ndash;':done?'&#10003;':''}</button>`;
  return `<div class="strow${done?' done':''}">${box}<div class="grow"><b>${esc(x.t)}</b>${x.auto&&!done?' <span class="stauto">checks itself</span>':''}<div class="muted">${done?esc(why):esc(x.d)}${nt?`<br><span style="color:var(--warn)">${esc(nt)}</span>`:''}</div></div>
    <div class="stbtns">${!done?`<button class="btn small" data-a="${x.go[0]}" data-st="${x.go[1]}">Open</button>`:''}${x.opt&&!done?`<button class="linkbtn" data-a="st-skip" data-id="${x.id}">Not needed</button>`:''}${x.st==='skip'?`<button class="linkbtn" data-a="st-skip" data-id="${x.id}" data-undo="1">Undo</button>`:''}</div></div>`}
function setupCard(){if(!can('office'))return '';const {L,left}=stList(),n=L.length-left.length,pct=Math.round(n/L.length*100),open=S.stOpen,dn=L.filter(x=>x.st);
  const acct=STK()==='local'?'':` for <b>${esc(OG.acct())}</b>`;
  if(!left.length&&!open)return `<div class="card stcard" id="stcard"><div class="row" style="align-items:center"><span class="stbox on" aria-hidden="true">&#10003;</span><b class="grow">Setup is complete${acct}</b><button class="linkbtn" data-a="st-open">Show list</button></div></div>`;
  const grp=list=>{let g='',h='';for(const x of list){if(x.g!==g){g=x.g;h+=`<div class="stg">${esc(g)}</div>`}h+=stRow(x)}return h};
  const bar=`<div class="stbar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>`;
  /* Minimized (Jacob 2026-12-17): just the title, count and bar. Remembered on this device. */
  if(localGet('stmin')==='1')return `<div class="card stcard stmin" id="stcard"><button type="button" class="sthead" data-a="st-min" aria-expanded="false"><b class="grow" style="font-size:16px">&#9989; Setup to-do list</b><span class="muted">${left.length} step${left.length===1?'':'s'} left</span><span class="stchev" aria-hidden="true">Show &#9662;</span></button>${bar}</div>`;
  return `<div class="card stcard" id="stcard"><button type="button" class="sthead" data-a="st-min" aria-expanded="true" title="Minimize"><b class="grow" style="font-size:17px">&#9989; Setup to-do list</b><span class="muted">${n} of ${L.length} done</span><span class="stchev" aria-hidden="true">Hide &#9652;</span></button>
   ${bar}
   <div class="muted">Steps marked <i>checks itself</i> tick on their own when they're set up. Tap the box on the others once you've checked them. Kept${acct||' for this company'}; a newly linked Google account gets its own list.</div>
   ${left.length?grp(left):'<div class="muted" style="margin-top:8px">Everything is done.</div>'}
   ${dn.length?`<details data-det="st-done" ${OPEN.has('st-done')||!left.length?'open':''}><summary style="cursor:pointer;font-weight:600;margin-top:10px">Done (${dn.length})</summary>${grp(dn)}</details>`:''}
   ${!left.length?'<button class="linkbtn" data-a="st-open" style="margin-top:6px">Hide list</button>':''}</div>`}
function setupNudge(){if(!can('office'))return '';const {left}=stList();if(!left.length)return '';
  return `<div class="banner">Setup to-do list: <b>${left.length} step${left.length===1?'':'s'} left</b>. <button class="linkbtn" data-a="st-list" style="font-size:13px">Show the list</button></div>`}
/* "Open" goes to the right screen, then scrolls to the card and flashes it */
function stJump(id){if(!id)return;let n=0;const f=()=>{const el=document.getElementById(id);if(el&&el.offsetParent){el.scrollIntoView({block:"start"});scrollBy(0,-110);el.classList.add("flash");setTimeout(()=>el.classList.remove("flash"),1300);return}if(++n<30)setTimeout(f,80)};setTimeout(f,60)}
$app.addEventListener('click',async e=>{const b=e.target.closest('[data-st],[data-a^="st-"]');if(!b)return;const a=b.dataset.a;
  if(b.dataset.st!==undefined&&!a.startsWith('st-')){stJump(b.dataset.st);return}
  const M=stMarks(),id=b.dataset.id;
  switch(a){
  case 'st-here':stJump(b.dataset.st);break;
  case 'st-tick':{if(M[id]&&!M[id].skip)delete M[id];else M[id]={at:Date.now(),by:WHO()};await saveOff();await rerender();break}
  case 'st-skip':{if(b.dataset.undo)delete M[id];else M[id]={skip:1,at:Date.now(),by:WHO()};await saveOff();await rerender();break}
  case 'st-open':S.stOpen=!S.stOpen;await rerender();break;
  case 'st-min':localSet('stmin',localGet('stmin')==='1'?'0':'1');await rerender();break;
  case 'st-list':localSet('stmin','0');go('menu');stJump('stcard');break}});
/* ---------- Report PDFs in Google Drive (off by default: OFF.rptDrive, More > Keep final report PDFs in Google Drive) ----------
   An inspection can hold several PDFs (main report, radon, sewer scope, re-inspection…), each with a label.
   Each goes to a normal, visible Drive folder in the connected Google account: "Field Inspector Reports/<year>/<date> <address> - <label>.pdf".
   Only the drive.file permission is used, so the app sees only files it made. Reports are kept for good, so one can be opened
   years later from any device, even after the inspection and its photos were removed from the device.
   insp.pdfs=[{id,label,fid,name,size,link,at,by}] (older single insp.finalPdf is read as the first one).
   With no signal the file waits in settings/_rpq-<inspection id>-<pdf id> (this device only) and is sent later. */
const RPT_LABELS=['Inspection report','Radon','Sewer scope','Re-inspection','Septic','Mold','Water test','Termite / WDI','Pool & spa'];
const RPT={ROOT:'Field Inspector Reports',busy:false,
  on:()=>!!(typeof OFF!=='undefined'&&OFF.rptDrive),
  token:()=>DBK.token(),
  ready(){return !!(Sync.cid()&&(OG.on()||DBK.on()))},
  list(i){if(!i.pdfs&&i.finalPdf)i.pdfs=[{id:'p1',label:'Inspection report',...i.finalPdf}];return i.pdfs||[]},
  name(i,label){const I=i.info||{},cl=s=>String(s).replace(/[\\/:*?"<>|#%]+/g,' ').replace(/\s+/g,' ').trim(),a=cl(Array.isArray(I.address)?I.address.join(' '):String(I.address||''))||'inspection';
    const l=cl(label||'');return `${inf_date(i)} ${a}${l&&!/^inspection report$/i.test(l)?' - '+l:''}.pdf`},
  q:s=>encodeURIComponent(s),
  qs:s=>String(s).replace(/\\/g,'\\\\').replace(/'/g,"\\'"),
  async folder(name,parent){const key='rptf_'+(parent||'root')+'_'+name;let id=localGet(key);
    if(id){try{const j=await (await DBK.api('drive/v3/files/'+id+'?fields=id,trashed')).json();if(!j.trashed)return id}catch(e){if(e.auth)throw e}}
    const j=await (await DBK.api('drive/v3/files?fields=files(id)&q='+this.q(`name='${this.qs(name)}' and mimeType='application/vnd.google-apps.folder' and trashed=false`+(parent?` and '${parent}' in parents`:'')))).json();
    id=j.files&&j.files[0]&&j.files[0].id;
    if(!id)id=(await (await DBK.api('drive/v3/files?fields=id',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,mimeType:'application/vnd.google-apps.folder',...(parent?{parents:[parent]}:{})})})).json()).id;
    localSet(key,id);return id},
  props(i,label){const c=v=>(Array.isArray(v)?v.join(', '):String(v||'')).slice(0,90);const I=i.info||{};return {fi:'report',iid:String(i.id).slice(0,90),a:c(I.address),c:c(I.client),d:c(inf_date(i)),l:c(label)}},
  /* Resumable upload (reports are often 10-15 MB). Replacing keeps the same file, so a link already sent still works. */
  async upload(meta,blob,fid){const F='&fields=id,name,size,webViewLink';
    let loc='';try{const r=await DBK.api(`upload/drive/v3/files${fid?'/'+fid:''}?uploadType=resumable${F}`,{method:fid?'PATCH':'POST',headers:{'Content-Type':'application/json; charset=UTF-8','X-Upload-Content-Type':'application/pdf'},body:JSON.stringify(meta)});loc=r.headers.get('Location')||''}catch(e){if(e.auth)throw e}
    if(loc){const r=await gFetch(loc,{method:'PUT',headers:{'Content-Type':'application/pdf'},body:blob});if(r.ok)return r.json();if(r.status===401)throw Object.assign(new Error('Google sign-in expired'),{auth:1})}
    const B='fr'+uid(),body=new Blob([`--${B}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${B}\r\nContent-Type: application/pdf\r\n\r\n`,blob,`\r\n--${B}--`]);
    return (await DBK.api(`upload/drive/v3/files${fid?'/'+fid:''}?uploadType=multipart${F}`,{method:fid?'PATCH':'POST',headers:{'Content-Type':'multipart/related; boundary='+B},body})).json()},
  async pending(iid){return DB.pre('_rpq-'+iid+'-')},
  /* Picked file -> Drive now, or queued for later. pid = the PDF entry being replaced, or none for a new one. Returns 'sent' or 'queued'. */
  async add(i,file,label,pid){if(!file)return;if(!/\.pdf$/i.test(file.name||'')&&file.type!=='application/pdf')throw new Error('Pick a PDF (a file ending in .pdf).');
    if(!this.ready())throw new Error('Connect Google first (Office settings > Google).');
    const L=this.list(i),ex=pid&&L.find(x=>x.id===pid);label=(label||(ex&&ex.label)||'Inspection report').trim();pid=this.lastPid=ex?ex.id:'p'+uid();
    await DB.put('settings',{id:`_rpq-${i.id}-${pid}`,iid:i.id,pid,label,blob:file,size:file.size,name:this.name(i,label),props:this.props(i,label),year:inf_date(i).slice(0,4),fid:ex?ex.fid:'',at:Date.now()},true);
    if(!navigator.onLine||!this.token())return 'queued';
    try{await this.send(i.id,pid);return 'sent'}catch(e){if(e.auth||!navigator.onLine)return 'queued';throw e}},
  async send(iid,pid){const q=await DB.get('settings',`_rpq-${iid}-${pid}`);if(!q)return;
    let f;const meta={name:q.name,appProperties:q.props,mimeType:'application/pdf'};
    if(q.fid){try{f=await this.upload(meta,q.blob,q.fid)}catch(e){if(e.auth)throw e;f=null}}
    if(!f){const root=await this.folder(this.ROOT),yr=await this.folder(q.year||today().slice(0,4),root);f=await this.upload({...meta,parents:[yr]},q.blob)}
    const rec={id:pid,label:q.label,fid:f.id,name:f.name||q.name,size:+f.size||q.size,link:f.webViewLink||this.link(f.id),at:Date.now(),by:WHO()};
    const cur=S.insp&&S.insp.id===iid?S.insp:await DB.get('inspections',iid);
    if(cur){const L=this.list(cur),k=L.findIndex(x=>x.id===pid);if(k>=0)L[k]=rec;else L.push(rec);cur.pdfs=L;delete cur.finalPdf;cur.updatedAt=Date.now();await DB.put('inspections',cur)}
    else{const m=await ARCH.map();if(m[iid]){m[iid].pdf=m[iid].pdf||rec.fid;await ARCH.save(m)}}
    await DB.del('settings',`_rpq-${iid}-${pid}`,true);return rec},
  async remove(i,pid){const L=this.list(i),x=L.find(y=>y.id===pid);
    await DB.del('settings',`_rpq-${i.id}-${pid}`,true);
    if(x&&x.fid){if(!navigator.onLine||!this.token())await DB.put('settings',{id:'_rpdel-'+x.fid,fid:x.fid,at:Date.now()},true);
      else await this.trash(x.fid)}
    i.pdfs=L.filter(y=>y.id!==pid);delete i.finalPdf;i.updatedAt=Date.now();await DB.put('inspections',i)},
  trash(fid){return DBK.api('drive/v3/files/'+fid,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({trashed:true})})},
  async flush(){if(this.busy||EMBEDDED||!navigator.onLine||!this.token())return 0;this.busy=true;let n=0;
    try{for(const r of await DB.all('settings'))if(String(r.id).startsWith('_rpdel-')){try{await this.trash(r.fid);await DB.del('settings',r.id,true)}catch(e){console.warn('report remove',e);if(e.auth)break;if(/404|not found/i.test(e.message))await DB.del('settings',r.id,true)}}
    for(const r of await DB.pre('_rpq-')){try{await this.send(r.iid,r.pid);n++}catch(e){console.warn('report upload',e);if(e.auth)break}}}finally{this.busy=false}
    if(n&&['insp','home','reports'].includes(S.view))rerender();return n},
  /* Past reports: every PDF the app put in Drive, newest first. A search looks in the file name and the words inside the PDF. iid = one inspection's PDFs. */
  async find(q,iid){q=String(q||'').trim();let s=`appProperties has { key='fi' and value='report' } and trashed=false`;
    if(iid)s+=` and appProperties has { key='iid' and value='${this.qs(iid)}' }`;
    for(const w of q.split(/\s+/).filter(Boolean).slice(0,4))s+=` and (name contains '${this.qs(w)}' or fullText contains '${this.qs(w)}')`;
    const j=await (await DBK.api('drive/v3/files?pageSize=100&fields=files(id,name,size,createdTime,webViewLink,appProperties)'+(q?'':'&orderBy=createdTime desc')+'&q='+this.q(s))).json();
    const L=j.files||[];L.sort((a,b)=>((b.appProperties||{}).d||b.createdTime||'').localeCompare((a.appProperties||{}).d||a.createdTime||'')||(a.createdTime||'').localeCompare(b.createdTime||''));return L},
  /* Group Drive files into one entry per inspection */
  group(L){const G=new Map();for(const f of L){const p=f.appProperties||{},k=p.iid||f.id;if(!G.has(k))G.set(k,{p,files:[]});G.get(k).files.push(f)}const main=f=>/^inspection report$/i.test((f.appProperties||{}).l||'Inspection report')?0:1;
    for(const g of G.values()){g.files.sort((x,y)=>main(x)-main(y)||(x.createdTime||'').localeCompare(y.createdTime||''));g.p=g.files[0].appProperties||{}}return [...G.values()]},
  link:fid=>`https://drive.google.com/file/d/${fid}/view`,
  open(fid,link){window.open(link||this.link(fid),'_blank','noopener')},
  async copyLink(fid,link){try{await navigator.clipboard.writeText(link||this.link(fid));toast('Link copied. It opens for anyone signed in to the company Google account.')}catch(e){toast(link||this.link(fid))}},
  /* Ask for a label (new PDF only), then for the file. */
  async pick(i,pid){let label='';
    if(!pid){label=await this.askLabel(i);if(label===null)return}
    const inp=document.createElement('input');inp.type='file';inp.accept='.pdf,application/pdf';inp.style.display='none';document.body.appendChild(inp);
    inp.onchange=async()=>{const f=inp.files[0];inp.remove();if(!f)return;toast('Sending the PDF to Google Drive…');
      try{const r=await this.add(i,f,label,pid);toast(r==='sent'?'Saved in Google Drive, in Field Inspector Reports.':'No signal or Google sign-in needed. It will go to Drive later.')}catch(e){toast(e.message)}
      if(S.view==='insp')rerender()};inp.click()},
  /* kept: the file is already picked and stays in View reports */
  askLabel(i,{kept}={}){return new Promise(res=>{const used=new Set(this.list(i).map(x=>x.label));const first=!this.list(i).length;
    const o=document.createElement('div');o.className='overlay';
    o.innerHTML=`<form class="dialog"><b>What is this ${kept?'file':'PDF'}?</b>
     <div class="qchips">${RPT_LABELS.map(l=>`<button type="button" class="qchip${(first?l==='Inspection report':false)?' on':''}" data-l="${esc(l)}">${esc(l)}${used.has(l)?' ✓':''}</button>`).join('')}</div>
     <label class="f">Name<input type="text" id="rpl_t" value="${first?'Inspection report':''}" placeholder="Radon, sewer scope, re-inspection…"></label>
     <div class="muted">${kept?'This is how it shows in View reports.':'The name goes on the file in Drive, after the date and address.'}</div>
     <div class="row"><button type="button" class="btn grow" data-x>Cancel</button><button class="btn primary grow">${kept?'Save':'Pick the PDF'}</button></div></form>`;
    document.body.appendChild(o);const t=o.querySelector('#rpl_t');
    o.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{o.querySelectorAll('[data-l]').forEach(x=>x.classList.toggle('on',x===b));t.value=b.dataset.l});
    o.querySelector('[data-x]').onclick=()=>{o.remove();res(null)};
    o.querySelector('form').onsubmit=e=>{e.preventDefault();const v=t.value.trim();if(!v){toast('Pick or type a name');return}o.remove();res(v)}})},
  /* After the app's own PDF report: offer to put the saved file in Drive */
  offer(i){if(!this.on()||!this.ready()||i.example||i.test)return;const main=this.list(i).find(x=>/^inspection report$/i.test(x.label));const o=document.createElement('div');o.className='overlay';
    o.innerHTML=`<div class="dialog"><b>Put this report in Google Drive?</b><div>Pick the PDF you just saved. It goes to <b>${esc(this.ROOT)}</b> in Google Drive, so you can open it later from any device, even after the inspection is removed from this phone.</div>
     <div class="muted">${main?'This replaces the inspection report already saved for this inspection. The link stays the same. Other PDFs (radon, sewer scope…) are not touched.':'If you will proofread in Word first, tap Later and add the final PDF from the inspection screen.'}</div>
     <div class="row"><button class="btn grow" data-x>Later</button><button class="btn primary grow" data-ok>Pick the PDF</button></div></div>`;
    document.body.appendChild(o);o.querySelector('[data-x]').onclick=()=>o.remove();
    o.querySelector('[data-ok]').onclick=async()=>{o.remove();if(main)return this.pick(i,main.id);
      const inp=document.createElement('input');inp.type='file';inp.accept='.pdf,application/pdf';inp.style.display='none';document.body.appendChild(inp);
      inp.onchange=async()=>{const f=inp.files[0];inp.remove();if(!f)return;toast('Sending the PDF to Google Drive…');try{const r=await this.add(i,f,'Inspection report');toast(r==='sent'?'Saved in Google Drive.':'It will go to Drive when there is signal.')}catch(e){toast(e.message)}if(S.view==='insp')rerender()};inp.click()}},
  /* Chooser for an inspection's PDFs (archived inspections and Past reports) */
  async choose(iid,files){if(!files){if(!navigator.onLine){toast('Needs signal');return}if(!this.token()){toast('Sign in to Google first (tap the sync light)');return}
      try{files=await this.find('',iid)}catch(e){toast(e.message);return}}
    if(!files.length){toast('No PDFs found in Drive for this inspection');return}
    if(files.length===1)return this.open(files[0].id,files[0].webViewLink);
    const o=document.createElement('div');o.className='overlay';const p=files[0].appProperties||{};
    o.innerHTML=`<div class="dialog"><b>${esc(p.a||'PDFs')}</b><div class="muted">${esc(fmtDate(p.d||''))}${p.c?' · '+esc(p.c):''}</div><div class="list">${files.map(f=>`<div class="li"><div class="grow"><div class="t">${esc((f.appProperties||{}).l||f.name)}</div><div class="muted">${(+f.size/1048576||0).toFixed(1)} MB</div></div>
      <div class="row" style="gap:6px;flex-wrap:nowrap"><button class="btn small" data-a="rptopen" data-fid="${esc(f.id)}" data-link="${esc(f.webViewLink||'')}">Open</button><button class="btn small" data-a="rptlink" data-fid="${esc(f.id)}" data-link="${esc(f.webViewLink||'')}">Link</button></div></div>`).join('')}</div>
      <button class="btn block" data-x>Close</button></div>`;
    document.body.appendChild(o);o.querySelector('[data-x]').onclick=()=>o.remove()}
};
/* Report PDFs card on the inspection screen */
async function rptCard(i){if(!RPT.on()||i.example||i.test||EMBEDDED)return '';
  if(!RPT.ready())return `<div class="card rptcard"><b>&#128196; Report PDFs in Google Drive</b><div class="muted">Connect Google first (Office settings, Google) to keep final PDFs in Drive.</div></div>`;
  const P=new Map((await RPT.pending(i.id)).map(q=>[q.pid,q])),L=[...RPT.list(i)];for(const [pid,q] of P)if(!L.some(x=>x.id===pid))L.push({id:pid,label:q.label,name:q.name,size:q.size,_new:1});
  const when=t=>new Date(t).toLocaleDateString([],{dateStyle:'medium'});
  const row=x=>{const q=P.get(x.id);return `<div class="li rptli" style="flex-wrap:wrap"><div class="grow" style="min-width:180px"><div class="t">${esc(x.label||'PDF')}</div>
    <div class="muted">${q?`<span class="pill warn">Waiting</span> goes to Drive when there is signal${RPT.token()?'':' and Google is signed in'}`:`<span class="pill ok">In Drive</span> ${(x.size/1048576).toFixed(1)} MB · ${esc(when(x.at))}`}</div></div>
    <div class="row" style="gap:6px;flex-wrap:wrap">${x._new?'':`<button class="btn small" data-a="rptopen" data-fid="${esc(x.fid)}" data-link="${esc(x.link||'')}">Open</button><button class="btn small" data-a="rptlink" data-fid="${esc(x.fid)}" data-link="${esc(x.link||'')}">Link</button>`}
    ${q?'<button class="btn small" data-a="rptretry">Send now</button>':''}<button class="btn small" data-a="rptrep" data-pid="${esc(x.id)}">Replace</button><button class="btn small" data-a="rptdel" data-pid="${esc(x.id)}" data-x2="this PDF" title="Tap twice to remove" aria-label="Remove">&#10005;</button></div></div>`};
  return `<div class="card rptcard"><b>&#128196; Report PDFs in Google Drive${L.length?` (${L.length})`:''}</b>
   ${L.length?`<div class="list">${L.map(row).join('')}</div>`:`<div class="muted">After proofreading, add the final PDF here, plus any others (radon, sewer scope, re-inspection). They are kept in Drive for good, even after the photos are removed from this device.</div>`}
   <button class="btn ${L.length?'':'primary '}block" data-a="rptadd">${L.length?'+ Add another PDF':'&#11014; Add the final PDF'}</button></div>`}
/* Backup indicator: last local and last cloud backup, shown on the home and inspection screens and refreshed every minute */
async function bkStatus(){if(EMBEDDED)return '';const chg=await BK.lastChange(),int=BK.mins()*60e3;
  const lvl=t=>!t?'bad':chg<=t?'ok':Date.now()-t<Math.max(2*int,15*60e3)?'ok':Date.now()-t<86400e3?'warn':'bad';
  let lt,lw;const dir=BK.can()?await BK.dir():null;
  if(dir){lt=BK.last();lw=localGet('bkpaused')==='1'?'Paused, tap to allow':lt?'Folder '+agoText(lt):'Not saved yet'}
  else if(BK.can()){lt=BK.last();lw='No folder chosen · '+(lt?'file '+agoText(lt):'tap to set up')}
  else{lt=SNAP.last();const f=BK.last();lw=(lt?'In app '+agoText(lt):'Not saved yet')+' · file '+(f?agoText(f):'never')}
  let ll=dir&&localGet('bkpaused')==='1'?'warn':lvl(lt);
  let cw,cl;if(!Sync.cid()){cw='Not set up yet';cl='na'}else if(!DBK.on()){cw='Off, tap to connect';cl='na'}else if(!DBK.token()){cw='Sign-in needed'+(DBK.last()?' · last '+agoText(DBK.last()):'');cl='warn'}else{cw=DBK.last()?'Drive '+agoText(DBK.last()):'Not saved yet';cl=lvl(DBK.last())}
  const it=(lab,w,l)=>`<button type="button" data-a="menu"><span class="bkdot ${l==='na'?'':l}"></span><span><b>${lab}</b>${esc(w)}</span></button>`;
  return syncTile()+it('Local backup',lw,ll)+it('Cloud backup',cw,cl)}
/* Sync light in the top bar: green = synced, yellow spinning circle = syncing, red = out of sync (failed, offline, waiting, sign-in needed). Tap to sync now. */
function slState(){const on1=Sync.on(),on2=OG.on();if(!on1&&!on2||EMBEDDED)return '';
  if(SGUARD.paused())return 'bad';
  if((on1&&Sync.state==='busy')||(on2&&(OS.busy||(!OG.token()&&RENEW.pending()))))return 'busy';
  /* Sign-in ran out while the app was closed: solid yellow, it renews by itself on the next tap */
  if(on2&&navigator.onLine&&!OG.token()&&!gAuthBad()&&!OS.err)return 'warn';
  const last=Math.max(on1?Sync.last():0,on2?OS.last():0);
  const bad=!navigator.onLine||!last||(on1&&((['error','wifi'].includes(Sync.state)||Sync.waiting)&&!(on2&&OS.part)||gAuthBad()))||(on2&&(OS.err&&!OS.part||(!OG.token()&&(RENEW.fail||!OG.acct()))||(OS.wifi&&!NET.ok('office'))));
  if(!bad&&on2&&OS.part)return 'warn';
  return bad?'bad':'ok'}
const slText=st=>SGUARD.paused()?SGUARD.msg:st==='warn'?(OG.on()?OG.label():Sync.label()):st==='busy'?'Syncing now':st==='ok'?'Synced':(OG.on()?OG.label():Sync.label());
/* On every screen (topbar). Gray = sync is off on this device; the tap then only says where to turn it on. */
const slAct=()=>OG.on()?'o-sync':Sync.on()?'syncnow':'slightoff';
const slTip=st=>st?slText(st):'Sync is off on this device',slAria=st=>slTip(st)+(st?'. Tap to sync now':'');
function slBtn(){if(EMBEDDED)return '';const st=slState();return `<button class="iconbtn slight ${st}" data-a="${slAct()}" data-slight aria-label="${esc(slAria(st))}" title="${esc(slTip(st))}"><i></i></button>`}
function slRefresh(){const st=slState();for(const b of document.querySelectorAll('[data-slight]')){b.className='iconbtn slight '+st;b.dataset.a=slAct();b.setAttribute('aria-label',slAria(st));b.title=slTip(st)}}
/* Sync tile: same colors as the top bar light. */
function syncTile(){const on1=Sync.on(),on2=OG.on();if(!on1&&!on2)return `<button type="button" data-a="menu"><span class="bkdot"></span><span><b>Sync</b>Off · saved on this device</span></button>`;
  let l,w;const busy=(on1&&Sync.state==='busy')||(on2&&OS.busy),err=(on1&&Sync.state==='error')||(on2&&OS.err),wifi=(on1&&!NET.ok('insp'))||(on2&&!NET.ok('office'));
  const auth=(on1||on2)&&gAuthBad(),wt=on1&&Sync.waiting?` · ${Sync.waiting} waiting`:'';
  const last=Math.max(on1?Sync.last():0,on2?OS.last():0);
  if(SGUARD.paused()){l='bad';w='Paused · unusually many requests · tap to resume'}
  else if(busy){l='busy';w=on1&&Sync.state==='busy'&&Sync.total?`Syncing ${Sync.done} of ${Sync.total}…`:'Syncing now…'}
  else if(err&&on2&&OS.part){l='warn';w='Weak signal · schedule synced '+agoText(OS.qlast())+' · the rest will follow'}
  else if(err){l='bad';w='Sync failed · tap to retry'}
  else if(!navigator.onLine){l='bad';w='Offline · syncs when signal returns'+wt}
  else if(wifi){l='bad';w='Waiting for Wi-Fi · tap to sync now'+wt}
  else if(auth){l='bad';w='Sign-in needed · tap to reconnect'}
  else if(on2&&!OG.token()){l=RENEW.pending()?'busy':'warn';w=RENEW.pending()?'Renewing Google sign-in…':'Sign-in renews on your next tap'+wt}
  else if(!last){l='bad';w='Not synced yet · tap to sync'}
  else{l=Date.now()-last<3600e3&&!wt?'ok':'warn';w='Synced '+agoText(last)+wt}
  return `<button type="button" data-a="${on2?'o-sync':'syncnow'}" aria-label="Sync status: ${esc(w)}"><span class="bkdot ${l}"></span><span><b>Sync</b>${esc(w)}</span></button>`}
async function bkStatusRefresh(){const els=document.querySelectorAll('[data-bkst]');if(!els.length)return;const h=await bkStatus();for(const el of els)el.innerHTML=h}
const bkTick=async()=>{await Promise.all([BK.auto(),SNAP.auto(),DBK.auto(),DRIVEQ.check()]);SPACE.check();bkStatusRefresh()};
const agoText=t=>{if(!t)return 'never';const m=Math.floor((Date.now()-t)/60e3);if(m<1)return 'just now';if(m<60)return m+' min ago';const h=Math.floor(m/60);if(h<24)return h+(h===1?' hour ago':' hours ago');const d=Math.floor(h/24);return d===1?'yesterday':d+' days ago'};
const whenText=t=>{const d=new Date(t),n=new Date();const tm=d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});if(d.toDateString()===n.toDateString())return 'Today '+tm;const y=new Date(n-86400e3);if(d.toDateString()===y.toDateString())return 'Yesterday '+tm;return d.toLocaleDateString([],{weekday:'short',month:'short',day:'numeric'})+' '+tm};
async function backupBanner(){if(EMBEDDED)return '';
  if(localGet('bkpaused')==='1'&&BK.can())return `<div class="banner row" style="gap:8px"><span class="grow">Automatic backups are paused until you allow the backup folder again.</span><button class="btn small primary" data-a="bkresume">Allow and back up</button></div>`;
  if(DBK.on()&&!DBK.token()&&!localGet('gbquiet'))return `<div class="banner row" style="gap:8px"><span class="grow">Google Drive backup needs a quick sign-in to keep going.</span><button class="btn small primary" data-a="gbconnect">Sign in</button></div>`;
  if(BK.can()&&localGet('bkpaused')!=='1'&&await BK.dir())return '';
  if(!(await BK.due()))return '';
  return `<div class="banner row" style="gap:8px"><span class="grow"><b>Back up your work.</b> Last backup: ${BKS.lastText()}. ${await BKS.note()||"A backup file keeps your inspections safe if this browser's data is ever cleared."}</span><button class="btn small primary" data-a="backup">Back up now</button></div>`}
/* Resolves to false only when the share screen was closed without sending the file anywhere */
const saveFile=(name,obj)=>saveBlob(name,new Blob([JSON.stringify(obj)],{type:'application/json'}),'application/json');
async function saveBlob(name,blob,type,direct){
  const file=new File([blob],name,{type});
  if(!direct&&!EMBEDDED&&navigator.canShare&&/Android|iPhone|iPad/i.test(navigator.userAgent)){
    try{if(navigator.canShare({files:[file]})){await navigator.share({files:[file],title:name});toast('File ready to send');return}}catch(e){if(e.name==='AbortError')return false}
  }
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();
  setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000);
  toast(EMBEDDED?'Saving files works in the installed app, not this preview':'Saved to Downloads: '+name);
}
/* ---------- Templates file: copy templates (with their pictures) and the comment library between devices ----------
   Jacob 2026-12-15: make the phone's templates match the PC's without moving inspections, clients or jobs. */
/* Every photo id a template points to (any string in it that is a photo on this device) */
function tplPidsIn(o,keys,out=new Set()){if(typeof o==='string'){if(keys.has(o))out.add(o)}else if(o&&typeof o==='object')for(const v of Object.values(o))tplPidsIn(v,keys,out);return out}
async function photoKeys(){if(!DB.db)return new Set([...DB.mem.photos.keys()].map(String));return new Set(((await DB.run('photos','readonly',o=>o.getAllKeys()))||[]).map(String))}
/* rows: [{id,name,sub,on}] → the ids left ticked, and whether the library box is ticked (null = Cancel) */
function tplPickAsk(title,msg,rows,libRow,ok){return new Promise(res=>{const o=document.createElement('div');o.className='overlay';
  const box=(attr,on,name,sub)=>`<label class="row" style="gap:10px;align-items:center;min-height:44px;flex-wrap:nowrap"><input type="checkbox" ${attr} ${on?'checked':''} style="width:22px;height:22px;flex:none"><span class="grow">${esc(name)}<br><span class="muted">${sub}</span></span></label>`;
  o.innerHTML=`<div class="dialog" role="dialog" aria-modal="true"><b>${esc(title)}</b><div class="muted">${msg}</div>
   ${rows.map(r=>box(`data-tp="${esc(r.id)}"`,r.on,r.name,r.sub)).join('')}${libRow?box('data-tplib',libRow.on,libRow.name,libRow.sub):''}
   <div class="row"><button class="btn grow" data-x="0">Cancel</button><button class="btn grow primary" data-x="1">${esc(ok)}</button></div></div>`;
  o.addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(!b&&e.target!==o)return;
    const pick=b&&b.dataset.x==='1'?{ids:[...o.querySelectorAll('[data-tp]:checked')].map(x=>x.dataset.tp),lib:!!o.querySelector('[data-tplib]:checked')}:null;o.remove();res(pick)});
  document.body.appendChild(o)})}
const tplSub=t=>`${(t.sections||[]).length} sections · ${(t.sections||[]).reduce((n,s)=>n+(s.items||[]).length,0)} items`;
async function tplShare(){const tpls=(await DB.all('templates')).filter(t=>!String(t.id).startsWith('_')).sort((a,b)=>a.name.localeCompare(b.name)),L=await libGet(),ln=L.groups.reduce((n,g)=>n+g.comments.length,0);
  if(!tpls.length){toast('No templates to share');return}
  const pick=await tplPickAsk('Share templates','Pick what goes in the file. Then open the file on your other device.',tpls.map(t=>({id:t.id,name:t.name,sub:tplSub(t),on:true})),ln?{name:'Comment library',sub:ln+' comments',on:true}:null,'Make file');
  if(!pick||(!pick.ids.length&&!pick.lib))return;toast('Making templates file…');
  const chosen=tpls.filter(t=>pick.ids.includes(t.id)),keys=await photoKeys(),pids=new Set();for(const t of chosen)tplPidsIn(t,keys,pids);
  const photos={};for(const id of pids){const r=await DB.get('photos',id);if(r&&r.blob)photos[id]=await photoOut(r)}
  const d={format:'field-inspector/templates',version:1,exportedAt:new Date().toISOString(),from:/Android|iPhone|iPad/i.test(navigator.userAgent)?'phone':'computer',templates:chosen,photos,...(pick.lib?{cmtlib:L}:{})};
  await saveBlob(`field-inspector-templates ${today()}.json`,new Blob([JSON.stringify(d)],{type:'application/json'}),'application/json')}
async function tplImport(d,putPhotos){const mine=(await DB.all('templates')).filter(t=>!String(t.id).startsWith('_')),T=(d.templates||[]).filter(t=>t&&t.id&&Array.isArray(t.sections));
  if(!T.length&&!d.cmtlib){toast('That templates file is empty.');return}
  /* Same template on this device: same id, or else same name. Mark a row "newer here" and leave it unticked when this device's copy was changed later. */
  const match=t=>mine.find(x=>x.id===t.id)||mine.find(x=>x.name===t.name);
  const body=t=>{const x={...t};for(const k of ['id','updatedAt','_u','_base','masterId'])delete x[k];return JSON.stringify(x)};
  const rows=T.map(t=>{const m=match(t),same=m&&body(m)===body(t);
    return {id:t.id,name:t.name,on:!same,sub:tplSub(t)+' · '+(!m?'new on this device':same?'already the same on this device':'replaces the one on this device')}});
  const ln=d.cmtlib&&Array.isArray(d.cmtlib.groups)?d.cmtlib.groups.reduce((n,g)=>n+(g.comments||[]).length,0):0;
  const pick=await tplPickAsk('Open templates file',`From ${d.from==='phone'?'a phone':'a computer'}${d.exportedAt?', made '+esc(new Date(d.exportedAt).toLocaleString()):''}. Ticked templates replace the ones here with the same name. Inspections already started keep their own copy.`,rows,d.cmtlib?{name:'Comment library',sub:ln+' comments · replaces the one on this device',on:true}:null,'Copy in');
  if(!pick||(!pick.ids.length&&!pick.lib))return;
  const chosen=T.filter(t=>pick.ids.includes(t.id)),idMap={};
  for(const t of chosen){const m=match(t);if(m&&m.id!==t.id)idMap[t.id]=m.id}
  /* Pictures the chosen templates use */
  const need=new Set(Object.keys(d.photos||{})),pids=new Set();for(const t of chosen)tplPidsIn(t,need,pids);
  await putPhotos(Object.fromEntries([...pids].map(id=>[id,d.photos[id]])));
  for(const t0 of chosen){const t=JSON.parse(JSON.stringify(t0));
    /* keep this device's id, so working copies here still point to their master */
    if(idMap[t.id])t.id=idMap[t.id];if(t.masterId&&idMap[t.masterId])t.masterId=idMap[t.masterId];
    for(const x of mine)if(x.id!==t.id&&x.name===t.name&&!Object.values(idMap).includes(x.id))await DB.del('templates',x.id);
    await DB.put('templates',t)}
  if(pick.lib&&d.cmtlib)await DB.put('settings',{...JSON.parse(JSON.stringify(d.cmtlib)),id:'cmtlib'});
  toast(`Copied ${chosen.length} template${chosen.length===1?'':'s'}${pick.lib&&d.cmtlib?' and the comment library':''}`);
  S.stack=[];S.view='home';go('templates')}
async function importFile(f){
  try{f=await BKPW.open(f)}catch(e){await pick('Backup not opened',(e.message||String(e))+' Nothing was changed.',[['ok','OK','primary']]);return}if(!f)return;
  let d;try{d=JSON.parse(await firstLine(f))}catch(e){if(f.locked){await pick('Backup not opened',(e.message||String(e))+' Nothing was changed.',[['ok','OK','primary']]);return}toast('That file is damaged, cut off, or not a Field Inspector file. Nothing was changed.');return}
  if(!d||typeof d!=='object'){toast('That file is not a Field Inspector file.');return}
  const putPhotos=async ph=>{for(const [id,v] of Object.entries(ph||{})){
    const rec=typeof v==='string'?{id,blob:await dataURLToBlob(v)}:{id,blob:await dataURLToBlob(v.d),orig:v.o?await dataURLToBlob(v.o):undefined,marks:v.m};
    await DB.put('photos',rec);const u=urlCache.get(id);if(u){URL.revokeObjectURL(u);urlCache.delete(id)}}};
  if(d.format==='field-inspector/templates'){await tplImport(d,putPhotos);return}
  if(d.format==='field-inspector/combine'){if(d.inspection)await SHR.receive(d);else toast('That file is damaged. Nothing was changed.');return}
  if(d.format==='field-inspector/inspection'&&d.handoff&&d.inspection){await hoImport({...d,putPhotos});S.stack=[];S.view='home';render();return}
  if(d.format==='field-inspector/inspection'){
    if(!recOK('inspections',d.inspection)||d.inspection.id==null){toast('That inspection file is damaged. Nothing was changed.');return}
    const ex=await DB.get('inspections',d.inspection.id);
    if(ex&&ex.updatedAt>d.inspection.updatedAt&&!(await ask('This device has a newer copy of this inspection. Replace it with the file?','Replace')))return;
    await putPhotos(d.photos);await DB.put('inspections',d.inspection);toast(ex?'Inspection updated':'Inspection added');
  }else if(d.format==='field-inspector/backup'){
    try{await restoreFlow(d,d.version===2?await phFromFile(f):phFromV1(d))}catch(e){await pick('Backup not restored',e.message||String(e),[['ok','OK','primary']])}return
  }else{toast('That file is not an inspection file.');return}
  S.stack=[];S.view='home';render();
}

$app.addEventListener('click',async e=>{
  const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;if(S.savePending)HIST.note();/* what was typed just before is its own undo step */UNDO.before(a);
  switch(a){
  case 'hundo':await UR.go(true);break;
  case 'hredo':await UR.go(false);break;
  case 'back':await saveInsp();if(['insp','sec','info','agree'].includes(S.view))Sync.soon(1500);back();break;
  case 'menu':go('menu');break;
  case 'barmenu':await barMenu();break;
  case 'new':go('new');break;
  case 'create':{
    await USES.flush();const t=await DB.get('templates',document.getElementById('n_tpl').value);
    const info={};document.querySelectorAll('[data-info]').forEach(x=>info[x.dataset.info]=x.value.trim());info.city=CSZ.norm(info.city);
    if(!info.address){toast('Enter the property address first');document.getElementById('i_address').focus();return}
    if(DB.failed){toast('This device is not saving right now. Close the app fully and open it again.');return}
    {const na=normAddr(info.address),same=(await IH.all()).filter(x=>!x.example&&!x.conflictOf&&normAddr((x.info||{}).address)===na&&((x.info||{}).date===info.date||Date.now()-(x.createdAt||x.updatedAt||0)<60*864e5)).sort((a,b)=>b.updatedAt-a.updatedAt);
     if(same.length){const x=same[0];const c=await pick('Already started?',`There is already an inspection for ${x.info.address}${x.info.date?' on '+fmtDate(x.info.date):''}${x.info.client?' ('+x.info.client+')':''}.`,[['open','Open that one','primary'],['new','Start a new one anyway',''],['','Cancel','']]);
       if(c==='open'){S.insp=await DB.get('inspections',x.id);S.stack=[{view:'home',sec:0}];S.view='insp';render();break}if(c!=='new')break}}
    if(info.inspector)localSet('inspector',info.inspector);
    let cal=null;if(CALI.on()&&(document.getElementById('n_cal')||{}).checked){if(!info.date)info.date=today();cal=await CALI.place(info);if(cal===null)break}
    const pk=await askSecs(t,info);if(!pk)break;if(pk.foundation&&!info.foundation)info.foundation=pk.foundation;
    S.insp={id:uid(),dev:devId(),templateName:t.name,info,notes:'',createdAt:Date.now(),updatedAt:Date.now(),
      library:JSON.parse(JSON.stringify(t.sections)),sections:pk.sections,...(pk.units?{units:pk.units}:{})};
    await CALI.put(S.insp,cal);S.stack=[{view:'home',sec:0}];S.view='insp';render();break}
  case 'open':S.foldFor=null;S.insp=await DB.get('inspections',b.dataset.id);if(S.insp.jobId&&!(S.insp.agreement&&S.insp.agreement.signedAt)){const jj=await DB.get('jobs',S.insp.jobId);if(jj){await linkAgree(jj);S.insp=await DB.get('inspections',S.insp.id)}}go('insp');break;
  case 'cfopen':await saveInsp();S.insp=await DB.get('inspections',b.dataset.id);S.stack.pop();go('insp');break;
  case 'cfkeep':{const i=S.insp,orig=i.conflictOf||i.id;const all=await DB.all('inspections'),drop=all.filter(x=>x.id!==i.id&&(x.id===orig||x.conflictOf===orig));
    if(!(await ask(`Keep this version and delete the other${drop.length>1?' '+drop.length:''}? Photos only in the other version are deleted.`,'Keep this one',false)))break;
    LHIST.skip();const keep={...i,id:orig};delete keep.conflictOf;delete keep.conflictAt;const used=inspPhotoIds(keep);for(const x of all)if(x.id!==i.id&&!drop.includes(x))for(const p of inspPhotoIds(x))used.add(p);
    for(const x of drop)for(const p of inspPhotoIds(x))if(!used.has(p)){used.add(p);await DB.del('photos',p)}
    for(const x of drop)if(x.id!==orig)await DB.del('inspections',x.id);if(i.id!==orig)await DB.del('inspections',i.id);
    keep.updatedAt=Date.now();await DB.put('inspections',keep);S.insp=keep;Sync.soon(1500);await rerender();toast('Kept this version');break}
  case 'archone':{await saveInsp();if(Sync.on()&&Sync.waiting){toast('Sending to Google first…');await Sync.run()}
    try{const w=await ARCH.why(S.insp);if(w){toast(w);break}if(!(await ask('Remove this inspection and its photos from this device? It stays in Google Drive, and you can download it again from the home screen.','Remove',false)))break;
      await ARCH.put(S.insp);S.insp=null;S.stack=[];S.view='home';render();toast('Removed from this device. It is still in Google Drive.')}catch(e){toast(e.message)}break}
  case 'unarch':{if(!navigator.onLine){toast('Needs signal to download');break}if(!Sync.on()){toast('Turn on inspection sync first');break}
    const id=b.dataset.id;const i=await BUSY.wrap('Downloading from Google Drive…',()=>ARCH.fetch(id));if(i){S.insp=i;go('insp')}else{toast(Sync.state==='auth'?'Sign in to Google first (tap ⟳), then try again':'Could not download it. Try again with better signal.');await rerender()}break}
  case 'rptadd':if(S.insp)await RPT.pick(S.insp);break;
  case 'rptrep':if(S.insp)await RPT.pick(S.insp,b.dataset.pid);break;
  case 'rptdel':{const x=RPT.list(S.insp).find(y=>y.id===b.dataset.pid);if(!(await ask(`Remove "${(x&&x.label)||'this PDF'}" from this inspection?${x&&x.fid?' It moves to the Google Drive trash, where it can be brought back for 30 days.':''}`,'Remove')))break;
    try{await RPT.remove(S.insp,b.dataset.pid);toast(navigator.onLine&&RPT.token()?'Removed':'Removed. Google Drive is updated when signal returns.')}catch(e){toast(e.message)}await rerender();break}
  case 'rptarch':await RPT.choose(b.dataset.id);break;
  case 'rptretry':{if(!navigator.onLine){toast('Still no signal');break}if(!RPT.token()){toast('Sign in to Google first (tap the sync light)');break}toast('Sending…');const n=await RPT.flush();toast(n?'Saved in Google Drive':'Not sent yet. Try again in a moment.');await rerender();break}
  case 'rptopen':RPT.open(b.dataset.fid,b.dataset.link);break;
  case 'rptlink':await RPT.copyLink(b.dataset.fid,b.dataset.link);break;
  case 'reports':openReports();break;
  case 'archmore':OPEN.add(b.dataset.k+'all');await rerender();break;
  case 'freeup':{if(!Sync.on()){toast('Turn on inspection sync first');break}toast('Checking…');if(Sync.waiting)await Sync.run();const d=ARCH.days()||30;const cut=Date.now()-d*864e5;let n=0,skip=0;
    for(const i of await DB.all('inspections')){if(i.example||(i.updatedAt||0)>cut)continue;if(await ARCH.why(i)){skip++;continue}await ARCH.put(i);n++}
    toast(n?`Removed ${n} inspection${n===1?'':'s'} older than ${d} days. They are still in Google Drive.`:`Nothing older than ${d} days to remove${skip?` (${skip} not sent to Google yet)`:''}.`);await rerender();break}
  case 'sec':S.sec=+b.dataset.ix;go('sec');break;
  case 'mfgo':{S.sec=+b.dataset.ix;go('sec');const id=b.dataset.item;if(id)setTimeout(()=>{const el=document.getElementById('it_'+id);if(el){itFold(findItem(id),false);scrollTo(0,el.getBoundingClientRect().top+scrollY-(document.querySelector('.top')?.offsetHeight||56)-12);el.style.outline='3px solid var(--warn)';setTimeout(()=>el.style.outline='',2500)}},250);break}
  case 'mfok':S.insp.mergeFlags=(S.insp.mergeFlags||[]).filter(f=>f.i!==b.dataset.item);if(!S.insp.mergeFlags.length)delete S.insp.mergeFlags;await saveInsp();await rerender();break;
  case 'mfdone':delete S.insp.mergeFlags;await saveInsp();await rerender();toast('Marked as checked');break;
  case 'info':go('info');break;
  case 'report':go('report');break;
  case 'proof':await saveInsp();S.pfY=null;go('proof');break;
  case 'pfph':case 'pfcm':case 'pfit':case 'pfsec':case 'pfnp':case 'pfsplit':case 'pftidy':case 'pfzoom':case 'pfspell':case 'pfsp':case 'pfspnext':await pfAct(a,b);break;
  case 'iclsel':{const x=(S.clm||[])[+b.dataset.ix];if(!x)break;
    for(const [k,v] of [['client',x.name],['phone',x.phone],['email',x.email]]){const el=document.getElementById('i_'+k);if(!el||!v)continue;el.value=v;el.classList.remove('blank');if(k==='client')FLN.paint(el);if(S.view==='info')S.insp.info[k]=v;const r=document.getElementById('fo_'+k);if(r)r.innerHTML=chipRow(k,v)}
    if(S.view==='info')saveInspSoon();const el=document.getElementById('clsugg');if(el)el.innerHTML='';toast('Filled in '+x.name);break}
  case 'mic':{if(!SRec){toast('Voice typing is not available in this browser');break}const id=b.dataset.t;if(VOICE.t===id&&VOICE.rec){VOICE.stop();break}VOICE.start(id);break}
  case 'prevadd':{const it=findItem(b.dataset.item),p=(it.prev||[])[+b.dataset.pi];if(!p)break;it.picked=it.picked||[];const ix=it.picked.findIndex(x=>x.text===p.text);
    if(ix>=0)it.picked.splice(ix,1);else{const c=(it.comments||[]).map(cm).find(c=>c.t===p.text);it.picked.push({id:uid(),text:p.text,...(p.st||(c?sty(c):{color:'',hl:''}))})}
    await saveInsp();await rerender();break}
  case 'mvphoto':{const from=findItem(b.dataset.item),pid=b.dataset.pid,i=S.insp;const o=document.createElement('div');o.className='overlay';
    o.innerHTML=`<form class="dialog"><b>Move this photo to</b><select id="mv_to" style="width:100%">${i.sections.map((s,si)=>`<optgroup label="${esc(s.name)}"><option value="sp-${s.id}" ${from.id==='sp-'+s.id?'disabled':''}>&#128247; Section photos${from.id==='sp-'+s.id?' (here now)':''}</option>${prnSec(s).items.map(it=>`<option value="${it.id}" ${it.id===from.id?'disabled':''}>${esc(it.name)}${it.id===from.id?' (here now)':''}</option>`).join('')}</optgroup>`).join('')}</select>
     <div class="row"><button type="button" class="btn grow" data-x>Cancel</button><button class="btn primary grow">Move</button></div></form>`;
    document.body.appendChild(o);const sel=o.querySelector('#mv_to');const nx=from&&!from.secph&&prnSec(i.sections[S.sec]).items[prnSec(i.sections[S.sec]).items.findIndex(x=>x.id===from.id)+1];if(nx)sel.value=nx.id;
    o.querySelector('[data-x]').onclick=()=>o.remove();
    o.querySelector('form').onsubmit=async ev=>{ev.preventDefault();const to=findItem(sel.value);o.remove();if(!to||to===from)return;from.photos=(from.photos||[]).filter(x=>x!==pid);to.photos=[...(to.photos||[]),pid];const cs=i.sections[S.sec];if(!(to.secph?to.id==='sp-'+cs.id:cs.items.includes(to)))hpUnlink(pid);await saveInsp();await rerender();toast('Photo moved to '+to.name)};break}
  case 'reinsp':{const old=S.insp;if(!(await ask(`Start a new inspection of ${old.info.address||'this house'} for a new client? It copies the property details and room layout only. No client or agent info, no ratings, comments or photos. Last time's defects show on each item to re-verify.`,'Start new inspection',false)))break;
    await saveInsp();const ni=reInspFrom(old),cal=CALI.on()?await CALI.place(ni.info):null;if(cal===null&&CALI.on())break;S.insp=ni;await CALI.put(ni,cal);S.stack=[{view:'home',sec:0}];S.view='insp';await render();scrollTo(0,0);toast(`New inspection started${ni.jobId?', and it is on the calendar':''}. Fill in the client and today\'s details.`);break}
  case 'o-route':S.route=S.route||{day:today(),who:localGet('myinsp')||''};go('route');break;
  case 'rtday':{const R=S.route;if(b.dataset.v==='0')R.day=today();else{const d=parseYmd(R.day);d.setDate(d.getDate()+ +b.dataset.v);R.day=ymd(d)}await rerender();break}
  case 'rtwho':S.route.who=b.dataset.id;await rerender();break;
  case 'print':case 'pdf':if(S.insp&&!(await finishCheck(S.insp)))break;await saveInsp();try{await exportPDF(S.insp)}catch(err){console.error(err);toast('PDF failed: '+err.message)}break;
  case 'prev':case 'next':await saveInsp();if(a==='next'&&S.sec>=S.insp.sections.length-1){back();scrollTo(0,0);break}S.sec+=a==='next'?1:-1;render();scrollTo(0,0);break;
  case 'secdone':await saveInsp();back();scrollTo(0,0);break;
  case 'rate':{const it=findItem(b.dataset.item);it.rating=it.rating===b.dataset.r?'':b.dataset.r;await itRedraw(it);await saveInsp();break}
  case 'delphoto':{const it=findItem(b.dataset.item);it.photos=it.photos.filter(p=>p!==b.dataset.pid);hpUnlink(b.dataset.pid);await DB.del('photos',b.dataset.pid);await saveInsp();render();break}
  case 'additem':{const L=S.insp.sections[S.sec].items;const inp=document.getElementById('newitem');const n=inp.value.trim();if(!n)return;L.push({id:uid(),name:n,rating:'',notes:'',photos:[],adhoc:true});itFold(L[L.length-1],false);await saveInsp();render();break}
  case 'mat':{const it=findItem(b.dataset.item),v=b.dataset.v,was=optSnap(it);it.mat=it.mat||[];it.mat=it.mat.includes(v)?it.mat.filter(x=>x!==v):[...it.mat,v];optSync(it,was);if((it.comments||[]).some(c=>c.mg)){await itRedraw(it);await saveInsp();break}await saveInsp();const mt=document.getElementById('mt_'+it.id);if(mt)mt.innerHTML=matChips(it);break}
  case 'msel':{const it=findItem(b.dataset.item),r=b.dataset.r,v=b.dataset.v,was=optSnap(it);it.msel=it.msel||{};const a=it.msel[r]||[];it.msel[r]=a.includes(v)?a.filter(x=>x!==v):[...a,v];optSync(it,was);if((it.comments||[]).some(c=>c.mg)){await itRedraw(it);await saveInsp();break}await saveInsp();
    const el=document.getElementById('mr_'+it.id);if(el)el.innerHTML=mrowChips(it);break}
  case 'rowmenu':rowMenu(b.dataset.item,b.dataset.r);break;
  case 'plrowdel':{const it=findItem(b.dataset.item),rid=b.dataset.r;if(!it)break;it.mrows=mrowsOf(it).filter(x=>x.id!==rid);if(it.msel)delete it.msel[rid];if(it.plate&&String(rid).startsWith('pl_'))delete it.plate[rid.slice(3)];await saveInsp();const y=scrollY;await render();scrollTo(0,y);break}
  case 'mseladd':{const it=findItem(b.dataset.item),rid=b.dataset.r,row=mrowsOf(it).find(x=>x.id===rid);if(!row)break;const v=((await promptText('Add an option to '+(row.name||'this row'),'e.g. 200 amp','Saved to this item in the template too.'))||'').trim();if(!v)break;const was=optSnap(it);
    if(!(row.opts||[]).includes(v))row.opts=[...(row.opts||[]),v];it.msel=it.msel||{};it.msel[rid]=[...new Set([...(it.msel[rid]||[]),v])];optSync(it,was);
    const base=baseName(S.insp.sections.find(s=>s.items.includes(it))||{name:''});const inSecs=secs=>{const ts=(secs||[]).find(x=>x.name===base);const ti=ts&&ts.items.find(x=>x.name===itemBase(it));const to=row.of&&ti&&!mrowsOf(ti).some(x=>x.id===rid)?row.of:rid;if(ti&&to==='m'){if(matsOf(ti).includes(v))return false;ti.mats=[...matsOf(ti),v];return true}const tr=ti&&mrowsOf(ti).find(x=>x.id===to);if(tr&&!(tr.opts||[]).includes(v)){tr.opts=[...(tr.opts||[]),v];return true}};
    inSecs(S.insp.library);const t=(await DB.all('templates')).find(x=>x.name===S.insp.templateName);if(t&&!t.locked&&inSecs(t.sections)){HIST.tpl=true;await DB.put('templates',t)}
    await saveInsp();await rerender();toast(`"${v}" added`);break}
  case 'matedit':{const prev=S.matEdit;S.matEdit=prev===b.dataset.item?null:b.dataset.item;for(const id of new Set([prev,b.dataset.item]))if(id&&document.getElementById('mt_'+id))document.getElementById('mt_'+id).innerHTML=matChips(findItem(id));break}
  case 'matdel':{const it=findItem(b.dataset.item),v=b.dataset.v,was=optSnap(it);await matApply(it,l=>l.filter(x=>x!==v));it.mat=(it.mat||[]).filter(x=>x!==v);optSync(it,was);await saveInsp();if((it.comments||[]).some(c=>c.mg)){await rerender();break}{const mt=document.getElementById('mt_'+it.id);if(mt)mt.innerHTML=matChips(it)}break}
  case 'matadd':{const it=findItem(b.dataset.item);const o=document.createElement('div');o.className='overlay';
    o.innerHTML=`<form class="dialog"><label class="f">New material / type for ${esc(itemBase(it))}<input type="text" id="newmat" placeholder="e.g. Fiber cement"></label>
     <div class="muted">Saved to your template, so it shows on every future inspection.</div>
     <div class="row"><button type="button" class="btn grow" data-x>Cancel</button><button class="btn primary grow">Add</button></div></form>`;
    document.body.appendChild(o);const ip=o.querySelector('input');ip.focus();o.querySelector('[data-x]').onclick=()=>o.remove();
    o.querySelector('form').onsubmit=async ev=>{ev.preventDefault();const v=ip.value.trim();o.remove();if(!v)return;
      const was=optSnap(it);await matApply(it,l=>l.includes(v)?l:[...l,v]);it.mat=[...new Set([...(it.mat||[]),v])];optSync(it,was);await saveInsp();if((it.comments||[]).some(c=>c.mg))await rerender();else{const mt=document.getElementById('mt_'+it.id);if(mt)mt.innerHTML=matChips(it)}toast(`"${v}" added`)};break}
  case 'loc':{const it=findItem(b.dataset.item),v=b.dataset.v;it.loc=it.loc||[];it.loc=it.loc.includes(v)?it.loc.filter(x=>x!==v):[...it.loc,v];await saveInsp();locPaint(it);break}
  case 'locedit':{const prev=S.locEdit;S.locEdit=prev===b.dataset.item?null:b.dataset.item;for(const id of new Set([prev,b.dataset.item]))if(id&&document.getElementById('lc_'+id))locPaint(findItem(id));break}
  case 'locdel':{const it=findItem(b.dataset.item),v=b.dataset.v;await locApply(it,l=>l.filter(x=>x!==v));it.loc=(it.loc||[]).filter(x=>x!==v);await saveInsp();locPaint(it);break}
  case 'locadd':{const it=findItem(b.dataset.item);const v=((await promptText(`New location tag for ${itemBase(it)}`,'e.g. Northeast corner','Saved to your template for this item, so it shows on every future inspection.'))||'').trim();if(!v)break;
    await locApply(it,l=>l.includes(v)?l:[...l,v]);it.loc=[...new Set([...(it.loc||[]),v])];await saveInsp();locPaint(it);toast(`"${v}" added`);break}
  case 'secedit':S.secEdit=!S.secEdit;render();break;
  case 'secup':{const x=S.insp.sections,k=+b.dataset.ix;if(k>0){[x[k-1],x[k]]=[x[k],x[k-1]];await saveInsp();await rerender()}break}
  case 'seccopy':{const k=+b.dataset.ix,s=S.insp.sections[k];if(!s)break;const ix=addCopy(baseName(s),s.unit);await saveInsp();await rerender();toast(`Added ${S.insp.sections[ix].name}`);break}
  case 'secdel':{const x=S.insp.sections,k=+b.dataset.ix,s=x[k];if(!s)break;/* the × has its own double tap; the Delete button in the list asks */
    if(!('x2' in b.dataset)&&!(await ask(`Delete "${s.name}" and its ratings, comments and photos from this inspection?`)))break;
    for(const f of ['hphoto','hpL','hpR'])if(typeof s[f]==='string')await DB.del('photos',s[f]);for(const p of s.photos||[])await DB.del('photos',p);for(const it of s.items)for(const p of it.photos||[])await DB.del('photos',p);x.splice(k,1);await saveInsp();await rerender();break}/* no toast: it would cover the Undo button */
  case 'dupitem':{const s=S.insp.sections[S.sec];const it=s.items.find(x=>x.id===b.dataset.item);const base=itemBase(it);
    const same=s.items.filter(x=>itemBase(x)===base);
    if(same.length===1&&same[0].name===base){reName(s,[same[0]],()=>{same[0].name=base+' 1'});same[0].base=base}
    let n=same.length+1;while(s.items.some(x=>x.name===`${base} ${n}`))n++;
    const ni={...newItem({name:base,comments:JSON.parse(JSON.stringify(it.comments||[])),mats:matsOf(it).length?[...matsOf(it)]:undefined,mrows:it.mrows,matName:it.matName,locs:it.locs}),name:`${base} ${n}`,base,...(it.xrows?{xrows:[...it.xrows]}:{})};fillPicks(ni,s);itFold(ni,false);
    s.items.splice(s.items.indexOf(same[same.length-1])+1,0,ni);await saveInsp();await rerender();
    document.getElementById('it_'+ni.id)?.scrollIntoView({block:'center'});toast(`${ni.name} added`);break}
  case 'delitem':await offTap(b.dataset.item);break;/* fades it, nothing is deleted (11f) */
  case 'offsay':toast('Tap the × twice to put it back in the report');break;
  case 'addsec':{const lib=S.insp.library||[];const o=document.createElement('div');o.className='overlay';
    o.innerHTML=`<form class="dialog"><b>Add a room or area</b><div class="muted">Adds a fresh copy with the template's items and comments.</div>
    ${(S.insp.units||[]).length?`<div class="muted">Add it to</div><div class="seg" id="unitseg">${['',...S.insp.units].map(u=>`<button type="button" class="${u===(S.lastUnit??S.insp.units[0])?'on':''}" data-unit="${u}">${u?'Unit '+u:'Shared'}</button>`).join('')}</div>`:''}
    <div class="row">${lib.map((s,ix)=>`<button type="button" class="btn small" data-lib="${ix}">+ ${esc(s.name)}</button>`).join('')}</div>
    <label class="f">Or a blank section named<input type="text" id="secname" placeholder="Shop building, pool…"></label>
    <div class="row"><button type="button" class="btn grow" data-x>Cancel</button><button class="btn primary grow">Add blank</button></div></form>`;
    document.body.appendChild(o);o.querySelector('[data-x]').onclick=()=>o.remove();
    if((S.insp.units||[]).length)o._unit=S.lastUnit??S.insp.units[0];
    o.addEventListener('click',async ev=>{const ub=ev.target.closest('#unitseg [data-unit]');if(ub){o._unit=ub.dataset.unit;S.lastUnit=ub.dataset.unit;o.querySelectorAll('#unitseg button').forEach(x=>x.classList.toggle('on',x===ub));return}
      const l=ev.target.closest('[data-lib]');if(!l)return;o.remove();const ix=addCopy(lib[+l.dataset.lib].name,o._unit||'');await saveInsp();render();toast(`Added ${S.insp.sections[ix].name}`)});
    o.querySelector('form').onsubmit=async ev=>{ev.preventDefault();const n=o.querySelector('input').value.trim();o.remove();if(!n)return;S.insp.sections.push({id:uid(),name:n,base:n,items:[]});await saveInsp();S.sec=S.insp.sections.length-1;go('sec')};break}
  case 'dupsec':{const ix=addCopy(baseName(S.insp.sections[S.sec]),S.insp.sections[S.sec].unit);await saveInsp();S.sec=ix;render();scrollTo(0,0);toast(`Added ${S.insp.sections[ix].name}`);break}
  case 'secmenu':{const s=S.insp.sections[S.sec],hOff=hpOff(s),hT=Object.values(tplHP({...s,hpOff:false,hphoto:null},await designOf(S.insp))).some(Boolean);const o=document.createElement('div');o.className='overlay';
    o.innerHTML=`<form class="dialog"><label class="f">Section name<input type="text" id="secrename" value="${esc(s.name)}"></label>
    <button type="button" class="btn" data-dup>+ Add another ${esc(baseName(s))}</button>
    ${hT?`<button type="button" class="btn" data-hp>${hOff?'Show the template header pictures again':'Hide the template header pictures in this report'}</button>`:''}
    <button type="button" class="btn danger" data-del>Remove this section</button>
    <button type="button" class="btn" data-more>More (settings)</button>
    <div class="row"><button type="button" class="btn grow" data-x>Cancel</button><button class="btn primary grow">Save name</button></div></form>`;
    document.body.appendChild(o);o.querySelector('[data-x]').onclick=()=>o.remove();o.querySelector('[data-more]').onclick=()=>{o.remove();openMore()};
    /* Leave the template's header pictures out of this report, or bring them back */
    if(hT)o.querySelector('[data-hp]').onclick=async()=>{o.remove();
      if(!hOff)s.hpOff=true;
      else{delete s.hpOff;if(s.hphoto===false)delete s.hphoto;
        /* a template image comes back: a photo of this inspection in that spot goes back under its item (or is kept out if it was its own photo) */
        const T=tplHP(s,await designOf(S.insp));for(const [k,f] of HPK)if(T[k]&&k!=='c'&&typeof s[f]==='string'){if(!isItemPid(s,s[f]))await DB.del('photos',s[f]);delete s[f]}}
      await saveInsp();await rerender();toast(hOff?'The template header pictures will print again':'The template header pictures will not print in this section')};
    o.querySelector('[data-dup]').onclick=async()=>{o.remove();const ix=addCopy(baseName(s),s.unit);await saveInsp();S.sec=ix;render();scrollTo(0,0);toast(`Added ${S.insp.sections[ix].name}`)};
    o.querySelector('[data-del]').onclick=async()=>{o.remove();if(!(await ask(`Remove "${s.name}" and its ratings, notes and photos from this inspection?`,'Remove')))return;UNDO.before('secdel');
      for(const f of ['hphoto','hpL','hpR'])if(typeof s[f]==='string')await DB.del('photos',s[f]);for(const p of s.photos||[])await DB.del('photos',p);for(const it of s.items)for(const p of it.photos)await DB.del('photos',p);S.insp.sections.splice(S.sec,1);await saveInsp();back()};
    o.querySelector('form').onsubmit=async ev=>{ev.preventDefault();const n=o.querySelector('input').value.trim();o.remove();if(!n)return;renameSec(s,n);await saveInsp();render()};break}
  case 'cmt':{const it=findItem(b.dataset.item),c=cm(it.comments[+b.dataset.c]);it.picked=it.picked||[];
    const ix=it.picked.findIndex(p=>pkIs(it,p,c));
    const al=(S.arm||{})[it.id]&&(S.lbls||[]).find(l=>l.k===S.arm[it.id]);
    let txt=c.t;if(ix<0&&(hasChoice(c.t)||hasPlate(c.t)||hasNames(c.t))){txt=await fillAsk(c.t,secOfItem(it),it,c.mg);if(txt===null)break}
    if(ix>=0)it.picked.splice(ix,1);else{if(!c.def)dropAuto(it,cRow(it,c));const FLd=folLead(it.comments,c),LL=!c.def&&!isLead({lead:c.lead,text:txt})&&((FLd&&(it.picked||[]).find(p=>isLead(p)&&(p.text===FLd.t||p.src===FLd.t)))||lastLead(it));it.picked.push({id:uid(),text:txt,...(txt!==c.t?{src:c.t}:{}),...(c.lead?{lead:true}:{}),...(LL?{under:LL.id}:{}),...sty(c),...(c.mg?{mg:c.mg}:{}),...(c.label?{label:c.label}:{}),...(al?{...sty(al),label:al.k}:{})});USES.add(it,it.comments[+b.dataset.c]=c)}
    /* seen first, saved right after */
    await itRedraw(it);await saveInsp();break}
  case 'cmtna':await naTap(b.dataset.item,b.dataset.row||'');break;
  case 'cdef':{const it=findItem(b.dataset.item);if(it&&it.comments[+b.dataset.c])await starDef(it,+b.dataset.c);break}
  case 'pksep':case 'pkjoin':{const it=findItem(b.dataset.item),p=(it.picked||[]).find(x=>x.id===b.dataset.pk);if(!p)break;
    if(b.dataset.a==='pksep'){const L=it.picked.find(x=>x.id===p.under);delete p.under;it.picked=it.picked.filter(x=>x!==p);const last=L?Math.max(...it.picked.map((x,k)=>x===L||x.under===L.id?k:-1)):-1;it.picked.splice(last+1,0,p);toast('Now its own comment')}
    else{const L=lastLead(it);if(!L)break;p.under=L.id;toast('Added to the list')}
    await saveInsp();await rerender();break}
  case 'pktpl':{const it=findItem(b.dataset.item),p=(it.picked||[]).find(x=>x.id===b.dataset.pk);if(!p)break;
    const r=await tplSaveDlg(it,p);if(!r)break;const t=await tplSaveCmt(it,p,r.t,r.orig,r.m);HIST.tpl=!!t;await saveInsp();await rerender();
    toast(t?(r.m==='upd'?'Template comment updated':'Added to the template'):'Saved in this inspection only. The template is locked or was not found.');break}
  case 'pkdel':{const it=findItem(b.dataset.item);it.picked=it.picked.filter(x=>x.id!==b.dataset.pk);await itRedraw(it);await saveInsp();break}
  case 'pkstyle':{const it=findItem(b.dataset.item);const p=it.picked.find(x=>x.id===b.dataset.pk);if(!p)break;
    const inLib=(it.comments||[]).some(c=>cm(c).t===p.text);
    const r=await styleDialog(p,{text:p.text,saveLabel:inLib?'Always use this style for this comment':''});if(!r)break;
    Object.assign(p,sty(r));if(r.save){HIST.tpl=true;await libApply(it,p.text,x=>Object.assign(x,sty(r)))}
    await saveInsp();await rerender();if(r.save)toast('Style saved for this comment');break}
  /* Type your own comment and tap its label in one box (Jacob 2026-12-22: a label instead of the color step). The label also gives the comment its style. */
  case 'addcmt':{const it=findItem(b.dataset.item);if(!Array.isArray(REP.labels))await refreshMLbl();const LB=uniLabels();const row=b.dataset.row||'',mg=row?row+'|*':'',rn=!row?'':row==='m'?matName(it):(mrowsOf(it).find(r=>r.id===row)||{}).name||'';const o=document.createElement('div');o.className='overlay';
    o.innerHTML=`<form class="dialog"><b>Add a comment to ${esc(it.name)}${rn?': '+esc(rn):''}</b>
     <textarea id="newcmt" rows="3" placeholder="Type the comment…" required></textarea>
     ${LB.length?`<div class="muted" id="nclh">Label (optional)</div><div class="lbls" role="group" aria-labelledby="nclh">${LB.map((l,li)=>`<button type="button" class="lbl" style="${styleCSS(l)}" data-nl="${li}" aria-pressed="false">${esc(l.name)}</button>`).join('')}</div>`:''}
     <label class="row" style="gap:8px;font-size:14px"><input type="checkbox" id="savelib"> Save to my comment list for this item</label>
     <div class="row"><button type="button" class="btn grow" data-x>Cancel</button><button class="btn primary grow">Add comment</button></div></form>`;
    const shut=()=>{o.remove();DRAFT.clear()};document.body.appendChild(o);const ta=o.querySelector('textarea');ta.focus();o.querySelector('[data-x]').onclick=shut;ta.oninput=()=>DRAFT.set(it.id,row,ta.value);
    let lb=null;for(const x of o.querySelectorAll('[data-nl]')){x.onmousedown=e=>e.preventDefault();x.onclick=()=>{const l=LB[+x.dataset.nl];lb=lb===l?null:l;for(const y of o.querySelectorAll('[data-nl]')){const on=LB[+y.dataset.nl]===lb;y.classList.toggle('on',on);y.setAttribute('aria-pressed',on)}ta.setAttribute('style',lb?styleCSS(lb):'')}}
    o.querySelector('form').onsubmit=async ev=>{ev.preventDefault();const t=ta.value.trim();const lib=o.querySelector('#savelib').checked;if(!t){ta.focus();return}shut();
      const r={...sty(lb||{}),...(lb?{label:lb.k}:{})};
      dropAuto(it,row);{const LL=!/:\s*$/.test(t)&&lastLead(it);(it.picked=it.picked||[]).push({id:uid(),text:t,...(LL?{under:LL.id}:{}),...r,...(mg?{mg}:{})})}
      if(lib){HIST.tpl=true;const lt=await libApply(it,t,x=>{Object.assign(x,r);if(mg&&!x.mg)x.mg=mg;x.uses=(x.uses||0)+1},true);if(lt!==t)it.picked[it.picked.length-1].src=lt}
      await saveInsp();await rerender();toast(lib?'Comment added and saved to your list':'Comment added')};break}
  case 'zippick':ZIPB.pick(b.dataset.v);break;
  case 'zipall':ZIPB.toggle();break;
  case 'fopt':if(b.dataset.k==='city'){CSZ.pick(b.dataset.v);break}{const f=FMAP[b.dataset.k],inp=document.getElementById('i_'+f.k),v=b.dataset.v;
    if(f.k==='date'&&v==='Today')inp.value=today();
    else if(v==='Now'){const d=new Date();inp.value=d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})}
    else if(f.mode==='multi'){let l=multiList(inp.value);l=l.includes(v)?l.filter(x=>x!==v):[...l,v];inp.value=l.join(', ')}
    else inp.value=inp.value===v?'':v;
    if(f.k==='client')FLN.paint(inp);inp.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('fo_'+f.k).innerHTML=chipRow(f.k,inp.value);break}
  case 'foptedit':{const k=b.dataset.k;const prev=S.foptEdit;S.foptEdit=prev===k?null:k;
    for(const x of new Set([prev,k]))if(x&&document.getElementById('fo_'+x))document.getElementById('fo_'+x).innerHTML=chipRow(x,document.getElementById('i_'+x).value);break}
  case 'foptdel':{const k=b.dataset.k;FOPTS[k]=optsFor(k).filter(x=>x!==b.dataset.v);await saveFopts();
    document.getElementById('fo_'+k).innerHTML=chipRow(k,document.getElementById('i_'+k).value);break}
  case 'foptadd':{const k=b.dataset.k,f=FMAP[k],cur=document.getElementById('i_'+k).value.trim();
    const o=document.createElement('div');o.className='overlay';
    o.innerHTML=`<form class="dialog"><label class="f">New quick option for ${esc(f.ol||f.l)}<input type="text" id="newopt" value="${esc(f.mode==='multi'?'':cur)}" placeholder="e.g. ${esc(optsFor(k)[0]||'Your option')}"></label>
     <div class="row"><button type="button" class="btn grow" data-x>Cancel</button><button class="btn primary grow">Add option</button></div></form>`;
    document.body.appendChild(o);const ip=o.querySelector('input');ip.focus();ip.select();o.querySelector('[data-x]').onclick=()=>o.remove();
    o.querySelector('form').onsubmit=async ev=>{ev.preventDefault();const v=ip.value.trim();o.remove();if(!v)return;
      if(!optsFor(k).includes(v)){FOPTS[k]=[...optsFor(k),v];await saveFopts()}
      const inp=document.getElementById('i_'+k);document.getElementById('fo_'+k).innerHTML=chipRow(k,inp.value);toast(`"${v}" added`)};break}
  case 'delcover':if(await ask('Remove the cover photo?','Remove')){await DB.del('photos',S.insp.cover);S.insp.cover=null;await saveInsp();await rerender()}break;
  case 'coverfrom':{const pid=b.dataset.pid;const r=await DB.get('photos',pid);if(!r)break;const id=uid();await DB.put('photos',{id,blob:r.blob,inspectionId:S.insp.id});
    if(S.insp.cover)await DB.del('photos',S.insp.cover);S.insp.cover=id;await saveInsp();toast('Set as the report cover photo');break}
  case 'repset':S.logoURL=REP.logo?await photoURL(REP.logo):'';if(MGID[b.dataset.st])mgOpen(MGID[b.dataset.st],null,1);else go('repset');break;
  case 'design':S.logoURL=REP.logo?await photoURL(REP.logo):'';{const ti=designFrom(S.tpl).cvTitleImg;S.cvTitleURL=ti?await photoURL(ti):''}go('design');break;
  case 'cvtimgdel':{const D=designFrom(S.tpl);delete D.cvTitleImg;S.tpl.design=D;S.cvTitleURL='';await rerender();toast('Title uses the typed text');break}
  case 'hfpicdel':{const D=designFrom(S.tpl),H=hfOf(D);delete H[b.dataset.k].wp;delete H[b.dataset.k].wh;D.hf=H;S.tpl.design=D;await rerender();toast('Picture removed');break}
  case 'hfreset':{if(!(await askReset('The page header and footer go back to the default text and size. Your own text and full-width pictures in them are removed.','Nothing is saved until you tap Save design.')))break;const D=designFrom(S.tpl);delete D.hf;S.tpl.design=D;await rerender();toast('Header and footer reset');break}
  case 'cvup':{const D=designFrom(S.tpl),a=cvOf(D),ix=+b.dataset.ix;[a[ix-1],a[ix]]=[a[ix],a[ix-1]];D.cv=a;S.tpl.design=D;await rerender();break}
  case 'logodel':if(await ask('Remove the company logo from your reports?','Remove')){await DB.del('photos',REP.logo);REP.logo='';saveRepSoon();S.logoURL='';await rerender()}break;
  case 'dz':{const D=designFrom(S.tpl);let v=b.dataset.v;if(v==='true')v=true;else if(v==='false')v=false;D[b.dataset.k]=v;S.tpl.design=D;await rerender();break}
  case 'dzup':{const D=designFrom(S.tpl),k=+b.dataset.ix;if(k>0)[D.order[k-1],D.order[k]]=[D.order[k],D.order[k-1]];S.tpl.design=D;await rerender();break}
  case 'dzstyle':{const D=designFrom(S.tpl);OPEN.add('tlbl');const r=await styleDialog({color:D.cmtColor,hl:D.cmtHl,b:D.cmtB,u:D.cmtU,sz:D.cmtSz},{title:'Default comment style',text:'Comments without their own color print like this.'});
    if(r){Object.assign(D,{cmtColor:r.color,cmtHl:r.hl,cmtB:r.b,cmtU:r.u,cmtSz:r.sz});S.tpl.design=D;await rerender()}break}
  case 'dzjump':document.getElementById('dzprev').scrollIntoView({behavior:'smooth'});break;
  case 'dzreset':if(!(await askReset('Every report design choice for this template goes back to the default: cover, header and footer, colors, text size, photos, page border and layout.','Nothing is saved until you tap Save design.')))break;S.tpl.design={...DESIGN0,order:[...DESIGN0.order]};await rerender();toast('Back to the default design. Tap Save design to keep it.');break;
  case 'dzsave':{const cur=await DB.get('templates',S.tpl.id);if(cur){cur.design=S.tpl.design;const ord=S.tpl.sections.map(x=>x.id);if(cur.sections.every(x=>ord.includes(x.id)))cur.sections.sort((p,q)=>ord.indexOf(p.id)-ord.indexOf(q.id));await DB.put('templates',cur)}else await DB.put('templates',S.tpl);toast('Design saved');back();break}
  case 'sync':Sync.loadGIS().catch(()=>{});go('sync');break;
  case 'cmtc':{localSet('cmttrue',b.dataset.v);applyTheme();await rerender();break}
  case 'uimode':{localSet('uimode',b.dataset.v);applyTheme();await rerender();break}
  case 'uitheme':{localSet('uitheme',b.dataset.v);applyTheme();await rerender();break}
  case 'uiz':{let z=b.dataset.z?+b.dataset.z:UIZ[Math.max(0,Math.min(UIZ.length-1,UIZ.indexOf(uiZoom())+ +b.dataset.v))];localSet('uizoom',String(z));applyZoom();await rerender();toast('Display size '+z+'%');break}
  case 'photoq':localSet('photoq',b.dataset.v);render();toast(`New photos: ${pq().l}`);break;
  case 'syncon':{const el=document.getElementById('gcid');if(el){const v=el.value.trim();if(!/\.apps\.googleusercontent\.com$/.test(v)){toast('That does not look like a Client ID. It ends in .apps.googleusercontent.com');return}localSet('gcid',v)}
    try{await Sync.connect();toast('Google Drive connected');render();Sync.run()}catch(e){toast(e.message)}break}
  case 'slightoff':toast('Sync is off on this device. Turn it on in More, under Google and automations.');break;
  case 'syncnow':NET.forceNow();SGUARD.resume();if(OG.on()&&!OG.token()&&STAY.ready())await STAY.fetch();if(OG.on()&&!OG.token()&&RENEW.pending()){toast('Renewing Google sign-in… sync follows by itself.');OS.show();return}
    if(!Sync.token()){if(OG.on()&&RENEW.fail&&OG.acct())toast('Quiet renewal did not work. Pick the company account to sign in again.');try{await Sync.connect()}catch(e){toast(e.message);return}}Sync.run();break;
  case 'syncoff':if(await ask('Turn off sync on this device? Nothing is deleted here or in Google Drive.','Turn off',false)){Sync.off();render()}break;
  case 'pkfold':{const el=b.closest('.pk');pkFold(b.dataset.pk,!el.classList.contains('pkf'));break}
  case 'pkfoldall':{const sh=pkAnyOpen();localSet('pkmin',sh?'1':'');for(const k of [...OPEN])if(/^p[os]_/.test(k))OPEN.delete(k);await rerender();break}
  case 'pkplace':localSet('pkplace',b.dataset.v);await rerender();break;
  case 'selsty':localSet('selsty',b.dataset.v);applyTheme();await rerender();break;
  case 'cuses':localSet('showuses',b.dataset.v);render();toast(b.dataset.v==='1'?'Times-used count shown on comments':'Times-used count hidden');break;
  case 'opensched':localSet('opensched',b.dataset.v);await rerender();toast(b.dataset.v==='1'?'The app will open on the Schedule':'The app will open on the Home screen');break;
  case 'calview':localSet('calview',b.dataset.v);if(S.cal){S.cal.mode=b.dataset.v;weekSnap(S.cal)}await rerender();toast('Schedule will start on '+CAL_MODES.find(x=>x[0]===b.dataset.v)[1]);break;
  case 'corder':localSet('cmtorder',b.dataset.v);render();toast(b.dataset.v==='used'?'Most used comments will show first':'Comments will follow your template order');break;
  case 'autolbl':await autoLabelDlg();break;
  case 'tdefsty':{OPEN.add('tlbl');const r=await styleDialog(S.tpl.defStyle||{},{title:'Default comments style',text:'All ★ default comments in this template use this style.'});if(!r)break;S.tpl.defStyle=r;let n=0;
    for(const sc of S.tpl.sections)for(const it of sc.items){const L=it.comments||[];L.forEach((x,k)=>{L[k]=cm(x);if(L[k].def){Object.assign(L[k],defSty(r));n++}})}
    await rerender();toast(`${n} default comment${n===1?'':'s'} restyled. Tap Save template to keep it.`);break}
  case 'tcfol':{const [si,ii,ci]=b.dataset.k.split(':').map(Number),TI=S.tpl.sections[si].items[ii],L=TI.comments;L[ci]=cm(L[ci]);const c=L[ci];
    const opts=L.map((x,k)=>[cm(x),k]).filter(([x,k])=>k!==ci&&!cLead(x)&&!x.def);if(!opts.length){toast('This item has no other comments to add.');break}
    const pick=await new Promise(res=>{const o=document.createElement('div');o.className='overlay';
      o.innerHTML=`<div class="dialog" role="dialog" aria-modal="true"><b>Follow-on comments</b><div class="muted" style="font-size:14px">On an inspection these stay hidden until you pick the lead-in, then they show right under it. Lead-in: <i>${esc(c.t)}</i></div>
        ${opts.map(([x,k])=>{const other=x.ul&&x.ul!==c.lid&&folLead(L,x);return `<label style="display:flex;gap:12px;align-items:flex-start;font-size:15px;min-height:44px;margin:4px 0;cursor:pointer"><input type="checkbox" data-k="${k}" ${c.lid&&x.ul===c.lid?'checked':''} style="width:22px;height:22px;flex:none;margin-top:2px"><span style="${styleCSS(x)}">${esc(cmtShow(x.t))}${other?' <span class="muted" style="font-size:12px">(now under another lead-in)</span>':''}</span></label>`}).join('')}
        <div class="row"><button type="button" class="btn grow" data-x="">Cancel</button><button type="button" class="btn primary grow" data-x="ok">Done</button></div></div>`;
      o.addEventListener('click',e=>{const x=e.target.closest('[data-x]');if(x||e.target===o){const r=x&&x.dataset.x==='ok'?[...o.querySelectorAll('input[data-k]')].filter(i=>i.checked).map(i=>+i.dataset.k):null;o.remove();res(r)}});document.body.appendChild(o)});
    if(!pick)break;if(!c.lid)c.lid=uid();let n=0;
    for(const [x,k] of opts){L[k]=cm(L[k]);if(pick.includes(k)){L[k].ul=c.lid;n++}else if(L[k].ul===c.lid)delete L[k].ul}
    /* keep them bunched: follow-ons move right under their lead-in in the template's comment list */
    {const lead=L[ci],fol=L.filter(x=>cm(x).ul===c.lid),rest=L.filter(x=>x!==lead&&!fol.includes(x)),at=L.slice(0,ci).filter(x=>!fol.includes(x)).length;TI.comments=[...rest.slice(0,at),lead,...fol,...rest.slice(at)]}
    await tiPatch(si+':'+ii);toast(n?`${n} follow-on comment${n>1?'s':''} set. Tap Save template to keep it.`:'No follow-on comments. Tap Save template to keep it.');break}
  case 'tclead':{const [si,ii,ci]=b.dataset.k.split(':').map(Number);const L=S.tpl.sections[si].items[ii].comments;L[ci]=cm(L[ci]);const c=L[ci];
    if(/:\s*$/.test(c.t)){toast('This one ends with a colon, so it is always a lead-in. Remove the colon to turn it off.');break}
    if(c.lead)delete c.lead;else c.lead=true;if(!tcRedraw(si,ii,S.tpl.sections[si].items[ii],ci))await tiPatch(si+':'+ii);toast(c.lead?'Lead-in on: comments picked after it go under it as a list. Tap Save template to keep it.':'Lead-in off. Tap Save template to keep it.');break}
  case 'tcdef':{const [si,ii,ci]=b.dataset.k.split(':').map(Number),TI=S.tpl.sections[si].items[ii];const L=TI.comments;const was=!!cm(L[ci]).def,row=cSlot(TI,cm(L[ci])),same=x=>cSlot(TI,cm(x))===row;L.forEach((x,k)=>{L[k]=cm(x);if(same(L[k]))delete L[k].def});if(!was){L[ci].def=true;if(S.tpl.defStyle)Object.assign(L[ci],defSty(S.tpl.defStyle))}{/* The ★ comment moves to the top of its row (or back): follow it there */await tiPatch(si+':'+ii);const nb=tcBox(TI,ci);if(nb)nb.scrollIntoView({block:'center'})}const on=slotAll(row)?'':mgVal0(row);toast((was?`No default comment${on?' for '+on:''}.`:on?`Default comment set for ${on}. It prints only when ${on} is picked.`:'Default comment set. It shows first in its row.')+' Tap Save template to keep it.');break}
  case 'cgpick':{const [si,ii]=b.dataset.k.split(':').map(Number),it=S.tpl.sections[si].items[ii],rid=b.dataset.r,R=rid==='m'?null:mrowsOf(it).find(x=>x.id===rid);
    const rn=R?(R.name||'this row'):matLbl(it),r=await cgPickDlg(it,rid,rn);if(!r)break;it.comments=it.comments.map(cm);
    for(const k of r.add)it.comments[k]={...it.comments[k],mg:rid+'|*'};for(const k of r.drop){const c={...it.comments[k]};delete c.mg;it.comments[k]=c}
    {const mv=[...r.add,...r.drop],seen=new Set(it.comments.filter((c,k)=>c.def&&!mv.includes(k)).map(c=>cSlot(it,c)));for(const k of mv){const c=it.comments[k];if(!c.def)continue;const s=cSlot(it,c);if(seen.has(s))delete c.def;seen.add(s)}}
    if(b.dataset.det)OPEN.add(b.dataset.det);await tiPatch(si+':'+ii);if(r.add.length||r.drop.length)toast(`${r.add.length?r.add.length+' moved to '+rn:''}${r.add.length&&r.drop.length?', ':''}${r.drop.length?r.drop.length+' moved to Other comments':''}`);break}
  case 'tcadd':{const [si,ii]=b.dataset.k.split(':').map(Number);const it=S.tpl.sections[si].items[ii];it.comments.push({t:'',color:'',hl:'',...(S.lastCSt||{}),uses:0,...(b.dataset.mg?{mg:b.dataset.mg}:{})});if(b.dataset.det)OPEN.add(b.dataset.det);TCQ.clear(b.dataset.det||'tcr_'+it.id+'_');if(!tcAddFast(si,ii,it))await tiPatch(si+':'+ii);
    const el=document.getElementById(`tc_${it.id}_${it.comments.length-1}`);if(el){el.scrollIntoView({block:'center'});el.focus()}break}
  case 'tclbl':{const [si,ii,ci]=b.dataset.k.split(':').map(Number);const list=S.tpl.sections[si].items[ii].comments;list[ci]=cm(list[ci]);const c=list[ci],l=labelsOf(S.tpl).find(x=>x.k===b.dataset.l);if(!l)break;
    if(c.label===l.k){Object.assign(c,sty({}));delete c.label}else{Object.assign(c,sty(l));c.label=l.k}const it=S.tpl.sections[si].items[ii];if(!tcRedraw(si,ii,it,ci))await tiPatch(si+':'+ii);break}
  case 'tcdel':case 'tcup':case 'tcstyle':{const [si,ii,ci]=b.dataset.k.split(':').map(Number);const list=S.tpl.sections[si].items[ii].comments;
    const it=S.tpl.sections[si].items[ii];
    if(a==='tcdel'){/* Always ask first (Jacob 2026-12-18) */const tx=String(list[ci].t||'').trim();const sd=await shDelAsk(it,list[ci],S.tpl.sections[si].name);if(sd===false)break;if(sd===null&&!(await ask(tx?`Delete this comment from the template?\n\n"${tx.length>140?tx.slice(0,137)+'…':tx}"`:'Delete this blank comment from the template?','Delete')))break;list.splice(ci,1);if(tcDelFast(si,ii,it,ci))break}
    else if(a==='tcup'){const pv=tcStep(it,ci,-1);if(pv<0){if(cm(list[ci]).def)toast('The default comment always stays first');break}[list[pv],list[ci]]=[list[ci],list[pv]];const b1=tcBox(it,pv),b2=tcBox(it,ci);if(b1&&b2&&b1.nextElementSibling===b2&&tcRedraw(si,ii,it,pv,ci)){const nb=tcBox(it,pv);if(nb)nb.scrollIntoView({block:'nearest'});break}}
    else{const r=await styleDialog(list[ci],{text:list[ci].t});if(!r)break;Object.assign(list[ci],sty(r));S.lastCSt=sty(r);if(tcRedraw(si,ii,it,ci))break}
    await tiPatch(si+':'+ii);break}
  case 'dupc':DUPC.open();break;
  case 'tcsort':{const [si,ii]=b.dataset.k.split(':').map(Number);S.tpl.sections[si].items[ii].comments.sort((x,y)=>(y.uses||0)-(x.uses||0));await tiPatch(si+':'+ii);toast('Sorted by most used');break}
  case 'multicam':openCamera(findItem(b.dataset.item));break;
  case 'markup':openMarkup(findItem(b.dataset.item),b.dataset.pid);break;
  case 'export':await saveInsp();await exportInspection(S.insp);break;
  case 'ho-out':await hoSend();break;
  case 'ho-again':{const i=S.insp,h=i.handoff;if(!h)break;const np=await hoFile(i,{hid:h.hid,n:h.n,at:h.at,from:h.from,fromName:h.fromName});toast(`File saved again with ${np} photo${np===1?'':'s'}.`);break}
  case 'ho-unlock':{if(!(await ask('Unlock this copy? Only do this if the other device\'s copy is lost or was never opened. If both copies get changed, the app keeps both when you bring them together, and you pick one.','Unlock')))break;
    S.insp.handoff={...S.insp.handoff,state:'active'};await DB.put('inspections',S.insp);toast('Unlocked on this device');await rerender();break}
  case 'repmail':{await saveInsp();await repMailDlg(S.insp);break}
  case 'word':{if(!(await finishCheck(S.insp)))break;await saveInsp();await wordWithProgress(S.insp);break}
  case 'tsttpl':{const t=b.dataset.id?await DB.get('templates',b.dataset.id):S.tpl;if(t)await openTestInsp(t);break}
  case 'exword':case 'expdf':{const {insp,done}=await exampleInsp(S.tpl);try{if(a==='exword')await wordWithProgress(insp);else await exportPDF(insp)}catch(err){console.error(err);toast('Example failed: '+err.message)}finally{done()}break}
  case 'freshstart':try{await FRESH.start()}catch(e){toast('Start fresh stopped: '+(e.message||e))}break;
  case 'backup':if(BK.can()&&await BK.dir()){try{await BK.resume()}catch(e){toast('Backup failed: '+e.message)}}else await exportAll();if(S.view==='home'||S.view==='menu')await rerender();break;
  case 'backupfile':await exportAll();if(S.view==='home'||S.view==='menu')await rerender();break;
  case 'bkpwset':if(await BKPW.set()){toast('Backup files are now locked with your password');await rerender()}break;
  case 'bkpwoff':if(await BKPW.off()){toast('Password turned off');await rerender()}break;
  case 'snaprestore':{const r=await DB.get('settings',b.dataset.id);if(!r)break;if(!(await ask(`Restore inspections and templates to ${whenText(r.t)}? Your current version is saved as a restore point first, so you can undo this.`,'Restore',false)))break;
    try{await SNAP.restore(b.dataset.id);toast('Restored to '+whenText(r.t));await rerender()}catch(e){toast('Restore failed: '+e.message)}break}
  case 'gbcid':{const v=(document.getElementById('gbcid').value||'').trim();if(!/\.apps\.googleusercontent\.com$/.test(v)){toast('That does not look like a Client ID. It ends in .apps.googleusercontent.com');break}localSet('gcid',v);toast('Client ID saved');await rerender();break}
  case 'gbconnect':try{await DBK.connect();toast('Google Drive connected. Backing up…');await DBK.run();toast('Backed up to Google Drive');await rerender()}catch(e){toast(e.message)}break;
  case 'gbnow':try{toast('Backing up to Google Drive…');await DBK.run();toast('Backed up to Google Drive');await rerender()}catch(e){if(e.auth)await rerender();toast(e.message)}break;
  case 'gboff':DBK.off();toast('Google Drive backup turned off');await rerender();break;
  case 'bkpick':try{const h=await BK.choose();toast('Backups will be saved to “'+h.name+'”');render()}catch(e){if(e.name!=='AbortError')toast('Could not use that folder: '+e.message)}break;
  case 'bkresume':try{await BK.resume();render()}catch(e){toast('Backup failed: '+e.message)}break;
  case 'agree':go('agree');break;
  case 'resettings':{S.openCmt=null;let t=await DB.get('templates',RE_TPL);if(!t){t={...makeReinspTemplate(),_u:1};await DB.put('templates',t)}S.tpl=t;go('tpl');break}
  case 'reinspnew':{const old=S.insp;await saveInsp();const n=reinspFrom(old,'',await DB.get('templates',RE_TPL));if(!n.sections.length){toast('This report has no Defect or Maintenance items to re-inspect');break}
    if(!(await ask(`Start a re-inspection of ${old.info.address||'this property'}? It lists the ${n.sections.reduce((k,s)=>k+s.items.length,0)} Defect and Maintenance items from this report, with the same client.`,'Start',false)))break;
    const cal=CALI.on()?await CALI.place(n.info):null;if(cal===null&&CALI.on())break;
    await CALI.put(n,cal);S.insp=await DB.get('inspections',n.id);S.stack=[{view:'home'}];S.view='insp';S.sec=0;render();toast('Re-inspection started'+(S.insp.jobId?', and it is on the calendar':''));break}
  case 'secnp':{const D=designFrom(S.tpl);D.np={...(D.np||{}),[b.dataset.n]:b.dataset.v==='1'};S.tpl.design=D;OPEN.add('dzflow');await rerender();break}
  case 'flup':case 'tmrup':case 'mv':{const k=a==='mv'?b.dataset.mvk:a;if(k==='tcup'&&b.dataset.dir==='to'){await cmtMove(b.dataset.k);break}
    if(k==='tcup'){const [si,ii,ci]=b.dataset.k.split(':').map(Number),it=S.tpl.sections[si].items[ii],nx=tcStep(it,ci,1);if(nx<0){if(cm(it.comments[ci]).def)toast('The default comment always stays first');break}[it.comments[ci],it.comments[nx]]=[it.comments[nx],it.comments[ci]];await tiPatch(si+':'+ii);break}
    if(k==='tiup'&&b.dataset.dir==='to'){await itemMove(+b.dataset.si,+b.dataset.ii,'move');break}const L=mvList(k,b.dataset);if(!L)break;const n=L.a.length,ix=L.ix;let to;
    if(a==='flup'||a==='tmrup')to=ix-1;else if(b.dataset.dir==='1')to=ix+2;else{to=await moveDlg(L.nm(L.a[ix]),L.a.map(L.nm),ix);if(to==null)break}
    if(a==='flup'||a==='tmrup'){if(ix<=0)break;moveIn(L.a,ix,ix-1)}else{if(to<0||to>n||(b.dataset.dir==='1'&&ix>=n-1))break;moveIn(L.a,ix,to)}
    await L.save();break}
  case 'docs':go('docs');break;
  case 'npma':await saveInsp();go('npma');break;
  case 'docadd':{S.insp.docs=S.insp.docs||[];S.insp.docs.push({id:uid(),title:'',note:'',inReport:true,files:[],at:Date.now()});await saveInsp();await rerender();break}
  case 'doctitle':{S.insp.docs[+b.dataset.ix].title=b.dataset.v;await saveInsp();await rerender();break}
  case 'docopen':{const f=S.insp.docs[+b.dataset.ix].files[+b.dataset.fi],ph=await DB.get('photos',f.pid);if(!ph){toast('This file is not on this device');break}window.open(URL.createObjectURL(new Blob([ph.blob],{type:f.type||ph.blob.type})),'_blank');break}
  case 'docfdel':{const d=S.insp.docs[+b.dataset.ix],f=d.files[+b.dataset.fi];if(!(await ask(`Remove ${f.name||'this file'}?`,'Remove')))break;for(const p of [f.pid,...(f.pages||[])])if(p)await DB.del('photos',p);d.files.splice(+b.dataset.fi,1);await saveInsp();await rerender();break}
  case 'docdel':{const d=S.insp.docs[+b.dataset.ix];if(!(await ask(`Delete "${d.title||'this item'}" and its files?`,'Delete')))break;for(const f of d.files||[])for(const p of [f.pid,...(f.pages||[])])if(p)await DB.del('photos',p);S.insp.docs.splice(+b.dataset.ix,1);await saveInsp();await rerender();break}
  case 'docpages':{const d=S.insp.docs[+b.dataset.ix];let ok=0,bad=0;for(const f of d.files||[])if(/pdf/.test(f.type||'')&&!(f.pages&&f.pages.length)){if(await docMakePages(f))ok++;else bad++}await saveInsp();await rerender();toast(bad?'Could not read this PDF. It may be damaged or password protected.':'PDF pages added to the report');break}
  case 'sumlbl':{REP.sumLbl={...(REP.sumLbl||{})};if(b.dataset.v==='1')delete REP.sumLbl[b.dataset.k];else REP.sumLbl[b.dataset.k]=false;await saveRepNow();await rerender();toast('Saved. New choices apply to comments you haven\'t checked or unchecked by hand.');break}
  case 'ovtadd':{REP.ovTypes=REP.ovTypes||[];REP.ovTypes.push({id:'ov-'+uid(),name:'',svcs:[],title:'',intro:REP.intro,...(REP.introR?{introR:REP.introR}:{}),walkthrough:''});saveRepSoon();await rerender();toast('Added. Its text starts as a copy of the standard overview.');break}
  case 'ovtsvc':{const a=REP.ovTypes[+b.dataset.ix],sid=b.dataset.sid;a.svcs=a.svcs||[];const k=a.svcs.indexOf(sid);if(k>=0)a.svcs.splice(k,1);else{for(const o of REP.ovTypes)o.svcs=(o.svcs||[]).filter(x=>x!==sid);a.svcs.push(sid)}saveRepSoon();await rerender();break}
  case 'ovtdel':{const a=REP.ovTypes[+b.dataset.ix];if(!(await ask(`Delete the overview "${a.name||'(no name)'}"? Reports from its services go back to the template's overview.`,'Delete')))break;REP.ovTypes.splice(+b.dataset.ix,1);saveRepSoon();await rerender();break}
  case 'tplovedit':S.tpl=await DB.get('templates',b.dataset.id);await refreshMLbl();S.openCmt=null;OPEN.add('tov');go('tpl');{const sc=n=>{const el=document.querySelector('[data-det="tov"]');if(el&&S.view==='tpl')el.scrollIntoView({block:'start'});else if(n)setTimeout(()=>sc(n-1),100)};setTimeout(()=>sc(30),50)}break;
  case 'agrset':go('agrset');break;
  case 'agxadd':{const id='ag-'+uid();REP.agreements=REP.agreements||[];REP.agreements.push({id,name:'',text:REP.agreement,svcs:[]});OPEN.add('ag_'+id);saveRepSoon();await rerender();const el=document.getElementById('agn_'+id);if(el){el.scrollIntoView({block:'center'});el.focus()}toast('Added. Its wording starts as a copy of the standard agreement.');break}
  case 'agxsvc':{const sid=b.dataset.sid,id=b.dataset.id,on=agIdsForSvc(sid);if(on.includes(id)&&on.length===1){toast('Each inspection needs at least one agreement. Turn on another one first.');break}
    agSvcSet(sid,on.includes(id)?on.filter(x=>x!==id):[...on,id]);saveRepSoon();await rerender();break}
  case 'agxdel':{const id=b.dataset.id,a=(REP.agreements||[]).find(x=>x.id===id);if(!a)break;const only=OFF.services.filter(x=>agIdsForSvc(x.id).join()===id).map(x=>x.name||'(no name)');
    if(!(await ask(`Delete "${a.name||'this agreement'}"?${only.length?` ${only.join(', ')} will use "${AGS()[0].name}" instead.`:''} Agreements clients already signed keep their wording.`,'Delete')))break;
    REP.agreements=REP.agreements.filter(x=>x.id!==id);REP.agStd=(REP.agStd||[]).filter(sid=>REP.agreements.some(x=>(x.svcs||[]).includes(sid)));saveRepSoon();await rerender();break}
  case 'agpick':{const g=S.insp.agreement||{},jb=await agJobOfInsp(S.insp),auto=jb?agIdsForJob(jb):await agIdsForInsp({...S.insp,agreement:{}}),fe=document.getElementById('ag_fee'),fee=fe&&fe.value.trim(),nm=(document.getElementById('ag_name')||{}).value;
    const ids=await agPickDlg(S.agIds||['std'],auto);if(!ids)break;const n={...g,aids:ids,aidsAt:Date.now()};if(agSame(ids,auto)){delete n.aids;delete n.aidsAt}if(nm)n.name=nm;
    S.insp.agreement=n;if(fe)Object.assign(S.insp.agreement,await agFeeSave(S.insp,fee));await saveInsp();render();break}
  case 'agfeejob':{const g={...(S.insp.agreement||{})};delete g.fee;delete g.feeHand;S.insp.agreement=g;await saveInsp();await rerender();break}
  case 'agclear':{const cv=document.getElementById('agsig');cv.getContext('2d').clearRect(0,0,cv.width,cv.height);cv._ink=false;break}
  case 'agsign':{const cv=document.getElementById('agsig'),name=document.getElementById('ag_name').value.trim(),fee=document.getElementById('ag_fee').value.trim();
    if(!name||FLN.people(name).rows.some(r=>!r[1])){toast('Type the client\'s first and last name');return}if(!cv._ink){toast('Have the client sign in the box first');return}
    if(!document.getElementById('ag_ok').checked){toast('Have the client tick the box to agree first');return}if(b.disabled)return;b.disabled=true;b.textContent='Saving\u2026';const at=Date.now(),aids=await agIdsForInsp(S.insp),insp=S.insp;
    const out=document.createElement('canvas');out.width=cv.width;out.height=cv.height;const ox=out.getContext('2d');ox.fillStyle='#fff';ox.fillRect(0,0,out.width,out.height);ox.drawImage(cv,0,0);
    const blob=await new Promise(r=>out.toBlob(r,'image/png'));const id=uid(),text=agreeFill(agText(aids),insp,fee),proof=await SIGP.make({text,name,blob,at,insp});if(!S.insp||S.insp.id!==insp.id){toast('The signature was not saved because another inspection was opened. Please sign again.');break}await DB.put('photos',{id,blob,inspectionId:S.insp.id});
    S.insp.agreement={text,proof,aids:(S.insp.agreement||{}).aids,name,...await agFeeSave(S.insp,fee),sig:id,signedAt:at,attach:true};if(!S.insp.info.client){S.insp.info.client=name}
    await saveInsp();jobAgreeSync(S.insp);render();toast('Agreement signed and saved with this inspection');break}
  case 'agreset':if(await ask('Remove the signature? The client will need to sign again.','Remove')){const g=S.insp.agreement;if(g&&g.sig)await DB.del('photos',g.sig);S.insp.agreement={fee:g&&g.fee,feeHand:!!(g&&g.feeHand)};await saveInsp();jobAgreeSync(S.insp);render()}break;
  case 'agpdf':{const i=S.insp,g=i.agreement;await printDoc({html:signedPdfHTML({text:g.text,sig:await photoURL(g.sig),name:g.name,at:g.signedAt,proof:g.proof,remote:!!g.remote,address:[i.info.address,i.info.city].filter(Boolean).join(', '),date:i.info.date?fmtDate(i.info.date):''}),
    addr:[i.info.address,i.info.city].filter(Boolean).join(', '),company:REP.company||'',title:`${i.info.date||today()} ${(i.info.address||'inspection').replace(/[^\w\- ]+/g,'').trim()} agreement`,firstHeader:true});break}
  case 'bkoff':await DB.del('settings','_bkdir',true);localSet('bkpaused','');toast('Automatic backups turned off');render();break;
  case 'delpinnew':await delPinNew();render();break;
  case 'delpinforgot':await PRST.app('del');break;
  case 'delpinchg':{const v=await pinAsk('Enter the current delete PIN','','Next',canSetPins()?()=>PRST.app('del'):null);if(v===null)break;if(await delHash(v)!==REP.delPin){toast('Wrong PIN. Nothing changed.');break}await delPinNew('Choose the new delete PIN');render();break}
  case 'delinsp':{const cj=await CALI.mine(S.insp),also=cj?` It also comes off the calendar (${shortDay(cj.date)} at ${t12(cj.start)}), and its invoice ${rcptNo(cj)} is marked VOID.`:'';if(await ask((Sync.on()?'Delete this inspection and its photos from every device and Google Drive? You can bring it back for 30 days from More, Recently deleted.':'Delete this inspection and its photos from this device? You can bring it back for 30 days from More, Recently deleted.')+also)&&await delPinCheck()){if(cj)await CALI.gone(cj);await inspPhotosGone(S.insp);await DB.del('inspections',S.insp.id);await DB.del('settings','_ib-'+S.insp.id,true);RNS.unlog(S.insp.id);S.insp=null;S.stack=[];S.view='home';render();toast('Inspection deleted')}break}
  case 'templates':go('templates');break;
  case 'bin':go('bin');break;
  case 'errlog':go('errlog');break;
  case 'devices':go('devices');break;
  case 'devname':{const v=await promptText('Name for this device','e.g. Jacob\'s Surface','Shown in the Devices list and on every change made here.');if(v===null)break;localSet('devname',v.trim().slice(0,40));DEV.beat(true);await rerender();break}
  case 'devrm':if(await ask('Remove this device from the list? It comes back if that device syncs again.','Remove',false)){try{await DEV.rm(b.dataset.fid)}catch(e){toast(errPlain(e))}await rerender()}break;
  case 'chknow':{BUSY.on('Checking against Google Drive…');try{const r=await CHECK.run();toast(r?(r.up+r.here+r.ph?'Found items out of step. Fixing them now.':'Everything matches Google Drive'):'Needs signal and Google sync');}catch(e){toast(errPlain(e))}finally{BUSY.off()}await rerender();break}
  case 'brok':localSet('brok','1');await rerender();break;
  case 'errcopy':{const t=ERRLOG.text();try{await navigator.clipboard.writeText(t);toast('Error log copied')}catch(err){await saveBlob('field-inspector error log.txt',new Blob([t],{type:'text/plain'}),'text/plain')}break}
  case 'errclear':if(await ask('Clear the error log on this device?','Clear',false)){localSet(ERRLOG.K,'[]');await rerender()}break;
  case 'tsize':TSIZE.set(b.dataset.v);await rerender();break;
  case 'keys':showKeys();break;
  case 'tplkeys':showTplKeys();break;
  case 'shlink':await shLinkGo(b.dataset.k);break;
  case 'shrow':await shRowGo(b.dataset.k);break;
  case 'shhid':await shHidGo(b.dataset.k);break;
  case 'shcmt':await shCmt(b.dataset.k);break;
  case 'shroom':await shRoomFix(b.dataset.k);break;
  case 'tcins':tcInsToggle(b);break;
  case 'tcinsgo':await tcInsGo(b);break;
  case 'secjump':await saveInsp();S.sec=+b.dataset.ix;window.scrollTo(0,0);await rerender();break;
  case 'binrest':try{const {r,ph}=await BIN.restore(b.dataset.id);toast(`${BIN.KIND[r.s]||'Item'} restored${ph&&ph.back?` with ${ph.back} photo${ph.back===1?'':'s'}`:''}${ph&&ph.gone?`. ${ph.gone} photo${ph.gone===1?' was':'s were'} gone for good`:''}`);await rerender()}catch(e){toast(e.message)}break;
  case 'bindrop':if(await ask('Delete this for good? It cannot be brought back after this.','Delete for good')){const k=b.dataset.id,r=await BIN.get(k);await BIN.drop(k);if(r&&r.s==='inspections')for(const p of inspPhotoIds(r.rec))if(!(await DB.get('photos',p)))await BIN.drop('photos/'+p);await rerender()}break;
  case 'binempty':if(await ask('Empty Recently deleted? Everything in it, photos included, is deleted for good.','Empty')){await BIN.purge(true);toast('Emptied');await rerender()}break;
  case 'persistchk':{const st=await PERSIST.check();toast(st==='yes'?'Protected. The browser will keep the app\'s saved work.':'Still not protected. Install the app and open it from its icon, then try again.');await rerender();break}
  case 'persistx':localSet('persistx',String(Date.now()+7*864e5));await rerender();break;
  case 'badfclr':await BADF.edit(m=>{for(const k of Object.keys(m))delete m[k]});toast('Trying again…');Sync.soon(500);if(OG.on())OS.soon(800);await rerender();break;
  case 'ihist':await saveInsp();try{await SNAP.auto(true)}catch(e){}go('ihist');break;
  case 'ihrest':{const r=await DB.get('settings',b.dataset.id),v=r&&(r.inspections||[]).find(x=>x.id===S.insp.id);if(!v){toast('That version is gone');break}
    if(!(await ask(`Go back to the version from ${whenText(r.t)}? The current version is saved first, so you can undo this.`,'Restore',false)))break;
    await saveInsp();await SNAP.take('Before going back to '+whenText(r.t));const x=JSON.parse(JSON.stringify(v)),ph=await BIN.photosBack(x);x.updatedAt=Date.now();await DB.put('inspections',x);S.insp=x;
    toast(`Restored the version from ${whenText(r.t)}${ph.back?`, with ${ph.back} photo${ph.back===1?'':'s'} put back`:''}${ph.gone?`. ${ph.gone} photo${ph.gone===1?' is':'s are'} gone for good`:''}`);back();break}
  case 'bkrestore':try{const h=await showDirectoryPicker({id:'fi-backups',mode:'read'});await restoreFromFolder(h)}catch(e){if(e.name!=='AbortError')await pick('Backup not restored',e.message||String(e),[['ok','OK','primary']])}break;
  case 'edittpl':await USES.flush();S.tpl=await DB.get('templates',b.dataset.id);await refreshMLbl();S.openCmt=null;TLITE.want=true;go('tpl');break;
  case 'tplshare':await tplShare();break;
  case 'newtpl':S.tpl={id:uid(),name:'New template',sections:[{id:uid(),name:'Section 1',items:[{id:uid(),name:'Item 1'}]}]};go('tpl');break;
  case 'tsgo':{S.openCmt=b.dataset.k;const [si,ii]=b.dataset.k.split(':').map(Number);const it=S.tpl.sections[si].items[ii];await rerender();
    const el=document.getElementById(`tc_${it.id}_${b.dataset.ci}`);if(el){TCQ.show(el);el.scrollIntoView({block:'center',behavior:'smooth'});el.focus({preventScroll:true});el.style.outline='3px solid var(--accent)';setTimeout(()=>el.style.outline='',2500)}break}
  case 'tmradd':{const [si,ii]=b.dataset.k.split(':').map(Number),ti=S.tpl.sections[si].items[ii];ti.mrows=[...mrowsOf(ti),{id:'r'+uid().slice(0,6),name:'',opts:[]}];await render();const r=ti.mrows[ti.mrows.length-1];const el=document.getElementById('tmrn_'+r.id);el&&el.focus();break}
  case 'tmrdel':await shRowDel(b.dataset.k);break;
  case 'ticmt':{const was=S.openCmt;S.openCmt=S.openCmt===b.dataset.k?null:b.dataset.k;await tiPatch(was,was===b.dataset.k?null:b.dataset.k);break}
  case 'orefaddtxt':{const o=S.tpl.overview=S.tpl.overview||{};(o.refs=o.refs||[]).push({pid:null,caption:''});OPEN.add('tov');await rerender();document.getElementById(`orc_${o.refs.length-1}`)?.focus();break}
  case 'orefdel':{S.tpl.overview.refs.splice(+b.dataset.ri,1);await rerender();break}
  case 'tovreset':{if(!(await askReset('The overview text you wrote for this template is replaced with the standard text from Report settings.','Nothing is saved until you tap Save template.')))break;const o=S.tpl.overview=S.tpl.overview||{};delete o.intro;delete o.walkthrough;delete o.introR;delete o.walkthroughR;OPEN.add('tov');await rerender();toast('Using the standard overview text');break}
  case 'hpdel':{const s=S.insp.sections[S.sec],f=b.dataset.k||'hphoto',pid=s[f];if(typeof pid!=='string')break;const it=isItemPid(s,pid);
    if(!it)await DB.del('photos',pid);delete s[f];await saveInsp();await rerender();if(it)toast('Photo is back where it was');break}
  case 'hpadd':await hpPick(S.insp.sections[S.sec],b.dataset.k);break;
  case 'hpto':{const s=S.insp.sections[S.sec],l=(HPK.find(x=>x[1]===b.dataset.k)||[])[2]||'';hpUnlink(b.dataset.pid);s[b.dataset.k]=b.dataset.pid;await saveInsp();await rerender();toast(wideOf(s,await designOf(S.insp))?'Photo is now the full-width header':'Photo is now in the top '+l.toLowerCase()+' spot');break}
  case 'hpitem':await hpFromItem(S.insp.sections[S.sec],b.dataset.pid);break;
  case 'hpback':{const s=S.insp.sections[S.sec];hpUnlink(b.dataset.pid);await saveInsp();await rerender();toast('Photo is back where it was');break}
  case 'phneed':{PHN.toggle(S.insp.sections[S.sec]);await saveInsp();await rerender();break}
  case 'trefal':{const sec=S.tpl.sections[+b.dataset.si],r=sec.refs[+b.dataset.ri],v=b.dataset.v;if(!v||(v==='left'&&!r.pid))delete r.align;else r.align=v;OPEN.add('tref_'+sec.id);await rerender();break}
  /* Full-width header photo: on/off, which photo, height, part kept */
  case 'thpw':{const sec=S.tpl.sections[+b.dataset.si],k=b.dataset.k,v=b.dataset.v;
    if(k==='hpW'){if(!v)delete sec.hpW;else if(!sec.hpW)sec.hpW=['hphoto','hpL','hpR'].find(f=>sec[f])||'hphoto'}
    else if(k==='use')sec.hpW=v;else if(v)sec[k]=v;else delete sec[k];
    await rerender();break}
  case 'thpdel':{const sec=S.tpl.sections[+b.dataset.si];delete sec[b.dataset.k||'hphoto'];await rerender();break}
  case 'hsedit':{const D=designFrom(S.tpl),k=b.dataset.k;const r=await styleDialog(D[k]||H0,{fonts:true,bg:k==='secHead'?D.accent:false,title:k==='secHead'?'Section headings':'Item headings',text:k==='secHead'?'Grounds & Site':'Driveway'});
    if(r){const {save,...h}=r;D[k]=h;S.tpl.design=D;await rerender();toast('Heading style changed. Tap Save template to keep it.')}break}
  case 'shsedit':{const sec=S.tpl.sections[+b.dataset.si],k=b.dataset.k,D=designFrom(S.tpl);const r=await styleDialog(sec[k]||(k==='hs'?D.secHead:D.itemHead)||H0,{fonts:true,bg:k==='hs'?D.accent:false,title:(k==='hs'?'Section heading: ':'Item headings: ')+sec.name,text:k==='hs'?sec.name:(sec.items[0]||{}).name||'Item'});
    if(r){const {save,...h}=r;sec[k]=h;await rerender()}break}
  case 'shsreset':{delete S.tpl.sections[+b.dataset.si][b.dataset.k];await rerender();break}
  case 'trpos':{const sec=S.tpl.sections[+b.dataset.si];if(b.dataset.v)sec.refsPos=b.dataset.v;else delete sec.refsPos;OPEN.add('tref_'+sec.id);await rerender();break}
  case 'tpljump':document.getElementById('tplprev').scrollIntoView({behavior:'smooth'});break;
  case 'trefaddtxt':{const sec=S.tpl.sections[+b.dataset.si];(sec.refs=sec.refs||[]).push({pid:null,caption:''});OPEN.add('tref_'+sec.id);await rerender();
    document.getElementById(`trc_${sec.id}_${sec.refs.length-1}`)?.focus();break}
  case 'tlkadd':{const sec=S.tpl.sections[+b.dataset.si];(sec.links=sec.links||[]).push({t:'',u:''});OPEN.add('tlk_'+sec.id);await rerender();document.getElementById(`tlt_${sec.id}_${sec.links.length-1}`)?.focus();break}
  case 'tlkdel':{const sec=S.tpl.sections[+b.dataset.si];sec.links.splice(+b.dataset.li,1);await rerender();break}
  case 'trefdel':{const sec=S.tpl.sections[+b.dataset.si];sec.refs.splice(+b.dataset.ri,1);await rerender();break}
  case 'tsadd':S.tpl.sections.push({id:uid(),name:'New section',items:[]});render();break;
  case 'tiadd':S.tpl.sections[+b.dataset.si].items.push({id:uid(),name:''});await render();{const s=S.tpl&&S.tpl.sections[+b.dataset.si],l=s&&s.items[s.items.length-1],el=l&&document.getElementById('ti_'+l.id);if(el)el.focus()}break;
  case 'tscopy':{const src=S.tpl.sections[+b.dataset.si];const all=(await DB.all('templates')).filter(x=>!x.locked||x.id===S.tpl.id).map(x=>x.id===S.tpl.id?S.tpl:x);
    const o=document.createElement('div');o.className='overlay';
    o.innerHTML=`<form class="dialog"><b>Copy "${esc(src.name)}" to a template</b>
     <label class="f">Template<select id="cp_t">${all.map(x=>`<option value="${x.id}" ${x.id===S.tpl.id?'':''}>${esc(x.name)}${x.id===S.tpl.id?' (this one)':''}</option>`).join('')}</select></label>
     <label class="f">Put it<select id="cp_at"></select></label>
     <label class="f">Section name<input type="text" id="cp_n" value="${esc(src.name)}"></label>
     <div class="muted">Copies every item, comment, material, reference comment and photo, header photo, heading style and code link. The original stays as it is.</div>
     <div class="row"><button type="button" class="btn grow" data-x>Cancel</button><button class="btn primary grow">Copy</button></div></form>`;
    document.body.appendChild(o);const ts=o.querySelector('#cp_t'),at=o.querySelector('#cp_at'),nm=o.querySelector('#cp_n');
    const others=all.filter(x=>x.id!==S.tpl.id);if(others.length)ts.value=others[0].id;
    const fill=()=>{const t=all.find(x=>x.id===ts.value);at.innerHTML='<option value="end">At the end</option><option value="0">At the top</option>'+t.sections.map((x,k)=>`<option value="${k+1}">After ${esc(x.name)}</option>`).join('');
      let n=src.name,k=2;const has=v=>t.sections.some(x=>x.name.trim().toLowerCase()===v.toLowerCase());if(has(n)){while(has(src.name+' '+k))k++;n=src.name+' '+k}nm.value=n};
    ts.onchange=fill;fill();o.querySelector('[data-x]').onclick=()=>o.remove();
    o.querySelector('form').onsubmit=async ev=>{ev.preventDefault();const t=all.find(x=>x.id===ts.value),pos=at.value,name=nm.value.trim()||src.name;o.remove();
      const c=JSON.parse(JSON.stringify(src));c.id=uid();c.name=name;for(const it of c.items||[])it.id=uid();
      const dup=async pid=>{const ph=pid&&await DB.get('photos',pid);if(!ph)return null;const id='ref-'+uid();await DB.put('photos',{id,blob:ph.blob,ref:true});return id};
      for(const k of ['hphoto','hpL','hpR'])if(c[k])c[k]=await dup(c[k])||c[k];for(const r of c.refs||[])if(r.pid)r.pid=await dup(r.pid)||r.pid;
      const k=pos==='end'?t.sections.length:+pos;t.sections.splice(k,0,c);
      if(t===S.tpl){await rerender();toast(`Copied as "${name}". Tap Save template to keep it.`)}else{t.updatedAt=Date.now();await DB.put('templates',t);toast(`"${name}" copied to ${t.name}`)}};break}
  case 'ticopy':await itemMove(+b.dataset.si,+b.dataset.ii,'copy');break;
  case 'tsup':{const i=+b.dataset.si;if(i>0){const x=S.tpl.sections;[x[i-1],x[i]]=[x[i],x[i-1]];render()}break}
  case 'tiup':{const x=S.tpl.sections[+b.dataset.si].items,i=+b.dataset.ii;if(i>0){[x[i-1],x[i]]=[x[i],x[i-1]];render()}break}
  case 'tsdel':S.tpl.sections.splice(+b.dataset.si,1);render();break;
  case 'tidel':if(await shItemDel(+b.dataset.si,+b.dataset.ii))await rerender();break;
  case 'tladd':case 'tldel':case 'tlup':case 'tlstyle':{const L=uniEdit(),li=+b.dataset.li;OPEN.add('tlbl');
    if(a==='tladd'){const r=await styleDialog({color:'red'},{title:'Look for the new label',text:'New label'});if(!r)break;L.push({k:'l'+uid(),name:'New label',...sty(r)})}
    else if(a==='tldel'){if(!(await ask(`Remove the "${L[li].name}" label? Comments already labeled keep their look.`,'Remove')))break;L.splice(li,1)}
    else if(a==='tlup'){if(li>0)[L[li-1],L[li]]=[L[li],L[li-1]]}
    else if(a==='tlstyle'){const r=await styleDialog(L[li],{title:`Look for "${L[li].name}"`,text:L[li].name});if(!r)break;Object.assign(L[li],sty(r))}
    await saveRepNow();await rerender();if(a==='tladd')document.getElementById(`tl_${L.length-1}`)?.select();break}
  case 'armlbl':{S.arm=S.arm||{};const k=b.dataset.k;if(!k||S.arm[b.dataset.item]===k)delete S.arm[b.dataset.item];else S.arm[b.dataset.item]=k;
    const box=b.closest('.lblside');if(box)box.querySelectorAll('[data-a="armlbl"]').forEach(x=>{const on=(x.dataset.k||'')===(S.arm[b.dataset.item]||'');x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)});break}
  case 'pklbl':{const it=findItem(b.dataset.item),p=(it.picked||[]).find(x=>x.id===b.dataset.pk),l=(S.lbls||[])[+b.dataset.li];if(!p||!l)break;
    if(p.label===l.k){Object.assign(p,sty({}));delete p.label}else{Object.assign(p,sty(l));p.label=l.k}
    if(S.pkOpen)delete S.pkOpen[p.id];await saveInsp();await rerender();break}
  case 'xtog':{const k=xtKey(findItem(b.dataset.item));if(OPEN.has(k))OPEN.delete(k);else OPEN.add(k);await rerender();$app.querySelector(`.xtbtn[data-item="${b.dataset.item}"]`)?.focus({preventScroll:true});break}
  case 'pklblx':{S.pkOpen=S.pkOpen||{};S.pkOpen[b.dataset.pk]=!S.pkOpen[b.dataset.pk];await rerender();break}
  case 'ifold':{const it=findItem(b.dataset.item);itFold(it,!itShut(it));if(!itShut(it)&&CBOX.bars)CBOX.bars();break}
  case 'ifoldall':{const sh=foldAnyOpen();for(const it of S.insp.sections[S.sec].items)if(!it.off)itFold(it,sh);break}
  case 'loctog':{const it=findItem(b.dataset.item),o=locOpen(it);if(S.locEdit===it.id)S.locEdit=null;OPEN.delete((o?'lo_':'lh_')+it.id);OPEN.add((o?'lh_':'lo_')+it.id);locPaint(it);document.getElementById('lcb_'+it.id)?.focus({preventScroll:true});break}
  /* Edit template: how a section opens in the report editor. data-si = the section; data-k = one item */
  case 'tfold':{const s=S.tpl.sections[+b.dataset.si];if(b.dataset.v==='1')s.fold=1;else delete s.fold;await rerender();break}
  case 'tlocshow':{const s=S.tpl.sections[+b.dataset.si];if(b.dataset.v==='1')s.locShow=1;else delete s.locShow;await rerender();break}
  case 'tmathide':{const s=S.tpl.sections[+b.dataset.si],v=+b.dataset.v;if(v)s.matHide=v;else delete s.matHide;await rerender();break}
  case 'tphoff':{const s=S.tpl.sections[+b.dataset.si];if(b.dataset.v==='1')s.phOff=1;else delete s.phOff;await rerender();break}
  case 'tphuse':{const s=S.tpl.sections[+b.dataset.si];if(b.dataset.v)s.phUse=b.dataset.v;else delete s.phUse;await rerender();break}
  case 'timat':{const [si,ii]=b.dataset.k.split(':').map(Number),it=S.tpl.sections[si].items[ii];if(b.dataset.v==='')delete it.matHide;else it.matHide=+b.dataset.v;await tiPatch(b.dataset.k);break}
  case 'tisna':{const [si,ii]=b.dataset.k.split(':').map(Number),it=S.tpl.sections[si].items[ii],n=snaTap(it,b.dataset.r);await tiPatch(b.dataset.k);if(n)toast(`Also set in ${n} linked ${n>1?'places':'place'}. Tap Save template to keep it.`);break}
  case 'tiopt':{const [si,ii]=b.dataset.k.split(':').map(Number),it=S.tpl.sections[si].items[ii],p=b.dataset.p;optSet(it,p,!optGet(it,p));await tiPatch(b.dataset.k);break}
  case 'tioptall':{const [si,ii]=b.dataset.k.split(':').map(Number),it=S.tpl.sections[si].items[ii],n=optCopy(it).length;await tiPatch(b.dataset.k);toast(`${n} more \u201c${it.name.trim()}\u201d item${n>1?'s':''} changed. Tap Save template to keep it.`);break}
  case 'tifold':{const [si,ii]=b.dataset.k.split(':').map(Number),it=S.tpl.sections[si].items[ii];if(b.dataset.v==='')delete it.fold;else it.fold=+b.dataset.v;await tiPatch(b.dataset.k);break}
  case 'edshut':edShutToggle(b.closest('.edsec'));break;
  case 'tplgo':tplGo(b.dataset.to);break;
  case 'edshutall':{const on=b.dataset.v==='1',set=new Set(on?S.tpl.sections.map(x=>x.id):[]);edShutSave(S.tpl,set);document.querySelectorAll('.edsec[data-sid]').forEach(box=>{box.classList.toggle('shut',on);const h=box.querySelector('.edsecno');h.setAttribute('aria-expanded',!on);h.querySelector('.edcar').innerHTML=on?'&#9656; Open':'&#9662; Minimize'});break}
  case 'tplsave':await tplSave();break;
  case 'cmtlib':S.libq='';go('cmtlib');break;
  case 'pinlock':if(await ask('Lock this device? The PIN is needed to open the app again here. Nothing is deleted.','Lock',false)){localSet('pinok','');location.reload()}break;
  case 'liblock':case 'libunlock':{if(a==='libunlock'&&!(await ask('Unlock the comment library so it can be changed?','Unlock',false)))break;S.lib.locked=a==='liblock';await libPut(S.lib);await rerender();toast(S.lib.locked?'Library locked':'Library unlocked');break}
  case 'libgadd':S.lib.groups.push({id:uid(),name:'New group',comments:[{t:'',color:'',hl:'',uses:0}]});await libPut(S.lib);OPEN.add('lg_'+S.lib.groups[S.lib.groups.length-1].id);await rerender();break;
  case 'libgdel':{const g=S.lib.groups[+b.dataset.gi];if(!(await ask(`Delete the group "${g.name}" and its ${g.comments.length} comments from the library? Templates keep their own copies.`,'Delete')))break;S.lib.groups.splice(+b.dataset.gi,1);await libPut(S.lib);await rerender();break}
  case 'libcadd':{const g=S.lib.groups[+b.dataset.gi];g.comments.push({t:'',color:'',hl:'',uses:0});OPEN.add('lg_'+g.id);await libPut(S.lib);await rerender();break}
  case 'libcdel':{const [gi,ci]=b.dataset.k.split(':').map(Number);S.lib.groups[gi].comments.splice(ci,1);await libPut(S.lib);await rerender();break}
  case 'libcup':{const [gi,ci]=b.dataset.k.split(':').map(Number),x=S.lib.groups[gi].comments;if(ci>0){[x[ci-1],x[ci]]=[x[ci],x[ci-1]];await libPut(S.lib);await rerender()}break}
  case 'tclib':{const [si,ii]=b.dataset.k.split(':').map(Number);const n=await libPick(S.tpl.sections[si].items[ii]);if(n){await rerender();toast(`${n} comment${n===1?'':'s'} added. Tap Save template to keep them.`)}break}
  case 'tc2lib':{const L=await libGet();if(L.locked){toast('The comment library is locked. Unlock it in Comment library first.');break}const [si,ii]=b.dataset.k.split(':').map(Number),sec=S.tpl.sections[si],it=sec.items[ii];
    const n=libAdd(L,`${sec.name}: ${it.name}`,(it.comments||[]).map(cm));await libPut(L);toast(n?`${n} comment${n===1?'':'s'} saved to the library under "${sec.name}: ${it.name}"`:'They are already in the library');break}
  case 'tpllock':{if(!(await ask(`Lock "${S.tpl.name}" as a master template? It is saved and can't be changed until you unlock it. You can make working copies to change and use.`,'Lock',false)))break;shFlush();
    S.tpl.sections.forEach(s=>{s.items=s.items.filter(i=>i.name.trim());s.items.forEach(i=>i.comments=(i.comments||[]).map(cm).map(c=>({...c,t:c.t.trim()})).filter(c=>c.t))});S.tpl.locked=true;S.tpl.updatedAt=Date.now();await DB.put('templates',S.tpl);await rerender();toast('Locked as a master');break}
  case 'tplunlock':if(await ask(`Unlock the master "${S.tpl.name}" so it can be changed?`,'Unlock',false)){S.tpl.locked=false;S.tpl.updatedAt=Date.now();await DB.put('templates',S.tpl);await rerender();toast('Unlocked')}break;
  case 'tplcopy':{const m=S.tpl,c=JSON.parse(JSON.stringify(m));c.id=uid();c.locked=false;c.masterId=m.id;c.updatedAt=Date.now();delete c._u;
    const base=m.name.replace(/\s*\(master\)\s*$/i,'');const names=(await DB.all('templates')).map(x=>x.name.toLowerCase());let n=base+' (in use)',k=2;while(names.includes(n.toLowerCase()))n=base+' (in use '+(k++)+')';c.name=n;
    await DB.put('templates',c);S.tpl=c;await rerender();toast(`Working copy "${n}" made. Change it and tap Save template.`);break}
  case 'tplpull':{const m=await DB.get('templates',S.tpl.masterId);if(!m){toast('The master was deleted');break}const n=tplMerge(S.tpl,m);await rerender();toast(n?`${n} new section${n===1?'':'s'}, item${n===1?'':'s'} or comment${n===1?'':'s'} added from the master. Tap Save template to keep them.`:'Nothing new in the master');break}
  case 'tplreset':{const m=await DB.get('templates',S.tpl.masterId);if(!m){toast('The master was deleted');break}if(!(await askReset(`Everything in this copy is replaced with the master "${m.name}". Changes you made in this copy are lost.`,'Nothing is saved until you tap Save template.')))break;
    const c=JSON.parse(JSON.stringify(m));for(const k of ['sections','design','overview','labels'])if(c[k]!==undefined)S.tpl[k]=c[k];else delete S.tpl[k];await rerender();toast('Reset to the master. Tap Save template to keep it.');break}
  case 'rbset':localSet(b.dataset.k,b.dataset.v);applyTheme();if(b.dataset.k==='rbh'){await rerender();break}for(const x of b.parentElement.children){const on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)}break;
  case 'edcol':localSet('edcol',b.dataset.v);render();break;
  case 'tpldup':{const c=JSON.parse(JSON.stringify(S.tpl));c.id=uid();c.name=S.tpl.name+' (copy)';await DB.put('templates',c);S.tpl=c;render();toast('Copy created');break}
  case 'tpldel':{const all=await DB.all('templates');if(all.length<=1){toast('Keep at least one template');return}if(await ask(`Delete the template "${S.tpl.name}"? Inspections already started are not affected. You can bring it back for 30 days from More, Recently deleted.`)&&await delPinCheck('This template will be deleted.')){await DB.del('templates',S.tpl.id);back()}break}
  }
});
$app.addEventListener('mousedown',e=>{if(e.target.closest('[data-rte],[data-a="o-rcaa"]'))e.preventDefault()});
$app.addEventListener('click',e=>{const b=e.target.closest('[data-rte]');if(!b)return;e.stopPropagation();
  const key=b.closest('[data-rtewrap]').dataset.rtewrap,a=b.dataset.rte;
  if(a==='fore')penSet('fore',b.dataset.v);else if(a==='hili')penSet('hili',b.dataset.v);else if(a==='clear'){penSet('fore');penSet('hili')}
  const ed=rteRestore(key);
  if(!ed){if(a==='fore'||a==='hili'||a==='clear'){const e2=document.querySelector(`[data-rteed="${key}"]`);if(e2)e2.focus();toast(a==='clear'?'Plain text from here on':'New typing uses this color until you change it');return}toast('Select some words first');return}
  try{document.execCommand('styleWithCSS',false,true)}catch(x){}
if(a==='bold'||a==='underline')document.execCommand(a);else if(a==='fore')document.execCommand('foreColor',false,b.dataset.v);
  else if(a==='hili')document.execCommand('hiliteColor',false,b.dataset.v);else if(a==='clear')document.execCommand('removeFormat');
  rteSave(ed)},true);
/* Sticky color (Jacob 2026-12-06): the last text color / highlight picked in an editor stays on for new typing, in every editor on this device, until changed (Default color / None / Clear style turn it off). */
let RTE_PEN=(()=>{try{return JSON.parse(localGet('rtepen')||'{}')||{}}catch(e){return {}}})();
function penSet(k,v){const n=(v||'').replace('#','').toUpperCase();if(!v||n==='1B2530'||v==='transparent')delete RTE_PEN[k];else RTE_PEN[k]=v;localSet('rtepen',JSON.stringify(RTE_PEN))}
function penApply(){const s=getSelection();if(!s.rangeCount||!s.isCollapsed||(!RTE_PEN.fore&&!RTE_PEN.hili))return;const n=s.anchorNode,el=n&&(n.nodeType===1?n:n.parentElement);if(!el||!el.closest('[data-rteed]'))return;
  try{document.execCommand('styleWithCSS',false,true)}catch(x){}const cs=getComputedStyle(el);
  if(RTE_PEN.fore&&rgbHex(cs.color)!==RTE_PEN.fore.replace('#','').toUpperCase())document.execCommand('foreColor',false,RTE_PEN.fore);
  if(RTE_PEN.hili&&rgbHex(cs.backgroundColor)!==RTE_PEN.hili.replace('#','').toUpperCase())document.execCommand('hiliteColor',false,RTE_PEN.hili)}
document.addEventListener('beforeinput',e=>{if(e.inputType==='insertText'||e.inputType==='insertReplacementText')penApply()},true);
document.addEventListener('compositionstart',()=>penApply(),true);
function rteSave(ed){const k=ed.dataset.rteed,R=rteParse(ed),txt=runsText(R);
  if(k.startsWith('rc:')){const f=k.slice(3);rcPut(f,txt);rcPut(f+'R',R.some(p=>p.some(r=>r.color||r.hl||r.b||r.u||r.font))?R:null);rcPrevSoon();return}
  if(k.startsWith('rs:')||k.startsWith('ovt:')){const q=k.split(':'),f=q.pop(),a=q[0]==='rs'?REP:(REP.ovTypes||[])[+q[1]];if(!a)return;a[f]=txt;if(LAL.styled(R))a[f+'R']=R;else delete a[f+'R'];saveRepSoon();return}
  const o=S.tpl.overview=S.tpl.overview||{};
  if(k.startsWith('sr:')){const [,si,ri]=k.split(':').map(Number);const r=S.tpl.sections[si].refs[ri];r.caption=txt;r.capR=R}
  else if(k.startsWith('or:')){const r=o.refs[+k.split(':')[1]];r.caption=txt;r.capR=R}
  else{o[k+'R']=R;o[k]=txt}
  tplPreviewSoon()}
/* Remember the last selection inside an editor, so toolbar taps on phones and the font list still apply to it */
let RTE_SEL=null;document.addEventListener('selectionchange',()=>{const s=getSelection();if(!s.rangeCount||s.isCollapsed)return;const n=s.anchorNode,el=n&&(n.nodeType===1?n:n.parentElement);const ed=el&&el.closest('[data-rteed]');if(ed)RTE_SEL={ed,r:s.getRangeAt(0).cloneRange()}});
function rteRestore(key){const ed=document.querySelector(`[data-rteed="${key}"]`),s=getSelection();
  if(s.rangeCount&&!s.isCollapsed&&ed.contains(s.anchorNode))return ed;
  if(RTE_SEL&&RTE_SEL.ed===ed){ed.focus({preventScroll:true});s.removeAllRanges();s.addRange(RTE_SEL.r);return ed}return null}
$app.addEventListener('change',e=>{const t=e.target;if(t.dataset.rtefont===undefined)return;e.stopPropagation();const ed=rteRestore(t.dataset.rtefont);const f=t.value;t.value='';
  if(!ed||!f){if(f)toast('Select some words first');return}try{document.execCommand('styleWithCSS',false,true)}catch(x){}document.execCommand('fontName',false,f);rteSave(ed)},true);
$app.addEventListener('input',e=>{const t=e.target,d=t.dataset;
  if(d.rteed){rteSave(t);return}
  if(d.plrow!==undefined){const [iid,rid]=d.plrow.split(':'),it=findItem(iid);if(it){it.msel={...(it.msel||{}),[rid]:t.value.trim()?[t.value.trim()]:[]};saveInspSoon()}return}
  if(d.docf!==undefined){const x=(S.insp.docs||[])[+d.ix];if(x){x[d.docf]=t.value;saveInspSoon()}return}
  if(d.dzt!==undefined){const D=designFrom(S.tpl);D[d.dzt]=t.value;S.tpl.design=D;return}
  if(d.agfee!==undefined){const el=document.getElementById('agtext');if(el)el.innerHTML=agreeFill(agText(S.agIds||['std']),S.insp,t.value.trim()).split('\n').map(l=>l.trim()?`<p style="margin:0 0 8px">${esc(l)}</p>`:'').join('');return}
  if(d.isearch!==undefined){cmtSearch(t);return}
  if(d.tsearch!==undefined){tplSearch(+d.tsearch,t.value);return}
  if(S.view==='tpl')tplPreviewSoon();
  if(d.info&&S.view==='info')t.classList.toggle('blank',!t.value.trim());
  if(d.info&&e.isTrusted){const r=document.getElementById('fo_'+d.info);if(r)r.innerHTML=chipRow(d.info,t.value)}
  if(d.info==='client'&&e.isTrusted){clearTimeout(S.clT);S.clT=setTimeout(()=>clientSugg(t.value),150)}
  if(d.note){findItem(d.note).notes=t.value;saveInspSoon()}
  else if(d.pk){const [iid,pid]=d.pk.split(':');const p=(findItem(iid).picked||[]).find(x=>x.id===pid);if(p){const it=findItem(iid);if(!p.src&&p.text!==t.value&&(it.comments||[]).some(c=>cm(c).t===p.text))p.src=p.text;p.text=t.value;p.ed=1;const tb=document.getElementById('pkt_'+pid);if(tb)tb.hidden=!pkShowTpl(it,p);saveInspSoon()}}
  else if(d.gnotes!==undefined){S.insp.notes=t.value;saveInspSoon()}
  else if(d.info&&S.view==='info'){S.insp.info[d.info]=t.value;saveInspSoon()}
  else if(d.ovt!==undefined){const a=(REP.ovTypes||[])[+d.ovt];if(a){a[d.ovf]=t.value;saveRepSoon()}}
  else if(d.agx!==undefined){const a=(REP.agreements||[]).find(x=>x.id===d.agx);if(a){a[d.agf]=t.value;saveRepSoon()}}
  else if(d.rs){REP[d.rs]=t.value;saveRepSoon()}
  else if(d.tinote!==undefined){S.tpl.sections[+d.tinote].inote=t.value}
  else if(d.tlk){const [si,li,k]=d.tlk.split(':');S.tpl.sections[+si].links[+li][k]=t.value}
  else if(d.tov){const o=S.tpl.overview=S.tpl.overview||{};o[d.tov]=t.value}
  else if(d.orc!==undefined){S.tpl.overview.refs[+d.orc].caption=t.value}
  else if(d.trc){const [si,ri]=d.trc.split(':').map(Number);S.tpl.sections[si].refs[ri].caption=t.value}
  else if(d.tplname!==undefined)S.tpl.name=t.value;
  else if(d.tlbl!==undefined){uniEdit()[+d.tlbl].name=t.value;saveRepSoon()}
  else if(d.tsec){const s=S.tpl.sections[+d.tsec];s.name=t.value;const n=document.querySelector(`.tplnav [data-to="${CSS.escape(s.id)}"] .grow`);if(n)n.textContent=t.value||'(no name)'}
  else if(d.tsloc!==undefined){const v=t.value.split(',').map(x=>x.trim()).filter(Boolean);if(v.length)S.tpl.sections[+d.tsloc].locs=v;else delete S.tpl.sections[+d.tsloc].locs}
  else if(d.tiloc){const [si,ii]=d.tiloc.split(':').map(Number),v=t.value.split(',').map(x=>x.trim()).filter(Boolean),ti=S.tpl.sections[si].items[ii];if(v.length)ti.locs=v;else delete ti.locs}
  else if(d.tmat){const [si,ii]=d.tmat.split(':').map(Number);S.tpl.sections[si].items[ii].mats=t.value.split(',').map(x=>x.trim()).filter(Boolean)}
  else if(d.tmatn){const [si,ii]=d.tmatn.split(':').map(Number),ti=S.tpl.sections[si].items[ii];if(t.value.trim())ti.matName=t.value;else delete ti.matName}
  else if(d.tmrn){const [si,ii,ri]=d.tmrn.split(':').map(Number);S.tpl.sections[si].items[ii].mrows[ri].name=t.value}
  else if(d.tmro){const [si,ii,ri]=d.tmro.split(':').map(Number);S.tpl.sections[si].items[ii].mrows[ri].opts=t.value.split(',').map(x=>x.trim()).filter(Boolean)}
  else if(d.tcmg){const [si,ii,ci]=d.tcmg.split(':').map(Number),L=S.tpl.sections[si].items[ii].comments;L[ci]=cm(L[ci]);if(t.value)L[ci].mg=t.value;else delete L[ci].mg;{const TI=S.tpl.sections[si].items[ii],s=cSlot(TI,L[ci]);if(L[ci].def&&L.some((x,k)=>k!==ci&&cm(x).def&&cSlot(TI,cm(x))===s)){delete L[ci].def;toast('There is already a ★ default there, so this one is no longer a default.')}}tiPatch(si+':'+ii)}
  else if(d.tc){const [si,ii,ci]=d.tc.split(':').map(Number);S.tpl.sections[si].items[ii].comments[ci].t=t.value}
  else if(d.titem){const [si,ii]=d.titem.split(':').map(Number);S.tpl.sections[si].items[ii].name=t.value}
});
$app.addEventListener('change',async e=>{const t=e.target;
  if(S.view==='tpl'&&S.tpl){const d=t.dataset;if(d.tc)shTyped(t);else if(d.tmat||d.tmatn||d.tmrn||d.tmro||d.titem)shFlush()}
  if(t.dataset.hfpic!==undefined&&t.files.length&&S.tpl){const ok=await HFW.setPic(t.dataset.hfpic,t.files[0]);t.value='';if(ok){await rerender();toast('Full-width picture added')}return}
  if(t.dataset.cvtimg!==undefined&&t.files.length&&S.tpl){const f=t.files[0];let blob=f;
    try{const bm=await createImageBitmap(f);const k=Math.min(1,1600/Math.max(bm.width,bm.height));const c=document.createElement('canvas');c.width=Math.round(bm.width*k);c.height=Math.round(bm.height*k);c.getContext('2d').drawImage(bm,0,0,c.width,c.height);
      const png=/png|gif|webp|svg/.test(f.type);blob=await new Promise(r=>c.toBlob(b=>r(b||f),png?'image/png':'image/jpeg',.92))}catch(e){}
    const id='ref-ttl-'+uid();await DB.put('photos',{id,blob,ref:true});const D=designFrom(S.tpl);D.cvTitleImg=id;S.tpl.design=D;S.cvTitleURL=await photoURL(id);t.value='';await rerender();toast('Title picture set');return}
  if(t.dataset.logo!==undefined&&t.files.length){const f=t.files[0];let blob=f;
    try{const bm=await createImageBitmap(f);const k=Math.min(1,800/Math.max(bm.width,bm.height));const c=document.createElement('canvas');c.width=Math.round(bm.width*k);c.height=Math.round(bm.height*k);c.getContext('2d').drawImage(bm,0,0,c.width,c.height);
      const png=/png|gif|webp|svg/.test(f.type);blob=await new Promise(r=>c.toBlob(b=>r(b||f),png?'image/png':'image/jpeg',.92))}catch(e){}
    const id='logo-'+uid();await DB.put('photos',{id,blob,ref:true});if(REP.logo)await DB.del('photos',REP.logo);REP.logo=id;saveRepSoon();S.logoURL=await photoURL(id);t.value='';await rerender();toast('Logo added');return}
  if(t.dataset.dzsel!==undefined){const D=designFrom(S.tpl);D[t.dataset.dzsel]=t.value;S.tpl.design=D;await rerender();return}
  if(t.dataset.cvjoin!==undefined){const D=designFrom(S.tpl),a=cvOf(D),x=a[+t.dataset.cvjoin];x.join=t.checked;if(t.checked){x.gap='0';if(x.align===a[+t.dataset.cvjoin-1].align)x.align=a[+t.dataset.cvjoin-1].align==='center'?'right':'center'}D.cv=a;S.tpl.design=D;await rerender();return}
  if(t.dataset.cvon!==undefined||t.dataset.cv!==undefined){const D=designFrom(S.tpl),a=cvOf(D);if(t.dataset.cvon!==undefined)a[+t.dataset.cvon].on=t.checked;else{const [ix,f]=t.dataset.cv.split(':');a[+ix][f]=t.value}D.cv=a;S.tpl.design=D;await rerender();return}
  if(t.dataset.hf!==undefined||t.dataset.hfo!==undefined){const D=designFrom(S.tpl),H=hfOf(D);if(t.dataset.hf!==undefined){const [p,k]=t.dataset.hf.split(':');H[p][k]=t.value}else{const k=t.dataset.hfo;H[k]=t.type==='checkbox'?t.checked:t.value}D.hf=H;S.tpl.design=D;await rerender();return}
  if(t.dataset.bkset!==undefined){localSet(t.dataset.bkset,t.value);toast('Saved');return}
  if(t.dataset.j==='client.name'&&S.job){clearTimeout(S.retT);await returnCheck();return}
  if(t.dataset.edcolc!==undefined){localSet('edcolc',t.value);render();return}
  if(t.dataset.netmode!==undefined){localSet('net_'+t.dataset.netmode,t.value);toast(t.value==='wifi'?'Waits for Wi-Fi on this device':'Syncs on Wi-Fi and mobile data');Sync.soon(1500);OS.soon(1500);return}
  if(t.dataset.wake!==undefined){localSet('wake',t.checked?'1':'0');WAKE.sync();toast(t.checked?'Screen stays on during inspections':'Screen locks normally');return}
  if(t.dataset.allinsp!==undefined){localSet('allinsp',t.checked?'1':'');if(t.checked){const m=await ARCH.map();for(const k of Object.keys(m))if(m[k].o)delete m[k];await ARCH.save(m);toast('Other inspectors\' inspections will download at the next sync')}else toast('Other inspectors\' inspections will be removed from this device at the next sync');Sync.soon(1000);return}
  if(t.dataset.rptdrive!==undefined){OFF.rptDrive=t.checked;await saveOff();toast(t.checked?'On for every device. Add the final PDF from each inspection screen.':'Off. Reports already in Drive stay there.');await rerender();return}
  if(t.dataset.keepdays!==undefined){localSet('keepdays',t.value);toast(+t.value?'Saved. Older inspections are removed after the next sync.':'Saved. Everything stays on this device.');if(+t.value)Sync.soon(1000);return}
  if(t.dataset.walk!==undefined){const D=designFrom(S.tpl);D.walk=t.checked;S.tpl.design=D;OPEN.add('tov');await rerender();return}
  if(t.dataset.docrep!==undefined){S.insp.docs[+t.dataset.docrep].inReport=t.checked;await saveInsp();toast(t.checked?'Will be in the report':'Left out of the report');return}
  if(t.dataset.docfile!==undefined){const d=S.insp.docs[+t.dataset.docfile],fl=[...t.files];t.value='';let off=0;
    for(const file of fl){const id=uid(),pdf=/pdf/i.test(file.type)||/\.pdf$/i.test(file.name);const blob=pdf?file:await shrinkImage(file,2000,.85);
      await DB.put('photos',{id,blob,inspectionId:S.insp.id,doc:1});const f={pid:id,name:file.name,type:pdf?'application/pdf':(blob.type||'image/jpeg')};d.files=d.files||[];d.files.push(f);
      if(pdf&&!(await docMakePages(f)))off++}
    await saveInsp();await rerender();toast(off?'Saved, but the PDF pages could not be added to the report. The file may be damaged or password protected.':fl.length>1?`${fl.length} files added`:'File added');return}
  if(t.dataset.agattach!==undefined){S.insp.agreement.attach=t.checked;await saveInsp();toast(t.checked?'Agreement will be added to reports':'Agreement left out of reports');return}
  if(t.dataset.trefpos!==undefined){const [si,ri]=t.dataset.trefpos.split(':').map(Number);const sec=S.tpl.sections[si],r=sec.refs[ri];if(t.value)r.pos=t.value;else delete r.pos;OPEN.add('tref_'+sec.id);toast('Tap Save template to keep it.');return}
  if(t.dataset.trposi!==undefined){const sec=S.tpl.sections[+t.dataset.trposi];if(t.value)sec.refsPos=t.value;else delete sec.refsPos;OPEN.add('tref_'+sec.id);await rerender();return}
  if(t.dataset.tlkch!==undefined){const n=+t.value;if(!n)return;const sec=S.tpl.sections[+t.dataset.tlkch];sec.links=sec.links||[];const l=chLink(n);
    if(!sec.links.some(x=>x.u===l.u))sec.links.push(l);OPEN.add('tlk_'+sec.id);await rerender();return}
  if(t.id==='bkChkFile'&&t.files[0]){const f=t.files[0];await BKCHK.run(f);t.value='';return}
  if((t.id==='importFile'||t.id==='hoFile'||t.id==='shrFile'||t.id==='tplFile')&&t.files[0]){await importFile(t.files[0]);t.value='';return}
  if(t.dataset.sumon!==undefined){const [si,ii,pi]=t.dataset.sumon.split(':'),it=S.insp.sections[+si].items[+ii];
    if(pi==='n'){if(t.checked)delete it.nosumN;else it.nosumN=true}else{const p=it.picked[+pi];p.nosum=!t.checked}
    await saveInsp();await rerender();toast(t.checked?'Back in the summary':'Left out of the summary (still in its section)');return}
  if(t.dataset.oref!==undefined&&t.files.length){const o=S.tpl.overview=S.tpl.overview||{};o.refs=o.refs||[];
    for(const f of t.files){const blob=await shrinkImage(f,1600,0.8);const id='ref-'+uid();await DB.put('photos',{id,blob,ref:true});o.refs.push({pid:id,caption:''})}
    OPEN.add('tov');await rerender();toast('Photo added. Add a caption if you like, then Save template.');return}
  if(t.dataset.tref!==undefined&&t.files.length){const sec=S.tpl.sections[+t.dataset.tref];sec.refs=sec.refs||[];
    for(const f of t.files){const blob=await shrinkImage(f,1600,0.8);const id='ref-'+uid();await DB.put('photos',{id,blob,ref:true});sec.refs.push({pid:id,caption:''})}
    await rerender();toast('Photo added. Add a caption if you like, then Save template.');return}
  if(t.dataset.hphoto!==undefined&&t.files.length){const s=S.insp.sections[S.sec];const blob=await shrinkImage(t.files[0],1600,0.8);const id=uid();await DB.put('photos',{id,blob,inspectionId:S.insp.id});
    const f=S.hpSlot||'hphoto';S.hpSlot='';if(typeof s[f]==='string'&&!isItemPid(s,s[f]))await DB.del('photos',s[f]);s[f]=id;await saveInsp();await rerender();t.value='';toast('Header photo set');return}
  if(t.dataset.thphoto!==undefined&&t.files.length){const sec=S.tpl.sections[+t.dataset.thphoto];const blob=await shrinkImage(t.files[0],1600,0.8);const id='ref-'+uid();await DB.put('photos',{id,blob,ref:true});
    sec[t.dataset.k||'hphoto']=id;await rerender();t.value='';toast('Header photo added. Tap Save template to keep it.');return}
  if(t.dataset.cover!==undefined&&t.files.length){const blob=await shrinkImage(t.files[0],1600,0.8);const id=uid();await DB.put('photos',{id,blob,inspectionId:S.insp.id});
    if(S.insp.cover)await DB.del('photos',S.insp.cover);S.insp.cover=id;await saveInsp();await rerender();toast('Cover photo set');return}
  if(t.dataset.plate&&t.files.length){const it=findItem(t.dataset.plate),f=t.files[0];t.value='';const r=await plateDlg(it,f,await plateCfg(it));if(r){await plateApply(it,r);const y=scrollY;await render();scrollTo(0,y)}return}
  if(t.dataset.photo&&t.files.length){const fl=[...t.files];t.value='';await ADDP.add(t.dataset.photo,fl)}
});
$app.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.isrch'))e.preventDefault()},true);
$app.addEventListener('keyup',e=>{if(e.target.classList&&e.target.classList.contains('isrch')&&(e.key===' '||e.key==='Enter'))e.preventDefault()},true);
/* Agreements screen: a new name shows on the buttons above while it is typed */
$app.addEventListener('input',e=>{const d=e.target.dataset,id=d.rs==='agName'?'std':d.agf==='name'?d.agx:'';if(!id)return;const nm=e.target.value.trim()||(id==='std'?'Standard agreement':'(no name)');
  for(const x of $app.querySelectorAll('[data-agn]'))if(x.dataset.agn===id)x.textContent=nm});
$app.addEventListener('toggle',e=>{const d=e.target;if(d.dataset&&d.dataset.spm)SPM.set(d.dataset.spm,!d.open);if(d.dataset&&d.dataset.det){d.open?OPEN.add(d.dataset.det):OPEN.delete(d.dataset.det)}},true);
document.addEventListener('visibilitychange',async()=>{if(document.hidden){await saveInsp();if(Sync.on()&&Sync.waiting)Sync.run()}});

/* Built-in reference diagrams for the Standard Residential template's Grounds section (added once) */
async function addBuiltinRefs(){
  if(localGet('refs-added'))return;
  try{const t=await DB.get('templates','tpl-standard');const g=t&&t.sections.find(x=>x.name==='Grounds & Site');
    if(g&&!(g.refs||[]).length){
      const add=async(id,file,caption)=>{if(!(await DB.get('photos',id))){const r=await fetch(file);if(!r.ok)throw 0;await DB.put('photos',{id,blob:await r.blob(),ref:true,_u:1},true)}return {pid:id,caption}};
      g.refs=[await add('ref-grading','refs/grading.jpg','Proper grading: soil should slope away from the foundation at least 6 in. within the first 10 ft, and downspouts should discharge at least 4 ft from the house.'),
              await add('ref-vegetation','refs/vegetation.jpg','Vegetation: keep shrubs trimmed back from the siding and tree limbs off the roof to allow airflow and limit moisture and pest damage.')];
      await DB.put('templates',t,true)}
    localSet('refs-added','1')}catch(e){}
  if(!localGet('refs-lights')){try{const t=await DB.get('templates','tpl-standard');const g=t&&t.sections.find(x=>x.name==='Exterior');
    if(g){const txt='Having exterior lights on at night helps to prevent trip hazards, improves security, and helps to brighten up the home.';g.refs=g.refs||[];
      if(!g.refs.some(r=>r.caption===txt)){g.refs.push({pid:null,caption:txt});await DB.put('templates',t,true)}}localSet('refs-lights','1')}catch(e){}}
}
/* ---------- Example report from a template (kept in memory, not saved as an inspection) ---------- */
/* Test inspection (Jacob 2026-12-09): a throwaway inspection built from the template as it is right now.
   Never saved: saveInsp skips it, its photos are tracked and deleted when the next one opens or the app starts.
   Since 2026-12-29 it opens blank, exactly like a new inspection: the same "What does this house have?" question (choices not remembered),
   nothing filled in but today's date and the inspector, and only the template's own default comments. Example Word / PDF still use exampleInsp. */
const testBanner=i=>i.test?`<div class="banner" style="border-color:#6a3fa0;background:color-mix(in srgb,#6a3fa0 12%,var(--surface))"><b>Test inspection.</b> Blank, from &quot;${esc(i.templateName)}&quot; as it is right now. Nothing here is saved, and it is not in your inspections.</div>`:'';
function tstTrack(id){try{const L=JSON.parse(localGet('tstph')||'[]');L.push(id);localSet('tstph',JSON.stringify(L))}catch(e){}}
async function tstClean(){let L=[];try{L=JSON.parse(localGet('tstph')||'[]')}catch(e){}for(const id of L)await DB.del('photos',id,false,false).catch(()=>{});localSet('tstph','[]')}
async function openTestInsp(tpl){const t=JSON.parse(JSON.stringify(tpl));for(const s of t.sections)for(const i of s.items)i.comments=(i.comments||[]).map(cm);
  const pk=await askSecs(t,{test:true});if(!pk)return;await tstClean();const info={date:today(),time:'',inspector:meName()};if(pk.foundation)info.foundation=pk.foundation;
  S.insp={id:'tst-'+uid(),test:true,_tpl:t,dev:devId(),templateName:t.name,info,notes:'',createdAt:Date.now(),updatedAt:Date.now(),library:JSON.parse(JSON.stringify(t.sections)),sections:pk.sections,...(pk.units?{units:pk.units}:{})};
  S.sec=0;S.foldFor=null;go('insp')}
async function exampleInsp(tpl){const t=JSON.parse(JSON.stringify(tpl));for(const s of t.sections)for(const i of s.items)i.comments=(i.comments||[]).map(cm);
  let blob=null;try{const im=new Image();im.src=SAMPLE_PH;await im.decode();const c=document.createElement('canvas');c.width=1200;c.height=900;c.getContext('2d').drawImage(im,0,0,1200,900);blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.85))}catch(e){}
  const pid=blob?'tmpex-'+uid():null;if(pid)await DB.put('photos',{id:pid,blob,ref:true},true);
  const R=['S','M','D'];let n=0;
  const sections=t.sections.map(ts=>{const x=newSection(ts);let ph=false;x.items.forEach(it=>{const c=it.comments.find(k=>k.def)||it.comments.find(k=>k.label)||it.comments[0];const ok=c&&/appeared (adequate|properly|functional|to be)|functional at|no (visible |apparent )?(defects|deficienc|issues)|satisfactory|installed (as|per)/i.test(c.t);const r=!c||ok?'S':R[1+(n++%2)];it.rating='';const own=c&&(c.label||c.color||c.hl);if(!((it.picked||[]).length>1))it.picked=c?[{id:uid(),text:fillPlate(fillRoom(c.t,x,it,c.mg),{serial:'2214B07731',model:'XG40T06',brand:'Rheem',size:'40 gallons',fuel:'Gas',y:new Date().getFullYear()-12,m:6}).replace(FILL_RE,(m,g)=>g.split('|')[0]),...sty(c),...(c.label?{label:c.label}:{}),...(own?{}:{color:{S:'green',M:'orange',D:'red'}[r]}),...(c.mg?{mg:c.mg}:{}),...(c.def?{auto:true}:{})}]:[];
    if((it.mats||MATS[it.name]||[]).length){const was=optSnap(it);it.mat=[(it.mats||MATS[it.name])[0]];optSync(it,was)}if(r==='D'&&pid&&!ph){it.photos=[pid];ph=true}});return x});
  const insp={id:'exr-'+uid(),example:true,_tpl:t,templateName:t.name,library:t.sections,cover:pid,
    info:{address:'1450 County Road 12 (example)',city:'Millbrook, IN 46000',client:'Sample Client',date:today(),time:'9:00 AM',inspector:REP.inspectorName||'',weather:'Overcast',temp:'32–50°F',type:'Single family',foundation:'Basement',utilities:'All on',yearBuilt:'1978',sqft:'1850',occupancy:'Occupied',present:'Buyer'},
    sections,createdAt:Date.now(),updatedAt:Date.now()};
  return {insp,done:()=>{if(pid)setTimeout(()=>DB.del('photos',pid,false,false).catch(()=>{}),15000)}}}
async function wordWithProgress(i){let n=i.cover?1:0;const DD=await designOf(i);for(const s of i.sections){const hq=headPids(s,DD);n+=[hq.l,hq.c,hq.r,hq.w].filter(Boolean).length;n+=(s.refs||[]).filter(r=>!r.off&&r.pid).length;for(const it of s.items)n+=(it.photos||[]).length}
  n+=(await overviewOf(i)).refs.filter(r=>r.pid).length;if(RN.is(i))n+=(i.radon&&i.radon.chart?1:0)+RN.cfg().pages.length;WP.open(n);
  try{await exportWord(i)}catch(err){console.error(err);toast('Word report failed: '+err.message)}finally{WP.close()}}
