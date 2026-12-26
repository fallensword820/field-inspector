// Weak-signal test for the TEST VERSION (docs/beta): "schedule first" office sync. Never touches real Google.
// Run: node build-beta.mjs && node tests/weak-signal.mjs
// Two devices share a fake Google Drive. The PC books a job and changes a client. The phone then syncs on "weak signal":
// the full file list, client bundles and inspection files fail, and every other request fails once before it works.
// Expected: the new job reaches the phone (schedule step), the light is yellow, the label says the rest waits for signal;
// when signal returns, everything syncs and the light is green.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const LAT=20,ROOT=path.resolve('docs'),PORT=8799,R={errors:[]};
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.css':'text/css','.wasm':'application/wasm'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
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


/* weak signal: decide per request whether it gets through */
let weak=false;const tried=new Set();
function blocked(drive,q){if(!weak)return false;const u=new URL(q.url()),p=u.pathname;
  if(p==='/drive/v3/files'&&!(u.searchParams.get('q')||'').includes('modifiedTime'))return true;   // full list: too big
  const id=(p.match(/^\/drive\/v3\/files\/([^/]+)$/)||[])[1],x=id&&drive.f.get(id),nm=x?x.name:'';
  if(nm&&!/^o\/(b\/jobs\/|deleted\.json|settings\/office)/.test(nm))return true;                  // everything but the schedule
  if(p.startsWith('/upload/')&&!/o\/b\/jobs\//.test((q.postDataBuffer()||'').toString().slice(0,400)))return true;
  const k=q.method()+q.url();if(!tried.has(k)){tried.add(k);return true}                             // first try of each request drops
  return false}
async function open(b,vp,touch,drive,label){const ctx=await b.newContext({viewport:vp,deviceScaleFactor:2,timezoneId:'America/Indiana/Indianapolis',...(touch?{hasTouch:true,isMobile:true}:{})});
  await ctx.addInitScript(h=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1')},PIN);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>{const h=new URL(r.request().url()).hostname;if(h!=='www.googleapis.com')return r.abort();
    if(label==='phone'&&blocked(drive,r.request()))return r.abort('timedout');return drive.handle(r)});
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.on('pageerror',e=>R.errors.push(label+' page error: '+e.message));
  await p.goto(`http://localhost:${PORT}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});p.T=s=>p.evaluate(s=>window.__T(s),s);
  for(let k=0;k<120;k++){if(await p.T(`(async()=>!!(await DB.get('inspections','demo-insp-2'))&&!!document.querySelector('main'))()`))break;await sleep(500)}await sleep(1500);   // the test version ends any old Google connection once its fake data is in
  await p.T(`ask=async()=>true;0`);
  await p.T(`localSet('ogon','1');localSet('oacct','test@example.com');const tk=JSON.stringify({t:'fake-token',exp:Date.now()+864e5});localSet('otok',tk);localSet('gtok',tk);localSet('isync','1');localSet('net_photo','any');0`);
  return p}
const ok=(c,m)=>{console.log((c?'  ✓ ':'  ✗ ')+m);if(!c)R.errors.push(m)};
const drive=new Drive(),b=await chromium.launch();
const pc=await open(b,{width:1280,height:800},false,drive,'pc');
await pc.T(`(async()=>{await OS.run();await Sync.run();return OS.err})()`);
const phone=await open(b,{width:412,height:860},true,drive,'phone');
console.log('phone first sync (good signal):',await phone.T(`(async()=>{await OS.run();await Sync.run();return OS.err||'ok'})()`));
// PC books a job for today and edits a client
const jid=await pc.T(`(async()=>{const js=(await DB.all('jobs')).filter(j=>!isOff(j)&&j.status!=='cancelled');const j={...JSON.parse(JSON.stringify(js[0])),id:'weak-'+uid(),date:ymd(new Date()),start:'15:00',address:'88 County Road 400 N',hold:false,ev:null,evx:undefined};
  j.client={...(j.client||{}),name:'Weak Signal Test'};await putO('jobs',j);const c=(await DB.all('clients'))[0];if(c){c.notes='changed on PC';await putO('clients',c)}
  await new Promise(r=>setTimeout(r,1200));await OS.run();return j.id})()`);
await pc.T(`(async()=>{const d=new Date();d.setDate(d.getDate()+1);const ins=(await DB.all('inspections'))[0];if(ins){ins.info.notes='pc';ins.updatedAt=Date.now();await DB.put('inspections',ins)}await Sync.run();0})()`);
console.log('drive files',[...drive.f.values()].map(x=>x.name).filter(n=>n.startsWith('o/')).join(' '));console.log('pc has job',await pc.T(`(async()=>!!(await DB.get('jobs','${jid}')))()`),jid);weak=true;
const r1=await phone.T(`(async()=>{(await IDX.get('_oidx')).t-=60000;NET.forceNow();await OS.run();await Sync.run();for(let k=0;k<100&&(OS.busy||Sync.running);k++)await new Promise(r=>setTimeout(r,200));return {job:!!(await DB.get('jobs','${jid}')),err:OS.err,part:!!OS.part,light:slState(),label:OG.label()}})()`);
console.log('weak signal:',JSON.stringify(r1));
ok(r1.job,'new job reached the phone on weak signal');ok(r1.part&&r1.err,'full office sync failed, schedule step succeeded');
ok(r1.light==='warn','sync light is yellow, not red');ok(/Schedule synced/.test(r1.label),'label says the schedule synced');
await phone.T(`S.view='sched';rerender()`);await sleep(1500);await phone.screenshot({path:'/tmp/weak-phone-top.png'});await phone.evaluate(()=>{const e=[...document.querySelectorAll('main *')].find(x=>/88 County Road/.test(x.textContent)&&x.children.length<4);if(e)e.scrollIntoView({block:'center'});else scrollTo(0,500)});await sleep(400);await phone.screenshot({path:'/tmp/weak-phone.png'});
await pc.T(`OS.part=true;OS.err='x';S.schedMode='week';localSet('oqlast',String(Date.now()));S.view='sched';rerender()`);await sleep(1500);await pc.evaluate(()=>{const e=[...document.querySelectorAll('main *')].find(x=>/88 County Road/.test(x.textContent)&&x.children.length<4);if(e)e.scrollIntoView({block:'center'})});await sleep(400);await pc.screenshot({path:'/tmp/weak-pc.png'});
await pc.T(`OS.part=false;OS.err='';OS.show();0`);
weak=false;
const r2=await phone.T(`(async()=>{NET.forceNow();SGUARD.resume();await OS.run();await Sync.run();return {err:OS.err,part:!!OS.part,light:slState()}})()`);
console.log('signal back:',JSON.stringify(r2),await phone.T(`(async()=>!!(await DB.get('jobs','${jid}')))()`));ok(!r2.err&&r2.light==='ok','everything syncs when signal returns, light green');
await b.close();srv.close();
console.log(R.errors.length?R.errors.length+' problem(s)':'all passed');process.exit(R.errors.length?1:0);
