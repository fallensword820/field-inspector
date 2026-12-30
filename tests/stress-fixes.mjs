// Fixes from the stress test of 2026-12-30 (fake data): template copies don't pile up, packed Google Drive files, use counts, the same comment reworded
// on two devices, and a tap that redraws one item. Run: node build-beta.mjs && node tests/stress-fixes.mjs
import {start} from './_app.mjs';
const {open,ok,done}=await start();const p=await open('phone'),wait=ms=>p.waitForTimeout(ms);
const libs=()=>p.T(`DB.run('settings','readonly',o=>o.getAllKeys(IDBKeyRange.bound('_lib-','_lib-\\uffff'))).then(k=>k.length)`);
await p.T(`(async()=>{const c=(t,o={})=>({t,color:'',hl:'',uses:0,...o});const its=n=>[...Array(n)].map((_,k)=>({id:'i'+n+k,name:'Item '+k,comments:[...Array(12)].map((_,j)=>c('Item '+k+' comment number '+j+' about something.'))}));
  const t={id:'tpl-sf',name:'Stress fixes',sections:[{id:'s1',name:'Attic',items:its(3)},{id:'s2',name:'Porch',items:its(2)}]};await DB.put('templates',t);
  S.insp={id:'sf-1',dev:devId(),owner:'demo-ins-1',templateName:t.name,info:{address:'1 Test St',date:today()},notes:'',createdAt:Date.now(),updatedAt:Date.now(),library:JSON.parse(JSON.stringify(t.sections)),sections:t.sections.map(s=>newSection(s))};
  await saveInsp();S.sec=0;S.stack=[{view:'home',sec:0}];S.view='sec';await render()})()`);
/* 1. picking comments */
const n0=await libs(),u0=await p.T(`DB.get('templates','tpl-sf').then(t=>t._u)`);
await p.evaluate(()=>{for(const d of document.querySelectorAll('details'))d.open=true;window.__c=[...document.querySelectorAll('.card.item')]});
for(let k=0;k<10;k++){await p.evaluate(k=>{const b=[...document.querySelectorAll('[data-a="cmt"]')][k];for(let d=b.closest('details');d;d=d.parentElement.closest('details'))d.open=true;b.click()},k);await wait(160)}
await wait(400);ok(await libs()===n0,'ten picks store no extra template copy',`${n0} > ${await libs()}`);
ok(await p.T(`DB.get('inspections','sf-1').then(i=>i.sections[0].items[0].picked.length)`)===10,'all ten picks are stored');
ok(await p.evaluate(()=>{const n=[...document.querySelectorAll('.card.item')];return n.length===3&&n[0]!==__c[0]&&n[1]===__c[1]&&n[2]===__c[2]&&n[0].querySelectorAll('.pk').length===10}),'only the item that was tapped is drawn again');
await p.T(`USES.flush()`);const t1=await p.T(`DB.get('templates','tpl-sf')`);
ok(t1.sections[0].items[0].comments.filter(c=>c.uses===1).length===10,'use counts reach the template',JSON.stringify(t1.sections[0].items.map(i=>i.comments.map(c=>c.uses))));ok(t1._u===u0,'and don\'t count as a change to send');
ok(await p.T(`(async()=>{const u=S.insp._u;await saveInsp();return S.insp._u===u&&(await DB.get('inspections','sf-1'))._u===u})()`),'nothing changed: nothing is saved');
ok(await p.T(`(async()=>{S.insp.library[1].name='Porch 2';await saveInsp();return (await DB.get('inspections','sf-1')).library[1].name})()`)==='Porch 2','a change in the template copy alone is saved');
/* leftovers are removed, copies in use are not */
await p.T(`(async()=>{for(let k=0;k<6;k++)await DB.run('settings','readwrite',o=>o.put({id:'_lib-old'+k,j:'[]'}));await DB.run('settings','readwrite',o=>o.put({id:'_lib-inuse',j:'[{"id":"q","name":"Kept","items":[]}]'}));
  await DB.run('settings','readwrite',o=>o.put({id:'_ib-zz',u:1,d:{id:'zz',libRef:'inuse',sections:[]}}))})()`);
