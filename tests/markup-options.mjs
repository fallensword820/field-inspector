// Photo mark-up: change the color buttons (wheel, RGB, remove, reset) and the line thickness. Code: src/app/04p-markup-options.js, openMarkup in 11
// Run: node build-beta.mjs && node tests/markup-options.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async size=>{const p=await open(size),T=p.T,say=(c,t,i)=>ok(c,size+': '+t,i),J=async s=>JSON.parse(await T(`(async()=>JSON.stringify((await (${s}))??null))()`));
  await T(`(async()=>{const c=document.createElement('canvas');c.width=960;c.height=1280;const g=c.getContext('2d');g.fillStyle='#8fa3b5';g.fillRect(0,0,960,1280);g.fillStyle='#6f8092';for(let y=0;y<1280;y+=64)for(let x=(y/64%2)*60;x<960;x+=120)g.fillRect(x,y,112,56);
    const o=await new Promise(r=>c.toBlob(r,'image/jpeg',.8)),old={t:'circle',c:'#ff2d2d',w:8,p:[[100,100],[300,260]]};drawMark(g,old);await DB.put('photos',{id:'mo-0',orig:o,blob:await new Promise(r=>c.toBlob(r,'image/jpeg',.8)),marks:[old],inspectionId:'demo-insp-2'});
    const i=S.insp=await DB.get('inspections','demo-insp-2');i.sections[0].items[0].photos=['mo-0'];await DB.put('inspections',i);S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.sec=0;S.view='sec';OPEN.add('xt_'+i.sections[0].items[0].id);await render()})()`);
  const mk=p.locator('.mk'),cv=mk.locator('canvas'),tap=s=>mk.locator(s).click(),openM=async()=>{await p.locator('.ph .edit[data-pid="mo-0"]').evaluate(e=>e.click());await cv.waitFor();await p.waitForTimeout(150)};
  const drag=async(x,y,X,Y)=>{const b=await cv.boundingBox();await p.mouse.move(b.x+b.width*x,b.y+b.height*y);await p.mouse.down();await p.mouse.move(b.x+b.width*X,b.y+b.height*Y,{steps:4});await p.mouse.up()};
  /* "Photo saved" comes after the screen is redrawn */
  const save=async()=>{await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await tap('[data-save]');await p.locator('.toast',{hasText:'Photo saved'}).waitFor();return J(`DB.get('photos','mo-0').then(r=>r.marks)`)},on=()=>mk.locator('[data-col].on').evaluateAll(L=>L.map(x=>x.dataset.col).join());
  const fits=()=>mk.evaluate(m=>{const B=[...m.querySelectorAll('button,input[type=text]')].filter(x=>x.offsetParent&&!x.closest('.palx')).map(x=>x.getBoundingClientRect());return B.every(r=>r.left>=0&&r.right<=innerWidth+.5&&r.bottom<=innerHeight+.5)&&B.every((a,i)=>B.every((b,j)=>j<=i||a.right<=b.left+.5||b.right<=a.left+.5||a.bottom<=b.top+.5||b.bottom<=a.top+.5))});
  const big=()=>cv.evaluate(c=>{const a=c.getBoundingClientRect(),s=c.parentElement.getBoundingClientRect();return a.top>=s.top-1&&a.bottom<=s.bottom+1&&a.height>innerHeight*.4});
  await openM();say(await on()==='#ff2d2d'&&await mk.locator('[data-wide="1"].on').count()===1,'starts red and normal');say(await fits()&&await big(),'everything fits and the photo stays big');
  /* thickness */
  await tap('[data-wide="2"]');await drag(.15,.35,.55,.5);await tap('[data-tool=circle]');await tap('[data-wide="3.2"]');await drag(.5,.15,.9,.4);
  /* a color by RGB */
  await tap('[data-palrgb]');for(const [i,v] of [255,0,200].entries())await mk.locator(`[data-rgb="${i}"]`).fill(String(v));await p.waitForTimeout(150);say(await fits(),'the RGB boxes fit');
  const c=await cv.evaluate(c=>{const a=c.getBoundingClientRect(),s=c.parentElement.getBoundingClientRect();return a.bottom<=s.bottom+1&&a.top>=s.top-1});say(c,'the photo makes room for them');await p.shot('2-rgb');await tap('[data-rgbuse]');
  say(await on()==='#ff00c8'&&(await J('PAL.mark')).length===6,'the new color joins the buttons and is picked',await on());
  await drag(.1,.6,.45,.8);
  /* and by the wheel */
  await mk.locator('[data-palpick]').evaluate(e=>{e.value='#00c853';e.dispatchEvent(new Event('change',{bubbles:true}))});say(await on()==='#00c853','a color from the wheel');await tap('[data-tool=arrow]');await drag(.9,.9,.6,.65);await p.shot('1-markup');
  await tap('[data-tool=text]');say(await mk.locator('[data-wide]:disabled').count()===4,'labels have one size');await tap('[data-tool=arrow]');
  let M=await save();say(M.map(m=>m.t+m.c+m.w).join()==='circle#ff2d2d8,arrow#ff2d2d16,circle#ff2d2d25.6,circle#ff00c825.6,arrow#00c85325.6','every mark keeps its own color and thickness, old ones too',JSON.stringify(M));
  await p.shot('3-section','.ph .edit[data-pid="mo-0"]');
  /* remembered */
  await p.reload();await p.ready();await p.locator('.ph .edit[data-pid="mo-0"]').waitFor();await p.waitForTimeout(400);/* the app opens the section again by itself (PLACE) */
  await openM();say(await on()==='#00c853'&&await mk.locator('[data-wide="3.2"].on').count()===1&&(await J('PAL.mark')).length===7,'color, thickness and added colors are remembered');
  /* remove the color in use: two taps, and the next mark is not drawn in it */
  await tap('[data-paledit]');await p.shot('4-edit');const x=mk.locator('[data-col="#00c853"] .palx');await x.click();say((await J('PAL.mark')).includes('#00c853'),'one tap removes nothing');await x.click();await p.waitForTimeout(100);
  say(!(await J('PAL.mark')).includes('#00c853')&&await on()==='#ff2d2d','the second one does, and red is picked',await on());await drag(.1,.9,.11,.91);await drag(.1,.9,.16,.93);M=await save();say(M.at(-1).c==='#ff2d2d'&&M.find(m=>m.c==='#00c853'),'marks in the removed color stay',JSON.stringify(M));
  /* reset asks first */
  await openM();await tap('[data-paledit]');await tap('[data-palreset]');const d=p.locator('[data-askreset]');await d.waitFor();say(/photo mark-up/.test(await d.innerText()),'reset asks first');await d.locator('[data-x="1"]').click();await p.waitForTimeout(150);
  say((await J('PAL.mark')).length===5&&await on()==='#ff2d2d'&&await mk.locator('[data-col]').count()===5,'the five colors are back');await tap('[data-cancel]');
  say(!(await J('PAL.text')).includes('#ff00c8'),'text colors are left alone');
  await T(`(()=>{const r={text:PAL.text};PAL.mark=PALDEF().mark;palLoad(r)})()`);say((await J('PAL.mark')).length===5,'an older saved palette still gives the five colors');
  await p.context().close()}));
await done();
