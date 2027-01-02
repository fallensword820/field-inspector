// Data plate reader: the year from the serial number, whatever the item is named (Jacob 2027-01-02: Goodman 2002101606 on an item named "A/C" gave no year).
// Run: node build-beta.mjs && node tests/plate-year.mjs   (SHOTS=<folder> also saves screenshots; PLATE=<picture> reads that photo instead of the drawn plate)
import fs from 'node:fs';import {start} from './_app.mjs';
const {open,ok,done}=await start(),NOW="new Date('2027-01-02T12:00')";
await Promise.all(['phone','tablet','pc'].map(async size=>{const p=await open(size),T=p.T,is=(c,t,i)=>ok(c,size+': '+t,i);await p.waitForTimeout(1500);
  if(size==='pc'){
    /* ---- the codes ---- */
    const dec=(b,s,k)=>T(`(()=>{const d=plateDecode(${JSON.stringify(b)},${JSON.stringify(s)},${JSON.stringify(k)},${NOW});return d?d.y+'-'+d.m:''})()`);
    for(const [b,s,k,want] of [['Goodman','2002101606','cool','2020-2'],['Goodman','2002101606','','2020-2'],['Goodman','2002101606','wh','2020-2'],['Goodman','2002101606','heat','2020-2'],
      ['Goodman','9704811080','cool','1997-4'],['Goodman','0408523980','cool','2004-8'],['Goodman','2612101606','cool','2026-12'],['Amana','1609123456','','2016-9'],['Janitrol','9901123456','','1999-1'],['Daikin','1511123456','','2015-11'],
      ['Goodman','2013101606','cool',''],['American Standard','19024LY34F','','2019-1'],['American Standard','19024LY34F','wh','2019-1'],
      /* a brand with both kinds keeps its own code for each */
      ['Rheem','0614A12345','wh','2014-6'],['Rheem','W251412345','cool','2014-6']]){const got=await dec(b,s,k);is(got===want,`${b} ${s} as ${k||'unknown'}: ${want||'no year'}`,got)}
    /* ---- what the names say ---- */
    for(const [item,sec,want] of [['A/C','Exterior','cool'],['AC 2','Exterior','cool'],['Exterior A/C Unit','Exterior A/C','cool'],['Unit','Exterior A/C','cool'],['Mini split','Garage','cool'],['Heat pump','Exterior','cool'],['Heating','Basement','heat'],['Furnace','Basement','heat'],['Water heater','Basement','wh'],['Tankless','Basement','wh'],['Unit','Heating & Cooling',''],['Unit','Water Heater & Plumbing','wh'],['Access panel','Attic','']]){
      const got=await T(`(()=>{const it={name:${JSON.stringify(item)}},old=S.insp;S.insp={sections:[{name:${JSON.stringify(sec)},items:[it]}]};const k=plateKindOf(it);S.insp=old;return k})()`);is(got===want,`"${item}" in "${sec}" is ${want||'not known'}`,got)}
    is(await T(`plateDef({name:'A/C'}).on===false&&plateDef({name:'Condensation Line (A/C)'}).on===false&&plateDef({name:'Furnace'}).on===true`),'the reader is not switched on by itself on more items')}
  /* ---- Jacob's A/C, on the screen ---- */
  const make=name=>T(`(async()=>{const t={id:'pyt',name:'Plate year test',sections:[{id:'s1',name:${JSON.stringify(name==='A/C'?'Exterior A/C':'Outside')},items:[{id:'i1',name:${JSON.stringify(name)},pcfg:{on:true,f:{brand:true,serial:true,age:true}},mats:['Goodman','Carrier'],comments:[{t:'{year}',color:'blue',hl:'',uses:0},{t:'{serial}',color:'blue',hl:'',uses:0}]}]}]};
    await DB.put('templates',t);const L=JSON.parse(JSON.stringify(t.sections));S.plT=null;
    await DB.put('inspections',{id:'PYI',templateName:t.name,info:{address:'12 Test St',date:'2027-01-02'},notes:'',createdAt:Date.now(),updatedAt:Date.now(),library:L,sections:L.map(x=>newSection(x))});S.insp=await DB.get('inspections','PYI');S.sec=0;await go('sec');return S.insp.sections[0].items[0].id})()`);
  const buf=process.env.PLATE?fs.readFileSync(process.env.PLATE):Buffer.from(await p.evaluate(()=>{const c=document.createElement('canvas');c.width=1300;c.height=700;const x=c.getContext('2d');x.fillStyle='#ddd';x.fillRect(0,0,1300,700);x.fillStyle='#111';x.font='bold 56px Arial';['GOODMAN MANUFACTURING COMPANY, L.P.','MODEL ASZ140301KD','SERIAL NO. 2002101606','COMPRESSOR  RLA 13.5  LRA 72.5','FACTORY CHARGE OZ. R410A'].forEach((t,i)=>x.fillText(t,50,110+i*120));return c.toDataURL('image/png').split(',')[1]}),'base64');
  for(const name of ['A/C','Equipment']){const iid=await make(name);
    await p.setInputFiles('#plate_'+iid,{name:'plate.png',mimeType:'image/png',buffer:buf});await p.waitForSelector('.plate');
    await p.waitForFunction(()=>/Check each|Could not|did not work/.test(document.querySelector('.plate [data-st]').textContent),null,{timeout:90000});
    const v=await p.evaluate(()=>['brand','serial','y','m'].map(n=>document.querySelector(`.plate [name="${n}"]`).value).join(' '));
    is(v==='Goodman 2002101606 2020 2',`item "${name}": brand, serial, year and month are read`,v);
    const age=await p.locator('.plate [data-age]').innerText();is(/February 2020|Feb\w* 2020/.test(age)&&/about 6 years old/.test(age)&&!/did not match/.test(age),`item "${name}": the age line`,age);
    if(name==='A/C'){await p.locator('.plate [data-age]').evaluate(e=>e.scrollIntoView({block:'center'}));await p.shot('1-goodman')}
    /* typing the serial again works it out again */
    await p.locator('.plate [name="serial"]').fill('1609123456');is(await p.locator('.plate [name="y"]').inputValue()==='2016',`item "${name}": a corrected serial changes the year`);
    await p.locator('.plate [data-x="0"]').click();await p.waitForSelector('.plate',{state:'detached'})}
  await p.context().close()}));
await done();
