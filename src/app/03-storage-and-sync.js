/* ---------- Storage (IndexedDB, falls back to memory) ---------- */
const DB={db:null,failed:'',mem:{templates:new Map(),inspections:new Map(),photos:new Map(),settings:new Map(),clients:new Map(),realtors:new Map(),jobs:new Map(),quotes:new Map(),expenses:new Map(),receipts:new Map(),bank:new Map(),bin:new Map()},
  async open(){if(this.db||this.failed)return;
    try{
      this.db=await new Promise((res,rej)=>{
        const r=indexedDB.open('field-inspector',9);
        r.onupgradeneeded=()=>{const d=r.result;for(const s of ['templates','inspections','photos','settings','clients','realtors','jobs','quotes','expenses','receipts','bank','bin','thumbs'])if(!d.objectStoreNames.contains(s))d.createObjectStore(s,{keyPath:'id'})};
        /* An older copy of the app open in another window holds the database until it closes */
        r.onblocked=()=>toast('Close the other Field Inspector windows or tabs to finish updating.');
        r.onsuccess=()=>{const d=r.result;d.onversionchange=()=>{d.close();toast('Field Inspector was updated in another window. Reopen the app.')};res(d)};r.onerror=()=>rej(r.error);});
    }catch(e){
      /* After a roll back to an older app copy, the database can be newer than this copy expects: open it as it is */
      if(e&&e.name==='VersionError')try{this.db=await new Promise((res,rej)=>{const r=indexedDB.open('field-inspector');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});return this.watch()}catch(e2){e=e2}
      this.db=null;this.failed=(e&&(e.name||e.message))||'unknown'}
    this.watch()
  },
  run(store,mode,fn){return new Promise((res,rej)=>{const t=this.db.transaction(store,mode);const req=fn(t.objectStore(store));t.oncomplete=()=>res(req?req.result:undefined);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})},
  async all(s){if(!this.db)return [...this.mem[s].values()];
    /* Photo stamps (_pm-<id>) live in settings but are left out here; PHM reads them */
    /* Inspection list rows (_ih-) and shared template copies (_lib-) are left out too (IH and LIB read them) */
    if(s==='settings')return new Promise((res,rej)=>{const t=this.db.transaction('settings','readonly'),o=t.objectStore('settings'),q=[];let lo=null;
      for(const p of ['_ih-','_lib-','_pm-','_tb-']){q.push(o.getAll(lo===null?IDBKeyRange.upperBound(p,true):IDBKeyRange.bound(lo,p,true,true)));lo=p+'\uffff'}q.push(o.getAll(IDBKeyRange.lowerBound(lo,true)));
      t.oncomplete=()=>res(Promise.all(q.flatMap(x=>x.result).map(v=>LIB.fillSet(v))));t.onerror=()=>rej(t.error)});
    const a=await this.run(s,'readonly',o=>o.getAll());if(s==='inspections')for(const v of a)mendInsp(await LIB.fill(v));else if(s==='templates')a.forEach(mendTpl);return a},
  async get(s,id){if(!this.db)return this.mem[s].get(id);const v=await this.run(s,'readonly',o=>o.get(id));
    return s==='inspections'?mendInsp(await LIB.fill(v)):s==='settings'?LIB.fillSet(v):s==='templates'?mendTpl(v):v},
  /* ---------- Lists kept in memory for drawing screens (Jacob 2026-12-26: faster switching between screens) ----------
     view(store) = all(store), but read from the device only when something in that store was written since. Use it in code that draws a
     screen. The records are shared by every screen: NEVER change one (use all() or get() for a record you will change; tests/speed.mjs
     freezes them to catch that). The list itself is a copy, so sorting it is fine.
     Every write goes through db.transaction, so watch() sees them all: the store counts as changed when a write starts and again when it is done. */
  gens:{},views:new Map(),shared:new WeakSet(),gen(s){return this.gens[s]||0},
  watch(){const d=this.db;if(!d)return;const tx=d.transaction.bind(d);d.transaction=(names,mode,o)=>{const t=tx(names,mode,o);
    if(mode==='readwrite'){const L=[].concat(names),bump=()=>{for(const s of L)this.gens[s]=this.gen(s)+1};bump();t.addEventListener('complete',bump);t.addEventListener('abort',bump)}return t}},
  async view(s){if(!this.db||WIN.others()/* the other window's saves are not seen here */)return this.all(s);
    const g=this.gen(s);let c=this.views.get(s);
    if(!c||c.g!==g){c={g,p:this.all(s).then(a=>{for(const r of a)this.shared.add(r);return a})};this.views.set(s,c);c.p.catch(()=>{if(this.views.get(s)===c)this.views.delete(s)})}
    return [...await c.p]},
  /* settings records whose id starts with p, without reading all the others */
  async pre(p){if(!this.db)return [...this.mem.settings.values()].filter(r=>String(r.id).startsWith(p));
    return Promise.all((await this.run('settings','readonly',o=>o.getAll(IDBKeyRange.bound(p,p+'\uffff')))).map(v=>LIB.fillSet(v)))},
  /* A device's clock can be wrong (bug check 2026-12-24: 5 minutes slow was enough to lose an edit or bring a deleted job back). So a change
     is always stamped later than the copy it replaces (nextU), and a delete at least as late as what it deletes (delU), whatever the clock says. */
  async lastU(s,id){if(!this.db)return +(this.mem[s].get(id)||{})._u||0;
    const r=s==='inspections'?await this.run('settings','readonly',o=>o.get('_ih-'+id)):s==='photos'?{_u:((await this.run('settings','readonly',o=>o.get('_pm-'+id)))||{}).s}:await this.run(s,'readonly',o=>o.get(id));return +(r||{})._u||0},
  async nextU(s,v){return Math.max(Date.now(),(+v._u||0)+1,(+v._base||0)+1,(await this.lastU(s,v.id))+1)},
  async delU(s,id){return Math.max(Date.now(),await this.lastU(s,id))},
  /* Every change is stamped (_u) so sync knows which copy is newer. keep=true stores a record as-is (used by sync and built-in defaults). */
  w:0,
  /* bg=true: saved by the app on its own (calendar sync, a signed agreement coming in), so it is not an undo step (LHIST) */
  /* hold=true: a change to a locked month waits for the owner instead of stopping with a message (LK, 08e-month-lock.js); bg saves always do */
  async put(s,v,keep,bg,hold){if(!keep&&await LK.put(s,v,bg||hold))return v;const h=keep?null:await LHIST.before(s,v.id,bg),r=await this.put0(s,v,keep,bg);if(h)LHIST.after(s,OM.S.has(s)&&r&&r.id?r:v,h);return r},
  async put0(s,v,keep,bg){this.w=Date.now();const by0=bg&&s==='templates'?byKeep(v):null;if(s==='photos'&&v&&String(v.inspectionId||'').startsWith('tst-')){tstTrack(v.id);keep=true}
    if(!keep&&!String(v.id).startsWith('_')){if(!(this.db&&OM.S.has(s)))v._u=await this.nextU(s,v);/* OM.save stamps those itself: it needs the version this copy was read at */v._by=by0||byTag();Sync.soon();Sync.countSoon()}
    if(!this.db){this.mem[s].set(v.id,v);return}
    if(!keep&&OM.S.has(s))try{const r=await OM.save(s,v);SAVEERR.ok();return r}catch(e){SAVEERR.hit(e);throw e}
    /* A failed save is never silent: a red bar says so (SAVEERR) */
    try{const was=await WIN.before(s,v.id),r=s==='photos'?await PHM.put(v):s==='inspections'?await IH.put(await LIB.strip(v)):await this.run(s,'readwrite',o=>o.put(s==='settings'?LIB.stripSet(v):v));SAVEERR.ok();WIN.after(s,v.id,was);return r}catch(e){SAVEERR.hit(e);throw e}},
  /* Deletes leave a tombstone so the delete reaches your other devices.
     bin (default: on for your own deletes) keeps a copy in Recently deleted for 30 days (BIN). */
  async del(s,id,keep,bin){if(!keep)await LK.del(s,id);this.w=Date.now();if(bin===undefined)bin=!keep;
    if(bin&&BIN.STORES.includes(s)&&!String(id).startsWith('_'))try{await BIN.keep(s,id,bin==='me'?'':keep?'sync':'')}catch(e){console.warn('recently deleted',e)}
    /* bin===false: the later dates of a repeating appointment, laid out again */
    if((!keep||bin==='me'||(s==='jobs'&&bin===false))&&LHIST.tracks(s,id))try{const r=await this.get(s,id);if(r)LHIST.gone(s,id,r)}catch(e){console.warn('undo step',e)}
    if(!keep&&s!=='settings'){await Sync.tomb(s,id);Sync.soon()}
    if(s==='settings'&&String(id).startsWith('_ib-'))await this.del('settings','_cx-'+String(id).slice(4),true);
    if(!this.db){this.mem[s].delete(id);return}if(s==='photos')return PHM.del(id);if(s==='inspections'){const x=await IH.del(id);if(WIN.others())WIN.send({k:'gone',id});return x}return this.run(s,'readwrite',o=>o.delete(id))}
};
/* ---------- Stress-test fix 6: each template copy is stored once ----------
   Every inspection keeps a copy of the template it was started from (library). Many inspections share the same copy, so it is
   stored once (settings _lib-<fingerprint>) and the inspection keeps only libRef. Reading an inspection gives it back as
   library (made on first use, a fresh copy each time, so changing one inspection's copy never changes another's).
   Backup files still hold the full copy; Google Drive files are packed (PACK, 03f).
   used = the copies this window has read or written since it opened: those are known to be stored, and sweep() never removes them.
   cache holds the text of the newest few only (one real template is 4 MB of memory; stress test 2026-12-30). */
const LIB={of:new WeakMap()/* record -> the copy it was last stored with */,cache:new Map(),used:new Set(),ok:new Set()/* known to be stored */,MAX:4,
  remember(h,j){this.used.add(h);this.cache.delete(h);this.cache.set(h,j);while(this.cache.size>this.MAX)this.cache.delete(this.cache.keys().next().value)},
  fp(j){let h1=0xdeadbeef,h2=0x41c6ce57;for(let i=0;i<j.length;i++){const c=j.charCodeAt(i);h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677)}
    h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);
    return (h2>>>0).toString(36)+(h1>>>0).toString(36)+'-'+j.length.toString(36)},
  /* the record as stored: library replaced by libRef (the caller's object is not changed) */
  async strip(v){if(!v||!DB.db||!Array.isArray(v.library)||!v.library.length)return v;const j=JSON.stringify(v.library),h=this.fp(j);
    if(!this.used.has(h)||!this.ok.has(h)){this.used.add(h);const k='_lib-'+h;if(!(await DB.run('settings','readonly',o=>o.getKey(k))))await DB.run('settings','readwrite',o=>o.put({id:k,j}));this.ok.add(h)}this.remember(h,j);this.of.set(v,h);
    const o={...v};delete o.library;o.libRef=h;return o},
  stripNow(v){if(!v||!Array.isArray(v.library)||!v.library.length)return v;const j=JSON.stringify(v.library),h=this.fp(j);if(!this.ok.has(h))return v;const o={...v};delete o.library;o.libRef=h;return o},
  async fill(v){if(!v||!v.libRef||Object.getOwnPropertyDescriptor(v,'library'))return v;const h=v.libRef;
    this.used.add(h);let j=this.cache.get(h);if(j===undefined){const r=await DB.run('settings','readonly',o=>o.get('_lib-'+h));if(r&&r.j)this.ok.add(h);j=r&&r.j||'[]'}this.remember(h,j);
    let c=null;delete v.libRef;
    Object.defineProperty(v,'library',{configurable:true,enumerable:true,get(){if(c===null)c=JSON.parse(j);return c},set(x){c=x}});return v},
  /* settings records that hold inspections: sync base copies (_ib-), copies sent by file (_cx-) and restore points (_snap-) */
  async fillSet(v){if(!v)return v;const id=String(v.id||'');if(id.startsWith('_ib-')&&v.d){await this.fill(v.d);for(const p of v.prev||[])await this.fill(p.d)}else if(id.startsWith('_cx-'))for(const f of v.list||[])await this.fill(f.d);else if(id.startsWith('_snap-')&&Array.isArray(v.inspections))for(const i of v.inspections)await this.fill(i);return v},
  stripSet(v){if(!v)return v;const id=String(v.id||'');if(id.startsWith('_ib-')&&v.d)return {...v,d:this.stripNow(v.d),...(v.prev?{prev:v.prev.map(p=>({...p,d:this.stripNow(p.d)}))}:{})};if(id.startsWith('_cx-'))return {...v,list:(v.list||[]).map(f=>({...f,d:this.stripNow(f.d)}))};if(id.startsWith('_snap-')&&Array.isArray(v.inspections))return {...v,inspections:v.inspections.map(i=>this.stripNow(i))};return v},
  /* Removes template copies that nothing uses any more. Until 2026-12-30 every picked comment left one behind (about 1 MB each).
     Looked for: inspections, sync base copies, files sent, restore points, Recently deleted. A copy this window touched stays until the next start,
     and nothing is removed while a second window is open. Records are read one at a time, so a full device needs no extra memory. */
  async sweepSoon(){try{const n=await DB.run('settings','readonly',o=>o.count(IDBKeyRange.bound('_lib-','_lib-\uffff'))),l=JSON.parse(localGet('libsw')||'{}');
      if(n<2||(l.n!==undefined&&n<l.n+10&&Date.now()-l.t<7*864e5)||WIN.others())return;const gone=await this.sweep();localSet('libsw',JSON.stringify({n:n-gone,t:Date.now()}))}catch(e){console.warn('template copies',e)}},
  async sweep(){if(!DB.db||WIN.others())return 0;const all=(await DB.run('settings','readonly',o=>o.getAllKeys(IDBKeyRange.bound('_lib-','_lib-\uffff')))).map(k=>String(k).slice(5));if(all.length<2)return 0;
    const need=new Set(),see=v=>{if(v&&v.libRef)need.add(v.libRef)};
    const walk=(s,r,f)=>new Promise((res,rej)=>{const t=DB.db.transaction(s,'readonly'),q=t.objectStore(s).openCursor(r);q.onsuccess=()=>{const c=q.result;if(!c)return;f(c.value);c.continue()};t.oncomplete=()=>res();t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)}),pre=p=>IDBKeyRange.bound(p,p+'\uffff');
    await walk('inspections',null,see);await walk('bin',pre('inspections/'),b=>see(b.rec));
    await walk('settings',pre('_ib-'),v=>{see(v.d);for(const p of v.prev||[])see(p.d)});await walk('settings',pre('_cx-'),v=>{for(const f of v.list||[])see(f.d)});await walk('settings',pre('_snap-'),v=>{for(const i of v.inspections||[])see(i)});
    let n=0;for(const h of all){if(need.has(h)||this.used.has(h)||WIN.others())continue;await DB.run('settings','readwrite',o=>o.delete('_lib-'+h));n++}
    if(n)console.info('template copies removed',n);return n},
  /* once per device: older inspections are stored the new, smaller way (in the background, a few at a time) */
  async compact(){if(!DB.db||localGet('libv1'))return;try{const keys=await DB.run('inspections','readonly',o=>o.getAllKeys());
    for(const k of keys){const r=await DB.run('inspections','readonly',o=>o.get(k));if(r&&Array.isArray(r.library)&&r.library.length){await IH.put(await this.strip(r))}
      const b=await DB.run('settings','readonly',o=>o.get('_ib-'+k));if(b&&b.d&&Array.isArray(b.d.library)&&b.d.library.length){await this.strip(b.d);await DB.run('settings','readwrite',o=>o.put(this.stripSet(b)))}
      await new Promise(r=>setTimeout(r,5))}
    localSet('libv1','1')}catch(e){console.warn('compact inspections',e)}}};
