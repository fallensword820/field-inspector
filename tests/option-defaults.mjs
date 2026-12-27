// Each option under "Under:" can have its own ★ default comment: it is picked only while that option is; a default under "Any" always prints.
// Run: node build-beta.mjs && node tests/option-defaults.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8841,SHOTS=process.env.SHOTS||'',bad=[];
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.css':'text/css','.wasm':'application/wasm'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)bad.push(t)};
const b=await chromium.launch();
await Promise.all([['phone',{width:412,height:860},true],['tablet',{width:912,height:1368},true],['pc',{width:1440,height:900},false]].map(async([name,vp,touch])=>{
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
  const nd='No visible damage or deterioration.';
  await T(`(async()=>{const C=(t,mg,x)=>({t,color:'blue',hl:'',uses:0,...(mg?{mg}:{}),...x});
    S.tpl={id:'odtest',name:'Option default test',sections:[{id:'s1',name:'Electrical service',items:[{id:'wl',name:'Service',matName:'Wire location',mats:['Underground','Overhead service'],mrows:[{id:'am',name:'Amperage',opts:['100 amp','200 amp']}],comments:[
      C('${nd}','m|Underground',{def:true}),C('${nd}','m|Overhead service'),C('The mast was loose.','m|Overhead service',{color:'red'}),C('The conduit was damaged.','m|Underground',{color:'red'}),C('Service viewed from the ground.','m|*',{def:true}),
      C('100 amp is small for this home.','am|100 amp',{def:true}),C('Amperage read at the main breaker.','am|*',{def:true})]}]}]};
    S.openCmt='0:0';for(const r of ['m','am'])OPEN.add('tcr_wl_'+r);return go('tpl')})()`);
  await p.waitForSelector('.tcbox');await p.waitForTimeout(300);
  const same=(a,b,t)=>ok(JSON.stringify(a)===JSON.stringify(b),name+': '+t+(JSON.stringify(a)===JSON.stringify(b)?'':' got '+JSON.stringify(a)));
  /* template: star the second option too, the first keeps its own */
  await p.click('[data-a="tcdef"][data-k="0:0:1"]');await p.waitForTimeout(300);
  same(await T('S.tpl.sections[0].items[0].comments.map(c=>!!c.def)'),[true,true,false,false,true,true,true],'one default per option, side by side');
  same(await p.evaluate(()=>[...document.querySelectorAll('details[data-det="tcr_wl_m"] .tcsub')].map(x=>x.textContent)),['★ Default for Underground','★ Default for Overhead service','★ Default for any wire location','Underground','Overhead service'],'headings name the option');
  await p.evaluate(()=>{document.querySelector('details[data-det="tcr_wl_m"]').scrollIntoView();scrollBy(0,-120)});await shot('1-template');
  /* moving a star onto an option that already has one doesn't make two */
  await p.locator('[data-tcmg="0:0:1"]').focus();await p.locator('[data-tcmg="0:0:1"]').selectOption('m|Underground');await p.waitForTimeout(200);ok(!(await T('S.tpl.sections[0].items[0].comments[1].def')),name+': never two defaults under one option');
  await T("(Object.assign(S.tpl.sections[0].items[0].comments[1],{mg:'m|Overhead service',def:true}),1)");
  /* inspection */
  await T("(async()=>{const i=await DB.get('inspections','demo-insp-2');S.insp=i;i.sections=[newSection(S.tpl.sections[0])];S.sec=0;const x=i.sections[0].items[0];for(const k of ['','~m','~am'])OPEN.add(x.id+k);return go('sec')})()");
  await p.waitForSelector('#app .chip[data-a="cmt"]');await p.waitForTimeout(400);
  const pk=()=>T("S.insp.sections[0].items[0].picked.map(p=>(p.mg||'')+'>'+p.text)"),tap=async(a,v)=>{await p.locator('#app .qchip[data-a="'+a+'"]',{hasText:v}).click();await p.waitForTimeout(400)};
  const any=['m|*>Service viewed from the ground.','am|*>Amperage read at the main breaker.'],U='m|Underground>'+nd,O='m|Overhead service>'+nd;
  same(await pk(),any,'nothing tapped: only the Any defaults');
  await tap('mat','Underground');same(await pk(),[...any,U],'Underground: its default, not the overhead one');
  await p.evaluate(()=>{document.querySelector('#app .qchips').scrollIntoView();scrollBy(0,-200)});await shot('2-underground');
  await tap('mat','Overhead service');same(await pk(),[...any,U],'both, same words: printed once');
  ok(await p.evaluate(nd=>[...document.querySelectorAll('#app .chip[data-a="cmt"]')].filter(x=>x.textContent.includes(nd)&&x.classList.contains('on')).length===2,nd),name+': both defaults show as picked');
  await tap('mat','Underground');same(await pk(),[...any,O],'Underground off: the overhead default stands');await shot('3-overhead');
  await tap('msel','100 amp');same(await pk(),[...any,O,'am|100 amp>100 amp is small for this home.'],'other rows work the same');
  await tap('msel','100 amp');await tap('msel','200 amp');same(await pk(),[...any,O],'an option with no default adds nothing');
  await T("go('report')");await p.waitForSelector('#app .ritem');await p.waitForTimeout(400);const html=await p.evaluate(()=>document.querySelector('#app main').textContent);
  ok(html.split(nd).length===2&&html.includes('Service viewed from the ground.')&&!html.includes('100 amp is small'),name+': report has it once, plus the Any default');
  await p.evaluate(()=>{const e=[...document.querySelectorAll('#app .ritem')].find(x=>x.textContent.includes('No visible damage'));e.scrollIntoView();scrollBy(0,-200)});await shot('4-report');
  await T("go('sec')");await p.waitForSelector('#app .chip[data-a="cmt"]');await p.waitForTimeout(400);
  /* a problem replaces the row's defaults, and tapping options doesn't bring them back */
  await p.locator('#app .chip[data-a="cmt"]',{hasText:'The mast was loose.'}).click();await p.waitForTimeout(400);
  same(await pk(),['am|*>Amperage read at the main breaker.','m|Overhead service>The mast was loose.'],'a problem replaces that row’s defaults');await p.locator('#app .pk').first().scrollIntoViewIfNeeded();await shot('6-default-removed');
  /* a default he turns back on stays on, whatever is picked or typed next (Jacob 2026-12-27) */
  const dchip=p.locator('#app .chip[data-a="cmt"]',{hasText:'Service viewed from the ground.'});await dchip.click();await p.waitForTimeout(300);ok((await pk()).includes(any[0]),name+': a default can be turned back on');await shot('7-default-back-on');
  for(const n of [1,2]){await p.locator('#app .chip.on[data-a="cmt"]',{hasText:'The mast was loose.'}).click();await p.waitForTimeout(300);await p.locator('#app .chip[data-a="cmt"]',{hasText:'The mast was loose.'}).click();await p.waitForTimeout(300)}
  await p.locator('#app .cmtplus').first().click();await p.fill('#newcmt','Typed by hand.');await p.click('.overlay .btn.primary');await p.waitForTimeout(400);
  ok((await pk()).includes(any[0]),name+': and it stays on when other comments are picked or typed');
  await T("(async()=>{S.insp.sections[0].items[0].picked.pop();await saveInsp();await rerender()})()");await dchip.click();await p.waitForTimeout(300);
  await tap('mat','Underground');same(await pk(),['am|*>Amperage read at the main breaker.','m|Overhead service>The mast was loose.'],'"no damage" does not come back next to a problem');
  await tap('mat','Underground');await p.locator('#app .chip.on[data-a="cmt"]',{hasText:'The mast was loose.'}).click();await p.waitForTimeout(300);
  await tap('mat','Overhead service');await tap('mat','Overhead service');ok((await pk()).includes(O),name+': picked again after the problem is taken off');
  /* removed by hand stays removed */
  await p.locator('#app .chip.on[data-a="cmt"]',{hasText:nd}).click();await p.waitForTimeout(300);await tap('msel','200 amp');ok(!(await pk()).includes(O),name+': a default taken off by hand stays off');
  /* switching buttons takes the old button's default away, however it got ticked (Jacob 2026-12-27) */
  const x0=await T('JSON.stringify(S.insp.sections[0].items[0])');
  await T(`(async()=>{const x=S.insp.sections[0].items[0],C=(t,o,m)=>({t,color:'blue',hl:'',uses:0,mg:'m|'+o,...m});x.comments=[C('Underground service appeared serviceable.','Underground',{def:true}),C('Overhead service appeared serviceable.','Overhead service',{def:true}),C('Conduit was loose.','Underground')];x.picked=[];x.mat=[];await rerender()})()`);await p.waitForTimeout(300);
  const Ud='Underground service appeared serviceable.',Od='Overhead service appeared serviceable.',W=()=>T('S.insp.sections[0].items[0].picked.map(p=>p.text)'),un='Underground',ov='Overhead service';
  const hit=async t=>{const c=p.locator('#app .chip[data-a="cmt"]',{hasText:t});if(!await c.isVisible())await p.getByText(/Show the other/).first().click();await c.click();await p.waitForTimeout(300)};
  await tap('mat',un);same(await W(),[Ud],'switch: Underground on');await shot('8-switch-underground');await tap('mat',ov);await tap('mat',un);same(await W(),[Od],'switch: Overhead on, then Underground off');await shot('9-switch-overhead');
  await tap('mat',ov);await tap('mat',un);same(await W(),[Ud],'switch back, the other order');
  await hit(Ud);await hit(Ud);await tap('mat',ov);await tap('mat',un);same(await W(),[Od],'switch: a default ticked again by hand goes too');
  await p.locator('[data-a="undo"],[data-a="hundo"],[data-undo]').first().click().catch(()=>{});await p.waitForTimeout(400);same(await W(),[Ud,Od],'Undo brings it back');await tap('mat',un);same(await W(),[Od],'and off again');
  await hit(Ud);same(await W(),[Od,Ud],'a comment of a button that is off can still be ticked by hand');await tap('msel','200 amp');await tap('msel','200 amp');same(await W(),[Od,Ud],'and it stays');
  await T(`(async()=>{const x=S.insp.sections[0].items[0];x.mat=['Underground'];x.picked=[{id:'o1',text:'${Ud}'}];await rerender()})()`);await tap('mat',ov);await tap('mat',un);same(await W(),[Od],'an older pick that does not say its button goes too');
  await T(`(async()=>{const x=S.insp.sections[0].items[0];x.mat=['Underground'];x.picked=[{id:'o1',text:'${Ud} Typed.',src:'${Ud}',mg:'m|Underground',ed:1},{id:'o2',text:'Conduit was loose.',mg:'m|Underground'}];await rerender()})()`);await tap('mat',un);same(await W(),[Ud+' Typed.','Conduit was loose.'],'words he edited and comments that are not a default stay');
  await T(`(async()=>{S.insp.sections[0].items[0]=JSON.parse(${JSON.stringify(x0)});await saveInsp();await rerender()})()`);await p.waitForTimeout(300);
  /* the ★ beside each comment (Jacob 2026-12-22); the "Default for..." boxes are gone */
  ok(await p.locator('#app .cg select').count()===0,name+': no default boxes under the comments');
  const defs=()=>T('S.insp.sections[0].items[0].comments.map(c=>!!cm(c).def)'),star=async ci=>{await p.evaluate(()=>document.querySelectorAll('#app .cgoff').forEach(x=>{x.open=true}));const q=p.locator(`#app .cstar[data-c="${ci}"]`);await q.scrollIntoViewIfNeeded();if(touch)await q.tap();else await q.click();await p.waitForTimeout(400)};
  const undo=async()=>{await p.locator('.undobar button').click();await p.waitForTimeout(400)};
  ok(await p.evaluate(()=>{const L=[...document.querySelectorAll('#app .chip[data-a="cmt"]')];return L.length===7&&L.every(x=>x.parentElement.querySelector('.cstar'))&&[...document.querySelectorAll('#app .cstar')].filter(x=>x.offsetWidth).every(x=>x.offsetWidth>=44&&x.offsetHeight>=44)}),name+': a big enough star beside every comment');
  const d0=await defs(),p0=await T('JSON.stringify(S.insp.sections[0].items[0])');
  await star(1);same(await defs(),[true,false,false,false,true,true,true],'star off clears one option, same words or not');
  await undo();same(await defs(),d0,'Undo puts it back');
  await star(2);same(await defs(),[true,false,true,false,true,true,true],'a new star replaces the old one for that option only');ok((await pk()).includes('m|Overhead service>The mast was loose.'),name+': a default set here is picked right away');
  ok(/Overhead service/.test(await p.evaluate(()=>document.querySelector('.undobar').textContent)),name+': the message names the option');
  await undo();ok(await T('JSON.stringify(S.insp.sections[0].items[0])')===p0,name+': Undo puts the old default and picks back exactly');
  /* saved to the template: a new inspection starts with it; a locked master stays as it was */
  const tdef=()=>T("DB.get('templates','odtest').then(t=>t.sections[0].items[0].comments.map(c=>!!c.def))");
  await T("(async()=>{await DB.put('templates',JSON.parse(JSON.stringify(S.tpl)));S.insp.templateName='Option default test';await saveInsp()})()");
  await star(2);same(await tdef(),[true,false,true,false,true,true,true],'saved to the template');ok(/Saved to the template too/.test(await p.evaluate(()=>document.querySelector('.undobar').textContent)),name+': and the message says so');if(SHOTS)await p.screenshot({path:`${SHOTS}/5-star-${name}.png`});
  await T("(async()=>{const t=await DB.get('templates','odtest');t.locked=true;await DB.put('templates',t)})()");
  await star(2);same(await tdef(),[true,false,true,false,true,true,true],'a locked master is not changed');ok(/template is locked/.test(await p.evaluate(()=>document.querySelector('.undobar').textContent)),name+': and the message says so');
  /* a comment with words to choose can't be a default */
  await T("(S.insp.sections[0].items[0].comments[3].t='The conduit was [bent|broken].',rerender())");await p.waitForTimeout(300);const d1=await defs();await star(3);same(await defs(),d1,'a comment with words to choose stays without a star');
  /* searching hides the star with its comment */
  await p.locator('#app .cg[open] .isrch').first().fill('mast');await p.waitForTimeout(300);ok(await p.evaluate(()=>[...document.querySelector('#app .cg[open]').querySelectorAll('.cstar')].filter(x=>x.offsetWidth).length)===1,name+': search hides stars of hidden comments');
  await ctx.close()}));
await b.close();srv.close();console.log(bad.length?`${bad.length} problem(s):\n`+bad.join('\n'):'All good');process.exit(bad.length?1:0);
