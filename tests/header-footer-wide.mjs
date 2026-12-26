// Full-width text and picture in the report header and footer: settings in Report design, the PDF, Word and Proofread & edit, with and without the page border.
// Run: node build-beta.mjs && node tests/header-footer-wide.mjs   (SHOTS=<folder> also saves screenshots, the PDFs and the Word file)
import fs from 'node:fs';import {execFileSync} from 'node:child_process';import {start} from './_app.mjs';
const {open,ok,done}=await start(),SHOTS=process.env.SHOTS||'',OUT=SHOTS||'/tmp/hf-wide';fs.mkdirSync(OUT,{recursive:true});
const TXT='Heartland Home Inspections   |   This report is confidential and was prepared only for {client}. It is not a warranty.';
for(const size of ['phone','tablet','pc']){const p=await open(size),T=p.T,N=size+': ';
  const setTpl=x=>T(`(async()=>{const i=await DB.get('inspections','demo-insp-2'),t=(await DB.all('templates')).find(x=>x.name===i.templateName);t.design={...designFrom(t),${x}};await DB.put('templates',t);S.tpl=t})()`);
  const hf=()=>T(`S.tpl.design.hf`);
  await setTpl('');await T(`(async()=>{window.print=()=>{};localSet('colorhint','1')})()`);
  ok(await T(`(async()=>!(await pdfHTML(await DB.get('inspections','demo-insp-2'))).hf.wide)()`),N+'reports without a full-width part stay as they were');
  /* The settings: type the text, pick its size, add a banner picture */
  await p.show('design');await p.fill('[data-hf="head:w"]',TXT);await p.locator('[data-hf="head:w"]').blur();await p.locator('[data-hf="head:ws"]').selectOption('9');
  await p.waitForFunction(()=>window.__T('S.tpl.design.hf.head.ws')==='9');
  const jpg=Buffer.from(await T(`(async()=>{const c=document.createElement('canvas');c.width=2100;c.height=200;const g=c.getContext('2d'),q=g.createLinearGradient(0,0,2100,0);q.addColorStop(0,'#17406f');q.addColorStop(1,'#2f7fc4');g.fillStyle=q;g.fillRect(0,0,2100,200);
    g.fillStyle='#fff';g.beginPath();g.moveTo(60,110);g.lineTo(150,35);g.lineTo(240,110);g.fill();g.fillRect(85,110,130,60);g.font='bold 84px sans-serif';g.fillText('HEARTLAND HOME INSPECTIONS',290,128);g.font='44px sans-serif';g.textAlign='right';g.fillText('(555) 555-0100',2040,116);return c.toDataURL('image/png').split(',')[1]})()`),'base64');
  await p.setInputFiles('#hfpic-head',{name:'banner.png',mimeType:'image/png',buffer:jpg});await p.locator('[data-a="hfpicdel"][data-k="head"]').waitFor();
  await p.fill('[data-hf="foot:w"]','{company}   |   {phone}   |   {website}   |   Every home needs regular upkeep. Keep this report with your house papers and look at it again each spring and fall.');await p.locator('[data-hf="foot:w"]').blur();
  await p.waitForFunction(()=>(window.__T('S.tpl.design.hf.foot.w')||'').includes('{website}'));await p.waitForTimeout(200);
  const h=await hf();ok(h.head.w===TXT&&/^ref-hf-/.test(h.head.wp)&&h.foot.w,N+'the template keeps the text and the picture');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),N+'the settings fit the screen');
  await p.shot('settings','[data-hf="head:l"]');
  await T(`(async()=>{await DB.put('templates',S.tpl)})()`);
  const rep=()=>T(`(async()=>{const r=await pdfHTML(await DB.get('inspections','demo-insp-2')),w=r.hf.wide;return {xt:w.xt,xb:w.xb,hh:w.head&&w.head.h,ph:w.head&&w.head.pic&&w.head.pic.h,th:w.head&&w.head.th,narrow:w.head&&w.head.pic&&w.head.pic.narrow}})()`);
  let r=await rep();ok(r.ph===65&&!r.narrow&&r.xt>0,N+'the banner fills the page width and the header grows to hold it',JSON.stringify(r));
  /* Proofread & edit */
  const proof=async()=>{await T(`(async()=>{S.insp=await DB.get('inspections','demo-insp-2');S.stack=[{view:'home',sec:0}];S.view='proof';await render()})()`);await p.waitForFunction(()=>!document.getElementById('pfwait'),null,{timeout:60000});
    return T(`(()=>{const s=document.getElementById('pfsheet'),h=[...s.querySelectorAll('.pfhead')],im=h[0]&&h[0].querySelector('img'),k=s.offsetWidth/s.getBoundingClientRect().width;return {n:s.querySelectorAll('.pfgap').length-1,heads:h.length,w:im?Math.round(im.getBoundingClientRect().width*k):0,over:[...s.querySelectorAll('.pfwide')].some(e=>e.scrollHeight>e.offsetHeight+1),page:h[0]?h[0].textContent:''}})()`)};
  let pf=await proof();ok(Math.abs(pf.w-682)<=1&&!pf.over&&pf.heads===pf.n-1&&/Page 2 of/.test(pf.page),N+'Proofread & edit shows it on every page but the cover',JSON.stringify(pf));
  await T(`(()=>{document.querySelectorAll('.pfhead')[0].scrollIntoView({block:'start'});scrollBy(0,-120)})()`);if(SHOTS){await p.waitForTimeout(300);await p.screenshot({path:`${SHOTS}/proof-${size}.png`})}
  if(size==='pc'){
    const pdf=async n=>{await T(`(async()=>printDoc(await pdfHTML(await DB.get('inspections','demo-insp-2'))))()`);await p.waitForTimeout(700);await p.pdf({path:`${OUT}/${n}.pdf`,preferCSSPageSize:true,printBackground:false});await p.evaluate(()=>dispatchEvent(new Event('afterprint')));
      const pages=+(/Pages:\s+(\d+)/.exec(execFileSync('pdfinfo',[`${OUT}/${n}.pdf`]).toString())||[])[1],t=k=>execFileSync('pdftotext',['-f',String(k),'-l',String(k),'-layout',`${OUT}/${n}.pdf`,'-']).toString();
      const imgs=k=>execFileSync('pdfimages',['-list','-f',String(k),'-l',String(k),`${OUT}/${n}.pdf`]).toString();
      /* Where the full-width text and the left spot start on page 3, in points: the text is centered on the page, the spot starts at the left margin */
      const bb=execFileSync('pdftotext',['-f','3','-l','3','-bbox',`${OUT}/${n}.pdf`,'-']).toString().split('\n').map(l=>/xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">(.*)</.exec(l)).filter(Boolean).map(m=>({x:+m[1],y:+m[2],X:+m[3],Y:+m[4],t:m[5]})),end=bb.find(w=>w.t==='warranty.'),row=bb.filter(w=>Math.abs(w.y-end.y)<2),mid=(row[0].x+end.X)/2;
      /* The banner's left and right edges, from the picture of the page */
      execFileSync('pdftoppm',['-r','72','-f','3','-l','3','-singlefile',`${OUT}/${n}.pdf`,`/tmp/hfw-${n}`]);const im=fs.readFileSync(`/tmp/hfw-${n}.ppm`),W=612,o=im.length-W*792*3,dark=[...Array(W).keys()].filter(x=>{const i=o+(45*W+x)*3;return im[i]<80&&im[i+2]>90});
      ok(Math.abs(mid-306)<3&&end.Y<bb.find(w=>w.t==='Page').y+2,`${N}${n}: the text is centered across the page, above the spots`,JSON.stringify([mid,end]));ok(dark.filter(x=>x>40&&x<580)[0]<=52&&Math.abs(dark.filter(x=>x<580).pop()-561)<=2,`${N}${n}: the banner runs from margin to margin`,dark[0]+' '+dark[dark.length-1]);
      return {pages,t,imgs}};
    let q=await pdf('border');ok(q.pages===pf.n,`${N}the PDF has the same pages as Proofread & edit (${q.pages}, ${pf.n})`);
    ok(/It is not a warranty/.test(q.t(2))&&/Page 2 of/.test(q.t(2))&&/spring and fall/.test(q.t(2))&&/2046\s+195/.test(q.imgs(2)),N+'every PDF page has the banner, the text, the spots and the footer',q.t(2).slice(0,400)+q.imgs(2));
    ok(!/It is not a warranty/.test(q.t(1))&&!/2046\s+195/.test(q.imgs(1)),N+'the cover has none');
    const w=await T(`(async()=>{const i=await DB.get('inspections','demo-insp-2');let bl;const was=saveBlob;saveBlob=async(n,b)=>{bl=b};try{await exportWord(i)}finally{saveBlob=was}const a=new Uint8Array(await bl.arrayBuffer());let s='';for(let k=0;k<a.length;k+=8192)s+=String.fromCharCode(...a.subarray(k,k+8192));return btoa(s)})()`);
    fs.writeFileSync(OUT+'/report.docx',Buffer.from(w,'base64'));const x=f=>execFileSync('unzip',['-p',OUT+'/report.docx',f],{maxBuffer:1e9}).toString();const head=x('word/header*.xml'),foot=x('word/footer*.xml');
    ok(/<pic:pic /.test(head)&&/It is not a warranty/.test(head)&&/<w:tbl>/.test(head)&&/spring and fall/.test(foot),N+'Word has the same parts');
    ok(new RegExp('w:top="'+(1080+r.xt*15)+'"').test(x('word/document.xml')),N+'Word makes the same room at the top');
    /* No border, only footer spots cleared, header on the cover too */
    await setTpl(`bdW:'0'`);await T(`(async()=>{S.tpl.design.hf.cover=true;await DB.put('templates',S.tpl)})()`);pf=await proof();q=await pdf('no-border');ok(q.pages===pf.n&&/It is not a warranty/.test(q.t(1)),`${N}without the border, and on the cover too (${q.pages}, ${pf.n})`);
    /* A square picture: shown whole it stops at 1.5 inches; with a height it is trimmed to the full width */
    await T(`(async()=>{const c=document.createElement('canvas');c.width=c.height=900;c.getContext('2d').fillRect(0,0,900,900);await DB.put('photos',{id:'ref-hf-sq',blob:await new Promise(r=>c.toBlob(r)),ref:true});S.tpl.design.hf.head.wp='ref-hf-sq';await DB.put('templates',S.tpl)})()`);
    r=await rep();ok(r.ph===144&&r.narrow,N+'a tall picture stops at 1.5 inches',JSON.stringify(r));await T(`(async()=>{S.tpl.design.hf.head.wh='0.5';await DB.put('templates',S.tpl)})()`);r=await rep();ok(r.ph===48&&!r.narrow,N+'a set height trims it to the full width',JSON.stringify(r));}
  /* Remove the picture */
  await p.show('design');await p.locator('[data-a="hfpicdel"][data-k="head"]').click();await p.waitForFunction(()=>!window.__T('S.tpl.design.hf.head.wp'));ok(true,N+'the picture can be removed');
  await p.context().close()}
await done();
