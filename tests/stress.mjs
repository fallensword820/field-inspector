// Stress test for the TEST VERSION (docs/beta) with a large load of fake data. Never touches the live app or real Google.
// Run: node build-beta.mjs && node tests/stress.mjs     (GitHub: Actions > "Stress test (fake data)")
// Settings (environment): MONTHS=24 PER_MONTH=100 PHOTOS=60 PHONE_DAYS=30 LATENCY=60 (ms per fake Google request)
// What it does:
//  1. Phone (412 px, touch, CPU slowed 4x like a mid-range Android): office data for MONTHS (jobs, clients, agents, quotes,
//     expenses) + its own inspections of the last PHONE_DAYS with full-size photos. Times the main screens, an inspection,
//     the Word report, PDF layout, backup file, first sync to a fake Google Drive, a second phone downloading it, and a restore.
//  2. Office PC (1280 px): every inspection of both inspectors for MONTHS (small placeholder photos). Times app start,
//     screens, searches, Word report, backup, a "nothing changed" sync over the whole archive and a one-change sync.
// Output: stress-results.json (every number) and stress-summary.md (short, plain words).
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import os from 'node:os';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const E=process.env,MONTHS=+E.MONTHS||24,PER_MONTH=+E.PER_MONTH||100,PHOTOS=+E.PHOTOS||60,PHONE_DAYS=+E.PHONE_DAYS||30,LAT=+(E.LATENCY??60);
const ROOT=path.resolve('docs'),PORT=+E.PORT||8798,OUT=path.resolve(E.OUT||'.');
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.jpg':'image/jpeg','.wasm':'application/wasm','.gz':'application/gzip','.css':'text/css'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(fs.readFileSync('src/app.html','utf8').match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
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
        this.req.other++;return json({id:x.id,sha256Checksum:x.sha})}
      this.req.other++;
      if(p.startsWith('/calendar/'))return json(p.endsWith('/primary')?{id:'test@example.com'}:{items:[]});
      return json({})}catch(e){R.errors.push('fake Drive: '+e.message);return json({error:{message:e.message}},500)}}
  total(){return Object.values(this.req).reduce((a,b)=>a+b,0)}}

