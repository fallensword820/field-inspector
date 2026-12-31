// "Copy row to…" in Edit template (Jacob 2026-12-31): a separate copy of a row in other items or sections. Code: src/app/11h-copy-row.js
// Run: node build-beta.mjs && node tests/copy-row.mjs   (SHOTS=<folder> also saves phone, tablet and PC screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async z=>{const p=await open(z);await p.waitForSelector('#calbody');const wait=()=>p.waitForTimeout(500),is=(c,t,i)=>ok(c,z+': '+t,i);
  await p.T(`(async()=>{const C=(t,mg,x)=>({t,color:'',hl:'',uses:4,...(mg?{mg}:{}),...x});
    const el=(k,room,lights)=>({id:k+'e',name:'Electric',mats:[],mrows:[{id:k+'o',name:'Outlets',opts:[]},...(lights?[{id:k+'l',name:'Lights',opts:['Recessed','Track'],opt:1}]:[])],comments:[C('Outlets worked.',k+'o|*',{def:true}),
      ...(lights?[C('The lights in the '+room+' worked.',k+'l|*',{def:true}),C('Loose recessed trim.',k+'l|Recessed',{color:'red'}),C('These bulbs were out:',k+'l|*',{lid:'L1'}),C('Over the sink',k+'l|*',{ul:'L1'})]:[])]});
    const T={id:'crt',name:'Copy test',sections:[{id:'c1',name:'Living Room',items:[el('a','living room',1),{id:'ah',name:'Heat Source',matName:'Heat type',mats:['Register','Baseboard'],comments:[C('Weak air flow.','m|Register')]}]},
      {id:'c2',name:'Kitchen',items:[el('k','kitchen',0)]},{id:'c3',name:'Dining Room',items:[el('d','dining room',0)]},{id:'c4',name:'Den',items:[el('n','den',1)]},{id:'c5',name:'Garage',items:[{id:'gd',name:'Doors',mats:[],comments:[C('The door worked.')]}]}]};
    /* Kitchen and Dining Room share their whole Electric item */
    shLink(T.sections,T.sections[1],T.sections[1].items[0],[{s:T.sections[2],it:T.sections[2].items[0]}]);
    await DB.put('templates',T);S.tpl=await DB.get('templates','crt');S.openCmt='0:0';OPEN.add('tcr_ae_al');S.stack=[{view:'home',sec:0}];S.view='tpl';await render()})()`);await wait();
  const sec=n=>p.T(`JSON.parse(JSON.stringify(S.tpl.sections[${n}]))`),row=(it,n='Lights')=>(it.mrows||[]).find(r=>r.name===n),cs=(it,n)=>{const r=row(it,n);return r?it.comments.filter(c=>(c.mg||'').startsWith(r.id+'|')):null};
  const btn=k=>p.locator(`[data-a="rcopy"][data-k="${k}"]`),dlg=p.locator('.rcpdlg'),tick=k=>dlg.locator(`[data-ck="${k}"]`).first().check(),src0=JSON.stringify(await sec(0));
  const type=async(id,v)=>{await p.locator(id).fill(v);await p.locator(id).blur();await p.waitForTimeout(200)};
  await p.shot('1-row-button','.tmrow:has([data-k="0:0:al"])');is(await p.locator('[data-a="shrow"][data-k="0:0:al"]').count()===1,'the Share button is still there');
  await btn('0:0:al').click();await dlg.waitFor();
  is(await dlg.locator('[data-ok]').isDisabled(),'nothing is ticked at first');
  is(await dlg.locator('[data-ck="3:0"]').count()===1&&await dlg.locator('[data-ck="3:0"]').isDisabled(),'Den already has Lights, so it can not be picked');
  is(await dlg.locator('[data-ck="0:0"]').count()===0,'the item itself is not in the list');
  await tick('1:0');is(await dlg.locator('[data-go]').isVisible(),'one place: Copy and open');is(await dlg.evaluate(e=>e.scrollWidth<=e.clientWidth&&e.getBoundingClientRect().bottom<=innerHeight+1),'the box fits');await p.shot('2-copy-box');
  await dlg.locator('[data-mvq]').fill('garage');await wait();await tick('4:');await dlg.locator('[data-mvq]').fill('');is(await dlg.locator('[data-ck="1:0"]').first().isChecked(),'a tick stays after searching');
  await dlg.locator('details:has([data-tk]) summary').click();await dlg.locator('[data-tk]').nth(1).uncheck();is(/Copy to 2 places/.test(await dlg.locator('[data-ok]').innerText()),'counts the places');
  await dlg.locator('[data-ok]').click();await wait();
  const K=(await sec(1)).items[0],G=(await sec(4)).items[1],D=(await sec(2)).items[0],kc=cs(K);
  is(!!row(K)&&row(K).opts.join()==='Recessed,Track'&&row(K).opt===1&&row(K).id!=='al','Kitchen has Lights, with its options');
  is(kc.length===3&&kc[0].t==='The lights in the {room} worked.'&&kc[0].def&&kc[0].uses===0&&!kc.some(c=>/trim/.test(c.t)),'the ticked comments came along, with the room name',JSON.stringify(kc));
  is(kc[1].lid&&kc[1].lid!=='L1'&&kc[2].ul===kc[1].lid,'follow-ons stay with their lead-in');
  is(!row(D)&&!D.comments.some(c=>/lights/.test(c.t)),'Dining Room, shared with Kitchen, did not get it');
  is(G&&G.name==='Electric'&&G.mrows.length===1&&cs(G).length===3&&(await sec(4)).items.length===2,'Garage got a new item with only this row');
  is(JSON.stringify(await sec(0))===src0,'the first row did not change');
  /* the copies are separate, in both directions */
  await p.T(`(async()=>{S.openCmt='1:0';const it=S.tpl.sections[1].items[0];for(const r of it.mrows)OPEN.add('tcr_'+it.id+'_'+r.id);await rerender()})()`);await wait();
  const ki=K.comments.findIndex(c=>/worked/.test(c.t)&&/lights/.test(c.t));await type(`#tc_ke_${ki}`,'Kitchen lights flickered.');await type('#tmro_'+row(K).id,'Under cabinet');
  is(JSON.stringify(await sec(0))===src0&&!(await sec(2)).items[0].comments.some(c=>/flicker/.test(c.t))&&!cs((await sec(4)).items[1]).some(c=>/flicker/.test(c.t)),'a change in the copy goes nowhere else');
  await p.locator(`[data-a="tcadd"][data-mg="${row(K).id}|*"]`).click();await wait();const last=(await sec(1)).items[0].comments.length-1;await type(`#tc_ke_${last}`,'New kitchen comment.');
  is(!JSON.stringify(await sec(2)).includes('New kitchen')&&!JSON.stringify(await sec(0)).includes('New kitchen'),'nor does a new comment');
  const oi=(await sec(1)).items[0].comments.findIndex(c=>c.t==='Outlets worked.');await type(`#tc_ke_${oi}`,'All outlets worked.');is(/All outlets worked/.test(JSON.stringify(await sec(2))),'the shared rows of that item are still shared');
  await p.T(`(async()=>{S.openCmt='0:0';await rerender()})()`);await wait();await type('#tc_ae_1','Living lights ok.');is(!/Living lights/.test(JSON.stringify([await sec(1),await sec(4)])),'a change in the first row leaves the copies alone');
  /* saved and opened again */
  await p.locator('[data-a="tplsave"]').last().click();await wait();const saved=await p.T(`DB.get('templates','crt')`);is(cs(saved.sections[1].items[0]).some(c=>c.t==='Kitchen lights flickered.')&&!row(saved.sections[2].items[0]),'kept after Save');
  /* first row to another item of the same section, and open it; then Undo */
  await p.T(`(async()=>{S.openCmt='0:1';await rerender()})()`);await wait();await btn('0:1:m').click();await dlg.waitFor();await dlg.locator('.mvgrp[data-s="0"] summary').click();await tick('0:0');await dlg.locator('[data-go]').click();await wait();await wait();
  let L=(await sec(0)).items[0];is(row(L,'Heat type')&&row(L,'Heat type').opts.length===2&&cs(L,'Heat type')[0].mg.endsWith('|Register'),'first row copied to another item of the same section');
  const box=p.locator('#tmrn_'+row(L,'Heat type').id);is(await p.T(`S.openCmt`)==='0:0'&&await box.evaluate(e=>{const r=e.getBoundingClientRect();return r.top>0&&r.bottom<innerHeight}),'Copy and open goes to the new row');await p.shot('3-opened');
  await p.locator('[data-a="tundo"],[data-a="hundo"]').first().click();await wait();L=(await sec(0)).items[0];is(!row(L,'Heat type'),'Undo takes it out');
  /* sharing works on the original as before, and does not grab the copy by itself */
  await p.T(`(async()=>{S.openCmt='0:0';await rerender()})()`);await wait();await p.locator('[data-a="shrow"][data-k="0:0:al"]').click();await p.waitForSelector('.shdlg');is(await p.locator('.shdlg:not(.rcpdlg) .mvbody>.mvck').count()>0,'Share still opens its own box');await p.locator('.shdlg [data-x]').click();
  is(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'the page fits');
}));
await done();
