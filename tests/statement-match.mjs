// Match my bank statement (src/app/08d-statement-match.js): balances to the cent, every line kept, matches, payouts with a fee and a refund,
// missing statements, the same file twice, and that no total changes. Everything is made up. Two screen sizes.
// Run: node build-beta.mjs && node tests/statement-match.mjs   (SHOTS=<folder> also saves screenshots)
//
// BY HAND, January 2025, bank:  1,000.00 opening
//   -64.20 hardware  -500.00 card payment  -900.00 income tax  -25.00 barber (personal)  +873.50 Square payout  +50.00 check  -200.00 owner draw  = -765.70
//   closing 234.30.   The payout: 450.00 + 500.00 - 50.00 refund - 26.50 fee = 873.50
// Card, January 2025: owed 300.00, purchases 42.10 + 90.00, payment 500.00 = owed -67.90 (the card company owes 67.90)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
const eq=(what,got,want)=>ok(JSON.stringify(got)===JSON.stringify(want),what,`app ${JSON.stringify(got)}, by hand ${JSON.stringify(want)}`);
const BANK=['Date,Description,Amount','01/03/2025,HOME DEPOT #2031,-64.20','01/05/2025,CARD PAYMENT THANK YOU,-500.00','01/06/2025,IRS USATAXPYMT,-900.00','01/08/2025,JOES BARBER,-25.00','01/10/2025,SQUARE INC DEPOSIT,873.50','01/14/2025,COUNTER CREDIT,50.00','01/20/2025,CHECK 1201,-200.00'];
const TOT=`(async()=>{const J=(await DB.all('jobs')).filter(isJob),f='2025-01-01',t='2025-12-31',C=schedC(incomeRows({},f,t,J),await expRows({},f,t),await incRows({},f,t));return [C.gross,C.gi,C.tot,C.net]})()`;
const run=async size=>{const N=size+': ',p=await open(size),T=p.T,wait=ms=>p.waitForTimeout(ms);
  const tap=async s=>{const l=typeof s==='string'?p.locator(s).first():s;await l.scrollIntoViewIfNeeded();await l.click();await wait(200)};
  const file=(name,lines)=>({name,mimeType:'text/csv',buffer:Buffer.from(Array.isArray(lines)?lines.join('\r\n'):lines)});
  const choose=async(type,acct,f)=>{await T(`(async()=>{S.stack=[{view:'home',sec:0}];S.view='bmatch';await render()})()`);await tap('[data-a="o-stimp"]');await p.locator('.overlay [name="t"]').selectOption(type);await wait(80);
    const s=p.locator('.overlay [name="ba"]'),has=await s.locator('option',{hasText:acct}).count();await s.selectOption(has?{label:await s.locator('option',{hasText:acct}).first().innerText()}:'');if(!has)await p.locator('.overlay [name="a"]').fill(acct);
    await p.locator('.overlay input[type="file"]').setInputFiles(f);await wait(250)};
  const dates=async(o,go=true)=>{for(const [k,v] of Object.entries(o)){const l=p.locator(`.overlay [name="${k}"]`);await l.fill(v)}const t=await p.locator('#bmchk').innerText();if(go){await tap('.overlay .btn.primary');await p.locator('.stlist').waitFor()}return t};
  const ok1=p.locator('.stdlg [data-x="ok"]'),save=async()=>{await ok1.click();await p.locator('#bmhead').waitFor();await wait(250)};
  const st=()=>T(`(async()=>{const X=await BM.ctx(),s=X.St.find(x=>x.id===S.stm),q=BM.sum(s,X);return {n:q.n,diff:q.diff,ok:q.ok,need:q.need.map(l=>l.n)}})()`);
  const line=async n=>{await tap(p.locator('.bmln',{hasText:n}).locator('.bmopen'));await p.locator('.bmdlg').waitFor()};
  await T(`(async()=>{for(const s of ['jobs','expenses','quotes'])for(const x of await DB.all(s))await DB.del(s,x.id,true);OFF.mileJobs=false;OFF.discounts=[];OFF.travelOff=true;OFF.ageOff=true;OFF.bkStart=1;OFF.bk={form:'scorp'};await saveOff();
    const J=(id,no,date,price,pay)=>putO('jobs',{...newJob(date),id,invNo:no,insp:'demo-ins-1',start:'09:00',dur:60,address:id+' Sample St',city:'Columbus, IN 47201',client:{name:'Client '+id},services:[{id:'h',name:'Home inspection',price}],travelManual:'0',noAge:1,yearBuilt:'',sqft:'',miles:'',taxRate:'',noAuto:true,pay});
    await J('A','T1','2025-01-07',450,{status:'paid',method:'Square',amount:450,date:'2025-01-07'});
    await J('B','T2','2025-01-08',500,{status:'paid',method:'Square',amount:500,date:'2025-01-08',more:[{id:'b2',kind:'refund',amt:50,date:'2025-01-09',method:'Square'}]});
    await J('C','T3','2025-01-13',50,{status:'paid',method:'Check',amount:50,date:'2025-01-13'});
    await J('D','T4','2025-01-15',375,{status:'paid',method:'Check',amount:375,date:'2025-01-15'});
    await J('E','T5','2025-01-16',80,{status:'paid',method:'Cash',amount:80,date:'2025-01-16'})})()`);
  const t0=await T(TOT);eq(N+'the books to start with [gross, income, expenses, net]',t0,[1405,1405,0,1405]);
  /* Off: nothing shows, importing is as before */
  await p.show('books');ok(await p.locator('#bmcard').count()===0,N+'off at the start: no card on Bookkeeping');ok(await T(`!FEAT.on('bmatch')`),N+'the switch starts off');
  eq(N+'Import a statement sits right under Expenses and receipts',await p.evaluate(()=>{const c=document.querySelector('#stimpcard');return [document.querySelectorAll('[data-a="o-stimp"]').length,c.previousElementSibling.querySelector('b').textContent]}),[1,'Expenses and receipts']);
  await T(`FEAT.set('bmatch',true)`);eq(N+'turning it on changes no total',await T(TOT),t0);await p.show('books');ok(await p.locator('#bmcard').count()===1,N+'on: the card shows');

  /* A bank statement, one cent off first */
  await choose('bank','Sample checking',file('jan.csv',BANK));
  ok(/type them from the statement/.test(await p.locator('#bmhint').innerText()),N+'a file with no balances says so');
  ok(/Off by \$0\.01/.test(await dates({f:'2025-01-01',t:'2025-01-31',o:'1,000.00',c:'234.31'},false)),N+'one cent off is shown');
  ok(/Adds up to the cent/.test(await dates({c:'234.30'},false)),N+'the right balance adds up');await p.shot('1-dates');await dates({});
  await p.locator('.stl',{hasText:'SQUARE INC'}).locator('select').selectOption('i:1');ok(await p.locator('.stl',{hasText:'SQUARE INC'}).locator('select').inputValue()==='skip',N+'a payout can\'t be added as income');
  await p.locator('[data-bulk]').selectOption('i:1');ok(await p.locator('.stl',{hasText:'SQUARE INC'}).locator('select').inputValue()==='skip',N+'not with "set every line" either');
  await p.locator('.stdlg [data-x="no"]').click();await choose('bank','Sample checking',file('jan.csv',BANK));await dates({f:'2025-01-01',t:'2025-01-31',o:'1000',c:'234.30'});await save();
  let s=await st();eq(N+'every line is kept, skipped ones too; only the added expense is answered',[s.n,s.diff,s.need.length],[7,0,6]);
  eq(N+'the totals: only the 64.20 expense that was added',await T(TOT),[1405,1405,64.2,1340.8]);const t1=await T(TOT);
  await p.shot('2-statement');
  /* Suggestions */
  const txt=n=>p.locator('.bmln',{hasText:n}).innerText();
  ok(/Card payment/.test(await txt('CARD PAYMENT'))&&/Income tax/.test(await txt('IRS'))&&/Client C/.test(await txt('COUNTER'))&&/Payout/.test(await txt('SQUARE'))&&/Tap to say/.test(await txt('BARBER')),N+'suggestions: card payment, tax, the check from job C; the payout and the barber are left to a person');
  await tap('[data-bm="sugall"]');eq(N+'accepting them answers three',(await st()).need,['JOES BARBER','SQUARE INC DEPOSIT','CHECK 1201']);
  await line('JOES BARBER');ok(await ok1.isDisabled(),N+'nothing picked: Save is off');await tap('.bmdlg [data-w="other"]');ok(await ok1.isDisabled(),N+'"Other" needs a note');await tap('.bmdlg [data-w="pers"]');await ok1.click();await wait(250);
  await line('CHECK 1201');await tap('.bmdlg [data-w="draw"]');await ok1.click();await wait(250);
  eq(N+'reasons change no total',await T(TOT),t1);
  /* The payout */
  await line('SQUARE INC');const pick=async k=>tap(p.locator(`.bmrec [data-k="${k}"]`));
  ok(await p.locator('.bmdlg [name="cat"]').count()===0,N+'the payout has no "add to my books"');
  await pick('pay:A:main:first');await pick('pay:B:main:first');ok(/\$76\.50 is not explained/.test(await p.locator('#bmsum').innerText())&&await ok1.isDisabled(),N+'two payments alone: 76.50 not explained, Save is off',await p.locator('#bmsum').innerText());
  await pick('pay:B:main:b2');await p.locator('.bmdlg [name="fee"]').fill('26.49');ok(/\$0\.01 is not explained/.test(await p.locator('#bmsum').innerText())&&await ok1.isDisabled(),N+'a fee one cent wrong: not a match');
  await p.locator('.bmdlg [name="fee"]').fill('26.50');ok(/Matches to the cent/.test(await p.locator('#bmsum').innerText())&&await ok1.isDisabled(),N+'adds up, and waits for what to do with the fee');
  await p.locator('.bmdlg [name="fw"]').selectOption('no');await p.shot('3-payout');await ok1.click();await wait(300);
  s=await st();eq(N+'everything is matched',[s.ok,s.need],[true,[]]);eq(N+'matching a payout adds no income and no expense',await T(TOT),t1);
  /* The fee as an expense */
  await tap('[data-bm="show"][data-v="all"]');await p.shot('4-all');await line('SQUARE INC');await p.locator('.bmdlg [name="fw"]').selectOption('add');await ok1.click();await wait(300);
  eq(N+'the fee added when asked: 26.50 more in expenses',await T(TOT),[1405,1405,90.7,1314.3]);
  await line('SQUARE INC');await ok1.click();await wait(300);eq(N+'saving it again does not add the fee twice',await T(TOT),[1405,1405,90.7,1314.3]);
  await line('SQUARE INC');await tap('.bmdlg [data-x="clear"]');eq(N+'clearing the match takes the fee out again',await T(TOT),t1);
  await T(`LHIST.go(true)`);await wait(300);eq(N+'Undo puts the match and its fee back',[(await st()).need,await T(TOT)],[[],[1405,1405,90.7,1314.3]]);
  /* Not on a statement: the 375.00 check that never came, not the cash */
  await p.show('bmatch');const loose=await T(`(async()=>BM.loose(await BM.ctx()).map(r=>[r.t,r.a]))()`);eq(N+'in the books but on no statement: the check, not the cash',loose,[['Client D',37500]]);
  /* A record changed later: the match is no longer right */
  await T(`(async()=>{const j=await DB.get('jobs','C');j.pay.amount=40;await putO('jobs',j)})()`);ok(/now adds up to \$40\.00, not \$50\.00/.test(await T(`(async()=>{const X=await BM.ctx(),q=BM.sum(X.St[0],X);return q.st.map(x=>x.bad||'').join('')})()`)),N+'a payment changed later: its line needs an answer again');
  await T(`(async()=>{const j=await DB.get('jobs','C');j.pay.amount=50;await putO('jobs',j)})()`);

  /* The same file again */
  const n0=await T(`(async()=>[(await DB.all('expenses')).length,(await DB.all('bank')).length])()`);
  await choose('bank','Sample checking',file('jan.csv',BANK));await dates({f:'2025-01-01',t:'2025-01-31'});ok(await ok1.isDisabled()&&await p.locator('.stl').count()===0,N+'the same file again: no lines left, nothing to save');await p.locator('.stdlg [data-x="no"]').click();
  eq(N+'and nothing was added',await T(`(async()=>[(await DB.all('expenses')).length,(await DB.all('bank')).length])()`),n0);
  /* A file for two months: only the statement's own days; February is missing, March opens wrong */
  await choose('bank','Sample checking',file('mar.csv',['Date,Description,Amount,Balance','02/27/2025,BANK FEE REFUND,1.00,501.00','03/03/2025,STAPLES 0042,-10.00,491.00','03/09/2025,MOBILE DEPOSIT,20.00,511.00']));
  await p.locator('.overlay [name="f"]').fill('2025-03-01');await p.locator('.overlay [name="t"]').fill('2025-03-31');ok(/1 line is outside/.test(await p.locator('#bmhint').innerText())&&await p.locator('.overlay [name="o"]').inputValue()==='501.00'&&await p.locator('.overlay [name="c"]').inputValue()==='511.00',N+'balances read from a running balance column; the February line is left out and said so');
  await dates({});await save();eq(N+'two lines, adds up',[(await st()).n,(await st()).ok],[2,true]);
  let W=await T(`(async()=>{const X=await BM.ctx();return BM.warn(X.A[0].id,X).map(w=>w.k+' '+w.t)})()`);ok(W.some(w=>/^gap .*2\/1\/2025 to 2\/28\/2025/.test(w)),N+'February is missing',W.join());
  await choose('bank','Sample checking',file('feb.csv',['Date,Description,Amount','02/10/2025,STAPLES 0042,-34.30']));ok(await p.locator('.overlay [name="f"]').inputValue()==='2025-02-01'&&await p.locator('.overlay [name="o"]').inputValue()==='234.30',N+'the next statement starts where the last one ended');
  await dates({t:'2025-02-28',c:'200.00'});await save();W=await T(`(async()=>{const X=await BM.ctx();return BM.warn(X.A[0].id,X).map(w=>w.k+' '+w.t)})()`);ok(!W.some(w=>/^gap/.test(w))&&W.some(w=>/^open .*opens at \$501\.00.*closed at \$200\.00/.test(w)),N+'filled in; now March opens at the wrong balance',W.join());
  /* A card, a Quicken file: closing balance on another day is not used; the wrong account is refused */
  const QFX=(acct,at)=>`OFXHEADER:100\n<OFX><CCSTMTRS><CCACCTFROM><ACCTID>40001111222${acct}</CCACCTFROM><BANKTRANLIST><DTSTART>20250101<DTEND>20250131<STMTTRN><DTPOSTED>20250103<TRNAMT>-42.10<FITID>1<NAME>STAPLES 0042</STMTTRN><STMTTRN><DTPOSTED>20250104<TRNAMT>-45.00<FITID>2<NAME>SHELL OIL</STMTTRN><STMTTRN><DTPOSTED>20250104<TRNAMT>-45.00<FITID>3<NAME>SHELL OIL</STMTTRN><STMTTRN><DTPOSTED>20250105<TRNAMT>500.00<FITID>4<NAME>PAYMENT THANK YOU</STMTTRN></BANKTRANLIST><LEDGERBAL><BALAMT>67.90<DTASOF>${at}</LEDGERBAL></CCSTMTRS></OFX>`;
  await choose('card','Sample card',file('c.qfx',QFX('3333','20250209')));ok(await p.locator('.overlay [name="c"]').inputValue()===''&&/may not be the day/.test(await p.locator('#bmhint').innerText())&&await p.locator('.overlay [name="o"]').inputValue()==='',N+'Quicken: a balance from another day is not filled in, and no opening balance is made up');
  await tap('.overlay [data-x]');await choose('card','Sample card',file('c.qfx',QFX('3333','20250131')));ok(await p.locator('.overlay [name="c"]').inputValue()==='-67.90',N+'Quicken: the closing balance is filled in when its day is the last day');
  ok(/Adds up/.test(await dates({o:'300.00'},false)),N+'card: owed 300.00, 132.10 bought, 500.00 paid, owed -67.90');await dates({});await save();
  s=await st();eq(N+'card: four lines, two equal fill-ups kept apart',[s.n,s.ok],[4,true]);
  await choose('card','Sample card',file('c.qfx',QFX('9999','20250131')));ok(/ending in 9999/.test(await p.locator('#sterr').innerText()),N+'a file for another account is refused');await p.locator('.overlay [data-x]').first().click();
  await p.show('bmatch');await p.shot('5-accounts');
  /* Delete a statement with what it added */
  const t2=await T(TOT);await p.locator('.bmst',{hasText:'2/1/2025'}).click();await wait(250);await tap('[data-bm="del"]');await tap('.overlay [data-x="all"]');await wait(400);
  eq(N+'a statement deleted with its 34.30 expense',await T(TOT),[t2[0],t2[1],Math.round((t2[2]-34.3)*100)/100,Math.round((t2[3]+34.3)*100)/100]);
  /* Roles: only people who can open Bookkeeping */
  await T(`(async()=>{OFF.rolesOn=true;const x=OFF.inspectors.find(i=>i.id==='demo-ins-1');x.access='inspector';await saveOff()})()`);await p.show('bmatch');ok(await p.locator('.bmst').count()===0,N+'an inspector can\'t open the statements');
  await T(`(async()=>{OFF.rolesOn=false;await saveOff();await FEAT.set('bmatch',false)})()`);await p.show('books');ok(await p.locator('#bmcard').count()===0,N+'turned off: hidden again');ok(await T(`(async()=>(await DB.all('bank')).length>3)()`),N+'and the statements are kept');
  const w=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);ok(w<=0,N+'nothing runs off the side')};
await Promise.all((process.env.ONLY||'pc,phone').split(',').map(run));
await done();
