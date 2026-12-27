// "What does this house have?": the common house (saved on the template, every new inspection starts from it) and the area colors.
// Run: node build-beta.mjs && node tests/common-house.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
const AREAS=['Grounds','Exterior','Roof','Garage','Detached Garage','Attic','Basement','Crawl Space','Eat-in Kitchen','Laundry','Living Room','Dining Room','Family Room','Media Room','Bonus Room','Loft','Bathroom','Bedroom'];
await Promise.all(['phone','tablet','pc'].map(async size=>{const p=await open(size),T=p.T;
  await T(`(async()=>{await DB.put('templates',{id:'chtest',name:'Residential',updatedAt:1,sections:${JSON.stringify(AREAS)}.map((n,k)=>({id:'a'+k,name:n,items:[{id:'i'+k,name:'Walls',mats:[],comments:[]}]}))},true);S.stack=[{view:'home',sec:0}];S.view='new';await render()})()`);
  const ask=async(info={})=>{await T(`void (async()=>{window.__r='open';window.__r=await askSecs(await DB.get('templates','chtest'),${JSON.stringify(info)})})()`);await p.locator('.secpick').waitFor()};
  const row=n=>p.locator('.sprow').filter({has:p.getByRole('button',{name:'One more '+n,exact:true})}),num=async n=>+await row(n).locator('.spn').innerText();
  const more=n=>row(n).getByRole('button',{name:'One more '+n,exact:true}).click(),less=n=>row(n).getByRole('button',{name:'One less '+n,exact:true}).click();
  const sv=p.locator('[data-savehouse]'),hs=p.locator('[data-house]'),on=l=>p.locator('.secpick .seg button.on',{hasText:l}),go=async()=>{await p.locator('[data-go]').click();await p.waitForFunction(()=>window.__r&&window.__r!=='open');return p.evaluate(()=>({n:window.__r.sections.map(s=>s.name),f:window.__r.foundation,u:window.__r.units}))};
  const cancel=()=>p.locator('.secpick [data-x]').click(),house=()=>T(`(async()=>JSON.stringify((await DB.get('templates','chtest')).house||null))()`);
  /* no common house yet: as before, the last house is remembered */
  await ask();ok(await hs.count()===0&&await sv.isEnabled(),size+': no common house yet: only Save as common house');await p.shot('1-first');
  await less('Loft');await go();await ask();ok(await num('Loft')===0,size+': without a common house the last numbers come back');
  /* save one */
  await p.locator('[data-f="Crawlspace"]').click();for(const n of ['Media Room','Bonus Room','Detached Garage'])await less(n);await more('Bedroom');await more('Bedroom');await more('Bathroom');
  await sv.click();await hs.waitFor();ok(await hs.getAttribute('aria-pressed')==='true'&&await sv.isDisabled(),size+': saved in one tap, and the screen shows it is the common house');
  const h1=await house();ok(JSON.parse(h1).foundation==='Crawlspace'&&JSON.parse(h1).areas.find(a=>a.name==='Bedroom').n===3,size+': kept on the template, so it syncs');await p.shot('2-saved');
  /* an unusual house does not change it */
  await row('Grounds').scrollIntoViewIfNeeded();const y0=(await row('Grounds').boundingBox()).y;await more('Grounds');ok(Math.abs((await row('Grounds').boundingBox()).y-y0)<1,size+': the list does not move when a number changes');await less('Grounds');ok(await hs.getAttribute('aria-pressed')==='true',size+': back on the same numbers counts as the common house');
  await p.locator('[data-f="Basement"]').click();await p.locator('[data-units="2"]').click();await more('Bedroom');await more('Loft');
  ok(await hs.getAttribute('aria-pressed')==='false'&&await sv.isEnabled(),size+': changed numbers are not the common house');const odd=await go();ok(odd.f==='Basement'&&odd.u.length===2&&odd.n.includes('Unit B - Bedroom 4'),size+': the inspection starts with the changed numbers');
  await ask();ok(await house()===h1&&await num('Bedroom')===3&&await num('Loft')===0&&await num('Basement')===0&&await on('Crawlspace').count()===1&&await on('1 (house)').count()===1,size+': the next one starts from the common house again');
  /* go back to it: asks first */
  await more('Loft');await more('Attic');await hs.click();const q=p.locator('[data-askreset]');await q.waitFor();await p.shot('3-ask');await q.locator('[data-x="0"]').click();ok(await num('Attic')===2,size+': Cancel keeps the numbers');
  await hs.click();await q.locator('[data-x="1"]').click();await q.waitFor({state:'detached'});ok(await num('Attic')===1&&await num('Loft')===0&&await hs.getAttribute('aria-pressed')==='true',size+': Yes goes back to the common house');
  /* replace it: asks first */
  await more('Laundry');await sv.click();await p.locator('.overlay').last().locator('[data-x="0"]').click();ok(await house()===h1,size+': Replace, Cancel: not changed');
  await sv.click();await p.locator('.overlay').last().locator('[data-x="1"]').click();await p.waitForFunction(()=>document.querySelector('[data-house]').getAttribute('aria-pressed')==='true');ok(JSON.parse(await house()).areas.find(a=>a.name==='Laundry').n===2,size+': Replace saves the new numbers');await cancel();
  /* the booking wins; a renamed area keeps its count, a new one starts at 1 */
  await ask({foundation:'Slab',type:'Duplex'});ok(await on('Slab').count()===1&&await num('Crawl Space')===0&&await on('2 units').count()===1&&await num('Bedroom')===3,size+': foundation and units from the booking win');await cancel();
  await T(`(async()=>{const t=await DB.get('templates','chtest');t.sections.find(s=>s.name==='Bedroom').name='Bed Room';t.sections.push({id:'new1',name:'Sun Porch',items:[]});await DB.put('templates',t,true)})()`);
  await ask();ok(await num('Bed Room')===3&&await num('Sun Porch')===1,size+': a renamed area keeps its number, a new area starts at 1');
  /* colors follow Section colors */
  const cols=()=>p.evaluate(()=>[...document.querySelectorAll('.sprow:not(.off)')].map(e=>getComputedStyle(e).borderLeftColor));
  let c=await cols();ok(new Set(c).size>5&&c.every((x,k)=>!k||x!==c[k-1]),size+': rainbow: areas next to each other differ');
  const fit=await p.evaluate(()=>{const d=document.querySelector('.secpick'),r=d.getBoundingClientRect();return r.bottom<=innerHeight&&r.right<=innerWidth&&d.scrollWidth<=d.clientWidth&&[...d.querySelectorAll('.sphouse .btn,.sprow .mini')].every(b=>b.getBoundingClientRect().height>=44)&&document.querySelector('.splist').clientHeight>=200});ok(fit,size+': fits the screen, buttons are big enough');
  await cancel();for(const [m,n] of [['one',1],['plain',1]]){await T(`localSet('edcol','${m}')`);await ask();ok(new Set(await cols()).size===n,size+': Section colors "'+m+'" is followed');await cancel()}
  await T(`localSet('edcol','rainbow')`);
  if(process.env.SHOTS){await T(`localSet('uitheme','dark');localSet('uimode','dark');applyTheme()`);await ask();await p.shot('4-dark');await cancel()}
  /* someone who may not edit templates can use it, not change it */
  await T(`{OFF.rolesOn=true;window.__m=mePerson()}`);const may=await T(`can('templates')`);await T(`{const r=personRole(mePerson());OFF.roles={...(OFF.roles||{}),[r]:{...rolePerms(r),templates:false}}}`);
  await ask();const no=await T(`can('templates')`);ok(no||(await sv.count()===0&&await hs.count()===1),size+': without the Templates permission it can be used but not changed ('+may+'/'+no+')');await cancel();
  await p.context().close()}));
await done();
