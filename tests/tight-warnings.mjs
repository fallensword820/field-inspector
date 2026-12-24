// "Not enough time between visits" warnings on the Schedule: under the search box, with a dismiss button.
// Run: node build-beta.mjs && node tests/tight-warnings.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8836,SHOTS=process.env.SHOTS||'',bad=[];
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
  const T=s=>p.evaluate(s=>window.__T(s),s),shot=async n=>{if(SHOTS){await p.evaluate(()=>scrollTo(0,document.querySelector('.calmodes').getBoundingClientRect().top+scrollY-130));await p.waitForTimeout(400);await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.screenshot({path:`${SHOTS}/${n}-${name}.png`})}};
  for(let k=0;k<120;k++){if(await T(`(async()=>!!document.querySelector('#calbody')&&!!(await DB.get('inspections','demo-insp-2')))()`))break;/* #calbody: the app has drawn its opening screen, and won't draw it over the test's */await p.waitForTimeout(250)}
  const D=['2027-03-02','2027-03-03','2027-03-04'];
  /* Tue: one tight spot; Wed: three; Thu: none */
  await T(`(async()=>{for(const j of await DB.all('jobs'))if(!String(j.id).startsWith('_'))await DB.del('jobs',j.id);OFF.buffer=60;OFF.mapsKey='';await saveOff();
    const job=(id,date,start,dur,address)=>putO('jobs',{...newJob(date),id,insp:'demo-ins-1',start,dur,address,city:'Lebanon, IN'});
    await job('a1','${D[0]}','09:00',180,'12 Elm St');await job('a2','${D[0]}','12:30',120,'34 Oak St');
    for(const [k,s] of [['b1','08:00'],['b2','10:15'],['b3','12:30'],['b4','14:45']])await job(k,'${D[1]}',s,120,k+' Main St');
    localSet('tightx','{}')})()`);
  const show=async(mode='3day',day=D[0])=>{await T(`S.stack=[];S.view='home';S.jobDirty=false;S.cal={mode:'${mode}',day:'${day}',who:'',cx:true};go('sched')`);await p.waitForSelector('#calbody');await p.waitForTimeout(450)};
  const tap=async sel=>{await(touch?p.tap(sel):p.click(sel));await p.waitForTimeout(500)},n=()=>p.locator('#caltight .banner').count(),texts=()=>p.locator('#caltight .banner').allInnerTexts();
  await show();ok(await n()===2&&/12 Elm St.*34 Oak St/s.test((await texts())[0]),name+': earliest two warnings show');
  ok(await p.evaluate(()=>{const y=s=>document.querySelector(s).getBoundingClientRect(),t=y('#caltight');return t.top>=y('[data-calq]').bottom&&t.bottom<=y('#calhead').top&&document.querySelectorAll('.banner.tight').length===2}),name+': under the search box, above the calendar, and nowhere else');
  ok(await p.evaluate(()=>[...document.querySelectorAll('.tightx')].every(x=>{const r=x.getBoundingClientRect();return r.width>=44&&r.height>=44&&r.right<=innerWidth})&&document.documentElement.scrollWidth<=innerWidth),name+': dismiss buttons are big enough and fit');
  ok(/More > Booking and prices/.test((await texts())[0]),name+': says where the Maps key is');await shot('1-top');
  await tap('[data-a="o-tightall"]');ok(await n()===4,name+': Show more shows all four');await shot('2-all');await tap('[data-a="o-tightall"]');ok(await n()===2,name+': and back to two');
  await tap('.tightx');ok(await n()===2&&!/12 Elm/.test((await texts()).join()),name+': dismiss removes that one');
  await tap('.undobar button');ok(/12 Elm/.test((await texts())[0]),name+': Undo brings it back');
  await tap('.tightx');await shot('3-dismissed');await p.reload();await p.waitForFunction(()=>!!window.__T);await p.waitForSelector('#calbody');await p.waitForTimeout(1500);await show('day');ok(await n()===0,name+': stays dismissed after reopening the app');
  await T(`S.job=null;(async()=>{S.job=await DB.get('jobs','a2');S.jobNew=false;go('job')})()`);await p.waitForTimeout(800);ok(await p.locator('#jclash .banner.tight').count()===1,name+': the job itself still shows it');
  await T(`(async()=>{const j=await DB.get('jobs','a2');j.start='12:45';await putO('jobs',j)})()`);await show('day');ok(await n()===1,name+': comes back when the job moves to another tight time');
  await T(`(async()=>{const j=await DB.get('jobs','a2');j.start='14:00';await putO('jobs',j)})()`);await show('day');ok(await n()===0,name+': gone once there is enough time');
  /* the arrows stay under the finger when warnings come and go */
  await show('day');await p.evaluate(()=>document.querySelector('#calhead').scrollIntoView({block:'center'}));const y=()=>p.evaluate(()=>document.querySelector('#calhead [data-v="1"]').getBoundingClientRect().top),y0=await y();await tap('#calhead [data-v="1"]');const y1=await y();ok(await n()===2&&Math.abs(y1-y0)<2,name+': arrows stay put when warnings appear '+y0+' '+y1);
  await tap('#calhead [data-v="1"]');ok(await n()===0&&Math.abs(await y()-y0)<2,name+': and when they go');
  for(const m of ['week','month']){await show(m,m==='week'?'2027-02-28':D[1]);ok(await n()===2,name+': shows in '+m)}
  await show('month',D[1]);await p.fill('[data-calq]','Main');await p.waitForTimeout(600);ok(!await p.locator('#caltight').isVisible(),name+': hidden while searching');await p.fill('[data-calq]','');await p.waitForTimeout(600);ok(await p.locator('#caltight').isVisible(),name+': back after the search');
  /* picking a time for a job */
  await T(`(async()=>{S.job=await DB.get('jobs','a1');S.job.date='${D[1]}';S.jobNew=false;go('job')})()`);await p.waitForTimeout(700);
  await p.evaluate(()=>document.querySelector('[data-a="o-calpick"]').click());await p.waitForTimeout(700);ok(await n()===2,name+': shows while picking a time');await tap('.tightx');ok(await n()===2&&!/b1 Main/.test((await texts())[0]),name+': dismiss works there too');
  /* double bookings: red, first, never folded away */
  await T(`(async()=>{S.job=null;S.jobDirty=false;S.calPick=null;localSet('tightx','{}');for(const id of ['a1','a2','b1','b2','b3','b4'])await DB.del('jobs',id);
    const job=(id,start,dur,address,x)=>putO('jobs',{...newJob('${D[0]}'),id,insp:'demo-ins-1',start,dur,address,city:'Lebanon, IN',...x});
    await job('c1','09:00',180,'12 Elm St');await job('c2','11:00',120,'34 Oak St');await job('c3','13:15',60,'56 Pine St');await job('c4','14:30',60,'78 Birch St');
    await job('c5','09:00',180,'Sam only St',{insp:'demo-ins-2'});await job('c6','09:30',60,'Cancelled St',{status:'cancelled'});await job('c7','12:00',60,'No One St',{insp:''})})()`);
  const red=()=>p.locator('#caltight .over').allInnerTexts();
  await show();let r=await red();ok(r.length===1&&/Double-booked, Tue, Mar 2 · Alex Carter: 12 Elm St \(9:00 AM–12:00 PM\) and 34 Oak St \(11:00 AM–1:00 PM\) overlap/.test(r[0].replace(/\s+/g,' ')),name+': one red double booking, not for another inspector, a cancelled job or no inspector '+r);
  ok(/Double/.test((await texts())[0])&&await n()===2,name+': red comes first');await shot('4-double');
  await tap('.over .tightx');ok(!(await red()).length,name+': the red one can be dismissed');
  await T(`(async()=>{const j=await DB.get('jobs','c2');j.dur=135;await putO('jobs',j)})()`);await show('day');ok((await red()).length===1,name+': comes back when the length changes');
  await T(`(async()=>{for(const [id,s] of [['d1','11:15'],['d2','11:30']])await putO('jobs',{...newJob('${D[0]}'),id,insp:'demo-ins-1',insps:['demo-ins-1','demo-ins-2'],start:s,dur:60,address:id+' Two St',city:'Lebanon, IN'})})()`);await show();r=await red();ok(r.length===8&&r.some(x=>/Alex Carter & Sam Rivera/.test(x)),name+': every double booking shows, none folded away, '+r.length);
  await T(`(async()=>{for(const id of ['d1','d2'])await DB.del('jobs',id);const j=await DB.get('jobs','c2');j.start='12:00';j.dur=60;await putO('jobs',j)})()`);await show();ok(!(await red()).length,name+': back to back is not a double booking');
  await ctx.close()}));
await b.close();srv.close();if(bad.length){console.log('\nFAILED:\n'+bad.join('\n'));process.exit(1)}console.log('\nAll warning checks passed');
