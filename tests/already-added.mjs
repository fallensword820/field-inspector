// "Looks already added" when a receipt is typed or snapped after the statement was imported.
// Run: node build-beta.mjs && node tests/already-added.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
let PNG;/* a made-up receipt, drawn below */
for(const size of ['pc','phone','tablet']){const p=await open(size),n=t=>size+': '+t,box=p.locator('#xdup'),save=p.locator('.overlay form .btn.primary',{hasText:/^Save$/});
  PNG=Buffer.from(await p.evaluate(()=>{const c=document.createElement('canvas');c.width=300;c.height=420;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,300,420);x.fillStyle='#111';x.font='bold 34px monospace';x.fillText("LOWE'S",85,55);x.font='22px monospace';['LADDER HOOKS  42.10','TAX            2.95','TOTAL        $45.05','','VISA','THANK YOU'].forEach((t,i)=>x.fillText(t,18,120+i*44));return c.toDataURL('image/png').split(',')[1]}),'base64');
  /* made-up books: a card statement already imported, one typed in, one that repeats, one at another store */
  await p.T(`(async()=>{for(const e of await DB.all('expenses'))await DB.del('expenses',e.id);FEAT.on=(o=>function(k){return k==='rcpr'?false:o.call(this,k)})(FEAT.on);
    const E=(id,date,amt,vendor,more={})=>putO('expenses',{id,date,cat:'supplies',amt,miles:'',vendor,note:'',insp:'',rep:'',repUntil:'',rcpt:[],createdAt:1,...more}),I={acct:'Chase card',imp:{b:'imp-t',h:'h1',t:'card'}};
    await E('t-lowes','2026-12-10',45.05,'LOWES #01234 INDIANAPOLIS IN',I);await E('t-late','2026-11-20',80,'THE HOME DEPOT #2011',{...I,imp:{...I.imp,h:'h2'}});
    await E('t-shell','2026-10-05',30,'SHELL OIL 5744',{cat:'car'});await E('t-phone','2026-08-15',61.2,'Verizon',{cat:'util',rep:'monthly'});
    await putO('expenses',{id:'t-inc',kind:'inc',line:'1',date:'2026-09-01',amt:500,vendor:'Acme',createdAt:1});await E('t-mile','2026-09-01','','Store',{cat:'mile',miles:10,rate:.5})})()`);
  const count=()=>p.T(`(async()=>(await DB.all('expenses')).length)()`),total=()=>p.T(`(async()=>r2((await DB.all('expenses')).filter(e=>!isInc(e)&&!e.rep).reduce((s,e)=>s+expAmt(e),0)))()`),n0=await count(),t0=await total();
  const box0=async(a='o-expadd')=>{await p.show('books');await p.locator(`[data-a="${a}"]`).first().click();await p.locator('.overlay form').waitFor();await p.waitForTimeout(150)/* the box puts the cursor in Amount after 50 ms */},
    fill=async(amt,date,v)=>{await p.fill('.overlay [name=amt]',String(amt));await p.fill('.overlay [name=date]',date);await p.fill('.overlay [name=vendor]',v);await p.waitForTimeout(250)},shut=async()=>{await p.locator('.overlay form').waitFor({state:'detached'});await p.waitForTimeout(150)};
  await box0();ok(!await box.isVisible(),n('nothing shows on an empty form'));
  /* the same purchase: the photo goes on the one that is there */
  await fill(45.05,'2026-12-08',"Lowe's");ok(/Looks already added/.test(await box.innerText())&&/LOWES #01234/.test(await box.innerText())&&/from Chase card/.test(await box.innerText()),n('the imported purchase is found'),await box.innerText());
  ok(/don't add it again/.test(await box.innerText()),n('no photo yet'));
  await p.setInputFiles('#xrcin',{name:'r.png',mimeType:'image/png',buffer:PNG});await p.locator('.overlay .rcth').waitFor();await p.waitForTimeout(300);ok(/put my photo on it/.test(await box.innerText()),n('with a photo the button says so'));
  await p.fill('.overlay [name=note]','Ladder hooks');await save.click();await p.waitForTimeout(700);ok(await p.locator('.overlay form').count()===1&&await count()===n0,n('Save waits for an answer'));ok(await box.evaluate(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight}),n('the warning is fully on screen'));
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&[...document.querySelectorAll('#xdup .btn')].every(b=>b.getBoundingClientRect().height>=44&&b.scrollWidth<=b.clientWidth+1)),n('buttons fit and are big enough'));await p.shot('already-added');
  await box.locator('[data-dup^="t-lowes"]').click();await shut();
  const e=await p.T(`DB.get('expenses','t-lowes')`);ok(await count()===n0&&await total()===t0,n('nothing added, same total'));ok(e.rcpt.length===1&&e.note==='Ladder hooks'&&e.amt===45.05&&e.date==='2026-12-10'&&e.imp.h==='h1'&&/LOWES/.test(e.vendor),n('photo and note are on it, the rest is unchanged'),JSON.stringify(e));
  ok(await p.T(`(async()=>!!(await DB.get('receipts',(await DB.get('expenses','t-lowes')).rcpt[0])).d)()`),n('the photo itself is saved'));
  /* really a second purchase */
  await box0();await fill(45.05,'2026-12-10',"Lowe's");ok(/has a receipt photo/.test(await box.innerText()),n('it says the other one has a photo'));await save.click();await p.waitForTimeout(400);await box.locator('[data-dup=no]').click();await shut();
  ok(await count()===n0+1&&await total()===Math.round((t0+45.05)*100)/100,n('a different purchase is added once'),await count()+' '+await total());
  /* answered before Save */
  await box0();await fill(80,'2026-11-20','Home Depot');await box.locator('[data-dup=no]').click();ok(/separate purchase/.test(await box.innerText()),n('answered early'));await p.shot('different');await save.click();await shut();ok(await count()===n0+2,n('then Save just saves'));await p.T(`(async()=>{for(const e of await DB.all('expenses'))if(!e.id.startsWith('t-'))await DB.del('expenses',e.id)})()`);
  /* what counts as a match */
  const f=(date,amt,vendor,oopBy='')=>p.T(`(async()=>(await XDUP.find(${JSON.stringify({date,amt,vendor,oopBy})})).map(m=>m.k).join())()`);
  ok(await f('2026-11-11',80,'Home Depot')==='t-late@2026-11-20',n('the same store, 9 days apart'));ok(await f('2026-11-09',80,'Home Depot')==='',n('11 days apart is not'));
  ok(await f('2026-11-17',80,'')==='t-late@2026-11-20'&&await f('2026-11-16',80,'')==='',n('no store typed: 3 days, not 4'));ok(await f('2026-10-05',30,'BP')==='',n('another known store is not'));ok(await f('2026-10-05',30.01,'Shell')==='',n('a cent off is not'));
  ok(await f('2026-09-01',500,'Acme')===''&&await f('2026-09-01',5,'Store')==='',n('income and miles are not'));ok(await f('2026-12-10',45.05,"Lowe's",'demo-ins-1')==='',n('own money is never on the business card'));
  /* one that repeats: the photo goes on that month */
  await box0();await fill(61.2,'2026-10-14','Verizon');await p.setInputFiles('#xrcin',{name:'r.png',mimeType:'image/png',buffer:PNG});await p.locator('.overlay .rcth').waitFor();await p.waitForTimeout(300);await box.locator('[data-dup^="t-phone"]').click();await shut();
  ok(await p.T(`(async()=>{const e=await DB.get('expenses','t-phone');return Object.keys(e.rcptBy).join()+e.rcptBy['2026-10-15'].length+e.rcpt.length})()`)==='2026-10-1510',n('a repeating expense gets it on the right month'));
  /* no match, miles, and changing an old one: no warning */
  await box0();await fill(12.34,'2026-12-10','Menards');ok(!await box.isVisible(),n('no match, no warning'));await save.click();await shut();ok(await count()===n0+1,n('a normal expense saves with one tap'));
  await p.T(`(async()=>{expDlg(await DB.get('expenses','t-shell'))})()`);await p.locator('.overlay form').waitFor();await save.click();await shut();ok(await p.locator('.overlay form').count()===0,n('changing an old one is not stopped'));
  /* a locked month: a photo is fine */
  ok(await p.T(`(async()=>{const e=await DB.get('expenses','t-lowes');return LK.cut('expenses',e,'2026-12')===LK.cut('expenses',{...e,rcpt:['x','y'],note:'z'},'2026-12')})()`),n('photos and notes are not part of a locked month'));
}
await done();
