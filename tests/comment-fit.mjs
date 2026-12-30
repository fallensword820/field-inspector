// Comment boxes are as tall as their wording: no blank lines under it, nothing cut off, and they follow along while typing.
// Run: node build-beta.mjs && node tests/comment-fit.mjs   (SHOTS=<folder> also saves phone, tablet and PC screenshots)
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
const LONG='Wall heater operating normally - Keeping objects (i.e. curtains, power cords) away from the baseboard heaters at least 3 feet will prevent a possibly fire hazard.';
const b=await chromium.launch();
await Promise.all([['phone',{width:412,height:860},true],['tablet',{width:1200,height:800},true],['pc',{width:1440,height:900},false]].map(async([name,vp,touch])=>{
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:SHOTS?2:1,timezoneId:'America/Indiana/Indianapolis',...(touch?{hasTouch:true,isMobile:true}:{})});
  await ctx.addInitScript(h=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1')},PIN);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>r.abort());
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>bad.push(name+' page error: '+e.message));
  await p.goto(`http://localhost:${PORT}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});
  const T=s=>p.evaluate(s=>window.__T(s),s),shot=async n=>{if(SHOTS){await p.waitForTimeout(400);await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.screenshot({path:`${SHOTS}/${n}-${name}.png`})}},is=(c,t)=>ok(c,name+': '+t);
  for(let k=0;k<120;k++){if(await T(`(async()=>!!document.querySelector('#calbody')&&!!(await DB.get('inspections','demo-insp-2')))()`))break;await p.waitForTimeout(250)}
  await p.waitForSelector('#app .top');await p.waitForTimeout(1500);
  /* lines of blank space under the wording: compare each box with a plain block holding the same words at the same width */
  const slack=sel=>p.evaluate(sel=>[...document.querySelectorAll(sel)].filter(t=>t.offsetParent).map(t=>{const c=getComputedStyle(t),d=document.createElement('div');
    d.style.cssText=`position:absolute;visibility:hidden;box-sizing:border-box;white-space:pre-wrap;overflow-wrap:break-word;font:${c.font};letter-spacing:${c.letterSpacing};padding:${c.padding};border:${c.borderTopWidth} solid;width:${c.width}`;
    d.textContent=t.value||'x';t.parentNode.appendChild(d);const h=Math.max(44,d.offsetHeight);d.remove();return {off:Math.round(t.offsetHeight-h),cut:t.scrollHeight>t.clientHeight+1,w:t.offsetWidth}}),sel),
    good=L=>L.length>0&&L.every(x=>Math.abs(x.off)<=3&&!x.cut);
  await T(`(async()=>{const C=(t,x)=>({t,color:'',hl:'',uses:0,...x});
    S.tpl={id:'fittest',name:'Fit test',sections:[{id:'a',name:'Heating',items:[{id:'aw',name:'Wall heater',mats:[],comments:[C('In the kitchen, the wall heater did not operate. Keeping objects (i.e. curtains, power cords) away from the baseboard heaters at least 3 feet will prevent a possibly fire hazard.',{color:'red',b:true}),C(${JSON.stringify(LONG)},{color:'red',b:true}),C('Short one.'),C('First line\\nSecond line\\nThird line')]}]}]};
    await DB.put('templates',JSON.parse(JSON.stringify(S.tpl)));S.openCmt='0:0';return go('tpl')})()`);
  /* boxes below the screen are not laid out until they come into view (content-visibility); lay them all out to measure them */
  await p.addStyleTag({content:'.tcbox{content-visibility:visible!important}'});
  const E='textarea[data-tc]';await p.waitForSelector(E);await p.waitForTimeout(300);
  let L=await slack(E);is(L.length===4&&good(L),'Edit template boxes fit: '+JSON.stringify(L));
  await p.locator('#tc_aw_0').evaluate(e=>e.closest('.tcbox').scrollIntoView({block:'start'}));await p.evaluate(()=>scrollBy(0,-160));await shot('1-edit-template');
  const h=()=>p.locator('#tc_aw_2').evaluate(e=>e.offsetHeight),h0=await h();
  await p.locator('#tc_aw_2').fill(LONG+' '+LONG);is(await h()>h0&&good(await slack(E)),'the box grows while typing');
  await p.locator('#tc_aw_2').fill('Short one.');is(await h()===h0,'and shrinks again');
  await p.locator('#tc_aw_2').blur();
  await T(`(async()=>{const i=await DB.get('inspections','demo-insp-2');i.sections=[newSection(S.tpl.sections[0])];const it=i.sections[0].items[0];it.picked=it.comments.slice(0,3).map((c,k)=>({id:'pp'+k,text:cm(c).t,color:cm(c).color,b:cm(c).b,hl:''}));S.insp=i;S.sec=0;return go('sec')})()`);
  await p.waitForSelector('textarea[data-pk]');await p.waitForTimeout(400);L=await slack('textarea[data-pk]');is(good(L),'inspection boxes fit: '+JSON.stringify(L));
  await p.locator('textarea[data-pk]').first().evaluate(e=>e.scrollIntoView({block:'center'}));await shot('2-inspection');
  is(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'nothing runs off the side');
  await ctx.close()}));
await b.close();srv.close();
if(bad.length){console.log('\n'+bad.length+' problem(s):\n'+bad.join('\n'));process.exit(1)}console.log('\nComment boxes fit: all good');
