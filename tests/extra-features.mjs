// The eight extra features and their On/Off switches: Needs attention, agent follow-up, how they found you, fuller client card, "On my way" text, receipt reading, goals and last year, license reminders.
// Run: node build-beta.mjs && node tests/extra-features.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
const fits=p=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
/* ---- PC: every switch, the numbers, the sums ---- */
{const p=await open('pc'),n=t=>'pc: '+t,txt=s=>p.locator(s).first().innerText();
  const opts=async()=>{await p.T(`(async()=>{S.stack=[{view:'home',sec:0}];S.view='menu';await render();await mgOpen('features')})()`);await p.locator('#st-feat').waitFor()};
  await p.T(`(async()=>{OFF.lic=[{id:'l1',name:'E&O insurance',who:'',no:'',due:ymd(new Date(Date.now()+20*864e5))},{id:'l2',name:'Radon license',who:'demo-ins-1',no:'',due:ymd(new Date(Date.now()+300*864e5))}];await DB.put('settings',OFF);
    const r=await DB.get('realtors','demo-ag-2');r.callOn=today();r.callWhy='Ask about radon';await putO('realtors',r);
    /* an agent with three old jobs and none since */
    await putO('realtors',{id:'t-quiet',name:'Quiet Quinn',phone:'317-555-0999',createdAt:1});
    for(let k=0;k<3;k++)await putO('jobs',{id:'t-q'+k,date:ymd(new Date(Date.now()-(200+k*30)*864e5)),start:'09:00',dur:180,insp:'demo-ins-1',address:k+' Old Rd',city:'',client:{name:'Old '+k},realtor:{name:'Quiet Quinn'},realtorId:'t-quiet',services:[{id:'svc-home',name:'Home inspection',price:400}],pay:{status:'paid',method:'Check',amount:400,date:ymd(new Date(Date.now()-(200+k*30)*864e5))},status:'booked',createdAt:1})})()`);
  /* 1 Needs attention */
  await p.show('home');ok(/Needs attention \(\d+\)/.test(await txt('#attn h2')),n('the list is on Home'),await txt('#attn'));
  const A=await p.T(`(async()=>{const J=await DB.view('jobs');return {late:J.filter(pastDue).length,owe:money(r2(J.filter(pastDue).reduce((s,j)=>s+jobDue(j),0))),follow:(await DB.view('quotes')).filter(q=>qState(q)==='follow').length}})()`);
  const row=k=>p.locator(`[data-det="attn-${k}"]`);ok((await row('late').locator('.pill').first().innerText())===String(A.late)&&(await row('late').innerText()).includes(A.owe),n('past-due count and total match the bookkeeping'));
  ok((await row('quote').locator('.pill').first().innerText())===String(A.follow),n('quotes to follow up'));ok(await row('lic').count()===1&&await row('call').count()===1&&await row('quiet').count()===1,n('license, call and quiet lines'));
  ok((await row('lic').textContent()).includes('E&O')&&!(await row('lic').textContent()).includes('Radon'),n('only the license that runs out soon'));
  await row('late').locator('summary').click();await p.shot('attention');await row('late').locator('.li').first().click();await p.waitForTimeout(400);ok(await p.T('S.view')==='job',n('a line opens its booking'));
  await p.show('home');await row('sign').evaluate(e=>e.open=true);const sg=await p.T(`(async()=>{const J=(await DB.view('jobs')).filter(j=>ATTN.soon(j)&&!(j.agree&&j.agree.at));return J.length})()`);ok((await row('sign').locator('.pill').first().innerText())===String(sg),n('unsigned agreements in the next days'));
  /* leave one kind out, and fold the reminders */
  await opts();await p.shot('switches');ok(await p.locator('[data-feat]').count()===await p.T(`FEAT.DEF.length`)&&await p.locator('[data-feat]:checked').count()===8,n('eight switches on; online booking and the bookkeeping ones off'));
  await p.locator('[data-attn="quote"]').uncheck();await p.waitForTimeout(300);await p.locator('[data-attnset="fold"]').check();await p.waitForTimeout(300);await p.show('home');ok(await row('quote').count()===0,n('a kind can be left out'));ok(await p.locator('.attnrem .banner').count()>0&&!await p.locator('.attnrem .banner').first().isVisible(),n('reminders fold to one line'));
  /* roles */
  ok(await p.T(`(()=>{const o=can;OFF.rolesOn=true;const m=OFF.inspectors.find(x=>x.id==='demo-ins-1');m.access='receptionist';const r=[ATTN.shows('late'),ATTN.shows('sign'),ATTN.shows('lic')].join();delete m.access;OFF.rolesOn=false;return r})()`)==='false,true,false',n('a receptionist does not see bills or licenses'));
  /* 2 Follow-up */
  await p.T(`(async()=>{S.crmTab='realtors';S.crmQ='';S.view='crm';await render()})()`);await p.getByText('Follow up',{exact:true}).waitFor();ok((await txt('main')).includes('Quiet Quinn'),n('gone quiet on the agents list'));
  await p.locator('[data-ctf="called"][data-id="demo-ag-2"]').click();await p.waitForTimeout(400);ok(await p.T(`(async()=>{const r=await DB.get('realtors','demo-ag-2');return !r.callOn&&r.hist.length===1&&/Ask about radon/.test(r.hist[0].w)})()`),n('Done clears the call and leaves a note'));
  await p.locator('[data-ctf="skip"][data-id="t-quiet"]').click();await p.waitForTimeout(400);ok(!(await p.T(`(async()=>(await CTF.quiet()).some(x=>x.r.id==='t-quiet'))()`)),n('Not now hides a quiet agent'));
  const card=(k,id)=>p.T(`(async()=>{S.contact={k:'${k}',r:{...(await DB.get('${k}','${id}'))}};S.contactNew=false;S.stack=[{view:'home',sec:0}];S.view='contact';await render()})()`);
  await card('realtors','demo-ag-3');await p.fill('[data-ct="company"]','Typed Not Saved');await p.fill('#ctfnote','Dropped off cards');await p.locator('[data-ctf="note"]').click();await p.waitForTimeout(400);
  ok((await txt('#ctfcard')).includes('Dropped off cards')&&await p.inputValue('[data-ct="company"]')==='Typed Not Saved',n('a note is added and typing is kept'));ok(await p.T(`(async()=>{const r=await DB.get('realtors','demo-ag-3');return r.hist.length===1&&r.company!=='Typed Not Saved'})()`),n('the note is saved right away, the rest waits for Save'));
  await p.locator('#ctfcard [data-ctf="on"]').nth(1).click();await p.shot('agent');await p.locator('[data-a="o-csave"]').click();await p.waitForTimeout(500);ok(await p.T(`(async()=>{const r=await DB.get('realtors','demo-ag-3');return r.hist.length===1&&r.company==='Typed Not Saved'&&r.callOn>today()})()`),n('Save keeps the note, the change and the call date'));
  /* two devices each add a note */
  ok(await p.T(`(()=>{const b={id:'x',name:'A',hist:[{id:'1',t:1,w:'a'}]};return OM.merge(b,{...b,hist:[...b.hist,{id:'2',t:2,w:'b'}]},{...b,hist:[...b.hist,{id:'3',t:3,w:'c'}]},true).hist.length})()`)===3,n('notes from two devices are both kept'));
  /* 3 How they found you */
  await p.T(`(async()=>{S.job=JSON.parse(JSON.stringify(await DB.get('jobs','demo-job-15')));S.jobNew=false;S.view='job';await render()})()`);await p.locator('[data-ckh="client"]').click();await p.locator('[data-src="google"]').click();await p.waitForTimeout(300);ok(await p.T('S.job.src')==='google'&&await p.T('S.jobDirty'),n('tapping an answer on a booking'));
  await p.T('saveJob()');await p.waitForTimeout(500);ok(await p.T(`(async()=>{const j=await DB.get('jobs','demo-job-15');return j.src==='google'&&/How they found you: Google/.test(JSON.stringify(j.log))})()`),n('saved, and in the change log'));
  ok(await p.T(`(async()=>{const q=JSON.parse(JSON.stringify(await DB.get('quotes','demo-q-14')));q.src='friend';S.job=q;S.view='quote';await qBook(q);const r=S.job.src;S.jobDirty=false;return r})()`)==='friend',n('a quote\'s answer goes to the booking'));
  ok(await p.T(`wrFill({},{name:'A B',source:'facebook',address:'1 A St'}).src`)==='facebook'&&/name="source"/.test(await p.T('wrFormHTML()')),n('the website form asks and the answer comes through'));
  await p.T(`(async()=>{S.an={range:'all',q:'',insp:''};S.stack=[{view:'home',sec:0}];S.view='admin';await render()})()`);await p.waitForTimeout(400);ok(/Google/.test(await txt('#ansrc'))&&/Not asked/.test(await txt('#ansrc')),n('the chart in Analytics'));
  /* 7 Goal: the same income as Analytics, by hand for two payments across New Year */
  const G=await p.T(`(async()=>{const y=+today().slice(0,4);S.an={range:'year',q:'',insp:''};const a=await GOAL.year(y,today(),await DB.view('jobs'));await render();return {a,k:[...document.querySelectorAll('#anres .kpi .v')][0].textContent}})()`);ok(await p.T(`money(Math.round(${G.a.inc}))`)===G.k,n('goal income equals Analytics income'),JSON.stringify(G));
  const N=await p.T(`(async()=>{const mk=(id,date,pay,more,st)=>({id,date,start:'09:00',status:st||'booked',services:[{id:'x',name:'Home inspection',price:400}],pay:{status:'paid',method:'Check',amount:pay[0],date:pay[1],...(more?{more}:{})}});
    const L=[mk('a','2024-12-30',[400,'2024-12-31']),mk('b','2024-12-31',[400,'2025-01-01']),mk('c','2025-03-01',[400,'2025-03-01'],[{id:'r',kind:'refund',amt:100,date:'2025-03-05'}]),mk('d','2025-04-01',[400,'2025-07-01'])],o=incRows;
    const z=await GOAL.year(2024,'2024-12-31',L),y=await GOAL.year(2025,'2025-06-30',L);return [z.inc,z.n,y.inc,y.n].join()})()`);
  /* 2024: 400 paid on Dec 31; two inspections. First half of 2025: 400 on Jan 1 + 400 - 100 back = 700; two inspections */
  ok(N==='400,2,700,2',n('payments on Dec 31 and Jan 1, a refund, and a later payment land in the right year'),N);
  ok(await p.T(`[GOAL.back('2028-02-29'),GOAL.back('2026-12-30')].join()`)==='2027-02-28,2025-12-30',n('the same day last year'));
  await p.locator('[data-goal]').fill('50000');await p.locator('[data-goal]').press('Tab');await p.waitForTimeout(500);ok(/of \$50,000/.test(await txt('#goalcard')),n('a goal shows its progress'),await txt('#goalcard'));await p.shot('goal');
  /* 4 Client card: balance is only the client's own invoice */
  const B=await p.T(`(async()=>{const J=(await DB.view('jobs')).filter(j=>j.clientId==='demo-cl-8'&&isJob(j)&&j.status!=='cancelled'&&!j.hold&&j.date<=today());return money(r2(J.reduce((s,j)=>s+billDue(j,'main'),0)))})()`);await card('clients','demo-cl-8');ok((await txt('#ctfbal')).includes(B),n('balance owed'),B+' / '+await txt('#ctfbal'));ok(/Quote Q-/.test(await txt('#ctfem'))&&await p.locator('#ctfq .li').count()>0,n('quotes and emails'));await p.shot('client');
  const S2=await p.T(`(async()=>{const j={id:'t-sell',date:today(),start:'08:00',status:'booked',clientId:'t-c',client:{name:'C'},services:[{id:'a',name:'Home inspection',price:400},{id:'b',name:'Termite inspection',price:100}],pay:{status:'unpaid'},bills:[{id:'b1',to:{kind:'seller',name:'S'},items:['s:b'],pay:{status:'unpaid'}}]};const d=document.createElement('div');d.innerHTML=await CTF.extra({id:'t-c'},[j]);return d.querySelector('#ctfbal .v').textContent+'|'+money(billDue(j,'main'))+'|'+money(jobDue(j))})()`);ok(S2.split('|')[0]===S2.split('|')[1],n('a bill for the seller is not the client\'s debt'),S2);
  /* 6 Receipts */
  const R=(t,d='2026-12-30')=>p.T(`JSON.stringify(receiptParse(${JSON.stringify(t)},new Date('${d}T12:00:00')))`).then(JSON.parse);
  let r=await R('THE HOME DEPOT\n123 Main St\n12/28/26 10:14 AM\nSUBTOTAL 42.10\nSALES TAX 2.95\nTOTAL $45.05\nXXXX1234 VISA 45.05\nRETURN POLICY 90 DAYS 03/28/2027');ok(r.vendor==='Home Depot'&&r.total===45.05&&r.date==='2026-12-28',n('receipt: store, date, total'),JSON.stringify(r));
  r=await R("LOWE'S\nTOTAL SAVINGS 5.00\nSubtotal 10.00\nTax 0.70\nT0TAL 10.70\nCASH TENDERED 20.00\nCHANGE 9.30\nDec 3, 2026");ok(r.total===10.7&&r.date==='2026-12-03',n('receipt: not the savings, cash or change'),JSON.stringify(r));
  r=await R('BOBS HARDWARE\nITEM 12.00\nTOTAL 12.84\nTOTAL 15.99');ok(r.total===''&&/^Bobs Hardware$/.test(r.vendor),n('receipt: two different totals are left blank'),JSON.stringify(r));
  r=await R('Menards\nREFUND TOTAL 12.00\n13/45/2026\n01/05/2027');ok(r.total===''&&r.date==='',n('receipt: a refund and bad dates are left blank'),JSON.stringify(r));
  r=await R('ACME\nTOTAL\n$1,234.50');ok(r.total===1234.5,n('receipt: total on the next line'),JSON.stringify(r));
  /* the real reader, on a drawn receipt */
  await p.T(`(async()=>{const c=document.createElement('canvas');c.width=900;c.height=1100;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,900,1100);x.fillStyle='#111';x.font='bold 52px monospace';const d=new Date();d.setDate(d.getDate()-2);window.__rd=ymd(d);
    ['MENARDS','INDIANAPOLIS IN',(d.getMonth()+1)+'/'+d.getDate()+'/'+d.getFullYear(),'','BATTERIES     18.50','SUBTOTAL      18.50','TAX            1.30','TOTAL         19.80'].forEach((t,i)=>x.fillText(t,60,110+i*110));
    const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.9));window.__rf=new File([b],'r.jpg',{type:'image/jpeg'});expDlg(null,'')})()`);
  await p.locator('#xrcin').waitFor({state:'attached'});await p.evaluate(()=>{const i=document.querySelector('#xrcin'),d=new DataTransfer();d.items.add(window.__rf);i.files=d.files;i.dispatchEvent(new Event('change',{bubbles:true}))});
  await p.waitForFunction(()=>/Filled in|Could not/.test((document.querySelector('#xrcr')||{}).textContent||''),null,{timeout:90000}).catch(()=>{});
  const X=await p.evaluate(()=>{const F=document.querySelector('.overlay form').elements;return [F.amt.value,F.vendor.value,F.date.value===window.__rd,document.querySelector('#xrcr').textContent]});ok(X[0]==='19.80'&&X[1]==='Menards'&&X[2],n('a receipt photo fills the boxes'),JSON.stringify(X));await p.shot('receipt','#xrcr');await p.locator('.overlay [data-x="no"]').click();
  /* 8 Licenses */
  await opts();await p.locator('[data-licadd="General liability insurance"]').click();await p.waitForTimeout(300);await p.locator('[data-lic]').last().locator('[data-licf="due"]').fill('2020-01-05');await p.locator('[data-lic]').last().locator('[data-licf="due"]').press('Tab');await p.waitForTimeout(400);ok(/Expired 1\/5\/2020/.test(await txt('#st-lic')),n('an expired policy is marked'));await p.shot('licenses','#st-lic');
  await p.locator('[data-licx]').last().click();await p.waitForTimeout(250);ok(await p.locator('[data-lic]').count()===3,n('one tap on × does not remove it'));await p.locator('[data-licx]').last().click();await p.waitForTimeout(400);ok(await p.locator('[data-lic]').count()===2,n('two taps do'));
  /* find a setting */
  await p.fill('#mgq','goal');await p.waitForTimeout(400);ok(await p.locator('.mgr[data-g="features"]').count()>0,n('Find a setting finds the switches'));
  /* every switch off: nothing of it is left on the screens, and the data stays */
  await opts();for(const k of ['attn','ctf','src','card','omw','rcpr','goal','lic']){await p.locator(`[data-feat="${k}"]`).uncheck();await p.waitForTimeout(250)}
  await p.show('home');const offs=[await p.locator('#attn,.attnrem').count()];await card('realtors','demo-ag-3');offs.push(await p.locator('#ctfcard').count());await card('clients','demo-cl-8');offs.push(await p.locator('#ctfbal,#ctfem,#ctfq').count());
  await p.T(`(async()=>{S.job=JSON.parse(JSON.stringify(await DB.get('jobs','demo-job-13')));S.jobNew=false;S.view='job';await render()})()`);offs.push(await p.locator('#jsrc,[data-omw]').count());await p.show('admin');offs.push(await p.locator('#goalcard,#ansrc').count());offs.push(await p.T(`/name="source"/.test(wrFormHTML())||LICR.due().length>0||RCPR.on()`)?1:0);
  ok(offs.every(x=>x===0),n('all off: nothing shows'),offs.join());ok(await p.T(`(async()=>(await DB.get('realtors','demo-ag-3')).hist.length===1&&(await DB.get('jobs','demo-job-15')).src==='google'&&OFF.lic.length===2)()`),n('all off: what was typed is kept'));
  await p.T(`FEAT.set('lic',true)`);await p.show('home');ok((await txt('main')).includes('E&O insurance'),n('with the list off, a license still warns on Home'));await p.context().close()}
