// Undo and redo in Edit template (THIST): deletes, shared comments, typing, moves, after a save, on the big master.
// Run: node build-beta.mjs && node tests/undo-template.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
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
  const pc=name==='pc',undo=p.locator('.top [data-a="hundo"]'),redo=p.locator('.top [data-a="hredo"]'),bar=p.locator('.undobar button');
  const idle=async()=>{await p.waitForTimeout(120);await p.waitForFunction(()=>!window.__T('THIST.dirty||THIST.busy'));await p.waitForTimeout(120)};
  const now=()=>T('JSON.stringify(S.tpl.sections)'),cm=k=>T(`(()=>{const [a,b]='${k}'.split(':');return S.tpl.sections[a].items[b].comments.map(c=>c.t).join('|')})()`),U=async()=>{await undo.click();await idle()},R=async()=>{await redo.click();await idle()},msg=()=>p.locator('.toast:not(.undobar)').allInnerTexts().then(x=>x.join());
  const box=k=>p.locator(`.tcbox:has([data-tc="${k}"])`),del=async k=>{await box(k).locator('[data-a="tcdel"]').dblclick();await idle();ok(!await p.locator('.overlay').count(),name+': no question after the double tap')};
  const onScreen=s=>p.evaluate(s=>{const e=document.querySelector(s),r=e&&e.getBoundingClientRect();return !!r&&r.height>0&&r.bottom>50&&r.top<innerHeight-50},s);
  const same=()=>p.evaluate(()=>window.__T(`(()=>{let ok=true;for(const x of document.querySelectorAll('#app [data-tc]')){const [a,b,c]=x.dataset.tc.split(':');if(x.value!==S.tpl.sections[a].items[b].comments[c].t)ok=false}for(const x of document.querySelectorAll('#app [data-titem]')){const [a,b]=x.dataset.titem.split(':');if(x.value!==S.tpl.sections[a].items[b].name)ok=false}return ok&&document.querySelectorAll('#app [data-titem]').length===S.tpl.sections.reduce((n,s)=>n+s.items.length,0)})()`));
  await T(`(async()=>{const t={id:'undotest',name:'Undo test',sections:[...Array(6)].map((_,s)=>({id:'s'+s,name:['Exterior','Roof','Kitchen','Bathroom','Garage','Attic'][s],items:[...Array(5)].map((_,i)=>({id:'i'+s+i,name:['Outlets','Lights','Walls','Windows','Doors'][i],comments:[{t:'Loose'},{t:'Damaged'},{t:'Missing'}],...(i===0&&s>1&&s<5?{share:'x1',comments:[{t:'Outlet loose',sc:'c1'},{t:'Outlet dead',sc:'c2'}]}:{})}))}))};
    await DB.put('templates',t);S.view='templates';S.stack=[];await render();S.tpl=await DB.get('templates','undotest');S.openCmt='3:2';return go('tpl')})()`);await p.waitForSelector('#tc_i32_1');await idle();
  ok(await undo.isVisible()&&await undo.isDisabled()&&!(await redo.isVisible()),name+': Undo is gray before anything changes');
  const start=await now();
  /* delete a comment */
  await box('3:2:1').scrollIntoViewIfNeeded();await del('3:2:1');ok(await cm('3:2')==='Loose|Missing',name+': comment deleted');
  ok(await bar.isVisible()&&/Bathroom, Walls: comment removed/.test(await p.locator('.undobar').innerText()),name+': an Undo message shows after a delete');
  if(SHOTS){await p.waitForTimeout(300);await p.screenshot({path:`${SHOTS}/t1-deleted-${name}.png`})}
  await T(`void ask('Test question')`);ok(await p.evaluate(()=>+getComputedStyle(document.querySelector('.undobar')).zIndex<+getComputedStyle(document.querySelector('.overlay')).zIndex),name+': the message stays behind a question box');await p.locator('.overlay .btn').first().click();
  await p.evaluate(()=>document.querySelector('.undobar')&&document.querySelector('.undobar').remove());
  await p.evaluate(()=>scrollTo(0,0));await U();ok(await now()===start&&await same(),name+': Undo puts the comment back in its place');
  ok(await onScreen('#tc_i32_1'),name+': and goes to it');if(SHOTS)await p.screenshot({path:`${SHOTS}/t2-undone-${name}.png`});ok(/Undone: Bathroom, Walls: comment removed/.test(await msg()),name+': says what was undone');
  ok(!(await T('isDirty()')),name+': back to how it was saved, so nothing is unsaved');
  await R();ok(await cm('3:2')==='Loose|Missing'&&await same(),name+': Redo deletes it again');
  /* saved, left, opened again: still undoable */
  await p.click('.savebar button');await p.waitForTimeout(400);await p.click('.top [data-a="back"]');await p.waitForTimeout(700);
  const open=(k='3:2')=>T(`(async()=>{S.tpl=await DB.get('templates','undotest');S.openCmt='${k}';return go('tpl')})()`).then(idle);await open();
  await U();ok(await now()===start&&await T('isDirty()')&&/Tap Save template to keep it/.test(await msg()),name+': a saved delete can be undone after opening the template again');
  await p.click('.savebar button');await p.waitForTimeout(400);ok(await T(`(async()=>(await DB.get('templates','undotest')).sections[3].items[2].comments.length)()`)===3,name+': and saved');
  /* item, with another item's comments open */
  await p.locator('[data-a="tidel"][data-si="3"][data-ii="1"]').dblclick();await p.locator('.overlay .btn.danger').click({timeout:1500}).catch(()=>{});await idle();
  ok(await T(`S.tpl.sections[3].items.length`)===4,name+': item deleted');await U();ok(await now()===start&&await same()&&await onScreen('#ti_i31'),name+': the item is back with its comments');
  ok(await p.locator('#tc_i32_0').count()===1,name+': the comments that were open are still open');
  /* section */
  await p.locator('[data-a="tsdel"][data-si="1"]').dblclick();await idle();ok(await T(`S.tpl.sections.length`)===5,name+': section deleted');
  await bar.click();await idle();ok(await now()===start&&await same()&&await onScreen('.edsec[data-sid="s1"]'),name+': the Undo message brings the whole section back');ok(await redo.isVisible(),name+': and Redo shows');
  /* shared comment: every section */
  await open('2:0');await box('2:0:0').scrollIntoViewIfNeeded();await box('2:0:0').locator('[data-a="tcdel"]').dblclick();const all=p.locator('.overlay .btn');await all.filter({hasText:/all|every|3 /i}).first().click();await idle();
  ok(await cm('2:0')==='Outlet dead'&&await cm('3:0')==='Outlet dead'&&await cm('4:0')==='Outlet dead',name+': shared comment deleted in all sections');ok(/in 3 sections/.test(await undo.getAttribute('aria-label')),name+': the step says 3 sections');
  await U();ok(await now()===start&&await same(),name+': one Undo brings it back in all 3 sections');await T('shFlush()');ok(await now()===start,name+': and it stays');
  await R();ok(await cm('4:0')==='Outlet dead',name+': one Redo too');await U();
  /* typing in a shared comment */
  const ta=p.locator('[data-tc="2:0:1"]');await ta.click();await p.keyboard.press('End');await ta.pressSequentially(' again',{delay:20});await p.waitForTimeout(700);await ta.pressSequentially(' today',{delay:20});await p.waitForTimeout(700);
  ok(await cm('4:0')==='Outlet loose|Outlet dead again today'&&await T('THIST.past.length')>0,name+': typing reaches the other sections');
  await box('2:0:0').locator('[data-a="tcdef"],[data-a="tcstar"]').first().click().catch(()=>{});await idle();const L=await T('JSON.stringify(THIST.past.slice(-2).map(s=>THIST.name(s)))');
  if(/again/.test(await cm('2:0'))){await U();if(/again/.test(await cm('2:0')))await U()}ok(await now()===start&&await same(),name+': typing is undone in one go, apart from the tap after it '+L);
  /* add, move, options, name */
  await open('1:1');await p.locator('[data-a="tcadd"][data-k="1:1"]').first().click();await p.keyboard.type('Bulb out');await idle();await p.locator('[data-a="tiup"][data-si="1"][data-ii="1"]').click();await idle();await p.fill('#ti_i12','Side walls');await idle();await p.locator('[data-a="tsup"][data-si="4"]').click();await idle();
  ok(/Sections moved/.test(await undo.getAttribute('aria-label')),name+': moving a section is a step');let k=0;while(await undo.isEnabled()&&k++<12)await U();ok(await now()===start&&await same(),name+': adding, moving and renaming all undone ('+k+' steps)');
  k=0;while(await redo.isVisible()&&k++<12)await R();ok(await T(`S.tpl.sections[1].items.map(i=>i.name).join()`)==='Lights,Outlets,Side walls,Windows,Doors'&&await same()&&/Bulb out/.test(await cm('1:0')),name+': and all redone');
  /* leave without saving: those steps are gone */
  await p.click('.top [data-a="back"]');await p.click('.overlay [data-x="discard"]');await p.waitForTimeout(700);await open();ok(await now()===start&&await undo.isDisabled(),name+": Don't save forgets the steps");
  if(pc){await del('3:2:0');await p.keyboard.press('Control+z');await idle();ok(await now()===start,'pc: Ctrl+Z');await p.keyboard.press('Control+y');await idle();ok(await cm('3:2')==='Damaged|Missing','pc: Ctrl+Y');await p.keyboard.press('Control+z');await idle()}
  /* the inspection keeps its own steps */
  await T(`(async()=>{S.insp=await DB.get('inspections','demo-insp-2');S.sec=0;S.view='sec';await render();S.insp.sections[0].items[0].notes='zz';await saveInsp()})()`);ok(/notes changed/.test(await undo.getAttribute('aria-label')),name+': the inspection has its own steps');
  /* the biggest built-in template */
  await T(`(async()=>{const m=(await DB.all('templates')).sort((a,b)=>JSON.stringify(b).length-JSON.stringify(a).length)[0],c=JSON.parse(JSON.stringify(m));c.id='bigundo';c.locked=false;await DB.put('templates',c);S.tpl=c;S.openCmt='2:2';S.stack=[{view:'templates',sec:0}];S.view='tpl';await render()})()`);await idle();
  ok(!(await T('THIST.whole')),name+': the master template can be undone piece by piece');const big=await now();
  if(!pc){const c=await ctx.newCDPSession(p);await c.send('Emulation.setCPUThrottlingRate',{rate:4});}
  const note=await T(`(()=>{const a=performance.now();THIST.pieces(S.tpl);return Math.round(performance.now()-a)})()`),ms=await T(`(async()=>{THIST.note();S.tpl.sections[2].items[2].comments.splice(1,1);await tiPatch('2:2');THIST.note();const a=performance.now();await THIST.go(true);return Math.round(performance.now()-a)})()`);
  ok(await now()===big&&ms<(pc?700:2500)&&note<250,name+`: quick on the master (${Math.round(big.length/1024)} KB: look ${note} ms, undo ${ms} ms)`);
  await T(`(async()=>{S.tpl.locked=true;await render()})()`);ok(await undo.isDisabled()||!/Undo template|section|comment/i.test(await undo.getAttribute('aria-label')),name+': no template steps on a locked master');
  await ctx.close()}));
await b.close();srv.close();if(bad.length){console.log('\nFAILED:\n'+bad.join('\n'));process.exit(1)}console.log('\nAll template undo checks passed');
