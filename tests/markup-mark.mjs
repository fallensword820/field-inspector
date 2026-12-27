// A marked-up photo shows it: green "Mark up" with a checkmark, the whole photo with thicker marks in the grid, nothing covered by the buttons.
// Run: node build-beta.mjs && node tests/markup-mark.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async size=>{const p=await open(size),T=p.T;
  const item=await T(`(async()=>{const mk=async(w,h,id)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle='#8fa3b5';g.fillRect(0,0,w,h);g.fillStyle='#6f8092';for(let y=0;y<h;y+=64)for(let x=(y/64%2)*60;x<w;x+=120)g.fillRect(x,y,112,56);
      await DB.put('photos',{id,blob:await new Promise(r=>c.toBlob(r,'image/jpeg',.72)),inspectionId:'demo-insp-2'})};
    for(const [k,w,h] of [[0,960,1280],[1,1280,960],[2,960,1280],[3,1280,960],[4,960,1280]])await mk(w,h,'mm-'+k);
    const i=S.insp=await DB.get('inspections','demo-insp-2'),s=i.sections[0];s.items[0].photos=['mm-0','mm-1','mm-2'];s.photos=['mm-3','mm-4'];await DB.put('inspections',i);
    S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.sec=0;S.view='sec';OPEN.add('xt_'+s.items[0].id);OPEN.add('sp_'+s.id);await render();return s.items[0].id})()`);
  const pen=id=>p.evaluate(id=>{const h=document.querySelector(`.ph .edit[data-pid="${id}"]`).parentElement,n=h.querySelector('.pen'),e=h.querySelector('.edit').getBoundingClientRect(),R=x=>x.getBoundingClientRect(),
    B=[n,...h.querySelectorAll('button.mv,.hpbs button')].map(R),hit=(a,b)=>a.left<b.right-.5&&b.left<a.right-.5&&a.top<b.bottom-.5&&b.top<a.bottom-.5;
    return {t:n.textContent,bg:getComputedStyle(n).backgroundColor,fit:getComputedStyle(h.querySelector('img')).objectFit,cover:B.some(b=>hit(b,e)),over:B.some((a,i)=>B.some((b,j)=>j>i&&hit(a,b)))}},id);
  const mark=async(id,x,y,X,Y,tool='arrow')=>{await p.locator(`.ph .edit[data-pid="${id}"]`).evaluate(e=>e.click());const cv=p.locator('.mkstage canvas');await cv.waitFor();await p.locator(`.mk [data-tool=${tool}]`).click();const b=await cv.boundingBox();
    await p.mouse.move(b.x+b.width*x,b.y+b.height*y);await p.mouse.down();await p.mouse.move(b.x+b.width*X,b.y+b.height*Y,{steps:4});await p.mouse.up();await p.locator('.mk [data-save]').click();await p.waitForFunction(id=>!document.querySelector('.mk')&&document.querySelector(`.ph.mkd .edit[data-pid="${id}"]`),id)};
  /* share of red in the picture now on screen */
  const red=id=>p.evaluate(async id=>{const i=document.querySelector(`.ph .edit[data-pid="${id}"] img`);await i.decode();const c=document.createElement('canvas');c.width=i.naturalWidth;c.height=i.naturalHeight;const g=c.getContext('2d');g.drawImage(i,0,0);const d=g.getImageData(0,0,c.width,c.height).data;let n=0;for(let k=0;k<d.length;k+=4)if(d[k]>190&&d[k+1]<110&&d[k+2]<110)n++;return {w:i.naturalWidth,n:n/(c.width*c.height)}},id);
  let a=await pen('mm-0');ok(a.t==='Mark up'&&a.bg!=='rgb(29, 122, 58)',size+': no markup, no checkmark',JSON.stringify(a));
  await mark('mm-0',.3,.02,.6,.09);await mark('mm-1',.02,.3,.1,.7);await mark('mm-3',.3,.3,.7,.7,'circle');
  for(const id of ['mm-0','mm-1','mm-3']){a=await pen(id);ok(/^\u2713 Mark up$/.test(a.t)&&a.bg==='rgb(29, 122, 58)',`${size}: ${id} is green with a checkmark`,JSON.stringify(a));
    ok(a.fit==='contain'&&!a.cover&&!a.over,`${size}: ${id} shows whole, no button over it`,JSON.stringify(a));const r=await red(id);ok(r.w<=400&&r.n>.004,`${size}: ${id} the small photo shows the mark right after Save`,JSON.stringify(r))}
  a=await pen('mm-2');ok(a.t==='Mark up',size+': the photo beside it stays plain');
  await p.shot('item',`.ph .edit[data-pid="mm-0"]`);await p.shot('section','.secph');
  /* the closed item's small line */
  await T(`(async()=>{OPEN.delete('xt_${item}');await render()})()`);ok(await p.locator('.xtph img.mkd').count()===2,size+': the closed item outlines its marked-up photos');
  await T(`(async()=>{OPEN.add('xt_${item}');await render()})()`);
  /* clearing the markup takes the checkmark away; undo brings it back */
  await p.locator('.ph .edit[data-pid="mm-0"]').evaluate(e=>e.click());await p.locator('.mk [data-clear]').click();await p.locator('.mk [data-save]').click();await p.waitForFunction(()=>!document.querySelector('.mk')&&!document.querySelector('.ph.mkd .edit[data-pid="mm-0"]'));
  ok((await pen('mm-0')).t==='Mark up',size+': clearing the markup takes the checkmark away');
  await T(`HIST.go(true)`);await p.waitForTimeout(300);await T('render()');ok(/\u2713/.test((await pen('mm-0')).t),size+': undo brings it back');
  /* photos marked up before this update */
  await T(`(async()=>{await DB.run('settings','readwrite',o=>{const g=o.get('_pm-mm-1');g.onsuccess=()=>{const r=g.result;delete r.k;o.put(r)}});localStorage.removeItem('fib_mkseen');THUMB.mk.clear();await render()})()`);
  ok((await pen('mm-1')).t==='Mark up',size+': (an older marked-up photo starts without it)');
  await T(`(async()=>{await THUMB.fill();await render()})()`);ok(/\u2713/.test((await pen('mm-1')).t),size+': older marked-up photos get the checkmark too');
  await p.context().close()}));
await done();
