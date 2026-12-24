// Home screen "Quotes to follow up": minimize, the red/yellow !!!, and that the choice is remembered.
// Run: node build-beta.mjs && node tests/quotes-minimize.mjs   (SHOTS=<folder> also saves screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8893,SHOTS=process.env.SHOTS||'',bad=[];
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.css':'text/css','.wasm':'application/wasm'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)bad.push(t)};
const b=await chromium.launch();
await Promise.all([['phone',{width:412,height:860},true],['pc',{width:1540,height:950},false],['tablet',{width:820,height:1180},true]].map(async([name,vp,touch])=>{
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:SHOTS?2:1,timezoneId:'America/Indiana/Indianapolis',...(touch?{hasTouch:true,isMobile:true}:{})});
  await ctx.addInitScript(h=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1')},PIN);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>r.abort());
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>bad.push(name+' page error: '+e.message));
  await p.goto(`http://localhost:${PORT}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});
  const T=s=>p.evaluate(s=>window.__T(s),s),shot=async n=>{if(SHOTS){await p.waitForTimeout(400);await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.screenshot({path:`${SHOTS}/${n}-${name}.png`})}};
  for(let k=0;k<120;k++){if(await T(`(async()=>!!document.querySelector('#calbody')&&(await DB.all('quotes')).some(q=>qState(q)==='follow'))()`))break;await p.waitForTimeout(250)}
  const home=async()=>{await T(`(async()=>{S.stack=[];S.view='home';await render()})()`);await p.waitForSelector('.qdue')};
  const see=()=>p.evaluate(()=>{const c=document.querySelector('.qdue'),v=x=>!!x&&x.getClientRects().length>0,h=c.querySelector('h2 button');return{list:v(c.querySelector('.list')),bang:v(c.querySelector('.hbang')),h:h.getBoundingClientRect().height,card:c.getBoundingClientRect().height,exp:h.getAttribute('aria-expanded'),fits:document.documentElement.scrollWidth<=innerWidth,txt:h.innerText}});
  const tap=async()=>{const l=p.locator('.qdue h2 button');await l.scrollIntoViewIfNeeded();await(touch?l.tap():l.click());await p.waitForTimeout(200)};
  const top=async n=>{await p.evaluate(()=>{const e=document.querySelector('[data-a="o-sched"]');scrollTo(0,e.getBoundingClientRect().top+scrollY-90)});await shot(n)};
  await home();let s=await see();
  ok(s.list&&!s.bang&&s.exp==='true',name+': opens as before, no !!! while open');await top('1-open');
  await tap();s=await see();
  ok(!s.list&&s.bang&&s.exp==='false'&&/\(\d+\)/.test(s.txt),name+': minimized shows the count and !!!');
  ok(s.h>=44&&s.card<s.h+6&&s.fits,name+': one line, big enough to tap, and it fits');await top('2-minimized');
  await home();s=await see();ok(!s.list&&s.bang,name+': still minimized after the screen is redrawn');
  await p.reload();await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});await p.waitForSelector('#calbody');await home();s=await see();ok(!s.list&&s.bang,name+': still minimized after closing and opening the app');
  await tap();s=await see();ok(s.list&&!s.bang,name+': a tap opens it again');
  await home();s=await see();ok(s.list,name+': and it stays open');
  await ctx.close()}));
await b.close();srv.close();console.log(bad.length?'\nFAILED: '+bad.join('\n'):'\nall ok');process.exit(bad.length?1:0);
