// Faded names (Section, Item, Row, Row options, Comment, Labels) in the boxes of Edit template.
// Run: node build-beta.mjs && node tests/part-names.mjs   (SHOTS=<folder> also saves phone, tablet and PC screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async size=>{const p=await open(size);
  await p.T(`(async()=>{const C=(t,mg,x)=>({t,uses:0,...(mg?{mg}:{}),...x});
    S.tpl={id:'pn',name:'Residential',sections:[{id:'s1',name:'Grounds',items:[{id:'i1',name:'Walkways',comments:[]},
      {id:'i2',name:'Driveway',matName:'Material',mats:['Concrete','Gravel'],mrows:[{id:'r1',name:'Condition',opts:['Good','Fair','Poor']}],comments:[C('The driveway had [minor|major] cracks. Recommend sealing them so water does not get under the slab and make them larger over the winter.','r1|*'),C('The driveway was in usable condition.')]},
      {id:'i3',name:'Retaining Walls, Fences, Gates and Railings',comments:[]}]},{id:'s2',name:'Roof',items:[{id:'i4',name:'Covering',comments:[]}]}]};
    await DB.put('templates',JSON.parse(JSON.stringify(S.tpl)));S.openCmt=null;return go('tpl')})()`);
  await p.waitForSelector('#ti_i4');await p.waitForTimeout(400);
  const tag=id=>p.evaluate(id=>{const f=document.getElementById(id),t=f.previousElementSibling;if(!t||!t.classList.contains('ptag'))return null;const a=t.firstElementChild.getBoundingClientRect(),b=f.getBoundingClientRect(),cs=getComputedStyle(f);
    return {l:t.textContent,in:b.height>30&&a.left>=b.left&&a.right<=b.right&&a.top>=b.top&&a.bottom<=b.top+parseFloat(cs.paddingTop)+parseFloat(cs.borderTopWidth)+1,h:Math.round(b.height)}},id);
  const is=async(id,l)=>{const t=await tag(id);ok(t&&t.l===l&&t.in,`${size}: "${l}" is inside its box, above the text (${id})`,JSON.stringify(t));return t};
  await is('ts_s1','Section');await is('ti_i1','Item');await is('ti_i3','Item');await p.shot('1-section','.edsec');
  /* an opened item, and one redrawn on its own, have the names too */
  await p.locator('[data-a="ticmt"][data-k="0:1"]').click();await p.waitForSelector('#tmrn_r1');await p.evaluate(()=>document.querySelectorAll('.tcrow').forEach(d=>d.open=true));await p.waitForTimeout(200);
  await is('ti_i2','Item');await is('tmn_i2','Row');await is('tm_i2','Row options');await is('tmrn_r1','Row');await is('tmro_r1','Row options');await is('tc_i2_0','Comment');await is('tc_i2_1','Comment');
  ok(await p.locator('.tcbox .ptagl').first().innerText()==='Labels',size+': the label buttons are named');
  await p.shot('2-item','[data-tiw="0:1"]');await p.shot('3-row','.tmrow');
  await p.evaluate(()=>document.documentElement.setAttribute('data-rbr',''));await is('tmro_r1','Row options');
  /* tapping the name lands in the box, and the names are never saved in the template */
  const hit=await p.evaluate(()=>{const t=document.querySelector('#ti_i1').previousElementSibling.firstElementChild;t.scrollIntoView({block:'center'});const r=t.getBoundingClientRect();return document.elementFromPoint(r.left+2,r.top+2).id});ok(hit==='ti_i1',size+': tapping the name puts the cursor in the box',hit);
  await p.locator('[data-a="tcadd"][data-k="0:1"]:not([data-mg])').click();await p.waitForTimeout(200);await is('tc_i2_2','Comment');
  ok(await p.T(`S.tpl.sections[0].name+S.tpl.sections[0].items[0].name`)==='GroundsWalkways',size+': names in the template are unchanged');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),size+': no sideways scrolling')}));
await done();
