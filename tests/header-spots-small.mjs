// Section photos card: the template's header pictures are not shown while inspecting (they still print); open spots are small buttons.
// Run: node build-beta.mjs && node tests/header-spots-small.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
for(const size of ['phone','tablet','pc']){
  const p=await open(size),T=p.T;
  await T(`(async()=>{const mk=async(id,d,x)=>{const c=document.createElement('canvas');c.width=1200;c.height=900;d(c.getContext('2d'));await DB.put('photos',{id,blob:await new Promise(r=>c.toBlob(r,'image/jpeg',.8)),...x})};
    const logo=w=>g=>{g.fillStyle='#fff';g.fillRect(0,0,1200,900);g.strokeStyle='#222';g.lineWidth=50;g.beginPath();g.moveTo(150,480);g.lineTo(600,180);g.lineTo(1050,480);g.stroke();g.fillStyle='#111';g.font='bold 150px sans-serif';g.textAlign='center';g.fillText(w,600,720)},wall=h=>g=>{g.fillStyle='hsl('+h+' 35% 62%)';g.fillRect(0,0,1200,900);g.fillStyle='#fff9';g.fillRect(350,250,480,420)};
    for(const w of ['L','C','R'])await mk('ref-'+w,logo('Garage '+w),{ref:true});for(const [n,h] of [['a',20],['b',110],['c',210]])await mk('own-'+n,wall(h),{inspectionId:'demo-insp-2'});
    const i=await DB.get('inspections','demo-insp-2'),t=(await DB.all('templates')).find(x=>x.name===i.templateName);window.__tid=t.id;window.__sn=baseName(i.sections[0])})()`);
  /* tpl: template pictures {hpL,hphoto,hpR}, wide: full-width spot, own: this inspection's photos per spot, sp: section photos */
  const set=(tpl,{wide='',own={},sp=[]}={})=>T(`(async()=>{const t=await DB.get('templates',__tid),x=t.sections.find(x=>x.name===__sn);for(const f of ['hpL','hphoto','hpR','hpW'])delete x[f];Object.assign(x,${JSON.stringify(tpl)});${wide?`x.hpW='${wide}';`:''}await DB.put('templates',t);
    const i=await DB.get('inspections','demo-insp-2'),s=i.sections[0];for(const f of ['hpL','hphoto','hpR','hpOff'])delete s[f];Object.assign(s,${JSON.stringify(own)});s.photos=${JSON.stringify(sp)};await DB.put('inspections',i);S.insp=i;
    S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.sec=0;S.view='sec';OPEN.add('sp_'+s.id);await render()})()`);
  const btns=()=>p.locator('.secph [data-a=hpadd]').allInnerTexts().then(a=>a.join(' ')),n=s=>p.locator('.secph '+s).count(),sec=k=>T(`JSON.stringify(S.insp.sections[0].${k}||'')`).then(JSON.parse),
    imgs=()=>T(`(async()=>{const i=S.insp,e=document.createElement('div');e.innerHTML=await sectionHTML(i.sections[0],await designOf(i));return e.querySelectorAll('img').length})()`);
  const all={hpL:'ref-L',hphoto:'ref-C',hpR:'ref-R'};

  /* the section has other pictures too: count only the header's */
  await set({});const base=await imgs(),head=async()=>await imgs()-base;
  await set(all);ok(await n('.hprow')===0&&await n('img')===0,size+': template pictures in every spot: no header area at all');ok(await head()===3,size+': all three still print',String(await head()));await p.shot('1-all-from-template','.secph');
  await set({hphoto:'ref-C'});ok(await btns()==='+ Left + Right'&&await n('img')===0,size+': template picture in the center: only + Left and + Right show',await btns());await p.shot('2-two-open','.secph');
  const r=await p.locator('.hprow').evaluate(e=>({h:e.offsetHeight,b:Math.min(...[...e.querySelectorAll('button')].map(b=>b.offsetHeight)),off:document.documentElement.scrollWidth>innerWidth+1}));ok(r.h<70&&r.b>=32&&!r.off,size+': the row is one short line',JSON.stringify(r));

  /* + Left > Gallery: a new photo, small picture, × twice takes it out */
  await p.locator('[data-a=hpadd][data-k=hpL]').click();await p.waitForSelector('.overlay');
  const png=Buffer.from(await p.evaluate(()=>{const c=document.createElement('canvas');c.width=400;c.height=300;c.getContext('2d').fillRect(0,0,200,300);return c.toDataURL('image/png').split(',')[1]}),'base64');
  const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.locator('.overlay [data-src=g]').click()]);await fc.setFiles({name:'a.png',mimeType:'image/png',buffer:png});
  await p.waitForSelector('.hpown img');ok(typeof await sec('hpL')==='string'&&(await sec('hpL')).length>3&&await btns()==='+ Right',size+': + Left takes a new photo and shows it small',await btns());ok(await head()===2,size+': it prints beside the template picture');
  await set({hphoto:'ref-C'},{own:{hpL:'own-a',hpR:'own-b'}});await p.shot('3-your-photos','.secph');ok(await n('.hpown')===2,size+': your own two photos show small, the template one does not');
  /* The app ignores a very quick second tap on another button; this is the same one, so wait like a person */
  const x=p.locator('[data-a=hpdel][data-k=hpL]');await x.click();await p.waitForTimeout(500);ok(await sec('hpL')==='own-a',size+': one tap on the × removes nothing');await x.click();await p.waitForTimeout(600);ok(await sec('hpL')===''&&await btns()==='+ Left',size+': the second tap takes it out and opens the spot',await btns());

  /* A photo already in the section's grid is not shown a second time */
  await set({hphoto:'ref-C'},{sp:['own-c']});await p.locator('.secph .ph [data-a=hpto][data-k=hpR]').click();await p.waitForSelector('.ph.inhp');ok(await sec('hpR')==='own-c'&&await n('.hpown')===0&&await btns()==='+ Left',size+': TR on a photo fills the spot, no second picture of it');await p.shot('4-in-header','.secph');
  /* Full-width header */
  await set({hpL:'ref-L'},{wide:'hpL'});ok(await n('.hprow')===0,size+': full-width template picture: nothing shows');
  await set({},{wide:'hpL'});ok(await btns()==='+ Full-width',size+': open full-width spot is one small button',await btns());

  /* Leaving the template pictures out of one report is in the ⋮ menu now */
  await set(all);await p.locator('[data-a=secmenu]').click();await p.shot('5-menu');await p.locator('.overlay [data-hp]').click();await p.waitForTimeout(400);
  ok(await head()===0&&await p.locator('.overlay').count()===0&&await btns()==='+ Left + Center + Right',size+': the ⋮ menu hides the template pictures in this report',await btns());
  await p.locator('[data-a=secmenu]').click();await p.locator('.overlay [data-hp]').click();await p.waitForTimeout(400);ok(await head()===3&&await n('.hprow')===0,size+': and shows them again');
  await set({});await p.locator('[data-a=secmenu]').click();ok(await p.locator('.overlay [data-hp]').count()===0,size+': no such button when the template has no header pictures');
  await p.context().close()}
await done();