/* ---- phone and tablet: On my way, and everything fits ---- */
for(const size of ['phone','tablet']){const p=await open(size),n=t=>size+': '+t;
  await p.show('home');ok(await fits(p),n('Home fits'));await p.shot('home');
  await p.T(`(async()=>{const j=JSON.parse(JSON.stringify(await DB.get('jobs','demo-job-13')));S.job=j;S.jobNew=false;S.view='job';await render()})()`);await p.locator('[data-omw]').click();await p.locator('#omwt').waitFor();
  const m=await p.inputValue('#omwt'),h=await p.locator('#omwgo').getAttribute('href');ok(/^Hi \w+, this is Alex Carter with Demo Home Inspections\. I'm on my way to 505 N Union St and should be there around \d+:\d[05] [AP]M\.$/.test(m),n('the words are filled in'),m);ok(/^sms:\d+\?body=Hi/.test(h),n('it opens the text app'),h);
  await p.locator('#omww button').nth(1).click();ok(/for the inspection/.test(await p.inputValue('#omwt')),n('the agent gets their own wording'));await p.fill('#omwt','Running late & sorry');ok((await p.locator('#omwgo').getAttribute('href')).endsWith('Running%20late%20%26%20sorry'),n('changes go along'));await p.shot('omw');await p.locator('.overlay [data-x]').click();
  ok(await p.T(`OMW.eta(20,new Date(2026,0,5,8,41))`)==='9:05 AM',n('arrival time rounds up to 5 minutes'));ok(await fits(p),n('booking fits'));await p.locator('[data-ckh="client"]').click();await p.locator('#jsrc').scrollIntoViewIfNeeded();await p.shot('source','#jsrc');
  await p.T(`(async()=>{const j=await DB.get('jobs','demo-job-16');S.job=JSON.parse(JSON.stringify(j));await render()})()`);ok(await p.locator('[data-omw]').count()===0,n('not on another day\'s booking'));
  await p.show('route');ok(await p.locator('[data-omw]').count()>0&&await fits(p),n('the route has it too'));await p.shot('route');
  await p.T(`(async()=>{S.stack=[{view:'home',sec:0}];S.view='menu';await render();await mgOpen('features')})()`);await p.waitForTimeout(400);ok(await fits(p),n('the switches fit'));await p.shot('settings');
  const small=await p.evaluate(()=>[...document.querySelectorAll('.attnk summary,[data-ctf],[data-omw]')].filter(e=>e.offsetHeight&&e.offsetHeight<40&&!e.classList.contains('linkbtn')).length);ok(!small,n('big enough to tap'));await p.context().close()}
await done();
