// Addresses suggested while typing (bookings, quotes, inspections) and the states setting. Google's answers are simulated here.
// Run: node build-beta.mjs && node tests/address-suggest.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
/* id: street, city, state, ZIP */
const DB={a:['3226 Kensington Ct','Columbus','IN','47203'],b:['3226 Kensington Ave','Louisville','KY','40211'],c:['3226 Kensington Blvd','Fort Wayne','IN','46805'],d:['3226 Kensington Rd','Columbus','OH','43221'],e:['3226 Kensington Way','Indianapolis','IN','46240'],r:['E 300 N','Seymour','IN','47274'],o:['1 Office Way','Columbus','IN','47201']};
const sug=ids=>({suggestions:ids.map(i=>{const [s,c,st]=DB[i];return {placePrediction:{placeId:i,text:{text:`${s}, ${c}, ${st}, USA`},structuredFormat:{mainText:{text:s}}}}})});
await Promise.all(['phone','tablet','pc'].map(async size=>{const p=await open(size),T=p.T,touch=size!=='pc',n=t=>size+': '+t;
 const G={calls:[],mode:'ok'},H={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
 await p.route('https://places.googleapis.com/**',async r=>{const q=r.request();if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:H});const u=new URL(q.url()),b=q.postDataJSON();
  G.calls.push({u:u.pathname,tok:b?b.sessionToken:u.searchParams.get('sessionToken'),b});
  if(G.mode==='403')return r.fulfill({status:403,headers:H,json:{error:{message:'Places API (New) has not been used'}}});if(G.mode==='down')return r.abort();
  if(b){const i=b.input.toLowerCase();return r.fulfill({headers:H,json:sug(i.includes('office')?['o']:i.includes('300 n')?['r']:/, indiana$/.test(i)?['e','c','a']:/, ohio$/.test(i)?['d']:i.includes('kens')?['b','d','c','a']:[])})}
  const [s,c,st,z]=DB[u.pathname.split('/').pop()];r.fulfill({headers:H,json:{location:{latitude:39.2,longitude:-85.9},addressComponents:[{longText:c,shortText:c,types:['locality','political']},{longText:st,shortText:st,types:['administrative_area_level_1']},...(G.mode==='nozip'?[]:[{longText:z,shortText:z,types:['postal_code']}])]}})});
 await p.route('https://routes.googleapis.com/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:H}):(G.routes=(G.routes||0)+1,r.fulfill({headers:H,json:{routes:[{distanceMeters:8047,duration:'600s'}]}})));
 const adr=p.locator('[data-j="address"]'),items=()=>p.locator('#adlist .adit').allInnerTexts().then(l=>l.map(x=>x.replace(/\s*\n\s*/g,' | '))),
  pick=async t=>{const l=p.locator('#adlist .adit',{hasText:t});await(touch?l.tap():l.click());await p.waitForTimeout(500)},type=async(l,t)=>{await l.fill('');await l.click();await l.pressSequentially(t,{delay:15});await p.waitForTimeout(800)};
 const job=()=>T(`(async()=>{ask=async()=>true;S.stack=[{view:'home',sec:0}];S.view='sched';S.job=newJob(dDay(5));S.jobNew=true;S.jobDirty=false;ckOpen&&(ckOpen().prop=1);return go('job')})()`).then(()=>p.waitForSelector('.cszb')).then(()=>p.waitForTimeout(300));
 await p.waitForSelector('#calbody',{state:'attached'});
 await T(`OFF.mapsKey='';OFF.address='1 Office Way, Columbus, IN 47201';0`);await job();await type(adr,'3226 kens');ok(G.calls.length===0&&!(await items()).length,n('no key: Google is not asked'));
 await T(`OFF.mapsKey='AIzaTEST';0`);await job();await type(adr,'3226');ok(G.calls.length===0,n('a house number alone is not looked up'));
 await type(adr,'3226 kensington');let l=await items();
 ok(l[0]==='3226 Kensington Ct | Columbus, IN'&&l.length===3&&l.every(x=>x.endsWith('IN')),n('Indiana only, his cities first'),JSON.stringify(l));
 ok(await p.locator('#adlist').innerText().then(t=>t.includes('Google Maps')),n('says Google Maps'));
 ok(await p.evaluate(()=>{const o=document.getElementById('adlist'),r=o.getBoundingClientRect(),x=[...o.querySelectorAll('.adit')];return document.documentElement.scrollWidth<=innerWidth&&r.left>=0&&r.right<=innerWidth&&x.every(b=>{const q=b.getBoundingClientRect();if(q.bottom>innerHeight||q.top<0)return true;const h=document.elementFromPoint(q.left+20,q.top+q.height/2);return q.height>=48&&b.contains(h)})}),n('list fits and is on top'));
 await p.shot('1-typing','.card[data-ck="prop"]');
 const c0=G.calls.length;await pick('Columbus');
 ok(await adr.inputValue()==='3226 Kensington Ct'&&await T('S.job.address+"|"+S.job.city')==='3226 Kensington Ct|Columbus, IN 47203'&&await p.locator('[data-cp="zip"]').inputValue()==='47203',n('a tap fills street, city, state, ZIP'),await T('S.job.address+"|"+S.job.city'));
 ok(G.calls.length===c0+1&&G.calls.at(-1).tok&&G.calls.at(-1).tok===G.calls.findLast(x=>x.b&&/kens/.test(x.b.input)).tok,n('one session for typing and picking'));
 await p.waitForTimeout(500);ok(+await T('S.job.miles')===5,n('miles fill in after a pick'),await T('S.job.miles'));await p.shot('2-picked','.card[data-ck="prop"]');
 ok(!!await T(`localGet('adhome')`),n('office location kept'));await type(adr,'3226 kensingto');ok(G.calls.some(x=>x.b&&x.b.locationBias),n('and used to put nearby first'));
 /* undo takes the whole pick back */
 await job();await type(adr,'3226 kensington');await pick('Fort Wayne');await p.waitForTimeout(700);await T('DHIST.go(true)');await p.waitForTimeout(500);ok(await adr.inputValue()==='3226 kensington'&&await T('S.job.city||""')==='',n('undo takes back the pick in one step'),await adr.inputValue()+'|'+await T('S.job.city'));
 /* road known, house number not */
 await job();await type(adr,'4510 E 300 N');await pick('Seymour');ok(await T('S.job.address+"|"+S.job.city')==='4510 E 300 N|Seymour, IN 47274',n('typed house number stays'),await T('S.job.address'));
 if(size==='pc'){await job();await type(adr,'3226 kensington');await p.keyboard.press('ArrowDown');await p.keyboard.press('Enter');await p.waitForTimeout(500);ok(await T('S.job.city')==='Columbus, IN 47203',n('arrow keys and Enter'));
  await type(adr,'3226 kensington');await p.keyboard.press('Escape');ok(!(await items()).length&&await T('S.view')==='job',n('Esc closes only the list'))}
 G.mode='nozip';await job();await type(adr,'3226 kensington');await pick('Columbus');ok(await T('S.job.city')==='Columbus, IN'&&await p.locator('#fo_zip [data-a="zippick"]').count()===2,n('no ZIP from Google: ZIP buttons help'));G.mode='ok';
 /* no signal, and a failed lookup */
 await job();await p.context().setOffline(true);let k=G.calls.length;await type(adr,'12 kensing');ok(G.calls.length===k&&!(await items()).length&&await T('S.job.address')==='12 kensing',n('no signal: typing works as always'));await p.context().setOffline(false);
 G.mode='down';await type(adr,'13 kensing');ok(!(await items()).length&&await T('S.job.address')==='13 kensing'&&await T('AD.slow>Date.now()'),n('failed lookup: quiet, pauses'));G.mode='ok';await T('AD.slow=0');
 await T(`localSet('adcnt',today().slice(0,7)+':2000')`);k=G.calls.length;await type(adr,'14 kensing');ok(G.calls.length===k,n('stops at the monthly limit'));await T(`localSet('adcnt','')`);
 G.mode='403';await T(`localSet('adok','')`);await type(adr,'15 kensing');ok(!await p.locator('#adlist').count()&&await T('S.job.address')==='15 kensing',n('Google not turned on yet: nothing shows'));await T(`AD.bad='';localSet('adok','AIzaTEST')`);await type(adr,'15 kensin');ok(/Address suggestions/.test(await p.locator('#adlist').innerText()),n('says when Google refuses'));k=G.calls.length;await type(adr,'16 kensing');ok(G.calls.length===k,n('and stops asking'));G.mode='ok';await T(`AD.bad='';0`);
 /* quote */
 await T(`(async()=>{S.stack=[{view:'home',sec:0}];S.view='home';S.job=await newQuote();return go('quote')})()`);await p.waitForSelector('.cszb');await p.waitForTimeout(300);await type(adr,'3226 kensington');await pick('Columbus');ok(await T('S.job.city')==='Columbus, IN 47203',n('quote'));
 /* settings */
 await T(`(async()=>{S.stack=[{view:'home',sec:0}];S.view='menu';await render();mgOpen('booking',null,1)})()`);const card=p.locator('#st-addr');await card.waitFor();
 ok(await card.locator('.adst').innerText()==='Indiana'&&!await card.locator('[data-adrm]').count(),n('Indiana from the start'));
 await card.locator('[data-adadd]').selectOption('OH');await p.waitForTimeout(500);ok(await T('OFF.addrSt.join()')==='IN,OH'&&await card.locator('.adst').count()===2,n('add a state'));await p.shot('3-setting','#st-addr');
 await card.locator('[data-adtest]').click();await p.waitForTimeout(700);ok(/found nothing|Works/.test(await card.locator('#adres').innerText()),n('Test button'),await card.locator('#adres').innerText());
 await job();await type(adr,'3226 kensington');l=await items();ok(l.some(x=>x.endsWith('OH'))&&l.some(x=>x.endsWith('IN'))&&!l.some(x=>x.endsWith('KY')),n('two states'),JSON.stringify(l));
 await T(`(async()=>{S.stack=[{view:'home',sec:0}];S.view='menu';await render();mgOpen('booking',null,1)})()`);await card.waitFor();const x=card.locator('[data-adrm="IN"]');for(let i=0;i<2;i++){await(touch?x.tap():x.click());await p.waitForTimeout(150)}await p.waitForTimeout(500);ok(await T('OFF.addrSt.join()')==='OH',n('double tap removes a state'),await T('OFF.addrSt.join()'));
 await card.locator('[data-adon]').uncheck();await p.waitForTimeout(200);await job();k=G.calls.length;await type(adr,'3226 kensington pl');ok(G.calls.length===k,n('turned off'));
 /* last: leaving the page asks about the booking */
 await T(`OFF.addrOff=false;OFF.addrSt=['IN'];0`);
 await T(`(async()=>{S.insp=await DB.get('inspections','demo-insp-2');S.stack=[{view:'home',sec:0}];S.view='insp';return go('info')})()`);await p.waitForSelector('.cszb');await p.waitForTimeout(300);
 await type(p.locator('[data-info="address"]'),'3226 kensington');await pick('Columbus');await p.waitForTimeout(900);ok(await T(`(async()=>{const i=(await DB.get('inspections','demo-insp-2')).info;return i.address+'|'+i.city})()`)==='3226 Kensington Ct|Columbus, IN 47203',n('inspection'));
 await p.context().close()}));
await done();
