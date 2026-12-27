// Inspection screen: item names are bigger, and the colored bar keeps the exact height it had with the old 16px names, also for long names.
// Run: node build-beta.mjs && node tests/item-name-size.mjs   (SHOTS=<folder> also saves before and after screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
for(const size of ['phone','tablet','pc']){
  const p=await open(size),vp=p.viewportSize();await p.waitForTimeout(1500);
  await p.T(`(async()=>{localSet('rbi','1');applyTheme();const i=S.insp=await DB.get('inspections','demo-insp-2'),I=(id,name,x)=>({id,name,photos:[],picked:[],notes:'',mats:['Concrete','Pavers','Brick'],comments:[{t:'Appeared functional.'}],...x});
    i.library=null;i.templateName='Name size';i.sections=[{id:'nz',name:'Grounds & Site',base:'Grounds & Site',items:[I('na','Walkways'),I('nb','Driveway',{loc:['North','South']}),I('nc','Exterior steps & railings'),I('nd','Decks, porches & balconies'),I('ne','Fences, retaining walls and vegetation or tree clearance around the house'),I('nf','Thermostat/Programmable'),I('ng','Patio')]}];
    await DB.put('inspections',i);S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.sec=0;S.view='sec';await render()})()`);
  const frames=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  /* the same bars with the old names, then with the new ones */
  const look=()=>p.evaluate(()=>{const W=innerWidth,rows=[...document.querySelectorAll('.item>.row:has(>h3>.ihead)')],m=r=>{const b=r.querySelector('.ihead'),q=r.getBoundingClientRect(),c=r.closest('.item').getBoundingClientRect(),in_=[...r.querySelectorAll('.ihead,.btn,.mini')].filter(x=>x.offsetWidth).every(x=>{const y=x.getBoundingClientRect();return y.left>=c.left-.5&&y.right<=c.right+.5&&y.right<=W+.5});
      return{h:q.height,px:parseFloat(getComputedStyle(b).fontSize),in:in_&&b.scrollWidth<=b.clientWidth+1,tap:b.getBoundingClientRect().height,under:r.querySelector('.itbtns').getBoundingClientRect().top>=b.parentNode.getBoundingClientRect().bottom-1}};
    const now=rows.map(m),keep=rows.map(r=>{const b=r.querySelector('.ihead');return[r,b,r.className,r.style.minHeight,b.style.fontSize]});for(const[r,b]of keep){r.classList.remove('bign');r.style.minHeight='';b.style.fontSize=''}
    const old=rows.map(m);for(const[r,b,c,m,f]of keep){r.className=c;r.style.minHeight=m;b.style.fontSize=f}return now.map((n,k)=>({...n,old:old[k].h,oldIn:old[k].in,drop:n.under&&!old[k].under}))});
  await frames();const a=await look();
  ok(a[0].px>=(size==='phone'?18:24)&&a[6].px===24,size+': short names are clearly bigger than the old 16px',JSON.stringify(a));
  ok(a.every(x=>x.px>=16),size+': no name is smaller than before',JSON.stringify(a));
  await p.shot('after');
  await p.T(`NAMEFIT.ro.disconnect()`);await p.evaluate(()=>{for(const b of document.querySelectorAll('.ihead')){const r=b.closest('.row');r.classList.remove('bign');r.style.minHeight='';b.style.fontSize=''}});await p.shot('before');
  const wrong=[];
  for(const w of size==='phone'?[320,360,412,860]:[vp.width,700])for(const z of [80,100,150])for(const shut of [0,1])for(const rb of ['1',''])for(const font of ['','DejaVu Sans']){/* a wider font, as on some phones */
    await p.evaluate(f=>{let e=document.getElementById('tfont');if(!e){e=document.createElement('style');e.id='tfont';document.head.append(e)}e.textContent=f?`*{font-family:"${f}"!important}`:''},font);
    await p.setViewportSize({width:w,height:vp.height});
    await p.T(`(async()=>{localSet('rbi','${rb}');applyTheme();localSet('uizoom','${z}');applyZoom();for(const it of S.insp.sections[0].items)itFold(it,!!${shut});await render()})()`);await frames();if(z===100&&rb&&!font)console.log(`     ${w} wide, ${shut?'minimized':'open'}: `+(await look()).map(x=>x.px).join(', '));
    for(const [k,x] of (await look()).entries())if(Math.abs(x.h-x.old)>.6||(!x.in&&x.oldIn)||x.px<16||x.drop)wrong.push([w,z,font,shut?'shut':'open',k,JSON.stringify(x)].join('/'))}
  ok(!wrong.length,size+': every bar keeps its height and everything stays inside it, at each width, text size, open and minimized',wrong.slice(0,4).join('  '));
  await p.evaluate(()=>document.getElementById('tfont').remove());
  /* without a redraw: turning the screen, minimizing, picking a location tag */
  await p.setViewportSize({width:320,height:800});await p.T(`(async()=>{localSet('uizoom','100');applyZoom();for(const it of S.insp.sections[0].items)itFold(it,false);await render()})()`);await frames();
  await p.setViewportSize(vp);await frames();const t=await look();ok(t.every((x,k)=>x.px===a[k].px),size+': turning the screen picks the sizes again',JSON.stringify(t));
  await p.click('#lcb_na');await p.locator('#lc_na [data-v]').first().click();await p.waitForTimeout(250);await frames();ok((await look()).every(x=>Math.abs(x.h-x.old)<=.6&&x.in),size+': a picked location tag still fits');
  await p.click('#it_nc .ihead');await frames();const f=await look();ok(await p.locator('#it_nc.fold').count()===1&&Math.abs(f[2].h-f[2].old)<=.6,size+': tapping a name still minimizes the item');
  await p.context().close()}
await done();
