// Shared pieces for the "weird things" bug check (tests/chaos/*.mjs): a local copy of the test version, a fake Google Drive kept
// in this process, and simulated devices that share it. Never touches the live app or real Google.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import crypto from 'node:crypto';import {createRequire} from 'node:module';
import {readApp} from '../../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
export const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.css':'text/css','.wasm':'application/wasm'};
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
export async function serve(){const ROOT=path.resolve('docs');
  const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
    if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
  /* always the same port: a browser keeps its data per address, and the big fake data is reused */
  await new Promise((r,j)=>srv.once('error',j).listen(+process.env.PORT||8790,r));return srv}
/* Fake Google Drive (appDataFolder). down=true: answers like Google having trouble; hook runs before each answer */
export class Drive{constructor(lat=5){this.f=new Map();this.n=0;this.lat=lat;this.down=0;this.reqs=0;this.errs=[]}
  put(id,o){this.f.set(id,{...o,id,sha:crypto.createHash('sha256').update(o.body).digest('hex'),t:Date.now()});return id}
  async handle(route){const q=route.request(),u=new URL(q.url()),m=q.method(),p=u.pathname;this.reqs++;if(this.lat)await sleep(this.lat);
    const json=(o,st=200)=>route.fulfill({status:st,contentType:'application/json',body:JSON.stringify(o)}).catch(()=>{});
    if(this.hook)await this.hook(m,p,(this.f.get(p.split('/').pop())||{}).name||'');
    if(this.down==='cut')return route.abort().catch(()=>{});
    if(this.down)return json({error:{message:'Backend Error',errors:[{reason:'backendError'}]}},503);
    try{
      if(p.startsWith('/upload/drive/v3/files')){const buf=q.postDataBuffer()||Buffer.alloc(0),B='--'+((q.headers()['content-type']||'').match(/boundary=([^;]+)/)||[])[1];
        const i1=buf.indexOf('\r\n\r\n')+4,i2=buf.indexOf('\r\n'+B,i1),meta=JSON.parse(buf.slice(i1,i2).toString()),i3=buf.indexOf('\r\n\r\n',i2+2)+4,body=buf.slice(i3,buf.lastIndexOf('\r\n'+B+'--'));
        const old=this.f.get(p.split('/')[5]),id=old?old.id:'f'+(++this.n);this.put(id,{name:meta.name||(old||{}).name,props:meta.appProperties||(old||{}).props||{},body});return json({id,sha256Checksum:this.f.get(id).sha})}
      if(p==='/drive/v3/files'&&m==='GET'){if(u.searchParams.get('spaces')!=='appDataFolder')return json({files:[]});
        const mt=((u.searchParams.get('q')||'').match(/modifiedTime > '([^']+)'/)||[])[1],since=mt?Date.parse(mt):0,all=[...this.f.values()].filter(x=>x.t>since),st=+(u.searchParams.get('pageToken')||0),ps=+(u.searchParams.get('pageSize')||100);
        return json({files:all.slice(st,st+ps).map(x=>({id:x.id,name:x.name,appProperties:x.props,sha256Checksum:x.sha,modifiedTime:new Date(x.t).toISOString()})),...(st+ps<all.length?{nextPageToken:String(st+ps)}:{})})}
      const mm=p.match(/^\/drive\/v3\/files\/([^/]+)$/);
      if(mm){const x=this.f.get(mm[1]);if(m==='DELETE'){this.f.delete(mm[1]);return route.fulfill({status:204,body:''})}
        if(!x)return json({error:{message:'File not found',errors:[{reason:'notFound'}]}},404);
        if(u.searchParams.get('alt')==='media')return route.fulfill({status:200,contentType:'application/octet-stream',body:x.body});return json({id:x.id,sha256Checksum:x.sha,appProperties:x.props})}
      if(p.startsWith('/calendar/')&&m==='POST')return json({id:'c'+(++this.n)});
      if(p.startsWith('/calendar/'))return json(p.endsWith('/primary')?{id:'test@example.com'}:{items:[]});
      return json({})}catch(e){this.errs.push(e.message);return json({error:{message:e.message}},500)}}}
