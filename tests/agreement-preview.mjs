// "What the client sees": the email, the signing page (both addresses) and the signed copy, from settings and from a job. Nothing is sent.
// Run: node build-beta.mjs && node tests/agreement-preview.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8823,SHOTS=process.env.SHOTS||'',bad=[];
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.css':'text/css','.wasm':'application/wasm'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)bad.push(t)};
const b=await chromium.launch();
await Promise.all([['phone',{width:412,height:860},true],['pc',{width:1360,height:900},false]].map(async([name,vp,touch])=>{
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:SHOTS?2:1,timezoneId:'America/Indiana/Indianapolis',...(touch?{hasTouch:true,isMobile:true}:{})});
  await ctx.addInitScript(h=>{if(self===top){localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1')}},PIN);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>r.abort());
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>bad.push(name+' page error: '+e.message));
  await p.goto(`http://localhost:${PORT}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});
  const T=s=>p.evaluate(s=>window.__T(s),s),shot=async n=>{if(SHOTS){await p.waitForTimeout(400);await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.screenshot({path:`${SHOTS}/${n}-${name}.png`})}};
  for(let k=0;k<120;k++){if(await T(`(async()=>!!document.querySelector('#calbody')&&!!(await DB.get('inspections','demo-insp-2')))()`))break;/* #calbody: the app has drawn its opening screen, and won't draw it over the test's */await p.waitForTimeout(250)}
  const req=[];p.on('request',r=>{if(!/^(http:\/\/localhost|data:|blob:|about:)/.test(r.url()))req.push(r.url())});
  await T(`(async()=>{REP.agName='Home inspection agreement';REP.agreements=[{id:'demo-agr-septic',name:'Septic inspection agreement',svcs:['demo-svc-septic'],text:'SEPTIC {client} <b>&"x"</b>\\n\\nThis covers the tank, baffles and distribution box at {address}. The fee is {fee}.'}];REP.agStd=['demo-svc-septic'];OFF.signPage=false;await saveRepNow();return go('agrset')})()`);
  await p.waitForSelector('#st-agmap');await p.click('#st-agmap [data-a="agp-open"]');await p.waitForSelector('#agpmail');
  ok((await p.textContent('#agpmail')).includes('Your inspection agreement for 123 Main St'),name+': the email shows with a sample client');
  await p.selectOption('#agpsel','s:demo-svc-septic');await p.waitForTimeout(300);await shot('1-email');
  const fr=()=>p.frameLocator('#agpf'),grown=async()=>{for(let k=0;k<30;k++){if(await p.evaluate(()=>/px/.test(document.getElementById('agpf').style.height)))return true;await p.waitForTimeout(100)}return false};
  const signTry=async w=>{const f=fr();await f.locator('#pad').scrollIntoViewIfNeeded();const r=await f.locator('#pad').boundingBox();await p.mouse.move(r.x+30,r.y+40);await p.mouse.down();await p.mouse.move(r.x+140,r.y+90,{steps:5});await p.mouse.up();
    await f.locator('#ok').check();await f.locator('#go').click();await f.locator('text=Signed. Thank you!').waitFor();ok(true,name+': '+w+': signing can be tried')};
  await p.click('#agpmail a[href]');await p.waitForSelector('#agpf');await fr().locator('#pad').waitFor();
  const page=await fr().locator('main').textContent();ok(/Agreement 1 of 2: Home inspection agreement[\s\S]*Agreement 2 of 2: Septic inspection agreement/.test(page)&&page.includes('SEPTIC Pat Client <b>&"x"</b>')&&page.includes('$350'),name+': the link opens the signing page with both agreements');
  ok(await grown(),name+': the whole page shows without a second scroll bar');
  ok(await p.evaluate(()=>{const f=document.getElementById('agpf');return f.getAttribute('sandbox')==='allow-scripts'&&!f.contentDocument}),name+': the preview has no access to the app');await shot('2-page');
  await signTry('Google page');
  await T(`(()=>{OFF.signPage=true;return rerender()})()`);await fr().locator('#pad').waitFor();ok((await fr().locator('main').textContent()).includes('Agreement 2 of 2: Septic'),name+': the page on the app\'s own address shows too');await grown();await shot('3-own-page');await signTry('own page');
  await p.click('[data-a="agp-tab"][data-v="pdf"]');await fr().locator('text=Electronic signature record').waitFor();await grown();
  const pdf=await fr().locator('body').textContent();ok(pdf.includes('Pre-Inspection Agreement')&&pdf.includes('Agreement 2 of 2: Septic')&&await fr().locator('.sig img').evaluate(i=>i.naturalWidth>0),name+': the signed copy shows with a sample signature');await shot('4-signed');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+': nothing runs off the side');
  if(!touch){await p.click('[data-a="agp-w"][data-v="phone"]');await p.click('[data-a="agp-tab"][data-v="page"]');await fr().locator('#pad').waitFor();ok(await p.evaluate(()=>document.getElementById('agpf').offsetWidth<=390),name+': "On a phone" shows phone width');await grown();await shot('5-as-phone')}
  /* one agreement by itself */
  await T(`(()=>{S.stack=[];OPEN.add('ag_demo-agr-septic');return go('agrset')})()`);await p.click('[data-a="agp-open"][data-ag="demo-agr-septic"]');await fr().locator('#pad').waitFor();
  {const x=await fr().locator('main').textContent();ok(x.includes('SEPTIC Pat Client')&&!x.includes('Agreement 1 of'),name+': one agreement by itself')}
  /* a job: the preview is exactly what is sent */
  await T(`(async()=>{const j=(await DB.all('jobs')).find(x=>isJob(x)&&!x.hold&&x.status!=='cancelled'&&x.date>=today()&&!x.inspectionId);window.__id=j.id;Object.assign(j,{agree:null,esign:null,agreeDoc:null,agreeIds:null,client:{...j.client,name:'Jo Sample',email:'jo@example.com'},services:[{id:'demo-svc-septic',name:'Septic inspection',price:350}]});await putO('jobs',j);
    S.stack=[];S.job=JSON.parse(JSON.stringify(j));S.jobNew=false;S.jobDirty=false;S.accNote=false;return go('job')})()`);
  await p.waitForSelector('[data-a="agp-open"][data-job]',{state:'attached'});await p.waitForTimeout(300);if(!await p.locator('[data-a="agp-open"]').isVisible())await p.locator('[data-ck="agree"] [data-ckh], [data-ckh="agree"]').first().click();
  await p.evaluate(()=>document.querySelector('[data-ck="agree"]').scrollIntoView({block:'center'}));await shot('6-job');
  await p.click('[data-a="agp-open"][data-job]');await p.waitForSelector('#agpmail');ok(/Jo Sample.*jo@example\.com/.test((await p.textContent('#agpmail')).replace(/\s+/g,' ')),name+': from a job, the email has the real client');
  await p.click('[data-a="agp-tab"][data-v="page"]');await fr().locator('#pad').waitFor();
  const same=await T(`(async()=>{const c=ESIGN.call;let d;ESIGN.call=async x=>{d=x;return {}};try{await ESIGN.send(JSON.parse(JSON.stringify(S.job)))}finally{ESIGN.call=c}const m=esMsg(S.job);return Object.keys(m).every(k=>d[k]===m[k])&&d.to==='jo@example.com'&&d.text.length>50})()`);ok(same,name+': the preview uses exactly what is sent');
  ok((await fr().locator('#fn').inputValue())+' '+(await fr().locator('#ln').inputValue())==='Jo Sample',name+': the signing page has the client\'s name');
  const j=await T(`(async()=>{const j=await DB.get('jobs',window.__id);return !j.esign&&!j.agree})()`);ok(j,name+': the job is not marked sent or signed');
  await p.click('header [data-a="back"]');await p.waitForSelector('[data-a="o-signnow"]',{state:'attached'});ok(true,name+': back goes to the job');
  ok(!req.some(u=>/script\.google/.test(u)),name+': nothing was sent to Google');
  await ctx.close()}));
await b.close();srv.close();if(bad.length){console.log('\nFAILED:\n'+bad.join('\n'));process.exit(1)}console.log('\nAll agreement preview checks passed');
