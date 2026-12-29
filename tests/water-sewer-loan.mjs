// Water, sewer and loan questions on a booking (Jacob 2026-12-29). Code: src/app/07j-water-sewer-loan.js
// Run: node build-beta.mjs && node tests/water-sewer-loan.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async size=>{const p=await open(size),T=p.T,touch=size!=='pc';
  const tap=async s=>{const l=p.locator(s).first();await l.scrollIntoViewIfNeeded();await(touch?l.tap():l.click());await p.waitForTimeout(350)};
  const chips=()=>p.locator('#jneed').innerText(),q=k=>p.locator(`[data-wslq="${k}"]`).count(),loan=v=>tap(`#jloan [data-v="${v}"]`);
  const fits=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('#jwater *,#jsewer *,#jloan *,.wslq *')].every(x=>x.getBoundingClientRect().right<=innerWidth));
  const job=(o,isNew)=>T(`(async()=>{S.stack=[{view:'home',sec:0}];S.job={...newJob(dDay(2)),id:'w1',insp:'demo-ins-1',address:'12 Elm St',client:{name:'Pat Example',phone:'5',email:'p@example.com'},services:[{id:'svc-home',name:'Home inspection',price:400}],...${JSON.stringify(o||{})}};S.jobNew=${isNew!==false};S.jobDirty=true;S.accNote=false;S.view='job';Object.assign(ckOpen(),{access:1,svc:1});await render()})()`).then(()=>p.waitForTimeout(400));
  const J=()=>T('JSON.stringify(S.job)').then(JSON.parse),saved=()=>T(`(async()=>JSON.stringify(await DB.get('jobs','w1')))()`).then(JSON.parse);
  /* Pricing without a termite or water service */
  await T(`(async()=>{delete OFF.need;OFF.services=[{id:'svc-home',name:'Home inspection',price:400},{id:'svc-radon',name:'Radon in water test',price:90}];OFF.discounts=[];await saveOff()})()`);
  await job();
  ok(/Public water or private well/.test(await chips())&&/Public sewer or septic/.test(await chips())&&/How they are buying/.test(await chips()),size+': all three are on the Still needed list');
  await tap('#jneed [data-k="sewer"]');ok(await p.evaluate(()=>{const r=document.querySelector('#jsewer').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight}),size+': tapping one goes to it');
  await tap('#jwater [data-v="well"]');await tap('#jsewer [data-v="septic"]');ok(!/private well|septic/.test(await chips()),size+': answered ones leave the list');
  ok(await q('well')===0,size+': no question before the loan is picked');
  for(const v of ['Cash','Conventional']){await loan(v);ok(await q('well')===0&&await q('wdi')===0,size+`: ${v} asks nothing`)}
  for(const v of ['FHA','USDA']){await loan(v);ok(await q('well')===2&&await q('wdi')===0,size+`: ${v} on a well asks about the water test only`)}
  await loan('VA');ok(await q('well')===2&&await q('wdi')===1&&/Ask about a WDI/.test(await chips())&&/Ask about well water/.test(await chips()),size+': VA on a well asks both');
  ok(await fits(),size+': everything fits');if(touch)ok(await p.evaluate(()=>[...document.querySelectorAll('.wslq button,#jloan button,#jwater button,#jsewer button')].every(x=>x.getBoundingClientRect().height>=40)),size+': big enough to tap');
  await p.shot('1-utilities','#jaccess');await p.shot('2-questions','.card[data-ck="svc"]');
  await tap('#jwater [data-v="public"]');ok(await q('well')===0&&await q('wdi')===1,size+': public water drops the water test question');await tap('#jwater [data-v="well"]');
  await tap('[data-wslq="well"] [data-wsl="yes"]');ok((await J()).services.some(x=>x.name==='Well water test'&&x.price==='')&&await q('well')===0,size+': Yes adds a well water test to price by hand');
  await tap('[data-wslq="wdi"] [data-wsl="no"]');ok(await q('wdi')===0&&/No WDI wanted/.test(await p.locator('[data-ck="svc"]').innerText())&&!/WDI/.test(await chips()),size+': No is remembered');
  await tap('[data-wsl="again"][data-k="wdi"]');ok(await q('wdi')===1,size+': and can be changed');await tap('[data-wslq="wdi"] [data-wsl="no"]');
  await tap('[data-a="o-jsave"]');await p.waitForTimeout(700);const s=await saved();
  ok(s.water==='well'&&s.sewer==='septic'&&s.loan==='VA'&&s.askNo.wdi===true,size+': saved on the booking');
  ok(await T(`(async()=>/Private well · Septic/.test(OG.body?OG.body(await DB.get('jobs','w1')).description:GCal.body(await DB.get('jobs','w1')).description))()`),size+': on the Google Calendar event');
  ok(await T(`jDiff({...newJob()},{...newJob(),water:'well',sewer:'public',loan:'VA',askNo:{wdi:true}}).join('|')`).then(x=>/Water: Private well/.test(x)&&/Sewer: Public sewer/.test(x)&&/Buying with: VA/.test(x)&&/no to a WDI/.test(x)),size+': in the change history');
  /* Pricing has both */
  await T(`(async()=>{OFF.services=[{id:'svc-home',name:'Home inspection',price:400},{id:'t1',name:'Termite / WDI',price:75},{id:'w9',name:'Water testing',price:125}];await saveOff()})()`);
  await job({water:'well'});await loan('VA');await tap('[data-wslq="wdi"] [data-wsl="yes"]');await tap('[data-ck="svc"] [data-wslq="well"] [data-wsl="yes"]');let j=await J();
  ok(j.services.some(x=>x.id==='t1')&&j.services.some(x=>x.id==='w9'&&x.price===125)&&await T('jobTotal(S.job)')===525,size+': Yes adds both from Pricing, termite free for VA');await p.shot('3-added','.card[data-ck="svc"]');
  await loan('FHA');j=await J();ok(!j.services.some(x=>x.id==='t1')&&!(j.discounts||[]).length&&j.services.some(x=>x.id==='w9'),size+': leaving VA takes the free termite off, keeps the water test');
  await job({services:[{id:'svc-home',name:'Home inspection',price:400},{id:'t1',name:'Termite / WDI',price:75}]});await loan('VA');ok(await q('wdi')===0&&await T('jobTotal(S.job)')===475,size+': a termite inspection already on it: not asked, price untouched');
  await tap('[data-wsl="free"]');ok(await T('jobTotal(S.job)')===400,size+': one tap makes it free');
  await loan('Cash');ok((await J()).services.length===2&&await T('jobTotal(S.job)')===475,size+': one picked by hand stays, at full price');
  /* where it is not asked */
  for(const [o,t] of [[{status:'cancelled'},'cancelled'],[{reOf:'x'},'re-inspection'],[{date:'2020-01-01'},'past']]){await job({water:'well',loan:'VA',...o},false);ok(await q('wdi')===0&&await q('well')===0,size+': no questions on a '+t+' booking')}
  await T(`(async()=>{const q=await newQuote();q.loan='VA';q.client={name:'Q',phone:'',email:''};await qBook(q)})()`);await p.waitForTimeout(500);ok((await J()).loan==='VA'&&await q('wdi')===1,size+': the loan picked on a quote carries over');
}));
await done();
