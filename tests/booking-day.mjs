// The booking's day beside the open job on big screens, and dragging its yellow block there and in the full calendar.
// Run: node build-beta.mjs && node tests/booking-day.mjs   (SHOTS=<folder> also saves screenshots, HC=1 in Outdoor colors)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8761,SHOTS=process.env.SHOTS||'',bad=[];
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.css':'text/css','.wasm':'application/wasm'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)bad.push(t)};
const b=await chromium.launch();
await Promise.all([['phone',{width:412,height:860},true],['tablet',{width:1368,height:912},true],['pc',{width:1540,height:950},false]].map(async([name,vp,touch])=>{
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:SHOTS?2:1,timezoneId:'America/Indiana/Indianapolis',...(touch?{hasTouch:true,isMobile:true}:{})});
  await ctx.addInitScript(h=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1')},PIN);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>r.abort());
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>bad.push(name+' page error: '+e.message));
  await p.goto(`http://localhost:${PORT}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});
  const T=s=>p.evaluate(s=>window.__T(s),s),shot=async n=>{if(SHOTS){await p.waitForTimeout(400);await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.screenshot({path:`${SHOTS}/${n}-${name}.png`})}};
  for(let k=0;k<120;k++){if(await T(`(async()=>!!document.querySelector('#calbody')&&!!(await DB.get('inspections','demo-insp-2')))()`))break;/* #calbody: the app has drawn its opening screen, and won't draw it over the test's */await p.waitForTimeout(250)}
  const big=name!=='phone',cdp=touch?await ctx.newCDPSession(p):null;
  /* drag with a mouse, or a finger on touch screens, in small steps */
  const drag=async(x0,y0,x1,y1,mid)=>{const N=8,pt=k=>[x0+(x1-x0)*k/N,y0+(y1-y0)*k/N];
    const t=(type,a)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:a?[{x:a[0],y:a[1]}]:[]});
    if(touch)await t('touchStart',pt(0));else{await p.mouse.move(x0,y0);await p.mouse.down()}
    for(let k=1;k<=N;k++){if(touch)await t('touchMove',pt(k));else await p.mouse.move(...pt(k));await p.waitForTimeout(30)}
    if(mid)await mid();if(touch)await t('touchEnd');else await p.mouse.up();await p.waitForTimeout(500)};
  const box=s=>p.evaluate(s=>{const r=document.querySelector(s).getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height}},s);
  const d2=await T('dDay(2)'),d3=await T('dDay(3)'),d4=await T('dDay(4)'),at=()=>T(`S.job.date+' '+S.job.start`),fields=async()=>await p.inputValue('main [data-j="date"]')+' '+await p.inputValue('main [data-j="start"]');
  /* the seed's weekly time off falls on the day this test taps when it runs on a Saturday */
  await T(`DB.del('jobs','demo-off-weekly')`);
  await T(`(async()=>{const L=(await DB.all('jobs')).filter(x=>isJob(x)&&!x.hold&&x.status!=='cancelled'&&x.id!=='tp-1'&&x.date>=today()).sort((a,b)=>a.date.localeCompare(b.date)),j=L[0],k=L[1];window.__id=j.id;j.date=dDay(2);j.start='12:30';j.dur=180;j.insp='demo-ins-1';delete j.insps;await putO('jobs',j);k.date=dDay(3);k.start='08:00';k.dur=180;k.insp='demo-ins-1';delete k.insps;await putO('jobs',k)})()`);
  if(process.env.HC)await p.evaluate(()=>{document.documentElement.dataset.theme='light';document.documentElement.dataset.hc='1'});
  await T(`(async()=>{S.job=JSON.parse(JSON.stringify(await DB.get('jobs',window.__id)));S.jobNew=true;S.jobDirty=false;S.accNote=false;return go('job')})()`);await p.waitForSelector('.dpbtn');await p.waitForTimeout(300);
  const saved=()=>T(`(async()=>{const j=await DB.get('jobs',window.__id);return j.date+' '+j.start})()`);
  ok(await p.locator('.dayside').isVisible()===big,name+(big?': the day shows beside the booking':': no side calendar on a phone'));
  if(big){
    ok(await p.evaluate(()=>{const a=document.querySelector('.dayside').getBoundingClientRect(),m=document.querySelector('main').getBoundingClientRect(),s=document.querySelector('.stickybar').getBoundingClientRect();return a.left>=0&&a.right<=m.left&&m.right<=innerWidth&&a.bottom<=s.top&&document.documentElement.scrollWidth<=innerWidth}),name+': it fits left of the form, above the buttons');
    await shot('a-day');await p.fill('[data-j="notes"]','typed but not saved');await p.evaluate(()=>scrollTo(0,300));await p.waitForTimeout(200);const y0=await p.evaluate(()=>scrollY);
    let g=await box('.dayside .tghost');const px=await p.evaluate(()=>{const c=document.querySelector('.dayside .tcol');return c.getBoundingClientRect().height/parseFloat(c.style.height)*48});
    await drag(g.x+g.w/2,g.y+30,g.x+g.w/2,g.y+30+px*1.25,()=>shot('b-dragging'));
    ok(await at()===d2+' 13:45'&&await fields()===d2+' 13:45',name+': dragging down moves the start time in 15-minute steps');
    ok(await p.evaluate(()=>scrollY)===y0&&await p.inputValue('[data-j="notes"]')==='typed but not saved',name+': the form keeps its place and what was typed');
    ok(await saved()===d2+' 12:30'&&await T('S.jobDirty'),name+': nothing is saved until Save');
    /* to the bottom edge: the day scrolls along */
    g=await box('.dayside .tghost');const bb=await box('.dayside .daybody');await drag(g.x+g.w/2,g.y+20,g.x+g.w/2,bb.y+bb.h-8,()=>p.waitForTimeout(900));
    ok(await T(`S.job.start`)>'17:00',name+': dragging to the edge scrolls to later hours ('+await T('S.job.start')+')');
    /* look at another day, then tap there */
    await p.click('.dayside [data-a="o-dsnav"][data-v="1"]');await p.waitForTimeout(300);ok(await p.locator('.dayside .tghost').count()===0&&(await at()).startsWith(d2),name+': the arrows only look');await shot('c-other-day');
    await p.evaluate(()=>{document.querySelector('.daybody').scrollTop=0});await p.waitForTimeout(100);
    const spot=await p.evaluate(()=>{const c=document.querySelector('.dayside .tcol'),r=c.getBoundingClientRect(),z=r.height/parseFloat(c.style.height)*48;return {x:r.left+r.width/2,y:r.top+(9-c.dataset.h0+.25)*z}});
    await(touch?p.touchscreen.tap(spot.x,spot.y):p.mouse.click(spot.x,spot.y));await p.waitForTimeout(600);
    ok(await at()===d3+' 09:00'&&await fields()===d3+' 09:00',name+': tapping a time on another day moves it there');
    ok(/already/.test(await p.textContent('#jclash')),name+': the "already booked" warning follows');await p.evaluate(()=>scrollTo(0,0));await shot('d-overlap');
    await p.fill('[data-j="date"]',d4);await p.waitForTimeout(400);ok(await T('S.daySide.day')===d4&&await p.locator('.dayside .tghost').count()===1,name+': typing a date turns the day');
    await p.selectOption('[data-j="dur"]','60');await p.waitForTimeout(400);ok(Math.abs((await box('.dayside .tghost')).h-px)<3,name+': the block follows How long');
    await p.fill('[data-j="address"]','77 New St');ok(/77 New St/.test(await p.textContent('.dayside .tghost')),name+': the block shows the address as it is typed');
    await p.selectOption('[data-j="dur"]','180');await p.fill('[data-j="date"]',d2);await p.fill('[data-j="start"]','12:30');await p.waitForTimeout(400);
    /* bigger text: still lands on the time under the pointer */
    await p.evaluate(()=>{document.documentElement.style.zoom=1.2});await p.waitForTimeout(400);if(await p.locator('.dayside').isVisible()){
      const z=await p.evaluate(()=>{document.querySelector('.daybody').scrollTop=0;const c=document.querySelector('.dayside .tcol'),r=c.getBoundingClientRect(),k=r.height/parseFloat(c.style.height)*48;return {x:r.left+r.width/2,y:r.top+(10-c.dataset.h0+.75)*k}});
      await(touch?p.touchscreen.tap(z.x,z.y):p.mouse.click(z.x,z.y));await p.waitForTimeout(500);ok(await T('S.job.start')==='10:30',name+': right time at a bigger text size ('+await T('S.job.start')+')')}
    await p.evaluate(()=>{document.documentElement.style.zoom=1});await p.fill('[data-j="start"]','12:30');await p.waitForTimeout(300)}
  /* 3 days beside the booking (Jacob 2026-12-27) */
  if(big){
    const cols=()=>p.evaluate(()=>[...document.querySelectorAll('.dayside .tcol')].map(c=>c.dataset.d).join(' ')),d1=await T('dDay(1)'),wide=()=>p.evaluate(()=>document.querySelector('.dayside').getBoundingClientRect().width);
    const w1=await wide();await p.click('.dayside [data-a="o-dsdays"][data-v="3"]');await p.waitForTimeout(400);
    ok(await cols()===[d2,d3,d4].join(' ')&&await at()===d2+' 12:30',name+': 3 days shows three days from the booking, nothing moves');ok(await wide()>w1+40,name+': the panel gets wider for 3 days');
    ok(await p.evaluate(()=>{const a=document.querySelector('.dayside').getBoundingClientRect(),m=document.querySelector('main').getBoundingClientRect(),s=document.querySelector('.stickybar').getBoundingClientRect();return a.right<=m.left&&m.right<=innerWidth&&a.bottom<=s.top&&document.documentElement.scrollWidth<=innerWidth}),name+': 3 days fits beside the form');await shot('g-3days');
    ok(await p.evaluate(()=>{const b=document.querySelector('.daybody');b.scrollTop=9999;const h=document.querySelector('.dayside .tgh').getBoundingClientRect(),r=b.getBoundingClientRect();const y=b.scrollTop>0&&Math.abs(h.top-r.top)<3;b.scrollTop=200;return y}),name+': the day names stay on top while the hours scroll');await p.waitForTimeout(150);
    let g=await box('.dayside .tghost'),c=await box(`.dayside .tcol[data-d="${d4}"]`);const px=c.h/await p.evaluate(()=>parseFloat(document.querySelector('.dayside .tcol').style.height))*48;
    await drag(g.x+g.w/2,g.y+30,c.x+c.w/2,g.y+30+px,()=>shot('h-3days-drag'));ok(await at()===d4+' 13:30'&&await fields()===d4+' 13:30'&&await cols()===[d2,d3,d4].join(' '),name+': dragging sideways changes the day and the time, the days on show stay');
    ok(await saved()===d2+' 12:30',name+': 3 days saves nothing until Save');
    await p.click(`.dayside .tgh[data-d="${d3}"]`);await p.waitForTimeout(400);ok(await at()===d3+' 13:30',name+': tapping a day name keeps the time');
    await p.evaluate(()=>{document.querySelector('.daybody').scrollTop=0});await p.waitForTimeout(100);
    const s=await p.evaluate(d=>{const c=document.querySelector(`.dayside .tcol[data-d="${d}"]`),r=c.getBoundingClientRect(),z=r.height/parseFloat(c.style.height)*48;return {x:r.left+r.width/2,y:r.top+(9-c.dataset.h0+.25)*z}},d2);
    await(touch?p.touchscreen.tap(s.x,s.y):p.mouse.click(s.x,s.y));await p.waitForTimeout(500);ok(await at()===d2+' 09:00',name+': tapping a time on another of the three days moves it there');
    await p.click('.dayside [data-a="o-dsnav"][data-v="-1"]');await p.waitForTimeout(300);ok(await cols()===[d1,d2,d3].join(' ')&&await p.locator('.dayside .tghost').count()===1,name+': the arrow moves one day');
    for(let k=0;k<2;k++)await p.click('.dayside [data-a="o-dsnav"][data-v="1"]');await p.waitForTimeout(300);ok(/This booking is on/.test(await p.textContent('.dayside'))&&await at()===d2+' 09:00',name+': away from the booking it says so');
    await p.click('.dayside [data-a="o-dsnav"][data-v="0"]');await p.waitForTimeout(300);await T('rerender()');await p.waitForTimeout(400);ok((await cols()).split(' ').length===3,name+': 3 days is remembered');
    /* the narrowest the drag bar allows */
    await T(`localSet('split_book3','1');rerender()`);await p.waitForTimeout(500);ok(Math.abs(await wide()-300)<2&&await p.evaluate(()=>[...document.querySelectorAll('.dayside .tcol,.dayside .calhead,.dsseg')].every(x=>x.scrollWidth<=x.clientWidth+1)),name+': still fits at the narrowest width');await shot('i-3days-narrow');
    await T(`localSet('split_book3','')`);await p.click('.dayside [data-a="o-dsdays"][data-v="1"]');await p.waitForTimeout(400);ok(await cols()===d2&&Math.abs(await wide()-w1)<2,name+': 1 day goes back to how it was');
    await p.fill('[data-j="date"]',d2);await p.fill('[data-j="start"]','12:30');await p.waitForTimeout(300)}
  /* the full calendar behind the calendar button: drag across days */
  await p.locator('.dpbtn').click();await p.waitForSelector('main.calpick .tghost');await p.waitForTimeout(400);
  const day0=await T('S.cal.day');let g=await box('.tghost'),c=await box(`.tcol[data-d="${d3}"]`);const z=48;
  const inView=await p.evaluate(d=>{const v=document.querySelector('.tgvp').getBoundingClientRect(),r=document.querySelector(`.tcol[data-d="${d}"]`).getBoundingClientRect();return r.left>=v.left-1&&r.right<=v.right+1},d3);
  const target=inView?d3:await T('dDay(1)');c=await box(`.tcol[data-d="${target}"]`);
  await drag(g.x+g.w/2,g.y+20,c.x+c.w/2,g.y+20-z*1.5,()=>shot('e-full-drag'));
  ok(await T(`S.calPick.date+' '+S.calPick.start`)===target+' 11:00'&&await T('S.cal.day')===day0,name+': dragging in the full calendar changes day and time, the page stays');
  await p.click('.calmodes [data-v="month"]');await p.waitForSelector('.gchip');await p.evaluate(()=>document.querySelector('.gchip').scrollIntoView({block:'center'}));await p.waitForTimeout(200);
  g=await box('.gchip');const to=await p.evaluate(()=>[...document.querySelectorAll('.mday:not(.sel)')].filter(x=>x.dataset.d>document.querySelector('.mday.sel').dataset.d)[0].dataset.d);c=await box(`.mday[data-d="${to}"]`);
  await drag(g.x+g.w/2,g.y+g.h/2,c.x+c.w/2,c.y+c.h/2,()=>shot('f-month-drag'));ok(await T(`S.calPick.date+' '+S.calPick.start`)===to+' 11:00',name+': in Month it drags to another day and keeps the time');
  await p.click('[data-a="o-calpickok"]');await p.waitForSelector('#jdate');await p.waitForTimeout(400);ok(await fields()===to+' 11:00',name+': Use fills in the booking');
  if(big)ok(await T('S.daySide.day')===to&&await p.locator('.dayside .tghost').count()===1,name+': the side day follows');
  await ctx.close()}));
await b.close();srv.close();if(bad.length){console.log('\nFAILED:\n'+bad.join('\n'));process.exit(1)}console.log('\nAll booking day checks passed');
