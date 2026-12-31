// Always-in-report comments above/below: chosen in each section only; Report design has no template-wide choice and can't change it.
// Run: node build-beta.mjs && node tests/refs-position.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
for(const size of process.env.SIZE?[process.env.SIZE]:['phone','tablet','pc']){const p=await open(size),T=p.T,N=size+': ';
  /* a template that was saved with the old template-wide choice "Above" */
  await T(`(async()=>{const i=await DB.get('inspections','demo-insp-2'),t=(await DB.all('templates')).find(x=>x.name===i.templateName);t.locked=false;t.design={...DESIGN0,...(t.design||{}),refsPos:'top'};
    const mk=()=>[{text:'',caption:'ALWAYS NOTE',capR:plainRuns('ALWAYS NOTE')}];for(const k of [0,1,2]){t.sections[k].refs=mk();delete t.sections[k].refsPos}t.sections[1].refsPos='bottom';await DB.put('templates',t);
    window.__t=t.id;window.__open=async()=>{S.tpl=await DB.get('templates',t.id);S.tpl.sections.slice(0,3).forEach(x=>OPEN.add('tref_'+x.id));S.stack=[{view:'home',sec:0}];S.view='tpl';await render()}})()`);
  const where=async k=>T(`(async()=>{const t=await DB.get('templates',__t),i=await DB.get('inspections','demo-insp-2');i.sections=[{...i.sections[0],id:'x',name:t.sections[${k}].name,base:'',refs:t.sections[${k}].refs}];return Object.keys(refGroups(i.sections[0],await designOf(i))).join()})()`);
  const lit=async k=>T(`[...document.querySelectorAll('[data-a="trpos"][data-si="${k}"]')].filter(x=>x.classList.contains('on')).map(x=>x.dataset.v).join()`);
  const all=async()=>[await where(0),await where(1),await where(2)].join();
  ok(await all()==='top,bottom,top',N+'nothing moves by itself',await all());
  await T(`__open()`);await p.locator('[data-a="trpos"][data-si="2"]').first().waitFor({state:'attached'});
  ok(await p.locator('[data-a="trpos"][data-si="0"]').count()===2&&!/Template default/.test(await p.locator('main').last().innerText()),N+'section: only Above and Below, no Template default');
  ok(await lit(0)==='top'&&await lit(1)==='bottom',N+'section shows where it really prints',await lit(0)+'/'+await lit(1));
  await p.locator('[data-a="trpos"][data-si="0"][data-v="bottom"]').click();await p.waitForTimeout(300);ok(await lit(0)==='bottom'&&await lit(2)==='top',N+'Below lights up, other sections stay');
  await p.shot('section','[data-a="trpos"][data-si="0"]');
  await p.locator('[data-a="tplsave"]').first().click();await p.waitForTimeout(700);ok(await all()==='bottom,bottom,top',N+'saved for that section only',await all());
  /* Report design */
  await p.locator('[data-a="design"]').first().click();await p.locator('[data-a="dzsave"]').waitFor();
  ok(await p.locator('[data-k="refsPos"]').count()===0&&!/Always-in-report comments/.test(await p.locator('main').last().innerText()),N+'Report design: choice is gone');
  ok(await p.locator('main b',{hasText:'Layout of each item'}).count()===1,N+'the rest of the layout card is there');
  await p.evaluate(()=>{[...document.querySelectorAll('main b')].find(x=>x.textContent==='Layout of each item').closest('.card').id='laycard'});await p.shot('design','#laycard');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),N+'nothing runs off the side');
  await p.locator('[data-a="dzreset"]').click();await p.locator('.overlay button',{hasText:/reset|yes/i}).first().click();await p.waitForTimeout(400);await p.locator('[data-a="dzsave"]').click();await p.waitForTimeout(700);
  ok(await all()==='bottom,bottom,top',N+'Reset to default + Save design leaves every section alone',await all());
  /* next to an item, then back */
  await T(`__open()`);const v=await T(`'before:'+S.tpl.sections[1].items[0].name`);await p.locator('[data-trposi="1"]').selectOption(v);await p.waitForTimeout(300);ok(await lit(1)==='',N+'printing next to an item: neither button lit');
  await p.locator('[data-a="trpos"][data-si="1"][data-v="top"]').click();await p.waitForTimeout(300);ok(await lit(1)==='top'&&await p.locator('[data-trposi="1"]').inputValue()==='',N+'Above takes over again');
  await p.context().close()}
await done();
