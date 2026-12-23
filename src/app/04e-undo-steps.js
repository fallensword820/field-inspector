/* ---------- Undo and redo in an inspection (Jacob 2026-12-23) ----------
   ↶ and ↷ in the top bar of the inspection screens and Proofread & edit take back (or put back) the last changes, one at a time.
   Every save of the open inspection goes through saveInsp, which calls HIST.note(): the inspection is compared piece by piece (each
   item, each section's own settings, each property field) with how it was before, and only the pieces that changed are kept as a step.
   A step puts back only its own pieces, so work that came in from another device in the meantime is not touched.
   Typing in one box is one step until a pause. Steps last while the inspection is open in the app; History keeps older versions.
   Not covered on purpose: the agreement and its signature, what was emailed, and hand-off. Templates keep their changes, except a ★. */
const HIST={past:[],next:[],MAX:60,obj:null,cur:null,tk:null,tpl:false,busy:false,
  VIEWS:['insp','sec','info','docs','proof','report','npma'],TOP:['notes','cover','docs','phsz','split','npma','radon','units'],
  /* The inspection as a map of small pieces. null = ids are missing or repeated (a very old record), then there is no undo. */
  pieces(i){const M=new Map(),old=this.cur,put=(k,v)=>{if(M.has(k))return false;const j=JSON.stringify(v);if(j!==undefined)M.set(k,old&&old.get(k)===j?old.get(k):j);return true};
    for(const k of this.TOP)put('t:'+k,i[k]);for(const k of Object.keys(i.info||{}))put('f:'+k,i.info[k]);
    put('o',i.sections.map(s=>s.id));
    for(const s of i.sections){const items=s.items;if(!s.id||!put('s:'+s.id,{...s,items:items.map(x=>x.id)}))return null;
      for(const it of items)if(!it.id||!put(`i:${s.id}/${it.id}`,it))return null}
    return M},
  /* A different inspection was opened, or this one was replaced by a synced copy: start comparing from how it is now */
  look(){const i=S.insp;if(i!==this.obj){if(!i||!this.obj||i.id!==this.obj.id){this.past=[];this.next=[]}this.obj=i;this.cur=i?this.pieces(i):null;this.tk=null;this.tpl=false}this.paint()},
  add(st){this.past.push(st);if(this.past.length>this.MAX)this.past.shift();this.next=[];this.paint()},
  note(){const i=S.insp;if(!i||this.busy)return;if(i!==this.obj)return this.look();
    const tk=this.tk,tpl=this.tpl;this.tk=null;this.tpl=false;if(!this.cur)return;const M=this.pieces(i);if(!M){this.cur=null;this.past=[];this.next=[];return this.paint()}
    const ch=new Map();for(const k of new Set([...this.cur.keys(),...M.keys()]))if(this.cur.get(k)!==M.get(k))ch.set(k,[this.cur.get(k),M.get(k)]);
    this.cur=M;if(!ch.size)return;
    const l=this.past[this.past.length-1];
    if(tk&&l&&l.tk===tk&&!this.next.length&&Date.now()-l.t<4000&&[...ch.keys()].every(k=>l.ch.has(k))){for(const [k,[,a]] of ch)l.ch.get(k)[1]=a;l.t=Date.now();
      if([...l.ch.values()].every(([b,a])=>b===a))this.past.pop();return this.paint()}
    this.add({ch,tk,tpl,t:Date.now()})},
  /* A photo that was turned or marked up: the picture itself changed, not the inspection. rec = the photo as it was */
  photo(pid,rec,what){if(!S.insp)return;this.note();this.add({ch:new Map(),ph:{pid,rec},what,t:Date.now()})},
  /* What a step did, in plain words */
  name(st){if(st.what)return st.what;const J=x=>x===undefined?undefined:JSON.parse(x),K=[...st.ch.keys()],val=k=>st.ch.get(k).map(J);
    if(K.includes('o')){const [b,a]=val('o'),nm=(id,x)=>(J((st.ch.get('s:'+id)||[])[x])||{}).name||'Section',n=a.find(x=>!b.includes(x)),g=b.find(x=>!a.includes(x));
      return n?nm(n,1)+' added':g?nm(g,0)+' removed':'Sections moved'}
    const T={notes:'General notes',cover:'Cover photo',docs:'Documents',phsz:'Photo size',split:'Fill pages',npma:'NPMA-33 form',radon:'Radon test',units:'Units'};
    const txt=x=>JSON.stringify([x.name,x.rating,x.picked,x.notes,x.photos,x.mat,x.msel,x.loc]),seen=K.filter(k=>k[0]==='i').map(k=>[k,...val(k)]);
    const vis=seen.filter(([,b,a])=>!b||!a||txt(b)!==txt(a));
    if(vis.length>1){const same=vis.every(([,b,a])=>b&&a&&(b.photos||[]).length!==(a.photos||[]).length);return same&&vis.length===2?'Photo moved':vis.length+' items changed'}
    if(vis.length){const [,b,a]=vis[0],n=x=>(x||[]).length,I=(a||b).name||'Item',e=(x,y)=>JSON.stringify(x||'')===JSON.stringify(y||'');
      const w=!b?'item added':!a?'item removed':n(a.photos)>n(b.photos)?'photo added':n(a.photos)<n(b.photos)?'photo removed':!e(a.photos,b.photos)?'photos moved':
        !e(a.rating,b.rating)?'rating changed':!e(a.mat,b.mat)||!e(a.msel,b.msel)?'choice changed':!e(a.loc,b.loc)?'location changed':n(a.picked)>n(b.picked)?'comment added':n(a.picked)<n(b.picked)?'comment removed':
        !e(a.picked,b.picked)?'comment changed':!e(a.notes,b.notes)?'notes changed':'renamed';return I+': '+w}
    const f=K.filter(k=>k[0]==='f');if(f.length)return f.length>1?'Property & client changed':((FMAP[f[0].slice(2)]||{}).l||'Property & client')+' changed';
    const t=K.find(k=>k[0]==='t');if(t)return (T[t.slice(2)]||'Inspection')+' changed';
    const s=K.find(k=>k[0]==='s');if(s){const [b,a]=val(s),p=x=>JSON.stringify([x.photos,x.hphoto,x.hpL,x.hpR]);return ((a||b||{}).name||'Section')+': '+(b&&a&&b.name!==a.name?'renamed':b&&a&&p(b)!==p(a)?'photos changed':'section changed')}
    return seen.length?((seen[0][1]||seen[0][2]).name||'Item')+': comment list changed':'Change'},
  /* Puts pieces into the open inspection. Objects that did not change stay the same ones. */
  set(P){const i=S.insp,J=k=>JSON.parse(P.get(k)),fill=(o,v)=>{for(const k of Object.keys(o))delete o[k];return Object.assign(o,v)};
    for(const [k,v] of P){const n=k.slice(2),o=k[0]==='t'?i:k[0]==='f'?(i.info=i.info||{}):null;if(!o)continue;if(v===undefined)delete o[n];else o[n]=JSON.parse(v)}
    const S0=new Map(i.sections.map(s=>[s.id,s])),order=P.has('o')?J('o'):i.sections.map(s=>s.id);
    i.sections=order.map(id=>{const s=S0.get(id)||{id,items:[]},its=new Map(s.items.map(x=>[x.id,x]));let list=s.items.map(x=>x.id);
      if(P.get('s:'+id)!==undefined){fill(s,J('s:'+id));list=s.items}
      s.items=list.map(x=>{const k=`i:${id}/${x}`,o=its.get(x)||{};return P.get(k)!==undefined?fill(o,J(k)):o});return s})},
  async step(back){const from=back?this.past:this.next,to=back?this.next:this.past,st=from[from.length-1];if(!st)return null;
    const x=back?0:1,y=1-x;
    /* The same piece came in changed from another device since: leave that alone */
    if([...st.ch].some(([k,v])=>this.cur.get(k)!==v[y])){from.pop();throw new Error('that part was changed on another device since')}
    if(st.ph){const now=await DB.get('photos',st.ph.pid),r=st.ph.rec;if(!now){from.pop();throw new Error('that photo is no longer here')}
      await DB.put('photos',{...r,_u:now._u,_base:now._base});st.ph.rec=now;const u=urlCache.get(st.ph.pid);if(u){URL.revokeObjectURL(u);urlCache.delete(st.ph.pid)}S.insp.updatedAt=Date.now()}
    if(st.star)await st.star(back);
    const was=inspPhotoIds(S.insp);this.set(new Map([...st.ch].map(([k,v])=>[k,v[x]])));this.cur=this.pieces(S.insp);
    /* Photos that come back are taken out of Recently deleted; ones that go away are put there */
    await BIN.photosBack(S.insp);const now=inspPhotoIds(S.insp);for(const p of was)if(!now.has(p)&&!String(S.insp.id).startsWith('tst-'))await DB.del('photos',p);
    from.pop();to.push(st);return st},
  /* back = undo, else redo. upTo = undo up to and including that step (the Undo button in the message bar) */
  async go(back,upTo){if(this.busy||!S.insp||hoOut(S.insp))return;this.note();if(!(back?this.past:this.next).length||!this.cur)return;
    document.querySelectorAll('.undobar').forEach(e=>e.remove());const ae=document.activeElement,key=ae&&ae.dataset&&ae.dataset.a;if(ae&&ae.blur)ae.blur();
    const sid=(S.insp.sections[S.sec]||{}).id;let st=null,err=null;this.busy=true;
    try{do{st=await this.step(back)}while(upTo&&st&&st!==upTo&&this.past.length);await saveInsp()}catch(e){err=e}finally{this.busy=false}
    if(!st&&err){await rerender();toast('Could not undo: '+(err.message||err));return}
    await this.showAt(st,sid);if(key==='hundo'||key==='hredo'){const b=$app.querySelector(`[data-a="${key}"]`);if(b&&!b.disabled)b.focus({preventScroll:true})}
    if(err)throw err;if(!upTo)toast(`${back?'Undone':'Redone'}: ${this.name(st)}${st.tpl?'. The template keeps its change.':''}`)},
  /* Go to what changed, when it is on this kind of screen */
  async showAt(st,sid){const L=S.insp.sections,IK=[...st.ch.keys()].filter(k=>k[0]==='i'),ik=IK.find(k=>k.startsWith('i:'+sid+'/'))||IK[0],[ks,ki]=ik?ik.slice(2).split('/'):[],pid=st.ph&&st.ph.pid,own=pid?(()=>{for(const s of L)for(const it of s.items)if((it.photos||[]).includes(pid))return [s.id,it.id];return []})():[ks,ki];
    if(S.view==='sec'){const at=L.findIndex(s=>s.id===own[0]),same=L.findIndex(s=>s.id===sid);
      if(at>=0)S.sec=at;else if(same>=0)S.sec=same;else{S.sec=0;back();return}}
    if(S.view==='proof')S.pfY=scrollY;await rerender();if(S.view==='proof')await S.pfP;if(!own[1])return;
    const el=S.view==='sec'?document.getElementById('it_'+own[1]):S.view==='proof'?document.querySelector(`#pfsheet [data-k="${CSS.escape(own[1])}"],#pfsheet [data-k^="${CSS.escape(own[1])}:"]`):null;if(!el)return;
    if(S.view==='sec')itFold(findItem(own[1]),false);
    const r=el.getBoundingClientRect();if(r.bottom<110||r.top>innerHeight-60)scrollBy(0,r.top-Math.min(150,innerHeight/4));
    if(S.view==='sec'){el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),1300)}},
  on(){return this.VIEWS.includes(S.view)&&!!S.insp&&!hoOut(S.insp)},
  btns(){if(!this.on())return '';const b=(a,ic,l)=>`<button type="button" class="iconbtn histb" data-a="${a}" aria-label="${l}" title="${l}" disabled><i aria-hidden="true">${ic}</i><span aria-hidden="true">${l}</span></button>`;
    return b('hundo','&#8630;','Undo')+b('hredo','&#8631;','Redo')},
  /* Undo is gray when there is nothing to undo; Redo only shows after an undo, so the bar stays short */
  paint(){for(const [a,L,l,k] of [['hundo',this.past,'Undo','Ctrl+Z'],['hredo',this.next,'Redo','Ctrl+Y']]){const b=$app.querySelector(`.top [data-a="${a}"]`);if(!b)continue;const st=L[L.length-1];
    b.disabled=!st;if(a==='hredo')b.hidden=!st;const t=st?`${l}: ${this.name(st)}`:`Nothing to ${l.toLowerCase()}`;b.setAttribute('aria-label',t);b.title=st?`${t} (${k})`:t}}};
