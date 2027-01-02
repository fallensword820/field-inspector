/* ---------- Undo and redo in an inspection (Jacob 2026-12-23) ----------
   ↶ and ↷ in the top bar of the inspection screens and Proofread & edit take back (or put back) the last changes, one at a time.
   Every save of the open inspection goes through saveInsp, which calls HIST.note(): the inspection is compared piece by piece (each
   item, each section's own settings, each property field) with how it was before, and only the pieces that changed are kept as a step.
   A step puts back only its own pieces, so work that came in from another device in the meantime is not touched.
   Typing in one box is one step until a pause. Steps last while the inspection is open in the app; History keeps older versions.
   Not covered on purpose: the agreement and its signature, what was emailed, and hand-off. A change that also went into the template (Save to template,
   a new option, the ★) is taken back there too. */
const HIST={past:[],next:[],MAX:60,obj:null,cur:null,tk:null,tpl:false,busy:false,
  VIEWS:['insp','sec','info','docs','proof','report','npma'],TOP:['notes','cover','docs','phsz','split','npma','radon','units','infoOff'],
  /* What the steps are about, and how it is saved. Edit template has its own (THIST, below). */
  root:()=>S.insp,tops(){return this.TOP},save:()=>saveInsp(),tail:st=>st.tpl&&!st.ltOk?'. The template keeps its change.':'',
  /* The inspection as a map of small pieces. null = ids are missing or repeated (a very old record), then there is no undo. */
  pieces(i){const M=new Map(),old=this.cur,put=(k,v)=>{if(M.has(k))return false;const j=JSON.stringify(v);if(j!==undefined)M.set(k,old&&old.get(k)===j?old.get(k):j);return true};
    for(const k of this.tops(i))put('t:'+k,i[k]);for(const k of Object.keys(i.info||{}))put('f:'+k,i.info[k]);
    put('o',i.sections.map(s=>s.id));
    for(const s of i.sections){const items=s.items;if(!s.id||!put('s:'+s.id,{...s,items:items.map(x=>x.id)}))return null;
      for(const it of items)if(!it.id||!put(`i:${s.id}/${it.id}`,it))return null}
    return M},
  /* A different inspection was opened, or this one was replaced by a synced copy: start comparing from how it is now */
  look(){const i=this.root();if(i!==this.obj){if(!i||!this.obj||i.id!==this.obj.id){this.past=[];this.next=[]}this.obj=i;this.cur=i?this.pieces(i):null;this.tk=null;this.tpl=false}this.paint()},
  add(st){this.past.push(st);if(this.past.length>this.MAX)this.past.shift();this.next=[];this.paint()},
  note(){const i=this.root();if(!i||this.busy)return;if(i!==this.obj)return this.look();
    const tk=this.tk,tpl=this.tpl;this.tk=null;this.tpl=false;if(!this.cur)return;const M=this.pieces(i);if(!M){this.cur=null;this.past=[];this.next=[];return this.paint()}
    const ch=new Map();for(const k of new Set([...this.cur.keys(),...M.keys()]))if(this.cur.get(k)!==M.get(k))ch.set(k,[this.cur.get(k),M.get(k)]);
    this.cur=M;if(!ch.size)return;
    const l=this.past[this.past.length-1];
    if(tk&&l&&l.tk===tk&&!this.next.length&&Date.now()-l.t<4000){for(const [k,[b,a]] of ch)if(l.ch.has(k))l.ch.get(k)[1]=a;else l.ch.set(k,[b,a]);l.t=Date.now();
      if([...l.ch.values()].every(([b,a])=>b===a))this.past.pop();return this.paint()}
    this.add({ch,tk,tpl,t:Date.now(),lt:tpl&&this===HIST?LHIST.past.find(x=>x.g===LHIST.G&&x.e.some(e=>e.s==='templates'))||null:null})},
  /* A photo that was turned or marked up: the picture itself changed, not the inspection. rec = the photo as it was */
  photo(pid,rec,what){if(!S.insp)return;this.note();this.add({ch:new Map(),ph:{pid,rec},what,t:Date.now()})},
  /* What a step did, in plain words */
  name(st){if(st.what)return st.what;const J=x=>x===undefined?undefined:JSON.parse(x),K=[...st.ch.keys()],val=k=>st.ch.get(k).map(J);
    if(K.includes('o')){const [b,a]=val('o'),nm=(id,x)=>(J((st.ch.get('s:'+id)||[])[x])||{}).name||'Section',n=a.find(x=>!b.includes(x)),g=b.find(x=>!a.includes(x));
      return n?nm(n,1)+' added':g?nm(g,0)+' removed':'Sections moved'}
    const T={notes:'General notes',cover:'Cover photo',docs:'Documents',phsz:'Photo size',split:'Fill pages',npma:'NPMA-33 form',radon:'Radon test',units:'Units'};
    const txt=x=>JSON.stringify([x.name,x.rating,x.picked,x.notes,x.photos,x.mat,x.msel,x.loc,x.matName,x.xrows,x.cna,x.cnb,x.off,(x.mrows||[]).map(r=>[r.id,r.name])]),seen=K.filter(k=>k[0]==='i').map(k=>[k,...val(k)]);
    const vis=seen.filter(([,b,a])=>!b||!a||txt(b)!==txt(a));
    if(vis.length>1){const same=vis.every(([,b,a])=>b&&a&&(b.photos||[]).length!==(a.photos||[]).length);return same&&vis.length===2?'Photo moved':vis.length+' items changed'}
    if(vis.length){const [,b,a]=vis[0],n=x=>(x||[]).length,I=(a||b).name||'Item',e=(x,y)=>JSON.stringify(x||'')===JSON.stringify(y||'');
      const rw=(x,y)=>(x.mrows||[]).find(r=>!(y.mrows||[]).some(q=>q.id===r.id)),up=b&&a&&rw(a,b),down=b&&a&&rw(b,a);
      const w=!b?'item added':!a?'item removed':!!a.off!==!!b.off?(a.off?'left out of the report':'back in the report'):n(a.xrows)>n(b.xrows)?((down||{name:b.matName}).name||'row')+' removed':up&&up.of?up.name+' added':n(a.photos)>n(b.photos)?'photo added':n(a.photos)<n(b.photos)?'photo removed':!e(a.photos,b.photos)?'photos moved':
        n(a.cna)>n(b.cna)||n(a.cnb)<n(b.cnb)?'comments not needed':(n(a.cna)<n(b.cna)||n(a.cnb)>n(b.cnb))&&n(a.picked)<=n(b.picked)?'comments needed again':!e(a.rating,b.rating)?'rating changed':!e(a.mat,b.mat)||!e(a.msel,b.msel)?'choice changed':!e(a.loc,b.loc)?'location changed':n(a.picked)>n(b.picked)?'comment added':n(a.picked)<n(b.picked)?'comment removed':
        !e(a.picked,b.picked)?'comment changed':!e(a.notes,b.notes)?'notes changed':e(a.name,b.name)?'row renamed':'renamed';return I+': '+w}
    const f=K.filter(k=>k[0]==='f');if(f.length)return f.length>1?'Property & client changed':((FMAP[f[0].slice(2)]||{}).l||'Property & client')+' changed';
    const t=K.find(k=>k[0]==='t');if(t==='t:infoOff')return INFX.step(...val(t));if(t)return (T[t.slice(2)]||'Inspection')+' changed';
    const s=K.find(k=>k[0]==='s');if(s){const [b,a]=val(s),p=x=>JSON.stringify([x.photos,x.hphoto,x.hpL,x.hpR]);return ((a||b||{}).name||'Section')+': '+(b&&a&&b.name!==a.name?'renamed':b&&a&&p(b)!==p(a)?'photos changed':b&&a&&!b.phOwn!==!a.phOwn?'photos on their own page '+(a.phOwn?'on':'off'):'section changed')}
    return seen.length?((seen[0][1]||seen[0][2]).name||'Item')+': comment list changed':'Change'},
  /* Puts pieces into the open inspection. Objects that did not change stay the same ones. */
  set(P){const i=this.root(),J=k=>JSON.parse(P.get(k)),fill=(o,v)=>{for(const k of Object.keys(o))delete o[k];return Object.assign(o,v)};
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
    const was=S.insp&&this===HIST?inspPhotoIds(S.insp):null;this.set(new Map([...st.ch].map(([k,v])=>[k,v[x]])));this.cur=this.pieces(this.root());if(was)await this.photos(was);
    st.ltOk=false;if(st.lt&&!st.star)st.ltOk=await this.withTpl(st.lt,back);
    from.pop();st.ut=Date.now();to.push(st);return st},
  /* the change also went into the template: take that back too */
  async withTpl(lt,back){const A=back?LHIST.past:LHIST.next,B=back?LHIST.next:LHIST.past,k=A.indexOf(lt);if(k<0)return false;
    try{LHIST.busy=true;const ok=await LHIST.apply(lt,back);A.splice(k,1);lt.ut=Date.now();B.push(lt);return ok}catch(e){return false}finally{LHIST.busy=false}},
  async photos(was){
    /* Photos that come back are taken out of Recently deleted; ones that go away are put there */
    await BIN.photosBack(S.insp);const now=inspPhotoIds(S.insp);for(const p of was)if(!now.has(p)&&!String(S.insp.id).startsWith('tst-'))await DB.del('photos',p);},
  /* back = undo, else redo. upTo = undo up to and including that step (the Undo button in the message bar) */
  async go(back,upTo){if(this.busy||!this.root()||!this.can())return;this.note();if(!(back?this.past:this.next).length||!this.cur)return;
    document.querySelectorAll('.undobar').forEach(e=>e.remove());const ae=document.activeElement,key=ae&&ae.dataset&&ae.dataset.a;if(ae&&ae.blur)ae.blur();
    const sid=this.where();let st=null,err=null;this.busy=true;
    try{do{st=await this.step(back)}while(upTo&&st&&st!==upTo&&this.past.length);await this.save()}catch(e){err=e}finally{this.busy=false}
    if(!st&&err){await rerender();toast('Could not undo: '+(err.message||err));return}
    await this.showAt(st,sid);this.paint();if(key==='hundo'||key==='hredo'){const b=$app.querySelector(`[data-a="${key}"]`);if(b&&!b.disabled)b.focus({preventScroll:true})}
    if(err)throw err;if(!upTo)toast(`${back?'Undone':'Redone'}: ${this.name(st)}${this.tail(st)}`)},
  where(){return (S.insp.sections[S.sec]||{}).id},
  /* Go to what changed, when it is on this kind of screen */
  async showAt(st,sid){const L=S.insp.sections,IK=[...st.ch.keys()].filter(k=>k[0]==='i'),ik=IK.find(k=>k.startsWith('i:'+sid+'/'))||IK[0],[ks,ki]=ik?ik.slice(2).split('/'):[],pid=st.ph&&st.ph.pid,own=pid?(()=>{for(const s of L)for(const it of s.items)if((it.photos||[]).includes(pid))return [s.id,it.id];return []})():[ks,ki];
    if(S.view==='sec'){const at=L.findIndex(s=>s.id===own[0]),same=L.findIndex(s=>s.id===sid);
      if(at>=0)S.sec=at;else if(same>=0)S.sec=same;else{S.sec=0;back();return}}
    if(S.view==='proof')S.pfY=scrollY;await rerender();if(S.view==='proof')await S.pfP;if(!own[1])return;
    const el=S.view==='sec'?document.getElementById('it_'+own[1]):S.view==='proof'?document.querySelector(`#pfsheet [data-k="${CSS.escape(own[1])}"],#pfsheet [data-k^="${CSS.escape(own[1])}:"]`):null;if(!el)return;
    if(S.view==='sec')itFold(findItem(own[1]),false);
    const r=el.getBoundingClientRect();if(r.bottom<110||r.top>innerHeight-60)scrollBy(0,r.top-Math.min(150,innerHeight/4));
    if(S.view==='sec'){el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),1300)}},
  can(){return !hoOut(S.insp)},
  on(){return this.VIEWS.includes(S.view)&&!!S.insp&&!hoOut(S.insp)},
  /* The buttons and which steps they use: UR in 04g-undo-everywhere.js */
  paint(){UR.paint()}};
