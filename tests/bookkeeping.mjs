// Bookkeeping totals, checked against answers worked out by hand: payments, partial payments, refunds (one in the next year), voided invoices,
// sales tax, mileage, the tax report, the year-end package, W-2 paydays and statement import (the same file twice).
// Everything here is made up. Entries go in through the app's own screens where there is one, and totals are read from the files the app downloads.
// Run: node build-beta.mjs && node tests/bookkeeping.mjs   (SHOTS=<folder> also saves screenshots)
//
// THE BOOKS BY HAND (fixed past years, so the answers never move)
//   2024 payments      A 400.00 (paid Dec 31) + B 200.00 (first part, Dec 31) + C 450.00                              = 1,050.00
//   2025 payments      before sales tax:
//     B 300.00 (second part, Jan 1)   C -100.00 (refund for 2024's job)   D 350.00 - 350.00 = 0    E 300 + 300 - 100 = 500.00
//     H 400.00 client + 80.00 seller  I 425.00 (voided after it was paid)  M 486.00                N 50.00 (cancellation fee)   = 2,141.00
//     sales tax at 7%: E 21.00 + 21.00 - 7.00 = 35.00, M 34.02                                                         =    69.02
//   M: 500.00 + 40.00 travel = 540.00, less 10% (54.00) = 486.00, plus 7% (34.02) = 520.02
import {start} from './_app.mjs';
import fs from 'node:fs';import zlib from 'node:zlib';
const {open,ok,done,bad}=await start();
/* A total that is wrong today and waits for Jacob's decision. It is printed as a warning and does not fail the run, so the other checks stay useful.
   Once the app is fixed the run fails here on purpose: change known(...) into eq(...) then. */
let waiting=0;
const known=(what,got,want)=>{const same=JSON.stringify(got)===JSON.stringify(want);if(same){console.log('FAIL '+what+': right now, so change known() to eq() in tests/bookkeeping.mjs');bad.push('now right: '+what);return}
  waiting++;console.log(`KNOWN ${what}: the app says ${JSON.stringify(got)}, by hand ${JSON.stringify(want)}`);if(process.env.GITHUB_ACTIONS)console.log(`::warning::Known wrong total, ${what}: app ${JSON.stringify(got)}, by hand ${JSON.stringify(want)}`)};
const eq=(what,got,want)=>ok(JSON.stringify(got)===JSON.stringify(want),what,`app ${JSON.stringify(got)}, by hand ${JSON.stringify(want)}`);
/* The app's .csv and .zip files, read without the app's code */
const csv=t=>{const rows=[];let r=[],f='',q=false;t=t.replace(/^\uFEFF/,'');for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}else if(c==='"')q=true;else if(c===','){r.push(f);f=''}else if(c==='\n'){r.push(f);rows.push(r);r=[];f=''}else if(c!=='\r')f+=c}r.push(f);rows.push(r);return rows};
const unzip=b=>{const out={};let o=0;while(b.readUInt32LE(o)===0x04034b50){const crc=b.readUInt32LE(o+14),n=b.readUInt32LE(o+18),l=b.readUInt16LE(o+26),x=b.readUInt16LE(o+28),name=b.toString('utf8',o+30,o+30+l),d=b.subarray(o+30+l+x,o+30+l+x+n);
  if((zlib.crc32(d)>>>0)!==crc)throw new Error('damaged file in the zip: '+name);out[name]=d;o+=30+l+x+n}return out};
const cents=n=>Math.round(n*100)/100;

