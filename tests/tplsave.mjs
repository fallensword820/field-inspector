// Edit template: Save template stays in the editor at the same spot; leaving with unsaved changes still asks and then leaves.
// Run: node build-beta.mjs && node tests/tplsave.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8811,SHOTS=process.env.SHOTS||'',bad=[];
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
  const T=s=>p.evaluate(s=>window.__T(s),s),shot=async n=>{if(SHOTS){await p.waitForTimeout(400);await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.screenshot({path:`${SHOTS}/${n}-${name}.png`})}};
  for(let k=0;k<120;k++){if(await T(`(async()=>!!document.querySelector('#calbody')&&!!(await DB.get('inspections','demo-insp-2')))()`))break;/* #calbody: the app has drawn its opening screen, and won't draw it over the test's */await p.waitForTimeout(250)}
  /* let the start-up screen finish drawing first, or it can replace the editor */
  await p.waitForSelector('#app .top');await p.waitForTimeout(1500);
  const pc=name==='pc',saved=()=>T(`(async()=>JSON.stringify((await DB.get('templates','savetest')).sections.map(s=>s.items.map(i=>[i.name,i.comments.map(c=>c.t)]))))()`).then(JSON.parse),view=()=>T('S.view'),dirty=()=>T('isDirty()'),y=()=>p.evaluate(()=>scrollY),toast=()=>p.locator('.toast').allInnerTexts().then(x=>x.join());
  await T(`(async()=>{const t={id:'savetest',name:'Save test',sections:[...Array(6)].map((_,s)=>({id:'s'+s,name:['Exterior','Roof','Kitchen','Bathroom','Garage','Attic'][s],items:[...Array(5)].map((_,i)=>({id:'i'+s+i,name:['Outlets','Lights','Walls','Windows','Doors'][i],comments:[{t:'Loose'},{t:'Damaged'},{t:'Missing'}]}))}))};
    await DB.put('templates',t);S.view='templates';S.stack=[];await render();S.tpl=await DB.get('templates','savetest');S.openCmt='3:2';return go('tpl')})()`);await p.waitForSelector('#tc_i32_1');
  await p.locator('#tc_i32_1').scrollIntoViewIfNeeded();await p.evaluate(()=>scrollBy(0,150));
  await p.fill('#tc_i32_1','The wall was damaged ');await p.waitForTimeout(900);ok(await dirty(),name+': typing counts as unsaved');
  await p.evaluate(()=>document.querySelector('#tc_i32_1').dataset.keep='1');const y0=await y();ok(y0>500,name+': scrolled down ('+y0+')');
  await p.click('.savebar button');await p.waitForSelector('.toast');ok(/Template saved/.test(await toast()),name+': says Template saved');
  if(SHOTS)await p.screenshot({path:`${SHOTS}/1-saved-${name}.png`});await p.waitForTimeout(500);
  ok(await view()==='tpl'&&Math.abs(await y()-y0)<2&&await p.locator('#tc_i32_1[data-keep]').count()===1,name+': stays in the editor, same spot, comments still open');
  ok((await saved())[3][2][1][1]==='The wall was damaged',name+': the change is stored');ok(!(await dirty()),name+': nothing counts as unsaved after saving');
  /* a second save, with a blank comment and an item without a name */
  await p.locator('[data-a="tcadd"][data-k="3:2"]').click();await p.waitForTimeout(200);await p.fill('#tc_i32_0','Second change');await p.fill('#ti_i33','');await p.click('.savebar button');await p.waitForTimeout(400);
  const r2=await saved();ok(r2[3].length===4&&r2[3][2][1].join('|')==='Second change|The wall was damaged|Missing',name+': second save is stored, blanks left out '+JSON.stringify(r2[3]));
  ok(/1 item has no name/.test(await toast()),name+': says an item without a name was left out');ok(await p.locator('#tc_i32_3').count()===1,name+': the blank comment stays on screen to fill in');
  await p.fill('#ti_i33','Windows');await p.click('.savebar button');await p.waitForTimeout(400);ok((await saved())[3][3][0]==='Windows'&&(await saved())[3][3][1].length===3,name+': naming it and saving again keeps it');
  /* saved: Back leaves without asking. Not saved: it asks, and Save leaves */
  await p.fill('#tc_i32_0','Third change');await p.click('.top [data-a="back"]');await p.click('.overlay [data-x=""]');await p.waitForTimeout(200);ok(await view()==='tpl',name+': Stay here stays');
  await p.click('.top [data-a="back"]');await p.click('.overlay [data-x="save"]');await p.waitForTimeout(700);ok(await view()==='templates'&&(await saved())[3][2][1][0]==='Third change',name+': Back, then Save, saves and leaves');
  const open=()=>T(`(async()=>{S.tpl=await DB.get('templates','savetest');S.openCmt='3:2';return go('tpl')})()`).then(()=>p.waitForSelector('#tc_i32_0'));
  await open();await p.fill('#tc_i32_0','Fourth');await p.goBack();await p.click('.overlay [data-x="save"]');await p.waitForTimeout(700);ok(await view()==='templates'&&(await saved())[3][2][1][0]==='Fourth',name+": the phone's own Back button does the same");
  await open();await p.fill('#tc_i32_0','Fifth');await p.click('.savebar button');await p.waitForTimeout(400);await p.click('.top [data-a="back"]');await p.waitForTimeout(700);ok(await view()==='templates'&&await p.locator('.overlay').count()===0,name+': after saving, Back leaves without asking');
  if(pc){await open();await p.fill('#tc_i32_0','Sixth');await p.keyboard.press('Control+s');await p.waitForTimeout(400);ok(await view()==='tpl'&&(await saved())[3][2][1][0]==='Sixth','pc: Ctrl+S saves and stays');
    ok(await p.evaluate(()=>document.activeElement.id)==='tc_i32_0','pc: the cursor stays in the comment after Ctrl+S')}
  await T(`(async()=>{S.tpl=await DB.get('templates','savetest');S.tpl.locked=true;S.stack=[];return go('tpl')})()`);ok(/Locked and saved/.test(await p.locator('.savebar button').innerText())&&await p.locator('[data-a="tplsave"]').count()===0,name+': a locked master has no Save button');
  await ctx.close()}));
await b.close();srv.close();if(bad.length){console.log('\nFAILED:\n'+bad.join('\n'));process.exit(1)}console.log('\nAll Save template checks passed');
