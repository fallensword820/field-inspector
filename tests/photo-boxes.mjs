// Section photos in boxes of one size, whatever their shape, and the 2 pack / 6 pack of a section in Edit template (Jacob 2026-12-29).
// Run: node build-beta.mjs && node tests/photo-boxes.mjs   (SHOTS=<folder> also saves screenshots, the PDF and the Word file; SIZE=phone|tablet|pc for one size)
import fs from 'node:fs';import {execFileSync} from 'node:child_process';import {start} from './_app.mjs';
const {open,ok,done}=await start(),SHOTS=process.env.SHOTS||'';
await Promise.all((process.env.SIZE?[process.env.SIZE]:['phone','tablet','pc']).map(async size=>{const p=await open(size),T=p.T,N=size+': ';
  /* bl = landscape, bp = portrait, bw = very wide */
  await T(`(async()=>{localSet('colorhint','1');let n=0;const mk=async(id,w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),q=n++*47%360,m=Math.min(w,h);
      const sk=g.createLinearGradient(0,0,0,h);sk.addColorStop(0,'hsl('+(200+q%30)+' 60% 62%)');sk.addColorStop(1,'#eaf3f8');g.fillStyle=sk;g.fillRect(0,0,w,h);g.fillStyle='hsl('+(90+q%40)+' 35% 42%)';g.fillRect(0,h*.74,w,h);
      const x=w/2-m*.35;g.fillStyle='hsl('+q+' 30% 68%)';g.fillRect(x,h*.42,m*.7,h*.36);g.fillStyle='hsl('+(q+20)+' 22% 32%)';g.beginPath();g.moveTo(x-m*.08,h*.43);g.lineTo(w/2,h*.14);g.lineTo(x+m*.78,h*.43);g.fill();g.fillStyle='#4d3322';g.fillRect(w/2-m*.05,h*.57,m*.1,h*.21);
      await DB.put('photos',{id,blob:await new Promise(r=>c.toBlob(r,'image/jpeg',.85)),inspectionId:'demo-insp-2'})};
    for(let k=1;k<=8;k++){await mk('bl'+k,1280,960);await mk('bp'+k,960,1280);await mk('bw'+k,1440,440)}
    window.__go=async(view,own,lines,ph,ph0=[])=>{const i=await DB.get('inspections','demo-insp-2'),items=k0=>{const L=[];for(let j=0,k=k0;k>0;j++,k-=4)L.push({id:'q'+k0+'_'+j,name:['Dryer Vent','Washer','Floor','Walls','Ceiling','Windows','Doors','Outlets','Lights'][j%9],rating:'S',picked:[],notes:Array(Math.min(4,k)).fill('Functional at the time of inspection.').join('\\n'),photos:[],comments:[]});return L};
      i.phsz={};i.sections=[{id:'bxA',name:'Utilities',base:'Utilities',np:true,items:items(9),photos:ph0},{id:'bxB',name:'Laundry',base:'Laundry',np:own,items:items(lines),photos:ph},{id:'bxC',name:'Attic',base:'Attic',np:own,items:items(6),photos:[]}];
      await DB.put('inspections',i);S.insp=i;S.sec=1;S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.view=view;clearTimeout(ROOM.t);while(ROOM.busy)await new Promise(r=>setTimeout(r,20));ROOM.last.clear();await render()};
    /* the pack of the Laundry section and the design of the template */
    window.__tpl=async(use,o)=>{const i=await DB.get('inspections','demo-insp-2'),t=(await DB.all('templates')).find(x=>x.name===i.templateName);t.locked=false;window.__tid=t.id;t.design={...designFrom(t),...o};let s=t.sections.find(x=>x.name==='Laundry');if(!s)t.sections.push(s={id:'tplLaundry',name:'Laundry',items:[]});if(use!=null){if(use)s.phUse=use;else delete s.phUse}await DB.put('templates',t)};
    window.__look=()=>{const q=document.getElementById('pfsheet'),z=q.offsetWidth/q.getBoundingClientRect().width,s=document.querySelector('[data-sid="bxB"]'),R=e=>{const r=e.getBoundingClientRect();return [r.width*z,r.height*z]},pageOf=e=>{let n=1;for(const g of q.querySelectorAll('.pfgap'))if(g.compareDocumentPosition(e)&4)n++;return n},I=[...s.querySelectorAll('.phbox')];
      const at=pageOf(s.querySelector('.rband'));return {box:I.map(R),im:I.map(b=>{const m=b.querySelector('img');return [...R(m),m.naturalWidth/m.naturalHeight]}),page:I.map(e=>pageOf(e)-at),text:pageOf([...s.querySelectorAll('.ritem')].pop())-at,rows:[...s.querySelectorAll('.phrow')].map(r=>r.children.length)}}})()`);
  const look=async(own,l,ph)=>{await T(`__go('proof',${own},${l},${JSON.stringify(ph)})`);await p.waitForFunction(()=>!document.getElementById('pfwait')&&document.querySelector('.pfframe'));return T('__look()')},
    msg=async(own,l,ph)=>{await T(`__go('sec',${own},${l},${JSON.stringify(ph)})`);await p.waitForFunction(()=>document.querySelector('.secroom .roommsg'));return (await p.locator('.roommsg').innerText()).replace('✓ ','')},
    near=(a,b,d=1.5)=>Math.abs(a-b)<=d,oneSize=x=>x.box.every(([w,h])=>near(w,x.box[0][0])&&near(h,x.box[0][1])&&near(w/h,4/3,.02)&&h>=191&&h<=232),
    whole=x=>x.im.every(([w,h,ar],i)=>near(w/h,ar,.05)&&w<=x.box[i][0]+1&&h<=x.box[i][1]+1&&(near(w,x.box[i][0],2)||near(h,x.box[i][1],2)));
  await T(`__tpl('',{})`);
  /* Jacob's Laundry: a portrait and a very wide photo, room for one row */
  const LAUNDRY=['bp1','bw1'];let x=await look(true,20,LAUNDRY),m;
  ok(x.page.join()==='0,0'&&x.rows.join()==='2'&&oneSize(x)&&whole(x),N+'a portrait and a very wide photo: 2 boxes of one size under the text, both photos whole',JSON.stringify(x));await p.shot('boxes-1-whole','[data-sid="bxB"] .phgrid');
  await T(`__tpl('',{phTrim:true})`);x=await look(true,20,LAUNDRY);ok(x.page.join()==='0,0'&&oneSize(x)&&x.im.every(([w,h],i)=>near(w,x.box[i][0])&&near(h,x.box[i][1])),N+'"Trim to fill the box": the photos fill their boxes',JSON.stringify(x));await p.shot('boxes-2-trimmed','[data-sid="bxB"] .phgrid');await T(`__tpl('',{phTrim:false})`);
  /* The layout is the same whatever the shapes */
  {const bad=[],MIX=['bl1','bp1','bw1','bp2','bl2','bw2'],LAND=['bl1','bl2','bl3','bl4','bl5','bl6'];for(const own of [true,false])for(const l of size==='pc'?[5,13,17,20,24,33]:[17]){const a=await look(own,l,LAND),b=await look(own,l,MIX);if(JSON.stringify([a.page,a.rows])!==JSON.stringify([b.page,b.rows])||!oneSize(b)||!whole(b))bad.push([own,l,JSON.stringify([a.page,b.page,b.box])].join(' '))}
    ok(!bad.length,N+'photos of mixed shapes print in the same places as landscape photos',bad.slice(0,3).join(' | '))}
  /* 2 pack: 2 under the text, the rest on the next page, also when there is room for more */
  await T(`__tpl('2')`);x=await look(true,5,['bl1','bp1']);ok(x.page.join()==='0,0',N+'2 pack: 2 photos under the text',JSON.stringify(x.page));
  x=await look(true,5,['bl1','bp1','bl2','bw1']);m=await msg(true,5,['bl1','bp1','bl2','bw1']);ok(x.page.join()==='0,0,1,1'&&oneSize(x)&&m==="2 photos fit on the section's page. The other 2 go on a photo page.",N+'2 pack with 4 photos: the other 2 on the next page, and the message says so',m+JSON.stringify(x.page));
  m=await msg(true,5,[]);ok(/^Room for 2 photos/.test(m),N+'2 pack, no photos yet: room for 2',m);x=await look(true,24,['bl1','bp1']);ok(x.page.join()==='1,1',N+'2 pack without room: both on the next page',JSON.stringify(x.page));
  /* 6 pack on the next page, picked in Edit template */
  await T(`__tpl('')`);await T(`(async()=>{S.tpl=JSON.parse(JSON.stringify(await DB.get('templates',__tid)));S.stack=[{view:'home',sec:0}];S.view='tpl';await render()})()`);
  const si=await T(`S.tpl.sections.findIndex(x=>x.name==='Laundry')`),btn=v=>p.locator(`[data-a="tphuse"][data-si="${si}"][data-v="${v}"]`);
  await T(`(async()=>{const b=document.querySelector('[data-a="tphuse"][data-si="${si}"]');for(let e=b;e;e=e.parentElement)if(e.tagName==='DETAILS')e.open=true})()`);
  await btn('6').waitFor({state:'attached'});await btn('6').evaluate(e=>e.click());await p.waitForTimeout(400);ok(await T(`S.tpl.sections[${si}].phUse`)==='6'&&await btn('6').evaluate(e=>e.classList.contains('on')),N+'the 6 pack is picked in Edit template');
  await T(`(async()=>{const b=document.querySelector('[data-a="tphuse"][data-si="${si}"]');for(let e=b;e;e=e.parentElement)if(e.tagName==='DETAILS')e.open=true})()`);await p.waitForTimeout(200);if(await btn('6').isVisible())ok(await btn('6').evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth}),N+'the pack buttons fit the screen');
  if(SHOTS){await btn('6').evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-420));await p.shot('boxes-4-template')}
  await T(`DB.put('templates',S.tpl)`);
  const SIX=['bl1','bp1','bw1','bl2','bp2','bl3'];x=await look(true,5,SIX);ok(x.page.join()==='1,1,1,1,1,1'&&x.rows.join()==='2,2,2'&&oneSize(x)&&whole(x),N+'6 pack: all 6 on the next page in boxes of one size, although there is room under the text',JSON.stringify(x));await p.shot('boxes-3-six','[data-sid="bxB"] .phpage');
  m=await msg(true,5,SIX);ok(m==='6 pack: all 6 photos go on the next page.',N+'the message says so',m);x=await look(false,5,['bl1']);ok(x.page.join()==='1',N+'6 pack with 1 photo in sections that run together: next page',JSON.stringify(x.page));
  /* The section already runs on to a second page (Fence): the 6 pack goes under it when it fits */
  x=await look(true,37,['bl1','bp1']);ok(x.text===1&&x.page.join()==='1,1',N+'6 pack in a section that already has a second page: under its last lines, not on a third page',JSON.stringify([x.text,x.page]));
  if(size==='pc'){const dir=SHOTS||'/tmp/photo-boxes';fs.mkdirSync(dir,{recursive:true});await T(`__go('proof',true,5,${JSON.stringify(SIX)},['bp3','bw3'])`);await p.waitForFunction(()=>!document.getElementById('pfwait')&&document.querySelector('.pfframe'));
    await T(`(async()=>{window.print=()=>{};await printDoc(await pdfHTML(await DB.get('inspections','demo-insp-2')))})()`);await p.waitForTimeout(500);await p.pdf({path:dir+'/boxes.pdf',preferCSSPageSize:true,printBackground:true});await p.evaluate(()=>dispatchEvent(new Event('afterprint')));
    const L=execFileSync('pdfimages',['-list',dir+'/boxes.pdf']).toString().split('\n').slice(2).map(l=>l.trim().split(/\s+/)).filter(l=>['1280x960','960x1280','1440x440'].includes(l[3]+'x'+l[4])).map(l=>+l[0]),A=L.slice(-8);ok(A.length===8&&A[0]===A[1]&&A[2]===A[0]+2&&new Set(A.slice(2)).size===1,N+'the PDF: 2 under Utilities, 6 on the page after Laundry',L.join());
    const w=await T(`(async()=>{const i=await DB.get('inspections','demo-insp-2');let bl;const was=saveBlob;saveBlob=async(n,b)=>{bl=b};try{await exportWord(i)}finally{saveBlob=was}const a=new Uint8Array(await bl.arrayBuffer());let s='';for(let k=0;k<a.length;k+=8192)s+=String.fromCharCode(...a.subarray(k,k+8192));return btoa(s)})()`);
    fs.writeFileSync(dir+'/boxes.docx',Buffer.from(w,'base64'));const xml=execFileSync('unzip',['-p',dir+'/boxes.docx','word/document.xml'],{maxBuffer:1e9}).toString(),block=xml.slice(xml.lastIndexOf('Laundry'),xml.lastIndexOf('Attic')),W=[...block.matchAll(/<w:tcW w:type="dxa" w:w="(\d+)"/g)].map(x=>+x[1]);
    ok(block.slice(0,block.indexOf('<pic:pic ')).includes('<w:pageBreakBefore')&&(block.match(/<pic:pic /g)||[]).length===6&&W.length===6&&new Set(W).size===1,N+'Word: the 6 pack starts a page, and its 6 boxes are equally wide',W.join())}
  await p.context().close()}));
await done();
