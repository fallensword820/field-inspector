// Tapping an open time on the Schedule: straight to a new inspection, with Visit, Hold, Work and Time off at the top.
// Run: node build-beta.mjs && node tests/slot-tap.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8812,SHOTS=process.env.SHOTS||'',bad=[];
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
  const D=['2027-03-02','2027-03-03','2027-03-04'];
  /* Tue: one inspector off all day; Wed: the other off 9-12 and a job at 1 PM; Thu: open */
  await T(`(async()=>{for(const j of await DB.all('jobs'))if(!String(j.id).startsWith('_'))await DB.del('jobs',j.id);
    const off=(id,insp,date,x)=>putO('jobs',{id,kind:'off',insp,date,endDate:'',allDay:true,start:'08:00',dur:240,note:'',status:'booked',createdAt:1,...x});
    await off('o1','demo-ins-1','${D[0]}',{note:'Vacation'});await off('o2','demo-ins-2','${D[1]}',{allDay:false,start:'09:00',dur:180});
    const j=newJob('${D[1]}');Object.assign(j,{id:'j1',insp:'demo-ins-1',start:'13:00',address:'34 Oak St',city:'Lebanon, IN'});await putO('jobs',j)})()`);
  if(process.env.HC)await p.evaluate(()=>{document.documentElement.dataset.theme='light';document.documentElement.dataset.hc='1'});
  const show=async(mode='3day')=>{await T(`S.stack=[];S.view='home';S.jobDirty=false;S.cal={mode:'${mode}',day:'${mode==='week'?'2027-02-28':D[0]}',who:'',cx:true};go('sched')`);await p.waitForSelector('.tcol');await p.waitForTimeout(450)};
  const tap=sel=>touch?p.tap(sel):p.click(sel);
  /* a real tap at an hour of a day; fx = how far across the column */
  const hour=async(day,h,fx=.5)=>{const at=()=>p.evaluate(([day,h,fx])=>{const c=[...document.querySelectorAll('.tcol')].find(x=>x.dataset.d===day),y=()=>c.getBoundingClientRect().top+(h-c.dataset.h0+.25)*c.dataset.px;if(y()>innerHeight-120||y()<160)scrollBy(0,y()-innerHeight/2);const r=c.getBoundingClientRect();return {x:r.left+r.width*fx,y:y()}},[day,h,fx]);const q=await at();await(touch?p.touchscreen.tap(q.x,q.y):p.mouse.click(q.x,q.y));await p.waitForTimeout(500)};
  const st=()=>T(`S.view+' '+(S.job||{}).date+' '+(S.job||{}).start`),count=()=>T(`(async()=>(await DB.all('jobs')).length)()`);
  const n0=await count();
  await show();if(SHOTS){await p.locator('#calhead').evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-(innerWidth<600?130:110)));await shot('1-schedule')}await hour(D[2],10);ok(await st()===`job ${D[2]} 10:00`&&!await p.locator('.overlay').count(),name+': an open time goes straight to a new inspection');
  ok(await p.inputValue('#jdate')===D[2]&&await p.inputValue('[data-j="start"]')==='10:00'&&await p.locator('.slotbar .on').innerText()==='Inspection',name+': day and time are filled in');await shot('2-inspection');
  ok(await p.evaluate(()=>{const r=[...document.querySelectorAll('.slotbar button')].map(x=>x.getBoundingClientRect());return r.length===5&&r.every(x=>x.top===r[0].top&&x.height>=44&&x.left>=0&&x.right<=innerWidth)}),name+': the five choices fit on one line');
  if(touch){await p.setViewportSize({width:360,height:740});const s=await p.addStyleTag({content:'.slotbar button{font-family:"DejaVu Sans",Verdana,sans-serif!important}'});ok(await p.evaluate(()=>[...document.querySelectorAll('.slotbar button')].every(x=>{const q=x.getBoundingClientRect();return q.right<=innerWidth&&x.scrollWidth<=x.clientWidth+1})),name+': they fit a small phone with a wider font');await s.evaluate(x=>x.remove());await p.setViewportSize(vp)}
  await tap('.stickybar [data-a="back"]');await p.waitForTimeout(400);ok(await T('S.view')==='sched'&&await count()===n0&&!await p.locator('.overlay').count(),name+': Close leaves nothing behind');
  /* on a time off: the block books, the name opens the time off */
  await show();await hour(D[0],14);ok(await st()===`job ${D[0]} 14:00`&&!await p.locator('#of_d').count(),name+': tapping an all-day time off books that time');
  await show('week');await hour(D[0],14);ok(await st()===`job ${D[0]} 14:00`,name+': same in Week');
  await show();await hour(D[1],11,touch?.2:.2);ok(await st()===`job ${D[1]} 11:00`,name+': same on a part-day time off');
  for(const [m,id] of [['3day','o1'],['week','o1'],['3day','o2']]){await show(m);const l=p.locator(`.toff[data-id="${id}"] span`);await l.scrollIntoViewIfNeeded();await(touch?l.tap():l.click());await p.waitForTimeout(400);ok(await p.locator('#of_d').count()===1&&await T('S.view')==='sched',name+`: the name opens the time off (${m} ${id})`);await tap('.overlay [data-x]')}
  await show();await p.locator('.toff[data-id="o1"]').focus();await p.keyboard.press('Enter');await p.waitForTimeout(400);ok(await p.locator('#of_d').count()===1,name+': the keyboard still opens the time off');await tap('.overlay [data-x]');
  await show();await hour(D[1],14);ok(await T(`S.view+S.job.id`)==='jobj1'&&!await p.locator('.slotbar').count(),name+': a job still opens, without the choices');
  /* visit and back, keeping what was typed */
  /* half hours */
  await show();await hour(D[2],9.5);ok(await st()===`job ${D[2]} 09:30`&&await p.inputValue('[data-j="start"]')==='09:30',name+': the lower half of an hour starts at the half hour');await shot('7-half');
  /* the free inspector: Alex (this device) is off Tuesday and busy Wednesday 1-4 PM, Sam is off Wednesday 9-12 */
  await T(`localSet('myinsp','demo-ins-1')`);const who=()=>T(`S.job.insp+'|'+(((document.getElementById('slotwhy')||{}).textContent)||'')`);
  await show();await hour(D[2],10);ok(await who()==='demo-ins-1|',name+': free, so this device\'s inspector is picked, no note');
  await show();await hour(D[0],14);let w=await who();ok(/^demo-ins-2\|Sam Rivera is picked\. Alex Carter is off all day \(Vacation\)\.$/.test(w),name+': off, so the free inspector is picked and it says why '+w);await shot('8-free');
  ok(await p.locator('#jclash .banner').count()===1&&/Sam/.test(await p.locator('.ichip.on').innerText()),name+': no busy warning for the free one');
  await p.fill('[data-j="start"]','15:00');await p.waitForTimeout(400);ok(await p.locator('#slotwhy').count()===0,name+': the note goes when the time changes');await T('S.jobDirty=false');
  await show();await hour(D[1],14.25,.98);w=await who();if(await T('S.job.id')==='j1'){await show();await hour(D[1],12.5);w=await who()}ok(/^demo-ins-2\|Sam Rivera is picked\. Alex Carter already has 1:00/.test(w),name+': busy, so the free inspector is picked '+w);
  await show();await T(`(async()=>{await putO('jobs',{id:'o9',kind:'off',insp:'demo-ins-2',date:'${D[0]}',endDate:'',allDay:true,start:'08:00',dur:240,note:'',status:'booked',createdAt:1});await rerender()})()`);await p.waitForTimeout(300);
  await hour(D[0],14);ok(await who()==='demo-ins-1|'&&/off all day/.test(await p.locator('#jclash').innerText()),name+': nobody free keeps this device\'s inspector, with the warning');await T(`DB.del('jobs','o9',true)`);
  /* no inspector set on this device: only picks when one person is left */
  await T(`localSet('myinsp','');localSet('mestaff',OFF.staff[0].id)`);await show();await hour(D[2],10);ok(await who()==='|',name+': no inspector on this device and both free picks nobody');
  await show();await hour(D[0],14);ok(/^demo-ins-2\|/.test(await who()),name+': only one free picks that one');await T(`localSet('myinsp','demo-ins-1');localSet('mestaff','')`);
  /* the name picked at the top of the Schedule wins, also for Work and Time off */
  const only=async id=>{await show();await T(`S.cal.who='${id}';rerender()`);await p.waitForTimeout(300)};
  await only('demo-ins-2');await shot('9-follow-schedule');await hour(D[2],10);ok(await who()==='demo-ins-2|',name+': showing only Sam books for Sam');await shot('9-follow');
  await tap('.slotbar [data-v="off"]');await p.waitForSelector('#of_d');ok(/Sam/.test(await p.locator('.overlay .ichip.on').innerText()),name+': Time off is for Sam too');await tap('.overlay [data-x]');
  await tap('.slotbar [data-v="work"]');await p.waitForSelector('#wk_w');ok(await p.locator('.overlay [data-ins].on').count()===1&&/Sam/.test(await p.locator('.overlay [data-ins].on').innerText()),name+': Work is for Sam too');await tap('.overlay [data-x]');
  await only('demo-ins-1');await hour(D[0],14);ok(await who()==='demo-ins-1|'&&/off all day/.test(await p.locator('#jclash').innerText()),name+': a picked name who is off stays picked, with the warning');
  await show();await hour(D[2],10);await p.fill('[data-j="address"]','12 Elm St');const sv=await T('JSON.stringify([S.job.services,S.job.dur])');
  await tap('.slotbar [data-v="visit"]');await p.waitForTimeout(300);ok(await T('S.job.visit&&S.job.dur===60&&!S.job.services.length&&S.job.address')==='12 Elm St',name+': Visit is one hour, no services, typing kept');await shot('3-visit');
  await tap('.slotbar [data-v="insp"]');await p.waitForTimeout(300);ok(await T('JSON.stringify([S.job.services,S.job.dur])')===sv&&!await T('!!S.job.visit'),name+': back to Inspection brings services and length back');
  /* hold */
  await tap('.slotbar [data-v="hold"]');await p.waitForTimeout(300);await shot('4-hold');await T(`S.job.insp='demo-ins-2'`);await tap('.stickybar .primary');await p.waitForTimeout(900);
  ok(await T(`(async()=>{const j=(await DB.all('jobs')).find(x=>x.address==='12 Elm St');return S.view+' '+j.hold+' '+j.date+' '+j.start+' '+!!j.visit})()`)===`sched true ${D[2]} 10:00 false`,name+': Hold this time saves a hold');
  /* a hold opened later has the usual buttons */
  await hour(D[2],11);ok(await p.locator('.slotbar').count()===0&&await p.locator('[data-a="o-jsave"]').innerText()==='Confirm booking',name+': a saved hold opens as before');
  /* work */
  await show();await hour(D[2],15);await tap('.slotbar [data-v="work"]');await p.waitForSelector('#wk_w');await p.waitForTimeout(300);ok(await p.inputValue('#wk_d')===D[2]&&await p.inputValue('#wk_s')==='15:00',name+': Work has the same day and time');await shot('5-work');
  await tap('.overlay [data-x]');await p.waitForTimeout(300);ok(await T('S.view')==='job',name+': Cancel goes back to the booking');
  await tap('.slotbar [data-v="work"]');await p.waitForSelector('#wk_w');await p.fill('#wk_w','Supply store');if(!await p.locator('.wkwho .on, .overlay [data-ins].on').count())await tap('.overlay [data-ins="demo-ins-2"]');await p.click('.overlay button.primary');await p.waitForTimeout(900);
  ok(await T(`(async()=>{const j=(await DB.all('jobs')).find(isWork);return S.view+' '+j.date+' '+j.start})()`)===`sched ${D[2]} 15:00`,name+': saving Work returns to the Schedule');
  /* time off */
  await show();await hour(D[2],19);await tap('.slotbar [data-v="off"]');await p.waitForSelector('#of_d');await p.waitForTimeout(300);ok(await p.inputValue('#of_d')===D[2]&&await p.inputValue('#of_s')==='19:00'&&await p.inputValue('#of_t')==='23:00'&&!await p.isChecked('#of_all'),name+': Time off has the same day and time');await shot('6-timeoff');
  await p.click('.overlay button.primary');await p.waitForTimeout(700);ok(await T(`(async()=>S.view+' '+(await DB.all('jobs')).filter(x=>isOff(x)&&x.date==='${D[2]}'&&x.start==='19:00').length)()`)==='sched 1',name+': saving Time off returns to the Schedule');
  /* typed details are asked about before they are dropped */
  await show();await hour(D[2],8);await p.fill('[data-j="address"]','9 Typed Rd');await tap('.slotbar [data-v="off"]');await p.waitForSelector('#of_d');await p.click('.overlay button.primary');await p.waitForTimeout(600);ok(/not saved/.test(await p.locator('.overlay').innerText()),name+': typed details are not dropped without asking');await tap('.overlay [data-x="discard"]');await p.waitForTimeout(500);ok(await T('S.view')==='sched',name+': then it goes back');
  await tap('.stickybar .primary[data-a="o-newjob"]');await p.waitForSelector('#jdate');ok(await p.locator('.slotbar').count()===0,name+': the + Inspection button is unchanged');
  await ctx.close()}));
await b.close();srv.close();if(bad.length){console.log('\nFAILED:\n'+bad.join('\n'));process.exit(1)}console.log('\nAll calendar tap checks passed');
