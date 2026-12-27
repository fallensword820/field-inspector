// Shared start-up for tests: serves docs/, opens the test version (/beta/) past the PIN screen and gives T(code), which runs code inside the app.
// Used by backup-kinds, thumbnails, backup-check and backup-password.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),SHOTS=process.env.SHOTS||'';
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png'};
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
export const SIZES={phone:[{width:412,height:860},true],tablet:[{width:912,height:1368},true],pc:[{width:1280,height:860},false]};
export async function start(){
  const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
    if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
  await new Promise(r=>srv.listen(0,r));const base=`http://localhost:${srv.address().port}`,b=await chromium.launch(),bad=[];let n=0;
  const ok=(c,t,info='')=>{n++;console.log((c?'ok   ':'FAIL ')+t+(c?'':'  '+info));if(!c)bad.push(t)};
  /* folder:false makes a computer behave like a browser that can't write to a backup folder (as on a phone) */
  const open=async(size,{folder=true}={})=>{const [vp,touch]=SIZES[size];
    const ctx=await b.newContext({viewport:vp,acceptDownloads:true,serviceWorkers:'block',deviceScaleFactor:SHOTS?2:1,...(touch?{hasTouch:true,isMobile:true}:{})});
    await ctx.addInitScript(([h,folder])=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1');if(!folder)delete window.showDirectoryPicker},[PIN,folder&&!touch]);
    await ctx.route(u=>!u.href.startsWith(base),r=>r.abort());
    await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
    const p=await ctx.newPage();p.setDefaultTimeout(15000);p.on('pageerror',e=>bad.push(size+' page error: '+e.message));
    p.T=s=>p.evaluate(s=>window.__T(s),s);
    /* PLACE.on: the app has picked its first screen. Before that a background check can draw the home screen for a moment, and the app would then move on to the Schedule over the test's screen. */
    p.ready=async()=>{await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});
      for(let k=0;k<160;k++){if(await p.T(`(async()=>PLACE.on&&!!document.querySelector('#app main')&&!!(await DB.get('inspections','demo-insp-2')))()`))break;await p.waitForTimeout(250)}};
    p.show=async v=>{await p.T(`(async()=>{S.stack=[{view:'home',sec:0}];S.view='${v}';await render()})()`);await p.waitForTimeout(150)};
    /* More > Data and safety */
    p.data=async()=>{await p.T(`(async()=>{S.stack=[{view:'home',sec:0}];S.view='menu';await render();mgOpen('data',null,1)})()`);await p.locator('[data-bkcard]').waitFor()};
    p.shot=async(name,el)=>{if(!SHOTS)return;await p.waitForTimeout(400);await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));if(el)await p.locator(el).first().evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-90));await p.waitForTimeout(150);await p.screenshot({caret:'initial',path:`${SHOTS}/${name}-${size}.png`})};
    await p.goto(base+'/beta/');await p.ready();p.size=size;return p};
  const done=async()=>{await b.close();srv.close();console.log(bad.length?`\n${bad.length} failed:\n`+bad.join('\n'):`\nall ${n} passed`);process.exit(bad.length?1:0)};
  return {open,ok,done,bad}}