const p=await open('pc'),T=p.T,wait=ms=>p.waitForTimeout(ms);
const download=async go=>{const [d]=await Promise.all([p.waitForEvent('download'),go()]);return fs.readFileSync(await d.path())};
const tap=async s=>{const l=typeof s==='string'?p.locator(s).first():s;await l.scrollIntoViewIfNeeded();await l.click();await wait(250)};
const set=async(s,v)=>{const l=p.locator(s).first();await l.fill(String(v));await l.dispatchEvent('change');await wait(80)};
const openCards=()=>p.evaluate(()=>document.querySelectorAll('.card.min [data-ckh]').forEach(e=>e.click()));
const job=async id=>{await T(`(async()=>{S.stack=[{view:'home',sec:0}];S.job=JSON.parse(JSON.stringify(await DB.get('jobs','${id}')));S.jobNew=false;S.jobDirty=false;S.view='job';await render()})()`);await p.locator('[data-a="o-jsave"]').first().waitFor();await openCards();await wait(200)};
const save=async id=>{await tap('[data-a="o-jsave"]');for(let k=0;k<20&&await T('S.view')==='job';k++){const y=p.locator('.overlay [data-x="1"]');if(await y.count())await y.first().click();await wait(200)}ok(await T('S.view')!=='job',id+': the booking saved')};
const more=async(kind,amt,date,bid='main')=>{await tap(`[data-a="o-pmore"][data-k="${kind}"][data-b="${bid}"]`);await p.locator('.overlay [name="a"]').fill(String(amt));await p.locator('.overlay [name="d"]').fill(date);await tap('.overlay button.primary')};
const bill=(id,bid='main')=>T(`(async()=>{const j=await DB.get('jobs','${id}');return [billTotal(j,'${bid}'),billTax(j,'${bid}'),billPaid(j,'${bid}'),billRefund(j,'${bid}'),billDue(j,'${bid}')]})()`);
const books=async y=>{await T(`(async()=>{S.bkY=${y};S.stack=[{view:'home',sec:0}];S.view='books';await render()})()`);await p.locator('[data-a="o-bkpkg"]').waitFor();await wait(200)};
const kpi=async l=>p.evaluate(l=>{const k=[...document.querySelectorAll('.kpi')].find(x=>x.querySelector('.l').textContent===l);return [k.querySelector('.v').textContent,(k.querySelector('.s')||{}).textContent||'']},l);
/* Tax report: Analytics, the year picked, "Tax summary" */
const report=async(y,basis='cash')=>{await T(`(async()=>{S.an={range:'custom',from:'${y}-01-01',to:'${y}-12-31',q:'',insp:'',basis:'${basis}'};S.stack=[{view:'home',sec:0}];S.view='admin';await render()})()`);
  const b=p.locator('[data-a="o-taxcsv"]').first();await b.waitFor({state:'attached'});const rows=csv((await download(()=>b.evaluate(e=>e.click()))).toString('utf8'));const L={};for(const r of rows.slice(1))if(r[0])L[r[0]]=+r[2];return {L,miles:+rows.find(r=>r[1]==='Business miles')[2],rows}};
const pack=async y=>{await books(y);return unzip(await download(()=>p.locator('[data-a="o-bkpkg"]').click()))};
const sheet=(z,start)=>{const k=Object.keys(z).find(n=>n.startsWith(start));if(!k)throw new Error('not in the package: '+start);return csv(z[k].toString('utf8'))};
const col=(rows,h)=>{const i=rows[0].indexOf(h);if(i<0)throw new Error('no column '+h);return rows.slice(1).map(r=>r[i])};

/* ---------- The made-up books ---------- */
await T(`(async()=>{for(const s of ['jobs','expenses','quotes'])for(const x of await DB.all(s))await DB.del(s,x.id,true);
  OFF.mileRates={2024:0.67,2025:0.70,2026:0.725};OFF.mileJobs=true;OFF.discounts=[];OFF.mapsKey='';OFF.travelOff=true;OFF.ageOff=true;OFF.bkStart=1;
  OFF.inspectors=[{id:'demo-ins-1',name:'Ina Spector'},{id:'demo-ins-2',name:'Ray Don'}];
  OFF.bk={form:'scorp',mileReimb:true,tax:{on:true,rate:7,name:'Sales tax'},contractors:[{id:'ct-1',name:'Radley Tech',w9:true}]};
  REP.delPin=await delHash('2468');await saveRepNow();await saveOff();
  const J=(id,no,date,price,o={})=>putO('jobs',{...newJob(date),id,invNo:no,insp:'demo-ins-1',start:'09:00',dur:60,address:id+' Sample St',city:'Columbus, IN 47201',client:{name:'Client '+id},services:[{id:'h',name:'Home inspection',price}],travelManual:'0',noAge:1,yearBuilt:'',sqft:'',miles:'',taxRate:'',noAuto:true,access:{type:'',on:date},...o});
  const paid=(amount,date,more)=>({status:'paid',method:'Check',amount,date,note:'',...(more?{more}:{})}),termite={id:'t',name:'Termite inspection',price:80};
  await J('A','T2001','2024-12-30',400,{miles:10,pay:paid(400,'2024-12-31')});
  await J('B','T2002','2024-12-31',500,{miles:12.5,insps:['demo-ins-1','demo-ins-2'],pay:{status:'partial',method:'Check',amount:200,date:'2024-12-31',more:[{id:'b2',kind:'pay',amt:300,date:'2025-01-01',method:'Check'}]}});
  await J('C','T2003','2024-12-10',450,{pay:paid(450,'2024-12-10')});
  await J('D','T2004','2025-03-03',350);
  await J('E','T2005','2025-04-07',600,{taxRate:7});
  await J('G','T2006','2025-06-02',375,{miles:15.3,insps:['demo-ins-1','demo-ins-2'],noDrive:['demo-ins-2']});
  await J('H','T2007','2025-07-01',400,{services:[{id:'h',name:'Home inspection',price:400},termite],pay:paid(400,'2025-07-01'),bills:[{id:'hs',no:2,to:{kind:'seller',name:'Seller H'},items:['s:t'],pay:paid(80,'2025-07-20')}]});
  await J('I','T2008','2025-08-04',425,{miles:99,pay:paid(425,'2025-08-04')});
  await J('J','T2009','2025-08-05',390,{miles:99});
  await J('K','T2010','2025-09-02',400,{services:[{id:'h',name:'Home inspection',price:400},{...termite,price:75}],bills:[{id:'ks',no:2,to:{kind:'seller',name:'Seller K'},items:['s:t'],pay:{status:'unpaid'}}]});
  await J('M','T2011','2025-11-03',500,{travelManual:'40',discounts:[{id:'d1',name:'Returning',kind:'pct',value:10,on:'job'}],taxRate:7,pay:paid(520.02,'2025-11-03')});
  await J('N','T2012','2025-11-10',300,{status:'cancelled',miles:99,pay:{status:'partial',method:'Cash',amount:50,date:'2025-11-10'}});
  /* a drive that is not a job: 18 miles round trip, the second inspector */
  await putO('jobs',{id:'W',kind:'work',date:'2025-06-10',start:'15:00',dur:30,what:'Supply store',place:'Sample Supply',address:'',rtMiles:18,insp:'demo-ins-2',status:'booked',createdAt:1});
  const X=(id,date,cat,amt,o={})=>putO('expenses',{id,date,cat,amt,vendor:id,note:'',insp:'',rep:'',rcpt:[],createdAt:1,...o});
  await X('x-supplies','2025-02-20','supplies',120.5,{rcpt:['rc-1']});await X('x-meal','2025-02-21','meals',80);await X('x-ads','2025-05-05','adv',200);await X('x-dist','2025-05-06','dist',1000);
  await X('x-owed','2025-05-07','supplies',60,{oopBy:'demo-ins-1'});await X('x-back','2025-05-08','office',45,{oopBy:'demo-ins-1',reimb:{at:'2025-05-20',method:'Check'}});
  await X('x-c1','2025-05-09','labor',650,{cont:'ct-1',payM:'Check'});await X('x-c2','2025-05-10','labor',100,{cont:'ct-1',payM:'Card'});
  /* miles typed in keep the rate they were saved with: 42 x 0.655 = 27.51, not 42 x 0.70 */
  await X('x-miles','2025-06-12','mile','',{miles:42,rate:0.655,insp:'demo-ins-1'});
  await DB.put('receipts',{id:'rc-1',d:'data:image/jpeg;base64,'+btoa('made-up receipt')})})()`);

