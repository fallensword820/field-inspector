/* ---------- Repeated comments in Edit template (Jacob 2026-12-30: "give me a way to see duplicated comments myself so i can clean them up") ----------
   A list of comments that are in the template more than once, with every copy in full, so he decides what goes. Nothing is removed on its own.
   Three lists:
   - same:  the same words in the same row (and under the same option). Capitals, punctuation and extra spaces don't count.
   - near:  almost the same words in the same row (9 of 10 words), the most alike first. The words that differ are marked.
   - other: the same words in another row or under another option of the same item. Often on purpose, so there is no "keep one" button here.
   Linked sections count once: a delete there goes to all of them, as everywhere in Edit template (shFlush). Each change is an undo step (THIST).
   Changes are in the open template only until Save template. Test: tests/repeated-comments.mjs */
const DUPC={tab:'same',shown:{},SOME:40,NEAR:.9,o:null,TABS:[['same','Same words'],['near','Almost the same'],['other','In other rows']],
  words:t=>String(t||'').toLowerCase().match(/\{\w+\}|[\p{L}\p{N}]+/gu)||[],
  /* which copy stays when he taps "Keep one": the ★ default, then a lead-in, one with a label, the most used, the first */
  best:L=>[...L].sort((a,b)=>!!b.c.def-!!a.c.def||!!b.c.lead-!!a.c.lead||!!b.c.label-!!a.c.label||(b.c.uses||0)-(a.c.uses||0)||a.ci-b.ci)[0],
  alike(a,b){if(Math.min(a.length,b.length)/Math.max(a.length,b.length)<.6||a.length<4)return 0;const m=new Map();for(const w of a)m.set(w,(m.get(w)||0)+1);let n=0;for(const w of b){const k=m.get(w);if(k){n++;m.set(w,k-1)}}return 2*n/(a.length+b.length)},
  /* {same,near,other}: lists of {s,it,L:[{c,ci}],n: linked sections it is in} */
  find(t){const out={same:[],near:[],other:[]},seen={same:new Map(),near:new Map(),other:new Map()};
    const add=(k,s,it,L)=>{const sc=L.map(x=>x.c.sc),key=sc.every(Boolean)?sc.join():null;if(key){const g=seen[k].get(key);if(g){g.n++;g.at.push(s.name);return}}const g={s,it,L,n:1,at:[s.name]};if(key)seen[k].set(key,g);out[k].push(g)};
    for(const s of t.sections||[])for(const it of s.items||[]){const keys=new Set(mgKeys(it)),by=new Map(),all=new Map();it.comments=(it.comments||[]).map(cm);
      it.comments.forEach((c,ci)=>{const W=this.words(c.t);if(!W.length)return;const mg=c.mg&&keys.has(c.mg)?c.mg:'',x={c,ci,W,w:W.join(' '),mg};if(!by.has(mg))by.set(mg,[]);by.get(mg).push(x);if(!all.has(x.w))all.set(x.w,[]);all.get(x.w).push(x)});
      for(const L of by.values()){const m=new Map();for(const x of L)m.set(x.w,[...(m.get(x.w)||[]),x]);for(const g of m.values())if(g.length>1)add('same',s,it,g);
        const one=[...m.values()].map(g=>g[0]),used=new Set();one.forEach((x,i)=>{if(used.has(x))return;const g=[x];let v=1;for(let k=i+1;k<one.length;k++){const q=used.has(one[k])?0:this.alike(x.W,one[k].W);if(q>=this.NEAR){g.push(one[k]);used.add(one[k]);v=Math.min(v,q)}}g.v=v;if(g.length>1)add('near',s,it,g)})}
      for(const g of all.values()){const f=g.filter((x,i)=>g.findIndex(y=>y.mg===x.mg)===i);if(f.length>1)add('other',s,it,f)}}
    out.near.sort((a,b)=>b.L.v-a.L.v);return out},
  /* the comment's words, the ones that are not in the other copy marked */
  text(c,o){if(!o)return esc(c.t);const m=new Map();for(const w of this.words(o.t))m.set(w,(m.get(w)||0)+1);
    return String(c.t).split(/(\{\w+\}|[\p{L}\p{N}]+)/u).map((p,i)=>{if(i%2===0)return esc(p);const k=m.get(p.toLowerCase())||0;if(k){m.set(p.toLowerCase(),k-1);return esc(p)}return `<mark>${esc(p)}</mark>`}).join('')},
  /* names for the lists: how many comments could go */
  extra:G=>G.reduce((n,g)=>n+g.L.length-1,0),
  html(){const F=this.F,G=F[this.tab],k=this.tab,lim=this.shown[k]||this.SOME,LB=labelsOf(S.tpl);
    const say={same:'The same words more than once in the same row. You only need one of each.',near:'Almost the same words in the same row. The words that differ are marked.',other:'The same words in more than one row of an item. This can be on purpose, so look before you delete.'}[k];
    const row=(g,x)=>{const mg=x.c.mg&&mgKeys(g.it).includes(x.c.mg)?mgName(g.it,x.c.mg):mgKeys(g.it).length?'General comments':'';return mg};
    const line=(g,gi,x,xi,keep)=>{const l=LB.find(y=>y.k===x.c.label),T=[k==='other'&&row(g,x),x===keep&&'Stays',x.c.def&&'&#9733; Default',x.c.lead&&'Lead-in',l&&esc(l.name),x.c.uses?`Used ${x.c.uses} time${x.c.uses===1?'':'s'}`:''].filter(Boolean);
      return `<div class="dupl${x===keep?' keep':''}"><div class="grow"><div class="ctext" style="${styleCSS(x.c)}">${this.text(x.c,k==='near'&&(xi?g.L[0].c:g.L[1].c))}</div>${T.length?`<div class="dupt">${T.map((y,i)=>`<span${y==='Stays'?' class="ok"':''}>${k==='other'&&!i?esc(y):y}</span>`).join('')}</div>`:''}</div>
        <span class="dupb"><button type="button" class="btn small" data-dgo="${gi}:${xi}" aria-label="Show this comment in the template">Show</button><button type="button" class="mini" data-ddel="${gi}:${xi}" data-x2="this comment" title="Tap twice to delete" aria-label="Delete this comment (tap twice)">&times;</button></span></div>`};
    const more=G.length-lim,n=this.extra(G);
    return `<div class="seg" role="group" aria-label="Which list">${this.TABS.map(([v,l])=>`<button type="button" class="${v===k?'on':''}" data-dtab="${v}" aria-pressed="${v===k}">${l}<br><small>${F[v].length}</small></button>`).join('')}</div>
     <div class="muted" style="font-size:14px">${say}</div>
     ${k==='same'&&n?`<button type="button" class="btn" data-dall>Keep one of each, delete the other ${n}</button>`:''}
     ${G.slice(0,lim).map((g,gi)=>{const keep=k==='same'?this.best(g.L):null,rn=k==='other'?'':row(g,g.L[0]);
       return `<div class="dupg"><div class="duph"><b>${esc(g.s.name)} &rsaquo; ${esc(g.it.name)}${rn?` &rsaquo; ${esc(rn)}`:''}</b>${g.n>1?`<div class="muted">&#128279; Linked: the same in ${g.n} places. A delete changes all of them.</div>`:''}</div>${g.L.map((x,xi)=>line(g,gi,x,xi,keep)).join('')}${k==='same'?`<button type="button" class="btn small" data-dkeep="${gi}">Keep one, delete the other${g.L.length>2?' '+(g.L.length-1):''}</button>`:''}</div>`}).join('')}
     ${more>0?`<button type="button" class="btn" data-dmore>Show ${Math.min(more,this.SOME)} more</button>`:''}
     ${G.length?'':'<div class="card" style="text-align:center"><b>&#10003; Nothing here</b></div>'}`},
  draw(top){const o=this.o;if(!o)return;this.F=this.find(S.tpl);const b=o.querySelector('.dupbody'),y=b.scrollTop;b.innerHTML=this.html();b.scrollTop=top?0:y;this.foot()},
  foot(){const o=this.o;if(!o)return;const n=this.n;o.querySelector('.dupsay').textContent=n?`${n} deleted${this.hitLink()?', counting linked sections':''}. Tap Save template when you are done.`:'';o.querySelector('[data-dundo]').hidden=!this.steps.length},
  hitLink(){return [...this.hit].some(shLinked)},
  /* take comments out of one item; what they were used is added to the one that stays */
  cut(g,L,keep){if(keep)keep.c.uses=(keep.c.uses||0)+L.reduce((n,x)=>n+(x.c.uses||0),0);const X=new Set(L.map(x=>x.c));g.it.comments=g.it.comments.filter(c=>!X.has(c));this.hit.add(g.it)},
  step(fn){THIST.note();const was=THIST.past.length,n=this.n,all=()=>S.tpl.sections.reduce((k,s)=>k+s.items.reduce((q,i)=>q+(i.comments||[]).length,0),0),n0=all();fn();shFlush();this.n+=n0-all();/* linked sections included */THIST.note();const st=THIST.past[THIST.past.length-1];if(st&&THIST.past.length>=was)this.steps.push({st,n:this.n-n});document.querySelectorAll('.undobar').forEach(e=>e.remove());this.draw()},
  async undo(){const x=this.steps.pop();if(!x)return;if(THIST.past[THIST.past.length-1]!==x.st){this.steps=[];this.foot();toast('Use the undo arrow at the top of the screen for that');return}
    const l=S.openCmt;await THIST.go(true);S.openCmt=l;this.n-=x.n;this.all=true;this.draw()},
  async close(){const o=this.o;if(!o)return;this.o=null;o.remove();document.removeEventListener('keydown',this.key,true);if(!this.hit.size&&!this.all)return;
    shMemo=null;if(S.view==='tpl')await rerender();if(this.n)toast(`${this.n} repeated comment${this.n===1?'':'s'} deleted. Tap Save template to keep it.`)},
  /* to the comment itself in Edit template */
  async show(g,x){const id=g.it.id,c=x.c;await this.close();const si=S.tpl.sections.findIndex(s=>s.items.some(i=>i.id===id)),ii=si<0?-1:S.tpl.sections[si].items.findIndex(i=>i.id===id),it=ii<0?null:S.tpl.sections[si].items[ii],ci=it?it.comments.indexOf(c):-1;if(ci<0)return;
    TLITE.all();const was=S.openCmt,k=si+':'+ii;S.openAt=null;S.openCmt=k;await tiPatch(...new Set([was,k].filter(Boolean)));
    const ta=document.getElementById(`tc_${id}_${ci}`),box=ta&&ta.closest('.tcbox');if(!box)return;const sec=ta.closest('.edsec');if(sec&&sec.classList.contains('shut'))edShutToggle(sec);
    for(let d=box.parentElement.closest('details');d;d=d.parentElement.closest('details'))d.open=true;TCQ.show(ta);box.scrollIntoView({block:'center'});box.classList.add('flash');setTimeout(()=>box.classList.remove('flash'),1300)},
  open(){if(this.o||!S.tpl||S.tpl.locked)return;shFlush();this.n=0;this.steps=[];this.hit=new Set();this.all=false;const o=this.o=document.createElement('div');o.className='overlay';
    o.innerHTML=`<div class="dialog dupdlg" role="dialog" aria-modal="true" aria-label="Repeated comments"><b style="font-size:18px">Repeated comments</b><div class="dupbody"></div><div class="dupfoot"><span class="dupsay muted grow" role="status"></span><button type="button" class="btn" data-dundo hidden>&#8630; Undo</button><button type="button" class="btn primary" data-ddone>Done</button></div></div>`;
    o.addEventListener('click',async e=>{if(e.target===o)return this.close();const b=e.target.closest('button');if(!b)return;const D=b.dataset,G=this.F[this.tab],at=v=>{const [a,c]=v.split(':').map(Number);return [G[a],G[a].L[c]]};
      if('ddone' in D)return this.close();if('dundo' in D)return this.undo();if(D.dtab){this.tab=D.dtab;return this.draw(true)}
      if('dmore' in D){this.shown[this.tab]=(this.shown[this.tab]||this.SOME)+this.SOME;return this.draw()}
      if(D.dgo)return this.show(...at(D.dgo));
      if(D.ddel){const [g,x]=at(D.ddel),rest=g.L.filter(y=>y!==x);return this.step(()=>this.cut(g,[x],this.tab==='same'?this.best(rest):null))}
      if(D.dkeep){const g=G[+D.dkeep],k=this.best(g.L);return this.step(()=>this.cut(g,g.L.filter(y=>y!==k),k))}
      if('dall' in D){const n=this.extra(G);if(!(await ask(`Keep one of each and delete the other ${n} repeated comment${n===1?'':'s'}? The one marked "Stays" is kept. Undo brings them back.`,'Delete them')))return;
        this.step(()=>{for(const g of G){const k=this.best(g.L);this.cut(g,g.L.filter(y=>y!==k),k)}})}});
    this.key=e=>{if(e.key==='Escape'&&this.o&&[...document.querySelectorAll('.overlay')].pop()===this.o){e.preventDefault();e.stopPropagation();this.close()}};document.addEventListener('keydown',this.key,true);
    document.body.appendChild(o);this.draw(true);o.querySelector('[data-ddone]').focus({preventScroll:true})}};
