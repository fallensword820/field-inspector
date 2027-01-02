// "Comment beside the heading": the picked type (Concrete) and then the first comment start on the heading line, in the report, the PDF, Proofread & edit and Word.
// Run: node build-beta.mjs && node tests/beside-heading.mjs   (SHOTS=<folder> also saves screenshots, the PDF and the Word file)
import fs from 'node:fs';import {execFileSync} from 'node:child_process';import {start} from './_app.mjs';
const {open,ok,done}=await start(),SHOTS=process.env.SHOTS||'',OUT=SHOTS||'/tmp/beside-heading';fs.mkdirSync(OUT,{recursive:true});
/* What the heading line says, and what prints under it */
const WANT={
  porch:['Front Porch Concrete - Showing signs of normal wear. Always keep it sloped to move water away from the home and foundation.',['Second comment.']],
  walk:['Walkway Gravel - Uneven in places.',[]],
  deck:['Deck Wood',[]],
  steps:['Steps Functional at the time of inspection.',[]],
  roof:['Roof Covering Covering: Asphalt shingles - Lifted shingles noted.',['Second roof comment.','Approx. age: 10 years - Mid life.','Condition: Average wear.','General roof comment.']],
  panel:['Main Panel Amperage: 200 - Main wire: Copper - Labels are missing.',[]],
  drive:['Driveway Asphalt',['They were:','Cracked','Heaved']],
  named:['Rail Metal rail is loose.',[]],
  /* No second period, question mark or dash */
  dot:['Patio Poured concrete - Cracked.',[]],quest:['Fence Wood? Could not tell.',[]],dash:['Gate Steel - sticks.',[]]};
