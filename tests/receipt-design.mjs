// Receipt design: colors that are saved and edited like in the template editor, a receipt per inspector with their own license, and font/color/bold for every text.
// Run: node build-beta.mjs && node tests/receipt-design.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
const {open,ok,done,bad}=await start();
for(const size of ['phone','tablet','pc']){const p=await open(size),T=p.T,say=(c,t,i)=>ok(c,size+': '+t,i);
  const J=async s=>JSON.parse(await T(`(async()=>JSON.stringify((await (${s}))??null))()`)),page=async(who='')=>{await T(`(async()=>{S.rcJob=null;S.rcWho='${who}';S.stack=[{view:'home',sec:0}];S.view='rcptset';await render()})()`);await p.locator('#rcprev .rcpt').waitFor()};
  const pick=(row,v)=>row.locator('[data-palpick]').evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},v),wait=()=>p.waitForTimeout(350);
  const main=()=>p.locator('.palrow[data-mk="rc:accent"]'),has=(l,v)=>l.locator(`[data-paldel="rc|${v}"]`).count();
  await T(`(async()=>{OFF.inspectors.find(x=>x.id==='demo-ins-1').license='HI-111';OFF.inspectors.find(x=>x.id==='demo-ins-2').license='HI-222';await saveOff()})()`);
  await page();
  /* colors */
  await pick(main(),'#123abc');await wait();
  say(await J('REP.rcpt.accent')==='#123abc'&&(await J('PAL.rc')).includes('#123abc'),'a picked color is used and saved');say(!(await J('PAL.text')).includes('#123abc'),'the template colors are left alone');
  await T(`OPEN.add('rc-cName')`);await page();say(await has(p.locator('.palrow[data-mk="rc:cName"]'),'#123abc')===1,'the saved color is offered for the other texts too');await p.shot('1-colors','.palrow[data-mk="rc:accent"]');
  await main().locator('[data-paledit]').click();const x=main().locator('[data-paldel="rc|#c2185b"]');await x.click();say(await has(main(),'#c2185b')===1,'one tap on × removes nothing');await p.shot('2-edit-colors','.palrow[data-mk="rc:accent"]');
  await x.click();await wait();say(await has(main(),'#c2185b')===0&&!(await J('PAL.rc')).includes('#c2185b'),'a second tap removes the color');
  await main().locator('[data-paldel="rc|#123abc"]').click();await main().locator('[data-paldel="rc|#123abc"]').click();await main().locator('[data-paledit]').click();await wait();
  say(await J('REP.rcpt.accent')==='#123abc'&&await main().locator('.palown .sw.on').count()===1,'a removed color in use stays on the receipt');await main().locator('[data-palsave]').click();await wait();say((await J('PAL.rc')).includes('#123abc')&&await main().locator('.palown').count()===0,'Save this color puts it back in the list');
  await p.waitForTimeout(500);await p.reload();await p.ready();say((await J('PAL.rc')).includes('#123abc')&&!(await J('PAL.rc')).includes('#c2185b'),'colors are still there after reopening');
  /* a palette saved by an older version has no receipt colors */
  await T(`(async()=>{const r=await DB.get('settings','palette');delete r.rc;PAL.rc=PALDEF().rc;palLoad(r)})()`);say((await J('PAL.rc')).length===14,'an older saved palette still gives the standard receipt colors');
  /* one receipt per inspector */
  await page();await p.locator('[data-a="o-rcwho"][data-v="demo-ins-2"]').click();await wait();await pick(main(),'#aa0055');await wait();
  say(await J('REP.rcpt.accent')==='#123abc'&&JSON.stringify(await J('REP.rcptBy'))==='{"demo-ins-2":{"accent":"#aa0055"}}',"an inspector's color is only theirs",JSON.stringify(await J('REP.rcptBy')));
  const H=(ins)=>J(`(async()=>{const j={...RC_SAMPLE(),insp:'${ins[0]}',insps:${JSON.stringify(ins)}};return receiptHTML(j)})()`);
  const h1=await H(['demo-ins-1']),h2=await H(['demo-ins-2']),h3=await H(['demo-ins-2','demo-ins-1']);
  say(h1.includes('#123abc')&&h1.includes('License HI-111')&&!h1.includes('HI-222'),"a job prints its own inspector's receipt and license");say(h2.includes('#aa0055')&&h2.includes('License HI-222')&&!h2.includes('HI-111'),"the other inspector's job prints theirs");
  say(h3.includes('#aa0055')&&/HI-222 \([^)]+\), HI-111 \([^)]+\)/.test(h3),'two inspectors: the first one\'s design, both licenses with names');
  await p.shot('3-inspector','#rcwho');await p.locator('#rcwho [data-off]').fill('HI-333');await wait();await p.waitForTimeout(300);say((await p.locator('#rcprev').innerText()).includes('HI-333')&&await J(`inspById('demo-ins-2').license`)==='HI-333','the license can be typed here');
  /* styles */
  await page();await p.locator('[data-det="rc-cName"] summary').click();await wait();await p.locator('[data-rc="font"]').selectOption('Georgia');await wait();await p.locator('[data-rc="f_cName"]').selectOption('Arial');await wait();await p.locator('[data-a="o-rcb"][data-k="cName"]').click();await wait();
  const cs=await p.evaluate(()=>{const c=document.querySelector('#rcprev .rch>div>div'),t=document.querySelector('#rcprev .rct td'),f=e=>getComputedStyle(e);return [f(c).fontFamily,f(c).fontWeight,f(t).fontFamily]});say(/Arial/.test(cs[0])&&cs[1]==='400'&&/Georgia/.test(cs[2]),'font for everything, font and bold for one part',cs.join('|'));
  /* selected words */
  const ed=p.locator('[data-rteed="rc:notes"]');await ed.click();await ed.pressSequentially('Pay on time please');await p.locator('[data-a="o-rcaa"][data-k="notes"]').click();
  const sel=()=>ed.evaluate(e=>{const w=document.createTreeWalker(e,4);let n;while((n=w.nextNode()))if(n.data.includes('on time')){const r=document.createRange(),i=n.data.indexOf('on time');r.setStart(n,i);r.setEnd(n,i+7);const s=getSelection();s.removeAllRanges();s.addRange(r);return}});
  await sel();await p.waitForTimeout(100);const bar=p.locator('[data-rtewrap="rc:notes"]');await bar.locator('[data-rte="bold"]').click();await bar.locator('[data-rtefont]').selectOption('Verdana');await bar.locator('[data-rte="fore"]').nth(5).click();await p.waitForTimeout(600);
  const R=await J('REP.rcpt'),w=(R.notesR||[[]])[0].find(r=>r.t==='on time');say(R.notes==='Pay on time please'&&w&&w.b&&w.font==='Verdana'&&w.color,'selected words take bold, font and color',JSON.stringify(R.notesR));
  say(/<span style="font-family:'Verdana'[^"]*font-weight:700;">on time<\/span>/.test((await p.locator('#rcprev').innerHTML()).replace(/&quot;/g,"'")),'the receipt shows them');await p.shot('4-words','[data-rteed="rc:notes"]');
  say(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'nothing runs off the screen');await p.shot('5-styles','[data-det="rc-cName"]');
  if(size!=='pc')await p.shot('6-preview','#rcprev');else{
    /* Word file */
    const xml=await T(`(async()=>{await loadDocx();const {Document,Packer}=window.docx;const doc=new Document({sections:[{children:await rcptDocx({...RC_SAMPLE(),insp:'demo-ins-2',insps:['demo-ins-2']},'main')}]});const b=new Uint8Array(await (await Packer.toBlob(doc)).arrayBuffer());let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s)})()`);
    const fs=await import('node:fs'),{execSync}=await import('node:child_process');fs.writeFileSync('/tmp/rc-test.docx',Buffer.from(xml,'base64'));const d=execSync('unzip -p /tmp/rc-test.docx word/document.xml').toString();
    const run=t=>(d.match(/<w:r>.*?<\/w:r>/g)||[]).find(r=>r.includes('>'+t+'<'))||'';say(/Verdana/.test(run('on time'))&&/<w:b\/>/.test(run('on time')),'Word: styled words',run('on time'));say(/Georgia/.test(run('Home inspection')),'Word: the receipt font');say(/AA0055/.test(run('INVOICE'))&&d.includes('License HI-333'),"Word: the inspector's color and license")}
  /* both resets ask first */
  await page('demo-ins-2');await p.locator('[data-a="o-rcreset"]').last().click();say(/Are you sure/.test(await p.locator('.overlay').innerText()),"making an inspector's receipt like everyone's asks first");await p.shot('7-ask');await p.locator('.overlay button',{hasText:'Yes, reset'}).click();await wait();say(JSON.stringify(await J('REP.rcptBy'))==='{}'&&await J('REP.rcpt.accent')==='#123abc','then only theirs is reset');
  await page();await p.locator('[data-a="o-rcreset"]').click();await p.locator('.overlay button',{hasText:'Yes, reset'}).click();await wait();say(await J('rcFor("").accent')==='#16324f'&&await J('rcFor("").notes')==='','the shared design resets too');
  await p.context().close()}
await done();
