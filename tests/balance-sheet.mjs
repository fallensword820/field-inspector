// Balance sheet (src/app/08f-balance-sheet.js). Everything is made up. Run: node build-beta.mjs && node tests/balance-sheet.mjs   (SHOTS=<folder> also saves screenshots)
//
// BY HAND. Opening, Dec 31, 2024: checking 5,000 + savings 2,000 + equipment 4,000 - past depreciation 1,500 = 9,500.
//   Owed: card 300 + loan 3,000 + payroll taxes 200 + owner loan 1,000 = 4,500. Equity: stock 100 + paid-in 2,000 + retained 2,900 = 5,000.
// January 2025: paid 450 (A) and 500 (B). Loan payment 500, of it 80 interest. Equipment 1,200. Distribution 1,000. Card payment 300, on the card only on Feb 1.
//   Transfer 700. On the card: meals 80 and gas 40 (books only). 100 miles at 0.70 typed in.
//   Checking 5,000 + 950 - 500 - 1,200 - 1,000 - 300 - 700 = 2,250. Savings 2,700. On its way 300. Equipment 5,200 - 1,500. Owned 8,950.
//   Card 420, payroll taxes 200, loan 2,580, owner loan 1,000 = 4,200. Profit 950 - 80 - 80 - 40 = 750. Equity 5,000 + 750 - 1,000 = 4,750. Together 8,950.
//   Tax report: 950 - 80 interest - 40 meals - 1,200 equipment - 70 miles = -440. From 750: + 40 - 1,200 + 40 - 70 = -440.
// The rest of 2025: refund 100 (B). Equipment sold for 250, cost 1,000, past depreciation 900: gain 150. Owner put in 800. Owner loan paid back 210, of it 10 interest.
//   Job T 200 + 14 sales tax; the 14 paid to the state. Payday: gross 1,000, held back 150, paycheck 850, business tax 76.50. Payroll taxes paid 300. Depreciation 600.
//   Job Y paid 400 on Dec 30, in the bank on Jan 3. Job U, 375, not paid.
//   Checking 2,250 - 100 + 250 + 800 - 210 + 214 - 14 - 850 - 300 = 2,040. Savings 2,700. On its way 400. Equipment 4,200 - 1,200. Owned 8,140.
//   Card 120, sales tax 0, payroll taxes 200 + 150 + 76.50 - 300 = 126.50, loan 2,580, owner loan 800 = 3,626.50.
//   Profit: income 1,450 - (90 interest + 80 meals + 1,000 pay + 76.50 tax) - 40 gas - 600 depreciation + 150 gain = -286.50. Equity 100 + 2,800 + 2,900 - 286.50 - 1,000 = 4,513.50. Together 8,140.
//   Tax report: 1,450 - 90 - 40 - 1,076.50 - 1,200 - 70 = -1,026.50.
// January 31, 2026: job Z 350. Checking 2,790, nothing on its way. Retained on January 1: 2,900 - 286.50 - 1,000 = 1,613.50. Profit 350. Owned 8,490 = 3,626.50 + 4,863.50.
import {start} from './_app.mjs';
import fs from 'node:fs';import zlib from 'node:zlib';
const {open,ok,done}=await start(),eq=(w,g,x)=>ok(JSON.stringify(g)===JSON.stringify(x),w,`app ${JSON.stringify(g)}, by hand ${JSON.stringify(x)}`);
const unzip=b=>{const out={};let o=0;while(b.readUInt32LE(o)===0x04034b50){const n=b.readUInt32LE(o+18),l=b.readUInt16LE(o+26),x=b.readUInt16LE(o+28);out[b.toString('utf8',o+30,o+30+l)]=b.toString('utf8',o+30+l+x,o+30+l+x+n);o+=30+l+x+n}return out};
const TOT=`(async()=>{const J=(await DB.all('jobs')).filter(isJob),o=[];for(const y of [2025,2026]){const f=y+'-01-01',t=y+'-12-31',C=schedC(incomeRows({},f,t,J),await expRows({},f,t),await incRows({},f,t));o.push([C.gross,C.gi,C.tot,C.net,C.lines])}return o})()`;
const SEED=`(async()=>{localSet('myinsp','i1');for(const s of ['jobs','expenses','quotes','bank'])for(const x of await DB.all(s))await DB.del(s,x.id,true);
  OFF.inspectors=[{id:'i1',name:'Pat Sample',access:'owner'},{id:'i2',name:'Ray Don',access:'inspector'}];OFF.mileRates={2024:0.67,2025:0.70,2026:0.725};OFF.mileJobs=true;OFF.discounts=[];OFF.travelOff=true;OFF.ageOff=true;OFF.ageTiers=[];OFF.bkStart=1;OFF.bk={form:'scorp'};OFF.feat={bmatch:true};await saveOff();
  const J=(id,date,price,pay,o={})=>putO('jobs',{...newJob(date),id,invNo:'T'+id,insp:'i1',start:'09:00',dur:60,address:id+' Sample St',city:'Columbus, IN 47201',client:{name:'Client '+id},services:[{id:'h',name:'Home inspection',price}],travelManual:'0',noAge:1,yearBuilt:'',sqft:'',miles:'',taxRate:'',noAuto:true,pay:pay||{status:'unpaid'},...o}),P=(amount,date,more)=>({status:'paid',method:'Check',amount,date,...(more?{more}:{})});
  await J('A','2025-01-07',450,P(450,'2025-01-07'));await J('B','2025-01-08',500,P(500,'2025-01-08',[{id:'r',kind:'refund',amt:100,date:'2025-02-03',method:'Check'}]));
  await J('T','2025-02-14',200,P(214,'2025-02-14'),{taxRate:7});await J('U','2025-02-01',375);await J('Y','2025-12-30',400,P(400,'2025-12-30'));await J('Z','2026-01-10',350,P(350,'2026-01-10'));
  const X=(id,date,cat,amt,o={})=>putO('expenses',{id,date,cat,amt,vendor:id,note:'',insp:'',rep:'',rcpt:[],createdAt:1,...o});
  await X('meal','2025-01-12','meals',80);await X('camera','2025-01-20','equip',1200);await X('draw','2025-01-25','dist',1000);await X('miles','2025-01-14','mile','',{miles:100,rate:0.70,insp:'i1'});
  const pr={run:'pr1',emp:'i2',name:'Ray Don',gross:1000,wh:150,net:850,er:76.5};await X('pw','2025-02-28','wages',1000,{pr:{...pr,part:'wage'}});await X('pe','2025-02-28','tax',76.5,{pr:{...pr,part:'er'}})})()`;
