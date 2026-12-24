// What needs the delete PIN: booked inspections, templates and inspections do; sections and radon pickups don't.
// Run: node build-beta.mjs && node tests/delete-pin.mjs   (SHOTS=<folder> also saves screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8894,SHOTS=process.env.SHOTS||'',bad=[];
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.css':'text/css','.wasm':'application/wasm'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)bad.push(t)};
const b=await chromium.launch();
await Promise.all([['phone',{width:412,height:860},true],['tablet',{width:912,height:1368},true],['pc',{width:1540,height:950},false]].map(async([name,vp,touch])=>{
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:SHOTS?2:1,timezoneId:'America/Indiana/Indianapolis',...(touch?{hasTouch:true,isMobile:true}:{})});
  await ctx.addInitScript(h=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1')},PIN);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>r.abort());
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>bad.push(name+' page error: '+e.message));
  await p.goto(`http://localhost:${PORT}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});
  const T=s=>p.evaluate(s=>window.__T(s),s),shot=async n=>{if(SHOTS){await p.waitForTimeout(400);await p.screenshot({path:`${SHOTS}/${n}-${name}.png`})}};
  for(let k=0;k<120;k++){if(await T(`(async()=>!!document.querySelector('#calbody')&&!!(await DB.get('inspections','demo-insp-2')))()`))break;await p.waitForTimeout(250)}
  await p.waitForTimeout(1500);
  const tap=async l=>{if(typeof l==='string')l=p.locator(l).first();await l.scrollIntoViewIfNeeded();await(touch?l.tap():l.click());await p.waitForTimeout(350)};
  const pin=p.locator('.overlay input[type="password"]'),yes=()=>tap(p.locator('.overlay [data-x="1"]')),asked=()=>pin.isVisible(),enter=async v=>{await pin.fill(v);await tap(p.locator('.overlay form .btn.primary'))},cancel=()=>tap(p.locator('.overlay form [data-x]'));
  const has=(s,id)=>T(`(async()=>!!(await DB.get('${s}','${id}')))()`),st=id=>T(`(async()=>((await DB.get('jobs','${id}'))||{}).status)()`),secs=()=>T('S.insp.sections.map(s=>s.name).join("|")');
  await T(`(async()=>{REP.delPin=await delHash('2468');await saveRepNow();const J=(id,o)=>putO('jobs',{...newJob(dDay(1)),id,insp:'demo-ins-1',start:'09:00',dur:180,address:'12 Elm St',client:{name:'Pat Example'},...o});
    await J('d1',{});await J('d2',{invNo:'9001',start:'13:00'});await J('d3',{date:dDay(2)});await putO('jobs',{...newJob(dDay(3)),id:'pk',kind:'pickup',parentId:'d3',insp:'demo-ins-1',start:'09:00',dur:20,address:'12 Elm St'});
    const t=(await DB.all('templates'))[0];await DB.put('templates',{...JSON.parse(JSON.stringify(t)),id:'tdel',name:'Old template'})})()`);
  const job=async id=>{await T(`(async()=>{S.stack=[];S.view='sched';S.job=JSON.parse(JSON.stringify(await DB.get('jobs','${id}')));S.jobNew=false;S.jobDirty=false;return go('job')})()`);await p.waitForSelector('[data-a="o-jdel"]');await p.waitForTimeout(400)};
  /* report editor: a section goes without the PIN, and Undo brings it back */
  await T(`(async()=>{S.stack=[];S.view='home';S.insp=await DB.get('inspections','demo-insp-2');S.secEdit=false;return go('insp')})()`);await p.waitForSelector('[data-a="secdel"]');
  const was=await secs();await tap('[data-a="secdel"][data-ix="1"]');await shot('1-section-question');await yes();
  ok(!(await asked())&&await secs()!==was,name+': section deleted from the list without a PIN');ok(await p.evaluate(()=>{const b=document.querySelector('.undobar button'),r=b.getBoundingClientRect();return document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)===b&&document.querySelectorAll('.toast').length===1}),name+': nothing covers the Undo button');await shot('2-section-deleted');
  await tap('.undobar button');ok(await secs()===was,name+': Undo brings it back');
  await T(`(async()=>{S.sec=1;return go('sec')})()`);await tap('[data-a="secmenu"]');await tap('.overlay [data-del]');await yes();
  ok(!(await asked())&&await secs()!==was,name+': section removed from inside it without a PIN');
  ok(await p.locator('.undobar button').isVisible(),name+': with an Undo button');await tap('.undobar button');ok(await secs()===was,name+': that Undo works too');
  /* Schedule: a booked inspection */
  await job('d1');await tap('[data-a="o-jdel"]');await yes();ok(await asked()&&await has('jobs','d1'),name+': deleting a booked inspection asks for the PIN');await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await shot('3-job-pin');
  await cancel();ok(await has('jobs','d1'),name+': Cancel keeps it');
  await tap('[data-a="o-jdel"]');await yes();for(let k=0;k<3;k++)await enter('1111');ok(!(await asked())&&await has('jobs','d1'),name+': three wrong PINs keep it');
  await tap('[data-a="o-jdel"]');await yes();await enter('2468');await p.waitForTimeout(400);ok(!(await has('jobs','d1')),name+': the right PIN deletes it');
  await job('d2');await tap('[data-a="o-jdel"]');await yes();ok(await asked()&&await st('d2')!=='cancelled',name+': a job with an invoice asks too');await enter('2468');await p.waitForTimeout(400);ok(await st('d2')==='cancelled',name+': and is voided');
  await job('pk');await tap('[data-a="o-jdel"]');await yes();await p.waitForTimeout(400);ok(!(await asked())&&!(await has('jobs','pk')),name+': a radon pickup needs no PIN');
  /* the inspection itself still asks */
  await T(`(async()=>{S.stack=[];S.view='home';S.insp=await DB.get('inspections','demo-insp-2');return go('insp')})()`);await T(`document.querySelector('[data-a="delinsp"]')?0:$app.insertAdjacentHTML('beforeend','<button data-a="delinsp">x</button>')`);
  await p.evaluate(()=>document.querySelector('[data-a="delinsp"]').click());await p.waitForTimeout(300);await yes();ok(await asked(),name+': deleting an inspection still asks');await cancel();ok(await has('inspections','demo-insp-2'),name+': and Cancel keeps it');
  /* template */
  await T(`(async()=>{S.stack=[];S.view='templates';S.tpl=await DB.get('templates','tdel');return go('tpl')})()`);await p.waitForSelector('[data-a="tpldel"]');
  await tap('[data-a="tpldel"]');await yes();ok(await asked()&&await has('templates','tdel'),name+': deleting a template asks for the PIN');await shot('4-template-pin');
  await enter('1111');ok(await asked()&&await has('templates','tdel'),name+': a wrong PIN asks again');await enter('2468');await p.waitForTimeout(400);ok(!(await has('templates','tdel')),name+': the right PIN deletes it');
  await ctx.close()}));
await b.close();srv.close();if(bad.length){console.log('\nFAILED:\n'+bad.join('\n'));process.exit(1)}console.log('\nall good');
