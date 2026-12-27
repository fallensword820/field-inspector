// Two devices, one record: changes made in two places are combined, never replaced (Jacob 2026-12-21).
// Test version with a fake Google Drive; never touches real Google. Run: node build-beta.mjs && node tests/combine.mjs
// Jobs changed on two devices, on an open screen, while the calendar event goes out and while job data downloads; an inspection
// typed in while a sync finishes; 40 random edits that must end up the same on both devices; discounts, quote totals, tap areas.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const LAT=5,ROOT=path.resolve('docs'),PORT=8797,R={errors:[]};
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
    if(this.hook)await this.hook(m,p,(this.f.get(p.split('/').pop())||{}).name||'');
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
      if(p.startsWith('/calendar/')&&m==='POST')return json({id:'c'+(++this.n)});
      if(p.startsWith('/calendar/'))return json(p.endsWith('/primary')?{id:'test@example.com'}:{items:[]});
      return json({})}catch(e){R.errors.push('fake Drive: '+e.message);return json({error:{message:e.message}},500)}}
  total(){return Object.values(this.req).reduce((a,b)=>a+b,0)}}



async function open(b,vp,touch,drive,label){const ctx=await b.newContext({viewport:vp,timezoneId:'America/Indiana/Indianapolis',...(touch?{hasTouch:true,isMobile:true}:{})});
  await ctx.addInitScript(h=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1')},PIN);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>new URL(r.request().url()).hostname==='www.googleapis.com'?drive.handle(r):r.abort());
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.on('pageerror',e=>R.errors.push(label+' page error: '+e.message));
  await p.goto(`http://localhost:${PORT}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});p.T=s=>p.evaluate(s=>window.__T(s),s);
  for(let k=0;k<120;k++){if(await p.T(`(async()=>!!(await DB.get('inspections','demo-insp-2'))&&!!document.querySelector('main'))()`))break;await sleep(250)}await sleep(1500);
  /* syncs run only when the test says so */
  await p.T(`ask=async()=>true;localSet('ogon','1');localSet('oacct','test@example.com');{const tk=JSON.stringify({t:'fake-token',exp:Date.now()+864e5});localSet('otok',tk);localSet('gtok',tk)}localSet('isync','1');localSet('net_photo','any');clearTimeout(OS.timer);clearTimeout(Sync.timer);OS.soon=()=>{};Sync.soon=()=>{};0`);
  return p}
const ok=(n,c,i)=>{console.log((c?'  ✓ ':'  ✗ ')+n+(c||i===undefined?'':' '+JSON.stringify(i)));if(!c)R.errors.push(n)};
const drive=new Drive(),b=await chromium.launch();
const [pc,ph]=await Promise.all([open(b,{width:1280,height:800},false,drive,'pc'),open(b,{width:412,height:860},true,drive,'phone')]);
const go=async p=>{const e=await p.T(`(async()=>{(await IDX.get('_oidx')).t=1;await OS.run();return OS.err})()`);if(e)R.errors.push('sync: '+e)};
const job=p=>p.T(`DB.get('jobs','cj1')`),set=(p,js)=>p.T(`(async()=>{const j=await DB.get('jobs','cj1');${js};await putO('jobs',j)})()`);
const PAID="{status:'paid',method:'Cash',amount:400,date:today()}",UNPAID="{status:'unpaid'}";
await pc.T(`(async()=>{const j=newJob(today());Object.assign(j,{id:'cj1',address:'1 Combine St',client:{name:'Ann',phone:'',email:''},services:[{id:'svc-home',name:'Home inspection',price:400}],createdAt:Date.now()});await putO('jobs',j)})()`);
await go(pc);await go(ph);ok('job reached the phone',!!(await job(ph)));
await set(ph,`j.pay=${PAID}`);await sleep(5);await set(pc,`j.start='13:00'`);await go(ph);await go(pc);await go(ph);
for(const [n,p] of [['pc',pc],['phone',ph]]){const j=await job(p);ok('paid on the phone + moved on the PC: both kept on '+n,j.pay.status==='paid'&&j.start==='13:00',[j.pay,j.start])}
await set(pc,`j.pay=${UNPAID}`);await go(pc);await go(ph);ok('a later change back is not undone',(await job(ph)).pay.status==='unpaid');
await ph.T(`(async()=>{S.job=JSON.parse(JSON.stringify(await DB.get('jobs','cj1')));S.jobNew=false;S.view='job';await render()})()`);await set(pc,`j.pay=${PAID}`);await go(pc);await go(ph);
await ph.T(`(async()=>{S.job.notes='gate code';S.jobDirty=true;await saveJob()})()`);{const j=await job(ph);ok('open job screen: a payment that synced in survives Save',j.pay.status==='paid'&&j.notes==='gate code',j.pay)}
await go(ph);await go(pc);
let once=true;drive.hook=async(m,p)=>{if(once&&m!=='GET'&&/\/events/.test(p)){once=false;await set(pc,`j.pay=${UNPAID};j.notes='typed during calendar'`)}};
await pc.T(`(async()=>{if(!OFF.inspectors.length){OFF.inspectors=[{id:'i1',name:'Jacob',color:'#336699'}];await saveOff()}})()`);await set(pc,`j.insp=OFF.inspectors[0].id;j.calDirty=true`);await go(pc);drive.hook=null;
ok('change saved while the calendar event goes out is kept',!once&&(await job(pc)).notes==='typed during calendar',{once});
await go(ph);await set(pc,`j.notes='from pc'`);await go(pc);once=true;drive.hook=async(m,p,name)=>{if(once&&m==='GET'&&/^o\/b\/jobs/.test(name)){once=false;await set(ph,`j.pay=${PAID}`)}};await go(ph);drive.hook=null;
{const j=await job(ph);ok('change saved while job data downloads is kept',!once&&j.pay.status==='paid'&&j.notes==='from pc',[once,j.pay,j.notes])}await go(pc);await go(ph);await go(pc);
/* random edits on both devices, syncing now and then */
let seed=7;const rnd=n=>{seed=(seed*1103515245+12345)%2147483648;return seed%n};
for(let k=0;k<40;k++){const p=rnd(2)?pc:ph,v=k;await set(p,[`j.notes='n${v}'`,`j.start='${10+rnd(8)}:00'`,`j.miles=${v}`,`(j.pay=j.pay||{}).more=[...(j.pay.more||[]),{id:'m${v}',kind:'pay',amt:1,date:today()}]`,`j.client={...j.client,phone:'${v}'}`][rnd(5)]);if(!rnd(3))await go(rnd(2)?pc:ph)}
for(const p of [pc,ph,pc,ph])await go(p);
{const c=async p=>p.T(`(async()=>{const j=await DB.get('jobs','cj1');return stab(OM.core(j))})()`),a=await c(pc),z=await c(ph);ok('40 random edits: both devices end up the same',a===z);const n=(await job(pc)).pay.more.length;ok('no payment was lost',n===await pc.T(`(async()=>new Set((await DB.get('jobs','cj1')).pay.more.map(x=>x.id)).size)()`)&&n>3,n)}
ok('private fields stay on the device',![...drive.f.values()].some(x=>/"_b":|"_s":/.test(x.body.toString())));
/* inspection typed in while the sync finishes */
/* the app checks by itself every 30 seconds: wait for that one first, or Sync.run() returns at once and only queues another */
const sy=async p=>{const e=await p.T(`(async()=>{for(let k=0;k<100&&Sync.running;k++)await new Promise(r=>setTimeout(r,100));(await IDX.get('_gidx')).t=1;await Sync.run();return Sync.state==='error'?Sync.msg:''})()`);if(e)R.errors.push('inspection sync: '+e)};
await pc.T(`(async()=>{const t=(await DB.all('templates')).find(x=>x.id==='tpl-standard');await DB.put('inspections',{id:'ci1',owner:OWN.me(),templateName:t.name,library:t.sections,notes:'',info:{address:'9 Elm',date:today()},sections:t.sections.slice(0,3).map(s=>newSection(s)),createdAt:Date.now(),updatedAt:Date.now()})})()`);await sy(pc);await sy(ph);await ph.T(`ARCH.fetch('ci1')`);
await ph.T(`(async()=>{S.insp=await DB.get('inspections','ci1');S.view='sec';S.sec=0;await render()})()`);
await pc.T(`(async()=>{const i=await DB.get('inspections','ci1');i.sections[1].items[0].notes='from pc';i.updatedAt=Date.now();await DB.put('inspections',i)})()`);await sy(pc);
await ph.T(`(()=>{const o=Sync.countWaiting.bind(Sync);let d=0;Sync.countWaiting=async()=>{if(!d){d=1;S.insp.sections[0].items[0].notes='typed'}return o()};0})()`);await sy(ph);await ph.T(`saveInsp()`);
ok('typed in an inspection while a sync finished: both kept',await ph.T(`(async()=>{const i=await DB.get('inspections','ci1');return i.sections[0].items[0].notes==='typed'&&i.sections[1].items[0].notes==='from pc'})()`));
/* sync stores the other device's copy just after a save has read the old one: the save must not write over it */
await pc.T(`(async()=>{const i=await DB.get('inspections','ci1');i.sections[1].items[0].notes='pc again';i.updatedAt=Date.now();await DB.put('inspections',i)})()`);await sy(pc);
const hit=await ph.T(`(async()=>{for(let k=0;k<100&&Sync.running;k++)await new Promise(r=>setTimeout(r,100));S.insp=await DB.get('inspections','ci1');S.insp.sections[0].items[0].notes='typed again';(await IDX.get('_gidx')).t=1;const f=(await Sync.list()).find(x=>x.name==='inspections/ci1'),g=DB.get.bind(DB);let d=0,p=null;
  DB.get=async(s,id)=>{const r=await g(s,id);if(s==='inspections'&&id==='ci1'&&!d){d=1;Sync.changed=new Set();p=Sync.pull(s,id,{fid:f.id,u:+f.appProperties.u,p:f.appProperties,h:''});await new Promise(r=>setTimeout(r,400))}return r};await saveInsp();DB.get=g;await p;await saveInsp();return d})()`);
await sy(ph);await sy(pc);await sy(ph);for(const [n,p] of [['phone',ph],['pc',pc]]){const v=await p.T(`(async()=>{const i=await DB.get('inspections','ci1');return [i.sections[0].items[0].notes,i.sections[1].items[0].notes]})()`);ok('saved while sync stored a newer copy: both kept on '+n,hit===1&&v[0]==='typed again'&&v[1]==='pc again',v)}
/* money */
ok('stacked discounts stop at $0',await pc.T(`(()=>{const j={services:[{id:'t',name:'Termite inspection',price:75}],discounts:[{id:'a',kind:'pct',value:100,on:'termite'},{id:'b',kind:'amt',value:50,on:'job'}]};return jobTotal(j)===0&&jobLines(j).reduce((s,l)=>s+l.v,0)===0})()`));
ok('quote tracking follows the job price',await pc.T(`(async()=>{const q=await newQuote();q.client.name='Q';await putO('quotes',q);const j={id:'jq',fromQuote:q.id,services:[{id:'x',name:'Home',price:400}]};await quoteBooked(j);j.services[0].price=700;await quoteBooked(j);return (await DB.get('quotes',q.id)).bookedTotal===700})()`));
/* a tap area that is not tied to its button covers the page */
await ph.T(`(async()=>{S.tpl=await DB.get('templates','tpl-wdi');S.view='tpl';await render()})()`);await sleep(300);
ok('termite template: fits the phone, tap areas stay on their buttons',await ph.evaluate(()=>document.documentElement.scrollWidth<=413&&![...document.querySelectorAll('#app *')].some(e=>{const c=getComputedStyle(e,'::before');return c.content!=='none'&&c.position==='absolute'&&getComputedStyle(e).position==='static'})));
await b.close();srv.close();
console.log(R.errors.length?R.errors.length+' problem(s)\n'+R.errors.join('\n'):'all passed');process.exit(R.errors.length?1:0);
