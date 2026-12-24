// Full-width section header photo: Edit template (layout, which photo, height, part kept), the report page, Word, and a photo added on site.
// Run: node build-beta.mjs && node tests/header-wide.mjs   (SHOTS=<folder> also saves phone and PC screenshots, the PDF and the Word file)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=+process.env.PORT||8873,SHOTS=process.env.SHOTS||'',bad=[];
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)bad.push(t)};
const b=await chromium.launch();
for(const [name,vp,touch] of [['phone',{width:412,height:860},true],['pc',{width:1280,height:860},false]]){
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:SHOTS?2:1,...(touch?{hasTouch:true,isMobile:true}:{})});
  await ctx.addInitScript(h=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1')},PIN);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>r.abort());
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>bad.push(name+' page error: '+e.message));
  await p.goto(`http://localhost:${PORT}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});
  const T=s=>p.evaluate(s=>window.__T(s),s);
  const shot=async(n,sel)=>{if(!SHOTS)return;await p.waitForTimeout(300);await p.evaluate(s=>{document.querySelectorAll('.toast').forEach(x=>x.remove());const e=document.querySelector(s);if(e)scrollTo(0,e.getBoundingClientRect().top+scrollY-innerHeight*.22)},sel);await p.waitForTimeout(250);await p.screenshot({path:`${SHOTS}/${n}-${name}.png`})};
  for(let k=0;k<120;k++){if(await T(`(async()=>!!document.querySelector('#calbody')&&!!(await DB.get('inspections','demo-insp-2')))()`))break;await p.waitForTimeout(250)}
  /* A yard drawing (1500 x 900) for left, a logo for center */
  await T(`(async()=>{const mk=async(id,w,h,d,x)=>{const c=document.createElement('canvas');c.width=w;c.height=h;d(c.getContext('2d'));await DB.put('photos',{id,blob:await new Promise(r=>c.toBlob(r,'image/jpeg',.9)),...x})};
    const yard=g=>{g.fillStyle='#fdf0d5';g.fillRect(0,0,1500,900);g.fillStyle='#222';g.font='bold 54px sans-serif';g.textAlign='center';g.fillText('Plant the right tree in the right place',750,90);g.fillStyle='#7db35a';g.fillRect(0,700,1500,200);
      g.fillStyle='#e8d98a';g.fillRect(330,500,360,220);g.fillStyle='#5b5f66';g.beginPath();g.moveTo(290,510);g.lineTo(510,360);g.lineTo(730,510);g.fill();g.fillStyle='#fff';g.fillRect(380,560,70,70);g.fillRect(570,560,70,70);g.fillStyle='#8a4b2a';g.fillRect(480,590,60,130);
      for(const [x,y,r,c] of [[130,470,110,'#2f6b3a'],[880,430,130,'#3f7f3a'],[1120,500,100,'#4f8f3f'],[1350,560,80,'#c06a94']]){g.fillStyle='#6b4a2f';g.fillRect(x-14,y,28,250);g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
      g.fillStyle='#222';g.font='36px sans-serif';g.fillText('Keep limbs 6 feet or more from the roof',750,850)};
    const logo=g=>{g.fillStyle='#fff';g.fillRect(0,0,600,400);g.strokeStyle='#222';g.lineWidth=26;g.beginPath();g.moveTo(60,230);g.lineTo(300,70);g.lineTo(540,230);g.stroke();g.fillStyle='#111';g.font='bold 100px sans-serif';g.textAlign='center';g.fillText('Grounds',300,350)};
    await mk('ref-yard',1500,900,yard,{ref:true});await mk('ref-logo',600,400,logo,{ref:true});await mk('own1',1200,900,g=>{g.fillStyle='#4477aa';g.fillRect(0,0,1200,900);g.fillStyle='#b33';g.fillRect(300,300,600,600)},{inspectionId:'demo-insp-2'});
    const i=await DB.get('inspections','demo-insp-2'),t=(await DB.all('templates')).find(x=>x.name===i.templateName),s=i.sections[0];window.__tid=t.id;window.__sn=s.base||s.name;
    const x=t.sections.find(x=>x.name===__sn);x.hpL='ref-yard';x.hphoto='ref-logo';delete x.hpR;delete x.hpW;delete x.hpH;delete x.hpY;t.locked=false;await DB.put('templates',t);
    window.__si=t.sections.indexOf(x);S.tpl=JSON.parse(JSON.stringify(t));S.stack=[{view:'home',sec:0}];S.view='tpl';await render()})()`);
  const si=await T('__si'),btn=(k,v)=>p.locator(`[data-a="thpw"][data-si="${si}"][data-k="${k}"][data-v="${v}"]`),tap=async(k,v)=>{await btn(k,v).click();await p.waitForTimeout(500)};
  const box=`[data-a="thpw"][data-si="${si}"]`;
  ok(await btn('hpW','').getAttribute('aria-pressed')==='true',name+': starts on left, center, right');
  await shot('1-off',box);
  await tap('hpW','1');ok(await T(`S.tpl.sections[__si].hpW`)==='hphoto',name+': full width starts with the center photo');
  await tap('use','hpL');ok(await T(`S.tpl.sections[__si].hpW`)==='hpL',name+': the left photo can be used instead');
  const R=()=>p.evaluate(()=>{const e=document.querySelector('.hpwbox .hpwide'),i=e.querySelector('img');return {w:i.offsetWidth/e.offsetWidth,r:i.offsetHeight/i.offsetWidth}});
  let r=await R();ok(Math.abs(r.w-1)<.01&&Math.abs(r.r-.6)<.02,name+': whole photo fills the width and keeps its shape');
  await shot('2-whole',box);
  await tap('hpH','2.5');r=await R();ok(Math.abs(r.w-1)<.01&&Math.abs(r.r-2.5/7)<.02,name+': 2.5" height keeps the full width');
  await tap('hpH','1');await tap('hpY','bottom');await shot('3-one-inch',box);await tap('hpH','2.5');await shot('3-height',box);
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+': nothing runs off the side');
  ok(await T(`(()=>{const x=S.tpl.sections[__si];return x.hpL==='ref-yard'&&x.hphoto==='ref-logo'})()`),name+': no photo is lost');
  await p.locator('[data-a="tplsave"],[data-a="tsave"]').first().click();await p.waitForTimeout(700);
  ok(await T(`(async()=>{const x=(await DB.get('templates',__tid)).sections[__si];return x.hpW+x.hpH+x.hpY})()`)==='hpL2.5bottom',name+': Save template keeps it');
  /* Report page and Word */
  const rep=async f=>JSON.parse(await T(`(async()=>{const i=await DB.get('inspections','demo-insp-2'),D=await designOf(i),e=document.createElement('div');e.className='paper';e.style.cssText='width:706px;box-sizing:border-box;position:absolute;left:0;top:0';e.innerHTML=await sectionHTML(i.sections[0],D);document.body.append(e);await Promise.all([...e.querySelectorAll('img')].map(x=>x.decode().catch(()=>{})));
    const w=e.querySelector('.hpwide img'),o={w:w&&w.offsetWidth,h:w&&w.offsetHeight,n:e.querySelectorAll('img').length,wide:!!w};e.remove();return JSON.stringify(o)})()`));
  r=await rep();ok(r.w===672&&Math.abs(r.h-240)<=2,`${name}: report prints it 7" wide and 2.5" tall (${r.w} x ${r.h})`);
  const word=async()=>T(`(async()=>{const i=await DB.get('inspections','demo-insp-2');let bl;const was=saveBlob;saveBlob=async(n,b)=>{bl=b};try{await exportWord(i)}finally{saveBlob=was}const a=new Uint8Array(await bl.arrayBuffer());let s='';for(let k=0;k<a.length;k+=8192)s+=String.fromCharCode(...a.subarray(k,k+8192));return btoa(s)})()`);
  fs.mkdirSync('/tmp/hw',{recursive:true});fs.writeFileSync(`/tmp/hw/${name}.docx`,Buffer.from(await word(),'base64'));
  const {execFileSync}=await import('node:child_process');const xml=execFileSync('unzip',['-p',`/tmp/hw/${name}.docx`,'word/document.xml'],{maxBuffer:1e9}).toString();
  ok(xml.includes(`cx="${672*9525}" cy="${240*9525}"`),name+': Word has it 7" wide and 2.5" tall');
  ok(/w:pgSz w:w="12240" w:h="15840"/.test(xml)&&!xml.includes('w:w="11906"'),name+': Word pages are US Letter, like the PDF');
  /* The shortest height, 1", in the report page and Word */
  await T(`(async()=>{const t=await DB.get('templates',__tid);t.sections[__si].hpH='1';await DB.put('templates',t)})()`);r=await rep();
  ok(r.w===672&&Math.abs(r.h-96)<=1,`${name}: a 1" tall photo still prints 7" wide (${r.w} x ${r.h})`);
  fs.writeFileSync(`/tmp/hw/${name}-1in.docx`,Buffer.from(await word(),'base64'));
  ok(execFileSync('unzip',['-p',`/tmp/hw/${name}-1in.docx`,'word/document.xml'],{maxBuffer:1e9}).toString().includes(`cx="${672*9525}" cy="${96*9525}"`),name+': Word has it 7" wide and 1" tall');
  /* An open full-width spot takes a photo from the inspection; a photo set for another spot still prints */
  await T(`(async()=>{const t=await DB.get('templates',__tid),x=t.sections[__si];delete x.hpL;await DB.put('templates',t);const i=await DB.get('inspections','demo-insp-2');i.sections[0].photos=['own1'];delete i.sections[0].hpL;await DB.put('inspections',i);
    S.tpl=null;S.insp=i;S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.sec=0;OPEN.add('sp_'+i.sections[0].id);S.view='sec';await render()})()`);
  ok(await p.locator('.secph .hprow.wide .hpimg').count()===1,name+': the inspection shows one full-width spot');
  await shot('4-inspection','.secph .hprow');
  await p.locator('.secph .ph [data-a="hpto"]').first().click();await p.waitForTimeout(500);
  r=await rep();ok(r.wide,name+': one tap on "Full width" puts the photo across the header');
  const n0=r.n;
  await T(`(async()=>{const i=S.insp;await DB.put('photos',{...(await DB.get('photos','own1')),id:'own2'});i.sections[0].hpR='own2';await saveInsp()})()`);r=await rep();ok(r.n===n0+1,name+': a photo of this inspection in the right spot is not lost');
  await T(`(async()=>{const i=S.insp,s=i.sections[0];delete s.hpR;delete s.hpL;s.photos=[];await saveInsp();const t=await DB.get('templates',__tid),x=t.sections[__si];x.hpL='ref-yard';await DB.put('templates',t)})()`);
  if(SHOTS&&name==='pc'){fs.copyFileSync(`/tmp/hw/${name}-1in.docx`,`${SHOTS}/report.docx`);await T(`window.print=()=>{};localSet('colorhint','1');0`);
    for(const [nm,set] of [['before','delete x.hpW'],['after',"x.hpW='hpL';x.hpH='1';x.hpY='bottom'"],['whole',"x.hpW='hpL';delete x.hpH"]]){
      await T(`(async()=>{const t=await DB.get('templates',__tid),x=t.sections[__si];${set};await DB.put('templates',t);await printDoc(await pdfHTML(await DB.get('inspections','demo-insp-2')))})()`);
      await p.waitForTimeout(500);await p.pdf({path:`${SHOTS}/report-${nm}.pdf`,preferCSSPageSize:true,printBackground:true});await p.evaluate(()=>dispatchEvent(new Event('afterprint')))}}
  await ctx.close();
}
await b.close();srv.close();
if(bad.length){console.error('\n'+bad.length+' problem(s):\n'+bad.join('\n'));process.exit(1)}console.log('\nAll good');
