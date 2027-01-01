// More fonts in every text editor: overview text, comment style, headings, receipt. They show on screen, in the PDF and in the Word file, also with no signal.
// Run: node build-beta.mjs && node tests/fonts.mjs   (SHOTS=<folder> also saves screenshots; needs unzip and pdffonts)
import fs from 'node:fs';import {execFileSync} from 'node:child_process';import {createRequire} from 'node:module';import http from 'node:http';import path from 'node:path';
import {start} from './_app.mjs';
const {open,ok,done,bad}=await start(),OUT=process.env.SHOTS||'/tmp/fonts-test';fs.mkdirSync(OUT,{recursive:true});
const un=(z,f,bin)=>{const b=execFileSync('unzip',['-p',z,f],{maxBuffer:1e9});return bin?b:b.toString()};
/* Files in the Word document open with the key from the font list, and are the very files of the app */
const embedded=z=>{const t=un(z,'word/fontTable.xml'),r=un(z,'word/_rels/fontTable.xml.rels'),o={};
  for(const [,name,body] of t.matchAll(/<w:font w:name="([^"]+)">(.*?)<\/w:font>/gs))for(const [,tag,id,key] of body.matchAll(/<w:embed(\w+) r:id="(\w+)" w:fontKey="\{([^}]+)\}"/g)){
    const rel=r.match(/<Relationship [^>]*>/g).find(x=>x.includes(`Id="${id}"`)),b=un(z,'word/'+rel.match(/Target="([^"]+)"/)[1],true),k=Buffer.from(key.replace(/-/g,''),'hex').reverse();
    for(let i=0;i<32;i++)b[i]^=k[i%16];
    o[name+' '+tag]=b.equals(fs.readFileSync(`vendor/fonts/${name.toLowerCase().replace(/ /g,'-')}-${tag==='Bold'?700:400}.ttf`))}return o};
