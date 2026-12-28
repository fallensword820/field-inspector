// Several agreements: which inspection gets which, on the Agreements screen, on jobs, when signing and in the emailed text.
// Run: node build-beta.mjs && node tests/agreements.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8821,SHOTS=process.env.SHOTS||'',bad=[];
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.css':'text/css','.wasm':'application/wasm'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)bad.push(t)};
const b=await chromium.launch();
await Promise.all([['phone',{width:412,height:860},true],['pc',{width:1360,height:900},false]].map(async([name,vp,touch])=>{
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:SHOTS?2:1,timezoneId:'America/Indiana/Indianapolis',...(touch?{hasTouch:true,isMobile:true}:{})});
  await ctx.addInitScript(h=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1')},PIN);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>r.abort());
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>bad.push(name+' page error: '+e.message));
  await p.goto(`http://localhost:${PORT}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});
  const T=s=>p.evaluate(s=>window.__T(s),s),shot=async n=>{if(SHOTS){await p.waitForTimeout(400);await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.screenshot({path:`${SHOTS}/${n}-${name}.png`})}};
  for(let k=0;k<120;k++){if(await T(`(async()=>!!document.querySelector('#calbody')&&!!(await DB.get('inspections','demo-insp-2')))()`))break;/* #calbody: the app has drawn its opening screen, and won't draw it over the test's */await p.waitForTimeout(250)}
  const ids=s=>T(`(()=>agIdsForSvc('${s}').join())()`),names=x=>T(`(()=>agIdsForJob({services:${JSON.stringify(x.map(id=>({id})))}}).join())()`);
  const chip=(svc,id)=>p.locator(`[data-svc="${svc}"] [data-id="${id}"]`),tapc=async(s,i)=>{await chip(s,i).click();await p.waitForTimeout(250)};
  const H=await T(`(()=>OFF.services[0].id)()`);
  await T(`(async()=>{REP.agName='Home inspection agreement';REP.agreements=[{id:'demo-agr-septic',name:'Septic inspection agreement',svcs:['demo-svc-septic'],text:'SEPTIC {client}: this agreement is for a septic system inspection at {address} on {date}. The fee is {fee}.\\n\\nThe inspection covers the tank, baffles and distribution box that can be reached.'}];delete REP.agStd;await saveRepNow();S.mg='reports';return go(mgWide()?'menu':'mgrp')})()`);
  await p.waitForSelector('[data-a="agrset"]');ok((await p.textContent('body')).includes('Reports, Templates, & Agreements'),name+': the group has its new name');await shot('1-group');
  ok(await ids('demo-svc-septic')==='demo-agr-septic'&&await ids(H)==='std',name+': choices made before this change still hold');
  await p.click('[data-a="agrset"]');await p.waitForSelector('#st-agmap');
  /* add one, name it, tie it */
  await p.click('[data-a="agxadd"]');await p.waitForTimeout(500);const nid=await T(`(()=>REP.agreements[1].id)()`);
  await p.fill('#agn_'+nid,'Mold testing agreement');await p.fill('#agt_'+nid,'MOLD for {client} at {address}, {fee}');
  ok((await chip('demo-svc-mold',nid).textContent()).includes('Mold testing agreement'),name+': the new name shows on the buttons right away');
  await tapc('demo-svc-mold',nid);ok(await ids('demo-svc-mold')==='std,'+nid,name+': an inspection can have two agreements');
  await tapc('demo-svc-mold','std');ok(await ids('demo-svc-mold')===nid,name+': the standard one can be turned off');
  await tapc('demo-svc-mold',nid);ok(await ids('demo-svc-mold')===nid,name+': the last agreement stays on');
  await tapc('demo-svc-septic',nid);ok(await ids('demo-svc-septic')==='demo-agr-septic,'+nid&&await ids('demo-svc-mold')===nid,name+': one agreement can be on several inspections');
  await tapc('demo-svc-septic',nid);
  ok(await names([H,'demo-svc-septic','demo-svc-mold'])==='std,demo-agr-septic,'+nid,name+': a job gets the agreements of all its services, each once');
  ok(await names(['demo-svc-mold'])===nid&&await names([])==='std',name+': a job with one service gets only its own');
  await p.locator('.agdoc[open]>summary').click();await tapc('demo-svc-mold','std');await p.evaluate(()=>{const e=document.getElementById('st-agmap');scrollTo(0,innerWidth<600?e.querySelector('[data-svc="demo-svc-septic"]').offsetTop-420:0)});await shot('2-agreements');await tapc('demo-svc-mold','std');
  await p.locator('.agdoc>summary').first().scrollIntoViewIfNeeded();await p.locator('.agdoc>summary').nth(1).click();await p.waitForTimeout(200);await p.evaluate(()=>document.getElementById('st-agree').scrollIntoView());await p.evaluate(()=>scrollBy(0,-90));await shot('3-edit');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+': nothing runs off the side');
  await p.waitForTimeout(600);ok((await T(`(async()=>JSON.stringify((await DB.get('settings','report')).agreements))()`)).includes('MOLD for'),name+': saved');
  /* the job, the emailed text and signing on the device */
  await T(`(async()=>{const j=(await DB.all('jobs')).find(x=>isJob(x)&&!x.hold&&x.status!=='cancelled'&&x.id!=='tp-1'&&x.date>=today()&&!x.inspectionId);window.__id=j.id;
    Object.assign(j,{agree:null,esign:null,agreeDoc:null,agreeIds:null,client:{...j.client,name:'Pat Example',email:'a@example.com'},services:[{id:'${H}',name:'Home inspection',price:400},{id:'demo-svc-septic',name:'Septic inspection',price:350},{id:'demo-svc-mold',name:'Mold inspection',price:275}]});
    const o=await DB.get('inspections','demo-insp-2');await DB.put('inspections',{...o,id:'ag-test',jobId:j.id,info:{...o.info,client:'Pat Example',address:j.address},agreement:{}});j.inspectionId='ag-test';await putO('jobs',j);
    const c=ESIGN.call;ESIGN.call=async d=>{window.__sent=d;return {}};try{await ESIGN.send(j)}finally{ESIGN.call=c}
    S.stack=[];S.job=JSON.parse(JSON.stringify(await DB.get('jobs',j.id)));S.jobNew=false;S.jobDirty=false;return go('job')})()`);
  const tx=await p.evaluate(()=>window.__sent.text);ok(/Agreement 1 of 3: Home inspection agreement[\s\S]*Agreement 2 of 3: Septic inspection agreement\n\nSEPTIC Pat Example[\s\S]*Agreement 3 of 3: Mold testing agreement\n\nMOLD for Pat Example/.test(tx),name+': the emailed text has all three, each with its name');
  await p.waitForSelector('[data-a="o-signnow"]',{state:'attached'});await p.waitForTimeout(400);
  if(!await p.locator('[data-a="o-jag"]').first().isVisible())await p.locator('[data-ck="agree"] [data-ckh], [data-ckh="agree"]').first().click();
  await p.waitForTimeout(300);ok(await p.locator('[data-ck="agree"] .agone').count()===3,name+': the job shows all three turned on');await p.locator('[data-a="o-jag"]').first().scrollIntoViewIfNeeded();await p.evaluate(()=>document.querySelector('[data-ck="agree"]').scrollIntoView({block:'center'}));await shot('4-job');
  await p.evaluate(()=>document.querySelector('[data-a="o-signnow"]').click());await p.waitForSelector('#agsig');await p.waitForTimeout(300);
  ok(await p.locator('.agone').count()===3&&(await p.textContent('#agtext')).includes('Agreement 3 of 3: Mold'),name+': the signing screen shows all three');await shot('5-sign');
  {const c=p.locator('#agsig');await c.scrollIntoViewIfNeeded();const r=await c.boundingBox();await p.mouse.move(r.x+30,r.y+30);await p.mouse.down();await p.mouse.move(r.x+140,r.y+60,{steps:5});await p.mouse.up()}
  await p.check('#ag_ok');await p.click('[data-a="agsign"]');await p.waitForSelector('[data-a="agreset"]');
  const g=await T(`(async()=>(await DB.get('inspections','ag-test')).agreement.text)()`);ok(g.includes('SEPTIC Pat Example')&&g.includes('MOLD for Pat Example'),name+': one signature covers all three');
  /* one agreement only: no "1 of 1" line */
  ok(!(await T(`(()=>agText(['std']))()`)).includes('Agreement 1 of'),name+': a single agreement is unchanged');
  /* no job: by the template's service */
  ok(await T(`(async()=>{const s=OFF.services.find(x=>x.id==='demo-svc-septic'),t=await DB.get('templates',s.tpl);if(!t)return 'demo-agr-septic';return (await agIdsForInsp({templateName:t.name})).join()})()`)==='demo-agr-septic',name+': an inspection with no job goes by its template');
  /* delete */
  await T(`(()=>{S.stack=[];return go('agrset')})()`);await p.waitForSelector('#st-agmap');const d=p.locator('.agdoc[data-det="ag_'+nid+'"]');if(!await d.evaluate(e=>e.open))await d.locator('summary').click();
  await d.locator('[data-a="agxdel"]').click();await p.locator('.overlay button',{hasText:'Delete'}).click();await p.waitForTimeout(400);ok(await ids('demo-svc-mold')==='std',name+': deleting one puts its inspections back on the standard agreement');
  ok((await T(`(async()=>(await DB.get('inspections','ag-test')).agreement.text)()`))===g,name+': a signed agreement keeps its wording');
  await ctx.close()}));
await b.close();srv.close();if(bad.length){console.log('\nFAILED:\n'+bad.join('\n'));process.exit(1)}console.log('\nAll agreements checks passed');
