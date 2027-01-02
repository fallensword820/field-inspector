// Property & client settings chosen in Edit template: start X'd, order, delete, put back, add his own (Jacob 2027-01-02). Code: src/app/04v-template-fields.js
// Run: node build-beta.mjs && node tests/template-fields.mjs   (SHOTS=<folder> also saves phone, tablet and PC screenshots)
import {execFileSync} from 'node:child_process';import {start} from './_app.mjs';
const SHOTS=process.env.SHOTS||'',{open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async z=>{const p=await open(z);await p.waitForSelector('#calbody');const T=p.T;
  const view=v=>T(`(async()=>{S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.view='${v}';await render()})()`),ids=()=>p.locator('.infol>.fld').evaluateAll(L=>L.map(x=>x.id.slice(3)));
  const pdf=()=>T(`(async()=>{const r=await pdfHTML(S.insp);return r.html.replace(/<style[\\s\\S]*?<\\/style>/g,'').replace(/<[^>]+>/g,' ').replace(/\\s+/g,' ')})()`);
  const miss=()=>T(`(async()=>((await RCHK.list(S.insp)).find(x=>x.go==='info')||{L:['']}).L[0])()`),noteU=()=>T(`THIST.note()`);
  /* an inspection started before, with weather filled in and ground cover empty */
  await T(`(async()=>{const i=S.insp=await DB.get('inspections','demo-insp-2');i.info={address:'1450 County Road 12',city:'Millbrook, IN 46000',client:'Sample Client',date:'2026-12-22',inspector:'Pat Inspector',weather:'Foggy and grim',type:'Ranch',foundation:'Slab',phone:'(555) 555-0100'};delete i.jobId;await DB.put('inspections',i);
    const t=(await DB.all('templates')).find(x=>x.name===i.templateName);t.locked=false;t.design={...DESIGN0,...(t.design||{}),propAt:'own'};await DB.put('templates',t);window.__t=t.id;await DB.put('templates',{...JSON.parse(JSON.stringify(t)),id:'tother',name:'ZZ Other'})})()`);
  const pdf0=await pdf();await view('info');ok((await ids()).length===22,z+': nothing changes by itself');
  await p.locator('main [data-a="tplset"]').click();await p.locator('#tfbox').waitFor();await p.waitForTimeout(600);ok(await p.locator('.tfrow').count()===22,z+': the link on the inspection opens the list in Edit template');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&[...document.querySelectorAll('.tfrow')].every(r=>{const q=r.getBoundingClientRect();return [...r.children].every(c=>{const a=c.getBoundingClientRect();return a.right<=q.right+1&&a.width>=36&&a.height>=18})})),z+': every row fits');
  ok(await p.locator('.tflock').count()===5&&!await p.locator('[data-a="tfdel"][data-k="client"]').count(),z+': the five the app needs have a lock, no ×');
  const row=k=>p.locator(`[data-tf="${k}"]`),act=(a,k)=>p.locator(`#tfbox [data-a="${a}"][data-k="${k}"]`),order=()=>p.locator('.tfrow').evaluateAll(L=>L.map(x=>x.dataset.tf));
  /* start X'd */
  for(const k of ['ground','weather'])await act('tfx',k).click();ok(await row('ground').evaluate(e=>e.classList.contains('x')),z+": Starts X'd lights up");await noteU();
  /* delete, undo, put back */
  await act('tfdel','email').click();ok(await row('email').count()===1,z+': one tap on × only warns');await act('tfdel','email').click();await noteU();ok(!await row('email').count()&&await act('tfback','email').count()===1,z+': two taps delete it, and it is listed under Deleted');
  ok(/Client email removed/.test(await p.locator('.undobar').innerText().catch(()=>'')),z+': Undo is offered');
  await T(`THIST.go(true)`);await row('email').waitFor();ok(!await act('tfback','email').count(),z+': Undo brings it back');
  for(const k of ['email','phone','recentRain'])await act('tfdel',k).dblclick();await act('tfback','recentRain').click();ok(await row('recentRain').count()===1,z+': a tap puts a deleted one back');
  /* his own */
  await p.locator('[data-a="tfadd"]').click();await p.locator('#tf_l').fill('style');await p.locator('.dialog .primary').click();ok(/already a setting/.test(await p.locator('[data-err]').innerText()),z+': the same name twice is refused');
  await p.locator('#tf_l').fill('Number of stories');await p.locator('#tf_o').fill('1, 1.5, 2');if(SHOTS){await p.waitForTimeout(200);await p.screenshot({path:`${SHOTS}/3-add-${z}.png`})}await p.locator('.dialog .primary').click();
  const own=(await order()).at(-1);ok(/^c_/.test(own)&&/Number of stories\s*Yours, 3 choices/.test(await row(own).innerText()),z+': his own setting is added with its choices');
  /* order: the arrow keys, and a drag to the row of Style */
  await row(own).locator('.tfgrip').focus();await p.keyboard.press('ArrowUp');ok((await order()).at(-2)===own,z+': the arrow keys move it');
  const g=row(own).locator('.tfgrip');await g.scrollIntoViewIfNeeded();let b=await g.boundingBox();await p.mouse.move(b.x+20,b.y+20);await p.mouse.down();
  for(let n=0;n<300;n++){const q=await row('type').boundingBox(),f=await p.evaluate(()=>document.querySelector('.top').offsetHeight);if(q.y>f+75&&(await order()).indexOf(own)<=(await order()).indexOf('type'))break;await p.mouse.move(b.x+20,q.y>f+75?q.y+4:f+40+n%2);await p.waitForTimeout(16)}
  await p.mouse.up();await p.waitForTimeout(100);let o=await order();ok(o.indexOf(own)===o.indexOf('type')-1,z+': dragged by its grip, the page scrolls along',o.join());ok(await T(`S.tpl.flds.findIndex(e=>e.id==='${own}')<S.tpl.flds.findIndex(e=>e.id==='type')`),z+': the order is in the template');
  await p.shot('1-list','[data-det="tfld"]');await p.shot('2-own',`[data-tf="yearBuilt"]`);
  await T(`tplSave()`);await p.waitForTimeout(500);ok(await T(`(async()=>!!(await DB.get('templates',__t)).flds&&!(await DB.get('templates','tother')).flds)()`),z+': saved, and the other template is unchanged');
  /* the inspection started before */
  await T(`(async()=>{S.insp=await DB.get('inspections','demo-insp-2')})()`);await view('info');let I=await ids();
  ok(I.includes('phone')&&!I.includes('email'),z+': a deleted setting that was filled in stays, an empty one is gone');ok(I.indexOf(own)===I.indexOf('type')-1,z+': the new order and setting show');
  ok(await p.locator('#i_weather').inputValue()==='Foggy and grim'&&await p.locator('#fx_ground.fldoff').count()===1,z+": starts X'd only counts where nothing was filled in");
  const words=s=>s.split(' ').sort().join(' ');ok(words(await pdf())===words(pdf0),z+': its report still prints everything it did');
  ok(!/Ground|email/.test(await miss())&&/Number of stories/.test(await miss()),z+': the missing list follows',await miss());
  await p.locator(`#fo_${own} .qchip`,{hasText:'1.5'}).click();await p.waitForTimeout(900);ok(await T(`S.insp.info['${own}']==='1.5'&&S.insp.fdef['${own}']==='Number of stories'`),z+': his own choices can be tapped');
  const t=await pdf();ok(/Number of stories 1\.5/.test(t)&&t.indexOf('Number of stories')<t.indexOf('Style Ranch'),z+': it prints, in the template\'s order');await p.shot('4-inspection',`#fx_${own}`);
  ok(/Number of stories/.test(await T(`vReport()`)),z+': also on View report');
  if(z==='pc'){const [d]=await Promise.all([p.waitForEvent('download',{timeout:60000}),T(`exportWord(S.insp)`)]),w=execFileSync('unzip',['-p',await d.path(),'word/document.xml'],{maxBuffer:1e8}).toString();ok(w.includes('Number of stories')&&w.indexOf('Number of stories')<w.indexOf('>Style<'),'pc: and in Word');
    ok(await T(`(()=>{const J=x=>JSON.parse(JSON.stringify(x)),b=J(S.tpl),m=J(b),t=J(b);m.flds.find(e=>e.id==='temp').x=1;t.flds.find(e=>e.id==='lowTemp').del=1;t.flds.push({id:'c_zz',l:'Pool'});const r=TPM.merge(b,m,t,true);return !r.flags.length&&r.t.flds.find(e=>e.id==='temp').x===1&&r.t.flds.find(e=>e.id==='lowTemp').del===1&&r.t.flds.some(e=>e.id==='c_zz')})()`),'pc: changes on two devices are combined')}
  /* the template is gone: his setting keeps its name */
  ok(await T(`(async()=>{const i={...S.insp,templateName:'gone'};const r=await pdfHTML(i);return /Number of stories/.test(r.html)})()`),z+': still named when the template is gone');
  /* New inspection */
  await p.show('new');await T(`(()=>{const s=document.getElementById('n_tpl');s.value=__t;s.dispatchEvent(new Event('change',{bubbles:true}))})()`);I=await p.locator('#n_fields [data-info]').evaluateAll(L=>L.map(x=>x.dataset.info));
  ok(!I.some(k=>['email','phone','ground','weather'].includes(k))&&I.includes(own),z+': New inspection shows this template\'s settings',I.join());
  await p.locator('#i_address').fill('77 Test Lane');await p.locator('#n_tpl').selectOption('tother');ok(await p.locator('#i_email').count()===1&&await p.locator('#i_address').inputValue()==='77 Test Lane',z+': another template swaps them and keeps what was typed');
  await T(`(async()=>{const t=await DB.get('templates',__t);window.__n=TFL.start(t)})()`);ok(await T(`__n.infoOff.email===2&&__n.infoOff.weather===1&&__n.fdef['${own}']==='Number of stories'`),z+': a new inspection keeps the choices');
  /* as from a booking, which fills in the phone by itself */
  await T(`(async()=>{const o=await DB.get('inspections','demo-insp-2');S.insp={...o,id:'fresh',...__n,info:{address:'77 Test Lane',city:'Millbrook, IN 46000',client:'Sample Client',phone:'(555) 555-0100',weather:'Foggy',date:'2027-01-02',inspector:'Pat'}};await DB.put('inspections',S.insp)})()`);await view('info');I=await ids();
  ok(!I.includes('phone')&&await p.locator('#fx_weather.fldoff').count()===1&&!/Foggy/.test(await pdf()),z+": new ones start X'd and without the deleted ones, even when a booking filled them in");
  await p.locator('#fx_weather .fldx').dblclick();await p.waitForTimeout(500);ok(await p.locator('#i_weather').inputValue()==='Foggy',z+': the X brings one back')}));
await done();