/* ---------- Stress-test fix 3: a small row per inspection (settings _ih-<id>) for Home, search and checks ----------
   Written in the same step as the inspection, so the list never has to read every full inspection. */
const IH={
  rec(i){const f=i.info||{};let st={pct:0,done:0,total:0,D:0};try{const x=stats(i);st={pct:x.pct,done:x.done,total:x.total,D:x.c.D||0}}catch(e){st.bad=1}
    return {id:'_ih-'+i.id,p:i.id,v:2,info:{address:f.address||'',city:f.city||'',client:f.client||'',date:f.date||''},updatedAt:i.updatedAt||0,_u:i._u||0,b:i._base,tmp:String(i.id).startsWith('tmpex')?1:0,example:i.example?1:0,conflictOf:i.conflictOf||'',owner:i.owner||'',who:f.inspector||'',
      ho:i.handoff&&i.handoff.state==='out'?1:0,...(i.cab?{cx:1}:{}),...(i.team?{t:SHR.tm(i)}:{}),st,q:[...Object.values(f).filter(v=>typeof v==='string'),fmtDate(f.date||''),i.templateName||'',i.notes||''].join(' ').slice(0,3000)}},
  tx(fn){return new Promise((res,rej)=>{const t=DB.db.transaction(['inspections','settings'],'readwrite');const r=fn(t.objectStore('inspections'),t.objectStore('settings'));t.oncomplete=()=>res(r?r.result:undefined);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})},
  put(v){const r=this.rec(v);return this.tx((p,m)=>{m.put(r);return p.put(v)}).then(x=>{this.mem=null;return x})},
  del(id){return this.tx((p,m)=>{m.delete('_ih-'+id);return p.delete(id)}).then(x=>{this.mem=null;return x})},
  mem:null,
  /* Every row, newest change first; rebuilt from the inspections once if the counts differ (first run after the update, or after a restore) */
  async all(){if(!DB.db)return (await DB.all('inspections')).map(i=>({...this.rec(i),id:i.id}));if(this.mem&&(Date.now()-this.memT<20000||(this.memG===DB.gen('inspections')&&!WIN.others())))return this.mem;const g0=DB.gen('inspections'),R=IDBKeyRange.bound('_ih-','_ih-\uffff');
    const [n,m]=await new Promise((res,rej)=>{const t=DB.db.transaction(['inspections','settings'],'readonly');const a=t.objectStore('inspections').count(),b=t.objectStore('settings').count(R);t.oncomplete=()=>res([a.result,b.result]);t.onerror=()=>rej(t.error)});
    if(n!==m)await this.rebuild();
    let rows=await DB.run('settings','readonly',o=>o.getAll(R));if(rows.some(r=>r.v!==2)){await this.rebuild();rows=await DB.run('settings','readonly',o=>o.getAll(R))}this.memT=Date.now();this.memG=g0;return this.mem=rows.map(r=>({...r,id:r.p})).sort((a,b)=>b.updatedAt-a.updatedAt)},
  async rebuild(){const keys=new Set((await DB.run('inspections','readonly',o=>o.getAllKeys())).map(String));
    for(const k of await DB.run('settings','readonly',o=>o.getAllKeys(IDBKeyRange.bound('_ih-','_ih-\uffff'))))if(!keys.has(String(k).slice(4)))await DB.run('settings','readwrite',o=>o.delete(k));
    for(const k of keys){const i=await DB.run('inspections','readonly',o=>o.get(k));if(i)await DB.run('settings','readwrite',o=>o.put(this.rec(i)))}}
};
/* ---------- Who changed it (sync fix 1, Jacob 2026-12-17): every saved record carries _by {p: person, d: device name} ---------- */
function devLabel(){const n=localGet('devname');if(n)return n;const u=navigator.userAgent;
  return /iPad/.test(u)?'iPad':/Android|iPhone/.test(u)?(/Mobile|iPhone/.test(u)?'phone':'tablet'):/Windows/.test(u)?(navigator.maxTouchPoints>0?'Surface / tablet':'Windows PC'):/Mac/.test(u)?'Mac':'computer'}
function byTag(){let p='';try{p=WHO()}catch(e){}return {p:p&&p!=='Unnamed device'?p:'',d:devLabel()}}
const byText=b=>b?[b.p,b.d].filter(Boolean).join(' · '):'';
/* _by.t is only there when the record was saved later than the person's change: a template the app touched up on its own (bg), or two devices'
   copies combined (TPM.merge). Without it the save stamp is the time. */
const byAt=r=>+((r._by||{}).t??(r._u||r.updatedAt))||0,byKeep=r=>({p:'',d:'',...(r._by||{}),t:byAt(r)});
/* Templates list (Jacob 2026-12-31): when a template was last updated, and by whom. The person, or the device when nobody is picked on it.
   Built-in templates start with stamp 1, so one nobody has changed yet has no date. */
function byShort(r){const t=byAt(r);if(t<1e12)return 'Not changed yet';const d=new Date(t),n=new Date(),b=r._by||{},who=b.p||b.d;
  const w=d.getFullYear()===n.getFullYear()||n-d<7*864e5?whenText(t).replace(/^(Today|Yesterday)/,x=>x.toLowerCase()):d.toLocaleDateString([],{month:'short',day:'numeric',year:'numeric'});
  return `Updated ${esc(w.replace(/ ([AP]M)$/,'\u00a0$1'))}${who?` <span style="display:inline-block">by <b>${esc(who)}</b></span>`:''}`}
function byLine(r){if(!r||!byText(r._by))return '';let w='';try{w=whenText(byAt(r))}catch(e){}
  return `<div class="muted byline" style="font-size:13px">Last changed by <b>${esc(byText(r._by))}</b>${w?', '+esc(w):''}</div>`}
