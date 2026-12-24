// Report editor: items minimize to one line, location tags hide behind a pin button, and the template sets how each section starts.
// Run: node build-beta.mjs && node tests/minimize.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8819,SHOTS=process.env.SHOTS||'',bad=[];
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
  await T(`(async()=>{const cv=document.createElement('canvas');cv.width=cv.height=80;cv.getContext('2d').fillStyle='#8a5a3a';cv.getContext('2d').fillRect(0,0,80,80);const u=await new Promise(r=>cv.toBlob(r,'image/jpeg'));for(const n of [1,2])await DB.put('photos',{id:'mz'+n,blob:u,inspectionId:'demo-insp-2'});
    const i=S.insp=await DB.get('inspections','demo-insp-2'),I=(id,name,x)=>({id,name,photos:[],picked:[],notes:'',mats:['Brick','Vinyl','Wood'],comments:[{t:'Repair the '+name.toLowerCase()+' as needed'},{t:'Satisfactory at the time of inspection'}],...x});
    i.library=null;i.templateName='Minimize test';i.sections=[{id:'mzs',name:'Exterior',base:'Exterior',items:[I('ma','Siding',{mat:['Brick','Vinyl'],loc:['North'],picked:[{id:'pp1',text:'Repair the siding as needed'}],photos:['mz1','mz2']}),I('mb','Trim'),I('mc','Windows',{mat:['Wood']}),I('md','Exterior doors'),I('me','Outlets'),I('mf','Steps and railings')]},{id:'mzt',name:'Roof',base:'Roof',items:[I('mg','Shingles'),I('mh','Flashing')]}];
    await DB.put('inspections',i);await DB.put('templates',{id:'mztpl',name:'Minimize test',sections:i.sections.map(s=>({id:'t'+s.id,name:s.name,items:s.items.map(x=>({id:'t'+x.id,name:x.name,mats:x.mats,comments:x.comments}))}))});
    S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.sec=0;S.view='sec';S.foldFor=null;await render()})()`);
  const vis=s=>p.locator(s).first().isVisible(),shut=()=>p.locator('.item.fold').count(),tplSet=s=>T(`(async()=>{const t=await DB.get('templates','mztpl');(t=>{${s}})(t);await DB.put('templates',t);S.foldFor=null;await render()})()`);
  const fits=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('.lcbtn,.xtbtn,.ihead')].filter(x=>x.offsetWidth).every(x=>{const q=x.getBoundingClientRect(),c=x.closest('.card').getBoundingClientRect();return q.right<=c.right&&q.height>=44}));
  /* location tags */
  ok(await shut()===0&&!await vis('#lc_ma')&&!await vis('#lc_mb'),name+': items start open and location tags start hidden');
  const tag=async id=>(await p.locator('#lcb_'+id).innerText())+' '+(await p.locator('#lcn_'+id).innerText());
  ok(/North/.test(await tag('ma'))&&!/[a-z]/i.test(await tag('mb')),name+': picked tags show on the pin button, or under the name on a phone');
  ok(await fits(),name+': pin and ++ buttons fit, 44px tall');await shot('1-location-hidden');
  /* the pin and ++ sit on the item's top line, left of + Another */
  for(const w of touch?[360,412]:[768,1280]){await p.setViewportSize({width:w,height:860});ok(await p.evaluate(()=>[...document.querySelectorAll('.card.item')].every(c=>{const R=s=>c.querySelector(s).getBoundingClientRect(),h=R('.ihead'),a=R('.lcbtn'),x=R('.xtbtn'),d=R('[data-a="dupitem"]');return h.right<=a.left+1&&a.right<x.left&&x.right<d.left&&Math.abs(a.top-d.top)<4&&a.top<h.bottom&&h.top<a.bottom})),name+': pin and ++ are beside the name, left of + Another, at '+w)}
  await p.setViewportSize(vp);
  await p.click('#lcb_mb');ok(await vis('#lc_mb')&&!await vis('#lc_ma'),name+': the pin opens only that item');
  await p.locator('#lc_mb [data-v="South"]').click();await p.waitForTimeout(200);ok(await vis('#lc_mb')&&await p.locator('#lcb_mb.has').count()===1,name+': picking a tag keeps them open and marks the pin');
  await p.locator('#it_mb').evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-150));await shot('2-location-open');
  await p.click('#lcb_mb');ok(!await vis('#lc_mb')&&/South/.test(await tag('mb'))&&await T(`(async()=>(await DB.get('inspections','demo-insp-2')).sections[0].items[1].loc.join())()`)==='South',name+': hiding them keeps the picked tag');
  /* the pin stays right beside ++ on every screen and text size, also with long tags and ++ open */
  {const far=[];await T(`(()=>{S.insp.sections[0].items[2].loc=['North','South','East','West','1st Floor','Basement']})()`);
   for(const w of [320,412,768,1280])for(const z of [100,150])for(const op of [0,1]){await p.setViewportSize({width:w,height:860});await T(`(async()=>{localSet('uizoom','${z}');applyZoom();OPEN.clear();if(${op})for(const it of S.insp.sections[0].items)OPEN.add('xt_'+it.id);await render()})()`);
    if(!await p.evaluate(w=>document.documentElement.scrollWidth<=w+1&&[...document.querySelectorAll('.lcbtn')].every(x=>{const a=x.getBoundingClientRect(),q=x.nextElementSibling,b=q.getBoundingClientRect(),c=x.closest('.card').getBoundingClientRect();return q.matches('.xtbtn')&&Math.abs(a.top+a.bottom-b.top-b.bottom)<4&&b.left>=a.right&&b.left-a.right<14&&b.right<=c.right&&b.right<=w}),w))far.push([w,z,op].join('/'))}
   ok(!far.length,name+': the pin is right beside ++ at every size '+far.join(' '));
   await p.setViewportSize(vp);await T(`(async()=>{localSet('uizoom','100');applyZoom();S.insp.sections[0].items[2].loc=[];OPEN.clear();await render()})()`)}
  /* minimize by hand */
  await p.click('#it_ma .ihead');ok(await shut()===1&&!await vis('#it_ma .xtbtn')&&/Brick, Vinyl.*1 comment.*2 photos.*North/.test((await p.locator('#it_ma .isum').innerText()).replace(/\s+/g,' ')),name+': tapping a name minimizes it to one line');
  await p.click('#it_ma .isum');ok(await shut()===0&&await vis('#it_ma .xtbtn'),name+': tapping the line opens it');
  await p.click('[data-a="ifoldall"]');ok(await shut()===6&&/Open all/.test(await p.locator('[data-a="ifoldall"]').innerText()),name+': Minimize all');await p.evaluate(()=>scrollTo(0,0));await shot('3-items-minimized');
  await p.click('#it_mb .ihead');await shot('4-one-item-open');
  await p.click('[data-a="ifoldall"]');ok(await shut()===6,name+': with one open, the button minimizes the rest');await p.click('[data-a="ifoldall"]');ok(await shut()===0,name+': Open all');
  /* started by the template */
  await tplSet(`t.sections[0].fold=1;t.sections[0].locShow=1;t.sections[0].items[2].fold=0`);
  ok(await shut()===5&&!await p.locator('#it_mc.fold').count()&&await vis('#lc_mc'),name+': the template starts the section minimized, one item open, tags showing, in an inspection already started');
  await p.fill('[data-csearch]','trim');ok(await vis('#it_mb .chip')&&!await vis('#it_ma'),name+': section search finds comments in minimized items');await p.fill('[data-csearch]','');ok(await shut()===5&&!await vis('#it_mb .chip'),name+': clearing the search minimizes them again');
  await p.click('#it_mb .ihead');await T(`rerender()`);await p.waitForTimeout(200);ok(await shut()===4,name+': what you open stays open while you work');
  await p.click('#it_mc .xtbtn');await p.click('#it_mc [data-a="nextun"]');await p.waitForTimeout(700);ok(!await p.locator('#it_md.fold').count()&&await vis('#it_md .xtbtn'),name+': Next item not done opens the minimized item it goes to');
  await p.fill('#newitem','Mailbox');await p.locator('[data-a="additem"]').click();await p.waitForTimeout(400);ok(await p.locator('.item:not(.fold) .ihead',{hasText:'Mailbox'}).count()===1,name+': an item you add starts open');
  await T(`(async()=>{S.sec=1;await render()})()`);ok(await shut()===0&&!await vis('#lc_mg'),name+': the other section keeps its own setting');
  /* Edit template */
  await T(`(async()=>{const t=await DB.get('templates','mztpl');for(const s of t.sections){delete s.fold;delete s.locShow;for(const x of s.items)delete x.fold}S.tpl=t;S.openCmt='0:1';return go('tpl')})()`);await p.waitForSelector('.foldbox');
  const B=(si,a,v)=>p.locator(`.foldbox [data-a="${a}"][data-si="${si}"][data-v="${v}"]`),A=(a,v)=>p.locator(`[data-a="${a}"]:not([data-si])[data-v="${v}"]`),st=s=>T(`JSON.stringify(${s})`);
  await B(0,'tfold',1).click();await p.waitForTimeout(200);ok(await st('S.tpl.sections.map(s=>s.fold||0)')==='[1,0]'&&await p.locator('[data-a="tfold"]:not([data-si]).on').count()===0,name+': one section set to start minimized');
  await p.locator('[data-a="tifold"][data-v="0"]').click();await p.waitForTimeout(200);ok(await st('S.tpl.sections[0].items[1].fold')==='0'&&await p.locator('[data-a="tifold"][data-v="0"].on').count()===1,name+': one item set to start open');
  await p.locator('.foldbox').first().evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-160));await shot('5-template-section');
  await p.locator('[data-a="tifold"]').first().evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-300));await shot('6-template-item');
  await A('tlocshow',1).click();await p.waitForTimeout(200);await A('tfold',1).click();await p.waitForTimeout(200);ok(await st('S.tpl.sections.map(s=>[s.fold,s.locShow])')==='[[1,1],[1,1]]'&&await st('S.tpl.sections[0].items[1].fold===undefined')==='true',name+': the every-section buttons set all of them');
  await A('tfold',1).evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-300));await shot('7-template-all-sections');ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+': Edit template fits');
  await p.locator('[data-a="tplsave"]').first().click();await p.waitForTimeout(600);ok(await T(`(async()=>(await DB.get('templates','mztpl')).sections.every(s=>s.fold&&s.locShow))()`),name+': saved with the template');
  if(touch){await p.setViewportSize({width:360,height:740});await T(`(async()=>{S.sec=0;S.view='sec';await render()})()`);await p.click('[data-a="ifoldall"]');await p.waitForTimeout(200);ok(await fits(),name+': fits a small phone')}
  await ctx.close()}
await b.close();srv.close();console.log(bad.length?'\nFAILED:\n'+bad.join('\n'):'\nall good');process.exit(bad.length?1:0);
