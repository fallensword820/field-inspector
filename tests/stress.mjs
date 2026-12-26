// Stress test for the TEST VERSION (docs/beta) with a large load of fake data. Never touches the live app or real Google.
// Run: node build-beta.mjs && node tests/stress.mjs     (GitHub: Actions > "Stress test (fake data)") (A push to a claude/ branch that changes this file starts it too.)
// Settings (environment): MONTHS=24 PER_MONTH=100 PHOTOS=60 PHONE_DAYS=30 LATENCY=60 (ms per fake Google request)
// The fake data comes from simGen() in src/beta-seed.js (also More > "Load big fake data" on the test version).
// What it does:
//  1. Phone (412 px, touch, CPU slowed 4x like a mid-range Android): office data for MONTHS (jobs, clients, agents, quotes,
//     expenses) + its own inspections of the last PHONE_DAYS with full-size photos. Times the main screens, an inspection,
//     the Word report, PDF layout, backup file, first sync to a fake Google Drive, a second phone downloading it, and a restore.
//  2. Office PC (1280 px): every inspection of both inspectors for MONTHS (small placeholder photos). Times app start,
//     screens, searches, Word report, backup, a "nothing changed" sync over the whole archive and a one-change sync.
// Output: stress-results.json (every number) and stress-summary.md (short, plain words).
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import os from 'node:os';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const E=process.env,MONTHS=+E.MONTHS||24,PER_MONTH=+E.PER_MONTH||100,PHOTOS=+E.PHOTOS||60,PHONE_DAYS=+E.PHONE_DAYS||30,LAT=+(E.LATENCY??60);
const ROOT=path.resolve('docs'),PORT=+E.PORT||8798,OUT=path.resolve(E.OUT||'.');
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.jpg':'image/jpeg','.wasm':'application/wasm','.gz':'application/gzip','.css':'text/css'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
const R={settings:{MONTHS,PER_MONTH,PHOTOS,PHONE_DAYS,LATENCY:LAT},phone:{},office:{},errors:[],notes:[]};
const log=(...a)=>console.log(new Date().toISOString().slice(11,19),...a);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

/* ---------- Fake Google Drive (appDataFolder), kept in this process ---------- */
class Drive{constructor(){this.f=new Map();this.n=0;this.req={list:0,up:0,down:0,del:0,other:0};this.bytesUp=0;this.bytesDown=0}
  add(name,props,body,t){const id='f'+(++this.n);const b=body||Buffer.alloc(0);this.f.set(id,{id,name,props:props||{},body:b,sha:crypto.createHash('sha256').update(b).digest('hex'),t:t||Date.now()});return id}
  async handle(route){const q=route.request(),u=new URL(q.url()),m=q.method(),p=u.pathname;if(LAT)await sleep(LAT);
    const json=(o,st=200)=>route.fulfill({status:st,contentType:'application/json',body:JSON.stringify(o)});
    try{
      if(p.startsWith('/upload/drive/v3/files')){this.req.up++;const buf=q.postDataBuffer()||Buffer.alloc(0);this.bytesUp+=buf.length;
        const B='--'+((q.headers()['content-type']||'').match(/boundary=([^;]+)/)||[])[1];
        const i1=buf.indexOf('\r\n\r\n')+4,i2=buf.indexOf('\r\n'+B,i1),meta=JSON.parse(buf.slice(i1,i2).toString());
        const i3=buf.indexOf('\r\n\r\n',i2+2)+4,i4=buf.lastIndexOf('\r\n'+B+'--'),body=buf.slice(i3,i4);
        const fid=p.split('/')[5];let id=fid;
        if(fid&&this.f.has(fid)){const x=this.f.get(fid);Object.assign(x,{props:meta.appProperties||x.props,body,sha:crypto.createHash('sha256').update(body).digest('hex'),t:Date.now()})}
        else id=this.add(meta.name,meta.appProperties,body);
        return json({id,sha256Checksum:this.f.get(id).sha})}
      if(p==='/drive/v3/files'&&m==='GET'){this.req.list++;
        if(u.searchParams.get('spaces')!=='appDataFolder')return json({files:[]});
        const qq=u.searchParams.get('q')||'',mt=(qq.match(/modifiedTime > '([^']+)'/)||[])[1],since=mt?Date.parse(mt):0;
        const all=[...this.f.values()].filter(x=>x.t>since),st=+(u.searchParams.get('pageToken')||0),ps=+(u.searchParams.get('pageSize')||100);
        const page=all.slice(st,st+ps).map(x=>({id:x.id,name:x.name,appProperties:x.props,sha256Checksum:x.sha}));
        return json({files:page,...(st+ps<all.length?{nextPageToken:String(st+ps)}:{})})}
      const mm=p.match(/^\/drive\/v3\/files\/([^/]+)$/);
      if(mm){const x=this.f.get(mm[1]);
        if(m==='DELETE'){this.req.del++;this.f.delete(mm[1]);return route.fulfill({status:204,body:''})}
        if(!x)return json({error:{message:'File not found',errors:[{reason:'notFound'}]}},404);
        if(u.searchParams.get('alt')==='media'){this.req.down++;this.bytesDown+=x.body.length;return route.fulfill({status:200,contentType:'application/octet-stream',body:x.body})}
        this.req.other++;return json({id:x.id,sha256Checksum:x.sha,appProperties:x.props})}
      this.req.other++;
      if(p.startsWith('/calendar/'))return json(p.endsWith('/primary')?{id:'test@example.com'}:{items:[]});
      return json({})}catch(e){R.errors.push('fake Drive: '+e.message);return json({error:{message:e.message}},500)}}
  total(){return Object.values(this.req).reduce((a,b)=>a+b,0)}}

