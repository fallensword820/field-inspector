// Undo and redo on every other screen (LHIST, DHIST, UR): bookings, deletes, clients, quotes, expenses, settings, app settings, templates.
// Run: node build-beta.mjs && node tests/undo-everywhere.mjs   (SHOTS=<folder> also saves screenshots, SIZE=phone runs one size)
import {start,SIZES} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all(Object.keys(SIZES).filter(s=>!process.env.SIZE||process.env.SIZE===s).map(async size=>{
  const p=await open(size),T=p.T,t=(c,m,i)=>ok(c,size+': '+m,i),U=p.locator('.top [data-a="hundo"]'),R=p.locator('.top [data-a="hredo"]');
  const idle=async()=>{await p.waitForTimeout(700);await p.waitForFunction(()=>!window.__T('LHIST.busy||DHIST.busy||HIST.busy'));await p.waitForTimeout(150)};
  const J=async s=>JSON.parse(await T(`(async()=>JSON.stringify(${s})??'null')()`)),rec=(s,id)=>J(`await DB.get('${s}','${id}')||null`);
  const bar=async()=>{if(size==='phone'&&!(await p.locator('.top.open').count()))await p.locator('.top .hdtog').click()};
  const undo=async()=>{await U.click();await idle()},redo=async()=>{await R.click();await idle()},last=()=>U.getAttribute('aria-label');
  const go=async(v,js='')=>{await T(`(async()=>{${js};S.stack=[{view:'sched',sec:0}];S.view='${v}';S.hdOpen='';await render()})()`);await idle()};
  const tap=async s=>{await p.locator(s).first().click();await idle()},msg=()=>p.evaluate(()=>[...document.querySelectorAll('.toast:not(.undobar)')].map(x=>x.textContent).join());
  await T(`window.__ask=ask;ask=async()=>true;delPinCheck=async()=>true;0`);
  await p.locator('.top h1').first().click();await p.waitForTimeout(100);
  /* every screen has the buttons */
  for(const v of ['home','sched','crm','quotes','books','expenses','menu','templates','repset','bin']){await go(v);if(!(await U.count()))t(false,'buttons on '+v)}
  await go('sched');if(size==='phone')t(!(await U.isVisible()),'nothing to undo: the closed bar has no Undo');await bar();t(await U.isVisible()&&await U.isDisabled()&&!(await R.isVisible()),'the open bar shows a gray Undo');
  /* a booking: moved on its screen, saved, undone from the Schedule */
  await T(`(async()=>{await putO('clients',{id:'cl-u1',name:'Una Client',phone:'5551234'});await putO('jobs',{...newJob(dDay(2)),id:'ju1',insp:'demo-ins-1',start:'05:00',dur:60,address:'7 Undo St',client:{name:'Una Client'},clientId:'cl-u1',createdAt:1})})()`);
  await T('LHIST.clear()');
  const job=async()=>{await T(`(async()=>{S.stack=[];S.view='sched';S.hdOpen='';S.job=JSON.parse(JSON.stringify(await DB.get('jobs','ju1')));S.jobNew=false;S.jobDirty=false;return go('job')})()`);await idle()};
  await job();const notes=p.locator('[data-j="notes"]').first();await notes.evaluate(e=>{for(let d=e.closest('details');d;d=d.parentElement.closest('details'))d.open=true});
  const setNote=v=>T(`(()=>{const e=document.querySelector('[data-j="notes"]');e.focus();e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))})()`);
  await setNote('Gate code 12');await idle();t(/Notes/.test(await last())&&await U.isVisible(),'booking: typing turns Undo on',await last());
  await T(`(()=>{document.querySelector('[data-a="o-svc"]').click()})()`);await idle();const nS=await J('S.job.services.length');
  await undo();t(await J('S.job.services.length')!==nS&&await J('S.job.notes')==='Gate code 12','booking: Undo takes back only the service',await msg());
  t(/Tap Save/.test(await msg()),'booking: it says to tap Save',await msg());await redo();t(await J('S.job.services.length')===nS,'booking: Redo puts it back');
  await undo();await undo();t(!(await J('S.job.notes'))&&!(await J('S.jobDirty')),'booking: all undone, nothing left to save',JSON.stringify([await J('S.job.notes'),await J('S.jobDirty')]));
  await redo();await T(`(async()=>{await saveJob();back()})()`);await idle();await p.waitForTimeout(400);
  t((await rec('jobs','ju1')).notes==='Gate code 12'&&await J('S.view')==='sched','booking saved');t(/7 Undo St.*Notes/.test(await last()),'Schedule: Undo names the booking and the change',await last());
  /* something the calendar sync writes meanwhile stays, and is not a step */
  await T(`(async()=>{const j=await DB.get('jobs','ju1');j.ev={cal:'c',id:'e'};j.miles=9;await DB.put('jobs',j,false,true)})()`);
  await undo();{const j=await rec('jobs','ju1');t(!j.notes&&j.miles===9&&j.ev.id==='e','Schedule: Undo puts the booking back and keeps what sync added',JSON.stringify([j.notes,j.miles,j.ev]))}
  await redo();t((await rec('jobs','ju1')).notes==='Gate code 12','Schedule: Redo');
  /* cancel on the booking screen is saved at once, so is its undo */
  await job();await T(`document.querySelector('[data-a="o-jcancel"]').click()`);await idle();t((await rec('jobs','ju1')).status==='cancelled','booking cancelled');await undo();t((await rec('jobs','ju1')).status!=='cancelled','Undo brings the cancelled booking back');
  /* delete, undo, redo, undo */
  await T(`document.querySelector('[data-a="o-jdel"]').click()`);await idle();await p.waitForTimeout(500);t(!(await rec('jobs','ju1')),'booking deleted');t(/7 Undo St.*deleted/.test(await last()),'Undo names the deleted booking',await last());
  await undo();{const j=await rec('jobs','ju1');t(j&&j.address==='7 Undo St'&&j.notes==='Gate code 12','Undo brings a deleted booking back')}
  t(!(await T(`(async()=>{const t=((await DB.get('settings','_otomb'))||{}).map||{},j=await DB.get('jobs','ju1');return (t['jobs/ju1']||0)>=j._u})()`)),'the booking stays back after a sync');
  await redo();t(!(await rec('jobs','ju1')),'Redo deletes it again');await undo();t(!!(await rec('jobs','ju1')),'and Undo brings it back again');
  /* a new booking */
  await T('LHIST.clear()');await T(`(async()=>{LHIST.act();S.view='sched';S.stack=[];S.job={...newJob(dDay(3)),id:'ju2',start:'04:00',dur:30,insp:'demo-ins-1',address:'8 New Rd',client:{name:'Nora New',phone:'5550001'}};S.jobNew=true;await go('job');await saveJob();back()})()`);await idle();await p.waitForTimeout(400);
  t(!!(await rec('jobs','ju2'))&&/added/.test(await last()),'new booking is one step',await last());await undo();t(!(await rec('jobs','ju2'))&&!(await J(`(await DB.all('clients')).some(c=>c.name==='Nora New')`)),'Undo takes the new booking and its new client card away',await msg());
  await redo();t(!!(await rec('jobs','ju2'))&&await J(`(await DB.all('clients')).some(c=>c.name==='Nora New')`),'Redo books it again');
  await T(`(async()=>{const j=await DB.get('jobs','ju2');j.esign={token:'tk'};await DB.put('jobs',j,false,true)})()`);await undo();t(!!(await rec('jobs','ju2'))&&/agreement was already/.test(await msg()),'a booking whose agreement was emailed is not taken away',await msg());
  /* the client card */
  await go('sched','LHIST.clear()');await T(`(async()=>{S.contact={k:'clients',r:{...(await DB.get('clients','cl-u1'))}};return go('contact')})()`);await idle();
  await p.locator('[data-ct="phone"]').fill('5559999');await idle();await undo();t(await p.locator('[data-ct="phone"]').inputValue()==='5551234','client card: Undo on the screen');await redo();
  await T(`document.querySelector('[data-a="o-csave"]').click()`);await idle();await p.waitForTimeout(400);t((await rec('clients','cl-u1')).phone==='5559999','client saved');await undo();t((await rec('clients','cl-u1')).phone==='5551234','Undo after saving a client',await msg());
  t((await rec('jobs','ju1')).client.phone!=='5559999','and on the bookings it had been copied to');
  /* a quote saves by itself */
  await T(`(async()=>{LHIST.clear();S.job=await newQuote();S.job.id='qu1';S.job.client.name='Quinn';await qSave(S.job);LHIST.clear();S.jobNew=false;S.stack=[{view:'quotes',sec:0}];S.view='quote';await render()})()`);await idle();
  await p.locator('[data-j="address"]').first().fill('9 Quote Ln');await idle();t((await rec('quotes','qu1')).address==='9 Quote Ln','quote saved by itself');await undo();t(!(await rec('quotes','qu1')).address,'quote: Undo is saved too',JSON.stringify((await rec('quotes','qu1')).address));await redo();t((await rec('quotes','qu1')).address==='9 Quote Ln','quote: Redo');
  /* prices and other office settings */
  await go('pricing','LHIST.clear()');const n0=await J('OFF.services.length'),old0=await J('OFF.services[0]');
  await T(`document.querySelector('[data-a="o-sadd"]').click()`);await idle();t(await J('OFF.services.length')===n0+1,'service added');
  await T(`(()=>{const e=document.querySelector('[data-off="services.0.price"]');for(const v of ['5','55','555']){e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}})()`);await idle();
  t(await J('OFF.services[0].price')===555&&await J('LHIST.past.length')===2,'typing a price is one step',String(await J('LHIST.past.length')));
  await undo();t(await J('OFF.services[0].price')===old0.price&&await J('OFF.services.length')===n0+1&&(await rec('settings','office')).services[0].price===old0.price,'Undo puts the price back');await undo();t(await J('OFF.services.length')===n0,'and then the added service');
  await redo();await redo();t(await J('OFF.services[0].price')===555&&await J('OFF.services.length')===n0+1,'Redo both');await undo();await undo();
  /* report settings and comment labels */
  await go('repset','LHIST.clear()');const c0=await J('REP.company');await T(`(()=>{REP.company='Undo Homes';saveRepSoon()})()`);await idle();await undo();t(await J('REP.company')===c0&&(await rec('settings','report')).company===c0,'report settings');
  /* device setting */
  await go('sched','LHIST.clear()');const th=await J("localGet('uitheme')");await T(`(()=>{LHIST.act();localSet('uitheme','green')})()`);await idle();t(/App colors/.test(await last()),'app color is a step',await last());await undo();t(await J("localGet('uitheme')")===th,'app color put back');
  /* expense delete */
  await T(`(async()=>{await putO('expenses',{id:'xu1',date:today(),cat:'supplies',amt:12,vendor:'Hardware'});LHIST.clear();LHIST.act();await delO('expenses','xu1')})()`);await go('expenses');await undo();t((await rec('expenses','xu1')||{}).amt===12,'deleted expense comes back');
  /* template saved, then undone from the list */
  await T(`(async()=>{const t=(await DB.all('templates'))[0];await DB.put('templates',{...JSON.parse(JSON.stringify(t)),id:'tu1',name:'Undo template',locked:false});LHIST.clear();LHIST.act();const x=await DB.get('templates','tu1');x.sections[0].name='Renamed';await DB.put('templates',x);
    /* a comment used since then only counts */const y=await DB.get('templates','tu1');for(const it of y.sections.flatMap(s=>s.items))for(const c of it.comments||[])if(typeof c==='object')c.uses=(c.uses||0)+1;await DB.put('templates',y,false,true)})()`);
  await go('templates');const nm=await J(`(await DB.all('templates')).find(t=>t.id!=='tu1').sections[0].name`);await undo();t((await rec('templates','tu1')).sections[0].name===nm,'template save undone from the list',await msg());
  /* an inspection deleted from Home comes back with its photos */
  await T(`(async()=>{LHIST.clear();const i=JSON.parse(JSON.stringify(await DB.get('inspections','demo-insp-2')));i.id='iu1';i.sections[0].items[0].photos=['pu1'];await DB.put('photos',{id:'pu1',blob:new Blob(['x']),inspectionId:'iu1'});await DB.put('inspections',i);LHIST.clear();LHIST.act();await inspPhotosGone(i);await DB.del('inspections','iu1')})()`);await go('home');
  await undo();t(!!(await rec('inspections','iu1'))&&await J(`!!(await DB.get('photos','pu1'))`),'deleted inspection comes back with its photos',await msg());
  /* the 8-second Undo is the same step */
  await go('sched','LHIST.clear()');await T(`(async()=>{LHIST.act();await delO('expenses','xu1')})()`);await p.waitForTimeout(500);await p.locator('.undobar button').click();await idle();t(!!(await rec('expenses','xu1'))&&await R.isVisible(),'the Undo message also turns Redo on');
  /* the new inspection form */
  await go('new');await p.locator('[data-info="address"]').first().fill('10 Form Ct');await idle();await undo();t(await p.locator('[data-info="address"]').first().inputValue()==='','new inspection form');
  /* an option added during an inspection also went into the template: one Undo takes both back */
  await T(`(async()=>{LHIST.clear();S.insp=await DB.get('inspections','demo-insp-2');const tn=S.insp.templateName,tp=(await DB.all('templates')).find(x=>x.name===tn);window.__tp=tp&&!tp.locked?tp.id:'';S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.view='sec';S.sec=S.insp.sections.findIndex(x=>{const b=tp.sections.find(y=>y.name===baseName(x));return b&&x.items.some(i=>b.items.some(k=>k.name===itemBase(i)))});await render()})()`);await idle();
  const loc=()=>J(`(await DB.get('templates',window.__tp)).sections.flatMap(x=>x.items).filter(i=>(i.locs||[]).includes('Undo spot')).length`);
  await T(`(async()=>{LHIST.act();const x=S.insp.sections[S.sec],b=(await DB.get('templates',window.__tp)).sections.find(y=>y.name===baseName(x)),it=x.items.find(i=>b.items.some(k=>k.name===itemBase(i)));await locApply(it,l=>[...l,'Undo spot']);await saveInsp();await rerender()})()`);await idle();
  t(await loc()>0,'location tag went into the template');await undo();t(await loc()===0,'Undo in the inspection takes it out of the template too',await msg());await redo();t(await loc()>0,'and Redo puts it back in both');
  /* keyboard */
  if(size==='pc'){await go('sched');await T('LHIST.clear()');await T(`(async()=>{LHIST.act();await putO('clients',{...(await DB.get('clients','cl-u1')),email:'u@x.co'})})()`);await idle();await p.keyboard.press('Control+z');await idle();t(!(await rec('clients','cl-u1')).email,'Ctrl+Z');await p.keyboard.press('Control+y');await idle();t((await rec('clients','cl-u1')).email==='u@x.co','Ctrl+Y')}
  /* someone else uses the device: the steps are gone */
  await go('sched');await T(`localSet('myinsp','someone')`);t(await U.isDisabled(),'another person starts with nothing to undo');
}));
await done();