/* the money records and statements, as the app saves them */
const BOOKS=`(async()=>{const B=x=>putO('bank',x),X=(id,date,amt,b)=>putO('expenses',{id,date,cat:'int',amt,vendor:id,note:'',insp:'',rep:'',rcpt:[],createdAt:1,bsi:b});
  for(const [id,name,type] of [['chk','Sample checking','bank'],['sav','Sample savings','bank'],['crd','Sample card','card']])await B({id,kind:'acct',name,type});await B({id:'ln1',kind:'loan',name:'Truck loan'});
  await B({id:'bo-open',kind:'open',date:'2024-12-31',acct:{chk:5000,sav:2000,crd:-300},equip:4000,dep:1500,loans:{ln1:3000},ptax:200,ol:{i1:1000},stock:100,paid:2000,re:2900});
  const V=(id,t,date,o)=>B({id,kind:'ev',t,date,...o});await X('int1','2025-01-15',80,'v1');await X('int2','2025-02-13',10,'v2');
  await V('v1','loanpay','2025-01-15',{loan:'ln1',prin:420,exp:'int1'});await V('v2','olback','2025-02-13',{who:'i1',amt:200,exp:'int2'});await V('v3','equip','2025-01-20',{name:'Camera',exp:'camera',fin:0});await V('v4','gas','2025-01-13',{amt:40,name:'Fuel stop'});
  await V('v5','sold','2025-02-10',{name:'Old meter',amt:250,cost:1000,dep:900});await V('v6','ownin','2025-02-12',{who:'i1',amt:800});await V('v7','staxpay','2025-02-20',{amt:14});await V('v8','ptaxpay','2025-03-05',{amt:300});await V('v9','dep','2025-12-31',{amt:600});
  let n=0;const L=(d,a,ref,why)=>({id:'l'+(++n),d,a,n:'Line '+n,k:'k'+n,...(ref?{ans:{ref:[].concat(ref)}}:why?{ans:{why}}:{})}),S=(acct,from,to,open,lines)=>B({id:'s-'+acct+from,kind:'stmt',acct,from,to,open,close:r2(open+lines.reduce((t,l)=>t+l.a,0)),lines});
  await S('chk','2025-01-01','2025-01-31',5000,[L('2025-01-10',450,'pay:A:main:first'),L('2025-01-10',500,'pay:B:main:first'),L('2025-01-15',-500,'bs:v1'),L('2025-01-20',-1200,'exp:camera'),L('2025-01-25',-1000,'exp:draw'),L('2025-01-28',-300,'','cardpay'),L('2025-01-29',-700,'','xfer')]);
  await S('chk','2025-02-01','2025-12-31',2250,[L('2025-02-05',-100,'pay:B:main:r'),L('2025-02-11',250,'bs:v5'),L('2025-02-12',800,'bs:v6'),L('2025-02-13',-210,'bs:v2'),L('2025-02-15',214,'pay:T:main:first'),L('2025-02-20',-14,'bs:v7'),L('2025-02-28',-850,'pr:pr1'),L('2025-03-05',-300,'bs:v8')]);
  await S('chk','2026-01-01','2026-01-31',2040,[L('2026-01-03',400,'pay:Y:main:first'),L('2026-01-12',350,'pay:Z:main:first')]);
  await S('sav','2025-01-01','2025-12-31',2000,[L('2025-01-29',700,'','xfer')]);await S('sav','2026-01-01','2026-01-31',2700,[]);
  await S('crd','2025-01-01','2025-01-31',-300,[L('2025-01-12',-80,'exp:meal'),L('2025-01-13',-40,'bs:v4')]);await S('crd','2025-02-01','2025-12-31',-420,[L('2025-02-01',300,'','cardpay')]);await S('crd','2026-01-01','2026-01-31',-120,[])})()`;
