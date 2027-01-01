// Calendar button in a job's Date box: opens the Schedule to pick a day and hour, keeps unsaved typing, saves nothing until Save.
// Run: node build-beta.mjs && node tests/calpick.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8797,SHOTS=process.env.SHOTS||'',bad=[];
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.css':'text/css','.wasm':'application/wasm'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)bad.push(t)};
const b=await chromium.launch();
await Promise.all([['phone',{width:412,height:860},true],['pc',{width:1360,height:900},false]].map(async([name,vp,touch])=>{
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:SHOTS?2:1,timezoneId:'America/Indiana/Indianapolis',...(touch?{hasTouch:true,isMobile:true}:{})});
  {const d=new Date();d.setDate(d.getDate()-(d.getDay()+6)%7);d.setHours(15,0,0,0);await ctx.clock.install({time:d})}   /* always a Monday: near the weekend the days it taps are not in the week on screen */
  await ctx.addInitScript(h=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1')},PIN);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>r.abort());
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>bad.push(name+' page error: '+e.message));
  await p.goto(`http://localhost:${PORT}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});
  const T=s=>p.evaluate(s=>window.__T(s),s),shot=async n=>{if(SHOTS){await p.waitForTimeout(400);await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.screenshot({path:`${SHOTS}/${n}-${name}.png`})}};
  for(let k=0;k<120;k++){if(await T(`(async()=>!!document.querySelector('#calbody')&&!!(await DB.get('inspections','demo-insp-2')))()`))break;/* #calbody: the app has drawn its opening screen, and won't draw it over the test's */await p.waitForTimeout(250)}
  /* a busy day, then open tomorrow's job and type something without saving */
  await T(`(async()=>{const js=(await DB.all('jobs')).filter(x=>isJob(x)&&!x.hold&&x.status!=='cancelled'&&x.id!=='tp-1'&&x.date>=today()).sort((a,b)=>a.date.localeCompare(b.date));window.__id=js[0].id;S.cal=null;const j=js[0];j.date=dDay(2);j.start='11:00';j.dur=180;await putO('jobs',j)})()`);
  if(process.env.HC)await p.evaluate(()=>{document.documentElement.dataset.theme='light';document.documentElement.dataset.hc='1'});
  await T(`go('sched')`);await p.waitForTimeout(500);const cal0=await T(`JSON.stringify(S.cal)`);
  await T(`(async()=>{S.job=JSON.parse(JSON.stringify(await DB.get('jobs',window.__id)));S.jobNew=false;S.jobDirty=false;S.accNote=false;return go('job')})()`);await p.waitForSelector('.card.ck');await p.evaluate(()=>document.querySelectorAll('.card.ck.min [data-ckh]').forEach(h=>h.click()));await p.waitForSelector('.dpbtn');await p.waitForTimeout(300);
  const d2=await T('dDay(2)'),d3=await T('dDay(3)'),saved=()=>T(`(async()=>{const j=await DB.get('jobs',window.__id);return j.date+' '+j.start})()`);
  const tap=(sel)=>touch?p.tap(sel):p.click(sel);
  await p.fill('[data-j="notes"]','typed but not saved');await p.locator('.dpbtn').scrollIntoViewIfNeeded();await shot('1-job');
  /* anywhere in the box, not only the icon: on the numbers, in the middle, and on the word Date above it */
  for(const [w,f] of [['numbers',.1],['middle',.5]]){const r=await p.locator('.dpick').boundingBox(),x=r.x+r.width*f,y=r.y+r.height/2;await(touch?p.touchscreen.tap(x,y):p.mouse.click(x,y));
    ok(await p.waitForSelector('.tghost',{timeout:4000}).then(()=>true,()=>false),name+': tapping the '+w+' of the date box opens the Schedule');await tap('.stickybar [data-a="back"]');await p.waitForSelector('#jdate');await p.waitForTimeout(300)}
  await tap('label[for="jdatepk"]');ok(await p.waitForSelector('.tghost',{timeout:4000}).then(()=>true,()=>false),name+': so does the word Date');await tap('.stickybar [data-a="back"]');await p.waitForSelector('#jdate');await p.waitForTimeout(300);
  await tap('.dpbtn');await p.waitForSelector('.tghost');await p.waitForTimeout(300);await shot('2-pick');
  ok(await T(`S.view==='sched'&&S.cal.mode`)===(touch?'3day':'week'),name+': the calendar button opens the Schedule');
  ok(await p.evaluate(()=>{const g=document.querySelector('.tghost').getBoundingClientRect(),b=document.querySelector('.stickybar').getBoundingClientRect();return g.left>=0&&g.right<=innerWidth&&g.top<b.top}),name+': the job shows as the outlined block');
  ok(await p.locator('[data-a="o-newjob"],[data-calq]').count()===0,name+': no booking buttons while picking');
  /* tap a given hour of a given day, right on top of whatever is there */
  const hour=async(day,h)=>{const box=await p.evaluate(([day,h])=>{const c=[...document.querySelectorAll('.tcol')].find(x=>x.dataset.d===day),y=()=>c.getBoundingClientRect().top+(h-c.dataset.h0+.25)*c.dataset.px;if(y()>innerHeight-120||y()<140)scrollBy(0,y()-innerHeight/2);const r=c.getBoundingClientRect();return {x:r.left+r.width/2,y:y()}},[day,h]);await(touch?p.touchscreen.tap(box.x,box.y):p.mouse.click(box.x,box.y));await p.waitForTimeout(400)};
  await hour(d3,14);ok(await T(`S.calPick.date+' '+S.calPick.start`)===d3+' 14:00',name+': tapping an hour picks that day and hour');await shot('3-picked');
  await hour(d3,14.5);ok(await T(`S.calPick.start`)==='14:30',name+': the lower half of an hour picks the half hour');
  await hour(d2,11);ok(await T(`S.view+' '+S.calPick.date+' '+S.calPick.start`)==='sched '+d2+' 11:00',name+': an hour with a job on it can be picked too');
  await tap('.tgh[data-d="'+d3+'"]');await p.waitForTimeout(300);ok(await T(`S.calPick.date+' '+S.calPick.start+' '+S.cal.mode`)===d3+' 11:00 '+(touch?'3day':'week'),name+': tapping a day keeps the time');
  await tap('.calmodes [data-v="month"]');await p.waitForTimeout(400);await tap('.mday[data-d="'+d2+'"]');await p.waitForTimeout(400);ok(await T(`S.calPick.date`)===d2&&await p.locator('.mday.sel').getAttribute('data-d')===d2,name+': Month view picks the day');await shot('4-month');
  await tap('.calmodes [data-v="3day"]');await p.waitForTimeout(400);await tap('[data-a="o-nav"][data-v="1"]:not([data-big])');await p.waitForTimeout(700);ok(await T(`S.cal.day`)===d3&&await T(`S.calPick.date`)===d2,name+': arrows move the view, not the pick');
  await hour(d3,14);await tap('[data-a="o-calpickok"]');await p.waitForSelector('#jdate');await p.waitForTimeout(400);await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.style.display=''));if(SHOTS)await p.screenshot({path:`${SHOTS}/5-back-${name}.png`});
  ok(await p.inputValue('#jdate')===d3&&await p.inputValue('[data-j="start"]')==='14:00',name+': the date and start time are filled in');
  ok(await p.inputValue('[data-j="notes"]')==='typed but not saved',name+': unsaved typing is still there');
  ok(await saved()===d2+' 11:00'&&await T('S.jobDirty')===true,name+': nothing is saved until Save');
  ok(await T(`JSON.stringify(S.cal)`)===cal0&&await T('!S.calPick'),name+': the Schedule keeps its own view');
  /* cancel, by the button and by the device's back button */
  await tap('.dpbtn');await p.waitForSelector('.tghost');await hour(d3,9);await tap('.stickybar [data-a="back"]');await p.waitForSelector('#jdate');ok(await p.inputValue('[data-j="start"]')==='14:00',name+': Cancel changes nothing');
  await tap('.dpbtn');await p.waitForSelector('.tghost');await hour(d3,9);await p.goBack();await p.waitForSelector('#jdate');await p.waitForTimeout(300);ok(await p.inputValue('[data-j="start"]')==='14:00'&&await p.inputValue('[data-j="notes"]')==='typed but not saved'&&!await p.locator('.overlay').count(),name+': the back button cancels too');
  await tap('.stickybar [data-a="o-jsave"]');await p.waitForTimeout(900);const sv=p.locator('.overlay button',{hasText:/anyway/i});if(await sv.count()){await sv.first().click();await p.waitForTimeout(900)}
  /* the demo job has confirmed access, so a new time asks for it again */
  await p.locator('.accask [data-x="ok"]').click();await p.waitForTimeout(900);
  ok(await saved()===d3+' 14:00',name+': Save keeps the new time');
  /* a new booking, and the normal Schedule afterwards */
  await T(`(()=>{S.stack=[];S.view='home';return go('sched')})()`);await p.waitForSelector('[data-a="o-newjob"]');await tap('.stickybar .primary[data-a="o-newjob"]');await p.waitForSelector('.dpbtn');await tap('.dpbtn');await p.waitForSelector('.tghost');await p.waitForTimeout(300);
  await tap('[data-a="o-calpickok"]');await p.waitForSelector('#jdate');ok(await T('S.jobNew&&!S.jobDirty'),name+': works on a new booking, no change means nothing to save');
  await T(`go('sched')`);await p.waitForTimeout(400);ok(await p.locator('.calpick').count()===0&&await p.locator('[data-a="o-newjob"]').count()===2,name+': the normal Schedule is unchanged');
  await ctx.close()}));
await b.close();srv.close();if(bad.length){console.log('\nFAILED:\n'+bad.join('\n'));process.exit(1)}console.log('\nAll schedule picker checks passed');
