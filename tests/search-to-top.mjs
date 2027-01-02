// Tapping a comment search on a touch screen moves it under the header, with its matches above the on-screen keyboard (simulated here).
// Run: node build-beta.mjs && node tests/search-to-top.mjs   (SHOTS=<folder> also saves screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8857,SHOTS=process.env.SHOTS||'',bad=[];
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)bad.push(t)};
const b=await chromium.launch();
/* [name, screen, touch, keyboard height] */
await Promise.all([['phone',{width:412,height:860},true,340],['tablet',{width:912,height:1200},true,420],['surface',{width:1368,height:912},true,380],['pc',{width:1280,height:860},false,0]].map(async([name,vp,touch,KB])=>{
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:SHOTS?2:1,...(touch?{hasTouch:true,isMobile:true}:{})});
  await ctx.addInitScript(h=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1')},PIN);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>r.abort());
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  /* A test browser has no on-screen keyboard: shrink the visible part like Chrome on Android does, and draw a gray box where it would be */
  await ctx.addInitScript(()=>{let k=0;const g=Object.getOwnPropertyDescriptor(VisualViewport.prototype,'height').get;Object.defineProperty(visualViewport,'height',{get(){return g.call(visualViewport)-k}});
    window.__kb=n=>{k=n;let e=document.getElementById('fakekb');if(!e){e=document.createElement('div');e.id='fakekb';e.style.cssText='position:fixed;left:0;right:0;bottom:0;background:#3c4043;color:#fff;z-index:99;display:flex;align-items:center;justify-content:center;font:16px sans-serif';e.textContent='phone keyboard';document.documentElement.append(e)}e.style.height=n+'px';e.hidden=!n;e.style.display=n?'flex':'none';visualViewport.dispatchEvent(new Event('resize'))}});
  const p=await ctx.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>bad.push(name+' page error: '+e.message));
  await p.goto(`http://localhost:${PORT}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});
  const T=s=>p.evaluate(s=>window.__T(s),s),shot=async n=>{if(SHOTS){await p.waitForTimeout(400);await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.screenshot({path:`${SHOTS}/${n}-${name}.png`})}};
  for(let k=0;k<120;k++){if(await T(`(async()=>!!document.querySelector('#calbody')&&!!(await DB.get('inspections','demo-insp-2')))()`))break;/* #calbody: the app has drawn its opening screen, and won't draw it over the test's */await p.waitForTimeout(250)}
  const L=(n,x)=>JSON.stringify(Array.from({length:n},(_,k)=>({t:(k%2?'The trim was loose ':'The siding was cracked ')+x+' '+(k+1)+'. Recommend repair by a qualified contractor.'})));
  await T(`(async()=>{const i=S.insp=await DB.get('inspections','demo-insp-2'),s=i.sections[0];
    s.items=[{id:'qa',name:'Exterior Trim',comments:${L(24,'a')}},{id:'qb',name:'Gutters',comments:${L(24,'b')}}].map(x=>({photos:[],picked:[],notes:'',...x}));
    i.sections=[s];S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.sec=0;S.view='sec';OPEN.clear();OPEN.add('qa');OPEN.add('qb');await render()})()`);
  const geo=k=>p.evaluate(k=>{const q=document.querySelector(`[data-isearch="${k}"]`),c=q.closest('details').querySelector('.cbody>.chips'),r=c.getBoundingClientRect();return {q:q.getBoundingClientRect().top,hd:document.querySelector('#app .top').getBoundingClientRect().bottom,t:r.top,b:r.bottom,more:c.scrollHeight>c.clientHeight+1,y:scrollY,vis:visualViewport.height}},k);
  const tap=async l=>{if(touch)await l.tap();else await l.click()};
  /* both items, the last one is at the very end of the page */
  for(const k of ['qa','qb']){
    const q=p.locator(`[data-isearch="${k}"]`);await p.evaluate(k=>scrollBy(0,document.querySelector(`[data-isearch="${k}"]`).getBoundingClientRect().top-innerHeight*.45),k);await p.waitForTimeout(300);
    const g0=await geo(k);await tap(q);await p.waitForTimeout(250);
    if(!touch){const g=await geo(k);ok(Math.abs(g.y-g0.y)<1,name+': with a mouse the page stays put');continue}
    await p.evaluate(n=>__kb(n),KB);await p.waitForTimeout(200);let g=await geo(k);
    ok(g.q>=g.hd&&g.q<g.hd+14,`${name} ${k}: the search bar is right under the header (${Math.round(g.q)}, header ends ${Math.round(g.hd)})`);
    ok(g.b<=g.vis,`${name} ${k}: the list ends above the keyboard (${Math.round(g.b)} / ${g.vis})`);ok(g.more&&g.b-g.t>200,`${name} ${k}: and scrolls inside (${Math.round(g.b-g.t)} high)`);
    await q.pressSequentially('trim loose');await p.waitForTimeout(200);await shot('search-'+k);g=await geo(k);
    ok(g.q<g.hd+14&&g.b<=g.vis,name+' '+k+': stays there while typing');
    await q.fill(`trim ${k[1]} 24`);await p.waitForTimeout(200);g=await geo(k);ok(g.q<g.hd+14&&g.q>=g.hd,name+' '+k+': also with one match left');
    const chip=p.locator(`[data-det="${k}"] .cbody .chip:visible`).first();await chip.tap();await p.waitForTimeout(150);await p.evaluate(()=>__kb(0));await p.waitForTimeout(700);
    ok(await T(`S.insp.sections[0].items.find(x=>x.id==='${k}').picked.length`)===1,name+' '+k+': tapping the match picks it');
    g=await geo(k);ok(g.q>0&&g.q<vp.height,name+' '+k+': the item is still on the screen after');
  }
  if(touch){await p.evaluate(()=>{document.activeElement.blur();scrollTo(0,0)});await p.waitForTimeout(700);ok(!await p.evaluate(()=>document.documentElement.classList.contains('sup')),name+': no empty space left under the page')}
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+': no sideways scrolling');
  /* Edit template */
  if(touch){await T(`(async()=>{const t=(await DB.all('templates'))[0];window.__tid=t.id;S.tpl=JSON.parse(JSON.stringify(t));const s=S.tpl.sections[0];s.items[0].comments=${L(20,'t')};S.openCmt='0:0';S.stack=[{view:'home',sec:0}];S.view='tpl';await render()})()`);await p.waitForTimeout(500);
    const ids=await p.evaluate(()=>{/* only what holds these searches: opening the whole template at once keeps a slow computer laying out for seconds */for(const x of [document.querySelector('#app [data-tsearch]'),document.querySelector('#app [data-tcq]')])for(let d=x&&x.closest('details');d;d=d.parentElement.closest('details'))d.open=true;const q=[...document.querySelectorAll('#app [data-tsearch],#app [data-tcq]')].filter(x=>x.getClientRects().length);return [q.find(x=>x.dataset.tsearch!==undefined),q.find(x=>x.dataset.tcq!==undefined)].map(x=>x&&x.id)});
    /* The page sizes its boxes as they come on screen and shifts while it does (with or without this feature). A tap then lands on the button
       that slid under it, so wait until the search has stayed in one place, and bring it back if it slid away */
    const still=async id=>{let last=NaN,n=0;for(let k=0;k<80&&n<5;k++){const y=await p.evaluate(id=>{const e=document.getElementById(id),y=e.getBoundingClientRect().top;if(y<120||y>innerHeight*.7){scrollBy(0,y-innerHeight*.45);return -1}return y},id);n=Math.abs(y-last)<1?n+1:0;last=y;await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,80))))}};
    for(const id of ids){ok(!!id,name+': Edit template has the search');if(!id)continue;const q=p.locator('#'+id);await p.evaluate(id=>scrollBy(0,document.getElementById(id).getBoundingClientRect().top-innerHeight*.45),id);await still(id);await q.tap();await p.waitForTimeout(250);await p.evaluate(n=>__kb(n),KB);await q.pressSequentially('trim');await p.waitForTimeout(250);
      const g=await p.evaluate(id=>({q:document.getElementById(id).getBoundingClientRect().top,hd:document.querySelector('#app .top').getBoundingClientRect().bottom}),id);ok(g.q>=g.hd&&g.q<g.hd+14,`${name}: Edit template, ${id.slice(0,3)} under the header (${Math.round(g.q)} / ${Math.round(g.hd)})`);await shot('tpl-'+id.slice(0,3));await p.evaluate(()=>{document.activeElement.blur();__kb(0)});await p.waitForTimeout(600)}}
  await ctx.close()}));
await b.close();srv.close();console.log(bad.length?`${bad.length} problem(s):\n`+bad.join('\n'):'All good');process.exit(bad.length?1:0);
