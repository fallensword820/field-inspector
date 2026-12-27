// {room} in picked comments when rooms are added, renamed or edited during an inspection (screen and report).
// Run: node build-beta.mjs && node tests/room-names.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8835,SHOTS=process.env.SHOTS||'',bad=[];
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
  await T(`(async()=>{const C=(t,x)=>({t,color:'',hl:'',uses:0,...x}),it=id=>({id,name:'Electric',share:'SH1',comments:[C('The outlets in the {room} appeared functional.',{def:true,sc:'c1'}),C('An outlet in the {room} was loose.',{sc:'c2'}),C('{room} light did not work. {room} fan wobbled.',{sc:'c3'}),C('Floor in the {room} was [tile|wood].',{sc:'c4'})]});
    const t={id:'rt',name:'Room test',sections:['Living Room','Bedroom','Bathroom','Kitchen'].map((n,i)=>({id:'q'+i,name:n,items:[it('i'+i)]}))};await DB.put('templates',t);
    await DB.put('inspections',{id:'RI',templateName:t.name,info:{address:'12 Test St'},notes:'',createdAt:Date.now(),updatedAt:Date.now(),library:JSON.parse(JSON.stringify(t.sections)),sections:t.sections.map(x=>newSection(x))});S.insp=await DB.get('inspections','RI')})()`);
  const at=async n=>{await T(`(async()=>{S.sec=S.insp.sections.findIndex(s=>s.name===${JSON.stringify(n)});await go('sec')})()`);await p.waitForTimeout(250)};
  const picks=n=>T(`(S.insp.sections.find(s=>s.name===${JSON.stringify(n)})||{items:[{picked:[]}]}).items[0].picked.map(p=>p.text)`);
  const eq=async(n,want,t)=>{const g=await picks(n);is(JSON.stringify(g)===JSON.stringify(want),t+(JSON.stringify(g)===JSON.stringify(want)?'':' got '+JSON.stringify(g)))};
  const tap=async w=>{await p.evaluate(k=>{document.querySelector(`[data-a="cmt"][data-c="${k}"]`).click()},await T(`S.insp.sections[S.sec].items[0].comments.findIndex(c=>c.t.includes(${JSON.stringify(w)}))`));await p.waitForTimeout(200);const g=p.locator('.overlay [data-g]');if(await g.count()){await g.first().click();await p.waitForTimeout(200)}};
  const rename=async n=>{await p.locator('[data-a="secmenu"]').click();await p.locator('#secrename').fill(n);await p.locator('.overlay button',{hasText:'Save name'}).click();await p.waitForTimeout(250)};
  await at('Bedroom');await tap('loose');await tap('[tile');
  await p.locator('[data-a="dupsec"]').first().click();await p.waitForTimeout(300);
  await eq('Bedroom 1',['The outlets in the bedroom 1 appeared functional.','An outlet in the bedroom 1 was loose.','Floor in the bedroom 1 was tile.'],'first bedroom becomes Bedroom 1 and keeps the word picked');
  await eq('Bedroom 2',['The outlets in the bedroom 2 appeared functional.'],'the copy starts with its own name');
  await tap('loose');await tap('light');
  await p.locator('[data-a="secmenu"]').click();await p.locator('[data-dup]').click();await p.waitForTimeout(300);await tap('loose');await tap('light');
  await eq('Bedroom 2',['The outlets in the bedroom 2 appeared functional.','An outlet in the bedroom 2 was loose.','Bedroom 2 light did not work. Bedroom 2 fan wobbled.'],'Bedroom 2 says bedroom 2, capital at the start of a sentence');
  await eq('Bedroom 3',['The outlets in the bedroom 3 appeared functional.','An outlet in the bedroom 3 was loose.','Bedroom 3 light did not work. Bedroom 3 fan wobbled.'],'Bedroom 3 says bedroom 3');
  await at('Bedroom 2');await rename('Primary Bedroom');
  await eq('Primary Bedroom',['The outlets in the primary bedroom appeared functional.','An outlet in the primary bedroom was loose.','Primary bedroom light did not work. Primary bedroom fan wobbled.'],'renaming a room changes comments already picked');
  await T(`document.querySelector('#it_'+S.insp.sections[S.sec].items[0].id)?.scrollIntoView()`);await shot('1-renamed');
  await at('Bedroom 1');await rename('Guest Bedroom');await eq('Guest Bedroom',['The outlets in the guest bedroom appeared functional.','An outlet in the guest bedroom was loose.','Floor in the guest bedroom was tile.'],'renaming keeps the word picked');
  await T("go('insp')");await p.waitForTimeout(300);await p.locator('[data-a="addsec"]').first().click();await p.locator('.overlay [data-lib]',{hasText:'Bathroom'}).click();await p.waitForTimeout(300);
  await eq('Bathroom 1',['The outlets in the bathroom 1 appeared functional.'],'Add a room or area: first bathroom');await eq('Bathroom 2',['The outlets in the bathroom 2 appeared functional.'],'Add a room or area: second bathroom');
  /* typed over by hand */
  await at('Kitchen');await tap('loose');await T(`(async()=>{const x=S.insp.sections[S.sec].items[0].picked[1];x.text='An outlet in the kitchen was loose by the sink.';x.ed=true;S.insp.sections[S.sec].items[0].picked.push({id:'typed',text:'Typed: the kitchen was full of boxes.'});await saveInsp();await rerender()})()`);
  await p.locator('[data-a="dupsec"]').first().click();await p.waitForTimeout(300);
  await eq('Kitchen 1',['The outlets in the kitchen 1 appeared functional.','An outlet in the kitchen 1 was loose by the sink.','Typed: the kitchen was full of boxes.'],'a hand edit is kept, a typed comment is left alone');
  /* default comment chosen on the inspection screen */
  await at('Living Room');await p.evaluate(()=>[...document.querySelectorAll('#app .crow')].find(x=>x.textContent.includes('loose')).querySelector('.cstar').click());await p.waitForTimeout(500);
  await eq('Living Room',['The outlets in the living room appeared functional.','An outlet in the living room was loose.'],'a default picked during an inspection prints the room name');
  /* a filled-in room, duplicated all three ways: the new one is blank, the first keeps everything (Jacob 2026-12-22) */
  await T(`(async()=>{const s=S.insp.sections.find(x=>x.name==='Living Room'),it=s.items[0];await DB.put('photos',{id:'ph1',blob:new Blob(['x'],{type:'image/jpeg'}),inspectionId:'RI'});
    Object.assign(it,{rating:'D',notes:'Typed note',photos:['ph1'],mat:['Copper'],msel:{r1:['On']}});it.picked.push({id:'own',text:'Typed only here.'});Object.assign(s,{notes:'Section note',photos:['ph1'],hphoto:'ph1',hpL:'ph1'});s.items.push({...newItem({name:'Extra item',comments:[]}),adhoc:true,notes:'x'});await saveInsp()})()`);
  const orig=await T(`JSON.stringify(S.insp.sections.find(x=>x.name==='Living Room'),(k,v)=>k==='name'?undefined:v)`);
  await at('Living Room');await p.locator('[data-a="dupsec"]').first().click();await p.waitForTimeout(300);await shot('3-blank-copy');
  await p.locator('[data-a="secmenu"]').click();await p.locator('[data-dup]').click();await p.waitForTimeout(300);
  await T("go('insp')");await p.waitForTimeout(300);await p.locator('[data-a="addsec"]').first().click();await p.locator('.overlay [data-lib]',{hasText:'Living Room'}).click();await p.waitForTimeout(300);
  const J2=await T(`JSON.parse(JSON.stringify(S.insp.sections))`);
  for(const n of [2,3,4]){const s=J2.find(x=>x.name==='Living Room '+n),it=s&&s.items[0];
    is(!!s&&!s.notes&&!(s.photos||[]).length&&!s.hphoto&&!s.hpL&&s.items.length===1&&!it.rating&&!it.notes&&!it.photos.length&&!(it.mat||[]).length&&!Object.keys(it.msel||{}).length&&it.picked.every(x=>x.auto),`Living Room ${n} is blank, only the default comments are in it`+(s?'':' (missing)'))}
  const now=(await T(`JSON.stringify(S.insp.sections.find(x=>x.name==='Living Room 1'),(k,v)=>k==='name'?undefined:v)`));
  is(now.replace(/living room 1/g,'living room')===orig,'the first living room keeps everything');
  await T("go('report')");await p.waitForTimeout(2000);const rep=await p.locator('#app').innerText();
  is(['primary bedroom was loose','bedroom 3 was loose','guest bedroom was tile','bathroom 2 appeared','loose by the sink'].every(x=>rep.includes(x)),'the report shows the right names');is(!/\{room\}|\[tile/.test(rep),'no {room} or [ | ] in the report');
  await T(`[...document.querySelectorAll('#app *')].filter(x=>x.children.length===0&&/primary bedroom was loose/.test(x.textContent)).pop()?.scrollIntoView({block:'center'})`);await shot('2-report');
  await ctx.close()}));
await b.close();srv.close();if(bad.length){console.error('\n'+bad.length+' failed:\n'+bad.join('\n'));process.exit(1)}console.log('all ok');
