// Balance sheet on two devices that were both offline (src/app/08f-balance-sheet.js). Everything is made up.
// Run: node build-beta.mjs && PORT=8795 node tests/balance-sheet-sync.mjs
// BY HAND: opening Dec 31, 2024: checking 1,000 = loan 600 + paid-in 400. pc: loan payment 100, of it 20 interest. Phone: owner puts in 300, distribution 50.
//   Checking 1,000 - 100 + 300 - 50 = 1,150. Loan 520. Paid-in 700. Profit -20. Distributions 50. 520 + 700 - 20 - 50 = 1,150.
import {Drive,open,chromium,go,ok,done} from './_drive.mjs';
const drive=new Drive(),b=await chromium.launch();
const [pc,ph]=await Promise.all([open(b,{width:1280,height:800},false,drive,'pc'),open(b,{width:412,height:860},true,drive,'phone')]);
const sheet=p=>p.T(`BS.calc('2025-01-31').then(R=>R&&[R.own,R.loans.map(l=>l.v).join('+'),R.paid,R.now.net,R.now.dist,R.diff,R.causes.length,R.now.gap].join())`),both=async(w,x)=>{const a=await sheet(pc),c=await sheet(ph);ok(w,a===x&&c===x,[a,c,'by hand '+x])};
const pay=(id,prin,int)=>`(async()=>{await putO('expenses',{id:'i${id}',date:'2025-01-10',cat:'int',amt:${int},vendor:'Bank',bsi:'${id}',rcpt:[]});await putO('bank',{id:'${id}',kind:'ev',t:'loanpay',date:'2025-01-10',loan:'ln1',prin:${prin},exp:'i${id}'})})()`;
await pc.T(`(async()=>{OFF.inspectors=[{id:'i1',name:'Pat Sample',access:'owner'}];OFF.bk={form:'scorp'};await saveOff();localSet('myinsp','i1');await FEAT.set('bmatch',true);await FEAT.set('bsheet',true);await putO('bank',{id:'chk',kind:'acct',name:'Sample checking',type:'bank'});await putO('bank',{id:'ln1',kind:'loan',name:'Truck loan'});
  await putO('bank',{id:'bo-open',kind:'open',date:'2024-12-31',acct:{chk:1000},loans:{ln1:600},paid:400,re:0})})()`);
for(const p of [pc,ph,pc])await go(p);
ok('the switch, the loan and the opening balances reach the phone',await ph.T(`(async()=>BS.on()&&(await BS.data()).open.paid===400&&(await BS.data()).loans.length===1)()`));
/* both offline */
await pc.T(pay('v1',80,20));
await ph.T(`(async()=>{await putO('bank',{id:'v2',kind:'ev',t:'ownin',date:'2025-01-12',who:'i1',amt:300});await putO('expenses',{id:'d1',date:'2025-01-20',cat:'dist',amt:50,vendor:'Pat Sample',rcpt:[]});
  await putO('bank',{id:'s1',kind:'stmt',acct:'chk',from:'2025-01-01',to:'2025-01-31',open:1000,close:1150,lines:[{id:'a',d:'2025-01-10',a:-100,n:'LOAN',k:'a',ans:{ref:['bs:v1']}},{id:'b',d:'2025-01-12',a:300,n:'DEPOSIT',k:'b',ans:{ref:['bs:v2']}},{id:'c',d:'2025-01-20',a:-50,n:'CHECK',k:'c',ans:{ref:['exp:d1']}}]})})()`);
ok('before syncing the phone says it is out of balance, because the loan payment is not there yet',(await ph.T(`BS.calc('2025-01-31').then(R=>R.diff+'/'+R.causes.length)`))==='-10000/1',await sheet(ph));
for(const p of [ph,pc,ph,pc])await go(p);
await both('after syncing both devices have everything and the same sheet','115000,52000,70000,-2000,5000,0,0,0');
/* both change the same loan payment offline, the pc last: one version wins whole, principal and interest stay a pair */
await ph.T(pay('v1',70,30));await pc.waitForTimeout(30);await pc.T(pay('v1',75,25));for(const p of [pc,ph,pc,ph])await go(p);
await both('the same payment changed on both: the last one wins on both, still in balance','115000,52500,70000,-2500,5000,0,0,0');
/* deleted on the phone */
await ph.T(`(async()=>{await BS.del(await DB.get('bank','v1'))})()`);for(const p of [ph,pc,ph])await go(p);
ok('deleted on the phone: the payment and its interest are gone on both, and the bank line asks again',(await Promise.all([pc,ph].map(p=>p.T(`(async()=>{const R=await BS.calc('2025-01-31');return !(await DB.get('bank','v1'))&&!(await DB.get('expenses','iv1'))&&R.diff===-10000&&R.causes.length===1&&R.causes[0].go==='line'})()`)))).every(Boolean),[await sheet(pc),await sheet(ph)]);
await done(b);