const n1=await libs(),gone=await p.T(`LIB.sweep()`);ok(gone>=6&&await libs()===n1-gone,'old template copies are removed',`${gone} of ${n1}`);
ok(await p.T(`DB.get('settings','_ib-zz').then(r=>r.d.library[0].name)`)==='Kept','a copy that is still used stays');
ok((await p.T(`DB.all('inspections')`)).every(i=>Array.isArray(i.library)&&(i.library.length||!i.sections.length)),'every inspection still has its template copy');
ok(await p.T(`LIB.cache.size<=LIB.MAX`),'only a few copies stay in memory');
/* 2. packed files */
const pk=await p.T(`(async()=>{const i=await DB.get('inspections','sf-1'),b=await PACK.blob(i),plain=JSON.stringify(i),back=JSON.parse(await PACK.text(b));return {same:meq(back,JSON.parse(plain)),a:plain.length,b:b.size,old:meq(JSON.parse(await PACK.text(new Blob([plain]))),JSON.parse(plain))}})()`);
ok(pk.same,'a packed inspection comes back the same');ok(pk.b<pk.a/8,'and is much smaller',`${pk.a} > ${pk.b}`);ok(pk.old,'files from older versions are still read');
ok(await p.T(`(async()=>{const r={id:'q',sections:[{items:[{comments:['a','b']},{comments:[]},{},{comments:[{t:'x',uses:3},{t:'y'}]}]},{}],library:[]};return meq(JSON.parse(await PACK.text(await PACK.blob(r))),r)})()`),'also with old or empty comment lists');
ok(await p.T(`(async()=>{const b=await PACK.blob({id:'q',sections:[]});try{await PACK.text(b.slice(0,b.size-6));return false}catch(e){return true}})()`),'a cut off file is an error, not a half record');
/* 3. the same comment changed on two devices */
const mix=(b,m,t,later=true)=>p.T(`(()=>{const c=x=>typeof x==='string'?{t:x,uses:0}:x,T=L=>({id:'t',sections:[{id:'s',name:'S',items:[{id:'i',name:'I',comments:L.map(c)}]}]});const r=TPM.merge(T(${JSON.stringify(b)}),T(${JSON.stringify(m)}),T(${JSON.stringify(t)}),${later});return [r.t.sections[0].items[0].comments,r.flags.length]})()`);
const A='The gutter was loose and needs to be fixed.',tx=r=>r[0].map(c=>c.t).join('|');
let r=await mix([A,'B one'],['The gutter was loose and must be fixed soon.','B one'],['The gutters were loose and needs to be fixed.','B one']);
ok(tx(r)==='The gutter was loose and must be fixed soon.|B one'&&r[1]>0,'reworded on both: the later wording is kept, once, and he is told',JSON.stringify(r));
r=await mix([A,'B one'],['The gutter was loose and must be fixed soon.','B one'],['The gutters were loose and needs to be fixed.','B one'],false);ok(tx(r)==='The gutters were loose and needs to be fixed.|B one','the other way around',tx(r));
r=await mix([{t:A,uses:2}],[{t:'The gutter was loose and must be fixed soon.',uses:5}],[{t:A,uses:3,def:true}]);ok(r[0].length===1&&r[0][0].def&&/must/.test(r[0][0].t)&&r[0][0].uses===5&&!r[1],'reworded on one, ★ on the other: both, on one comment',JSON.stringify(r));
r=await mix([A,'B one'],['Something new and different here.','B one'],['Another new thing entirely now.','B one']);ok(r[0].length===3,'a new comment in place of a deleted one is not a rewording',tx(r));
r=await mix([{t:A,sc:'k'}],[{t:'All new words',sc:'k'}],[{t:'Other text',sc:'k'}]);ok(tx(r)==='All new words','linked comments go by their link',tx(r));
r=await mix([A],[A,'Mine'],[A,'Theirs']);ok(r[0].length===3,'comments added on both are both kept');
await done();
