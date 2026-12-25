// "Most used first": a comment keeps its place when it is checked; the order changes the next time the inspection opens.
// Run: node build-beta.mjs && node tests/comment-stays.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8826,SHOTS=process.env.SHOTS||'',bad=[];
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
  const T=s=>p.evaluate(s=>window.__T(s),s),shot=async n=>{if(SHOTS){await p.evaluate(()=>{const d=document.querySelector('#app details.cg');if(d){d.scrollIntoView();scrollBy(0,-130)}});await p.waitForTimeout(400);await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.screenshot({path:`${SHOTS}/${n}-${name}.png`})}};
  for(let k=0;k<120;k++){if(await T(`(async()=>!!document.querySelector('#calbody')&&!!(await DB.get('inspections','demo-insp-2')))()`))break;/* #calbody: the app has drawn its opening screen, and won't draw it over the test's */await p.waitForTimeout(250)}
  /* let the start-up screen finish drawing first, or it can replace the editor */
  await p.waitForSelector('#app .top');await p.waitForTimeout(1500);
  /* one item with plain comments, one with its own comment button per row */
  await T(`(async()=>{const C=(t,mg,uses,x)=>({t,color:'',hl:'',uses,...(mg?{mg}:{}),...x});const i=await DB.get('inspections','demo-insp-2');
    const its=[{id:'wl',name:'Walls',mats:[],comments:[C('Crack in the wall.','',7),C('Stain on the wall.','',4),C('Hole in the wall.','',4),C('Loose trim.','',1),C('Peeling paint.','',0),C('Walls appeared serviceable.','',0,{def:true})]},
      {id:'st',name:'Steps',matName:'Material',mats:['Concrete','Brick'],mrows:[{id:'rl',name:'Railing',opts:[]}],comments:[C('Steps were uneven.','m|*',5),C('Steps were cracked.','m|*',5),C('Steps were loose.','m|*',0),C('Railing was loose.','rl|*',2),C('Railing was missing.','rl|*',2)]}];
    i.sections=[{id:'zz',name:'Porch',base:'Porch',items:its.map(newItem)},{id:'yy',name:'Attic',base:'Attic',items:[]}];await DB.put('inspections',i);localSet('cmtorder','used');S.stack=[];S.view='home';await render();S.insp=await DB.get('inspections',i.id);await go('insp')})()`);
  const open=async()=>{await T(`(()=>{for(const x of S.insp.sections[0].items){OPEN.add(x.id);OPEN.add(x.id+'~m');OPEN.add(x.id+'~rl')}return go('sec',{sec:0})})()`);await p.waitForSelector('#app .chip[data-a="cmt"]');await p.waitForTimeout(300)};
  const chips=()=>p.evaluate(()=>[...document.querySelectorAll('#app .chip[data-a="cmt"]')].map(x=>x.textContent.replace(/^\d+×/,'').replace('★','').trim()));
  const same=(a,b,t)=>{const y=JSON.stringify(a)===JSON.stringify(b);ok(y,name+': '+t+(y?'':' got '+JSON.stringify(a)))};
  const tap=async t=>{await p.locator('#app .chip[data-a="cmt"]',{hasText:t}).click();await p.waitForTimeout(350)};
  const count=t=>T(`S.insp.sections[0].items.flatMap(x=>x.comments).find(c=>c.t==='${t}').uses`);
  await open();const first=['Walls appeared serviceable.','Crack in the wall.','Stain on the wall.','Hole in the wall.','Loose trim.','Peeling paint.','Steps were uneven.','Steps were cracked.','Steps were loose.','Railing was loose.','Railing was missing.'];
  same(await chips(),first,'most used first, default on top');await shot('1-before');
  await p.locator('#app .chip',{hasText:'Hole in the wall.'}).scrollIntoViewIfNeeded();await p.evaluate(()=>{const e=[...document.querySelectorAll('#app .chip')].find(x=>x.textContent.includes('Hole in the wall.')).getBoundingClientRect();if(e.bottom>innerHeight-100)scrollBy(0,200)/* clear of the bottom buttons, or the click itself scrolls the page */});const y0=await p.locator('#app .chip',{hasText:'Hole in the wall.'}).boundingBox();
  await tap('Hole in the wall.');same(await chips(),first,'checking a comment leaves it in place');
  ok(await p.locator('#app .chip.on',{hasText:'Hole in the wall.'}).count()===1&&await count('Hole in the wall.')===5,name+': it is checked and counted');
  const y1=await p.locator('#app .chip',{hasText:'Hole in the wall.'}).boundingBox();ok(Math.abs(y0.y-y1.y)<2,name+': it stays at the same spot on the screen');await shot('2-checked');
  await tap('Steps were cracked.');await tap('Railing was missing.');same(await chips(),first,'also in rows with their own button');
  for(let k=0;k<4;k++)await tap('Peeling paint.');same(await chips(),first,'checking and unchecking several times too');
  await T(`go('info')`);await p.waitForTimeout(300);await T('back()');await p.waitForTimeout(500);same(await chips(),first,'and after visiting another page of the inspection');
  await T(`(async()=>{await saveInsp();S.insp=JSON.parse(JSON.stringify(S.insp));await rerender()})()`);same(await chips(),first,'and after sync reloads the inspection');
  /* a typed comment saved to the list goes last, the rest stay */
  await p.locator('#app [data-a="addcmt"]').first().click();await p.fill('#newcmt','A new wall comment.');await p.check('#savelib');await p.locator('.dialog .btn.primary').click();await p.waitForTimeout(500);
  same((await chips()).filter(x=>x!=='A new wall comment.'),first,'a new comment does not move the others');ok((await chips()).indexOf('A new wall comment.')===6,name+': the new one goes last in its list');
  await tap('A new wall comment.');
  /* close and open it again from the list */
  await T(`(async()=>{await saveInsp();S.stack=[];S.view='home';await render();S.insp=await DB.get('inspections','demo-insp-2');await go('insp')})()`);await open();
  const L=await chips();same(L.slice(0,4),['Walls appeared serviceable.','Crack in the wall.','Hole in the wall.','Stain on the wall.'],'next time it opens, the new counts decide');
  ok(L.indexOf('Steps were cracked.')<L.indexOf('Steps were uneven.')&&L.indexOf('Railing was missing.')<L.indexOf('Railing was loose.'),name+': in the rows too');await shot('3-reopened');
  await T(`(localSet('cmtorder','mine'),rerender())`);await p.waitForTimeout(300);same((await chips()).slice(0,4),['Walls appeared serviceable.','Crack in the wall.','Stain on the wall.','Hole in the wall.'],'My order still follows the template');
  await ctx.close()}));
await b.close();srv.close();console.log(bad.length?`${bad.length} problem(s):\n`+bad.join('\n'):'All good');process.exit(bad.length?1:0);
