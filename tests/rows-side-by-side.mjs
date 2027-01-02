// "Short rows on one line", 1 / up to 2 / up to 3 per template section: short rows of one item share a printed line, in the report, the PDF, Proofread & edit and Word.
// Run: node build-beta.mjs && node tests/rows-side-by-side.mjs   (SHOTS=<folder> also saves screenshots, the PDF and the Word file)
import fs from 'node:fs';import {execFileSync} from 'node:child_process';import {start} from './_app.mjs';
const {open,ok,done}=await start(),SHOTS=process.env.SHOTS||'',OUT=SHOTS||'/tmp/rows-side-by-side';fs.mkdirSync(OUT,{recursive:true});
/* Printed lines of each item with the setting on; | = side by side */
const WANT={
  Tub:['Tub Show signs of normal wear and tear with no observed deterioration.','Adequate Flow: Adequate | Adequate Drainage: Adequate','Whirlpool Tub: All the jets in the whirlpool tub operated properly.','Pump Access: A hatch was provided for access to the pump on the left side.'],
  Fan:['Fan Operated normally'],
  Electric:['Electric Outlets: Operated Normally | Lights: Operate Normally'],
  Sink:['Sink Faucet: Worked | Drain: Worked','Stopper: Missing - Replace the stopper.','Water did not hold.','Trap: PVC'],
  Long:['Long Show signs of normal wear.','Window: Opened and closed without any trouble on the day of the visit | Lock: Worked'],
  Three:['Three Show signs of normal wear.','A: Yes | B: Yes','C: Yes'],
  'A/C':['A/C Brand: Champion | Age: 2005','Serial Number: 2262626262626']};
