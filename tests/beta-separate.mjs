// The test version never opens the live app's data, also after going back to an older build (its database is then newer than the build expects).
// Run: node build-beta.mjs && node tests/beta-separate.mjs
import {start} from './_app.mjs';
const {open,ok,done}=await start(),p=await open('pc'),T=p.T;
await T(`putO('expenses',{id:'mine',date:'2026-01-05',cat:'supplies',amt:5,vendor:'Test data',rcpt:[]})`);
/* a made-up live database on the same device, and a test database one version newer than this build */
await p.evaluate(async()=>{const op=(n,v,up)=>new Promise((res,rej)=>{const r=indexedDB.open(n,v);r.onupgradeneeded=()=>up&&up(r.result);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
  const names=window.__T('[...DB.db.objectStoreNames]'),v=window.__T('DB.db.version'),l=await op('field-inspector',v,d=>{for(const s of names)d.createObjectStore(s,{keyPath:'id'})});
  await new Promise(r=>{const t=l.transaction('expenses','readwrite');t.objectStore('expenses').put({id:'live',vendor:'Live data'});t.oncomplete=r});l.close();window.__T('DB.db.close()');(await op('field-inspector-beta',v+1)).close()});
await p.reload();await p.ready();
ok(await T(`DB.db.name`)==='field-inspector-beta',"after going back, the test version opens its own database",await T('DB.db.name'));
ok(await T(`(async()=>!!(await DB.get('expenses','mine'))&&!(await DB.get('expenses','live')))()`),'it shows the test data, not the live data');
await T(`putO('expenses',{id:'mine2',date:'2026-01-06',cat:'supplies',amt:6,vendor:'Test data',rcpt:[]})`);
ok(JSON.stringify(await p.evaluate(()=>new Promise(res=>{const r=indexedDB.open('field-inspector');r.onsuccess=()=>{const d=r.result,q={},t=d.transaction([...d.objectStoreNames]);for(const s of d.objectStoreNames)t.objectStore(s).count().onsuccess=e=>{if(e.target.result)q[s]=e.target.result};t.oncomplete=()=>{d.close();res(q)}}})))==='{"expenses":1}','nothing was saved in the live data');
await done();
