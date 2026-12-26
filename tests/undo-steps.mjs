// Undo and redo (HIST) in the inspection and Proofread & edit: comments, typing, photos, sections, the ★, other devices.
// Run: node build-beta.mjs && node tests/undo-steps.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=+process.env.PORT||8869,SHOTS=process.env.SHOTS||'',bad=[];
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)bad.push(t)};
const b=await chromium.launch();
for(const [name,vp,touch] of [['phone',{width:412,height:860},true],['pc',{width:1280,height:860},false]]){if(process.env.SIZE&&process.env.SIZE!==name)continue;/* SIZE=phone or pc runs one size, so both can run side by side (with different PORTs) */
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:SHOTS?2:1,...(touch?{hasTouch:true,isMobile:true}:{})});
  await ctx.addInitScript(h=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1')},PIN);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>r.abort());
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>bad.push(name+' page error: '+e.message));
  await p.goto(`http://localhost:${PORT}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});
  const T=s=>p.evaluate(s=>window.__T(s),s),shot=async n=>{if(SHOTS){await p.waitForTimeout(400);await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.screenshot({path:`${SHOTS}/${n}-${name}.png`})}};
  for(let k=0;k<120;k++){if(await T(`(async()=>!!document.querySelector('#calbody')&&!!(await DB.get('inspections','demo-insp-2')))()`))break;/* #calbody: the app has drawn its opening screen, and won't draw it over the test's */await p.waitForTimeout(250)}
  await T(`(async()=>{const cv=document.createElement('canvas');cv.width=300;cv.height=200;const g=cv.getContext('2d');g.fillStyle='#8a5a3a';g.fillRect(0,0,300,200);g.fillStyle='#eee';g.fillRect(20,20,60,60);
      const put=async id=>DB.put('photos',{id,blob:await new Promise(r=>cv.toBlob(r,'image/jpeg',.8)),inspectionId:'demo-insp-2'});await put('up1');await put('up2');
    S.insp=null;const i=await DB.get('inspections','demo-insp-2'),s=i.sections[0],I=(id,name,x)=>({id,name,rating:'',photos:[],picked:[],notes:'',comments:[{t:'Gutters are loose'},{t:'Downspout is missing'}],...x});
    s.items.unshift(I('ua','Gutters',{photos:['up1','up2']}),I('ub','Flashing'));i.sections[1].items.unshift(I('uc','Porch'));await DB.put('inspections',i);
    S.insp=i;S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.sec=0;S.view='sec';OPEN.clear();await render()})()`);
  const undo=p.locator('.top [data-a="hundo"]'),redo=p.locator('.top [data-a="hredo"]'),idle=async()=>{await p.waitForTimeout(150);await p.waitForFunction(()=>!window.__T('HIST.busy||S.savePending'));await p.waitForTimeout(250)};
  const U=async()=>{await undo.click();await idle()},R=async()=>{await redo.click();await idle()},toastT=()=>p.evaluate(()=>[...document.querySelectorAll('.toast:not(.undobar)')].map(x=>x.textContent).join());
  const strip=`(x=>{x=JSON.parse(JSON.stringify(x));for(const k of ['updatedAt','_u','_base','_by','library','libRef'])delete x[k];return JSON.stringify(x)})`;
  const saved=()=>T(`(async()=>${strip}(await DB.get('inspections','demo-insp-2')))()`),it=async(id,f)=>JSON.parse(await T(`(async()=>JSON.stringify((await DB.get('inspections','demo-insp-2')).sections.flatMap(s=>s.items).find(x=>x.id==='${id}')${f}))()`)||'null');
  const act=async js=>{await T(`(async()=>{${js};await saveInsp();await rerender()})()`)};
  ok(await undo.isVisible()&&await undo.isDisabled()&&!(await redo.isVisible()),name+': Undo is gray and Redo is hidden before anything changes');
  const start=await saved();
  await p.locator('#it_ua details.cmts > summary').first().click();await p.waitForTimeout(250);
  await p.locator('#it_ua [data-a="cmt"]').first().click();await idle();
  ok((await it('ua','.picked')).length===1&&await undo.isEnabled(),name+': checking a comment turns Undo on');
  ok(/Gutters: comment added/.test(await undo.getAttribute('aria-label')),name+': the button says what it will undo');
  await p.locator('#it_ua .xtbtn').click();await p.waitForTimeout(250);await p.locator('#nt_ua').pressSequentially('Loose at the north side',{delay:15});await p.waitForTimeout(700);await p.locator('#nt_ua').pressSequentially(' corner',{delay:15});await idle();
  ok(await T('HIST.past.length')===2,name+': typing in one box is one step');
  ok(await p.evaluate(()=>{scrollTo(0,400);const r=document.querySelector('.top [data-a="hundo"]').getBoundingClientRect(),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return !!e&&!!e.closest('[data-a="hundo"]')}),name+': Undo stays in reach when the page is scrolled');
  await shot('1-undo-ready');
  /* typing followed right away by a tap: two steps */
  await p.locator('#nt_ua').pressSequentially('!');await p.locator('#it_ua [data-a="cmt"]').nth(1).click();await idle();
  ok((await it('ua','.picked')).length===2&&(await it('ua','.notes')).endsWith('corner!'),name+': a note and a comment are both saved');
  await U();ok((await it('ua','.picked')).length===1&&(await it('ua','.notes')).endsWith('corner!'),name+': Undo takes back only the comment, not the note typed before it');
  ok(/Undone: Gutters: comment added/.test(await toastT()),name+': a message says what was undone');
  ok(await redo.isVisible(),name+': Redo shows after an undo');if(SHOTS)await p.screenshot({path:`${SHOTS}/2-undone-${name}.png`});
  await R();ok((await it('ua','.picked')).length===2&&!(await redo.isVisible()),name+': Redo puts it back');
  while(await undo.isEnabled())await U();
  ok(await saved()===start,name+': undoing everything gives exactly the inspection from the start');
  while(await redo.isVisible())await R();ok((await it('ua','.picked')).length===2&&(await it('ua','.notes'))==='Loose at the north side corner!',name+': redoing everything brings it all back');
  while(await undo.isEnabled())await U();
  /* deleted photo comes back */
  await T(`window.__ask=ask;ask=async()=>true;delPinCheck=async()=>true;0`);
  await p.locator('#it_ua [data-a="delphoto"]').first().evaluate(x=>{x.click();x.click()});await idle();
  ok(!(await T(`(async()=>!!(await DB.get('photos','up1')))()`)),name+': photo is deleted');
  await U();ok(await T(`(async()=>!!(await DB.get('photos','up1')))()`)&&(await it('ua','.photos')).join()==='up1,up2',name+': Undo brings the photo back in its place');
  /* added photo goes away and comes back */
  const img=Buffer.from(await p.evaluate(()=>{const c=document.createElement('canvas');c.width=c.height=60;return c.toDataURL('image/jpeg').split(',')[1]}),'base64');
  await p.setInputFiles('#gal_ua',{name:'a.jpg',mimeType:'image/jpeg',buffer:img});await p.waitForFunction(()=>document.querySelectorAll('#it_ua .photos .ph').length===3);await idle();const np=(await it('ua','.photos'))[2];
  await U();ok((await it('ua','.photos')).length===2&&!(await T(`(async()=>!!(await DB.get('photos','${np}')))()`)),name+': undoing an added photo removes it');
  await R();ok((await it('ua','.photos')).length===3&&await T(`(async()=>!!(await DB.get('photos','${np}')))()`),name+': Redo brings it back');await U();
  /* sections: remove a whole section, then undo from the inspection screen */
  const full=await saved();await T(`(async()=>{S.view='insp';await render()})()`);
  await p.locator('[data-a="secdel"][data-ix="1"]').click();await idle();const bar=p.locator('.undobar button');ok(await bar.isVisible(),name+': the Undo message still shows after a delete');
  await bar.click();await idle();ok(await saved()===full,name+': the Undo message puts the section back');ok(await redo.isVisible(),name+': and it can be redone with the button');
  await R();await U();ok(await saved()===full,name+': section removed and put back with the buttons');
  await p.locator('[data-a="seccopy"][data-ix="1"]').click();await idle();await U();ok(await saved()===full,name+': undoing a copied room gives the old names back');
  await p.evaluate(()=>scrollTo(0,0));await shot('3-inspection-screen');
  /* jumps to the section that changed */
  await T(`(async()=>{S.sec=1;S.view='sec';await render()})()`);await act(`findItem('uc').rating='D'`);await T(`(async()=>{S.sec=0;await render()})()`);await U();
  ok(await T('S.sec')===1&&await p.evaluate(()=>{const r=document.querySelector('#it_uc').getBoundingClientRect();return r.top>=0&&r.top<innerHeight}),name+': Undo goes to the section and item that changed');
  /* work from another device */
  await act(`findItem('uc').rating='D'`);await T(`(async()=>{const x=JSON.parse(JSON.stringify(S.insp));x.sections[0].items[1].notes='From the PC';await DB.put('inspections',x);S.insp=x;await render()})()`);
  await U();ok(await it('ub','.notes')==='From the PC'&&!(await it('uc','.rating')),name+': Undo leaves work from the other device alone');
  await act(`findItem('uc').notes='mine'`);await T(`(async()=>{const x=JSON.parse(JSON.stringify(S.insp));x.sections[1].items[0].notes='PC changed the same item';await DB.put('inspections',x);S.insp=x;await render()})()`);
  await U();ok(await it('uc','.notes')==='PC changed the same item'&&/another device/.test(await toastT()),name+': and says so when the same item was changed there');
  /* agreement is never undone */
  await act(`findItem('uc').rating='M'`);await T(`(async()=>{S.insp.agreement={name:'Pat',signedAt:5};await saveInsp()})()`);await U();
  ok(await T(`(async()=>(await DB.get('inspections','demo-insp-2')).agreement.signedAt)()`)===5,name+': a signed agreement stays signed');
  /* Proofread & edit */
  await T(`(async()=>{HIST.past=[];HIST.next=[];S.view='proof';await render();await S.pfP})()`);ok(await undo.isVisible()&&await undo.isDisabled(),name+': Proofread & edit has Undo too');
  const dim=()=>T(`(async()=>{const b=await createImageBitmap((await DB.get('photos','up1')).blob);return b.width+'x'+b.height})()`);
  await p.locator('#pfsheet img[data-k="up1"]').first().click();await p.click('.pfdlg [data-rot="90"]');await p.waitForTimeout(500);ok(await dim()==='200x300','photo turned');await p.click('.pfdlg .btn.primary[data-x]');await idle();await T('S.pfP.then(()=>0)');
  await p.locator('#pfsheet img[data-k="up1"]').first().click();await p.click('.pfdlg [data-sz="6"]');await idle();await T('S.pfP.then(()=>0)');await shot('4-proofread');
  ok(await T('HIST.past.length')===2,name+': turning and sizing a photo are two steps');
  await U();ok(await T('!((S.insp.phsz||{}).up1)')&&await dim()==='200x300',name+': size undone, still turned');
  await U();ok(await dim()==='300x200',name+': turn undone');await R();ok(await dim()==='200x300',name+': turn redone');await U();
  /* Star: template too */
  await T(`(async()=>{S.sec=0;S.view='sec';OPEN.clear();HIST.past=[];const t=(await DB.all('templates')).find(x=>x.name===S.insp.templateName);window.__tn=t&&t.id;if(t){t.locked=false;const s=t.sections.find(x=>x.name===baseName(S.insp.sections[0]));s.items.push({id:'tua',name:'Gutters',comments:[{t:'Gutters are loose'},{t:'Downspout is missing'}]});await DB.put('templates',t)}await render();await starDef(findItem('ua'),0)})()`);
  const tdef=()=>T(`(async()=>{const t=await DB.get('templates',window.__tn);return t.sections.flatMap(s=>s.items).find(x=>x.id==='tua').comments.some(c=>c.def)})()`);
  ok(await tdef(),name+': ★ saved in the template');await idle();await U();ok(!(await tdef())&&!(await it('ua','.comments')).some(c=>c.def),name+': Undo takes the ★ off in the template too');await R();ok(await tdef(),name+': Redo puts the ★ back');await U();
  await act(`findItem('ub').rating='D'`);
  if(!touch){await p.evaluate(()=>document.activeElement.blur());await act(`findItem('ua').rating='D'`);await p.keyboard.press('Control+z');await idle();ok(!(await it('ua','.rating')),name+': Ctrl+Z');await p.keyboard.press('Control+y');await idle();ok(await it('ua','.rating')==='D',name+': Ctrl+Y')}
  await U();ok(await redo.isVisible()&&await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&(innerWidth>640||document.querySelector('.top').offsetHeight<=46)),name+': the bar fits on one line with both buttons');
  if(touch){await p.setViewportSize({width:360,height:740});await p.waitForTimeout(200);ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('.top').offsetHeight<=46),name+': and on a small phone')}
  await T(`(async()=>{S.view='sched';S.stack=[];await render()})()`);ok(await undo.count()===1,name+': other screens have the button too (undo-everywhere.mjs)');
  await ctx.close()}
await b.close();srv.close();console.log(bad.length?'\nFAILED:\n'+bad.join('\n'):'\nall good');process.exit(bad.length?1:0);
