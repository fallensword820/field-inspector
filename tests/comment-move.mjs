// Edit template: moving or copying a comment asks for the row (Outlets, Lights, Ceiling Fan) and its top or bottom.
// Run: node build-beta.mjs && node tests/comment-move.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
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
  await T(`(async()=>{const C=(t,mg,x)=>({t,color:'',hl:'',uses:0,...(mg?{mg}:{}),...x});
    const el=(p,name)=>({id:p+'el',name,mats:[],mrows:[{id:p+'o',name:'Outlets',opts:[]},{id:p+'l',name:'Lights',opts:[]},{id:p+'f',name:'Ceiling Fan',opts:[]}],
      comments:[C('Outlets appeared functional at the time of inspection.',p+'o|*',{def:true}),C('The ceiling fan was off balance and wobbled during operation.',p+'f|*'),C('An outlet had reversed polarity. Recommend repair by a licensed electrician.',p+'o|*'),
        C('Lights appeared functional at the time of inspection.',p+'l|*',{def:true}),C('Recommend a licensed electrician evaluate the electrical system.'),C('A light did not turn on. The bulb may be burned out.',p+'l|*'),C('An outlet was loose in the wall. Recommend securing it.',p+'o|*')]});
    S.tpl={id:'mvtest',name:'Move test',sections:[{id:'s1',name:'Living Room',items:[el('a','Electric'),{id:'pl',name:'Walls',mats:[],comments:[C('Wall one.'),C('Wall two.')]}]},
      {id:'s2',name:'Kitchen',items:[el('b','Electric'),{id:'rf',name:'Covering',matName:'Type',mats:['Metal','Shingle'],comments:[C('Metal comment.','m|Metal'),C('Any type comment.','m|*')]}]}]};
    S.openCmt='0:0';for(const r of ['ao','al','af'])OPEN.add('tcr_ael_'+r);return go('tpl')})()`);
  await p.waitForSelector('.tcbox');await p.waitForTimeout(300);
  const row=(s,i,mg)=>T(`(()=>{const it=S.tpl.sections[${s}].items[${i}];return it.comments.map(cm).filter(c=>(c.mg||'')===${JSON.stringify(mg)}).map(c=>c.t.slice(0,18)).join(' / ')})()`);
  const find=t=>T(`S.tpl.sections[0].items[0].comments.findIndex(c=>cm(c).t.startsWith(${JSON.stringify(t)}))`);
  const findIn=(t,mg)=>T(`S.tpl.sections[0].items[0].comments.findIndex(c=>cm(c).mg===${JSON.stringify(mg)}&&cm(c).t.startsWith(${JSON.stringify(t)}))`);
  const open=async t=>{const k=await find(t);await p.locator(`[data-a="mv"][data-mvk="tcup"][data-dir="to"][data-k="0:0:${k}"]`).click();await p.waitForSelector('.mvdlg')};
  const spot=l=>p.getByRole('button',{name:l,exact:true}),gone=()=>p.waitForSelector('.mvdlg',{state:'detached'});
  /* another section, top of a row */
  await open('The ceiling fan');await p.locator('.mvgrp[data-s="1"]>summary').click();await p.click('[data-dest="1:0"]');
  ok(await p.locator('.mvspot').count()===4,name+': one box each for Outlets, Lights, Ceiling Fan and General');
  ok((await p.locator('.mvspoth b').allInnerTexts()).join()==='Outlets,Lights,Ceiling Fan,General comments',name+': boxes are in the item\'s row order');
  ok(await p.evaluate(()=>{const d=document.querySelector('.mvdlg');return d.scrollWidth<=d.clientWidth&&[...d.querySelectorAll('.mvspot .btn')].filter(b=>b.offsetParent).every(b=>b.offsetHeight>=44)}),name+': fits, and buttons are big enough');
  await shot('1-pick-row');
  await p.locator('.mvspot').first().locator('summary').click();await shot('2-between');
  await spot('Top of Ceiling Fan').click();await gone();
  ok(await row(1,0,'bf|*')==='The ceiling fan wa / The ceiling fan wa'&&await row(0,0,'af|*')==='',name+': moved to Kitchen, under Ceiling Fan');
  ok(/Kitchen › Electric › Ceiling Fan/.test(await p.locator('.toast').last().innerText()),name+': the message names the row');
  /* same item, other row; the row there already has a default */
  await open('Outlets appeared');await p.click('[data-dest="0:0"]');await spot('Bottom of Lights').click();await gone();
  ok(await row(0,0,'al|*')==='Lights appeared fu / A light did not tu / Outlets appeared f',name+': bottom of Lights');
  ok(await T(`S.tpl.sections[0].items[0].comments.filter(c=>c.def&&c.mg==='al|*').length`)===1,name+': a row keeps one default comment');
  /* empty row, then top, copy, between, general */
  await open('An outlet was');await p.click('[data-dest="0:0"]');await spot('Put here: Ceiling Fan').click();await gone();ok(await row(0,0,'af|*')==='An outlet was loos',name+': into an empty row');
  await open('An outlet was');await p.click('[data-dest="0:0"]');await spot('Top of Lights').click();await gone();ok((await row(0,0,'al|*')).startsWith('An outlet was loos / Lights'),name+': top of Lights');
  await open('A light did');await p.check('[data-copy]');await p.click('[data-dest="0:0"]');await spot('Bottom of Outlets').click();await gone();
  ok(await row(0,0,'ao|*')==='An outlet had reve / A light did not tu'&&(await row(0,0,'al|*')).includes('A light did'),name+': copy leaves the original');
  await open('Recommend a');await p.click('[data-dest="0:0"]');await p.locator('.mvspot').nth(1).locator('summary').click();await p.locator('.mvspot').nth(1).locator('.mvafter').first().click();await gone();
  ok((await row(0,0,'al|*')).startsWith('An outlet was loos / Recommend a licens / Lights'),name+': between two comments of a row');
  await open('Recommend a');await p.click('[data-dest="0:0"]');await spot('Put here: General comments').click();await gone();ok(await row(0,0,'')==='Recommend a licens',name+': back to General');
  /* rows with choices, and an item with no rows */
  await open('An outlet had');await p.locator('.mvgrp[data-s="1"]>summary').click();await p.click('[data-dest="1:1"]');await p.locator('.mvspot summary').first().click();await spot('Top of Metal').click();await gone();
  ok(await row(1,1,'m|Metal')==='An outlet had reve / Metal comment.',name+': under one choice of a row');
  await open('An outlet was');await p.click('[data-dest="0:1"]');ok(await p.locator('.mvspot').count()===0,name+': an item without rows keeps the plain list');await p.click('[data-to="0"]');await gone();
  ok(await row(0,1,'')==='An outlet was loos / Wall one. / Wall two.',name+': top of an item without rows');
  /* arrows stay inside the row, and never pass its default comment, which always shows first (Jacob 2026-12-22) */
  let before=await row(0,0,'al|*');const L=before.split(' / ');ok(L.length===3&&L[0].startsWith('Lights app'),name+': Lights has its default and two more');
  const up1=async t=>{await p.locator(`[data-a="tcup"][data-k="0:0:${await findIn(t,'al|*')}"]`).click();await p.waitForTimeout(200)};
  await up1(L[1]);ok(await row(0,0,'al|*')===before,name+': up arrow does not pass the default');
  await up1(L[2]);ok(await row(0,0,'al|*')===[L[0],L[2],L[1]].join(' / '),name+': up arrow moves within the row');const up=await row(0,0,'al|*');
  await p.locator(`[data-a="mv"][data-mvk="tcup"][data-dir="1"][data-k="0:0:${await findIn(L[2],'al|*')}"]`).click();await p.waitForTimeout(200);ok(up!==before&&await row(0,0,'al|*')===before,name+': down arrow moves within the row');
  await ctx.close()}));
await b.close();srv.close();if(bad.length){console.log('\nFAILED:\n'+bad.join('\n'));process.exit(1)}console.log('\nAll comment move checks passed');
