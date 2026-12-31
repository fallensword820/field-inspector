// Edit template: material types can be hidden in the report editor (empty rows only, or all), for one section or one item.
// Run: node build-beta.mjs && node tests/material-hide.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8823,SHOTS=process.env.SHOTS||'',bad=[];
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)bad.push(t)};
const b=await chromium.launch();
for(const [name,vp,touch] of [['phone',{width:412,height:860},true],['pc',{width:1280,height:860},false]]){
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:SHOTS?2:1,...(touch?{hasTouch:true,isMobile:true}:{})});
  await ctx.addInitScript(h=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1')},PIN);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>r.abort());
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>bad.push(name+' page error: '+e.message));
  await p.goto(`http://localhost:${PORT}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});
  const T=s=>p.evaluate(s=>window.__T(s),s),shot=async n=>{if(SHOTS){await p.waitForTimeout(400);await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.screenshot({path:`${SHOTS}/${n}-${name}.png`})}};
  for(let k=0;k<120;k++){if(await T(`(async()=>!!document.querySelector('#calbody')&&!!(await DB.get('inspections','demo-insp-2')))()`))break;/* #calbody: the app has drawn its opening screen, and won't draw it over the test's */await p.waitForTimeout(250)}
  await T(`(async()=>{const i=S.insp=await DB.get('inspections','demo-insp-2'),I=(id,name,mats)=>({id,name,photos:[],picked:[],notes:'',mats,comments:[{t:'Repair the '+name.toLowerCase()+' as needed'},{t:'Satisfactory at the time of inspection'}]});
    i.library=null;i.templateName='Material test';i.sections=[{id:'mhs',name:'Living Room',base:'Living Room',items:[I('ma','Walls',[]),I('mb','Ceiling',[]),I('mc','Floor',['Carpet','Wood','Tile'])]},{id:'mht',name:'Roof',base:'Roof',items:[I('md','Shingles',['Asphalt','Metal']),I('me','Flashing',[])]}];
    await DB.put('inspections',i);await DB.put('templates',{id:'mhtpl',name:'Material test',sections:i.sections.map(s=>({id:'t'+s.id,name:s.name,items:s.items.map(x=>({id:'t'+x.id,name:x.name,mats:x.mats,comments:x.comments}))}))});
    S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.sec=0;S.view='sec';S.foldFor=null;await render()})()`);
  const shown=()=>p.evaluate(()=>[...document.querySelectorAll('[id^="mt_"]')].filter(x=>x.offsetWidth).map(x=>x.id.slice(3)).join()),sec=n=>T(`(async()=>{S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.sec=${n};S.view='sec';await render()})()`);
  const edit=async()=>{await T(`(async()=>{S.tpl=await DB.get('templates','mhtpl');S.openCmt='0:2';return go('tpl')})()`);await p.waitForSelector('.tset');await p.evaluate(()=>document.querySelectorAll('.tset').forEach(d=>d.open=true));await p.waitForTimeout(200)},save=async()=>{await p.locator('[data-a="tplsave"]').first().click();await p.waitForTimeout(500)},st=()=>T(`JSON.stringify(S.tpl.sections.map(s=>[s.matHide||0,...s.items.map(x=>x.matHide??'-')]))`);
  const tap=async s=>{await p.locator(s).click();await p.waitForTimeout(200)},all=async v=>{for(const n of [0,1])await tap(`[data-a="tmathide"][data-si="${n}"][data-v="${v}"]`)},one=v=>tap(`[data-a="tmathide"][data-si="0"][data-v="${v}"]`),item=v=>tap(`[data-a="timat"][data-v="${v}"]`);
  ok(await shown()==='ma,mb,mc',name+': shown unless hidden');await shot('1-before');
  await edit();await all(1);ok(await st()==='[[1,"-","-","-"],[1,"-","-"]]'&&await p.locator('[data-a="tmathide"].on').count()===2&&!await p.getByText('In the report editor, every section').count()&&!await p.locator('[data-a="tmathide"]:not([data-si])').count(),name+': each section has its own setting, with no every-section card on top');
  await p.evaluate(()=>scrollTo(0,0));await shot('2-template-top');
  await p.locator('[data-a="tmathide"][data-si="0"]').first().evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-420));await shot('3-template-section');
  await p.locator('[data-a="timat"]').first().evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-420));await shot('4-template-item');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+': Edit template fits');
  await save();await sec(0);ok(await shown()==='mc',name+': Hide empty removes the lone +, items with material types keep them');await shot('5-after-hide-empty');
  await p.click('#mt_mc [data-v="Wood"]');await sec(1);ok(await shown()==='md',name+': also in the other section');
  await edit();await one(2);ok(await st()==='[[2,"-","-","-"],[1,"-","-"]]',name+': one section set to Hide all');await save();
  await sec(0);ok(await shown()==='mc',name+': a picked material still shows, since it prints in the report');
  await p.click('#mt_mc [data-v="Wood"]');ok(await shown()==='mc',name+': unpicking does not make the row jump away');await sec(0);ok(await shown()==='',name+': Hide all removes the material buttons');
  await edit();await item(0);await save();await sec(0);ok(await shown()==='mc',name+': one item set to Show in a hidden section');
  await p.click('#mt_mc [data-a="matedit"]');ok(await p.locator('#mt_mc [data-a="matdel"]').count()===3,name+': Edit on the buttons still works');await p.click('#mt_mc [data-a="matedit"]');
  await edit();await T(`(()=>{S.tpl.sections[0].matHide=undefined})()`);await item(2);await save();await sec(0);ok(await shown()==='ma,mb',name+': one item set to Hide in a shown section');
  await edit();await one(1);ok(await st()==='[[1,"-","-",2],[1,"-","-"]]',name+': setting a section leaves its items and the other section alone');await p.locator('[data-a="tundo"],[data-a="hundo"]').first().click();await p.waitForTimeout(300);ok(await st()==='[[0,"-","-",2],[1,"-","-"]]',name+': Undo brings the setting back');
  await ctx.close()}
await b.close();srv.close();console.log(bad.length?'\nFAILED:\n'+bad.join('\n'):'\nall good');process.exit(bad.length?1:0);
