// Shared items: use a whole item (Outlets/Lights/Fan) in several sections, also where it has another name or is missing, and keep them the same.
// Run: node build-beta.mjs && node tests/shared-items.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8833,SHOTS=process.env.SHOTS||'',bad=[];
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
  const T=s=>p.evaluate(s=>window.__T(s),s),shot=async n=>{if(SHOTS){await p.waitForTimeout(400);await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.screenshot({path:`${SHOTS}/${n}-${name}.png`})}},is=(c,t)=>ok(c,name+': '+t);
  for(let k=0;k<120;k++){if(await T(`(async()=>!!document.querySelector('#calbody')&&!!(await DB.get('inspections','demo-insp-2')))()`))break;/* #calbody: the app has drawn its opening screen, and won't draw it over the test's */await p.waitForTimeout(250)}
  await p.waitForSelector('#app .top');await p.waitForTimeout(1500);
  await T(`(async()=>{const C=(t,mg,x)=>({t,color:'',hl:'',uses:0,...(mg?{mg}:{}),...x}),I=(id,name,...c)=>({id,name,mats:[],comments:c.map(t=>C(t))});
    const k={id:'kel',name:'Outlets/Lights/Fan',mats:[],mrows:[{id:'ko',name:'Outlets',opts:[]},{id:'kl',name:'Lights',opts:['Ceiling','Wall']},{id:'kf',name:'Fan',opts:[]}],comments:[C('Outlets worked.','ko|*',{def:true}),C('An outlet in the kitchen was loose.','ko|*',{color:'red'}),C('Lights worked.','kl|*',{def:true}),C('A wall light was broken.','kl|Wall'),C('The fan wobbled.','kf|*')]};
    const old=(id,room)=>I(id,'Electric','Outlets worked.','An outlet in the '+room+' was loose.','Lights worked.','The fan wobbled.','Only in the '+room+' list.');
    const lr={id:'s2',name:'Living Room',refs:[{caption:'Tip',pos:'after:Electric'}],items:[I('lw','Walls','Wall ok.'),I('lfl','Floor','Floor ok.'),old('lel','living room'),I('ld','Doors','Door ok.')]};lr.items[2].comments[0].def=true;
    S.tpl={id:'ittest',name:'Item test',sections:[{id:'s1',name:'Kitchen',items:[I('kc','Countertops','Top ok.'),I('kfl','Floor','Floor ok.'),k,I('kh','Heating Source','Heat ok.')]},lr,{id:'s3',name:'Dining Room',items:[I('dfl','Floor','Floor ok.'),old('del','dining room')]},{id:'s4',name:'Mud Room',items:[I('mw','Walls','Wall ok.'),I('mfl','Floor','Floor ok.'),I('md','Doors','Door ok.')]},{id:'s5',name:'Garage',items:[I('gd','Doors','Garage door ok.')]}]};
    S.openCmt=null;await DB.put('templates',JSON.parse(JSON.stringify(S.tpl)));return go('tpl')})()`);
  await p.waitForSelector('[data-a="ticopy"]');await p.waitForTimeout(300);
  const raw=(s,i=0)=>T(`JSON.parse(JSON.stringify(S.tpl.sections[${s}].items[${i}]))`),names=s=>T(`S.tpl.sections[${s}].items.map(i=>i.name).join()`),x=l=>p.locator('.overlay').getByRole('button',{name:l});
  const type=async(id,v)=>{await p.locator(id).fill(v);await p.locator(id).blur();await p.waitForTimeout(150)};
  /* each comment as Row:text, stars shown as * */
  const list=async(s,i)=>{const it=await raw(s,i);return it.comments.map(c=>{const r=(it.mrows||[]).find(q=>(c.mg||'').startsWith(q.id+'|'));return (r?r.name+(c.mg.endsWith('|*')?'':'='+c.mg.split('|')[1])+':':'')+(c.def?'*':'')+c.t}).sort().join(' / ')};
  const full='Fan:The fan wobbled. / Lights:*Lights worked. / Lights=Wall:A wall light was broken. / Outlets:*Outlets worked. / Outlets:An outlet in the {room} was loose.';
  /* from the item's own line: Share on a wide screen, Copy/Move on a phone */
  const line=p.locator('.tplitem',{has:p.locator('#ti_kel')});await line.scrollIntoViewIfNeeded();await shot('1-line');
  is(await line.locator('.shline').isVisible()===!touch,'Share is on the line on wide screens');
  const open=async()=>{if(touch){await line.locator('[data-a="ticopy"]').click();await p.waitForSelector('[data-share]');await shot('1b-copy-move');await p.locator('[data-share]').click()}else await line.locator('.shline').click();await p.waitForSelector('.shdlg')};
  await open();const sec=n=>p.locator('.shsec',{hasText:n});
  is(await sec('Living Room').locator('input').isChecked()&&await sec('Living Room').locator('select').inputValue()==='lel'&&/gets the name/.test(await sec('Living Room').innerText()),'Living Room: offers its Electric, by its comments');
  is(!(await sec('Mud Room').locator('input').isChecked())&&/Doesn't have it yet. Added with 5 comments/.test(await sec('Mud Room').innerText()),'Mud Room: would be added');
  await sec('Mud Room').locator('input').check();await sec('Garage').locator('input').check();
  is(await p.evaluate(()=>{const d=document.querySelector('.shdlg');return d.scrollWidth<=d.clientWidth}),'the box fits');
  /* Dining Room: keep its Electric and add a new line instead */
  await sec('Dining Room').locator('select').selectOption('');is(/Doesn't have it yet/.test(await sec('Dining Room').innerText()),'can add a new item instead of using Electric');await sec('Dining Room').locator('select').selectOption('del');await p.evaluate(()=>{document.querySelector('.shdlg .mvbody').scrollTop=0});await shot('2-pick');
  await x('Share (5 sections)').click();await p.waitForTimeout(300);
  is(await names(1)==='Walls,Floor,Outlets/Lights/Fan,Doors','Electric got the new name in its place');
  is(await names(3)==='Walls,Floor,Outlets/Lights/Fan,Doors'&&await names(4)==='Doors,Outlets/Lights/Fan','added to the others, after Floor like in the kitchen: '+await names(3));
  is(await list(3,2)===full,'the new one has all rows, choices and comments: '+await list(3,2));
  is(await list(1,2)===full.replace('Lights:*','Lights:').replace(' / Outlets:*',' / Only in the living room list. / Outlets:*'),'Living Room: comments sorted into the rows, its own one kept: '+await list(1,2));
  is(await T(`S.tpl.sections[1].refs[0].pos`)==='after:Outlets/Lights/Fan','the always-in-report comment next to it follows the name');
  is(/5 sections/.test(await line.innerText())===!touch,'the line shows how many sections');await line.scrollIntoViewIfNeeded();await shot('3-shared');
  /* changes: name, row, comment */
  await type('#ti_kel','Electric & Fans');for(const [s,i] of [[1,2],[2,1],[3,2],[4,1]])is((await raw(s,i)).name==='Electric & Fans','new name in section '+s);
  is(await p.locator('#ti_lel').inputValue()==='Electric & Fans','and on screen');
  await line.locator('[data-a="ticmt"]').click();await p.waitForTimeout(200);await p.locator('[data-det="tcr_kel_kf"]>summary').click();await p.locator('[data-a="tcadd"][data-mg="kf|*"]').click();const k=(await raw(0,2)).comments.length-1;await type(`#tc_kel_${k}`,'The fan was dusty.');
  is(/Fan:The fan was dusty/.test(await list(1,2))&&/Fan:The fan was dusty/.test(await list(3,2)),'a new comment is in every section');
  await type('#tmrn_kf','Ceiling fan');is((await raw(3,2)).mrows[2].name==='Ceiling fan','a new row name too');
  /* save, open again, change from the mud room */
  await p.locator('[data-a="tplsave"]').last().click();await p.waitForTimeout(300);await T(`(async()=>{S.tpl=await DB.get('templates','ittest');S.openCmt='3:2';for(const r of S.tpl.sections[3].items[2].mrows)OPEN.add('tcr_'+S.tpl.sections[3].items[2].id+'_'+r.id);await rerender()})()`);await p.waitForTimeout(300);
  const mi=(await raw(3,2)),mk=mi.comments.findIndex(c=>/dusty/.test(c.t));await type(`#tc_${mi.id}_${mk}`,'The fan was very dusty.');is(/very dusty/.test(await list(0,2))&&/very dusty/.test(await list(2,1)),'a change in the Mud Room reaches the kitchen after a save');
  /* delete: only here, then everywhere */
  await p.locator('[data-a="tidel"][data-si="4"][data-ii="1"]').dblclick();await x(/only in Garage/).click();await p.waitForTimeout(250);is(await names(4)==='Doors'&&/very dusty/.test(await list(3,2)),'deleted only in the garage');
  await p.locator('[data-a="tidel"][data-si="4"][data-ii="0"]').dblclick();await p.waitForTimeout(200);is(await names(4)===''&&await p.locator('.overlay').count()===0,'an item that is not shared is deleted as before');
  await p.locator('[data-a="tidel"][data-si="3"][data-ii="2"]').dblclick();await shot('4-delete');await x('Cancel').click();is(/Electric & Fans/.test(await names(3)),'cancel keeps it');
  await p.locator('[data-a="tidel"][data-si="3"][data-ii="2"]').dblclick();await x(/Delete it in all 4 sections/).click();await p.waitForTimeout(250);is(!/Electric/.test([await names(0),await names(1),await names(2),await names(3)].join()),'deleted everywhere');
  /* exact copy: same rows, comments, order; extra rows and comments go */
  const e=await T(`(()=>{const C=(t,mg,x)=>({t,uses:0,color:'',hl:'',...(mg?{mg}:{}),...x}),t={sections:[{id:'1',name:'Den',items:[{id:'a',name:'Lights',mats:[],mrows:[{id:'r1',name:'Bulbs',opts:['LED']}],comments:[C('Bulb out.','r1|*'),C('Dim.','r1|LED',{def:true}),C('Note.')]}]},{id:'2',name:'Loft',items:[{id:'b',name:'Fixtures',matName:'Type',mats:['Old'],mrows:[{id:'q',name:'Shades',opts:[]}],comments:[C('Note.','q|*'),C('Loft thing.',null,{def:true}),C('Bulb out.')]}]}]};
    shLink(t.sections,t.sections[0],t.sections[0].items[0],[{s:t.sections[1],it:t.sections[1].items[0]}],[],'exact');const f=it=>it.name+'|'+shRows(it).map(r=>r.name+'='+(r.opts||[]).join('+')).join()+'|'+it.comments.map(c=>(c.def?'*':'')+c.t+(c.mg?'@'+mgName(it,c.mg):'')).join();return [f(t.sections[0].items[0]),f(t.sections[1].items[0])]})()`);
  is(e[0]===e[1],'exact copy is exact: '+e.join('  <>  '));
  await ctx.close()}));
await b.close();srv.close();
if(bad.length){console.log('\n'+bad.length+' problem(s):\n'+bad.join('\n'));process.exit(1)}console.log('\nShared items: all good');
