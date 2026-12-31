// Add an item from another section while inspecting (Jacob 2026-12-31). Code: src/app/11h-item-from-section.js
// Run: node build-beta.mjs && node tests/item-from-section.mjs   (SHOTS=<folder> also saves phone, tablet and PC screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async z=>{const p=await open(z);await p.waitForSelector('#calbody');const wait=()=>p.waitForTimeout(500);
  await p.T(`(async()=>{localSet('rbi','1');applyTheme();const i=S.insp=await DB.get('inspections','demo-insp-2'),C=(t,mg,x)=>({t,color:'blue',hl:'',uses:0,...(mg?{mg}:{}),...x});
    const T={id:'iftpl',name:'Item from test',sections:[
      {id:'t1',name:'Garage',items:[{id:'a1',name:'Overhead Door',comments:[C('The door worked.')]},{id:'a2',name:'Outlets',comments:[C('Garage outlets fine.')]},{id:'a3',name:'Notes',comments:[]}]},
      {id:'t2',name:'Kitchen',items:[{id:'b1',name:'Outlets',mats:['GFCI','Standard'],mrows:[{id:'rl',name:'Lights',opts:['LED','Bulb'],opt:1}],comments:[C('The {room} outlets tested properly.','',{def:true}),C('An outlet in the {room} was loose.'),C('A light was out.','rl|*')]},{id:'b2',name:'Sink',comments:[C('The sink drained.',null,{def:true})]}]},
      {id:'t3',name:'Laundry',items:[{id:'c1',name:'Dryer Vent',opt:1,comments:[C('Vent was clear.')]},{id:'c2',name:'Washer Hookup',comments:[]}]}]};
    await DB.put('templates',T);i.templateName=T.name;i.library=JSON.parse(JSON.stringify(T.sections));i.sections=[T.sections[0],T.sections[1]].map((s,k)=>{const n=newSection(s);n.id='s'+k;n.items.forEach((x,j)=>x.id='i'+k+j);return n});
    await DB.put('inspections',i);S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.sec=0;S.view='sec';S.foldFor=null;await render()})()`);await wait();
  const G=s=>p.T(`(()=>{const s=S.insp.sections[0],K=s.items.find(x=>x.from==='Kitchen'&&x.base==='Outlets');return ${s}})()`),names=()=>G('s.items.map(x=>x.name).join()'),tpl0=await p.T(`(async()=>JSON.stringify((await DB.get('templates','iftpl')).sections))()`);
  const tpl=()=>p.T(`(async()=>{await USES.flush();return JSON.stringify((await DB.get('templates','iftpl')).sections)})()`);
  await p.shot('1-button','.ifsbtn');
  await p.locator('.ifsbtn').click();const D=p.locator('.ifsdlg');
  ok(await D.locator('summary').count()===2&&!/Garage/.test((await D.locator('summary').allInnerTexts()).join())&&await D.locator('[data-go]').isDisabled(),z+': lists the other sections, also one not in this inspection');
  await D.locator('summary',{hasText:'Kitchen'}).click();ok(/this section has one/.test(await D.locator('.ifsit',{hasText:'Outlets'}).innerText()),z+': says when the section already has one');
  await D.locator('.ifsit',{hasText:'Outlets'}).click();await p.shot('2-pick');
  const fit=await p.evaluate(()=>{const r=document.querySelector('.ifsdlg').getBoundingClientRect(),g=document.querySelector('.ifsdlg [data-go]').getBoundingClientRect();return r.top>=0&&g.bottom<=innerHeight&&document.documentElement.scrollWidth<=innerWidth+1&&[...document.querySelectorAll('.ifsit')].filter(x=>x.offsetWidth).every(x=>x.offsetHeight>=44)});ok(fit,z+': the box fits and rows are big enough to tap');
  await D.locator('[data-q]').fill('vent lau');ok((await D.locator('.ifsit:visible').allInnerTexts()).join()==='Dryer Vent',z+': search finds words in any order');
  await D.locator('.ifsit:visible').click();await D.locator('[data-q]').fill('zzz');ok(await D.locator('[data-none]').isVisible(),z+': says nothing found');await D.locator('[data-q]').fill('');
  ok(await D.locator('details[open]').count()===1&&/Add 2 items/.test(await D.locator('[data-go]').innerText()),z+': ticks stay after a search');
  await D.locator('[data-at]').selectOption({label:'Above Notes'});await D.locator('[data-go]').click();await wait();
  ok(await names()==='Overhead Door,Outlets,Outlets 2,Dryer Vent,Notes',z+': both added above Notes',await names());
  ok(await G(`K.picked.length===1&&K.picked[0].text==='The garage outlets tested properly.'&&matsOf(K).join()==='GFCI,Standard'&&K.mrows[0].name==='Lights'&&K.comments.length===3`),z+': comes with its rows, choices and default comment, named for this section',await G('JSON.stringify(K.picked)'));
  ok(await tpl()===tpl0,z+': the template did not change');await p.shot('3-added','#it_'+await G('K.id'));
  ok(await G(`optRow(K,'rl')&&optAll(s.items[3],PHN.sec(s))&&secStats(s).total===4`),z+': Optional follows the template it came from',await G('JSON.stringify(secStats(s))'));
  /* saving goes to the Kitchen item, not to the Garage's own Outlets */
  const id=await G('K.id');
  await p.T(`(async()=>{const it=findItem('${id}');it.picked.push({id:'ty',text:'Typed here',mg:''});await tplSaveCmt(it,it.picked[it.picked.length-1],'Typed here',null,'add');await saveInsp();USES.add(it,it.comments.find(c=>c.t.includes('loose')));await rerender()})()`);
  {const t=JSON.parse(await tpl());ok(t[1].items[0].comments.some(c=>c.t==='Typed here')&&t[1].items[0].comments[1].uses===1&&t[0].items[1].comments.length===1,z+': Save to template and counts go to the Kitchen item');}
  ok(await p.T(`S.insp.sections[1].items[0].comments.some(c=>c.t==='Typed here')&&!S.insp.sections[0].items[1].comments.some(c=>c.t==='Typed here')`),z+': the Kitchen in this inspection gets it too, the Garage\'s own Outlets not');
  await p.T(`(async()=>{const it=findItem('${id}');await starDef(it,it.comments.findIndex(c=>c.t.includes('loose')))})()`);await wait();
  {const t=JSON.parse(await tpl());ok(t[1].items[0].comments.find(c=>c.t.includes('loose')).def&&!t[1].items[0].comments[0].def,z+': ★ is saved on the Kitchen item');}
  /* + Another, the report, a new inspection of the house */
  await p.locator(`#it_${id} [data-a="dupitem"]`).click();await wait();ok(await G(`s.items.filter(x=>x.from==='Kitchen').map(x=>x.name).join()==='Outlets 2,Outlets 3'`),z+': + Another works on it',await names());
  const pdf=await p.T(`(async()=>(await pdfHTML(S.insp)).html)()`);ok(pdf.includes('Outlets 2')&&/garage outlets tested|garage was loose/.test(pdf),z+': it prints in the report');
  ok(await p.T(`reInspFrom(S.insp).sections[0].items.filter(x=>x.from==='Kitchen'&&x.base==='Outlets').length===2`),z+': a new inspection of the house keeps where it came from');
  await p.T('HIST.go(true)');await wait();await p.T('HIST.go(true)');await wait();
  /* the section menu, Cancel, Undo */
  const n0=await names();await p.locator('[data-a="secmenu"]').click();await p.locator('[data-itfrom]').click();await D.locator('[data-x]').click();ok(await names()===n0,z+': also in the ⋮ menu; Cancel adds nothing');
  await p.locator('.ifsbtn').click();await D.locator('summary',{hasText:'Laundry'}).click();await D.locator('.ifsit',{hasText:'Washer'}).click();await D.locator('[data-go]').click();await wait();
  ok((await names()).endsWith('Notes,Washer Hookup'),z+': at the end unless told otherwise');await p.T('HIST.go(true)');await wait();ok(await names()===n0,z+': Undo takes it out',await names());
  /* two devices */
  if(z==='pc')ok(await p.T(`(()=>{const J=x=>JSON.parse(JSON.stringify(x)),b=J(S.insp),a=J(b),t=J(b);IFS.add(a.sections[0],J(b.library[2].items[1]),'Laundry');t.sections[0].items[0].notes='x';return [true,false].every(l=>{const s=merge3(b,a,t,l).res.sections[0];return s.items.some(x=>x.from==='Laundry'&&x.name==='Washer Hookup')&&s.items[0].notes==='x'})})()`),'two devices: the added item and the other person\'s work are both kept');
  /* an own section that is not in the template */
  await p.T(`(async()=>{S.insp.sections.push({id:'own',name:'Shop',base:'Shop',items:[]});S.sec=2;await saveInsp();await render()})()`);await wait();
  await p.locator('.ifsbtn').click();ok(await D.locator('summary').count()===3&&!await D.locator('[data-at]').count(),z+': works in a blank section');await D.locator('summary',{hasText:'Laundry'}).click();await D.locator('.ifsit',{hasText:'Dryer'}).click();await D.locator('[data-go]').click();await wait();
  ok(await p.T(`(s=>s.items[0].from==='Laundry'&&optAll(s.items[0],PHN.sec(s)))(S.insp.sections[2])`),z+': and still knows its template item');
}));
await done();
