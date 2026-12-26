// Start fresh test (test version only, fake Google Drive): two devices, one starts fresh, the other clears its copy at its next sync.
// Run: node build-beta.mjs && node tests/fresh.mjs
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import os from 'node:os';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const E=process.env;
const ROOT=path.resolve('docs'),PORT=+E.PORT||8797,OUT=path.resolve(E.OUT||'.');
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.jpg':'image/jpeg','.wasm':'application/wasm','.gz':'application/gzip','.css':'text/css'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
const R={errors:[]};const log=(...a)=>console.log(...a);const sleep=ms=>new Promise(r=>setTimeout(r,ms));const LAT=0;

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
async function syncOn(p){await p.T(`localSet('gcid','stress.apps.googleusercontent.com');localSet('ogon','1');localSet('oacct','test@example.com');const tk=JSON.stringify({t:'fake-token',exp:Date.now()+864e5});localSet('otok',tk);localSet('gtok',tk);localSet('isync','1');localSet('net_photo','any');localSet('greq','');0`)}

const DEV={};let fails=0,passes=0;const ok=(name,cond,info='')=>{if(cond){passes++;console.log('  ✓',name)}else{fails++;console.log('  ✗',name,info)}};
const counts=`(async()=>{const c=await FRESH.counts();c.templates=(await DB.all('templates')).length;c.next=nextInvNo(await DB.all('jobs'),'');return c})()`;
const driveCount=d=>{const c={};for(const x of d.f.values()){const k=x.name.startsWith('o/b/')?x.name.split('/').slice(0,3).join('/'):x.name.split('/')[0];
  let n=1;if(x.name.startsWith('o/b/')){try{n=JSON.parse(x.body.toString()).length}catch(e){n=0}}c[k]=(c[k]||0)+n}return c};
