// Section photos and header photos count as the section having photos; 6/7 names the item left.
// Run: node build-beta.mjs && node tests/section-photos.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8837,SHOTS=process.env.SHOTS||'',bad=[];
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)bad.push(t)};
const b=await chromium.launch();
for(const [name,vp,touch] of [['phone',{width:412,height:860},true],['tablet',{width:912,height:1368},true],['pc',{width:1280,height:860},false]]){
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:SHOTS?2:1,...(touch?{hasTouch:true,isMobile:true}:{})});
  await ctx.addInitScript(h=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1')},PIN);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>r.abort());
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>bad.push(name+' page error: '+e.message));
  await p.goto(`http://localhost:${PORT}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});
  const T=s=>p.evaluate(s=>window.__T(s),s),shot=async n=>{if(SHOTS){await p.waitForTimeout(400);await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.screenshot({path:`${SHOTS}/${n}-${name}.png`})}};
  for(let k=0;k<120;k++){if(await T(`(async()=>!!document.querySelector('#calbody')&&!!(await DB.get('inspections','demo-insp-2')))()`))break;/* #calbody: the app has drawn its opening screen, and won't draw it over the test's */await p.waitForTimeout(250)}
  /* Three of four items filled in, one of them a defect, no photos on any item */
  await T(`(async()=>{const cv=document.createElement('canvas');cv.width=cv.height=200;const g=cv.getContext('2d');for(let n=1;n<4;n++){g.fillStyle=['','#8a5a3a','#5b7f95','#6b8f5a'][n];g.fillRect(0,0,200,200);await DB.put('photos',{id:'sp'+n,blob:await new Promise(r=>cv.toBlob(r,'image/jpeg',.8)),inspectionId:'demo-insp-2'})}
    const i=S.insp=await DB.get('inspections','demo-insp-2'),s=i.sections[0],I=(id,name,x)=>({id,name,photos:[],picked:[],notes:'',comments:[],...x});
    s.name='Grounds';s.photos=[];delete s.hpL;delete s.hphoto;delete s.hpR;
    s.items=[I('qa','Driveway',{rating:'D'}),I('qb','Walkway',{rating:'S'}),I('qc','Grading',{notes:'Slopes away'}),I('qd','Fence')];
    window.__go=async v=>{S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.sec=0;S.view=v;OPEN.clear();await render()};await __go('insp')})()`);
  const row=()=>p.locator('.secli').first().innerText(),fin=()=>T(`(async()=>(await RCHK.list({...S.insp,sections:[S.insp.sections[0]]})).map(x=>x.n+': '+x.L.join('; ')).join('|'))()`),set=async(js,v='insp')=>{await T(`(async()=>{const s=S.insp.sections[0];s.photos=[];delete s.hpL;delete s.hphoto;delete s.hpR;${js};await __go('${v}')})()`)};
  const toList=()=>p.evaluate(()=>scrollTo(0,document.querySelector('.secli').getBoundingClientRect().top+scrollY-200));
  await toList();await shot('1-before-photos');
  ok(/No photos/.test(await row())&&/without a photo/.test(await fin()),name+': no photos anywhere still warns');
  await set('',"sec");ok(/No photo/.test(await p.locator('#it_qa h3').innerText()),name+': a defect with no photo in the section still says No photo');
  await set("s.photos=['sp1','sp2'];s.hpR='sp3'");await toList();await shot('2-section-list');
  ok(!/No photos/.test(await row()),name+': section photos clear the No photos tag');
  ok(!/without a photo/.test(await fin())&&/Nothing filled in/.test(await fin()),name+': the check before a report counts them too');
  ok(/3\/4/.test(await row())&&/Nothing filled in: Fence/.test(await row()),name+': 3/4 stays and names the item left');
  await set("s.hpR='sp3'");ok(!/No photos/.test(await row()),name+': a header photo alone counts');
  await set("s.photos=['sp1','sp2'];s.hpR='sp3'",'sec');ok(!/No photo/.test(await p.locator('#it_qa h3').innerText()),name+': no No photo tag on the defect');
  if(name==='pc')ok(/Nothing filled in: Fence/.test(await p.locator('.secnavb').first().innerText()),name+': the side list names it too');
  if(name==='pc'){/* side list: sections with something left are yellow, and follow every tap */
    const L=p.locator('.secnavb').first(),yel=()=>L.evaluate(x=>x.classList.contains('todo')),sub=()=>p.locator('.top .sub').textContent();
    ok(await yel()&&/3\/4 done/.test(await L.innerText())&&/1 D/.test(await L.innerText()),name+': an unfinished section is yellow and keeps its details');
    await T(`(async()=>{S.insp.sections[0].items[3].mats=['Wood','Vinyl'];await render()})()`);await p.locator('#mt_qd [data-a="mat"]').first().click();await p.waitForTimeout(400);
    ok(!await yel()&&/4\/4 done/.test(await L.innerText())&&/4\/4 done/.test(await sub()),name+': filling in the last item clears the yellow at once');
    await p.locator('#mt_qd [data-a="mat"]').first().click();await p.waitForTimeout(400);ok(await yel()&&/3\/4 done/.test(await sub()),name+': taking it back turns it yellow again')}
  await p.evaluate(()=>scrollTo(0,0));await shot('3-section');
  await set("s.photos=['sp1'];s.items[3].rating='S'");ok(/4\/4/.test(await row())&&!/Nothing filled/.test(await row()),name+': all filled in shows 4/4 and no name');
  await set("s.items.forEach(x=>{x.rating='';x.notes=''})");ok(/0\/4/.test(await row())&&!/Nothing filled/.test(await row()),name+': an untouched section lists no names');
  /* The template's own "always on" pictures never count (Jacob 2026-12-24) */
  const tp=await T(`(()=>{const s=newSection({name:'Grounds',hpL:'ref-a',hphoto:'ref-b',hpR:'ref-c',refs:[{id:'r1',pid:'ref-d'}],items:[{id:'x',name:'Driveway',comments:[]}]});const a=secStats(s).photos;s.hpR='sp3';return [a,secStats(s).photos]})()`);
  ok(tp[0]===0&&tp[1]===1,name+': always-on template photos do not count, one added in the inspection does');
  /* The list flags a finished section with no photos from this inspection (Jacob 2026-12-27) */
  const L=p.locator('.secnavb').first(),flag=async()=>name==='pc'?/No photos/.test(await L.innerText())&&await L.evaluate(x=>x.classList.contains('todo')):T(`secTodo(secStats(S.insp.sections[0]))`);
  const chk=()=>T(`(async()=>{await PHN.load(S.insp);return (async()=>(await RCHK.list({...S.insp,sections:[S.insp.sections[0]]})).map(x=>x.n+': '+x.L.join('; ')).join('|'))()})()`),tap=async()=>{await T(`(async()=>{OPEN.add('sp_'+S.insp.sections[0].id);await render()})()`);await p.locator('[data-a="phneed"]').click();await p.waitForTimeout(400)};
  await T(`(async()=>{const i=S.insp,t={id:'phtpl',name:'Photo test',sections:[{id:'pt1',name:'Grounds',hphoto:'ref-b',refs:[{id:'r1',pid:'ref-d'}],items:[]}]};await DB.put('templates',t);i.templateName=t.name;i.sections[0].base='Grounds'})()`);
  const full="s.items.forEach(x=>{x.rating='S';x.photos=[]});";
  await set(full,'sec');ok(await flag(),name+': 4/4 done with no photos is still flagged');ok(/Grounds: .*No photos/.test(await chk()),name+': the check before a report names it');await p.evaluate(()=>scrollTo(0,0));await shot('4-flagged');
  await set(full+"s.hphoto='ref-b';s.photos=['ref-d']",'sec');ok(await flag(),name+': a template picture stored in the inspection does not count');
  for(const [w,js] of [['item',"s.items[0].photos=['sp1']"],['section',"s.photos=['sp1']"],['header',"s.hpL='sp1'"]]){await set(full+js,'sec');ok(!await flag()&&!/No photos/.test(await chk()),name+`: one ${w} photo clears it`)}
  await set(full,'sec');await tap();ok(!await flag()&&!/No photos/.test(await chk()),name+': "Photos not needed here" clears it');await p.locator('.secph').evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-200));await shot('5-not-needed');
  await tap();ok(await flag()&&await T(`S.insp.sections[0].phOff===undefined`),name+': and it can be turned back on');await shot('6-section-photos');
  await T(`(async()=>{const t=await DB.get('templates','phtpl');t.sections[0].phOff=1;await DB.put('templates',t);await render()})()`);ok(!await flag(),name+': the template setting works in an inspection already started');
  await tap();ok(await flag(),name+': one inspection can still ask for photos');await T(`(()=>{delete S.insp.sections[0].phOff})()`);
  await T(`(async()=>{S.tpl=await DB.get('templates','phtpl');return go('tpl')})()`);await p.evaluate(()=>document.querySelectorAll('.tset').forEach(d=>d.open=true));await p.locator('[data-a="tphoff"][data-v="0"]').click();await p.waitForTimeout(300);ok(await T(`S.tpl.sections[0].phOff===undefined`),name+': the setting is in Edit template');
  await p.locator('[data-a="tphoff"]').first().evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-420));await shot('7-template');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+': fits the screen');
  await ctx.close();
}
await b.close();srv.close();if(bad.length){console.log('\n'+bad.length+' problem(s):\n'+bad.join('\n'));process.exit(1)}console.log('\nAll good');
