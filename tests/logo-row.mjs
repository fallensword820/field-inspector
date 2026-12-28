// Report design & layout: the company logo's picture, Change / Remove, position, size and space sit together in the logo's own row.
// Run: node build-beta.mjs && node tests/logo-row.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
for(const size of process.env.SIZE?[process.env.SIZE]:['phone','tablet','pc']){const p=await open(size),T=p.T,N=size+': ';
  await T(`(async()=>{REP.logo='';S.logoURL='';S.tpl=JSON.parse(JSON.stringify((await DB.all('templates'))[0]));S.tpl.locked=false;delete S.tpl.design;S.stack=[{view:'home',sec:0},{view:'tpl',sec:0}];S.view='design';await render()})()`);
  const row=p.locator('.cvrow .cvlogo');await row.waitFor();
  ok(await row.locator('label[for=logo_in]').innerText()==='+ Add logo'&&await row.locator('[data-a=logodel]').count()===0,N+'without a logo the row offers + Add logo');
  /* A drawn logo goes in through the real file box */
  const png=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=300;c.height=300;const x=c.getContext('2d');x.fillStyle='#f0a020';x.beginPath();x.arc(150,150,130,0,7);x.fill();x.fillStyle='#16324f';x.fillRect(90,120,50,130);x.fillRect(155,80,60,170);return c.toDataURL('image/png').split(',')[1]});
  await p.locator('#logo_in').setInputFiles({name:'logo.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});await row.locator('img').waitFor();
  ok(await row.locator('label[for=logo_in]').innerText()==='Change'&&await row.locator('[data-a=logodel]').count()===1&&await row.locator('select').count()===3,N+'picture, Change, Remove and the three settings share the row');
  ok(await p.locator('#logo_in').count()===1&&await p.locator('label[for=logo_in]').count()===1,N+'the logo buttons are there only once');
  const g=await row.evaluate(r=>{const R=[...r.querySelectorAll('img,.btn,select')].map(e=>e.getBoundingClientRect());return {lines:new Set(R.map(b=>Math.round((b.top+b.bottom)/2/8))).size,w:document.documentElement.scrollWidth<=innerWidth+1}});
  ok(g.w,N+'nothing runs off the side');ok(g.lines<=(size==='pc'?1:2),N+'one line on PC, two on a phone and tablet',JSON.stringify(g));
  await p.shot('1-logo-row','.card:has(.cvlogo)');
  await row.locator('select').first().selectOption('right');await p.waitForTimeout(250);await row.locator('select').nth(1).selectOption('L');await p.waitForTimeout(250);
  ok(await T(`(()=>{const x=cvOf(designFrom(S.tpl)).find(x=>x.k==='logo');return x.align+x.size})()`)==='rightL',N+'the settings still work');
  /* Part turned off: the logo itself can still be changed, it prints on invoices too */
  await row.locator('xpath=..').locator('[data-cvon]').uncheck();await p.waitForTimeout(250);
  ok(await row.locator('select').count()===0&&await row.locator('[data-a=logodel]').count()===1,N+'unticked: only the logo buttons stay');
  await row.locator('[data-a=logodel]').click();await p.getByRole('button',{name:'Remove',exact:true}).last().click();await p.waitForTimeout(400);
  ok(await T(`REP.logo===''`)&&await row.locator('img').count()===0,N+'Remove takes the logo off');
  await p.context().close()}
await done();
