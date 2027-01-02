// Item, row and comment rainbow colors: each switches on its own, neighbors differ, and label colors stay as they are.
// Run: node build-beta.mjs && node tests/rainbow.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8843,SHOTS=process.env.SHOTS||'',bad=[];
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
  const ec=(sel,prop)=>p.evaluate(([sel,prop])=>[...document.querySelectorAll(sel)].filter(e=>e.offsetHeight).map(e=>getComputedStyle(e)[prop]),[sel,prop]);
  const apart=a=>a.length>1&&a.every((x,k)=>!k||x!==a[k-1]),at=()=>p.evaluate(()=>['rbi','rbr','rbc'].filter(k=>document.documentElement.hasAttribute('data-'+k)).join());
  const only=async(...on)=>{await T(`(${JSON.stringify(on)},['rbi','rbr','rbc'].forEach(k=>localSet(k,${JSON.stringify(on)}.includes(k)?'1':'')),applyTheme())`)};
  await T(`(async()=>{const C=(t,mg,x)=>({t,color:'',hl:'',uses:0,...(mg?{mg}:{}),...x}),M={label:'maint',hl:'yellow'},A={label:'safe',color:'red',b:true};
    const el=p=>({id:p+'el',name:'Electric',matName:'Outlets',mats:['3-prong','2-prong','GFCI'],mrows:[{id:p+'l',name:'Lights',opts:['Ceiling','Recessed']},{id:p+'f',name:'Ceiling Fan',opts:[]}],comments:[C('Outlets appeared functional.','m|*',{def:true}),C('An outlet had reversed polarity. Recommend repair by a licensed electrician.','m|*',A),C('An outlet was loose in the wall. Secure it.','m|*',M),C('A cover plate was missing.','m|*',A),C('Lights appeared functional.',p+'l|*',{def:true}),C('A light did not respond. Replace the bulb and test again.',p+'l|*',M),C('The ceiling fan wobbled during operation.',p+'f|*',M),C('Electrical was tested where accessible.')]});
    const pl=(id,n)=>({id,name:n,mats:['Drywall','Plaster'],mrows:[{id:id+'r',name:'Finish',opts:['Paint','Paper']}],comments:[C(n+' appeared serviceable.','',{def:true}),C(n+' had typical cracks.','',M),C(n+' had water stains.','',A)]});
    S.tpl={id:'rbtest',name:'Residential',sections:[{id:'s1',name:'Living Room',items:[pl('w','Walls'),el('a'),pl('c','Ceiling'),pl('n','Windows')]},{id:'s2',name:'Garage',items:[pl('g','Floor')]}]};
    S.openCmt='0:1';for(const r of ['m','al'])OPEN.add('tcr_ael_'+r);return go('tpl')})()`);
  await p.waitForSelector('.tcbox');await p.waitForTimeout(300);
  ok(await at()==='',name+': all three start Plain');
  const seg=k=>p.locator(`[data-a="rbset"][data-k="${k}"][data-v="1"]`),plain=k=>p.locator(`[data-a="rbset"][data-k="${k}"][data-v=""]`);
  const label=()=>p.evaluate(()=>[...document.querySelectorAll('.tcbox textarea,.chip[data-a="cmt"]')].map(e=>{const c=getComputedStyle(e);return [c.color,c.backgroundColor,c.fontWeight].join()}).join('|'));
  const before=await label();
  for(const [k,w] of [['rbi','items'],['rbr','rows'],['rbc','comments']]){await seg(k).click();ok(await at()===k&&await seg(k).getAttribute('aria-pressed')==='true',name+': '+w+' switches on by itself');await plain(k).click();ok(await at()==='',name+': '+w+' switches off')}
  await seg('rbi').click();await seg('rbr').click();await seg('rbc').click();await p.locator('.rbline').first().scrollIntoViewIfNeeded();await shot('1-setting');
  ok(apart(await ec('.edsec[data-sid="s1"] .tiw>.tplitem','borderLeftColor')),name+': template, items next to each other differ');
  ok(apart(await ec('.tiw .rwon','borderLeftColor')),name+': template, rows differ');
  const tc=()=>ec('details[data-det="tcr_ael_m"] .tcbox','borderLeftColor');ok(apart(await tc()),name+': template, comments differ');
  ok(await label()===before,name+': template, label colors are untouched');
  await p.click('details[data-det="tcr_ael_m"] [data-a="tcadd"]');await p.waitForTimeout(200);let c=await tc();ok(c.length===5&&apart(c),name+': a new comment gets the next color without a redraw');
  await p.locator('details[data-det="tcr_ael_m"] [data-a="tcdel"]').nth(1).dblclick();await p.waitForTimeout(300);{const y=p.locator('.overlay .btn.danger, .overlay .btn.primary').first();if(await y.count())await y.click()}await p.waitForTimeout(200);c=await tc();ok(c.length===4&&apart(c),name+': deleting one keeps neighbors different');
  await p.evaluate(()=>{document.activeElement.blur();document.querySelector('[data-tiw="0:0"] .tplitem').scrollIntoView();scrollBy(0,-130)});await shot('2-template');
  await p.evaluate(()=>{document.querySelector('.tmrow').scrollIntoView();scrollBy(0,-130)});await shot('3-template-row');
  /* the inspection */
  await T(`(async()=>{const i=await DB.get('inspections','demo-insp-2');S.insp=i;S.tpl.sections[0].items[1].comments=S.tpl.sections[0].items[1].comments.filter(c=>c.t);i.sections=S.tpl.sections.map(s=>({id:s.id,name:s.name,base:s.name,items:s.items.map(newItem)}));S.sec=0;
    const e=i.sections[0].items[1];window.__e=e;OPEN.add(e.id+'~m');OPEN.add(i.sections[0].items[0].id);return go('sec')})()`);
  await p.waitForSelector('#app .chip[data-a="cmt"]');await p.waitForTimeout(400);
  ok(apart(await ec('.secv .item>.row:has(>h3)','backgroundColor')),name+': inspection, item headings differ');
  ok(apart(await ec('.secv .item:nth-of-type(n) .rwon','borderLeftColor')),name+': inspection, rows differ');
  ok(apart(await ec('.cg[open] .chips>.crow>.chip','borderLeftColor')),name+': inspection, comments differ');
  const on=await label();await only();ok(await label()===on,name+': inspection, label colors are untouched');
  /* rows have a plain frame since 2027-01-02 (tests/row-frames.mjs), all in one color */
  ok(await p.evaluate(()=>{const L=[...document.querySelectorAll('.rwg')].map(e=>getComputedStyle(e)).filter(c=>c.display!=='contents');return new Set(L.map(c=>c.borderLeftColor+c.borderLeftWidth+c.backgroundColor)).size<=1}),name+': with Plain, rows have no colors of their own');
  const top=async(sel,n)=>{await p.evaluate(sel=>{document.querySelector(sel).scrollIntoView();scrollBy(0,-110)},sel);await shot(n)};
  const E='#it_'+await p.evaluate(()=>window.__e.id);
  await top(E,'4-plain');await only('rbi');await top(E,'5-items');await only('rbr');await top(E,'6-rows');await only('rbc');await top(E,'7-comments');
  await only('rbi','rbr','rbc');await p.locator(E+' .chip[data-a="cmt"]').nth(2).click();await p.waitForTimeout(400);await top(E,'8-all');
  await top(E+' .picked','9-picked');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+': nothing runs off the screen');
  await p.reload();await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});ok(await at()==='rbi,rbr,rbc',name+': remembered after reopening');
  await p.waitForSelector('#app .top');await p.waitForTimeout(1500);  await T(`localSet('uimode','dark'),applyTheme()`);await T(`(async()=>{for(let k=0;k<40&&!(await DB.get('inspections','demo-insp-2'));k++)await new Promise(r=>setTimeout(r,250));S.insp=await DB.get('inspections','demo-insp-2');S.sec=0;return go('sec')})()`);await p.waitForTimeout(500);await shot('10-dark');
  await ctx.close()}));
await b.close();srv.close();
console.log(bad.length?'\nFAILED: '+bad.join(' | '):'\nall good');process.exit(bad.length?1:0);
