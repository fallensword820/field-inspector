// "+ New inspection" on Home: the inspection goes on the Schedule too, and joins a booking that is already there.
// Run: node build-beta.mjs && node tests/inspection-on-calendar.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async size=>{const p=await open(size),T=p.T,touch=size!=='pc',n=t=>size+': '+t;
 const tap=async s=>{const l=p.locator(s).first();await l.scrollIntoViewIfNeeded();await(touch?l.tap():l.click());await p.waitForTimeout(250)};
 const J=async c=>JSON.parse(await T(`(async()=>JSON.stringify((await DB.all('jobs')).filter(${c})))()`)),view=()=>T('S.view');
 const name=v=>p.evaluate(v=>{const h=document.getElementById('i_client');h.value=v;h.dispatchEvent(new Event('input',{bubbles:true}))},v);
 await p.waitForSelector('#calbody',{state:'attached'});
 await T(`(async()=>{OFF.mapsKey='';await saveOff();for(const j of await DB.all('jobs'))if(j.date===today()&&!isOff(j))await DB.del('jobs',j.id)})()`);
 const total=async()=>(await J('j=>isJob(j)')).length;
 const form=async()=>{await p.show('home');await tap('[data-a="new"]');await p.waitForSelector('#n_cal',{state:'attached'})};
 /* past "What does this house have?" */
 const go=async()=>{await tap('[data-a="create"]');for(let k=0;k<12&&await view()!=='insp';k++){const b=p.locator('.overlay .btn.primary');if(await b.count())await(touch?b.last().tap():b.last().click());await p.waitForTimeout(300)}return await view()==='insp'};

 /* his case: address and client typed, no start time */
 const n0=await total();await form();await p.fill('#i_address','1212 Sample Rd');await name('Adam Example');await p.shot('1-new-form','.calibox');
 ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),n('the form fits'));
 const t0=new Date();ok(await go(),n('inspection started'));let L=await J(`j=>j.address==='1212 Sample Rd'`),j=L[0]||{};const id=await T('S.insp.id');
 ok(L.length===1&&await total()===n0+1,n('one booking made'),L.length);
 ok(j.date===await T('today()')&&/^\d\d:(00|15|30|45)$/.test(j.start)&&Math.abs(+j.start.slice(0,2)*60+ +j.start.slice(3)-t0.getHours()*60-t0.getMinutes())<=16,n('today, at the time now'),j.date+j.start);
 ok(j.client.name==='Adam Example'&&!!j.clientId&&j.insp==='demo-ins-1'&&j.inspectionId===id&&await T('S.insp.jobId')===j.id,n('client, inspector and link'));
 ok(!!j.invNo&&j.pay.status==='unpaid'&&(j.services||[]).length===1&&/home/i.test(j.services[0].name),n('invoice for the usual service'),JSON.stringify(j.services));
 await p.waitForSelector('[data-cali="open"]');await p.shot('2-inspection','[data-cali]');
 await p.show('home');ok((await p.locator('#homebody').innerText()).split('Inspections')[0].includes('1212 Sample Rd'),n('in Today on Home'));await p.shot('3-home','[data-a="o-route"]');
 await T(`(async()=>{S.stack=[{view:'home',sec:0}];S.view='sched';S.cal=null;await render()})()`);await p.waitForTimeout(400);ok(await p.locator(`#calbody [data-id="${j.id}"]`).count()>0,n('on the Schedule'));await p.shot('4-schedule');

 /* it follows the inspection until the booking is saved by hand */
 const info=async()=>{await T(`(async()=>{S.insp=await DB.get('inspections','${id}');S.stack=[{view:'home',sec:0}];S.view='insp';await render();await go('info')})()`);await p.waitForSelector('.cszb',{state:'attached'});await p.waitForTimeout(250)};
 const leave=async()=>{await tap('main [data-a="back"]');await p.waitForTimeout(800)};
 await info();await p.fill('#i_address','1212 Sample St');await name('Adam Exampel');await p.fill('#i_time','9:30 AM');await leave();
 j=(await J(`j=>j.id==='${j.id}'`))[0];ok(await p.locator('.overlay').count()===0&&j.address==='1212 Sample St'&&j.client.name==='Adam Exampel'&&j.start==='09:30',n('follows without asking'),JSON.stringify([j.address,j.client,j.start]));
 await tap('[data-cali="open"]');ok(await view()==='job',n('the row opens the booking'));await T(`(async()=>{S.job.start='13:00';S.jobDirty=true;for(const x of ['insp','date'])S.job[x]=S.job[x];S.saved1=saveJob()})()`);
 for(let k=0;k<6&&await T('S.jobDirty');k++){await p.waitForTimeout(300);const b=p.locator('.overlay .btn.primary, .overlay .btn.danger');if(await b.count())await b.last().click()}
 j=(await J(`j=>j.id==='${j.id}'`))[0];ok(!j.walk&&j.start==='13:00',n('saved by hand: a normal booking'),j.walk+j.start);
 await info();await p.fill('#i_time','10:00 AM');await leave();j=(await J(`j=>j.id==='${j.id}'`))[0];ok(j.start==='13:00',n('after that its time is left alone'));
 await info();await p.fill('#i_address','99 Other Rd');await leave();ok(await p.locator('.overlay .bkup').count()===1,n('and an address change asks again'));await tap('.overlay .bkup [data-x=""]');

 /* already booked: offered, not made twice */
 await T(`putO('jobs',{...newJob(today()),id:'bk1',insp:'demo-ins-1',start:'15:00',address:'77 Booked Road',city:'Columbus, IN 47201',client:{name:'Bea Sample',phone:'812-555-0133',email:''}})`);const n1=await total();
 await form();await p.fill('#i_address','77 booked rd');await tap('[data-a="create"]');await p.waitForSelector('.overlay [data-x="j0"]');await p.shot('5-already-booked');await tap('.overlay [data-x=""]');ok(await view()==='new'&&await total()===n1,n('Cancel goes back to the form'));
 await tap('[data-a="create"]');await p.waitForSelector('.overlay [data-x="j0"]');await tap('.overlay [data-x="j0"]');for(let k=0;k<12&&await view()!=='insp';k++){const b=p.locator('.overlay .btn.primary');if(await b.count())await b.last().click();await p.waitForTimeout(300)}
 ok(await total()===n1&&(await J(`j=>j.id==='bk1'`))[0].inspectionId===await T('S.insp.id'),n('joined, no second booking'));
 ok(await T('S.insp.info.client+S.insp.info.phone+S.insp.info.time')==='Bea Sample812-555-01333:00 PM',n('blanks filled from the booking'),await T('JSON.stringify(S.insp.info)'));
 ok(await p.locator('[data-cali]').count()===0,n('a normal booking needs no extra line'));

 ok(await T(`(async()=>[(await CALI.find({date:today(),address:'77 Boked Rd',client:'bea sample'})).length,(await CALI.find({date:today(),address:'400 Else St',client:'Bea Sample'})).length,(await CALI.find({date:dDay(1),address:'77 Booked Rd'})).length].join())()`)==='1,0,0',n('a typo in the street still matches, another house or day does not'));

 /* box off, then added later from the inspection: also what older inspections use */
 await form();await p.fill('#i_address','5 Later Ln');await tap('#n_cal');const n2=await total();ok(await go()&&await total()===n2,n('box off: no booking'));
 await p.waitForSelector('[data-cali="add"]');await p.shot('6-not-on-calendar','[data-cali]');await tap('[data-cali="add"]');await p.waitForTimeout(700);ok(await total()===n2+1&&(await J(`j=>j.address==='5 Later Ln'`)).length===1&&await p.locator('[data-cali="open"]').count()===1,n('added later'));

 /* deleted: off the calendar, invoice number kept as void */
 const dj=(await J(`j=>j.address==='5 Later Ln'`))[0];await tap('[data-a="delinsp"]');{const x=await p.locator('.overlay').innerText();ok(/comes off the calendar/.test(x)&&x.includes(dj.invNo),n('the delete question says so'),x)}await p.locator('.overlay').first().click({position:{x:4,y:4}});await p.evaluate(()=>document.querySelectorAll('.overlay').forEach(o=>o.remove()));
 await T(`(delPinCheck=async()=>true)`).catch(()=>{});await T(`CALI.mine(S.insp).then(CALI.gone)`);const vj=(await J(`j=>j.id==='${dj.id}'`))[0];
 ok(vj.status==='cancelled'&&!!vj.void&&vj.invNo===dj.invNo,n('voided with its inspection, number kept'));

 /* a test inspection is never on the calendar */
 const n3=await total();await T(`(async()=>{const i=JSON.parse(JSON.stringify(await DB.get('inspections','demo-insp-2')));i.id='tst-x';i.test=true;delete i.jobId;S.insp=i;S.stack=[{view:'home',sec:0}];S.view='insp';await render()})()`);ok(await p.locator('[data-cali]').count()===0&&await total()===n3,n('test inspection: nothing'));
 /* Undo right after starting one takes both away */
 await form();await p.fill('#i_address','8 Undo Ct');const n4=await total();await go();ok(await total()===n4+1,n('started'));await p.show('home');await T('UR.go(true)');await p.waitForTimeout(900);ok(await total()===n4&&!(await T(`(async()=>(await DB.all('inspections')).some(i=>i.info.address==='8 Undo Ct'))()`)),n('Undo removes the inspection and its booking'),await total()+' '+n4);
 /* the two buttons that start another inspection of the same house */
 const again=async(btn)=>{await T(`(async()=>{S.insp=await DB.get('inspections','demo-insp-2');S.stack=[{view:'home',sec:0}];S.view='insp';await render()})()`);const c=await total();await tap(btn);for(let k=0;k<12&&await T('S.insp.id')==='demo-insp-2';k++){const w=p.locator('.overlay [data-x="new"]'),b=await w.count()?w:p.locator('.overlay .btn.primary');if(await b.count())await b.first().click();await p.waitForTimeout(300)}await p.waitForTimeout(400);
  const j=(await J(`j=>j.id==='job-i-'+S.insp.id`))[0];return {j,one:await total()===c+1,link:!!j&&await T('S.insp.jobId')===j.id}};
 {const a=await again('[data-a="reinsp"]');ok(a.one&&a.link&&/home/i.test(a.j.services[0].name),n('new inspection of the house: on the calendar'),JSON.stringify(a));const b=await again('[data-a="reinspnew"]');ok(b.one&&b.link&&/re-?inspect/i.test(b.j.services[0].name)&&b.j.dur===90,n('re-inspection: on the calendar as one'),JSON.stringify(b))}
 /* times as typed */
 ok(await T(`['7:45 PM','12:05 am','14:30','9','3','noon','13:00 PM'].map(x=>CALI.hm(x)).join()`)==='19:45,00:05,14:30,09:00,15:00,,',n('start times read'),await T(`['7:45 PM','12:05 am','14:30','9','3','noon','13:00 PM'].map(x=>CALI.hm(x)).join()`));
}));
await done();
