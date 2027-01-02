// Data plate reader and the age buttons: the year made comment replaces the age button, and "Less than 1 year old" is only for units under a year.
// Run: node build-beta.mjs && node tests/plate-age.mjs   (SHOTS=<folder> also saves phone, tablet and PC screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
const LESS='Less than 1 year old',PICK='The air conditioner appears to be at least [1|5|10|15|20|25] or more years old',at=n=>`The air conditioner appears to be at least ${n} or more years old`;
await Promise.all(['phone','tablet','pc'].map(async size=>{const p=await open(size),T=p.T,is=(c,t,i)=>ok(c,size+': '+t,i);await p.waitForTimeout(1500);
  const make=async cs=>T(`(async()=>{const C=t=>({t,color:'blue',hl:'',uses:0}),t={id:'pat',name:'Plate age test',sections:[{id:'s1',name:'Exterior A/C',items:[{id:'i1',name:'A/C',pcfg:{on:true,f:{brand:true,serial:true,age:true}},mats:['American Standard','Carrier'],comments:${JSON.stringify(cs)}.map(C)}]}]};
    await DB.put('templates',t);const L=JSON.parse(JSON.stringify(t.sections));S.plT=null;
    await DB.put('inspections',{id:'PAI',templateName:t.name,info:{address:'12 Test St',date:'2026-12-28'},notes:'',createdAt:Date.now(),updatedAt:Date.now(),library:L,sections:L.map(x=>newSection(x))});S.insp=await DB.get('inspections','PAI');S.sec=0;await go('sec')})()`);
  const picked=()=>T('S.insp.sections[0].items[0].picked.map(x=>x.text)');
  /* what the reader does with a unit made in year y; off = the year comment is unticked */
  const read=(y,m=0,off='')=>T(`(async()=>{const it=S.insp.sections[0].items[0],cfg=await plateCfg(it),r={brand:'American Standard',serial:'19024LY34F',model:'',size:'',fuel:'',y:${y},m:${m}},ref=plateRef(),s=platePlan(it,cfg,r,ref),f=plateFills(it,cfg,r,ref,s,new Map(${off?`[[${JSON.stringify(off)},false]]`:''})).filter(x=>x.on);
    await plateApply(it,{r,steps:s,fills:f});return {picked:it.picked.map(x=>x.text),age:(it.msel.pl_age||[]).join()}})()`);
  const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  /* ---- Jacob's A/C, on the check screen ---- */
  await make(['{year}','{serial}',LESS,PICK]);
  const iid=await T('S.insp.sections[0].items[0].id');
  /* the button sits at the top of the item: under its name, above everything to pick (Jacob 2027-01-02), and is gone while the item is minimized */
  const top=()=>T(`(()=>{const c=document.getElementById('it_${iid}'),y=q=>{const e=c.querySelector(q);return e?e.getBoundingClientRect():{}},b=y('.plbtn');return {n:c.querySelectorAll('.plbtn').length,h:b.height,under:b.top>=y('.row').bottom-1,above:b.bottom<=y('.qchips:not([hidden])').top+1,wide:b.width<=c.clientWidth}})()`);
  const tp=await top();is(tp.n===1&&tp.h>=(size==='pc'?30:40)&&tp.under&&tp.above&&tp.wide,'Read data plate is at the top of the item',JSON.stringify(tp));await p.shot('0-top');
  const fold=()=>p.locator('#it_'+iid+' .ihead').click();await fold();is((await top()).h===0,'hidden while the item is minimized');await fold();is((await top()).h>=30,'back when opened');
  const png=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=1200;c.height=600;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,1200,600);x.fillStyle='#111';x.font='bold 64px Arial';['AMERICAN STANDARD','SERIAL 19024LY34F','208/230 VOLTS'].forEach((t,i)=>x.fillText(t,60,130+i*150));return c.toDataURL('image/png').split(',')[1]});
  await p.setInputFiles('#plate_'+iid,{name:'plate.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});await p.waitForSelector('.plate');
  await p.waitForFunction(()=>/Check each|Could not|did not work/.test(document.querySelector('.plate [data-st]').textContent),null,{timeout:90000});
  await p.locator('.plate [name="brand"]').fill('American Standard');await p.locator('.plate [name="serial"]').fill('19024LY34F');await p.locator('.plate [name="m"]').selectOption('0');await p.locator('.plate [name="y"]').selectOption('2019');
  const plan=()=>p.locator('.plplan').innerText();let t=await plan();
  is(/2019/.test(t)&&/19024LY34F/.test(t)&&/Manufacturer button: American Standard/.test(t),'year, serial and manufacturer are listed',t);
  is(!/Age (button|line)|Less than/.test(t),'no age button beside the year made comment',t);
  await p.locator('.plplan').evaluate(e=>e.scrollIntoView({block:'center'}));await p.shot('1-check');
  await p.locator('.plcm input').first().click();t=await plan();is(/Age button: .*at least 5 or more years old/.test(t),'unticking the year offers the 5 or more button',t);
  const box=p.locator('.plate [name="addph"]'),nph=()=>T('S.insp.sections[0].items[0].photos.length');is(!await box.isChecked(),'the plate photo starts off');
  await box.evaluate(e=>e.scrollIntoView({block:'center'}));await p.shot('3-photo-off');
  await p.locator('.plcm input').first().click();await p.locator('.plate [data-x="1"]').click();await p.waitForSelector('.plate',{state:'detached'});await p.waitForTimeout(500);
  is(eq((await picked()).sort(),['19024LY34F','2019']),'only the year and serial are picked',JSON.stringify(await picked()));await p.shot('2-item');
  is(await nph()===0,'left off: the photo is not kept',await nph());
  const again=async on=>{await p.setInputFiles('#plate_'+iid,{name:'plate.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});await p.waitForSelector('.plate');await p.waitForFunction(()=>/Check each|Could not|did not work/.test(document.querySelector('.plate [data-st]').textContent),null,{timeout:90000});
    const was=await box.isChecked();if(on)await box.check();await p.locator('.plate [data-x="1"]').click();await p.waitForSelector('.plate',{state:'detached'});await p.waitForTimeout(500);return was};
  await again(true);is(await nph()===1,'ticked: the photo is kept',await nph());is(await again(false)===false&&await nph()===1,'the next plate starts off again',await nph());
  /* ---- a wrong age picked before the fix goes away when the plate is read again; one that fits stays ---- */
  await T(`S.insp.sections[0].items[0].picked.push({id:uid(),text:${JSON.stringify(LESS)}},{id:uid(),text:${JSON.stringify(at(5))},src:${JSON.stringify(PICK)}})`);
  let r=await read(2019);is(!r.picked.includes(LESS)&&r.picked.includes(at(5)),'reading again removes an age that does not fit',JSON.stringify(r));
  /* ---- no year comment: the right age button ---- */
  for(const cs of [[LESS,PICK],[LESS,at(1),at(5),at(10)]]){const w=cs[1]===PICK?'one button with a choice':'separate buttons';await make(cs);
    for(const [y,m,want] of [[2026,9,LESS],[2025,3,at(1)],[2019,0,at(5)],[2014,6,at(10)]]){r=await read(y,m);is(eq(r.picked,[want])&&!r.age,`${w}: made ${y}`,JSON.stringify(r))}}
  /* ---- only "Less than 1 year old" on the item ---- */
  await make([LESS]);r=await read(2019);is(eq(r.picked,[])&&/^About 7 years old/.test(r.age),'no fitting button: the plain age line, not less than 1 year',JSON.stringify(r));
  await make(['{year}',LESS,PICK]);r=await read(2019,0,'{year}');is(eq(r.picked,[at(5)]),'year unticked: the age button is used',JSON.stringify(r));
  await p.context().close()}));
await done();
