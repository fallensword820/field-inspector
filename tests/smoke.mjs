// Automatic checks for the test version (docs/beta). Run: node build-beta.mjs && node tests/smoke.mjs
// Opens the app in Chromium (phone and PC sizes), walks the main screens and checks that nothing breaks.
// Needs: npm i playwright (or a global Playwright) and its Chromium.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=+process.env.PORT||8799;
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.jpg':'image/jpeg','.wasm':'application/wasm','.gz':'application/gzip','.css':'text/css'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
let fails=0,passes=0;const ok=(name,cond,info='')=>{if(cond){passes++;console.log('  ✓',name)}else{fails++;console.log('  ✗',name,info)}};
async function open(b,vp,touch){const ctx=await b.newContext({viewport:vp,acceptDownloads:true,timezoneId:'America/Indiana/Indianapolis',...(touch?{hasTouch:true,isMobile:true}:{})});
  await ctx.addInitScript(h=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1')},PIN);
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.goto(`http://localhost:${PORT}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:20000});
  p.T=s=>p.evaluate(s=>window.__T(s),s);
  for(let k=0;k<40;k++){if(await p.T(`(async()=>!!(await DB.get('inspections','demo-insp-2')))()`))break;await p.waitForTimeout(500)}
  return p}
const VIEWS=['sched','home','menu','templates','offset','pricing','bin','errlog','devices','rcptset','repset'];
const b=await chromium.launch();
try{
 for(const [label,vp,touch] of [['Phone',{width:412,height:860},true],['PC',{width:1280,height:860},false]]){
  console.log(label);const p=await open(b,vp,touch),T=p.T;
  ok('app opens with test data',await T(`(async()=>!!(await DB.get('inspections','demo-insp-2')))()`));
  for(const v of VIEWS){p.errs.length=0;await T(`S.stack=[{view:'home',sec:0}];S.view='${v}';render();0`);await p.waitForTimeout(600);
    ok('screen '+v,!p.errs.length&&await p.evaluate(()=>!!document.querySelector('main')),p.errs.join(' | '))}
  p.errs.length=0;const n=await T(`(async()=>{S.insp=await DB.get('inspections','demo-insp-2');S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.view='insp';render();return S.insp.sections.length})()`);
  await p.waitForTimeout(600);ok('inspection opens',!p.errs.length,p.errs.join(' | '));
  for(let i=0;i<n;i++){await T(`S.sec=${i};S.view='sec';render();0`);await p.waitForTimeout(150)}
  ok(`all ${n} sections open`,!p.errs.length,p.errs.join(' | '));
  if(label==='PC'){
   await T(`window.__saved=[];saveBlob=async(n,b)=>{window.__saved.push({n,size:b.size})};0`);
   p.errs.length=0;await T(`exportWord(S.insp)`);const w=await T(`JSON.stringify(window.__saved)`);
   ok('Word report builds',/report\.docx/.test(w)&&!p.errs.length,w+' '+p.errs.join(' | '));
   const bk=await T(`(async()=>{window.__saved=[];window.ask=async()=>true;try{await exportAll()}catch(e){return 'ERR '+e.message}return JSON.stringify(window.__saved)})()`);
   ok('backup file builds',/"size":[1-9]/.test(bk),bk);
   ok('photo stamps match photos',await T(`(async()=>{const a=await PHM.all(),n=await DB.run('photos','readonly',o=>o.count());return a.length===n&&n>0})()`));
   await p.context().route('https://hang.example/**',()=>{});
   ok('slow requests give up',/No answer/.test(await T(`fetchT('https://hang.example/x',{},1000).then(()=>'ok',e=>e.message)`)));
   ok('office time zone',await T(`(()=>{const o=OFF.tz;OFF.tz='America/Chicago';const w=tzWall(new Date('2026-12-20T15:00:00Z'));OFF.tz=o;return w.time==='09:00'})()`));
   await T(`console.warn('smoke test warning');0`);ok('error log keeps warnings',await T(`ERRLOG.get().some(e=>/smoke test warning/.test(e.m))`));
  }
  await p.context().close()}
}finally{await b.close();srv.close()}
console.log(`\n${passes} passed, ${fails} failed`);process.exit(fails?1:0);
