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
    const i=await DB.get('inspections','demo-insp-2'),base=i.sections[0],plan=[['Porch',[0]],['Roof',[0,0]],['Exterior',[0,0,0]],['Garage',[0,0,0,0]],['Attic',[0,0,0,0,0,0]],['Kitchen',[0,1,0,0,1,1,0,0]],['Laundry',[0,0,0,0]]];
    i.cover=await mk(0);i.phsz={};i.sections=[];const W=['Covering','Flashing','Gutters and downspouts','Ventilation'];
    for(const [k,[name,ph]] of plan.entries()){const items=W.map((nm,j)=>({id:'it'+k+j,name:nm,rating:j===1?'D':'S',picked:[{id:'pk'+k+j,text:j===1?'Lifted or missing flashing noted. Recommend repair by a licensed contractor.':'Functional at the time of inspection.',color:j===1?'red':'green'}],notes:'',photos:[],comments:[]}));
      const s={id:'sec'+k,name,base:name,items,photos:[]};for(const [j,o] of ph.entries()){const id=await mk(o);(j<ph.length-1||ph.length<3?items[[1,1,2,0,2,3,2,1][j]].photos:s.photos).push(id)}i.sections.push(s)}
    i.phsz[i.sections[6].items[0].photos[0]||i.sections[6].photos[0]]=3;
    await DB.put('inspections',i);window.__ph=i.sections.map(s=>[...s.items.flatMap(x=>x.photos),...s.photos]);S.insp=i})()`);
  const rep=()=>T(`(async()=>{const i=await DB.get('inspections','demo-insp-2'),r=await pdfHTML(i),d=document.createElement('div');d.style.cssText='position:absolute;left:0;top:0;width:682px';d.innerHTML=r.html;document.body.append(d);await Promise.all([...d.querySelectorAll('img')].map(x=>x.decode().catch(()=>{})));
    const pid=x=>pidOfURL(x.getAttribute('src')),o=[...d.querySelectorAll('section[data-sid]')].map((s,k)=>{const im=[...s.querySelectorAll('img')],pg=[...s.querySelectorAll('.phpage')];
      const f=x=>({pid:pid(x),w:Math.round(x.offsetWidth),h:Math.round(x.offsetHeight)});const all=im.map(x=>x);const ins=im.filter(x=>!x.closest('.phpage')).map(f),rest=pg.map(p=>({h:Math.round(p.offsetHeight),im:[...p.querySelectorAll('img')].map(f),cap:[...p.querySelectorAll('figcaption')].map(x=>x.textContent)}));
      pg.forEach(p=>p.remove());return {n:s.querySelector('.rband').textContent,h:Math.round(s.offsetHeight),ins,rest,all:all.length}});d.remove();return o})()`);
  let r=await rep();const cnt=[1,2,3,4,6,8,4];
  ok(r.every((s,k)=>s.all===cnt[k]&&new Set([...s.ins,...s.rest.flatMap(x=>x.im)].map(x=>x.pid)).size===cnt[k]),N+'every photo prints once');
  ok(r.slice(0,3).every(s=>!s.rest.length),N+'1 to 3 photos stay with the section');
  ok(r.slice(3).every(s=>s.ins.length===2&&s.rest.length),N+'4 or more: the first 2 stay, the rest get their own page');
  ok(r.every(s=>s.h<=902),N+'the section and its photos fit on one page',JSON.stringify(r.map(s=>s.h)));
  ok(r.slice(0,2).every(s=>s.h>600),N+'photos grow into the empty space',JSON.stringify(r.map(s=>s.h)));
  ok(r.every(s=>s.rest.every(p=>p.h<=902)),N+'photo pages are one page each',JSON.stringify(r.map(s=>s.rest.map(p=>p.h))));
  ok(r.slice(3,6).every(s=>s.rest.every(p=>p.im.reduce((a,x)=>a+x.w*x.h,0)/(682*868)>.6)),N+'photo pages are at least 60% photos');
  ok(r[3].rest[0].cap.length>0,N+'photos moved to a photo page name their item');
  if(size==='pc')console.log(JSON.stringify(r.map(s=>[s.n,s.h,s.ins.map(x=>x.w+'x'+x.h),s.rest.map(p=>[p.h,...p.im.map(x=>x.w+'x'+x.h)])])));
  const hand=[...r[6].ins,...r[6].rest.flatMap(x=>x.im)].find(x=>x.w>=335&&x.w<=339);ok(!!hand,N+'a photo set to half width by hand stays half width',JSON.stringify(r[6]));
  /* The "Size of text and buttons" setting doesn't change the printed sizes */
  await T(`(()=>{localStorage.setItem('fi_uizoom','135');applyZoom();return 1})()`);const z=(await T(`(async()=>JSON.stringify((await pdfHTML(await DB.get('inspections','demo-insp-2'))).fit))()`)).replace(/"u":"[^"]*",?/g,'');
  await T(`(()=>{localStorage.removeItem('fi_uizoom');applyZoom();return 1})()`);const z0=(await T(`(async()=>JSON.stringify((await pdfHTML(await DB.get('inspections','demo-insp-2'))).fit))()`)).replace(/"u":"[^"]*",?/g,'');
  {const f=s=>(s.match(/"h":[\d.]+/g)||[]).map(x=>+x.slice(4)),a=f(z),b=f(z0);ok(a.length&&a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<6),N+'screen text size does not change the photo sizes',a+' | '+b)}
  /* Settings */
  await T(`(async()=>{S.stack=[{view:'home',sec:0}];S.view='menu';await render();mgOpen('reports','border')})()`);await p.locator('#st-border').waitFor();await p.waitForTimeout(400);
  ok(await p.locator('[data-a="pbdrw"].on').innerText()==='Thin',N+'starts with a thin border');await p.shot('1-border-setting','#st-border');
  await p.locator('[data-a="pbdrw"][data-v="4.5"]').click();await p.waitForTimeout(200);await p.locator('[data-a="pbdrc"][data-v="2E7D4F"]').first().click();await p.waitForTimeout(300);
  ok(await T(`JSON.stringify(REP.border)`)==='{"w":4.5,"c":"2E7D4F"}',N+'width and color are saved');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),N+'nothing runs off the side');
  await p.locator('[data-a="pbdrw"][data-v="0"]').click();await p.waitForTimeout(200);ok(!(await T('PBDR.page()')).includes('border'),N+'None prints no border');
  await T(`(async()=>{REP.border={w:1,c:'1F5FA8'};await saveRepNow()})()`);
  /* Proofread & edit */
  await T(`(async()=>{const i=await DB.get('inspections','demo-insp-2');S.insp=i;S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.view='proof';await render()})()`);await p.waitForFunction(()=>!document.getElementById('pfwait')&&document.querySelector('.pfframe'));
  const pf=await p.evaluate(()=>{const z=+document.querySelector('.pfzoom').style.zoom||1,y0=document.getElementById('pfsheet').getBoundingClientRect().top;return {n:document.querySelectorAll('.pffoot').length,f:[...document.querySelectorAll('.pfframe')].map(e=>{const r=e.getBoundingClientRect();return Math.round(r.height/z)})}});
  ok(pf.f.length===pf.n&&pf.f.every(h=>h>=985&&h<=1018),N+'Proofread & edit shows the frame on every page',JSON.stringify(pf));
  ok(await p.evaluate(()=>{const F=[...document.querySelectorAll('.pfframe')].map(e=>e.getBoundingClientRect()),H=[...document.querySelectorAll('.pfsheet .pfhead span,.pfsheet .pffoot span')].filter(e=>e.textContent.trim());
    return H.length>20&&H.every(e=>{const g=document.createRange();g.selectNodeContents(e);const r=g.getBoundingClientRect();return F.some(f=>r.top>=f.top&&r.bottom<=f.bottom&&r.left>=f.left&&r.right<=f.right)})}),N+'headers and footers are inside the frame');
  if(SHOTS){for(const [n,sel] of [['2-proof-section','[data-sid="sec4"]'],['3-proof-photos','[data-sid="sec4"] .phpage']])await p.shot(n,sel)}
  await p.locator('.phpage img').first().click();await p.locator('.pfdlg [data-sz="6"]').click();await p.waitForTimeout(1200);r=await rep();ok(r[3].rest[0].im[0].w>=680,N+'a size picked in Proofread & edit is used on the photo page');
  await T(`(async()=>{const i=S.insp;delete i.phsz[__ph[3][2]];await saveInsp()})()`);
  if(size==='pc'){
    await T(`(async()=>printDoc(await pdfHTML(await DB.get('inspections','demo-insp-2'))))()`);await p.waitForTimeout(700);
    await p.pdf({path:OUT+'/report.pdf',preferCSSPageSize:true,printBackground:false});await p.evaluate(()=>dispatchEvent(new Event('afterprint')));
    const pages=+(/Pages:\s+(\d+)/.exec(execFileSync('pdfinfo',[OUT+'/report.pdf']).toString())||[])[1];ok(pages===pf.n,`${N}the PDF has the same pages as Proofread & edit (${pages}, ${pf.n})`);
    const w=await T(`(async()=>{const i=await DB.get('inspections','demo-insp-2');let bl;const was=saveBlob;saveBlob=async(n,b)=>{bl=b};try{await exportWord(i)}finally{saveBlob=was}const a=new Uint8Array(await bl.arrayBuffer());let s='';for(let k=0;k<a.length;k+=8192)s+=String.fromCharCode(...a.subarray(k,k+8192));return btoa(s)})()`);
    fs.writeFileSync(OUT+'/report.docx',Buffer.from(w,'base64'));const xml=execFileSync('unzip',['-p',OUT+'/report.docx','word/document.xml'],{maxBuffer:1e9}).toString();
    ok((xml.match(/<w:pgBorders/g)||[]).length>=2&&xml.includes('w:color="1F5FA8"'),N+'Word has the page border');ok((xml.match(/<pic:pic /g)||[]).length===29,N+'Word has every photo once',(xml.match(/<pic:pic /g)||[]).length);
    /* Turned off in Report design: as before */
    await T(`(async()=>{const i=await DB.get('inspections','demo-insp-2'),t=(await DB.all('templates')).find(x=>x.name===i.templateName);t.design={...designFrom(t),phPage:false};await DB.put('templates',t)})()`);r=await rep();ok(r.every(s=>!s.rest.length&&s.ins.length===s.all),N+'"Always the same size" keeps the old layout')}
  await p.context().close()}
await done();
