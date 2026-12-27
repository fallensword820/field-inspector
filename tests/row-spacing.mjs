// Row spacing (Report design & layout): Tight / Normal / Roomy between items and between the rows inside an item, on the screen, in the PDF and in Word.
// Run: node build-beta.mjs && node tests/row-spacing.mjs   (SHOTS=<folder> also saves screenshots, PDFs and Word files)
import fs from 'node:fs';import {execFileSync} from 'node:child_process';import {start} from './_app.mjs';
const {open,ok,done}=await start(),SHOTS=process.env.SHOTS||'',OUT=SHOTS||'/tmp/row-spacing';fs.mkdirSync(OUT,{recursive:true});
for(const size of process.env.SIZE?[process.env.SIZE]:['phone','tablet','pc']){const p=await open(size),T=p.T,N=size+': ';
  /* Two sections: items with a material row, comments (one with bullets) and notes; the second one prints as a table */
  await T(`(async()=>{window.print=()=>{};localSet('colorhint','1');const i=await DB.get('inspections','demo-insp-2'),A=['Roof covering','Flashing','Gutters and downspouts','Ventilation','Chimney'];
    const mk=(k,name)=>({id:'sec'+k,name,base:name,photos:[],items:A.map((nm,j)=>({id:'it'+k+j,name:nm,rating:'',mat:['Architectural shingle'],notes:j%2?'South slope, above the garage.':'',photos:[],comments:[],
      picked:[{id:'p'+k+j+'a',text:'Functional at the time of inspection.',color:'green'},{id:'p'+k+j+'b',text:'Lifted or missing shingles noted. Recommend repair by a licensed roofer.',color:'red'},{id:'p'+k+j+'c',text:'Recommend further evaluation.',color:'blue'}]}))});
    i.sections=[mk(0,'Roof'),mk(1,'Attic')];i.phsz={};await DB.put('inspections',i);S.insp=i;const t=(await DB.all('templates')).find(x=>x.name===i.templateName);t.locked=false;t.design={...designFrom(t)};{const x=t.sections.find(x=>x.name==='Attic');if(x)x.table=true;else t.sections.push({id:'spx',name:'Attic',items:[],table:true})}delete t.design.spI;delete t.design.spR;await DB.put('templates',t);window.__t=t.id})()`);
  const setD=o=>T(`(async()=>{const t=await DB.get('templates',__t);t.design={...t.design,...${JSON.stringify(o)}};await DB.put('templates',t)})()`);
  /* Space between items, between the rows of an item, and row heights in the table */
  const rep=()=>T(`(async()=>{const r=await pdfHTML(await DB.get('inspections','demo-insp-2')),d=document.createElement('div');d.style.cssText='position:absolute;left:0;top:0;width:682px;zoom:'+1/(parseFloat(getComputedStyle(document.documentElement).zoom)||1);d.innerHTML=r.html;document.body.append(d);
    const R=e=>e.getBoundingClientRect(),I=[...d.querySelectorAll('[data-sid="sec0"] .ritem')],C=[...I[1].children],o={item:R(I[1]).top-R(I[0]).bottom,row:Math.min(...C.slice(2).map((c,k)=>R(c).top-R(C[k+1]).bottom)),sec:R(d.querySelector('[data-sid="sec0"]')).height,tbl:R(d.querySelector('.ptbl')).height};d.remove();for(const k in o)o[k]=Math.round(o[k]*10)/10;return o})()`);
  const n0=await rep();ok(n0.item===10&&n0.row===7,N+'a template without the setting prints as before',JSON.stringify(n0));
  /* The settings card */
  await T(`(async()=>{S.tpl=JSON.parse(JSON.stringify(await DB.get('templates',__t)));S.stack=[{view:'home',sec:0},{view:'tpl',sec:0}];S.view='design';await render()})()`);await p.locator('#dz-spacing').waitFor();
  const btn=(k,v)=>p.locator(`#dz-spacing [data-k="${k}"][data-v="${v}"]`),pv=()=>p.evaluate(()=>{const I=[...document.querySelectorAll('#dzprev .ritem')].map(e=>e.getBoundingClientRect());return I[1].top-I[0].bottom}),on=()=>p.locator('#dz-spacing .on').allInnerTexts();
  ok((await on()).join()==='Normal,Normal',N+'starts on Normal');await p.shot('1-setting','#dz-spacing');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),N+'nothing runs off the side');
  const g=[];for(const v of ['S','M','L']){await btn('spI',v).click();await p.waitForTimeout(250);g.push(await pv())}ok(g[0]<g[1]&&g[1]<g[2],N+'the preview follows',g.join());
  await btn('spI','S').click();await p.waitForTimeout(250);await btn('spR','L').click();await p.waitForTimeout(250);ok((await on()).join()==='Tight,Roomy',N+'the two choices are separate');
  await p.locator('[data-a="dzsave"]').first().click();await p.waitForTimeout(700);
  ok(await T(`(async()=>{const d=(await DB.get('templates',__t)).design;return d.spI+d.spR})()`)==='SL',N+'Save design keeps it');
  /* Each choice on its own */
  await setD({spI:'S',spR:'M'});const a=await rep();await setD({spI:'L'});const b=await rep();await setD({spI:'M',spR:'S'});const c=await rep();await setD({spR:'L'});const d=await rep();
  ok(a.item===3&&b.item===20&&a.row===7&&b.row===7,N+'between items changes only that space',JSON.stringify([a,b]));ok(c.row===1&&d.row===14&&c.item===10&&d.item===10,N+'between rows changes only that space',JSON.stringify([c,d]));
  ok(a.tbl<n0.tbl&&b.tbl>n0.tbl&&c.tbl<n0.tbl&&d.tbl>n0.tbl,N+'sections printed as a table follow too',JSON.stringify([n0,a,b,c,d]));
  /* View report and Proofread & edit */
  await setD({spI:'L',spR:'L'});for(const v of ['report','proof']){await T(`(async()=>{S.insp=await DB.get('inspections','demo-insp-2');S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.view='${v}';await render()})()`);if(v==='proof')await p.waitForFunction(()=>!document.getElementById('pfwait')&&document.querySelector('.pfframe'));
    ok(await p.evaluate(()=>getComputedStyle([...document.querySelectorAll('.ritem')].at(-1)).rowGap)==='6px',N+v+' uses the setting')}
  for(const [n,v] of [['tight','S'],['normal','M'],['roomy','L']]){await setD({spI:v,spR:v});
    if(SHOTS){await T(`(async()=>{S.insp=await DB.get('inspections','demo-insp-2');S.view='proof';await render()})()`);await p.waitForFunction(()=>!document.getElementById('pfwait')&&document.querySelector('.pfframe'));await p.shot('2-'+n,'[data-sid="sec0"]')}
    if(size!=='pc')continue;
    await T(`(async()=>printDoc(await pdfHTML(await DB.get('inspections','demo-insp-2'))))()`);await p.waitForTimeout(500);await p.pdf({path:`${OUT}/${n}.pdf`,preferCSSPageSize:true});await p.evaluate(()=>dispatchEvent(new Event('afterprint')));
    const w=await T(`(async()=>{const i=await DB.get('inspections','demo-insp-2');let bl;const was=saveBlob;saveBlob=async(n,b)=>{bl=b};try{await exportWord(i)}finally{saveBlob=was}const a=new Uint8Array(await bl.arrayBuffer());let s='';for(let k=0;k<a.length;k+=8192)s+=String.fromCharCode(...a.subarray(k,k+8192));return btoa(s)})()`);
    fs.writeFileSync(`${OUT}/${n}.docx`,Buffer.from(w,'base64'));const x=execFileSync('unzip',['-p',`${OUT}/${n}.docx`,'word/document.xml'],{maxBuffer:1e9}).toString(),q=(x.match(/<w:p>(?:(?!<\/w:p>).)*Flashing/gs)||[]).find(y=>y.includes('w:before'))||'';
    const want={tight:['20','60'],normal:['80','200'],roomy:['160','400']}[n];ok(q.includes(`w:after="${want[0]}"`)&&q.includes(`w:before="${want[1]}"`),N+'Word, '+n,q)}
  await p.context().close()}
await done();
