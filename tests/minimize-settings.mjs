// Minimize the cards in More (Jacob 2026-12-31). Code: src/app/06e-minimize-settings.js
// Run: node build-beta.mjs && node tests/minimize-settings.mjs   (SHOTS=<folder> also saves phone, tablet and PC screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async z=>{const p=await open(z),wait=(t=450)=>p.waitForTimeout(t);
  const group=async(g,k)=>{await p.T(`(async()=>{S.stack=[{view:'home',sec:0}];S.view='menu';await render();await mgOpen('${g}'${k?`,'${k}'`:''})})()`);await wait()};
  const min=k=>p.locator(`#mg-${k}>.card`).evaluate(e=>e.classList.contains('min')),h=k=>p.locator(`#mg-${k}>.card`).evaluate(e=>Math.round(e.getBoundingClientRect().height)),head=k=>p.locator(`#mg-${k} .mgfh`),arrow=k=>p.locator(`#mg-${k} .mgfv`),all=v=>p.locator(`[data-mgfall="${v}"]`);
  /* every card of every group has it */
  for(const g of await p.T('mgVis().map(x=>x.k)')){await group(g);const r=await p.evaluate(()=>[...document.querySelectorAll('.mgc>.card')].filter(c=>!c.querySelector(':scope>.mgfh>.mgfv')).map(c=>c.parentElement.id));ok(!r.length,`${z}: every card in ${g} can be minimized`,r.join())}
  const office=await p.T('JSON.stringify(OFF)');
  await group('company');ok(!await min('logo')&&await h('logo')>120,z+': cards start open');await p.shot('1-open');
  await head('logo').click({position:{x:40,y:20}});ok(await min('logo')&&await h('logo')<56&&await h('logo')>=44,z+': a tap on the heading minimizes it',await h('logo'));
  await arrow('tz').click();ok(await min('tz')&&await arrow('tz').getAttribute('aria-expanded')==='false',z+': so does the arrow');await p.shot('2-two-minimized');
  await p.T('rerender()');ok(await min('logo')&&await min('tz')&&!await min('biz'),z+': stays that way when the page is redrawn');
  await group('booking');await group('company');ok(await min('logo')&&!await min('biz'),z+': and after another page');
  await all('1').click();ok(await p.locator('.mgf:not(.min)').count()===0,z+': Minimize all');await p.shot('3-company-all');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),z+': fits');
  await group('booking');ok(!await min('svc'),z+': only on that page');
  /* On/Off in a heading keeps working, open or minimized */
  await arrow('travel').click();const on=()=>p.T('JSON.stringify(OFF)');const a=await on();await head('travel').locator('button:not(.mgfv):not(.on)').first().click();await wait();ok(await on()!==a&&await min('travel'),z+': On/Off in a heading works while minimized');
  await head('travel').locator('button:not(.mgfv):not(.on)').first().click();await wait();ok(await min('travel'),z+': and back');await all('1').click();await p.shot('4-booking-all');
  await group('features');await all('1').click();await p.shot('5-features-all');await arrow('feat').click();ok(!await min('feat')&&await min('ftattn'),z+': open one, the rest stay minimized');
  await group('device');await arrow('wake').click();ok(await min('wake'),z+': Keep the screen on minimizes');await arrow('wake').click();await p.locator('[data-wake]').click();await p.locator('[data-wake]').click();
  /* jumps open a card for that visit only */
  await group('company','logo');await wait(500);ok(!await min('logo'),z+': Find a setting opens the card it jumps to');await p.T('rerender()');ok(!await min('logo'),z+': and it stays open there');
  await group('booking');await group('company');ok(await min('logo'),z+': minimized again next time');
  await p.T(`stJump('st-tz')`);await wait();ok(!await min('tz'),z+': the to-do list jump opens it too');
  await all('').click();ok(await p.locator('.mgf.min').count()===0,z+': Open all');
  /* keyboard, restart, agreements page, without rainbow colors */
  await arrow('biz').focus();await p.keyboard.press('Enter');ok(await min('biz'),z+': Enter works');
  await p.reload();await p.ready();await group('company');ok(await min('biz')&&!await min('logo'),z+': remembered after the app restarts');
  await p.T(`localSet('rbh','0');applyTheme()`).catch(()=>{});await p.T(`(async()=>{rbOn('rbh')&&localSet('rbh','');applyTheme();await rerender()})()`);ok(await min('biz')&&await h('biz')<60,z+': works with plain colors',await h('biz'));await p.shot('6-plain');
  await p.show('agrset');ok(await p.locator('.mgfall').count()===1,z+': Agreements page has it');await p.locator('#st-agmap .mgfv').click();ok(await p.locator('#st-agmap').evaluate(e=>e.classList.contains('min')),z+': and it minimizes');
  ok(await p.T('JSON.stringify(OFF.inspectors)')===JSON.stringify(JSON.parse(office).inspectors),z+': no setting changed');
}));
await done();
