// A comment with a long list of choices ([1990|1991|...|2030], no spaces) stays inside its box in Edit template, on the inspection and in "Pick the words".
// Run: node build-beta.mjs && node tests/long-choices.mjs   (SHOTS=<folder> also saves phone, tablet and PC screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
const YEARS=Array.from({length:41},(_,k)=>1990+k),TXT=`Manufactured Year: [${YEARS.join('|')}]`;
for(const size of ['phone','tablet','pc']){
  const p=await open(size);await p.waitForTimeout(1500);const is=(c,t,i)=>ok(c,size+': '+t,i);
  /* everything inside sel that sticks out past the screen or past the card it sits in */
  const out=sel=>p.evaluate(sel=>{const L=[];if(document.documentElement.scrollWidth>innerWidth+1)L.push('page is '+document.documentElement.scrollWidth+' wide');
    for(const box of document.querySelectorAll(sel)){const B=box.getBoundingClientRect();if(B.right>innerWidth+1)L.push('box past the screen');
      for(const e of box.querySelectorAll('textarea,button,select,.chip,.fillprev')){const r=e.getBoundingClientRect();if(r.width&&(r.right>B.right+1||r.left<B.left-1))L.push(`${e.tagName} ${e.dataset.a||e.dataset.tc||''} ${Math.round(r.right-B.right)}px out`);
        if(e.tagName==='TEXTAREA'&&(e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1))L.push('words cut off')}}
    return document.querySelector(sel)?L.slice(0,6):['nothing found: '+sel]},sel),
    fits=async(sel,t)=>{const L=await out(sel);is(!L.length,t,JSON.stringify(L))};
  await p.T(`(async()=>{S.tpl={id:'longtest',name:'Long choices',sections:[{id:'a',name:'Heating',items:[{id:'aw',name:'Furnace',mats:[],mrows:[{id:'age',name:'Age',opts:[]},{id:'ser',name:'Serial Number',opts:[]}],comments:[]}]}]};
    await DB.put('templates',JSON.parse(JSON.stringify(S.tpl)));S.openCmt='0:0';return go('tpl')})()`);
  /* the way Jacob did it: "+ Comment for Age", type, then { } Insert > Words to choose from */
  await p.locator('.tcrow:has([data-mg="age|*"])>summary').click();await p.locator('[data-a="tcadd"][data-mg="age|*"]').click();
  await p.locator('.tcrow textarea[data-tc]').fill('Manufactured Year:');await p.locator('.tcrow .tcinsb').click();await p.locator('.tcinso[data-v=pick]').click();
  await p.locator('.overlay input').first().fill(YEARS.join(', '));await p.locator('.overlay .btn.primary').first().click();await p.locator('.overlay').waitFor({state:'detached'});
  is(await p.locator('.tcrow textarea[data-tc]').inputValue()===TXT,'the choices went into the comment');
  is(await p.evaluate(()=>!document.querySelector('.tcbox').closest('.row')),'the new comment sits above the two buttons, not between them');
  await fits('.tmrow','Edit template: the new comment and its label buttons stay inside the row');
  await p.shot('1-edit-template','.tmrow');
  await p.T('tiPatch("0:0")');await p.waitForTimeout(300);
  await fits('.tmrow','Edit template: the same after it is drawn again');
  await p.T(`(()=>{cgPickDlg(S.tpl.sections[0].items[0],'age','Age');return 1})()`);await p.locator('.mvck').first().waitFor();
  is(await p.evaluate(()=>[...document.querySelectorAll('.mvck,.mvpick,.overlay>.dialog')].every(e=>e.scrollWidth<=e.clientWidth+1)),'"Pick comments for Age": the list stays inside the box');
  await p.locator('.overlay [data-x]').click();
  await p.T(`(async()=>{const i=await DB.get('inspections','demo-insp-2');i.sections=[newSection(S.tpl.sections[0])];i.sections[0].items[0].picked=[{id:'pp',text:${JSON.stringify(TXT)},color:'',hl:''}];S.insp=i;S.sec=0;return go('sec')})()`);
  await p.locator('textarea[data-pk]').first().waitFor({state:'attached'});
  await p.evaluate(()=>document.querySelectorAll('details').forEach(d=>{if(d.querySelector('.chip,textarea[data-pk]'))d.open=true}));await p.waitForTimeout(400);
  await fits('.card:has(textarea[data-pk])','inspection: the comment list and the picked comment stay inside the item');
  await p.shot('2-inspection','.chip');
  await p.T(`(()=>{window.__fill=fillAsk(${JSON.stringify(TXT)},S.insp.sections[0]);return 1})()`);await p.locator('.fillseg').waitFor();
  await fits('.overlay>.dialog','"Pick the words": every year is inside the box');
  await p.shot('3-pick');
  const last=p.locator('.fillseg button').last();await last.scrollIntoViewIfNeeded();await last.click();
  is(await p.evaluate(()=>window.__fill)==='Manufactured Year: 2030','the last year can be reached and picked');
  await p.context().close()}
await done();