/* ---------- Payments, partial payments and refunds, typed on the booking ---------- */
await job('D');await tap('[data-a="o-pay"][data-v="paid"]');ok(await p.locator('[data-j="pay.amount"]').inputValue()==='350','D: Paid fills in the whole invoice');await set('[data-j="pay.date"]','2025-03-03');
await tap('[data-a="o-pmore"][data-k="refund"]');await p.locator('.overlay [name="a"]').fill('350.01');await p.locator('.overlay [name="d"]').fill('2025-03-20');await p.locator('.overlay button.primary').click();await wait(200);
ok(await p.locator('.overlay [name="a"]').count()===1,'D: a refund of one cent more than was paid is refused');
await p.locator('.overlay [name="a"]').fill('350');await tap('.overlay button.primary');ok(await p.locator('[data-a="o-pmore"][data-k="refund"]').count()===0,'D: nothing is left to refund');await save('D');
eq('D: paid and refunded in full [total, tax, paid, refunded, due]',await bill('D'),[350,0,350,350,0]);
await job('E');eq('E: unpaid, 600 + 7%',await bill('E'),[642,42,0,0,642]);
await tap('[data-a="o-pay"][data-v="partial"]');await set('[data-j="pay.amount"]','321');await set('[data-j="pay.date"]','2025-04-07');await save('E');eq('E: half paid',await bill('E'),[642,42,321,0,321]);
await job('E');await more('pay',321,'2025-05-02');await save('E');eq('E: the second half pays it off',await bill('E'),[642,42,642,0,0]);
await job('E');await more('refund',107,'2025-05-10');await p.shot('1-payments','[data-a="o-pmore"]');await save('E');eq('E: a partial refund does not make it owed again',await bill('E'),[642,42,642,107,0]);
await job('C');await more('refund',100,'2025-01-15');await save('C');eq('C: refunded in the next year',await bill('C'),[450,0,450,100,0]);
eq('E: the payment list, oldest first',await T(`(async()=>payList(await DB.get('jobs','E'),'main').map(x=>[x.kind,x.amt,x.date]))()`),[['pay',321,'2025-04-07'],['pay',321,'2025-05-02'],['refund',107,'2025-05-10']]);
eq('A, B, H, M: totals',[await bill('A'),await bill('B'),await bill('H'),await bill('H','hs'),await bill('M')],[[400,0,400,0,0],[500,0,500,0,0],[400,0,400,0,0],[80,0,80,0,0],[520.02,34.02,520.02,0,0]]);