export const SIZES={phone:{viewport:{width:412,height:860},hasTouch:true,isMobile:true},tablet:{viewport:{width:912,height:1368},hasTouch:true},surface:{viewport:{width:1368,height:912},hasTouch:true},pc:{viewport:{width:1280,height:800}}};
/* skew = milliseconds this device's clock is wrong by. */
/* One simulated device (without the offline copy of the app, so it always runs the newest build). dir keeps its browser data between runs (so the big fake data is made once). */
export async function device(srv,label,{size=label,who='demo-ins-1',drive=null,dir='',ls={},skew=0}={}){
  dir=dir||fs.mkdtempSync(path.join(os.tmpdir(),'fi-'+label+'-'));
  const ctx=await chromium.launchPersistentContext(dir,{...SIZES[size],acceptDownloads:true,serviceWorkers:'block',timezoneId:'America/Indiana/Indianapolis'}),D={label,ctx,dir,errs:[],drive};
  await ctx.addInitScript(([h,who,ls,skew])=>{if(skew){const R=Date,n=R.now.bind(R);window.Date=class extends R{constructor(...a){a.length?super(...a):super(n()+skew)}static now(){return n()+skew}}}
    try{localStorage}catch(e){return}/* previews in a sandboxed frame */localStorage.setItem('fib_pinok',h);if(localStorage.getItem('fib_myinsp')==null)localStorage.setItem('fib_myinsp',who);for(const k in ls)if(localStorage.getItem('fib_'+k)==null)localStorage.setItem('fib_'+k,ls[k])},[PIN,who,ls,skew]);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>new URL(r.request().url()).hostname==='www.googleapis.com'&&D.drive?D.drive.handle(r):r.abort());
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();r.fulfill({response:res,body:(await res.text()).replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);TAP2.on=true;(async()=>{\n  await pinGate();")})});
  const p=D.p=ctx.pages()[0]||await ctx.newPage();D.at='start';
  p.on('pageerror',e=>D.errs.push({at:D.at,m:e.message,st:(e.stack||'').split('\n').slice(1,4).join(' | ')}));
  p.on('console',m=>{if(m.type()==='error'&&!/net::ERR|Failed to load resource/.test(m.text()))D.errs.push({at:D.at,m:'console: '+m.text().slice(0,300)})});
  p.on('crash',()=>D.errs.push({at:D.at,m:'TAB CRASHED'}));p.on('dialog',d=>{if(d.type()==='beforeunload')return d.accept().catch(()=>{});D.errs.push({at:D.at,m:'browser dialog: '+d.message()});d.dismiss().catch(()=>{})});
  D.T=s=>p.evaluate(s=>window.__T(s),s);
  D.boot=async reload=>{if(reload)await p.reload();else await p.goto(`http://localhost:${srv.address().port}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});
    for(let k=0;k<240;k++){if(await D.T(`(async()=>!!(await DB.get('inspections','demo-insp-2'))&&!!document.querySelector('main'))()`))break;await sleep(250)}await sleep(300)};
  /* Signed in to the fake Google; syncs run only when the test says so */
  D.google=()=>D.T(`localSet('ogon','1');localSet('oacct','test@example.com');{const tk=JSON.stringify({t:'fake-token',exp:Date.now()+864e5});localSet('otok',tk);localSet('gtok',tk)}localSet('isync','1');localSet('net_photo','any');localSet('greq','');SGUARD.CAP=1e9;clearTimeout(OS.timer);clearTimeout(Sync.timer);OS.soon=()=>{};Sync.soon=()=>{};0`);
  /* the app's own 5-minute sync can be busy just then; a sync asked for meanwhile does nothing, so wait for it first */
  D.sync=()=>D.T(`(async()=>{for(let k=0;k<300&&Sync.running;k++)await new Promise(r=>setTimeout(r,100));const a=await IDX.get('_oidx');if(a)a.t-=21000;await OS.run();const b=await IDX.get('_gidx');if(b)b.t-=21000;await Sync.run();return [OS.err||'',Sync.state==='error'?Sync.msg:''].filter(Boolean).join(' / ')})()`);
  D.close=()=>ctx.close();await D.boot();return D}
/* Text that should never be on screen, and sideways overflow */
export const BAD=`(()=>{const out=[],t=document.body.innerText;for(const re of [/\\bundefined\\b/,/\\bNaN\\b/,/\\[object /,/Invalid Date/,/\\$-?NaN/,/\\bnull\\b/]){const m=t.match(re);if(m)out.push('text "'+m[0]+'": …'+t.slice(Math.max(0,m.index-50),m.index+50).replace(/\\n/g,' / ')+'…')}
  const w=document.documentElement;if(w.scrollWidth>w.clientWidth+2){const e=[...document.querySelectorAll('#app *')].filter(x=>{const r=x.getBoundingClientRect();if(r.right<=w.clientWidth+2||!r.width)return false;for(let p=x.parentElement;p&&p.id!=='app';p=p.parentElement){const o=getComputedStyle(p).overflowX;if(o!=='visible')return false}return true}).pop();out.push('wider than the screen by '+(w.scrollWidth-w.clientWidth)+'px: '+(e?e.outerHTML.slice(0,140):'?'))}return out})()`;
export const rng=seed=>n=>(seed=(seed*1103515245+12345)%2147483648)%n;
