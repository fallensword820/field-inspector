// Fast screens (Jacob 2026-12-26): lists kept in memory (DB.view), settings groups, Edit template in two steps, clients of the last 30 days, pressed color.
// Checks that they show the same as before; it does not measure time. Run: node build-beta.mjs && node tests/speed.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
const FREEZE=`(()=>{const F=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)&&!(o instanceof Blob)){Object.freeze(o);Object.values(o).forEach(F)}return o},v=DB.view.bind(DB);DB.view=async s=>{const a=await v(s);a.forEach(F);return a};window.__errs=[];const w=console.warn;console.warn=(...a)=>{__errs.push(a.map(x=>x&&x.message||String(x)).join(' '));w(...a)};return 0})()`;
await Promise.all(['phone','tablet','pc'].map(async size=>{const p=await open(size),t=(c,n,i)=>ok(c,size+': '+n,i),T=p.T;
  await p.waitForTimeout(1200);await T(FREEZE);
  /* 1. no screen changes the shared records: they are frozen here, so a change throws */
  const bad=await T(`(async()=>{const out=[],go=async(n,f)=>{try{await f();await render()}catch(e){out.push(n+': '+e.message)}};
    const J=await DB.all('jobs'),Q=await DB.all('quotes'),C=await DB.all('clients'),R=await DB.all('realtors');
    for(const v of ['sched','home','crm','quotes','qtrack','books','admin','expenses','templates','menu','bin','reports','chlog','route','cmtlib','repset','offset','pricing','devices'])await go(v,()=>{S.view=v});
    for(const m of ['day','3day','week','month'])await go('sched '+m,()=>{S.view='sched';calInit().mode=m});
    for(const g of MG)await go('More '+g.k,()=>{S.mg=g.k;S.view=mgWide()?'menu':'mgrp'});
    for(const j of J.filter(j=>!isOff(j)&&!isWork(j)).slice(0,25))await go('job '+j.id,()=>{S.job=JSON.parse(JSON.stringify(j));S.jobNew=false;S.view='job'});
    for(const [k,L] of [['clients',C],['realtors',R]]){await go('crm '+k,()=>{S.crmTab=k;S.crmAll=true;S.view='crm'});for(const s of ['jobs','year','recent','name'])await go('sort '+s,()=>{S.agSort=s;S.view='crm'});for(const r of L.slice(0,3))await go('contact',()=>{S.contact={k,r:{...r}};S.contactNew=false;S.view='contact'})}
    for(const id of ['demo-insp-1','demo-insp-2']){const i=await DB.get('inspections',id);for(let k=0;k<i.sections.length;k++)await go('section '+k,()=>{S.insp=i;S.sec=k;S.view='sec'})}
    S.crmTab='clients';S.crmAll=false;S.homeQ='a';await go('home search',()=>{S.view='home'});S.homeQ='';if(await isReturnClient(J[0]).catch(e=>out.push(e.message))&&0)0;return out.concat(__errs.filter(x=>/read only|not extensible|Cannot (add|assign|delete)/i.test(x)))})()`);
  t(!bad.length,'no screen changes a shared record',bad.join(' | '));
  /* 2. the kept lists always follow what is saved */
  const fresh=await T(`(async()=>{const out=[],same=async(s,w)=>{const a=await DB.view(s),b=await DB.all(s);if(JSON.stringify(a)!==JSON.stringify(b))out.push(s+' '+w)};
    await same('jobs','start');const j={...(await DB.all('jobs')).find(isJob),id:'spd-1',address:'1 Speed St'};await DB.put('jobs',j);await same('jobs','added');
    const p=DB.put('jobs',{...j,address:'2 Speed St'}),v=DB.view('jobs');await p;await v;await same('jobs','changed while reading');if((await DB.view('jobs')).find(x=>x.id==='spd-1').address!=='2 Speed St')out.push('old address');
    await DB.del('jobs','spd-1',true,false);await same('jobs','deleted');await putO('clients',{id:'spd-c',name:'Speedy Tester',createdAt:Date.now()});await same('clients','added');await DB.del('clients','spd-c',true,false);await same('clients','deleted');
    const L=await DB.view('jobs');L.length=0;if(!(await DB.view('jobs')).length)out.push('list shared');WIN.peers.add('x');if(DB.shared.has((await DB.view('jobs'))[0]))out.push('kept list used with two windows open');WIN.peers.clear();return out})()`);
  t(!fresh.length,'lists are never out of date',fresh.join(' | '));
  /* 3. every settings card still shows in its group */
  const cards=await T(`(async()=>{const full=mgChunks(await menuRaw()),out=[];for(const g of MG){const w=mgChunks(await menuRaw(new Set(g.x.map(x=>x.slice(2)))));for(const x of g.x)if(x[0]==='m'&&!!(full[x.slice(2)]||'').trim()!==!!(w[x.slice(2)]||'').trim())out.push(x)}return out})()`);
  t(!cards.length,'every settings card shows',cards.join());
  t(await T(`(async()=>{await SNAP.take('Speed test');SNAP.seen.clear();const a=await SNAP.brief(),b=await SNAP.list(),f=L=>JSON.stringify(L);const y=a.length>0&&f(a)===f(b.map(r=>({id:r.id,t:r.t,why:r.why,ni:r.inspections.length,nt:r.templates.length})));SNAP.seen.clear();S.mg='data';S.view=mgWide()?'menu':'mgrp';await render();return y&&document.querySelectorAll('[data-a="snaprestore"]').length===b.length&&/Speed test/.test(document.querySelector('[data-bkcard]').textContent)})()`),'restore points are listed the same');
  /* 4. bookkeeping: the remembered bills give the same totals */
  t(await T(`(async()=>{const a=(await DB.all('jobs')).filter(isJob),b=(await DB.view('jobs')).filter(isJob),f=L=>JSON.stringify(L.map(j=>[jobDue(j),billTax(j,'main'),rcptIds(j).map(x=>billTotal(j,x))]));const x=f(a);return x===await BILLM.during(async()=>{f(b);return f(b)})&&BILLM.m===null})()`),'bookkeeping adds up the same');
  /* 5. two copies of one inspection are still found */
  t(await T(`(async()=>{const i=await DB.get('inspections','demo-insp-2');await DB.put('inspections',{...i,id:'spd-i',conflictOf:i.id,conflictAt:Date.now()},true);S.insp=i;S.view='insp';await render();const y=!!document.querySelector('[data-a="cfopen"][data-id="spd-i"]');await DB.del('inspections','spd-i',true,false);await render();return y&&!document.querySelector('[data-a="cfopen"]')})()`),'two versions of an inspection are found, and gone after one is deleted');
  /* 6. Edit template: first sections at once, the rest filled in, same page as a full draw */
  const openTpl=async()=>{await p.show('templates');await p.locator('[data-a="edittpl"][data-id="tpl-master"]').evaluate(e=>e.click())};
  /* styles are compared without spaces: taking a screenshot rewrites them */
  const N=()=>T(`TLITE.left().length`),strip=`(()=>[...document.querySelectorAll('#app .edsec')].map(e=>e.outerHTML.replace(/ class="edsec( shut)? ?"/,' class="edsec$1"')).join('\\n')+(document.querySelector('[data-det="tshare"]')||{}).outerHTML)().replace(/style="[^"]*"/g,x=>x.replace(/([:;]) /g,'$1').replace(/;"$/,'"'))`;
  await T(`TLITE.step=()=>{};0`);await openTpl();await p.locator('.edsec').first().waitFor();const n0=await N(),tot=await T('S.tpl.sections.length');
  t(n0===tot-3&&tot>5,`first 3 of ${tot} sections drawn at once`,String(n0));await p.shot('tpl-first');
  await T('TLITE.all();0');const a=await T(strip);await T('rerender()');const b=await T(strip);t(a===b&&!(await N()),'filled in, it is the same page as a full draw',`${a.length} ${b.length}`);
  await openTpl();await p.waitForFunction(()=>document.querySelector('.edsec.lite'));await p.locator('.edsec:not(.lite) [data-a="ticmt"]').first().evaluate(e=>e.click());await p.waitForTimeout(400);t(!(await N())&&!!(await T('S.openCmt')),'a tap in the page finishes it first and still works');
  await openTpl();await p.waitForFunction(()=>document.querySelector('.edsec.lite'));const sid=await p.locator('.edsec.lite').last().getAttribute('data-sid');await p.locator('.edsec.lite .edsecno').last().evaluate(e=>e.click());await p.waitForTimeout(300);
  t(await p.locator(`.edsec[data-sid="${sid}"] .edhead`).count()===1&&await p.locator(`.edsec[data-sid="${sid}"].shut`).count()===1,'a tap on a bar still waiting minimizes that section');await p.locator(`.edsec[data-sid="${sid}"] .edsecno`).evaluate(e=>e.click());
  await T(`delete TLITE.step;TLITE.step=function(){const t0=performance.now();let L=this.left();while(L.length&&performance.now()-t0<20){this.fill(L[0]);L=this.left()}if(L.length)this.tm=setTimeout(()=>this.step(),16)};0`);
  await openTpl();await p.waitForFunction(()=>document.querySelector('.edsec')&&!document.querySelector('.edsec.lite'),null,{timeout:10000});t(true,'the rest fills in by itself');
  t(!(await T('isDirty()')),'opening it is not a change');
  /* 7. clients: last 30 days, everyone through search */
  await T(`(async()=>{const o=Date.now()-90*864e5;for(const [id,n,c] of [['spd-old','Oldtimer Quiet',o],['spd-new','Newcomer Quiet',Date.now()],['spd-job','Upcoming Quiet',o],['spd-q','Quoted Quiet',o]])await DB.put('clients',{id,name:n,createdAt:c},true);
    const j=(await DB.all('jobs')).find(isJob);await DB.put('jobs',{...j,id:'spd-j',clientId:'spd-job',status:'booked',date:addDays(today(),3),createdAt:o},true);await DB.put('quotes',{...(await DB.all('quotes'))[0],id:'spd-qq',clientId:'spd-q',createdAt:Date.now()},true);S.crmQ='';S.crmAll=false;S.crmTab='clients'})()`);
  await p.show('crm');const has=n=>p.locator('#crmres .li',{hasText:n}).count();
  t(!(await has('Oldtimer'))&&await has('Newcomer')===1&&await has('Upcoming')===1&&await has('Quoted')===1,'clients: added, booked or quoted in the last 30 days');await p.shot('clients');
  await p.locator('[data-crmq]').fill('oldtimer');await p.waitForTimeout(600);t(await has('Oldtimer')===1,'search finds an older client');await p.shot('clients-search');
  await p.locator('[data-crmq]').fill('');await p.waitForTimeout(600);await p.locator('[data-a="o-crmall"]').click();await p.waitForTimeout(300);t(await has('Oldtimer')===1,'Show all shows everyone');
  await p.locator('[data-a="o-crmtab"][data-v="realtors"]').click();await p.waitForTimeout(300);t(await p.locator('#crmres').count()===1&&!(await T('S.crmAll')),'agents open with the last 30 days too');
  t(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'nothing runs off the screen');
  /* 8. pressed color */
  await p.show('home');const btn=p.locator('[data-a="o-sched"]').first();await btn.dispatchEvent('pointerdown',{button:0,clientX:5,clientY:5,bubbles:true});t(await btn.evaluate(e=>e.classList.contains('pressed')&&getComputedStyle(e).filter!=='none'),'a touched button changes color');await p.shot('pressed','[data-a="o-sched"]');
  await btn.dispatchEvent('pointermove',{clientX:5,clientY:40,bubbles:true});t(!(await btn.evaluate(e=>e.classList.contains('pressed'))),'scrolling takes the color off');
}));
await done();
