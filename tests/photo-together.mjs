// Photos of a section stay together: when the photos meant for the section's page don't fit under its text, they go on the photo page, never alone at the top of a page.
// Tries many lengths of text, with sections on their own page and sections that run together, and looks at the pages Proofread & edit shows.
// Run: node build-beta.mjs && node tests/photo-together.mjs   (SHOTS=<folder> also saves screenshots, SIZE=phone|tablet|pc for one size)
import fs from 'node:fs';import {execFileSync} from 'node:child_process';import {start} from './_app.mjs';
const {open,ok,done}=await start(),SHOTS=process.env.SHOTS||'';
for(const size of process.env.SIZE?[process.env.SIZE]:['phone','tablet','pc']){const p=await open(size),T=p.T,N=size+': ';
  await T(`(async()=>{localSet('colorhint','1');let n=0;const mk=async()=>{const c=document.createElement('canvas');c.width=1280;c.height=960;const g=c.getContext('2d');n++;g.fillStyle='hsl('+n*67%360+' 35% 70%)';g.fillRect(0,0,1280,960);g.fillStyle='#24384d';g.font='bold 260px sans-serif';g.fillText('#'+n,440,570);
      const id='tg'+n;await DB.put('photos',{id,blob:await new Promise(r=>c.toBlob(r,'image/jpeg',.8)),inspectionId:'demo-insp-2'});return id};
    const ph=[];for(let k=0;k<4;k++)ph.push(await mk());window.__tg=ph;
    /* layout: own (every section starts a page) or together. lines: text in the electrical section. before: text in the section above it */
    window.__set=async(own,before,lines,count=4)=>{const i=await DB.get('inspections','demo-insp-2'),it=(id,name,k)=>({id,name,rating:'S',picked:[{id:id+'p',text:'No defects were observed during my inspection.',color:'green'}],notes:Array(k).fill('Inspection note line.').join('\\n'),photos:[],comments:[]});
      const many=(id,k)=>{const L=[];for(let j=0;k>0;j++,k-=4)L.push(it(id+j,'Item '+(j+1),Math.min(4,k)));return L};
      i.phsz={};i.sections=[{id:'tgA',name:'Plumbing',base:'Plumbing',np:true,items:many('a',before),photos:[]},{id:'tgB',name:'Electrical Service',base:'Electrical Service',np:own,items:many('b',lines),photos:ph.slice(0,count)},{id:'tgC',name:'Attic',base:'Attic',np:own,items:many('c',8),photos:[]}];
      await DB.put('inspections',i);S.insp=i;S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.view='proof';await render()};
    /* What stands on each page: the photos under the text and the photos on the photo page */
    window.__look=()=>{const s=document.querySelector('[data-sid="tgB"]'),g=s.querySelector(':scope > .phgrid,:scope > .rgrid'),pg=[...s.querySelectorAll('.phpage')],q=document.getElementById('pfsheet'),z=q.offsetWidth/q.getBoundingClientRect().width;
      return {text:g?g.querySelectorAll('img').length:0,h:g?Math.round(g.querySelector('img').getBoundingClientRect().height*z):0,alone:!!g&&g.previousElementSibling.classList.contains('pfgap'),rest:pg.map(x=>x.querySelectorAll('img').length),hs:pg.flatMap(x=>[...x.querySelectorAll('img')].map(i=>Math.round(i.getBoundingClientRect().height*z)))}}})()`);
  const look=async(...a)=>{await T(`__set(${a.join()})`);await p.waitForFunction(()=>!document.getElementById('pfwait')&&document.querySelector('.pfframe'));return T('__look()')};
  const runs=size==='pc'?[[true,4],[false,10],[false,38]]:[[false,38]];
  for(const [own,before] of runs){const bad=[],seen=new Set();for(let l=2;l<=(own?80:44);l+=size==='pc'?1:3){const r=await look(own,before,l);const good=!r.alone&&(r.text===4&&!r.rest.length||r.text===2&&r.rest.join()==='2'||r.text===0&&r.rest.join()==='4');seen.add(r.text);if(!good)bad.push([l,JSON.stringify(r)])}
    ok(!bad.length,`${N}${own?'section on its own page':'sections run together ('+before+' lines above)'}: the 4 photos stand in whole rows, never alone at the top of a page`,bad.length+' '+bad.slice(0,4).join(' | '));ok([0,2,4].filter(k=>seen.has(k)).length>1,N+'more than one layout came up',[...seen].join())}
  /* The case from Jacob's report: sections run together and there is no room under the electrical text */
  const r=await look(false,10,11);ok(r.text===0&&r.rest.join()==='4'&&Math.max(...r.hs)-Math.min(...r.hs)<=1,N+'all 4 photos share one page at the same height',JSON.stringify(r));
  await p.shot('4-photos-one-page','[data-sid="tgB"] .phpage');
  /* 2 photos have no photo page: they stay with the section */
  const two=await T('__set(false,10,11,2)').then(()=>p.waitForFunction(()=>!document.getElementById('pfwait')&&document.querySelector('.pfframe'))).then(()=>T('__look()'));ok(two.text===2&&!two.rest.length,N+'2 photos in sections that run together get no photo page',JSON.stringify(two));
  if(size==='pc'){const dir=SHOTS||'/tmp/photo-together';fs.mkdirSync(dir,{recursive:true});await look(false,10,11);
    await T(`(async()=>{window.print=()=>{};await printDoc(await pdfHTML(await DB.get('inspections','demo-insp-2')))})()`);await p.waitForTimeout(700);
    await p.pdf({path:dir+'/report.pdf',preferCSSPageSize:true,printBackground:true});await p.evaluate(()=>dispatchEvent(new Event('afterprint')));
    const L=execFileSync('pdfimages',['-list',dir+'/report.pdf']).toString().split('\n').slice(2).map(x=>x.trim().split(/\s+/)).filter(x=>x[3]==='1280'&&x[4]==='960').map(x=>x[0]);ok(L.length===4&&new Set(L).size===1,N+'the PDF has the 4 photos on one page',L.join());
    const w=await T(`(async()=>{const i=await DB.get('inspections','demo-insp-2');let bl;const was=saveBlob;saveBlob=async(n,b)=>{bl=b};try{await exportWord(i)}finally{saveBlob=was}const a=new Uint8Array(await bl.arrayBuffer());let s='';for(let k=0;k<a.length;k+=8192)s+=String.fromCharCode(...a.subarray(k,k+8192));return btoa(s)})()`);
    fs.writeFileSync(dir+'/report.docx',Buffer.from(w,'base64'));const xml=execFileSync('unzip',['-p',dir+'/report.docx','word/document.xml'],{maxBuffer:1e9}).toString(),at=xml.indexOf('Electrical Service'),end=xml.lastIndexOf('Attic'),pics=x=>(x.match(/<pic:pic /g)||[]).length,block=xml.slice(at,end);
    ok(at>0&&end>at&&pics(block)===4&&!xml.includes('Electrical Service photos'),N+'Word has the 4 photos together, without a title above them',[at,end,pics(block)].join());
    /* Kept whole: the paragraphs of the first row say "keep with next" */
    ok((block.slice(block.indexOf('<w:tbl>')).split('</w:tbl>')[0].match(/<w:keepNext/g)||[]).length>=2,N+'Word keeps the photos of a photo page together')}
  await p.context().close()}
await done();
