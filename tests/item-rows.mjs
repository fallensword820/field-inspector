// Delete, duplicate or rename one row of an item (Stove/Oven, Exhaust Fan...) during an inspection (Jacob 2026-12-27). Code: src/app/11d-item-rows.js
// Run: node build-beta.mjs && node tests/item-rows.mjs   (SHOTS=<folder> also saves phone, tablet and PC screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async z=>{const p=await open(z);await p.waitForSelector('#calbody');const wait=()=>p.waitForTimeout(450);
  await p.T(`(async()=>{localSet('rbr','1');applyTheme();const i=S.insp=await DB.get('inspections','demo-insp-2'),N='Operated Normally',C=(t,mg,x)=>({t,color:'blue',hl:'',uses:0,...(mg?{mg}:{}),...x});
    const ti=()=>({id:'ta',name:'Appliances',mats:[],mrows:[{id:'rs',name:'Stove/Oven',opts:[]},{id:'re',name:'Exhaust Fan',opts:[]},{id:'rf',name:'Fridge/Freezer',opts:[]}],
      comments:[C(N,'rs|*',{def:true}),C('A burner did not light.','rs|*'),C(N,'re|*',{def:true}),C('The fan was noisy.','re|*'),C(N,'rf|*',{def:true}),C('The door seal was torn.','rf|*')]});
    const fl=()=>({id:'tf',name:'Floor',mats:['Carpet','Tile'],mrows:[{id:'rc',name:'Trim',opts:['Wood','Vinyl']}],comments:[]});
    const T={id:'rowtpl',name:'Row test',sections:[{id:'tk',name:'Kitchen',items:[ti(),fl()]}]};await DB.put('templates',T);
    i.templateName=T.name;i.library=JSON.parse(JSON.stringify(T.sections));const s=newSection(T.sections[0]);s.id='ks';s.photos=['x1'];s.items[0].id='ia';s.items[1].id='if';i.sections=[s];await DB.put('inspections',i);
    S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.sec=0;S.view='sec';S.foldFor=null;await render()})()`);
  const A=s=>p.T(`(()=>{const it=S.insp.sections[0].items[0],F=S.insp.sections[0].items[1];return ${s}})()`),names=()=>A(`rowsSeen(it).map(r=>r.name).join()`),btns=()=>p.locator('#it_ia .cmtbtn').allInnerTexts();
  const menu=r=>p.locator(`#it_ia [data-a="rowmenu"][data-r="${r}"]`).click(),fits=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&[...document.querySelectorAll('.cmthead,.rowmore,.cmtplus,.qchips')].filter(x=>x.offsetWidth).every(x=>{const a=x.getBoundingClientRect(),c=x.closest('.card').getBoundingClientRect();return a.right<=c.right+1&&a.left>=c.left-1}));
  const inBtn=()=>p.evaluate(()=>[...document.querySelectorAll('.cmtbtn')].every(b=>{const q=b.getBoundingClientRect(),r=b.querySelector('.car').getBoundingClientRect();return r.right<=q.right}));
  ok(await inBtn(),z+': the ▾ stays inside the Comments button',await p.evaluate(()=>JSON.stringify([...document.querySelectorAll('.cmtbtn')].map(b=>[b.innerText,b.offsetWidth,b.scrollWidth,b.closest('.cmthead').offsetWidth,b.closest('.cmthead').parentNode.offsetWidth]))));
  ok(await p.locator('#it_ia .rowmore').count()===3&&await p.locator('#it_if .rowmore').count()===2&&await fits(),z+': every row has a ⋮ button, and they fit');
  { const t=await btns();ok(t.length===3&&t.every(x=>!/comments|\(\d/i.test(x))&&/^💬 Stove\/Oven\s+✓ 1\s+▾$/.test(t[0]),z+': a row button shows the bubble, the row name and the ✓ count only',JSON.stringify(t)) }
  await p.shot('1-rows','#it_ia');
  for(const q of [150,100]){await p.T(`(localSet('uizoom','${q}'),applyZoom())`);await p.waitForTimeout(200);ok(await fits(),`${z}: fits at ${q}% text`)}
  const hit=await p.evaluate(()=>[...document.querySelectorAll('#it_ia .rowmore')].every(e=>{const r=e.getBoundingClientRect();return r.width>=40&&r.height>=44}));ok(hit,z+': big enough to tap');
  /* duplicate */
  await menu('rs');ok(await p.locator('.rowdlg').isVisible()&&!await p.locator('.cmts.cg[open]').count(),z+': the ⋮ opens a box, not the comment list');await p.shot('2-box');
  await p.locator('.rowdlg [data-dup]').click();await wait();
  ok(await names()==='Stove/Oven,Stove/Oven 2,Exhaust Fan,Fridge/Freezer',z+': Stove/Oven 2 sits under Stove/Oven',await names());
  ok(await A(`it.picked.length===4&&it.comments.length===8`)&&/^\S+ Stove\/Oven 2\s+✓ 1\s+▾$/.test((await btns())[1]),z+': with its own comments and default picked');
  const id2=await A(`it.mrows[1].id`);
  ok(await p.T(`(async()=>{const t=await DB.get('templates','rowtpl'),r=t.sections[0].items[0].mrows[0],it=S.insp.sections[0].items[0],ts=t.sections[0],ti=ts.items[0],a=optRow(it,'${id2}',ti);r.opt=1;return !a&&optRow(it,'${id2}',ti)&&!optRow(it,'rf',ti)})()`),z+': a copy of an optional row is optional too');
  await p.locator(`[data-det="ia~${id2}"] .cmtbtn`).click();await p.locator(`[data-det="ia~${id2}"] .chip`,{hasText:'burner'}).click();await wait();
  ok(await A(`rowPicks(it,'rs').size===1&&rowPicks(it,'${id2}').size===1&&it.picked.find(p=>p.text.includes('burner')).mg.startsWith('${id2}')`)&&/✓ 1/.test((await btns())[1])&&await p.locator(`[data-det="ia~${id2}"] .chip.on`).count()===1,z+': a comment picked in the copy stays in the copy');
  ok(await A(`JSON.stringify(matBlocks(it,pkJoin(it)).blocks.map(b=>[b.head,b.list.map(x=>x.text)]))`)==='[["Stove/Oven",["Operated Normally"]],["Stove/Oven 2",["A burner did not light."]],["Exhaust Fan",["Operated Normally"]],["Fridge/Freezer",["Operated Normally"]]]',z+': the report names both');
  await p.locator(`[data-det="ia~${id2}"] .cmtbtn`).click();await p.shot('3-duplicated','#it_ia');
  ok(await p.T(`(async()=>{await USES.flush();const t=await DB.get('templates','rowtpl'),x=t.sections[0].items[0];return x.mrows.length===3&&x.comments.length===6&&x.comments[1].uses===1&&!x.comments[1].mg.startsWith('${id2}')})()`),z+': the template has no copy, and counts the use on its own row');
  /* saved to the template from the copy: files under the template's own row */
  await p.T(`(async()=>{const it=S.insp.sections[0].items[0];it.picked.push({id:'ty',text:'Typed in the copy',mg:'${id2}|*'});await tplSaveCmt(it,it.picked[it.picked.length-1],'Typed in the copy',null,'add');await saveInsp();await rerender()})()`);
  ok(await p.T(`(async()=>(await DB.get('templates','rowtpl')).sections[0].items[0].comments.find(c=>c.t==='Typed in the copy').mg==='rs|*')()`)&&await A(`it.comments.find(c=>c.t==='Typed in the copy').mg==='${id2}|*'`),z+': Save to template from the copy goes to the Stove/Oven row');
  /* rename */
  await menu(id2);await p.fill('#rowname','Cooktop');await p.locator('.rowdlg .btn.primary').click();await wait();ok(await names()==='Stove/Oven,Cooktop,Exhaust Fan,Fridge/Freezer'&&(await btns())[1].includes('Cooktop'),z+': renamed');
  await p.T('HIST.go(true)');await wait();ok((await names()).includes('Stove/Oven 2'),z+': Undo puts the name back');await p.T('HIST.go(false)');await wait();
  /* delete */
  const before=await A('JSON.stringify(it)');await menu('rf');ok(/Delete Fridge\/Freezer and its 1 picked comment/.test(await p.locator('.rowdlg').innerText()),z+': says what goes');await p.locator('.rowdlg [data-del]').click();await p.waitForTimeout(700);
  ok(!(await names()).includes('Fridge')&&await A(`!it.comments.some(c=>c.mg.startsWith('rf|'))&&!it.picked.some(p=>p.mg.startsWith('rf|'))`)&&!/Other/.test((await btns()).join()),z+': the row is gone with its comments');
  ok(/Fridge\/Freezer removed/.test(await p.locator('.undobar').innerText()),z+': the message offers Undo');if(z==='phone')await p.screenshot(process.env.SHOTS?{path:process.env.SHOTS+'/4-deleted-phone.png'}:{});
  const miss=()=>p.T(`itMiss(S.insp.sections[0].items[0],S.insp.sections[0],PHN.sec(S.insp.sections[0])).join()`);ok(await miss()===''&&!await p.locator('#it_ia .qmk:visible').count(),z+': no ? left behind',await miss());
  await p.locator('.undobar button').click();await wait();ok(await A('JSON.stringify(it)')===before,z+': Undo brings back the row, its picks and comments');
  await menu('rf');await p.locator('.rowdlg [data-del]').click();await wait();
  /* the first row of an item (its choices), with nothing answered: its ? goes too */
  await p.locator('#it_if [data-a="rowmenu"][data-r="m"]').click();await p.locator('.rowdlg [data-dup]').click();await wait();ok(await A(`rowsSeen(F).map(r=>r.name).join()`)===',Floor 2,Trim'&&await A(`F.mrows[0].opts.join()`)==='Carpet,Tile',z+': the unnamed first row can be duplicated');
  await p.locator('#it_if [data-a="rowmenu"][data-r="m"]').click();await p.locator('.rowdlg [data-del]').click();await wait();ok(await A(`rowsSeen(F).map(r=>r.name).join()`)==='Floor 2,Trim'&&!await p.locator('#mt_if').isVisible(),z+': and deleted');
  await p.locator('#it_if .qchip',{hasText:'Tile'}).click();await p.locator('#it_if .qchip',{hasText:'Wood'}).click();await wait();ok(await p.T(`secCount(secStats(S.insp.sections[0]))`)==='2/2 done',z+': the section counts as done');
  /* + Another copies the item as it is now */
  await p.locator('#it_ia [data-a="dupitem"]').click();await wait();ok(await A(`F.name==='Appliances 2'&&rowsSeen(F).map(r=>r.name).join()==='Stove/Oven,Cooktop,Exhaust Fan'`),z+': + Another copies the rows that are left');
  /* two devices */
  if(z==='pc'){const m=await p.T(`(()=>{const J=x=>JSON.parse(JSON.stringify(x)),lib=S.insp.library,mk=()=>{const s=newSection(J(lib[0]));s.id='s';s.items.length=1;s.items[0].id='i';s.items[0].picked.forEach((p,k)=>p.id='p'+k);return {id:'q',sections:[s]}},b=mk(),names=r=>r.res.sections[0].items[0],O={};
      const a=J(b),t=J(b);rowDel(a.sections[0].items[0],'rf');t.sections[0].items[0].comments[1].uses=9;t.sections[0].items[0].picked.push({id:'x',text:'A burner did not light.',mg:'rs|*'});
      for(const later of [true,false]){for(const [x,y] of [[a,t],[t,a]]){const i=names(merge3(b,x,y,later));O.del=(O.del??true)&&i.mrows.length===2&&!i.comments.some(c=>c.mg.startsWith('rf|'))&&!i.picked.some(p=>(p.mg||'').startsWith('rf|'))&&i.picked.some(p=>p.id==='x')}}
      const u=J(b);u.sections[0].items[0].picked.push({id:'y',text:'The door seal was torn.',mg:'rf|*'});{const i=names(merge3(b,a,u,true)),y=i.picked.find(p=>p.id==='y');O.kept=i.mrows.length===2&&!!y&&!y.mg}
      const d=J(b);const q=rowDup(d.sections[0].items[0],'rs');O.dup=[true,false].every(l=>{const i=names(merge3(b,d,t,l));return i.mrows.length===4&&i.comments.filter(c=>c.mg.startsWith(q.id)).length===3&&i.picked.some(p=>p.id==='x')});
      const back=names(merge3(a,b,a,true));O.undo=back.mrows.length===3&&!back.xrows&&back.comments.some(c=>c.mg.startsWith('rf|'));return O})()`);
    ok(m.del,'two devices: a deleted row stays deleted, whichever saved last');ok(m.kept,'two devices: a comment the other person picked in it is kept under the item');ok(m.dup,'two devices: a duplicate keeps its comments, whichever saved last',JSON.stringify(m));ok(m.undo,'two devices: Undo after a sync brings the row back');}
  await p.waitForTimeout(500);
}));
await done();