/* SHA-256 fingerprint of a file, as hex (sync fix 3) */
async function sha256hex(x){const buf=typeof x==='string'?new TextEncoder().encode(x):new Uint8Array(await x.arrayBuffer());
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256',buf))].map(b=>b.toString(16).padStart(2,'0')).join('')}
const FPR={get(){try{return JSON.parse(localGet('fpr')||'{}')}catch(e){return {}}},
  add(ok,name){const f=this.get();f.n=(f.n||0)+1;if(!ok){f.bad=(f.bad||0)+1;f.last={t:Date.now(),name};console.warn('fingerprint mismatch',name)}localSet('fpr',JSON.stringify(f))}};
/* ---------- Photo stamps (tech fix 1): sync reads these small records instead of every photo.
   Each photo has a settings record _pm-<id> {s: stamp, b: _base, x: example, k: 1 when it is marked up}, written in the same save as the photo so they never drift apart. */
const PHM={
  rec(v){return {id:'_pm-'+v.id,p:v.id,s:v._u||v.updatedAt||1,b:v._base,x:v.example?1:0,...((v.marks||[]).length?{k:1}:{})}},
  /* the thumbnail (THUMB) of a changed or deleted photo goes in the same step */
  tx(fn){return new Promise((res,rej)=>{const t=DB.db.transaction(['photos','settings',...(THUMB.has()?['thumbs']:[])],'readwrite');const r=fn(t.objectStore('photos'),t.objectStore('settings'),THUMB.has()?t.objectStore('thumbs'):null);t.oncomplete=()=>res(r?r.result:undefined);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})},
  async put(v){const s=this.rec(v);let same=false;const x=await this.tx((p,m,h)=>{m.put(s);if(h&&THUMB.ready.has(v.id)){const b=THUMB.ready.get(v.id);h.put(b?{id:v.id,s:s.s,blob:b}:{id:v.id,s:s.s})}else if(h){const g=h.get(v.id);g.onsuccess=()=>{if(g.result)g.result.s===s.s?same=true:h.delete(v.id)}}return p.put(v)});if(!same){THUMB.forget(v.id);if(!THUMB.ready.has(v.id))THUMB.want(v.id)}return x},
  async del(id){const x=await this.tx((p,m,h)=>{m.delete('_pm-'+id);if(h)h.delete(id);return p.delete(id)});THUMB.forget(id);return x},
  /* All stamps; rebuilt from the photos once if the counts differ (first run after the update, or after a restore) */
  async all(){if(!DB.db)return null;const R=IDBKeyRange.bound('_pm-','_pm-\uffff');
    const [n,m]=await new Promise((res,rej)=>{const t=DB.db.transaction(['photos','settings'],'readonly');const a=t.objectStore('photos').count(),b=t.objectStore('settings').count(R);t.oncomplete=()=>res([a.result,b.result]);t.onerror=()=>rej(t.error)});
    if(n!==m)await this.rebuild();
    return DB.run('settings','readonly',o=>o.getAll(R))},
  async rebuild(){await new Promise((res,rej)=>{const t=DB.db.transaction(['photos','settings'],'readwrite'),p=t.objectStore('photos'),m=t.objectStore('settings');
    m.delete(IDBKeyRange.bound('_pm-','_pm-\uffff'));const c=p.openCursor();c.onsuccess=()=>{const k=c.result;if(!k)return;m.put(PHM.rec(k.value));k.continue()};t.oncomplete=res;t.onerror=()=>rej(t.error)})}};

/* ---------- Data safety (Jacob 2026-12-16) ----------
   SAVEERR: a save that fails (phone full, storage broken) shows a red bar instead of failing silently.
   PERSIST: asks the browser to keep the app's data when the phone runs low on space, and remembers the answer.
   SPACE: how full the app's storage is (bar in More, warning on the home screen at 80%).
   BADF: Drive files that could not be read; sync skips them and keeps going.
   BIN: Recently deleted. Anything deleted is kept on this device for 30 days, photos included. */
const mb=b=>b>=1073741824?(b/1073741824).toFixed(1)+' GB':Math.max(0,Math.round(b/1048576))+' MB';
const SAVEERR={on:false,full:false,msg:'',
  hit(e){const full=!!e&&(e.name==='QuotaExceededError'||/quota|space/i.test(e.message||''));this.on=true;this.full=full;
    this.msg=full?'This device is out of space for the app. The last change was NOT saved.':'The last change could NOT be saved ('+((e&&(e.name||e.message))||'unknown error')+').';this.bar()},
  ok(){if(this.on){this.on=false;this.bar()}},
  bar(){let el=document.getElementById('saveerr');if(!this.on&&!DB.failed){if(el)el.remove();return}
    if(!el){el=document.createElement('div');el.id='saveerr';el.setAttribute('role','alert');document.body.appendChild(el);
      el.addEventListener('click',e=>{const b=e.target.closest('[data-se]');if(!b)return;if(b.dataset.se==='space'){if(S.view!=='menu')go('menu')}else{this.on=false;el.remove()}})}
    el.innerHTML=DB.failed?`<b>Not saving.</b> This device's storage could not be opened (${esc(DB.failed)}), so nothing you do now is kept after the app closes. Close the app fully and open it again. If it keeps happening, check that the phone has free space and Chrome is not in Incognito.`
      :`<b>${esc(this.msg)}</b> ${this.full?'Free up space, then make the change again.':'Close the app fully, open it again, and check the last change.'}<div class="row" style="gap:6px;margin-top:6px">${this.full?'<button class="btn small" data-se="space">Free up space</button>':''}<button class="btn small" data-se="x">Hide</button></div>`}};
const PERSIST={state:'',async check(){try{if(!navigator.storage||!navigator.storage.persisted){this.state='na';return this.state}
    this.state=(await navigator.storage.persisted())||(await navigator.storage.persist())?'yes':'no'}catch(e){this.state='na'}return this.state}};
const SPACE={u:0,q:0,async check(){try{const e=await navigator.storage.estimate();this.u=e.usage||0;this.q=e.quota||0}catch(e){}return this},pct(){return this.q?Math.min(100,Math.round(this.u/this.q*100)):0}};
/* Google Drive space (Jacob 2026-12-16: "I need a heads up"). Checked every 6 hours when signed in to Google.
   Keeps a reading from a week or more ago to say how fast it fills. limit 0 = no limit reported. */
const DRIVEQ={get(){try{return JSON.parse(localGet('gdq')||'null')}catch(e){return null}},
  pct(){const q=this.get();return q&&q.limit?Math.min(100,Math.round(q.usage/q.limit*100)):0},
  /* days until full at the recent pace, or 0 when unknown */
  daysLeft(){const q=this.get();let o=null;try{o=JSON.parse(localGet('gdq0')||'null')}catch(e){}if(!q||!q.limit||!o)return 0;const dt=(q.t-o.t)/864e5,du=q.usage-o.usage;
    if(dt<7||du<=0)return 0;return Math.max(1,Math.round((q.limit-q.usage)/(du/dt)))},
  warn(){const p=this.pct(),d=this.daysLeft();return p>=80||(d&&d<=60)},
  async check(force){if(EMBEDDED||!navigator.onLine)return;const q=this.get();if(!force&&q&&Date.now()-q.t<6*3600e3)return;
    const tok=Sync.token()||DBK.token()||(OG.on()&&OG.token());if(!tok)return;
    try{const r=await gFetch('https://www.googleapis.com/drive/v3/about?fields=storageQuota',{headers:{Authorization:'Bearer '+tok}});if(!r.ok)return;const st=(await r.json()).storageQuota||{};
      const n={t:Date.now(),usage:+st.usage||0,limit:+st.limit||0};localSet('gdq',JSON.stringify(n));
      let o=null;try{o=JSON.parse(localGet('gdq0')||'null')}catch(e){}if(!o||n.usage<o.usage||Date.now()-o.t>45*864e5)localSet('gdq0',JSON.stringify(n))}catch(e){}},
  text(){const q=this.get();if(!q)return '';const d=this.daysLeft();
    return q.limit?`${mb(q.usage)} of ${mb(q.limit)} used (${this.pct()}%).${d?` At the recent pace it is full in about ${d<60?d+' days':Math.round(d/30)+' months'}.`:''}`:`${mb(q.usage)} used. No limit reported for this account.`}};
/* App text size, per device (Jacob 2026-12-16): Normal / Large / Extra large scales the whole app. Report text size is separate. */
const TSIZE={opts:[['1','Normal'],['1.15','Large'],['1.3','Extra large']],get:()=>localGet('tsize')||'1',
  /* merged into the one size setting (uizoom) 2026-12-17: an old Large / Extra large choice moves over once */
  apply(){const z=+this.get()||1;if(z!==1){if(!localGet('uizoom'))localSet('uizoom',z>=1.3?'135':'120');localSet('tsize','1')}applyZoom()},set(v){localSet('tsize',v);this.apply()}};
/* Undo bar (Jacob 2026-12-16): after removing a comment, item, section, photo or file in an inspection, or deleting
   an inspection, template, job, client or quote, an Undo button shows for 8 seconds. */
const UNDO={t:null,pend:null,
  ACTS:{pkdel:'Comment removed',rowdel:'Row removed',delitem:'Item left out of the report',infox:'Left out of the report',secdel:'Section removed',delphoto:'Photo removed',hpdel:'Photo removed',delcover:'Cover photo removed',docfdel:'File removed',docdel:'Removed',agreset:'Signature removed'},
  show(msg,fn){clearTimeout(this.t);document.querySelectorAll('.undobar').forEach(e=>e.remove());document.querySelectorAll('.toast').forEach(e=>e.remove());
    const el=document.createElement('div');el.className='toast undobar';el.setAttribute('role','status');el.innerHTML=`<span>${esc(msg)}</span><button type="button">Undo</button>`;
    /* when this was the last saved change, the button is the same as Undo at the top, so Redo works after it */
    const last=LHIST.past[LHIST.past.length-1],st=last&&Date.now()-last.t<2000?last:null;
    el.querySelector('button').onclick=async()=>{el.remove();clearTimeout(this.t);if(st&&UR.main()===LHIST&&LHIST.past[LHIST.past.length-1]===st&&!LHIST.next.length)return LHIST.go(true);try{await fn();toast('Undone')}catch(e){toast('Could not undo: '+(e.message||e))}};
    document.body.appendChild(el);this.t=setTimeout(()=>el.remove(),8000)},
  /* Before an inspection action: remember the inspection; saveInsp offers Undo once the change is saved */
  before(a){if(!this.ACTS[a]||!S.insp)return;this.pend={a,id:S.insp.id,json:JSON.stringify(S.insp),t:Date.now()}},
  async saved(){const p=this.pend;if(!p||!S.insp||S.insp.id!==p.id||Date.now()-p.t>60000)return;this.pend=null;const st=p.a==='agreset'?null:HIST.past[HIST.past.length-1];
    this.show(p.msg||this.ACTS[p.a],async()=>{if(st&&HIST.past.includes(st)&&S.insp&&S.insp.id===p.id)return HIST.go(true,st);const x=JSON.parse(p.json);await BIN.photosBack(x);x.updatedAt=Date.now();await DB.put('inspections',x);if(S.insp&&S.insp.id===x.id)S.insp=x;await rerender()})},
  /* A deleted record went to Recently deleted: offer to bring it back */
  binned(k,s){if(this.skip||s==='photos')return;clearTimeout(this.bt);this.bt=setTimeout(()=>this.show(`${BIN.KIND[s]||'Item'} deleted`,async()=>{await BIN.restore(k);await rerender()}),300)}};
/* ---------- Usability 5-10 (Jacob 2026-12-16) ---------- */
/* 6. Google errors in plain words. The status stays in brackets (" 404" is also checked by the sync code). */
function gPlain(status,m,why){const t=String(m||'')+' '+String(why||'');let p;
  if(status===429||/rateLimit|userRateLimit|quotaExceeded.*rate/i.test(t))p='Google is busy right now. The app tries again in a few minutes.';
  else if(/storageQuotaExceeded|storage quota|exceeded your storage/i.test(t))p='Google Drive is full. Free up space in Drive or buy more Google storage.';
  else if(status===403)p='Google did not allow that for this account. Check you are signed in with the right Google account.';
  else if(status===404||status===410)p='That file or calendar is no longer in Google. It may have been deleted.';
  else if(status>=500)p='Google is having a problem right now. The app tries again shortly.';
  else if(status===400)p='Google did not accept the request'+(m?': '+m:'.');
  else p='Google error'+(m?': '+m:'');
  return `${p} (Google ${status})`}
/* 6. Anything that fails without its own message gets a short plain one; at most one every 10 seconds */
let lastErrToast=0;
function errPlain(e){const m=(e&&(e.message||e.name))||String(e||'');
  if(/Failed to fetch|NetworkError|Load failed|network/i.test(m))return 'No connection. Your work is saved on this device. This step needs signal, so try it again when you have signal.';
  if(e&&e.name==='QuotaExceededError')return 'This device is out of space for the app.';
  return 'Something went wrong ('+m.slice(0,120)+'). Your saved work is safe. Try again.'}
/* Tech fix 3: the last 200 errors and warnings are kept on this device (More > Error log), so a problem can be looked at later. Nothing is sent anywhere. */
const ERRLOG={K:'errlog',MAX:200,
  get(){try{return JSON.parse(localGet(this.K)||'[]')}catch(e){return []}},
  add(kind,args){try{const m=[...args].map(a=>a instanceof Error?(a.message||a.name)+(a.stack?'\n'+String(a.stack).split('\n').slice(1,4).join('\n'):''):typeof a==='object'?JSON.stringify(a).slice(0,300):String(a)).join(' ').slice(0,1200);
    if(!m.trim())return;const L=this.get();const l=L[L.length-1];if(l&&l.m===m&&Date.now()-l.t<60000){l.n=(l.n||1)+1}else L.push({t:Date.now(),k:kind,m,v:(()=>{try{return APP_BUILD.v}catch(e){return ''}})(),w:(()=>{try{return S.view}catch(e){return ''}})()});
    localSet(this.K,JSON.stringify(L.slice(-this.MAX)))}catch(e){}},
  text(){return `Field Inspector error log · version ${(()=>{try{return APP_BUILD.v}catch(e){return ''}})()} · ${navigator.userAgent}\n\n`+this.get().slice().reverse().map(e=>`${new Date(e.t).toLocaleString()} [${e.k}${e.w?' · '+e.w:''}${e.v?' · v'+e.v:''}]${e.n>1?' ×'+e.n:''}\n${e.m}`).join('\n\n')}};
{const w=console.warn.bind(console),er=console.error.bind(console);console.warn=(...a)=>{ERRLOG.add('warning',a);w(...a)};console.error=(...a)=>{ERRLOG.add('error',a);er(...a)}}
if(!EMBEDDED){addEventListener('unhandledrejection',ev=>{const e=ev.reason;if(!e||e.lock||e.name==='AbortError'||e.auth||e.guard||e.bad||SAVEERR.on)return;console.warn('unhandled',e);if(Date.now()-lastErrToast<10000)return;lastErrToast=Date.now();toast(errPlain(e))});
  addEventListener('error',ev=>{if(ev.error)ERRLOG.add('error',[ev.error]);if(!ev.error||Date.now()-lastErrToast<10000)return;console.warn('error',ev.error);lastErrToast=Date.now();toast(errPlain(ev.error))})}
/* 10. Loading spinner: shows only when something takes longer than a quarter second */
const BUSY={n:0,t:null,
  on(msg){this.n++;clearTimeout(this.t);this.t=setTimeout(()=>{let el=document.getElementById('busy');if(!el){el=document.createElement('div');el.id='busy';el.setAttribute('role','status');el.setAttribute('aria-live','polite');document.body.appendChild(el)}
    el.innerHTML=`<div class="busybox"><span class="spin" aria-hidden="true"></span><span>${esc(msg||'Loading…')}</span></div>`},250)},
  off(){this.n=Math.max(0,this.n-1);if(!this.n){clearTimeout(this.t);const el=document.getElementById('busy');if(el)el.remove()}},
  async wrap(msg,fn){this.on(msg);try{return await fn()}finally{this.off()}}};
/* 8. Save button pinned at the bottom of editing screens that have one (template, contact) */
function saveBar(){const g=GUARD[S.view];if(!g||!g.save||S.view==='agree'||document.querySelector('#app .stickybar'))return;
  const act=typeof g.save==='function'?g.save():g.save,orig=document.querySelector(`#app [data-a="${act}"]`);if(!orig)return;
  const nav=document.createElement('nav');nav.className='stickybar savebar';nav.innerHTML=`<button type="button" class="btn primary">${act==='tplunlock'?'&#128274; Locked and saved. Tap to unlock':esc(orig.textContent.trim()||'Save')}</button>`;
  nav.firstChild.onclick=()=>orig.click();$app.appendChild(nav)}
/* 5. Keyboard shortcuts on a PC */
const KEYS=[['Ctrl + S','Save the screen you are on'],['Esc','Close a box, or go back'],['Ctrl + F  or  /','Search on this screen'],['Ctrl + Z','Undo the last change'],['Ctrl + Y','Put back what you undid'],['Alt + → / Alt + ←','Next / previous section (in an inspection)'],['Alt + ↓ / Alt + ↑','Next / previous item in a section'],['?','Show these shortcuts']];
function showKeys(){pick('Keyboard shortcuts',KEYS.map(([k,d])=>k+':  '+d).join('\n'),[['ok','OK','primary']])}
if(!EMBEDDED)document.addEventListener('keydown',e=>{const tg=e.target||{},typing=/INPUT|TEXTAREA|SELECT/.test(tg.tagName||'')||tg.isContentEditable,ctrl=e.ctrlKey||e.metaKey,k=(e.key||'').toLowerCase();
  if(e.key==='Escape'){const ov=[...document.querySelectorAll('.overlay')].pop();if(ov){if(ov.dataset.lock)return;const c=ov.querySelector('[data-x=""],[data-x="0"],[data-x="ok"]');if(c)c.click();else ov.remove();e.preventDefault();return}
    if(typing){tg.blur();return}const bk=document.querySelector('#app .top [data-a="back"]');if(bk){e.preventDefault();bk.click()}return}
  if(document.querySelector('.overlay'))return;
  if(ctrl&&k==='s'){e.preventDefault();if(TLOCK.on()){toast('This master is locked and already saved');return}tg.blur&&tg.blur();const g=GUARD[S.view],act=g&&g.save&&(typeof g.save==='function'?g.save():g.save),b=act&&document.querySelector(`#app [data-a="${act}"]`);
    if(b){b.click();if(S.view==='tpl'&&typing&&tg.isConnected)tg.focus({preventScroll:true});return}if(S.insp&&['insp','sec','info'].includes(S.view)){saveInsp().then(()=>toast('Saved'));return}toast('This screen saves by itself');return}
  if((ctrl&&k==='f')||(!typing&&!ctrl&&e.key==='/')){const q=document.querySelector('#app input[type=search]');if(q){e.preventDefault();q.focus();q.select()}return}
  /* While typing, Ctrl+Z is the box's own undo */
  if(!typing&&ctrl&&(k==='z'||k==='y')&&!UR.hid()){e.preventDefault();UR.go(k==='z'&&!e.shiftKey);return}
  if(typing||ctrl)return;
  if(e.altKey&&S.view==='sec'&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){e.preventDefault();const b=document.querySelector(`#app .stickybar [data-a="${e.key==='ArrowRight'?'next':'prev'}"]`);if(b&&!b.disabled)b.click();return}
  if(e.altKey&&S.view==='sec'&&(e.key==='ArrowDown'||e.key==='ArrowUp')){e.preventDefault();const L=[...document.querySelectorAll('#app .card.item')],top=90;
    const t=e.key==='ArrowDown'?L.find(c=>c.getBoundingClientRect().top>top+8):L.filter(c=>c.getBoundingClientRect().top<top-8).pop();if(t){t.scrollIntoView({block:'start'});scrollBy(0,-top)}return}
  if(e.key==='?'){e.preventDefault();S.view==='tpl'?showTplKeys():showKeys()}});
const badFile=(key,why)=>Object.assign(new Error('Could not read '+key),{bad:1,key,why});
/* A record from Drive or a file must at least be an object with the right id */
function recOK(s,r,id){if(!r||typeof r!=='object'||Array.isArray(r))return false;if(id!==undefined&&String(r.id)!==String(id))return false;
  if(s==='inspections'&&r.info!==undefined&&(typeof r.info!=='object'||r.info===null))return false;
  if((s==='inspections'||s==='templates')&&r.sections!==undefined&&!Array.isArray(r.sections))return false;return true}
const BADF={q:Promise.resolve(),
  async map(){return ((await DB.get('settings','_badf'))||{}).map||{}},
  edit(fn){return this.q=this.q.then(async()=>{const m=await this.map();const r=fn(m);if(r!==false)await DB.put('settings',{id:'_badf',map:m},true);return r}).catch(e=>{console.warn('badf',e);return false})},
  add(key,why){return this.edit(m=>{const isNew=!m[key];m[key]={t:Date.now(),why:String(why||'').slice(0,120)};return isNew})},
  clear(key){return this.edit(m=>{if(!m[key])return false;delete m[key]})},
  async n(){return Object.keys(await this.map()).length}};
const BIN={STORES:['inspections','templates','photos','jobs','clients','realtors','quotes','expenses','receipts','bank'],DAYS:30,
  KIND:{inspections:'Inspection',templates:'Template',jobs:'Job',clients:'Client',realtors:'Agent',quotes:'Quote',expenses:'Expense',receipts:'Receipt',bank:'Bank statement',photos:'Photo'},
  async keep(s,id,by){const r=await DB.get(s,id);if(!r)return;if(s==='photos'&&String(id).startsWith('tst-'))return;
    const e={id:s+'/'+id,s,rid:String(id),t:Date.now(),by:by||'',rec:r};if(!DB.db)DB.mem.bin.set(e.id,e);else await DB.run('bin','readwrite',o=>o.put(e));if(!by)UNDO.binned(e.id,s)},
  async all(){if(!DB.db)return [...DB.mem.bin.values()];return DB.run('bin','readonly',o=>o.getAll())},
  async get(k){if(!DB.db)return DB.mem.bin.get(k);return DB.run('bin','readonly',o=>o.get(k))},
  async drop(k){if(!DB.db){DB.mem.bin.delete(k);return}return DB.run('bin','readwrite',o=>o.delete(k))},
  async purge(all){const cut=Date.now()-this.DAYS*864e5;for(const r of await this.all())if(all||r.t<cut)await this.drop(r.id)},
  name(r){const x=r.rec||{};const I=x.info||{};switch(r.s){
    case 'inspections':return (Array.isArray(I.address)?I.address.join(' '):I.address||'(no address)')+(I.date?' · '+fmtDate(I.date):'')+(I.client?' · '+I.client:'');
    case 'jobs':try{return jTitle(x)+(x.date?' · '+fmtDate(x.date):'')}catch(e){return x.address||'Job'}
    case 'quotes':return ((x.client||{}).name||'')+(x.address?' · '+x.address:'')||'Quote';
    case 'bank':return BM.recName(x);
    default:return x.name||x.title||x.what||x.payee||x.vendor||x.address||'(no name)'}},
  /* Puts an inspection's photos back from Recently deleted. Returns how many were missing for good. */
  async photosBack(insp){let back=0,gone=0;for(const pid of inspPhotoIds(insp)){if(await DB.get('photos',pid))continue;const p=await this.get('photos/'+pid);
      if(p){const pr={...p.rec};delete pr._base;await DB.put('photos',pr);await this.drop(p.id);back++}else gone++}return {back,gone}},
  async restore(k){const r=await this.get(k);if(!r)throw new Error('Already restored or removed');return this.putBack(r.s,r.rid)},
  /* rec = the record itself, when it is known (undo); otherwise the copy in Recently deleted */
  async putBack(s,id,rec){const k=s+'/'+id,b=await this.get(k),r=rec?{s,rid:String(id),rec}:b;if(!r)throw new Error('it is no longer in Recently deleted');const x={...r.rec};delete x._base;let ph=null;
    if(r.s==='inspections'){ph=await this.photosBack(x);x.updatedAt=Date.now()}
    if(r.s==='jobs')x.calDirty=true;
    /* later than the delete, also when the device that deleted it has a fast clock */
    for(const k of ['_tomb','_otomb']){const t=+(((await DB.get('settings',k))||{}).map||{})[r.s+'/'+r.rid]||0;if(t>=(x._u||0))x._u=t}for(const q of ['_b','_h','_s'])delete x[q];if(OM.S.has(r.s)&&DB.db){x._un=(x._u||0)+1;delete x._u}
    await DB.put(r.s,x);if(OSTORES.includes(r.s))OS.soon();if(b)await this.drop(k);return {r,ph}}};
/* An inspection is deleted: its photos go too, except ones another inspection uses */
async function inspPhotosGone(i){const used=new Set();for(const x of await DB.all('inspections'))if(x.id!==i.id)for(const p of inspPhotoIds(x))used.add(p);for(const p of inspPhotoIds(i))if(!used.has(p))await DB.del('photos',p)}
/* Incomplete records (from an old version, a crash or a bad file) are filled in so the app can open them */
/* A record with missing parts (an old backup, a damaged file) is filled in when it is read, so no screen trips over it. It is saved that way the next
   time it changes. Until 2027-01-02 every inspection was read and checked at each start, which kept the screen white. */
function mendInsp(i){if(!i)return i;if(!i.info||typeof i.info!=='object')i.info={};if(!Array.isArray(i.sections))i.sections=[];for(const s of i.sections)if(s&&!Array.isArray(s.items))s.items=[];
  /* library can be a getter that parses the whole template copy: look only whether it is there */
  const d=Object.getOwnPropertyDescriptor(i,'library');if(!d||(!d.get&&!Array.isArray(d.value)))i.library=[];if(!i.updatedAt)i.updatedAt=i.createdAt||1;return i}
const mendTpl=t=>{if(t&&!Array.isArray(t.sections))t.sections=[];return t};
/* Same house? Lower case, no punctuation, common street words shortened */
const ADDR_AB={street:'st',road:'rd',avenue:'ave',drive:'dr',lane:'ln',court:'ct',circle:'cir',boulevard:'blvd',place:'pl',terrace:'ter',highway:'hwy',parkway:'pkwy',north:'n',south:'s',east:'e',west:'w',trail:'trl'};
const normAddr=a=>String(Array.isArray(a)?a.join(' '):a||'').toLowerCase().replace(/[.,#]/g,' ').split(/\s+/).filter(Boolean).map(w=>ADDR_AB[w]||w).join(' ');
/* A dialog with several choices: opts=[[key,label,class]]; resolves to the key, or '' when closed */
function pick(title,msg,opts){return new Promise(res=>{const o=document.createElement('div');o.className='overlay';
  o.innerHTML=`<div class="dialog" role="dialog" aria-modal="true"><b>${esc(title)}</b><div style="white-space:pre-line">${esc(msg)}</div>${opts.map(([k,l,c])=>`<button class="btn ${c||''}" data-x="${esc(k)}">${esc(l)}</button>`).join('')}</div>`;
  o.addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(b||e.target===o){o.remove();res(b?b.dataset.x:'')}});document.body.appendChild(o)})}

/* ---------- Google Drive sync ----------
   Each record is a file in the app's hidden folder in the user's own Drive (appDataFolder):
   settings/<id>, templates/<id>, photos/<id>, inspections/<id>, plus deleted.json (tombstones).
   The newer copy (by its _u stamp) wins. Only the user's own Google account ever sees the data. */
const GCID_DEFAULT='779867685694-fspkgdahd3a5kefe9j4v1u1um3lobk8b.apps.googleusercontent.com'; /* Google Cloud project "Field Inspector"; works only at fieldinspector-daa5b.web.app */
/* Drive file index: one full listing every 6 hours, otherwise only files changed in the last few minutes.
   Kept on this device in settings/_gidx (inspections) and settings/_oidx (office). */
/* Stress-test fix 4: one list of the Google Drive files, shared by inspection sync and office sync when the company account runs both
   ('_aidx'), kept in memory and saved a few seconds after a change (not rewritten after every file). A sync that runs right after
   the other reuses the list (20 s). The whole list is read again once a day (changes in between come from "modified since"). */
const IDX={c:new Map(),tm:new Map(),
  k(key){return OG.on()?'_aidx':key},
  async get(key){key=this.k(key);if(!this.c.has(key)){const st=(await DB.get('settings',key))||{id:key,t:0,full:0,map:{}};if(!this.c.has(key))this.c.set(key,st)}return this.c.get(key)},
  save(key,now){key=this.k(key);clearTimeout(this.tm.get(key));const f=()=>{const st=this.c.get(key);if(st)return DB.put('settings',{...st,busy:undefined},true).catch(e=>console.warn('drive list',e))};if(now)return f();this.tm.set(key,setTimeout(f,3000))}};
/* Schedule first (Jacob 2026-12-17): quick=true never reads the whole list (that can be hundreds of requests); it asks only for what
   changed lately, and on weak signal falls back to the list it already has. A device that never had a full list returns null. */
async function driveIdx(api,key,keep,quick){const st=await IDX.get(key);if(st.busy)try{await st.busy}catch(e){}
  const t0=Date.now(),out=()=>Object.entries(st.map).filter(([,v])=>keep(v.n)).map(([id,v])=>({id,name:v.n,appProperties:v.p,h:v.h||''}));
  if(quick&&!st.full)return null;
  if(Math.abs(t0-st.t)<20000&&!st.stale&&st.full)return out();
  let done;st.busy=new Promise(r=>done=r);
  try{const full=!quick&&(!st.full||Math.abs(t0-st.full)>24*3600e3||st.stale),map=full?{}:st.map;
    /* "what changed since" goes by Google's own clock (the newest file seen, st.m), not this device's, which can be wrong */
    const q=full?'':'&q='+encodeURIComponent(`modifiedTime > '${new Date(st.m?st.m-5*60e3:st.t-10*60e3).toISOString()}'`);let pt='',m=full?0:st.m||0;
    do{const j=await (await api('drive/v3/files?spaces=appDataFolder&pageSize=1000&fields=nextPageToken,files(id,name,appProperties,sha256Checksum,modifiedTime)'+q+(pt?'&pageToken='+encodeURIComponent(pt):''))).json();
      for(const f of j.files||[]){map[f.id]={n:f.name,p:f.appProperties||{},h:f.sha256Checksum||''};m=Math.max(m,Date.parse(f.modifiedTime)||0)}pt=j.nextPageToken}while(pt);
    st.map=map;st.t=t0;st.m=m;if(full)st.full=t0;if(!quick)st.stale=false;await IDX.save(key,true)}
  catch(e){if(!quick||e.auth||e.guard)throw e;console.warn('quick list: using the saved list',e)}
  finally{st.busy=null;done()}
  return out()}
async function idxEdit(key,fn){const st=await IDX.get(key);fn(st);IDX.save(key)}
const idxDrop=(key,fid)=>idxEdit(key,st=>{delete st.map[fid]});
const idxStale=key=>idxEdit(key,st=>{st.stale=true});
/* Inspections that were edited on two devices before syncing: both versions are kept */
const inspPhotoIds=i=>{const a=new Set();if(!i)return a;if(i.cover)a.add(i.cover);if(i.agreement&&i.agreement.sig)a.add(i.agreement.sig);
  for(const s of i.sections||[]){for(const f of ['hphoto','hpL','hpR'])if(typeof s[f]==='string')a.add(s[f]);for(const p of s.photos||[])a.add(p);for(const it of s.items||[])for(const p of it.photos||[])a.add(p)}
  for(const p of docPids(i))a.add(p);if(i.radon){if(i.radon.pdf)a.add(i.radon.pdf);if(i.radon.chart)a.add(i.radon.chart)}return a};
const docPids=i=>(i.docs||[]).flatMap(d=>(d.files||[]).flatMap(f=>[f.pid,...(f.pages||[])])).filter(Boolean);
const SYNC_MENU=true; /* inspection sync; with the company Google account connected it uses that sign-in */
/* Whose inspection is it? Each device has an id; "This is me" in Office settings adds the inspector id, so the same person on phone and PC match.
   Phones download only their own inspections; other inspectors' stay in Google Drive and download when tapped (unless "all" is on, e.g. the office PC). */
const OWN={
  dev(){let d=localGet('devid');if(!d){d='dev-'+uid();localSet('devid',d)}return d},
  keys(){return [this.dev(),localGet('myinsp')].filter(Boolean)},
  me(){return localGet('myinsp')||this.dev()},
  name(){return (meName()||'').trim().toLowerCase()},
  all:()=>localGet('allinsp')==='1',
  /* own = owner id, nm = inspector name on the inspection. Unknown owner and no name = treat as mine (older inspections) */
  mine(own,nm,id,t){if(own&&this.keys().includes(own))return true;if(SHR.mineJobs.has(id)||(t&&t.split(',').includes(localGet('myinsp'))))return true;const n=this.name();if(nm&&n&&multiList(nm).some(x=>x.toLowerCase()===n))return true;return !own&&!(nm&&n)},
  /* Inspections downloaded on purpose (tapped in "In Google Drive"): id -> time, so they stay on the device for a while */
  async pinMap(){return ((await DB.get('settings','_pinned'))||{}).map||{}},
  async pinned(){return Object.keys(await this.pinMap())},
  async pin(id,on){const p=await this.pinMap();if(on)p[id]=Date.now();else delete p[id];await DB.put('settings',{id:'_pinned',map:p},true)},
  meta(i){const c=v=>String(v||'').slice(0,80);return {a:c(i.info&&i.info.address),cy:c(i.info&&i.info.city),c:c(i.info&&i.info.client),d:c(i.info&&i.info.date),i:c(i.info&&i.info.inspector),n:String(inspPhotoIds(i).size),...(i.team?{t:SHR.tm(i)}:{}),...(((i.pdfs||[])[0]||i.finalPdf||{}).fid?{pf:String(((i.pdfs||[])[0]||i.finalPdf).fid)}:{})}}
};
/* Wi-Fi vs mobile data: per device, per kind of sync ('insp' = inspections and photos, 'office' = schedule, jobs, clients).
   fi_net_insp / fi_net_office: 'any' (default) or 'wifi'. Android Chrome reports the connection type; where the browser can't tell, sync goes ahead.
   Tapping sync by hand overrides it for a minute. */
const NET={
  type(){const c=navigator.connection;return c&&c.type||''},
  cell(){return ['cellular','wimax'].includes(this.type())},
  known(){const t=this.type();return !!t&&t!=='unknown'},
  mode(k){const v=localGet('net_'+k);return k==='photo'?(v==='any'?'any':'wifi'):(v==='wifi'?'wifi':'any')},
  /* Photos wait for Wi-Fi on mobile data (default on, Jacob 2026-12-11); text still syncs */
  photoWait(){return !this.ok('photo')},
  ok(k){return this.mode(k)!=='wifi'||!this.cell()||Date.now()-(this.force||0)<60e3},
  forceNow(){this.force=Date.now()}
};
addEventListener('online',()=>{try{slRefresh()}catch(e){}});addEventListener('offline',()=>{try{slRefresh()}catch(e){}});
try{navigator.connection&&navigator.connection.addEventListener('change',()=>{if(typeof Sync!=='undefined'){Sync.soon(3000);OS.soon(3000)}bkStatusSoon()})}catch(e){}
let bkStT=null;const bkStatusSoon=()=>{clearTimeout(bkStT);bkStT=setTimeout(()=>{try{bkStatusRefresh()}catch(e){}},300)};
/* Safeguard against runaway sync (Jacob 2026-12-16). Normal use is a few hundred Google requests an hour per device.
   - Each device counts its Google requests per hour. Past CAP, sync pauses for the rest of the hour and the light turns red.
     Tapping the light resumes (a first big upload of old inspections can legitimately need more).
   - After a failed sync, automatic retries wait longer each time: 1, 2, 4, 8, 16, then every 30 minutes. A tap always tries at once. */
const SGUARD={CAP:3000,fails:{},next:{},
  hr:()=>Math.floor(Date.now()/3600e3),
  st(){try{const x=JSON.parse(localGet('greq')||'null');if(x&&x.h===this.hr())return x}catch(e){}return {h:this.hr(),n:0,cap:this.CAP,p:0}},
  paused(){return !!this.st().p},
  /* Stress-test fix 2: sending or fetching a file for the first time this hour doesn't count, so setting up a new device with
     thousands of photos isn't paused. A runaway loop sends the same files again and again, and those still count. */
  seen:{h:0,s:new Set()},
  hit(k){const x=this.st();if(x.p)throw Object.assign(new Error('Sync paused: unusually many Google requests this hour. Tap the sync light to resume.'),{guard:1});
    if(k){if(this.seen.h!==x.h)this.seen={h:x.h,s:new Set()};if(!this.seen.s.has(k)){this.seen.s.add(k);return}}
    x.n++;if(x.n>x.cap){x.p=1;localSet('greq',JSON.stringify(x));console.warn('sync safeguard: paused after',x.n-1,'requests this hour');
      try{Sync.show();OS.show();toast('Sync paused: unusually many Google requests this hour. Tap the red light to resume.')}catch(e){}throw Object.assign(new Error('Sync paused: unusually many Google requests this hour. Tap the sync light to resume.'),{guard:1})}
    localSet('greq',JSON.stringify(x))},
  resume(){const x=this.st();if(x.p){x.p=0;x.cap=x.n+this.CAP;localSet('greq',JSON.stringify(x))}this.fails={};this.next={}},
  ok(k){return Date.now()-(NET.force||0)<60e3||Date.now()>=(this.next[k]||0)},
  fail(k){const n=this.fails[k]=(this.fails[k]||0)+1;this.next[k]=Date.now()+Math.min(30,2**(n-1))*60e3},
  good(k){this.fails[k]=0;this.next[k]=0},
  msg:'Sync paused · unusually many Google requests · tap to resume'};
/* Tech fix 2: every request to Google or a script gives up after 45 s (plus 1 s per 20 KB sent), so weak signal can't leave sync stuck. Sync then retries on its own. */
function fetchT(url,o={},ms){const b=o.body,sz=b&&(b.size||b.length)||0;ms=ms||45000+Math.round(sz/20)
  ;const ac=new AbortController(),t=setTimeout(()=>ac.abort(),ms);if(o.signal)o.signal.addEventListener('abort',()=>ac.abort());
  return fetch(url,{...o,signal:ac.signal}).catch(e=>{if(ac.signal.aborted&&!(o.signal&&o.signal.aborted))throw Object.assign(new Error('No answer from the internet after '+Math.round(ms/1000)+' seconds (weak signal). It will try again.'),{timeout:1});throw e}).finally(()=>clearTimeout(t))}
/* Stress-test fix 5: out of storage space, in plain words */
const isFull=e=>!!e&&(e.name==='QuotaExceededError'||/quota/i.test(e.message||''));
const FULLMSG='This device is out of storage space, so sync stopped. Older inspections that are safe in Google Drive are being removed from this device to make room. Also free up space on the device (old photos, videos or apps).';
const gFetch=(url,o={})=>{SGUARD.hit(o.gk);const {gk,...r}=o;return fetchT(url,r)};
/* Reading an inspection, changing it and writing it back is one step at a time. Without this, a save that had just read the old copy could
   write over a copy sync stored a moment later, and the other device's change was gone on both (found 2026-12-27; tests/combine.mjs).
   Never call saveInsp, push or conflict from inside fn: they wait for the same turn. */
const INSP1={last:Promise.resolve(),run(fn){const p=this.last.then(fn);this.last=p.catch(()=>{});return p}};
const Sync={state:'off',msg:'',timer:null,running:false,again:false,done:0,total:0,pending:null,
  cid(){return localGet('gcid')||GCID_DEFAULT},
  on(){return (localGet('gsync')==='1'||(OG.on()&&localGet('isync')!=='0'))&&!!this.cid()},
  token(){if(OG.on())return OG.token();try{const t=JSON.parse(localGet('gtok')||'null');return t&&t.exp>Date.now()+60000?t.t:null}catch(e){return null}},
  last(){return +localGet('glast')||0},
  soon(ms){if(EMBEDDED||!this.on())return;
    /* a shared inspection on screen: send 6 s after the last change, and at least every 20 s while typing goes on */
    if(ms===undefined){ms=15000;if(SHR.live()){this.s1=this.s1||Date.now();ms=Math.max(0,Math.min(6000,this.s1+20000-Date.now()))}}clearTimeout(this.timer);this.timer=setTimeout(()=>this.run(),ms)},
  async tomb(s,id){const t=(await DB.get('settings','_tomb'))||{id:'_tomb',map:{}};t.map[s+'/'+id]=await DB.delU(s,id);await DB.put('settings',t,true)},
  label(){const w=this.waiting?` · ${this.waiting} waiting to send`:'';if(!this.on())return navigator.onLine?'All data saved on this device':'Offline · all data saved on this device';
    if(this.state!=='busy'&&w&&(!navigator.onLine||this.state!=='idle'))return (!navigator.onLine?'Offline':'Not synced')+w;
    if(SGUARD.paused())return SGUARD.msg;
    if(this.state==='busy')return this.total?`Syncing ${this.done} of ${this.total}…`:'Checking Google Drive…';
    if(this.state==='wifi'&&!NET.ok('insp'))return 'Waiting for Wi-Fi'+w;
    if(!navigator.onLine)return 'Offline · will sync when signal returns';
    if(this.state==='auth'||!this.token())return OG.on()?OG.label():'Sync paused · tap ⟳ to reconnect Google';
    if(this.state==='error')return 'Sync failed · tap ⟳ to retry';
    const l=this.last(),ph=this.phHeld&&NET.photoWait()?` · ${this.phHeld} photo${this.phHeld===1?'':'s'} wait for Wi-Fi`:'';if(ph&&l&&this.state==='idle')return 'Synced '+new Date(l).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})+ph;return l?'Synced '+new Date(l).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):'Not synced yet · tap ⟳'},
  show(st,msg){if(st)this.state=st;if(msg!==undefined)this.msg=msg;
    for(const el of document.querySelectorAll('[data-syncst]'))el.textContent=this.label();
    for(const el of document.querySelectorAll('[data-syncerr]'))el.textContent=this.state==='error'?this.msg:'';
    slRefresh();bkStatusSoon()},
  loadGIS(){if(window.google&&google.accounts&&google.accounts.oauth2)return Promise.resolve();
    return this._gis||(this._gis=new Promise((res,rej)=>{const sc=document.createElement('script');sc.src='https://accounts.google.com/gsi/client';sc.async=true;
      sc.onload=()=>res();sc.onerror=()=>{this._gis=null;rej(new Error('Could not reach Google. Check your signal and try again.'))};document.head.appendChild(sc)}))},
  /* Call from a tap: Google shows its sign-in window */
  async connect(){if(OG.on()){await OG.connect();this.show('idle','');return}if(!this.cid())throw new Error('Paste your Google Client ID first.');
    await this.loadGIS();
    const r=await new Promise((res,rej)=>{const tc=google.accounts.oauth2.initTokenClient({client_id:this.cid(),scope:'https://www.googleapis.com/auth/drive.appdata',
      callback:x=>x&&x.access_token?res(x):rej(new Error((x&&(x.error_description||x.error))||'Google sign-in failed')),
      error_callback:e=>rej(new Error(e&&e.type==='popup_closed'?'The Google window was closed before finishing.':'Google sign-in did not open. Allow pop-ups for this site and try again.'))});
      tc.requestAccessToken({prompt:localGet('gsync')==='1'?'select_account':'select_account consent'})});
    localSet('gtok',JSON.stringify({t:r.access_token,exp:Date.now()+(+r.expires_in||3600)*1000}));localSet('gsync','1');this.show('idle','')},
  off(){try{const t=this.token();if(t&&!OG.on()&&window.google&&google.accounts)google.accounts.oauth2.revoke(t,()=>{})}catch(e){}
    clearTimeout(this.timer);localSet('gtok','');localSet('gsync','');if(OG.on())localSet('isync','0');this.show('off','')},
  async api(path,o={}){const t=this.token();if(!t)throw Object.assign(new Error('Google sign-in expired'),{auth:1});
    const r=await gFetch('https://www.googleapis.com/'+path,{...o,headers:{Authorization:'Bearer '+t,...(o.headers||{})}});
    if(r.status===401){localSet('gtok','');throw Object.assign(new Error('Google sign-in expired'),{auth:1})}
    if(r.status===404&&o.method==='DELETE')return r;
    if(!r.ok){let m='',why='';try{const er=(await r.json()).error||{};m=er.message||'';why=((er.errors||[])[0]||{}).reason||''}catch(e){}throw new Error(gPlain(r.status,m,why))}
    return r},
  list(){return driveIdx(p=>this.api(p),'_gidx',n=>!n.startsWith('o/')&&!n.startsWith('dev/'))},
  async up(name,blob,props,fid,again){const B='fi'+uid();const meta=fid?{appProperties:props}:{name,parents:['appDataFolder'],appProperties:props};
    const body=new Blob([`--${B}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${B}\r\nContent-Type: ${blob.type||'application/octet-stream'}\r\n\r\n`,blob,`\r\n--${B}--`]);
    const r=await this.api('upload/drive/v3/files'+(fid?'/'+fid:'')+'?uploadType=multipart&fields=id,sha256Checksum',{method:fid?'PATCH':'POST',headers:{'Content-Type':'multipart/related; boundary='+B},body,gk:'up:'+name});
    const j=await r.json(),nid=j.id;
    /* Sync fix 3: Drive's fingerprint of what arrived must match what was sent; else send again once */
    if(j.sha256Checksum){const ok=j.sha256Checksum===await sha256hex(blob);FPR.add(ok,name);if(!ok){if(!again)return this.up(name,blob,props,nid,true);throw new Error('Google Drive received a damaged copy of '+name+'. It will try again.')}}
    await idxEdit('_gidx',st=>{st.map[nid]={n:name,p:props,h:j.sha256Checksum||''}});return nid},
  async down(fid,h){const get=async()=>(await this.api('drive/v3/files/'+fid+'?alt=media',{gk:'down:'+fid})).blob();let b=await get();
    if(h){let ok=await sha256hex(b)===h;if(!ok){const m=await (await this.api('drive/v3/files/'+fid+'?fields=sha256Checksum')).json();h=m.sha256Checksum||'';if(h){b=await get();ok=await sha256hex(b)===h}else ok=true}
      FPR.add(ok,fid);if(!ok)throw new Error('A file from Google Drive arrived damaged. It will try again.')}
    return b},
  async rm(fid){await this.api('drive/v3/files/'+fid,{method:'DELETE'});await idxDrop('_gidx',fid)},
  async pool(jobs,n=4){let i=0;const w=async()=>{while(i<jobs.length){const j=jobs[i++];try{await j()}catch(e){if(!e.bad)throw e;if(await BADF.add(e.key,e.why))this.badNew=(this.badNew||0)+1}this.done++;this.show()}};
    await Promise.all(Array.from({length:Math.min(n,jobs.length)},w))},
  stamp:r=>r._u||r.updatedAt||1,
  async push(s,id,fid){const r=s==='inspections'?await INSP1.run(async()=>{const r=await DB.get(s,id);if(r&&!r.owner&&r._base===undefined){r.owner=OWN.me();await DB.put(s,r,true)}return r}):await DB.get(s,id);if(!r)return;const u=String(this.stamp(r));
    if(s==='inspections'){const ib=(await DB.get('settings','_ib-'+id))||{};
      /* Look again right before sending: another device may have sent its copy since the list was read (Jacob 2026-12-26) */
      if(!fid&&r.cab){const f=((await (await this.api('drive/v3/files?spaces=appDataFolder&fields=files(id,name,appProperties)&q='+encodeURIComponent(`name='inspections/${id}'`))).json()).files||[]).find(x=>x.name==='inspections/'+id);if(f)fid=f.id}
      if(fid){const f=await (await this.api('drive/v3/files/'+fid+'?fields=appProperties,sha256Checksum')).json(),fu=+(f.appProperties||{}).u||0;
        if(fu&&fu===+u){await this.setBase(s,id,+u);return}
        if(fu&&(r._base!==undefined||r.cab)&&fu!==r._base&&!(ib.anc||[]).includes(fu)){await this.conflict(id,{fid,u:fu,h:f.sha256Checksum||''});return}
        /* a copy that never came from Google (a restored backup) replaces what is there, as before */
        if(fu&&!ib.u&&r._base===undefined)Object.assign(ib,{u:fu,anc:[0]})}
      const anc=SHR.anc(ib,r._base);
      await this.up(s+'/'+id,await PACK.blob({...r,_u:+u,_base:undefined,_anc:anc,_ancU:+u}),{u,own:r.owner||'',...OWN.meta(r)},fid);
      await this.snap(id,r,+u,anc,true);await this.setBase(s,id,+u);return}
    /* Another device sent its copy of this template since this one last looked: combine them (TPM), never write over it */
    if(s==='templates'&&fid&&DB.db){const f=await (await this.api('drive/v3/files/'+fid+'?fields=appProperties,sha256Checksum')).json(),fu=+(f.appProperties||{}).u||0;
      if(fu&&fu!==+u&&fu!==TPM.agreed(await DB.get('settings','_tb-'+id),r))return this.pull(s,id,{fid,u:fu,p:f.appProperties,h:f.sha256Checksum||''})}
    if(s==='photos')await this.up(s+'/'+id,r.blob,{u,insp:r.inspectionId||'',ref:r.ref?'1':''},fid);
    else await this.up(s+'/'+id,new Blob([JSON.stringify({...r,_u:+u,_base:undefined})],{type:'application/json'}),{u},fid);
    if(s==='templates')await TPM.setBase(id,+u,r);
    await this.setBase(s,id,+u)},
  /* _base = the stamp this device last sent or received, so "changed here since the last sync" is _u !== _base */
  async setBase(s,id,u){if(s==='inspections')return INSP1.run(()=>this.setBase0(s,id,u));return this.setBase0(s,id,u)},
  async setBase0(s,id,u){if(s==='templates'&&DB.db){const r=await OM.tx(s,id,cur=>cur&&cur._base!==u?{...cur,_base:u}:cur);
      if(r&&this.stamp(r)===u&&((await DB.get('settings','_tb-'+id))||{}).u!==u)await TPM.setBase(id,u,r);return}
    const r=await DB.get(s,id);if(r&&r._base!==u){r._base=u;await DB.put(s,r,true)}if(r&&s==='inspections'&&!(await DB.get('settings','_ib-'+id)))await this.snap(id,r,u)},
  /* The copy both devices agree on, kept so a later clash can be merged piece by piece */
  /* u = its stamp, anc = the stamps it was built on, own = this device sent it. prev = the copies before that, for when another device
     overwrote what was sent (SHR.driveBase); the newest one always, the others for an hour. */
  async snap(id,rec,u,anc,own){const o=own&&await DB.get('settings','_ib-'+id),now=Date.now();
    const prev=o&&o.d&&o.u!==undefined&&o.u!==u?[{u:o.u,d:o.d,t:now},...(o.prev||[]).filter(p=>now-p.t<3600e3)].slice(0,4):[];
    await DB.put('settings',{id:'_ib-'+id,d:SHR.strip(rec),u,anc:anc||[0],...(own?{own:1,prev}:{})},true)},
  /* The open inspection is about to be replaced by a synced copy: remember the copy it came from, so whatever is typed before the
     screen switches over is combined with the new copy instead of lost (Jacob 2026-12-21; used by saveInsp) */
  openBase:null,keepOpen(id,cur){const i=S.insp;if(!i||i.id!==id||!cur)return;const o=this.openBase;if(o&&o.id===id&&i._u!==cur._u)return;this.openBase={id,rec:cur}},
  async conflict(id,rf){const rec=JSON.parse(await PACK.text(await this.down(rf.fid,rf.h)));
    if(S.insp&&S.insp.id===id)await saveInsp();
    await INSP1.run(async()=>{
    const cur=await DB.get('inspections',id);this.keepOpen(id,cur);const snap=await DB.get('settings','_ib-'+id);
    const anc=rec._ancU===rec._u&&rec._anc||[0],drv=SHR.driveBase(snap,rec,rf.u);delete rec._anc;delete rec._ancU;
    const c=cur&&await SHR.combine(id,cur,{...rec,_u:rf.u},drv,this.stamp(cur)>rf.u);
    if(c){const {res,flags}=c;
      res.id=id;SHR.flag(res,flags,rec._by);res._base=rf.u;res.updatedAt=Date.now();
      await DB.put('inspections',res);await this.snap(id,rec,rf.u,anc);this.merged=(this.merged||0)+1;this.flagged=(this.flagged||0)+flags.length;
      if(S.insp&&S.insp.id===id)this.pending=res;this.changed.add('inspections');return}
    const cid=id+'-v'+rf.u;
    if(!(await DB.get('inspections',cid))){await DB.put('inspections',{...rec,id:cid,conflictOf:id,conflictAt:rf.u,_base:undefined,updatedAt:Date.now()},false,true);this.conflicts=(this.conflicts||0)+1}
    this.changed.add('inspections');if(cur){cur._base=rf.u;await DB.put('inspections',cur,true);await this.snap(id,rec,rf.u,anc)}});
    await this.push('inspections',id,rf.fid)},
  async pull(s,id,rf){const b=await this.down(rf.fid,rf.h);
    if(s==='templates'&&DB.db){let t='',rec;try{t=await PACK.text(b);rec=JSON.parse(t)}catch(e){throw badFile(s+'/'+id,t?'damaged or cut off':'empty file')}
      if(!recOK(s,rec,id))throw badFile(s+'/'+id,'not a complete template record');
      const send=await TPM.pull(id,rec,rf.u);BADF.clear(s+'/'+id);if(send)await this.push(s,id,rf.fid);return}if(s!=='inspections')return this.pull0(s,id,rf,b);
    if(await INSP1.run(()=>this.pull0(s,id,rf,b))==='conflict')await this.conflict(id,rf)},
  async pull0(s,id,rf,b){let anc=[];const cur=await DB.get(s,id);
    if(s==='inspections'&&cur&&cur._base!==undefined&&this.stamp(cur)!==cur._base&&this.stamp(cur)!==rf.u)return 'conflict';
    if(cur&&this.stamp(cur)>=rf.u)return;
    let rec;if(s==='photos'){if(!b||!b.size)throw badFile(s+'/'+id,'empty photo file');rec={id,blob:b.type&&(b.type.startsWith('image/')||b.type==='application/pdf')?b:new Blob([b],{type:'image/jpeg'}),_u:rf.u};if(rf.p.insp)rec.inspectionId=rf.p.insp;if(rf.p.ref)rec.ref=true;
      const old=urlCache.get(id);if(old){URL.revokeObjectURL(old);urlCache.delete(id)}}
    else{let t='';try{t=await PACK.text(b);rec=JSON.parse(t)}catch(e){throw badFile(s+'/'+id,t?'damaged or cut off':'empty file')}
      if(!recOK(s,rec,id))throw badFile(s+'/'+id,'not a complete '+s.replace(/s$/,'')+' record');
      if(s==='inspections'){const ib=cur&&await DB.get('settings','_ib-'+id);
        /* the other device never saw what this one sent last: combine instead of taking its copy */
        if(ib&&ib.own&&SHR.driveBase(ib,rec,rf.u)!==ib)return 'conflict';
        anc=rec._ancU===rec._u&&rec._anc||[0];delete rec._anc;delete rec._ancU}
      rec._u=rf.u}
    if(s==='settings'&&id==='report'){const a=RNS.joinLog(cur,rec),b=EQ.join(cur,rec);if(a||b)RNS.logDirty=true}
    if(s==='inspections')this.keepOpen(id,cur);
    rec._base=rf.u;await DB.put(s,rec,true);BADF.clear(s+'/'+id);if(s==='inspections')await this.snap(id,rec,rf.u,anc);this.changed.add(s);if(s==='inspections'&&S.insp&&S.insp.id===id)this.pending=rec},
  async run(){if(EMBEDDED||!this.on())return;if(this.running){this.again=true;return}
    if(!navigator.onLine){await this.countWaiting();this.show();return}
    if(!NET.ok('insp')){await this.countWaiting();this.show('wifi');return}
    if(OG.on()&&STAY.ready())await OG.ensure();if(!this.token()){await this.countWaiting();this.show('auth');return}
    if(SGUARD.paused()){await this.countWaiting();this.show('error',SGUARD.msg);return}
    if(!SGUARD.ok('insp'))return;
    this.running=true;this.s1=0;this.full=false;this.done=0;this.total=0;this.changed=new Set();this.pending=null;this.conflicts=0;this.merged=0;this.flagged=0;this.badNew=0;this.tplMix=0;this.tplLost=0;this.show('busy','');
    try{await saveInsp();await OS.qwait();await this.pass();localSet('glast',String(Date.now()));SGUARD.good('insp');this.show('idle','');DEV.beat();CHECK.auto()}
    catch(e){this.full=isFull(e);if(!e.auth&&!e.guard&&!this.full)SGUARD.fail('insp');if(/ 404/.test(e.message||''))await idxStale('_gidx');this.show(e.auth?'auth':'error',this.full?FULLMSG:e.message||String(e))}
    finally{this.running=false}
    await this.countWaiting();
    if(this.merged)toast(this.flagged?`Combined work from two devices. ${this.flagged} spot${this.flagged===1?' was':'s were'} changed on both; the inspection lists them to check.`:'Combined work from two devices into one inspection.');
    else if(this.conflicts)toast(`An inspection was changed on two devices at once. Both versions are kept. Open it to pick one.`);
    else if(this.tplLost)toast('The same thing in a template was changed on two devices. The newest change was kept; the older copy is in More, Recently deleted.');
    else if(this.tplMix)toast(`Template changes from two devices were combined${this.tplMix>1?` in ${this.tplMix} templates`:''}.`);
    if(this.badNew)setTimeout(()=>toast(`${this.badNew} item${this.badNew===1?'':'s'} in Google Drive could not be read and ${this.badNew===1?'was':'were'} skipped. Everything else synced. See More, Backups.`),2800);
    /* Stress-test fix 5: a full device still removes inspections that are safe in Google Drive (older than 14 days, even if "keep" is Never), then tries again */
    try{const n=await ARCH.auto(this.full);if(this.full&&n){toast(`Freed space: removed ${n} older inspection${n===1?'':'s'} from this device (still in Google Drive)`);this.soon(3000)}}catch(e){}
    if(this.changed.size)this.apply();
    if(this.again){this.again=false;this.soon(2000)}},
  async pass(){
    const R=new Map();
    for(const f of (await this.list()).sort((a,b)=>a.id<b.id?-1:1)/* two files with one name: every device keeps the same one */){if(R.has(f.name)){await this.rm(f.id);continue}const p=f.appProperties||{};R.set(f.name,{fid:f.id,u:+p.u||0,p,h:f.h||''})}
    /* Merge deletes from every device */
    const lt=(await DB.get('settings','_tomb'))||{id:'_tomb',map:{}};let T={};const tf=R.get('deleted.json');
    if(tf){try{T=JSON.parse(await (await this.down(tf.fid)).text())||{}}catch(e){T={}}}
    let tDirty=false;for(const [k,v] of Object.entries(lt.map))if(!(T[k]>=v)){T[k]=v;tDirty=true}
    /* Start fresh: clear this device once, the first time the mark is seen */
    await FRESH.check(T);const fI=FRESH.at(T,'inspections');
    /* Settings and templates first, then photos, then inspections, so an inspection never arrives before its photos */
    const arch=await ARCH.map();
    /* jobs this person was added to: their inspections come down by themselves */
    {let ch=false;for(const id of await SHR.refresh())if(arch[id]&&arch[id].o){delete arch[id];ch=true}if(ch)await ARCH.save(arch)}
    if(!OWN.all()){const pins=new Set(await OWN.pinned());let ch=false;
      for(const [n,rf] of R){if(!n.startsWith('inspections/'))continue;const id=n.slice(12);if(arch[id]||pins.has(id)||T[n]||(fI&&rf.u<=fI)||(await DB.get('inspections',id)))continue;
        let p=rf.p,rec=null;if(!('own' in p)){try{rec=JSON.parse(await PACK.text(await this.down(rf.fid)))}catch(e){continue}}
        const own=rec?rec.owner:p.own,nm=rec?(rec.info||{}).inspector:p.i;if(OWN.mine(own,nm,id,rec?SHR.tm(rec):p.t))continue;
        const m=rec?OWN.meta(rec):p;arch[id]={address:m.a||'',city:m.cy||'',client:m.c||'',date:m.d||'',who:m.i||'',n:+m.n||0,o:1,...(m.pf?{pdf:m.pf}:{})};ch=true}
      if(ch)await ARCH.save(arch)}
    const tb=new Set(DB.db?await DB.run('settings','readonly',o=>o.getAllKeys(IDBKeyRange.bound('_tb-','_tb-\uffff'))):[]);
    const plan=[],base=new Map(),phWait=NET.photoWait();this.phHeld=0;
    for(const s of ['settings','templates','photos','inspections']){const jobs=[];
      const loc=new Map(),cabs=new Set();const pm=s==='photos'?await PHM.all():null;
      if(pm)for(const r of pm){if(String(r.p).startsWith('tmpex')||r.x)continue;loc.set(r.p,r.s);base.set(s+'/'+r.p,r.b)}
      /* inspections: the small rows (IH) carry the stamps, so sync doesn't read every full inspection */
      else if(s==='inspections'&&DB.db){for(const r of await IH.all()){if(String(r.id).startsWith('_')||r.tmp||r.example)continue;loc.set(r.id,r._u||r.updatedAt||1);base.set(s+'/'+r.id,r.b);if(r.cx)cabs.add(r.id)}}
      else for(const r of await DB.all(s)){if(String(r.id).startsWith('_')||String(r.id).startsWith('tmpex')||r.example)continue;if(s==='settings'&&!['report','fieldopts','palette'].includes(r.id))continue;loc.set(r.id,this.stamp(r));base.set(s+'/'+r.id,r._base)}
      const ids=new Set(loc.keys());for(const n of R.keys())if(n.startsWith(s+'/'))ids.add(n.slice(s.length+1));
      for(const id of ids){const key=s+'/'+id,lu=loc.get(id),rf=R.get(key),ru=rf?rf.u:undefined,dt=Math.max(T[key]||0,FRESH.sAt(T,s,rf));
        if(dt&&dt>=Math.max(lu||0,ru||0)){if(s==='inspections'&&arch[id]){const am=await ARCH.map();delete am[id];await ARCH.save(am);delete arch[id];this.changed.add(s)}if(lu!==undefined){await DB.del(s,id,true,true);if(s==='inspections')await DB.del('settings','_ib-'+id,true);if(s==='templates')await DB.del('settings','_tb-'+id,true);this.changed.add(s);if(S.insp&&S.insp.id===id&&s==='inspections')this.gone=true}if(rf)jobs.push(()=>this.rm(rf.fid));continue}
        if(lu===undefined&&((s==='inspections'&&arch[id])||(s==='photos'&&rf&&arch[rf.p.insp])))continue;
        if(s==='photos'&&phWait&&lu!==ru){this.phHeld++;continue}
        const bs=base.get(key);
        if(lu!==undefined&&lu===ru){if(bs!==lu||(s==='templates'&&DB.db&&!tb.has('_tb-'+id)))jobs.push(()=>this.setBase(s,id,lu));continue}
        if(s==='inspections'&&lu!==undefined&&ru!==undefined&&(bs!==undefined?lu!==bs&&ru!==bs:cabs.has(id))){jobs.push(()=>this.conflict(id,rf));continue}
        if(lu!==undefined&&(ru===undefined||lu>ru))jobs.push(()=>this.push(s,id,rf&&rf.fid));
        else if(ru!==undefined&&(lu===undefined||ru>lu))jobs.push(()=>this.pull(s,id,rf))}
      plan.push(jobs);this.total+=jobs.length}
    this.show();
    for(const jobs of plan)await this.pool(jobs);
    if(tDirty||(!tf&&Object.keys(T).length))await this.up('deleted.json',new Blob([JSON.stringify(T)],{type:'application/json'}),{u:String(Date.now())},tf&&tf.fid);
    await DB.put('settings',{id:'_tomb',map:T},true)},
  /* Records changed on this device and not sent yet (fix 4: shown on screen so nobody closes the app too early) */
  waiting:0,
  async countWaiting(){if(!this.on()){this.waiting=0;return 0}let n=0,ph=0;
    for(const s of ['inspections','photos','templates']){const pm=s==='photos'?await PHM.all():null;
      if(pm){for(const r of pm)if(!String(r.p).startsWith('tmpex')&&!r.x&&r.s!==r.b){n++;ph++}continue}
      if(s==='inspections'&&DB.db){for(const r of await IH.all())if(!r.tmp&&!r.example&&(r._u||r.updatedAt||1)!==r.b)n++;continue}
      for(const r of await DB.all(s)){if(String(r.id).startsWith('_')||String(r.id).startsWith('tmpex')||r.example)continue;if(this.stamp(r)!==r._base){n++;if(s==='photos')ph++}}}
    this.waiting=n;this.waitingPh=ph;this.show();return n},
  countSoon(){clearTimeout(this._ct);this._ct=setTimeout(()=>this.countWaiting(),1500)},
  /* Show what arrived from the other device without interrupting typing */
  async apply(){
    if(this.changed.has('settings')){try{const st=await DB.get('settings','fieldopts');if(st&&st.map)FOPTS=st.map}catch(e){}try{const rs=await DB.get('settings','report');if(rs)Object.assign(REP,rs);if(RNS.logDirty){RNS.logDirty=false;saveRepSoon()}}catch(e){}try{const pl=await DB.get('settings','palette');if(pl)palLoad(pl)}catch(e){}}
    if(this.gone){this.gone=false;S.insp=null;S.stack=[];S.view='home';render();toast('This inspection was deleted on your other device');return}
    /* a box is open on top of the inspection: switch to the synced copy once it is closed */
    if(this.pending&&S.insp&&S.insp.id===this.pending.id&&document.querySelector('.overlay')){clearTimeout(this._ap);this._ap=setTimeout(()=>this.apply(),1500);return}
    if(this.pending){const p=this.pending;this.pending=null;if(S.insp&&S.insp.id===p.id){await saveInsp();if(S.insp&&S.insp.id===p.id&&this.openBase){this.openBase=null;S.insp=p}}}
    const busy=document.querySelector('.overlay')||(document.activeElement&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName));
    if(!busy&&!EDIT_VIEWS.includes(S.view))render()}
};

