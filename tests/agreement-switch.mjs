// The + on a booking's Agreement card (and on the signing screen) switches agreements; what happens when it was already emailed or signed.
// Run: node build-beta.mjs && node tests/agreement-switch.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8825,SHOTS=process.env.SHOTS||'',bad=[];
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
  await T(`(async()=>{REP.agName='Home inspection agreement';REP.agreements=[{id:'ag-s',name:'Septic inspection agreement',svcs:[],text:'SEPTIC {client}'},{id:'ag-p',name:'Pre-listing agreement',svcs:[],text:'PRELIST {client}'}];REP.agStd=[];OFF.signUrl='https://script.google.com/macros/s/x/exec';OFF.signSecret='x'.repeat(30);await saveRepNow();
    window.__sent=[];ESIGN.call=async d=>{window.__sent.push(d);return {url:'u',status:{}}};
    const j=(await DB.all('jobs')).find(x=>isJob(x)&&!x.hold&&x.status!=='cancelled'&&x.id!=='tp-1'&&x.date>=today()&&!x.inspectionId);window.__id=j.id;
    Object.assign(j,{agree:null,esign:null,esignX:[],agreeDoc:null,agreeIds:null,clients2:[],client:{...j.client,name:'Pat Example',email:'a@example.com'},services:[{id:OFF.services[0].id,name:'Home inspection',price:400}]});await putO('jobs',j)})()`);
  const card=p.locator('[data-ck="agree"]'),J=()=>T(`(async()=>JSON.parse(JSON.stringify(await DB.get('jobs',window.__id))))()`),names=async()=>(await p.locator('.agone').allTextContents()).map(x=>x.replace(/^\S+\s/,'')).join('|');
  const open=async()=>{await T(`(async()=>{S.stack=[];S.job=JSON.parse(JSON.stringify(await DB.get('jobs',window.__id)));S.jobNew=false;S.jobDirty=false;S.accNote=false;return go('job')})()`);await p.waitForTimeout(400);if(!await card.locator('.pill').first().isVisible())await card.locator('[data-ckh]').first().click();await p.waitForTimeout(200)};
  const see=()=>p.evaluate(()=>document.querySelector('[data-ck="agree"]').scrollIntoView({block:'center'}));
  const pick=async(off,on)=>{for(const x of off)await p.locator(`.agpk input[value="${x}"]`).uncheck();for(const x of on)await p.locator(`.agpk input[value="${x}"]`).check()};
  const use=async()=>{await p.locator('.overlay .btn.primary').click();await p.waitForTimeout(400)};
  await open();ok(await names()==='Home inspection agreement',name+': the card shows the agreement in use');await see();await shot('1-card');
  await card.locator('[data-a="o-jag"]').click();await p.waitForSelector('.agpk');ok(await p.locator('.agpk').count()===3,name+': + lists every agreement');
  await pick(['std'],[]);ok(await p.locator('.overlay .btn.primary').isDisabled(),name+': at least one is needed');await pick([],['ag-p']);await shot('2-pick');
  await p.locator('.overlay [data-x]').click();ok(await names()==='Home inspection agreement',name+': Cancel changes nothing');
  await card.locator('[data-a="o-jag"]').click();await pick(['std'],['ag-p']);await use();ok(await names()==='Pre-listing agreement',name+': switched');
  await T(`(async()=>{await saveJob()})()`);await open();ok(await names()==='Pre-listing agreement'&&(await J()).agreeIds.join()==='ag-p',name+': saved');
  await card.locator('[data-a="o-jagauto"]').click();await p.waitForTimeout(300);ok(await names()==='Home inspection agreement',name+': back to the one for the service');
  /* emailed, then switched */
  await T(`(async()=>{await saveJob();const j=await DB.get('jobs',window.__id);j.clients2=[{name:'Lee Example',email:'b@example.com'}];await ESIGN.send(j);await ESIGN.sendX(j,j.clients2[0]);await putO('jobs',j)})()`);await open();
  ok(await p.locator('.agold').count()===0,name+': no warning when the emailed one matches');
  await card.locator('[data-a="o-jag"]').click();await pick([],['ag-s']);await use();ok(await names()==='Home inspection agreement|Septic inspection agreement',name+': one can be added');
  ok((await p.locator('.agold').textContent()).includes('Home inspection agreement')&&(await card.textContent()).includes('Still has the old agreement')&&(await p.locator('[data-a="o-esend"]').textContent())==='Email the new agreement',name+': says the emailed link has the old one');await see();await shot('3-emailed');
  const tok=(await J()).esign.token;await p.click('[data-a="o-esend"]');await p.locator('.overlay button',{hasText:'Send'}).click();await p.waitForFunction(()=>!document.querySelector('.agold'));
  const last=await p.evaluate(()=>window.__sent.filter(x=>x.action==='send').pop());ok(last.token===tok&&/Agreement 2 of 2: Septic/.test(last.text),name+': emailing again puts the new one on the same link');
  /* links sent before this change have no record of their agreements */
  await T(`(async()=>{const j=await DB.get('jobs',window.__id);delete j.esign.ids;await putO('jobs',j)})()`);await open();await card.locator('[data-a="o-jag"]').click();await pick(['ag-s'],[]);await use();ok(await p.locator('.agold').count()===1,name+': warns for links emailed earlier too');
  /* the signing screen, and which pick wins */
  await T(`(async()=>{await saveJob();const j=await DB.get('jobs',window.__id),o=await DB.get('inspections','demo-insp-2');await DB.put('inspections',{...o,id:'ag-sw',jobId:j.id,agreement:{}});j.inspectionId='ag-sw';await putO('jobs',j)})()`);await open();
  await p.evaluate(()=>document.querySelector('[data-a="o-signnow"]').click());await p.waitForSelector('#agsig');await p.locator('.fln [data-flk]').nth(0).fill('Pat Q');await p.locator('.fln [data-flk]').nth(1).fill('Example');await p.click('[data-a="agpick"]');await pick(['std'],['ag-s']);await use();
  ok(await names()==='Septic inspection agreement'&&(await p.textContent('#agtext')).includes('SEPTIC'),name+': + on the signing screen');ok(await p.inputValue('#ag_name')==='Pat Q Example',name+': the typed name stays');
  await open();await card.locator('[data-a="o-jag"]').click();await pick(['std'],['ag-p']);await use();await T(`(async()=>{await saveJob()})()`);ok(await T(`(async()=>(await agIdsForInsp(await DB.get('inspections','ag-sw'))).join())()`)==='ag-p',name+': a later pick on the booking wins');
  /* signed: locked */
  await T(`(async()=>{const j=await DB.get('jobs',window.__id);j.agree={name:'Pat Example',at:Date.now()};await putO('jobs',j)})()`);await open();ok(await p.locator('[data-a="o-jag"]').count()===0&&(await card.textContent()).includes("can't be switched"),name+': a signed agreement is locked, and says how to change it');await see();await shot('4-signed');
  /* only one agreement so far: + leads to adding another */
  await T(`(async()=>{REP.agreements=[];const j=await DB.get('jobs',window.__id);j.agree=null;j.agreeIds=null;await putO('jobs',j)})()`);await open();await card.locator('[data-a="o-jag"]').click();ok(await p.locator('.agpk').count()===1,name+': works with a single agreement');await p.locator('.overlay [data-n]').click();await p.waitForSelector('#st-agmap');ok(true,name+': + leads to adding one');
  await ctx.close()}));
await b.close();srv.close();if(bad.length){console.log('\nFAILED:\n'+bad.join('\n'));process.exit(1)}console.log('\nAll agreement switch checks passed');
