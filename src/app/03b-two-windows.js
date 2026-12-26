/* ---------- The app open in two windows on one device (bug check 2026-12-24) ----------
   Both windows share the same data, but each keeps the open inspection, booking and settings in its own memory, so the window saved last
   used to put its older copy over the other one's work. Now a window tells the others what it saves, together with the copy it
   replaced. The others then combine their own typing with it, the same way sync does (Sync.keepOpen for inspections, OM for bookings,
   quotes, contacts and expenses). Costs nothing while only one window is open. */
const WIN={ch:null,peers:new Set(),id:Math.random().toString(36).slice(2),
  /* a window says bye when it closes; one the browser put to sleep stays listed and gets its messages when it wakes up */
  others(){return this.peers.size>0},
  send(m){try{if(this.ch)this.ch.postMessage({...m,from:this.id})}catch(e){console.warn('other window',e)}},
  start(){if(this.ch||EMBEDDED||!DB.db||typeof BroadcastChannel==='undefined')return;
    /* named after the database, so the test version and the live app never talk to each other */
    this.ch=new BroadcastChannel('win-'+DB.db.name);this.ch.onmessage=e=>this.got(e.data||{}).catch(x=>console.warn('other window',x));
    this.send({k:'hi'});
    addEventListener('pagehide',()=>this.send({k:'bye'}));addEventListener('pageshow',e=>{if(e.persisted){DB.views.clear();IH.mem=null}this.send({k:'hi'})})},
  /* the copy about to be replaced (inspections only; OM.keepOld sends the other records) */
  async before(s,id){return s==='inspections'&&this.others()?DB.run('inspections','readonly',o=>o.get(id)):null},
  after(s,id,old){if(!this.ch||!this.others())return;if(s==='inspections'){if(old)this.send({k:'insp',id,old})}
    else if(s==='settings'&&(id==='office'||id==='report'))this.send({k:'set',id});else if(s==='photos')this.send({k:'ph',id})},
  redraw(){clearTimeout(this.tm);this.tm=setTimeout(()=>{if(!isDirty())OS.redraw()},300)},
  async got(m){if(m.from===this.id)return;if(m.k==='bye'){this.peers.delete(m.from);DB.views.clear();IH.mem=null;return}this.peers.add(m.from);
    if(m.k==='hi')return this.send({k:'here'});
    if(m.k==='old'){OM.old.set(m.s+'/'+m.r.id+'/'+m.r._u,m.r);return this.redraw()}
    /* a photo marked up or turned in the other window: read it again next time it is shown */
    if(m.k==='ph'){THUMB.forget(m.id);const u=urlCache.get(m.id);if(u){urlCache.delete(m.id);setTimeout(()=>URL.revokeObjectURL(u),5000)}return}
    if(m.k==='set'){const r=await DB.get('settings',m.id);if(r)m.id==='office'?loadOff(r):Object.assign(REP,r);return this.redraw()}
    if(!S.insp||S.insp.id!==m.id)return;
    if(m.k==='gone'){Sync.gone=true;Sync.changed=Sync.changed||new Set();return Sync.apply()}
    if(m.k==='insp'){Sync.keepOpen(m.id,await LIB.fill(m.old));const r=await DB.get('inspections',m.id);if(r&&S.insp&&S.insp.id===m.id){Sync.pending=r;Sync.changed=Sync.changed||new Set();await Sync.apply()}}}
};
