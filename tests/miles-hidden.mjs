// "Miles from the office" is on the booking screen only while a Google Maps key is saved (Jacob 2026-12-29).
// Hiding it must not lose miles already on a job, its travel fee or its mileage log rows, and a saved key brings it back.
// Run: node build-beta.mjs && node tests/miles-hidden.mjs   (SHOTS=folder saves pictures)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
for(const size of ['phone','tablet','pc']){const p=await open(size),T=p.T;
  const box=()=>p.locator('#app [data-j="miles"]').count(),get=()=>p.locator('#app [data-a="o-miles"]').count();
  const openJob=async()=>{await T(`(async()=>{S.stack=[{view:'home',sec:0}];S.view='job';S.jobNew=false;S.jobDirty=false;S.job=JSON.parse(JSON.stringify(await DB.get('jobs','t-miles')));await render()})()`);await p.waitForTimeout(150)};
  const key=async k=>T(`(async()=>{OFF.mapsKey=${JSON.stringify(k)};await saveOff()})()`);
  await key('');
  // a new booking
  await T(`(async()=>{S.stack=[{view:'home',sec:0}];S.job=newJob(today());S.jobNew=true;S.view='job';await render()})()`);
  ok(!await box()&&!await get()&&!await p.locator('#jmilesnote').count(),size+': no key, new booking has no miles box, button or note');
  ok(await p.locator('#app [data-j="address"]').count()===1&&await p.locator('#app [data-j="yearBuilt"]').count()===1&&await p.locator('#app [data-j="travelManual"]').count()===1,size+': address, year built and travel fee by hand are still there');
  await p.shot('without-key','[data-ck="prop"]');
  await key('   ');await T('rerender()');ok(!await box(),size+': spaces are not a key');
  // a job that already has miles, two inspectors
  await key('');
  await T(`(async()=>{OFF.mileJobs=true;await saveOff();const j=newJob(today());Object.assign(j,{id:'t-miles',address:'9 Far Rd',city:'Seymour, IN 47274',miles:'45',insps:OFF.inspectors.slice(0,2).map(x=>x.id),insp:OFF.inspectors[0].id});await DB.put('jobs',j)})()`);
  const fee=()=>T(`(async()=>{const j=await DB.get('jobs','t-miles');return [String(j.miles),jobTravel(j),(await expRows({},today(),today())).filter(e=>e.jobId==='t-miles').map(e=>e.miles).join()].join('|')})()`);
  const before=await fee();await openJob();
  ok(!await box(),size+': no key, saved job hides the box');
  ok((await p.locator('#jsum').textContent()).includes('(45 mi)'),size+': its miles still show on the Travel line');
  ok(await p.locator('#jdrove').count()===1,size+': Who drove stays on a job that has miles');
  await p.locator('#app [data-j="yearBuilt"]').evaluate(e=>{e.value='1990';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))});
  await p.locator('#app [data-a="o-jsave"]').first().evaluate(e=>e.click());
  await p.getByRole('button',{name:'Book anyway'}).click({timeout:4000}).catch(()=>{});await p.waitForTimeout(600); // asked only when the inspector is busy at that time
  ok(await T(`DB.get('jobs','t-miles').then(j=>String(j.yearBuilt))`)==='1990',size+': the job saved');
  ok(await fee()===before&&before.startsWith('45|')&&before.endsWith('|90,90'),size+': saving keeps miles, travel fee and mileage log',before+' / '+await fee());
  await T(`(async()=>{const j=await DB.get('jobs','t-miles');j.miles='';await DB.put('jobs',j)})()`);await openJob();
  ok(!await p.locator('#jdrove').count(),size+': no key and no miles, Who drove is hidden too');
  // the key brings it back, with the miles that were saved
  await T(`(async()=>{const j=await DB.get('jobs','t-miles');j.miles='45';await DB.put('jobs',j)})()`);await key('AIzaTEST');await openJob();
  ok(await box()===1&&await get()===1&&await p.locator('#app [data-j="miles"]').inputValue()==='45',size+': with a key the box is back with the saved miles');
  await T(`(async()=>{S.stack=[{view:'home',sec:0}];S.job=newJob(today());S.jobNew=true;S.view='job';await render()})()`);
  await p.shot('with-key','[data-ck="prop"]');await key('');}
await done();