/* ---------- Voided invoices ---------- */
const voidJob=async id=>{await job(id);await tap('[data-a="o-jdel"]');await tap('.overlay [data-x="1"]');await p.locator('.overlay input[type="password"]').fill('2468');await tap('.overlay form .btn.primary');await wait(400)};
await voidJob('I');await voidJob('J');
eq('I, J: deleting a numbered job keeps it as void',await T(`(async()=>{const r=[];for(const k of ['I','J']){const j=await DB.get('jobs',k);r.push([j.invNo,j.status,!!j.void])}return r})()`),[['T2008','cancelled',true],['T2009','cancelled',true]]);
await job('K');const x=p.locator('[data-a="o-billdel"][data-b="ks"]');await x.scrollIntoViewIfNeeded();await x.click();await wait(300);await x.click();await tap('.overlay [data-x="1"]');
await p.locator('[data-a="o-billdel"]').waitFor({state:'detached'});await tap('[data-a="o-billadd"]');await save('K');
eq('K: a new invoice after a voided one gets a new number',await T(`(async()=>{const j=await DB.get('jobs','K');return [j.voidBills.map(b=>[b.no,b.total]),j.bills.map(b=>[b.no,billTotal(j,b.id)]),billTotal(j,'main'),jobTotal(j)]})()`),[[[2,75]],[[3,75]],400,475]);
eq('the next number skips every used one, voided and cancelled too',await T(`(async()=>nextInvNo(await DB.all('jobs'),'T'))()`),'T2013');

/* ---------- W-2 paydays ---------- */
await books(2025);
const payday=async(o,ok2=true)=>{await p.locator('.overlay [name="d"]').fill(o.d);await p.locator('.overlay [name="p"]').selectOption(o.p||'');if(o.n)await p.locator('.overlay [name="n"]').fill(o.n);if(o.own)await p.locator('.overlay [name="o"]').check();
  for(const k of ['g','w','t','e'])await p.locator(`.overlay [name="${k}"]`).fill(String(o[k]));await p.locator('.overlay button.primary').click();await wait(500)};
const plus=p.locator('button[data-a="o-prun"]:not([data-id])');
await tap(plus);await payday({d:'2025-10-03',n:'Mae Desk',g:400,w:400.01,t:'',e:30.6});ok(await p.locator('.overlay [name="g"]').count()===1,'payday: more withheld than earned is refused');
await p.locator('.overlay [name="w"]').fill('70');await p.locator('.overlay [name="t"]').fill('330');await p.locator('.overlay button.primary').click();await wait(500);
await tap(plus);await payday({d:'2025-10-03',p:'demo-ins-2',own:true,g:650,w:120,t:530,e:45.9});
/* the owner's gross was typed wrong (650): changed to 600 */
await tap(p.locator('button[data-a="o-prun"][data-id]',{hasText:'Ray Don'}));await p.locator('.overlay [name="g"]').fill('600');await p.locator('.overlay [name="t"]').fill('480');await p.locator('.overlay button.primary').click();await wait(500);
/* one entered by mistake and deleted */
await tap(plus);await payday({d:'2025-10-17',n:'Mistake',g:999,w:0,t:'',e:99});await tap(p.locator('button[data-a="o-prun"][data-id]',{hasText:'Mistake'}));await tap('.overlay [data-x="del"]');await tap('.overlay [data-x="1"]');await wait(400);
eq('paydays: pay and the business\'s own payroll tax, never the withholding; a change replaces, a delete leaves nothing',await T(`(async()=>(await DB.all('expenses')).filter(e=>e.pr).map(e=>[e.pr.name,e.cat,e.amt]).sort((a,b)=>a.join().localeCompare(b.join())))()`),[['Mae Desk','tax',30.6],['Mae Desk','wages',400],['Ray Don','offpay',600],['Ray Don','tax',45.9]]);
eq('paydays: the table',await p.evaluate(()=>{const c=[...document.querySelectorAll('.card')].find(x=>/Employee pay \(W-2\)/.test(x.textContent)&&x.querySelector('.pltab'));return [...c.querySelectorAll('.pltab tr')].slice(1).map(r=>[...r.children].map(d=>d.textContent.replace(/\s*\(owner\)/,'').trim())).sort()}),[['Mae Desk','$400','$70','$31'],['Ray Don','$600','$120','$46']]);

/* ---------- Statement import ---------- */
/* By hand: supplies 64.20, two fill-ups 38.75, two coffees 5.00 the same day = 5 expenses, 151.70. One income line, 300.00. Left out: the card payment,
   the IRS, the barber, and a 50.00 deposit that is job N's fee, already counted from the job. */
const BANK=['Date,Description,Amount','02/03/2025,HOME DEPOT #2031,-64.20','02/04/2025,SPEEDWAY 5512,-38.75','02/05/2025,CARD PAYMENT THANK YOU,-500.00','02/06/2025,IRS USATAXPYMT,-900.00','02/07/2025,SPEEDWAY 5512,-38.75','02/08/2025,STARBUCKS 118,-5.00','02/08/2025,STARBUCKS 118,-5.00','02/12/2025,ABC REALTY CLASS,300.00','02/14/2025,JOES BARBER,-25.00','11/12/2025,COUNTER CREDIT,50.00'];
const CARD=['Transaction Date,Description,Amount','03/03/2025,STAPLES 0042,42.10','03/04/2025,VERIZON WIRELESS,90.00','03/20/2025,AUTOPAY PAYMENT,-132.10'];
const choose=async(type,acct,name,lines)=>{await tap('[data-a="o-stimp"]');await p.locator('.overlay [name="t"]').selectOption(type);await p.locator('.overlay [name="a"]').fill(acct);
  await p.locator('.overlay input[type="file"]').setInputFiles({name,mimeType:'text/csv',buffer:Buffer.from(lines.join('\r\n'))});await p.locator('.stlist').waitFor();await wait(200)};
