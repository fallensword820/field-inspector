// More > Loan and utilities: questions on or off, the buttons, what each loan type asks, which service Yes adds (Jacob 2026-12-29). Code: src/app/07j-water-sewer-loan.js, 07g-access-buttons.js
// Run: node build-beta.mjs && node tests/loan-settings.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async size=>{const p=await open(size),T=p.T,touch=size!=='pc';
  const tap=async s=>{const l=p.locator(s).first();await l.scrollIntoViewIfNeeded();await(touch?l.tap():l.click());await p.waitForTimeout(350)};
  const q=k=>p.locator(`[data-wslq="${k}"]`).count(),names=g=>p.locator(`#j${g} .seg button:not(.abed)`).allInnerTexts().then(x=>x.join('|')),chips=()=>p.locator('#jneed').innerText();
  const page=async()=>{await T(`(async()=>{S.job=null;S.stack=[{view:'home',sec:0}];S.view='menu';await render();await mgOpen('loanutil')})()`);await p.locator('#st-wloan').waitFor();await p.waitForTimeout(400)};
  const job=async o=>{await T(`(async()=>{S.stack=[{view:'home',sec:0}];S.abEdit='';S.job={...newJob(dDay(2)),id:'w1',insp:'demo-ins-1',address:'12 Elm St',client:{name:'Pat',phone:'5',email:'p@example.com'},services:[{id:'svc-home',name:'Home inspection',price:400}],...${JSON.stringify(o||{})}};S.jobNew=true;S.jobDirty=true;S.accNote=false;S.view='job';Object.assign(ckOpen(),{access:1,svc:1});await render()})()`);await p.waitForTimeout(400)};
  const tot=()=>T('jobTotal(S.job)'),svcs=()=>T(`S.job.services.map(x=>x.name).join('|')`);
  await T(`(async()=>{for(const k of ['need','asks','askSvc','loanBtns','waterBtns','sewerBtns','utBtns'])delete OFF[k];OFF.discounts=[];OFF.services=[{id:'svc-home',name:'Home inspection',price:400},{id:'t1',name:'Termite / WDI',price:75},{id:'bug',name:'Pest check',price:60},{id:'w9',name:'Water testing',price:125}];await saveOff()})()`);
  /* found from More */
  await p.show('menu');ok(await p.locator('.mgg[data-g="loanutil"]').count()===1,size+': its own page in More');await tap('.mgg[data-g="loanutil"]');await p.locator('#st-wloan').waitFor();
  ok(await p.locator('#st-wwater').count()+await p.locator('#st-wsewer').count()+await p.locator('#st-wutils').count()+await p.locator('#st-wsvc').count()===4,size+': all the cards are there');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&['#st-wloan','#st-wwater','#st-wsewer','#st-wutils','#st-wsvc'].every(s=>{const c=document.querySelector(s),r=c.getBoundingClientRect().right;return [...c.querySelectorAll('*')].every(x=>x.getBoundingClientRect().right<=r+1)})),size+': everything fits');
  ok(await p.evaluate(()=>{const i=[...document.querySelectorAll('[id]')].map(x=>x.id);return new Set(i).size===i.length}),size+': no doubled ids');
  ok(/VA/.test(await p.locator('#st-wsvc').innerText())&&/FHA, USDA, VA/.test(await p.locator('#st-wsvc').innerText()),size+': says which loans ask');
  await p.shot('4-settings-loan','#st-wloan');await p.shot('5-settings-water','#st-wwater');await p.shot('6-settings-questions','#st-wsvc');
  /* what a loan type asks */
  await tap('[data-abf="wdi"][data-id="FHA"]');ok(await p.locator('[data-abf="free"][data-id="FHA"]').count()===1&&!(await p.locator('[data-abf="free"][data-id="FHA"]').isChecked()),size+': FHA can ask about a WDI too, not free by itself');
  await tap('[data-abf="free"][data-id="VA"]');await tap('[data-abf="well"][data-id="USDA"]');
  ok(/FHA, VA/.test(await p.locator('#st-wsvc').innerText()),size+': the questions card follows');
  /* a new loan type, a renamed one, a removed one */
  await tap('#st-wloan [data-ab="add"]');await p.fill('#abnew','INHP');await p.locator('[data-abnf="well"]').check();await tap('.dialog .primary');
  await p.fill('[data-abn="Cash"]','Cash buyer');await p.locator('[data-abn="Cash"]').blur();await p.waitForTimeout(300);
  await tap('[data-ab="del"][data-id="Conventional"]');ok(await p.locator('[data-abn="Conventional"]').count()===1,size+': one tap on × removes nothing');await p.waitForTimeout(500);await tap('[data-ab="del"][data-id="Conventional"]');
  ok(await p.locator('[data-abn="Conventional"]').count()===0,size+': a double tap does');
  /* which service Yes adds */
  await p.selectOption('[data-wssvc="wdi"]','bug');await p.waitForTimeout(400);
  await job({water:'well'});ok(await names('loan')==='Cash buyer|FHA|USDA|VA|INHP',size+': the booking has the new buttons ('+await names('loan')+')');
  await tap('#jloan [data-v="FHA"]');ok(await q('wdi')===1&&await q('well')===2,size+': FHA asks both now');await tap('[data-wslq="wdi"] [data-wsl="yes"]');
  ok(/Pest check/.test(await svcs())&&await tot()===460&&await q('wdi')===0,size+': Yes adds the picked service, at its price');
  await tap('#jloan [data-v="USDA"]');ok(await q('well')===0&&/Pest check/.test(await svcs()),size+': USDA stopped asking; a paid WDI stays when the loan changes');
  await tap('#jloan button:has-text("INHP")');ok(await q('well')===2&&/INHP loan with a private well/.test(await p.locator('[data-wslq="well"]').first().innerText()),size+': the new loan type asks');
  await job();await tap('#jloan [data-v="VA"]');await tap('[data-wslq="wdi"] [data-wsl="yes"]');ok(await tot()===460,size+': VA not free any more');
  await job({loan:'Conventional'});ok(/Conventional/.test(await names('loan'))&&await p.locator('#jloan .on').innerText()==='Conventional',size+': a booking keeps a removed loan type');
  /* the same list from the booking */
  await tap('[data-ab="edit"][data-g="water"]');await tap('[data-abox="water"] [data-ab="add"]');await p.fill('#abnew','Shared well');await p.locator('[data-abnf="well"]').check();await tap('.dialog .primary');await tap('[data-ab="done"]');
  await tap('#jwater button:has-text("Shared well")');await tap('#jloan [data-v="FHA"]');ok(await q('well')===2,size+': a shared well counts as a private well');
  /* free again, quotes, with a service whose name does not say termite */
  await page();await tap('[data-abf="free"][data-id="VA"]');
  await T(`(async()=>{const x=await newQuote();x.services=[{id:'svc-home',name:'Home inspection',price:400}];S.job=x;S.jobNew=true;S.stack=[{view:'home',sec:0}];S.view='quote';await render()})()`);await tap('[data-a="q-loan"][data-v="VA"]');
  ok(await T('jobTotal(S.job)')===400&&/Pest check/.test(await svcs())&&/free with a VA loan/.test(await T('quoteText(S.job)')),size+': a quote adds it free');
  await tap('[data-a="q-loan"][data-v="Cash"]');ok(await svcs()==='Home inspection'&&/Buying with: Cash buyer/.test(await T('quoteText(S.job)')),size+': and takes it off, with the renamed loan type');
  /* on and off */
  await page();for(const k of ['water','sewer','utils'])await tap(`[data-wsset="${k}"]`);await p.shot('7-settings-off','#st-wwater');
  await job({loan:'VA'});ok(await p.locator('#jwater,#jsewer,#jutils').count()===0&&!/septic|private well|Utilities/i.test(await chips()),size+': turned off, they are not on the booking or the Still needed list');ok(await q('wdi')===1,size+': the loan question still is');
  await page();await tap('[data-wsset="wdi"]');await job({loan:'VA'});ok(await q('wdi')===0,size+': the WDI question off');
  await page();await tap('[data-wsset="loan"]');await job({loan:'VA'});ok(await p.locator('#jloan').count()===0&&!/buying/.test(await chips()),size+': the loan question off');
  await page();for(const k of ['loan','water','sewer','utils','wdi'])await tap(`[data-wsset="${k}"]`);
  /* reset asks first */
  await tap('#st-wloan [data-ab="reset"]');ok(await p.locator('[data-askreset]').count()===1,size+': reset asks first');await tap('[data-askreset] [data-x="0"]');ok(await p.locator('[data-abn="Conventional"]').count()===0,size+': Cancel changes nothing');
  await tap('#st-wloan [data-ab="reset"]');await tap('[data-askreset] [data-x="1"]');ok(await p.locator('#st-wloan [data-abn]').count()===5&&await p.locator('#st-wloan [data-ab="reset"]').count()===0,size+': back to the standard ones');
  ok(await T(`(async()=>{const o=await DB.get('settings','office');return o.waterBtns.length===3&&o.askSvc.wdi==='bug'&&!Object.keys(o.asks).length})()`),size+': saved in the office settings, which sync');
}));
await done();
