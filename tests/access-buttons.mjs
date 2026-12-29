// Changing, adding and removing the Access and Utilities buttons on a booking (Jacob 2026-12-27). Code: src/app/07g-access-buttons.js
// Run: node build-beta.mjs && node tests/access-buttons.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async size=>{const p=await open(size),T=p.T,touch=size!=='pc';
  const tap=async s=>{const l=p.locator(s).first();await l.scrollIntoViewIfNeeded();await(touch?l.tap():l.click());await p.waitForTimeout(350)};
  const twice=async s=>{await tap(s);await p.waitForTimeout(500);await tap(s)};
  const names=g=>p.locator(g==='acc'?'#jaccess [data-a="o-acc"]':'#jutils [data-nd="utils"]').allInnerTexts().then(x=>x.join('|'));
  const on=g=>p.locator(g==='acc'?'#jaccess [data-a="o-acc"].on':'#jutils [data-nd="utils"].on').allInnerTexts().then(x=>x.join('|'));
  const chips=()=>p.locator('#jneed').innerText(),fits=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('#jaccess .abox *,#jaccess .seg *')].every(x=>x.getBoundingClientRect().right<=document.querySelector('#jaccess').getBoundingClientRect().right));
  const job=async id=>{await T(`(async()=>{S.stack=[{view:'home',sec:0}];S.abEdit='';S.job=JSON.parse(JSON.stringify(await DB.get('jobs','${id}')));S.jobNew=false;S.jobDirty=false;S.accNote=false;S.view='job';ckOpen().access=1;await render()})()`);await p.waitForSelector('#jaccess');await p.waitForTimeout(300)};
  const saved=id=>T(`(async()=>JSON.stringify(await DB.get('jobs','${id}')))()`).then(JSON.parse);
  const typed=async(sel,v)=>{await p.fill(sel,v);await p.locator(sel).blur();await p.waitForTimeout(300)};
  await T(`(async()=>{delete OFF.accBtns;delete OFF.utBtns;delete OFF.need;await saveOff();const J=(id,o)=>putO('jobs',{...newJob(dDay(2)),id,insp:'demo-ins-1',address:'12 Elm St',client:{name:'Pat',phone:'5',email:'p@example.com'},services:[{id:'svc-home',name:'Home inspection',price:400}],...o});
    for(const j of await DB.all("jobs"))if(!["a","old"].includes(j.id))await DB.del("jobs",j.id);await J('a',{});await J('old',{start:'14:00',access:{how:'showing'},utils:{how:'off',note:'Gas off'}})})()`);
  await job('a');ok(await names('acc')==='Supra|Showing time|Code'&&await names('ut')==='All on|Some are off',size+': same buttons as before until he changes them');await p.shot('1-card','#jaccess');
  /* access */
  await tap('[data-ab="edit"][data-g="acc"]');await p.shot('2-edit-access','#jaccess');ok(await fits(),size+': the access list fits');
  if(touch)ok(await p.evaluate(()=>[...document.querySelectorAll('.abox button,.abox label')].every(x=>x.getBoundingClientRect().height>=38)),size+': big enough to tap');
  await typed('[data-abn="code"]','Lockbox code');await tap('[data-ab="del"][data-id="showing"]');ok(await p.locator('[data-abn="showing"]').count()===1,size+': one tap on × removes nothing');
  await p.waitForTimeout(500);await tap('[data-ab="del"][data-id="showing"]');ok(await p.locator('[data-abn="showing"]').count()===0,size+': a double tap does');
  await tap('[data-ab="add"]');await p.fill('#abnew','supra');await tap('.dialog .primary');ok(await p.locator('#abnew').count()===1,size+': no two buttons with the same name');
  await p.fill('#abnew','Seller & kids home');await p.locator('[data-abnf="ask"]').check();await p.shot('3-add');await tap('.dialog .primary');
  await tap('[data-ab="done"]');ok(await names('acc')==='Supra|Lockbox code|Seller & kids home',size+': renamed, removed and added ('+await names('acc')+')');
  await tap('#jaccess [data-a="o-acc"]:has-text("Seller")');ok(/Access confirmed/.test(await p.locator('#jaccess .pill').innerText()),size+': a new button confirms access');ok(/Code or note for Seller & kids home/.test(await chips()),size+': and asks for the note');
  /* utilities */
  await tap('[data-ab="edit"][data-g="ut"]');ok(await fits(),size+': the utilities list fits');await typed('[data-abn="on"]','Everything on');
  await tap('[data-ab="add"]');await p.fill('#abnew','Gas off');await tap('.dialog .primary');await p.shot('4-edit-utilities','#jutils');
  await tap('[data-ab="up"][data-id="off"]');await tap('[data-ab="done"]');ok(await names('ut')==='Some are off|Everything on|Gas off',size+': utilities renamed, added, moved');
  await tap('#jutils button:has-text("Gas off")');ok(/Utilities: gas off/.test(await chips())&&await p.locator('[data-j="utils.note"]').count()===1,size+': a "not ready" button stays on the Still needed list');await p.shot('5-done','#jaccess');
  await tap('#jutils button:has-text("Everything on")');ok(!/Utilities/.test(await chips())&&await on('ut')==='Everything on',size+': an "all good" button clears it');
  await tap('#jutils button:has-text("Everything on")');ok(await on('ut')===''&&/Utilities on/.test(await chips()),size+': tapping it again takes it off');await tap('#jutils button:has-text("Gas off")');
  await tap('[data-a="o-jsave"]');await p.waitForTimeout(600);const j=await saved('a');
  ok(j.utils.how==='off'&&j.utils.l==='Gas off'&&j.access.l==='Seller & kids home'&&/Access confirmed: Seller & kids home/.test(JSON.stringify(j.log))&&/Utilities gas off/.test(JSON.stringify(j.log)),size+': saved on the booking and in its history');
  /* changing what a button means leaves made bookings alone */
  await T(`AB.put('ut',L=>{L.find(x=>x.name==='Gas off').how='on'})`);await job('a');ok(/gas off/.test(await chips()),size+': a booking keeps what its button meant');
  /* a removed button on an older booking */
  await job('old');ok(await on('acc')==='Showing time'&&await on('ut')==='Some are off'&&!/Access confirmed/.test(await chips()),size+': a booking with a removed button still shows it, access still confirmed');
  await tap('#jaccess [data-a="o-acc"]:has-text("Supra")');ok(await names('acc')==='Supra|Lockbox code|Seller & kids home',size+': gone from it once another is picked');
  await tap('[data-ab="edit"][data-g="ut"]');for(let k=0;k<3;k++)await twice('[data-abox="ut"] [data-ab="del"]');ok(/don't ask about utilities/.test(await p.locator('#jutils').innerText()),size+': all utilities buttons can go');
  await job('a');await T(`(async()=>{delete S.job.utils;await render()})()`);ok(!/Utilities/.test(await chips()),size+': then bookings stop asking');
  /* reset */
  await tap('[data-ab="edit"][data-g="ut"]');await tap('[data-ab="reset"]');ok(await p.locator('[data-askreset]').count()===1,size+': reset asks first');await tap('[data-askreset] [data-x="0"]');ok(await p.locator('[data-abn]').count()===0,size+': Cancel changes nothing');
  await tap('[data-ab="reset"]');await tap('[data-askreset] [data-x="1"]');await tap('[data-ab="done"]');ok(await names('ut')==='All on|Some are off',size+': back to the standard ones');
  await tap('[data-ab="edit"][data-g="acc"]');for(let k=0;k<2;k++)await twice('[data-abox="acc"] [data-ab="del"]');ok(await p.locator('[data-abn]').count()===1&&await p.locator('[data-ab="del"]').count()===0,size+': the last access button stays');
  ok(await T(`(async()=>{const o=await DB.get('settings','office');return o.accBtns.length===4&&o.accBtns.filter(x=>!x.off).length===1&&o.utBtns.length===3})()`),size+': saved in the office settings, which sync');
}));
await done();
