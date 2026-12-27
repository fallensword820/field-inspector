// Access has to be confirmed again when a booking changes day or time (Jacob 2026-12-27). Code: src/app/07h-access-moved.js
// Run: node build-beta.mjs && node tests/access-moved.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async size=>{const p=await open(size),T=p.T,touch=size!=='pc';
  const tap=async s=>{const l=p.locator(s).first();await l.scrollIntoViewIfNeeded();await(touch?l.tap():l.click());await p.waitForTimeout(400)};
  const job=async id=>{await T(`(async()=>{S.stack=[{view:'sched',sec:0}];S.abEdit='';S.job=JSON.parse(JSON.stringify(await DB.get('jobs','${id}')));S.jobNew=false;S.jobDirty=false;S.accNote=false;S.view='job';ckOpen().access=1;ckOpen().when=1;await render()})()`);await p.waitForSelector('#jaccess');await p.waitForTimeout(300)};
  const saved=id=>T(`(async()=>JSON.stringify(await DB.get('jobs','${id}')))()`).then(JSON.parse),good=id=>T(`(async()=>accOK(await DB.get('jobs','${id}')))()`);
  const pill=()=>p.locator('#jaccst').innerText(),box=()=>p.locator('.accask').count(),D=n=>T(`dDay(${n})`),last=j=>JSON.stringify(j.log.at(-1).w);
  const time=async v=>{await p.fill('[data-j="start"]',v);await p.waitForTimeout(400)},save=()=>tap('[data-a="o-jsave"]');
  /* bookings as they are stored today: no access.on */
  await T(`(async()=>{for(const j of await DB.all('jobs'))await DB.del('jobs',j.id);S.accT=async(id,n,o)=>{const j={...newJob(dDay(n)),id,insp:'demo-ins-1',start:'09:00',dur:60,address:'12 Elm St '+id,client:{name:'Pat',phone:'5',email:'p@example.com'},services:[{id:'svc-home',name:'Home inspection',price:400}],...o};await OM.tx('jobs',id,()=>j)};
    await S.accT('a',10,{access:{how:'code',note:'4411'}});await S.accT('b',12,{access:{how:'supra'}});await S.accT('un',14,{});await S.accT('past',-5,{access:{how:'supra'}});await S.accT('hold',16,{hold:true,access:{how:'supra'}});await S.accT('cx',18,{status:'cancelled',access:{how:'supra'}})})()`);
  ok(await good('a'),size+': bookings made before this stay confirmed');
  /* the form */
  await job('a');ok(await pill()==='Access confirmed',size+': opens confirmed');await time('13:00');
  ok(await pill()==='Confirm access again'&&/Code was confirmed for .* at 9:00/.test(await p.locator('#jaccmv').innerText())&&/Access for the new time/.test(await p.locator('#jneed').innerText()),size+': a new time takes the confirmation off right away');
  ok(await p.locator('#jaccnote').inputValue()==='4411',size+': the old code stays to look at');await p.shot('1-card','#jaccess');
  await time('09:00');ok(await pill()==='Access confirmed'&&await p.locator('#jaccmv').innerText()==='',size+': back to the old time is confirmed again');
  await time('13:00');await save();ok(await box()===1,size+': Save asks');await p.shot('2-ask');
  ok(await p.evaluate(()=>{const r=document.querySelector('.accask').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth&&document.querySelector('.accask').scrollWidth<=document.querySelector('.accask').clientWidth}),size+': the box fits');
  await p.mouse.click(3,3);await p.keyboard.press('Enter');await p.waitForTimeout(200);ok(await box()===1,size+': a tap beside it or Enter does not get past it');
  await tap('.accask [data-x=""]');ok((await saved('a')).start==='09:00'&&await T('S.view')==='job',size+': Go back saves nothing');
  await save();await tap('.accask [data-x="later"]');await p.waitForTimeout(600);let j=await saved('a');
  ok(j.start==='13:00'&&!(await good('a'))&&await T(`(async()=>accWarn(await DB.get('jobs','a')))()`)&&/needs confirming for the new time \(was Code\)/.test(last(j)),size+': Not confirmed yet saves it half red, and the history says so',last(j));
  ok(/NOT CONFIRMED FOR THE NEW TIME[\s\S]*4411/.test(await T(`(async()=>accHead(await DB.get('jobs','a')))()`)),size+': Google Calendar text too');
  await T(`(async()=>{S.cal={mode:'day',day:dDay(10)};S.stack=[];S.view='sched';await render()})()`);await p.waitForTimeout(400);await p.shot('3-schedule','#calbody .tghd, #calbody');
  await job('a');await T(`S.jobDirty=true`);await save();ok(await box()===0,size+': it does not ask twice for the same time');
  await job('a');await tap('[data-am="same"]');ok(await pill()==='Access confirmed',size+': one tap confirms it');await save();await p.waitForTimeout(500);j=await saved('a');ok(await good('a')&&/Access confirmed: Code/.test(last(j)),size+': and it is saved',last(j));
  /* new details in the box */
  await job('a');await time('15:00');await save();await tap('.accask [data-h="showing"]');await p.fill('#aanote','Showing 3 to 5');await tap('.accask [data-x="ok"]');await p.waitForTimeout(500);j=await saved('a');
  ok(await good('a')&&j.access.how==='showing'&&j.access.note==='Showing 3 to 5'&&j.start==='15:00',size+': changed details are saved with the new time');
  await job('a');await time('16:00');await save();await tap('.accask [data-x="ok"]');await p.waitForTimeout(500);j=await saved('a');ok(/Access confirmed for the new time: Showing time/.test(last(j)),size+': the same details again are in the history',last(j));
  await T(`(async()=>{const j=JSON.parse(JSON.stringify(await DB.get('jobs','b')));j.date=dDay(13);await putO('jobs',j)})()`);ok(!(await good('b')),size+': any other save that moves it (no questions) leaves it unconfirmed');
  await T(`(async()=>{const j=JSON.parse(JSON.stringify(await DB.get('jobs','b')));j.date=dDay(12);await putO('jobs',j)})()`);ok(await good('b'),size+': moved back is confirmed');
  await job('b');if(size==='pc'){await T(`jobMove(dDay(13),'10:15')`);await p.waitForTimeout(300);ok(await pill()==='Confirm access again',size+': dragging it beside the booking')}
  await T(`(async()=>{S.calPick={date:dDay(15),start:'11:00'};S.stack.push({view:'job',sec:0});S.view='sched';calPickUse()})()`);await p.waitForTimeout(500);ok(await pill()==='Confirm access again',size+': picking a time on the Schedule');
  /* Undo, on the open booking */
  await job('b');await time('17:00');await p.waitForTimeout(600);ok(await pill()==='Confirm access again',size+': moved again');await T(`UR.go(true)`);await p.waitForTimeout(500);ok(await pill()==='Access confirmed'&&!(await T('S.jobDirty')),size+': Undo confirms it again, nothing left to save');
  /* two devices: the time moves on one, the phone number changes on the other */
  ok(await T(`(()=>{const b={id:'z',date:dDay(5),start:'09:00',access:{how:'supra',on:dDay(5)+'|09:00'},client:{name:'Pat'}},m={...b,start:'12:00'},t={...b,client:{name:'Pat',phone:'9'}};const r=OM.merge(b,m,t,false);return !accOK(r)&&r.client.phone==='9'})()`),size+': moved on another device');
  /* never asked */
  await job('un');await time('12:00');await save();ok(await box()===0,size+': nothing to ask when access was never confirmed');
  await job('past');await time('12:00');ok(await pill()==='Access confirmed',size+': a past inspection keeps it');await save();ok(await box()===0,size+': and does not ask');
  await job('hold');await time('12:00');await T(`(async()=>{S.jobDirty=true})()`);await tap('[data-a="o-jhold"]');ok(await box()===0,size+': a hold does not ask');
  await job('cx');await time('12:00');await save();ok(await box()===0,size+': a cancelled one does not ask');
  /* a new booking: access first, then the time */
  await T(`(async()=>{S.stack=[{view:'sched',sec:0}];S.job=Object.assign(newJob(dDay(20)),{id:'new',insp:'demo-ins-1',address:'9 Oak',start:'09:00',miles:1});S.jobNew=true;S.view='job';await render()})()`);await tap('#jaccess [data-v="supra"]');await time('14:00');
  ok(await pill()==='Access confirmed',size+': a new booking is not asked while it is filled in');await save();await p.waitForTimeout(500);j=await saved('new');ok(await box()===0&&j.access.on===(await D(20))+'|14:00',size+': its access counts for the time it is booked at');
  /* radon pickup that moves with its job */
  await T(`(async()=>{await S.accT('r',22,{access:{how:'supra'},services:[OFF.services.find(x=>pkHours({kind:undefined,services:[x]}))||{id:'svc-radon',name:'Radon test',price:150}]});const r=await syncPickup(await DB.get('jobs','r'));if(r.pk){r.pk.access={how:'code',note:'77'};await putO('jobs',r.pk)}})()`);
  ok(await good('pk-r'),size+': a pickup with its own access');await job('r');await time('10:00');await save();ok(/12 Elm/.test(await p.locator('.accask').innerText()),size+': asks for the job');await tap('.accask [data-x="ok"]');await p.waitForTimeout(600);
  ok(await box()===1&&/radon pickup/.test(await p.locator('.accask').innerText()),size+': then for the pickup that moved along');await p.shot('4-pickup');await tap('.accask [data-x="ok"]');await p.waitForTimeout(600);ok(await good('r')&&await good('pk-r')&&(await saved('pk-r')).start==='10:00',size+': both confirmed');
}));
await done();