for(const size of ['phone','tablet','pc']){const p=await open(size),T=p.T,N=size+': ';
  const J=async s=>JSON.parse(await T(`(async()=>JSON.stringify((await (${s}))??null))()`)),names=await J('FNT.names()');
  ok(names.length>=18,N+names.length+' added fonts');
  /* every font file loads, and no two look the same */
  const w=await J(`(async()=>{await FNT.need(FNT.names().join());const c=document.createElement('canvas').getContext('2d');return FNT.names().map(f=>[f,FNT.ok.has(f),...[400,700].map(k=>{c.font=k+" 100px '"+f+"',monospace";return c.measureText('Inspection of the water heater 0123').width})])})()`);
  ok(w.every(x=>x[1]),N+'every font loads',w.filter(x=>!x[1]).join());ok(new Set(w.map(x=>x[2])).size===w.length,N+'each has its own letters');ok(w.every(x=>x[3]!==x[2]||/Courier/.test(x[0])),N+'bold is its own file',w.filter(x=>x[3]===x[2]).join());
  /* Overview text: select words, pick a font */
  await T(`(async()=>{const i=await DB.get('inspections','demo-insp-2');window.__t=(await DB.all('templates')).find(x=>x.name===i.templateName).id;S.tpl=JSON.parse(JSON.stringify(await DB.get('templates',__t)));S.tpl.overview={...(S.tpl.overview||{}),intro:'First line of the overview',introR:null};OPEN.add('tov');OPEN.add('tlbl');S.stack=[{view:'home',sec:0},{view:'tpls',sec:0}];S.view='tpl';await render()})()`);
  const ed=p.locator('[data-rteed="intro"]');await ed.waitFor();
  const sel=()=>ed.evaluate(e=>{e.focus();const r=document.createRange();r.selectNodeContents(e.firstElementChild);const s=getSelection();s.removeAllRanges();s.addRange(r)});
  await sel();await p.waitForTimeout(100);const list=p.locator('[data-rtefont="intro"]');
  ok(await list.locator('optgroup').count()===5,N+'the list is in groups');await list.selectOption('Montserrat');await p.waitForTimeout(200);
  ok((await J('S.tpl.overview.introR'))[0][0].font==='Montserrat',N+'the picked words keep the font',JSON.stringify(await J('S.tpl.overview.introR')));await p.shot('1-overview','[data-rtewrap="intro"]');
  /* Plain comments of the template */
  await p.locator('[data-a="dzstyle"]').click();const box=p.locator('.overlay .dialog');ok(await box.locator('.morefonts[open]').count()===0,N+'the added fonts wait behind More fonts');
  await box.locator('.morefonts summary').click();await box.locator('[data-font="Bitter"]').click();await p.waitForTimeout(200);
  ok(/Bitter/.test(await box.locator('[data-prev]').evaluate(e=>getComputedStyle(e).fontFamily)),N+'the sample shows the font');
  ok(await box.evaluate(e=>e.scrollWidth<=e.clientWidth+1),N+'the style box fits the screen');
  if(process.env.SHOTS){await box.locator('.morefonts').evaluate(e=>e.scrollIntoView({block:'center'}));await p.shot('2-style-box')}
  await box.locator('.btn.primary').click();await p.waitForTimeout(300);ok((await J('S.tpl.design')).cmtFont==='Bitter',N+'plain comments: font kept in the template');
  await p.locator('[data-a="tplsave"]').first().click();await p.waitForTimeout(700);
  /* One comment in the inspection */
  await T(`(async()=>{const i=S.insp=await DB.get('inspections','demo-insp-2');const k=i.sections.findIndex(s=>s.items.some(x=>(x.picked||[]).length));S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.sec=k;S.view='sec';await render()})()`);
  const st=p.locator('[data-a="pkstyle"]').first();await st.waitFor({state:'attached'});await st.evaluate(e=>e.click());await box.locator('.morefonts summary').click();await box.locator('[data-font="Caveat"]').click();await box.locator('[data-bold]').click();
  const sv=box.locator('#stsave');if(await sv.count())await sv.uncheck();await box.locator('.btn.primary').click();await p.waitForTimeout(900);
  ok(JSON.stringify(await J(`DB.get('inspections','demo-insp-2')`)).includes('"font":"Caveat"'),N+'one comment: its own font is saved');
  /* Report on screen and PDF */
  const h=await J(`(async()=>{const r=await pdfHTML(await DB.get('inspections','demo-insp-2'));return r.html})()`);
  ok(['Montserrat','Bitter','Caveat'].every(f=>h.includes(`font-family:'${f}'`)),N+'the report uses all three');
  if(size==='pc'){await T(`window.print=()=>{};localSet('colorhint','1');(async()=>printDoc(await pdfHTML(await DB.get('inspections','demo-insp-2'))))()`);await p.waitForTimeout(600);await p.pdf({path:OUT+'/report.pdf',preferCSSPageSize:true,printBackground:true});await p.evaluate(()=>dispatchEvent(new Event('afterprint')));
    const pf=execFileSync('pdffonts',[OUT+'/report.pdf']).toString();ok(['Montserrat','Bitter','Caveat'].every(f=>pf.includes(f)),N+'PDF: the fonts are in the file',pf)}
  /* Word */
  const file=async(code,n)=>{const b=await T(`(async()=>{let bl;const was=saveBlob;saveBlob=async(n,b)=>{bl=b};try{${code}}finally{saveBlob=was}const a=new Uint8Array(await bl.arrayBuffer());let s='';for(let k=0;k<a.length;k+=8192)s+=String.fromCharCode(...a.subarray(k,k+8192));return btoa(s)})()`);fs.writeFileSync(`${OUT}/${n}.docx`,Buffer.from(b,'base64'));return `${OUT}/${n}.docx`};
  const z=await file(`await exportWord(await DB.get('inspections','demo-insp-2'))`,'report-'+size),x=un(z,'word/document.xml'),E=embedded(z);
  ok(['Montserrat','Bitter','Caveat'].every(f=>x.includes(`w:ascii="${f}"`)),N+'Word: the text uses the fonts');
  ok(['Montserrat','Bitter','Caveat'].every(f=>E[f+' Regular']&&E[f+' Bold'])&&Object.keys(E).length===6,N+'Word: the fonts are inside the file, only those used',JSON.stringify(E));
  ok(/displayBackgroundShape\/><w:embedTrueTypeFonts\/>/.test(un(z,'word/settings.xml')),N+'Word: keeps them when saved again',un(z,'word/settings.xml').slice(-500));
  /* Receipt */
  await T(`(async()=>{S.rcJob=null;S.rcWho='';S.stack=[{view:'home',sec:0}];S.view='rcptset';await render()})()`);await p.locator('[data-rc="font"]').selectOption('Roboto Slab');await p.waitForTimeout(500);
  ok(/Roboto Slab/.test(await p.locator('#rcprev .rcpt').evaluate(e=>getComputedStyle(e).fontFamily)),N+'receipt: the font is used');await p.shot('3-receipt','#rcprev');
  {const j=await T(`(async()=>(await DB.all('jobs')).find(j=>(j.services||[]).length).id)()`),r=embedded(await file(`await exportRcptWord(await DB.get('jobs','${j}'),'main')`,'receipt-'+size));ok(r['Roboto Slab Regular']&&r['Roboto Slab Bold'],N+'receipt in Word: the font is inside',JSON.stringify(r))}
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),N+'nothing runs off the side');
  await p.context().close()}
/* No signal: the service worker keeps the files */
{const require=createRequire(import.meta.url);let chromium;try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
  const ty={'.html':'text/html','.js':'text/javascript','.webmanifest':'application/manifest+json','.png':'image/png'},srv=http.createServer((q,r)=>{let f=path.resolve('docs','.'+decodeURIComponent(q.url.split('?')[0]));if(q.url.split('?')[0].endsWith('/'))f+='/index.html';if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':ty[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
  await new Promise(r=>srv.listen(0,r));const b=await chromium.launch(),c=await b.newContext(),p=await c.newPage(),U=`http://localhost:${srv.address().port}/beta/`;await p.goto(U);
  await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForFunction(()=>navigator.serviceWorker.controller,null,{timeout:60000});
  srv.closeAllConnections();srv.close();await c.setOffline(true);await p.reload();
  ok(await p.evaluate(async()=>{const F=[...document.fonts];const r=await Promise.allSettled(F.map(f=>f.load()));return F.length>=36&&r.every(x=>x.status==='fulfilled')}),'no signal: every font still works');await b.close()}
await done();
