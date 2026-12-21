// Work appointments (kind 'work'): add one, its round trip miles reach the mileage log, and it never counts as a job.
// Run: node build-beta.mjs && node tests/work.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8798,SHOTS=process.env.SHOTS||'',bad=[];
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.css':'text/css','.wasm':'application/wasm'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)bad.push(t)};
const b=await chromium.launch();
for(const [name,vp,touch] of [['phone',{width:412,height:860},true],['pc',{width:1360,height:900},false]]){
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:SHOTS?2:1,timezoneId:'America/Indiana/Indianapolis',...(touch?{hasTouch:true,isMobile:true}:{})});
  await ctx.addInitScript(h=>localStorage.setItem('fib_pinok',h),PIN);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>r.abort());
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.on('pageerror',e=>bad.push(name+' page error: '+e.message));
  await p.goto(`http://localhost:${PORT}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});
  const T=s=>p.evaluate(s=>window.__T(s),s),shot=async n=>{if(SHOTS){await p.waitForTimeout(400);await p.screenshot({path:`${SHOTS}/${n}-${name}.png`})}};
  for(let k=0;k<120;k++){if(await T(`(async()=>!!(await DB.get('inspections','demo-insp-2')))()`))break;await p.waitForTimeout(250)}
  await T(`S.cal=null;go('sched')`);await p.waitForSelector('.stickybar [data-a="o-work"]');await p.waitForTimeout(800);
  ok(await p.evaluate(()=>{const bs=[...document.querySelectorAll('.stickybar .btn')],r=bs.map(x=>x.getBoundingClientRect());return r.every(x=>x.left>=0&&x.right<=innerWidth&&x.height>=44&&x.height<70)}),name+': Schedule buttons fit');
  const jobs0=await T(`(async()=>(await DB.all('jobs')).filter(isJob).length)()`);
  const mi=()=>T(`(async()=>{const y=today().slice(0,4),r=(await expRows({},y+'-01-01',y+'-12-31')).filter(e=>e.work);return {n:r.length,mi:r2(r.reduce((t,e)=>t+e.miles,0)),last:r.find(e=>/Test lumber/.test(e.vendor))||null}})()`);
  const m0=await mi();
  await p.click('.stickybar [data-a="o-work"]');await p.waitForSelector('#wk_w');
  await p.click('[data-wfor="Supply store"]');await p.fill('#wk_s','06:00');await p.dispatchEvent('#wk_s','change');
  ok(await p.inputValue('#wk_t')==='07:00',name+': the end time follows the start');
  await p.fill('#wk_p','Test lumber');await p.fill('#wk_a','9 Yard Rd, Lebanon');await p.fill('#wk_m','23.6');await shot('work-dialog');
  await p.click('.overlay button.primary');
  await p.waitForTimeout(600);if(await p.locator('.overlay').count()){await p.locator('.overlay button',{hasText:'Save anyway'}).click();await p.waitForTimeout(600)}
  let m=await mi();ok(m.n===m0.n+1&&Math.abs(m.mi-m0.mi-23.6)<.01,name+': round trip miles counted once, not doubled');
  ok(m.last&&m.last.note==='Supply store'&&m.last.vendor==='Test lumber, 9 Yard Rd, Lebanon',name+': the log has the place and the reason');
  ok(m.last&&m.last.amount===Math.round(23.6*m.last.rate*100)/100,name+': amount is miles times the rate');
  ok(await T(`(async()=>(await DB.all('jobs')).filter(isJob).length)()`)===jobs0,name+': not counted as a job');
  ok(await T(`(async()=>{const j=(await DB.all('jobs')).find(x=>x.place==='Test lumber');return !j.invNo&&!accWarn(j)&&/^Work: Supply store/.test(CAL.body(j).summary)&&(await calSearchT(j))})()`.replace('(await calSearchT(j))',"/Test lumber/.test(await(async()=>{const q=S.cal.q;S.cal.q='lumber';const h=await calSearch(await DB.all('jobs'));S.cal.q=q;return h})())")),name+': no invoice, right Google event, found by search');
  await shot('work-day');
  await T(`S.cal.mode='week';rerender()`);await p.waitForTimeout(500);await shot('work-week');await T(`S.cal.mode='month';rerender()`);await p.waitForTimeout(500);await shot('work-month');
  /* a future one waits, a cancelled one never counts */
  await T(`(async()=>{const j=(await DB.all('jobs')).find(x=>x.place==='Test lumber');j.date=dDay(3);await putO('jobs',j)})()`);ok((await mi()).n===m0.n,name+': a future drive does not count yet');
  await T(`(async()=>{const j=(await DB.all('jobs')).find(x=>x.place==='Test lumber');j.date=today();j.status='cancelled';await putO('jobs',j)})()`);ok((await mi()).n===m0.n,name+': a cancelled one does not count');
  /* driving log screen: the one with no miles is listed */
  await T(`S.an={range:'all',q:'',insp:''};go('expenses')`);await p.waitForSelector('text=Work appointments missing miles');
  await p.evaluate(()=>{for(const d of document.querySelectorAll('details.exjobs'))d.open=true});await p.locator('text=Work appointments missing miles').scrollIntoViewIfNeeded();await shot('work-expenses');
  if(SHOTS)await p.screenshot({path:`${SHOTS}/work-expenses-full-${name}.png`,fullPage:true});
  await p.locator('[data-id="demo-work-2"]').last().click();await p.waitForSelector('#wk_m');await p.fill('#wk_m','12');await p.click('.overlay button.primary');await p.waitForTimeout(700);
  if(await p.locator('.overlay').count()){await p.locator('.overlay button',{hasText:'Save anyway'}).click();await p.waitForTimeout(600)}
  ok((await mi()).n===m0.n+1&&!(await p.locator('text=Work appointments missing miles').count()),name+': adding the miles later puts it in the log');
  await T(`S.route={day:today(),who:''};go('route')`);await p.waitForTimeout(500);
  await T(`go('sched');S.cal.mode='day';S.cal.day=today();rerender()`);await p.waitForTimeout(500);
  await p.evaluate(()=>{const c=document.querySelector('.tcol.today'),r=c.getBoundingClientRect();c.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:r.left+5,clientY:r.top+20}))});await p.waitForTimeout(400);
  ok(await p.locator('[data-k="work"]').count()===1,name+': tapping an empty hour offers a work appointment');
  if(await p.locator('[data-k="work"]').count()){await p.click('[data-k="work"]');await p.waitForSelector('[data-wpast]');await p.locator('[data-wpast]',{hasText:'Home Depot'}).click();ok(await p.inputValue('#wk_m')==='18.4',name+': a past place fills in its miles')}
  await ctx.close()}
await b.close();srv.close();if(bad.length){console.log('\nFAILED:\n'+bad.join('\n'));process.exit(1)}console.log('\nAll work appointment checks passed');
