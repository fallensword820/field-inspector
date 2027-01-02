/* ---------- Adding photos to an inspection, fast (Jacob 2026-12-28) ----------
   Every photo from the gallery or the camera goes through ADDP.add(target, files): target is an item id, or 'sp-'+section id.
   1. A box shows at once for every photo (phTile with wait), also after a redraw: the boxes come from ADDP.wait, not from the screen.
   2. Two background workers shrink the photos and make the thumbnail in the same pass (same size and quality as shrinkImage).
      Where workers are not available, or a photo can't be read there, shrinkImage does it, one at a time.
   3. Each photo is stored with its thumbnail and attached to the inspection right away, in the order they were picked, so closing the app
      or opening another inspection never leaves stored photos that belong nowhere. The inspection is looked up again for every photo:
      sync may have replaced the open copy, or another one may be open by now.
   4. Only the new tiles and the counts around them are changed on screen, not the whole section. One batch is one Undo step. */
const phTile=(item,pid,{mk=false,url='',used=false,open=[],sec=false,wait=''}={})=>`<div class="ph${mk?' mkd':''}${used?' inhp':''}${wait?' phwait':''}"${wait?` data-addp="${wait}" role="img" aria-label="Adding photo" inert`:''}><button class="edit" data-a="markup" data-item="${item}" data-pid="${pid}" aria-label="${mk?'Marked up. Change the markup':'Mark up photo'}"><img alt="" src="${url||ROOM.BLANK}"></button>${used?'':`<button type="button" class="ord" data-a="phord" data-item="${item}" data-pid="${pid}" title="Change the order" aria-label="Change the place of this photo"></button>`}${used?`<button class="hpb on" data-a="hpback" data-pid="${pid}" aria-label="${sec?'In the section header. Tap to put it back with the section photos':'In the section header. Tap to put it back under the item'}">&#10003; In header</button>`:hpBtns(pid,open)}${penTag(mk,item,pid)}<button data-a="delphoto" data-x2="this photo" title="Tap twice to remove" data-item="${item}" data-pid="${pid}" aria-label="Remove photo (tap twice)">&times;</button><button class="mv" data-a="mvphoto" data-item="${item}" data-pid="${pid}" aria-label="Move photo to ${sec?'an':'another'} item">Move</button></div>`;
const ADDP={N:2,MS:30000,wait:new Map(),W:[],Q:[],off:false,q:Promise.resolve(),
  tiles(target,open){return (this.wait.get((S.insp||{}).id+':'+target)||[]).map(x=>phTile(target,x.id,{url:x.url,open,sec:target.startsWith('sp-'),wait:x.id}))},
  /* ---- shrinking in the background ---- */
  CODE:`onmessage=async e=>{const {file,max,q,px}=e.data;try{const bm=await createImageBitmap(file,{imageOrientation:'from-image'});let src=bm,blob=file;
    if(max){const s=Math.min(1,max/Math.max(bm.width,bm.height)),c=new OffscreenCanvas(Math.round(bm.width*s),Math.round(bm.height*s));c.getContext('2d').drawImage(bm,0,0,c.width,c.height);blob=await c.convertToBlob({type:'image/jpeg',quality:q});src=c}
    const k=px/Math.min(src.width,src.height);let th=null;
    if(k<1||blob.size>60000){const f=Math.min(1,k),t=new OffscreenCanvas(Math.max(1,Math.round(src.width*f)),Math.max(1,Math.round(src.height*f))),x=t.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(src,0,0,t.width,t.height);th=await t.convertToBlob({type:'image/jpeg',quality:.78})}
    bm.close();postMessage({blob,th})}catch(err){postMessage({err:String(err)})}}`,
  /* {blob, th}: th undefined = no thumbnail was made here, null = the photo is small enough to be its own */
  shrink(file,max){return new Promise(res=>{const slow=()=>{this.q=this.q.then(async()=>res({blob:max?await shrinkImage(file):file})).catch(()=>res({blob:file}))};
    if(this.off||!window.Worker||!window.OffscreenCanvas)return slow();this.Q.push({msg:{file,max,q:pq().q,px:THUMB.PX},res,slow});this.next()})},
  next(){clearTimeout(this.idle);
    while(this.Q.length){let w=this.W.find(x=>!x.job);
      if(!w){if(this.W.length>=this.N)return;try{const u=URL.createObjectURL(new Blob([this.CODE],{type:'text/javascript'}));w={k:new Worker(u),job:null};setTimeout(()=>URL.revokeObjectURL(u),10000)}catch(e){return this.quit(e)}this.W.push(w);
        w.k.onmessage=e=>{const j=w.job;if(!j)return;clearTimeout(j.t);w.job=null;e.data.err?j.slow():j.res(e.data);this.next()};w.k.onerror=e=>{e.preventDefault&&e.preventDefault();this.quit(e.message)}}
      const j=w.job=this.Q.shift();j.t=setTimeout(()=>this.quit('too slow'),this.MS);w.k.postMessage(j.msg)}
    /* let the memory go when no photos are being added */
    if(this.W.every(x=>!x.job))this.idle=setTimeout(()=>{if(!this.Q.length&&this.W.every(x=>!x.job)){this.W.forEach(x=>x.k.terminate());this.W=[]}},20000)},
  /* Workers don't work here: everything still waiting is done the plain way */
  quit(why){console.warn('photo worker',why);this.off=true;const L=[...this.W.map(x=>x.job).filter(Boolean),...this.Q];this.W.forEach(x=>x.k.terminate());this.W=[];this.Q=[];for(const j of L){clearTimeout(j.t);j.slow()}},
  /* ---- attaching ---- */
  /* The list a photo goes in: the item, or its section's photos when the item is gone by now */
  list(i,target,sid){const s=i.sections.find(x=>'sp-'+x.id===target),it=s?s:i.sections.flatMap(x=>x.items).find(x=>x.id===target)||i.sections.find(x=>x.id===sid);return it?it.photos||(it.photos=[]):null},
  /* Saves that are asked for while one is waiting are done together */
  save(tk){if(this.sv)return this.sv;const p=(this.sp||Promise.resolve()).then(()=>{this.sv=null;HIST.tk=tk;return saveInsp()});this.sv=p;this.sp=p.catch(()=>{});return p},
  live:id=>!!S.insp&&S.insp.id===id,
  async attach(b,id){const put=i=>{const L=this.list(i,b.target,b.sid);if(L&&!L.includes(id))L.push(id);return !!L};
    if(this.live(b.insp)){if(!put(S.insp))return false;this.save(b.tk);return true}
    return INSP1.run(async()=>{if(this.live(b.insp)){const k=put(S.insp);this.save(b.tk);return k}
      const i=await DB.get('inspections',b.insp);if(!i||!put(i))return false;i.updatedAt=Date.now();await DB.put('inspections',i,false,true);return true})},
  /* files: picked files, or with ready the camera's shots {id, blob, url} that are the right size already */
  async add(target,files,{ready=false,insp=S.insp.id}={}){const all=[...files];if(!all.length)return 0;
    const b={target,insp,tk:'photos:'+uid(),sid:((this.live(insp)?S.insp.sections:[]).find(s=>'sp-'+s.id===target||s.items.some(x=>x.id===target))||{}).id},K=insp+':'+target;
    const L=all.map(f=>({f,id:ready?f.id:uid(),url:ready?f.url:''}));this.wait.set(K,[...(this.wait.get(K)||[]),...L]);await this.boxes(b,L);if(L.length>1&&S.view==='proof')toast(`Adding ${L.length} photos…`);
    for(const x of L)x.p=this.shrink(ready?x.f.blob:x.f,ready?0:pq().px);
    const ok=[],sw=[];let bad=0;
    for(const x of L){let kept=false;const r=await x.p;
      try{await this.store({id:x.id,blob:r.blob,inspectionId:insp},r.th);kept=await this.attach(b,x.id);if(!kept)await DB.del('photos',x.id,false,false)}catch(e){console.warn('add photo',e)}
      this.wait.set(K,(this.wait.get(K)||[]).filter(y=>y!==x));if(kept)ok.push(x);else bad++;sw.push(this.swap(b,x,kept).catch(e=>console.warn('photo tile',e)))}/* the next photo doesn't wait for the picture on screen */
    await Promise.all(sw);
    if(!this.wait.get(K).length)this.wait.delete(K);
    await this.sp;await this.check(b,ok);await this.paint(b);if(ready)for(const x of ok)setTimeout(()=>URL.revokeObjectURL(x.url),5000);
    if(bad)toast(`Could not save ${bad===1?'1 photo':bad+' photos'}. ${ready?'The app tries again the next time it opens.':'They are still in your gallery.'}`);else if(ready||ok.length>1)toast(`${ok.length} photo${ok.length>1?'s':''} added`);
    return ok},
  async store(v,th){if(th!==undefined&&THUMB.has()){THUMB.ready.set(v.id,th);try{return await DB.put('photos',v)}catch(e){/* maybe only the thumbnail didn't fit */}finally{THUMB.ready.delete(v.id)}}return DB.put('photos',v)},
  /* A photo that is stored but in no list of the saved inspection (it was opened again at just the wrong moment) is attached once more. Deleted or moved ones are left alone. */
  async check(b,ok){const i=await DB.get('inspections',b.insp);if(!i||i.archived||(this.live(b.insp)&&hoOut(S.insp)))return;const t=JSON.stringify([i.sections,i.cover]);let n=0;
    for(const x of ok)if(!t.includes(x.id)&&await DB.get('photos',x.id)){await this.attach(b,x.id);n++}if(n)await this.sp},
  /* ---- on screen ---- */
  /* read once for a batch: it goes through every template */
  design(b){return b.D||(b.D=designOf(S.insp))},
  sec(b){if(S.view!=='sec'||!this.live(b.insp))return null;const s=S.insp.sections[S.sec];return s&&s.id===b.sid?s:null},
  host:t=>t.startsWith('sp-')?$app.querySelector('.secph'):document.querySelector('#it_'+CSS.escape(t)+' .xtbox'),
  async boxes(b,L){const s=this.sec(b);if(!s)return;const open=hpOpen(s,await this.design(b)),h=this.host(b.target);if(!h||this.sec(b)!==s)return;let g=h.querySelector('.photos');
    if(!g){g=document.createElement('div');g.className='photos';h.querySelector('[data-a="multicam"]').closest('.row').before(g)}
    for(const x of L)if(!g.querySelector(`[data-addp="${x.id}"]`))g.insertAdjacentHTML('beforeend',phTile(b.target,x.id,{url:x.url,open,sec:b.target.startsWith('sp-'),wait:x.id}))},
  async swap(b,x,kept){const el=()=>$app.querySelector(`[data-addp="${x.id}"]`),s=this.sec(b);if(!el())return;if(!kept||!s){el().remove();return}
    const D=await this.design(b),t=document.createElement('template');t.innerHTML=phTile(b.target,x.id,{url:await thumbURL(x.id),used:hpItemSet(s,D).has(x.id),open:hpOpen(s,D),sec:b.target.startsWith('sp-')});const n=t.content.firstChild;
    try{await n.querySelector('img').decode()}catch(e){}const o=el();if(o)o.replaceWith(n)},
  /* The counts and "No photos" notes around the new tiles; the tiles themselves stay, so nothing blinks */
  async paint(b){if(S.view==='proof'||(S.view==='insp'&&this.live(b.insp))){if(this.live(b.insp))await rerender();return}
    const s=this.sec(b);if(!s)return;const ids=g=>g?[...g.children].map(x=>x.dataset.addp?'+'+x.dataset.addp:x.querySelector('.edit').dataset.pid).join():'';
    if(!b.target.startsWith('sp-')){const it=s.items.find(x=>x.id===b.target),g=this.host(b.target)?.querySelector('.photos');
      if(!it||ids(g)!==[...(it.photos||[]),...(this.wait.get(b.insp+':'+b.target)||[]).map(x=>'+'+x.id)].join())return rerender();
      const q=document.querySelector('#it_'+CSS.escape(it.id)+' .isum');if(q)q.innerHTML=itSum(it)}
    /* the Section photos card counts the items' photos too */
    const t=document.createElement('template');t.innerHTML=await secPhCard(s);const n=t.content.firstElementChild,o=$app.querySelector('.secph');if(!o||this.sec(b)!==s)return;
    const a=o.querySelector('.photos'),c=n.querySelector('.photos');n.open=o.open;if(a&&c&&ids(a)===ids(c))c.replaceWith(a);o.replaceWith(n);
    let gone=0;for(const it of s.items)if(!lacksPhoto(s,it)){const e=document.querySelector('#it_'+CSS.escape(it.id)+' .nophp');if(e){e.remove();gone=1}}if(gone)NAMEFIT.look();/* the name may need one line less now */
    /* a redraw that began before the last photo was in can still put an old box back */
    clearTimeout(this.lt);this.lt=setTimeout(()=>{if(!this.wait.size&&$app.querySelector('[data-addp]'))rerender()},1500)}
};
