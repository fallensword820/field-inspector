// ZIP buttons for the city on bookings, quotes and inspections.
// Run: node build-beta.mjs && node tests/zip-buttons.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async size=>{const p=await open(size),T=p.T,touch=size!=='pc',n=t=>size+': '+t;
 const tap=async s=>{const l=p.locator(s).first();await l.scrollIntoViewIfNeeded();await(touch?l.tap():l.click());await p.waitForTimeout(250)};
 const zips=()=>p.locator('#fo_zip [data-a="zippick"]').allInnerTexts().then(x=>x.join(' ')),kept=()=>T('S.job.city'),z=v=>`#fo_zip [data-v="${v}"]`,chip=c=>`#fo_city [data-v="${c}"]`,city=p.locator('[data-cp="city"]'),zip=p.locator('[data-cp="zip"]');
 await p.waitForSelector('#calbody',{state:'attached'});
 if(size==='pc')for(const [c,s,w] of [['Columbus','IN','47201 47203'],['columbus ','IN','47201 47203'],['Columbus','OH',''],['N. Vernon','IN','47265'],['St. Paul','IN','47272'],['LaPorte','IN','46350'],['Grammer','IN','47236'],['Nowhere','IN',''],['','IN','']])
  {const r=await T(`ZIPB.of(${JSON.stringify(c)},'${s}').join(' ')`);ok(r===w,`ZIPs of "${c}", ${s}`,r)}
 await T(`(async()=>{ask=async()=>true;OFF.mapsKey='';S.stack=[{view:'home',sec:0}];S.view='sched';S.job=newJob(dDay(5));S.jobNew=true;S.jobDirty=false;ckOpen&&(ckOpen().prop=1);return go('job')})()`);await p.waitForSelector('.cszb',{state:'attached'});await p.waitForTimeout(250);
 ok(await p.locator('#fo_zip').isHidden(),n('nothing shows before there is a city'));
 await p.locator('[data-j="address"]').fill('123 Middle Rd');await tap(chip('Columbus'));
 ok(await zips()==='47201 47203',n('Columbus shows its two ZIPs'),await zips());await p.shot('1-columbus','.card[data-ck="prop"]');
 ok(await p.evaluate(touch=>{const w=document.querySelector('.cszb').getBoundingClientRect();return document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('#fo_zip button')].every(b=>{const r=b.getBoundingClientRect();return r.right<=w.right+1&&(!touch||r.height>=40)&&r.top>=document.querySelector('[data-cp="zip"]').getBoundingClientRect().bottom})},touch),n('buttons fit under the ZIP box'));
 /* each kind of button stays in its own column, also with many cities */
 const lanes=()=>p.evaluate(phone=>{const r=s=>document.querySelector(s).getBoundingClientRect(),Z=r('[data-cp="zip"]'),C=r('[data-cp="city"]'),all=s=>[...document.querySelectorAll(s)].filter(b=>b.offsetParent).map(b=>b.getBoundingClientRect());
  return all('#fo_zip button').every(b=>b.left>=Z.left-1&&b.right<=Z.right+1&&b.top>=Z.bottom)&&all('#fo_city button').every(b=>b.top>=C.bottom&&(phone?b.bottom<=Z.top:b.right<=Z.left))&&(phone||Math.abs(r('#fo_zip button').top-r('#fo_city button').top)<2)},size==='phone');
 await T(`(()=>{FOPTS.city=['Columbus','Seymour','North Vernon','Greensburg','Nashville','Bloomington','Franklin','Greenwood','Rushville','Indianapolis'];CSZ.chips()})()`);
 ok(await lanes(),n('ZIP buttons under ZIP only, city buttons under City and State only'));await p.shot('5-many-cities','.card[data-ck="prop"]');
 await tap(z('47203'));ok(await kept()==='Columbus, IN 47203'&&await zip.inputValue()==='47203'&&await p.locator(z('47203')+'.on').count()===1,n('a tap fills the ZIP'),await kept());await p.shot('2-picked','.card[data-ck="prop"]');
 await tap(z('47201'));ok(await kept()==='Columbus, IN 47201',n('another tap changes it'),await kept());
 await tap(z('47201'));ok(await kept()==='Columbus, IN',n('tapping it again clears it'),await kept());
 /* typed city, then straight to a ZIP button while the City box still has the cursor */
 await city.fill('');await city.pressSequentially('columbus');await tap(z('47203'));ok(await kept()==='columbus, IN 47203',n('typed city, one tap on a ZIP'),await kept());
 await tap(chip('Seymour'));ok(await zips()==='47274'&&await kept()==='Seymour, IN',n('Seymour has one, and it is not filled in by itself'),await zips()+' '+await kept());
 await p.locator('[data-cp="st"]').selectOption('OH');ok(await p.locator('#fo_zip').isHidden(),n('other states show none'));await p.locator('[data-cp="st"]').selectOption('IN');
 /* a long list */
 await city.fill('Indianapolis');ok(await zips()===''&&await p.locator('[data-a="zipall"]').innerText()==='Show all 37',n('Indianapolis is folded'),await zips());
 await zip.pressSequentially('4623');ok(await zips()==='46231 46234 46235 46236 46237 46239',n('and narrows while typing'),await zips());await p.shot('3-indianapolis-typing','.card[data-ck="prop"]');
 await tap(z('46237'));ok(await kept()==='Indianapolis, IN 46237'&&await zips()==='46237',n('picked from the narrowed list'),await kept());
 await tap('[data-a="zipall"]');ok((await zips()).split(' ').length===37,n('Show all'));ok(await p.evaluate(()=>document.querySelector('#fo_zip').clientHeight<=240),n('the long list scrolls in its column'));await p.shot('4-indianapolis-all','.card[data-ck="prop"]');
 await tap(z('46201'));ok(await kept()==='Indianapolis, IN 46201'&&await zips()==='46201',n('folds again after a pick'),await kept());
 await p.waitForTimeout(700);await T('UR.main?DHIST.go(true):0');await p.waitForTimeout(500);ok(await zip.inputValue()==='46237',n('undo takes back one pick'),await zip.inputValue());
 await T('saveJob()');ok(await T(`(async()=>(await DB.all('jobs')).some(j=>j.city==='Indianapolis, IN 46237'))()`),n('saved with the booking'));
 /* quote and inspection */
 await T(`(async()=>{S.stack=[{view:'home',sec:0}];S.view='home';S.job=await newQuote();return go('quote')})()`);await p.waitForSelector('.cszb');await p.waitForTimeout(300);
 await p.locator('[data-j="address"]').fill('5 Oak St');await tap(chip('North Vernon'));await tap(z('47265'));await p.waitForTimeout(900);ok(await T(`(async()=>((await DB.get('quotes',S.job.id))||{}).city)()`)==='North Vernon, IN 47265',n('quote'));
 await T(`(async()=>{S.insp=await DB.get('inspections','demo-insp-2');S.insp.info.city='Columbus, IN';S.stack=[{view:'home',sec:0}];S.view='insp';return go('info')})()`);await p.waitForSelector('.cszb');await p.waitForTimeout(300);
 await tap(z('47201'));await p.waitForTimeout(800);ok(await T(`(async()=>(await DB.get('inspections','demo-insp-2')).info.city)()`)==='Columbus, IN 47201',n('inspection'));
 await p.context().close()}));
await done();
