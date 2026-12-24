// Time off: when several people are off at once, every calendar view shows each of them, and jobs don't cover them.
// Run: node build-beta.mjs && node tests/timeoff.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8806,SHOTS=process.env.SHOTS||'',bad=[];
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
  const T=s=>p.evaluate(s=>window.__T(s),s),shot=async n=>{if(SHOTS){await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.locator('#calhead').evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-140));await p.waitForTimeout(400);await p.screenshot({path:`${SHOTS}/${n}-${name}.png`})}};
  for(let k=0;k<120;k++){if(await T(`(async()=>!!document.querySelector('#calbody')&&!!(await DB.get('inspections','demo-insp-2')))()`))break;/* #calbody: the app has drawn its opening screen, and won't draw it over the test's */await p.waitForTimeout(250)}
  /* long first names, like the real ones */
  await T(`(async()=>{OFF.inspectors[0].name='Jacob Carter';OFF.inspectors[1].name='Anthony Rivera';OFF.staff[0].name='Maryleslie Example';await saveOff()})()`);
  /* a quiet week: Mon both off all day; Tue one all day, the other 1-5 PM, and a 7 AM job; Wed one off 9-12 while the other has a job */
  await T(`(async()=>{for(const j of await DB.all('jobs'))if(!String(j.id).startsWith('_'))await DB.del('jobs',j.id);
    const off=(id,insp,date,x)=>putO('jobs',{id,kind:'off',insp,date,endDate:'',allDay:true,start:'08:00',dur:240,note:'',status:'booked',createdAt:1,...x});
    const job=(id,insp,date,start,address)=>{const j=newJob(date);Object.assign(j,{id,insp,insps:[insp],start,dur:180,address,city:'Lebanon, IN',client:{name:'Pat Sample',phone:'',email:''}});return putO('jobs',j)};
    await off('o1','demo-ins-1','2027-03-01',{note:'Vacation'});await off('o2','demo-ins-2','2027-03-01');
    await off('o3','demo-ins-1','2027-03-02');await off('o4','demo-ins-2','2027-03-02',{allDay:false,start:'13:00',dur:240});await job('j1','demo-ins-2','2027-03-02','07:00','12 Early St');
    await off('o5','demo-ins-2','2027-03-03',{allDay:false,start:'09:00',dur:180});await job('j2','demo-ins-1','2027-03-03','09:00','34 Oak St')})()`);
  /* a name counts as shown when it is on top at its own middle */
  const seen=ids=>p.evaluate(ids=>{/* a name split across lines mid-word */const broken=s=>{const t=s.firstChild,i=t.data.indexOf(' ')+1,m=/^\S+/.exec(t.data.slice(i)),g=document.createRange();g.setStart(t,i);g.setEnd(t,i+m[0].length);return g.getClientRects().length>1};return ids.filter(id=>{const s=[...document.querySelectorAll('.toff[data-id="'+id+'"] span')].find(s=>{const r=s.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth});if(!s)return false;
    scrollBy(0,s.getBoundingClientRect().top-innerHeight/2);const r=s.getBoundingClientRect(),q=s.parentNode.getBoundingClientRect(),e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return r.width>6&&r.right<=q.right+1&&r.bottom<=q.bottom+1&&s.scrollWidth<=s.clientWidth+1&&!broken(s)&&(e===s||e===s.parentNode)&&/^Off \w+/.test(s.textContent)}).join()},ids);
  const show=async(mode,day)=>{await T(`S.cal={mode:'${mode}',day:'${day}',who:'',cx:true};go('sched')`);await p.waitForTimeout(500)};
  await show('week','2027-02-28');ok(await seen(['o1','o2','o3','o4','o5'])==='o1,o2,o3,o4,o5',name+': week shows everyone off');await shot('week');
  await show('3day','2027-03-01');ok(await seen(['o1','o2','o3','o4','o5'])==='o1,o2,o3,o4,o5',name+': 3 days shows everyone off');await shot('3day');
  for(const [d,ids] of [['2027-03-01','o1,o2'],['2027-03-02','o3,o4'],['2027-03-03','o5']]){await show('day',d);ok(await seen(ids.split(','))===ids,name+': day '+d+' shows everyone off');if(d==='2027-03-01')await shot('day')}
  ok(await p.evaluate(()=>{const v=s=>[...document.querySelectorAll(s)].map(x=>x.getBoundingClientRect()).find(r=>r.left>=0&&r.right<=innerWidth),a=v('.toff[data-id="o5"]'),j=v('.tev[data-id="j2"]');return a.right<=j.left+1||j.right<=a.left+1}),name+': part-day time off sits beside a job at the same time');
  await show('month','2027-03-01');ok(await p.locator('.mday[data-d="2027-03-01"] .evb.off').count()===2&&await p.locator('.offli').count()===2,name+': month shows both, in the square and the list');ok(await p.evaluate(()=>[...document.querySelectorAll('.mday[data-d="2027-03-01"] .evb.off')].every(x=>x.clientWidth/x.scrollWidth>(/Jacob/.test(x.textContent)?.98:.85))),name+': month names can be read');
  /* phones differ in font width: the widest common one still has to be readable */
  if(touch){const st=await p.addStyleTag({content:'.evb{font-family:"DejaVu Sans",Verdana,sans-serif!important}'});ok(await p.evaluate(()=>[...document.querySelectorAll('.mday[data-d="2027-03-01"] .evb.off')].every(x=>x.clientWidth/x.scrollWidth>(/Jacob/.test(x.textContent)?.98:.85))),name+': month names can be read in a wide font');await st.evaluate(x=>x.remove())}await shot('month');
  await T(`(async()=>{S.cal.who='demo-ins-1';rerender()})()`);await p.waitForTimeout(300);ok(await p.locator('.offli').count()===1,name+': picking one inspector shows only theirs');
  /* office staff: pick them in Time off; they show in every view, never block a booking, and hide when one inspector is picked */
  await T(`(async()=>{localSet('mestaff',OFF.staff[0].id);S.cal={mode:'week',day:'2027-02-28',who:'',cx:true};go('sched')})()`);await p.waitForTimeout(400);await p.click('.schedbar [data-a="o-off"]');await p.waitForSelector('#of_d');
  ok(/office/.test(await p.locator('.overlay .ichip.on').innerText()),name+': an office device starts on that person');await p.fill('#of_d','2027-03-01');
  if(SHOTS){await p.waitForTimeout(300);await p.screenshot({path:`${SHOTS}/dialog-${name}.png`})}
  await p.click('.overlay button.primary');await p.waitForTimeout(500);
  const sid=await T(`(async()=>(await DB.all('jobs')).find(j=>isOff(j)&&j.insp===OFF.staff[0].id).id)()`);
  await show('week','2027-02-28');ok(await seen(['o1','o2',sid])===['o1','o2',sid].join(),name+': week shows three people off');await shot('staff-week');
  await show('3day','2027-03-01');ok(await seen(['o1','o2',sid])===['o1','o2',sid].join(),name+': 3 days shows three people off');await shot('staff-3day');
  await show('month','2027-03-01');ok(await p.locator('.mday[data-d="2027-03-01"] .evb.off').count()===3&&/\(office\)/.test(await p.locator('.list').last().innerText()),name+': month shows three people off');await shot('staff-month');
  await T(`(async()=>{S.cal.who='demo-ins-1';rerender()})()`);await p.waitForTimeout(300);ok(await p.locator('.offli').count()===1,name+': one inspector picked hides office time off');
  ok(await T(`(async()=>{const j=newJob('2027-03-04');Object.assign(j,{insp:'demo-ins-1',insps:['demo-ins-1'],start:'09:00',dur:180});const o=await DB.get('jobs','${sid}');return clashes(j,[{...o,date:'2027-03-04'}]).length===0&&clashes(j,[{...o,id:'x',insp:'demo-ins-1',date:'2027-03-04'}]).length===1})()`),name+': office time off never warns on a booking, an inspector\'s does');
  ok(await T(`(async()=>jTitle(await DB.get('jobs','${sid}')))()`).then(x=>/Maryleslie/.test(x)),name+': the change log names them');
  ok(await T(`(()=>{OFF.rolesOn=true;const r=can('schedule');OFF.rolesOn=false;return r})()`),name+': a receptionist may use it with roles on');
  /* office person's button: no OFF, "This device" only when it is this device's person */
  await show('week','2027-02-28');await T(`localSet('mestaff','');rerender()`);await p.waitForTimeout(300);const chip=p.locator('.offchip').first();ok(!/OFF|This device/.test(await chip.innerText()),name+': office button says only the name');
  if(SHOTS){await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(300);await p.screenshot({path:`${SHOTS}/chip-no-${name}.png`})}
  await T(`localSet('mestaff',OFF.staff[0].id);rerender()`);await p.waitForTimeout(300);ok(/This device/.test(await chip.innerText()),name+': office button says This device when it is');
  ok(await p.evaluate(()=>{const t=[...document.querySelector('.offchip').parentNode.children].map(x=>x.getBoundingClientRect());return t.every(r=>r.right<=innerWidth&&r.height>=(matchMedia('(any-pointer:coarse)').matches?44:32))}),name+': the name row fits');
  if(SHOTS){await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(300);await p.screenshot({path:`${SHOTS}/chip-yes-${name}.png`})}
  await ctx.close()}));
await b.close();srv.close();if(bad.length){console.log('\nFAILED:\n'+bad.join('\n'));process.exit(1)}console.log('\nAll time off checks passed');
