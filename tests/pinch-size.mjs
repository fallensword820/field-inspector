// Pinching the screen changes "Size of text and buttons"; photos and report pages keep the browser's own zoom; Schedule swipes still work.
// Run: node build-beta.mjs && node tests/pinch-size.mjs   (SHOTS=<folder> also saves screenshots; ONLY=phone or ONLY=tablet runs one)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=0,SHOTS=process.env.SHOTS||'',bad=[];
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));const AT=srv.address().port;
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)bad.push(t)};
const b=await chromium.launch();
for(const [name,vp,mobile] of [['phone',{width:412,height:860},true],['tablet',{width:1280,height:860},false]].filter(x=>!process.env.ONLY||x[0]===process.env.ONLY)){
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:SHOTS?2:1,hasTouch:true,isMobile:mobile});
  await ctx.addInitScript(h=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1')},PIN);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>r.abort());
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>bad.push(name+' page error: '+e.message));
  await p.goto(`http://localhost:${AT}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});
  const T=s=>p.evaluate(s=>window.__T(s),s),wait=ms=>p.waitForTimeout(ms),shot=async n=>{if(SHOTS)await p.screenshot({path:`${SHOTS}/${n}-${name}.png`})};
  for(let k=0;k<120;k++){if(await T(`(async()=>!!document.querySelector('#calbody')&&!!(await DB.get('inspections','demo-insp-2')))()`))break;/* #calbody: the app has drawn its opening screen, and won't draw it over the test's */await wait(250)}
  const cdp=await ctx.newCDPSession(p),send=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y],id)=>({x,y,id}))});
  // Real touches, two fingers one above the other around (x,y), from a to b px apart
  const pinch=async(a,z,{x=vp.width/2,y=430,hold}={})=>{const at=d=>[[x,y-d/2],[x,y+d/2]];await send('touchStart',[at(a)[0]]);await send('touchStart',at(a));
    for(let k=1;k<=12;k++){await send('touchMove',at(a+(z-a)*k/12));await wait(16)}if(hold)await hold();await send('touchEnd',[]);await wait(120)};
  const size=()=>p.evaluate(()=>[+(localStorage.getItem('fib_uizoom')||100),Math.round(document.documentElement.style.zoom*100),visualViewport.scale]);
  const setSize=z=>T(`(()=>{localSet('uizoom','${z}');applyZoom()})()`);
  const go=s=>T(`(async()=>{S.insp=await DB.get('inspections','demo-insp-2');S.stack=[{view:'home',sec:0}];S.sec=0;S.view='${s}';OPEN.clear();await render()})()`);
  const is=(q,z)=>q[0]===z&&q[1]===z&&Math.abs(q[2]-1)<.01;

  // the first start still opens the Schedule by itself: wait for it
  await p.waitForSelector('#calbody');await wait(800);await go('sec');await wait(300);await p.evaluate(()=>{/* the test-only switch pushes the page down */const c=document.querySelector('.pkpseg');if(c)c.closest('.card').remove();scrollTo(0,600)});await wait(100);await shot('1-before');
  const mid=()=>p.evaluate(()=>{const e=window.__mk;const r=e.getBoundingClientRect();return r.top+r.height/2});
  await p.evaluate(x=>{/* a button or line of text, not the gap between them: there the whole item card would be measured */for(let y=430;y<600;y+=6){window.__mk=document.elementFromPoint(x,y);if(window.__mk.getBoundingClientRect().height<150)break}},vp.width/2);
  const at=await p.evaluate(()=>{const r=window.__mk.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}}),y0=await mid();
  await pinch(150,250,{...at,hold:async()=>{await wait(50);ok(await p.locator('#pinchtip').innerText()==='Size '+(await size())[0]+'%',name+': the new size shows while pinching');await shot('2-pinching')}});
  let q=await size();ok(q[0]>100&&is(q,q[0]),name+': spreading two fingers makes it bigger ('+q+')');
  ok(Math.abs(await mid()-y0)<50,name+': what is between the fingers stays there ('+Math.round(await mid()-y0)+' px)');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+': nothing runs off the side');
  await pinch(120,420,at);ok(is(await size(),150),name+': stops at the biggest size');
  await pinch(420,100);await pinch(420,100);ok(is(await size(),80),name+': pinching together goes down to the smallest ('+await size()+')');await wait(1500);await shot('3-smallest');
  ok(!await p.locator('#pinchtip').count(),name+': the size note goes away');
  await setSize(100);await pinch(200,215);ok(is(await size(),100),name+': resting or scrolling two fingers changes nothing');

  // Pop-up box
  await T(`void ask('Delete this?')`);await wait(200);await pinch(150,250);q=await size();ok(q[0]>100&&is(q,q[0]),name+': works in a pop-up box');
  await p.evaluate(()=>document.querySelectorAll('.overlay').forEach(x=>x.remove()));await setSize(100);

  // Setting: card follows, on/off
  await T(`(async()=>{S.stack=[{view:'home',sec:0}];mgOpen('device')})()`);await p.waitForSelector('[data-pinch]');
  await pinch(150,205);q=await size();ok(q[0]>100&&await p.locator('[data-uizpct]').innerText()===q[0]+'%'&&await p.locator('[data-a="uiz"].on').innerText()===q[0]+'%',name+': the setting shows the pinched size');
  await setSize(100);await T('rerender()');await p.locator('[data-pinch]').scrollIntoViewIfNeeded();await wait(1500);await shot('4-setting');
  await p.locator('[data-pinch]').uncheck();await T('rerender()');ok(!await p.locator('[data-pinch]').isChecked(),name+': can be turned off');
  await pinch(150,300);q=await size();ok(q[0]===100&&(!mobile||q[2]>1.1),name+': off: the pinch zooms the screen as before ('+q+')');
  await pinch(420,100);await pinch(420,100);await p.locator('[data-pinch]').check();await T('rerender()');

  // Photo markup and report pages keep the browser's zoom / drawing
  await T(`(async()=>{const cv=document.createElement('canvas');cv.width=400;cv.height=300;cv.getContext('2d').fillRect(0,0,400,300);await DB.put('photos',{id:'pz1',blob:await new Promise(r=>cv.toBlob(r,'image/jpeg',.8)),inspectionId:'demo-insp-2'});void openMarkup({id:'x'},'pz1')})()`);
  await p.waitForSelector('.mk canvas');await pinch(120,260);q=await size();ok(q[0]===100,name+': photo markup: size stays');
  await p.locator('.mk [data-cancel]').click();await wait(200);
  for(const v of ['proof','report']){await go(v);await p.waitForSelector('main .paper');await wait(600);await pinch(150,300);q=await size();ok(q[0]===100&&(!mobile||q[2]>1.1),name+': '+v+': the pinch zooms in on the page ('+q+')');
    if(v==='report'&&mobile){await go('sec');await wait(200);await pinch(420,300);q=await size();ok(is(q,100),name+': still zoomed in from the report: a pinch zooms back out first ('+q+')')}
    else{await pinch(420,100);await pinch(420,100)}}

  // Every screen: a pinch changes the size, except where a report page, receipt or agreement is what you look at
  await setSize(100);const zoomers=['report','proof','receipt'],got=[],failed=[];
  await T(`(async()=>{S.stack=[{view:'home',sec:0}];S.insp=await DB.get('inspections','demo-insp-2');S.sec=0;S.cid=S.insp.id;S.tpl=await DB.get('templates','tpl-master')||(await DB.all('templates'))[0]})()`);
  for(const v of await T('Object.keys(VIEWS)')){try{await T(`(async()=>{${v==='quote'?"S.job=await newQuote();":v==='contact'?"S.contact={k:'clients',r:{...(await DB.get('clients','demo-cl-1'))}};S.contactNew=false;":['job','receipt','rcptset'].includes(v)?"S.job=JSON.parse(JSON.stringify(await DB.get('jobs','demo-job-1')));":''}S.view='${v}';await render()})()`)}catch(e){failed.push(v+': '+e.message.split('\n')[0]);continue}
    await wait(30);if(!await p.evaluate(()=>document.documentElement.classList.contains('pinchsz')))got.push(v)}
  ok(!failed.length,name+': every screen opened '+failed);console.log('     normal zoom on:',got.join(', '));ok(got.every(v=>zoomers.includes(v))&&zoomers.every(v=>got.includes(v)),name+': only the page screens keep the normal zoom');

  // Edit template: every built-in template, and with the fingers on a box to type in (Jacob 2026-12-23: it magnified there)
  for(const id of await T(`(async()=>(await DB.all('templates')).map(t=>t.id))()`)){await setSize(100);await T(`(async()=>{S.tpl=await DB.get('templates','${id}');S.view='tpl';await render()})()`);await wait(150);await p.evaluate(()=>scrollTo(0,500));
    await pinch(150,250);q=await size();ok(q[0]>100&&is(q,q[0]),name+': Edit template '+id+': pinch changes the size ('+q+')')}
  if(await p.locator('.rte').count()){await setSize(100);const r=await p.evaluate(()=>{const e=document.querySelector('.rte');for(let d=e.closest('details');d;d=d.parentElement.closest('details'))d.open=true;e.scrollIntoView({block:'center'});e.focus();const q=e.getBoundingClientRect();return {x:q.left+q.width/2,y:q.top+q.height/2}});
    await pinch(150,250,r);q=await size();ok(q[0]>100&&is(q,q[0]),name+': Edit template: also while typing in the overview text ('+q+')')}else ok(false,name+': Edit template has no .rte box to check');
  await setSize(100);await T(`(async()=>{S.tpl=await DB.get('templates','tpl-master');await render()})()`);await p.evaluate(()=>scrollTo(0,700));await wait(1500);await shot('6-template-before');await pinch(150,205,{hold:async()=>{await wait(60);await shot('7-template-pinching')}});
  await setSize(100);

  // Schedule: pinch does not swipe, swipe still does
  for(const mode of ['day','week']){await T(`(async()=>{S.stack=[{view:'home',sec:0}];S.view='sched';await render();if(S.cal){S.cal.mode='${mode}'}await render()})()`);await wait(500);
    const day=()=>T(`S.cal.day`),d0=await day(),at=()=>p.evaluate(x=>{const e=document.querySelector('#calbody');scrollTo(0,0);scrollTo({top:e.getBoundingClientRect().top-200,behavior:'instant'});const y=[450,500,400,550].find(y=>[x-110,x+100].every(x=>document.elementFromPoint(x,y).closest('#calbody')));return y||-1},vp.width/2);let y=await at();
    // first finger moves sideways a little, then the second lands
    const cx=vp.width/2;await send('touchStart',[[cx,y]]);await send('touchMove',[[cx+18,y]]);await send('touchMove',[[cx+30,y]]);await send('touchStart',[[cx+30,y],[cx-70,y]]);
    for(let k=1;k<=10;k++){await send('touchMove',[[cx+30+k*4,y],[cx-70-k*4,y]]);await wait(16)}await send('touchEnd',[]);await wait(700);
    q=await size();ok(q[0]>100&&is(q,q[0])&&await day()===d0,name+': Schedule '+mode+': pinch resizes and stays on the day ('+q+')');ok(await p.evaluate(()=>[...document.querySelectorAll('.stickybar .btn')].every(b=>b.getBoundingClientRect().right<=innerWidth)),name+': Schedule '+mode+': bottom buttons all fit at that size');if(mode==='week')await shot('5-schedule');await setSize(100);await wait(200);y=await at();
    ok(await p.evaluate(()=>{const s=document.querySelector('#calbody .tgstrip'),x=s.getBoundingClientRect(),q=s.parentNode.getBoundingClientRect();return Math.abs(q.left-x.left-q.width)<3}),name+': Schedule '+mode+': nothing left half swiped');
    await send('touchStart',[[cx+100,y]]);for(let k=1;k<=10;k++){await send('touchMove',[[cx+100-k*24,y]]);await wait(16)}await send('touchEnd',[]);await wait(900);
    ok(await day()!==d0,name+': Schedule '+mode+': one-finger swipe still changes the day')}
  await ctx.close()}
await b.close();srv.close();console.log(bad.length?'\nFAILED:\n'+bad.join('\n'):'\nall good');process.exit(bad.length?1:0);
