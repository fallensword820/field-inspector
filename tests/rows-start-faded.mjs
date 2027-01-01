// Items and rows that start faded, set per place also when shared (Jacob 2027-01-01). Code: src/app/11j-start-faded.js
// Run: node build-beta.mjs && node tests/rows-start-faded.mjs   (SHOTS=<folder> also saves phone, tablet and PC screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async z=>{const p=await open(z);await p.waitForSelector('#calbody');
  const wait=()=>p.evaluate(()=>new Promise(res=>{const el=document.querySelector('#app');let t=setTimeout(end,700);const o=new MutationObserver(()=>{clearTimeout(t);t=setTimeout(end,400)});o.observe(el,{childList:true,subtree:true});function end(){o.disconnect();res()}}));
  await p.T(`(async()=>{localSet('rbr','1');localSet('rbi','1');applyTheme();const C=(t,mg,x)=>({t,color:'blue',hl:'',uses:0,sc:'sc'+t.length,...(mg?{mg}:{}),...x}),
     el=k=>({id:'el'+k,name:'Electric',share:'shE',matName:'Outlets',mats:['Grounded','Two prong'],mrows:[{id:'fan'+k,rk:'rkF',name:'Ceiling Fan',opts:['Operated','Wobbled']},{id:'dim'+k,rk:'rkD',name:'Dimmer',opts:['Yes','No']}],
       comments:[C('Outlets tested.','m|*'),C('The ceiling fan operated normally.','fan'+k+'|*',{def:true}),C('The ceiling fan wobbled a lot.','fan'+k+'|Wobbled')]}),
     T={id:'rstpl',name:'Rows faded test',sections:['Living Room','Bedroom','Office'].map((name,k)=>({id:'r'+k,name,items:[el(k),{id:'sk'+k,name:'Skylights',share:'shS',mats:[],comments:[C('Skylight normal wear.','',{def:true})]},{id:'dr'+k,name:'Doors',mats:[],comments:[C('Doors worked.','')]}]}))};
    await DB.put('templates',T);window.__tpl=async k=>{S.tpl=await DB.get('templates','rstpl');S.openCmt=k;S.stack=[{view:'home',sec:0}];S.view='tpl';await render()};
    window.__start=async()=>{const t=await DB.get('templates','rstpl'),i=S.insp=await DB.get('inspections','demo-insp-2');i.templateName=t.name;i.library=JSON.parse(JSON.stringify(t.sections));i.sections=t.sections.map((s,k)=>{const n=newSection(s);n.id='s'+k;n.photos=['x'];n.items.forEach((x,j)=>x.id='i'+k+j);return n});await DB.put('inspections',i);await __sec(0)};
    window.__sec=async k=>{S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.sec=k;S.view='sec';S.foldFor=null;await render()}})()`);
  const chip=(r,k='row')=>p.locator(`[data-a="tisna"][data-kind="${k}"][data-r="${r}"]`),fits=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),dlg=p.locator('.fadedlg');
  const A=s=>p.T(`(()=>{const [E,K,D]=S.insp.sections[S.sec].items;return ${s}})()`),row=(t)=>p.locator('#it_i00 .rwg',{hasText:t}),off=async t=>(await row(t).first().getAttribute('class')).includes('rwoff');
  const pdf=()=>p.T(`(async()=>(await pdfHTML(S.insp)).html)()`).then(h=>h.replace(/<style[\s\S]*?<\/style>/g,'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' '));
  const left=()=>A(`leftTxt(secStats(S.insp.sections[S.sec])).replace(/<[^>]+>/g,'')`);
  await p.T('__start()');await wait();ok(!await off('Ceiling Fan')&&await A(`!K.off&&E.picked.length===1`),z+': before: nothing starts faded and the ★ default is picked');
  /* Edit template: a shared row, one place at a time */
  await p.T(`__tpl('0:0')`);await wait();ok(await chip('m').isVisible()&&await chip('fan0').isVisible()&&await chip('dim0').isVisible(),z+': a button in every row, also one without comments');
  await chip('fan0').click();await dlg.waitFor();ok(await dlg.locator('input').count()===3&&await dlg.locator('input:checked').count()===0&&/Living Room\s+\(you are here/.test(await dlg.innerText()),z+': a shared row lists its three sections',await dlg.innerText());
  ok(await dlg.locator('.dialog, form').first().evaluate(()=>{const r=document.querySelector('.fadedlg').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1}).catch(()=>fits()),z+': the box fits');
  await dlg.locator('[data-x]').click();ok(await p.T(`S.tpl.sections.every(s=>!s.items[0].mrows[0].sro)`),z+': Cancel changes nothing');
  await chip('fan0').click();for(const k of [0,2])await dlg.locator('input').nth(k).check();await p.shot('2-pick-sections');await dlg.locator('button.primary').click();await wait();
  ok(await p.T(`S.tpl.sections.map(s=>+!!s.items[0].mrows[0].sro).join('')`)==='101'&&/\(2 of 3\)/.test(await chip('fan0').innerText()),z+': on in two of the three sections',await chip('fan0').innerText());
  ok(await p.T(`(()=>{S.tpl.sections[0].items[0].comments[1].t='The fan worked normally.';S.tpl.sections[0].items[0].mrows[0].opts.push('Noisy');shFlush();return S.tpl.sections.map(s=>+!!s.items[0].mrows[0].sro).join('')+S.tpl.sections.every(s=>s.items[0].comments[1].t==='The fan worked normally.'&&s.items[0].mrows[0].opts.includes('Noisy'))})()`)==='101true',z+': wording and choices still change everywhere, the faded setting does not');
  await chip('dim0').click();await dlg.locator('input').first().check();await dlg.locator('button.primary').click();await wait();ok(/not even its ★ default/.test(await p.locator('.snah').first().innerText())&&await fits(),z+': says what it does, and fits',await p.locator('.snah').first().innerText());
  await p.T(`document.querySelectorAll('.toast').forEach(x=>x.remove())`);await p.shot('1-row-button','.tmrow');
  /* a whole item */
  await p.T(`(async()=>{OPEN.add('tset_i_sk0');S.openCmt='0:1';await render()})()`);await wait();await chip('','item').click();await dlg.locator('input').first().check();await dlg.locator('button.primary').click();await wait();
  ok(await p.T(`S.tpl.sections.map(s=>+!!s.items[1].soff).join('')`)==='100'&&await p.locator('.tisoff .ptag').first().innerText()==='Starts faded'&&await p.locator('.tisoff .tplitem>input').evaluate(e=>e.offsetWidth>=70)&&await fits(),z+': Skylights starts faded in the Living Room only, and its line says so');
  await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.shot('3-item-button','.tisoff .tplitem');
  await p.locator('[data-a="tundo"],[data-a="hundo"]').first().click();await wait();ok(await p.T(`!S.tpl.sections[0].items[1].soff`),z+': Undo');await p.T(`(async()=>{S.tpl.sections[0].items[1].soff=1;S.tpl.sections[0].items[2].soff=1;await render()})()`);
  await p.T(`(async()=>{OPEN.add('tset_i_dr0');S.openCmt='0:2';await render()})()`);await wait();await chip('','item').click();await wait();ok(await dlg.count()===0&&await p.T(`!S.tpl.sections[0].items[2].soff`),z+': an item that is not shared just turns on and off');
  await p.locator('[data-a="tplsave"]').first().click();await p.waitForTimeout(600);
  /* an inspection started before: the item stays, nothing filled in disappears */
  ok(await A(`!K.off`)&&!await p.T(`roOn(S.insp.sections[0].items[0],'fan0')`),z+': an inspection already started keeps what it had');
  /* a new one */
  await p.T('__start()');await wait();ok(await off('Ceiling Fan')&&await off('Dimmer')&&!await off('Outlets')&&await A(`K.off===1&&!D.off&&!E.picked.length`),z+': new inspection: Ceiling Fan, Dimmer and Skylights start faded, no ★ default');
  ok(!/Ceiling Fan|Dimmer|Skylight/.test(await left())&&await row('Ceiling Fan').first().locator('.qmk').count()===0&&!/fan worked|Skylight/.test((await pdf()).split('Bedroom')[0]),z+': no ?, not asked for, not in the report',await left());
  ok(await row('Ceiling Fan').first().locator('.qchip').first().evaluate(e=>+getComputedStyle(e).opacity<.5)&&await fits(),z+': it looks faded');await p.shot('4-inspection','#it_i00');
  ok(await p.T(`(()=>{const B=S.insp.sections[1],O=S.insp.sections[2];return !B.items[1].off&&B.items[0].picked.length===1&&!O.items[1].off&&!O.items[0].picked.length})()`),z+': each section goes by its own setting');
  /* wake by a choice, and back */
  const fan=v=>p.locator(`#it_i00 [data-a="msel"][data-r="fan0"][data-v="${v}"]`);
  await fan('Operated').click();await wait();ok(!await off('Ceiling Fan')&&await A(`E.picked.map(x=>x.text).join()==='The fan worked normally.'`),z+': picking a choice brings the row and its ★ default back',await A('JSON.stringify(E.picked)'));await p.shot('5-picked','#it_i00');
  await fan('Operated').click();await wait();ok(await off('Ceiling Fan')&&await A(`!E.picked.length`),z+': taking it off fades it again');
  const X=p.locator('[data-a="cmtna"][data-item="i00"][data-row="fan0"]');
  await X.click();await X.click();await wait();ok(!await off('Ceiling Fan')&&await A(`E.picked.length===1&&E.cnb.join()==='fan0'`),z+': a double tap on the X brings it back');
  await X.click();await X.click();await wait();ok(await off('Ceiling Fan')&&await A(`!E.picked.length`),z+': and fades it again');
  await p.locator('#it_i00 [data-a="msel"][data-r="dim0"][data-v="Yes"]').click();await wait();ok(!await off('Dimmer'),z+': a row without comments wakes too');
  const O=p.locator('#it_i01 [data-a=delitem]');await O.click();await O.click();await wait();ok(await A(`!K.off&&K.picked.length===1`)&&/Skylight normal wear/.test((await pdf()).split('Bedroom')[0]),z+': Skylights back with its ★ default after a double tap');
  /* copies */
  ok(await p.T(`(()=>{const k=addCopy('Living Room'),s=S.insp.sections[k];const a=s.items[1].off===1&&roOn(s.items[0],'fan0');const it=S.insp.sections[0].items[0],q=rowDup(it,'fan0');return a&&!roOn(it,q.id)})()`),z+': Living Room 2 starts faded too, a duplicated row does not');
  ok(await p.T(`(()=>{const s=S.insp.sections[2],ti=S.insp.library[0].items[1];return ti.soff===1&&!IFS.add(s,ti,'Living Room').off})()`),z+': an item he adds himself from another section is not faded');
  ok(await p.T(`(()=>{const E={id:'z',name:'Z',mats:['a'],comments:[]},T={items:[{...E,msro:1}]};S.insp.sections[2].items.push(E);S.insp.library[2].items.push(T.items[0]);const t=T;return itDone(E,{name:'Office',items:T.items})})()`),z+': an item with only faded rows is done');
  /* rows with only comments, no choices (Bathroom: Adequate Flow; Jacob's picture) */
  await p.T(`(async()=>{const C=(t,mg,x)=>({t,color:'blue',hl:'',uses:0,mg,...x});await DB.put('templates',{id:'rstp2',name:'Bath test',sections:[{id:'ba',name:'Bathroom',items:[{id:'tub',name:'Tub and Shower',mats:['Ceramic tile','Fiberglass'],
     mrows:[{id:'flo',name:'Adequate Flow',opts:[]},{id:'dra',name:'Adequate Drainage',opts:[]},{id:'whi',name:'Whirlpool Tub',opts:[]},{id:'emp',name:'New row',opts:[]}],
     comments:[C('Water flow was adequate.','flo|*',{def:true}),C('Water flow was low.','flo|*'),C('Drained normally.','dra|*',{def:true}),C('The whirlpool tub operated.','whi|*',{def:true}),C('The whirlpool tub did not operate.','whi|*')]}]}]});
    S.tpl=await DB.get('templates','rstp2');S.openCmt='0:0';S.stack=[{view:'home',sec:0}];S.view='tpl';await render()})()`);await wait();
  ok((await Promise.all(['m','flo','dra','whi','emp'].map(r=>chip(r).isVisible()))).every(Boolean),z+': every row has the button, with or without choices or comments');
  await chip('whi').click();await wait();ok(await p.T(`S.tpl.sections[0].items[0].mrows[2].sro===1`)&&await fits(),z+': on for a row with only comments');await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.shot('6-only-comments-template','.tmrow');
  await p.locator('[data-a="tplsave"]').first().click();await p.waitForTimeout(600);
  await p.T(`(async()=>{const t=await DB.get('templates','rstp2'),i=S.insp=await DB.get('inspections','demo-insp-2');i.templateName=t.name;i.library=JSON.parse(JSON.stringify(t.sections));const n=newSection(t.sections[0]);n.id='s0';n.photos=['x'];n.items[0].id='i00';i.sections=[n];await DB.put('inspections',i);await __sec(0)})()`);await wait();
  const W=p.locator('[data-a="cmtna"][data-item="i00"][data-row="whi"]'),picks=()=>p.T(`S.insp.sections[0].items[0].picked.map(x=>x.text).join('/')`);
  ok(await off('Whirlpool')&&!await off('Adequate Flow')&&await picks()==='Water flow was adequate./Drained normally.'&&!/hirlpool/.test(await left()),z+': Whirlpool Tub starts faded without its ★ default, the others are normal',await picks());await p.shot('7-only-comments-inspection','#it_i00');
  await W.click();await W.click();await wait();ok(!await off('Whirlpool')&&/whirlpool tub operated/.test(await picks()),z+': a double tap on the X brings it and its ★ default back');
  await W.click();await W.click();await wait();await p.locator('#it_i00 .cmthead:has([data-row="whi"]) .cmtbtn').click();await p.waitForTimeout(200);await p.locator('#it_i00 .chip',{hasText:'did not operate'}).click();await wait();ok(!await off('Whirlpool')&&/did not operate/.test(await picks()),z+': picking a comment in it brings it back too');
  await p.context().close()}));
await done();