/* ---------- Open the test version ---------- */
async function open(b,vp,touch,drive){const ctx=await b.newContext({viewport:vp,acceptDownloads:true,timezoneId:'America/Indiana/Indianapolis',...(touch?{hasTouch:true,isMobile:true}:{})});
  await ctx.addInitScript(h=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1')},PIN);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>{const h=new URL(r.request().url()).hostname;if(h==='www.googleapis.com'&&drive)return drive.handle(r);return r.abort()});
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.errs=[];
  p.on('pageerror',e=>{p.errs.push(e.message);R.errors.push(`${p.label||''} page error: ${e.message}`.slice(0,300))});
  p.on('console',m=>{if(m.type()==='error'&&!/net::ERR_FAILED|Failed to load resource/.test(m.text()))R.errors.push(`${p.label||''} console: ${m.text()}`.slice(0,300))});
  p.on('crash',()=>R.errors.push(`${p.label||''} TAB CRASHED (out of memory?)`));
  await boot(p);return p}
async function boot(p,reload){const t0=Date.now();if(reload)await p.reload();else await p.goto(`http://localhost:${PORT}/beta/`);
  await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});p.T=s=>p.evaluate(s=>window.__T(s),s);
  for(let k=0;k<240;k++){if(await p.T(`(async()=>!!(await DB.get('inspections','demo-insp-2'))&&!!document.querySelector('main'))()`))break;await sleep(500)}
  await p.T(`ask=async()=>true;pick=async(t,m,o)=>window.__pick?window.__pick(t,m,o):(o.find(x=>x[2]==='primary')||o[0])[0];0`);return Date.now()-t0}
async function cpu(p,rate){try{const c=p.__cdp||(p.__cdp=await p.context().newCDPSession(p));await c.send('Emulation.setCPUThrottlingRate',{rate})}catch(e){}}
async function mem(p){try{const c=p.__cdp||(p.__cdp=await p.context().newCDPSession(p));const m=await c.send('Runtime.getHeapUsage');return Math.round(m.usedSize/1048576)}catch(e){return null}}
async function storage(p){return p.T(`navigator.storage.estimate().then(e=>Math.round(e.usage/1048576))`)}
/* Time one step in the page; a step that throws or takes over `limit` is recorded, not fatal */
async function step(p,out,name,code,limit=600000){const n=p.errs.length,t0=Date.now();let v,err='';
  try{v=await Promise.race([p.T(code),sleep(limit).then(()=>{throw new Error('took longer than '+Math.round(limit/1000)+' s, stopped waiting')})])}catch(e){err=String(e.message||e).split('\n')[0].slice(0,200)}
  const ms=Date.now()-t0;out[name]={ms,...(v!==undefined&&typeof v!=='object'?{v}:{}),...(v&&typeof v==='object'?v:{}),...(err?{err}:{}),...(p.errs.length>n?{pageErrors:p.errs.slice(n).slice(0,3)}:{})};
  log(`  ${name}: ${ms} ms`+(err?' ERROR '+err:'')+(v!==undefined?' '+JSON.stringify(v).slice(0,160):''));return v}

/* ---------- Fake data generator (runs inside the page, uses the app's own functions) ---------- */
/* Screens to time, and what each one is */
const SCREENS=[['sched','Schedule'],['home','Home (inspection list)'],['crm','Clients and agents'],['quotes','Quotes'],['qtrack','Quote tracking'],['books','Bookkeeping'],['admin','Analytics'],['expenses','Expenses'],
  ['templates','Templates'],['menu','More'],['bin','Recycle bin'],['reports','Past reports']];
