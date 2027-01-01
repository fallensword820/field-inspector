// The top bar of every screen (Jacob 2026-12-22, 12-23): back, sync light and ⋮ always show. On phones it is one skinny line at every text size,
// and a tap shows the version, full title and word buttons. On wide screens everything shows.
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
const sizes=[['phone',{width:412,height:860},100],['small phone, large text',{width:360,height:740},150],['phone, large text',{width:412,height:860},135],['surface',{width:912,height:1368},100],['pc',{width:1440,height:900},100]];
let count=0;
await Promise.all(sizes.map(async([name,vp,zoom])=>{const touch=vp.width<500,ph=touch;
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:SHOTS?2:1,timezoneId:'America/Indiana/Indianapolis',...(touch?{hasTouch:true,isMobile:true}:{})});
  await ctx.addInitScript(([h,z])=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1');localStorage.setItem('fib_uizoom',z)},[PIN,String(zoom)]);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>r.abort());
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.setDefaultTimeout(8000);let view='start';p.on('pageerror',e=>bad.push(`${name} ${view} page error: ${e.message}`));
  await p.goto(`http://localhost:${PORT}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});
  const T=s=>p.evaluate(s=>window.__T(s),s);
  for(let k=0;k<120;k++){if(await T(`(async()=>!!(await DB.get('inspections','demo-insp-2'))&&!!(await DB.get('jobs','demo-job-1')))()`))break;await p.waitForTimeout(250)}
  await p.waitForSelector('#app .top');await p.waitForTimeout(1500);
  /* sync off on this device: gray light, and the tap only explains */
  ok(await p.locator('.top .slight').getAttribute('data-a')==='slightoff',name+': gray light when sync is off');
  await p.locator('.top .slight').click();ok(/Connect for templates only/.test(await p.locator('.overlay').first().textContent()),name+': gray light offers the templates-only connection (test version)');await p.locator('.overlay button',{hasText:'Cancel'}).click();
  await T(SETUP);const views=await T('Object.keys(VIEWS)');count=views.length;
  for(view of views){let err='';
    try{await T(`(async()=>{${view==='quote'?"S.job=await newQuote();":view==='contact'?"S.contact={k:'clients',r:{...(await DB.get('clients','demo-cl-1'))}};S.contactNew=false;":view==='job'||view==='receipt'||view==='rcptset'?"S.job=JSON.parse(JSON.stringify(await DB.get('jobs','demo-job-1')));":''}S.view='${view}';await render()})()`)}catch(e){err=e.message.split('\n')[0]}
    if(err){ok(false,`${name} ${view}: did not open: ${err}`);continue}
    await p.waitForTimeout(60);
    const look=()=>p.evaluate(()=>{const H=document.querySelector('#app .top'),R=e=>e&&e.getBoundingClientRect(),W=innerWidth,see=s=>{const e=H.querySelector(s),r=R(e);if(!r||!r.width)return false;const at=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.left>=-1&&r.right<=W+1&&!!at&&(at===e||e.contains(at))};
      const k=[...H.querySelectorAll('h1,.ver,button')].map(R).filter(r=>r.width);
      return {back:see('[data-a="back"]'),light:see('.slight'),menu:see('[data-a="barmenu"],[data-a="secmenu"]'),more:H.querySelectorAll('.topst .iconbtn:not(.histb)').length,ver:see('.ver'),btns:!H.querySelector('.topbtns')||see('.topbtns button'),act:H.querySelector('.slight').dataset.a,h:R(H).height,title:R(H.querySelector('h1')).width,
        over:k.some((a,i)=>k.some((c,j)=>j>i&&Math.min(a.right,c.right)-Math.max(a.left,c.left)>2&&Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top)>2))}});
    const r=await look(),base=r=>(r.back||view==='home')&&r.light&&r.menu&&r.more===2&&r.act==='o-sync'&&!r.over;
    ok(base(r)&&(ph?r.h<=46&&!r.ver&&r.title>20:r.ver&&r.btns&&r.h<=100),`${name} ${view}: ${JSON.stringify(r)}`);
    if(SHOTS&&zoom<150)await p.screenshot({path:`${SHOTS}/${name}-${view}.png`});
    if(ph){await p.locator('.top h1').click();const o=await look();ok(base(o)&&o.ver&&o.btns&&o.h>r.h,`${name} ${view}, opened: ${JSON.stringify(o)}`);if(SHOTS&&zoom<150)await p.screenshot({path:`${SHOTS}/${name}-${view}-open.png`});
      await p.locator('.hdtog').click();ok((await look()).h<=46,`${name} ${view}: another tap makes it skinny again`)}
  }
  /* with "Update now" in the bar: same height, everything still reachable, Undo and Redo both showing where the screen has them */
  for(view of views.filter(v=>v!=='agree')){await T(`(async()=>{UPD.on=true;S.view='${view}';await render();{const w=document.querySelector('.updnow b');if(${ph})w.style.minWidth='72px'}/* a phone with a wide font: the button is about 76 px */for(const b of document.querySelectorAll('.top .histb')){b.hidden=false;b.disabled=false}})()`);await p.waitForTimeout(40);
    const r=await p.evaluate(()=>{const H=document.querySelector('#app .top'),k=[...H.querySelectorAll('h1,.ver,button')].map(e=>e.getBoundingClientRect()).filter(r=>r.width),u=H.querySelector('.updnow').getBoundingClientRect();
      return {h:H.offsetHeight,un:[Math.round(u.width),Math.round(u.height)],title:Math.round(H.querySelector('h1').getBoundingClientRect().width),out:k.some(r=>r.left<-1||r.right>innerWidth+1),over:k.some((a,i)=>k.some((c,j)=>j>i&&Math.min(a.right,c.right)-Math.max(a.left,c.left)>2&&Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top)>2))}});
    ok(r.un[0]>=44&&r.un[1]>=43&&r.title>20&&!r.out&&!r.over&&r.h<=(ph?46:100),`${name} ${view}, update waiting: ${JSON.stringify(r)}`);if(SHOTS&&/^(sec|sched|job)$/.test(view))await p.screenshot({path:`${SHOTS}/${name}-${view}-upd.png`})}
  await T('UPD.on=false');
  /* the light follows sync while a screen stays open */
  for(const s of ['busy','bad','warn','ok']){await p.evaluate(s=>{window.__L=s},s);await T('slRefresh()');ok(await p.locator('.top .slight.'+s).count()===1,`${name}: light turns ${s} without a redraw`)}
  /* ⋮: More opens from any screen and Back returns to the same record, even when another one was opened from More */
  const at=()=>T('S.view'),tap=a=>p.locator(`.top [data-a="${a}"]`).click(),until=async v=>{for(let k=0;k<40&&await at()!==v;k++)await p.waitForTimeout(50);await p.waitForTimeout(150);return await at()===v};
  await T(`(async()=>{S.stack=[];S.view='home';S.job=JSON.parse(JSON.stringify(await DB.get('jobs','demo-job-1')));S.jobNew=false;S.jobDirty=false;return go('job')})()`);
  await tap('barmenu');ok(await until('menu'),name+': ⋮ on a job opens More');
  await T(`(async()=>{S.job=JSON.parse(JSON.stringify(await DB.get('jobs','demo-job-2')));S.insp=await DB.get('inspections','demo-insp-1')})()`);await tap('back');
  ok(await until('job')&&await T('S.job.id')==='demo-job-1',name+': Back returns to the same job');
  await T(`S.jobDirty=true`);await tap('barmenu');await p.click('.overlay [data-x=""]');ok(await at()==='job'&&await T('S.jobDirty'),name+': ⋮ asks before leaving unsaved changes');
  await tap('barmenu');await p.click('.overlay [data-x="discard"]');ok(await until('menu'),name+': Don\'t save goes on to More');await tap('barmenu');ok(await until('home'),name+': ⋮ in More closes it');
  await T(`(async()=>{S.insp=await DB.get('inspections','demo-insp-2');S.sec=1;return go('sec')})()`);
  await tap('secmenu');ok(await p.locator('#secrename').waitFor({timeout:4000}).then(()=>true,()=>false),name+': ⋮ in a section keeps the section options');await p.click('.overlay [data-more]');ok(await until('menu'),name+': and has More');
  await T(`(async()=>{S.insp=await DB.get('inspections','demo-insp-1')})()`);await tap('back');ok(await until('sec')&&await T(`S.insp.id+S.sec`)==='demo-insp-21',name+': Back returns to the same section');
  await T(`go('proof')`);await p.waitForTimeout(300);await tap('barmenu');
  if(ph){ok(await p.locator('.overlay [data-k]').count()===2,name+': ⋮ on Proofread lists Word and PDF');if(SHOTS)await p.screenshot({path:`${SHOTS}/${name}-menu-proof.png`});await p.click('.overlay [data-more]')}ok(await until('menu'),name+': More from Proofread');
  await ctx.close()}));
await b.close();srv.close();
console.log(bad.length?`${bad.length} problem(s):\n`+bad.join('\n'):`All good: version and sync light on all ${count} screens, ${sizes.length} screen sizes`);process.exit(bad.length?1:0);
