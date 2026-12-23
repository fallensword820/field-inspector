// Version and sync light at the top of every screen (Jacob 2026-12-22): present, on screen, tappable, and the title still has room.
// Run: node build-beta.mjs && node tests/top-bar.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8846,SHOTS=process.env.SHOTS||'',bad=[];
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.css':'text/css','.wasm':'application/wasm'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
const ok=(c,t)=>{if(!c||process.env.V)console.log((c?'ok   ':'FAIL ')+t);if(!c)bad.push(t)};
const b=await chromium.launch();
/* Screens that need something open first */
const SETUP=`(async()=>{OG.on=()=>true;Sync.on=()=>true;slState=()=>window.__L||'ok';S.insp=await DB.get('inspections','demo-insp-2');S.sec=0;
  S.tpl=JSON.parse(JSON.stringify((await DB.all('templates'))[0]));S.job=JSON.parse(JSON.stringify(await DB.get('jobs','demo-job-1')));S.jobNew=false;S.mg='device'})()`;
const sizes=[['phone',{width:412,height:860},100],['small phone, large text',{width:360,height:740},130],['surface',{width:912,height:1368},100],['pc',{width:1440,height:900},100]];
let count=0;
await Promise.all(sizes.map(async([name,vp,zoom])=>{const touch=vp.width<500;
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:SHOTS?2:1,timezoneId:'America/Indiana/Indianapolis',...(touch?{hasTouch:true,isMobile:true}:{})});
  await ctx.addInitScript(([h,z])=>{localStorage.setItem('fib_pinok',h);localStorage.setItem('fib_uizoom',z)},[PIN,String(zoom)]);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>r.abort());
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.setDefaultTimeout(8000);let view='start';p.on('pageerror',e=>bad.push(`${name} ${view} page error: ${e.message}`));
  await p.goto(`http://localhost:${PORT}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});
  const T=s=>p.evaluate(s=>window.__T(s),s);
  for(let k=0;k<120;k++){if(await T(`(async()=>!!(await DB.get('inspections','demo-insp-2'))&&!!(await DB.get('jobs','demo-job-1')))()`))break;await p.waitForTimeout(250)}
  await p.waitForSelector('#app .top');await p.waitForTimeout(1500);
  /* sync off on this device: gray light, and the tap only explains */
  ok(await p.locator('.top .slight').getAttribute('data-a')==='slightoff',name+': gray light when sync is off');
  await p.locator('.top .slight').click();ok(/Sync is off/.test(await p.locator('.toast').first().textContent()),name+': gray light says where to turn sync on');
  await T(SETUP);const views=await T('Object.keys(VIEWS)');count=views.length;
  for(view of views){let err='';
    try{await T(`(async()=>{${view==='quote'?"S.job=await newQuote();":view==='contact'?"S.contact={k:'clients',r:{...(await DB.get('clients','demo-cl-1'))}};S.contactNew=false;":view==='job'||view==='receipt'||view==='rcptset'?"S.job=JSON.parse(JSON.stringify(await DB.get('jobs','demo-job-1')));":''}S.view='${view}';await render()})()`)}catch(e){err=e.message.split('\n')[0]}
    if(err){ok(false,`${name} ${view}: did not open: ${err}`);continue}
    await p.waitForTimeout(60);
    const r=await p.evaluate(()=>{const q=s=>document.querySelector('#app .top '+s),R=e=>e&&e.getBoundingClientRect(),v=R(q('.ver')),l=R(q('.slight')),h=R(q('h1')),H=R(document.querySelector('#app .top')),W=document.documentElement.clientWidth;
      if(!v||!l)return null;const at=document.elementFromPoint(l.x+l.width/2,l.y+l.height/2);
      const kids=[...document.querySelectorAll('#app .top>*,#app .topst>*,#app .topbtns>*')].filter(e=>!e.matches('.topst,.topbtns')).map(R);
      return {n:document.querySelectorAll('#app .top .slight').length+document.querySelectorAll('#app .top .ver').length,vis:v.width>40&&l.width>=40&&v.left>=0&&l.right<=W+1&&kids.every(k=>k.right<=W+1&&k.left>=-1),tap:!!(at&&at.closest('.slight')),act:q('.slight').dataset.a,title:h.width,hh:H.height,
       over:kids.some((a,i)=>kids.some((c,j)=>j>i&&Math.min(a.right,c.right)-Math.max(a.left,c.left)>14&&Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top)>2)),wide:document.documentElement.scrollWidth-W}});
    if(!r){ok(false,`${name} ${view}: version or light missing`);continue}
    ok(r.n===2&&r.vis&&r.tap&&r.act==='o-sync'&&!r.over&&r.title>=84&&r.hh<(vp.width<400?230:135),`${name} ${view}: ${JSON.stringify(r)}`);
    if(SHOTS&&zoom===100)await p.screenshot({path:`${SHOTS}/${name}-${view}.png`});
  }
  /* the light follows sync while a screen stays open */
  for(const s of ['busy','bad','warn','ok']){await p.evaluate(s=>{window.__L=s},s);await T('slRefresh()');ok(await p.locator('.top .slight.'+s).count()===1,`${name}: light turns ${s} without a redraw`)}
  await ctx.close()}));
await b.close();srv.close();
console.log(bad.length?`${bad.length} problem(s):\n`+bad.join('\n'):`All good: version and sync light on all ${count} screens, ${sizes.length} screen sizes`);process.exit(bad.length?1:0);