const calc=(T,d)=>T(`BS.calc('${d}').then(R=>({own:R.own,owe:R.owe,eqt:R.eqt,diff:R.diff,causes:R.causes.map(c=>[c.t,c.v]),net:R.now.net,dist:R.now.dist,tax:R.now.tax,gap:R.now.gap,re:R.re,way:R.way,cash:R.cash,equip:R.equip,dep:R.dep,loan:(R.loans[0]||{}).v,ol:(R.ol[0]||{}).v,ptax:R.ptax,stax:R.stax,paid:R.paid,bk:R.bk.map(b=>b.v),cards:R.cards.map(b=>-b.v),un:R.un,mk:[...R.bk,...R.cards].flatMap(b=>b.mk)}))`);
const pickK=(o,ks)=>Object.fromEntries(ks.split(',').map(k=>[k,o[k]]));

const run=async size=>{const N=size+': ',p=await open(size),T=p.T,wait=ms=>p.waitForTimeout(ms),tap=async s=>{const l=typeof s==='string'?p.locator(s).first():s;await l.scrollIntoViewIfNeeded();await l.click();await wait(250)};
  const pack=async()=>{const [d]=await Promise.all([p.waitForEvent('download'),T('bkPackage(2025)')]);return unzip(fs.readFileSync(await d.path()))};
  await T(SEED);await p.show('books');ok(await T(`!FEAT.on('bsheet')`)&&await p.locator('#bscard').count()===0,N+'off at the start, nothing on Bookkeeping');const t0=await T(TOT),z0=await pack();
  await T(`FEAT.set('bsheet',true)`);eq(N+'turning it on changes nothing on the tax report',await T(TOT),t0);
  /* ---- the opening screen, by hand ---- */
  await p.show('books');ok(/Type the opening balances/.test(await p.locator('#bscard').innerText()),N+'on: it asks for the opening balances');await tap('[data-bs="open"]');
  const acct=async(t,n)=>{await tap(`[data-bs="acct"][data-t="${t}"]`);await p.locator('.overlay [name="n"]').fill(n);await tap('.overlay .btn.primary')};await acct('bank','My checking');await acct('card','My card');
  await tap('[data-bs="loan"]');await p.locator('.overlay [name="n"]').fill('Truck loan');await tap('.overlay .btn.primary');
  await p.locator('[data-bod]').fill('2024-12-31');await p.locator('[data-bod]').dispatchEvent('change');await wait(200);
  const fill=(l,v)=>p.locator('label.f',{hasText:l}).first().locator('input').fill(v);
  await fill('My checking','5,000.00');await fill('My card, owed','300');await fill('Loan: Truck loan','3000');await fill('Equipment, what it cost','4000');await fill('Past depreciation','1500');await fill('Payroll taxes owed','200');await fill('Retained earnings','4000.01');await wait(200);
  ok(/Out of balance by \$0\.01/.test(await p.locator('#boc').innerText()),N+'one cent off is shown, not filled in',await p.locator('#boc').innerText());
  await fill('Retained earnings','4000');await wait(200);ok(/Both sides match/.test(await p.locator('#boc').innerText()),N+'then it matches');await p.shot('1-opening');await tap('[data-bs="osave"]');await p.locator('#bsok').waitFor();
  eq(N+'saved, a card as a minus number',await T(`DB.get('bank','bo-open').then(o=>[Object.values(o.acct),Object.values(o.loans),o.re,o.date])`),[[5000,-300],[3000],4000,'2024-12-31']);
  /* ---- a loan payment from the bank line, by hand ---- */
  await T(`(async()=>{const a=(await DB.all('bank')).find(x=>x.name==='My checking').id;await putO('bank',{id:'s1',kind:'stmt',acct:a,from:'2025-01-01',to:'2025-01-31',open:5000,close:4500,lines:[{id:'q1',d:'2025-01-15',a:-500,n:'FIRST BANK LOAN',k:'q1'}]});S.bsD='2025-01-31';S.view='bsheet';await render()})()`);
  let t=await p.locator('#app').innerText();ok(/FIRST BANK LOAN/.test(t)&&/Out of balance by/.test(t),N+'a line without an answer is a cause');
  await tap(p.locator('.bscz',{hasText:'FIRST BANK LOAN'}).locator('[data-bs="line"]'));eq(N+'only reasons that say where the money is are left',await p.locator('.bmdlg [data-w]').allInnerTexts(),['Transfer between my accounts','Card payment','Amazon, counted from the order list']);
  await p.locator('.bmdlg [name="cat"]').selectOption('b:loanpay');await tap('.bmdlg [data-x="ok"]');await p.locator('.bsdlg [name="int"]').fill('80');ok(/Lowers the loan by \$420\.00\. Expense: \$80\.00/.test(await p.locator('#bsp').innerText()),N+'it says how the payment is split');await p.shot('2-loan-payment');await tap('.bsdlg .btn.primary');await wait(300);
  eq(N+'the line is matched; the loan, the interest',await T(`(async()=>{const X=await BM.ctx(),R=await BS.calc('2025-01-31');return [BM.sum(X.St[0],X).need.length,R.loans[0].v,R.now.lines.filter(l=>/^Interest/.test(l[0]))]})()`),[0,258000,[['Interest (business loans, cards)',8000]]]);
  eq(N+'only the interest is on the tax report',await T(`(async()=>{const e=await expRows({},'2025-01-15','2025-01-15',[]);return e.map(x=>[x.cat,x.ded])})()`),[['int',80]]);
  /* deleting it takes the interest out too */
  await T(`(async()=>{S.view='bsrec';await render()})()`);await tap('[data-bs="edit"]');await tap('.bsdlg [data-x="del"]');await tap('.overlay [data-x="1"]');await wait(300);eq(N+'deleting the payment takes its interest out',await T(`(async()=>[(await DB.all('expenses')).filter(e=>e.cat==='int').length,(await DB.all('bank')).filter(e=>e.kind==='ev').length])()`),[0,0]);
  /* equipment: part cash, part loan */
  await tap('[data-bs="add"][data-t="equip"]');await p.locator('.bsdlg [name="name"]').fill('Drone');await p.locator('.bsdlg [name="date"]').fill('2025-01-16');await p.locator('.bsdlg [name="amt"]').fill('300');await p.locator('.bsdlg [name="fin"]').fill('900');await p.locator('.bsdlg [name="loan"]').selectOption({label:'Truck loan'});await tap('.bsdlg .btn.primary');await wait(300);
  eq(N+'equipment partly on a loan: cost, loan, and 300 on the tax report',await T(`(async()=>{const R=await BS.calc('2025-01-31');return [R.equip,R.loans[0].v,(await expRows({},'2025-01-16','2025-01-16',[])).map(x=>[x.cat,x.ded])]})()`),[520000,390000,[['equip',300]]]);

  /* ---- the whole made-up year ---- */
  await T(SEED);await T(BOOKS);await T(`FEAT.set('bsheet',true)`);{
  const t1=await T(TOT);eq(N+'tax report 2025 by hand: net',t1[0][3],-1026.5);
  eq(N+'opening day: both sides 9,500',pickK(await calc(T,'2024-12-31'),'own,owe,eqt,diff,causes'),{own:950000,owe:450000,eqt:500000,diff:0,causes:[]});
  eq(N+'January 31, 2025',await calc(T,'2025-01-31'),{own:895000,owe:420000,eqt:475000,diff:0,causes:[],net:75000,dist:100000,tax:-44000,gap:0,re:290000,way:30000,cash:0,equip:520000,dep:150000,loan:258000,ol:100000,ptax:20000,stax:0,paid:200000,bk:[225000,270000],cards:[42000],un:0,mk:[]});
  eq(N+'December 31, 2025',await calc(T,'2025-12-31'),{own:814000,owe:362650,eqt:451350,diff:0,causes:[],net:-28650,dist:100000,tax:-102650,gap:0,re:290000,way:40000,cash:0,equip:420000,dep:120000,loan:258000,ol:80000,ptax:12650,stax:0,paid:280000,bk:[204000,270000],cards:[12000],un:37500,mk:[]});
  const y=await calc(T,'2026-01-31');eq(N+'year change: last year went into retained earnings, this year starts again',pickK(y,'own,owe,eqt,diff,net,dist,re,way'),{own:849000,owe:362650,eqt:486350,diff:0,net:35000,dist:0,re:161350,way:0});
  for(const d of ['2025-01-10','2025-01-14','2025-01-15','2025-01-20','2025-01-25','2025-01-29','2025-02-01','2025-02-04','2025-02-10','2025-02-13','2025-02-16','2025-02-28','2025-06-30','2026-01-01','2026-01-02'])eq(N+'balances on '+d,pickK(await calc(T,d),'diff,causes,gap'),{diff:0,causes:[],gap:0});
  await T(`(async()=>{S.bsD='2025-12-31';S.stack=[{view:'home',sec:0}];S.view='bsheet';await render()})()`);t=await p.locator('#app').innerText();
  ok(/Both sides match to the cent/.test(t)&&/Draft for accountant review/.test(t)&&/Unpaid invoices \(1\)/.test(t)&&/\$375\.00/.test(t),N+'the screen: matches, draft, unpaid invoice as a note');ok(await T('document.documentElement.scrollWidth<=innerWidth+1'),N+'nothing runs off the side');await T('scrollTo(0,0)');await p.shot('3-sheet');await p.shot('4-sheet-below','[data-g="owe"]');await p.shot('5-book-and-tax','#bsdiff');
  /* year-end package */
  const z=await pack(),names=Object.keys(z),f=n=>z[names.find(x=>x.startsWith(n))]||'';ok(['11 Balance','12 Book','13 Balance'].every(n=>/DRAFT for accountant review/.test(names.find(x=>x.startsWith(n))||'')&&/^\uFEFFDraft for accountant review/.test(f(n))),N+'three files in the package, marked as a draft',names.join());
  ok(/Total owned,15,9500\.00,8140\.00/.test(f('11'))&&/Retained earnings,24,2900\.00,1613\.50/.test(f('11'))&&/Owed plus equity,27,9500\.00,8140\.00/.test(f('11')),N+'start and end of the year',f('11'));ok(/Book profit,-286\.50/.test(f('12'))&&/Profit on the tax report,-1026\.50/.test(f('12')),N+'book and tax profit in the package',f('12'));ok(/Loan payment,Truck loan,500\.00,80\.00/.test(f('13'))&&/Distribution to an owner,draw,1000\.00/.test(f('13')),N+'the records behind it',f('13'));
  await T(`FEAT.set('bsheet',false)`);const zo=await pack(),same=o=>Object.fromEntries(Object.entries(o).filter(([k])=>!/^(1[123] B|READ)/.test(k)));ok(JSON.stringify(same(zo))===JSON.stringify(same(z)),N+'the other files are the same with it on or off');ok(!Object.keys(zo).some(k=>/^1[123] B/.test(k)),N+'off: no balance sheet files');eq(N+'off: the same tax report',await T(TOT),t1);await T(`FEAT.set('bsheet',true)`);
  /* ---- out of balance: every cause has its amount, together they are the difference ---- */
  const C=async(w,js,d,want)=>{await T(`(async()=>{window.__b=await DB.all('bank');window.__e=await DB.all('expenses');window.__j=await DB.all('jobs')})()`);await T(`(async()=>{${js}})()`);const r=await calc(T,d);ok(r.diff===want&&r.causes.reduce((t,c)=>t+c[1],0)===want&&!r.causes.some(c=>c[0]==='Not explained')&&r.causes.length>0,N+w,JSON.stringify([r.diff,r.causes]));return r};
  const back=()=>T(`(async()=>{for(const [s,L] of [['bank',window.__b],['expenses',window.__e],['jobs',window.__j]]){for(const x of await DB.all(s))if(!L.some(y=>y.id===x.id))await DB.del(s,x.id,true);for(const x of L){const y=JSON.parse(JSON.stringify(x));delete y._u;await DB.put(s,y)}}})()`);
  const ln=(id,f)=>`const s=(await DB.all('bank')).find(s=>(s.lines||[]).some(l=>l.id==='${id}'));const l=s.lines.find(l=>l.id==='${id}');${f};await putO('bank',s)`;
  await C('a line without an answer, and its payment: they cancel out, both are listed',ln('l1','delete l.ans'),'2025-01-31',0);await back();
  await C('an expense on no statement',`await putO('expenses',{id:'ghost',date:'2025-01-22',cat:'supplies',amt:33.33,vendor:'Ghost',rep:'',rcpt:[]})`,'2025-01-31',3333);
  await T(`(async()=>{S.bsD='2025-01-31';S.view='bsheet';await render()})()`);t=await p.locator('#app').innerText();ok(/Out of balance by \$33\.33/.test(t)&&/This is exactly the difference/.test(t),N+'the screen says the amount and points at the cause');await T('scrollTo(0,0)');await p.shot('6-out-of-balance');
  await tap('[data-bs="cash"]');await tap('.overlay [data-x="1"]');await wait(300);eq(N+'"It was cash" takes it from cash on hand',pickK(await calc(T,'2025-01-31'),'diff,cash'),{diff:0,cash:-3333});await back();
  await C('a transfer with one side',`const s=await DB.get('bank','s-sav2025-01-01');s.lines=[];s.close=2000;await putO('bank',s);const q=await DB.get('bank','s-sav2026-01-01');q.open=q.close=2000;await putO('bank',q)`,'2025-01-31',-70000);await back();
  await C('a line marked Personal',ln('l5',"l.ans={why:'pers'}"),'2025-01-31',0);await back();
  await C('a statement is missing',`await DB.del('bank','s-chk2025-02-01',true)`,'2026-01-31',0);await back();
  await C('opening balances that were off',`const o=await DB.get('bank','bo-open');o.re=2800;await putO('bank',o)`,'2025-01-31',10000);await back();
  await C('the opening bank balance is not what the statement says',`const o=await DB.get('bank','bo-open');o.acct.chk=4900;o.re=2800;await putO('bank',o)`,'2025-01-31',10000);await back();
  await C('a paycheck not on a statement',ln('l14','l.ans={why:\'payroll\'}'),'2025-12-31',0);await back();
  const nm=await calc(T,'2026-02-10');ok(nm.diff===0&&nm.mk.length===3&&/no statement after 1\/31\/2026/.test(nm.mk[0]),N+'after the last statement: marked',nm.mk.join('|'));
  /* an adjustment always has two sides */
  await T(`putO('bank',{id:'v20',kind:'ev',t:'adj',date:'2025-01-31',dr:'pl',cr:'ptax',amt:55})`);const a=await calc(T,'2025-01-31');eq(N+"accountant's adjustment: still balances, profit and tax owed move",pickK(a,'diff,net,ptax,gap,tax'),{diff:0,net:69500,ptax:25500,gap:0,tax:-44000});await T(`DB.del('bank','v20',true)`);
  /* ---- a locked month ---- */
  await T(`(async()=>{localSet('myinsp','i1');OFF.inspectors[0].pinH=await personPinHash('i1','4321');await FEAT.set('mlock',true);await LK.add('2025-01','lock','',[],await LK.freeze('2025-01'));LK.tell=async()=>{}})()`);
  eq(N+'locked January: no new record, no change, no delete, no new opening balance; February is open',await T(`(async()=>{const t=async f=>{try{await f();return 'saved'}catch(e){return e.lock?'locked':e.message}},v=await DB.get('bank','v1'),o=await DB.get('bank','bo-open');return [await t(()=>putO('bank',{id:'n1',kind:'ev',t:'dep',date:'2025-01-30',amt:5})),await t(()=>putO('bank',{...v,prin:400})),await t(()=>delO('bank','v1')),await t(()=>putO('bank',{...o,re:1})),await t(()=>putO('bank',{id:'n2',kind:'ev',t:'dep',date:'2025-02-20',amt:5}))]})()`),['locked','locked','locked','locked','saved']);
  }
  await p.show('books');ok(await p.locator('#bscard').count()===1,N+'the card on Bookkeeping');await p.close()};
await Promise.all(['phone','tablet','pc'].map(run));await done();
