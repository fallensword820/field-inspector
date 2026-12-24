// Hidden letters: two groups with the same name (Electrical A in the rooms, Electrical B outside) that each stay shared inside their own letter.
// Run: node build-beta.mjs && node tests/hidden-letters.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8837,SHOTS=process.env.SHOTS||'',bad=[];
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.css':'text/css','.wasm':'application/wasm'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)bad.push(t)};
const b=await chromium.launch();
await Promise.all([['phone',{width:412,height:860},true],['pc',{width:1440,height:900},false]].map(async([name,vp,touch])=>{
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:SHOTS?2:1,timezoneId:'America/Indiana/Indianapolis',...(touch?{hasTouch:true,isMobile:true}:{})});
  await ctx.addInitScript(h=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1')},PIN);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>r.abort());
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>bad.push(name+' page error: '+e.message));
  await p.goto(`http://localhost:${PORT}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});
  const T=s=>p.evaluate(s=>window.__T(s),s),shot=async n=>{if(SHOTS){await p.waitForTimeout(400);await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.screenshot({path:`${SHOTS}/${n}-${name}.png`})}},is=(c,t)=>ok(c,name+': '+t);
  for(let k=0;k<120;k++){if(await T(`(async()=>!!document.querySelector('#calbody')&&!!(await DB.get('inspections','demo-insp-2')))()`))break;/* #calbody: the app has drawn its opening screen, and won't draw it over the test's */await p.waitForTimeout(250)}
  await p.waitForSelector('#app .top');await p.waitForTimeout(1500);
  await T(`(async()=>{const C=(t,mg,x)=>({t,color:'',hl:'',uses:0,...(mg?{mg}:{}),...x});
    const el=(p,...c)=>({id:p+'e',name:'Electrical',mats:[],mrows:[{id:p+'o',name:'Outlets',opts:[]},{id:p+'l',name:'Lights',opts:[]}],comments:[C('Outlets worked.',p+'o|*',{def:true}),C('Lights worked.',p+'l|*'),...c.map(t=>C(t,p+'o|*'))]});
    const sec=(id,name,...c)=>({id,name,items:[{id:id+'w',name:'Walls',mats:[],comments:[C('Wall ok.')]},el(id,...c)]});
    S.tpl={id:'hltest',name:'Letter test',sections:[sec('a','Living Room','An outlet was loose.'),sec('b','Kitchen','An outlet was loose.'),sec('c','Bedroom','An outlet was loose.'),sec('d','Garage','The garage outlet had no GFCI.'),sec('e','Exterior','An outside cover was missing.')]};
    await DB.put('templates',JSON.parse(JSON.stringify(S.tpl)));S.openCmt='0:1';return go('tpl')})()`);
  await p.waitForSelector('.shhid');await p.waitForTimeout(300);
  const raw=(s,i=1)=>T(`JSON.parse(JSON.stringify(S.tpl.sections[${s}].items[${i}]))`),x=l=>p.locator('.overlay').getByRole('button',{name:l}),txt=async s=>(await raw(s)).comments.map(c=>c.t).join(' / '),
    letters=()=>T(`S.tpl.sections.map(s=>s.items[1].hid||'-').join('')`),open=async k=>{await T(`(async()=>{S.openCmt='${k}';for(const s of S.tpl.sections)for(const r of s.items[1].mrows)OPEN.add('tcr_'+s.items[1].id+'_'+r.id);await rerender()})()`);await p.waitForTimeout(250)},
    hid=k=>p.locator(`.shhid[data-k="${k}"]`),wait=()=>p.waitForTimeout(300),type=async(id,v)=>{await p.locator(id).fill(v);await p.locator(id).blur();await wait()},at=(s,t)=>T(`S.tpl.sections[${s}].items[1].comments.findIndex(c=>c.t.includes(${JSON.stringify(t)}))`),
    sec=n=>p.locator('.shsec',{hasText:n}),fits=()=>p.evaluate(()=>{const d=document.querySelector('.overlay .dialog');return d.scrollWidth<=d.clientWidth&&document.documentElement.scrollWidth<=innerWidth+1});
  const add=async(s,rid,t)=>{await open(s+':1');await p.locator(`[data-a="tcadd"][data-mg="${rid}|*"]`).click();const it=await raw(s);await type(`#tc_${it.id}_${it.comments.length-1}`,t)};
  /* rooms share theirs, with the letter A */
  await T(`shLink(S.tpl.sections,S.tpl.sections[0],S.tpl.sections[0].items[1],[1,2,3,4].map(k=>({s:S.tpl.sections[k],it:S.tpl.sections[k].items[1]})),[],'match')`);await open('0:1');
  await hid('0:1').click();is(await p.locator('[data-hid]').inputValue()==='A'&&await fits(),'the box suggests A and fits');await shot('1-letter');await x('All 5 sections').click();await wait();
  is(await letters()==='AAAAA','all five got A');is(await p.locator(touch?'.shpl:visible':'.shhl:visible').count()===5&&await p.evaluate(()=>[...document.querySelectorAll('[data-titem$=":1"]')].every(e=>e.scrollWidth<=e.clientWidth)),'the letter shows on each line and the name still fits');
  /* the garage goes its own way as B */
  await open('3:1');await hid('3:1').click();is(await p.locator('[data-hid]').inputValue()==='B','next letter is B');await x('Only Garage').click();await wait();
  is(await letters()==='AAABA'&&!(await raw(3)).share&&/no GFCI/.test(await txt(3)),'only the garage is B, comments kept');
  /* the exterior joins B from the list, with only its comments */
  await open('4:1');await hid('4:1').click();is(await p.locator('[data-g]').count()===1&&/B[^]*Garage/.test(await p.locator('[data-g]').innerText()),'B is offered with its sections');await shot('2-pick-group');await p.locator('[data-g]').click();await p.waitForTimeout(200);
  is(/1 comment here is not in/.test(await p.locator('.overlay').innerText()),'asks about its own comment');await shot('3-ask');await x(/Take it out/).click();await wait();
  is(await letters()==='AAABB'&&(await raw(3)).share&&(await raw(3)).share===(await raw(4)).share&&await txt(4)===await txt(3),'garage and exterior share B: '+await txt(4));
  /* changes stay inside a letter */
  await add(0,'ao','Room outlet hot.');is(/hot/.test(await txt(1))&&/hot/.test(await txt(2))&&!/hot/.test(await txt(3)+await txt(4)),'a change in A reaches A only');
  await add(3,'do','Needs a weather cover.');is(/weather/.test(await txt(4))&&!/weather/.test(await txt(0)+await txt(1)),'a change in B reaches B only');
  await open('3:1');await p.evaluate(()=>document.querySelector('.shbar').scrollIntoView({block:'center'}));await shot('4-both');
  await p.locator('.shbar [data-a="shlink"]').click();is(!(await sec('Kitchen').locator('input').isChecked())&&/Kept apart now by its hidden letter A/.test(await sec('Kitchen').innerText()),'the share box keeps A apart');await x('Cancel').click();
  /* saved and opened again; a used letter can't be given to the whole other group */
  await p.locator('[data-a="tplsave"]').last().click();await wait();await T(`(async()=>{S.tpl=await DB.get('templates','hltest');await rerender()})()`);is(await letters()==='AAABB','the letters are saved');
  await open('0:1');await hid('0:1').click();await p.locator('[data-hid]').fill('b');await x('All 3 sections').click();is(await p.locator('.overlay').count()===1&&await letters()==='AAABB','B is taken');await p.locator('[data-hid]').fill('Rooms');await x('All 3 sections').click();await wait();is((await raw(2)).hid==='Rooms','a word works too');
  is(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'nothing runs off the side');
  /* one row, inside a shared item: Bedroom outlets become their own, then the kitchen joins them */
  await open('2:1');const bo=(await raw(2)).mrows[0].id,ko=(await raw(1)).mrows[0].id;await hid('2:1:'+bo).click();await shot('5-row');await x('Only Bedroom').click();await wait();
  is((await raw(2)).mrows[0].hid!==undefined&&!(await raw(0)).mrows[0].hid,'only the bedroom row has a letter');const L=(await raw(2)).mrows[0].hid;
  await add(2,bo,'Bedroom outlets need AFCI.');is(!/AFCI/.test(await txt(0)+await txt(1)),'its row stays separate');
  await open('1:1');await hid('1:1:'+ko).click();await p.locator('[data-g]',{hasText:'Bedroom'}).click();await p.waitForTimeout(200);if(await x(/Take .* out/).count())await x(/Take .* out/).click();await wait();
  is(/AFCI/.test(await txt(1))&&(await raw(1)).mrows[0].hid===L&&!/AFCI/.test(await txt(0)),'the kitchen row joined it');
  await add(1,ko,'Both outlets loose.');is(/Both/.test(await txt(2))&&!/Both/.test(await txt(0)),'a change goes to the row with the same letter only');
  await add(0,'ao','Living outlet cracked.');is(!/cracked/.test(await txt(1)+await txt(2)),'and not from the others');
  await add(0,'al','Light flickered.');is(/flickered/.test(await txt(1))&&/flickered/.test(await txt(2)),'the Lights row is still shared by all three');
  await open('1:1');await p.evaluate(()=>document.querySelector('.tmrow .shchips').scrollIntoView({block:'center'}));await shot('6-rows');
  /* never printed */
  await T(`(async()=>{const i=await DB.get('inspections','demo-insp-2');i.sections=[newSection(S.tpl.sections[0]),newSection(S.tpl.sections[1])];S.insp=i;S.sec=0;window.__t=await tplPreviewHTML(S.tpl);return go('sec')})()`);await p.waitForTimeout(500);const a=await p.evaluate(()=>document.querySelector('#app main').textContent);
  await T("go('report')");await p.waitForSelector('#app .ritem');await wait();const r=await p.evaluate(()=>document.querySelector('#app main').textContent);
  is(/Electrical/.test(a)&&/Electrical/.test(r)&&![a,r,await T('__t')].some(h=>/Rooms|Electrical\s*[AB]\b|shtag/.test(h)),'the letter is not on the inspection screen, the preview or the report');
  await ctx.close()}));
await b.close();srv.close();
if(bad.length){console.log('\n'+bad.length+' problem(s):\n'+bad.join('\n'));process.exit(1)}console.log('\nHidden letters: all good');