for(const size of process.env.SIZE?[process.env.SIZE]:['phone','tablet','pc']){const p=await open(size),T=p.T,N=size+': ';
  await T(`(async()=>{window.print=()=>{};localSet('colorhint','1');const i=await DB.get('inspections','demo-insp-2'),C=(id,text,x={})=>({id,text,color:'blue',...x}),
    I=(id,name,mat,picked,x={})=>({id,name,rating:'',mat,mats:mat,notes:'',photos:[],comments:[],picked,...x});
    i.sections=[{id:'bh0',name:'Exterior',base:'Exterior',photos:[],items:[
      I('porch','Front Porch',['Concrete'],[C('a1','Showing signs of normal wear. Always keep it sloped to move water away from the home and foundation.',{mg:'m|Concrete'}),C('a2','Second comment.',{mg:'m|Concrete'})]),
      I('walk','Walkway',['Gravel'],[C('b1','Uneven in places.')]),I('deck','Deck',['Wood'],[]),I('steps','Steps',[],[C('c1','Functional at the time of inspection.',{b:true})]),
      I('roof','Roof Covering',['Asphalt shingles'],[C('d1','Lifted shingles noted.',{mg:'m|Asphalt shingles'}),C('d2','Second roof comment.',{mg:'m|Asphalt shingles'}),C('d3','Mid life.',{mg:'age|10 years'}),C('d4','Average wear.',{mg:'cond|*'}),C('d5','General roof comment.')],{matName:'Covering',mrows:[{id:'age',name:'Approx. age',opts:['10 years']},{id:'cond',name:'Condition',opts:[]}],msel:{age:['10 years']}}),
      I('panel','Main Panel',['200'],[C('e1','Labels are missing.')],{matName:'Amperage',mrows:[{id:'w',name:'Main wire',opts:['Copper']}],msel:{w:['Copper']}}),
      I('drive','Driveway',['Asphalt'],[C('f1','They were:',{mg:'m|Asphalt',lead:true}),C('f2','Cracked',{mg:'m|Asphalt',under:'f1'}),C('f3','Heaved',{mg:'m|Asphalt',under:'f1'})]),
      I('named','Rail',['Metal'],[C('g1','Metal rail is loose.',{mg:'m|Metal'})]),
      I('dot','Patio',['Poured concrete.'],[C('h1','Cracked.',{mg:'m|Poured concrete.'})]),I('quest','Fence',['Wood?'],[C('j1','Could not tell.',{mg:'m|Wood?'})]),I('dash','Gate',['Steel'],[C('k1','- sticks.',{mg:'m|Steel'})])]}];
    i.phsz={};await DB.put('inspections',i);S.insp=i;const t=(await DB.all('templates')).find(x=>x.name===i.templateName);t.locked=false;t.design={...designFrom(t),runin:true,itemHead:{b:true,color:'#FFFFFF',hl:'#333333'}};await DB.put('templates',t);window.__t=t.id})()`);
  const setD=o=>T(`(async()=>{const t=await DB.get('templates',__t);t.design={...t.design,...${JSON.stringify(o)}};await DB.put('templates',t)})()`);
  const rep=()=>T(`(async()=>{const r=await pdfHTML(await DB.get('inspections','demo-insp-2')),d=document.createElement('div');d.innerHTML=r.html;const q=x=>x.textContent.replace(/\\s+/g,' ').trim(),o={};
    for(const e of d.querySelectorAll('[data-sid="bh0"] .ritem')){const h=e.querySelector('.rhead');if(h)o[q(h.firstElementChild)]=[q(h),[...e.children].filter(x=>x!==h).flatMap(x=>x.tagName==='UL'?[...x.children].map(q):[q(x)]).filter(Boolean)]}return o})()`);
  const check=(R,how)=>{for(const [k,w] of Object.entries(WANT)){const g=Object.values(R).find(x=>x[0]===w[0]);ok(g&&JSON.stringify(g[1])===JSON.stringify(w[1]),N+how+': '+k,JSON.stringify(g||Object.values(R).map(x=>x[0])))}};
  check(await rep(),'report');
  /* Same line on the real screen */
  for(const v of ['report','proof']){await T(`(async()=>{S.insp=await DB.get('inspections','demo-insp-2');S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.view='${v}';await render()})()`);if(v==='proof')await p.waitForFunction(()=>!document.getElementById('pfwait')&&document.querySelector('.pfframe'));
    const y=await p.evaluate(()=>{const h=[...document.querySelectorAll('.rhead')].find(x=>x.textContent.includes('Front Porch')),t=[...h.children].map(c=>c.getClientRects()[0]);return {n:t.length,same:t.every(r=>r.top<t[0].bottom-2&&r.bottom>t[0].top+2),right:t.every((r,k)=>!k||r.left>t[k-1].left)}});
    ok(y.n===3&&y.same&&y.right,N+v+': name, type and comment sit on one line, left to right',JSON.stringify(y));await p.shot(v,'.ritem:has(.rhead)')}
  /* The other settings */
  await setD({order:['head','cmt','mat','notes','photos']});let R=await rep();ok(R.Walkway[0]==='Walkway Uneven in places.'&&R.Walkway[1].join()==='Gravel',N+'comments set before types keep that order',JSON.stringify(R.Walkway));
  await setD({order:['head','mat','cmt','notes','photos'],runin:false});R=await rep();ok(R['Front Porch'][0]==='Front Porch'&&R['Front Porch'][1].length===2&&R.Steps[0]==='Steps'&&R.Rail[1].join()==='Metal rail is loose.',N+'"Comment under the heading" is unchanged',JSON.stringify([R['Front Porch'],R.Rail]));
  /* A section printed as a table: a comment that starts with the type's own name was left out of the report */
  await T(`(async()=>{const t=await DB.get('templates',__t);t.sections.push({id:'bhx',name:'Exterior',items:[],table:true});await DB.put('templates',t)})()`);
  ok(await T(`(async()=>{const d=document.createElement('div');d.innerHTML=(await pdfHTML(await DB.get('inspections','demo-insp-2'))).html;return /Concrete\\s- Showing signs/.test(d.textContent)})()`),N+'table section: a dash after the option');
  ok(await T(`(async()=>(await pdfHTML(await DB.get('inspections','demo-insp-2'))).html.includes('Metal rail is loose.'))()`),N+'table section keeps a comment that starts with the type');
  await T(`(async()=>{const t=await DB.get('templates',__t);t.sections=t.sections.filter(x=>x.id!=='bhx');await DB.put('templates',t)})()`);
  await setD({runin:true});
  if(size==='pc'){await T(`(async()=>printDoc(await pdfHTML(await DB.get('inspections','demo-insp-2'))))()`);await p.waitForTimeout(500);await p.pdf({path:`${OUT}/report.pdf`,preferCSSPageSize:true});await p.evaluate(()=>dispatchEvent(new Event('afterprint')));
    const w=await T(`(async()=>{const i=await DB.get('inspections','demo-insp-2');let bl;const was=saveBlob;saveBlob=async(n,b)=>{bl=b};try{await exportWord(i)}finally{saveBlob=was}const a=new Uint8Array(await bl.arrayBuffer());let s='';for(let k=0;k<a.length;k+=8192)s+=String.fromCharCode(...a.subarray(k,k+8192));return btoa(s)})()`);
    fs.writeFileSync(`${OUT}/report.docx`,Buffer.from(w,'base64'));const x=execFileSync('unzip',['-p',`${OUT}/report.docx`,'word/document.xml'],{maxBuffer:1e9}).toString();
    const P=(x.match(/<w:p[ >].*?<\/w:p>/gs)||[]).map(y=>[...y.matchAll(/<w:t[^>]*>([^<]*)</g)].map(m=>m[1]).join('').replace(/\s+/g,' ').trim()).filter(Boolean);
    for(const [k,w2] of Object.entries(WANT)){const j=P.indexOf(w2[0]);ok(j>=0&&w2[1].every((t,n)=>P[j+1+n]===t),N+'Word: '+k,JSON.stringify(P.slice(Math.max(j,0),j<0?40:j+6)))}}
  await p.context().close()}
await done();