const add=p.locator('.stdlg [data-x="ok"]'),cancel=()=>tap('.stdlg [data-x="no"]');
const pick2=()=>p.evaluate(()=>[...document.querySelectorAll('.stl')].map(r=>[r.querySelector('b').textContent,r.querySelector('select').value]));
const held=()=>T(`(async()=>{const e=(await DB.all('expenses')).filter(x=>x.imp);return [e.filter(x=>!isInc(x)).length,r2(e.filter(x=>!isInc(x)).reduce((s,x)=>s+x.amt,0)),e.filter(isInc).length,r2(e.filter(isInc).reduce((s,x)=>s+x.amt,0))]})()`);
await books(2025);await choose('bank','Sample checking','feb.csv',BANK);
eq('bank statement: what each line is taken for',await pick2(),[['HOME DEPOT #2031','x:supplies'],['SPEEDWAY 5512','x:car'],['CARD PAYMENT THANK YOU','skip'],['IRS USATAXPYMT','skip'],['SPEEDWAY 5512','x:car'],['STARBUCKS 118','x:meals'],['STARBUCKS 118','x:meals'],['ABC REALTY CLASS','skip'],['JOES BARBER','skip'],['COUNTER CREDIT','skip']]);
ok(/Matches a job payment/.test(await p.locator('.stl',{hasText:'COUNTER CREDIT'}).innerText()),'bank statement: a deposit for a job payment is not counted again');
await p.locator('.stl',{hasText:'ABC REALTY CLASS'}).locator('select').selectOption('i:1');await p.shot('2-statement');await add.click();await wait(700);
eq('bank statement: 5 expenses 151.70, 1 income 300.00',await held(),[5,151.7,1,300]);
await choose('bank','Sample checking','feb.csv',BANK);ok(await add.isDisabled()&&(await pick2()).every(r=>r[1]==='skip'),'the same file again: nothing to add');eq('the same file again: every line added before says so',await p.locator('.stwhy',{hasText:'Already imported'}).count(),6);await p.shot('3-same-file-again');await cancel();
await choose('bank','Another name','feb (1).csv',BANK);ok(await add.isDisabled(),'the same file under another account name: nothing to add',JSON.stringify(await pick2()));await cancel();
await choose('bank','Sample checking','feb-mar.csv',[BANK[0],...BANK.slice(5),'03/01/2025,MENARDS 3050,-12.00']);eq('a later file that overlaps: only the new line',(await pick2()).filter(r=>r[1]!=='skip'),[['MENARDS 3050','x:supplies']]);await cancel();
await choose('card','Sample card','card.csv',CARD);eq('card statement: purchases listed as plus amounts',await pick2(),[['STAPLES 0042','x:office'],['VERIZON WIRELESS','x:util'],['AUTOPAY PAYMENT','skip']]);await add.click();await wait(700);
eq('both statements: 7 expenses 283.80, 1 income 300.00',await held(),[7,283.8,1,300]);
/* Quicken file, then Undo */
const OFX=['OFXHEADER:100','<OFX><BANKTRANLIST>','<STMTTRN><DTPOSTED>20250410120000<TRNAMT>-17.25<NAME>USPS PO 1750','</STMTTRN>','<STMTTRN><DTPOSTED>20250411<TRNAMT>-8.00<NAME>USPS PO 1750','</STMTTRN></BANKTRANLIST></OFX>'];
await choose('bank','Sample checking','apr.qfx',OFX);await add.click();await wait(700);eq('Quicken file: 2 more, 25.25',await held(),[9,309.05,1,300]);
await tap(p.locator('[data-a="o-stundo"]').first());await tap('.overlay [data-x="1"]');await wait(500);eq('Undo takes out that file only',await held(),[7,283.8,1,300]);
await T(`(async()=>{for(const [id,line,amt] of [['inc-a','1',150],['inc-b','6',25.75]])await putO('expenses',{id,kind:'inc',line,amt,date:'2025-10-01',vendor:'Sample payer',note:'',createdAt:1})})()`);

/* ---------- Mileage ----------
   2024: A 10 x 2 = 20 mi x .67 = 13.40 (Ina). B 12.5 x 2 = 25 mi x .67 = 16.75, for each of two drivers. 70 mi, 46.90.
   2025: G 15.3 x 2 = 30.6 mi x .70 = 21.42 (Ina; Ray rode along). Supply store 18 mi round trip x .70 = 12.60 (Ray). Typed 42 mi, 27.51 (Ina). 90.6 mi, 61.53.
   Cancelled and voided jobs: no miles. */