/* ---------- Open the test version ---------- */
async function open(b,vp,touch,drive){const ctx=await b.newContext({viewport:vp,acceptDownloads:true,timezoneId:'America/Indiana/Indianapolis',...(touch?{hasTouch:true,isMobile:true}:{})});
  await ctx.addInitScript(h=>{localStorage.setItem('fib_pinok',h)},PIN);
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
async function GEN(o){const t0=performance.now(),D=864e5,NOW=Date.now();let seed=11;const rnd=()=>(seed=(seed*9301+49297)%233280)/233280,pk=a=>a[Math.floor(rnd()*a.length)];
  const tpls=await DB.all('templates'),std=tpls.find(t=>t.id==='tpl-standard')||tpls[0],pd=tpls.find(t=>t.id==='tpl-predrywall')||std;
  const INS=[['demo-ins-1','Alex Carter'],['demo-ins-2','Sam Rivera']];
  const FIRST=['Dana','Marcus','Priya','Tom','Kevin','Rosa','Jordan','Linda','Chris','Aisha','Ben','Carla','Derek','Emma','Frank','Grace','Hank','Iris','Jake','Kara','Luis','Mona','Nate','Olga','Pete','Quinn','Rita','Seth','Tina','Victor'];
  const LAST=['Whitfield','Lee','Shah','Brooks','ONeil','Martinez','Hayes','Park','Novak','Grant','Adams','Baker','Clark','Davis','Evans','Fox','Gray','Hill','Irwin','Jones','King','Lopez','Moore','Nash','Owens','Price','Reed','Scott','Turner','Young'];
  const STREETS=['Maple Ave','Oak St','Elm Ct','Prairie View Ln','Willow Bend','Main St','Sycamore Ct','Lakeview Dr','Union St','County Road 300 N','Hazel Dell Pkwy','Cherry Tree Rd','Pine Hill Dr','River Rd','Meadow Ln'];
  const CITIES=['Carmel, IN 46032','Fishers, IN 46037','Noblesville, IN 46060','Sheridan, IN 46069','Westfield, IN 46074','Zionsville, IN 46077','Lebanon, IN 46052','Cicero, IN 46034','Arcadia, IN 46030'];
  const SV=id=>{const s=OFF.services.find(y=>y.id===id)||OFF0.services.find(y=>y.id===id);return s?{id:s.id,name:s.name,price:s.price}:{id,name:id,price:100}};
  const stamp=t=>o.synced?{_u:t,_base:t}:{_u:t};
  /* photo blobs: full-size (1280x960, noisy like a real photo) for recent inspections, small placeholders for the archive */
  const mkBlob=async(w,h,i,q)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle=`hsl(${i*47%360},30%,50%)`;x.fillRect(0,0,w,h);
    if(w>400){const id=x.getImageData(0,0,w,h),d=id.data;for(let k=0;k<d.length;k+=4){const n=(Math.random()*90)|0;d[k]+=n;d[k+1]+=n;d[k+2]+=n}x.putImageData(id,0,0)}
    x.fillStyle='#fff';x.font=`bold ${w/16}px sans-serif`;x.fillText('Fake photo '+i,w/10,h/2);return new Promise(r=>c.toBlob(r,'image/jpeg',q))};
  const FULL=[],SMALL=[];for(let i=0;i<6;i++)FULL.push(await mkBlob(1280,960,i,.75));for(let i=0;i<6;i++)SMALL.push(await mkBlob(160,120,i,.6));
  /* batched writes straight to IndexedDB (photo stamps written with the photo, like the app does) */
  let buf={},cnt=0;const C={};
  const add=(s,r)=>{(buf[s]=buf[s]||[]).push(r);if(s==='photos')(buf.settings=buf.settings||[]).push(PHM.rec(r));C[s]=(C[s]||0)+1;if(++cnt>=(s==='photos'?200:400))return flush()};
  const flush=()=>{const st=Object.keys(buf);if(!st.length)return;const b=buf;buf={};cnt=0;return new Promise((res,rej)=>{const t=DB.db.transaction(st,'readwrite');for(const s of st)for(const r of b[s])t.objectStore(s).put(r);t.oncomplete=res;t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})};
  /* people */
  const agents=[];for(let k=0;k<120;k++){const n=pk(FIRST)+' '+pk(LAST);agents.push({id:'sim-ag-'+k,name:n,company:pk(['Hoosier','Carmel','Prairie','Northside','Heartland','County Line'])+' Realty',phone:'317-555-'+String(2000+k),email:`agent${k}@example.com`,createdAt:NOW-800*D,...stamp(NOW-800*D)});await add('realtors',agents[k])}
  const clients=[];const newClient=t=>{const k=clients.length,n=pk(FIRST)+' '+pk(LAST),c={id:'sim-cl-'+k,name:n,phone:'317-555-'+String(3000+k%7000).padStart(4,'0'),email:`client${k}@example.com`,createdAt:t,...stamp(t)};clients.push(c);return c};
  /* jobs + inspections: PER_MONTH per month for MONTHS, weekdays, split between the two inspectors; plus 2 months booked ahead */
  const total=o.months*o.perMonth,span=o.months*30.4*D,ahead=Math.round(o.perMonth*1.5),arch={};let nIns=0,nPh=0,inspBytes=0,maxIns=0,biggest='',recent='';
  for(let k=0;k<total+ahead;k++){const past=k<total,t=past?NOW-span+(k+.5)*span/total:NOW+(k-total+1)*60*D/ahead,dt=new Date(t);if(dt.getDay()===0)dt.setDate(dt.getDate()+1);if(dt.getDay()===6)dt.setDate(dt.getDate()+2);
    const date=ymd(dt),ii=k%2,cl=rnd()<.3&&clients.length?pk(clients):newClient(t-5*D);if(cl.id==='sim-cl-'+(clients.length-1))await add('clients',cl);
    const ag=pk(agents),svIds=rnd()<.08?['svc-pd']:['svc-home',...(rnd()<.4?['svc-radon']:[]),...(rnd()<.15?['svc-sewer']:[])],services=svIds.map(SV),tot=services.reduce((a,x)=>a+x.price,0);
    const pay=!past?{status:'unpaid',method:'',amount:'',date:'',note:''}:rnd()<.93?{status:'paid',method:pk(['Card','Check','Cash']),amount:tot,date,note:''}:{status:'unpaid',method:'',amount:'',date:'',note:''};
    const job={id:'sim-job-'+k,date,start:pk(['09:00','10:00','13:00','14:00']),dur:svIds.includes('svc-pd')?120:180,insp:INS[ii][0],address:(100+k*7%9000)+' '+pk(STREETS),city:pk(CITIES),yearBuilt:1900+Math.floor(rnd()*124),sqft:1000+Math.floor(rnd()*3000),
      client:{name:cl.name,phone:cl.phone,email:cl.email},clientId:cl.id,realtor:{name:ag.name,company:ag.company,phone:ag.phone,email:ag.email},realtorId:ag.id,services,miles:String(5+Math.floor(rnd()*40)),travelManual:'',priceManual:'',pay,
      access:{how:pk(['supra','showing','code']),note:''},notes:rnd()<.2?'Buyer will attend. Gate code at the side door.':'',status:rnd()<.03?'cancelled':'booked',createdAt:t-7*D,...stamp(t-6*D)};
    await add('jobs',job);if(!past||job.status==='cancelled')continue;
    const age=(NOW-t)/D,mine=o.only?INS[ii][0]===o.only:true,onDev=mine&&(!o.days||age<=o.days);
    const id='sim-insp-'+k,info={address:job.address,city:job.city,client:cl.name,phone:cl.phone,email:cl.email,date,time:'9:00 AM',inspector:INS[ii][1],yearBuilt:String(job.yearBuilt),sqft:String(job.sqft),type:'Single family',occupancy:pk(['Vacant','Occupied']),weather:pk(['Clear','Overcast','Light rain']),temp:"50's",foundation:pk(['Basement','Crawlspace','Slab']),utilities:'All on',present:'Buyer'};
    if(!onDev){if(o.only)arch[id]={address:info.address,city:info.city,client:info.client,date,who:info.inspector,n:o.photos,...(mine?{}:{o:1})};continue}
    const t2=svIds.includes('svc-pd')?pd:std,sections=t2.sections.map(s=>newSection(s)),items=[];
    for(const s of sections)for(const it of s.items){items.push(it);const cm=(it.comments||[]).map(x=>typeof x==='string'?{t:x}:x),v=rnd();
      if(v<.12&&cm.length){it.rating='D';it.picked=[{id:uid(),text:cm[0].t,color:'red',hl:''}]}else if(v<.25&&cm.length){it.rating='M';it.picked=[{id:uid(),text:cm[Math.min(1,cm.length-1)].t,color:'',hl:''}]}
      else if(v<.9){it.rating='S';const ok=cm.find(x=>/serviceable|functional|appeared|adequate|normal/i.test(x.t));if(ok)it.picked=[{id:uid(),text:ok.t,color:'',hl:''}]}
      if((it.mats||[]).length&&v<.9)it.mat=[it.mats[0]]}
    const full=age<=o.fullDays,pids=[];
    for(let q=0;q<o.photos;q++){const pid='sim-ph-'+k+'-'+q,blob=full?FULL[q%6]:SMALL[q%6];pids.push(pid);await add('photos',{id:pid,blob,inspectionId:id,...stamp(t+q)});nPh++;
      const bad=items.filter(x=>x.rating==='D'||x.rating==='M'),it=bad.length&&q<bad.length*2?bad[q%bad.length]:items[Math.floor(rnd()*items.length)];(it.photos=it.photos||[]).push(pid)}
    const insp={id,dev:devId(),owner:INS[ii][0],templateName:t2.name,jobId:job.id,cover:pids[0],info,library:JSON.parse(JSON.stringify(t2.sections)),sections,notes:'Fake inspection for the stress test.',createdAt:t,updatedAt:t+3600e3,...stamp(t+3600e3)};
    const sz=JSON.stringify(insp).length;inspBytes+=sz;if(sz>maxIns){maxIns=sz;biggest=id}if(full&&!recent)recent=id;if(!recent&&!full&&age<60)recent=id;nIns++;await add('inspections',insp)}
  /* quotes (about 60% of the month's volume, half booked), expenses (25 a month) */
  for(let k=0;k<Math.round(total*.6);k++){const t=NOW-span+k*span/(total*.6),cl=pk(clients),ag=pk(agents),services=[SV('svc-home'),...(rnd()<.4?[SV('svc-radon')]:[])],st=rnd()<.5?'booked':rnd()<.6?'lost':'open';
    await add('quotes',{id:'sim-q-'+k,kind:'quote',no:'Q-'+(5000+k),address:(200+k)+' '+pk(STREETS),city:pk(CITIES),yearBuilt:1980,sqft:2000,miles:'',travelManual:'',priceManual:'',client:{name:cl.name,phone:cl.phone,email:cl.email},clientId:cl.id,
      realtor:{name:ag.name,company:ag.company,phone:ag.phone,email:ag.email},realtorId:ag.id,services,discounts:[],note:'',validDays:30,status:st,follows:[],sentAt:t,createdAt:t-36e5,updatedAt:t,total:services.reduce((a,x)=>a+x.price,0),
      ...(st==='booked'?{bookedAt:t+D,bookedTotal:services.reduce((a,x)=>a+x.price,0)}:st==='lost'?{lostWhy:pk(['Price','Went with another inspector','Deal fell through']),lostAt:t+3*D}:{}),loan:pk(['Conventional','FHA','VA','Cash']),...stamp(t)})}
  for(let k=0;k<o.months*25;k++){const t=NOW-span+k*span/(o.months*25),cat=pk(['supplies','fees','adv','office','car','util','equip','meals']);
    await add('expenses',{id:'sim-exp-'+k,date:ymd(new Date(t)),cat,amt:Math.round(rnd()*30000)/100,note:'Fake expense',insp:pk(INS)[0],createdAt:t,...stamp(t)})}
  await flush();if(o.only)await ARCH.save(arch);
  return {seconds:Math.round((performance.now()-t0)/1000),counts:C,inspectionsOnDevice:nIns,photosOnDevice:nPh,archivedListed:Object.keys(arch).length,avgInspectionKB:nIns?Math.round(inspBytes/nIns/1024):0,maxInspectionKB:Math.round(maxIns/1024),biggest,recent,clients:clients.length}}

