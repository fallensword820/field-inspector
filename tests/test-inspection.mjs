// "Test inspection" opens blank, like a brand new inspection (Jacob 2026-12-29). Code: openTestInsp in src/app/13-backups-setup-main-taps.js
// Run: node build-beta.mjs && node tests/test-inspection.mjs   (SHOTS=<folder> also saves phone, tablet and PC screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async z=>{const p=await open(z);await p.waitForSelector('#calbody');
  const count=()=>p.T(`(async()=>JSON.stringify([(await DB.all('inspections')).length,(await DB.all('jobs')).length,(await DB.all('clients')).length,(await DB.all('photos')).length]))()`);
  const T=await p.T(`(async()=>{const t=(await DB.all('templates')).filter(t=>!t.locked&&t.sections.length>8).sort((a,b)=>b.sections.length-a.sections.length)[0];const it=t.sections[0].items[0];it.comments=(it.comments||[]).map(cm);
    it.comments.unshift({t:'My own default comment.',color:'',hl:'',uses:0,def:true});await DB.put('templates',t);return {id:t.id,name:t.name,n:t.sections.length}})()`),n0=await count();
  const mem=()=>p.T(`localGet('secpick:${T.id}')`),m0=await mem();
  await p.show('templates');await p.shot('1-templates');
  const btn=p.locator(`[data-a="tsttpl"][data-id="${T.id}"]`);await btn.click();
  await p.locator('.secpick').waitFor();ok(true,z+': asks what the house has, like a new inspection');ok(await p.locator('[data-savehouse]').count()===0,z+': no Save this house in a test');await p.shot('2-house');
  await p.locator('.secpick [data-x]').click();ok(await p.T(`S.view`)==='templates',z+': Cancel stays on Templates');
  await btn.click();await p.locator('.secpick [data-go]').click();await p.waitForFunction(()=>window.__T(`S.view==='insp'`));await p.locator('[data-a="proof"]').waitFor();
  const I=await p.T(`(()=>{const i=S.insp,L=i.sections.flatMap(s=>s.items);return {info:Object.entries(i.info).filter(([k,v])=>v).map(([k])=>k).sort().join(),cover:!!i.cover,ph:inspPhotoIds(i).size,pk:L.flatMap(x=>x.picked||[]).map(x=>x.text),
    rate:L.filter(x=>x.rating||x.notes).length,mat:L.filter(x=>(x.mat||[]).length).length,notes:i.notes}})()`);
  ok(/^date(,inspector)?$/.test(I.info),z+': only the date and inspector are filled in',I.info);
  ok(!I.cover&&!I.ph&&!I.rate&&!I.mat&&!I.notes,z+': no photos, ratings, notes or picked types',JSON.stringify(I));
  ok(I.pk.length>=1&&I.pk.includes('My own default comment.'),z+': his own default comment is there',JSON.stringify(I.pk));
  /* the same as a really new inspection from this template */
  const same=await p.T(`(async()=>{const t=await DB.get('templates','${T.id}'),f=s=>JSON.stringify(s.items.map(i=>[i.name,i.rating,i.mat,(i.picked||[]).map(p=>p.text)]));return S.insp.sections.every(s=>{const x=t.sections.find(y=>y.name===s.base);return f(newSection(x,s.name))===f(s)})})()`);
  ok(same,z+': every section matches a new inspection');
  ok(/Test inspection\.\s*Blank/.test(await p.locator('main .banner').allInnerTexts().then(x=>x.join(' ')))&&!/sample/i.test(await p.locator('main').innerText()),z+': says it is a blank test');
  ok(await p.locator('[data-a="reinsp"],[data-a="reinspnew"]').count()===0,z+': no button that would start a real inspection from it');
  await p.shot('3-open');await p.locator('[data-a="sec"]').first().click();await p.waitForFunction(()=>window.__T(`S.view==='sec'`));await p.waitForTimeout(300);await p.shot('4-section');
  /* work in it, then make sure nothing was kept */
  await p.T(`(async()=>{S.insp.info.address='9 Trial Rd';S.insp.info.client='Trial Person';S.insp.sections[0].items[0].notes='x';await saveInsp()})()`);
  const w=await p.T(`(async()=>(await pdfHTML(S.insp)).length||JSON.stringify(await pdfHTML(S.insp)).length)()`);ok(w>500,z+': the report still builds');
  ok(await count()===n0,z+': no inspection, job, client or photo was saved',n0+' '+await count());ok(await mem()===m0,z+': the house choices are not remembered for real inspections');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),z+': fits the screen');
  await p.show('home');ok(!/9 Trial Rd/.test(await p.locator('#app').innerText()),z+': not on the home screen');
  /* WDI and radon screens say it is a test too */
  for(const k of ['wdi','radon']){const has=await p.T(`(async()=>{for(const t of await DB.all('templates')){if((RN.names.has(t.name)?'radon':NP.isWdi(t)?'wdi':'')!=='${k}')continue;openTestInsp(t);return true}return false})()`);
    if(!has){console.log('note '+z+': no '+k+' template in the test data');continue}await p.waitForTimeout(500);if(await p.locator('.secpick [data-go]').count())await p.locator('.secpick [data-go]').click();await p.waitForTimeout(700);
    ok(/Test inspection\./.test(await p.locator('main').innerText()),z+': '+k+' says it is a test');await p.shot('5-'+k)}
}));
await done();
