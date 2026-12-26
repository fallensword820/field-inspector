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
  await ctx.addInitScript(h=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1')},PIN);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>r.abort());
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>bad.push(name+' page error: '+e.message));
  await p.goto(`http://localhost:${PORT}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});
  const T=s=>p.evaluate(s=>window.__T(s),s),shot=async n=>{if(SHOTS){await p.waitForTimeout(400);await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.screenshot({path:`${SHOTS}/${n}-${name}.png`})}};
  for(let k=0;k<120;k++){if(await T(`(async()=>!!document.querySelector('#calbody')&&!!(await DB.get('inspections','demo-insp-2')))()`))break;/* #calbody: the app has drawn its opening screen, and won't draw it over the test's */await p.waitForTimeout(250)}
  /* let the start-up screen finish drawing first, or it can replace the editor */
  await p.waitForSelector('#app .top');await p.waitForTimeout(1500);
  await T(`(async()=>{const t={id:'keytest',name:'Shortcut test',sections:[{id:'s1',name:'Kitchen',links:[{t:'Ch. 3',u:'https://example.com'}],items:[{id:'i1',name:'Outlets',comments:[{t:'The outlet in the {room} was [loose|damaged|missing]'},{t:'The outlets were:'},{t:'cracked'},{t:'See R311.7'},{t:'Fine in the {room} [a|b]',def:true}]}]}]};
    S.tpl=t;S.openCmt='0:0';return go('tpl')})()`);await p.waitForSelector('.edsec');await p.waitForTimeout(400);await shot('1-editor');
  const dlg=p.locator('.tplkeysdlg'),pc=name==='pc';
  /* phones: a tap on the bar shows its buttons */
  if(!pc){await p.locator('.top h1').click();await p.waitForTimeout(100)}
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
  /* { } Insert beside each comment */
  {await T(`(async()=>{S.tpl.sections[0].items.push({id:'i2',name:'Switches',comments:[{t:'The switch in the was loose'},{t:'Never tapped'},{t:'The switches were'},{t:'',def:true},{t:'last'}]});S.openCmt='0:1';return rerender()})()`);await p.waitForSelector('#tc_i2_0');
  const val=n=>T(`S.tpl.sections[0].items[1].comments[${n}].t`),btn=n=>p.locator('.tcbox',{has:p.locator('#tc_i2_'+n)}).locator('.tcinsb'),opt=v=>p.locator(`.tcins [data-v="${v}"]`),TA=n=>p.locator('#tc_i2_'+n);
  await TA(0).click();await TA(0).evaluate(e=>e.setSelectionRange(17,17));await btn(0).click();ok(await p.locator('.tcins').count()===1,name+': Insert opens the list');
  ok(await p.evaluate(()=>document.activeElement.id)==='tc_i2_0',name+': the comment keeps the cursor, so the phone keyboard stays up');
  const fits=await p.evaluate(()=>{const r=document.querySelector('.tcins').getBoundingClientRect();return r.right<=innerWidth&&document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('.tcinso')].every(x=>x.getBoundingClientRect().height>=44)});ok(fits,name+': the list fits and is easy to tap');
  await p.evaluate(()=>scrollBy(0,document.querySelector('.tcins').getBoundingClientRect().top-330));await shot('5-insert-list');
  await opt('room').click();ok(await val(0)==='The switch in the {room} was loose'&&await p.locator('.tcins').count()===0,name+': {room} goes in at the cursor and the list closes: '+await val(0));await shot('6-inserted');
  if(pc){await p.keyboard.press('Control+z');ok(await val(0)==='The switch in the was loose','pc: Ctrl+Z takes it back');await p.keyboard.press('Control+y')}
  await btn(1).click();await btn(2).click();ok(await p.locator('.tcins').count()===1,name+': only one list is open at a time');await btn(2).click();ok(await p.locator('.tcins').count()===0,name+': tapping again closes it');
  await btn(1).click();await opt('room').click();ok(await val(1)==='Never tapped {room}',name+': goes at the end when the comment was not tapped first: '+await val(1));
  await TA(0).evaluate(e=>{e.focus();const i=e.value.indexOf('loose');e.setSelectionRange(i,i+5)});await btn(0).click();await opt('pick').click();await p.fill('.overlay input','loose, damaged , missing');await shot('7-choices');await p.click('.overlay .btn.primary');await p.waitForTimeout(100);
  ok(await val(0)==='The switch in the {room} was [loose|damaged|missing]',name+': word choices replace the selected word: '+await val(0));
  await btn(1).click();await opt('pick').click();await p.fill('.overlay input','one');await p.click('.overlay .btn.primary');await p.waitForTimeout(100);ok(await val(1)==='Never tapped {room}',name+': one word is not enough');await btn(1).click();
  await btn(2).click();await opt('list').click();await p.waitForTimeout(150);ok(await val(2)==='The switches were:'&&await p.locator('.tcbox',{has:TA(2)}).locator('[data-a="tcfol"]').count()===1,name+': the colon makes it a lead-in');
  await btn(3).click();await opt('pick').click();await p.fill('.overlay input','a,b');await p.click('.overlay .btn.primary');await p.waitForTimeout(100);ok(await val(3)==='[a|b]'&&/default comment/.test(await p.locator('.toast').allInnerTexts().then(x=>x.join())),name+': warns on a default comment');
  await p.locator('.tcbox',{has:TA(0)}).locator('[data-a="tcdel"]').dblclick();await p.locator('.overlay button:not([data-x=""]):not([data-x="0"])').last().click();await p.waitForTimeout(300);ok(await T('S.tpl.sections[0].items[1].comments.length')===4,name+': deleted one comment');await btn(3).click();await opt('room').click();ok(await val(3)==='last {room}',name+': still the right comment after deleting one above: '+await val(3))}
  await T(`(async()=>{S.tpl.locked=true;await rerender()})()`);if(!pc&&!(await p.locator('.top.open').count()))await p.locator('.top h1').click();await p.click('.top .tplkeys');ok(await dlg.isVisible(),name+': works on a locked master');await p.click('.tplkeysdlg [data-x]');await T(`(async()=>{S.tpl.locked=false;await rerender()})()`);
  /* what the legend promises, on a real inspection section */
  await T(`(async()=>{const s=newSection(S.tpl.sections[0],'Kitchen 2');window.__def=s.items[0].picked[0].text;const i=S.insp=await DB.get('inspections','demo-insp-2');s.links=S.tpl.sections[0].links;i.sections.unshift(s);window.__it=s.items[0].id;S.sec=0;OPEN.clear();return go('sec')})()`);
  ok(await p.evaluate(()=>window.__def)==='Fine in the kitchen 2 [a|b]',name+': a default fills {room} but never asks for choices (as the legend warns)');
  const pickC=n=>p.evaluate(n=>{document.querySelector(`[data-a="cmt"][data-item="${window.__it}"][data-c="${n}"]`).click()},n);
  await pickC(0);await p.click('.fillseg [data-w="1"]');await p.waitForTimeout(300);await pickC(1);await p.waitForTimeout(300);await pickC(2);await p.waitForTimeout(300);
  const got=JSON.parse(await T(`JSON.stringify(S.insp.sections[0].items[0].picked.map(x=>[x.text,!!x.under]))`));
  ok(JSON.stringify(got)===JSON.stringify([['The outlet in the kitchen 2 was damaged',false],['The outlets were:',false],[got[2]&&got[2][0],true]]),name+': {room}, choices and the colon do what the legend says '+JSON.stringify(got));
  ok(await p.locator('.codelinks a',{hasText:'R311.7'}).count()>0,name+': a code number becomes a link');
  if(pc){await T(`(async()=>{await DB.put('templates',S.tpl);S.stack=[{view:'templates'}];return go('tpl')})()`);await p.waitForSelector('.edsec');await p.waitForTimeout(300);await p.keyboard.press('Control+s');await p.waitForTimeout(600);ok(await T('S.view')==='tpl'&&!(await T('isDirty()')),'pc: Ctrl+S saves and stays')}
  await ctx.close()}));
await b.close();srv.close();if(bad.length){console.log('\nFAILED:\n'+bad.join('\n'));process.exit(1)}console.log('\nAll shortcut legend checks passed');