const miles=y=>T(`(async()=>mileByPerson(await expRows({},'${y}-01-01','${y}-12-31')).map(g=>[g.name,g.mi,g.amt]))()`);
eq('mileage 2024, per person',await miles(2024),[['Ina Spector',45,30.15],['Ray Don',25,16.75]]);eq('mileage 2025, per person',await miles(2025),[['Ina Spector',72.6,48.93],['Ray Don',18,12.6]]);

/* ---------- Tax report ----------
   Form 1120-S 2025. 1a: 2,141.00 jobs + 150.00 + 300.00 (bank) = 2,591.00. 5: 25.75. 6: 2,616.75.
   7: 600.00. 8: 400.00. 12: 30.60 + 45.90 = 76.50. 16: 200.00.
   20: supplies 120.50, half of 80.00 meals 40.00, paid back 45.00, contractor 750.00, bank 64.20 + 77.50 + half of 10.00, card 132.10, miles 61.53 = 1,295.83.
   Left out: the 60.00 not paid back yet and the 1,000.00 distribution. 21: 2,572.33. 22: 44.42. */
const S2025={'1a':2591,'5':25.75,'6':2616.75,'7':600,'8':400,'12':76.5,'16':200,'20':1295.83,'21':2572.33,'22':44.42};
let r=await report(2025);eq('tax report 2025, Form 1120-S',r.L,S2025);eq('tax report 2025: business miles',r.miles,90.6);
r=await report(2024);eq('tax report 2024: 1,050.00 paid, 46.90 miles',r.L,{'1a':1050,'6':1050,'20':46.9,'21':46.9,'22':1003.1});
/* When booked: 2024 A 400 + B 500 + C 450. 2025: C's refund -100, D 0, E 500, G 375, H 480, I 425 kept, K 475, M 486, N 50 kept = 2,691 + 450 not from jobs. */
eq('income when booked (accrual), 2024 and 2025',[(await report(2024,'accrual')).L['1a'],(await report(2025,'accrual')).L['1a']],[1350,3141]);
await T(`(async()=>{OFF.bk.mileReimb=false;await saveOff()})()`);r=await report(2025);eq('S corp that does not pay miles back: job and work miles 34.02 come out, typed miles stay',[r.L['20'],r.L['22'],r.miles],[1261.81,78.44,90.6]);
/* Schedule C: no officer pay, the 60.00 counts right away. 9: 77.50 gas + 61.53. 11: 750. 18: 45 + 42.10. 22: 120.50 + 60 + 64.20. 24b: 40 + 5. 25: 90. 26: 400. 28: 2,032.33. 31: 584.42. */
await T(`(async()=>{OFF.bk.mileReimb=true;OFF.bk.form='schc';await saveOff()})()`);r=await report(2025);eq('tax report 2025, Schedule C',r.L,{'1':2591,'6':25.75,'7':2616.75,'8':200,'9':139.03,'11':750,'18':87.1,'22':244.7,'23':76.5,'24b':45,'25':90,'26':400,'28':2032.33,'31':584.42});
await T(`(async()=>{OFF.bk.form='scorp';await saveOff()})()`);

