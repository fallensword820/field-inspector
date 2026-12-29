// "Still needed" list on bookings: what is missing, tapping to it, not needed, the Schedule line, the setting.
// Run: node build-beta.mjs && node tests/still-needed.mjs   (SHOTS=<folder> also saves screenshots, HC=1 in Outdoor colors)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8871,SHOTS=process.env.SHOTS||'',bad=[];
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.css':'text/css','.wasm':'application/wasm'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)bad.push(t)};
const b=await chromium.launch();
await Promise.all([['phone',{width:412,height:860},true],['pc',{width:1540,height:950},false]].map(async([name,vp,touch])=>{
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:SHOTS?2:1,timezoneId:'America/Indiana/Indianapolis',...(touch?{hasTouch:true,isMobile:true}:{})});
  await ctx.addInitScript(h=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1')},PIN);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>r.abort());
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>bad.push(name+' page error: '+e.message));
  await p.goto(`http://localhost:${PORT}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});
  const T=s=>p.evaluate(s=>window.__T(s),s),shot=async n=>{if(SHOTS){await p.waitForTimeout(400);await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.screenshot({path:`${SHOTS}/${n}-${name}.png`})}};
  for(let k=0;k<120;k++){if(await T(`(async()=>!!document.querySelector('#calbody')&&!!(await DB.get('inspections','demo-insp-2')))()`))break;/* #calbody: the app has drawn its opening screen, and won't draw it over the test's */await p.waitForTimeout(250)}
  const tap=async s=>{const l=p.locator(s).first();await l.scrollIntoViewIfNeeded();await(touch?l.tap():l.click());await p.waitForTimeout(350)};
  const chips=async()=>(await p.locator('#jneed .needc').allInnerTexts()).map(x=>x.replace(/\s*›\s*$/,'')).join('|'),card=()=>p.locator('#jneed').innerText();
  const open=async(id,isNew)=>{await T(`(async()=>{S.stack=[];S.view='home';S.job=JSON.parse(JSON.stringify(await DB.get('jobs','${id}')));S.jobNew=${!!isNew};S.jobDirty=false;S.accNote=false;return go('job')})()`);await p.waitForSelector('.card[data-ck="when"]');await p.waitForTimeout(400)};
  const save=async()=>{await tap('[data-a="o-jsave"]');await p.waitForTimeout(500)};
  await T(`(async()=>{for(const j of await DB.all('jobs'))if(!String(j.id).startsWith('_'))await DB.del('jobs',j.id);OFF.mapsKey='';delete OFF.need;await saveOff();const sv=OFF.services[0];
    const J=(id,o)=>putO('jobs',{...newJob(dDay(1)),id,water:'public',sewer:'public',loan:'Cash',insp:'demo-ins-1',start:'09:00',dur:180,address:'12 Elm St',city:'Lebanon, IN',services:[{id:sv.id,name:sv.name,price:sv.price}],client:{name:'Pat Example',phone:'555-0100',email:''},realtor:{name:'Ann Agent',phone:'',email:''},...o});
    await J('n1',{});await J('n2',{start:'13:00',address:'34 Oak St',client:{name:'Lee',phone:'5',email:'lee@example.com'},realtor:{},access:{how:'supra'},utils:{how:'on'},agree:{name:'Lee',at:Date.now()}});
    await J('hold',{date:dDay(2),hold:true});await J('past',{date:dDay(-2)});await J('cx',{date:dDay(3),status:'cancelled'});
    await J('visit',{date:dDay(4),visit:true,services:[],realtor:{}})})()`);
  await open('n1');
  ok(await chips()==='Access confirmed|Utilities on|Client email|Agent phone or email|Signed agreement',name+': lists what is missing ('+await chips()+')');
  ok(/Still needed \(5\)/.test(await card())&&/tomorrow/i.test(await card()),name+': count, and says the inspection is tomorrow');
  ok(await p.evaluate(()=>{const n=document.querySelector('#jneed').getBoundingClientRect(),w=document.querySelector('.card[data-ck="when"]').getBoundingClientRect();return n.bottom<=w.top&&document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('.needc')].every(x=>x.getBoundingClientRect().right<=n.right)}),name+': above When, and it fits');
  if(touch)ok(await p.evaluate(()=>[...document.querySelectorAll('.needc')].every(x=>x.getBoundingClientRect().height>=44)),name+': big enough to tap');
  await shot('1-list');
  await tap('.needc[data-k="email"]');
  ok(await p.evaluate(()=>document.activeElement.dataset.j==='client.email'&&!document.activeElement.closest('.card').classList.contains('min')),name+': tapping Client email opens the card with the cursor in the box');await shot('2-email');
  await p.keyboard.type('pat@example.com');await p.waitForTimeout(400);
  ok(!/Client email/.test(await chips())&&await p.inputValue('[data-j="client.email"]')==='pat@example.com'&&await p.evaluate(()=>document.activeElement.dataset.j==='client.email'),name+': it leaves the list while typing, and typing is not disturbed');
  await tap('.needc[data-k="access"]');await tap('[data-a="o-acc"][data-v="code"]');ok(/Door or lockbox code/.test(await chips())&&!/Access confirmed/.test(await chips()),name+': access by code asks for the code');await shot('3-access');
  await tap('.needc[data-k="code"]');ok(await p.evaluate(()=>document.activeElement.id==='jaccnote'),name+': and opens the note for it');await p.keyboard.type('4417');await p.waitForTimeout(400);ok(!/code/.test(await chips()),name+': code typed, gone');
  await tap('[data-nd="utils"][data-v="off"]');ok(/some are off/.test(await chips()),name+': utilities partly off stays on the list');await p.fill('[data-j="utils.note"]','Gas off');await tap('[data-nd="utils"][data-v="on"]');ok(!/Utilit/.test(await chips()),name+': all on, gone');
  await tap('#jneed [data-nd="pick"]');await tap('.needc[data-k="agent"]');await shot('4-not-needed');await tap('#jneed [data-nd="pick"]');
  ok(await chips()==='Signed agreement'&&/Not needed here: agent phone or email/i.test(await card()),name+': marked as not needed');
  await save();
  const J=await T(`(async()=>JSON.stringify(await DB.get('jobs','n1')))()`).then(JSON.parse);ok(J.needSkip.agent&&J.utils.how==='on'&&J.access.note==='4417'&&/Utilities all on/.test(JSON.stringify(J.log)),name+': saved, and in the change history');
  await open('n1');ok(await chips()==='Signed agreement',name+': the same after opening again');
  await T(`(async()=>{const j=await DB.get('jobs','n1');j.esign={token:'t',to:'pat@example.com',sentAt:Date.now()};await putO('jobs',j)})()`);await open('n1');ok(await chips()==='Agreement sent, not signed yet',name+': says when the agreement was sent');
  await open('n2');ok(/Nothing is missing/.test(await card()),name+': a complete booking says so');await shot('5-complete');
  for(const id of ['hold','past','cx']){await open(id);ok(await p.locator('#jneed').count()===0,name+': no list on '+id)}
  await open('visit');ok(await chips()==='Access confirmed|Client email',name+': a property visit needs less ('+await chips()+')');
  await open('n1',true);ok(await p.evaluate(()=>{const n=document.querySelector('#jneed');return n.getBoundingClientRect().top>document.querySelector('.card[data-ck="insp"]').getBoundingClientRect().top})&&!/greement/.test(await card()),name+': on a new booking it sits at the bottom, without the agreement');
  await T(`(async()=>{const j=newJob(dDay(5));S.stack=[];S.view='home';S.job=j;S.jobNew=true;S.jobDirty=false;return go('job')})()`);await p.waitForTimeout(500);ok(/Address/.test(await chips())&&/Client name/.test(await chips()),name+': an empty new booking lists what to ask');await p.locator('#jneed').scrollIntoViewIfNeeded();await shot('6-new');
  /* another device's copy: utilities and a typed note are combined */
  ok(await T(`(()=>{const b={id:'x',date:'2027-01-01',start:'09:00'},r=OM.merge(b,{...b,utils:{how:'on',at:1}},{...b,start:'10:00',needSkip:{email:true}},true);return r.utils.how==='on'&&r.start==='10:00'&&r.needSkip.email})()`),name+': changes from two devices are combined');
  await T(`(async()=>{const j=await DB.get('jobs','n1');delete j.access;delete j.utils;delete j.esign;await putO('jobs',j);S.stack=[];S.jobDirty=false;S.view='home';S.cal={mode:'day',day:dDay(1),who:'',cx:true};return go('sched')})()`);await p.waitForSelector('#calbody');await p.waitForTimeout(700);
  const nl=await p.locator('.needline').allInnerTexts();ok(nl.length===1&&nl[0]==='Still needed: access confirmed, utilities on, signed agreement',name+': line under the job on the Schedule ('+nl.join('/')+')');
  if(await p.locator('.needline').count()){await p.evaluate(()=>document.querySelector('.needline').scrollIntoView({block:'center'}));await shot('7-schedule')}
  await T(`(S.stack=[],mgOpen('booking','need'))`);await p.waitForSelector('#st-need');await p.waitForTimeout(700);await tap('#st-need [data-k="utils"]');await tap('#st-need [data-k="paid"]');await shot('8-setting');await p.waitForTimeout(600);
  ok(await T(`(async()=>{const o=await DB.get('settings','office');return o.need.utils===false&&o.need.paid===true})()`),name+': the setting is saved');
  await open('n1');ok(!/Utilities/.test(await chips())&&/Payment/.test(await chips()),name+': and changes the list');
  await ctx.close()}));
await b.close();srv.close();if(bad.length){console.log('\nFAILED:\n'+bad.join('\n'));process.exit(1)}console.log('\nAll Still needed checks passed');