/* ---------- Undo and redo in Edit template (Jacob 2026-12-23) ----------
   The same buttons and steps, for the open template. The editor changes the template in many places and only saves on Save template, so the
   steps are found by comparing: shortly after each tap or typing pause, and right before the next tap. A change that reached linked
   sections (shared comments, rows, items) is one step and is taken back everywhere. Undo changes the open template only; Save template keeps it.
   Steps stay after a save, so a delete that was already saved can be undone too. They end when another template is opened, or when this one
   is opened again and is no longer how it was left (Don't save, or a newer copy from another device).
   Not covered: the Report design screen, which has its own Save. */
const THIST={__proto__:HIST,past:[],next:[],obj:null,cur:null,tk:null,busy:false,dirty:false,away:false,timer:null,whole:false,
  root:()=>S.tpl,save(){},tail:()=>isDirty()?'. Tap Save template to keep it.':'',on:()=>S.view==='tpl'&&!!S.tpl&&!S.tpl.locked,can(){return this.on()},
  SKIP:new Set(['id','sections','updatedAt','createdAt','locked','masterId','_u','_by','_base']),tops(t){return Object.keys(t).filter(k=>!this.SKIP.has(k))},
  /* A template with missing or repeated ids is kept as one piece */
  pieces(t){let M=HIST.pieces.call(this,t);const whole=!M;if(whole){M=new Map(this.tops(t).map(k=>['t:'+k,JSON.stringify(t[k])]));M.set('t:sections',JSON.stringify(t.sections))}
    if(whole!==this.whole){this.whole=whole;this.past=[];this.next=[]}return M},
  set(P){if(!this.whole)HIST.set.call(this,P);else for(const [k,v] of P){if(v===undefined)delete S.tpl[k.slice(2)];else S.tpl[k.slice(2)]=JSON.parse(v)}
    /* what came back is not a change to send to the linked sections: they were put back too */
    shMemo=null;for(const {it} of shItems(S.tpl.sections))SHSNAP.set(it,shSnap(it))},
  look(){if(S.view!=='tpl'){this.away=true;return}const t=S.tpl;if(!t)return;
    if(t!==this.obj){const same=this.obj&&t.id===this.obj.id,old=this.cur;if(!same)this.cur=null;const M=this.pieces(t);
      if(!same||!old||old.size!==M.size||[...M].some(([k,v])=>old.get(k)!==v)){this.past=[];this.next=[]}this.obj=t;this.cur=M;this.dirty=false;this.tk=null}
    else if(this.away){this.cur=this.pieces(t);this.dirty=false}
    else this.soon(300);
    this.away=false;this.paint()},
  soon(ms){this.dirty=true;clearTimeout(this.timer);this.timer=setTimeout(()=>this.note(),ms)},
  note(){clearTimeout(this.timer);if(this.busy||!this.on()||this.away||S.tpl!==this.obj)return;this.dirty=false;shFlush();const l=this.past[this.past.length-1],n=this.past.length;HIST.note.call(this);
    const st=this.past[this.past.length-1];if(!st||(st===l&&this.past.length===n))return;st.at=this.where();
    /* a delete also gets the Undo message for 8 seconds */
    if(!st.tk&&/ removed( in \d+ sections)?$/.test(this.name(st)))UNDO.show(this.name(st),()=>{if(this.past.includes(st)&&this.on())return this.go(true,st);throw new Error('open the template first')})},
  /* the item whose comments are open */
  where(){const [si,ii]=String(S.openCmt||'').split(':');const s=S.openCmt&&S.tpl.sections[+si],it=s&&s.items[+ii];return it?s.id+'/'+it.id:''},
  main(st){const K=[...st.ch.keys()].filter(k=>k[0]==='i'),at='i:'+st.at;return K.includes(at)?at:K[0]},
  name(st){const J=x=>x===undefined?undefined:JSON.parse(x),K=[...st.ch.keys()],val=k=>st.ch.get(k).map(J),e=(x,y)=>JSON.stringify(x)===JSON.stringify(y),n=x=>(x||[]).length;
    if(K.includes('o')){const [b,a]=val('o'),nm=(id,x)=>(J((st.ch.get('s:'+id)||[])[x])||{}).name||'Section',p=a.find(x=>!b.includes(x)),g=b.find(x=>!a.includes(x));
      return p?nm(p,1)+' section added':g?nm(g,0)+' section removed':'Sections moved'}
    const I=K.filter(k=>k[0]==='i'),m=this.main(st);
    if(m){const V=I.map(val),[b,a]=val(m),gone=V.filter(([b,a])=>!a).length,came=V.filter(([b,a])=>!b).length,sid=m.slice(2).split('/')[0],sec=(S.tpl.sections.find(s=>s.id===sid)||{}).name||'',many=k=>k>1?` in ${k} sections`:'';
      if(gone&&came&&I.length===2)return ((V.find(([b])=>b)||[])[0].name||'Item')+' moved';
      const x=a||b,nm=(sec?sec+', ':'')+(x.name||'item');if(gone&&!came)return `${nm} removed`+many(gone);if(came&&!gone)return `${nm} added`+many(came);
      const w=!e(b.name,a.name)?'renamed':n(a.mrows)<n(b.mrows)?'row removed':n(a.mrows)>n(b.mrows)?'row added':n(a.comments)<n(b.comments)?(k=>k>1?k+' comments removed':'comment removed')(n(b.comments)-n(a.comments)):n(a.comments)>n(b.comments)?(k=>k>1?k+' comments added':'comment added')(n(a.comments)-n(b.comments)):
        !e(a.comments,b.comments)?(e(a.comments.map(c=>c.t).sort(),b.comments.map(c=>c.t).sort())&&!e(a.comments.map(c=>c.t),b.comments.map(c=>c.t))?'comments moved':'comment changed'):!e([a.mats,a.mrows,a.matName],[b.mats,b.mrows,b.matName])?'choices changed':'settings changed';
      return `${nm}: ${w}`+many(I.length)}
    const T={name:'Template name',overview:'Overview page',design:'Heading and comment style',defStyle:'★ default style',lbls:'Comment labels',sumLbl:'Summary choices',ovTypes:'Overviews for inspection types',sections:'Template'},t=K.find(k=>k[0]==='t');if(t==='t:flds')return TFL.step(...val(t));if(t)return (T[t.slice(2)]||'Template settings')+' changed';
    const s=K.find(k=>k[0]==='s');if(!s)return 'Change';const [b,a]=val(s),p=x=>[x.hphoto,x.hpL,x.hpR,n(x.refs),n(x.links)],less=(x,y)=>['hphoto','hpL','hpR'].some(k=>y[k]&&!x[k])||n(x.refs)<n(y.refs)||n(x.links)<n(y.links);
    return ((a||b).name||'Section')+(!b||!a?': section changed':b.name!==a.name?': renamed':!e(a.items,b.items)?': items moved':!e(p(a),p(b))?(less(a,b)?': '+(n(a.refs)<n(b.refs)?'always-in-report item':n(a.links)<n(b.links)?'link':'header photo')+' removed':': photos or links changed'):': settings changed')},
  /* Redraw as little as possible (a full redraw of a big template takes 2 s on a phone), open what holds the change and go there */
  async showAt(st,was){const T=S.tpl.sections,loc=k=>{const [a,b]=k.split('/'),si=T.findIndex(s=>s.id===a),ii=si<0?-1:T[si].items.findIndex(x=>x.id===b);return ii<0?null:si+':'+ii};
    const I=[...st.ch.keys()].filter(k=>k[0]==='i'),m=this.main(st),here=m&&loc(m.slice(2)),only=I.length&&I.length===st.ch.size&&I.every(k=>!st.ch.get(k).includes(undefined));
    let ci=-1;if(here){const v=st.ch.get(m),now=JSON.stringify(T[+here.split(':')[0]].items[+here.split(':')[1]]),A=v.map(x=>x===undefined?null:JSON.parse(x)),cur=v[0]===now?A[0]:A[1],oth=v[0]===now?A[1]:A[0];
      if(cur&&oth){const L=(oth.comments||[]).map(x=>JSON.stringify(x));ci=(cur.comments||[]).findIndex(c=>{const k=L.indexOf(JSON.stringify(c));if(k<0)return true;L.splice(k,1)});
        const f=x=>JSON.stringify([x.comments,x.mats,x.mrows,x.matName,x.locs,x.fold,x.matHide,x.opt,x.mopt,x.copt,x.msna,x.csna,x.soff,x.msro,x.pcfg]);if(f(cur)!==f(oth))S.openCmt=here;else S.openCmt=was?loc(was):null}else S.openCmt=was?loc(was):null}
    else S.openCmt=was?loc(was):null;
    S.openAt=null;if(only&&I.length<=12)await tiPatch(...new Set([...I.map(k=>loc(k.slice(2))),was&&loc(was),S.openCmt].filter(Boolean)));else await rerender();shCounts();
    const sid=m?m.slice(2).split('/')[0]:([...st.ch.keys()].find(k=>k[0]==='s'&&T.some(s=>'s:'+s.id===k))||'').slice(2),box=sid&&tplSecEl(sid);if(!box)return;
    if(box.classList.contains('shut'))edShutToggle(box);
    const it=here&&T[+here.split(':')[0]].items[+here.split(':')[1]],ta=it&&ci>=0&&document.getElementById(`tc_${it.id}_${ci}`),nm=it&&document.getElementById('ti_'+it.id),el=ta?ta.closest('.tcbox'):nm?nm.closest('.tplitem'):box;
    for(let d=el.parentElement&&el.parentElement.closest('details');d;d=d.parentElement.closest('details'))d.open=true;
    if(ta)TCQ.show(ta);const list=ta&&el.closest('.tcrow');if(list)el.scrollIntoView({block:'nearest'});const q=el.getBoundingClientRect();if(q.top<tplTopY()||q.bottom>innerHeight-90)scrollBy(0,q.top-Math.max(tplTopY()+10,innerHeight/4));
    el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),1300)}};
/* Before a tap does its work: what was changed until now is its own step. After it: look again. */
document.addEventListener('click',()=>{if(!THIST.on())return;if(THIST.dirty)THIST.note();THIST.soon(300)},true);
for(const ev of ['input','change'])document.addEventListener(ev,e=>{if(!THIST.on()||THIST.busy)return;const k=(e.target||{}).id||(e.target||{}).tagName||'box';if(THIST.dirty&&THIST.tk!==k)THIST.note();if(ev==='input')THIST.tk=k;THIST.soon(400)},true);
