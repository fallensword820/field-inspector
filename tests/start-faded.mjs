// "Start comments faded" on a row in Edit template (Jacob 2026-12-29). Code: src/app/11e-comment-not-needed.js
// Run: node build-beta.mjs && node tests/start-faded.mjs   (SHOTS=<folder> also saves phone, tablet and PC screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async z=>{const p=await open(z);await p.waitForSelector('#calbody');
  const wait=()=>p.evaluate(()=>new Promise(res=>{const el=document.querySelector('#app');let t=setTimeout(end,700);const o=new MutationObserver(()=>{clearTimeout(t);t=setTimeout(end,400)});o.observe(el,{childList:true,subtree:true});function end(){o.disconnect();res()}}));
  await p.T(`(async()=>{localSet('rbr','1');applyTheme();const i=S.insp=await DB.get('inspections','demo-insp-2'),C=(t,mg,x)=>({t,color:'red',hl:'',uses:0,label:'safety',...(mg?{mg}:{}),...x}),
     panel=(id,x)=>({id,name:'Electrical Panel',matName:'Location',mats:['Garage','Laundry Room','Basement','Utility Room','Bathroom','Closet','Exterior'],mrows:[{id:id+'a',name:'Amperage',opts:['100 amp','200 amp']}],
       comments:[C('Bathroom - These installations can be a hazard due to possible high humidity. Consult a qualified electrical contractor to discuss options.','m|Bathroom'),C('Closet - Service panels are no longer allowed to be installed in closets.','m|Closet'),C('The panel was hard to reach.','m|*'),C('100 amp service is small for this house.',id+'a|100 amp')],...x}),
     T={id:'sftpl',name:'Faded test',sections:[{id:'td',name:'Electrical',items:[panel('tp'),{id:'tn',name:'Notes',mats:[],comments:[C('See the electrician.')]},{id:'tw',name:'Wiring',mats:['Copper','Aluminum'],comments:[C('Looked good','m|*',{def:true}),C('Aluminum wiring needs a specialist.','m|Aluminum',{def:true})]}]},
       {id:'tg',name:'Garage',items:[panel('tq')]}]};
    await DB.put('templates',T);i.templateName=T.name;i.library=JSON.parse(JSON.stringify(T.sections));const s=newSection(T.sections[0]);s.id='ds';s.photos=['x1'];['ip','in','iw'].forEach((x,k)=>s.items[k].id=x);i.sections=[s];await DB.put('inspections',i);
    window.__sec=async()=>{S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.sec=0;S.view='sec';S.foldFor=null;await render()};window.__tpl=async k=>{S.tpl=await DB.get('templates','sftpl');S.openCmt=k;S.stack=[{view:'home',sec:0}];S.view='tpl';await render()}})()`);
  const A=s=>p.T(`(()=>{const [P,N,W]=S.insp.sections[0].items;return ${s}})()`),X=(i,r='')=>p.locator(`[data-a="cmtna"][data-item="${i}"][data-row="${r}"]`),tap=async(i,r)=>{await X(i,r).click();await X(i,r).click();await wait()},
    loc=async v=>{await p.locator(`#it_ip [data-a="mat"][data-v="${v}"]`).click();await wait()},left=()=>A(`leftTxt(secStats(S.insp.sections[0])).replace(/<[^>]+>/g,'')`),faded=(i,r='')=>X(i,r).evaluate(e=>e.classList.contains('on')&&+getComputedStyle(e.parentNode.querySelector('.cmtbtn')).opacity<.6),
    chip=r=>p.locator(`[data-a="tisna"][data-kind="cmt"][data-r="${r}"]`),fits=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
  const pdf=()=>p.T(`(async()=>JSON.stringify(await pdfHTML(S.insp)))()`);
  await p.T(`__sec()`);await loc('Garage');ok(!await faded('ip','m')&&/Location comments/.test(await left()),z+': before the setting, Garage still asks for comments',await left());const rep=await pdf();
  /* Edit template */
  await p.T(`__tpl('0:0')`);await wait();ok(await chip('m').isVisible()&&await chip('tpa').isVisible()&&await chip('').count()===0,z+': a button in each row that has comments');
  await chip('m').click();await wait();ok(await chip('m').getAttribute('aria-pressed')==='true'&&/or pick Bathroom or Closet/.test(await p.locator('.snah').innerText()),z+': on, and it says when the comments come back',await p.locator('.snah').innerText());
  ok(await fits()&&await chip('m').evaluate(e=>e.getBoundingClientRect().height>=36),z+': Edit template fits');
  if(process.env.SHOTS){await p.waitForTimeout(400);await chip('m').evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-420));await p.waitForTimeout(200);await p.screenshot({path:`${process.env.SHOTS}/1-template-${z}.png`})}
  await p.locator('[data-a="tundo"],[data-a="hundo"]').first().click();await wait();ok(await p.T(`!S.tpl.sections[0].items[0].msna`),z+': Undo takes it back');await p.T(`(async()=>{S.openCmt='0:0';await render()})()`);await chip('m').click();await wait();
  await p.T(`(async()=>{S.openCmt='0:1';await render()})()`);await chip('').click();await wait();
  await p.T(`(async()=>{S.openCmt='0:2';await render()})()`);await chip('m').click();await wait();ok(/★ default still picks itself/.test(await p.locator('.snah').innerText()),z+': says that a ★ default still prints');
  await p.locator('[data-a="tplsave"]').first().click();await p.waitForTimeout(600);
  /* the inspection already started */
  await p.T(`__sec()`);await wait();ok(await faded('ip','m')&&!await faded('ip','tpa'),z+': Garage: Location comments start faded, Amperage does not');
  ok(!/Location comments/.test(await left())&&!/Notes/.test(await left()),z+': no ? for them, and Notes with only faded comments is done',await left());ok(await pdf()===rep,z+': the report does not change');await p.shot('2-garage','#it_ip');
  ok(await A(`!P.cna&&!P.cnb`),z+': nothing written into the inspection');
  await loc('Garage');await loc('Bathroom');ok(!await faded('ip','m')&&/Location comments/.test(await left()),z+': Bathroom brings them back by itself');await p.shot('3-bathroom','#it_ip');
  await loc('Bathroom');await loc('Garage');ok(await faded('ip','m'),z+': back to Garage fades them again');
  /* the X by hand */
  await tap('ip','m');ok(!await faded('ip','m')&&await A(`P.cnb.join()==='m'`),z+': double tap brings them back');
  await p.T('HIST.go(true)');await wait();ok(await faded('ip','m'),z+': Undo');await p.T('HIST.go(false)');await wait();ok(!await faded('ip','m'),z+': Redo');
  await tap('ip','m');ok(await faded('ip','m')&&await A(`!(P.cna||[]).length&&!P.cnb.length`),z+': double tap fades them again');
  await loc('Garage');await loc('Closet');ok(!await faded('ip','m'),z+': and Closet still brings them back');await tap('ip','m');ok(await faded('ip','m')&&await A(`P.cna.join()==='m'`),z+': the X works on Closet too');await tap('ip','m');ok(!await faded('ip','m'),z+': and off');
  await loc('Closet');await loc('Garage');await tap('in','');ok(!await faded('in')&&/Notes/.test(await left()),z+': Notes brought back is asked for again');await tap('in','');
  /* picking from a faded button */
  await p.locator('#it_ip .cmthead:has([data-row="m"]) .cmtbtn').click();await p.waitForTimeout(200);await p.locator('#it_ip .chip',{hasText:'hard to reach'}).click();await wait();ok(!await faded('ip','m')&&/hard to reach/.test(await pdf()),z+': a comment picked from the faded button prints');
  /* ★ defaults */
  ok(!await faded('iw','m')&&await A(`W.picked.length===1`),z+': a ★ default keeps its row');await p.locator('#it_iw [data-a="mat"][data-v="Aluminum"]').click();await wait();ok(await A(`W.picked.some(x=>/specialist/.test(x.text))`),z+": the option's own ★ is still picked");
  /* new inspection, copied section, duplicated row, linked items */
  ok(await p.T(`(async()=>{const t=await DB.get('templates','sftpl'),x=newSection(t.sections[0]);S.insp.sections.push({...x,id:'d2',name:'Electrical 2'});const it=S.insp.sections[1].items[0];return naOn(it,'m')&&!naOn(it,'tpa')&&(it.mat=['Bathroom'],!naOn(it,'m'))})()`),z+': a new section starts faded');
  ok(await p.T(`(()=>{const it=S.insp.sections[1].items[0];it.mat=['Garage'];it.mrows.push({id:'dupm',of:'m',name:'Location 2',opts:['Garage','Bathroom']});it.comments=[...it.comments,{t:'x',mg:'dupm|Bathroom'}];const a=naOn(it,'dupm');it.msel={dupm:['Bathroom']};return a&&!naOn(it,'dupm')})()`),z+': a duplicated row goes by the row it came from');
  ok(await p.T(`(async()=>{S.tpl=await DB.get('templates','sftpl');const a=S.tpl.sections[0].items[0],b=S.tpl.sections[1].items[0];a.mrk=b.mrk='rk1';b.msna=1;const P=FADE.places(a,'m','cmt');FADE.set(a,'m','cmt',false);return P.length===2&&P[1].it===b&&!a.msna&&b.msna===1})()`),z+': a linked row keeps its own setting');
}));
await done();