/* MERGE START */
/* Three-way merge of an inspection. base = the copy both devices last agreed on (kept on each device as settings/_ib-<id>),
   mine = this device's copy, theirs = the other device's copy. A piece changed on only one side is taken from that side.
   Lists with ids (rooms, items, picked comments) are merged entry by entry; photo and material lists are merged as sets.
   When both sides changed the same value differently, the later save wins and the spot is listed in mergeFlags. */
const MERGE_SKIP=new Set(['_u','_by','_anc','_ancU','cab','_base','updatedAt','conflictOf','conflictAt']);
const MERGE_QUIET=new Set(['comments','library','mats','links','refs','uses','design','base']);
const MERGE_LBL={rating:'rating',notes:'notes',picked:'comments',text:'comment wording',mat:'material',photos:'photos',name:'name',hphoto:'header photo',cover:'cover photo',color:'comment color',hl:'comment highlight',b:'bold',u:'underline',agreement:'agreement',templateName:'template'};
const stab=v=>v===undefined?'~':JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.keys(x).sort().reduce((o,kk)=>(o[kk]=x[kk],o),{}):x);
const meq=(a,b)=>stab(a)===stab(b);
const isObj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const idList=a=>Array.isArray(a)&&a.length>0&&a.every(x=>isObj(x)&&x.id!=null);
const listish=a=>a==null||(Array.isArray(a)&&(a.length===0||idList(a)));
const primList=a=>Array.isArray(a)&&a.every(x=>x==null||typeof x!=='object');
function merge3(base,mine,theirs,mineLater){const flags=[];
  const label=(ctx,key)=>{const f=MERGE_LBL[key]||key;if(ctx.sec&&ctx.item)return `${ctx.sec.name} › ${ctx.item.name}: ${f}`;if(ctx.sec)return `${ctx.sec.name}: ${f}`;
    if(ctx.info)return `Property & client: ${(typeof FMAP!=='undefined'&&FMAP[key]&&FMAP[key].l)||(/^c_/.test(key)?'your own setting':key)}`;return key==='notes'?'General notes':f};
  const flag=(ctx,key)=>{if(!MERGE_QUIET.has(key)&&!ctx.quiet)flags.push({id:'mf-'+Math.random().toString(36).slice(2,10),s:ctx.sec?ctx.sec.id:'',i:ctx.item?ctx.item.id:'',label:label(ctx,key)})};
  function val(b,m,t,ctx,key){
    if(meq(m,t))return m;if(meq(b,m))return t;if(meq(b,t))return m;
    /* nothing known from before: a filled-in value beats a blank one */
    if(b===undefined){const e=v=>v==null||v===''||(Array.isArray(v)&&!v.length);if(e(m))return t;if(e(t))return m}
    if(isObj(m)&&isObj(t))return obj(isObj(b)?b:{},m,t,ctx);
    if(listish(m)&&listish(t)&&(idList(m)||idList(t)))return list(Array.isArray(b)?b:[],m||[],t||[],ctx,key);
    if(primList(m)&&primList(t))return set(Array.isArray(b)?b:[],m,t);
    flag(ctx,key);return mineLater?m:t}
  function obj(b,m,t,ctx){const out={};
    for(const k of new Set([...Object.keys(m),...Object.keys(t)])){
      if(ctx.top&&MERGE_SKIP.has(k)){if(m[k]!==undefined)out[k]=m[k];continue}
      const c=ctx.top?(k==='info'?{info:true}:k==='library'?{quiet:true}:{}):ctx;
      const v=val(b[k],m[k],t[k],c,k);if(v!==undefined)out[k]=v}
    return out}
  function set(b,m,t){/* only the other side changed the order (photos, 04t): start from its order */const o=(x,y)=>meq(x.filter(v=>y.includes(v)),y.filter(v=>x.includes(v)));if(o(b,m)&&!o(b,t))[m,t]=[t,m];
    const bs=new Set(b),ms=new Set(m),ts=new Set(t);const out=m.filter(x=>!(bs.has(x)&&!ts.has(x)));for(const x of t)if(!bs.has(x)&&!ms.has(x))out.push(x);return out}
  function list(b,m,t,ctx,key){const B=new Map(b.map(x=>[x.id,x])),M=new Map(m.map(x=>[x.id,x])),T=new Map(t.map(x=>[x.id,x]));
    const sub=x=>key==='sections'?{...ctx,sec:x,item:null}:key==='items'?{...ctx,item:x}:ctx;
    const one=id=>{const bb=B.get(id),mm=M.get(id),tt=T.get(id);
      if(mm&&tt)return val(bb,mm,tt,sub(mm),key);
      if(mm)return bb&&meq(bb,mm)?null:mm;   /* the other side deleted it: gone, unless this side changed it */
      if(tt)return bb&&meq(bb,tt)?null:tt;
      return null};
    const out=[];for(const x of m){const v=one(x.id);if(v)out.push(v)}
    /* entries only the other side added go after their neighbor there (or before the next one, or at the end) */
    t.forEach((x,ix)=>{if(M.has(x.id))return;const v=one(x.id);if(!v)return;let at=-1;
      for(let k=ix-1;k>=0&&at<0;k--){const p=out.findIndex(y=>y.id===t[k].id);if(p>=0)at=p+1}
      for(let k=ix+1;k<t.length&&at<0;k++){const p=out.findIndex(y=>y.id===t[k].id);if(p>=0)at=p}
      out.splice(at<0?out.length:at,0,v)});
    return out}
  const res=obj(base||{},mine,theirs,{top:true});rowsMerged(res,mine,theirs);/* rows of an item deleted or duplicated in one copy: 11d */
  return {res,flags}}
