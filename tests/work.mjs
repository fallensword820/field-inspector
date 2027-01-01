// Work appointments (kind 'work'): add one, its round trip miles reach the mileage log, and it never counts as a job.
// Run: node build-beta.mjs && node tests/work.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8798,SHOTS=process.env.SHOTS||'',bad=[];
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
  await T(`S.cal=null;go('sched')`);await p.waitForSelector('.stickybar [data-a="o-work"]');await p.waitForTimeout(800);
  ok(await p.evaluate(()=>{const bs=[...document.querySelectorAll('.stickybar .btn')],r=bs.map(x=>x.getBoundingClientRect());return r.every(x=>x.left>=0&&x.right<=innerWidth&&x.height>=44&&x.height<70)}),name+': Schedule buttons fit');
  if(touch){await p.setViewportSize({width:360,height:740});await p.addStyleTag({content:'.stickybar .btn{font-family:"DejaVu Sans",Verdana,sans-serif!important}'});ok(await p.evaluate(()=>[...document.querySelectorAll('.stickybar .btn')].every(x=>{const q=x.getBoundingClientRect();return q.left>=0&&q.right<=innerWidth&&q.height>=44&&q.height<70})),name+': Schedule buttons fit a small phone with a wider font');await p.setViewportSize(vp);await T('rerender()');await p.waitForTimeout(300)}
  const jobs0=await T(`(async()=>(await DB.all('jobs')).filter(isJob).length)()`);
  const mi=()=>T(`(async()=>{const r=(await expRows({},dDay(-300),dDay(300)))/* not this calendar year: the demo drives of the last days would be missing in the first days of January */.filter(e=>e.work);return {n:r.length,mi:r2(r.reduce((t,e)=>t+e.miles,0)),last:r.find(e=>/Test lumber/.test(e.vendor))||null}})()`);
  const m0=await mi();
  await T(`localSet('myinsp','');localSet('mestaff',OFF.staff[0].id)`);
  await p.click('.stickybar [data-a="o-work"]');await p.waitForSelector('#wk_w');
  await p.click('[data-wfor="Supply store"]');await p.fill('#wk_m','1');await p.click('.overlay button.primary');await p.waitForTimeout(200);
  ok(await p.locator('#wk_w').count()===1,name+': it asks whose appointment it is before saving');await p.click('.overlay [data-ins="demo-ins-1"]');await p.fill('#wk_s','06:00');await p.dispatchEvent('#wk_s','change');
  ok(await p.inputValue('#wk_t')==='07:00',name+': the end time follows the start');
  await p.fill('#wk_p','Test lumber');await p.fill('#wk_a','9 Yard Rd, Lebanon');await p.fill('#wk_m','23.6');await shot('work-dialog');
  await p.click('.overlay button.primary');
  await p.waitForTimeout(600);if(await p.locator('.overlay').count()){await p.locator('.overlay button',{hasText:'Save anyway'}).click();await p.waitForTimeout(600)}
  let m=await mi();ok(m.n===m0.n+1&&Math.abs(m.mi-m0.mi-23.6)<.01,name+': round trip miles counted once, not doubled');
  ok(m.last&&m.last.note==='Supply store'&&m.last.vendor==='Test lumber, 9 Yard Rd, Lebanon',name+': the log has the place and the reason');
  ok(m.last&&m.last.amount===Math.round(23.6*m.last.rate*100)/100,name+': amount is miles times the rate');
  ok(await T(`(async()=>(await DB.all('jobs')).filter(isJob).length)()`)===jobs0,name+': not counted as a job');
  ok(await T(`(async()=>{const j=(await DB.all('jobs')).find(x=>x.place==='Test lumber');return !j.invNo&&!accWarn(j)&&/^Work: Supply store/.test(CAL.body(j).summary)&&(await calSearchT(j))})()`.replace('(await calSearchT(j))',"/Test lumber/.test(await(async()=>{const q=S.cal.q;S.cal.q='lumber';const h=await calSearch(await DB.all('jobs'));S.cal.q=q;return h})())")),name+': no invoice, right Google event, found by search');
  await shot('work-day');
  await T(`S.cal.mode='week';rerender()`);await p.waitForTimeout(500);await shot('work-week');await T(`S.cal.mode='month';rerender()`);await p.waitForTimeout(500);await shot('work-month');
  /* a future one waits, a cancelled one never counts */
  await T(`(async()=>{const j=(await DB.all('jobs')).find(x=>x.place==='Test lumber');j.date=dDay(3);await putO('jobs',j)})()`);ok((await mi()).n===m0.n,name+': a future drive does not count yet');
  await T(`(async()=>{const j=(await DB.all('jobs')).find(x=>x.place==='Test lumber');j.date=today();j.status='cancelled';await putO('jobs',j)})()`);ok((await mi()).n===m0.n,name+': a cancelled one does not count');
  /* driving log screen: the one with no miles is listed */
  await T(`S.an={range:'all',q:'',insp:''};go('expenses')`);await p.waitForSelector('text=Work appointments missing miles');
  await p.evaluate(()=>{for(const d of document.querySelectorAll('details.exjobs'))d.open=true});await p.locator('text=Work appointments missing miles').scrollIntoViewIfNeeded();await shot('work-expenses');
  if(SHOTS)await p.screenshot({path:`${SHOTS}/work-expenses-full-${name}.png`,fullPage:true});
  await p.locator('[data-id="demo-work-2"]').last().click();await p.waitForSelector('#wk_m');await p.fill('#wk_m','12');await p.click('.overlay button.primary');await p.waitForTimeout(700);
  if(await p.locator('.overlay').count()){await p.locator('.overlay button',{hasText:'Save anyway'}).click();await p.waitForTimeout(600)}
  ok((await mi()).n===m0.n+1&&!(await p.locator('text=Work appointments missing miles').count()),name+': adding the miles later puts it in the log');
  /* paste a text or email (read as if today is Monday, Dec 21, 2026) */
  const P=JSON.parse(await T(`JSON.stringify([
    "Hey Jacob, can we meet Wednesday 2-3:30pm at Panera Bread, 14753 Hazel Dell Pkwy, Noblesville, IN 46062? Jane Doe with Hoosier Realty 317-555-0201",
    "From: Bob Smith <bob@example.com>\\nSent: Monday, December 21, 2026 9:14 AM\\nTo: jacob@example.com\\nSubject: Re: Radon training class\\n\\nWhen: January 6, 2027 11 AM to 1 PM\\nWhere: Ivy Tech, 50 W Fall Creek Pkwy, Indianapolis, IN 46208\\nBring your license.",
    "Your order is ready for pickup at Home Depot. 9 Yard Rd, Lebanon, IN 46052",
    "coffee tomorrow at 2?","lunch at noon Friday at the Main Street Diner","On Mon, Dec 21, 2026 at 9:14 AM Bob Smith wrote:\\n> See you 12/29 at 10am, 77 Oak St, Westfield","thanks!"
  ].map(x=>workParse(x,new Date(2026,11,21,12))))`)),eq=(x,w,t)=>{const d=Object.keys(w).filter(k=>x[k]!==w[k]);ok(!d.length,name+': paste, '+t+(d.length?' '+JSON.stringify(x):''))};
  eq(P[0],{date:'2026-12-23',start:'14:00',end:'15:30',place:'Panera Bread',address:'14753 Hazel Dell Pkwy, Noblesville, IN 46062',what:'Meet an agent'},'a text with a time range and a place');ok(/Jane Doe.*\(317\) 555-0201/.test(P[0].notes),name+': paste, the contact goes in the notes');
  eq(P[1],{date:'2027-01-06',start:'11:00',end:'13:00',place:'Ivy Tech',address:'50 W Fall Creek Pkwy, Indianapolis, IN 46208',what:'Training or class'},'an email uses the meeting day, not the day it was sent');
  eq(P[2],{date:'',start:'',place:'Home Depot',address:'9 Yard Rd, Lebanon, IN 46052',what:'Supply store'},'a store pickup text');
  eq(P[3],{date:'2026-12-22',start:'14:00',place:''},'tomorrow at 2');eq(P[4],{date:'2026-12-25',start:'12:00',place:'Main Street Diner'},'noon');eq(P[5],{date:'2026-12-29',start:'10:00',address:'77 Oak St, Westfield'},'a quoted reply');eq(P[6],{date:'',start:'',address:'',place:'',what:''},'nothing to find');
  await T(`S.cal.day=today();go('sched')`);await p.waitForTimeout(400);await p.click('.stickybar [data-a="o-work"]');await p.click('[data-wpaste]');await p.fill('#wptext','Hey, can we meet tomorrow 2-3:30pm at Panera Bread, 14753 Hazel Dell Pkwy, Noblesville, IN 46062? Jane Doe with Hoosier Realty 317-555-0201');await p.waitForTimeout(400);await shot('work-paste');
  await p.locator('.pbrow input[type="time"]').first().fill('14:30');await p.click('.pastedlg [data-x="1"]');await p.waitForTimeout(300);
  ok(await p.inputValue('#wk_s')==='14:30'&&await p.inputValue('#wk_t')==='15:30'&&await p.inputValue('#wk_p')==='Panera Bread'&&await p.inputValue('#wk_d')===await T('dDay(1)')&&/^14753 Hazel/.test(await p.inputValue('#wk_a')),name+': paste fills the form and keeps a changed time');await shot('work-pasted');await p.evaluate(()=>document.querySelectorAll('.overlay').forEach(x=>x.remove()));
  await T(`S.an={range:'all',q:'',insp:''};go('expenses')`);await p.waitForSelector('#milelogs');
  /* each person has their own log, and a drive is in exactly one of them */
  const logs=await T(`(async()=>{const f=dDay(-300),t=dDay(300),all=await expRows({},f,t),G=mileByPerson(all),one={};for(const x of OFF.inspectors)one[x.id]=(await expRows({insp:x.id},f,t)).filter(e=>e.cat==='mile').length;return {sum:G.reduce((n,g)=>n+g.rows.length,0),all:all.filter(e=>e.cat==='mile').length,G:G.map(g=>[g.id,g.rows.every(e=>e.insp===g.id),g.rows.length]),one}})()`);
  ok(logs.sum===logs.all&&logs.G.length===2&&logs.G.every(g=>g[1]&&logs.one[g[0]]===g[2]),name+': one log per person, every drive in exactly one');
  /* two inspectors on one job: both get the round trip, unless one rode along */
  const two=()=>T(`(async()=>{const r=(await expRows({},'0000-01-01','9999-12-31')).filter(e=>e.jobId==='demo-two');return r.map(e=>e.insp+':'+e.miles).sort().join()+'|'+new Set(r.map(e=>e.id)).size+'|'+(await expRows({insp:'demo-ins-2'},'0000-01-01','9999-12-31')).filter(e=>e.jobId==='demo-two').length})()`);
  await T(`(async()=>{const j=newJob(dDay(-2));Object.assign(j,{id:'demo-two',insp:'demo-ins-1',insps:['demo-ins-1','demo-ins-2'],miles:15,address:'3 Shared Ln',city:'Lebanon, IN',client:{name:'Two Drivers',phone:'',email:''}});await putO('jobs',j)})()`);
  ok(await two()==='demo-ins-1:30,demo-ins-2:30|2|1',name+': two inspectors, both get the round trip');
  await T(`rerender()`);await p.waitForTimeout(400);await p.evaluate(()=>{for(const d of document.querySelectorAll('details.exjobs'))d.open=true});await p.locator('#milelogs').scrollIntoViewIfNeeded();await shot('two-logs');
  await T(`(async()=>{S.job=JSON.parse(JSON.stringify(await DB.get('jobs','demo-two')));S.jobNew=false;S.jobDirty=false;go('job')})()`);await p.waitForSelector('.card.ck');await p.evaluate(()=>document.querySelectorAll('.card.ck.min [data-ckh]').forEach(h=>h.click()));await p.waitForSelector('#jdrove');await p.locator('#jdrove').evaluate(e=>e.scrollIntoView({block:'center'}));await shot('two-job');
  await p.click('#jdrove [data-id="demo-ins-2"]');await p.waitForTimeout(300);await p.click('#jdrove [data-id="demo-ins-1"]');await p.waitForTimeout(300);
  ok(await T('jDrivers(S.job).join()')==='demo-ins-1',name+': someone always drives');await T(`(async()=>{await putO('jobs',S.job);S.jobDirty=false})()`);ok(await two()==='demo-ins-1:30|1|0',name+': the one who rode along gets no miles');
  await T(`(async()=>{await DB.del('jobs','demo-two',true);S.an={range:'all',q:'',insp:''};go('expenses')})()`);await p.waitForSelector('#milelogs');await p.waitForTimeout(300);
  /* several people on one work appointment: picked names bold, the rest faded, everyone who drove gets the miles */
  await T(`S.cal.day=today();S.cal.mode='day';go('sched')`);await p.waitForTimeout(400);await p.click('.stickybar [data-a="o-work"]');await p.waitForSelector('#wk_w');
  const look=()=>p.evaluate(()=>[...document.querySelectorAll('.wkwho [data-ins]')].map(x=>{const c=getComputedStyle(x);return [x.classList.contains('on'),+c.fontWeight,+c.opacity]}));
  for(const b of await p.locator('.wkwho [data-ins].on').all())await b.click();await p.click('.wkwho [data-ins="demo-ins-2"]');let lk=await look();
  ok(!lk[0][0]&&lk[0][2]<.7&&lk[0][1]<700&&lk[1][0]&&lk[1][1]>=700&&lk[1][2]===1,name+': picked name bold, the other faded');ok(!(await p.locator('#wkdrove').count()),name+': one person, no Who drove');await shot('many-one');
  await p.click('.wkwho [data-ins="demo-ins-1"]');lk=await look();ok(lk.every(x=>x[0]&&x[1]>=700&&x[2]===1),name+': both picked, both bold');
  await p.fill('#wk_w','Training or class');await p.fill('#wk_p','Both go');await p.fill('#wk_d',await T('dDay(-1)'));await p.dispatchEvent('#wk_d','change');await p.fill('#wk_s','06:00');await p.dispatchEvent('#wk_s','change');await p.fill('#wk_m','20');
  await shot('many-two');await p.locator('#wkdrove').evaluate(e=>e.scrollIntoView({block:'center'}));await shot('many-drove');
  await p.click('[data-rep="weekly"]');await p.fill('#wk_u',await T('dDay(20)'));await p.click('.overlay button.primary:has-text("Save")');await p.waitForTimeout(500);if(await p.locator('.overlay button',{hasText:'Save anyway'}).count())await p.click('.overlay button:has-text("Save anyway")');await p.waitForTimeout(600);
  const both=()=>T(`(async()=>{const J=(await DB.all('jobs')).filter(x=>x.place==='Both go').sort((a,b)=>a.date.localeCompare(b.date)),r=(await expRows({},'0000-01-01','9999-12-31')).filter(e=>/^Both go/.test(e.vendor));return J.map(j=>jIns(j).length+(j.noDrive?'r':'')).join()+'|'+r.map(e=>e.insp+':'+e.miles).sort().join()+'|'+new Set(r.map(e=>e.id)).size})()`);
  ok(await both()==='2,2,2,2|demo-ins-1:20,demo-ins-2:20|2'||await both()==='2,2,2|demo-ins-1:20,demo-ins-2:20|2',name+': every repeat has both people, both get the miles');
  await T(`S.cal.day=dDay(-1);S.cal.mode='day';rerender()`);await p.waitForTimeout(500);await p.locator('#calbody').evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-150));await shot('many-day');
  ok(await p.locator('.tev.work.two').count()>0,name+': the calendar shows both colors');
  const openBoth=async()=>{await T(`(async()=>{const x=(await DB.all('jobs')).filter(x=>x.place==='Both go').sort((a,b)=>a.date.localeCompare(b.date))[0];workDialog(x).then(()=>rerender())})()`);await p.waitForSelector('#wkdrove')},saveAll=async()=>{await p.click('.overlay button.primary:has-text("Save")');await p.click('[data-x="later"]');await p.waitForTimeout(500);if(await p.locator('.overlay button',{hasText:'Save anyway'}).count())await p.click('.overlay button:has-text("Save anyway")');await p.waitForTimeout(600)};
  await openBoth();await p.click('[data-wdrove="demo-ins-1"]');await saveAll();ok(/^2r(,2r)+\|demo-ins-2:20\|1$/.test(await both()),name+': a rider gets no miles, on later dates too');
  await openBoth();await p.click('.wkwho [data-ins="demo-ins-2"]');await saveAll();ok(/^1(,1)+\|demo-ins-1:20\|1$/.test(await both()),name+': taking someone off works on later dates too');
  await T(`(async()=>{for(const x of (await DB.all('jobs')).filter(x=>x.place==='Both go'))await DB.del('jobs',x.id,true,false);S.cal.day=today();S.an={range:'all',q:'',insp:''};go('expenses')})()`);await p.waitForSelector('#milelogs');await p.waitForTimeout(300);
  await p.locator('#milelogs').scrollIntoViewIfNeeded();await p.evaluate(()=>scrollBy(0,250));await shot('work-logs');
  const [dl]=await Promise.all([p.waitForEvent('download',{timeout:8000}).catch(()=>null),p.click('#milelogs [data-id="demo-ins-2"]')]);if(!touch)ok(!!dl&&/Sam Rivera/.test(dl.suggestedFilename()),name+': the download is named for the person');
  await p.evaluate(()=>document.querySelectorAll('.overlay').forEach(x=>x.remove()));
  /* repeats: 6 Fridays, change one, change later ones, stop, delete */
  await T(`S.cal.day=today();go('sched')`);await p.waitForTimeout(400);
  const ser=()=>T(`(async()=>(await DB.all('jobs')).filter(x=>x.place==='Repeat bank').sort((a,b)=>a.date.localeCompare(b.date)).map(x=>({id:x.id,d:x.date,m:x.rtMiles,s:x.start,rep:x.rep,i:x.insp,dirty:x.calDirty})))()`);
  const save=async()=>{await p.click('.overlay button.primary:has-text("Save")');await p.waitForTimeout(400);const a=p.locator('.overlay button',{hasText:'Save anyway'});if(await a.count()){await a.click();await p.waitForTimeout(600)}};
  const D=n=>T(`dDay(${n})`),openId=async id=>{await T(`(async()=>{workDialog(await DB.get('jobs','${id}')).then(()=>rerender())})()`);await p.waitForSelector('#wk_w')};
  await p.click('.stickybar [data-a="o-work"]');await p.waitForSelector('#wk_w');await p.fill('#wk_w','Bank or post office');await p.click('.overlay [data-ins="demo-ins-2"]');await p.fill('#wk_d',await D(1));await p.dispatchEvent('#wk_d','change');await p.fill('#wk_s','06:00');await p.dispatchEvent('#wk_s','change');
  await p.fill('#wk_p','Repeat bank');await p.fill('#wk_m','8');await p.click('[data-rep="weekly"]');await p.fill('#wk_u',await D(36));await p.locator('[data-rep="weekly"]').scrollIntoViewIfNeeded();await shot('work-repeat');await save();
  let q=await ser();const want=[];for(let k=0;k<6;k++)want.push(await D(1+7*k));ok(JSON.stringify(q.map(x=>x.d))===JSON.stringify(want)&&q.every(x=>x.m===8&&x.i==='demo-ins-2'&&x.dirty),name+': weekly repeat makes every date with its miles');
  await openId(q[1].id);await p.fill('#wk_m','11');await p.click('.overlay button.primary:has-text("Save")');await p.waitForSelector('[data-x="one"]');await shot('work-scope');await p.click('[data-x="one"]');await p.waitForTimeout(500);if(await p.locator('.overlay button',{hasText:'Save anyway'}).count())await p.click('.overlay button:has-text("Save anyway")');await p.waitForTimeout(500);
  q=await ser();ok(q.map(x=>x.m).join()==='8,11,8,8,8,8',name+': change only this one');
  await openId(q[2].id);await p.fill('#wk_n','deposit');await p.fill('#wk_m','9');await p.click('.overlay button.primary:has-text("Save")');await p.click('[data-x="later"]');await p.waitForTimeout(500);if(await p.locator('.overlay button',{hasText:'Save anyway'}).count())await p.click('.overlay button:has-text("Save anyway")');await p.waitForTimeout(600);
  q=await ser();ok(q.map(x=>x.m).join()==='8,11,9,9,9,9',name+': change this and later ones, earlier ones stay');
  await openId(q[3].id);await p.click('[data-rep="biweekly"]');await p.click('.overlay button.primary:has-text("Save")');await p.waitForTimeout(300);await p.click('.overlay button:has-text("Change")');await p.waitForTimeout(500);if(await p.locator('.overlay button',{hasText:'Save anyway'}).count())await p.click('.overlay button:has-text("Save anyway")');await p.waitForTimeout(600);
  q=await ser();ok(q.map(x=>x.d).join()===[0,1,2,3,5].map(k=>want[k]).join(),name+': change to every other week from one date on');
  await openId(q[3].id);await p.click('[data-del]');await p.click('[data-x="later"]');await p.waitForTimeout(700);q=await ser();ok(q.length===3,name+': delete this and later ones, earlier ones stay');
  await p.click('.undobar button');await p.waitForTimeout(700);ok((await ser()).length===5,name+': one Undo brings them all back');await openId((await ser())[3].id);await p.click('[data-del]');await p.click('[data-x="one"]');await p.waitForTimeout(700);ok((await ser()).length===4,name+': delete only this one');
  ok(await T(`(()=>{const n=r=>workDates(r).length;return n({date:'2026-12-21',rep:'weekly'})===52&&n({date:'2026-12-21',rep:'monthly'})===12&&n({date:'2026-12-21',rep:'weekly',repUntil:'2040-01-01'})<=105&&n({date:'2026-12-21',rep:''})===0})()`),name+': no end date means a year, never more than two');
  await p.evaluate(()=>document.querySelectorAll('.undobar').forEach(x=>x.remove()));await T(`S.route={day:today(),who:''};go('route')`);await p.waitForTimeout(500);
  await T(`go('sched');S.cal.mode='day';S.cal.day=today();rerender()`);await p.waitForTimeout(500);
  await p.evaluate(()=>{const c=document.querySelector('.tcol.today'),r=c.getBoundingClientRect();c.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:r.left+5,clientY:r.top+20}))});await p.waitForTimeout(500);
  ok(await p.locator('.slotbar [data-v="work"]').count()===1,name+': tapping an empty hour offers a work appointment');
  if(await p.locator('.slotbar [data-v="work"]').count()){await p.click('.slotbar [data-v="work"]');await p.waitForSelector('[data-wpast]');await p.locator('[data-wpast]',{hasText:'Home Depot'}).click();ok(await p.inputValue('#wk_m')==='18.4',name+': a past place fills in its miles')}
  await ctx.close()}));
await b.close();srv.close();if(bad.length){console.log('\nFAILED:\n'+bad.join('\n'));process.exit(1)}console.log('\nAll work appointment checks passed');
