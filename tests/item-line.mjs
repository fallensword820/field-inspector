// Line at the top of each item in the report: thickness and color, on the screen, in the PDF and in Word (Jacob 2027-01-01).
// Run: node build-beta.mjs && node tests/item-line.mjs   (SHOTS=<folder> also saves screenshots, PDFs and Word files)
import fs from 'node:fs';import {execFileSync} from 'node:child_process';import {start} from './_app.mjs';
const {open,ok,done}=await start(),SHOTS=process.env.SHOTS||'',OUT=SHOTS||'/tmp/item-line';fs.mkdirSync(OUT,{recursive:true});
await Promise.all(['phone','tablet','pc'].map(async size=>{const p=await open(size),T=p.T,N=size+': ';
  /* Items with and without words beside the heading, two bare headings in a row, always-in-report lines, and a section printed as a table */
  await T(`(async()=>{window.print=()=>{};localSet('colorhint','1');const i=await DB.get('inspections','demo-insp-2'),P=(id,text,color)=>({id,text,color});
    const I=(id,name,x)=>({id,name,rating:'',mat:[],notes:'',photos:[],comments:[],picked:[],...x}),mk=(k,name)=>({id:'sec'+k,name,base:name,photos:[],items:[
      I('a'+k,'Gutters',{picked:[P('p1'+k,'Always keep at least a 6 foot extension directing water away from the home. All downspouts need routine maintenance to prevent failure.','blue')]}),
      I('b'+k,'Siding',{mat:['Vinyl'],picked:[P('p2'+k,'Showing signs of normal wear and weathering. The siding will need routine maintenance.','blue')]}),I('c'+k,'Soffit'),I('d'+k,'Fascia'),
      I('e'+k,'Dryer vents',{picked:[P('p3'+k,'The vent appeared to operate normally. Monitor for lint build-up, check for proper air flow, and clean as needed.','blue')],notes:'North side.'})]});
    i.sections=[mk(0,'Exterior'),mk(1,'Attic')];i.sections[0].refs=[{id:'r1',caption:'The guttering system needs to be caulked, maintained, and kept clear. Check it when raining and clean or repair as needed.',pos:'after:Gutters',align:'center'}];i.phsz={};await DB.put('inspections',i);
    const t=(await DB.all('templates')).find(x=>x.name===i.templateName);t.locked=false;t.design={...designFrom(t),unrated:true};delete t.design.itW;delete t.design.itC;
    t.sections=t.sections.filter(x=>!['Exterior','Attic'].includes(x.name));t.sections.push({id:'sx',name:'Exterior',items:[]},{id:'sy',name:'Attic',items:[],table:true});await DB.put('templates',t);window.__t=t.id})()`);
  const setD=o=>T(`(async()=>{const t=await DB.get('templates',__t);t.design={...t.design,...${JSON.stringify(o)}};await DB.put('templates',t)})()`);
  const rep=()=>T(`(async()=>{const r=await pdfHTML(await DB.get('inspections','demo-insp-2')),d=document.createElement('div');d.style.cssText='position:absolute;left:0;top:0;width:682px';d.innerHTML=r.html;document.body.append(d);
    const L=[...d.querySelectorAll('[data-sid="sec0"] .ritem')].filter(e=>e.querySelector('.rhead')).map(e=>{const c=getComputedStyle(e),h=getComputedStyle(e.querySelector('.rhead'));return [parseFloat(c.borderTopWidth),c.borderTopColor,parseFloat(c.borderBottomWidth),parseFloat(h.borderBottomWidth)]}),tb=d.querySelectorAll('.ptbl .itl').length;d.remove();return {L,tb,html:r.html}})()`);
  const a=await rep();ok(a.L.length===5&&a.L.every((x,k)=>x[0]===0&&(!k||x[2]+x[3]>0))&&!/itl|--il/.test(a.html),N+'without the setting a report prints as before',JSON.stringify(a.L));
  /* The card */
  const design=async()=>{await T(`(async()=>{S.tpl=JSON.parse(JSON.stringify(await DB.get('templates',__t)));S.stack=[{view:'home',sec:0},{view:'tpl',sec:0}];S.view='design';await render()})()`);await p.locator('#dz-itline').waitFor()};await design();
  ok(await p.locator('#dz-itline .seg .on').innerText()==='None'&&await p.locator('#dz-itline .palrow').count()===0,N+'starts on None, without colors');
  const pv=()=>p.evaluate(()=>{const c=getComputedStyle(document.querySelector('#dzprev .ritem'));return [parseFloat(c.borderTopWidth),c.borderTopColor]}),g=[];
  for(const v of ['1','2','3','4.5']){await p.locator(`#dz-itline [data-v="${v}"]`).click();await p.waitForTimeout(200);g.push((await pv())[0])}ok(g.every((x,k)=>x>0&&(!k||x>g[k-1])),N+'each thickness shows in the preview',g.join());
  await p.locator('#dz-itline [data-v="2"]').click();await p.waitForTimeout(200);ok((await pv())[1]==='rgb(0, 0, 0)',N+'black unless changed');
  await p.locator('#dz-itline .sw[data-v="B3261E"]').click();await p.waitForTimeout(200);ok((await pv())[1]==='rgb(179, 38, 30)'&&await p.locator('#dz-itline .sw.on[data-v="B3261E"]').count()===1,N+'a color shows in the preview');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),N+'nothing runs off the side');await p.shot('1-setting','#dz-itline');
  await p.locator('[data-a="dzsave"]').first().click();await p.waitForTimeout(600);ok(await T(`(async()=>{const d=(await DB.get('templates',__t)).design;return d.itW+d.itC})()`)==='2B3261E',N+'Save design keeps it');
  const b=await rep();ok(b.L.length===5&&b.L.every(x=>x[0]>=2&&x[1]==='rgb(179, 38, 30)'&&!x[2]&&!x[3]),N+'every item has the line, and the gray lines are gone',JSON.stringify(b.L));ok(!b.tb&&/ptbl/.test(b.html),N+'a section printed as a table keeps its own lines');
  ok(/class="ritem" style="margin-top:2px;">/.test(b.html),N+'an always-in-report line stays tight under its item');
  /* View report, Proofread & edit */
  await setD({itW:'1',itC:'000000'});for(const v of ['report','proof']){await T(`(async()=>{S.insp=await DB.get('inspections','demo-insp-2');S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.view='${v}';await render()})()`);if(v==='proof')await p.waitForFunction(()=>!document.getElementById('pfwait')&&document.querySelector('.pfframe'));
    ok(await p.evaluate(()=>{const L=[...document.querySelectorAll('.ritem.itl')];return L.length===5&&L.every(e=>parseFloat(getComputedStyle(e).borderTopWidth)>0)}),N+v+' shows it');await p.shot('2-'+v,'.ritem.itl')}
  if(size!=='pc')return;
  for(const [n,o] of [['black-thin',{itW:'1',itC:'000000'}],['red-thick',{itW:'3',itC:'B3261E'}],['none',{itW:'0'}]]){await setD(o);
    await T(`(async()=>printDoc(await pdfHTML(await DB.get('inspections','demo-insp-2'))))()`);await p.waitForTimeout(500);await p.pdf({path:`${OUT}/${n}.pdf`,preferCSSPageSize:true});await p.evaluate(()=>dispatchEvent(new Event('afterprint')));
    const w=await T(`(async()=>{const i=await DB.get('inspections','demo-insp-2');let bl;const was=saveBlob;saveBlob=async(n,b)=>{bl=b};try{await exportWord(i)}finally{saveBlob=was}const a=new Uint8Array(await bl.arrayBuffer());let s='';for(let k=0;k<a.length;k+=8192)s+=String.fromCharCode(...a.subarray(k,k+8192));return btoa(s)})()`);
    fs.writeFileSync(`${OUT}/${n}.docx`,Buffer.from(w,'base64'));const x=execFileSync('unzip',['-p',`${OUT}/${n}.docx`,'word/document.xml'],{maxBuffer:1e9}).toString(),L=(x.match(/<w:bottom [^>]*>/g)||[]).filter(y=>y.includes(`w:sz="${+o.itW*8}"`)&&y.includes(`w:color="${o.itC}"`)&&!/w:space="[1-9]/.test(y)),k=(x.match(/w:lineRule="exact"/g)||[]).length;
    ok(n==='none'?k===0:k===5&&L.length>=5,N+'Word, '+n+': a line for each of the 5 items',k+' '+L.length)}}));
await done();
