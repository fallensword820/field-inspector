// App colors: Outdoor is the default, and a color picked on the device always wins.
// Run: node build-beta.mjs && node tests/colors.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8837,SHOTS=process.env.SHOTS||'',bad=[];
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.wasm':'application/wasm'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
const b=await chromium.launch();
try{for(const [name,vp,touch] of [['phone',{width:412,height:860},true],['pc',{width:1440,height:900},false]]){
  /* a device set to dark mode, where the old default (Auto) would have been dark */
  const ctx=await b.newContext({viewport:vp,colorScheme:'dark',deviceScaleFactor:SHOTS?2:1,timezoneId:'America/Indiana/Indianapolis',...(touch?{hasTouch:true,isMobile:true}:{})});
  await ctx.addInitScript(h=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1')},PIN);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>r.abort());
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.on('pageerror',e=>bad.push(name+' page error: '+e.message));
  const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+name+': '+t);if(!c)bad.push(t)},T=s=>p.evaluate(s=>window.__T(s),s);
  const ready=async()=>{await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});await p.waitForSelector('#app .top');await p.waitForTimeout(1200)};
  const look=()=>p.evaluate(()=>{const r=document.documentElement;return [r.hasAttribute('data-hc')?'outdoor':r.getAttribute('data-theme')||'auto',getComputedStyle(r).getPropertyValue('--bg').trim()].join(' ')});
  const shot=async n=>{if(SHOTS){await p.waitForTimeout(500);await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.screenshot({path:`${SHOTS}/${n}-${name}.png`})}};
  await p.goto(`http://localhost:${PORT}/beta/`);await ready();
  ok(await look()==='outdoor #ffffff','a new device starts in Outdoor: '+await look());
  for(let k=0;k<120;k++){if(await T(`(async()=>!!document.querySelector('#calbody')&&!!(await DB.get('inspections','demo-insp-2')))()`))break;/* #calbody: the app has drawn its opening screen, and won't draw it over the test's */await p.waitForTimeout(250)}
  await p.waitForTimeout(1500);await T(`S.stack=[{view:'home',sec:0}];S.view='sched';render()`);await shot('1-schedule');
  await T(`(async()=>{S.insp=await DB.get('inspections','demo-insp-2');S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.sec=0;S.view='sec';await render()})()`);await shot('2-section');
  const menu=async()=>{await T(`(async()=>{S.stack=[{view:'home',sec:0}];S.view=mgWide()?'menu':'mgrp';S.mg='device';await render()})()`);await p.locator('[data-a="uimode"][data-v="outdoor"]').waitFor()};
  await menu();ok(await p.locator('[data-a="uimode"].on').getAttribute('data-v')==='outdoor','More shows Outdoor as picked');
  await p.locator('[data-a="uimode"][data-v="outdoor"]').scrollIntoViewIfNeeded();await shot('3-setting');
  const acc=()=>p.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--accent').trim());
  ok(await acc()==='#0f4c92','Outdoor buttons are dark blue');await p.locator('[data-a="uitheme"][data-v="green"]').click();await p.waitForTimeout(300);
  ok(await acc()==='#25643f','a picked button color works in Outdoor: '+await acc());await shot('4-green');
  for(const [v,want] of [['auto','auto'],['dark','dark'],['light','light']]){
    await menu();await p.locator(`[data-a="uimode"][data-v="${v}"]`).click();await p.reload();await ready();
    ok((await look()).startsWith(want+' '),`${v}, once picked, stays after reopening`)}
  await ctx.close()}
}finally{await b.close();srv.close()}
console.log(bad.length?'\nFAILED: '+bad.join(' | '):'\nall good');process.exit(bad.length?1:0);