/* MERGE END */
/* ---------- Office records changed in two places (Jacob 2026-12-21) ----------
   Jobs, quotes, clients, agents and expenses used to be replaced whole by the newest save, so a payment typed on the phone
   disappeared when the PC moved the job's time. Now the two changes are combined with merge3, like inspections:
   - between devices: _b is the copy both devices last agreed on, kept in the record only while this device has changes to combine.
     _h lists the versions a record was built from, so a newer copy that already contains ours is simply taken. _s = the version sent.
   - on one device: a screen or a calendar push that saves an older copy (its _u is not the stored one) is combined with what was
     stored meanwhile. old keeps the replaced versions of this session for that.
   _b and _s never leave the device. Things that belong together (a payment, date and time, who the client is) move as one. */
const OM={S:new Set(['jobs','quotes','clients','realtors','expenses','bank']),old:new Map(),
  keepOld(s,r){const k=s+'/'+r.id+'/'+r._u;this.old.delete(k);this.old.set(k,r);if(WIN.others())WIN.send({k:'old',s,r});while(this.old.size>60)this.old.delete(this.old.keys().next().value)},
  strip(r){const x={...r};delete x._b;delete x._s;return x},
  core(r){const x={...r};for(const k of ['_b','_s','_h','_u'])delete x[k];return x},
  into(v,r){for(const k of Object.keys(v))if(!(k in r))delete v[k];return Object.assign(v,r)},
  GROUPS:[['date','start'],['insp','insps'],['miles','mins','milesFor'],['status','void','cxSelf'],['agree'],['agreeDoc'],['esign'],['ev'],['evx'],['access'],['utils']],
  /* b = the copy both started from, m = this copy, t = the other copy. later: m was saved last */
  merge(b,m,t,later){b=this.core(b||{});m=this.core(m);t=this.core(t);const out=merge3(b,m,t,later).res;
    const take=(ks,x)=>{for(const k of ks){if(x[k]===undefined)delete out[k];else out[k]=x[k]}},sub=(x,ks)=>ks.map(k=>x[k]??null);
    const side=(B,M,T)=>meq(M,T)||meq(B,T)?m:meq(B,M)?t:null;
    for(const ks of this.GROUPS){let x=side(sub(b,ks),sub(m,ks),sub(t,ks));
      if(!x){x=later?m:t;if(ks[0]==='agree'||ks[0]==='agreeDoc')x=x[ks[0]]?x:x===m?t:m}take(ks,x)}
    /* a different person was picked: take that person whole, not half of each */
    for(const [k,id] of [['client','clientId'],['realtor','realtorId']]){const nm=x=>[((x[k]||{}).name||'').trim(),x[id]||''];if(!meq(nm(m),nm(b))||!meq(nm(t),nm(b)))take([k,id],side(nm(b),nm(m),nm(t))||(later?m:t));if(meq(nm(m),nm(t))&&isObj(m[k])&&isObj(t[k]))out[k]=merge3(b[k]||{},m[k],t[k],later).res}
    /* lists that hold the same id twice can't be matched entry by entry */
    for(const k of ['services','discounts','bills'])if([m,t].some(x=>Array.isArray(x[k])&&new Set(x[k].map(y=>y&&y.id)).size<x[k].length))take([k],side(b[k]??null,m[k]??null,t[k]??null)||(later?m:t));
    if(out.pay||m.pay||t.pay)out.pay=this.pay(b.pay,m.pay,t.pay,later);
    if(Array.isArray(out.bills)){const by=x=>new Map((Array.isArray(x.bills)?x.bills:[]).map(y=>[y.id,y])),B=by(b),M=by(m),T=by(t);
      out.bills=out.bills.map(x=>M.has(x.id)&&T.has(x.id)?{...x,pay:this.pay((B.get(x.id)||{}).pay,M.get(x.id).pay,T.get(x.id).pay,later)}:x)}
    if(m.log||t.log){const L=new Map();for(const x of [...(t.log||[]),...(m.log||[])])L.set(x.t+JSON.stringify(x.w),x);out.log=[...L.values()].sort((x,y)=>x.t-y.t).slice(-100)}
    if(m.esignX||t.esignX){const by=x=>new Map((x.esignX||[]).map(y=>[y.token,y])),B=by(b),M=by(m),T=by(t),L=[];
      for(const k of new Set([...T.keys(),...M.keys()])){const x=M.get(k),y=T.get(k);if(x&&y)L.push(meq(x,y)||meq(B.get(k),y)?x:meq(B.get(k),x)?y:x.agree?x:y.agree?y:later?x:y);else if(!B.has(k)||!meq(B.get(k),x||y))L.push(x||y)}
      if(L.length)out.esignX=L;else delete out.esignX}
    if(out.kind==='lock'||out.kind==='held')return LK.mergeRec(b,m,t,out);
    if(m.calDirty||t.calDirty)out.calDirty=true;
    if(out.kind==='quote')out.total=jobTotal(out);
    /* a statement line's answer (what it matches, or the reason) is one thing: never half of each device's */
    if(out.kind==='stmt'&&Array.isArray(out.lines)){const by=x=>new Map((x.lines||[]).map(y=>[y.id,y.ans||null])),B=by(b),M=by(m),T=by(t);
      for(const k of ['from','to','open','close'])take([k],side(b[k]??null,m[k]??null,t[k]??null)||(later?m:t));
      out.lines=out.lines.map(l=>{if(!M.has(l.id)||!T.has(l.id))return l;const bb=B.get(l.id)||null,mm=M.get(l.id),tt=T.get(l.id),a=meq(mm,tt)||meq(bb,tt)?mm:meq(bb,mm)?tt:later?mm:tt,x={...l};if(a)x.ans=a;else delete x.ans;return x})}
    return out},
  /* the first payment (status, method, amount, date, note) is one thing; further payments and refunds are combined one by one */
  pay(b,m,t,later){b=b||{};m=m||{};t=t||{};const c=x=>{const {more,...r}=x;return r},B=c(b),M=c(m),T=c(t);
    const has0=x=>!!x.status&&x.status!=='unpaid';
    const p=meq(M,T)||meq(B,T)?M:meq(B,M)?T:has0(M)!==has0(T)&&!has0(B)?(has0(M)?M:T):later?M:T;
    const more=merge3({more:b.more||[]},{more:m.more||[]},{more:t.more||[]},later).res.more;return {...p,...(more&&more.length?{more}:{})}},
  /* read, combine and write in one step, so nothing can slip in between */
  tx(s,id,fn){return new Promise((res,rej)=>{let out;const t=DB.db.transaction(s,'readwrite'),o=t.objectStore(s),g=o.get(id);
    g.onsuccess=()=>{try{out=fn(g.result);if(out&&out!==g.result)o.put(out)}catch(e){rej(e);t.abort()}};t.oncomplete=()=>res(out);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})},
  /* v was read at v._u, but something newer is stored now: bring that in */
  fresh(s,v,old){if(!old||!v._u||v._u===old._u)return false;const b=this.old.get(s+'/'+v.id+'/'+v._u);if(!b)return false;
    this.into(v,{...this.merge(b,v,old,true),_u:old._u});return true},
  save(s,v){return this.tx(s,v.id,old=>{const by=v._by;this.fresh(s,v,old);if(s==='jobs')accStamp(old,v);for(const k of ['_b','_h','_s'])delete v[k];v._by=by;v._u=Date.now();
    if(!old&&v._un)v._u=Math.max(v._u,v._un);delete v._un;if(old){v._u=Math.max(v._u,(old._u||0)+1);this.keepOld(s,old);const unsent=old._b&&old._s!==old._u;
      v._h=unsent?old._h||[]:[...(old._h||[]),old._u||1].slice(-20);if(OG.on())v._b=unsent?old._b:this.strip(old);else if(old._b){v._b=old._b;v._s=old._s}}
    return v})},
  /* A copy from Drive. had: this device held the record when the sync began (gone now = deleted here meanwhile). Returns what is stored after. */
  pull(s,rec,had){let ch=false;rec=this.strip(rec);return this.tx(s,rec.id,cur=>{const out=this.pick(s,rec,had,cur,()=>{ch=true}),x=LK.pull(s,cur,rec,out);if(x!==out)ch=true;return x}).then(async r=>{await LK.flush();return {r,ch}})},
  pick(s,rec,had,cur,hit){const ru=rec._u||1;
      if(!cur){if(had)return undefined;hit();return rec}const cu=cur._u||0;
      if(cu===ru||(cur._h||[]).includes(ru))return cur;
      const take=()=>{hit();this.keepOld(s,cur);return rec};
      if((rec._h||[]).includes(cu))return take();
      if(!cur._b)return cu>=ru?cur:take();
      if(cur._b._u===ru)return cur;
      const m=this.merge(cur._b,cur,rec,cu>ru);if(meq(this.core(rec),m))return take();
      hit();this.keepOld(s,cur);return {...m,_u:Math.max(Date.now(),cu+1,ru+1),_h:[...new Set([...(cur._h||[]),...(rec._h||[]),cu,ru])].sort((a,b)=>a-b).slice(-20),_b:rec}},
  /* after a bundle went up: remember which version of each record was sent */
  async sent(s,L){for(const x of L)if(x._b)await this.tx(s,x.id,cur=>{if(!cur||!cur._b)return cur;if(cur._u===x._u)return {...cur,_s:cur._u};
      return cur._s===x._u?cur:{...cur,_b:this.strip(x),_h:[...(cur._h||[]),x._u].slice(-20),_s:undefined}})}
};
/* ---------- Space on this device (fix 5): finished inspections can live in Google Drive only, and come back when opened ---------- */
const ARCH={
  async map(){return ((await DB.get('settings','_archived'))||{}).map||{}},
  async save(m){await DB.put('settings',{id:'_archived',map:m},true)},
  days:()=>+(localGet('keepdays')||0),
  async why(i){if(!Sync.on())return 'Turn on inspection sync first, so it is safe in Google Drive.';if(i.example)return 'This is the example inspection.';
    if(Sync.stamp(i)!==i._base)return 'Some changes are not sent to Google yet. Sync first.';
    for(const pid of inspPhotoIds(i)){const ph=await DB.get('photos',pid);if(ph&&Sync.stamp(ph)!==ph._base)return 'Some photos are not sent to Google yet. Sync first.'}
    if(i.conflictOf||(await IH.all()).some(x=>x.conflictOf===i.id))return 'This inspection has two versions. Pick one first.';return ''},
  async put(i){const why=await this.why(i);if(why)throw new Error(why);
    const used=new Set();for(const x of await DB.all('inspections'))if(x.id!==i.id)for(const p of inspPhotoIds(x))used.add(p);
    for(const pid of inspPhotoIds(i))if(!used.has(pid)){await DB.del('photos',pid,true);const u=urlCache.get(pid);if(u){URL.revokeObjectURL(u);urlCache.delete(pid)}}
    await DB.del('inspections',i.id,true);await DB.del('settings','_ib-'+i.id,true);await RFILES.archived(i.id);const m=await this.map();const o=!OWN.mine(i.owner,(i.info||{}).inspector,i.id,SHR.tm(i));m[i.id]={address:i.info.address||'',city:i.info.city||'',client:i.info.client||'',date:i.info.date||'',who:(i.info||{}).inspector||'',n:inspPhotoIds(i).size,...(o?{o:1}:{}),...(RPT.list(i)[0]&&RPT.list(i)[0].fid?{pdf:RPT.list(i)[0].fid}:{})};await this.save(m);await OWN.pin(i.id,false)},
  async auto(full){const d=this.days()||(full?14:0);if(!Sync.on())return 0;const cut=d?Date.now()-d*864e5:0,pm=await OWN.pinMap(),pins=new Set(Object.keys(pm));let n=0;await SHR.refresh();
    for(const h of await IH.all()){if(h.example||(S.insp&&S.insp.id===h.id))continue;
      if((OWN.all()||OWN.mine(h.owner,h.who,h.id,h.t))&&(!d||Math.max(h.updatedAt||0,pm[h.id]||0)>cut))continue;
      const i=await DB.get('inspections',h.id);if(!i)continue;
      const mine=OWN.all()||OWN.mine(i.owner,(i.info||{}).inspector,i.id,SHR.tm(i));
      /* Mine: removed after the chosen number of days. Someone else's that I downloaded: kept 7 days (or the chosen days, if longer) after the download. */
      if(mine){if(!d||Math.max(i.updatedAt||0,pm[i.id]||0)>cut)continue}else if(pins.has(i.id)&&Date.now()-pm[i.id]<Math.max(d,7)*864e5)continue;if(await this.why(i))continue;await this.put(i);n++}
    if(n&&S.view==='home')rerender();return n},
  async fetch(id){const m=await this.map();delete m[id];await this.save(m);await OWN.pin(id,true);
    for(let k=0;k<3&&!(await DB.get('inspections',id));k++){await Sync.run();for(let w=0;w<120&&Sync.running;w++)await new Promise(r=>setTimeout(r,500))}
    return DB.get('inspections',id)}
};
