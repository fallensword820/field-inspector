// Shared rows: put one row (Ceiling Fan) in several sections, then change, rename, keep apart and delete it.
// Run: node build-beta.mjs && node tests/shared-rows.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8831,SHOTS=process.env.SHOTS||'',bad=[];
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
  await T(`(async()=>{const C=(t,mg,x)=>({t,color:'',hl:'',uses:0,...(mg?{mg}:{}),...x});
    const el=(p,room,fan)=>({id:p+'el',name:'Electric',mats:[],mrows:[{id:p+'o',name:'Outlets',opts:[]},{id:p+'l',name:'Lights',opts:[]},...(fan?[{id:p+'f',name:'Ceiling Fan',opts:[]}]:[])],
      comments:[C('Outlets in the '+room+' worked.',p+'o|*',{def:true}),C('Lights worked.',p+'l|*',{def:true}),...(fan?[C('The ceiling fan worked.',p+'f|*',{def:true}),C('The fan in the '+room+' wobbled.',p+'f|*',{color:'red'})]:[])]});
    const k=el('k','kitchen',false);k.comments.push(C('The fan in the kitchen wobbled.'),C('A GFCI did not trip.','ko|*'));const d=el('d','dining room',true);d.comments.push(C('The dining fan had no light kit.','df|*'));
    const heat=(p,m)=>({id:p+'h',name:'Heat Source',matName:'Heat type',mats:m,comments:[C('A register was present.','m|Register')]});
    S.tpl={id:'rwtest',name:'Row test',sections:[{id:'s1',name:'Living Room',items:[el('a','living room',true),heat('a',['Register','Baseboard'])]},{id:'s2',name:'Kitchen',items:[k,heat('k',['Register'])]},{id:'s3',name:'Dining Room',items:[d,heat('d',['Register'])]},{id:'s4',name:'Bedroom',items:[el('b','bedroom',false)]},{id:'s5',name:'Garage',items:[{id:'gd',name:'Doors',mats:[],comments:[C('The garage door worked.')]}]}]};
    await DB.put('templates',JSON.parse(JSON.stringify(S.tpl)));
    S.openCmt='0:0';for(const r of ['ao','al','af'])OPEN.add('tcr_ael_'+r);return go('tpl')})()`);
  await p.waitForSelector('.shrchip');await p.waitForTimeout(300);
  const raw=(s,i=0)=>T(`JSON.parse(JSON.stringify(S.tpl.sections[${s}].items[${i}]))`),x=l=>p.locator('.overlay').getByRole('button',{name:l});
  /* the comments of a named row, stars shown as * ; null = no such row */
  const row=async(s,n,i=0)=>{const it=await raw(s,i),r=(it.mrows||[]).find(q=>q.name===n);return r?it.comments.filter(c=>(c.mg||'').startsWith(r.id+'|')).map(c=>(c.def?'*':'')+c.t).join(' / '):null};
  const chip=k=>p.locator(`.shrchip[data-k="${k}"]`),at=(t,s=0,i=0)=>T(`S.tpl.sections[${s}].items[${i}].comments.findIndex(c=>cm(c).t.includes(${JSON.stringify(t)}))`);
  const type=async(id,v)=>{await p.locator(id).fill(v);await p.locator(id).blur();await p.waitForTimeout(150)};
  is(/Share only “Ceiling Fan”/.test(await chip('0:0:af').innerText()),'every row has a share button');await chip('0:0:af').scrollIntoViewIfNeeded();await shot('1-row-button');
  await chip('0:0:af').click();await p.waitForSelector('.shdlg');
  const L=p.locator('.shdlg .mvbody>.mvck');is(await L.count()===3&&/Kitchen[^]*No such row yet. Adds it with 2 comments/.test(await L.nth(0).innerText())&&/Dining[^]*2 the same · 1 only there/.test(await L.nth(1).innerText()),'says who has the row');
  is(!(await L.nth(0).locator('input').isChecked())&&await L.nth(1).locator('input').isChecked(),'only the section that has the row is ticked');
  await L.nth(0).locator('input').check();is(await p.evaluate(()=>{const d=document.querySelector('.shdlg');return d.scrollWidth<=d.clientWidth}),'the box fits');await shot('2-share-row');
  await x('Share (3 sections)').click();await p.waitForTimeout(300);
  is(await row(1,'Ceiling Fan')==='*The ceiling fan worked. / The fan in the {room} wobbled.','kitchen got the row; its own General comment moved in: '+await row(1,'Ceiling Fan'));
  is((await raw(1)).comments.filter(c=>/wobbled/.test(c.t)).length===1,'no doubles');
  is(await row(2,'Ceiling Fan')==='*The ceiling fan worked. / The fan in the {room} wobbled. / The dining fan had no light kit.','dining room keeps its own comment');
  is(await row(3,'Ceiling Fan')===null,'bedroom, not ticked, has no fan row');
  is(/“Ceiling Fan” in 3 sections/.test(await chip('0:0:af').innerText()),'the button counts the sections');await chip('0:0:af').scrollIntoViewIfNeeded();await shot('3-shared');
  /* change, add, rename, choices */
  let k=await at('wobbled');await type(`#tc_ael_${k}`,'The fan in the {room} wobbled badly.');
  is(/wobbled badly/.test(await row(1,'Ceiling Fan'))&&/wobbled badly/.test(await row(2,'Ceiling Fan')),'a changed comment follows');
  await p.locator('[data-a="tcadd"][data-mg="af|*"]').click();k=(await raw(0)).comments.length-1;await type(`#tc_ael_${k}`,'The fan was missing a blade.');
  is(/missing a blade/.test(await row(1,'Ceiling Fan'))&&/missing a blade/.test(await row(2,'Ceiling Fan')),'an added comment follows');
  k=await at('Outlets in');await type(`#tc_ael_${k}`,'Living outlets.');is(!(await raw(1)).comments.some(c=>/Living outlets/.test(c.t))&&!(await raw(2)).comments.some(c=>/Living outlets/.test(c.t)),'other rows stay separate');
  await type('#tmrn_af','Ceiling fans');await type('#tmro_af','Hugger, Rod');
  const kr=(await raw(1)).mrows[2];is(kr.name==='Ceiling fans'&&kr.opts.join()==='Hugger,Rod'&&await row(2,'Ceiling fans')!==null,'name and choices follow');
  k=await at('missing a blade');await p.locator(`[data-a="tcdel"][data-k="0:0:${k}"]`).dblclick();await x(/Delete it in all 3 sections/).click();await p.waitForTimeout(200);
  is(!/blade/.test(await row(1,'Ceiling fans'))&&!/blade/.test(await row(2,'Ceiling fans')),'a deleted comment goes everywhere');
  /* moved out of the row: only here */
  /* from the kitchen back, after saving and opening again */
  await p.locator('[data-a="tplsave"]').last().click();await p.waitForTimeout(300);
  await T(`(async()=>{S.tpl=await DB.get('templates','rwtest');S.openCmt='1:0';for(const r of S.tpl.sections[1].items[0].mrows)OPEN.add('tcr_kel_'+r.id);await rerender()})()`);await p.waitForTimeout(300);
  k=await at('wobbled',1);await type(`#tc_kel_${k}`,'The fan in the {room} was off balance.');is(/off balance/.test(await row(0,'Ceiling fans'))&&/off balance/.test(await row(2,'Ceiling fans')),'a kitchen change reaches the others after a save');
  /* only here */
  const kid=(await raw(1)).mrows[2].id;await chip('1:0:'+kid).click();await shot('4-options');await x(/Change it only in Kitchen/).click();await p.waitForTimeout(250);
  await type('#tmrn_'+kid,'Range hood fan');k=await at('off balance',1);await type(`#tc_kel_${k}`,'Kitchen only.');
  is(await row(0,'Ceiling fans')!==null&&/off balance/.test(await row(0,'Ceiling fans'))&&await row(1,'Range hood fan')!==null,'kept apart: the others don\'t follow');
  await type('#tmrn_'+kid,'Ceiling fans');await T(`(async()=>{S.openCmt='0:0';await rerender()})()`);await p.waitForTimeout(200);
  k=await at('off balance');await type(`#tc_ael_${k}`,'Fan loose.');is(/Fan loose/.test(await row(2,'Ceiling fans'))&&/Kitchen only/.test(await row(1,'Ceiling fans')),'living and dining still linked, kitchen left alone');
  /* put it in the garage too (an item with another name), then take it away */
  await chip('0:0:af').click();await x(/Add or change sections/).click();await p.locator('.shdlg details summary').first().click();await p.locator('.shdlg details .mvck',{hasText:'Garage'}).locator('input').check();await x('Save (3 sections)').click();await p.waitForTimeout(250);
  is(/Fan loose/.test(await row(4,'Ceiling fans')),'a row can go into any item');
  /* delete: only here, then everywhere */
  await T(`(async()=>{S.openCmt='4:0';await rerender()})()`);await p.waitForTimeout(200);await p.locator('[data-a="tmrdel"]').dblclick();await x(/only in Garage/).click();await p.waitForTimeout(250);
  is(await row(4,'Ceiling fans')===null&&(await raw(4)).comments.some(c=>c.t==='Fan loose.'&&!c.mg)&&/Fan loose/.test(await row(2,'Ceiling fans')),'deleted only here; its comments go to General');
  await T(`(async()=>{S.openCmt='0:0';await rerender()})()`);await p.waitForTimeout(200);await p.locator('[data-a="tmrdel"][data-k="0:0:2"]').dblclick();await p.locator('.overlay [data-wc]').check();await shot('5-delete-row');await x(/Delete it in both sections/).click();await p.waitForTimeout(250);
  is(await row(0,'Ceiling fans')===null&&await row(2,'Ceiling fans')===null&&!(await raw(0)).comments.some(c=>/Fan loose/.test(c.t))&&!(await raw(2)).comments.some(c=>/Fan loose/.test(c.t)),'deleted in both, with its comments');
  is((await raw(2)).comments.every(c=>!c.sc)&&/Kitchen only/.test(await row(1,'Ceiling fans')),'links cleared, the kitchen keeps its row');
  /* first row */
  await T(`(async()=>{S.openCmt='0:1';await rerender()})()`);await p.waitForTimeout(200);await chip('0:1:m').click();await x('Share (3 sections)').click();await p.waitForTimeout(250);
  await type('#tm_ah','Register, Baseboard, Radiator');is((await raw(1,1)).mats.join()==='Register,Radiator'&&(await raw(2,1)).mats.join()==='Register,Radiator','first row: a new choice follows: '+(await raw(1,1)).mats);
  /* whole item shared: a missing row can be added, a new row follows, and one row can stay apart */
  await T(`(async()=>{const t=S.tpl,s=t.sections;s[0].items[0].mrows.push({id:'zz',name:'Smoke alarm',opts:[]});s[0].items[0].comments.push({t:'No alarm.',mg:'zz|*',uses:0});shLink(s,s[0],s[0].items[0],[1,2,3].map(i=>({s:s[i],it:s[i].items[0]})));S.openCmt='0:0';OPEN.add('tcr_ael_zz');await rerender()})()`);await p.waitForTimeout(200);
  is(await row(3,'Smoke alarm')===null,'linking an item does not force its rows on the others');
  await chip('0:0:zz').click();for(const c of await L.all())await c.locator('input').check();await x('Share (4 sections)').click();await p.waitForTimeout(250);
  is(await row(3,'Smoke alarm')==='No alarm.'&&await row(1,'Smoke alarm')==='No alarm.','then the row can be added to them');
  await chip('0:0:zz').click();await x(/Change it only in Living Room/).click();await p.waitForTimeout(250);await type('#tmrn_zz','CO alarm');k=await at('No alarm');await type(`#tc_ael_${k}`,'No CO alarm.');
  await p.locator('[data-a="tcadd"][data-mg="zz|*"]').click();k=(await raw(0)).comments.length-1;await type(`#tc_ael_${k}`,'CO alarm was old.');
  is(await row(3,'Smoke alarm')==='No alarm.'&&await row(3,'CO alarm')===null&&!(await raw(3)).comments.some(c=>/CO alarm/.test(c.t)),'a row kept apart sends nothing, not even new comments');
  k=await at('Lights worked');await type(`#tc_ael_${k}`,'Lights all worked.');is(/Lights all worked/.test(await row(3,'Lights')),'its other rows are still linked');
  await p.locator('[data-a="tmradd"][data-k="0:0"]').click();await p.waitForTimeout(150);const nr=(await raw(0)).mrows.at(-1).id;await type('#tmrn_'+nr,'Switches');is(await row(3,'Switches')==='','a new row in a shared item goes to all');
  /* inspections: one already started stays as it was; Save to template reaches the linked row */
  const r=await T(`(async()=>{const C=(t,mg)=>({t,uses:0,color:'',hl:'',mg}),t={id:'rwi',name:'Row insp',sections:[0,1].map(i=>({id:'z'+i,name:['Den','Loft'][i],items:[{id:'y'+i,name:'Electric',mats:[],mrows:i?[]:[{id:'f0',name:'Fan',opts:[]}],comments:i?[]:[C('Fan ok.','f0|*')]}]}))};
    const old=JSON.parse(JSON.stringify(t.sections.map(s=>newSection(s)))),was=JSON.stringify(old);shRowLink(t.sections,t.sections[0],t.sections[0].items[0],'f0',[{s:t.sections[1],it:t.sections[1].items[0]}]);await DB.put('templates',t);
    S.insp={id:'rwx',templateName:'Row insp',info:{},sections:t.sections.map(s=>newSection(s)),library:JSON.parse(JSON.stringify(t.sections))};
    await libApply(S.insp.sections[0].items[0],'The den fan hummed.',x=>{x.mg='f0|*'},true);await libApply(S.insp.sections[0].items[0],'General one.',x=>{},true);const u=await DB.get('templates','rwi');S.insp=null;
    return {same:JSON.stringify(old)===was,L:u.sections[1].items[0].comments.map(c=>c.t).join('|')}})()`);
  is(r.same,'an inspection already started does not change');is(r.L==='Fan ok.|The {room} fan hummed.','saving a comment from an inspection reaches the linked row only: '+r.L);
  await ctx.close()}));
await b.close();srv.close();
if(bad.length){console.log('\n'+bad.length+' problem(s):\n'+bad.join('\n'));process.exit(1)}console.log('\nShared rows: all good');
