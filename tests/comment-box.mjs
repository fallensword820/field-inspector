// Comment list boxes: same size while the page scrolls, scroll inside, drag bar and Bigger button, scroll spot kept when a comment is checked.
// Run: node build-beta.mjs && node tests/comment-box.mjs   (SHOTS=<folder> also saves screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8851,SHOTS=process.env.SHOTS||'',bad=[];
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.css':'text/css','.wasm':'application/wasm'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)bad.push(t)};
const b=await chromium.launch();
/* A browser without a real address bar can't show it hiding, so the rule itself is checked: nothing that follows the address bar (--vh, vh, dvh) */
const rule=(readApp().match(/\.cbody>\.chips\{[^}]*\}/)||[''])[0];ok(/--svh/.test(rule)&&!/--vh|\d(d|l)?vh/.test(rule),'the box height does not follow the address bar');
ok(/@supports\(height:1svh\)\{:root\{--svh:calc\(1svh/.test(readApp()),'--svh is the steady screen height');
/* [name, screen, touch, app text size] */
await Promise.all([['phone',{width:412,height:860},true,100],['tablet',{width:1280,height:720},true,135],['pc',{width:1440,height:900},false,100]].map(async([name,vp,touch,zoom])=>{
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:SHOTS?2:1,timezoneId:'America/Indiana/Indianapolis',...(touch?{hasTouch:true,isMobile:name==='phone'}:{})});
  await ctx.addInitScript(([h,z])=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1');localStorage.setItem('fib_uizoom',z)},[PIN,String(zoom)]);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>r.abort());
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>bad.push(name+' page error: '+e.message));
  await p.goto(`http://localhost:${PORT}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});
  const T=s=>p.evaluate(s=>window.__T(s),s),shot=async n=>{if(SHOTS){await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.screenshot({path:`${SHOTS}/${name}-${n}.png`})}};
  for(let k=0;k<120;k++){if(await T(`(async()=>!!document.querySelector('#calbody')&&!!(await DB.get('inspections','demo-insp-2')))()`))break;/* #calbody: the app has drawn its opening screen, and won't draw it over the test's */await p.waitForTimeout(250)}
  /* let the start-up screen finish drawing first, or it can replace the editor */
  await p.waitForSelector('#app .top');await p.waitForTimeout(1500);
  await T(`(async()=>{const C=(t,k)=>({t,color:'blue',hl:'yellow',uses:k<3?1:0});const L=n=>Array.from({length:n},(_,k)=>C('Comment '+(k+1)+': the front sidewalk had cracks that can present a trip hazard. Repair as needed.',k));const i=await DB.get('inspections','demo-insp-2');
    i.sections=[{id:'zz',name:'Grounds',base:'Grounds',items:[{id:'a',name:'Driveway',mats:[],comments:L(14)},{id:'b',name:'Sidewalks',mats:[],comments:L(20)},{id:'c',name:'Fence',mats:[],comments:L(1)}].map(x=>({...newItem(x),id:x.id}))}];await DB.put('inspections',i);localSet('cmtorder','mine');S.stack=[];S.insp=await DB.get('inspections',i.id);for(const x of i.sections[0].items)OPEN.add(x.id);await go('sec',{sec:0})})()`);
  await p.waitForSelector('#app .cbody .chip');await p.waitForTimeout(400);
  const geo=k=>p.evaluate(k=>{const d=document.querySelector(`#app details[data-det="${k}"]`),c=d.querySelector('.chips'),g=d.querySelector('.cbgrip'),i=g.querySelector('i').getBoundingClientRect(),r=c.getBoundingClientRect();return {h:r.height,top:r.top,bot:r.bottom,st:c.scrollTop,bar:!g.hidden,x:i.left+i.width/2,y:i.top+i.height/2,ih:i.height,txt:g.textContent,over:document.documentElement.scrollWidth-innerWidth}},k);
  const see=async(k,y)=>{for(let n=0;n<3;n++)await p.evaluate(([k,y])=>scrollBy(0,document.querySelector(`#app details[data-det="${k}"] .cbgrip`).getBoundingClientRect().top-y),[k,y]);await p.waitForTimeout(150)};
  const cdp=await ctx.newCDPSession(p),tch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
  const drag=async(k,dy)=>{const g=await geo(k);if(touch){await tch('touchStart',g.x,g.y);for(let n=1;n<=8;n++)await tch('touchMove',g.x,g.y+dy*n/8);/* a finger rests before it lifts; without this the browser takes it for a flick and eats the next tap */await p.waitForTimeout(150);await tch('touchMove',g.x,g.y+dy);await tch('touchEnd')}else{await p.mouse.move(g.x,g.y);await p.mouse.down();await p.mouse.move(g.x,g.y+dy,{steps:8});await p.mouse.up()}await p.waitForTimeout(150);return [g,await geo(k)]};
  const near=(a,b,t,m=2)=>ok(Math.abs(a-b)<=m,`${name}: ${t} (${Math.round(a)} / ${Math.round(b)})`);
  const n0=await geo('b');ok(n0.bar&&n0.ih>=40&&/Bigger/.test(n0.txt),name+': a long list has the bar');ok(!(await geo('c')).bar,name+': a list that fits has no bar');
  await see('b',vp.height*.6);await shot('1-normal');
  await p.evaluate(()=>scrollBy(0,250));await p.waitForTimeout(200);near((await geo('b')).h,n0.h,'same size after the page scrolls');
  /* scroll inside, then check a comment: the list stays where it was */
  await see('b',vp.height*.6);await p.evaluate(()=>{document.querySelector('#app details[data-det="b"] .chips').scrollTop=500});const s0=await geo('b');ok(s0.st>300,name+': the list scrolls inside the box');
  await T(`document.querySelectorAll('#app details[data-det="b"] .chip')[12].click()`);await p.waitForTimeout(500);const s1=await geo('b');near(s1.st,s0.st,'checking a comment keeps the list where it was');near(s1.h,s0.h,'and the box size');
  await see('b',vp.height*.6);const [a,c]=await drag('b',90);near(c.h-a.h,90,'the box follows the drag',4);near(c.y,a.y+90,'the bar stays under the finger',4);ok(c.over<=0,name+': no sideways scrolling');near((await geo('a')).h,c.h,'other comment boxes get the same size');await shot('2-dragged');
  await T('rerender()');await p.waitForTimeout(200);near((await geo('b')).h,c.h,'the size stays after a redraw');
  await see('b',vp.height*.7);const [,lo]=await drag('b',-2000);ok(lo.h>=125*zoom/100&&lo.h<c.h,`${name}: stops at the smallest box (${Math.round(lo.h)})`);
  const tapBig=async()=>{const q=p.locator('#app details[data-det="b"] .cbbig');if(touch)await q.tap();else await q.click();await p.waitForTimeout(250)};
  await tapBig();near((await geo('b')).h,n0.h,'Normal size goes back');
  await tapBig();const big=await geo('b');ok(big.h>n0.h*1.2,`${name}: Bigger makes it bigger (${Math.round(n0.h)} to ${Math.round(big.h)})`);ok(big.h<=vp.height*.8+2,name+': but leaves some page to scroll with');const R=await p.evaluate(()=>({t:document.querySelector('#app .top').getBoundingClientRect().bottom,b:document.querySelector('#app .stickybar').getBoundingClientRect().top}));ok(big.top>=R.t-1&&(name==='tablet'||big.y+20<=R.b),name+': the bigger box starts under the header'+(name==='tablet'?'':' and its bar is above the bottom buttons'));await shot('3-bigger');
  await p.reload();await p.waitForFunction(()=>!!window.__T);await p.waitForSelector('#app .top');await p.waitForTimeout(1500);await T(`(async()=>{S.insp=await DB.get('inspections','demo-insp-2');OPEN.add('b');await go('sec',{sec:0})})()`);await p.waitForTimeout(400);near((await geo('b')).h,big.h,'remembered after reopening the app');
  await ctx.close()}));
await b.close();srv.close();console.log(bad.length?`${bad.length} problem(s):\n`+bad.join('\n'):'All good');process.exit(bad.length?1:0);
