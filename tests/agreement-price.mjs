// The agreement (signed here or by email) shows the client's invoice total as it stands now on the job.
// Run: node build-beta.mjs && node tests/agreement-price.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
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
await Promise.all([['phone',{width:412,height:860},true],['pc',{width:1360,height:900},false]].map(async([name,vp,touch])=>{
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:SHOTS?2:1,timezoneId:'America/Indiana/Indianapolis',...(touch?{hasTouch:true,isMobile:true}:{})});
  await ctx.addInitScript(h=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1')},PIN);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>r.abort());
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>bad.push(name+' page error: '+e.message));
  await p.goto(`http://localhost:${PORT}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});
  const T=s=>p.evaluate(s=>window.__T(s),s),shot=async n=>{if(SHOTS){await p.waitForTimeout(400);await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.screenshot({path:`${SHOTS}/${n}-${name}.png`})}};
  for(let k=0;k<120;k++){if(await T(`(async()=>!!document.querySelector('#calbody')&&!!(await DB.get('inspections','demo-insp-2')))()`))break;/* #calbody: the app has drawn its opening screen, and won't draw it over the test's */await p.waitForTimeout(250)}
  /* a job whose inspection was started at the old price ($400), then the price changed */
  await T(`(async()=>{REP.agreement='Client: {client}\\nInspection fee: {fee}\\n\\nThe Inspector will perform a visual inspection of the home.';REP.agreements=[];REP.fee='$999';
    const j=(await DB.all('jobs')).find(x=>isJob(x)&&!x.hold&&x.status!=='cancelled'&&x.id!=='tp-1'&&x.date>=today()&&!x.inspectionId);window.__id=j.id;
    Object.assign(j,{agree:null,esign:null,agreeDoc:null,bills:[],discounts:[],priceManual:'',travelManual:'0',taxRate:'',yearBuilt:'',sqft:'',services:[{id:'zz1',name:'Home inspection',price:400},{id:'zz2',name:'Termite inspection',price:75}]});
    const o=await DB.get('inspections','demo-insp-2');await DB.put('inspections',{...o,id:'ag-test',jobId:j.id,info:{...o.info,client:'Pat Example',address:j.address},agreement:{fee:'$400'}});j.inspectionId='ag-test';await putO('jobs',j)})()`);
  const open=async mut=>{await T(`(async()=>{S.stack=[];const j=await DB.get('jobs',window.__id);(${mut||'()=>{}'})(j);await putO('jobs',j);S.job=JSON.parse(JSON.stringify(j));S.jobNew=false;S.jobDirty=false;S.accNote=false;return go('job')})()`);await p.waitForSelector('[data-a="o-signnow"]',{state:'attached'});await p.waitForTimeout(300)};
  const sign=async()=>{await p.evaluate(()=>document.querySelector('[data-a="o-signnow"]').click());await p.waitForSelector('#ag_fee');await p.waitForTimeout(300)};
  const fee=()=>p.inputValue('#ag_fee'),txt=()=>p.textContent('#agtext'),inv=()=>T(`(async()=>money(billTotal(await DB.get('jobs',window.__id),'main')))()`);
  const same=async(want,what)=>{const f=await fee(),t=await txt(),i=await inv();ok(f===want&&i===want&&t.includes('Inspection fee: '+want),`${name}: ${what} (invoice ${i}, agreement ${f})`)};
  await open();await sign();await same('$475','price changed after the inspection was started');await shot('1-agreement');
  await open(`j=>{j.services[0].manual=525}`);await sign();await same('$600','a price typed by hand on a line');
  await open(`j=>{j.discounts=[{id:'d1',name:'Veteran',kind:'amt',value:50,on:'job'}]}`);await sign();await same('$550','a discount');
  await open(`j=>{j.taxRate=10}`);await sign();await same('$605','sales tax');
  await open(`j=>{j.taxRate='';j.bills=[{id:'b1',to:{kind:'seller',name:'S'},items:['s:zz2'],pay:{}}]}`);await sign();await same('$475','termite billed to the seller');
  await open(`j=>{j.bills=[];j.discounts=[];j.priceManual=510}`);await sign();await same('$510','total by hand');
  /* typing the total on the job without saving, then signing */
  await open(`j=>{j.priceManual=''}`);await p.evaluate(()=>{const e=document.querySelector('[data-j="priceManual"]');e.value='620';e.dispatchEvent(new Event('input',{bubbles:true}))});
  await p.evaluate(()=>document.querySelector('[data-a="o-signnow"]').click());for(let k=0;k<20&&!await p.locator('#ag_fee').count();k++){const v=p.locator('.overlay button',{hasText:/anyway|^Save$/i});if(await v.count())await v.first().click();await p.waitForTimeout(250)}
  await same('$620','a price typed but not saved yet');
  /* the emailed agreement */
  await T(`(async()=>{const c=ESIGN.call;ESIGN.call=async d=>{window.__sent=d;return {}};try{const j=await DB.get('jobs',window.__id);j.client={...j.client,email:'a@example.com'};j.taxRate=10;await ESIGN.send(j)}finally{ESIGN.call=c}})()`);
  ok((await p.evaluate(()=>window.__sent.text)).includes('Inspection fee: $682'),name+': the emailed agreement shows the same invoice total');
  /* a fee typed on the agreement: used for signing, and can be put back */
  await p.fill('#ag_fee','$333');ok((await txt()).includes('$333'),name+': a fee typed on the agreement shows in the text');
  const draw=async()=>{const c=p.locator('#agsig');await c.scrollIntoViewIfNeeded();const r=await c.boundingBox();await p.mouse.move(r.x+30,r.y+30);await p.mouse.down();await p.mouse.move(r.x+140,r.y+60,{steps:5});await p.mouse.up()};
  const G=()=>T(`(async()=>(await DB.get('inspections','ag-test')).agreement)()`);
  await draw();await p.check('#ag_ok');await p.click('[data-a="agsign"]');await p.waitForSelector('[data-a="agreset"]');let g=await G();ok(g.fee==='$333'&&g.text.includes('Inspection fee: $333'),name+': signed with the typed fee');
  await p.click('[data-a="agreset"]');await p.locator('.overlay button',{hasText:'Remove'}).click();await p.waitForSelector('#ag_fee');ok(await fee()==='$333'&&await p.locator('[data-a="agfeejob"]').count()===1,name+': the typed fee stays, with a button for the invoice price');await shot('2-typed');
  await p.click('[data-a="agfeejob"]');await p.waitForTimeout(400);await same('$620','back to the invoice price');
  await draw();await p.check('#ag_ok');await p.click('[data-a="agsign"]');await p.waitForSelector('[data-a="agreset"]');g=await G();ok(g.fee==='$620'&&g.text.includes('Inspection fee: $620'),name+': signed with the invoice total');await shot('3-signed');
  await T(`(async()=>{const j=await DB.get('jobs',window.__id);j.priceManual=700;await putO('jobs',j);await rerender()})()`);await p.waitForTimeout(300);ok((await p.textContent('.pagree')).includes('$620'),name+': a signed agreement never changes afterwards');
  await ctx.close()}));
await b.close();srv.close();if(bad.length){console.log('\nFAILED:\n'+bad.join('\n'));process.exit(1)}console.log('\nAll agreement price checks passed');
