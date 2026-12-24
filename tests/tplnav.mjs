// Edit template: all sections in one column with quick links on the left (PC), phone unchanged.
// Run: node build-beta.mjs && node tests/tplnav.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8803,SHOTS=process.env.SHOTS||'',bad=[];
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.css':'text/css','.wasm':'application/wasm'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)bad.push(t)};
const b=await chromium.launch();
await Promise.all([['phone',{width:412,height:860},true],['pc',{width:1440,height:900},false],['tablet',{width:912,height:1368},true]].map(async([name,vp,touch])=>{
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
  await T(`(async()=>{const L=(await DB.all('templates')).sort((a,b)=>JSON.stringify(b.sections).length-JSON.stringify(a.sections).length);S.tpl=JSON.parse(JSON.stringify(L[0]));S.tpl.locked=false;S.tpl.id='navtest';S.openCmt=null;return go('tpl')})()`);await p.waitForSelector('.edsec');await p.waitForTimeout(400);
  const n=await T('S.tpl.sections.length'),pc=name==='pc';console.log(name,'sections',n);
  const geo=()=>p.evaluate(()=>{const L=[...document.querySelectorAll('.edsec')].map(e=>e.getBoundingClientRect()),v=document.getElementById('tplprev').getBoundingClientRect();return {one:L.every((r,i)=>!i||r.top>=L[i-1].bottom&&Math.abs(r.left-L[0].left)<1),w:L[0].width,below:v.top>=L[L.length-1].bottom,over:document.documentElement.scrollWidth-innerWidth}});
  const g=await geo();ok(g.one,name+': sections are in one column');ok(await p.locator('.tplgrid>.dzctl .edsec').count()===n,name+': the editor and the preview are the only two blocks');ok(g.below,name+': the report preview is below the sections');ok(g.over<=0,name+': no sideways scrolling');console.log(name,'section width',Math.round(g.w));
  ok(await p.locator('.tplnav').isVisible()===pc,name+(pc?': quick links show':': no side panel'));await shot('1-top');
  if(pc){ok(g.w>950,'pc: sections use the full width');
    const at=()=>p.evaluate(()=>[...document.querySelectorAll('.tplnav .on')].map(x=>x.dataset.to).join());
    ok(await p.locator('.tplnav .secnavb').count()===n+2,'pc: one link per section');ok(await at()==='top','pc: starts on Template settings');
    const ids=await T('S.tpl.sections.map(s=>s.id)'),gap=id=>p.evaluate(id=>Math.round(document.querySelector(`.edsec[data-sid="${id}"]`).getBoundingClientRect().top-document.querySelector('.top').getBoundingClientRect().bottom),id);
    for(const k of [4,n-2,1]){await p.click(`.tplnav [data-to="${ids[k]}"]`);await p.waitForTimeout(150);const y=await gap(ids[k]);ok(y>=0&&y<30,`pc: link ${k+1} brings its section to the top (${y})`);ok(await at()===ids[k],`pc: link ${k+1} is marked`)}
    await p.click(`.tplnav [data-to="${ids[4]}"]`);await p.waitForTimeout(100);await shot('2-jump');
    await p.click('[data-a="edshutall"][data-v="1"]');await p.click(`.tplnav [data-to="${ids[3]}"]`);await p.waitForTimeout(150);ok(await p.locator('.edsec.shut').count()===n-1&&await p.locator(`.edsec[data-sid="${ids[3]}"].shut`).count()===0,'pc: a link opens a minimized section, the others stay minimized');await shot('3-minimized');
    await p.click('[data-a="edshutall"][data-v="0"]');
    await p.fill('#ts_'+ids[2],'Renamed');ok(/Renamed/.test(await p.locator(`.tplnav [data-to="${ids[2]}"]`).innerText()),'pc: renaming a section renames its link');
    await p.evaluate(id=>{const e=document.querySelector(`.edsec[data-sid="${id}"]`);scrollBy(0,e.getBoundingClientRect().top-100)},ids[6]);await p.waitForTimeout(200);ok(await at()===ids[6],'pc: scrolling moves the mark');
    const ms=await p.evaluate(async()=>{let m=0;for(let i=0;i<60;i++){const t=performance.now();scrollBy(0,900);await new Promise(r=>requestAnimationFrame(r));m=Math.max(m,performance.now()-t)}return Math.round(m)});console.log('pc slowest scroll frame ms',ms);
    await p.click('.tplnav [data-to="prev"]');await p.waitForTimeout(900);ok(await at()==='prev'&&await p.evaluate(()=>document.getElementById('tplprev').getBoundingClientRect().top<innerHeight/2),'pc: Report preview link');await shot('4-preview');
    /* edit inside a section still redraws only that item */
    await p.click(`.tplnav [data-to="${ids[1]}"]`);await p.locator(`.edsec[data-sid="${ids[1]}"] [data-a="ticmt"]`).first().click();await p.waitForTimeout(300);await p.evaluate(()=>document.querySelector('.edsec').dataset.keep='1');
    const add=p.locator(`.edsec[data-sid="${ids[1]}"] [data-a="tcadd"]:not([data-mg])`);if(await add.count()){const t=await p.evaluate(async s=>{const t=performance.now();document.querySelector(s).click();await new Promise(r=>requestAnimationFrame(()=>setTimeout(r)));return Math.round(performance.now()-t)},`.edsec[data-sid="${ids[1]}"] [data-a="tcadd"]:not([data-mg])`);console.log('pc add comment ms',t);ok(await p.locator('.edsec[data-keep]').count()===1,'pc: adding a comment does not redraw the page')}
    await shot('5-comments');
    await T(`(async()=>{S.tpl.locked=true;await rerender()})()`);await p.click(`.tplnav [data-to="${ids[5]}"]`);ok(await at()===ids[5],'pc: links work on a locked master');
  }else{if(await p.locator('.hdtog').isVisible())await p.click('.hdtog');await p.click('[data-a="tpljump"]');await p.waitForTimeout(1500);ok(await p.evaluate(()=>document.getElementById('tplprev').getBoundingClientRect().top<innerHeight),name+': Preview button goes to the preview')}
  await ctx.close()}));
await b.close();srv.close();if(bad.length){console.log('\nFAILED:\n'+bad.join('\n'));process.exit(1)}console.log('\nAll template editor layout checks passed');
