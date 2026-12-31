// Left, center or right for each line of the overview page and for its title: per template and per inspection type, in the PDF, Word and Proofread & edit.
// Run: node build-beta.mjs && node tests/line-align.mjs   (SHOTS=<folder> also saves screenshots, the PDF and the Word file)
import fs from 'node:fs';import {execFileSync} from 'node:child_process';import {start} from './_app.mjs';
const {open,ok,done}=await start(),SHOTS=process.env.SHOTS||'',OUT=SHOTS||'/tmp/line-align';fs.mkdirSync(OUT,{recursive:true});
for(const size of process.env.SIZE?[process.env.SIZE]:['phone','tablet','pc']){const p=await open(size),T=p.T,N=size+': ';
  await T(`(async()=>{window.print=()=>{};localSet('colorhint','1');const i=await DB.get('inspections','demo-insp-2');delete i.jobId;await DB.put('inspections',i);
    const t=(await DB.all('templates')).find(x=>x.name===i.templateName);t.locked=false;t.design={...DESIGN0,...(t.design||{}),walk:true,ovOn:true,ovIntro:true,propAt:'own'};
    t.overview={intro:'First line\\nSecond line\\nThird line',walkthrough:'Walk one\\nWalk two'};await DB.put('templates',t);window.__t=t.id})()`);
  /* tap a line in a box, then a button */
  const line=async(key,n)=>{const ed=p.locator(`[data-rteed="${key}"]`);await ed.scrollIntoViewIfNeeded();const l=ed.locator(':scope > div').nth(n),b=await l.boundingBox();await l.click({position:{x:Math.min(20,b.width/2),y:b.height/2}})};
  const tap=(key,k)=>p.locator(`[data-lalbar="${key}"] [data-lal="${k}"]`).click();
  const lit=key=>p.locator(`[data-lalbar="${key}"] .on`).evaluateAll(a=>a.map(x=>x.dataset.lal).join());
  /* the browser reports a moved cursor a moment after the tap: wait up to 2 seconds for the button */
  const litIs=async(key,k)=>{for(let n=0;n<40;n++){if(await lit(key)===k)return true;await p.waitForTimeout(50)}return false};
  const html=()=>T(`(async()=>{const r=await pdfHTML(await DB.get('inspections','demo-insp-2')),d=document.createElement('div');d.innerHTML=r.html;document.body.append(d);const g=(s)=>[...d.querySelectorAll(s)].map(x=>x.textContent.trim()+':'+getComputedStyle(x).textAlign.replace('start','left'));
    const o={title:g('[data-one="ov"] .rband'),intro:g('[data-one="ov"] .prich > div'),walk:g('.pwalk > div')};d.remove();return o})()`);
  const word=async n=>{const w=await T(`(async()=>{const i=await DB.get('inspections','demo-insp-2');let bl;const was=saveBlob;saveBlob=async(n,b)=>{bl=b};try{await exportWord(i)}finally{saveBlob=was}const a=new Uint8Array(await bl.arrayBuffer());let s='';for(let k=0;k<a.length;k+=8192)s+=String.fromCharCode(...a.subarray(k,k+8192));return btoa(s)})()`);
    fs.writeFileSync(`${OUT}/${n}.docx`,Buffer.from(w,'base64'));const x=execFileSync('unzip',['-p',`${OUT}/${n}.docx`,'word/document.xml'],{maxBuffer:1e9}).toString();
    return t=>{const q=(x.match(/<w:p>.*?<\/w:p>/gs)||[]).find(y=>y.replace(/<[^>]+>/g,'').includes(t));return q?((q.match(/<w:jc w:val="(\w+)"/)||[])[1]||'left'):'missing'}};
  const editTpl=async()=>{await T(`(async()=>{S.tpl=JSON.parse(JSON.stringify(await DB.get('templates',__t)));OPEN.add('tov');S.stack=[{view:'home',sec:0},{view:'tpls',sec:0}];S.view='tpl';await render()})()`);await p.locator('[data-rteed="intro"]').waitFor()};
  /* Before anything is picked: all left, as always */
  const h0=await html();ok([...h0.title,...h0.intro,...h0.walk].every(x=>x.endsWith(':left')),N+'nothing picked: all left',JSON.stringify(h0));
  /* This template: one tap in a line, no words selected */
  await editTpl();
  await line('intro',1);ok(await litIs('intro','l'),N+'the button of the tapped line is lit',await lit('intro'));
  await tap('intro','c');ok(await litIs('intro','c'),N+'center is lit after the tap');
  await line('intro',2);await tap('intro','r');await line('walkthrough',1);await tap('walkthrough','c');
  await p.locator('[data-laltitle="c"][data-ix="t"]').click();await p.waitForTimeout(300);
  ok(await p.locator('[data-laltitle="c"][data-ix="t"].on').count()===1,N+'title: center is lit');
  ok(await p.evaluate(()=>[...document.querySelectorAll('[data-rteed="intro"] > div')].map(x=>getComputedStyle(x).textAlign.replace('start','left')).join())==='left,center,right',N+'the box shows the sides after a redraw');
  ok(await p.evaluate(()=>[...document.querySelectorAll('.lalb')].filter(x=>x.offsetWidth).every(x=>x.getBoundingClientRect().height>=43&&x.getBoundingClientRect().width>=43)),N+'buttons are big enough to tap');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),N+'nothing runs off the side');await p.shot('template','[data-det="tov"]');
  ok(await p.locator('[data-rteed^="sr:"]').count()===0||await p.locator('[data-lalbar^="sr:"]').count()===0,N+'section comments keep their own placement');
  await p.locator('[data-a="tplsave"]').first().click();await p.waitForTimeout(700);
  const h1=await html();ok(h1.title[0].endsWith(':center')&&h1.intro.join()==='First line:left,Second line:center,Third line:right'&&h1.walk.at(-1)==='Walk two:center'&&h1.walk.at(-2)==='Walk one:left',N+'PDF: each line on its side',JSON.stringify(h1));
  {const w=await word('template-'+size);ok(w('Inspection Overview')==='center'&&w('First line')==='left'&&w('Second line')==='center'&&w('Third line')==='right'&&w('Walk one')==='left'&&w('Walk two')==='center',N+'Word: the same',[w('Inspection Overview'),w('First line'),w('Second line'),w('Third line'),w('Walk one'),w('Walk two')].join())}
  if(size==='pc'){await T(`(async()=>printDoc(await pdfHTML(await DB.get('inspections','demo-insp-2'))))()`);await p.waitForTimeout(500);await p.pdf({path:`${OUT}/template.pdf`,preferCSSPageSize:true});await p.evaluate(()=>dispatchEvent(new Event('afterprint')))}
  await T(`(async()=>{S.insp=await DB.get('inspections','demo-insp-2');S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.view='proof';await render()})()`);await p.waitForFunction(()=>!document.getElementById('pfwait'));
  ok(await p.evaluate(()=>[...document.querySelectorAll('#pfsheet .prich > div')].slice(0,3).map(x=>getComputedStyle(x).textAlign.replace('start','left')).join())==='left,center,right',N+'Proofread & edit: the same');await p.shot('proofread','[data-one="ov"]');
  /* Several lines at once, and back to left */
  await editTpl();await p.evaluate(()=>{const e=document.querySelector('[data-rteed="intro"]');e.focus();const r=document.createRange();r.selectNodeContents(e);const s=getSelection();s.removeAllRanges();s.addRange(r)});await p.waitForTimeout(80);
  await tap('intro','r');ok(await T(`S.tpl.overview.introR.map(LAL.of).join()`)==='r,r,r',N+'all selected lines at once',await T(`JSON.stringify(S.tpl.overview.introR)`));
  await tap('intro','l');ok(await T(`S.tpl.overview.introR.every(q=>q.every(r=>!('al' in r)))`),N+'back to left leaves nothing behind');
  /* Colors and bold stay on a line that moves */
  await T(`(()=>{S.tpl.overview.introR=[[{t:'Red ',color:'red',b:true},{t:'plain'}]];S.tpl.overview.intro='Red plain';return rerender()})()`);await line('intro',0);await tap('intro','c');
  ok(await T(`(()=>{const q=S.tpl.overview.introR[0];return q.length===2&&q[0].al==='c'&&q[0].b&&q[0].color==='red'&&!q[1].al})()`),N+'color and bold are kept',await T(`JSON.stringify(S.tpl.overview.introR)`));
  /* An inspection type in the template, and the starting text (REP.intro, from before 2026-12-31) of a template without its own */
  await T(`(async()=>{const t=await DB.get('templates',__t);delete t.overview;t.design.ovTitleAl='';t.ovTypes=[{id:'ov-x',name:'Pre-listing',svcs:[],title:'Pre-Listing Overview',intro:'Type one\\nType two',walkthrough:''}];await DB.put('templates',t);REP.intro='Standard one\\nStandard two';REP.introR=[[{t:'Standard one'}],[{t:'Standard two',al:'c'}]];S.rcAa=''})()`);await editTpl();await p.locator('[data-rteed="ovt:0:intro"]').waitFor();
  await line('ovt:0:intro',0);await tap('ovt:0:intro','r');await p.locator('[data-laltitle="r"][data-ix="0"]').click();
  ok(await T(`S.tpl.ovTypes[0].titleAl==='r'&&LAL.of(S.tpl.ovTypes[0].introR[0])==='r'`),N+'inspection type: line and title');
  ok(!await p.locator('[data-rtewrap="ovt:0:intro"]').isVisible(),N+'font and colors are folded away');await p.shot('types','#ovtbox');
  await p.locator('[data-a="o-rcaa"][data-k="ovt:0:intro"]').click();ok(await p.locator('[data-rtewrap="ovt:0:intro"]').isVisible(),N+'Aa opens font, color and bold');
  await p.locator('[data-rteed="ovt:0:intro"] > div').nth(1).dblclick({position:{x:20,y:8}});await p.locator('[data-rtewrap="ovt:0:intro"] [data-rte="bold"]').click();ok(await T(`S.tpl.ovTypes[0].introR[1].some(r=>r.b)`),N+'bold works there');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),N+'types: nothing runs off the side');await p.locator('[data-a="tplsave"]').first().click();await p.waitForTimeout(700);
  const h2=await html();ok(h2.intro.join()==='Standard one:left,Standard two:center',N+'the starting text prints on its sides',JSON.stringify(h2));
  /* A long text: the buttons stay in view under the top bar */
  await T(`(async()=>{S.tpl.overview={intro:Array(60).fill('A line of the overview text.').join('\\n')};await rerender()})()`);await line('intro',55);
  const inView=await p.evaluate(()=>{const b=document.querySelector('[data-lalbar="intro"] [data-lal="c"]'),r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))});ok(inView,N+'long text: the buttons stay in view');await p.shot('long');
  await tap('intro','c');ok(await T(`LAL.of(S.tpl.overview.introR[55])==='c'&&S.tpl.overview.introR.filter(q=>LAL.of(q)).length===1`),N+'long text: only that line moves');
  /* An inspection type's overview, through a booked job's service */
  await T(`(async()=>{const j=(await DB.all('jobs'))[0],i=await DB.get('inspections','demo-insp-2'),sv=OFF.services[0];sv.tpl=__t;j.services=[{id:sv.id}];await DB.put('jobs',j);i.jobId=j.id;await DB.put('inspections',i);const t=await DB.get('templates',__t);t.ovTypes[0].svcs=[sv.id];await DB.put('templates',t)})()`);
  const h3=await html();ok(h3.title[0]==='Pre-Listing Overview:right'&&h3.intro.join()==='Type one:right,Type two:left',N+'the inspection type has its own sides',JSON.stringify(h3));
  /* A second tap on the title button goes back to the template's side */
  await editTpl();await p.locator('[data-laltitle="r"][data-ix="0"]').click();await p.waitForTimeout(500);ok(await T(`!('titleAl' in S.tpl.ovTypes[0])`),N+'second tap clears the title side');
  /* Wording changed by an older app version (plain text only): the new wording prints, not the old styled lines */
  await T(`(async()=>{const t=await DB.get('templates',__t);t.ovTypes=[];await DB.put('templates',t);REP.intro='Changed elsewhere'})()`);const h4=await html();ok(h4.intro.join()==='Changed elsewhere:left',N+'newer plain wording wins',JSON.stringify(h4));
  await p.context().close()}
await done();
