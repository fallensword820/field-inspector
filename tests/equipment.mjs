// More > Equipment: Radon and Mold tabs, take-the-equipment reminder, calibration and expiration warnings, supply counts.
// Run: node build-beta.mjs && node tests/equipment.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8801,SHOTS=process.env.SHOTS||'',bad=[];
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
  const tap=s=>touch?p.tap(s):p.click(s),js=s=>T(`(async()=>{${s}})()`),left=id=>T(`EQ.stock('${id}').left`),txt=s=>p.locator(s).innerText();
  await js(`for(const j of await DB.all('jobs'))if(j.id.startsWith('demo-mold-')){const now=new Date();if(j.id==='demo-mold-1'){j.date=today();j.start='00:01';j.dur=1438}await putO('jobs',j)}return go('sched')`);
  /* reminders on the Schedule */
  await p.waitForSelector('.eqtoday');await p.waitForTimeout(300);await shot('1-schedule');
  ok(/Air sampling pump #ZB-20417/.test(await txt('.eqtoday'))&&/Air cassettes \(24 left\)/.test(await txt('.eqtoday')),name+': a mold job today says to take the equipment and supplies');
  ok(/Calibration due in 20 days/.test(await txt('main'))&&/8 left, running low/.test(await txt('main')),name+': calibration due and low supply warnings');
  ok(await T(`CAL.body({date:today(),start:'09:00',dur:60,services:[{id:'demo-svc-mold',name:'Mold inspection',price:1}],client:{}}).description.includes('TAKE THE MOLD EQUIPMENT')`),name+': the Google Calendar event says it too');
  /* only the inspector on the job, not a cancelled job, not another service */
  ok(await js(`const j=await DB.get('jobs','demo-mold-1'),c=x=>EQ.banner([{...j,...x}]).then(h=>h.includes('eqtoday'));const a=[await c({}),await c({insp:'demo-ins-2'}),await c({status:'cancelled'}),await c({services:[{id:'svc-radon',name:'Radon test'}]}),await c({date:dDay(1)})];return a.join()`)==='true,false,false,false,false',name+': reminder only for the right inspector, day and service');
  /* log what was used */
  await tap('[data-eq="use"][data-id="demo-mold-2"]');await p.waitForSelector('.eqstep');for(let k=0;k<3;k++)await tap('.eqstep:has([data-s="cass"]) [data-d="1"]');await p.fill('.eqstep [data-s="swab"]','2');await shot('2-used');
  await tap('.dialog [data-ok]');await p.waitForTimeout(500);ok(await left('cass')===21&&await left('swab')===6,name+': used supplies come off the count');
  ok(await p.locator('[data-eq="use"][data-id="demo-mold-2"]').count()===0,name+': logged job is not asked again');
  await js(`const j=await DB.get('jobs','demo-mold-2');return EQ.logUse(j,{cass:5,swab:2})`);ok(await left('cass')===19,name+': changing a job corrects the count, not twice');
  await tap('[data-eq="got"]');await p.waitForTimeout(400);ok(await p.locator('.eqtoday').count()===0,name+': Got it hides the reminder');
  await tap('[data-eq="dis"]');await p.waitForTimeout(400);ok(!/Mold equipment and supplies/.test(await txt('main')),name+': Dismiss hides the warnings');
  await js(`return EQ.set('log','add-t',{s:'swab',k:'add',n:3,exp:dDay(5),c:Date.now()})`);ok((await T(`EQ.stock('swab').left+' '+EQ.stock('swab').expN+' '+(EQ.stock('swab').exp===dDay(5))`))==='9 3 true',name+': bought supplies add up, soonest expiration is watched');
  await T(`go('home')`);await p.waitForTimeout(400);ok(/Mold swabs: 9 left, running low · 3 expire in 5 days/.test(await txt('main')),name+': the warning comes back when something changes');
  /* job screen */
  await js(`S.job=JSON.parse(JSON.stringify(await DB.get('jobs','demo-mold-2')));S.jobNew=false;S.jobDirty=false;return go('job')`);await p.waitForSelector('[data-ck="mold"]');ok(/Used: 5 air cassettes, 2 mold swabs/.test(await txt('[data-ck="mold"]')),name+': the job shows what was used');
  await tap('[data-ck="mold"] [data-ckh]');await p.locator('[data-ck="mold"]').scrollIntoViewIfNeeded();await shot('3-job');
  /* settings */
  await T(`(()=>{S.job=null;S.stack=[];S.view='sched';return go('menu')})()`);await p.waitForSelector('[data-g="equip"]');await shot('4-more');await tap('[data-g="equip"]');await p.waitForSelector('#st-radon');await p.waitForTimeout(300);await shot('5-radon');
  ok(/Make the annual report/.test(await txt('#st-radon'))&&await p.locator('#st-mold').count()===0,name+': Radon tab has the monitors and annual report');
  await tap('[data-a="mg-tab"][data-v="mold"]');await p.waitForSelector('#st-mold');await p.waitForTimeout(300);await shot('6-mold');if(SHOTS)await p.screenshot({path:`${SHOTS}/7-mold-full-${name}.png`,fullPage:true});
  ok(await p.locator('#st-radon').count()===0,name+': Mold tab on its own');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+': nothing runs off the side');
  /* add equipment, dates by keyboard */
  await tap('[data-eq="add"]');await p.waitForSelector('[data-eqg$=":cal"]');await p.fill('[data-eqg$=":type"]','Pump calibrator');
  if(!touch){await p.click('[data-eqg$=":cal"]',{position:{x:14,y:20}});await p.keyboard.type('03152026',{delay:40})}else await p.fill('[data-eqg$=":cal"]','2026-03-15');await p.waitForTimeout(500);
  ok(await p.inputValue('[data-eqg$=":cal"]')==='2026-03-15'&&await p.inputValue('[data-eqg$=":due"]')==='2027-03-15',name+': calibration date fills in the due date a year later');
  await p.fill('[data-eqg$=":exp"]',await T('dDay(-1)'));await p.waitForTimeout(500);ok(/Expired/.test(await txt('#st-mold')),name+': an expired item is marked');await shot('8-edit');
  await tap('#st-mold [data-eq="ed"][data-id=""]');await p.waitForTimeout(300);
  await tap('[data-eq="count"][data-id="cass"]');await p.fill('#eqn','40');await tap('.dialog [data-ok]');await p.waitForTimeout(400);await js(`const j=await DB.get('jobs','demo-mold-2');return EQ.logUse(j,{cass:1,swab:1})`);ok(await left('cass')===40,name+': a new count starts over');
  await tap('[data-eq="svc"][data-id="svc-sewer"]');await p.waitForTimeout(300);ok(await T(`EQ.svcOn({id:'svc-sewer',name:'Sewer scope'})&&EQ.svcOn({name:'Mold test'})&&!EQ.svcOn({id:'svc-home',name:'Home inspection'})`),name+': services can be picked by hand');
  /* two devices: both logs are kept */
  ok(await T(`(()=>{const a={mold:{log:{x:{n:1,at:5},y:{n:2,at:9}}}},b={mold:{log:{y:{n:3,at:7},z:{n:4,at:8}}}};const m=EQ.join(a,b);return m+JSON.stringify(b.mold.log)})()`)==='true{"y":{"n":2,"at":9},"z":{"n":4,"at":8},"x":{"n":1,"at":5}}',name+': supplies logged on two devices are combined');
  /* find a setting, old links */
  await T(`go('menu')`);await p.waitForSelector('#mgq');await p.fill('#mgq','radon');await p.waitForSelector('[data-a="mg-find"]');await tap('[data-a="mg-find"][data-k="radon"]');await p.waitForSelector('#st-radon');ok(true,name+': Find a setting opens the Radon tab');
  await p.reload();await p.waitForFunction(()=>!!window.__T);await p.waitForTimeout(1500);ok(await left('cass')===40,name+': the count is still there after reopening');
  await ctx.close()}));
await b.close();srv.close();if(bad.length){console.log('\nFAILED:\n'+bad.join('\n'));process.exit(1)}console.log('\nAll equipment checks passed');
