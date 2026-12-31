// "Home age add-on" On/Off in More > Booking and prices (Jacob 2026-12-31).
// Off: new bookings and quotes get no age add-on, and anything already booked or quoted keeps its price.
// Run: node build-beta.mjs && node tests/age-switch.mjs   (SHOTS=folder saves pictures)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async size=>{const p=await open(size),T=p.T,n=t=>size+': '+t;
  const set=async()=>{await T(`(async()=>{S.stack=[{view:'home',sec:0}];S.view='menu';await render();mgOpen('booking',null,1)})()`);await p.locator('[data-a="o-ageon"]').first().waitFor()};
  const sw=v=>p.locator(`[data-a="o-ageon"][data-v="${v}"]`),card=p.locator('.card',{has:p.locator('[data-a="o-ageon"]')}),sum=()=>p.locator('#jsum').textContent(),fee=()=>T('jobAgeFee(S.job)');
  const type=async v=>{await p.locator('#app [data-j="yearBuilt"]').evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},v);await p.waitForTimeout(80)};
  const fresh=()=>T(`(async()=>{S.stack=[{view:'home',sec:0}];S.job=newJob(today());S.jobNew=true;S.jobDirty=false;S.view='job';await render()})()`),openJ=id=>T(`(async()=>{S.stack=[{view:'home',sec:0}];S.job=JSON.parse(JSON.stringify(await DB.get('jobs','${id}')));S.jobNew=false;S.jobDirty=false;S.view='job';await render()})()`);
  await T(`(async()=>{OFF.ageTiers=[{age:30,fee:25},{age:80,fee:60}];OFF.sqftTiers=[{sqft:1000,fee:0},{sqft:3000,fee:40}];await saveOff();for(const [id,y] of [['a-old',1978],['a-blank','']]){const j=newJob(today());Object.assign(j,{id,address:'9 Far Rd',yearBuilt:y});await DB.put('jobs',j)}})()`);
  await set();ok(await sw('1').getAttribute('aria-pressed')==='true'&&await card.locator('[data-off^="ageTiers."]').count()===4,n('starts on, with his ages'));
  const h=await sw('').boundingBox();ok(h.height>=40&&h.width>=40,n('button big enough'),JSON.stringify(h));await p.shot('settings-on','.card:has([data-a="o-ageon"])');
  await sw('').click();await p.waitForTimeout(300);
  ok(await sw('').getAttribute('aria-pressed')==='true'&&!await card.locator('[data-off^="ageTiers."],[data-a="o-aadd"]').count(),n('Off hides the ages'));
  ok(await T(`DB.get('settings','office').then(o=>o.ageOff===true&&o.ageTiers.length===2)`),n('saved, ages kept'));ok(await p.locator('[data-off^="sqftTiers."]').count()>0,n('size add-on untouched'));
  ok(await T('document.documentElement.scrollWidth<=innerWidth+1'),n('nothing runs off the side'));await p.shot('settings-off','.card:has([data-a="o-ageon"])');
  await fresh();const t0=await T('jobTotal(S.job)');await type('1940');await T(`S.job.sqft=2000;rerender()`);await p.waitForTimeout(200);
  ok(await fee()===0&&await T('jobTotal(S.job)')===t0+40&&!/Home age/.test(await p.locator('#app').textContent()),n('new booking: no age charge, size still counts'),await sum());await p.shot('booking-off','[data-ck="svc"]');
  ok(await T(`jobLines(S.job).every(l=>!/Home age/.test(l.n))`),n('nor on the invoice'));
  await openJ('a-old');ok(await fee()===25,n('job already booked keeps its $25'));await type('');await type('1');await type('19');await type('1968');ok(await fee()===25,n('retyping its year keeps the add-on'),await fee());
  await openJ('a-blank');await type('1');await type('1940');ok(await fee()===0,n('older booking whose year comes in while off gets none'));
  await T(`(async()=>{S.stack=[{view:'home',sec:0}];S.job=await newQuote();S.job.client.name='Quote Test';S.jobNew=true;S.view='quote';await render()})()`);await type('1940');ok(await fee()===0,n('new quote: none'));
  await T('qBook(S.job)');await p.waitForTimeout(300);ok(await T('S.job.kind')!=='quote'&&await fee()===0,n('nor the job booked from it'));
  await T(`(async()=>{const q=await newQuote();delete q.noAge;q.yearBuilt=1940;q.client.name='Old Quote';await qBook(q)})()`);await p.waitForTimeout(300);ok(await fee()===60,n('a quote given with the add-on is booked at that price'),await fee());
  await T(`(async()=>{const j=newJob(today());j.id='a-off';j.yearBuilt=1940;await DB.put('jobs',j)})()`);
  await set();await sw('1').click();await p.waitForTimeout(300);ok(await card.locator('[data-off^="ageTiers."]').count()===4,n('On brings the same ages back'));
  await openJ('a-off');ok(await fee()===0,n('job booked while off keeps its price'));await fresh();await type('1940');ok(await fee()===60&&/60/.test(await p.locator('#app [data-ck="svc"]').textContent()),n('new bookings get it again'));}));
await done();
