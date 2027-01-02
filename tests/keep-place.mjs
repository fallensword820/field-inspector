// A restart of the app (swipe-down refresh, Update now, Android closing it) must not lose the inspector's place, photos or typing; Back closes an open box first.
// Run: node build-beta.mjs && node tests/keep-place.mjs   (SHOTS=<folder> also saves tablet, phone and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8823,SHOTS=process.env.SHOTS||'',bad=[];
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)bad.push(t)};
const b=await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
/* the three sizes run side by side */
await Promise.all([['tablet',{width:912,height:1368},true],['phone',{width:412,height:860},true],['pc',{width:1280,height:860},false]].map(async([name,vp,touch])=>{
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:SHOTS?2:1,permissions:['camera'],...(touch?{hasTouch:true,isMobile:true}:{})});
  await ctx.addInitScript(h=>{localStorage.setItem('fib_roll','off');localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1')},PIN);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>r.abort());
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.setDefaultTimeout(10000);p.on('pageerror',e=>bad.push(name+' page error: '+e.message));
  const T=s=>p.evaluate(s=>window.__T(s),s),W=ms=>p.waitForTimeout(ms),view=()=>T('S.view');
  const up=async()=>{await p.waitForFunction(()=>!!window.__T&&!!document.querySelector('#app .top')&&window.__T('PLACE.on'),null,{timeout:120000});await W(1000)};
  await p.goto(`http://localhost:${PORT}/beta/`);await up();
  for(let k=0;k<120;k++){if(await T(`(async()=>!!document.querySelector('#calbody')&&!!(await DB.get('inspections','demo-insp-2')))()`))break;await W(250)}
  const restart=async()=>{await p.reload();await up()};
  ok(await view()==='sched',name+': the app still opens on the Schedule');
  ok(await p.evaluate(()=>[document.documentElement,document.body].every(e=>getComputedStyle(e).overscrollBehaviorY==='none')),name+': swiping down does not refresh the page');
  await T(`(async()=>{S.insp=await DB.get('inspections','demo-insp-2');await go('insp');S.sec=S.insp.sections.findIndex(s=>s.items.length>3);await go('sec')})()`);
  const n0=await T('S.sec'),ids=JSON.parse(await T('JSON.stringify(S.insp.sections[S.sec].items.map(x=>x.id))'));
  const top=id=>p.evaluate(id=>Math.round(document.getElementById('it_'+id).getBoundingClientRect().top),id);
  await p.evaluate(id=>scrollBy(0,document.getElementById('it_'+id).getBoundingClientRect().top-90),ids[2]);await W(500);const y0=await top(ids[2]);
  /* typed notes, then a restart */
  await T(`(()=>{const it=findItem('${ids[2]}');it.notes='Typed just before';saveInspSoon()})()`);await W(700);
  await restart();if(SHOTS)await p.screenshot({path:`${SHOTS}/1-back-in-place-${name}.png`});
  ok(await view()==='sec'&&await T('S.sec')===n0&&await T('S.insp.id')==='demo-insp-2',name+': after a restart the same section is open');
  const y1=await top(ids[2]);ok(Math.abs(y1-y0)<=3,`${name}: at the same item (${y0} / ${y1})`);
  ok(await T(`findItem('${ids[2]}').notes`)==='Typed just before',name+': typed notes are there');
  /* Back button: a box first, then the screens in order */
  await T(`void ask('Test box')`);await p.evaluate(()=>history.back());await W(500);
  ok(await p.locator('.overlay').count()===0&&await view()==='sec',name+': Back closes an open box and stays in the section');
  await T(`void ask('Test box')`);await p.locator('.overlay [data-x="0"]').click();
  await p.evaluate(()=>history.back());await W(500);ok(await view()==='insp',name+': Back then goes to the inspection');
  await p.locator('#app .top [data-a="back"]').click();await W(500);ok(await view()==='sched',name+': then to the Schedule');
  await restart();ok(await view()==='sched',name+': he left the inspection himself, so a restart opens the Schedule');
  /* camera photos not confirmed with Done yet */
  const cam=async()=>{await T(`void openCamera(findItem('${ids[1]}'))`);await p.waitForSelector('.mk video');await p.waitForFunction(()=>document.querySelector('.mk video').videoWidth>0)};
  const cnt=()=>T(`(findItem('${ids[1]}').photos||[]).length`),left=()=>T(`(async()=>{await SHOTS.q;return (await DB.all('settings')).filter(x=>x.id.startsWith('_shot-')).length})()`);
  await T(`(async()=>{S.insp=await DB.get('inspections','demo-insp-2');await go('insp');S.sec=${n0};await go('sec')})()`);const c0=await cnt();
  await cam();for(let k=1;k<=2;k++){await p.click('.mk [data-shoot]');await p.waitForFunction(k=>document.querySelector('.mk [data-done]').textContent.includes(k)&&document.querySelectorAll('.mk [data-strip] img').length===k,k)}
  ok(await left()===2,name+': each photo is stored as it is taken');await restart();
  ok(await view()==='sec'&&await cnt()===c0+2&&await left()===0,name+': photos taken before Done are put back on the item');
  ok(await T(`(async()=>{for(const id of findItem('${ids[1]}').photos.slice(-2)){const r=await DB.get('photos',id);if(!r||!r.blob||!r.blob.size)return false}return true})()`),name+': and they open');
  await cam();await p.click('.mk [data-shoot]');await p.waitForFunction(()=>/1/.test(document.querySelector('.mk [data-done]').textContent));await p.click('.mk [data-done]');await W(700);
  ok(await cnt()===c0+3&&await left()===0,name+': Done adds a photo once');await restart();ok(await cnt()===c0+3,name+': and not again after a restart');
  await cam();await p.click('.mk [data-shoot]');await p.waitForFunction(()=>/1/.test(document.querySelector('.mk [data-done]').textContent));await p.evaluate(()=>history.back());await p.locator('.overlay [data-x="1"]').click();await W(400);
  ok(await p.locator('.mk').count()===0&&await cnt()===c0+3&&await left()===0&&await view()==='sec',name+': Back in the camera asks before discarding, and discarded photos stay gone');
  /* a comment half typed */
  await p.evaluate(id=>document.querySelector(`[data-a="addcmt"][data-item="${id}"]`).click(),ids[1]);await p.fill('#newcmt','Flashing was loose at the');await restart();await p.waitForSelector('#newcmt');await W(300);
  ok(await p.inputValue('#newcmt')==='Flashing was loose at the',name+': a half-typed comment comes back');if(SHOTS)await p.screenshot({path:`${SHOTS}/2-comment-back-${name}.png`});
  await p.click('.overlay .btn.primary');await W(600);await restart();ok(await p.locator('#newcmt').count()===0,name+': once added it does not come back');
  /* too long ago, someone else, deleted */
  const tweak=async(js)=>{await T(`(()=>{PLACE.on=false;const c=JSON.parse(localGet('place'));${js};localSet('place',JSON.stringify(c))})()`);await restart();return view()};
  ok(await tweak('c.t-=5*36e5')==='sched',name+': more than 4 hours later the Schedule opens');
  const open=()=>T(`(async()=>{S.insp=await DB.get('inspections','demo-insp-2');await go('insp')})()`);
  await open();ok(await tweak(`c.w='someone'`)==='sched',name+': another person starts on the Schedule');
  await open();ok(await tweak(`c.i='gone'`)==='sched',name+': an inspection no longer here opens the Schedule');
  await ctx.close()})).catch(e=>bad.push(String(e.message).split('\n')[0]));
await b.close();srv.close();console.log(bad.length?'\nFAILED:\n'+bad.join('\n'):'\nall good');process.exit(bad.length?1:0);
