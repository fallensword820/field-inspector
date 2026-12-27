// Property information on its own page of the report (Report design & layout > Pages in this report), in the PDF and in Word.
// Run: node build-beta.mjs && node tests/property-page.mjs   (SHOTS=<folder> also saves screenshots, PDFs and Word files)
import fs from 'node:fs';import {execFileSync} from 'node:child_process';import {start} from './_app.mjs';
const {open,ok,done}=await start(),SHOTS=process.env.SHOTS||'',OUT=SHOTS||'/tmp/property-page';fs.mkdirSync(OUT,{recursive:true});
const INFO={address:'1450 County Road 12',city:'Millbrook, IN 46000',client:'Sample Client',phone:'(555) 555-0100',email:'client@example.com',date:'2026-12-22',inspector:'Pat Inspector',yearBuilt:'1949',type:'Single family, Two story',entrance:'North',occupancy:'Vacant',weather:'Sunny',recentRain:'Yes',ground:'Dry',temp:"40's",lowTemp:"20's",time:'12:49 PM',endTime:'5:02 PM',sqft:'1850',foundation:'Basement & crawlspace',utilities:'All on',present:"Buyer, Buyer's agent"};
for(const size of process.env.SIZE?[process.env.SIZE]:['phone','tablet','pc']){const p=await open(size),T=p.T,N=size+': ';
  await T(`(async()=>{window.print=()=>{};localSet('colorhint','1');const i=await DB.get('inspections','demo-insp-2');i.info=${JSON.stringify(INFO)};delete i.jobId;await DB.put('inspections',i);
    const t=(await DB.all('templates')).find(x=>x.name===i.templateName),m=makeMasterTemplate();t.locked=false;t.overview=m.overview;t.design={...DESIGN0,...m.design};delete t.design.propAt;await DB.put('templates',t);window.__t=t.id;window.__d=JSON.stringify(t.design)})()`);
  const setD=o=>T(`(async()=>{const t=await DB.get('templates',__t);t.design={...JSON.parse(__d),...${JSON.stringify(o)}};await DB.put('templates',t)})()`);
  /* The report's pages, by heading, and which one holds the property information */
  const pages=()=>T(`(async()=>{const r=await pdfHTML(await DB.get('inspections','demo-insp-2')),d=document.createElement('div');d.innerHTML=r.html;const S=[...d.querySelectorAll('section')].map(s=>({h:(s.querySelector('.rband')||{}).textContent||(s.classList.contains('pcover')?'Cover':''),pb:s.classList.contains('pbreak'),prop:/State of occupancy/.test(s.textContent),n:(s.textContent.match(/State of occupancy/g)||[]).length}));return {order:S.slice(0,4).map(s=>s.h.trim()),prop:S.filter(s=>s.prop),all:S}})()`);
  const word=async n=>{const w=await T(`(async()=>{const i=await DB.get('inspections','demo-insp-2');let bl;const was=saveBlob;saveBlob=async(n,b)=>{bl=b};try{await exportWord(i)}finally{saveBlob=was}const a=new Uint8Array(await bl.arrayBuffer());let s='';for(let k=0;k<a.length;k+=8192)s+=String.fromCharCode(...a.subarray(k,k+8192));return btoa(s)})()`);
    fs.writeFileSync(`${OUT}/${n}.docx`,Buffer.from(w,'base64'));return execFileSync('unzip',['-p',`${OUT}/${n}.docx`,'word/document.xml'],{maxBuffer:1e9}).toString()};
  const pdf=async n=>{await T(`(async()=>printDoc(await pdfHTML(await DB.get('inspections','demo-insp-2'))))()`);await p.waitForTimeout(500);await p.pdf({path:`${OUT}/${n}.pdf`,preferCSSPageSize:true});await p.evaluate(()=>dispatchEvent(new Event('afterprint')))};
  if(process.env.BEFORE){await word('before');await pdf('before');break}
  /* A template saved before this setting: own page, right after the overview */
  const a=await pages();ok(a.order.slice(0,4).join('|')==='Cover|Inspection Overview|Property Information|Summary',N+'own page right after the overview',a.order.join('|'));
  ok(a.prop.length===1&&a.prop[0].pb&&a.prop[0].n===1,N+'printed once, on a new page',JSON.stringify(a.prop));
  ok(await T(`(async()=>{const r=await pdfHTML(await DB.get('inspections','demo-insp-2')),d=document.createElement('div');d.innerHTML=r.html;const w=d.querySelectorAll('.pwalk');return w.length===1&&!!w[0].closest('.ppropinfo')})()`),N+'the walk-through note is under the property information');
  /* Short overviews without opening text (septic, WDI), radon and re-inspections stay as they were */
  await setD({ovIntro:false});const b=await pages();ok(b.prop.length===1&&b.prop[0].h.trim()==='Inspection Overview',N+'no opening text: stays on the overview',JSON.stringify(b.prop));
  await setD({ovOn:false});ok(!(await pages()).prop.length,N+'overview off (radon): still left out');
  await setD({ovProp:false});ok(!(await pages()).prop.length,N+'table turned off before: still left out');
  await setD({});ok(await T(`(async()=>{const i=await DB.get('inspections','demo-insp-2');return (await designOf({...i,kind:'reinsp'})).propAt+designFrom(makeReinspTemplate()).propAt+designFrom(makeSepticTemplate()).propAt+designFrom(makeRadonTemplate()).propAt})()`)==='ovovovoff',N+'re-inspection, septic and radon unchanged');
  /* An order saved before: the page goes right after the overview, and can be moved */
  await setD({flow:['summary','overview','docs','agree']});const c=await pages();ok(c.order.slice(1,4).join('|')==='Summary|Inspection Overview|Property Information',N+'saved order: after the overview',c.order.join('|'));
  /* The setting */
  await setD({});await T(`(async()=>{S.tpl=JSON.parse(JSON.stringify(await DB.get('templates',__t)));S.stack=[{view:'home',sec:0},{view:'tpl',sec:0}];S.view='design';await render()})()`);
  const btn=v=>p.locator(`#dz-prop [data-v="${v}"]`),on=()=>p.locator('#dz-prop .on').allInnerTexts();await btn('own').waitFor();ok((await on()).join()==='Its own page',N+'setting starts on its own page');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),N+'nothing runs off the side');await p.shot('setting','#dz-prop');
  const flow=()=>p.evaluate(()=>/Property information page/.test(document.querySelector('[data-det="dzflow"]').textContent));ok(await flow(),N+'listed under Order of the report');
  await btn('ov').click();await p.waitForTimeout(250);ok((await on()).join()==='On the overview page'&&!(await flow()),N+'on the overview page: not in the order list');
  await p.locator('[data-a="dzsave"]').first().click();await p.waitForTimeout(700);const d=await pages();ok(d.prop.length===1&&d.prop[0].h.trim()==='Inspection Overview',N+'saved: back on the overview page',JSON.stringify(d.prop));
  await setD({propAt:'off'});ok(!(await pages()).prop.length,N+'left out');
  await setD({propAt:'own',ovOn:false});ok((await pages()).order[1]==='Property Information',N+'own page works without an overview');
  await setD({});
  if(SHOTS){await T(`(async()=>{S.insp=await DB.get('inspections','demo-insp-2');S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.view='proof';await render()})()`);await p.waitForFunction(()=>!document.getElementById('pfwait')&&document.querySelector('.pfframe'));await p.shot('proofread','.ppropinfo')}
  if(size==='pc'){const x=await word('after');await pdf('after');const at=x.indexOf('Property Information'),ps=x.lastIndexOf('<w:p>',at);
    ok(at>0&&/pageBreakBefore/.test(x.slice(ps,at)),N+'Word: starts a new page');{const g=n=>execFileSync('pdftotext',['-f',String(n),'-l',String(n),`${OUT}/after.pdf`,'-']).toString();ok(/How items are rated/.test(g(2))&&/qualified\s+contractor\./.test(g(2))&&/Property Information/.test(g(3))&&/Lowest temp/.test(g(3))&&/walk-through/.test(g(3))&&/Summary/.test(g(4)),'PDF: overview on page 2, property information on page 3, summary on page 4')}
    ok(x.split('State of occupancy').length===2,N+'Word: printed once');
    await setD({propAt:'ov'});ok(!(await word('overview')).includes('Property Information'),N+'Word: on the overview page')}
  /* One page each, also with wider letters (a phone has no Calibri) and with a longer overview; one that is far too long runs on at full size */
  const one=()=>T(`(async()=>{const r=await pdfHTML(await DB.get('inspections','demo-insp-2')),d=document.createElement('div');d.style.cssText='position:absolute;left:0;top:0;width:682px;zoom:'+1/(parseFloat(getComputedStyle(document.documentElement).zoom)||1);d.innerHTML=r.html;document.body.append(d);const o=[...d.querySelectorAll('.pone')].map(s=>[s.offsetHeight,s.style.fontSize]);d.remove();return {o,w:r.one}})()`);
  const long=n=>T(`(async()=>{const t=await DB.get('templates',__t);t.overview.introR=null;t.overview.intro=makeMasterTemplate().overview.intro+'\\n'+Array(${n}).fill('Any more wording the inspector adds to the overview takes up another line or two of this page, like this one does here.').join('\\n');await DB.put('templates',t)})()`);
  const fits=x=>x.o.length===2&&x.o.every(o=>o[0]<=888);
  await setD({});const f0=await one();ok(fits(f0),N+'overview and property page fit',JSON.stringify(f0));
  await long(6);const f1=await one();ok(fits(f1)&&parseFloat(f1.o[0][1])<100&&f1.w.ov<1,N+'a longer overview gets slightly smaller letters, in Word too',JSON.stringify(f1));
  if(size==='pc'){await pdf('longer');await word('longer');const g=execFileSync('pdftotext',['-f','3','-l','3',`${OUT}/longer.pdf`,'-']).toString();ok(/Property Information/.test(g),N+'PDF: a longer overview still takes one page')}
  await long(60);const f2=await one();ok(f2.o[0][1]===''&&f2.w.ov===1,N+'a far too long one keeps its size',JSON.stringify(f2.o));
  await long(0);await p.addStyleTag({content:'.paper{font-family:"DejaVu Sans",sans-serif!important}'});const f3=await one();ok(fits(f3)&&parseFloat(f3.o[0][1])<100&&Math.abs(f3.w.ov-f0.w.ov)<.05,N+'wider letters: still one page each, and Word stays as it was',JSON.stringify([f0,f3]));
  if(size==='pc'){await pdf('wide');const g=n=>execFileSync('pdftotext',['-f',String(n),'-l',String(n),`${OUT}/wide.pdf`,'-']).toString();ok(/Property Information/.test(g(3))&&/walk-through/.test(g(3))&&/Summary/.test(g(4)),'PDF with wider letters: one page each')}
  await p.context().close()}
await done();
