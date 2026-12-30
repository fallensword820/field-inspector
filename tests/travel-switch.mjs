// "Travel fee by distance" On/Off in More > Booking and prices (Jacob 2026-12-30).
// Off: new bookings and quotes get no travel fee from miles, by hand still works, and jobs already booked keep their price.
// Run: node build-beta.mjs && node tests/travel-switch.mjs   (SHOTS=folder saves pictures)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async size=>{const p=await open(size),T=p.T;
  const set=async()=>{await T(`(async()=>{S.stack=[{view:'home',sec:0}];S.view='menu';await render();mgOpen('booking',null,1)})()`);await p.locator('[data-a="o-travon"]').first().waitFor()};
  const sw=v=>p.locator(`[data-a="o-travon"][data-v="${v}"]`),type=async(k,v)=>{await p.locator(`#app [data-j="${k}"]`).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},v);await p.waitForTimeout(100)};
  const sum=()=>p.locator('#jsum').textContent(),tr=()=>T('jobTravel(S.job)');
  const fresh=async()=>{await T(`(async()=>{S.stack=[{view:'home',sec:0}];S.job=newJob(today());S.jobNew=true;S.jobDirty=false;S.view='job';await render()})()`)};
  await T(`(async()=>{OFF.mapsKey='AIzaTEST';await saveOff();const j=newJob(today());Object.assign(j,{id:'t-old',address:'9 Far Rd',miles:'45'});await DB.put('jobs',j);const k=newJob(today());Object.assign(k,{id:'t-blank',address:'8 Far Rd'});await DB.put('jobs',k)})()`);
  await set();const card=p.locator('.card',{has:p.locator('[data-a="o-travon"]')});
  ok(await sw('1').getAttribute('aria-pressed')==='true'&&await card.locator('[data-off^="tiers."]').count()>0,size+': starts on, with the fee table');
  const h=await sw('').boundingBox();ok(h.height>=40&&h.width>=40,size+': button is big enough to tap',JSON.stringify(h));
  await p.shot('settings-on','.card:has([data-a="o-travon"])');
  await sw('').click();await p.waitForTimeout(300);
  ok(await T('OFF.travelOff')===true&&await sw('').getAttribute('aria-pressed')==='true',size+': tap Off turns it off');
  ok(!await card.locator('[data-off^="tiers."],[data-off="stepFee"]').count()&&await card.locator('[data-off="address"]').count()===1,size+': table hidden, office address stays');
  ok(await T(`DB.get('settings','office').then(o=>o.travelOff===true&&o.tiers.length===3)`),size+': saved, and the fees are kept');
  ok(await T(`document.documentElement.scrollWidth<=innerWidth+1`),size+': nothing runs off the side');
  await p.shot('settings-off','.card:has([data-a="o-travon"])');
  await fresh();await type('miles','45');
  ok(await tr()===0&&!/Travel/.test(await sum()),size+': new booking, 45 miles, no travel fee or Travel line');
  const box=()=>p.locator('#app [data-j="travelManual"]').count(),mbox=()=>p.locator('#app [data-j="miles"]').count();
  ok(!await box()&&!/travel fee/i.test(await p.locator('#app').textContent())&&await p.locator('#app [data-j="priceManual"]').count()===1,size+': booking screen says nothing about a travel fee');
  await p.shot('booking-off','[data-ck="svc"]');
  await T(`(async()=>{OFF.mapsKey='';S.job.miles='';await rerender()})()`);ok(!await mbox()&&!/miles|travel/i.test(await p.locator('#app').textContent()),size+': without a Maps key nothing about miles either');
  await T(`(async()=>{OFF.mapsKey='AIzaTEST';S.job.miles=45;S.job.services.push({id:'x-t',name:'Travel',price:60});await rerender()})()`);
  ok(await T('jobTotal(S.job)')===460&&await T(`jobLines(S.job).some(l=>l.n==='Travel'&&l.v===60)`),size+': travel added with + Other item is charged and on the invoice');
  await T(`(async()=>{S.job.services.pop();S.job.travelManual=60;await rerender()})()`);ok(await box()===1&&await tr()===60&&/Travel.*set by hand.*\$60/.test(await sum())&&!/fee table/.test(await sum()),size+': a fee typed by hand counts');
  ok(await T(`jobTravel(await DB.get('jobs','t-old'))`.replace(/^/,'(async()=>').replace(/$/,')()'))===75,size+': job already booked keeps its $75');
  const openJ=id=>T(`(async()=>{S.stack=[{view:'home',sec:0}];S.job=JSON.parse(JSON.stringify(await DB.get('jobs','${id}')));S.jobNew=false;S.jobDirty=false;S.view='job';await render()})()`);
  await openJ('t-old');ok(/Travel \(45 mi\)\$75/.test(await sum()),size+': and still shows it');ok(await box()===1,size+': with its travel fee box');
  await type('miles','50');ok(await tr()===75,size+': correcting its miles keeps the fee');
  await openJ('t-blank');await type('miles','45');ok(await tr()===0,size+': older booking whose miles come in while off gets no fee');
  // quotes, and booking them
  await T(`(async()=>{S.stack=[{view:'home',sec:0}];S.job=await newQuote();S.job.client.name='Quote Test';S.jobNew=true;S.view='quote';await render()})()`);await type('miles','45');
  ok(await tr()===0&&!/Travel/.test(await sum()),size+': new quote has no travel fee');
  ok(!await box()&&await mbox()===1,size+': nor the travel fee box');await T(`(async()=>{OFF.mapsKey='';await rerender()})()`);ok(!await mbox()&&await p.locator('#app [data-j="sqft"]').count()===1,size+': nor miles without a Maps key');await T(`(async()=>{OFF.mapsKey='AIzaTEST';await rerender()})()`);
  await T('qBook(S.job)');await p.waitForTimeout(300);ok(await T('S.job.kind')!=='quote'&&await tr()===0,size+': nor the job booked from it');
  await T(`(async()=>{const q=await newQuote();delete q.noTravel;q.miles=45;q.client.name='Old Quote';await qBook(q)})()`);await p.waitForTimeout(300);
  ok(await tr()===75,size+': a quote given with a travel fee is booked at that price');
  // on again
  const off=await T(`(async()=>{const j=newJob(today());j.id='t-off';j.miles=45;await DB.put('jobs',j);return j.noTravel})()`);
  await set();await sw('1').click();await p.waitForTimeout(300);
  ok(await card.locator('[data-off^="tiers."]').count()===6,size+': On brings the same table back');
  ok(off&&await T(`(async()=>jobTravel(await DB.get('jobs','t-off')))()`)===0,size+': job booked while off keeps its price');
  await fresh();await type('miles','45');ok(await tr()===75&&/Travel \(45 mi\)\$75/.test(await sum()),size+': new bookings get the fee again');ok(await box()===1,size+': and the box is back');
  await p.shot('booking-on','[data-ck="svc"]');}));
await done();
