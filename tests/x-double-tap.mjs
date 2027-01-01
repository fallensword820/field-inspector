// Every × that removes something needs a double tap: one tap only turns it red, a quick or slow second tap removes it.
// Run: node build-beta.mjs && node tests/x-double-tap.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
import fs from 'node:fs';
const {open,ok,done}=await start();
/* no × delete button in the code without data-x2 */
const miss=[];let count=0;for(const f of fs.readdirSync('src/app').filter(f=>f.endsWith('.js'))){const t=fs.readFileSync('src/app/'+f,'utf8');
  for(const m of t.matchAll(/(?:&times;|&#10005;|&#215;|×|✕)(?:':''\})?<\/button>/g)){const b=t.slice(t.lastIndexOf('<button',m.index),m.index);count++;if(!b.includes('data-x2'))miss.push(f+' '+b.slice(0,90))}}
ok(count>35&&!miss.length,`all ${count} × buttons in the code ask for a double tap`,miss.join(' | '));
await Promise.all(['phone','tablet','pc'].map(async size=>{
  const p=await open(size),T=p.T,touch=size!=='pc';
  await T(`(async()=>{TAP2.on=true;const cv=document.createElement('canvas');cv.width=1280;cv.height=960;const g=cv.getContext('2d'),ids=[];for(let n=0;n<6;n++){g.fillStyle='hsl('+(n*60+20)+' 35% 60%)';g.fillRect(0,0,1280,960);const id='x2-'+n;await DB.put('photos',{id,blob:await new Promise(r=>cv.toBlob(r,'image/jpeg',.7)),inspectionId:'demo-insp-2'});ids.push(id)}
    const i=S.insp=await DB.get('inspections','demo-insp-2'),s=i.sections[0];s.items[0].photos=ids.slice(0,3);s.photos=ids.slice(3,5);for(const f of ['hpL','hphoto','hpR'])delete s[f];s.hpL='x2-5';await DB.put('inspections',i);
    S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.sec=0;S.view='sec';OPEN.add('xt_'+s.items[0].id);OPEN.add('sp_'+s.id);await render()})()`);
  /* real taps and clicks at the button's place, with the app's guard against accidental double taps on */
  const at=async s=>{const l=p.locator(s).first();await l.evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-300));await p.waitForTimeout(150);const r=await l.boundingBox();return [r.x+r.width/2,r.y+r.height/2]},hit=([x,y])=>touch?p.touchscreen.tap(x,y):p.mouse.click(x,y);
  const ph=()=>T(`JSON.stringify([S.insp.sections[0].items[0].photos.length,S.insp.sections[0].photos.length,S.insp.sections[0].hpL||''])`),red=()=>p.locator('button.arm').count(),box=()=>p.locator('.overlay').count(),X=id=>`[data-a=delphoto][data-pid=${id}]`;
  let c=await at(X('x2-0'));await hit(c);await p.waitForTimeout(400);
  ok(await ph()==='[3,2,"x2-5"]'&&await red()===1&&!await box(),size+': one tap on the × removes nothing and turns it red',await ph());ok(/Tap the × again to remove this photo/.test(await p.locator('.toast').last().innerText()),size+': it says to tap again');await p.shot('x-red',X('x2-0'));
  await p.waitForTimeout(3100);ok(await red()===0,size+': it goes back to normal by itself');c=await at(X('x2-0'));await hit(c);await p.waitForTimeout(400);ok(await ph()==='[3,2,"x2-5"]',size+': a much later tap is a first tap again');
  await p.waitForTimeout(700);await hit(c);await p.waitForTimeout(700);ok(await ph()==='[2,2,"x2-5"]'&&!await box(),size+': a slow second tap removes the photo, with no extra question',await ph());
  ok(await p.locator('.undobar').count()===1,size+': Undo is offered');await p.locator('.undobar button').click();await p.waitForTimeout(700);ok(await ph()==='[3,2,"x2-5"]'&&await T(`(async()=>!!(await DB.get('photos','x2-0')))()`),size+': Undo brings the photo back');
  c=await at(X('x2-1'));await hit(c);await p.waitForTimeout(90);await hit(c);await p.waitForTimeout(700);ok(await ph()==='[2,2,"x2-5"]'&&await T(`!S.insp.sections[0].items[0].photos.includes('x2-1')`),size+': a quick double tap removes only that photo',await ph());
  /* two different photos: a tap on each is not a double tap */
  const a=await at(X('x2-0'));await hit(a);await p.waitForTimeout(500);const b=await at(X('x2-3'));await hit(b);await p.waitForTimeout(400);ok(await ph()==='[2,2,"x2-5"]',size+': one tap on each of two photos removes nothing',await ph());
  await p.waitForTimeout(3100);c=await at(X('x2-3'));await hit(c);await p.waitForTimeout(90);await hit(c);await p.waitForTimeout(700);ok(await ph()==='[2,1,"x2-5"]',size+': the same on Section photos',await ph());
  c=await at('[data-a=hpdel]');await hit(c);await p.waitForTimeout(500);const h1=await ph();await hit(c);await p.waitForTimeout(700);ok(h1==='[2,1,"x2-5"]'&&await ph()==='[2,1,""]',size+': the same on a header photo',h1+await ph());
  /* other buttons on a photo still work with one tap */
  const eb=p.locator('.ph .edit').first();await eb.scrollIntoViewIfNeeded();await eb.evaluate(e=>e.click());await p.locator('.mkstage canvas').waitFor();ok(true,size+': one tap still opens markup');await p.locator('.mk [data-cancel]').click();
  /* the camera's strip of photos just taken (a drawn picture stands in for the camera) */
  await T(`(()=>{const c=document.createElement('canvas');c.width=640;c.height=480;const g=c.getContext('2d');let n=0;setInterval(()=>{g.fillStyle='hsl('+(n++*9%360)+' 50% 50%)';g.fillRect(0,0,640,480)},60);navigator.mediaDevices.getUserMedia=async()=>c.captureStream(15)})()`);
  await p.locator('[data-a=multicam]').first().evaluate(e=>e.click());const sh=p.locator('.mk [data-shoot]');await sh.waitFor();await p.waitForFunction(()=>document.querySelector('.mk video').videoWidth>0);
  const n=()=>p.locator('.mk [data-rm]').count();for(let k=1;k<4;k++){await sh.click();for(let q=0;q<40&&await n()<k;q++)await p.waitForTimeout(50);await p.waitForTimeout(350)}
  const rb=await p.locator('.mk [data-rm="0"]').boundingBox(),m=[rb.x+rb.width/2,rb.y+rb.height/2];await hit(m);await p.waitForTimeout(400);const n1=await n();await hit(m);await p.waitForTimeout(400);ok(n1===3&&await n()===2,size+': the camera strip needs a double tap too',n1+' '+await n());
  await T(`document.querySelectorAll('.mk').forEach(e=>e.remove())`);
  /* older ×: [name, screen, button, what it counts, question afterwards?] */
  const tpl=`S.tpl=JSON.parse(JSON.stringify(await DB.get('templates','tpl-standard')));S.tpl.sections[0].hs={color:'red'};S.openCmt='0:0';S.view='tpl'`,rows=c=>tpl+`;{const it=S.tpl.sections[0].items[0];it.mrows=[{id:'x2r',name:'Test row',opts:['A','B']}];it.comments=[{t:'One'}${c?",{t:'Two',mg:'x2r|A'}":''}]}`,off=g=>`S.view='menu';await render();mgOpen('${g}',null,1)`;
  for(const [n,scr,sel,cnt,q] of [
    ['item',`S.insp=await DB.get('inspections','demo-insp-2');S.sec=0;S.view='sec'`,'[data-a=delitem]','S.insp.sections[0].items.filter(x=>!x.off).length'],
    ['section',`S.insp=await DB.get('inspections','demo-insp-2');S.secEdit=true;S.view='insp'`,'[data-a=secdel]','S.insp.sections.length'],
    ['template item',tpl,'[data-a=tidel]','S.tpl.sections[0].items.length'],['template section',tpl,'[data-a=tsdel]','S.tpl.sections.length'],
    /* Edit template: the double tap is enough (Jacob 2026-12-31); a question only where there is something to choose */
    ['template comment',tpl,'[data-a=tcdel]','S.tpl.sections[0].items[0].comments.length'],
    ['template label',tpl+`;OPEN.add('tlbl')`,'[data-a=tldel]','labelsOf(S.tpl).length'],
    ['template row without comments',rows(0),'[data-a=tmrdel]','mrowsOf(S.tpl.sections[0].items[0]).length'],
    ['template row with comments',rows(1),'[data-a=tmrdel]','mrowsOf(S.tpl.sections[0].items[0]).length',1],
    ['service price',off('booking'),'[data-a=o-sdel]','OFF.services.length'],['tap-to-fill option',`S.insp=await DB.get('inspections','demo-insp-2');S.view='info';S.foptEdit=FIELDS.find(f=>!f.fixed&&f.k!=='inspector'&&optsFor(f.k).length).k`,'[data-a=foptdel]','optsFor(S.foptEdit).length']]){
    await T(`(async()=>{document.querySelectorAll('.overlay').forEach(e=>e.remove());S.stack=[{view:'home',sec:0}];${scr};if(S.view!=='menu')await render();document.querySelectorAll('details').forEach(d=>{if(d.querySelector('${sel}'))d.open=true})})()`);await p.waitForTimeout(400);
    if(!await p.locator(sel).count()){ok(false,size+': '+n+': the × is on the screen');continue}
    const l=p.locator(sel).first();await l.evaluate(e=>e.scrollIntoView({block:'center'}));await p.waitForTimeout(400);const r=await l.boundingBox(),c=[r.x+r.width/2,r.y+r.height/2],was=await T(cnt);
    await hit(c);await p.waitForTimeout(350);const one=await T(cnt)===was&&await red()===1&&!await box();if(n==='section'||n==='service price')await p.shot('older-'+n.replace(' ','-'),sel);
    if(n==='section'||n==='service price')await l.evaluate(e=>e.scrollIntoView({block:'center'}));const r2=await l.boundingBox();if(!await red())await hit([r2.x+r2.width/2,r2.y+r2.height/2]);await hit([r2.x+r2.width/2,r2.y+r2.height/2]);await p.waitForTimeout(600);
    if(q){ok(one&&await box()===1,size+': '+n+': the first tap turns it red, the second one asks');await p.locator('.overlay .btn.danger').click();await p.waitForTimeout(500)}
    ok(one&&await T(cnt)===was-1&&!await box(),size+': '+n+': one tap removes nothing, two taps remove one',[one,was,await T(cnt),await box()].join(' '))}
  await p.context().close()}));
await done();
