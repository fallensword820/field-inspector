// "And" on a ★ default comment: it stays, in its place, when other comments are added; without it the default goes as before (Jacob 2027-01-02).
// Run: node build-beta.mjs && node tests/and-default.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async size=>{
  const p=await open(size),T=p.T,same=(a,b,t)=>ok(JSON.stringify(a)===JSON.stringify(b),size+': '+t,'got '+JSON.stringify(a));
  const AD='The sink drainage was adequate.',ST='The drain stopper was missing.',LK='The drain was leaking.';
  const fresh=async()=>{await T(`(async()=>{const C=(t,mg,x)=>({t,color:'blue',hl:'',uses:0,mg,...x}),i=await DB.get('inspections','demo-insp-2');S.insp=i;i.sections=[newSection({id:'s1',name:'Kitchen',items:[{id:'sk',name:'Sink',matName:'Drainage',mats:['Single','Double'],comments:[
    C('${AD}','m|*',{def:true}),C('${ST}','m|*',{color:'orange'}),C('${LK}','m|*',{color:'red'}),C('Single drain default.','m|Single',{def:true})]}]})];S.sec=0;const x=i.sections[0].items[0];for(const k of ['','~m'])OPEN.add(x.id+k);await go('sec');HIST.look();await saveInsp()})()`);await p.waitForSelector('#app .crow .chip');await p.waitForTimeout(300)};
  const pk=()=>T('S.insp.sections[0].items[0].picked.map(p=>p.text)'),hit=async t=>{await p.locator('#app .chip[data-a="cmt"]',{hasText:t}).click();await p.waitForTimeout(350)},wait=()=>p.waitForTimeout(350);
  const inList=p.locator('#app .crow .andb').first(),onBox=p.locator('#app .pk .andb:visible'),top=async n=>{if(!process.env.SHOTS)return;await p.evaluate(()=>{document.querySelectorAll('.toast').forEach(x=>x.remove());const e=document.querySelector('#app .item');scrollTo(0,e.getBoundingClientRect().top+scrollY-70)});await wait();await p.screenshot({path:`${process.env.SHOTS}/${n}-${size}.png`})};
  await fresh();same(await pk(),[AD],'starts with the default');
  ok(await p.locator('#app .crow .andb').count()===2&&await onBox.count()===1,size+': And beside both defaults in the list and on the picked one, nowhere else');
  ok(await inList.getAttribute('aria-pressed')==='false',size+': off at first');
  ok((await p.locator('#app .andb:visible').evaluateAll(L=>L.every(x=>x.offsetWidth>=44&&x.offsetHeight>=40)))&&await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),size+': big enough to tap, nothing runs off the page');
  await top('1-and-off');
  await hit(LK);same(await pk(),[LK],'without And the default goes, as before');ok(await onBox.count()===0&&await p.locator('#app .crow .andb').count()===2,size+': no And on other comments');
  await inList.click();await wait();same(await pk(),[AD,LK],'And beside a default that went puts it back, in its place');
  await fresh();await inList.click();await wait();ok(await onBox.getAttribute('aria-pressed')==='true',size+': on in both places');
  await hit(ST);same(await pk(),[AD,ST],'with And the default stays, in its place');await top('2-and-on');
  await p.locator('#app .cmtplus').first().click();await p.fill('#newcmt','Typed by hand.');await p.click('.overlay .btn.primary');await wait();same(await pk(),[AD,ST,'Typed by hand.'],'and it stays with a typed comment');
  /* saved and opened again */
  ok(await T("DB.get('inspections','demo-insp-2').then(i=>!!i.sections[0].items[0].picked[0].and)"),size+': saved with the inspection');
  await onBox.click();await wait();ok(await inList.getAttribute('aria-pressed')==='false',size+': turned off on the box');same(await pk(),[AD,ST,'Typed by hand.'],'turning it off removes nothing by itself');
  await p.locator('[data-a="hundo"]').first().click();await p.waitForTimeout(500);ok(await inList.getAttribute('aria-pressed')==='true',size+': Undo turns it on again');
  await onBox.click();await wait();await hit(LK);same(await pk(),[ST,'Typed by hand.',LK],'off: the next comment removes the default');
  await hit(AD);ok(await inList.getAttribute('aria-pressed')==='true',size+': a default turned back on by hand stays, so And shows on');
  await inList.click();await wait();await hit(LK);await hit(LK);ok(!(await pk()).includes(AD),size+': and And can be turned off on that one too');
  /* minimized box, option defaults, report */
  await fresh();await p.locator('#app .pk .pkfold').first().click();await wait();ok(await onBox.isVisible()&&await p.locator('#app .pk.pkf').count()===1,size+': And still shows on a minimized comment');await top('3-minimized');
  await onBox.click();await wait();await p.locator('#app .qchip[data-a="mat"]',{hasText:'Single'}).click();await wait();same(await pk(),[AD,'Single drain default.'],'each default has its own And');
  await hit(ST);same(await pk(),[AD,ST],'only the one with And stays');
  await T("go('report')");await p.waitForSelector('#app .ritem');const h=await p.evaluate(()=>document.querySelector('#app main').textContent);ok(h.includes(AD)&&h.indexOf(AD)<h.indexOf(ST),size+': the report prints both, the default first');await p.shot('4-report','#app .ritem');
  await p.context().close()}));
await done();
