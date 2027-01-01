// Section header photos: the logo is one size in every section, and photos beside it share one height, in the PDF, Proofread & edit and Word, without being stretched.
// Run: node build-beta.mjs && node tests/header-photo-match.mjs   (SHOTS=<folder> also saves screenshots, the PDF and the Word file)
import fs from 'node:fs';import {execFileSync} from 'node:child_process';import {start} from './_app.mjs';
const {open,ok,done}=await start(),SHOTS=process.env.SHOTS||'',near=(a,b,t=2)=>Math.abs(a-b)<=t;
for(const size of ['phone','tablet','pc']){const p=await open(size),T=p.T,N=size+': ';
  await T(`(async()=>{const mk=async(id,w,h,d,x)=>{const c=document.createElement('canvas');c.width=w;c.height=h;d(c.getContext('2d'),w,h);await DB.put('photos',{id,blob:await new Promise(r=>c.toBlob(r,'image/jpeg',.9)),...x})};
    const logo=(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.strokeStyle='#16324f';g.lineWidth=24;g.strokeRect(12,12,w-24,h-24);g.beginPath();g.moveTo(w*.12,h*.55);g.lineTo(w/2,h*.16);g.lineTo(w*.88,h*.55);g.stroke();g.fillStyle='#16324f';g.font='bold '+Math.round(h*.24)+'px sans-serif';g.textAlign='center';g.fillText('GROUNDS',w/2,h*.85,w*.8)};
    const scene=(g,w,h)=>{const s=g.createLinearGradient(0,0,0,h);s.addColorStop(0,'#8fc1e8');s.addColorStop(.6,'#dcecf7');g.fillStyle=s;g.fillRect(0,0,w,h);g.fillStyle='#6f9d52';g.fillRect(0,h*.72,w,h);const u=Math.min(w,h),x=w/2,y=h*.75;g.fillStyle='#d9c9a8';g.fillRect(x-u*.3,y-u*.3,u*.6,u*.32);g.fillStyle='#59463c';g.beginPath();g.moveTo(x-u*.36,y-u*.3);g.lineTo(x,y-u*.54);g.lineTo(x+u*.36,y-u*.3);g.fill();g.fillStyle='#7b3b2a';g.fillRect(x-u*.05,y-u*.18,u*.1,u*.2);g.fillStyle='#fff';g.fillRect(x-u*.23,y-u*.2,u*.11,u*.1);g.fillRect(x+u*.12,y-u*.2,u*.11,u*.1)};
    await mk('ref-lg',800,600,logo,{ref:true});await mk('ref-flat',1600,200,logo,{ref:true});await mk('ref-ban',1350,600,logo,{ref:true});await mk('ref-dia',1600,533,logo,{ref:true});for(const [id,w,h] of [['ph43',1280,960],['ph169',1280,720],['phtall',960,1280],['phpan',2400,600]])await mk(id,w,h,scene,{inspectionId:'demo-insp-2'});
    window.__set=async(tpl,own,hpIn)=>{const i=await DB.get('inspections','demo-insp-2'),t=(await DB.all('templates')).find(x=>x.name===i.templateName),s=i.sections[0],ts=t.sections.find(x=>x.name===baseName(s));i.sections=[s];s.refs=[];delete i.cover;s.items.forEach(it=>{it.photos=[]});s.photos=[];
      for(const k of ['hpL','hphoto','hpR']){delete s[k];delete ts[k]}delete ts.hpW;Object.assign(ts,tpl);Object.assign(s,own);t.design={...designFrom(t)};if(hpIn)t.design.hpIn=hpIn;else delete t.design.hpIn;await DB.put('templates',t);await DB.put('inspections',i);S.insp=i;return i};
    window.__rep=async w=>{const i=await DB.get('inspections','demo-insp-2'),D=await designOf(i),e=document.createElement('div');e.className='paper';e.style.cssText='width:'+w+'px;padding:0;border:0;position:absolute;left:0;top:0;zoom:'+1/(parseFloat(getComputedStyle(document.documentElement).zoom)||1);e.innerHTML=await sectionHTML(i.sections[0],D);document.body.append(e);await Promise.all([...e.querySelectorAll('img')].map(x=>x.decode().catch(()=>{})));
      const R=e.getBoundingClientRect(),o={match:!!e.querySelector('.hpmatch'),im:[...e.querySelectorAll('img')].map(x=>{const r=x.getBoundingClientRect();return {id:pidOfURL(x.getAttribute('src')),w:r.width,h:r.height,l:r.left-R.left,r:r.right-R.left}})};e.remove();return o};
    window.__word=async()=>{const i=await DB.get('inspections','demo-insp-2');let bl;const was=saveBlob;saveBlob=async(n,b)=>{bl=b};try{await exportWord(i)}finally{saveBlob=was}const a=new Uint8Array(await bl.arrayBuffer());let s='';for(let k=0;k<a.length;k+=8192)s+=String.fromCharCode(...a.subarray(k,k+8192));return btoa(s)};0})()`);
  const word=async()=>{const f=`/tmp/hpm-${size}.docx`;fs.writeFileSync(f,Buffer.from(await T('__word()'),'base64'));const x=execFileSync('unzip',['-p',f,'word/document.xml'],{maxBuffer:1e9}).toString();return [...x.matchAll(/<wp:extent cx="(\d+)" cy="(\d+)"/g)].map(m=>({w:m[1]/9525,h:m[2]/9525}))};
  const L='ref-lg',cases=[
    ['logo left, normal photo right',{hpL:L},{hpR:'ph43'}],['logo left, wide photo right',{hpL:L},{hpR:'ph169'}],['logo left, tall photo right',{hpL:L},{hpR:'phtall'}],
    ['logo center, two photos',{hphoto:L},{hpL:'ph43',hpR:'phtall'}],['logo center, two very wide photos',{hphoto:L},{hpL:'phpan',hpR:'phpan'}],['logos left and right, wide photo center',{hpL:L,hpR:L},{hphoto:'ph169'}],
    ['logo left, two wide photos',{hpL:L},{hphoto:'ph169',hpR:'ph169'}],['set height 1.25"',{hpL:L},{hpR:'ph169'},'1.25']];
  for(const [n,tpl,own,h] of cases){await T(`__set(${JSON.stringify(tpl)},${JSON.stringify(own)},${JSON.stringify(h||'')})`);const r=await T('__rep(672)'),i=JSON.stringify(r),lg=r.im.find(x=>/^ref/.test(x.id)),S=[...r.im].sort((a,b)=>a.l-b.l);
    ok(r.match&&r.im.every(x=>near(x.h,lg.h)),N+n+': every photo is as tall as the logo',i);
    ok(S.every((x,k)=>x.l>=-1&&x.r<=673&&(!k||x.l>=S[k-1].r+4)),N+n+': nothing overlaps or runs off the page',i);
    if(tpl.hphoto||own.hphoto){const c=r.im.find(x=>x.id===(tpl.hphoto||own.hphoto)&&x.l>5&&x.r<667);ok(c&&near((c.l+c.r)/2,336),N+n+': the center one is centered',i)}
    const w=await word();ok(w.length===r.im.length&&w.every((x,k)=>near(x.w,r.im[k].w)&&near(x.h,r.im[k].h)),N+n+': Word prints the same sizes',JSON.stringify(w)+i);
    if(n===cases[0][0]){ok(near(lg.h,164),N+'a normal 4:3 logo prints 1.7" tall',lg.h);const q=await T('__rep(336)');ok(q.im.every(x=>near(x.h,82)),N+'a half-size preview shrinks them together',JSON.stringify(q));
      await T(`(async()=>{S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.view='proof';await render()})()`);await p.waitForFunction(()=>document.querySelector('#pfsheet .hpmatch')&&!document.getElementById('pfwait'));
      const a=await p.evaluate(()=>[...document.querySelectorAll('#pfsheet .hpmatch img')].map(x=>x.getBoundingClientRect().height));ok(a.length===2&&near(a[0],a[1],1),N+'Proofread & edit shows them the same height',a.join())}
    if(SHOTS&&size==='pc'&&n===cases[0][0])fs.copyFileSync('/tmp/hpm-pc.docx',SHOTS+'/report.docx')}
  /* No logo in the header */
  await T(`__set({},{hpL:'ph43',hpR:'ph169'},'')`);let r=await T('__rep(672)');ok(r.im.every(x=>near(x.h,168)),N+'no logo and no height picked: 1.75"',JSON.stringify(r));
  await T(`__set({},{hphoto:'ph43'},'2.5')`);r=await T('__rep(672)');ok(near(r.im[0].h,240),N+'no logo: the height picked in Report design',JSON.stringify(r));
  await T(`__set({hpL:'ref-flat'},{hpR:'ph43'},'')`);r=await T('__rep(672)');ok(near(r.im.find(x=>x.id==='ph43').h,72),N+'a very flat logo keeps photos at 0.75"',JSON.stringify(r));
  /* One size in every section (Jacob 2027-01-01): the logo alone is as big as with photos beside it; left and right are as tall as each other; nothing of the template is trimmed */
  const AR={'ref-ban':1350/600,'ref-dia':1600/533,'ref-lg':4/3};
  for(const h of ['1.75','']){const base=[];
    for(const [n,tpl,own] of [['alone',{hphoto:'ref-ban'},{}],['two template photos',{hpL:'ref-dia',hphoto:'ref-ban',hpR:'ref-lg'},{}],['one template photo',{hpL:'ref-lg',hphoto:'ref-ban'},{}],['two inspection photos',{hphoto:'ref-ban'},{hpL:'ph43',hpR:'phtall'}],['a template and an inspection photo',{hpL:'ref-dia',hphoto:'ref-ban'},{hpR:'ph43'}]]){
      await T(`__set(${JSON.stringify(tpl)},${JSON.stringify(own)},'${h}')`);const r=await T('__rep(672)'),i=JSON.stringify(r),M=N+'logo with '+n+(h?'':', no height picked')+': ',lg=r.im.find(x=>x.id==='ref-ban'),sd=r.im.filter(x=>x!==lg);base.push(lg);
      ok(near(lg.w,base[0].w,1)&&near(lg.h,base[0].h,1)&&near(lg.w,219),M+'same size',i);ok(near((lg.l+lg.r)/2,336),M+'centered',i);
      ok(sd.every(x=>near(x.h,sd[0].h,1)&&x.h<=lg.h+1),M+'the sides share one height, never taller than the logo',i);
      ok(r.im.every(x=>!AR[x.id]||Math.abs(x.w/x.h-AR[x.id])<.04),M+'template pictures keep their shape',i);
      const w=await word();ok(w.length===r.im.length&&w.every((x,k)=>near(x.w,r.im[k].w)&&near(x.h,r.im[k].h)),M+'Word prints the same sizes',JSON.stringify(w)+i)}}
  if(SHOTS){await T(`__set({hpL:'ref-lg'},{hphoto:'phtall',hpR:'ph169'},'')`);await T(`(async()=>{S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.view='proof';await render()})()`);await p.waitForFunction(()=>document.querySelector('#pfsheet .hpmatch')&&!document.getElementById('pfwait'));await p.shot('header-match','#pfsheet .hpmatch');
    if(size==='pc'){await T(`window.print=()=>{};localSet('colorhint','1');printDoc(await0())`.replace('printDoc(await0())',`(async()=>{await printDoc(await pdfHTML(await DB.get('inspections','demo-insp-2')))})()`));await p.waitForTimeout(800);await p.pdf({path:SHOTS+'/report.pdf',preferCSSPageSize:true,printBackground:true})}}
  await p.context().close()}
await done();
