// Lock a month across devices: changes made offline are held, never lost and never quietly applied (src/app/08e-month-lock.js).
// pc locks December 2025; phone was offline; old = a device still on an older version that knows nothing about locks.
// Run: node build-beta.mjs && PORT=8794 node tests/month-lock-sync.mjs
import {Drive,open,chromium,go,ok,done} from './_drive.mjs';
const drive=new Drive(),b=await chromium.launch();
const [pc,ph,old]=await Promise.all([open(b,{width:1280,height:800},false,drive,'pc'),open(b,{width:412,height:860},true,drive,'phone'),open(b,{width:1280,height:800},false,drive,'old')]);
await old.T(`(()=>{LK.put=async()=>false;LK.del=async()=>{};LK.pull=(s,c,r,o)=>o;LK.sweep=async(s,r)=>r;LK.revive=async()=>[];LK.keep=async()=>null;LK.offFix=async()=>{};LK.any=()=>false})()`);
const job=`(id,d,price,pay,x={})=>putO('jobs',{...newJob(d),id,address:id+' Sample St',date:d,client:{name:'Client '+id},services:[{id:'s1',name:'Home inspection',price}],pay:pay||{status:'unpaid'},...x})`;
await pc.T(`(async()=>{OFF.inspectors=[{id:'i1',name:'Pat Sample',access:'owner',pinH:await personPinHash('i1','4321')}];OFF.mileRates={2024:0.67,2025:0.7,2026:0.725};await saveOff();localSet('myinsp','i1');const J=${job};
  await J('a','2025-12-10',450,null,{miles:10,insp:'i1'});await J('b','2025-12-12',500,{status:'paid',amount:500,date:'2025-12-12',method:'Check'});await J('c','2025-11-20',300);await J('d','2025-12-15',200);await J('e','2026-01-05',350);
  await putO('expenses',{id:'x1',date:'2025-12-05',cat:'supplies',amt:40,vendor:'Shop'});await putO('expenses',{id:'x2',date:'2025-12-06',cat:'supplies',amt:25,vendor:'Shop two'});await FEAT.set('mlock',true)})()`);
for(const p of [pc,ph,old,pc])await go(p);
const tot=p=>p.T(`(async()=>{const {acc,mi,inc,exp,net}=(await LK.totals(['2025-12']))['2025-12'];return [inc,exp,net,acc,mi].join()})()`);
// by hand: income 500 (b). expenses 65 (miles not counted until paid back). booked 450+500+200. miles 20.
const T0='500,65,435,1150,20';ok('hand total before the lock, on every device',(await tot(pc))===T0&&(await tot(ph))===T0&&(await tot(old))===T0,[await tot(pc),await tot(ph),await tot(old)]);
/* phone, offline: a payment and a note on one booking, a price, a new expense, a deleted expense, a new booking, a January payment for a December job, a rate */
await ph.T(`(async()=>{localSet('devname','Test phone');const g=async id=>JSON.parse(JSON.stringify(await DB.get('jobs',id)));
  let j=await g('a');j.pay={status:'paid',amount:450,date:'2025-12-31',method:'Check'};j.notes='Key under mat';await putO('jobs',j);
  j=await g('b');j.services[0].price=600;await putO('jobs',j);
  j=await g('d');j.pay={status:'paid',amount:200,date:'2026-01-03',method:'Cash'};await putO('jobs',j);
  j=await g('c');j.pay={status:'partial',amount:100,date:'2025-11-25',method:'Cash',more:[{id:'m1',kind:'pay',amt:50,date:'2025-12-02',method:'Cash'},{id:'m2',kind:'pay',amt:60,date:'2026-01-02',method:'Cash'}]};await putO('jobs',j);
  await putO('expenses',{id:'x3',date:'2025-12-20',cat:'supplies',amt:15,vendor:'Late shop'});await delO('expenses','x1');
  await (${job})('n','2025-12-30',275);OFF.mileRates={...OFF.mileRates,2025:0.5};OFF.address='12 New Office Rd';await saveOff()})()`);
