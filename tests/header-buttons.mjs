// Photos in the grid: short TL / TC / TR buttons for open header spots, none of them on top of another button, each putting the photo in its spot.
// Run: node build-beta.mjs && node tests/header-buttons.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
for(const size of ['phone','tablet','pc']){
  const p=await open(size),T=p.T;
  const draw=extra=>T(`(async()=>{const cv=document.createElement('canvas');cv.width=1280;cv.height=960;const g=cv.getContext('2d'),ids=[];for(let n=0;n<4;n++){g.fillStyle='hsl('+(n*70+20)+' 35% 60%)';g.fillRect(0,0,1280,960);g.fillStyle='#fff8';g.fillRect(300,250,680,460);const id='hb-'+n;await DB.put('photos',{id,blob:await new Promise(r=>cv.toBlob(r,'image/jpeg',.7)),inspectionId:'demo-insp-2'});ids.push(id)}
    const i=S.insp=await DB.get('inspections','demo-insp-2'),s=i.sections[0];s.items[0].photos=ids.slice(0,2);s.photos=ids.slice(2);for(const f of ['hpL','hphoto','hpR'])delete s[f];${extra||''};
    S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.sec=0;S.view='sec';OPEN.add('xt_'+s.items[0].id);OPEN.add('sp_'+s.id);await render()})()`);
  await draw();const cell=p.locator('.ph:has([data-pid="hb-0"])').first(),names=()=>cell.locator('.hpbs button').allInnerTexts();
  ok((await names()).join(' ')==='TL TC TR',size+': three open spots show TL TC TR',(await names()).join(' '));
  const r=await cell.evaluate(c=>{const B=[...c.querySelectorAll('.hpbs button,button.mv,[data-a=delphoto],.pen')].map(b=>({t:b.innerText,r:b.getBoundingClientRect()})),o=[],C=c.getBoundingClientRect();
    for(let a=0;a<B.length;a++){const x=B[a].r;if(x.left<C.left||x.right>C.right||x.top<C.top)o.push(B[a].t+' off the photo');
      for(let b=a+1;b<B.length;b++){const y=B[b].r;if(x.left<y.right-.5&&y.left<x.right-.5&&x.top<y.bottom-.5&&y.top<x.bottom-.5)o.push(B[a].t+' over '+B[b].t)}}
    return {o,h:Math.round([...c.querySelectorAll('.hpbs button')].reduce((m,b)=>Math.max(m,b.getBoundingClientRect().height),0)),w:Math.round(C.width)}});
  ok(!r.o.length,`${size}: no button sits on another (photo ${r.w} px)`,JSON.stringify(r));await p.evaluate(()=>scrollTo(0,0));await p.shot('tl-tc-tr','.ph');
  /* full-size buttons under the photo, only the x on it; Mark up is a real button (Jacob 2026-12-27) */
  const big=()=>p.evaluate(()=>{const o=[];for(const c of document.querySelectorAll('.ph')){const e=c.querySelector('.edit').getBoundingClientRect(),x=c.querySelector('[data-a=delphoto]').getBoundingClientRect();if(x.width<36||x.height<36||x.width>40||x.bottom>e.bottom)o.push('x '+x.width+'x'+x.height);
    for(const b of c.querySelectorAll('.pen,.mv,.hpb')){const r=b.getBoundingClientRect();if(r.height<43.5||r.width<30)o.push(b.innerText+' '+r.width+'x'+r.height);if(r.top<e.bottom-.5)o.push(b.innerText+' covers the photo');if(b.scrollWidth>b.clientWidth)o.push(b.innerText+' cut off at '+c.clientWidth)}}return o.join()});
  await T(`(()=>{document.querySelector('.ph .pen').innerHTML='&#10003; Mark up'})()`);let m=await big();ok(!m,size+': buttons are 44 px high, under the photo',m);
  if(size==='phone')for(const z of [1.15,1.3,1.5])for(const w of [320,360,412]){await p.setViewportSize({width:w,height:860});await p.evaluate(z=>document.documentElement.style.zoom=z,z);await p.waitForTimeout(100);
    m=await p.evaluate(()=>[...document.querySelectorAll('.ph :is(.pen,.mv,.hpb)')].filter(b=>b.scrollWidth>b.clientWidth).map(b=>b.innerText+' cut off').join());const cols=await p.evaluate(()=>getComputedStyle(document.querySelector('.photos')).gridTemplateColumns.split(' ').length);ok(!m&&cols===2,`phone ${w} wide, text ${z}: words fit, two photos in a row`,m+' '+cols)}
  await p.evaluate(()=>document.documentElement.style.zoom='');if(size==='phone')await p.setViewportSize({width:412,height:860});
  await cell.locator('.pen').click();await p.locator('.mk [data-save]').waitFor();ok(true,size+': Mark up opens the markup screen');await draw();await p.evaluate(()=>document.querySelector('.mk')?.remove());
  if(size==='phone'){for(const w of [320,360,384]){await p.setViewportSize({width:w,height:800});await p.waitForTimeout(150);const o=await cell.evaluate(c=>{const a=c.querySelector('.pen').getBoundingClientRect(),b=c.querySelector('button.mv').getBoundingClientRect();return [Math.round(b.left-a.right),Math.round(c.clientWidth)]});ok(o[0]>=0||o[1]<=125,`${size} ${w} wide: Mark up and Move are side by side (photo ${o[1]} px)`,String(o))}await p.setViewportSize({width:412,height:860})}
  for(const [t,f] of [['TC','hphoto'],['TL','hpL'],['TR','hpR']]){await draw();await cell.locator('.hpbs button',{hasText:t}).click();await p.waitForFunction(()=>document.querySelector('.ph.inhp'));ok(await T(`S.insp.sections[0].${f}`)==='hb-0',`${size}: ${t} puts the photo in the right spot`,await T(`JSON.stringify(S.insp.sections[0].${f})`))}
  await draw(`s.hpL='hb-3'`);ok((await names()).join(' ')==='TC TR',size+': a filled spot has no button',(await names()).join(' '));
  await p.context().close()}
await done();