async function screens(p,out){for(const [v,lab] of SCREENS)await step(p,out,'screen: '+lab,`(async()=>{S.stack=[{view:'home',sec:0}];S.view='${v}';await render();return document.querySelectorAll('main *').length})()`,120000);
  out['Home rows drawn']={ms:0,v:await p.T(`(async()=>{S.view='home';S.homeQ='';await render();return document.querySelectorAll('[data-a="open"]').length})()`)};
  for(const q of ['maple','dana','2025']){await step(p,out,`Home search "${q}"`,`(async()=>{S.view='home';S.homeQ='${q}';await render();const el=document.getElementById('homeres');return el?el.children.length:0})()`,120000)}
  await p.T(`S.homeQ='';0`)}
async function inspection(p,out,id){if(!id)return;
  await step(p,out,'open inspection',`(async()=>{S.insp=await DB.get('inspections','${id}');S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.view='insp';await render();return S.insp.sections.length})()`);
  await step(p,out,'open every section (with photos)',`(async()=>{let w=0;for(let i=0;i<S.insp.sections.length;i++){S.sec=i;S.view='sec';const t=performance.now();await render();await new Promise(r=>setTimeout(r,30));w=Math.max(w,performance.now()-t)}return {slowestSectionMs:Math.round(w)}})()`);
  await step(p,out,'Word report (all photos)',`(async()=>{window.__saved=[];saveBlob=async(n,b)=>{window.__saved.push({n,size:b.size})};await exportWord(S.insp);const s=window.__saved[0];return s?{fileMB:+(s.size/1048576).toFixed(1)}:{err:'no file made'}})()`);
  await step(p,out,'PDF layout (report HTML)',`(async()=>{const r=await pdfHTML(S.insp);return {kb:Math.round(r.html.length/1024)}})()`)}
/* Save the backup as a real file (so it can be restored in another fresh browser) */
async function backupToFile(p,out,file,photos){await p.T(`window.__pick=async(t,m,o)=>${photos?"'all'":"'data'"};0`);
  const dl=p.waitForEvent('download',{timeout:900000}).catch(()=>null);
  await step(p,out,photos?'backup file with photos':'backup file (data only)',`(async()=>{saveBlob=async(n,b)=>{window.__bk=b;const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;document.body.appendChild(a);a.click()};await exportAll();return window.__bk?{fileMB:+(window.__bk.size/1048576).toFixed(1)}:{err:'no file made'}})()`,900000);
  const d=await dl;if(d){await d.saveAs(file);return file}return null}
/* Run sync like the app does (office data + inspections), first with the normal hourly safeguard, then without it to see the full time */
async function syncAll(p,out,label){
  await step(p,out,label+' (normal safeguard)',`(async()=>{await OS.run();await Sync.run();const g=JSON.parse(localGet('greq')||'{}');return {requests:g.n,paused:!!g.p,syncMsg:Sync.state==='error'?Sync.msg:'',officeErr:OS.err||''}})()`,1800000);
  if(out[label+' (normal safeguard)'].paused){await p.T(`SGUARD.CAP=1e9;SGUARD.resume();0`);
    await step(p,out,label+' (safeguard lifted, to finish)',`(async()=>{for(let i=0;i<5;i++){await OS.run();await Sync.run();if(!(await Sync.countWaiting()))break}const g=JSON.parse(localGet('greq')||'{}');return {requests:g.n,waitingAfter:Sync.waiting,syncMsg:Sync.state==='error'?Sync.msg:''}})()`,3600000)}}
async function syncOn(p){await p.T(`localSet('gcid','stress.apps.googleusercontent.com');localSet('ogon','1');localSet('oacct','test@example.com');const tk=JSON.stringify({t:'fake-token',exp:Date.now()+864e5});localSet('otok',tk);localSet('gtok',tk);localSet('isync','1');localSet('net_photo','any');localSet('greq','');0`)}