/* The same with "Up to 3" */
const WANT3={...WANT,Three:['Three Show signs of normal wear.','A: Yes | B: Yes | C: Yes'],'A/C':['A/C Brand: Champion | Age: 2005 | Serial Number: 2262626262626']};
for(const size of process.env.SIZE?[process.env.SIZE]:['phone','tablet','pc']){const p=await open(size),T=p.T,N=size+': ';
  await T(`(async()=>{window.print=()=>{};localSet('colorhint','1');const i=await DB.get('inspections','demo-insp-2'),C=(id,text,x={})=>({id,text,color:'blue',...x}),
    I=(id,name,rows,picked)=>({id,name,rating:'',mat:[],mats:[],notes:'',photos:[],comments:[],mrows:rows.map(r=>({id:r[0],name:r[1],opts:r[2]?[r[2]]:[]})),msel:Object.fromEntries(rows.filter(r=>r[2]).map(r=>[r[0],[r[2]]])),picked});
    const w='Show signs of normal wear and tear with no observed deterioration.',mk=(k,name)=>({id:'sb'+k,name,base:'Bathroom'===name?'Bathroom':name,photos:[],items:[
      I('tub'+k,'Tub',[['f','Adequate Flow'],['d','Adequate Drainage'],['w','Whirlpool Tub'],['p','Pump Access']],[C('a1'+k,w,{mg:'m|*'}),C('a2'+k,'Adequate',{mg:'f|*'}),C('a3'+k,'Adequate',{mg:'d|*'}),C('a4'+k,'All the jets in the whirlpool tub operated properly.',{mg:'w|*'}),C('a5'+k,'A hatch was provided for access to the pump on the left side.',{mg:'p|*'})]),
      I('fan'+k,'Fan',[],[C('b1'+k,'Operated normally')]),
      I('el'+k,'Electric',[['o','Outlets'],['l','Lights']],[C('c1'+k,'Operated Normally',{mg:'o|*'}),C('c2'+k,'Operate Normally',{mg:'l|*'})]),
      I('si'+k,'Sink',[['f','Faucet'],['d','Drain'],['s','Stopper','Missing'],['t','Trap','PVC']],[C('d1'+k,'Worked',{mg:'f|*'}),C('d2'+k,'Worked',{mg:'d|*'}),C('d3'+k,'Replace the stopper.',{mg:'s|Missing',color:'red'}),C('d4'+k,'Water did not hold.',{mg:'s|Missing',color:'red'})]),
      I('lo'+k,'Long',[['w','Window'],['l','Lock']],[C('e1'+k,'Show signs of normal wear.',{mg:'m|*'}),C('e2'+k,'Opened and closed without any trouble on the day of the visit',{mg:'w|*'}),C('e3'+k,'Worked',{mg:'l|*'})]),
      I('th'+k,'Three',[['a','A','Yes'],['b','B','Yes'],['c','C','Yes']],[C('f1'+k,'Show signs of normal wear.',{mg:'m|*'})]),
      I('ac'+k,'A/C',[['b','Brand'],['a','Age'],['s','Serial Number']],[C('g1'+k,'Champion',{mg:'b|*'}),C('g2'+k,'2005',{mg:'a|*',hl:'yellow'}),C('g3'+k,'2262626262626',{mg:'s|*'})])]});
    /* the unnamed first row's comments print on the heading line */
    i.sections=[mk(0,'Bathroom'),{...mk(1,'Bathroom 2'),base:'Bathroom'},mk(2,'Laundry')];for(const s of i.sections)for(const it of s.items)for(const c of it.picked)if(c.mg==='m|*')delete c.mg;
    for(const s of i.sections)for(const it of s.items){const c=it.picked[0];if(c&&!c.mg&&it.mrows.length){it.matName='';it.mats=['x'];it.mat=[];c.mg='m|x';it.mat=[c.text];c.text=c.text}}
    i.phsz={};await DB.put('inspections',i);S.insp=i;const t=(await DB.all('templates')).find(x=>x.name===i.templateName);t.locked=false;t.design={...designFrom(t),runin:true,order:['head','mat','cmt','notes','photos'],itemHead:{b:true,color:'#FFFFFF',hl:'#333333'}};
    t.sections=[{id:'tb0',name:'Bathroom',items:[{id:'tt0',name:'Tub',comments:[]}]},{id:'tb1',name:'Laundry',items:[{id:'tt1',name:'Tub',comments:[]}]}];await DB.put('templates',t);window.__t=t.id})()`);
  const setT=js=>T(`(async()=>{const t=await DB.get('templates',__t);${js};await DB.put('templates',t)})()`);
  /* Lines of a section as they really land on a 682 px page; two rows count as side by side only when they are on the same height */
  const rep=(sid)=>T(`(async()=>{const r=await pdfHTML(await DB.get('inspections','demo-insp-2')),d=document.createElement('div');d.style.cssText='position:absolute;left:0;top:0;width:682px;zoom:'+1/(parseFloat(getComputedStyle(document.documentElement).zoom)||1);d.innerHTML=r.html;document.body.append(d);
    const q=x=>x.textContent.replace(/\\s+/g,' ').trim(),ln=e=>{const s=e.matches('.sbs')?e:e.querySelector('.sbs');if(!s)return q(e);const c=[...s.children];return c.map((b,i)=>{if(!i)return q(b);const A=c[i-1].getBoundingClientRect(),B=b.getBoundingClientRect();return (Math.abs(A.top-B.top)<6&&B.left>=A.right&&B.height<30?' | ':' / ')+q(b)}).join('')},o={};
    for(const e of d.querySelectorAll('[data-sid="${sid}"] .ritem')){const h=e.querySelector('.rhead');o[q(h.querySelector('span'))]=[...e.children].map(ln).filter(Boolean)}
    const S=[...d.querySelectorAll('[data-sid="${sid}"] .sbs')].map(x=>Math.round(x.children[1].getBoundingClientRect().left));d.remove();return {o,S}})()`);
  const off=await rep('sb0');ok(!off.S.length&&off.o.Tub.length===5,N+'off unless turned on: every row on its own line',JSON.stringify(off.o.Tub));
  /* The setting, per section */
  await T(`(async()=>{S.tpl=JSON.parse(JSON.stringify(await DB.get('templates',__t)));S.openCmt=null;S.stack=[{view:'home',sec:0}];OPEN.add('tset_s_tb0');S.view='tpl';await render()})()`);await p.waitForTimeout(700);
  const b=(si,v)=>p.locator(`[data-a="tsbs"][data-si="${si}"][data-v="${v}"]`);await T(`(async()=>{for(let e=document.querySelector('[data-a="tsbs"][data-si="0"]');e;e=e.parentElement)if(e.tagName==='DETAILS')e.open=true})()`);
  await b(0,3).click();await p.waitForTimeout(300);ok(await T(`S.tpl.sections.map(s=>s.sbs||0).join()`)==='3,0'&&(await b(0,3).getAttribute('aria-pressed'))==='true',N+'a choice changes this section only');
  ok((await b(0,3).boundingBox()).height>=36&&await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),N+'the setting fits the screen');await p.shot('1-setting','.foldopt:has([data-a="tsbs"])');
  const all=p.locator('[data-a="tsbsall"][data-si="0"]');await all.click();await p.waitForTimeout(300);ok(await T(`S.tpl.sections.map(s=>s.sbs||0).join()`)==='3,3'&&!await p.locator('[data-a="tsbsall"]').count(),N+'one tap does the same in the other sections');
  await b(1,0).evaluate(e=>{for(let x=e;x;x=x.parentElement)if(x.tagName==='DETAILS')x.open=true});await b(1,0).click();await p.waitForTimeout(300);ok(await T(`S.tpl.sections.map(s=>'sbs' in s?1:0).join()`)==='1,0',N+'Off again in one section');
  await setT(`t.sections[0].sbs=1`);
  const r0=await rep('sb0'),r1=await rep('sb1'),r2=await rep('sb2');
  const same=(r,W,how)=>{for(const [k,w] of Object.entries(W)){const g=r.o[k]||[],f=x=>x.replace(/\. \|/g,' |').replace(/\.$/,'');ok(JSON.stringify(g.map(f))===JSON.stringify(w.map(f)),N+how+': '+k,JSON.stringify(g))}};same(r0,WANT,'up to 2');
  ok(JSON.stringify(r0.o)===JSON.stringify(r1.o),N+'Bathroom 2 follows the Bathroom setting');ok(!r2.S.length,N+'a section left off is unchanged');
  ok(JSON.stringify(off.o.Tub)===JSON.stringify(r2.o.Tub),N+'same words either way');
  ok(new Set(r0.S.slice(0,1).concat(r0.S.slice(-1))).size===1,N+'short pairs line up under each other',r0.S.join());
  /* A longer comment of the inspector goes back to two lines by itself */
  await T(`(async()=>{const i=await DB.get('inspections','demo-insp-2');i.sections[0].items[2].picked[1].text='Operate normally, except the light over the mirror, which flickered when it was switched on.';await DB.put('inspections',i)})()`);
  ok((await rep('sb0')).o.Electric.length===2,N+'a row that no longer fits goes to its own line');
  await T(`(async()=>{const i=await DB.get('inspections','demo-insp-2');i.sections[0].items[2].picked[1].text='Operate Normally';await DB.put('inspections',i)})()`);
  for(const v of ['report','proof']){await T(`(async()=>{S.insp=await DB.get('inspections','demo-insp-2');S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.view='${v}';await render()})()`);if(v==='proof')await p.waitForFunction(()=>!document.getElementById('pfwait')&&document.querySelector('.pfframe'));
    ok(await p.locator('.sbs').count()>=8&&await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),N+v+' shows it and fits');await p.shot('2-'+v,'.ritem:has(.sbs)')}
  /* A comment in a side by side row can still be edited */
  ok(await p.locator('.pfsheet .sbs [data-a="pfcm"]').count()>=8,N+'the comments can be tapped in Proofread & edit');
  const word=async f=>{const w=await T(`(async()=>{const i=await DB.get('inspections','demo-insp-2');let bl;const was=saveBlob;saveBlob=async(n,b)=>{bl=b};try{await exportWord(i)}finally{saveBlob=was}const a=new Uint8Array(await bl.arrayBuffer());let s='';for(let k=0;k<a.length;k+=8192)s+=String.fromCharCode(...a.subarray(k,k+8192));return btoa(s)})()`);
    fs.writeFileSync(`${OUT}/${f}.docx`,Buffer.from(w,'base64'));const x=execFileSync('unzip',['-p',`${OUT}/${f}.docx`,'word/document.xml'],{maxBuffer:1e9}).toString();
    return (x.match(/<w:p>(?:(?!<\/w:p>).)*<\/w:p>/gs)||[]).filter(y=>/<w:tab\/>/.test(y)&&/<w:tabs>/.test(y)).map(y=>y.replace(/<w:tab\/>/g,' | ').replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim())};
  const pairs=r=>Object.values(r.o).flat().filter(x=>x.includes(' | ')).sort().join('#');
  const W=await word('report-'+size);ok(W.slice(0,W.length/2).sort().join('#')===pairs(r0),N+'Word puts the same rows side by side',JSON.stringify(W));
  if(size==='pc'){await T(`(async()=>printDoc(await pdfHTML(await DB.get('inspections','demo-insp-2'))))()`);await p.waitForTimeout(500);await p.pdf({path:`${OUT}/report.pdf`,preferCSSPageSize:true});await p.evaluate(()=>dispatchEvent(new Event('afterprint')))}
  /* Up to 3 */
  await setT(`t.sections[0].sbs=3`);const t3=await rep('sb0');same(t3,WANT3,'up to 3');ok(!(await rep('sb2')).S.length,N+'up to 3: the other section is unchanged');
  for(const v of ['report','proof']){await T(`(async()=>{S.insp=await DB.get('inspections','demo-insp-2');S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.view='${v}';await render()})()`);if(v==='proof')await p.waitForFunction(()=>!document.getElementById('pfwait')&&document.querySelector('.pfframe'));
    ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),N+v+' fits with up to 3');await p.shot('3-'+v,'.ritem:has(.sbs)')}
  const W3=await word('three-'+size);ok(W3.slice(0,W3.length/2).sort().join('#')===pairs(t3),N+'Word matches with up to 3',JSON.stringify(W3));
  if(size==='pc'){await T(`(async()=>printDoc(await pdfHTML(await DB.get('inspections','demo-insp-2'))))()`);await p.waitForTimeout(500);await p.pdf({path:`${OUT}/three.pdf`,preferCSSPageSize:true});await p.evaluate(()=>dispatchEvent(new Event('afterprint')))}
  await setT(`t.sections[0].sbs=1`);
  /* "Comment beside the heading" off, and a section printed as a table */
  await setT(`t.design={...t.design,runin:false}`);const u=await rep('sb0');ok(u.o.Electric.length===2&&u.o.Electric[1].includes(' | '),N+'with comments under the heading both rows share the line under it',JSON.stringify(u.o.Electric));
  await setT(`t.sections[0].table=true`);const tb=await T(`(async()=>{const d=document.createElement('div');d.innerHTML=(await pdfHTML(await DB.get('inspections','demo-insp-2'))).html;return [...d.querySelectorAll('[data-sid="sb0"] .ptbl .sbs')].map(x=>[...x.children].map(c=>c.textContent.replace(/\\s+/g,' ').trim()).join(' | '))})()`);
  ok(tb.length>=3&&tb.some(x=>x.startsWith('Adequate Flow')),N+'sections printed as a table too',JSON.stringify(tb));const WT=await word('table-'+size);ok(WT.length===tb.length*2,N+'and in Word',WT.join('#'));
  await p.context().close()}
await done();
