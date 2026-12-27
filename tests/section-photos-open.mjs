// The Section photos card starts open in every section; a minimized one stays minimized.
// Run: node build-beta.mjs && node tests/section-photos-open.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
for(const size of ['phone','tablet','pc']){
  const p=await open(size),T=p.T;
  const go=(n,id='demo-insp-2')=>T(`(async()=>{S.insp=await DB.get('inspections','${id}');S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.sec=${n};S.view='sec';await render()})()`).then(()=>p.waitForTimeout(150));
  const isOpen=()=>p.locator('.secph').evaluate(d=>d.open),tap=async()=>{await p.locator('.secph>summary .spmin').click();await p.waitForTimeout(500)};
  const N=await T(`(async()=>(await DB.get('inspections','demo-insp-2')).sections.length)()`);
  let all=0;for(let n=0;n<N;n++){await go(n);if(await isOpen()&&await p.locator('.secph [data-a="multicam"]').isVisible())all++}
  ok(all===N&&N>2,size+': open in every section of an inspection',all+' of '+N);
  await go(0);await p.shot('1-open','.secph');
  const h=await p.locator('.secph>summary').evaluate(e=>e.offsetHeight);ok(h>=44,size+': the top line is big enough to tap',String(h));
  await tap();ok(!await isOpen(),size+': tapping Minimize closes it');await p.shot('2-minimized','.secph');
  await T(`rerender()`);await p.waitForTimeout(150);ok(!await isOpen(),size+': it stays minimized when the screen redraws');
  await go(1);ok(await isOpen(),size+': the next section is still open');
  await go(0);ok(!await isOpen(),size+': coming back, it is still minimized');
  await T(`(async()=>{const i=JSON.parse(JSON.stringify(await DB.get('inspections','demo-insp-2')));i.id='spm-new';await DB.put('inspections',i)})()`);
  await go(0,'spm-new');ok(await isOpen(),size+': another inspection starts open');
  await p.reload();await p.ready();await go(0);ok(!await isOpen(),size+': still minimized after the app restarts');
  await tap();ok(await isOpen(),size+': tapping again opens it');await go(1);await go(0);ok(await isOpen(),size+': and it stays open');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),size+': fits the screen');
  await p.context().close()}
await done();
