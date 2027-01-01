// Locked master in Edit template (Jacob 2026-12-31): after Lock, Back leaves without asking; nothing can be changed until it is unlocked.
// Code: src/app/05h-locked-template.js   Run: node build-beta.mjs && node tests/template-lock.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async z=>{const p=await open(z);await p.waitForSelector('#calbody');const wait=(n=600)=>p.waitForTimeout(n);
  await p.T(`(async()=>{await DB.put('templates',{id:'lk',name:'Lock test',sections:[...Array(8)].map((_,s)=>({id:'s'+s,name:'Room '+s,items:[...Array(4)].map((_,i)=>({id:'i'+s+i,name:['Outlets','Lights','Walls','Doors'][i],comments:[{t:'Loose'},{t:'Damaged'}]}))}))});S.view='templates';S.stack=[{view:'home',sec:0}];await render()})()`);
  const edit=()=>p.T(`(async()=>{S.tpl=await DB.get('templates','lk');S.openCmt='0:0';await go('tpl')})()`).then(()=>wait(900)),view=()=>p.T('S.view'),dirty=()=>p.T('isDirty()'),asks=()=>p.locator('.overlay').count(),back=async()=>{await p.click('.top [data-a="back"]');await wait()},
    sure=async()=>{await p.locator('.overlay .btn.primary').click();await wait(900)},rec=()=>p.T(`(async()=>{const t=await DB.get('templates','lk');return JSON.stringify([!!t.locked,t.sections[0].items[0].comments.map(c=>c.t)])})()`),
    on=()=>p.evaluate(()=>[...document.querySelectorAll('#tplmain input:enabled,#tplmain textarea:enabled,#tplmain select:enabled,#tplmain button:enabled')].map(x=>x.dataset.a||x.type+':'+x.id).filter((x,i,l)=>l.indexOf(x)===i).join(' '));
  await edit();await p.fill('#tc_i00_0','Very loose');await p.locator('[data-a="tpllock"]').click();await sure();
  ok(await rec()==='[true,["Very loose","Damaged"]]',z+': Lock saves what was typed',await rec());ok(!await dirty(),z+': and counts as saved');
  await p.evaluate(()=>scrollTo(0,0));await p.shot('1-locked');
  ok(await p.locator('.savebar button').innerText().then(t=>/Locked and saved/.test(t))&&await p.locator('[data-a="tplsave"]').count()===0,z+': no Save button, the bar says it is locked and saved');
  const L=await on();ok(!/text|checkbox|file|tcadd|tiadd|tsdel|tcdel|\bmv\b|tcdef|trpos/.test(L),z+': nothing that changes it works',L);ok(/ticmt/.test(L)&&/edshut/.test(L)&&/search/.test(L),z+': looking and searching still do',L);
  await p.evaluate(()=>document.querySelector('#tc_i00_0').scrollIntoView({block:'center'}));await p.shot('2-locked-comments');
  await p.locator('[data-a="ticmt"][data-k="0:1"]').click();await wait();ok(await p.locator('#tc_i01_0').isDisabled(),z+': an item opened later is off too');
  if(z==='pc'){await p.keyboard.press('Control+s');await wait(200);ok(/already saved/.test((await p.locator('.toast').allInnerTexts()).join())&&!await asks(),'pc: Ctrl+S says it is saved')}
  await back();ok(await view()==='templates'&&!await asks(),z+': Back leaves without asking');
  await edit();ok(!await dirty(),z+': opened again, still saved');await p.goBack();await wait();ok(await view()==='templates'&&!await asks(),z+": the device's own Back too");
  /* unlock: everything works again, and Back leaves until something is really changed */
  await edit();await p.locator('.savebar button').click();await sure();ok(!await dirty()&&!await p.locator('#tc_i00_0').isDisabled()&&/^Save template/.test(await p.locator('.savebar button').innerText()),z+': the bar unlocks it');
  await back();ok(await view()==='templates'&&!await asks(),z+': Back after Unlock leaves without asking');
  await edit();await p.fill('#tc_i00_0','Changed');await back();ok(await view()==='tpl'&&await asks()===1,z+': a real change still asks');await p.click('.overlay [data-x="save"]');await wait();ok(await view()==='templates'&&await rec()==='[false,["Changed","Damaged"]]',z+': and Save keeps it',await rec());
  /* last saved by someone else: one Save is enough */
  await p.T(`(async()=>{const t=await DB.get('templates','lk');t._by={p:'Someone else',d:'tablet'};await DB.put('templates',t,true)})()`);await edit();await p.fill('#tc_i00_0','Mine');await p.click('.savebar button');await wait();
  ok(await p.T(`S.tpl._by.p!=='Someone else'`)&&!await dirty(),z+': one Save is enough when someone else saved it last');await back();ok(await view()==='templates'&&!await asks(),z+': and Back leaves');
}));
await done();
