// Inspection screen: the choice buttons in an item's rows are 25% bigger, with their own size setting in More > This device.
// Run: node build-beta.mjs && node tests/choice-size.mjs   (SHOTS=<folder> also saves before and after screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
for(const size of ['phone','tablet','pc']){
  const p=await open(size),vp=p.viewportSize(),base=size==='pc'?[13,32]:[14,44];await p.waitForTimeout(1500);
  const section=()=>p.T(`(async()=>{S.insp=await DB.get('inspections','demo-insp-2');S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.sec=0;S.view='sec';await render();const n=document.querySelector('[id^=lc_]');n.hidden=false})()`);
  await p.T(`(async()=>{const i=await DB.get('inspections','demo-insp-2'),I=(id,name,x)=>({id,name,photos:[],picked:[],notes:'',comments:[{t:'Appeared functional.'}],...x});
    i.library=null;i.templateName='Choice size';i.sections=[{id:'cz',name:'Electrical',base:'Electrical',items:[I('ca','Panel',{locs:['Garage','Laundry Room','Basement','Utility Room','Bathroom','Closet','Exterior'],loc:['Utility Room'],matName:'Type',mats:['Breakers','Fuses'],mat:['Breakers'],mrows:[{id:'r1',name:'Wiring',opts:['Copper','Aluminum','A very long choice that is wider than a small phone screen can show on one line']}]}),I('cb','Outlets',{mats:['2-prong','3-prong']})]}];await DB.put('inspections',i)})()`);
  const look=()=>p.evaluate(()=>[...document.querySelectorAll('.item .qchips .qchip')].filter(x=>x.offsetWidth).map(x=>{const q=x.getBoundingClientRect(),c=x.closest('.item').getBoundingClientRect();return{f:parseFloat(getComputedStyle(x).fontSize),m:parseFloat(getComputedStyle(x).minHeight),h:q.height,in:q.left>=c.left-.5&&q.right<=c.right+.5&&x.scrollWidth<=x.clientWidth+1}}));
  const is=(L,z)=>L.length>10&&L.every(x=>Math.abs(x.f-base[0]*z)<.1&&Math.abs(x.m-base[1]*z)<.1);
  await section();let L=await look();ok(is(L,1.25),size+': the choice buttons are 25% bigger',JSON.stringify(L.slice(0,2)));
  await p.shot('after','.item');
  /* the setting, by tapping it */
  const more=async()=>{await p.T(`(async()=>{S.stack=[{view:'home',sec:0}];S.view='menu';await render();mgOpen('device',null,1)})()`);await p.locator('[data-chz="125"]').waitFor()};
  await more();ok(await p.locator('[data-chz].on').getAttribute('data-chz')==='125',size+': 125% is chosen to start with');
  await p.locator('[data-chz="125"]').evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-innerHeight*.6));await p.shot('setting');
  for(const z of [100,175]){if(z!==100)await more();await p.locator(`[data-chz="${z}"]`).click();await p.locator(`[data-chz="${z}"].on`).waitFor();
    await section();L=await look();ok(is(L,z/100),size+`: ${z}% changes the buttons`,JSON.stringify(L.slice(0,2)));await p.shot(z===100?'before':'biggest','.item')}
  /* undo puts the size back */
  await more();await p.locator('[data-chz="110"]').click();await p.locator('[data-chz="110"].on').waitFor();await p.waitForTimeout(400);await p.T('UR.go(true)');await p.waitForTimeout(400);
  ok(await p.locator('[data-chz].on').getAttribute('data-chz')==='175',size+': Undo puts the size back');await section();ok(is(await look(),1.75),size+': and the buttons follow');
  /* nothing runs off the item, at any size, width and text size */
  const wrong=[];for(const w of size==='phone'?[320,412]:[vp.width,700])for(const u of [80,100,150])for(const z of [100,125,175]){await p.setViewportSize({width:w,height:vp.height});
    await p.T(`(async()=>{localSet('uizoom','${u}');applyZoom();localSet('chipsz','${z}');CHZ.apply();await render()})()`);const B=(await look()).filter(x=>!x.in);if(B.length)wrong.push([w,u,z,JSON.stringify(B[0])].join('/'))}
  ok(!wrong.length,size+': every button stays inside its item',wrong.slice(0,4).join('  '));
  await p.context().close()}
await done();
