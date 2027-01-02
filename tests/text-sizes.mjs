// Text size of each part of the report (section, item, row, row options, comment, each label, always-in-report) per template, and of single lines or words of an
// always-in-report comment: the design screen, Edit template's box, PDF, Proofread & edit and Word.
// Run: node build-beta.mjs && node tests/text-sizes.mjs   (SHOTS=<folder> also saves screenshots, the PDF and the Word file)
import fs from 'node:fs';import {execFileSync} from 'node:child_process';import {start} from './_app.mjs';
const {open,ok,done}=await start(),SHOTS=process.env.SHOTS||'',OUT=SHOTS||'/tmp/text-sizes';fs.mkdirSync(OUT,{recursive:true});
for(const size of process.env.SIZE?[process.env.SIZE]:['phone','tablet','pc']){const p=await open(size),T=p.T,N=size+': ';
  await T(`(async()=>{window.print=()=>{};localSet('colorhint','1');const i=await DB.get('inspections','demo-insp-2'),t=(await DB.all('templates')).find(x=>x.name===i.templateName);
    t.locked=false;t.design={...designFrom(t),runin:true};delete t.design.tsz;t.lbls=LBL0().map(x=>({...x,id:x.k}));const ref=()=>({id:'rf1',caption:'First line\\nSecond line\\nThird line'});
    const it=k=>({id:'e'+k,name:'Electric',rating:'',mat:[],mats:[],comments:[],photos:[],mrows:[{id:'o',name:'Outlets',opts:['Three-prong']},{id:'l',name:'Lights',opts:['LED']}],msel:{o:['Three-prong'],l:['LED']},notes:'Typed note.',
      picked:[{id:'p1'+k,text:'Plain comment.',mg:'l|*'},{id:'p2'+k,text:'Safety comment.',label:'safety',...sty(t.lbls.find(l=>l.k==='safety'))},{id:'p3'+k,text:'Made large.',sz:'L'}]});
    i.sections=[{id:'s0',name:'Kitchen',base:'Kitchen',photos:[],items:[it(0)],refs:[ref()]},{id:'s1',name:'Attic',base:'Attic',photos:[],items:[it(1)],refs:[]}];i.phsz={};await DB.put('inspections',i);
    t.sections=[{id:'t0',name:'Kitchen',items:[{id:'ti0',name:'Electric',comments:[]}],refs:[ref()]},{id:'t1',name:'Attic',table:true,items:[{id:'ti1',name:'Electric',comments:[]}]}];await DB.put('templates',t);window.__t=t.id})()`);
  /* Size in points of a piece of text in the PDF's pages */
  const WANT=['Kitchen','Electric','Outlets:','Three-prong','Plain comment.','Safety comment.','Made large.','Typed note.','First line','Second line','Third line'];
  const rep=()=>T(`(async()=>{const r=await pdfHTML(await DB.get('inspections','demo-insp-2')),d=document.createElement('div');d.style.cssText='position:absolute;left:0;top:0;width:682px';d.innerHTML=r.html;document.body.append(d);
    const o={};for(const [n,sid] of [['','s0'],['tbl ','s1']]){const w=document.createTreeWalker(d.querySelector('[data-sid="'+sid+'"]'),4);while(w.nextNode()){const x=w.currentNode,f=${JSON.stringify(WANT)}.find(q=>x.data.trim().startsWith(q));if(f&&!(n+f in o))o[n+f]=Math.round(parseFloat(getComputedStyle(x.parentElement).fontSize)*.75*10)/10}}d.remove();return o})()`);
  const a=await rep();ok(a['Outlets:']===11&&a['Plain comment.']===11&&a['First line']===11&&a['Made large.']===13.2,N+'nothing set: prints as before',JSON.stringify(a));
  /* From Edit template straight to the sizes */
  const edit=()=>T(`(async()=>{S.tpl=JSON.parse(JSON.stringify(await DB.get('templates',__t)));S.stack=[{view:'home',sec:0}];S.view='tpl';OPEN.add('tref_t0');await render()})()`);
  await edit();await p.locator('[data-a="design"][data-to]').click();await p.locator('#dz-sizes').waitFor();await p.waitForTimeout(300);
  ok(await p.evaluate(()=>{const r=document.getElementById('dz-text').getBoundingClientRect();return r.top>-5&&r.top<innerHeight/2}),N+'the button opens the sizes');
  ok((await p.locator('[data-tsz]').count())===10,N+'six parts and four labels');ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),N+'nothing runs off the side');
  const type=async(l,v)=>{await l.fill(String(v));await l.press('Enter')};const SET={sec:20,item:16,row:14,opt:9.5,cmt:10.5,'l:safety':18,ref:8};for(const [k,v] of Object.entries(SET)){await type(p.locator(`[data-tsz="${k}"]`),v);await p.waitForTimeout(150)}
  /* Typing: halves only, a wrong size is refused, empty = Auto, and the next box tapped stays ready */
  ok(await T(`[TSZ.num('10.5'),TSZ.num('10,5'),TSZ.num('10.3 pt'),TSZ.num(''),TSZ.num('abc'),TSZ.num('1.0.5'),TSZ.num('500')].join('|')`)==='10.5|10.5|10.5|0|||',N+'typed sizes are read right');
  {const l=p.locator('[data-tsz="row"]'),n=p.locator('[data-tsz="opt"]');await l.fill('900');await l.press('Enter');await p.waitForTimeout(150);ok(await l.inputValue()==='14',N+'a size that makes no sense is refused');
   await l.fill('13.5');await n.click();await p.waitForTimeout(400);ok(await T(`S.tpl.design.tsz.row`)===13.5&&await p.evaluate(()=>document.activeElement.dataset.tsz)==='opt',N+'tapping the next box saves and stays there');
   await p.keyboard.type('8.5');await p.keyboard.press('Tab');await p.waitForTimeout(300);ok(await T(`S.tpl.design.tsz.opt`)===8.5,N+'typing there replaces the old size');
   await l.fill('');await l.press('Enter');await p.waitForTimeout(200);ok(await T(`S.tpl.design.tsz.row===undefined`)&&/^Auto \d/.test(await l.getAttribute('placeholder')),N+'an empty box is Auto');
   await l.press('ArrowUp');ok(await l.inputValue()==='11.5',N+'the up arrow adds a half');await type(l,14);await p.waitForTimeout(150);await type(n,9.5);await p.waitForTimeout(150)}
  ok(await p.evaluate(()=>{const b=document.querySelector('#dzprev .paper:last-child .rband');return Math.abs(parseFloat(getComputedStyle(b).fontSize)-20*1.18)<.1}),N+'the preview follows');
  /* Font and color of sections, items and rows, beside their size */
  ok((await p.locator('#dz-sizes [data-a="hsedit"]').count())===4,N+'section, item, row and row options have a style button');
  const style=async(loc,col,font)=>{await loc.click();const d=p.locator('.overlay .dialog');await d.locator(`[data-col="${col}"]`).click();await d.locator(`[data-font="${font}"]`).click();await d.locator('button.primary').click();await p.waitForTimeout(250)};
  await style(p.locator('#dz-sizes [data-k="rowHead"]'),'blue','Georgia');await style(p.locator('#dz-sizes [data-k="itemHead"]'),'green','Arial');await style(p.locator('#dz-sizes [data-k="optHead"]'),'purple','Verdana');
  ok(await p.evaluate(()=>{const c=getComputedStyle([...document.querySelectorAll('#dzprev .ropt')].find(x=>/^Three-prong/.test(x.textContent)));return c.color==='rgb(106, 63, 160)'&&/Verdana/.test(c.fontFamily)&&c.fontWeight==='400'&&Math.abs(parseFloat(c.fontSize)-9.5*1.18)<.1}),N+'row options too, and they stay plain until Bold is picked');
  ok(await p.evaluate(()=>{const r=[...document.querySelectorAll('#dzprev .rrow')].find(x=>x.textContent==='Outlets:'),c=getComputedStyle(r);return c.color==='rgb(31, 95, 168)'&&/Georgia/.test(c.fontFamily)&&Math.abs(parseFloat(c.fontSize)-14*1.18)<.1}),N+'the row name has its font, color and size in the preview');
  ok((await p.locator('[data-tsz="row"]').inputValue())==='14',N+'a new color leaves the size alone');
  await p.shot('1-sizes','#dz-sizes');if(SHOTS)await p.shot('2-preview','#dzprev .paper:last-child');
  await p.locator('[data-a="dzsave"]').first().click();await p.waitForTimeout(700);const srt=o=>JSON.stringify(Object.entries(o).sort());ok(srt(await T(`(async()=>(await DB.get('templates',__t)).design.tsz)()`))===srt(SET),N+'Save design keeps them');
  const b=await rep(),W={Kitchen:20,Electric:16,'Outlets:':14,'Three-prong':9.5,'Plain comment.':10.5,'Safety comment.':18,'Made large.':12.6,'Typed note.':10.5,'First line':8};
  ok(Object.entries(W).every(([k,v])=>b[k]===v),N+'each part prints at its own size',JSON.stringify(b));ok(['Electric','Outlets:','Three-prong','Plain comment.','Safety comment.','Typed note.'].every(k=>b['tbl '+k]===W[k]),N+'also in a section printed as a table',JSON.stringify(b));
  /* A label's Aa button has no text size; a Large picked there before stays and prints as it did (Jacob 2027-01-02) */
  await edit();await T(`(async()=>{labelsOf(S.tpl).find(l=>l.k==='maint').sz='L';OPEN.add('tlbl');await render()})()`);
  await p.locator('[data-a="tlstyle"]').first().click();{const d=p.locator('.overlay .dialog');ok(await d.locator('[data-sz]').count()===0&&/Text size is set in the template settings/.test(await d.innerText()),N+"a label's Aa has no text size");await p.shot('5-label','.overlay .dialog');
   await d.locator('[data-col="green"]').click();await d.locator('button.primary').click();await p.waitForTimeout(250)}
  ok(await T(`(()=>{const l=labelsOf(S.tpl).find(x=>x.k==='maint');return l.sz==='L'&&l.color==='green'&&!/font-size/.test(document.querySelector('[data-a="tlstyle"]').getAttribute('style'))&&TSZ.auto(designFrom(S.tpl),'l:'+l.k,l)===12.5})()`),N+'a size picked there earlier is kept');
  await p.locator('[data-a="tladd"]').click();ok(await p.locator('.overlay [data-sz]').count()===0,N+'nor has a new label');await p.locator('.overlay [data-x]').click();
  await p.locator('[data-a="dzstyle"]').first().click();ok(await p.locator('.overlay [data-sz]').count()===4,N+'other Aa boxes still have it');await p.locator('.overlay [data-x]').click();
  /* One section with its own row style; the other keeps the template's */
  await edit();ok(await p.locator('[data-a="hsedit"]').count()===0&&await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),N+'the heading styles are no longer in Edit template too');
  const rows=()=>T(`(async()=>{const r=await pdfHTML(await DB.get('inspections','demo-insp-2')),d=document.createElement('div');d.innerHTML=r.html;document.body.append(d);const o=['s0','s1'].map(k=>getComputedStyle([...d.querySelectorAll('[data-sid="'+k+'"] .rrow')].find(x=>x.textContent==='Outlets:')).color);d.remove();return o.join('|')})()`);
  ok(await rows()==='rgb(31, 95, 168)|rgb(31, 95, 168)',N+'the report prints rows in their color, also in a table',await rows());
  await p.locator('[data-a="shsedit"][data-k="rhs"]').nth(1).click();await p.locator('.overlay [data-col="red"]').click();await p.locator('.overlay button.primary').click();await p.waitForTimeout(250);await T(`DB.put('templates',S.tpl)`);
  ok(await rows()==='rgb(31, 95, 168)|rgb(192, 0, 0)',N+'a section can have its own row style',await rows());
  const opts=()=>T(`(async()=>{const r=await pdfHTML(await DB.get('inspections','demo-insp-2')),d=document.createElement('div');d.innerHTML=r.html;document.body.append(d);const o=['s0','s1'].map(k=>getComputedStyle([...d.querySelectorAll('[data-sid="'+k+'"] .ropt')].find(x=>/^Three/.test(x.textContent))).color);d.remove();return o.join('|')})()`);
  await p.locator('[data-a="shsedit"][data-k="ohs"]').nth(1).click();await p.locator('.overlay [data-col="red"]').click();await p.locator('.overlay button.primary').click();await p.waitForTimeout(250);await T(`DB.put('templates',S.tpl)`);
  ok(await opts()==='rgb(106, 63, 160)|rgb(192, 0, 0)',N+'row options print in their color, and a section can have its own',await opts());
  /* One line, then one word, in the always-in-report box */
  await edit();const box=p.locator('[data-rteed="sr:0:0"]'),sel=p.locator('[data-rtesize="sr:0:0"]');await box.scrollIntoViewIfNeeded();
  const caret=(l,from,to)=>p.evaluate(([l,from,to])=>{const ed=document.querySelector('[data-rteed="sr:0:0"]'),w=document.createTreeWalker(ed.children[l],4);w.nextNode();ed.focus();getSelection().setBaseAndExtent(w.currentNode,from,w.currentNode,to)},[l,from,to]);
  const caps=()=>T(`S.tpl.sections[0].refs[0].capR.map(q=>q.map(r=>[r.t,r.pt||0]))`);
  await caret(1,3,3);await p.waitForTimeout(100);await type(sel,'18');await p.waitForTimeout(100);ok(JSON.stringify(await caps())==='[[["First line",0]],[["Second line",18]],[["Third line",0]]]',N+'a tap in a line sizes that line only',JSON.stringify(await caps()));
  await caret(2,0,5);await p.waitForTimeout(100);await type(sel,'12,5 pt');await p.waitForTimeout(100);ok(JSON.stringify(await caps())==='[[["First line",0]],[["Second line",18]],[["Third",12.5],[" line",0]]]',N+'selected words get their own size',JSON.stringify(await caps()));
  await caret(1,2,2);await p.waitForTimeout(150);ok((await sel.inputValue())==='18',N+'the box shows the size of the line');await p.shot('3-line-size','[data-rtewrap="sr:0:0"]');
  /* typing goes on in the line's size, and a new size replaces the old one */
  await p.keyboard.press('End');await p.keyboard.type(' more');ok(JSON.stringify((await caps())[1])==='[["Second line more",18]]',N+'typing keeps the size',JSON.stringify(await caps()));
  await sel.fill('17.5');await p.locator('[data-rteed="sr:0:0"] div').nth(2).click();await p.waitForTimeout(150);ok(JSON.stringify((await caps())[1])==='[["Second line more",17.5]]'&&!/17/.test(JSON.stringify((await caps())[2])),N+'typing a size and tapping another line sizes the first one',JSON.stringify(await caps()));
  await caret(1,2,2);await p.waitForTimeout(100);await type(sel,'');await p.waitForTimeout(100);ok(JSON.stringify((await caps())[1])==='[["Second line more",0]]',N+'Size: normal takes it off',JSON.stringify(await caps()));
  await caret(1,0,0);await p.waitForTimeout(100);await type(sel,'20');await p.waitForTimeout(100);
  await T(`(async()=>{await rerender()})()`);ok(JSON.stringify((await caps())[1])==='[["Second line more",20]]'&&await p.evaluate(()=>Math.abs(parseFloat(getComputedStyle(document.querySelector('[data-rteed="sr:0:0"] div:nth-child(2) span')).fontSize)-20*1.18)<.1),N+'still there when the screen is drawn again');
  await T(`(async()=>{await DB.put('templates',S.tpl);const i=await DB.get('inspections','demo-insp-2');i.sections[0].refs=JSON.parse(JSON.stringify(S.tpl.sections[0].refs));await DB.put('inspections',i)})()`);
  const c=await rep();ok(c['First line']===8&&c['Second line']===20,N+'the report prints each line at its size',JSON.stringify(c));
  /* What is picked last wins: a new Large in the Aa box of the headings */
  ok(await T(`(()=>{const D={tsz:{sec:20,item:16}};tszDrop(D,'sec','','');const k=D.tsz.sec;tszDrop(D,'sec','','L');return k===20&&!D.tsz.sec&&D.tsz.item===16})()`),N+'a new Small / Large takes the place of the points');
  await T(`(async()=>{S.insp=await DB.get('inspections','demo-insp-2');S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.view='proof';await render()})()`);await p.waitForFunction(()=>!document.getElementById('pfwait')&&document.querySelector('.pfframe'));await p.shot('4-report','[data-sid="s0"]');
  ok(await p.evaluate(()=>{const s=[...document.querySelectorAll('[data-sid="s0"] span')].find(x=>x.textContent.startsWith('Safety'));return Math.abs(parseFloat(getComputedStyle(s||document.querySelector('[data-sid="s0"] .ctext')).fontSize)-24)<.2||[...document.querySelectorAll('[data-sid="s0"] .ctext')].some(x=>x.textContent.startsWith('Safety')&&Math.abs(parseFloat(getComputedStyle(x).fontSize)-24)<.2)}),N+'Proofread & edit too');
  if(size==='pc'){
    await T(`(async()=>printDoc(await pdfHTML(await DB.get('inspections','demo-insp-2'))))()`);await p.waitForTimeout(500);await p.pdf({path:`${OUT}/report.pdf`,preferCSSPageSize:true});await p.evaluate(()=>dispatchEvent(new Event('afterprint')));
    const w=await T(`(async()=>{const i=await DB.get('inspections','demo-insp-2');let bl;const was=saveBlob;saveBlob=async(n,b)=>{bl=b};try{await exportWord(i)}finally{saveBlob=was}const a=new Uint8Array(await bl.arrayBuffer());let s='';for(let k=0;k<a.length;k+=8192)s+=String.fromCharCode(...a.subarray(k,k+8192));return btoa(s)})()`);
    fs.writeFileSync(`${OUT}/report.docx`,Buffer.from(w,'base64'));const x=execFileSync('unzip',['-p',`${OUT}/report.docx`,'word/document.xml'],{maxBuffer:1e9}).toString();
    const sz=t=>(x.match(/<w:r>(?:(?!<\/w:r>).)*<\/w:r>/gs)||[]).filter(r=>r.includes('>'+t)||r.includes('>  '+t)).map(r=>+(r.match(/<w:sz w:val="(\d+)"/)||[])[1]/2||11);
    /* the section's name also stands in the summary's list */
    {const r=(x.match(/<w:r>(?:(?!<\/w:r>).)*>Outlets:<\/w:t><\/w:r>/gs)||[]);ok(r.length===2&&r.every(q=>/w:ascii="Georgia"/.test(q))&&/1F5FA8/.test(r[0])&&/C00000/.test(r[1]),N+'Word: rows with their font and color',r.join('\n'));
     const o=(x.match(/<w:r>(?:(?!<\/w:r>).)*>Three-prong[^<]*<\/w:t><\/w:r>/gs)||[]);ok(o.length===2&&o.every(q=>/w:ascii="Verdana"/.test(q)&&!/<w:b\/>/.test(q))&&/6A3FA0/.test(o[0])&&/C00000/.test(o[1]),N+'Word: row options with their font and color',o.join('\n'))}
    for(const [t,v] of Object.entries({...W,'Made large.':12.5/* Word only has half points */,'Second line':20,Third:12.5}))ok(sz(t).length&&(t==='Kitchen'?sz(t).includes(v):sz(t).every(q=>q===v)),N+`Word: "${t}" is ${v} pt`,JSON.stringify(sz(t)))}
  await p.context().close()}
await done();
