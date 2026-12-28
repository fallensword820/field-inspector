// {item} and {row} in comments, and one comment list for two items of a section (Front Porch, Back Porch).
// Run: node build-beta.mjs && node tests/item-names.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8871,SHOTS=process.env.SHOTS||'',bad=[];
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.css':'text/css','.wasm':'application/wasm'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)bad.push(t)};
const b=await chromium.launch();
await Promise.all([['phone',{width:412,height:860},true],['tablet',{width:1024,height:720},true],['pc',{width:1440,height:900},false]].map(async([name,vp,touch])=>{
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:SHOTS?2:1,timezoneId:'America/Indiana/Indianapolis',...(touch?{hasTouch:true,isMobile:true}:{})});
  await ctx.addInitScript(h=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1')},PIN);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>r.abort());
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>bad.push(name+' page error: '+e.message));
  await p.goto(`http://localhost:${PORT}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});
  const T=s=>p.evaluate(s=>window.__T(s),s),shot=async n=>{if(SHOTS){await p.waitForTimeout(400);await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.screenshot({path:`${SHOTS}/${n}-${name}.png`})}},is=(c,t)=>ok(c,name+': '+t);
  for(let k=0;k<120;k++){if(await T(`(async()=>!!document.querySelector('#calbody')&&!!(await DB.get('inspections','demo-insp-2')))()`))break;/* #calbody: the app has drawn its opening screen, and won't draw it over the test's */await p.waitForTimeout(250)}
  await p.waitForSelector('#app .top');await p.waitForTimeout(1500);
  const J=JSON.stringify,eq=(g,w,t)=>is(J(g)===J(w),t+(J(g)===J(w)?'':' got '+J(g))),W=n=>p.waitForTimeout(n||250);
  /* ---- Edit template: insert the names, link Back Porch with Front Porch ---- */
  await T(`(async()=>{const C=(t,x)=>({t,color:'',hl:'',uses:0,...x});const t={id:'pt',name:'Porch test',sections:[{id:'g',name:'Grounds',items:[
     {id:'dw',name:'Driveway',comments:[C('The driveway was cracked.')]},
     {id:'fp',name:'Front Porch',mats:['Concrete','Wood'],comments:[C('The front porch was damaged and needs repaired.',{color:'red'}),C('The brick on the front porch was loose.'),C('No defects were seen on the .',{def:true}),C('Snow covered')]},
     {id:'bp',name:'Back Porch',mats:['Wood'],comments:[C('The back porch was damaged and needs repaired.'),C('Hot tub on the back porch.')]}]},
    {id:'k',name:'Kitchen',items:[{id:'ap',name:'Appliances',matName:'Stove/Oven',mats:['Gas'],mrows:[{id:'rf',name:'Exhaust Fan',opts:['Vented']},{id:'rg',name:'GFCI outlet',opts:['Yes']}],
      comments:[C('The {row} did not work.',{mg:'m|*'}),C('The {row} did not work.',{mg:'rf|*'}),C('{row} missing. The {row} in the {room} was [loose|damaged].',{mg:'rg|*'}),C('The {row} looked fine.',{def:true,mg:'rf|*'}),C('The {row} were old.')]}]}]};
    await DB.put('templates',t);S.tpl=t;S.openCmt='0:1';return go('tpl')})()`);await p.waitForSelector('#tc_fp_2');
  const box=id=>p.locator('.tcbox',{has:p.locator('#'+id)});
  await p.locator('#tc_fp_2').evaluate(e=>{e.focus();const n=e.value.length-1;e.setSelectionRange(n,n)});await box('tc_fp_2').locator('.tcinsb').click();
  is(/Item name\s*\(Front Porch\)/.test(await p.locator('.tcins').innerText())&&await p.locator('.tcins [data-v="row"]').count()===0,'Insert shows the item name; no row button for a comment that is under no row');
  is(await p.evaluate(()=>[...document.querySelectorAll('.tcinso')].every(x=>{const r=x.getBoundingClientRect();return r.height>=44&&r.right<=innerWidth})),'Insert buttons fit');
  await p.evaluate(()=>scrollBy(0,document.querySelector('.tcins').getBoundingClientRect().top-330));await shot('1-insert');
  await p.locator('.tcins [data-v="item"]').click();eq(await T('S.tpl.sections[0].items[1].comments[2].t'),'No defects were seen on the {item}.','{item} goes in at the cursor');
  await p.locator('.shbar [data-a="shlink"]').click();await W();const dl=p.locator('.shdlg');
  is(await dl.locator('[data-liti]').isHidden(),'no {item} list until an item of this section is ticked');
  await dl.locator('.shsec',{hasText:'Back Porch'}).locator('input').check();
  is(/keeps its name/.test(await dl.innerText())&&await dl.locator('[data-fi]').count()===2&&/Share \(2 items\)/.test(await dl.innerText()),'Back Porch can be ticked, and "front porch" is offered as {item}');
  is(await dl.evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight+1&&e.scrollWidth<=e.clientWidth}),'the box fits the screen');await shot('2-share');
  await dl.locator('[data-ok]').click();await W(400);
  const cm=ii=>T(`S.tpl.sections[0].items[${ii}].comments.map(c=>c.t)`);
  eq(await T('S.tpl.sections[0].items.map(x=>x.name)'),['Driveway','Front Porch','Back Porch'],'both keep their own name');
  eq(await cm(1),['The {item} was damaged and needs repaired.','The brick on the {item} was loose.','No defects were seen on the {item}.','Snow covered'],'Front Porch comments use {item}');
  eq((await cm(2)).sort(),['Hot tub on the back porch.','No defects were seen on the {item}.','Snow covered','The brick on the {item} was loose.','The {item} was damaged and needs repaired.'].sort(),'Back Porch gets them once and keeps its own');
  await p.evaluate(()=>document.querySelector('.shbar').scrollIntoView({block:'start'}));await p.evaluate(()=>scrollBy(0,-150));is(/Shared with 1 other item\s*Back Porch/.test(await p.locator('.shbar').innerText()),'the bar names Back Porch');await shot('3-linked');
  await p.locator('#tc_fp_0').fill('The {item} was badly damaged.');await p.locator('#tc_fp_0').blur();await W();is((await cm(2)).includes('The {item} was badly damaged.'),'a change in Front Porch reaches Back Porch');
  await p.locator('#tc_fp_3').fill('The front porch was snow covered.');await p.locator('#tc_fp_3').blur();await W();await box('tc_fp_3').locator('[data-a="shroom"]').click();await W();is((await cm(1))[3]==='The {item} was snow covered.'&&(await cm(2)).includes('The {item} was snow covered.'),'typing the name offers {item}');
  await p.locator('#ti_fp').fill('Entry Porch');await p.locator('#ti_fp').blur();await W();eq(await T('S.tpl.sections[0].items[2].name'),'Back Porch','renaming one does not rename the other');await p.locator('#ti_fp').fill('Front Porch');await p.locator('#ti_fp').blur();await W();
  await T(`(async()=>{S.openCmt='1:0';OPEN.add('tcr_ap_rf');return rerender()})()`);await p.waitForSelector('#tc_ap_1',{state:'attached'});await p.locator('#tc_ap_1').scrollIntoViewIfNeeded();await box('tc_ap_1').locator('.tcinsb').click();is(/Row name\s*\(Exhaust Fan\)/.test(await p.locator('.tcins').innerText()),'a comment under a row offers the row name');
  /* ---- an inspection ---- */
  await T(`(async()=>{const t=S.tpl;await DB.put('templates',t);await DB.put('inspections',{id:'PI',templateName:t.name,info:{address:'12 Test St'},notes:'',createdAt:Date.now(),updatedAt:Date.now(),library:JSON.parse(JSON.stringify(t.sections)),sections:t.sections.map(x=>newSection(x))});S.insp=await DB.get('inspections','PI');S.sec=0;OPEN.clear();return go('sec')})()`);await W(400);
  const at=async(n,k)=>{await T(`(async()=>{S.sec=${n};OPEN.clear();for(const i of S.insp.sections[${n}].items){OPEN.add(i.id);for(const r of ['m','rf','rg','gen',''])OPEN.add(i.id+'|'+r)}await go('sec')})()`);await W()};
  const I=(s,n)=>`S.insp.sections[${s}].items.find(x=>x.name===${J(n)})`,pk=(s,n)=>T(`${I(s,n)}.picked.map(x=>x.text)`),tap=async(s,n,words,mg='')=>{const [id,ci]=await T(`[${I(s,n)}.id,${I(s,n)}.comments.findIndex(c=>c.t.includes(${J(words)})&&(c.mg||'')===${J(mg)})]`);await p.evaluate(([i,c])=>document.querySelector(`[data-a="cmt"][data-item="${i}"][data-c="${c}"]`).click(),[id,ci]);await W();const g=p.locator('.overlay [data-g]');if(await g.count()){await g.first().click();await W()}};
  eq([await pk(0,'Front Porch'),await pk(0,'Back Porch')],[['No defects were seen on the front porch.'],[]],'★ default prints the item name');
  await at(0);const chips=await p.evaluate(()=>[...document.querySelectorAll('[data-a="cmt"]')].map(x=>x.textContent));is(chips.includes('The front porch was badly damaged.')&&chips.includes('The back porch was badly damaged.'),'the buttons show the real names');
  await tap(0,'Front Porch','badly');await tap(0,'Back Porch','badly');await tap(0,'Back Porch','brick');
  eq([await pk(0,'Front Porch'),await pk(0,'Back Porch')],[['The front porch was badly damaged.'],['The back porch was badly damaged.','The brick on the back porch was loose.']],'the same comment says front or back porch');
  await p.evaluate(()=>[...document.querySelectorAll('[data-a="cmt"]')].find(x=>/The front porch was badly/.test(x.textContent)).scrollIntoView({block:'center'}));await shot('4-inspection');
  await at(1);await tap(1,'Appliances','did not','m|*');await tap(1,'Appliances','did not','rf|*');await tap(1,'Appliances','missing','rg|*');await tap(1,'Appliances','were old');
  eq((await pk(1,'Appliances')).sort(),['The stove/oven did not work.','The exhaust fan did not work.','GFCI outlet missing. The GFCI outlet in the kitchen was loose.','The appliances were old.'].sort(),'{row} says the row, the item under no row; GFCI stays in capitals');
  /* renamed or copied: hand edits and picked words stay */
  await T(`(async()=>{const it=${I(1,'Appliances')};const x=it.picked.find(p=>/exhaust fan did/.test(p.text));x.text='The exhaust fan did not work at all.';x.ed=1;rowRename(it,'rf','Range Hood');rowRename(it,'rg','GFCI plug');rowDup(it,'rf');await saveInsp()})()`);
  eq((await pk(1,'Appliances')).sort(),['The stove/oven did not work.','The range hood did not work at all.','GFCI plug missing. The GFCI plug in the kitchen was loose.','The appliances were old.','The range hood 2 looked fine.'].sort(),'renaming or duplicating a row');
  await at(0);await p.locator(`[data-a="dupitem"][data-item="${await T(I(0,'Front Porch')+'.id')}"]`).first().evaluate(e=>e.click());await W(400);
  eq([await pk(0,'Front Porch 1'),await pk(0,'Front Porch 2')],[['The front porch 1 was badly damaged.'],['No defects were seen on the front porch 2.']],'+ Another gives each its own name');
  /* section name inside an item name */
  eq(await T(`(()=>{const s={id:'x',name:'Porch',items:[{id:'y',name:'Front porch',comments:[],picked:[{id:'z',src:'The {item} of the {room} was [a|b].',text:'The front porch of the porch was a.'}]}]};renameSec(s,'Porch 1');return s.items[0].picked[0].text})()`),'The front porch of the porch 1 was a.','renaming a section leaves the item name alone');
  /* saved back to the template */
  await T(`(async()=>{const it=${I(0,'Back Porch')},x=it.picked[0];x.text='The back porch was damaged by water.';x.ed=1;await tplSaveCmt(it,x,x.text,pkOrig(it,x),'upd')})()`);
  const back=await T(`(async()=>{const t=await DB.get('templates','pt');return t.sections[0].items.slice(1).map(i=>i.comments.filter(c=>/water/.test(c.t)).map(c=>c.t))})()`);eq(back,[['The {item} was damaged by water.'],['The {item} was damaged by water.']],'Save to template keeps {item}, for both porches');
  eq((await pk(0,'Back Porch'))[0],'The back porch was damaged by water.','the report keeps the real name');
  await ctx.close()}));
await b.close();srv.close();if(bad.length){console.log('\nFAILED:\n'+bad.join('\n'));process.exit(1)}console.log('\nall ok');