/* Screens to time, and what each one is */
const SCREENS=[['sched','Schedule'],['home','Home (inspection list)'],['crm','Clients and agents'],['quotes','Quotes'],['qtrack','Quote tracking'],['books','Bookkeeping'],['admin','Analytics'],['expenses','Expenses'],
  ['templates','Templates'],['menu','More'],['bin','Recycle bin'],['reports','Past reports']];
async function screens(p,out){for(const [v,lab] of SCREENS)await step(p,out,'screen: '+lab,`(async()=>{S.stack=[{view:'home',sec:0}];S.view='${v}';await render();return document.querySelectorAll('main *').length})()`,120000);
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
  const g=await step(p,out,'make fake data',`(${GEN})(${JSON.stringify({months:MONTHS,perMonth:PER_MONTH,photos:PHOTOS,days:PHONE_DAYS,fullDays:+E.FULL_DAYS||7,only:'demo-ins-1'})})`,1800000);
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
  const g=await step(p,out,'make fake data',`(${GEN})(${JSON.stringify({months:MONTHS,perMonth:PER_MONTH,photos:PHOTOS,fullDays:7,synced:true})})`,3600000);
  out.data=g;out.storageMB=await storage(p);
  out.startMs=await boot(p,true);log('  app start',out.startMs);out.heapMB=await mem(p);
  await screens(p,out);await inspection(p,out,g&&g.recent);
  await backupToFile(p,out,path.join(os.tmpdir(),'office-backup.json'),false);
  /* Fake Drive already holds everything (as if synced before), so the next sync should find nothing to do */
  const names=await p.T(`(async()=>{const a=[];for(const r of await PHM.all())if(String(r.p).startsWith('sim-'))a.push(['photos/'+r.p,{u:String(r.s)}]);
    for(const r of await DB.all('inspections'))if(String(r.id).startsWith('sim-'))a.push(['inspections/'+r.id,{u:String(r._u),own:r.owner}]);
    for(const s of ['clients','realtors','jobs','quotes','expenses'])for(const r of await DB.all(s))if(String(r.id).startsWith('sim-'))a.push(['o/'+s+'/'+r.id,{u:String(r._u)}]);return a})()`);
  for(const [n,pr] of names)drive.add(n,pr,null,Date.now()-864e5);log('  fake Drive files',drive.f.size);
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
