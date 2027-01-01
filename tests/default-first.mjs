// The ★ default comment shows first in its row, whatever it is filed "Under:", in Edit template and during an inspection.
// Run: node build-beta.mjs && node tests/default-first.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8823,SHOTS=process.env.SHOTS||'',bad=[];
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.css':'text/css','.wasm':'application/wasm'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)bad.push(t)};
const b=await chromium.launch();
await Promise.all([['phone',{width:412,height:860},true],['pc',{width:1440,height:900},false]].map(async([name,vp,touch])=>{
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:SHOTS?2:1,timezoneId:'America/Indiana/Indianapolis',...(touch?{hasTouch:true,isMobile:true}:{})});
  await ctx.addInitScript(h=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1')},PIN);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>r.abort());
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>bad.push(name+' page error: '+e.message));
  await p.goto(`http://localhost:${PORT}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});
  const T=s=>p.evaluate(s=>window.__T(s),s),shot=async n=>{if(SHOTS){await p.waitForTimeout(400);await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.screenshot({path:`${SHOTS}/${n}-${name}.png`})}};
  for(let k=0;k<120;k++){if(await T(`(async()=>!!document.querySelector('#calbody')&&!!(await DB.get('inspections','demo-insp-2')))()`))break;/* #calbody: the app has drawn its opening screen, and won't draw it over the test's */await p.waitForTimeout(250)}
  /* let the start-up screen finish drawing first, or it can replace the editor */
  await p.waitForSelector('#app .top');await p.waitForTimeout(1500);
  await T(`(async()=>{const C=(t,mg,x)=>({t,color:'',hl:'',uses:0,...(mg?{mg}:{}),...x});
    const its=[{id:'st',name:'Steps',matName:'Material',mats:['Concrete','Brick','Wood'],mrows:[{id:'rl',name:'Railing',opts:[]}],comments:[
        C('Concrete steps were cracked.','m|Concrete',{uses:9}),C('Any step was uneven.','m|*',{uses:5}),C('Brick steps had loose mortar.','m|Brick',{uses:3}),C('The brick steps appeared serviceable.','m|Brick',{def:true}),C('Wood steps were rotted.','m|Wood'),
        C('Railing was loose.','rl|*',{uses:4}),C('Railing appeared secure.','rl|*',{def:true}),C('General one.','',{uses:2}),C('General default.','',{def:true})]},
      {id:'wl',name:'Walls',mats:[],comments:[C('Wall crack.','',{uses:7}),C('These were seen:','',{lead:true,lid:'L1',def:true}),C('Wall stain.','',{uses:1}),C('Follow one.','',{ul:'L1'})]}];
    S.tpl={id:'dftest',name:'Default first test',sections:[{id:'s1',name:'Porch',items:its}]};
    S.openCmt='0:0';for(const r of ['m','rl'])OPEN.add('tcr_st_'+r);return go('tpl')})()`);
  await p.waitForSelector('.tcbox');await p.waitForTimeout(300);
  const box=sel=>p.evaluate(sel=>[...document.querySelectorAll(sel)].map(x=>x.classList.contains('tcsub')?'['+x.textContent.toLowerCase()+']':x.querySelector('textarea').value),sel);
  const R=rid=>box(`details[data-det="tcr_st_${rid}"] .tcsub, details[data-det="tcr_st_${rid}"] .tcbox`),same=(a,b,t)=>ok(JSON.stringify(a)===JSON.stringify(b),name+': '+t+(JSON.stringify(a)===JSON.stringify(b)?'':' got '+JSON.stringify(a)));
  let m=await R('m');ok(m[0]==='[★ default for brick]'&&m[1].startsWith('The brick steps')&&m.filter(x=>x.startsWith('The brick steps')).length===1,name+': template, a default under Brick is first in its row');
  ok(m.includes('[brick]')&&m.length===10,name+': the others stay under their own headings');
  same((await R('rl')).slice(0,3),['[★ default]','Railing appeared secure.','[any railing]'],'each row has its own default first');
  same((await box('[data-tiw="0:0"] .tplsec > .tcgen > .tcbox')),['General default.','General one.'],'general comments too');
  await p.locator('details[data-det="tcr_st_m"]').scrollIntoViewIfNeeded();await p.evaluate(()=>{document.querySelector('details[data-det="tcr_st_m"]').scrollIntoView();scrollBy(0,-120)});await shot('1-template');
  /* the select still says where it is filed; the arrows leave it on top */
  ok(/Under: Brick/.test(await p.locator('details[data-det="tcr_st_m"] .tcmg').first().textContent()),name+': it still says Under: Brick');
  await p.locator('[data-a="tcup"][data-k="0:0:3"]').first().click();ok((await R('m'))[1].startsWith('The brick steps'),name+': up arrow leaves the default first');
  await p.locator('[data-a="tcup"][data-k="0:0:2"]').first().click();same(await R('m'),m,'arrows on another comment never jump over the default');
  /* a new comment lands under its own heading, not in Default */
  await p.click('details[data-det="tcr_st_rl"] [data-a="tcadd"]');same(await R('rl'),['[★ default]','Railing appeared secure.','[any railing]','Railing was loose.',''],'a new comment goes below');
  await T(`(S.tpl.sections[0].items[0].comments.pop(),1)`);await T(`tiPatch('0:0')`);
  /* change "Under:", move the star, take it off */
  await p.locator('[data-tcmg="0:0:3"]').focus();await p.locator('[data-tcmg="0:0:3"]').selectOption('m|Wood');await p.waitForTimeout(200);ok((await R('m'))[1].startsWith('The brick steps'),name+': changing Under keeps it first');
  await p.locator('[data-tcmg="0:0:3"]').focus();await p.locator('[data-tcmg="0:0:3"]').selectOption('m|Brick');await p.waitForTimeout(200);
  await p.click('[data-a="tcdef"][data-k="0:0:0"]');await p.waitForTimeout(300);const n=await R('m');same(n.slice(0,4),['[★ default for concrete]','Concrete steps were cracked.','[★ default for brick]','The brick steps appeared serviceable.'],'a star under another option: each option keeps its own');
  ok(await p.evaluate(()=>{const r=document.getElementById('tc_st_0').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight}),name+': the starred comment stays on screen');
  await p.click('[data-a="tcdef"][data-k="0:0:0"]');await p.waitForTimeout(300);await p.click('[data-a="tcdef"][data-k="0:0:3"]');await p.waitForTimeout(300);ok(!(await R('m')).some(x=>/★/.test(x)),name+': no star, no Default heading');
  await p.click('[data-a="tcdef"][data-k="0:0:3"]');await p.waitForTimeout(300);same(await R('m'),m,'back as it was');
  await T(`(S.openCmt='0:1',rerender())`);await p.waitForTimeout(300);same(await box('[data-tiw="0:1"] .tplsec > .tcbox'),['These were seen:','Follow one.','Wall crack.','Wall stain.'],'a default lead-in brings its follow-ons');
  /* the inspection */
  await T(`(async()=>{const i=await DB.get('inspections','demo-insp-2');S.insp=i;i.sections=[{id:'zz',name:'Porch',base:'Porch',items:S.tpl.sections[0].items.map(newItem)}];S.sec=0;
    for(const x of i.sections[0].items){OPEN.add(x.id);OPEN.add(x.id+'~m');OPEN.add(x.id+'~rl')}return go('sec')})()`);
  await p.waitForSelector('#app .chip[data-a="cmt"]');await p.waitForTimeout(400);
  const chips=()=>p.evaluate(()=>[...document.querySelectorAll('#app details.cg')].map(d=>[...d.querySelectorAll('.cgh,.chip[data-a="cmt"]')].map(x=>x.textContent.replace(/^\d+×/,'').trim())));
  for(const mode of ['used','mine']){await T(`(localSet('cmtorder','${mode}'),rerender())`);await p.waitForTimeout(300);const c=await chips();
    ok(c.length===4&&/Default/.test(c[0][0])&&/The brick steps/.test(c[0][1])&&c[0].filter(x=>/The brick steps/.test(x)).length===1&&/Railing appeared/.test(c[1][0])&&/General default/.test(c[2][0])&&/These were seen/.test(c[3][0]),name+`: inspection, default first in every list (${mode})`+(c.length===4?'':' '+JSON.stringify(c)))}
  await T(`(localSet('cmtorder','used'),rerender())`);await p.evaluate(()=>{document.querySelector('#app details.cg').scrollIntoView();scrollBy(0,-160)});await shot('2-inspection');
  await p.locator('#app .chip',{hasText:'The brick steps'}).click();await p.waitForTimeout(400);ok(/The brick steps/.test((await chips())[0][1]),name+': still first when it is not picked');
  await ctx.close()}));
await b.close();srv.close();console.log(bad.length?`${bad.length} problem(s):\n`+bad.join('\n'):'All good');process.exit(bad.length?1:0);
