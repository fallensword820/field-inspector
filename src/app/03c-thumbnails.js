/* ---------- Photo thumbnails (Jacob 2026-12-26) ----------
   Grids of photos show small copies (300 px on the short side, about 20 KB) instead of the full photos, so a section with many
   photos opens faster and uses less memory. Markup, reports, sync and backup files always use the full photo.
   Kept in their own store ('thumbs': {id, s: the photo's stamp, blob}), on this device only; they can always be made again.
   PHM removes a photo's thumbnail in the same step that changes or deletes the photo, so an old picture is never shown. Until a new
   one is made (a moment later) the grid shows the full photo. The marks on a marked-up photo are drawn thicker, so they can be seen this small. Photos from before this update are done a few at a time in the background. */
const THUMB={PX:300,/* thumbnails made together with their photo (ADDP), stored by PHM.put in the same step: id -> blob, or null for "use the photo itself" */ready:new Map(),urls:new Map(),mk:new Map(),ver:0,q:new Set(),busy:0,left:0,
  has:()=>!!DB.db&&DB.db.objectStoreNames.contains('thumbs'),
  /* the photo's stamp, its thumbnail, and the photo itself when asked for, read in one step so they belong together */
  read(id,photo){return new Promise((res,rej)=>{const t=DB.db.transaction(['settings','thumbs',...(photo?['photos']:[])],'readonly'),m=t.objectStore('settings').get('_pm-'+id),h=t.objectStore('thumbs').get(id),p=photo?t.objectStore('photos').get(id):null;
    t.oncomplete=()=>res({m:m.result,h:h.result,p:p&&p.result});t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})},
  /* Address of the small picture for a grid */
  async url(id){const c=this.urls.get(id);if(c)return c;if(!this.has())return photoURL(id);const v=this.ver;let r;try{r=await this.read(id)}catch(e){return photoURL(id)}
    if(r.m&&r.h&&r.h.s===r.m.s&&this.ver===v){if(!r.h.blob)return photoURL(id);const now=this.urls.get(id);if(now)return now;const u=URL.createObjectURL(r.h.blob);this.urls.set(id,u);return u}
    if(r.m)this.want(id);return photoURL(id)},
  /* The photo changed or went away. The old address is let go a little later: the screen may still be showing it. */
  forget(id){this.ver++;this.mk.delete(id);const u=this.urls.get(id);if(u){this.urls.delete(id);setTimeout(()=>URL.revokeObjectURL(u),5000)}},
  /* Does this photo have markup? (green "Mark up" with a checkmark) */
  async marked(id){if(this.mk.has(id))return this.mk.get(id);const v=this.ver;let k=false;
    try{if(DB.db){const m=await DB.run('settings','readonly',o=>o.get('_pm-'+id));k=!!(m&&m.k)}else k=!!((await DB.get('photos',id)||{}).marks||[]).length}catch(e){console.warn('markup',id,e);return false}
    if(this.ver===v)this.mk.set(id,k);return k},
  /* Once per device: photos marked up before 2026-12-27 get their checkmark, and a new thumbnail with thicker marks */
  async oldMarks(){if(localGet('mkseen')==='1')return;const ids=[];
    await new Promise((res,rej)=>{const t=DB.db.transaction(['photos','settings','thumbs'],'readwrite'),m=t.objectStore('settings'),h=t.objectStore('thumbs'),c=t.objectStore('photos').openCursor();
      c.onsuccess=()=>{const k=c.result;if(!k)return;if((k.value.marks||[]).length){ids.push(k.value.id);m.put(PHM.rec(k.value));h.delete(k.value.id)}k.continue()};t.oncomplete=res;t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)});
    for(const id of ids)this.forget(id);localSet('mkseen','1',true)},
  want(id){this.q.add(String(id));this.go()},
  async make(id){const {m,h,p}=await this.read(id,true);if(!m||!p||!p.blob||(h&&h.s===m.s))return;let blob=null;
    /* no blob = use the photo itself: small already, or not a picture (a radon PDF) */
    if(!/pdf/.test(p.blob.type))try{const M=p.orig?p.marks||[]:[],bm=await createImageBitmap(M.length?p.orig:p.blob),k=this.PX/Math.min(bm.width,bm.height);
      if(k<1||M.length||p.blob.size>60000){const f=Math.min(1,k),c=document.createElement('canvas');c.width=Math.max(1,Math.round(bm.width*f));c.height=Math.max(1,Math.round(bm.height*f));
        const x=c.getContext('2d');x.imageSmoothingQuality='high';x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(bm,0,0,c.width,c.height);
        x.scale(f,f);const nw=Math.max(4,Math.round(Math.max(bm.width,bm.height)/160))*2.6;/* lines at least this wide; a fat one is wide enough already */for(const q of M)drawMark(x,{...q,w:q.t==='text'?q.w*1.5:Math.max(q.w,nw)});blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.78))}
      bm.close()}catch(e){blob=null}
    /* saved only when the photo is still the one it was made from */
    await new Promise((res,rej)=>{const t=DB.db.transaction(['settings','thumbs'],'readwrite'),g=t.objectStore('settings').get('_pm-'+id);
      g.onsuccess=()=>{if(g.result&&g.result.s===m.s)t.objectStore('thumbs').put(blob?{id,s:m.s,blob}:{id,s:m.s})};t.oncomplete=res;t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})},
  /* One at a time, in the quiet moments, so typing and scrolling stay smooth */
  async go(){if(this.busy||!this.has())return;this.busy=1;
    try{while(this.q.size){await new Promise(r=>window.requestIdleCallback?requestIdleCallback(r,{timeout:400}):setTimeout(r,30));
        const id=this.q.values().next().value;this.q.delete(id);
        try{await this.make(id)}catch(e){if(e&&e.name==='QuotaExceededError'){this.q.clear();break}console.warn('thumbnail',id,e)}}}finally{this.busy=0}},
  /* Photos that have none yet (from before this update, or left when the app closed). Skipped while the device is nearly full. */
  async fill(){if(!this.has())return;await this.oldMarks();const [ph,th]=await this.keys();await SPACE.check();
    const have=new Set(th),all=new Set(ph),gone=th.filter(k=>!all.has(k));if(gone.length)await DB.run('thumbs','readwrite',o=>{for(const k of gone)o.delete(k)});
    if(SPACE.pct()>=90)return;await PHM.all();/* every photo has its stamp */for(const k of ph)if(!have.has(k))this.q.add(k);await this.go()},
  async keys(){const K=s=>DB.run(s,'readonly',o=>o.getAllKeys());return [(await K('photos')).map(String),(await K('thumbs')).map(String)]}
};
const thumbURL=id=>THUMB.url(id);
/* The "Mark up" label on a photo: green with a checkmark once the photo has markup (Jacob 2026-12-27) */
const penTag=(on,item,pid)=>`<button type="button" class="pen${on?' on':''}" data-a="markup" data-item="${item}" data-pid="${pid}">${on?'&#10003; ':''}Mark up</button>`;
