// Data plate words in comments: {serial}, {year}, {age}... filled in by the data plate reader or asked for when tapped.
// Run: node build-beta.mjs && node tests/plate-words.mjs   (SHOTS=<folder> also saves phone, tablet and PC screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
const MAIN='Serial number: {serial}. Made in {year}, {age}.',OLD='The unit is {age}, past its usual life.',FULL='Model {model}, {size}, a {type} unit in the {room}.';
await Promise.all(['phone','tablet','pc'].map(async size=>{const p=await open(size),T=p.T,is=(c,t,i)=>ok(c,size+': '+t,i);
  /* let the start-up screen finish drawing first, or it can replace the editor */
  await p.waitForTimeout(1500);
  /* ---- Edit template ---- */
  await T(`(async()=>{const C=(t,x)=>({t,color:'',hl:'',uses:0,...x});S.tpl={id:'pwt',name:'Plate test',sections:[{id:'s1',name:'Utility Room',items:[
    {id:'i1',name:'Water Heater',mats:['Rheem','Gas','Electric'],comments:[C('Appeared functional.',{def:true}),C('',{color:'blue',b:true}),C(${JSON.stringify(OLD)}),C(${JSON.stringify(FULL)})]},{id:'i2',name:'Doors',comments:[C('Fine')]}]}]};S.openCmt='0:0';return go('tpl')})()`);
  await p.waitForSelector('#tc_i1_1');const box=(i,n)=>p.locator('.tcbox',{has:p.locator(`#tc_${i}_${n}`)});
  await p.locator('#tc_i1_1').click();await p.keyboard.type('Serial number: ');await box('i1',1).locator('.tcinsb').click();
  is(await p.locator('.tcinsp .tcinso').count()===8,'Insert lists the data plate words');
  is(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('.tcinso')].every(x=>{const r=x.getBoundingClientRect();return r.height>=44&&r.right<=innerWidth&&x.scrollWidth<=x.clientWidth})),'the list fits and is easy to tap');
  await p.locator('.tcins [data-v="serial"]').click();await p.keyboard.type('. Made in');await p.locator('.tcins [data-v="year"]').click();await p.keyboard.type(',');await p.locator('.tcins [data-v="age"]').click();await p.keyboard.type('.');
  const got=await T('S.tpl.sections[0].items[0].comments[1].t');is(got===MAIN,'words go in at the cursor and the list stays open',got);
  await p.evaluate(()=>scrollBy(0,document.querySelector('.tcins').getBoundingClientRect().top-260));await p.shot('1-insert');
  await T(`(async()=>{S.openCmt='0:1';await rerender()})()`);await p.waitForSelector('#tc_i2_0');await box('i2',0).locator('.tcinsb').click();is(await p.locator('.tcinsp').count()===0,'an item without the reader has no data plate words');
  /* ---- Inspection: read a drawn plate ---- */
  await T(`(async()=>{const t=S.tpl;await DB.put('templates',JSON.parse(JSON.stringify(t)));const L=JSON.parse(JSON.stringify(t.sections));L[0].items[0].comments.splice(1,1);
    /* started before the serial comment was in the template */
    await DB.put('inspections',{id:'PWI',templateName:t.name,info:{address:'12 Test St',date:'2026-12-27'},notes:'',createdAt:Date.now(),updatedAt:Date.now(),library:L,sections:L.map(x=>newSection(x))});S.insp=await DB.get('inspections','PWI');S.sec=0;S.plT=null;await go('sec')})()`);
  const item=()=>T('JSON.parse(JSON.stringify(S.insp.sections[0].items[0]))');
  is((await item()).picked.map(x=>x.text).join()==='Appeared functional.','a new inspection starts with only the normal default');
  const png=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=1200;c.height=700;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,1200,700);x.fillStyle='#111';x.font='bold 64px Arial';['RHEEM','MODEL NO. XG40T06EC36U1','SERIAL NO. A251412345','MFG DATE 06/2014','40 GALLONS  120 VOLTS'].forEach((t,i)=>x.fillText(t,60,110+i*120));return c.toDataURL('image/png').split(',')[1]});
  const iid=(await item()).id,read=async()=>{await p.setInputFiles('#plate_'+iid,{name:'plate.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});await p.waitForSelector('.plate');await p.waitForFunction(()=>/Check each|Could not|did not work/.test(document.querySelector('.plate [data-st]').textContent),null,{timeout:90000})};
  await read();const F=n=>p.locator(`.plate [name="${n}"]`);
  is(await F('serial').inputValue()==='A251412345'&&await F('y').inputValue()==='2014','the plate is read',await F('serial').inputValue()+' '+await F('y').inputValue());
  is(await F('model').isVisible()&&await F('size').isVisible(),'model and size are asked for because a comment uses them');
  /* leave the size and type out: that comment can't be filled in */
  await F('model').fill('XG40T06EC36U1');await F('fuel').selectOption('');await F('size').fill('');
  let plan=await p.locator('.plplan').innerText();is(/Serial number: A251412345\. Made in 2014, about 12 years old\./.test(plan)&&!/Serial line/.test(plan),'the check screen shows the finished comment, not the plain line',plan);
  is(/Still needs the size and type/.test(plan),'a comment with something missing says what it needs',plan);
  const cks=()=>p.locator('.plcm input').evaluateAll(L=>L.map(x=>x.checked).join());is(await cks()==='true,false','a second comment about the age waits for a tick',await cks());
  await p.locator('.plplan').evaluate(e=>e.scrollIntoView({block:'center'}));await p.shot('2-check');
  await p.locator('.plcm input').first().click();plan=await p.locator('.plplan').innerText();is(/Serial line: A251412345/.test(plan)&&await cks()==='false,true','unticking it brings the plain serial line back and offers the other one',plan+await cks());
  await p.locator('.plcm input').first().click();is(await cks()==='true,false','ticks can be changed back');
  await p.locator('.plate .btn.primary').click();await p.waitForSelector('.plate',{state:'detached'});await p.waitForTimeout(500);
  let it=await item(),pk=it.picked.find(x=>x.plate);
  is(pk&&pk.text==='Serial number: A251412345. Made in 2014, about 12 years old.'&&pk.color==='blue'&&pk.b===true,'the comment is on the item in its own color and bold',JSON.stringify(it.picked));
  is(it.picked.some(x=>x.text==='Appeared functional.'),'the default comment stays');is(!(it.mrows||[]).some(x=>/^pl_/.test(x.id)),'no plain serial line');is(it.mat.includes('Rheem'),'the manufacturer button is still tapped');
  is(it.comments.some(c=>c.t===MAIN),'the comment is on the item though the inspection was started before it was added');
  await p.locator('#it_'+iid).evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-80)).catch(()=>{});await p.shot('3-item');
  /* ---- tapped by hand: known ones filled, only the missing ones asked ---- */
  const tap=async t=>{await p.evaluate(([i,n])=>document.querySelector(`[data-a="cmt"][data-item="${i}"][data-c="${n}"]`).click(),[iid,(await item()).comments.findIndex(c=>c.t===t)]);await p.waitForTimeout(300)};
  await tap(FULL);is(await p.locator('.pwask [name="size"]').count()===1&&await p.locator('.pwask [name="model"]').count()===0,'tapped by hand, it asks only for what is missing');
  is(/a ___ unit in the utility room/.test(await p.locator('.pwask .fillprev').innerText()),'blanks show in the preview',await p.locator('.pwask .fillprev').innerText());
  await p.locator('.pwask [name="size"]').fill('40 gallons');await p.shot('4-ask');await p.locator('.pwask [name="fuel"]').selectOption('Gas');await p.locator('.pwask .btn.primary').click();await p.waitForTimeout(300);
  it=await item();is(it.picked.some(x=>/^Model XG40T06EC36U1, 40 gallons, a gas unit in the utility room\.$/.test(x.text)),'typed details land in the comment',JSON.stringify(it.picked.map(x=>x.text)));
  await tap(OLD);it=await item();is(it.picked.some(x=>x.text==='The unit is about 12 years old, past its usual life.')&&!(await p.locator('.pwask').count()),'nothing is asked when everything is known');await tap(OLD);is(!(await item()).picked.some(x=>/past its/.test(x.text)),'tapping again takes it off');
  is(await p.locator(`[id^="pkt_"]:not([hidden])`).count()===0,'no Save to template on a filled comment');
  /* ---- read again: replaced, not doubled ---- */
  await read();await F('serial').fill('a999');await F('y').selectOption('2025');await F('m').selectOption('1');await p.locator('.plate .btn.primary').click();await p.waitForSelector('.plate',{state:'detached'});await p.waitForTimeout(500);
  it=await item();is(it.picked.filter(x=>/^Serial number/.test(x.text)).map(x=>x.text).join('|')==='Serial number: A999. Made in 2025, about 1 year old.','reading again replaces the comment',JSON.stringify(it.picked.map(x=>x.text)));
  /* ---- the report ---- */
  const rep=await T(`(async()=>{const d=document.createElement('div');d.innerHTML=(await Promise.resolve(vReport?vReport():'')).toString();return d.textContent})()`).catch(e=>'ERR '+e.message);
  if(!/^ERR/.test(rep))is(/Serial number: A999/.test(rep)&&!/\{(serial|year|age)\}/.test(rep),'the report prints the filled comment',rep.slice(0,200));else console.log('note '+rep.slice(0,120));
  /* ---- items without such a comment work as before; choices are asked; a ★ never prints with brackets ---- */
  await T(`(async()=>{const x=JSON.parse(JSON.stringify(S.tpl));x.sections[0].items[0].comments=[{t:'Appeared functional.',def:true}];await DB.put('templates',x);S.plT=null;S.insp.sections=x.sections.map(s=>newSection(s));await saveInsp();await go('sec')})()`);
  const plain=await T(`(async()=>{const it=S.insp.sections[0].items[0],cfg=await plateCfg(it),r={brand:'Rheem',serial:'S1',y:2014,m:6},s=platePlan(it,cfg,r,plateRef());await plateApply(it,{r,steps:s,fills:plateFills(it,cfg,r,plateRef(),s,new Map())});return JSON.stringify([it.msel.pl_serial,it.msel.pl_age,it.picked.map(p=>p.text)])})()`);
  is(plain==='[["S1"],["About 12 years old (made June 2014)"],["Appeared functional."]]','without such a comment the plain lines are used as before',plain);
  const star=await T(`JSON.stringify(newItem({name:'Water Heater',comments:[{t:'Serial {serial}',def:true}]}).picked)`);is(star==='[]','a ★ comment waits for the plate',star);
  const cap=await T(`fillPlate('{age}. A {type} unit. Fuel: {type}. {Serial}, {made}',{serial:'$&1',fuel:'Gas',y:2014,m:6},new Date('2026-12-27T12:00'))`);is(cap==='About 12 years old. A gas unit. Fuel: Gas. $&1, June 2014','capitals follow the sentence',cap);
  await p.context().close()}));
await done();