/* ---------- Bookkeeping page and year-end package ---------- */
await books(2025);
/* B 300 + D 350 + E 642 + H 480 + I 425 + M 520.02 + N 50 = 2,767.02 in 9 payments; refunds 100 + 350 + 107 = 557; owed G 375 + K 475 = 850 */
eq('Bookkeeping page: received, refunds, still owed',[await kpi('Payments received'),await kpi('Refunds'),await kpi('Still owed')],[['$2,767','9 payments in 2025'],['$557','3 refunds'],['$850','2 jobs, all years']]);
ok(/Collected in 2025: \$69\.02/.test(await p.locator('main').textContent()),'Bookkeeping page: sales tax collected 69.02');await p.shot('4-bookkeeping','.kpis');
const Z=await pack(2025),names=Object.keys(Z);
eq('package: every file is there',['READ ME','1 Tax','2 Income','3 Income','4 Invoices','5 Unpaid','6 Expenses','7 Mileage log - Ina Spector','7 Mileage log - Ray Don','8 Contractors','9 Sales tax','10 Income not','Receipts/'].filter(n=>!names.some(x=>x.startsWith(n))),[]);
eq('package: the receipt photo',Z['Receipts/2025-02-20 x-supplies 120.50.jpg']?.toString(),'made-up receipt');
const sums={};for(const q of sheet(Z,'1 Tax'))if(q[0])sums[q[0]]=+q[2];
const lab=n=>+sheet(Z,'1 Tax').find(q=>q[1].trim().startsWith(n))[2];
eq('package: expense lines and total match the tax report',Object.fromEntries(['5','7','8','12','16','20','21'].map(k=>[k,sums[k]])),Object.fromEntries(['5','7','8','12','16','20','21'].map(k=>[k,S2025[k]])));
eq('package: officer pay, distributions, not paid back, refunds, sales tax, miles',[lab('Officer pay'),lab('Owner distributions'),lab('Paid personally'),lab('Refunds given'),lab('Sales tax collected'),lab('Business miles')],[600,1000,60,557,69.02,90.6]);
const inc=sheet(Z,'2 Income');eq('package: payments received, 12 lines, and the total with the sales tax in it',[inc.length-2,inc.at(-1)[7],inc.at(-1)[8]],[12,'2210.02','69.02']);
eq('package: the next-year refund is in 2025 with its 2024 invoice number',inc.filter(q=>q[1]==='T2003').map(q=>[q[0],q[2],q[7]]),[['2025-01-15','Refund','-100.00']]);
eq('package: and not in the 2024 package',sheet(await pack(2024),'2 Income').slice(1).map(q=>[q[1],q[7]]),[['T2003','450.00'],['T2001','400.00'],['T2002','200.00'],['','1050.00']]);
const iv=sheet(Z,'4 Invoices'),ix=h=>iv[0].indexOf(h);
eq('package: every invoice with its status, paid and balance',iv.slice(1).map(q=>[q[0],q[ix('Status')],q[ix('Total $')],q[ix('Paid $')],q[ix('Balance due $')]]),
  [['T2004','Paid','350.00','350.00','0.00'],['T2005','Paid','642.00','642.00','0.00'],['T2006','Past due','375.00','0.00','375.00'],['T2007','Paid','400.00','400.00','0.00'],['T2007-2','Paid','80.00','80.00','0.00'],['T2008','Void','425.00','425.00','0.00'],['T2009','Void','390.00','0.00','0.00'],
   ['T2010','Past due','400.00','0.00','400.00'],['T2010-2','Void','75.00','0.00','0.00'],['T2010-3','Past due','75.00','0.00','75.00'],['T2011','Paid','520.02','520.02','0.00'],['T2012','Cancelled (paid)','300.00','50.00','0.00']]);
eq('package: unpaid invoices',sheet(Z,'5 Unpaid').slice(1).map(q=>[q[0],q[6]]),[['T2006','375.00'],['T2010','400.00'],['T2010-3','75.00']]);
const ex=sheet(Z,'6 Expenses');eq('package: the expense list adds up to line 21',cents(col(ex,'Deductible $').reduce((s,v)=>s+ +v,0)),2572.33);
eq('package: mileage logs',['Ina Spector','Ray Don'].map(n=>{const q=sheet(Z,'7 Mileage log - '+n).at(-1);return [q[5],q[7]]}),[['72.6','48.93'],['18','12.60']]);
eq('package: contractor paid 750, 650 counts (card left out), needs a 1099',sheet(Z,'8 Contractors')[1].slice(7),['750.00','650.00','Yes, file by Jan 31']);
eq('package: sales tax by month',sheet(Z,'9 Sales tax').slice(1).filter(q=>+q[2]),[['2025-04','300.00','21.00'],['2025-05','200.00','14.00'],['2025-11','536.00','34.02'],['Total','2141.00','69.02']]);
eq('package: income not from jobs',sheet(Z,'10 Income not').at(-1)[5],'475.75');

/* ---------- The four totals Jacob had fixed on 2027-01-01 ---------- */
eq('package: sales tax is not income (lines 1a, 6, 22), the same as the tax report',[sums['1a'],sums['6'],sums['22']],[2591,2616.75,44.42]);
eq('package: income by month adds up without sales tax',cents(sheet(Z,'3 Income').slice(1).reduce((s,q)=>s+ +q[1],0)),2141);
/* 2023, apart from everything above. F: 400 + 7% = 428.00 in three parts. L: 400 + 90 termite billed to the seller, who paid, then that invoice is voided. */
await T(`(async()=>{const J=(id,no,date,o)=>putO('jobs',{...newJob(date),id,invNo:no,insp:'demo-ins-1',start:'09:00',dur:60,address:id+' Sample St',city:'Columbus, IN 47201',client:{name:'Client '+id},services:[{id:'h',name:'Home inspection',price:400}],travelManual:'0',noAge:1,miles:'',taxRate:'',noAuto:true,access:{type:'',on:date},...o});
  await J('F','T1001','2023-03-01',{taxRate:7,pay:{status:'partial',method:'Check',amount:142.67,date:'2023-03-01',more:[{id:'f2',kind:'pay',amt:142.67,date:'2023-04-01'},{id:'f3',kind:'pay',amt:142.66,date:'2023-05-01'}]}});
  await J('L','T1002','2023-06-01',{services:[{id:'h',name:'Home inspection',price:400},{id:'t',name:'Termite inspection',price:90}],pay:{status:'paid',method:'Check',amount:400,date:'2023-06-01'},bills:[{id:'ls',no:2,to:{kind:'seller',name:'Seller L'},items:['s:t'],pay:{status:'paid',method:'Check',amount:90,date:'2023-06-02'}}]});
  await putO('expenses',{id:'x-late',date:'2022-12-28',cat:'supplies',amt:90,vendor:'x-late',note:'',insp:'',rep:'',rcpt:[],createdAt:1,oopBy:'demo-ins-1',reimb:{at:'2023-01-05',method:'Check'}})})()`);
