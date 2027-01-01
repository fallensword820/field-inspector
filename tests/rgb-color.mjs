// Colors by RGB numbers: the RGB button on the color rows of the Aa pop-up, a rich text box, the report design and the receipt design, plus the PDF and Word.
// Run: node build-beta.mjs && node tests/rgb-color.mjs   (SHOTS=<folder> also saves screenshots)
import {execFileSync} from 'node:child_process';import fs from 'node:fs';import {start} from './_app.mjs';
const {open,ok,done}=await start();
for(const size of ['phone','tablet','pc']){const p=await open(size),T=p.T,say=(c,t,i)=>ok(c,size+': '+t,i),J=async s=>JSON.parse(await T(`(async()=>JSON.stringify((await (${s}))??null))()`)),wait=()=>p.waitForTimeout(300);
  const set=async(row,v)=>{for(let i=0;i<3;i++)await row.locator(`[data-rgb="${i}"]`).fill(String(v[i]))},vals=row=>row.locator('[data-rgb]').evaluateAll(L=>L.map(i=>i.value).join(',')),fits=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
  await T(`(async()=>{const i=await DB.get('inspections','demo-insp-2'),t=(await DB.all('templates')).find(x=>x.name===i.templateName);t.locked=false;t.design={...designFrom(t)};
    const ref=()=>({id:'rf1',caption:'First line\\nSecond line'});t.sections=[{id:'t0',name:'Kitchen',items:[{id:'ti0',name:'Electric',comments:[]}],refs:[ref()]}];await DB.put('templates',t);window.__t=t.id;
    i.sections=[{id:'s0',name:'Kitchen',base:'Kitchen',photos:[],items:[{id:'e0',name:'Electric',rating:'',mat:[],mats:[],comments:[],photos:[],picked:[{id:'p1',text:'Plain comment.'}]}],refs:[ref()]}];await DB.put('inspections',i)})()`);
  const view=v=>T(`(async()=>{S.tpl=JSON.parse(JSON.stringify(await DB.get('templates',__t)));S.stack=[{view:'home',sec:0}];S.view='${v}';OPEN.add('tref_t0');await render()})()`);
  /* Aa pop-up */
  await view('design');await p.locator('#dz-sizes [data-k="itemHead"]').click();const d=p.locator('.overlay .dialog'),tx=d.locator('.palrow[data-mk="col"]');
  await tx.locator('[data-col="blue"]').click();await tx.locator('[data-palrgb]').click();say(await vals(tx)==='31,95,168','the boxes start with the color in use',await vals(tx));
  await tx.locator('[data-rgb="0"]').fill('999');say((await vals(tx)).startsWith('255,'),'nothing above 255');await tx.locator('[data-rgb="0"]').fill('');await tx.locator('[data-rgbuse]').click();say(await tx.locator('.rgbbox').count()===1,'an empty box is not used');
  await tx.locator('[data-rgb="1"]').fill('12, 130,90');say(await vals(tx)==='12,130,90','three numbers pasted in one box fill all three',await vals(tx));
  say(await tx.locator('.rgbsw').evaluate(e=>getComputedStyle(e).backgroundColor)==='rgb(12, 130, 90)','the sample shows the color');await p.waitForTimeout(100);
  const box=await d.evaluate(e=>({w:e.scrollWidth<=e.clientWidth+1,r:[...e.querySelectorAll('.rgbbox *')].every(x=>x.getBoundingClientRect().right<=e.getBoundingClientRect().right)}));say(box.w&&box.r&&await fits(),'the boxes fit');
  say(await tx.locator('.rgbbox>*').evaluateAll(L=>new Set(L.map(x=>Math.round(x.getBoundingClientRect().bottom/12))).size<=2&&L.at(-1).getBoundingClientRect().top<L[0].getBoundingClientRect().bottom),'on one line');
  await tx.scrollIntoViewIfNeeded();await p.shot('1-popup');
  await tx.locator('[data-rgb="2"]').press('Enter');await wait();say(await d.count()===1&&await d.locator('[data-prev]').evaluate(e=>getComputedStyle(e).color)==='rgb(12, 130, 90)','Enter uses the color and leaves the pop-up open');
  say((await J('PAL.text')).includes('#0c825a')&&(await J(`DB.get('settings','palette')`)).text.includes('#0c825a'),'it is saved to the colors');const n=(await J('PAL.text')).length;
  await tx.locator('[data-palrgb]').click();await set(tx,[31,95,168]);await tx.locator('[data-rgbuse]').click();say((await J('PAL.text')).length===n&&await tx.locator('[data-col="blue"].on').count()===1,'numbers of a color that is there already pick that button');
  await tx.locator('[data-col="#0c825a"]').click();await d.locator('button.primary').last().click();await wait();
  /* heading background and the report's color */
  const ac=p.locator('.palrow[data-mk="dzacc"]');await ac.locator('[data-palrgb]').click();say(await vals(ac)==='22,50,79','the heading color shows its numbers',await vals(ac));await set(ac,[100,20,60]);await ac.locator('[data-rgbuse]').click();await wait();
  say(await J('S.tpl.design.accent')==='64143C','heading color by numbers',await J('S.tpl.design.accent'));await p.locator('[data-a="dzsave"]').first().click();await p.waitForTimeout(600);
  /* selected words in a rich text box */
  await view('tpl');const ed=p.locator('[data-rteed="sr:0:0"]'),w=p.locator('[data-rtewrap="sr:0:0"]'),fr=w.locator('.palrow[data-mk="rtefore"]');await ed.scrollIntoViewIfNeeded();
  await ed.evaluate(e=>{const k=document.createTreeWalker(e.children[1],4);k.nextNode();e.focus();getSelection().setBaseAndExtent(k.currentNode,0,k.currentNode,6)});await p.waitForTimeout(100);
  await fr.locator('[data-palrgb]').click();await set(fr,[200,80,10]);say(await fits(),'nothing runs off the side');await fr.scrollIntoViewIfNeeded();await p.shot('2-words','[data-rtewrap="sr:0:0"]');await fr.locator('[data-rgbuse]').click();await wait();
  const R=await J('S.tpl.sections[0].refs[0].capR');say(R[1][0].t==='Second'&&R[1][0].color==='#c8500a'&&!R[1][1].color&&!R[0][0].color,'only the selected words get the color',JSON.stringify(R));
  await fr.locator('[data-palrgb]').click();say(await vals(fr)==='200,80,10','the boxes show the color of the selected words',await vals(fr));
  const hi=w.locator('.palrow[data-mk="rtehili"]');await hi.locator('[data-palrgb]').click();await set(hi,[250,240,200]);await hi.locator('[data-rgbuse]').click();await wait();say((await J('S.tpl.sections[0].refs[0].capR'))[1][0].hl==='#faf0c8','highlight by numbers');
  /* report */
  await T(`(async()=>{await DB.put('templates',S.tpl);const i=await DB.get('inspections','demo-insp-2');i.sections[0].refs=JSON.parse(JSON.stringify(S.tpl.sections[0].refs));await DB.put('inspections',i)})()`);
  const H=await T(`(async()=>{const r=await pdfHTML(await DB.get('inspections','demo-insp-2')),d=document.createElement('div');d.innerHTML=r.html;document.body.append(d);const f=t=>{const w=document.createTreeWalker(d.querySelector('[data-sid="s0"]'),4);while(w.nextNode())if(w.currentNode.data.trim().startsWith(t))return getComputedStyle(w.currentNode.parentElement).color};const o=[f('Electric'),f('Second')].join('|');d.remove();return o})()`);
  say(H==='rgb(12, 130, 90)|rgb(200, 80, 10)','the PDF prints them',H);
  if(size==='pc'){const b=await T(`(async()=>{let bl;const was=saveBlob;saveBlob=async(n,b)=>{bl=b};try{await exportWord(await DB.get('inspections','demo-insp-2'))}finally{saveBlob=was}const a=new Uint8Array(await bl.arrayBuffer());let s='';for(let k=0;k<a.length;k+=8192)s+=String.fromCharCode(...a.subarray(k,k+8192));return btoa(s)})()`);
    fs.writeFileSync('/tmp/rgb.docx',Buffer.from(b,'base64'));const x=execFileSync('unzip',['-p','/tmp/rgb.docx','word/document.xml'],{maxBuffer:1e9}).toString(),run=t=>(x.match(/<w:r>(?:(?!<\/w:r>).)*<\/w:r>/gs)||[]).filter(r=>r.includes('>'+t)).join('');
    say(/0C825A/i.test(run('Electric'))&&/C8500A/i.test(run('Second')),'Word prints them',run('Second'))}
  /* receipt: its own color list */
  await T(`(async()=>{S.rcJob=null;S.rcWho='';S.stack=[{view:'home',sec:0}];S.view='rcptset';await render()})()`);const rc=p.locator('.palrow[data-mk="rc:accent"]');await rc.locator('[data-palrgb]').click();await set(rc,[18,58,188]);await rc.locator('[data-rgbuse]').click();await wait();
  say(await J('REP.rcpt.accent')==='#123abc'&&(await J('PAL.rc')).includes('#123abc')&&!(await J('PAL.text')).includes('#123abc'),'receipt color by numbers');
  await rc.locator('[data-palrgb]').click();say(await vals(rc)==='18,58,188','and it shows them again');await p.shot('3-receipt','.palrow[data-mk="rc:accent"]');
  await p.context().close()}
await done();
