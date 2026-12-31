// "Check for updates" button: already newest, no signal, a new version released while the app stays open, a download that breaks off, and a missed update.
// Uses a copy of the built test version, so docs/ is not touched. Run: node build-beta.mjs && node tests/check-updates.mjs   (SHOTS=<folder> saves screenshots)
import http from 'node:http';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const SHOTS=process.env.SHOTS||'',bad=[],TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png'};
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'',ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)bad.push(t)};
const b=await chromium.launch();
await Promise.all([['pc',{width:1440,height:860},false],['tablet',{width:912,height:1368},true],['phone',{width:412,height:860},true]].map(async([name,vp,touch])=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'fi-upd-'));fs.cpSync('docs/beta',root+'/beta',{recursive:true});let broken='';
  {const f=root+'/beta/index.html';fs.writeFileSync(f,fs.readFileSync(f,'utf8').replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();"))}/* lets the test reach the app's own functions */
  const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(root,p);
    if((broken&&p.endsWith(broken))||!f.startsWith(root)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream','Cache-Control':'no-cache'});fs.createReadStream(f).pipe(r)});
  await new Promise(r=>srv.listen(0,r));
  /* what a release changes: the version in the page and the offline cache name */
  let cur=(fs.readFileSync(root+'/beta/sw.js','utf8').match(/const C='fib-(\w+)'/)||[])[1],n=0;
  const release=()=>{n++;const next='new'+n;for(const f of ['index.html','sw.js']){const p=root+'/beta/'+f;let t=fs.readFileSync(p,'utf8').split('fib-'+cur).join('fib-'+next);if(f==='index.html')t=t.replace(/"v":"[^"]+"/,`"v":"9.${n} test"`);fs.writeFileSync(p,t)}cur=next};
  const c=await b.newContext({viewport:vp,deviceScaleFactor:SHOTS?2:1,...(touch?{hasTouch:true,isMobile:true}:{})});
  await c.addInitScript(h=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1');localStorage.setItem('fib_offdone','1')},PIN);
  const p=await c.newPage();p.setDefaultTimeout(20000);p.on('pageerror',e=>bad.push(name+' page error: '+e.message));
  const base=`http://localhost:${srv.address().port}/beta/`,said=async re=>{await p.waitForFunction(s=>[...document.querySelectorAll('.toast')].some(x=>new RegExp(s).test(x.textContent)),re).catch(()=>{});return p.evaluate(s=>[...document.querySelectorAll('.toast')].some(x=>new RegExp(s).test(x.textContent)),re)};
  const T=s=>p.evaluate(s=>window.__T(s),s),ver=()=>p.locator('.top .ver b').textContent(),shot=async s=>{if(SHOTS)await p.screenshot({path:`${SHOTS}/${s}-${name}.png`})};
  const tap=async()=>{if(name==='phone'&&!(await p.locator('.top.open').count()))await p.locator('.top h1').click();await p.locator('.top [data-upd]').click()};
  const up=async()=>{await p.waitForSelector('#calbody',{timeout:120000});await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForFunction(()=>!!navigator.serviceWorker.controller);await p.waitForTimeout(1500)};
  try{
    await p.goto(base);await up();await p.reload();await up();
    if(name==='phone')await p.locator('.top h1').click();
    const box=await p.locator('.top [data-upd]').boundingBox();ok(box.width>=44&&box.height>=43.5,`${name}: the button is easy to tap (${Math.round(box.width)}x${Math.round(box.height)})`);
    ok(await p.locator('.top [data-upd] span').isVisible()===(name!=='tablet'),name+': words or only the arrow, by screen width');await shot('1-button');
    await tap();ok(await said('You have the newest version'),name+': says it is the newest');await shot('2-newest');
    await c.setOffline(true);await tap();ok(await said('No signal'),name+': no signal is explained');await c.setOffline(false);
    release();broken='pdf.min.js';await tap();ok(await said('Could not finish downloading'),name+': a broken download is explained');ok(await p.locator('[data-updnow]').count()===0,name+': and offers no update');broken='';
    const old=await ver();await tap();await p.waitForSelector('.top [data-updnow]');ok(await ver()===old,name+': a new version is found, and nothing reloads by itself');
    ok(await p.waitForFunction(()=>document.querySelector('.top [data-upd] span').textContent==='Check for updates',null,{timeout:5000}).then(()=>true,()=>false),name+': the button is ready again');
    await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await shot('3-ready');
    ok(await p.locator('.top [data-updnow]').isVisible()&&!(await p.locator('#fiupd').count()),name+': it shows in the top bar and nothing floats over the screen');
    if(name==='phone')await p.locator('.top h1').click();await T('UPD.check()');ok(await said('Tap Update at the top'),name+': another check points to Update at the top');
    /* still there on another screen, and in an inspection with something to undo and redo */
    await T(`(async()=>{S.insp=await DB.get('inspections','demo-insp-2');await go('insp');S.sec=1;await go('sec');for(const b of document.querySelectorAll('.top .histb')){b.hidden=false;b.disabled=false}})()`);ok(await p.locator('.top [data-updnow]').isVisible(),name+': still in the bar on another screen');await shot('3b-section');
    ok((await T(`(()=>{S.view='agree';const h=UPD.bar();S.view='sec';return h})()`))==='',name+': not on the signing screen');await T(`(async()=>{S.stack=[];S.view='sched';await render()})()`);
    await p.locator('[data-updnow]').click();await p.waitForFunction(()=>/9\.1/.test((document.querySelector('.top .ver b')||{}).textContent||''),null,{timeout:60000}).catch(()=>{});await up();ok(/9\.1/.test(await ver()),name+': Update now opens the new version');
    /* the box was missed: this page is older than what is saved on the device */
    release();await tap();await p.waitForSelector('.top [data-updnow]');await T(`UPD.on=false;document.querySelector('.top .updnow').remove()`);await p.waitForTimeout(500);await tap();ok(await p.waitForSelector('.top [data-updnow]').then(()=>true,()=>false),name+': a missed update is offered again');
    /* More > This device */
    await p.locator('[data-updnow]').click();await p.waitForFunction(()=>/9\.2/.test((document.querySelector('.top .ver b')||{}).textContent||''),null,{timeout:60000});await up();await p.locator('.top [data-a="barmenu"]').click();await p.waitForSelector('#mgq');
    await p.fill('#mgq','update');await p.waitForTimeout(500);ok(/version|update/i.test(await p.locator('#mgres').innerText()),name+': Find a setting finds it');await p.fill('#mgq','');
    await p.locator('.mgnav button:not(.mgr):visible',{hasText:'This device'}).first().click();await p.waitForSelector('#st-upd');ok(await p.locator('#st-upd [data-upd]').isVisible(),name+': also in More > This device');await shot('4-more');
    await p.locator('#st-upd [data-upd]').click();ok(await said('You have the newest version'),name+': and works there');
  }catch(e){bad.push(name+': '+e.message)}
  await c.close();srv.close();fs.rmSync(root,{recursive:true,force:true})}));
await b.close();console.log(bad.length?`\n${bad.length} failed:\n`+bad.join('\n'):'\nall passed');process.exit(bad.length?1:0);
