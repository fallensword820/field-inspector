// Side-by-side panels: the drag bar changes the widths, each screen remembers its own, phones have no bar.
// Run: node build-beta.mjs && node tests/side-by-side.mjs   (SHOTS=<folder> also saves screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8817,SHOTS=process.env.SHOTS||'',bad=[];
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.css':'text/css','.wasm':'application/wasm'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)bad.push(t)};
const SCREENS={
  sec:`(async()=>{S.insp=await DB.get('inspections','demo-insp-2');S.sec=0;return go('sec')})()`,
  tpl:`(async()=>{const L=(await DB.all('templates')).sort((a,b)=>JSON.stringify(b.sections).length-JSON.stringify(a.sections).length);S.tpl=JSON.parse(JSON.stringify(L[0]));S.tpl.locked=false;S.tpl.id='sbstest';S.openCmt=null;return go('tpl')})()`,
  more:`(async()=>{S.mg='device';return go('menu')})()`,
  design:`(async()=>{S.tpl=(await DB.all('templates'))[0];return go('design')})()`,
  rcptset:`go('rcptset')`};
const b=await chromium.launch();
/* [name, screen, touch, app text size] */
await Promise.all([['pc',{width:1440,height:900},false,100],['surface',{width:1368,height:912},true,135],['phone',{width:412,height:860},true,100]].map(async([name,vp,touch,zoom])=>{
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:SHOTS?2:1,timezoneId:'America/Indiana/Indianapolis',...(touch?{hasTouch:true,isMobile:name==='phone'}:{})});
  await ctx.addInitScript(([h,z])=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1');localStorage.setItem('fib_uizoom',z)},[PIN,String(zoom)]);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>r.abort());
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>bad.push(name+' page error: '+e.message));
  const T=s=>p.evaluate(s=>window.__T(s),s);
  const open=async()=>{await p.goto(`http://localhost:${PORT}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});
    for(let k=0;k<120;k++){if(await T(`(async()=>!!document.querySelector('#calbody')&&!!(await DB.get('inspections','demo-insp-2')))()`))break;/* #calbody: the app has drawn its opening screen, and won't draw it over the test's */await p.waitForTimeout(250)}
    await p.waitForSelector('#app .top');await p.waitForTimeout(1500)};
  const shot=async n=>{if(SHOTS){await p.waitForTimeout(300);await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.screenshot({path:`${SHOTS}/${name}-${n}.png`})}};
  const geo=()=>p.evaluate(()=>{const b=document.querySelector('.splitbar'),i=b.querySelector('i').getBoundingClientRect(),l=b.previousElementSibling.getBoundingClientRect(),r=b.nextElementSibling.getBoundingClientRect(),s=b.getBoundingClientRect();return {l:l.width,r:r.width,bar:s.left+s.width/2,x:i.left+i.width/2,y:i.top+i.height/2,vis:i.top>=0&&i.bottom<=innerHeight,over:document.documentElement.scrollWidth-innerWidth,gap:r.left-l.right,sw:s.width}});
  /* touch goes through real touch events, so scrolling rules (touch-action) count too */
  const cdp=await ctx.newCDPSession(p),tch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
  const drag=async dx=>{const g=await geo();if(touch){await tch('touchStart',g.x,g.y);for(let k=1;k<=8;k++)await tch('touchMove',g.x+dx*k/8,g.y+(k%2));await tch('touchEnd')}
    else{await p.mouse.move(g.x,g.y);await p.mouse.down();await p.mouse.move(g.x+dx,g.y,{steps:8});await p.mouse.up()}await p.waitForTimeout(80);return [g,await geo()]};
  const tap2=async()=>{const g=await geo();for(let k=0;k<2;k++){if(touch)await p.touchscreen.tap(g.x,g.y);else await p.mouse.click(g.x,g.y,{clickCount:k+1});if(!k)await p.waitForTimeout(120)}await p.waitForTimeout(120)};
  const atTop=()=>p.evaluate(()=>{const h=document.querySelector('#app .top').getBoundingClientRect().bottom,i=document.querySelector('.splitbar i').getBoundingClientRect().top-h;return i>=0&&i<70});
  await open();
  const kept={};
  for(const [k,go] of Object.entries(SCREENS)){
    await T(go);await p.waitForTimeout(500);const n=await p.locator('.splitbar').count(),vis=n&&await p.locator('.splitbar').isVisible();
    if(name==='phone'){ok(!vis,`phone ${k}: no drag bar`);ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`phone ${k}: no sideways scrolling`);await shot(k);continue}
    ok(vis&&n===1,`${name} ${k}: one drag bar`);if(!vis)continue;
    const g0=await geo();ok(g0.vis,`${name} ${k}: grip is on screen`);ok(await atTop(),`${name} ${k}: grip is at the top, under the header`);ok(Math.abs(g0.gap-g0.sw)<1,`${name} ${k}: the bar fills the gap`);await shot(k+'-1-normal');
    const [a,c]=await drag(90);ok(Math.abs(c.bar-a.bar-90)<4&&Math.abs(c.l-a.l-90)<4,`${name} ${k}: bar follows the drag (${Math.round(c.bar-a.bar)})`);ok(c.over<=0,`${name} ${k}: no sideways scrolling`);await shot(k+'-2-wider');
    const [,lo]=await drag(-2000);ok(lo.l>=100&&lo.l<a.l+1,`${name} ${k}: stops at the narrowest left panel (${Math.round(lo.l)})`);if(k==='sec'||k==='tpl')ok(await p.evaluate(()=>[...document.querySelectorAll('.secnavb')].every(b=>b.scrollHeight<=b.clientHeight+1)),`${name} ${k}: names fit their buttons at the narrowest`);await shot(k+'-3-narrow');
    const [,hi]=await drag(2000);if(k==='rcptset'){/* fonts differ between computers: wider letters must not push the page sideways */const st=await p.addStyleTag({content:'.dzprev *{letter-spacing:2px!important}'});ok((await geo()).over<=0,`${name} ${k}: wide letters in the preview do not push the page sideways`);await st.evaluate(e=>e.remove())}ok(hi.r>=270&&hi.over<=0,`${name} ${k}: stops at the narrowest right panel (${Math.round(hi.r)})`);await shot(k+'-4-widest');
    if(k==='sec'){/* the open section: a double tap minimizes the list, another one brings it back as wide as it was */
      const shut=()=>p.evaluate(()=>!document.querySelector('.secnav').offsetWidth);await T('(()=>{const s=SPLIT.find();SPLIT.set(s,0);SPLIT.save(s)})()');const w=(await drag(60))[1].l;await shot(k+'-5-list');
      await p.evaluate(()=>scrollTo(0,700));await p.waitForTimeout(150);const top=()=>p.evaluate(()=>{const y=document.querySelector('#app .top').getBoundingClientRect().bottom,a=window.__a&&window.__a.isConnected?window.__a:(window.__a=[...document.querySelector('main.secv').children].find(x=>x.getBoundingClientRect().bottom>y+10));return a.getBoundingClientRect().top}),y0=await top();
      await tap2();let m=await geo();ok(await shut()&&m.l===0&&m.r>g0.r+100&&m.vis&&m.over<=0,`${name} sec: double-tap minimizes the list`);ok(Math.abs(await top()-y0)<2,`${name} sec: the item on screen stays put`);await shot(k+'-6-minimized');
      await T('rerender()');await p.waitForTimeout(200);ok(await shut(),`${name} sec: stays minimized after a redraw`);await T(`(async()=>{S.sec=1;await render()})()`);ok(await shut(),`${name} sec: and in the next section`);
      await open();await T(go);await p.waitForTimeout(400);ok(await shut(),`${name} sec: and after reopening`);
      await tap2();ok(!await shut()&&Math.abs((await geo()).l-w)<1,`${name} sec: another double-tap brings it back as wide as it was`);
      await tap2();await drag(15);ok(await shut(),`${name} sec: a small nudge leaves it minimized`);await drag(170);ok(!await shut()&&(await geo()).l>120,`${name} sec: pulling the bar out brings it back too`);await T('rerender()');await p.waitForTimeout(200);ok(!await shut(),`${name} sec: and it stays`);
      if(!touch){await p.focus('.splitbar');await p.keyboard.press('Enter');const a=await shut();await p.keyboard.press('Enter');ok(a&&!await shut(),`${name} sec: Enter on the bar does the same`)}
      await T('(()=>{const s=SPLIT.find();SPLIT.set(s,0);SPLIT.save(s)})()')}
    else await tap2();const r=await geo();ok(Math.abs(r.l-g0.l)<1,`${name} ${k}: back to normal width`);ok(await T('uiZoom()')===zoom,`${name} ${k}: the double-tap pressed nothing else`);
    const d=k==='sec'?120:60;kept[k]=(await drag(d))[1].l;
    await T('rerender()');await p.waitForTimeout(200);ok(Math.abs((await geo()).l-kept[k])<1,`${name} ${k}: width stays after a redraw`)}
  if(name!=='phone'){
    await open();for(const [k,go] of Object.entries(SCREENS)){await T(go);await p.waitForTimeout(400);ok(Math.abs((await geo()).l-kept[k])<1,`${name} ${k}: own width remembered after reopening`)}
    await T(SCREENS.sec);await p.waitForTimeout(300);await p.evaluate(()=>scrollTo(0,700));await p.waitForTimeout(200);ok((await geo()).vis,`${name}: grip stays in view while scrolling`);ok(await atTop(),`${name}: grip stays just under the header while scrolling`);await shot('sec-5-scrolled');
    if(touch){/* an up-down swipe that starts on the bar still scrolls the page and leaves the width alone */
      await p.evaluate(()=>scrollTo(0,0));const g=await geo(),y=g.y+230;await tch('touchStart',g.x,y);for(let k=1;k<=10;k++){await tch('touchMove',g.x+k%2,y-k*25);await p.waitForTimeout(16)}await tch('touchEnd');await p.waitForTimeout(500);
      ok(await p.evaluate(()=>scrollY>50),`${name}: swiping up on the bar scrolls`);ok(Math.abs((await geo()).l-g.l)<1,`${name}: and does not change the width`)}
    else{await p.focus('.splitbar');const g=await geo();await p.keyboard.press('ArrowRight');const h=await geo();ok(Math.abs(h.l-g.l-20)<1,`${name}: arrow keys move the bar`);await p.keyboard.press('Home');ok((await geo()).l<h.l,`${name}: Home goes back to normal`);
      await drag(300);await p.setViewportSize({width:1010,height:800});await p.waitForTimeout(200);const s=await geo();ok(s.r>=419&&s.over<=0,`${name}: a smaller window keeps the right panel usable (${Math.round(s.r)})`);
      await p.setViewportSize({width:800,height:800});await p.waitForTimeout(200);ok(!await p.locator('.splitbar').isVisible(),`${name}: a narrow window goes back to one column`)}}
  await ctx.close()}));
await b.close();srv.close();if(bad.length){console.log('\nFAILED:\n'+bad.join('\n'));process.exit(1)}console.log('\nAll side-by-side checks passed');
