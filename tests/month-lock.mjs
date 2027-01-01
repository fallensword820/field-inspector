// Lock a month on one device: every way of changing a locked month is stopped, everything else still works (src/app/08e-month-lock.js).
// Run: node build-beta.mjs && PORT=8793 node tests/month-lock.mjs        SHOTS=/tmp/x saves pictures. ONLY=pc,phone,tablet
import {Drive,open,chromium,ok,done,sleep} from './_drive.mjs';
import fs from 'node:fs';
const b=await chromium.launch(),SH=process.env.SHOTS;if(SH)fs.mkdirSync(SH,{recursive:true});
const VP={pc:[1280,800,false],tablet:[912,1368,true],phone:[412,860,true]};
async function run(nm){const N=nm+': ',[width,height,touch]=VP[nm],d=new Drive(),p=await open(b,{width,height},touch,d,nm),T=p.T,pg=p.p||p.page||p;
  const shot=async n=>{if(SH){await pg.evaluate(()=>document.querySelectorAll('.toast').forEach(t=>t.remove()));await pg.screenshot({path:`${SH}/${n}-${nm}.png`})}};
  const tap=s=>pg.locator(s).first().click({timeout:5000}),txt=s=>pg.locator(s).first().innerText();
  await T(`(async()=>{OG.on=()=>false;OFF.inspectors=[{id:'i1',name:'Pat Sample',access:'owner',pinH:await personPinHash('i1','4321')},{id:'i2',name:'Sam Sample'}];OFF.mileRates={2024:0.67,2025:0.7,2026:0.725};OFF.tiers=[{miles:20,fee:0},{miles:50,fee:40}];OFF.ageTiers=[{age:30,fee:25}];OFF.services=[{id:'s1',name:'Home inspection',price:450}];await saveOff();S.lkN=240;localSet('myinsp','i1');
    window.J=(id,d,price,pay,x={})=>putO('jobs',{...newJob(d),id,address:id.toUpperCase()+' Sample St',city:'Columbus, IN 47201',date:d,client:{name:'Client '+id.toUpperCase()},services:[{id:'s1',name:'Home inspection',price}],pay:pay||{status:'unpaid'},...x});
    window.G=async id=>JSON.parse(JSON.stringify(await DB.get('jobs',id)));window.tryit=async f=>{try{await f();return 'saved'}catch(e){return e.lock?'locked':'error '+e.message}finally{document.querySelectorAll('.overlay').forEach(o=>{const b=o.querySelector('[data-x="ok"]');b?b.click():o.remove()});await wait(20)}};
    await J('a','2025-12-10',450,null,{miles:30,insp:'i1',yearBuilt:'1990'});await J('b','2025-12-12',500,{status:'paid',amount:500,date:'2025-12-12',method:'Check'});await J('e','2026-01-05',350);await J('w','2025-12-16',300,{status:'paid',amount:300,method:'Cash'});
    await putO('expenses',{id:'x1',date:'2025-12-05',cat:'supplies',amt:40,vendor:'Shop'});await putO('expenses',{id:'r1',date:'2025-11-15',cat:'util',amt:60,vendor:'Phone plan',rep:'monthly'});await putO('expenses',{id:'i1x',kind:'inc',line:'1',date:'2025-12-20',amt:100,vendor:'Class taught'});await putO('expenses',{id:'im1',date:'2025-12-22',cat:'supplies',amt:5,vendor:'Imported',imp:{b:'B1',h:'h1'}});await putO('expenses',{id:'im2',date:'2026-01-02',cat:'supplies',amt:6,vendor:'Imported',imp:{b:'B1',h:'h2'}});
    OFF.bk={...(OFF.bk||{}),imports:[{id:'B1',file:'old.csv'}]};await saveOff();
    await putO('bank',{id:'ba-1',kind:'acct',name:'Sample checking',type:'bank'});await putO('bank',{id:'bs-1',kind:'stmt',acct:'ba-1',from:'2025-12-15',to:'2026-01-14',open:100,close:35,lines:[{id:'l1',d:'2025-12-20',a:-40,n:'SHOP',k:'1'},{id:'l2',d:'2026-01-03',a:-25,n:'JAN LINE',k:'2'}]})})()`);
  const tots=()=>T(`(async()=>{const t=(await LK.totals(['2025-12']))['2025-12'];return [t.inc,t.exp,t.net,t.acc,t.mi].join()})()`);
  // by hand: income 500+300+100. expenses 40+60+5 (miles not counted until paid back). booked 450 + 40 travel + 25 age (35 yrs) + 500 + 300. miles 60.
  const age=new Date().getFullYear()-1990>=30?25:0,T0=`900,105,795,${450+40+age+800},60`;ok(N+'totals worked out by hand',(await tots())===T0,[await tots(),T0]);
  /* off: nothing is shown or stopped */
  await T(`go('books')`);ok(N+'off until it is turned on',!(await pg.locator('#lkcard').count())&&await T(`FEAT.on('mlock')`)===false);
  await T(`FEAT.set('mlock',true).then(()=>FEAT.set('bmatch',true)).then(()=>rerender())`);ok(N+'on: a card on Bookkeeping',await pg.locator('#lkcard').count()===1);ok(N+'turning it on changes no total',(await tots())===T0);
  await tap('#lkcard [data-lk="list"]');await pg.waitForSelector('.lkm');
  /* before locking */
  await tap('.lkm[data-m="2025-12"] [data-lk="lock"]');await pg.waitForSelector('.lkdlg');const w=await txt('.lkdlg');
  ok(N+'warns: account with no statement for part of the month',/Sample checking: no statement for 12\/1\/2025 to 12\/14\/2025/.test(w),w);ok(N+'warns: line without an answer',/1 line still needs an answer/.test(w));ok(N+'warns: a payment with no date',/1 payment has no date.*Client W \$300\.00/.test(w));
  ok(N+'shows the totals it will keep',/Income\s*\$900\.00/.test(w)&&/Business miles\s*60 mi/.test(w));await shot('1-before');
  await tap('.lkdlg [data-x="ok"]');await pg.waitForSelector('.lkm[data-m="2025-12"] [data-lk="unlock"]');await shot('2-locked');
  ok(N+'locked, and no total changed',(await tots())===T0&&await T(`LK.L.length`)===1);ok(N+'what was not finished is in the history',/Not finished when it was locked/.test(await txt('.lkpage .card:last-child')));
  /* every way in */
  const no=async(t,f)=>{const r=await T(`tryit(async()=>{${f}})`),now=await tots();ok(N+'stopped: '+t,r==='locked'&&now===T0,[r,now])},yes=async(t,f)=>{const r=await T(`tryit(async()=>{${f}})`),now=await tots();ok(N+'still works: '+t,r==='saved'&&now===T0,[r,now])};
  const ch=(id,c)=>`const j=await G('${id}');${c};await putO('jobs',j)`;
  await no('a payment dated in it',ch('a',`j.pay={status:'paid',amount:450,date:'2025-12-30',method:'Check'}`));
  await no('changing a payment',ch('b','j.pay.amount=400'));await no('a refund dated in it',ch('b',`j.pay.more=[{id:'q',kind:'refund',amt:50,date:'2025-12-28'}]`));
  await no('a price',ch('a','j.services[0].price=500'));await no('a discount',ch('a',`j.discounts=[{id:'d',name:'Vet',kind:'amt',value:20,on:'job'}]`));await no('sales tax',ch('a','j.taxRate=7'));await no('a voided invoice',ch('b',`j.voidBills=[{id:'vb',no:2,total:75,pay:{status:'unpaid'}}]`));
  await no('moving a job out',ch('a',`j.date='2026-01-08'`));await no('moving a job in',ch('e',`j.date='2025-12-08'`));await no('cancelling',ch('a',`j.status='cancelled'`));await no('miles',ch('a','j.miles=31'));await no('who drove',ch('a',`j.insp='i2'`));await no('a new job in it',`await J('z','2025-12-09',100)`);await no('deleting a job',`await delO('jobs','b')`);
  await no('a new expense',`await putO('expenses',{id:'n1',date:'2025-12-09',cat:'supplies',amt:1,vendor:'V'})`);await no('changing an expense',`await putO('expenses',{...(await DB.get('expenses','x1')),amt:41})`);await no('deleting an expense',`await delO('expenses','x1')`);await no('a repeating expense that reaches back',`await putO('expenses',{...(await DB.get('expenses','r1')),amt:70})`);
  await no('other income',`await putO('expenses',{...(await DB.get('expenses','i1x')),amt:90})`);await no('a pay-back dated in it',`await putO('expenses',{id:'n2',date:'2025-11-09',cat:'supplies',amt:1,vendor:'V',oopBy:'i1',reimb:{at:'2025-12-09',method:'Cash'}})`);await no('a work appointment with miles',`await putO('jobs',{...newJob('2025-12-11'),id:'wk',kind:'work',date:'2025-12-11',rtMiles:12})`);
  await no('a statement balance',`await putO('bank',{...(await DB.get('bank','bs-1')),close:36})`);await no('deleting a statement',`await delO('bank','bs-1')`);
  await no('the mileage rate of that year',`OFF.mileRates={...OFF.mileRates,2025:0.5};await saveOff()`);await no('the tax form',`bkSave({...bkOf(),form:'schc'});await saveOff()`);await no('not counting job miles',`OFF.mileJobs=false;await saveOff()`);
  ok(N+'settings are back as they were',await T(`OFF.mileRates[2025]===0.7&&OFF.mileJobs!==false&&isSCorp()`));
  const may=async(t,f)=>{await T(`(async()=>{window.R1=null;${f}})()`);await pg.waitForFunction(()=>[...document.querySelectorAll('.overlay')].some(o=>/locked/.test(o.textContent)),null,{timeout:4000}).catch(()=>{});const seen=await pg.locator('.overlay',{hasText:'locked'}).count();await shot('3-blocked');await pg.evaluate(()=>document.querySelectorAll('.overlay [data-x="ok"]').forEach(x=>x.click()));await sleep(60);ok(N+'stopped with a message: '+t,seen===1&&(await tots())===T0)};
  await may('undoing an import that has a line in it',`const a=ask;ask=async()=>true;stUndo('B1').finally(()=>{ask=a})`);ok(N+'the whole import is still there',await T(`(async()=>!!(await DB.get('expenses','im1'))&&!!(await DB.get('expenses','im2')))()`));
  await may('a statement answer on a line in it',`BM.answer('bs-1',[['l1',{why:'pers'}]])`);
  await T(`BM.answer('bs-1',[['l2',{why:'pers'}]])`);ok(N+'still works: an answer on a January line of the same statement',await T(`DB.get('bank','bs-1').then(s=>s.lines[1].ans.why==='pers'&&!s.lines[0].ans)`));
  await yes('notes, contact, access and time of day',ch('a',`j.notes='N';j.client.phone='555-0100';j.start='14:00';j.access={how:'call'}`));await yes('a January payment for a December job',ch('a',`j.pay={status:'partial',amount:100,date:'2026-01-09',method:'Cash'}`));await yes('a January refund',ch('b',`j.pay.more=[{id:'q',kind:'refund',amt:50,date:'2026-01-10'}]`));
  await yes('booking and moving jobs in an open month',`await J('y','2026-01-20',100);${ch('e',`j.date='2026-01-06'`)}`);await yes('a note and a receipt on a December expense',`await putO('expenses',{...(await DB.get('expenses','x1')),note:'n',rcpt:['rc']})`);await yes('a January expense',`await putO('expenses',{id:'j1',date:'2026-01-09',cat:'supplies',amt:1,vendor:'V'})`);await yes('next year\'s mileage rate',`OFF.mileRates={...OFF.mileRates,2027:0.7};await saveOff()`);
  await yes('a new price list (the locked month keeps its travel and age fees)',`OFF.tiers=[{miles:20,fee:0},{miles:50,fee:55}];OFF.ageTiers=[{age:30,fee:99}];await saveOff()`);
  /* an inspection dated in it starts; its booking waits */
  const insp=await T(`(async()=>{const t=(await DB.all('templates'))[0],i=newInspection?newInspection(t,{address:'9 Late St',date:'2025-12-29',client:'Late Client'}):null;return i})().catch(e=>'x')`);
  await T(`(async()=>{const i={id:'late1',info:{address:'9 Late St',city:'',date:'2025-12-29',client:'Late Client',time:'10:00'},sections:[],library:[],templateName:'T',updatedAt:1};await CALI.put(i,'')})()`);
  ok(N+'an inspection dated in it starts, and its booking waits',await T(`(async()=>!!(await DB.get('inspections','late1'))&&!(await DB.get('jobs','job-i-late1'))&&LK.waiting().some(h=>h.rid==='job-i-late1'))()`)&&(await tots())===T0);
  /* Google Calendar moves it out (a save the app does by itself) */
  await T(`(async()=>{const j=await G('b');j.date='2026-01-15';j.start='08:00';j.notes='cal';await DB.put('jobs',j,false,true)})()`);ok(N+'a Google Calendar change is held, the date goes back to the calendar',await T(`(async()=>{const j=await G('b');return j.date==='2025-12-12'&&j.notes==='cal'&&j.calDirty===true&&LK.waiting().some(h=>h.rid==='b'&&h.a.join()==='Moved to 1/15/2026')})()`));
  /* undo and redo, Recently deleted, a backup file */
  await T(`LHIST.clear()`);await T(`(async()=>{LHIST.live=true;await LK.add('2025-12','unlock','t');LHIST.act();await putO('expenses',{...(await DB.get('expenses','x1')),amt:44});LHIST.act();await delO('expenses','im1');await LK.add('2025-12','lock','',[],await LK.freeze('2025-12'))})()`);const T2=await tots();
  await T(`LHIST.go(true).catch(()=>{})`);ok(N+'Undo can\'t bring a deleted expense back into it',!(await T(`DB.get('expenses','im1')`))&&(await tots())===T2);await T(`LHIST.go(true).catch(()=>{})`);ok(N+'Undo can\'t change an amount in it',(await tots())===T2,await tots());
  ok(N+'nor can Recently deleted',await T(`tryit(()=>BIN.restore('expenses/im1'))`)==='locked'&&(await tots())===T2);
  await T(`(async()=>{await DB.put('expenses',{...(await DB.get('expenses','x1')),amt:1,note:'from backup'},false,false,true)})()`);ok(N+'nor can a restored backup: it waits',(await tots())===T2&&await T(`DB.get('expenses','x1').then(x=>x.note)`)==='from backup');
  const fr=T(`void FRESH.start()`);await pg.waitForSelector('.overlay');ok(N+'Start fresh is refused',/Start fresh clears money records/.test(await txt('.overlay')));await pg.evaluate(()=>document.querySelectorAll('.overlay').forEach(o=>o.querySelector('[data-x="ok"]').click()));
  /* saved totals: a red warning if they ever differ */
  ok(N+'totals are as locked: no warning',(await T(`LK.differ().then(m=>m.size)`))===0);
  await T(`(async()=>{const e=await DB.get('expenses','x1');await DB.put('expenses',{...e,amt:1000},true)})()`);await T(`go('mlock')`);await pg.waitForSelector('.lkm .bmchk.bad');ok(N+'a red warning with both numbers',/Expenses: \$104\.00 when locked, \$1,060\.00 now/.test(await txt('.lkm .bmchk.bad')),await txt('.lkm .bmchk.bad'));
  await T(`(async()=>{const e=await DB.get('expenses','x1');await DB.put('expenses',{...e,amt:44},true)})()`);
  /* a waiting payment, decided */
  await T(`(async()=>{const j=await G('a');j.pay.more=[{id:'late',kind:'pay',amt:80,date:'2025-12-31',method:'Check'}];await DB.put('jobs',j,false,true);await go('mlock')})()`);await pg.waitForSelector('.lkheld');await shot('4-waiting');
  await T(`(async()=>{S.job=await G('a');S.jobNew=false;S.jobDirty=false;await go('job')})()`);await pg.waitForSelector('.lknote');ok(N+'the booking says a payment is waiting',/Payment \$80\.00 by Check on 12\/31\/2025/.test(await txt('.lknote')));await shot('5-booking');await T(`go('mlock')`);await pg.waitForSelector('.lkheld');
  await tap('.lkheld:has-text("$80.00") [data-lk="move"]');await pg.locator('.overlay [name="d"]').fill('2025-12-30');await tap('.overlay .primary');ok(N+'can\'t be put in a locked month',/locked too/.test(await txt('.overlay .bmchk')));await pg.locator('.overlay [name="d"]').fill('2026-01-11');await tap('.overlay .primary');await sleep(300);
  ok(N+'recorded in January, with its real date in the note',await T(`G('a').then(j=>{const x=j.pay.more.find(y=>y.amt===80);return !!x&&x.date==='2026-01-11'&&/Dated 12\\/31\\/2025/.test(x.note)&&jobPaid(j)===180})`)&&(await tots())===T2);
  /* unlocking */
  await T(`(()=>{localSet('myinsp','i2')})()`);await T('rerender()');await tap('.lkm[data-m="2025-12"] [data-lk="unlock"]');await sleep(150);ok(N+'an inspector can\'t unlock',!(await pg.locator('.overlay').count())&&await T('LK.any()'));await T(`localSet('myinsp','i1')`);await T('rerender()');
  await tap('.lkm[data-m="2025-12"] [data-lk="unlock"]');await pg.locator('.overlay [name="why"]').fill('   ');await pg.locator('.overlay [name="pin"]').fill('4321');await tap('.overlay .primary');ok(N+'a reason is needed',await pg.locator('.overlay [name="why"]').count()===1);
  await pg.locator('.overlay [name="why"]').fill('Forgot a receipt');await shot('6-unlock');await pg.locator('.overlay [name="pin"]').fill('1111');await tap('.overlay .primary');await pg.waitForSelector('.overlay .bmchk.bad:not([hidden])');ok(N+'a wrong PIN does not unlock',await T('LK.any()'));
  await pg.locator('.overlay [name="pin"]').fill('4321');await tap('.overlay .primary');await pg.waitForSelector('.lkm[data-m="2025-12"] [data-lk="lock"]');ok(N+'unlocked, with who and why in the history',/unlocked by Pat Sample[\s\S]*Why: Forgot a receipt/.test(await txt('.lkpage .card:last-child')));
  ok(N+'open again: it can be changed',await T(`tryit(async()=>putO('expenses',{...(await DB.get('expenses','x1')),amt:45}))`)==='saved');
  ok(N+'the history can\'t be deleted',/can't be deleted/.test(await T(`tryit(()=>delO('bank','lk-2025-12'))`)));
  /* the switch */
  await T(`(async()=>{await LK.add('2025-12','lock','',[],await LK.freeze('2025-12'));OFF.feat={};await DB.put('settings',OFF,true)})()`);ok(N+'a lost switch does not open the month',await T(`FEAT.on('mlock')&&LK.any()`));
  T(`void FEAT.set('mlock',false)`);await pg.waitForSelector('.overlay [name="pin"]');await tap('.overlay [data-x]');ok(N+'turning it off needs the PIN and a reason',await T('LK.any()'));
  T(`void FEAT.set('mlock',false)`);await pg.locator('.overlay [name="why"]').fill('Not needed');await pg.locator('.overlay [name="pin"]').fill('4321');await tap('.overlay .primary');await sleep(400);ok(N+'then it unlocks and goes off',await T(`!LK.any()&&!FEAT.on('mlock')`));
  ok(N+'nothing runs off the side',await pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))}
await Promise.all((process.env.ONLY||'pc,phone').split(',').map(run));
await done(b);
