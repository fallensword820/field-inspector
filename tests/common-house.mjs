// "What does this house have?": houses saved by name on the template (new inspections start with the starred one) and the area colors.
// Run: node build-beta.mjs && node tests/common-house.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
const AREAS=['Grounds','Exterior','Roof','Garage','Detached Garage','Attic','Basement','Crawl Space','Eat-in Kitchen','Laundry','Living Room','Dining Room','Family Room','Media Room','Bonus Room','Loft','Bathroom','Bedroom'];
await Promise.all(['phone','tablet','pc'].map(async size=>{const p=await open(size),T=p.T;
  await T(`(async()=>{await DB.put('templates',{id:'chtest',name:'Residential',updatedAt:1,sections:${JSON.stringify(AREAS)}.map((n,k)=>({id:'a'+k,name:n,items:[{id:'i'+k,name:'Walls',mats:[],comments:[]}]}))},true);S.stack=[{view:'home',sec:0}];S.view='new';await render()})()`);
  const ask=async(info={})=>{await T(`void (async()=>{window.__r='open';window.__r=await askSecs(await DB.get('templates','chtest'),${JSON.stringify(info)})})()`);await p.locator('.secpick').waitFor()};
  const row=n=>p.locator('.sprow').filter({has:p.getByRole('button',{name:'One more '+n,exact:true})}),num=async n=>+await row(n).locator('.spn').innerText();
  const more=n=>row(n).getByRole('button',{name:'One more '+n,exact:true}).click(),less=n=>row(n).getByRole('button',{name:'One less '+n,exact:true}).click();
  const sv=p.locator('[data-savehouse]'),hs=p.locator('.secpick [data-house]'),hb=n=>hs.filter({hasText:n}),isOn=async n=>await hb(n).getAttribute('aria-pressed')==='true',on=l=>p.locator('.secpick .seg button.on',{hasText:l}),go=async()=>{await p.locator('[data-go]').click();await p.waitForFunction(()=>window.__r&&window.__r!=='open');return p.evaluate(()=>({n:window.__r.sections.map(s=>s.name),f:window.__r.foundation,u:window.__r.units}))};
  const cancel=()=>p.locator('.secpick [data-x]').click(),tpl=()=>T(`(async()=>{const {houses,houseDef,house}=await DB.get('templates','chtest');return {houses,houseDef,house}})()`),kept=async()=>JSON.stringify((await tpl()).houses);
  const D=p.locator('.hsdlg'),hrow=n=>D.locator(`.hsrow:has(input[value="${n}"])`),done2=async()=>{await D.locator('[data-x]').click();await D.waitFor({state:'detached'})},yes=async(v=1)=>{const o=p.locator('.overlay').last();await o.locator(`[data-x="${v}"]`).click();await p.waitForTimeout(250)};
  const save=async n=>{await sv.click();await D.locator('#hs_new').fill(n);await D.locator('.hsnew button').click();await hrow(n).waitFor();await done2()};
  /* nothing saved yet: as before, the last house is remembered */
  await ask();ok(await hs.count()===0&&await sv.count()===1,size+': nothing saved yet: only Save this house');
  await less('Loft');await go();await ask();ok(await num('Loft')===0,size+': with nothing saved the last numbers come back');await cancel();
  /* the common house saved before houses had names comes along */
  await T(`(async()=>{const t=await DB.get('templates','chtest');t.house={areas:t.sections.map(s=>({id:s.id,name:s.name,n:s.name==='Bedroom'?3:s.name==='Loft'?0:1})),foundation:'Crawlspace',units:1};await DB.put('templates',t,true)})()`);
  await ask();ok(await hs.count()===1&&await isOn('Common house')&&await num('Bedroom')===3&&await on('Crawlspace').count()===1&&await num('Basement')===1,size+': the common house saved earlier is there and is the start');
  /* save more, by name */
  await p.locator('[data-f="Crawlspace"]').click();ok(!await isOn('Common house'),size+': changed numbers are not the saved house');
  await sv.click();await hrow('Common house').locator('input').fill('Ranch');await hrow('Common house').locator('[data-hupd]').click();await yes();await done2();
  ok(await isOn('Ranch')&&(await tpl()).houses.length===1&&(await tpl()).house.areas.find(a=>a.name==='Basement').n===0,size+': renamed to Ranch and updated');
  await p.locator('[data-f="Basement"]').click();await more('Bedroom');await more('Bathroom');await save('Two-story');ok(await isOn('Two-story')&&!await isOn('Ranch'),size+': a second house saved by name');
  await p.locator('[data-units="2"]').click();await save('Duplex');
  let t=await tpl();ok(t.houses.map(h=>h.name).join()==='Ranch,Two-story,Duplex'&&t.houseDef===t.houses[0].id&&t.houses[2].units===2,size+': three houses kept on the template, so they sync');
  /* pick one with a tap */
  await hb('Ranch').click();ok(await isOn('Ranch')&&await num('Bedroom')===3&&await on('1 (house)').count()===1&&!await p.locator('[data-askreset]').count(),size+': one tap picks another house');
  await hb('Two-story').click();ok(await num('Bedroom')===4&&await num('Bathroom')===2&&await on('Basement').count()===1,size+': and back');await p.waitForTimeout(100);await row('Grounds').scrollIntoViewIfNeeded();await p.shot('1-houses');
  await hb('Duplex').click();const du=await go();ok(du.u&&du.u.length===2&&du.n.includes('Unit B - Bedroom 4'),size+': the inspection starts with the picked house');
  await ask();ok(await isOn('Ranch')&&await num('Bedroom')===3,size+': the next one starts with the starred house');
  /* a changed screen asks before another house replaces it, and never changes the saved ones */
  const k0=await kept();await row('Grounds').scrollIntoViewIfNeeded();const y0=(await row('Grounds').boundingBox()).y;await more('Grounds');ok(Math.abs((await row('Grounds').boundingBox()).y-y0)<1,size+': the list does not move when a number changes');
  const q=p.locator('[data-askreset]');await hb('Ranch').click();await q.waitFor();await yes(0);ok(await num('Grounds')===2,size+': Cancel keeps the numbers');
  await hb('Two-story').click();await q.waitFor();await yes();ok(await num('Grounds')===1&&await isOn('Two-story')&&await kept()===k0,size+': Yes changes to the picked house, the saved houses stay the same');
  /* the box: star, names, update, remove */
  await more('Attic');await sv.click();await D.waitFor();await p.shot('2-box');
  const box=await D.evaluate(d=>{const r=d.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&d.scrollWidth<=d.clientWidth&&[...d.querySelectorAll('.hsrow button')].every(b=>b.getBoundingClientRect().height>=44)&&[...d.querySelectorAll('.hsrow input')].every(i=>i.clientWidth>=110)});ok(box,size+': the box fits the screen');
  await D.locator('.hsnew button').click();ok(await kept()===k0,size+': no name, nothing saved');
  await D.locator('#hs_new').fill('ranch');await D.locator('.hsnew button').click();await yes(0);ok(await kept()===k0,size+': the same name asks before replacing');
  await hrow('Duplex').locator('input').fill('Ranch');await hrow('Duplex').locator('input').blur();await p.waitForTimeout(200);ok(await kept()===k0&&await hrow('Duplex').locator('input').inputValue()==='Duplex',size+': two houses cannot share a name');
  await hrow('Two-story').locator('[data-star]').click();await D.locator('.hsstar.on[aria-label*="Two-story"]').waitFor();t=await tpl();ok(t.houseDef===t.houses[1].id&&t.house.areas.find(a=>a.name==='Bedroom').n===4,size+': the star moves');
  await hrow('Duplex').locator('[data-hrm]').click();ok((await tpl()).houses.length===3,size+': one tap on × removes nothing');await hrow('Duplex').locator('[data-hrm]').click();await hrow('Duplex').waitFor({state:'detached'});ok((await tpl()).houses.length===2,size+': the second tap does');
  await hrow('Two-story').locator('input').fill('2 "story" <b>');await done2();await p.waitForTimeout(200);await cancel();
  await ask();ok(await hs.count()===2&&(await hs.nth(1).innerText()).includes('2 "story" <b>')&&await hs.nth(1).getAttribute('aria-pressed')==='true'&&await num('Attic')===1,size+': renamed by typing, and it is now the start');
  await sv.click();for(let k=0;k<2;k++)await D.locator('[data-hrm]').nth(1).click();await p.waitForFunction(()=>document.querySelectorAll('.hsrow').length===1);t=await tpl();ok(t.houseDef===t.houses[0].id&&t.houses[0].name==='Ranch',size+': removing the starred house passes the star on');await done2();await cancel();
  /* the booking wins; a renamed area keeps its count, a new one starts at 1 */
  await ask({foundation:'Slab',type:'Duplex'});ok(await hs.count()===1&&await on('Slab').count()===1&&await num('Crawl Space')===0&&await on('2 units').count()===1&&await num('Bedroom')===3,size+': foundation and units from the booking win');await cancel();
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
