// Minimize "General comments" in Edit template (Jacob 2026-12-31). Code: src/app/05g-general-comments-minimize.js
// Run: node build-beta.mjs && node tests/general-minimize.mjs   (SHOTS=<folder> also saves phone, tablet and PC screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async z=>{const p=await open(z);await p.waitForSelector('#calbody');const wait=()=>p.waitForTimeout(700);
  await p.T(`(async()=>{localSet('rbr','1');applyTheme();const C=(t,mg)=>({t,color:'red',hl:'',uses:0,label:'safety',...(mg?{mg}:{})}),G=['The shower head was leaking at the arm.','Grout was missing at the lower corner.','Caulk was cracked at the shower pan.','The shower door did not latch.','Water pressure dropped when the sink was running.','The drain was slow.'],
     T={id:'gmt',name:'Minimize test',sections:[{id:'gs',name:'Bathroom',items:[{id:'g1',name:'Shower',matName:'Material',mats:['Tile','Fiberglass'],comments:[C('Cracked tile was noted.','m|Tile'),...G.map(t=>C(t))]},{id:'g2',name:'Tub',matName:'Material',mats:['Steel','Acrylic'],comments:[C('Chipped finish.','m|Steel'),C('Slow drain.')]},{id:'g3',name:'Fan',mats:[],comments:[C('Noisy fan.')]}]}]};
     await DB.put('templates',T);S.tpl=await DB.get('templates','gmt');S.openCmt='0:0';S.stack=[{view:'home',sec:0}];S.view='tpl';await render()})()`);await wait();
  const g=p.locator('details.tcgen'),bar=g.locator(':scope>summary'),isOpen=()=>g.evaluate(e=>e.open),vis=()=>g.locator(':scope>.tcbox:visible').count(),cnt=()=>bar.locator('.gcn').innerText(),item=async k=>{await p.locator(`[data-a="ticmt"][data-k="${k}"]`).click();await wait()},before=await p.T('JSON.stringify(S.tpl)');
  ok(await isOpen()&&await vis()===6&&/Minimize/.test(await bar.innerText()),z+': starts open like before, with a Minimize button');await p.shot('1-open','details.tcgen');
  ok(await bar.evaluate(e=>e.getBoundingClientRect().height>=44),z+': big enough to tap');
  await bar.click();await wait();ok(!await isOpen()&&await vis()===0&&/Open/.test(await bar.innerText())&&await cnt()==='6',z+': one tap minimizes it, the count stays');await p.shot('2-minimized','details.tcgen');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),z+': fits');ok(await p.T('JSON.stringify(S.tpl)')===before,z+': the template does not change');
  await p.T(`tiPatch('0:0')`);ok(!await isOpen(),z+': stays minimized when the item is redrawn');await p.T('rerender()');ok(!await isOpen(),z+': and the page');
  await item('0:1');ok(!await isOpen(),z+': the next item starts minimized too');await item('0:2');ok(await g.count()===0&&await p.locator('[id="tc_g3_0"]').isVisible(),z+': an item without rows has no bar');await item('0:0');ok(!await isOpen(),z+': back to the first item, still minimized');
  /* the app opens it when it has to show a comment */
  await p.locator('[data-a="tcadd"]:not([data-mg])').click();await wait();ok(await isOpen()&&await vis()===7&&await cnt()==='7'&&await p.evaluate(()=>document.activeElement.id==='tc_g1_7'),z+': + Add comment opens it at the new comment');
  await p.keyboard.type('Typed one');await p.T(`tiPatch('0:0')`);ok(await isOpen(),z+': and it stays open while he works in it');
  ok(await p.T(`localGet('gcmin')==='1'`),z+': his choice is still minimized');await item('0:1');ok(!await isOpen(),z+': so the next item is minimized');
  await p.locator('[data-a="tcadd"]:not([data-mg])').click();await wait();ok(await isOpen()&&await vis()===2,z+': a short list opens too');await item('0:0');
  await bar.click();await wait();ok(!await isOpen(),z+': minimized again');
  await p.T(`(()=>{const b=document.createElement('button');b.dataset.a='tsgo';b.dataset.k='0:0';b.dataset.ci='3';b.id='tsx';document.querySelector('#app main').append(b)})()`);await p.evaluate(()=>document.getElementById('tsx').click());await wait();
  ok(await isOpen()&&await p.locator('#tc_g1_3').isVisible(),z+': a search hit opens it');
  await bar.click();await wait();await p.T(`(async()=>{await THIST.note();S.tpl.sections[0].items[0].comments.splice(2,1);await tiPatch('0:0');await THIST.note()})()`);await wait();await p.locator('[data-a="tundo"],[data-a="hundo"]').first().click();await wait();ok(await isOpen()&&await cnt()==='7',z+': Undo opens it at the comment that came back',await cnt());
  /* deleting keeps the count right */
  for(let k=0;k<2;k++)await g.locator('[data-a="tcdel"]').last().click();await wait();{const d=p.locator('.overlay button',{hasText:'Delete'});if(await d.count())await d.last().click();await wait()}ok(await cnt()==='6',z+': delete changes the count',await cnt());
  /* search box: closing empties it */
  await g.locator('[data-tcq]').fill('grout');ok(await vis()===1,z+': its search still works');await bar.click();await wait();await bar.click();await wait();ok(await isOpen()&&await vis()===6,z+': closing empties the search');
  ok(await p.T(`localGet('gcmin')!=='1'`),z+': opening it by hand is remembered');await item('0:1');ok(await isOpen(),z+': so the next item is open');
  /* keyboard, and after the app restarts */
  await bar.focus();await p.keyboard.press('Enter');await wait();ok(!await isOpen(),z+': Enter works');await p.reload();await p.ready();ok(await p.T(`localGet('gcmin')==='1'`),z+': remembered after the app restarts');
}));
await done();
