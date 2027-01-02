// Change the order of the photos (Jacob 2027-01-02): number on each photo, tap it, tap the new place. Header photos are left out.
// Run: node build-beta.mjs && node tests/photo-order.mjs   (SHOTS=<folder> also saves screenshots)
import {execFileSync} from 'node:child_process';import fs from 'node:fs';import {start} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async size=>{const p=await open(size),T=p.T,N=size+': ';
  await T(`(async()=>{localSet('colorhint','1');const W=['Front','Gutter','Shingles','Chimney','Vent pipe','Flashing'];for(let k=1;k<=6;k++){const c=document.createElement('canvas'),w=c.width=1280,h=c.height=960,g=c.getContext('2d'),q=k*57%360;
      g.fillStyle='hsl(205 60% 78%)';g.fillRect(0,0,w,h);g.fillStyle='hsl(105 35% 42%)';g.fillRect(0,h*.74,w,h);g.fillStyle='hsl('+q+' 40% 62%)';g.fillRect(w*.3,h*.42,w*.4,h*.36);g.fillStyle='hsl('+q+' 35% 30%)';g.beginPath();g.moveTo(w*.25,h*.43);g.lineTo(w/2,h*.16);g.lineTo(w*.75,h*.43);g.fill();
      g.fillStyle='#fff';g.font='bold 110px Arial';g.textAlign='center';g.fillText(W[k-1],w/2,h*.92);await DB.put('photos',{id:'or'+k,blob:await new Promise(r=>c.toBlob(r,'image/jpeg',.85)),inspectionId:'demo-insp-2'})}
    window.__go=async v=>{S.view=v;await render()};
    window.__set=async f=>{const i=await DB.get('inspections','demo-insp-2'),it=(id,name)=>({id,name,rating:'S',picked:[],notes:'Functional.',photos:[],comments:[]});
      i.phsz={};i.sections=[{id:'orA',name:'Roof',base:'Roof',np:true,items:[it('ra','Covering'),it('rb','Flashing')],photos:[1,2,3,4,5,6].map(k=>'or'+k)}];f(i.sections[0]);await DB.put('inspections',i);S.insp=i;S.sec=0;S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];OPEN.add('xt_ra');await window.__go('sec')}})()`);
  const set=f=>T(`__set(s=>{${f}})`),list=()=>T(`(async()=>(await DB.get('inspections','demo-insp-2')).sections[0].photos.map(x=>x.slice(2)).join(''))()`),
    num=id=>p.locator(`.photos [data-a="phord"][data-pid="${id}"]`),mv=async(id,to)=>{await num(id).click();await p.locator('.pordg').waitFor();await p.locator(`.pordb[data-to="${to-1}"]`).click();await p.waitForFunction(()=>!document.querySelector('.pordov'));await p.waitForTimeout(500)},
    grid=()=>p.evaluate(()=>[...document.querySelectorAll('.secph .ph .edit')].map(x=>x.dataset.pid.slice(2)).join('')),
    shown=()=>p.evaluate(()=>[...document.querySelectorAll('.secph .ord')].filter(x=>x.offsetParent).length);
  await set('');ok(await shown()===6,N+'six photos, six numbers');
  const g=await num('or1').evaluate(e=>{const r=e.getBoundingClientRect(),x=e.closest('.ph').querySelector('[data-a=delphoto]').getBoundingClientRect();return [r.width,r.height,x.left-r.right]});ok(g[0]>=38&&g[1]>=38&&g[2]>10,N+'the number is big enough and clear of the ×',g.join());
  await p.shot('1-numbers','.secph');await num('or6').click();await p.locator('.pordg').waitFor();await p.waitForTimeout(200);
  ok(await p.evaluate(()=>{const d=document.querySelector('.pordov .dialog').getBoundingClientRect();return d.left>=0&&d.right<=innerWidth&&d.top>=0&&d.bottom<=innerHeight&&[...document.querySelectorAll('.pordb')].every(b=>b.offsetWidth>=80)}),N+'the box fits the screen');
  await p.shot('2-pick-place');await p.locator('.pordov [data-x]').click();ok(await list()==='123456',N+'Cancel changes nothing');
  await mv('or6',1);ok(await list()==='612345'&&await grid()==='612345',N+'the last photo first',await list());await p.shot('3-after','.secph');
  ok(/photos/.test(await T(`(()=>{HIST.note();return HIST.name(HIST.past[HIST.past.length-1])})()`)),N+'it is an undo step');
  await set('');await mv('or6',3);ok(await list()==='126345',N+'the last photo third',await list());await mv('or1',6);ok(await list()==='263451',N+'the first photo last',await list());
  /* header photos: no number, not in the box, keep their place */
  await set(`s.hpR='or2'`);ok(await shown()===5&&!await num('or2').count(),N+'a header photo has no number');await num('or6').click();await p.locator('.pordg').waitFor();ok(await p.locator('.pordb').count()===5,N+'the box leaves the header photo out');await p.locator('.pordb[data-to="0"]').click();await p.waitForTimeout(500);
  ok((await list()).replace('2','')==='61345'&&await T(`S.insp.sections[0].hpR`)==='or2',N+'first among the others, the header photo stays',await list());
  await set(`s.hpR='or2';s.photos=['or1','or2']`);ok(await shown()===0,N+'one photo besides the header photo: no number');
  /* photos on an item */
  await set(`s.photos=[];s.items[0].photos=['or1','or2','or3']`);await mv('or3',1);ok(await T(`S.insp.sections[0].items[0].photos.join()`)==='or3,or1,or2',N+'photos of an item too');
  /* the report */
  await set('');await mv('or6',1);await T(`__go('proof')`);await p.waitForFunction(()=>!document.getElementById('pfwait')&&document.querySelector('.pfframe'));
  const seen=()=>T(`[...document.querySelectorAll('#pfsheet [data-sid="orA"] .phbox img')].map(e=>pidOfURL(e.getAttribute('src')).slice(2)).join('')`);ok(await seen()==='612345',N+'the report prints them in this order',await seen());await p.shot('4-report','[data-sid="orA"]');
  /* Move earlier in Proofread passes over a header photo */
  if(size==='pc'){await set(`s.hpR='or2'`);await T(`__go('proof')`);await p.waitForFunction(()=>!document.getElementById('pfwait')&&document.querySelector('.pfframe'));await T(`pfAct('pfph',{dataset:{k:'or3'}})`);await p.locator('[data-mv="-1"]').click();await p.waitForTimeout(500);ok((await T(`S.insp.sections[0].photos.join('')`)).replace(/or|2/g,'')==='31456',N+'Move earlier passes over a header photo',await T(`S.insp.sections[0].photos.join()`));
    /* Word */
    await set('');await mv('or6',1);const w=await T(`(async()=>{const i=await DB.get('inspections','demo-insp-2');const real=DB.get.bind(DB),ids=[];let bl;const was=saveBlob;saveBlob=async(n,b)=>{bl=b};DB.get=(s,k)=>{if(s==='photos'&&/^or/.test(k)&&ids[ids.length-1]!==k)ids.push(k);return real(s,k)};try{await exportWord(i)}finally{saveBlob=was;DB.get=real}
      const a=new Uint8Array(await bl.arrayBuffer()),h={};for(const k of [1,2,3,4,5,6]){const b=await (await real('photos','or'+k)).blob.arrayBuffer();h[k]=b.byteLength}let s='';for(let k=0;k<a.length;k+=8192)s+=String.fromCharCode(...a.subarray(k,k+8192));return {b:btoa(s),h,ids}})()`);
    const d=fs.mkdtempSync('/tmp/photo-order-');fs.writeFileSync(d+'/r.docx',Buffer.from(w.b,'base64'));const X=f=>execFileSync('unzip',['-p',d+'/r.docx',f],{maxBuffer:1e9}).toString(),x=X('word/document.xml'),R=X('word/_rels/document.xml.rels'),cnt=(x.slice(x.lastIndexOf('Flashing')).match(/<pic:pic /g)||[]).length;
    const tgt=[...x.matchAll(/r:embed="([^"]+)"/g)].map(m=>(R.match(new RegExp(`Id="${m[1]}"[^>]*Target="([^"]+)"`))||R.match(new RegExp(`Target="([^"]+)"[^>]*Id="${m[1]}"`))||[])[1]),
      big=tgt.map(t=>execFileSync('unzip',['-p',d+'/r.docx','word/'+t],{maxBuffer:1e9}).length),got=big.map(n=>Object.keys(w.h).find(k=>w.h[k]===n)).filter(Boolean).join('');
    ok(got==='612345'||(!got&&w.ids.join('').replace(/or/g,'').includes('612345')),N+'Word has the same order',JSON.stringify({got,ids:w.ids,cnt}));
    /* two devices: one changed the order, the other added a photo */
    ok(await T(`(()=>{const b={sections:[{id:'s',photos:['a','b','c']}]},m={sections:[{id:'s',photos:['a','b','c','d']}]},t={sections:[{id:'s',photos:['c','a','b']}]};return [merge3(b,m,t,true),merge3(b,t,m,false)].every(r=>r.res.sections[0].photos.join('')==='cabd')})()`),N+'two devices: the new order and the added photo are both kept')}
  await p.context().close()}));
await done();
