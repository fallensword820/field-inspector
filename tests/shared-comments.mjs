// Shared comments: link the same item in several rooms, then add / change / delete / star / move a comment in one and check the others.
// Run: node build-beta.mjs && node tests/shared-comments.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8829,SHOTS=process.env.SHOTS||'',bad=[];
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
      comments:[C('Outlets in the '+room+' appeared functional.',p+'o|*',{def:true}),C('An outlet in the '+room+' had reversed polarity. Recommend repair by a licensed electrician.',p+'o|*',{color:'red'}),C('Lights appeared functional.',p+'l|*',{def:true}),...(fan?[C('The ceiling fan wobbled during operation.',p+'f|*')]:[])]});
    const heat=(p,m)=>({id:p+'h',name:'Heat Source',mats:m,comments:[C('A heat register was present in the {room}.','m|Register'),C('No heat source was present in the {room}.')]});
    const k=el('k','kitchen',false);k.comments.push(C('A GFCI outlet did not trip when tested.','ko|*',{color:'red'}));
    const lr=el('a','living room',true);lr.comments.push(C('A light in the living room did not turn on.','al|*'));
    S.tpl={id:'shtest',name:'Share test',sections:[{id:'s1',name:'Living Room',items:[lr,heat('a',['Register','Baseboard'])]},{id:'s2',name:'Kitchen',items:[k,heat('k',['Register'])]},{id:'s3',name:'Dining Room',items:[el('d','dining room',true),heat('d',['Register'])]},{id:'s4',name:'Bedroom',items:[el('b','bedroom',true),heat('b',['Register'])]},{id:'s5',name:'Garage',items:[{id:'gd',name:'Doors',comments:[C('The garage door worked.')]}]}]};
    await DB.put('templates',JSON.parse(JSON.stringify(S.tpl)));
    S.openCmt='0:0';for(const r of ['ao','al','af'])OPEN.add('tcr_ael_'+r);return go('tpl')})()`);
  await p.waitForSelector('.tcbox');await p.waitForTimeout(300);
  const L=(s,i=0)=>T(`S.tpl.sections[${s}].items[${i}].comments.map(c=>cm(c).t)`),raw=(s,i=0)=>T(`JSON.parse(JSON.stringify(S.tpl.sections[${s}].items[${i}]))`);
  const at=(t,s=0,i=0)=>T(`S.tpl.sections[${s}].items[${i}].comments.findIndex(c=>cm(c).t.includes(${JSON.stringify(t)}))`);
  const x=l=>p.locator('.overlay').getByRole('button',{name:l});
  /* the card and the link box */
  await p.locator('[data-det="tshare"]>summary').click();is(/2 lists repeat/.test(await p.locator('[data-det="tshare"]>summary').innerText()),'the card finds both lists');await shot('1-card');await p.locator('[data-det="tshare"]>summary').click();
  await p.locator('.shbar [data-a="shlink"]').click();await p.waitForSelector('.shdlg');
  is(await p.locator('.shdlg .shsec .mvck input:checked').count()===3,'Kitchen, Dining Room and Bedroom are ticked');
  is(/3 the same/.test(await p.locator('.shsec .shinfo').first().innerText()),'Kitchen says how much is the same');
  is(await p.evaluate(()=>{const d=document.querySelector('.shdlg');return d.scrollWidth<=d.clientWidth}),'the box fits');await shot('2-link');
  is(/Removes 1 comment/.test(await p.locator('[data-exn]').innerText()),'says what an exact copy would remove');
  await p.locator('.shdlg input[value="add"]').check();await x(/Share .4 sections/).click();await p.waitForSelector('.shdlg',{state:'detached'});await p.waitForTimeout(300);
  is((await L(0))[0]==='Outlets in the {room} appeared functional.','living room became {room}');
  is((await L(1)).some(t=>/GFCI/.test(t))&&!(await L(0)).some(t=>/GFCI/.test(t)),'the kitchen keeps its GFCI comment to itself');
  is((await L(1)).includes('A light in the {room} did not turn on.')&&(await raw(1)).mrows.some(r=>r.name==='Ceiling Fan'),'missing comment and missing row added');
  is((await raw(1)).comments.find(c=>/light in/.test(c.t)).mg==='kl|*','filed under the kitchen\'s own Lights row');
  is(new Set(await L(2)).size===(await L(2)).length&&(await L(2)).length===5,'no doubles in the dining room');
  await shot('3-linked');
  /* change the words by typing, then leave the box */
  let k=await at('reversed polarity');await p.locator(`#tc_ael_${k}`).fill('Two outlets in the {room} had reversed polarity.');await p.locator(`#tc_ael_${k}`).blur();await p.waitForTimeout(200);
  for(const s of [1,2,3])is((await L(s)).includes('Two outlets in the {room} had reversed polarity.')&&!(await L(s)).some(t=>/An outlet/.test(t)),'changed in room '+s);
  is(/Updated in 3 other sections/.test(await p.locator('#shst').innerText()),'says how many rooms changed');
  await p.locator('.shbar').scrollIntoViewIfNeeded();await shot('4-changed');
  /* add one with the button */
  await p.locator('[data-a="tcadd"][data-mg="ao|*"]').click();k=(await L(0)).length-1;await p.locator(`#tc_ael_${k}`).fill('An outlet in the living room was loose.');await p.locator(`#tc_ael_${k}`).blur();await p.waitForTimeout(200);
  is((await L(3)).includes('An outlet in the living room was loose.'),'new comment is in the bedroom');
  is(await p.locator('.shhint').count()===1,'warns about the room name');await p.locator('.shhint').scrollIntoViewIfNeeded();await shot('5-room-name');await p.locator('.shhint button').click();await p.waitForTimeout(200);
  is((await L(1)).includes('An outlet in the {room} was loose.')&&(await L(3)).includes('An outlet in the {room} was loose.')&&await p.locator('.shhint').count()===0,'one tap changes it to {room} everywhere');
  /* label / star */
  k=await at('was loose');await p.locator(`[data-a="tcdef"][data-k="0:0:${k}"]`).click();await p.waitForTimeout(200);
  const kd=(await raw(1)).comments.filter(c=>c.def&&c.mg==='ko|*');is(kd.length===1&&/was loose/.test(kd[0].t),'star follows, one per row');
  await p.locator(`[data-a="tclbl"][data-k="0:0:${k}"]`).first().click();await p.waitForTimeout(200);
  is(!!(await raw(3)).comments.find(c=>/was loose/.test(c.t)).label,'label follows');
  /* change it only here */
  k=await at('Lights appeared');await p.locator(`[data-a="shcmt"][data-k="0:0:${k}"]`).click();await shot('6-only-here');await x(/Change it only in Living Room/).click();await p.waitForTimeout(200);
  k=await at('Lights appeared');await p.locator(`#tc_ael_${k}`).fill('Lights appeared functional. Dimmer noted.');await p.locator(`#tc_ael_${k}`).blur();await p.waitForTimeout(200);
  is((await L(1)).includes('Lights appeared functional.')&&!(await L(1)).some(t=>/Dimmer/.test(t)),'an only-here change stays here');
  /* delete everywhere / only here */
  k=await at('reversed');await p.locator(`[data-a="tcdel"][data-k="0:0:${k}"]`).dblclick();await shot('7-delete');await x(/Delete it in all 4 sections/).click();await p.waitForTimeout(250);
  for(const s of [0,1,2,3])is(!(await L(s)).some(t=>/reversed/.test(t)),'deleted in room '+s);
  k=await at('did not turn on');await p.locator(`[data-a="tcdel"][data-k="0:0:${k}"]`).dblclick();await x(/Delete it only in Living Room/).click();await p.waitForTimeout(250);
  is(!(await L(0)).some(t=>/did not turn/.test(t))&&(await L(1)).some(t=>/did not turn/.test(t)),'deleted only here');
  /* edit from another room: it goes back to the living room */
  await p.evaluate(()=>window.__T(`S.openCmt='1:0',OPEN.add('tcr_kel_ko'),rerender()`));await p.waitForTimeout(300);
  k=await at('was loose',1);await p.locator(`#tc_kel_${k}`).fill('An outlet in the {room} was loose in the wall.');await p.locator(`#tc_kel_${k}`).blur();await p.waitForTimeout(200);
  is((await L(0)).includes('An outlet in the {room} was loose in the wall.'),'a kitchen change reaches the living room');
  is(!(await L(0)).some(t=>/did not turn/.test(t)),'what was deleted only here is not put back');
  /* a kitchen-only comment, shared */
  k=await at('GFCI',1);await p.locator(`[data-a="shcmt"][data-k="1:0:${k}"]`).click();await x(/Share with the other 3 sections/).click();await p.waitForTimeout(250);
  is((await raw(0)).comments.find(c=>/GFCI/.test(c.t)).mg==='ao|*','shared later, under the right row');
  /* row renamed and a choice added */
  await p.locator('#tmrn_kl').fill('Light fixtures');await p.locator('#tmrn_kl').blur();await p.locator('#tmro_kl').fill('Ceiling, Wall');await p.locator('#tmro_kl').blur();await p.waitForTimeout(150);
  const r3=(await raw(3)).mrows.find(r=>r.id==='bl');is(r3.name==='Light fixtures'&&r3.opts.join()==='Ceiling,Wall','row name and choices follow');
  /* save, reopen, still linked */
  await p.locator('[data-a="tplsave"]').last().click();await p.waitForTimeout(300);
  await T(`(async()=>{S.tpl=await DB.get('templates','shtest');S.openCmt='2:0';OPEN.add('tcr_del_do');await rerender()})()`);await p.waitForTimeout(300);
  k=await at('was loose',2);await p.locator(`#tc_del_${k}`).fill('An outlet in the {room} was very loose.');await p.locator('[data-a="tplsave"]').last().click();await p.waitForTimeout(300);
  is(await T(`(async()=>(await DB.get('templates','shtest')).sections.slice(0,4).every(s=>s.items[0].comments.some(c=>c.t==='An outlet in the {room} was very loose.')))()`),'still linked after saving and opening again');
  is(!(await T('isDirty()')),'nothing left unsaved');
  /* an inspection: save a comment to the template */
  await T(`(async()=>{const t=await DB.get('templates','shtest');const secs=t.sections.map(s=>newSection(s));S.insp={id:'shi',templateName:'Share test',info:{},sections:secs,library:JSON.parse(JSON.stringify(t.sections))};
    const it=S.insp.sections[0].items[0],o=it.comments.find(c=>/very loose/.test(c.t)),pk={id:'p1',text:'An outlet in the living room was loose and sparked.',src:o.t,ed:1};it.picked=[pk];await tplSaveCmt(it,pk,pk.text,cm(o),'upd');window.__pk=pk;
    await libApply(it,'The living room had no smoke alarm.',x=>{x.uses=1},true)})()`);
  const tt=await T(`(async()=>(await DB.get('templates','shtest')).sections.slice(0,4).map(s=>s.items[0].comments.map(c=>c.t)))()`);
  is(tt.every(a=>a.includes('An outlet in the {room} was loose and sparked.')&&!a.some(t=>/very loose/.test(t))),'"Save to template" reaches every linked room');
  is(tt.every(a=>a.filter(t=>t==='The {room} had no smoke alarm.').length===1),'a new comment saved from an inspection reaches every linked room');
  is(await T('window.__pk.text')==='An outlet in the living room was loose and sparked.','the report still says living room');
  is(await T(`S.insp.sections[1].items[0].comments.some(c=>c.t==='The {room} had no smoke alarm.')`),'the kitchen of this inspection has it too');
  is(await T(`fillRoom('The {room} was ok. {room} light. In {room}.',{name:'Living Room'})`)==='The living room was ok. Living room light. In living room.','a sentence that starts with {room} gets a capital');
  /* the other two ways to link: leave differences alone, or make an exact copy */
  const way=await T(`(async()=>{const mk=()=>{const C=(t,x)=>({t,uses:0,color:'',hl:'',...x}),t={sections:[['Den',['A in the {room}','B','Odd trim']],['Attic',['a in the attic.','B','Wasp nest']],['Loft',['B','Low beam']],['Nook',[]]].map(([n,L],i)=>({id:'w'+i,name:n,items:[{id:'wi'+i,name:'Trim',mats:[],comments:L.map(t=>C(t,t==='B'&&i===0?{def:true}:t==='Wasp nest'?{def:true}:{}))}]}))};return t};
    const go=m=>{const t=mk(),S0=t.sections;shLink(S0,S0[0],S0[0].items[0],S0.slice(1).map(s=>({s,it:s.items[0]})),[],m);const sn=shSnap(S0[0].items[0]);S0[0].items[0].comments[0].t='A changed';S0[0].items[0].comments.push(C2());shPush(S0,S0[0].items[0],sn);return S0.map(s=>s.items[0].comments.map(c=>(c.def?'*':'')+c.t).join('|'))};const C2=()=>({t:'New one',uses:0});return {m:go('match'),e:go('exact')}})()`);
  is(way.m.join(' / ')==='A changed|*B|Odd trim|New one / A changed|B|New one|*Wasp nest / B|New one|Low beam / A changed|B|Odd trim|New one','leave as is: '+way.m.join(' / '));
  is(way.e.slice(1).every(z=>z.replace(/\*/g,'')==='A changed|B|Odd trim|New one')&&/\*B/.test(way.e[1]),'exact copy: '+way.e.join(' / '));
  /* a new inspection keeps comment and link; stop sharing keeps all comments */
  await T(`(async()=>{S.insp=null;S.tpl=await DB.get('templates','shtest');S.view='tpl';S.openCmt='0:0';await rerender()})()`);await p.waitForTimeout(300);
  const n0=(await L(1)).length;await p.locator('.shbar [data-a="shlink"]').click();for(const c of await p.locator('.shdlg .shsec .mvck input').all())await c.uncheck();await x('Stop sharing').click();await p.waitForTimeout(300);
  const a=await raw(1);is(a.comments.length===n0&&!a.share&&!a.comments.some(c=>c.sc||c.own)&&!(await raw(0)).share,'stop sharing leaves the comments and clears the link');
  /* a big template stays quick */
  const ms=await T(`(async()=>{const C=(r,k)=>({t:'Comment '+k+' about the {room} with some more words in it.',uses:0,color:'',hl:''});S.tpl={id:'big',name:'Big',sections:Array.from({length:12},(_,s)=>({id:'q'+s,name:'Room '+s,items:Array.from({length:8},(_,i)=>({id:'q'+s+'_'+i,name:'Item '+i,mats:[],comments:Array.from({length:120},(_,k)=>C(s,k))}))}))};
    const t=S.tpl;t.sections[0].items.forEach((it,i)=>shLink(t.sections,t.sections[0],it,t.sections.slice(1).map(s=>({s,it:s.items[i]}))));shFlush();const a=performance.now();shFlush();const b=performance.now();t.sections[0].items[0].comments[5].t='Changed';shFlush();const c=performance.now();return [b-a,c-b,t.sections[11].items[0].comments[5].t]})()`);
  console.log(name,'big template: no change',ms[0].toFixed(0)+' ms, one change',ms[1].toFixed(0)+' ms');is(ms[2]==='Changed'&&ms[0]<120&&ms[1]<250,'11,520 comments: quick');
  await ctx.close()}));
await b.close();srv.close();
if(bad.length){console.log('\n'+bad.length+' problem(s):\n'+bad.join('\n'));process.exit(1)}console.log('\nShared comments: all good');