eq('F: paid off in three uneven parts',await bill('F'),[428,28,428,0,0]);
const ev=()=>T(`(async()=>{const e=bkPayEvents(await DB.all('jobs'),'2023-01-01','2023-12-31');return {tax:r2(e.filter(x=>x.j.id==='F').reduce((s,x)=>s+x.tax,0)),L:r2(e.filter(x=>x.j.id==='L').reduce((s,x)=>s+x.amt,0))}})()`);
eq('sales tax on an invoice paid in three uneven parts adds up to the cent',(await ev()).tax,28);
eq('L: 400 + 90 received',(await ev()).L,490);
await job('L');const lx=p.locator('[data-a="o-billdel"][data-b="ls"]');await lx.scrollIntoViewIfNeeded();await lx.click();await wait(300);await lx.click();const say=await p.locator('.overlay .dialog').innerText();await tap('.overlay [data-x="1"]');await save('L');
ok(/\$90 was paid on it and stays in your income/.test(say),'L: voiding a paid invoice says what happens to the money',say);
eq('L: the 90.00 stays in income after the void',(await ev()).L,490);
eq('L: the voided invoice shows what was paid',await T(`(async()=>bkInvoices(await DB.all('jobs'),'2023-06-01','2023-06-30').map(x=>[x.no,x.st,x.tot,x.paid,x.due]))()`),[['T1002','Past due',490,400,90],['T1002-2','Void',90,90,0]]);
/* When booked: F 400 + L 490, whatever was voided */
eq('L: when booked (accrual) it counts once',(await report(2023,'accrual')).L['1a'],890);
/* V: 80 + 7% = 85.60 billed to the seller, paid, 42.80 given back (2.80 tax), then voided */
await T(`(async()=>{const b={id:'vs',no:2,to:{name:'Seller V'},items:['s:t'],total:85.6,tax:5.6,voidAt:1,pay:{status:'paid',amount:85.6,date:'2023-07-02',more:[{id:'v1',kind:'refund',amt:42.8,date:'2023-07-09'}]}};
  await putO('jobs',{...newJob('2023-07-01'),id:'V',invNo:'T1003',insp:'demo-ins-1',services:[{id:'h',name:'Home inspection',price:400}],travelManual:'0',noAge:1,miles:'',taxRate:7,voidBills:[b]})})()`);
eq('V: a voided invoice with tax and a refund [payments, sales tax, its line in the invoice list]',await T(`(async()=>{const J=[await DB.get('jobs','V')],q=bkInvoices(J,'2023-01-01','2023-12-31').find(x=>x.st==='Void');return [bkPayEvents(J,'2023-01-01','2023-12-31').map(x=>[x.no,x.amt,x.tax,x.payer]),[q.sub,q.tax,q.tot,q.paid,q.ref]]})()`),[[['T1003-2',85.6,5.6,'Seller V'],['T1003-2',-42.8,-2.8,'Seller V']],[80,5.6,85.6,85.6,42.8]]);
const ded=y=>T(`(async()=>r2((await expRows({},'${y}-01-01','${y}-12-31',[])).filter(e=>e.sid==='x-late').reduce((s,e)=>s+e.ded,0)))()`);
eq('bought in December 2022, paid back January 5, 2023: counts in 2023 on an S corp [2022, 2023]',[await ded(2022),await ded(2023)],[0,90]);
await T(`(async()=>{await putO('expenses',{id:'x-rep',date:'2022-11-15',cat:'util',amt:30,vendor:'x-rep',note:'',insp:'',rep:'monthly',repUntil:'2022-12-31',rcpt:[],rcptBy:{},createdAt:1,oopBy:'demo-ins-1',reimbBy:{'2022-11-15':{at:'2022-12-01',method:'Check'},'2022-12-15':{at:'2023-01-10',method:'Check'}}})})()`);
eq('a monthly one: each time counts when that one was paid back, and keeps its own day for editing',await T(`(async()=>(await expRows({},'2022-01-01','2023-12-31',[])).filter(e=>e.sid==='x-rep').map(e=>[e.date,e.occ,e.ded]).sort())()`),[['2022-12-01','2022-11-15',30],['2023-01-10','2022-12-15',30]]);
await T(`(async()=>{OFF.bk.form='schc';await saveOff()})()`);eq('Schedule C: still the day it was bought [2022, 2023]',[await ded(2022),await ded(2023)],[90,0]);await T(`(async()=>{OFF.bk.form='scorp';await saveOff()})()`);
if(waiting)console.log(`\n${waiting} known wrong totals waiting for a decision`);
await done();