/* pc locks December without knowing any of it */
await pc.T(`(async()=>{await LK.add('2025-12','lock','',[],await LK.freeze('2025-12'))})()`);
ok('locking changes no total',(await tot(pc))===T0,await tot(pc));
await go(pc);for(const p of [ph,pc,ph,pc,ph,pc,ph])await go(p);
const held=p=>p.T(`(async()=>{await LK.load();return LK.held.map(h=>[h.s,h.rid,h.del?'del':h.a.join('; '),h.st,h.by.d,h.mv?1:0].join('|')).sort()})()`);
ok('December is the same on both',(await tot(pc))===T0&&(await tot(ph))===T0,[await tot(pc),await tot(ph)]);
const H=await held(pc);console.log(H.join('\n'));
ok('every locked change is waiting, on both devices, once each',H.length===7&&H.every(x=>/Test phone/.test(x))&&JSON.stringify(H)===JSON.stringify(await held(ph)),[H.length,(await held(ph)).length]);
ok('it says who made it, on which device, and that it can go in an open month',H.some(x=>/^jobs\|a\|Payment \$450\.00 by Check on 12\/31\/2025\|wait\|Test phone\|1$/.test(x)));
const J=(p,id,f)=>p.T(`(async()=>{const j=await DB.get('jobs','${id}');return j&&(${f})(j)})()`);
for(const [n,p] of [['pc',pc],['phone',ph]]){
  ok(n+': the note on the same booking went through, the payment did not',(await J(p,'a',`j=>j.notes+jobPaid(j)`))==='Key under mat0');
  ok(n+': a January payment for a December job went through',(await J(p,'d',`j=>jobPaid(j)`))===200);
  ok(n+': of three payments on one booking only the December one is held',(await J(p,'c',`j=>jobPaid(j)`))===160,await J(p,'c',`j=>j.pay`));
  ok(n+': the deleted expense is back, the new one is out',await p.T(`(async()=>!!(await DB.get('expenses','x1'))&&!(await DB.get('expenses','x3')))()`));
  ok(n+': the December mileage rate stayed, the other setting went through',(await p.T(`OFF.mileRates[2025]+OFF.address`))==='0.712 New Office Rd',await p.T(`OFF.mileRates[2025]+OFF.address`));
  ok(n+': the new December booking waits',!(await J(p,'n','j=>1')));
  ok(n+': the booking says a payment is waiting',await p.T(`(async()=>{const j=await DB.get('jobs','a');return /A payment is waiting/.test(LK.note(j))&&LK.paid(j)})()`));
  ok(n+': totals are what was locked',(await p.T(`LK.differ().then(m=>m.size)`))===0)}
/* an older version keeps changing December: caught by the others */
const O0=await old.T(`(async()=>{const j=JSON.parse(JSON.stringify(await DB.get('jobs','b')));j.pay.amount=480;j.notes='From the old one';await putO('jobs',j);await delO('expenses','x2');await putO('expenses',{id:'x4',date:'2025-12-21',cat:'supplies',amt:9,vendor:'Old shop'})})()`);
for(const p of [old,pc,old,ph,pc,old,pc])await go(p);
ok('older version: December is put right everywhere, that device too',(await tot(pc))===T0&&(await tot(ph))===T0&&(await tot(old))===T0,[await tot(pc),await tot(ph),await tot(old)]);
ok('older version: its note went through',(await J(pc,'b','j=>j.notes'))==='From the old one');
const H2=await held(pc);ok('older version: its three changes are waiting',H2.length===10&&JSON.stringify(H2)===JSON.stringify(await held(ph)),H2.filter(x=>!H.includes(x)));
/* deciding: leave out, record in an open month, unlock and use */
const id=(f)=>pc.T(`LK.held.find(h=>${f}).id`);
await pc.T(`LK.close(LK.held.find(h=>h.rid==='x3'),'no')`);
await pc.T(`(async()=>{LK.pin=async()=>'Payment came late';toast=()=>{};await LK.use(LK.held.find(h=>h.rid==='a'))})()`);
ok('unlock and use: the payment is in December',(await tot(pc))==='950,65,885,1150,20',await tot(pc));
ok('unlock and use: the note is still there, and the month is open',(await J(pc,'a','j=>j.notes'))==='Key under mat'&&!(await pc.T('LK.any()')));
await pc.T(`(async()=>{await LK.use(LK.held.find(h=>h.rid==='n'));await LK.use(LK.held.find(h=>h.rid==='x2'));await LK.add('2025-12','lock','',[],await LK.freeze('2025-12'))})()`);
for(const p of [pc,ph,old,pc,ph])await go(p);
// by hand: income 500+450, expenses 40, booked 1150+275, miles 20
const T1='950,40,910,1425,20';ok('locked again with them in: the same on both',(await tot(pc))===T1&&(await tot(ph))===T1,[await tot(pc),await tot(ph)]);
ok('one left out stays left out, and the history is on both',(await held(ph)).some(x=>/x3.*\|no\|/.test(x))&&await ph.T(`LK.all[0].hist.map(h=>h.act).join()`)==='lock,unlock,lock'&&await ph.T(`LK.all[0].hist[1].why`).then(w=>/Payment came late/.test(w)));
/* the same month locked on both, each on its own */
await ph.T(`LK.add('2025-10','lock','',['phone'],{})`);await pc.T(`LK.add('2025-10','lock','',['pc'],{})`);for(const p of [ph,pc,ph,pc,ph])await go(p);
ok('locked on both while apart: both lines are in the history',await pc.T(`LK.all.find(k=>k.m==='2025-10').hist.length`)===2&&await ph.T(`LK.all.find(k=>k.m==='2025-10').hist.length`)===2);
await pc.T(`LK.add('2025-10','unlock','x')`);for(const p of [pc,ph])await go(p);
/* both at once: the phone unlocks while the PC is offline and locks another month; no history is lost */
await ph.T(`LK.add('2025-12','unlock','Phone reason')`);await pc.T(`(async()=>{await LK.add('2025-11','lock','',[],await LK.freeze('2025-11'))})()`);
for(const p of [ph,pc,ph])await go(p);
ok('unlock on one, lock on the other: both kept',await pc.T(`LK.L.map(k=>k.m).join()`)==='2025-11'&&await ph.T(`LK.L.map(k=>k.m).join()`)==='2025-11');
await done(b);
