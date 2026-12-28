// Border around the report pages and photos sized to the page: settings, photo pages (4 or more photos), sizes by hand, the PDF, Word and Proofread & edit.
// Run: node build-beta.mjs && node tests/photo-pages.mjs   (SHOTS=<folder> also saves screenshots, the PDF and the Word file)
import fs from 'node:fs';import {execFileSync} from 'node:child_process';import {start} from './_app.mjs';
const {open,ok,done}=await start(),SHOTS=process.env.SHOTS||'',OUT=SHOTS||'/tmp/photo-pages';fs.mkdirSync(OUT,{recursive:true});
for(const size of process.env.SIZE?[process.env.SIZE]:['phone','tablet','pc']){const p=await open(size),T=p.T,N=size+': ';
  /* Sections with 1, 2, 3, 4, 6 and 8 photos (landscape, some portrait), and one with a photo sized by hand */
  await T(`(async()=>{window.print=()=>{};localSet('colorhint','1');let n=0;
    const mk=async(por)=>{const w=por?960:1280,h=por?1280:960,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),q=n*47%360;n++;
      const sk=g.createLinearGradient(0,0,0,h);sk.addColorStop(0,'hsl('+(200+q%30)+' 60% 62%)');sk.addColorStop(1,'#eaf3f8');g.fillStyle=sk;g.fillRect(0,0,w,h);g.fillStyle='hsl('+(90+q%40)+' 35% 42%)';g.fillRect(0,h*.74,w,h);
      g.fillStyle='hsl('+q+' 30% 68%)';g.fillRect(w*.18,h*.42,w*.64,h*.36);g.fillStyle='hsl('+(q+20)+' 22% 32%)';g.beginPath();g.moveTo(w*.1,h*.43);g.lineTo(w*.5,h*.16);g.lineTo(w*.9,h*.43);g.fill();
      g.fillStyle='#4d3322';g.fillRect(w*.46,h*.57,w*.09,h*.21);g.fillStyle='#f5f8fa';for(const x of [.25,.66]){g.fillRect(w*x,h*.5,w*.1,h*.11)}g.fillStyle='rgba(0,0,0,.6)';g.fillRect(0,0,150,96);g.fillStyle='#fff';g.font='bold 66px sans-serif';g.fillText('#'+n,20,70);
      const id='tp'+n;await DB.put('photos',{id,blob:await new Promise(r=>c.toBlob(r,'image/jpeg',.85)),inspectionId:'demo-insp-2'});return id};
    const i=await DB.get('inspections','demo-insp-2'),base=i.sections[0],plan=[['Porch',[0]],['Roof',[0,0]],['Exterior',[0,0,0]],['Garage',[0,0,0,0]],['Attic',[0,0,0,0,0,0]],['Kitchen',[0,1,0,0,1,1,0,0]],['Laundry',[0,0,0,0]],['Basement',[0,0]]];
    i.cover=await mk(0);i.phsz={};i.sections=[];const W=['Covering','Flashing','Gutters and downspouts','Ventilation'];
    for(const [k,[name,ph]] of plan.entries()){const items=W.map((nm,j)=>({id:'it'+k+j,name:nm,rating:j===1?'D':'S',picked:[{id:'pk'+k+j,text:j===1?'Lifted or missing flashing noted. Recommend repair by a licensed contractor.':'Functional at the time of inspection.',color:j===1?'red':'green'}],notes:'',photos:[],comments:[]}));
      const s={id:'sec'+k,name,base:name,items,photos:[]};for(const [j,o] of ph.entries()){const id=await mk(o);(j<ph.length-1||ph.length<3?items[[1,1,2,0,2,3,2,1][j]].photos:s.photos).push(id)}i.sections.push(s)}
    /* Basement and Kitchen: text that nearly fills the page, so 2-inch photos don't fit. Porch: a photo in a header spot */
    for(const k of [5,7])i.sections[k].items[0].notes=Array(30).fill('Basement note line.').join('\\n');i.sections[0].hpR=await mk(0);
    i.phsz[i.sections[6].items[0].photos[0]||i.sections[6].photos[0]]=3;
    await DB.put('inspections',i);window.__ph=i.sections.map(s=>[...s.items.flatMap(x=>x.photos),...s.photos]);S.insp=i})()`);
  const rep=()=>T(`(async()=>{const i=await DB.get('inspections','demo-insp-2'),r=await pdfHTML(i),d=document.createElement('div');d.style.cssText='position:absolute;left:0;top:0;width:682px';d.innerHTML=r.html;document.body.append(d);await Promise.all([...d.querySelectorAll('img')].map(x=>x.decode().catch(()=>{})));
    const pid=x=>pidOfURL(x.getAttribute('src')),sec0=(await DB.get('inspections','demo-insp-2')).sections[0].hpR,o=[...d.querySelectorAll('section[data-sid]')].map(s=>{const all=[...s.querySelectorAll('img')],hd=all.find(x=>pid(x)===sec0),im=all.filter(x=>x!==hd),pg=[...s.querySelectorAll('.phpage')];
      const f=x=>({pid:pid(x),w:Math.round(x.offsetWidth),h:Math.round(x.offsetHeight)}),ins=im.filter(x=>!x.closest('.phpage')).map(f),rest=pg.map(p=>({h:Math.round(p.offsetHeight),im:[...p.querySelectorAll('img')].map(f),cap:[...p.querySelectorAll('figcaption')].map(x=>x.textContent)}));
      pg.forEach(p=>p.remove());return {n:s.querySelector('.rband').textContent,h:Math.round(s.offsetHeight),head:hd?hd.offsetHeight:0,ins,rest,all:im.length}});d.remove();return o})()`);
  let r=await rep();const cnt=[1,2,3,4,6,8,4,2],HT=[192,211,230],lev=im=>im.every(x=>Math.abs(x.h-im[0].h)<=1);
  ok(r.every((s,k)=>s.all===cnt[k]&&new Set([...s.ins,...s.rest.flatMap(x=>x.im)].map(x=>x.pid)).size===cnt[k]),N+'every photo prints once',JSON.stringify(r.map(s=>s.all)));
  ok(r.slice(0,3).every(s=>!s.rest.length),N+'1 to 3 photos stay with the section');
  ok([3,4,6].every(k=>r[k].ins.length>2),N+'4 or more: more than 2 stay when there is room',JSON.stringify(r.map(s=>[s.ins.length,s.rest.map(x=>x.im.length)])));
  ok(r.slice(0,5).every(s=>lev(s.ins)&&HT.some(h=>Math.abs(h-s.ins[0].h)<=1)),N+'photos beside the text are 2.4, 2.2 or 2 inches high',JSON.stringify(r.map(s=>s.ins.map(x=>x.h))));
  ok(r[7].ins.length===0&&r[7].rest.length===1&&r[7].rest[0].im.length===2&&r[7].rest[0].cap.some(c=>c),N+'photos that do not fit at 2 inches move to the photo page, with their labels',JSON.stringify(r[7]));
  ok(r.every(s=>s.h<=902),N+'the section and its photos fit on one page',JSON.stringify(r.map(s=>s.h)));
  ok(r.every(s=>s.rest.every(p=>p.h<=902)),N+'photo pages are one page each');
  ok([3,4,5,7].every(k=>r[k].rest.every(p=>lev(p.im))),N+'photos on a photo page are all the same height',JSON.stringify(r.map(s=>s.rest.map(p=>p.im.map(x=>x.w+'x'+x.h)))));
  if(size==='pc')console.log(JSON.stringify(r.map(s=>[s.n,s.h,s.ins.map(x=>x.w+'x'+x.h),s.rest.map(p=>[p.h,...p.im.map(x=>x.w+'x'+x.h)])])));
  const hand=[...r[6].ins,...r[6].rest.flatMap(x=>x.im)].find(x=>x.w>=335&&x.w<=339);ok(!!hand,N+'a photo set to half width by hand stays half width',JSON.stringify(r[6]));
  /* The middle heights: more text leaves less room */
  {const seen=new Set();for(const n of [23,24,25,26]){await T(`(async()=>{const i=await DB.get('inspections','demo-insp-2');i.sections[7].items[0].notes=Array(${n}).fill('Basement note line.').join('\\n');await DB.put('inspections',i)})()`);const x=(await rep())[7];if(x.ins.length)seen.add(x.ins[0].h);ok(x.h<=902&&(x.ins.length===2||x.ins.length===0),N+n+' lines of text: '+(x.ins.length?x.ins[0].h/96+' in':'moved'))}
    ok(seen.has(192)&&seen.has(211)&&seen.has(230),N+'all three heights are used as the room shrinks',[...seen].join());await T(`(async()=>{const i=await DB.get('inspections','demo-insp-2');i.sections[7].items[0].notes=Array(30).fill('Basement note line.').join('\\n');await DB.put('inspections',i)})()`)}
  /* The "Size of text and buttons" setting doesn't change the printed sizes */
  await T(`(()=>{localStorage.setItem('fi_uizoom','135');applyZoom();return 1})()`);const z=(await T(`(async()=>JSON.stringify((await pdfHTML(await DB.get('inspections','demo-insp-2'))).fit.map))()`)).replace(/"u":"[^"]*",?/g,'');
  await T(`(()=>{localStorage.removeItem('fi_uizoom');applyZoom();return 1})()`);const z0=(await T(`(async()=>JSON.stringify((await pdfHTML(await DB.get('inspections','demo-insp-2'))).fit.map))()`)).replace(/"u":"[^"]*",?/g,'');
  {const f=s=>(s.match(/"h":[\d.]+/g)||[]).map(x=>+x.slice(4)),a=f(z),b=f(z0);ok(a.length&&a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<6),N+'screen text size does not change the photo sizes',a+' | '+b)}
  /* Every photo on a page is the same size; settings in the template's Report design */
  const same=im=>im.every(x=>Math.abs(x.w-im[0].w)<=1&&Math.abs(x.h-im[0].h)<=1);
  ok(r[5].rest.map(x=>x.im.length).join()==='6,2',N+'8 photos without room: 6 on one photo page, 2 on the next');
  const setD=o=>T(`(async()=>{const i=await DB.get('inspections','demo-insp-2'),t=(await DB.all('templates')).find(x=>x.name===i.templateName);t.locked=false;t.design={...designFrom(t),...${JSON.stringify(o)}};await DB.put('templates',t);window.__t=t.id})()`);
  await setD({});await T(`(async()=>{S.tpl=JSON.parse(JSON.stringify(await DB.get('templates',__t)));S.stack=[{view:'home',sec:0},{view:'tpl',sec:0}];S.view='design';await render()})()`);await p.locator('#dz-packs').waitFor();
  const on=k=>p.locator(`[data-a="dz"][data-k="${k}"].on`),pick=async(k,v)=>{await p.locator(`[data-a="dz"][data-k="${k}"][data-v="${v}"]`).first().click();await p.waitForTimeout(250)};
  ok(await on('bdW').innerText()==='Thin'&&!await p.locator('[data-k="phPack"]').count(),N+'starts with a thin border; photos per photo page is not a setting');await p.shot('1-border','#dz-border');await p.shot('1-packs','#dz-packs');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),N+'nothing runs off the side');
  await pick('bdW','4.5');await pick('bdC','2E7D4F');await pick('phSec','s2');await pick('phSec','r2');await pick('phTrim','true');
  await p.locator('[data-a="dzsave"]').first().click();await p.waitForTimeout(700);
  ok(await T(`(async()=>{const d=(await DB.get('templates',__t)).design;return [d.bdW,d.bdC,d.phSec,d.phTrim].join()})()`)==='4.5,2E7D4F,r2,true',N+'Save design keeps the border and the packs');
  ok(await T(`(async()=>{const r=await pdfHTML(await DB.get('inspections','demo-insp-2'));return PBDR.page(r.hf.bd)})()`).then(x=>x.includes('4.5pt solid #2E7D4F')),N+'the report uses the template\'s border');
  await setD({phPack:'4'});let q=await rep();ok(same(q[1].ins)&&Math.abs(q[1].ins[0].w-307)<=1&&Math.abs(q[1].ins[0].h-230)<=1,N+'2 side by side',JSON.stringify(q[1].ins));
  ok(q[5].rest.map(p=>p.im.length).join()==='6,2'&&q[5].rest.every(p=>same(p.im)),N+'6 per page, also with an old 4 per page in the template, trimmed: upright and wide photos come out alike',JSON.stringify(q[5].rest));
  await setD({phSec:'g4',hpIn:'1.5'});q=await rep();ok(q[0].head===144,N+'a header photo keeps the height set in the template',q[0].head);ok(q[4].ins.length>=4&&q.every(s=>s.h<=902),N+'a template saved with the old 4-photo pack fills the page too',JSON.stringify(q[4]));
  await setD({beside:true});q=await rep();ok(q.every((s,k)=>s.all===cnt[k])&&q[5].rest.map(x=>x.im.length).join()==='6',N+'photos beside the comments: 2 stay, 6 on a photo page',JSON.stringify(q[5]));await setD({beside:false});
  await setD({bdW:'0'});ok(!(await T(`(async()=>PBDR.page((await pdfHTML(await DB.get('inspections','demo-insp-2'))).hf.bd))()`)).includes('border'),N+'None prints no border');
  await setD({bdW:'1',bdC:'1F5FA8',phSec:'r2',phTrim:false,hpIn:''});
  /* Proofread & edit */
  await T(`(async()=>{const i=await DB.get('inspections','demo-insp-2');S.insp=i;S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.view='proof';await render()})()`);await p.waitForFunction(()=>!document.getElementById('pfwait')&&document.querySelector('.pfframe'));
  const pf=await p.evaluate(()=>{const z=+document.querySelector('.pfzoom').style.zoom||1,y0=document.getElementById('pfsheet').getBoundingClientRect().top;return {n:document.querySelectorAll('.pffoot').length,f:[...document.querySelectorAll('.pfframe')].map(e=>{const r=e.getBoundingClientRect();return Math.round(r.height/z)})}});
  /* Zoomed out to fit a phone, each table line rounds up a little: the Property information page (19 rows) comes out up to 16 px taller */
  ok(pf.f.length===pf.n&&pf.f.every(h=>h>=985&&h<=1024),N+'Proofread & edit shows the frame on every page',JSON.stringify(pf));
  ok(await p.evaluate(()=>{const F=[...document.querySelectorAll('.pfframe')].map(e=>e.getBoundingClientRect()),H=[...document.querySelectorAll('.pfsheet .pfhead span,.pfsheet .pffoot span')].filter(e=>e.textContent.trim());
    return H.length>20&&H.every(e=>{const g=document.createRange();g.selectNodeContents(e);const r=g.getBoundingClientRect();return F.some(f=>r.top>=f.top&&r.bottom<=f.bottom&&r.left>=f.left&&r.right<=f.right)})}),N+'headers and footers are inside the frame');
  if(SHOTS){for(const [n,sel] of [['2-proof-section','[data-sid="sec4"]'],['3-proof-photos','[data-sid="sec5"] .phpage']])await p.shot(n,sel)}
  await p.locator('[data-sid="sec5"] .phpage img').first().click();await p.locator('.pfdlg [data-sz="6"]').click();await p.waitForTimeout(1200);r=await rep();ok(r[5].rest[0].im[0].w>=680,N+'a size picked in Proofread & edit is used on the photo page');
  await T(`(async()=>{const i=S.insp;for(const k of __ph[5])delete i.phsz[k];await saveInsp()})()`);
  if(size==='pc'){
    await T(`(async()=>printDoc(await pdfHTML(await DB.get('inspections','demo-insp-2'))))()`);await p.waitForTimeout(700);
    await p.pdf({path:OUT+'/report.pdf',preferCSSPageSize:true,printBackground:false});await p.evaluate(()=>dispatchEvent(new Event('afterprint')));
    const pages=+(/Pages:\s+(\d+)/.exec(execFileSync('pdfinfo',[OUT+'/report.pdf']).toString())||[])[1];ok(pages===pf.n,`${N}the PDF has the same pages as Proofread & edit (${pages}, ${pf.n})`);
    const w=await T(`(async()=>{const i=await DB.get('inspections','demo-insp-2');let bl;const was=saveBlob;saveBlob=async(n,b)=>{bl=b};try{await exportWord(i)}finally{saveBlob=was}const a=new Uint8Array(await bl.arrayBuffer());let s='';for(let k=0;k<a.length;k+=8192)s+=String.fromCharCode(...a.subarray(k,k+8192));return btoa(s)})()`);
    fs.writeFileSync(OUT+'/report.docx',Buffer.from(w,'base64'));const xml=execFileSync('unzip',['-p',OUT+'/report.docx','word/document.xml'],{maxBuffer:1e9}).toString();
    ok((xml.match(/<w:pgBorders/g)||[]).length>=2&&xml.includes('w:color="1F5FA8"'),N+'Word has the page border');ok((xml.match(/<pic:pic /g)||[]).length===32,N+'Word has every photo once',(xml.match(/<pic:pic /g)||[]).length);
    /* Turned off in Report design: as before */
    await T(`(async()=>{const i=await DB.get('inspections','demo-insp-2'),t=(await DB.all('templates')).find(x=>x.name===i.templateName);t.design={...designFrom(t),phPage:false};await DB.put('templates',t)})()`);r=await rep();ok(r.every(s=>!s.rest.length&&s.ins.length===s.all),N+'"Always the same size" keeps the old layout')}
  await p.context().close()}
await done();
