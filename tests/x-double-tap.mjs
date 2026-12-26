// The × on photos needs a double tap: one tap only turns it red, a quick or slow second tap removes the photo, with Undo.
// Run: node build-beta.mjs && node tests/x-double-tap.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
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
  await p.context().close()}));
await done();