const b=await chromium.launch();const T0=Date.now();
try{
 /* ===== 1. Phone ===== */
 log('PHONE');{const drive=new Drive(),out=R.phone;const p=await open(b,{width:412,height:860},true,drive);p.label='phone';
  const g=await step(p,out,'make fake data',`simGen(${JSON.stringify({months:MONTHS,perMonth:PER_MONTH,photos:PHOTOS,days:PHONE_DAYS,fullDays:+E.FULL_DAYS||7,only:'demo-ins-1'})})`,1800000);
  out.data=g;out.storageMB=await storage(p);
  await cpu(p,4);out.startMs=await boot(p,true);log('  app start',out.startMs);out.heapMB=await mem(p);
  await screens(p,out);await inspection(p,out,g&&g.recent);await cpu(p,1);
  const bk=await backupToFile(p,out,path.join(os.tmpdir(),'phone-backup.json'),true);
  await syncOn(p);await syncAll(p,out,'first sync to Google');out.driveAfterUpload={files:drive.f.size,requests:{...drive.req},uploadedMB:Math.round(drive.bytesUp/1048576)};
  await p.T(`OS.edits=0;0`);const r0=drive.total();await step(p,out,'sync again, nothing changed',`(async()=>{await OS.run();await Sync.run();return {syncMsg:Sync.state==='error'?Sync.msg:''}})()`,600000);out['sync again, nothing changed'].requests=drive.total()-r0;
  out.heapAfterMB=await mem(p);await p.context().close();
  log('SECOND PHONE (download)');{const p2=await open(b,{width:412,height:860},true,drive);p2.label='phone 2';await syncOn(p2);await p2.T(`localSet('myinsp','demo-ins-1');0`);
   const d0=drive.req.down;await syncAll(p2,out,'second phone first download');out.secondPhone={downloads:drive.req.down-d0,storageMB:await storage(p2),
     counts:await p2.T(`(async()=>{const o={};for(const s of ['inspections','photos','jobs','clients','quotes'])o[s]=await DB.run(s,'readonly',x=>x.count());return o})()`)};await p2.context().close()}
  if(bk){log('RESTORE on a fresh phone');const p3=await open(b,{width:412,height:860},true,null);p3.label='restore';
   await p3.evaluate(()=>{const i=document.createElement('input');i.type='file';i.id='__f';document.body.appendChild(i)});await p3.setInputFiles('#__f',bk);
   await step(p3,out,'restore backup with photos',`(async()=>{const f=document.getElementById('__f').files[0];const d=JSON.parse(await firstLine(f));const src=await phFromFile(f);window.__pick=async(t,m,o)=>o[0][0];
     const r=restoreFlow(d,src);const t=Date.now();await Promise.race([r,new Promise(x=>setTimeout(x,1500000))]);return {photosInFile:src.n,seconds:Math.round((Date.now()-t)/1000)}})()`,1600000).catch(()=>{});
   try{await sleep(3000);await boot(p3);out.restored=await p3.T(`(async()=>{const o={};for(const s of ['inspections','photos','jobs','clients','quotes'])o[s]=await DB.run(s,'readonly',x=>x.count());return o})()`)}catch(e){out.restored={err:e.message}}
   await p3.context().close()}}
 /* ===== 2. Office PC: whole archive ===== */
 log('OFFICE PC');{const drive=new Drive(),out=R.office;const p=await open(b,{width:1280,height:860},false,drive);p.label='office PC';
  await p.T(`localSet('allinsp','1');0`);
  const g=await step(p,out,'make fake data',`simGen(${JSON.stringify({months:MONTHS,perMonth:PER_MONTH,photos:PHOTOS,fullDays:7,synced:true})})`,3600000);
  out.data=g;out.storageMB=await storage(p);
  out.startMs=await boot(p,true);log('  app start',out.startMs);out.heapMB=await mem(p);
  await screens(p,out);await inspection(p,out,g&&g.recent);
  await backupToFile(p,out,path.join(os.tmpdir(),'office-backup.json'),false);
  /* Fake Drive already holds everything (as if synced before), so the next sync should find nothing to do */
  const names=await p.T(`(async()=>{const a=[];for(const r of await PHM.all())if(String(r.p).startsWith('sim-'))a.push(['photos/'+r.p,{u:String(r.s)}]);
    for(const r of await DB.all('inspections'))if(String(r.id).startsWith('sim-'))a.push(['inspections/'+r.id,{u:String(r._u),own:r.owner}]);
    if(typeof OS.bkt!=='function'){for(const s of ['clients','realtors','jobs','quotes','expenses'])for(const r of await DB.all(s))if(String(r.id).startsWith('sim-'))a.push(['o/'+s+'/'+r.id,{u:String(r._u)}]);return a}
    /* office data already in bundles, and this device has seen them */
    const G={};for(const s of Object.keys(OS.NB))for(const r of await DB.all(s)){const n=OS.bkt(s,r.id);(G[n]=G[n]||[]).push(r)}
    const seen={id:'_obseen',map:{}};for(const [n,L] of Object.entries(G)){const ids={};for(const r of L)ids[r.id]=r._u||1;seen.map[n]={u:1000,ids};a.push([n,{u:'1000'},JSON.stringify(L)])}
    await DB.put('settings',seen,true);return a})()`);
  for(const [n,pr,body] of names)drive.add(n,pr,body?Buffer.from(body):null,Date.now()-864e5);log('  fake Drive files',drive.f.size);
  await syncOn(p);await p.T(`localSet('allinsp','1');0`);
  const r0=drive.total();await step(p,out,'sync over whole archive, nothing new',`(async()=>{await OS.run();await Sync.run();const g=JSON.parse(localGet('greq')||'{}');return {requests:g.n,paused:!!g.p,syncMsg:Sync.state==='error'?Sync.msg:'',officeErr:OS.err||''}})()`,1800000);
  out.syncNothingNew={driveRequests:drive.total()-r0,listPages:drive.req.list};
  const r1=drive.total();await step(p,out,'sync after editing one inspection',`(async()=>{const i=await DB.get('inspections','${g&&g.recent}');i.notes+=' edited';i.updatedAt=Date.now();i._u=i.updatedAt;await DB.put('inspections',i,true);await Sync.run();return {syncMsg:Sync.state==='error'?Sync.msg:''}})()`,1800000);
  out['sync after editing one inspection'].requests=drive.total()-r1;
  out.heapAfterMB=await mem(p);out.errLog=await p.T(`ERRLOG.get().slice(-15).map(e=>e.m.slice(0,200))`).catch(()=>[]);await p.context().close()}
}catch(e){R.errors.push('STRESS RUN STOPPED: '+(e.stack||e.message).slice(0,500))}
finally{await b.close();srv.close()}
R.minutes=+((Date.now()-T0)/60000).toFixed(1);

