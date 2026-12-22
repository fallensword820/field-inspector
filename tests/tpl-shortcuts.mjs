// Shortcut legend in Edit template: opens from the top bar, from a comment list and with ?, and what it says is what the app does.
// Run: node build-beta.mjs && node tests/tpl-shortcuts.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8805,SHOTS=process.env.SHOTS||'',bad=[];
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.css':'text/css','.wasm':'application/wasm'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)bad.push(t)};
const b=await chromium.launch();
await Promise.all([['phone',{width:412,height:860},true],['pc',{width:1440,height:900},false]].map(async([name,vp,touch])=>{
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:SHOTS?2:1,timezoneId:'America/Indiana/Indianapolis',...(touch?{hasTouch:true,isMobile:true}:{})});
  await ctx.addInitScript(h=>localStorage.setItem('fib_pinok',h),PIN);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>r.abort());
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>bad.push(name+' page error: '+e.message));
  await p.goto(`http://localhost:${PORT}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});
  const T=s=>p.evaluate(s=>window.__T(s),s),shot=async n=>{if(SHOTS){await p.waitForTimeout(400);await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.screenshot({path:`${SHOTS}/${n}-${name}.png`})}};
  for(let k=0;k<120;k++){if(await T(`(async()=>!!(await DB.get('inspections','demo-insp-2')))()`))break;await p.waitForTimeout(250)}
  /* let the start-up screen finish drawing first, or it can replace the editor */
  await p.waitForSelector('#app .top');await p.waitForTimeout(1500);
  await T(`(async()=>{const t={id:'keytest',name:'Shortcut test',sections:[{id:'s1',name:'Kitchen',links:[{t:'Ch. 3',u:'https://example.com'}],items:[{id:'i1',name:'Outlets',comments:[{t:'The outlet in the {room} was [loose|damaged|missing]'},{t:'The outlets were:'},{t:'cracked'},{t:'See R311.7'},{t:'Fine in the {room} [a|b]',def:true}]}]}]};
    S.tpl=t;S.openCmt='0:0';return go('tpl')})()`);await p.waitForSelector('.edsec');await p.waitForTimeout(400);await shot('1-editor');
  const dlg=p.locator('.tplkeysdlg'),pc=name==='pc';
  const top=await p.evaluate(()=>{const r=document.querySelector('.top .tplkeys').getBoundingClientRect(),h=document.querySelector('.top h1').getBoundingClientRect();return {w:r.width,h:r.height,title:h.width,over:document.documentElement.scrollWidth-innerWidth}});
  ok(top.w>=44&&top.h>=44&&top.title>100&&top.over<=0,name+': the ? button fits in the top bar '+JSON.stringify(top));
  await p.fill('[id="tc_i1_2"]','half typed');await p.click('.top .tplkeys');ok(await dlg.isVisible(),name+': the top bar button opens the legend');await shot('2-legend');
  const fit=await dlg.evaluate(e=>{const r=e.getBoundingClientRect(),c=e.querySelector('[data-x]').getBoundingClientRect(),b=e.querySelector('.tkbody');return {l:r.left>=0,r:r.right<=innerWidth,t:r.top>=0,close:c.bottom<=innerHeight,side:b.scrollWidth<=b.clientWidth}});ok(Object.values(fit).every(Boolean),name+': the legend fits the screen '+JSON.stringify(fit));
  ok(await p.locator('.tplkeysdlg .kbonly').isVisible()===pc,name+(pc?': keyboard keys are listed':': keyboard keys are left out'));
  await p.locator('.tplkeysdlg .tkbody').evaluate(e=>e.scrollTo(0,9999));await shot('3-legend-end');
  await p.click('.tplkeysdlg [data-x]');ok(await dlg.count()===0&&await p.inputValue('[id="tc_i1_2"]')==='half typed',name+': closing it keeps what was being typed');
  if(SHOTS){await p.evaluate(()=>scrollBy(0,document.querySelector('[data-tiw="0:0"] [data-a="tplkeys"]').getBoundingClientRect().top-220));await shot('4-by-comments')}
  await p.locator('[data-tiw="0:0"] [data-a="tplkeys"]').click();ok(await dlg.isVisible(),name+': the button by the comments opens it too');await p.keyboard.press('Escape');ok(await dlg.count()===0&&await T('S.view')==='tpl',name+': Esc closes only the legend');
  if(pc){await p.evaluate(()=>document.activeElement.blur());await p.keyboard.press('?');ok(await dlg.isVisible(),'pc: ? opens it');await p.keyboard.press('Escape');
    await p.focus('[id="tc_i1_2"]');await p.keyboard.type('?');ok(await dlg.count()===0,'pc: ? while typing just types');await p.keyboard.press('Control+f');ok(await p.evaluate(()=>document.activeElement.type)==='search','pc: Ctrl+F goes to the comment search')}
  await T(`(async()=>{S.tpl.locked=true;await rerender()})()`);await p.click('.top .tplkeys');ok(await dlg.isVisible(),name+': works on a locked master');await p.click('.tplkeysdlg [data-x]');await T(`(async()=>{S.tpl.locked=false;await rerender()})()`);
  /* what the legend promises, on a real inspection section */
  await T(`(async()=>{const s=newSection(S.tpl.sections[0],'Kitchen 2');window.__def=s.items[0].picked[0].text;const i=S.insp=await DB.get('inspections','demo-insp-2');s.links=S.tpl.sections[0].links;i.sections.unshift(s);window.__it=s.items[0].id;S.sec=0;OPEN.clear();return go('sec')})()`);
  ok(await p.evaluate(()=>window.__def)==='Fine in the kitchen 2 [a|b]',name+': a default fills {room} but never asks for choices (as the legend warns)');
  const pickC=n=>p.evaluate(n=>{document.querySelector(`[data-a="cmt"][data-item="${window.__it}"][data-c="${n}"]`).click()},n);
  await pickC(0);await p.click('.fillseg [data-w="1"]');await p.waitForTimeout(300);await pickC(1);await p.waitForTimeout(300);await pickC(2);await p.waitForTimeout(300);
  const got=JSON.parse(await T(`JSON.stringify(S.insp.sections[0].items[0].picked.map(x=>[x.text,!!x.under]))`));
  ok(JSON.stringify(got)===JSON.stringify([['The outlet in the kitchen 2 was damaged',false],['The outlets were:',false],[got[2]&&got[2][0],true]]),name+': {room}, choices and the colon do what the legend says '+JSON.stringify(got));
  ok(await p.locator('.codelinks a',{hasText:'R311.7'}).count()>0,name+': a code number becomes a link');
  if(pc){await T(`(async()=>{await DB.put('templates',S.tpl);S.stack=[{view:'templates'}];return go('tpl')})()`);await p.waitForSelector('.edsec');await p.waitForTimeout(300);await p.keyboard.press('Control+s');await p.waitForTimeout(600);ok(await T('S.view')!=='tpl','pc: Ctrl+S saves and closes')}
  await ctx.close()}));
await b.close();srv.close();if(bad.length){console.log('\nFAILED:\n'+bad.join('\n'));process.exit(1)}console.log('\nAll shortcut legend checks passed');
