// More > Google and automations > Automations: every email has its own switch (off by default), the preview, the fee, and the per-job "No automatic emails".
// Run: node build-beta.mjs && node tests/automations.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8831,SHOTS=process.env.SHOTS||'',bad=[];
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
  const full=async(n,sel)=>{if(SHOTS){await p.waitForTimeout(400);await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.locator(sel).screenshot({path:`${SHOTS}/${n}-${name}.png`})}};
  /* the script is replaced by a recorder: nothing leaves the test */
  await T(`(async()=>{window.__calls=[];AUTO.call=async b=>{window.__calls.push(JSON.parse(JSON.stringify(b)));return {ok:true,v:window.__v||2}};delete OFF.auto;REP.company='Example Inspections';REP.phone='317-555-0100';OFF.signUrl='';await saveOff();return mgOpen('google',null)})()`);
  const card='#aucard',cnt=()=>p.locator('#aucard .aubox').count(),boxes=['confirm','contract','remind','agent','moved','cancel','invoice','overdue','review','yearly'];
  await p.waitForSelector(card);ok(await cnt()===0&&!(await p.isChecked('[data-auck="on"]')),name+': automations start off');await shot('0-off');
  await p.click('[data-auck="on"]');await p.waitForSelector('#au-remind');
  ok(await cnt()===10&&await p.locator('.aubox input[data-auck$=".on"]:checked').count()===0&&await p.isChecked('[data-auck="practice"]'),name+': ten emails, each off, practice mode on');
  await full('1-list',card);
  for(const k of boxes){await p.click(`[data-auck="${k}.on"]`);await p.waitForSelector(`#au-${k}.on`)}
  ok(await T(`(()=>{const c=autoCfg();return AUKEYS.every(k=>c[k].on&&c[k].since>0)})()`),name+': each switch is saved');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+': nothing runs off the side');
  await p.fill('[data-off="auto.invoice.pay"]','Pay by check to Example Inspections.');await full('2-on',card);
  /* the fee: always the client's invoice total */
  await T(`(async()=>{const j=(await DB.all('jobs')).find(x=>isJob(x)&&!x.hold&&!x.visit&&x.status!=='cancelled'&&x.date>=today());window.__id=j.id;
    Object.assign(j,{bills:[],discounts:[],priceManual:'',travelManual:'0',taxRate:'',yearBuilt:'',sqft:'',pay:{},services:[{id:'zz1',name:'Home inspection',price:400},{id:'zz2',name:'Termite inspection',price:75}],client:{name:'Pat Example',email:'pat@example.com'},realtor:{name:'Alex Agent',email:'alex@example.com'}});await putO('jobs',j)})()`);
  const prev=async(k,mut)=>{await T(`(async()=>{const j=await DB.get('jobs',window.__id);(${mut||'()=>{}'})(j);await putO('jobs',j)})()`);await p.click(`[data-a="au-prev"][data-k="${k}"]`);await p.waitForSelector('#auprev');await p.selectOption('[data-aupj]',await p.evaluate(()=>window.__id));
      const t=(await p.innerText('#auprev .esprev')),i=await T(`(async()=>{const j=await DB.get('jobs',window.__id);return {t:money(billTotal(j,'main')),d:money(billDue(j,'main'))}})()`);return {t,i}},
    shut=()=>p.click('#auprev [data-x]');
  for(const [mut,want,what] of [['()=>{}','$475','the fee'],[`j=>{j.discounts=[{id:'d1',name:'Veteran',kind:'amt',value:50,on:'job'}]}`,'$425','a discount'],[`j=>{j.taxRate=10}`,'$467.50','sales tax'],[`j=>{j.taxRate='';j.discounts=[];j.bills=[{id:'b1',to:{kind:'seller',name:'S'},items:['s:zz2'],pay:{}}]}`,'$400','termite billed to the seller'],[`j=>{j.bills=[];j.priceManual=510}`,'$510','a total typed by hand']]){
    const r=await prev('remind',mut);ok(r.i.t===want&&r.t.includes('Total: '+want)&&r.t.includes('Balance due: '+r.i.d),`${name}: reminder matches the invoice: ${what} (${r.i.t})`);if(what==='the fee')await shot('3-reminder');await shut()}
  await T(`(async()=>{const j=await DB.get('jobs',window.__id);j.priceManual='';await putO('jobs',j)})()`);
  const ag=await prev('agent');ok(ag.t.includes('alex@example.com')&&ag.t.includes('for Pat Example')&&!/\$|fee/i.test(ag.t),name+': the agent email never shows the fee');await shut();
  await p.click('[data-a="au-prev"][data-k="review"]');await p.waitForSelector('#auprev');ok(/How did it go\?/.test(await p.innerText('#auprev .esprev')),name+': the review email asks how it went');await shot('4-review');await shut();
  for(const k of boxes){await p.click(`[data-a="au-prev"][data-k="${k}"]`);await p.waitForSelector('#auprev');const t=await p.innerText('#auprev .esprev');ok(!/\{\w+\}|undefined|NaN/.test(t),`${name}: ${k} preview has every blank filled in`);await shut()}
  /* an emptied text goes back to the original */
  await p.locator('#au-remind details summary').click();await p.fill('[data-off="auto.remind.subj"]','');ok((await T(`autoCfg().remind.subj`)).includes('{when}'),name+': an empty subject falls back to the original');
  /* the script hears every setting, and that the main switch went off */
  await T(`(async()=>{OFF.auto.url='https://script.google.com/x/exec';window.__v=1;await AUTO.sendCfg();return rerender()})()`);await p.waitForTimeout(300);ok(/older copy/.test(await p.innerText(card)),name+': an older script asks to be copied again');
  await T(`(async()=>{window.__v=2;await AUTO.sendCfg();window.__calls=[];return rerender()})()`);await p.waitForTimeout(300);ok(!/older copy/.test(await p.innerText(card)),name+': an up to date script does not');
  await p.click('[data-auck="on"]');await p.waitForTimeout(2200);const c=(await p.evaluate(()=>window.__calls)).find(x=>x.action==='config');ok(c&&c.config.on===false&&boxes.every(k=>c.config[k].body),name+': turning the main switch off reaches the script');
  await p.click('[data-auck="on"]');await p.waitForTimeout(300);
  /* one job left out */
  await T(`(async()=>{S.stack=[];const j=await DB.get('jobs',window.__id);S.job=JSON.parse(JSON.stringify(j));S.jobNew=false;S.jobDirty=false;return go('job')})()`);await p.waitForSelector('[data-jnoauto]',{state:'attached'});
  await p.evaluate(()=>{let e=document.querySelector('[data-jnoauto]').closest('.card');const h=e.querySelector('[data-ckh]');if(h&&!e.querySelector('[data-jnoauto]').offsetParent)h.click()});await p.waitForTimeout(300);
  await p.locator('[data-jnoauto]').check();ok(await T(`S.job.noAuto===true&&S.jobDirty&&AUTO.pay(S.job).noAuto`),name+': "No automatic emails" is kept on the job');await p.locator('[data-jnoauto]').scrollIntoViewIfNeeded();await shot('5-job');
  await ctx.close()}));
await b.close();srv.close();if(bad.length){console.log('\nFAILED:\n'+bad.join('\n'));process.exit(1)}console.log('\nAll automation checks passed');
