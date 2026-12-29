// Proof of signing: what is saved when a client signs in person, and by the emailed link on both signing pages (the real signing.gs with a stand-in for Google).
// Run: node build-beta.mjs && node tests/signature-proof.mjs   (SHOTS=<folder> also saves screenshots)
import {createRequire} from 'node:module';import {start,SIZES} from './_app.mjs';
const {env}=createRequire(import.meta.url)('./_signing-env.cjs'),SEC='abcdefghijkmnopqrstuvwx',DEP='AKfyTESTTESTTESTTESTTEST';
const {open,ok,done,bad}=await start();
await Promise.all(Object.keys(SIZES).map(async size=>{const p=await open(size),ctx=p.context(),base=new URL(p.url()).origin,touch=SIZES[size][1],E=env(SEC);let ipDown=false,ipAsked=0;
  const cors={'Access-Control-Allow-Origin':'*'};
  await ctx.route('https://script.google.com/**',r=>r.fulfill({headers:cors,contentType:'application/json',body:JSON.stringify(E.api.doPost({postData:{contents:r.request().postData()}}))}));
  await ctx.route('https://api.ipify.org/**',r=>{ipAsked++;return ipDown?r.abort():r.fulfill({headers:cors,contentType:'application/json',body:'{"ip":"203.0.113.9"}'})});
  const can=size!=='pc';if(can){await ctx.grantPermissions(['geolocation'],{origin:base});await ctx.setGeolocation({latitude:39.201438,longitude:-85.921379,accuracy:8})}
  const ink=async(pg,sel)=>{const c=pg.locator(sel);await c.scrollIntoViewIfNeeded();const r=await c.boundingBox();await pg.mouse.move(r.x+30,r.y+50);await pg.mouse.down();for(const [x,y] of [[70,110],[110,40],[150,110],[190,60],[240,95]])await pg.mouse.move(r.x+x,r.y+y,{steps:6});await pg.mouse.up()};
  /* in person */
  await p.T(`(async()=>{S.insp=await DB.get('inspections','demo-insp-2');S.insp.agreement={};S.insp.jobId='';S.insp.info.client='Pat Client';S.stack=[{view:'home',sec:0}];S.view='agree';await render()})()`);
  await p.waitForFunction(c=>(document.getElementById('ag_loc')||{}).textContent?.includes(c?'found (within':'not allowed'),can);ok(true,size+': says '+(can?'the location was found':'the location is not allowed, and the client can still sign'));
  await ink(p,'#agsig');await p.click('[data-a="agsign"]');await p.waitForTimeout(200);ok(await p.T('!S.insp.agreement.signedAt'),size+': the tick is needed');
  await p.check('#ag_ok');await p.shot('1-in-person','#agsig');await p.click('[data-a="agsign"]');await p.locator('#ag_proof').waitFor();
  const g=await p.T('JSON.parse(JSON.stringify(S.insp.agreement))'),me=await p.T('mePerson().name');
  ok(g.proof.by===me&&g.proof.dev&&g.proof.shownAt<=g.signedAt&&/^[0-9a-f]{64}$/.test(g.proof.seal),size+': who was there, device, time shown and fingerprint are saved');
  ok(can?g.proof.loc.lat===39.20144&&g.proof.loc.ft===26:!g.proof.loc&&/Not allowed/.test(g.proof.locWhy),size+': '+(can?'location saved':'no location, with the reason'));
  const t=await p.locator('#ag_proof').textContent();ok(t.includes('Fingerprint matches')&&t.includes('Ticked "I have read this agreement')&&t.includes(me),size+': the signature record shows, fingerprint matches');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),size+': nothing runs off the side');await p.shot('2-record','#ag_proof');
  const pdf=await p.T(`(async()=>{const g=S.insp.agreement;return signedPdfHTML({text:g.text,sig:await photoURL(g.sig),name:g.name,at:g.signedAt,proof:g.proof,address:'1 Main'})})()`);ok(pdf.includes(g.proof.seal)&&pdf.includes('Inspector present'),size+': the record is on the agreement PDF');
  ok(!(await p.T('agreeHTML(S.insp)')).includes(g.proof.seal),size+': the report leaves the record out');
  await p.T(`(async()=>{S.insp.agreement.text+=' changed';await render()})()`);ok((await p.locator('#ag_proof').textContent()).includes('does not match'),size+': changed wording is noticed');
  await p.T(`(async()=>{S.insp.agreement={text:'Old',name:'Old',sig:S.insp.agreement.sig,signedAt:Date.now(),attach:true};await render()})()`);ok(await p.locator('#ag_proof').count()===0&&(await p.T(`signedPdfHTML({text:'x',sig:'',name:'Old',at:1})`)).includes('Signed in person'),size+': agreements signed before this still open and print');
  /* settings: code off until switched on, location on */
  await p.T(`(async()=>{localStorage.removeItem('fib_sgver');OFF.signUrl='https://script.google.com/macros/s/${DEP}/exec';OFF.signSecret='${SEC}';S.stack=[{view:'home',sec:0}];S.view='agrset';await render()})()`);
  ok(!await p.isChecked('[data-signcode]')&&await p.isChecked('[data-agloc]'),size+': the code starts off, the location on');await p.shot('3-settings','#st-agproof');
  await p.T(`(async()=>{localSet('sgver','1');await render()})()`);ok((await p.locator('#st-agproof').textContent()).includes('older copy'),size+': says when the signing script is an older copy');
  /* by email, on the app's own signing page, no code */
  const send=async(id,code)=>p.T(`(async()=>{OFF.signCode=${code};const j={...JSON.parse(JSON.stringify((await DB.all('jobs')).find(x=>isJob(x)&&!x.hold&&x.status!=='cancelled'&&x.date>=today()))),id:'${id}',inspectionId:'',moreInsp:[],agree:null,agreeDoc:null,esign:null,esignX:[],clients2:[],client:{name:'Jo Sample',email:'jo@example.com'}};await ESIGN.send(j);await putO('jobs',j);return j.esign.token})()`);
  const back=()=>p.T(`(async()=>{await ESIGN.poll(true)})()`),J=id=>p.T(`(async()=>JSON.parse(JSON.stringify(await DB.get('jobs','${id}'))))()`);
  const page=async()=>{const c=await ctx.newPage();c.setDefaultTimeout(15000);c.on('pageerror',e=>ok(false,size+' signing page error: '+e.message));return c};
  let tok=await send('sp-1',false),c=await page();ok(await p.T('!ESIGN.old()'),size+': the new script is recognized');
  await c.goto(`${base}/beta/sign/#t=${tok}&s=${DEP}`);await c.locator('#pad').waitFor();ok(await c.locator('#code').count()===0,size+': no code asked when it is off');
  for(let k=0;k<30&&!Object.values(E.files).some(f=>/"opened"/.test(f.content));k++)await c.waitForTimeout(100);ok(ipAsked===0,size+': only looking does not ask for the IP address');
  await back();ok((await J('sp-1')).esign.opened.n===1,size+': the booking knows the link was opened');
  await p.T(`(async()=>{S.stack=[{view:'home',sec:0}];S.job=JSON.parse(JSON.stringify(await DB.get('jobs','sp-1')));S.jobNew=false;S.jobDirty=false;S.accNote=false;await go('job')})()`);await p.waitForTimeout(400);
  const card=p.locator('[data-ck="agree"]');if(!await card.locator('.pill').first().isVisible())await card.locator('[data-ckh]').first().click();ok(/Link opened.*Not signed yet/.test(await card.textContent()),size+': and shows it');await p.shot('4-opened','[data-ck="agree"]');
  await c.check('#ok');await ink(c,'#pad');if(process.env.SHOTS)await c.screenshot({path:`${process.env.SHOTS}/5-client-page-${size}.png`});await c.click('#go');await c.locator('text=Signed. Thank you!').waitFor();await back();
  let j=await J('sp-1');ok(j.agree&&j.agreeDoc.proof.ip==='203.0.113.9'&&j.agreeDoc.proof.dev&&j.agreeDoc.proof.tz,size+': device, IP address and time zone came back to the booking');
  /* the script's fingerprint is the one the app works out */
  const same=await p.T(`(async()=>{const j=await DB.get('jobs','sp-1');const i={...(await DB.get('inspections','demo-insp-2')),id:'sp-i',jobId:'sp-1',agreement:{}};delete i.dev;await DB.put('inspections',i);j.inspectionId='sp-i';await putO('jobs',j);await linkAgree(j);S.insp=await DB.get('inspections','sp-i');S.stack=[];S.view='agree';await render();return SIGP.check(S.insp.agreement)})()`);
  ok(same===true,size+': the app checks the emailed signature\'s fingerprint');const e2=await p.locator('#ag_proof').textContent();ok(/Link emailedto jo@example.com/.test(e2)&&/Opened/.test(e2)&&e2.includes('203.0.113.9'),size+': the inspection shows the emailed record');await p.shot('6-emailed-record','#ag_proof');await c.close();
  /* with a code, no IP address to be had, on the page Google serves */
  ipDown=true;tok=await send('sp-2',true);c=await page();
  await c.exposeFunction('__gs',(f,a)=>{try{return {r:E.api[f](...a)}}catch(e){return {e:e.message}}});
  await ctx.route('**/gpage',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><script>function R(o){return {withSuccessHandler:f=>R({...o,s:f}),withFailureHandler:f=>R({...o,f}),...Object.fromEntries(['sign','opened','sendCode'].map(k=>[k,(...a)=>{__gs(k,a).then(x=>x.e?o.f&&o.f(new Error(x.e)):o.s&&o.s(x.r))}]))}}var google={script:{run:R({})}}</script>`+E.api.page(tok)}));
  await c.goto(base+'/gpage');await c.check('#ok');await ink(c,'#pad');await c.click('#go');ok(/6-digit code/.test(await c.locator('#err').textContent()),size+': the code is needed when it is on');
  await c.click('#getc');await c.locator('text=Code sent to').waitFor();const code=/code is (\d{6})/.exec(E.sent[E.sent.length-1].body)[1];await c.fill('#code',code==='000000'?'111111':'000000');await c.click('#go');await c.locator('text=That code is not right').waitFor();ok(true,size+': a wrong code is refused');
  await c.fill('#code',code);if(process.env.SHOTS)await c.screenshot({path:`${process.env.SHOTS}/7-code-${size}.png`});await c.click('#go');await c.locator('text=Signed. Thank you!').waitFor();await back();j=await J('sp-2');
  ok(j.agree&&j.agreeDoc.proof.codeAt&&j.agreeDoc.proof.ip===''&&j.agreeDoc.proof.log.some(x=>x.e==='opened'),size+': Google\'s page signs with the code, also without an IP address');await c.close();
  /* preview with the code on */
  await p.T(`(async()=>{OFF.signPage=true;S.agp={svc:OFF.services[0].id,tab:'page'};S.stack=[];S.view='agprev';await render()})()`);const f=p.frameLocator('#agpf');await f.locator('#getc').click();await f.locator('text=Code sent to c•••@example.com').waitFor();ok(true,size+': the preview shows the code step');
  await p.click('[data-a="agp-tab"][data-v="pdf"]');await f.locator('text=Emailed code').waitFor();await p.shot('8-pdf-preview');
  await ctx.close()}));
/* the preview's sandboxed frame has no localStorage or service worker; only this test's own start-up script minds */
for(let i=bad.length;i--;)if(/is sandboxed and lacks/.test(bad[i]))bad.splice(i,1);
await done();
