// Search box in a row's comments in Edit template (Jacob 2026-12-29). Code: src/app/05d-row-comment-search.js
// Run: node build-beta.mjs && node tests/row-comment-search.mjs   (SHOTS=<folder> also saves phone, tablet and PC screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async z=>{const p=await open(z);await p.waitForSelector('#calbody');
  const wait=()=>p.waitForTimeout(700);
  await p.T(`(async()=>{const C=(t,mg,x)=>({t,color:'red',hl:'',uses:0,label:'safety',...(mg?{mg}:{}),...x});
    const T={id:'rstpl',name:'Search test',sections:[{id:'rs',name:'Electrical',items:[{id:'rw',name:'Service Entrance',matName:'Main wire',mats:['Copper','Aluminum'],mrows:[{id:'ra',name:'Amperage',opts:['100 amp','200 amp']}],
      comments:[C('The main wire was in serviceable condition.','m|*',{def:true}),C('The wire insulation was frayed on the north side.','m|Copper'),C('The main wire was undersized for the panel.','m|Copper'),C('Corrosion was noted at the main wire connections.','m|Copper'),
        C('No antioxidant paste was visible on the wire ends.','m|Aluminum'),C('The aluminum wire connection was loose.','m|Aluminum'),C('The wire could not be seen.','m|*'),C('100 amp service is small for this house.','ra|100 amp'),
        C('General one, trim'),C('General two'),C('General three, trim on the north side'),C('General four'),C('General five')]},{id:'rx',name:'Outlets',mats:[],comments:[C('One'),C('Two'),C('Three')]}]}]};
    await DB.put('templates',T);S.tpl=await DB.get('templates','rstpl');S.openCmt='0:0';OPEN.add('tcr_rw_m');S.stack=[{view:'home',sec:0}];S.view='tpl';await render()})()`);
  const row=p.locator('details[data-det="tcr_rw_m"]'),q=row.locator('[data-tcq]'),g=p.locator('[data-tcq="tcr_rw_"]'),vis=l=>l.locator(':scope>.tcbox:visible').count(),heads=()=>row.locator(':scope>.tcsub:visible').allInnerTexts(),n=()=>row.locator('.tcqn').innerText();
  const before=await p.T('JSON.stringify(S.tpl)');
  ok(await q.count()===1&&await vis(row)===7,z+': search box in the Main wire comments, all shown');ok(await p.locator('details[data-det="tcr_rw_ra"] [data-tcq]').count()===0,z+': none on a row with one comment');
  await q.scrollIntoViewIfNeeded();await p.shot('1-empty','details[data-det="tcr_rw_m"]');
  await q.fill('side wire');ok(await vis(row)===1&&await n()==='1 of 7',z+': words in any order',await n());const h=await heads();ok(h.length===1&&/copper/i.test(h[0]),z+': only the heading with a match',h.join('|'));
  await q.fill('connection');ok(await vis(row)===2,z+': two matches under two options');await p.shot('2-typed','details[data-det="tcr_rw_m"]');
  ok(await row.locator('[data-a="tcup"]:visible,[data-mvk="tcup"][data-dir="1"]:visible').count()===0&&await row.locator('[data-dir="to"]:visible').count()===2,z+': no up/down while searching, Move to stays');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)&&await q.evaluate(e=>e.getBoundingClientRect().height>=44),z+': fits, big enough to tap');
  ok(await p.T('JSON.stringify(S.tpl)')===before,z+': searching changes nothing in the template');
  /* edit and label a found comment: the right one changes and the search stays */
  await row.locator('textarea:visible').first().fill('Corrosion was noted at the connections, repaired.');await row.locator('.tcbox:visible [data-a="tclead"]').first().click();await wait();
  ok(await p.T(`S.tpl.sections[0].items[0].comments[3].lead===true&&/repaired/.test(S.tpl.sections[0].items[0].comments[3].t)`)&&await vis(row)===2,z+': a found comment can be edited');
  await p.T(`tiPatch('0:0')`);await wait();ok(await q.inputValue()==='connection'&&await vis(row)===2,z+': the search survives a re-draw of the item');
  await p.T(`rerender()`);await wait();ok(await q.inputValue()==='connection'&&await vis(row)===2,z+': and of the page');
  /* delete a found comment, then undo */
  await row.locator('.tcbox:visible [data-a="tcdel"]').last().click();await row.locator('.tcbox:visible [data-a="tcdel"]').last().click();await wait();const del=p.locator('.overlay button',{hasText:'Delete'});if(await del.count())await del.last().click();await wait();
  ok(await p.T(`S.tpl.sections[0].items[0].comments.length===12&&!S.tpl.sections[0].items[0].comments.some(c=>/was loose/.test(c.t))`)&&await vis(row)===1&&await n()==='1 of 6',z+': delete takes the right one',await n());ok((await heads()).length===1,z+': its empty heading is gone');
  await q.fill('frayed');await p.locator('[data-a="tundo"],[data-a="hundo"]').first().click();await wait();ok(await row.locator('textarea').evaluateAll(L=>L.some(t=>/was loose/.test(t.value)&&t.offsetHeight>0)),z+': Undo shows the comment even when the search would hide it');
  await q.fill('zzz');ok(await vis(row)===0&&/No comment matches/.test(await n()),z+': says when nothing matches');
  await row.locator('[data-a="tcadd"]').click();await wait();ok(await q.inputValue()===''&&await vis(row)===8&&await p.evaluate(()=>document.activeElement.matches('[data-tc]')&&document.activeElement.value===''),z+': + Comment empties the search and shows the new one');
  /* comments under no row */
  const gl=()=>g.evaluate(e=>[...e.closest('.tcsr').parentElement.children].filter(x=>x.matches('.tcbox')&&x.offsetHeight).length);
  await g.fill('trim');ok(await gl()===2&&await vis(row)===8,z+': general comments have their own search');
  /* closing drops it */
  await q.fill('frayed');await row.locator('summary').first().click();await wait();await row.locator('summary').first().click();await wait();ok(await q.inputValue()===''&&await vis(row)===8,z+': closing the row empties the search');
  await p.locator('[data-a="ticmt"][data-k="0:0"]').click();await wait();await p.locator('[data-a="ticmt"][data-k="0:0"]').click();await wait();ok(await g.inputValue()===''&&await gl()===5,z+': closing the item too');
  /* short lists */
  await p.locator('[data-a="ticmt"][data-k="0:1"]').click();await wait();ok(await p.locator('[data-tcq="tcr_rx_"]').count()===0,z+': no box for 3 comments');await p.locator('[data-a="tcadd"][data-k="0:1"]').click();await wait();ok(await p.locator('[data-tcq="tcr_rx_"]').count()===1,z+': it comes with the 4th');
}));
await done();