/* the app reuses its Drive file list for 20 s, so wait that long before another device's changes can show */
const sync=async p=>{await sleep(21000);return p.T(`(async()=>{await OS.run();await Sync.run();await OS.run();await Sync.run();return (Sync.state==='error'?Sync.msg:'')+(OS.err||'')})()`)};
const b=await chromium.launch();
try{
 const drive=new Drive();
 const A=await open(b,{width:1280,height:860},false,drive);A.label='PC';await syncOn(A);
 const B=await open(b,{width:412,height:860},true,drive);B.label='phone';await syncOn(B);
 /* a template picture and a time off entry that must stay */
 await A.T(`(async()=>{await DB.put('photos',{id:'ref-keep',blob:new Blob(['x'],{type:'image/jpeg'}),ref:true});await DB.put('jobs',{id:'off-keep',kind:'off',insp:'demo-ins-1',date:today(),allDay:true,note:'Vacation'});return 1})()`);
 ok('PC first sync',!(await sync(A)));ok('phone first sync',!(await sync(B)));
 const a0=await A.T(counts),b0=await B.T(counts),d0=driveCount(drive);
 console.log('before: PC',JSON.stringify(a0),'\n        phone',JSON.stringify(b0),'\n        Drive',JSON.stringify(d0));
 ok('phone has the same jobs as the PC',b0.jobs===a0.jobs&&a0.jobs>0);
 ok('some invoice numbers exist before',a0.next!==String(1001)||a0.inv>=0);
 /* PC: Start fresh, keep clients and agents */
 A.errs.length=0;
 const r=await A.T(`(async()=>{REP.delPin=await delHash('2468');await saveRepNow();window.__saved=[];saveBlob=async(n,b)=>{window.__saved.push({n,size:b.size})};
   FRESH.ask=async()=>false;pinAsk=async()=>'2468';ask=async()=>true;await FRESH.start();return JSON.stringify(window.__saved)})()`);
 ok('backup saved first',/before start fresh/.test(r)&&/"size":[1-9]/.test(r),r);
 const a1=await A.T(counts);console.log('PC after:',JSON.stringify(a1));
 ok('PC: inspections, photos, jobs, quotes, expenses, receipts cleared',!a1.inspections&&!a1.photos&&!a1.jobs&&!a1.quotes&&!a1.expenses&&!a1.receipts,JSON.stringify(a1));
 ok('PC: clients and agents kept',a1.clients===a0.clients&&a1.realtors===a0.realtors);
 ok('PC: templates kept',a1.templates===a0.templates);
 ok('PC: time off kept',a1.off===a0.off&&a1.off>0);
 ok('PC: template picture kept',await A.T(`(async()=>!!(await DB.get('photos','ref-keep')))()`));
 ok('PC: invoice numbers start over',a1.next===String(await A.T(`bkOf().invStart||1001`)),a1.next);
 ok('PC: no page errors',!A.errs.length,A.errs.join(' | '));
 /* phone, offline meanwhile, books a new job before it syncs */
 await B.T(`(async()=>{await DB.put('jobs',{id:'job-after',date:today(),start:'10:00',dur:180,address:'1 New St',client:{name:'Real Client'},insp:'demo-ins-1',status:'booked'});return 1})()`);
 ok('PC sync after start fresh',!(await sync(A)));
 const d1=driveCount(drive);console.log('Drive after PC sync:',JSON.stringify(d1));
 ok('Drive: no inspection files',!d1.inspections,JSON.stringify(d1));
 ok('Drive: only template pictures left in photos',(d1.photos||0)<=(d0.photos||0)&&!(await A.T('0'))&&[...drive.f.values()].filter(x=>x.name.startsWith('photos/')&&x.props.insp).length===0);
 ok('Drive: job bundles hold only time off',(d1['o/b/jobs']||0)===a0.off,d1['o/b/jobs']);
 ok('Drive: quotes and expenses gone',!(d1['o/b/quotes']||0)&&!(d1['o/b/expenses']||0));
 B.errs.length=0;ok('phone sync',!(await sync(B)));
 const b1=await B.T(counts);console.log('phone after:',JSON.stringify(b1));
 ok('phone: old data cleared',!b1.inspections&&!b1.photos&&!b1.quotes&&!b1.expenses&&!b1.receipts,JSON.stringify(b1));
 ok('phone: new job booked after the start kept',await B.T(`(async()=>!!(await DB.get('jobs','job-after')))()`)&&b1.jobs===1);
 ok('phone: clients kept',b1.clients===b0.clients);
 ok('phone: no page errors',!B.errs.length,B.errs.join(' | '));
 ok('PC sync again',!(await sync(A)));
 const a2=await A.T(counts);
 ok('PC: gets the phone\'s new job, not the old ones',a2.jobs===1&&await A.T(`(async()=>!!(await DB.get('jobs','job-after')))()`),JSON.stringify(a2));
 /* a third device that was never synced before joins: it gets nothing old */
 const C=await open(b,{width:412,height:860},true,drive);C.label='new phone';await C.T(`(async()=>{for(const s of ['inspections','jobs','quotes','expenses','receipts'])for(const r of await DB.all(s))await DB.run(s,'readwrite',o=>o.delete(r.id));return 1})()`);await syncOn(C);
 ok('new device sync',!(await sync(C)));const c1=await C.T(counts);
 ok('new device: only the new job',c1.jobs===1&&!c1.inspections,JSON.stringify(c1));
 /* clients box: a second start fresh that also clears clients and agents */
 await A.T(`(async()=>{FRESH.ask=async()=>true;await FRESH.start();return 1})()`);
 const a3=await A.T(counts);ok('box ticked: clients and agents cleared too',!a3.clients&&!a3.realtors,JSON.stringify(a3));
 await sync(A);await sync(B);const b3=await B.T(counts);ok('box ticked: phone clears clients and agents too',!b3.clients&&!b3.realtors,JSON.stringify(b3));
}finally{await b.close();srv.close()}
console.log(`\n${passes} passed, ${fails} failed`);process.exit(fails?1:0)
