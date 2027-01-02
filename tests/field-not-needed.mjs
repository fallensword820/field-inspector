// X on a Property & client setting: left out of the report, kept in the inspection; empty ones without an X are listed as missing (Jacob 2027-01-02). Code: src/app/04u-field-not-needed.js
// Run: node build-beta.mjs && node tests/field-not-needed.mjs   (SHOTS=<folder> also saves phone, tablet and PC screenshots)
import {execFileSync} from 'node:child_process';import {start} from './_app.mjs';
const SHOTS=process.env.SHOTS||'',{open,ok,done}=await start();
const INFO={address:'1450 County Road 12',city:'Millbrook, IN 46000',client:'Sample Client',phone:'(555) 555-0100',email:'client@example.com',date:'2026-12-22',inspector:'Pat Inspector',yearBuilt:'1949',type:'Single family',entrance:'',occupancy:'Vacant',weather:'Foggy and grim',recentRain:'Yes',ground:'Dry',temp:"40's",lowTemp:'',time:'12:49 PM',endTime:'5:02 PM',sqft:'1850',foundation:'Slab',utilities:'All on',present:'Buyer'};
await Promise.all(['phone','tablet','pc'].map(async z=>{const p=await open(z);await p.waitForSelector('#calbody');
  const view=v=>p.T(`(async()=>{S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.view='${v}';await render()})()`),A=s=>p.T(`(()=>{const i=S.insp;return ${s}})()`);
  await p.T(`(async()=>{const i=S.insp=await DB.get('inspections','demo-insp-2');i.info=${JSON.stringify(INFO)};delete i.jobId;await DB.put('inspections',i);REP.inspectorName='Office Name'})()`);await view('info');
  const X=k=>p.locator(`#fx_${k} .fldx`),two=async k=>{await X(k).click();await X(k).click();await p.waitForTimeout(500)},miss=()=>p.T(`(async()=>((await RCHK.list(S.insp)).find(x=>x.go==='info')||{L:['']}).L[0])()`);
  const pdf=()=>p.T(`(async()=>{const r=await pdfHTML(S.insp);return r.html.replace(/<style[\\s\\S]*?<\\/style>/g,'').replace(/<[^>]+>/g,' ')+JSON.stringify(r.hf)})()`);
  /* every setting has one; it covers neither a label nor a box, and is big enough to tap */
  const lay=()=>p.evaluate(()=>{const F=[...document.querySelectorAll('.infol>.fld')],bad=[],q=parseFloat(getComputedStyle(document.documentElement).zoom)||1;for(const f of F){const x=f.querySelector(':scope>.fldx');if(!x){bad.push('none '+f.id);continue}const r=x.getBoundingClientRect();if(r.width<43*q||r.height<36*q)bad.push('small '+f.id);
      const hit=document.createRange();for(const e of f.querySelectorAll('input:not([type=hidden]),select,button:not(.fldx),label')){const t=e.tagName==='LABEL'?[...e.childNodes].find(n=>n.nodeType===3&&n.data.trim()):null;let b;if(t){hit.selectNodeContents(t);b=hit.getBoundingClientRect()}else if(e.tagName==='LABEL')continue;else b=e.getBoundingClientRect();
        if(b.width&&b.left<r.right-1&&b.right>r.left+1&&b.top<r.bottom-1&&b.bottom>r.top+1)bad.push('over '+f.id+' '+(e.id||e.tagName))}}
    return {n:F.length,bad,fits:document.documentElement.scrollWidth<=innerWidth+1}});
  for(const q of ['','120','150','']){await p.T(`(localSet('uizoom','${q||100}'),applyZoom())`);await p.waitForTimeout(150);const l=await lay();ok(l.n===22&&!l.bad.length&&l.fits,`${z}: an X on every setting, clear of everything (${q||100}% text)`,JSON.stringify(l))}
  ok(await miss()==='Missing: Main entrance faces, Lowest temp in 24 hours',z+': empty settings are listed as missing',await miss());
  const before=await pdf();ok(/Foggy and grim/.test(before)&&/Pat Inspector/.test(before),z+': before: both print');
  await X('weather').click();await p.waitForTimeout(150);ok(!await A('i.infoOff&&i.infoOff.weather')&&/again: Weather conditions not needed/.test(await p.locator('.toast').innerText()),z+': one tap only warns');await p.waitForTimeout(3100);
  await two('weather');ok(await A(`i.infoOff.weather===1&&i.info.weather==='Foggy and grim'`)&&await p.locator('#fx_weather.fldoff').count()===1&&!await p.locator('#i_weather').count(),z+': two taps fade it, what was filled in is kept');
  ok(/Weather conditions left out of the report/.test(await p.locator('.undobar').innerText()),z+': Undo is offered');
  await two('entrance');await two('inspector');const t=await pdf();ok(!/Foggy and grim|Weather conditions/.test(t)&&!/Pat Inspector|Office Name/.test(t)&&/State of occupancy/.test(t),z+': gone from the PDF, and no other inspector name in its place');
  ok(!/Foggy and grim|Pat Inspector/.test(await p.T(`vReport()`)),z+': gone from View report');
  ok(await miss()==='Missing: Lowest temp in 24 hours',z+': a setting with an X is not missing',await miss());ok((await lay()).bad.length===0,z+': the X stays clear when faded',JSON.stringify(await lay()));
  if(SHOTS){await p.evaluate(()=>document.querySelectorAll('.toast').forEach(e=>e.remove()));await p.shot('1-faded','#fx_type')}
  await p.locator('#fx_date').scrollIntoViewIfNeeded();
  await view('insp');ok(/1 blank/.test(await p.locator('main [data-a="info"]').innerText()),z+': the inspection screen counts only what is still empty');
  await p.locator('main [data-a="proof"]').click();await p.locator('.rchk').waitFor();if(SHOTS){await p.waitForTimeout(300);await p.screenshot({path:`${SHOTS}/2-missing-${z}.png`})}
  await p.locator('.rchkb',{hasText:'Property and client'}).click();await p.waitForTimeout(600);ok(await p.evaluate(()=>{const e=document.getElementById('fx_lowTemp'),r=e&&e.getBoundingClientRect();return !!e&&/solid/.test(e.style.outline)&&r.top>=40&&r.top<innerHeight-100}),z+': a tap on the line goes to the empty setting');
  if(z==='pc'){const [d]=await Promise.all([p.waitForEvent('download',{timeout:60000}),p.T(`exportWord(S.insp)`)]),w=execFileSync('unzip',['-p',await d.path(),'word/document.xml'],{maxBuffer:1e8}).toString();ok(!/Foggy and grim|Pat Inspector|Office Name/.test(w)&&/State of occupancy/.test(w),'pc: Word leaves them out too');
    ok(await p.T(`(()=>{const J=x=>JSON.parse(JSON.stringify(x)),b=J(S.insp);delete b.infoOff;const m=J(b),t=J(b);m.infoOff={weather:1};t.infoOff={email:1};const R=merge3(b,m,t,true),b2=J(m),m2=J(m);m2.infoOff={};const R2=merge3(b2,m2,J(m),false);return !R.flags.length&&R.res.infoOff.weather===1&&R.res.infoOff.email===1&&!R2.res.infoOff.weather&&!R2.flags.length})()`),'pc: two devices are combined');
    await p.T(`S.insp.infoOff={...S.insp.infoOff,address:1,date:1}`);const [d2]=await Promise.all([p.waitForEvent('download',{timeout:60000}),p.T(`exportWord(S.insp)`)]);ok(/^2026-12-22 1450 County Road 12/.test(d2.suggestedFilename()),'pc: the file keeps its name',d2.suggestedFilename());await p.T(`(delete S.insp.infoOff.address,delete S.insp.infoOff.date)`)}
  await two('weather');ok(await A(`!i.infoOff.weather`)&&await p.locator('#i_weather').inputValue()==='Foggy and grim',z+': two taps bring it back as it was');await two('inspector');await two('entrance');ok(await pdf()===before,z+': the report is the same as at the start');
  await two('email');await p.locator('.undobar button').click();await p.waitForTimeout(500);ok(await A(`!(i.infoOff||{}).email`)&&await p.locator('#i_email').count()===1,z+': Undo brings it back too');
  ok(await p.T(`(async()=>{const i=await DB.get('inspections','demo-insp-2');return !Object.values(i.infoOff||{}).some(Boolean)})()`),z+': saved');
  await p.show('new');ok(!await p.locator('.fldx').count()&&await p.locator('.infol .fld').count()===22,z+': New inspection has no X')}));
await done();
