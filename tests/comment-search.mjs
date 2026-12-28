// Comment searches match separate words: "trim side" finds "The trim on the north side was broken".
// Run: node build-beta.mjs && node tests/comment-search.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8851,SHOTS=process.env.SHOTS||'',bad=[];
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)bad.push(t)};
const b=await chromium.launch();
for(const [name,vp,touch] of [['phone',{width:412,height:860},true],['tablet',{width:912,height:1200},true],['pc',{width:1280,height:860},false]]){
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:SHOTS?2:1,...(touch?{hasTouch:true,isMobile:true}:{})});
  await ctx.addInitScript(h=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1')},PIN);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>r.abort());
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>bad.push(name+' page error: '+e.message));
  await p.goto(`http://localhost:${PORT}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});
  const T=s=>p.evaluate(s=>window.__T(s),s),shot=async n=>{if(SHOTS){await p.waitForTimeout(400);await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.screenshot({path:`${SHOTS}/${n}-${name}.png`})}};
  for(let k=0;k<120;k++){if(await T(`(async()=>!!document.querySelector('#calbody')&&!!(await DB.get('inspections','demo-insp-2')))()`))break;/* #calbody: the app has drawn its opening screen, and won't draw it over the test's */await p.waitForTimeout(250)}
  const CM=`[{t:'The trim on the north side was broken'},{t:'Trim was loose at the garage'},{t:'Paint was peeling on the south side'},{t:'Siding was cracked'}]`;
  const A='The trim on the north side was broken',vis=s=>p.evaluate(s=>[...document.querySelectorAll(s)].filter(x=>x.getClientRects().length).map(x=>x.textContent.trim()),s);
  const only=(l,n)=>l.length===n&&l.some(x=>x.includes(A));
  await T(`(async()=>{const i=S.insp=await DB.get('inspections','demo-insp-2'),s=i.sections[0];
    s.items.unshift({id:'qa',name:'Exterior Trim',photos:[],picked:[],notes:'',comments:${CM}},{id:'qb',name:'Gutters',photos:[],picked:[],notes:'',comments:[{t:'Gutters were full of leaves'}]});
    S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.sec=0;S.view='sec';OPEN.clear();await render()})()`);
  const item=p.locator('[data-isearch="qa"]'),chips='#it_qa .cbody .chip';
  await p.locator('#it_qa .cmtbtn').click();await item.fill('trim side');let v=await vis(chips);ok(only(v,1),name+': item search "trim side" '+JSON.stringify(v));
  await p.evaluate(()=>scrollTo(0,document.querySelector('#it_qa').getBoundingClientRect().top+scrollY-150));await shot('1-item-search');
  await item.fill('SIDE  north trim ');ok(only(await vis(chips),1),name+': any order, capitals and extra spaces');
  await item.fill('trim si');ok(only(await vis(chips),1),name+': works while the last word is half typed');
  await item.fill('north side');ok(only(await vis(chips),1),name+': a phrase still works');
  await item.fill('trim gutter');ok((await vis(chips)).length===0,name+': every word has to be there');
  await item.fill('');ok((await vis(chips)).length===4,name+': clearing shows them all');
  /* only the search inside each Comments button is left: no bar for the whole section */
  ok(!await p.locator('main.secv input[type=search]:not(.isrch)').count(),name+': no section search bar');
  await T(`(async()=>{const it=S.insp.sections[0].items[0];it.mrows=[{id:'rc',name:'Condition',opts:[]}];it.comments[0].mg=it.comments[1].mg='rc|*';OPEN.clear();await render()})()`);
  v=await p.evaluate(()=>[...document.querySelectorAll('main.secv details.cmts.cg')].map(d=>d.querySelectorAll('[data-isearch]').length));ok(v.length>2&&v.every(n=>n===1),name+': every Comments button has its own search '+JSON.stringify(v));
  await p.locator('[data-det="qa~rc"] .cmtbtn').click();await p.fill('[data-isearch="qa~rc"]','trim side');v=await vis('[data-det="qa~rc"] .cbody .chip');ok(only(v,1),name+': row search '+JSON.stringify(v));
  /* every type is searched, tapped or not, and matches stay under their type (Jacob 2026-12-28) */
  await T(`(async()=>{const it=S.insp.sections[0].items[0];it.name='Supply Piping';it.matName='Type';it.mats=['Copper','Galvanized','PEX'];it.mat=['Copper'];it.mrows=[];it.comments=[
    {t:'The piping appeared serviceable.',mg:'m|*',def:true},{t:'The piping was not strapped.',mg:'m|*'},{t:'The copper piping was corroded at a fitting.',mg:'m|Copper'},
    {t:'The galvanized piping was corroded.',mg:'m|Galvanized',def:true},{t:'The galvanized piping restricted the water flow.',mg:'m|Galvanized'},{t:'The PEX piping was exposed to sunlight.',mg:'m|PEX'},{t:'The PEX fitting was leaking.',mg:'m|PEX'}];OPEN.clear();await render()})()`);
  const D='[data-det="qa~m"]',ts=`[data-isearch="qa~m"]`,sum=p.locator(D+' .cgoff>summary'),lay=()=>vis(`${D} .chips :is(.cgh,.chip)`),same=(a,e,t)=>ok(JSON.stringify(a)===JSON.stringify(e),name+': '+t+' '+JSON.stringify(a));
  await p.locator(D+' .cmtbtn').click();const before=await lay();ok(await sum.isVisible(),name+': the other types are folded while nothing is typed');
  await p.fill(ts,'gal');ok(!await sum.isVisible(),name+': no button to show the other types while searching');
  same(await lay(),['★ Default for Galvanized','The galvanized piping was corroded.','Galvanized','The galvanized piping restricted the water flow.'],'a type that is not tapped is found, no empty headings');
  await p.evaluate(()=>scrollTo(0,document.querySelector('#it_qa').getBoundingClientRect().top+scrollY-150));await shot('6-other-type');
  await p.fill(ts,'fitting');same(await lay(),['Copper','The copper piping was corroded at a fitting.','PEX','The PEX fitting was leaking.'],'matches sit under their own type');
  await p.fill(ts,'piping');await shot('7-every-type');await p.fill(ts,'zzz');same(await lay(),[],'no match, no headings');await shot('8-no-match');
  await p.fill(ts,'');same(await lay(),before,'clearing puts the list back');ok(await sum.isVisible(),name+': and folds the other types again');
  await p.fill(ts,'restricted');await p.locator(D+' .cgoff .chip[data-c="4"]').click();await p.waitForTimeout(300);ok(await T(`S.insp.sections[0].items[0].picked.some(x=>/restricted/.test(x.text))`),name+': a found comment of another type can be picked');
  /* the item's Any type and General comments are found too (Jacob 2026-12-28) */
  await T(`(async()=>{const it=S.insp.sections[0].items[0];it.picked=[];it.comments[1]={t:'The piping was corroded at several joints.',mg:'m|*'};it.comments.push({t:'Corroded piping should be replaced by a plumber.'},{t:'Water pressure was low.'});OPEN.clear();await render()})()`);
  await p.locator(D+' .cmtbtn').click();const b2=await lay();await p.fill(ts,'cor');
  const want=['★ Default for Galvanized','The galvanized piping was corroded.','Copper','The copper piping was corroded at a fitting.','Any type','The piping was corroded at several joints.','General','Corroded piping should be replaced by a plumber.'];
  const L3=await lay();same([...L3].sort(),[...want].sort(),'Any type and General comments that match are listed');ok(L3.at(-1)===want.at(-1)&&L3.at(-2)==='General',name+': General comes last');
  await p.evaluate(()=>scrollTo(0,document.querySelector('#it_qa').getBoundingClientRect().top+scrollY-150));await shot('9-any-and-general');
  await p.fill(ts,'corr');same(await lay(),L3,'typing on does not list General twice');await p.fill(ts,'');same(await lay(),b2,'clearing takes General out again');
  await p.fill(ts,'plumber');await p.locator(D+' .chip[data-c="7"]').click();await p.waitForTimeout(300);
  ok(await T(`(()=>{const k=S.insp.sections[0].items[0].picked;return k.length===1&&/plumber/.test(k[0].text)&&!k[0].mg})()`),name+': a General comment found there is picked as a General one');
  // Edit template search, library and pick lists
  await T(`(async()=>{const t=S.tpl={id:'cs-t',name:'Search test',sections:[{id:'cs-s',name:'Exterior',items:[{id:'cs-i',name:'Walls',mrows:[{id:'rc',name:'Condition',opts:[]}],comments:${CM}}]}]};
    await DB.put('templates',t);await libPut({id:'cmtlib',locked:false,groups:[{id:'g1',name:'Exterior',comments:${CM}}]});S.stack=[{view:'home',sec:0}];S.view='tpl';await render();tplSearch(0,'trim side')})()`);
  v=await p.evaluate(()=>[...document.querySelectorAll('#tsr_0 .chip')].map(x=>x.textContent));ok(only(v,1),name+': Edit template search '+JSON.stringify(v));
  await T(`(()=>{window.__d=libPick(S.tpl.sections[0].items[0])})()`);await p.fill('#lp_q','trim side');v=await vis('#lp_l label');ok(only(v,1),name+': add from library '+JSON.stringify(v));await p.click('.overlay [data-x]');
  await T(`(()=>{window.__d=cgPickDlg(S.tpl.sections[0].items[0],'rc','Condition')})()`);await p.fill('.overlay [data-q]','trim side');v=await vis('.overlay .mvck');ok(only(v,1),name+': pick comments for a row '+JSON.stringify(v));await p.click('.overlay [data-x]');
  // "Find an item or section" boxes when moving a comment or an item
  await T(`(()=>{S.tpl.sections.push({id:'cs-g',name:'Detached Garage',items:[{id:'cs-g1',name:'Overhead Door Opener',comments:[]},{id:'cs-g2',name:'Floor',comments:[]}]});window.__d=cmtMoveDlg(0,0,0)})()`);
  const mv=p.locator('.overlay [data-mvq]');await mv.fill('opener garage');await p.waitForTimeout(200);v=await vis('.overlay .mvlist .mvit, .overlay .mvsec ~ .mvit');ok(v.length===1&&/Overhead Door Opener/.test(v[0]),name+': find an item when moving a comment '+JSON.stringify(v));await shot('3-find-item');
  await mv.fill('garage');await p.waitForTimeout(200);ok((await vis('.overlay .mvsec')).length===2,name+': a section name still lists its items');await p.click('.overlay [data-mvx]');
  await T(`(()=>{window.__d=itemMoveDlg(0,0,'move')})()`);await mv.fill('door detached');await p.waitForTimeout(200);v=await vis('.overlay .mvlist .mvit');ok(v.length===1&&/Detached Garage/.test(v[0]),name+': find a section when moving an item '+JSON.stringify(v));await p.click('.overlay [data-mvx]');
  const lib=JSON.parse(await T(`(async()=>{S.libq='trim side';const d=document.createElement('div');d.innerHTML=await vCmtLib();return JSON.stringify([...d.querySelectorAll('[data-lc]')].map(x=>x.value))})()`));ok(only(lib,1),name+': comment library '+JSON.stringify(lib));
  await ctx.close()}
await b.close();srv.close();console.log(bad.length?'\nFAILED:\n'+bad.join('\n'):'\nall good');process.exit(bad.length?1:0);
