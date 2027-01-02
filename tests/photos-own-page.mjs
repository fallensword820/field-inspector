// "Photos on their own page" in the Section photos card (Jacob 2027-01-02): preview, PDF, Word, header photo, next section, photos on items, undo.
// Run: node build-beta.mjs && node tests/photos-own-page.mjs   (SHOTS=<folder> also saves screenshots, the PDF and the Word file)
import fs from 'node:fs';import {execFileSync} from 'node:child_process';import {start} from './_app.mjs';
const {open,ok,done}=await start(),SHOTS=process.env.SHOTS||'';
await Promise.all(['phone','tablet','pc'].map(async size=>{const p=await open(size),T=p.T,N=size+': ';
  await T(`(async()=>{localSet('colorhint','1');for(let k=1;k<=8;k++){const c=document.createElement('canvas'),w=c.width=k%3?1280:960,h=c.height=k%3?960:1280,g=c.getContext('2d'),q=k*47%360;
      g.fillStyle='hsl(205 60% 78%)';g.fillRect(0,0,w,h);g.fillStyle='hsl(105 35% 42%)';g.fillRect(0,h*.74,w,h);g.fillStyle='hsl('+q+' 30% 68%)';g.fillRect(w*.3,h*.42,w*.4,h*.36);g.fillStyle='hsl('+q+' 25% 32%)';g.beginPath();g.moveTo(w*.25,h*.43);g.lineTo(w/2,h*.16);g.lineTo(w*.75,h*.43);g.fill();
      await DB.put('photos',{id:'ow'+k,blob:await new Promise(r=>c.toBlob(r,'image/jpeg',.85)),inspectionId:'demo-insp-2'})}
    window.__set=async(D0,np,f)=>{const i=await DB.get('inspections','demo-insp-2'),t=(await DB.all('templates')).find(x=>x.name===i.templateName),it=(id,names)=>names.map((n,j)=>({id:id+j,name:n,rating:'S',picked:[],notes:'Functional at the time of inspection.',photos:[],comments:[]}));
      t.locked=false;t.design={...designFrom(t),beside:false,phPage:true,...D0};await DB.put('templates',t);i.phsz={};
      i.sections=[{id:'owA',name:'Grounds',base:'Grounds',np:true,items:it('a',['Driveway','Walkway','Grading','Fence']),photos:['ow1','ow2'],hpR:null},{id:'owB',name:'Attic',base:'Attic',np,items:it('b',['Access','Insulation']),photos:['ow8']}];
      if(f)f(i.sections[0]);await DB.put('inspections',i);S.insp=i;S.sec=0;S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];window.__go('sec')};
    window.__go=async v=>{S.view=v;await render()};
    /* page of the text, the photos (and header photos) and the next section, as Proofread & edit shows them */
    window.__look=()=>{const q=document.getElementById('pfsheet'),pg=e=>{let n=1;for(const g of q.querySelectorAll('.pfgap'))if(g.compareDocumentPosition(e)&4)n++;return n},A=q.querySelector('[data-sid="owA"]'),B=q.querySelector('[data-sid="owB"]'),a=pg(A.querySelector('.rband'));
      return {ph:[...A.querySelectorAll('.phbox img')].map(e=>pg(e)-a),all:[...A.querySelectorAll('img')].filter(e=>/^ow/.test(pidOfURL(e.getAttribute('src')))).length,last:pg([...A.querySelectorAll('.ritem')].pop())-a,next:pg(B.querySelector('.rband'))-a,x:q.querySelectorAll('[data-a="pfnp"][data-k="owB"]').length}}})()`);
  const look=async()=>{await T(`__go('proof')`);await p.waitForFunction(()=>!document.getElementById('pfwait')&&document.querySelector('.pfframe'));const x=await T('__look()');await T(`__go('sec')`);return x},
    set=(D,np,f='null')=>T(`__set(${JSON.stringify(D)},${np},${f})`),btn=p.locator('[data-a="phown"]'),js=JSON.stringify;
  await set({},false);await btn.waitFor();await p.waitForFunction(()=>document.querySelector('.secroom .roommsg'));let x=await look();
  ok(x.ph.join()==='0,0'&&x.next===0,N+'off: both photos under the text, next section on the same page',js(x));await p.shot('1-off','.secph');
  await btn.click();await p.waitForFunction(()=>document.querySelector('[data-a="phown"][aria-pressed="true"]'));
  ok(/Both photos print on their own page/.test(await p.locator('.roommsg').innerText())&&(await DB_(T)).phOwn===true,N+'one tap turns it on, and the message says so');
  ok(await btn.evaluate(e=>{const r=e.getBoundingClientRect();return r.height>=(innerWidth>1000?34:44)&&r.left>=0&&r.right<=innerWidth}),N+'the button is big enough and fits the screen');await p.shot('2-on','.secph');
  x=await look();ok(x.ph.join()==='1,1'&&x.last===0&&x.next===2&&!x.x,N+'on: photos alone on the next page, next section on the page after',js(x));
  if(SHOTS){await T(`__go('proof')`);await p.waitForFunction(()=>!document.getElementById('pfwait')&&document.querySelector('.pfframe'));await p.shot('3-report','[data-sid="owA"]');await T(`__go('sec')`)}
  /* undo and off again */
  ok(/own page on/.test(await T(`(()=>{HIST.note();return HIST.name(HIST.past[HIST.past.length-1])})()`)),N+'undo names the step');
  await btn.click();await p.waitForFunction(()=>document.querySelector('[data-a="phown"][aria-pressed="false"]'));x=await look();ok(x.ph.join()==='0,0'&&x.next===0,N+'off again: as before',js(x));
  /* a header photo stays in the header; item photos go along */
  await set({},true,`s=>{s.phOwn=true;s.hpR='ow1';s.items[1].photos=['ow3']}`);x=await look();ok(x.ph.join()==='1,1'&&x.all===3&&x.next===2,N+'the header photo stays in the header, the photo of an item goes along',js(x));
  await set({},false,`s=>{s.phOwn=true;s.hpR='ow1';s.photos=['ow1']}`);x=await look();ok(!x.ph.length&&x.all===1&&x.next===0,N+'only a header photo: no extra page',js(x));
  /* the section already runs on to a second page */
  await set({},true,`s=>{s.phOwn=true;s.items=Array.from({length:30},(_,j)=>({...s.items[0],id:'z'+j}))}`);x=await look();ok(x.last>=1&&x.ph.every(n=>n===x.last+1)&&x.next===x.last+2,N+'long section: still a page of their own',js(x));
  await set({},true,`s=>{s.phOwn=true;s.photos=[1,2,3,4,5,6,7].map(k=>'ow'+k)}`);x=await look();ok(x.ph.join()==='1,1,1,1,1,2,2'&&x.next===3,N+'7 photos: 5 and 2',js(x));
  for(const [l,D] of [['simple grid',{phPage:false}],['photos beside the comments',{beside:true}],['table',{tb:{Grounds:true}}]]){await set(D,true,`s=>{s.phOwn=true;s.items[0].photos=['ow3']}`);x=await look();ok(x.ph.join()==='1,1,1'&&x.all===3&&x.last<=0||l==='table'&&x.ph.join()==='1,1,1',N+l+': own page too',js(x))}
  if(size==='pc'){await set({},false,`s=>{s.phOwn=true;s.hpR='ow1'}`);const dir=SHOTS||'/tmp/photos-own-page';fs.mkdirSync(dir,{recursive:true});await T(`(async()=>{const i=await DB.get('inspections','demo-insp-2');i.sections[0].photos=['ow1','ow2','ow4'];await DB.put('inspections',i);window.print=()=>{};await printDoc(await pdfHTML(i))})()`);await p.waitForTimeout(500);
    await p.pdf({path:dir+'/own.pdf',preferCSSPageSize:true,printBackground:true});await p.evaluate(()=>dispatchEvent(new Event('afterprint')));
    const P=execFileSync('pdftotext',['-layout',dir+'/own.pdf','-']).toString().split('\f'),a=P.findIndex(t=>/Walkway/.test(t)&&/Fence/.test(t)),b=P.findIndex(t=>/Insulation/.test(t)&&/Access/.test(t)),I=execFileSync('pdfimages',['-list',dir+'/own.pdf']).toString().split('\n').slice(2).map(l=>+l.trim().split(/\s+/)[0]);
    ok(a>=0&&b===a+2&&I.filter(n=>n===a+2).length===2,N+'PDF: text, photo page with 2 photos, next section',[a,b,I.join()].join(' | '));
    const w=await T(`(async()=>{const i=await DB.get('inspections','demo-insp-2');let bl;const was=saveBlob;saveBlob=async(n,b)=>{bl=b};try{await exportWord(i)}finally{saveBlob=was}const a=new Uint8Array(await bl.arrayBuffer());let s='';for(let k=0;k<a.length;k+=8192)s+=String.fromCharCode(...a.subarray(k,k+8192));return btoa(s)})()`);
    fs.writeFileSync(dir+'/own.docx',Buffer.from(w,'base64'));const xml=execFileSync('unzip',['-p',dir+'/own.docx','word/document.xml'],{maxBuffer:1e9}).toString(),s=xml.slice(xml.lastIndexOf('Fence')),k=s.indexOf('<w:pageBreakBefore'),at=s.indexOf('<pic:pic '),nx=s.indexOf('Attic');
    ok(k>0&&k<at&&at<nx&&(s.slice(0,nx).match(/<pic:pic /g)||[]).length===2&&s.slice(0,nx).lastIndexOf('<w:pageBreakBefore')>s.slice(0,nx).lastIndexOf('<pic:pic '),N+'Word: the same pages',[k,at,nx].join())}
  await p.context().close()}));
await done();
async function DB_(T){return T(`(async()=>(await DB.get('inspections','demo-insp-2')).sections[0])()`)}
