// x on an item: double tap fades it and leaves it out of the report, nothing is deleted (Jacob 2026-12-29). Code: src/app/11f-left-out-items.js
// Run: node build-beta.mjs && node tests/left-out-items.mjs   (SHOTS=<folder> also saves phone, tablet and PC screenshots)
import {start} from './_app.mjs';
import {execFileSync} from 'node:child_process';
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async z=>{const p=await open(z);await p.waitForSelector('#calbody');
  const wait=()=>p.evaluate(()=>new Promise(res=>{const el=document.querySelector('#app');let t=setTimeout(end,700);const o=new MutationObserver(()=>{clearTimeout(t);t=setTimeout(end,400)});o.observe(el,{childList:true,subtree:true});function end(){o.disconnect();res()}}));
  await p.T(`(async()=>{localSet('rbi','1');applyTheme();const i=S.insp=await DB.get('inspections','demo-insp-2'),C=(t,x)=>({t,color:'blue',hl:'',uses:0,...x});
    const T={id:'lotpl',name:'Left out test',sections:['Roof','Garage Roof'].map((name,k)=>({id:'t'+k,name,items:[
      {id:'a'+k,name:'Flashing',comments:[C('Galvanized Aluminum',{def:true})]},{id:'b'+k,name:'Skylights',comments:[C('Skylight normal wear.',{def:true})]},{id:'c'+k,name:'Roof Penetrations',comments:[C('No deterioration.',{def:true})]}]}))};
    await DB.put('templates',T);i.templateName=T.name;i.library=JSON.parse(JSON.stringify(T.sections));i.sections=T.sections.map((s,k)=>{const n=newSection(s);n.id='s'+k;n.items.forEach((x,j)=>x.id='i'+k+j);return n});
    const c=document.createElement('canvas');c.width=400;c.height=300;await DB.put('photos',{id:'lop',blob:await new Promise(r=>c.toBlob(r,'image/jpeg'))});
    const sk=i.sections[0].items[1];sk.photos=['lop'];sk.notes='Cracked skylight note';sk.picked.push({id:'def1',text:'Skylight leaks badly.',color:'red'});
    await DB.put('inspections',i);S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.sec=0;S.view='sec';S.foldFor=null;await render()})()`);await wait();
  const X=p.locator('#it_i01 [data-a=delitem]'),A=s=>p.T(`(()=>{const s=S.insp.sections[0],K=s.items[1];return ${s}})()`),two=async()=>{await X.click();await X.click();await wait()};
  const strip=h=>h.replace(/<style[\s\S]*?<\/style>/g,'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' '),raw=()=>p.T(`(async()=>(await pdfHTML(S.insp)).html)()`),pdf=async()=>strip(await raw());
  const rep=()=>p.T(`(async()=>vReport())()`).then(strip),imgs=async()=>((await raw()).match(/<img /g)||[]).length;
  const orig=await A('JSON.stringify(K)'),pdf0=await pdf(),img0=await imgs(),rep0=await rep();
  ok((pdf0.match(/Skylights/g)||[]).length>=3&&/leaks badly/.test(pdf0),z+': before: Skylights prints in the section and the Summary');
  await p.shot('1-before-'+z,'#it_i00');
  await X.click();await p.waitForTimeout(200);ok(await A('!K.off')&&/again to leave Skylights out of the report/.test(await p.locator('.toast').innerText()),z+': one tap only warns');await p.waitForTimeout(3100);
  await two();ok(await A('K.off===1&&s.items.length===3'),z+': two taps leave it out, nothing deleted');
  ok(await p.locator('#it_i01').evaluate(e=>e.classList.contains('itoff')&&e.offsetHeight<130&&!e.querySelector('.cmtbtn')&&/Not in the report/.test(e.innerText)&&[...document.querySelectorAll('.item')].indexOf(e)===1),z+': it is faded to one line in the same place');
  ok(await p.evaluate(()=>{const h=document.querySelector('#it_i01 .ihead'),c=getComputedStyle(h),d=document.createElement('div');d.className='sumpick off';d.innerHTML='<div>x</div>';document.body.append(d);const q=getComputedStyle(d.firstChild),r=c.textDecorationLine==='none'&&+c.opacity<.7&&q.textDecorationLine==='none'&&+q.opacity<.5;d.remove();return r}),z+': faded with no line through the words, also in the Summary list (Jacob 2027-01-02)');
  ok(await p.evaluate(()=>{const b=document.querySelector('#it_i01 [data-a=delitem]').getBoundingClientRect(),c=document.querySelector('#it_i00 [data-a=delitem]').getBoundingClientRect();return Math.abs(b.left-c.left)<2&&b.width>=32&&b.height>=32&&document.documentElement.scrollWidth<=innerWidth+1}),z+': the × is where it was');
  ok(/Skylights left out of the report/.test(await p.locator('.undobar').innerText()),z+': Undo is offered');
  await p.shot('2-faded-'+z,'#it_i00');
  const t=await pdf(),sec0=(await raw()).split('data-sid="s1"');
  ok(!/leaks badly|Cracked skylight/.test(t)&&!/Skylight/.test(strip(sec0[0]))&&/Flashing/.test(strip(sec0[0]))&&/Skylights/.test(strip(sec0[1])),z+': the PDF leaves it out of this section and the Summary, the other section keeps its own');
  ok(await imgs()===img0-1,z+': its photo is not printed');const r1=await rep();ok(!/leaks badly/.test(r1)&&/leaks badly/.test(rep0),z+': gone from the report screen');
  ok(await A(`(()=>{const q=secStats(s);return q.total===2&&q.d===0&&!/Skylights/.test(leftTxt(q))&&q.photos===0&&stats(S.insp).total===5&&stats(S.insp).c.D===0})()`),z+': not counted as work, a defect or a photo',await A('JSON.stringify([secStats(s),stats(S.insp)])'));
  ok(await p.T(`(async()=>{const i=await DB.get('inspections','demo-insp-2');return i.sections[0].items[1].off===1&&!JSON.stringify(await DB.get('templates','lotpl')).includes('"off"')})()`),z+': saved in the inspection, not in the template');
  await p.locator('[data-a=ifoldall]').click();await p.locator('[data-a=ifoldall]').click();await p.waitForTimeout(200);ok(await p.locator('#it_i01.itoff').count()===1,z+': Minimize all / Open all leave it alone');
  if(z==='pc'){/* Word */
    const word=async()=>{const [d]=await Promise.all([p.waitForEvent('download',{timeout:60000}),p.T(`exportWord(S.insp)`)]);const f=await d.path();return execFileSync('unzip',['-p',f,'word/document.xml'],{maxBuffer:1e8}).toString()};
    const w=await word(),wt=w.replace(/<[^>]+>/g,' ');ok(!/leaks badly|Cracked skylight/.test(wt)&&(wt.match(/Skylights/g)||[]).length===1&&/Flashing/.test(wt),'pc: Word leaves it out too, only the other section has Skylights',String((wt.match(/Skylights/g)||[]).length));
    /* two devices */
    ok(await p.T(`(()=>{const J=x=>JSON.parse(JSON.stringify(x)),b=J(S.insp);delete b.sections[0].items[1].off;const m=J(b),t=J(b);m.sections[0].items[1].off=1;t.sections[0].items[1].notes='tablet';t.sections[0].items[0].notes='x';
      const R=merge3(b,m,t,true),x=R.res.sections[0].items,b2=J(m),m2=J(b),R2=merge3(b2,m2,J(m),false);return !R.flags.length&&x[1].off===1&&x[1].notes==='tablet'&&x[0].notes==='x'&&!R2.res.sections[0].items[1].off&&!R2.flags.length})()`),'pc: combining two devices keeps it left out, and keeps it back');
    ok(await p.T(`(()=>{const r=reInspFrom(S.insp),k=r.sections[0].items[1],q=reinspFrom(S.insp);return k.off===1&&!k.prev&&!q.sections.length})()`),'pc: a re-inspection does not bring its defect up')}
  /* back again */
  await X.click();await p.waitForTimeout(200);ok(await A('K.off===1'),z+': one tap does not bring it back');await p.waitForTimeout(3100);
  await two();ok(await A('JSON.stringify(K)')===orig&&await p.locator('#it_i01 .cmtbtn').count()===1,z+': two taps bring it back exactly as it was');
  ok(await pdf()===pdf0&&await imgs()===img0,z+': the report is the same as at the start');
  await two();await p.locator('.undobar button').click();await wait();ok(await A('JSON.stringify(K)')===orig,z+': Undo brings it back too');
  await p.context().close()}));
await done();