/* ---------- Summary in plain words ---------- */
const s=ms=>ms==null?'?':ms<1000?ms+' ms':(ms/1000).toFixed(ms<10000?1:0)+' s';
const lines=[`# Stress test summary`,``,`Fake data: ${MONTHS} months x ${PER_MONTH} inspections/month, ${PHOTOS} photos each, 2 inspectors. Fake Google answers in ${LAT} ms. Run took ${R.minutes} min.`,``];
for(const [k,lab] of [['phone','Phone (CPU slowed 4x, own inspections of the last '+PHONE_DAYS+' days, full-size photos for the last week)'],['office','Office PC (everything)']]){const o=R[k];if(!o.data&&!Object.keys(o).length)continue;
  lines.push(`## ${lab}`);const d=o.data||{};
  lines.push(`- Data: ${d.inspectionsOnDevice??'?'} inspections, ${d.photosOnDevice??'?'} photos, ${(d.counts||{}).jobs??'?'} jobs, ${d.clients??'?'} clients, ${(d.counts||{}).quotes??'?'} quotes${d.archivedListed?`, ${d.archivedListed} archived listed`:''}. Avg inspection record ${d.avgInspectionKB} KB. Storage used ${o.storageMB} MB. Making it took ${d.seconds} s.`);
  lines.push(`- App start ${s(o.startMs)}; memory ${o.heapMB} MB${o.heapAfterMB?` (${o.heapAfterMB} MB at the end)`:''}.`);
  for(const [n,v] of Object.entries(o))if(v&&typeof v==='object'&&'ms' in v){const extra=Object.entries(v).filter(([kk])=>!['ms','pageErrors'].includes(kk)).map(([kk,vv])=>`${kk} ${typeof vv==='object'?JSON.stringify(vv):vv}`).join(', ');
    lines.push(`- ${n}: ${s(v.ms)}${extra?` (${extra})`:''}${v.pageErrors?' **errors: '+v.pageErrors.join(' / ')+'**':''}`)}
  for(const kk of ['driveAfterUpload','secondPhone','restored','syncNothingNew'])if(o[kk])lines.push(`- ${kk}: ${JSON.stringify(o[kk])}`);
  if(o.errLog&&o.errLog.length)lines.push(`- App error log (last): ${o.errLog.join(' / ')}`);lines.push('')}
const errs=[...new Set(R.errors)];lines.push(`## Errors (${errs.length})`,...(errs.length?errs.slice(0,25).map(e=>'- '+e):['- none']));
const md=lines.join('\n');fs.writeFileSync(path.join(OUT,'stress-summary.md'),md);fs.writeFileSync(path.join(OUT,'stress-results.json'),JSON.stringify(R,null,1));
console.log('\n'+md);if(E.GITHUB_STEP_SUMMARY)fs.appendFileSync(E.GITHUB_STEP_SUMMARY,md+'\n');
process.exit(0);
