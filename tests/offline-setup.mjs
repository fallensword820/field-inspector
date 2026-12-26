// "Get this device ready for no signal" reminder with a Done button, and what it promises: the app opens again after a browser crash with no signal.
// Run: node build-beta.mjs && node tests/offline-setup.mjs   (SHOTS=<folder> also saves phone, tablet and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT0=8853,SHOTS=process.env.SHOTS||'',bad=[];
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png'};
const serve=PORT=>new Promise(res=>{const s=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});s.listen(PORT,()=>res(s))});
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)bad.push(t)};
const V='Chrome/143.0.0.0',UA={phone:`Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) ${V} Mobile Safari/537.36`,tablet:`Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) ${V} Safari/537.36`,
  pc:`Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) ${V} Safari/537.36`};
const has=(p,s)=>p.locator(s).count();
/* each size has its own server, so the three run side by side */
await Promise.all([['pc',{width:1368,height:912},false],['phone',{width:412,height:860},true],['tablet',{width:912,height:1368},true]].map(async([name,vp,touch],n)=>{const PORT=PORT0+n,URL_=`http://localhost:${PORT}/beta/`;let srv=await serve(PORT);
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'fi-off-'));
  const launch=async()=>{const c=await chromium.launchPersistentContext(dir,{viewport:vp,userAgent:UA[name],deviceScaleFactor:SHOTS?2:1,...(touch?{hasTouch:true,isMobile:true}:{})});
    await c.addInitScript(h=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1')},PIN);
    const p=c.pages()[0]||await c.newPage();p.setDefaultTimeout(15000);p.on('pageerror',e=>bad.push(name+' page error: '+e.message));return [c,p]};
  const shot=async(p,n)=>{if(SHOTS){await p.waitForTimeout(500);await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.screenshot({path:`${SHOTS}/${n}-${name}.png`})}};
  try{
    let [c,p]=await launch();await p.goto(URL_);await p.waitForSelector('.banner.offr',{timeout:120000});
    await p.waitForFunction(()=>/airplane mode/.test(document.querySelector('.banner.offr').innerText),null,{timeout:120000});await p.waitForSelector('#calbody');await p.waitForTimeout(1500);
    const t=await p.locator('.banner.offr').innerText();
    ok(t.includes(`Get this ${name==='pc'?'computer':name} ready for no signal`),name+': the reminder names the device');
    ok(name==='pc'?/Pin to taskbar/.test(t)&&!/Home screen/.test(t):/Home screen/.test(t)&&!/taskbar/.test(t),name+': steps are for this kind of device');
    ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+': nothing runs off the side');
    /* the browser's own install offer turns the menu directions into a button */
    if(await has(p,'[data-offr="inst"]')===0)ok(/menu/.test(t),name+': menu directions without the install offer');
    await p.evaluate(()=>{const e=new Event('beforeinstallprompt');e.prompt=async()=>{window.__asked=1};e.userChoice=Promise.resolve({outcome:'accepted'});dispatchEvent(e)});
    await p.click('[data-offr="inst"]');ok(await p.evaluate(()=>window.__asked===1),name+': the button asks the browser to install');
    await p.evaluate(()=>dispatchEvent(new Event('beforeinstallprompt')));await shot(p,'1-reminder');
    await p.evaluate(()=>dispatchEvent(new Event('appinstalled')));ok(await p.locator('.offr li.ok').count()===1&&await has(p,'[data-offr="inst"]')===0,name+': installed is ticked by itself');
    /* the browser crashes, and there is no signal: server gone and the network off */
    await p.waitForTimeout(500);const dead=c.waitForEvent('close').catch(()=>{});await c.browser()?.close().catch(()=>{});await c.close().catch(()=>{});await dead;await new Promise(r=>{srv.close(r);srv.closeAllConnections()});
    [c,p]=await launch();await c.setOffline(true);await p.goto(URL_);await p.waitForSelector('#calbody',{timeout:60000});
    ok(true,name+': the app opens again with no signal');await p.waitForFunction(()=>document.querySelectorAll('.offr li.ok').length===2,null,{timeout:10000}).catch(()=>{});
    ok(/It opened with no signal/.test(await p.locator('.offr').innerText()),name+': and it ticks the airplane mode step');await shot(p,'2-opened-offline');
    await c.setOffline(false);srv=await serve(PORT);
    /* Done, Undo, Done for good, and the copy in More */
    await p.click('.banner.offr [data-offr="done"]');await p.waitForTimeout(400);ok(!await has(p,'.offr'),name+': Done hides it');await p.click('.undobar button');await p.waitForTimeout(400);ok(await has(p,'.offr')===1,name+': Undo brings it back');
    await p.click('.banner.offr [data-offr="done"]');await p.waitForTimeout(400);await p.reload();await p.waitForSelector('#calbody');ok(!await has(p,'.offr'),name+': it stays hidden after a restart');
    await p.click('[data-a="barmenu"]');await p.locator('[data-a="mg-open"][data-g="device"]').click();await p.waitForSelector('#st-offr');
    await p.locator('#st-offr').scrollIntoViewIfNeeded();await shot(p,'3-more');ok(/airplane mode|opened with no signal/.test(await p.locator('#st-offr').innerText()),name+': the steps stay in More > This device');
    await p.click('#st-offr [data-offr="again"]');await p.waitForTimeout(400);await p.reload();await p.waitForSelector('#calbody');ok(await has(p,'.banner.offr')===1,name+': Remind me again brings it back');
    await c.close()}catch(e){bad.push(name+': '+String(e.message).split('\n').slice(0,3).join(' '))}
  srv.close();fs.rmSync(dir,{recursive:true,force:true})}));
console.log(bad.length?'\nFAILED:\n'+bad.join('\n'):'\nall good');process.exit(bad.length?1:0);
