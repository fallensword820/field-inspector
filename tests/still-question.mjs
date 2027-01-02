// The section list and every yellow ? agree: an item that still shows a ? is not done, and the list names it (Jacob 2026-12-27).
// Run: node build-beta.mjs && node tests/still-question.mjs   (SHOTS=<folder> also saves phone, tablet and PC screenshots)
import {start,SIZES} from './_app.mjs';
SIZES.land=[{width:1368,height:912},true];
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','land','pc'].map(async z=>{const p=await open(z),wide=z==='pc'||z==='land';await p.waitForSelector('#calbody');
  await p.T(`(async()=>{const i=S.insp=await DB.get('inspections','demo-insp-2'),I=(id,name,x)=>({id,name,photos:[],picked:[],notes:'',mats:[],comments:[],...x}),K=[{t:'Repair as needed'},{t:'Satisfactory at the time of inspection'}],P=[{id:'p'+Math.random(),text:K[1].t}];
    const sec=(id,name,items)=>({id,name,base:name,photos:['x1'],items});
    i.sections=[sec('s0','Garage',[I('g1','Door',{notes:'Fine'}),I('g2','Slab',{notes:'Fine'})]),
      sec('s1','Kitchen',[I('k1','Walls',{comments:K,picked:P}),I('k2','Range',{notes:'Fine'}),I('k3','Floor',{matName:'',mats:['Tile','Vinyl Sheet','Carpeting'],comments:K,picked:P})]),
      sec('s2','Bathroom',[I('b1','Tub',{notes:'Fine'}),I('b2','Notes')])];
    i.templateName='Question test';i.library=null;await DB.put('templates',{id:'qtpl',name:i.templateName,sections:i.sections.map(s=>({id:'t'+s.id,name:s.name,items:s.items.map(x=>({id:'t'+x.id,name:x.name}))}))});
    window.__go=async(v,n)=>{S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.sec=n;S.view=v;S.foldFor=null;await render()};await __go('sec',1)})()`);
  const q=()=>p.T(`(()=>{const x=secStats(S.insp.sections[S.sec]);return {n:secCount(x),todo:secTodo(x),t:leftTxt(x).replace(/<[^>]+>/g,'')}})()`),bar=()=>p.locator('.secnavb.on').innerText();
  let x=await q();ok(x.n==='2/3 done'&&x.todo&&x.t==='Still needed: Floor (type)',z+': Floor with a comment but no type is not done, and is named',JSON.stringify(x));
  ok(/2\/3 done/.test(await p.locator('.top .sub').textContent()),z+': the top bar count agrees');
  if(wide)ok(/2\/3 done/.test(await bar())&&/Still needed: Floor \(type\)/.test(await bar())&&await p.locator('.secnavb.on').evaluate(e=>e.classList.contains('todo')),z+': the side list is yellow and says so');
  await p.shot('1-kitchen','#it_k3');
  ok(/Kitchen: Still needed: Floor \(type\)/.test(await p.T(`(async()=>(await RCHK.list(S.insp)).map(x=>x.n+': '+x.L.join('; ')).join('|'))()`)),z+': the check before a report names it');
  await p.locator('#mt_k3 [data-v="Tile"]').click();await p.waitForTimeout(400);x=await q();ok(x.n==='3/3 done'&&!x.todo&&!x.t&&(!wide||/3\/3 done/.test(await bar())),z+': picking a type clears it at once',JSON.stringify(x));
  await p.shot('2-picked','#it_k3');await p.locator('#mt_k3 [data-v="Tile"]').click();await p.waitForTimeout(400);ok((await q()).n==='2/3 done',z+': taking it back brings it back');
  await p.T(`__go('insp',0)`);const L=await p.locator('.secli').allInnerTexts();ok(/Still needed: Floor \(type\)/.test(L[1])&&/2\/3/.test(L[1])&&/Nothing filled in: Notes/.test(L[2])&&/2\/2/.test(L[0]),z+': the Sections list agrees',L.join('|'));await p.shot('3-sections','.secli');
  await p.T(`(async()=>{const t=await DB.get('templates','qtpl');t.sections[1].matHide=2;await DB.put('templates',t);await __go('sec',1)})()`);ok((await q()).n==='3/3 done',z+': type buttons hidden by the template are not asked for');
  /* Optional items and rows (Jacob 2026-12-27: he often leaves Notes blank) */
  await p.T(`(async()=>{const t=await DB.get('templates','qtpl'),R=()=>[{id:'ra',name:'Approx. age',opts:['New','Old']}],K=[{t:'Fine'}],N=id=>({id,name:'Notes',comments:[{t:'See notes'}]});delete t.sections[1].matHide;
    t.sections[0].items.push(N('n0'));t.sections[1].items.push(N('n1'),{id:'tk4',name:'Dishwasher',matName:'Brand',mats:['GE','LG'],mrows:R(),comments:K});t.sections[2].items[1]=N('n2');await DB.put('templates',t);
    const S0=S.insp.sections;S0[1].items.push({...newItem(t.sections[1].items[3]),id:'kn'},{...newItem(t.sections[1].items[4]),id:'kd',picked:[{id:'pz',text:'Fine'}]});S0[1].items[2].mat=['Tile'];S0[2].items[1].comments=[{t:'See notes'}];await __go('sec',1)})()`);
  x=await q();ok(x.n==='3/5 done'&&/Notes/.test(x.t)&&/Dishwasher \(Brand, Approx. age\)/.test(x.t),z+': before, blank Notes and rows are asked for',JSON.stringify(x));
  await p.T(`(async()=>{S.tpl=await DB.get('templates','qtpl');S.openCmt='1:3';return go('tpl')})()`);
  const sets=()=>p.evaluate(()=>document.querySelectorAll('.tset').forEach(d=>d.open=true));await sets();const all=p.locator('[data-a="tiopt"][data-k="1:3"][data-p="all"]');await all.click();const btn=p.locator('[data-a="tioptall"]');ok(/other 2 .Notes. items/.test(await btn.innerText()),z+': Edit template offers the other Notes items',await btn.innerText());
  await p.shot('4-template-notes','.optbox');await btn.click();await p.waitForTimeout(300);ok(await p.T(`S.tpl.sections.flatMap(s=>s.items).filter(x=>x.opt).length`)===3&&await btn.count()===0&&/Same in all 3/.test(await p.locator('.optbox').innerText()),z+': one tap sets every Notes');
  await p.locator('[data-a="tundo"],[data-a="hundo"]').first().click();await p.waitForTimeout(400);ok(await p.T(`S.tpl.sections.flatMap(s=>s.items).filter(x=>x.opt).length`)===1,z+': Undo takes that back');await p.T(`(async()=>{S.openCmt='1:3';await render()})()`);await p.locator('[data-a="tioptall"]').click();
  await p.T(`(async()=>{S.openCmt='1:4';await render()})()`);await sets();ok(await p.locator('.optbox .qchip').count()===4,z+': an item with rows can have single rows optional');await p.locator('.optbox [data-p="ra"]').click();await p.locator('.optbox [data-p="m"]').click();await p.shot('5-template-rows','.optbox');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),z+': Edit template fits');
  await p.locator('[data-a="tplsave"]').first().click();await p.waitForTimeout(600);await p.T(`__go('sec',1)`);x=await q();
  ok(x.n==='4/4 done'&&!x.todo&&!x.t&&await p.locator('#it_kn .qmk:visible,#it_kd .qmk:visible').count()===0,z+': in an inspection already started, no ? and nothing unfinished',JSON.stringify(x));await p.shot('6-optional','#it_kn');
  await p.T(`__go('insp',0)`);ok(/1\/1/.test(await p.locator('.secli').nth(2).innerText())&&!/Nothing filled in|Still needed/.test(await p.T(`(async()=>(await RCHK.list(S.insp)).map(x=>x.n+': '+x.L.join('; ')).join('|'))()`)),z+': the Sections list and the check before a report agree',await p.T(`(async()=>(await RCHK.list(S.insp)).map(x=>x.n+': '+x.L.join('; ')).join('|'))()`));
  await p.T(`(()=>{S.insp.sections[1].items.find(x=>x.id==='kn').notes='Printed anyway'})()`);ok(/Printed anyway/.test(await p.T(`pdfHTML(S.insp).then(h=>typeof h==='string'?h:JSON.stringify(h))`)),z+': an optional item still prints when filled in');
  /* Every built-in template, half filled in: an item is named exactly when a ? can be seen on it */
  const R=await p.T(`(async()=>{let bad=[],n=0,part=0,ms=0;const seen=e=>e.getClientRects().length>0,step=${z==='pc'?1:4};let z=0;
    for(const t of await DB.all('templates'))for(const ts of t.sections){if(z++%step)continue;if(z%3===0)ts.items.forEach((x,k)=>{if(k%5===0)optSet(x,'all',true);if(k%5===1)optParts(x).slice(0,2).forEach(p=>optSet(x,p.id,true))});await DB.put('templates',t);const s=newSection(ts);S.insp.templateName=t.name;S.insp.sections=[s];s.photos=['x1'];
      s.items.forEach((it,k)=>{const ms=matsOf(it),R=mrowsOf(it),C=(it.comments||[]).map(cm);if(k%4===0)return;if(k%4===1)it.notes='Fine';if(ms.length&&k%4>1)it.mat=[ms[0]];if(k%4===2)R.forEach(r=>{if((r.opts||[]).length)it.msel[r.id]=[r.opts[0]]});
        if(k%4===2)it.picked=C.map(c=>({id:uid(),text:c.t,...(c.mg?{mg:c.mg}:{})}));if(k%4===3&&C[0])it.picked=[{id:uid(),text:C[0].t,...(C[0].mg?{mg:C[0].mg}:{})}]});
      await __go('sec',0);const t0=performance.now(),x=secStats(s);ms=Math.max(ms,performance.now()-t0);
      for(const it of s.items){n++;const el=document.getElementById('it_'+it.id),was=itShut(it);if(was)itFold(it,false);const vis=[...el.querySelectorAll('.qmk')].some(seen);if(was)itFold(it,true);
        const m=x.part.some(p=>p.name===it.name),l=x.left.includes(it.name);if(m)part++;if(isDone(it)&&!(optAll(it,PHN.sec(s))&&!m&&!vis)&&m!==vis&&s.items.filter(y=>y.name===it.name).length===1)bad.push(t.name+' / '+s.name+' / '+it.name+' '+vis+' '+JSON.stringify(itMiss(it,s,PHN.sec(s))))}}
    return {n,part,bad,ms:Math.round(ms)}})()`);
  ok(R.n>30&&R.part>5&&!R.bad.length,`${z}: ${R.n} template items checked, ${R.part} with a ?, all agree (slowest section ${R.ms} ms)`,R.bad.slice(0,8).join('\n')+` (${R.bad.length})`);
}));
await done();
