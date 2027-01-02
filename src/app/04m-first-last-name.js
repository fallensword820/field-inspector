/* ---------- First and last name in their own boxes for clients (Jacob 2026-12-28) and agents (2027-01-02) ----------
   Bookings, quotes, client cards, the inspection, the paste box and in-person signing show two boxes, but the record still keeps ONE text, the
   name ("Pat Example"). So reports, agreements, invoices, emails, search and exports need no change, old records need no conversion, and a
   device that still runs an older version reads and writes the same field. Agents: "Jane Doe, Realtor" keeps the title with the last name.
   people() splits that text, join() makes it. A company, trust or estate goes in the Last name box whole. Two people with different last names
   ("Jon Example and Sue Sample", as an inspection has them) get a line each.
   Only when the split typed by hand is not the one people() would guess ("Maria | Garcia Lopez") is the last name kept, in OFF.lnames
   {whole name in small letters: last name}, which syncs with the office settings. '' = that name is a first name only.
   The real box is a hidden input (data-j, data-info, data-ct...). The visible ones (data-flk) only write to it, so every listener for it works as before. */
const FLN={
  tmp:new Map(),pend:null,d:'',
  key:s=>String(s||'').replace(/\s+/g,' ').trim().toLowerCase(),
  hint(name){const k=this.key(name);if(!k)return undefined;if(this.tmp.has(k)){const v=this.tmp.get(k);return v===null?undefined:v}
    const L=typeof OFF!=='undefined'&&OFF&&OFF.lnames;return L&&Object.hasOwn(L,k)&&typeof L[k]==='string'?L[k]:undefined},
  /* "Realtor" behind a name is a title, like Jr. */
  tail:k=>NSORT.tail.test(k)||k==='realtor',
  co(s){const w=s.split(' ');return /^\d/.test(s)||w.some((x,i)=>i&&NSORT.k(x)!=='realtor'&&NSORT.co.test(NSORT.k(x)))},
  AND:/(?:\band|[&+])$/i,
  /* one client's text to [first, last]; the two always make the same text again */
  cut(s,raw){const h=raw?undefined:this.hint(s);
    if(h==='')return [s,''];if(h){const l=s.toLowerCase(),e=h.toLowerCase();if(l===e)return ['',s];if(l.endsWith(' '+e))return [s.slice(0,-e.length-1),s.slice(-e.length)]}
    if(this.co(s))return ['',s];
    {const t=s.match(/^(\S+ .*?\S)(,? realtor\W*)$/i);if(t){const r=this.cut(t[1],true);return r[1]?[r[0],r[1]+t[2]]:[s,'']}}
    const w=s.split(' ');if(w.length<2)return [s,''];
    const L=NSORT.last(s,true).split(' ');let i=w.length-L.length;while(i>=0&&w.slice(i,i+L.length).join(' ').replace(/,$/,'')!==L.join(' '))i--;
    if(i<0||(i&&this.AND.test(w[i-1])))return [s,''];/* "John and Mary": first names only */
    return [w.slice(0,i).join(' '),w.slice(i).join(' ')]},
  /* the whole text to {rows:[[first,last]...], seps:[what stood between them]} */
  people(v,raw){const s=String(v??'').replace(/\s+/g,' ').trim(),one=r=>({rows:[r],seps:[]});if(!s)return one(['','']);
    if(!raw&&this.hint(s)!==undefined)return one(this.cut(s));
    const and=/\sand\s/i.test(s);if(this.co(s)&&!and)return one(['',s]);
    const m=!and&&s.match(/^([^,;&+/]+),\s*([^,;&+/]+)$/),k=x=>NSORT.k(x.split(' ')[0]);
    if(m&&!this.tail(k(m[2]))&&(!/\s/.test(m[1])||NSORT.pre.test(k(m[1]))))return one([m[2],m[1]]);/* "Smith, John" */
    const T=s.split(/(\s*[,;/&+]\s*|\s+and\s+)/i),names=[],seps=[];let cur=T[0],seg=T[0];
    const full=()=>{if(this.co(cur))return true;const w=seg.split(' ').filter(x=>NSORT.k(x)&&!NSORT.title.test(NSORT.k(x))&&!this.tail(NSORT.k(x)));return w.length>1&&NSORT.k(w[w.length-1]).length>1};
    for(let i=1;i<T.length;i+=2){const n=T[i+1];if(!n)cur+=T[i];else if(this.tail(k(n))||!full()){cur+=T[i]+n;if(!this.tail(k(n)))seg=n}else{names.push(cur);seps.push(T[i]);cur=seg=n}}
    names.push(cur);return {rows:names.map(n=>this.cut(n,raw)),seps}},
  name:r=>r.map(x=>String(x).replace(/\s+/g,' ').trim()).filter(Boolean).join(' '),
  join(rows,seps=[]){const n=rows.map(this.name).filter(Boolean);return n.length===seps.length+1?n.map((x,i)=>(i?seps[i-1]:'')+x).join(''):andList(n)},
  /* which last names must be kept because the guess would be another one: [[name, last name or null = the guess is right]] */
  learn(rows){const R=rows.map(r=>r.map(x=>String(x).replace(/\s+/g,' ').trim())).filter(r=>r[0]||r[1]),same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
    return R.map(r=>{const n=this.name(r),g=R.length===1?this.people(n,true).rows:[this.cut(n,true)];return [this.key(n),g.length===1&&same(g[0],r)?null:r[1]]})},
  async save(list){const L={...(OFF.lnames||{})};let ch=false;for(const [k,l] of list||[]){if(l===null?Object.hasOwn(L,k):L[k]!==l){if(l===null)delete L[k];else L[k]=l;ch=true}this.tmp.set(k,l)}
    if(!ch)return;OFF.lnames=L;await DB.put('settings',OFF,undefined,true);OS.soon()},
  flush(){const p=this.pend;this.pend=null;if(p)this.save(p).catch(e=>console.warn('last names',e))},
  /* o: id, pre ('Client ' in front of the labels), add (a button for one more client), bare (inside another label), mark (yellow while empty), ag (an agent: no "or company"), find (typing looks up saved people) */
  html(v,attr,o={}){const P=this.people(v),b=['pre','add','bare','mark','ag','find'].filter(k=>o[k]).map(k=>k==='pre'?`data-pre="${esc(o.pre)}"`:`data-${k}`).join(' ');
    return `<div class="fln" data-flb="${esc(S.view+':'+((S.view==='info'||S.view==='agree'?S.insp:S.view==='new'?null:S.view==='contact'?(S.contact||{}).r:S.job)||{id:''}).id+':'+attr)}" ${b}><input type="hidden"${o.id?` id="${o.id}"`:''} ${attr} value="${esc(v||'')}">
     <div class="flrs">${this.rows(P.rows,o,attr)}</div>${o.add?'<button type="button" class="linkbtn fladd" data-fladd>+ Add another client</button>':''}</div>`},
  rows(R,o,attr){const none=o.mark&&!R.some(r=>r[0]||r[1]);
    return R.map((r,i)=>`<div class="flr">${['First name','Last name'].map((l,k)=>{const n=i+1>1?(o.pre?o.pre+(i+1)+' ':''):o.pre||'',t=n?n+l.toLowerCase():l+(i?' '+(i+1):''),
      /* first data- attribute on purpose: a redraw puts half-typed text back by it (typingNow) */
      box=`<input type="text" data-flr="${esc(S.view+':'+attr.replace(/"/g,'')+':'+i+':'+k)}" data-flk="${k}" class="${none?'blank':''}" value="${esc(r[k])}"${k?o.ag?'':' placeholder="or company"':o.find&&!i?' placeholder="Type to search"':''}${o.bare?` aria-label="${t}"`:''} autocomplete="off" autocapitalize="words">`;
      return o.bare?`<span class="f"><span class="muted">${t}</span>${box}</span>`:`<label class="f">${t}${box}</label>`}).join('')}</div>`).join('')},
  opt:b=>({pre:b.dataset.pre,bare:b.dataset.bare!==undefined,mark:b.dataset.mark!==undefined,ag:b.dataset.ag!==undefined,find:b.dataset.find!==undefined}),
  hid:b=>b.querySelector('input[type="hidden"]'),
  read:b=>[...b.querySelectorAll('.flr')].map(r=>[...r.querySelectorAll('[data-flk]')].map(x=>x.value)),
  attr:h=>[...h.attributes].filter(a=>a.name.startsWith('data-')&&a.name!=='data-cpk').map(a=>`${a.name}="${a.value}"`).join(' '),
  /* the boxes again from the kept text (after undo, a saved client or a paste) */
  paint(h){const b=h&&h.closest('.fln');if(b)b.querySelector('.flrs').innerHTML=this.rows(this.people(h.value).rows,this.opt(b),this.attr(h))},
  write(b,cpk){const h=this.hid(b),R=this.read(b),v=this.join(R,this.people(h.value).seps);this.pend=this.learn(R);for(const [k,l] of this.pend)this.tmp.set(k,l);
    if(b.dataset.mark!==undefined)for(const x of b.querySelectorAll('[data-flk]'))x.classList.toggle('blank',!v);
    this.d=b.dataset.flb;h.dataset.cpk='fln-'+cpk;/* each box is its own undo step */h.value=v;h.dispatchEvent(new Event('input',{bubbles:true}));
    if(h.dataset.info==='client'){const r=document.getElementById('fo_client');if(r)r.innerHTML=chipRow('client',v);clearTimeout(S.clT);S.clT=setTimeout(()=>clientSugg(h.value),150)}},
  /* the box to type in for a hidden one */
  at(el){const b=el&&el.type==='hidden'&&el.closest('.fln');return b?b.querySelector('[data-flk]'):el}
};
/* Typing in one of the boxes is passed on as typing in the real one. Caught on window, before the undo steps see it, so it counts once. */
for(const ev of ['input','change'])addEventListener(ev,e=>{const t=e.target,b=t&&t.dataset&&t.dataset.flk!==undefined&&t.closest('.fln');if(!b)return;e.stopImmediatePropagation();
  if(ev==='input')FLN.write(b,t.dataset.flr)},true);
/* Done with the name (left the last of the boxes): checks like "Return client?" run once, not between first and last name */
addEventListener('focusout',e=>{const t=e.target,b=t&&t.dataset&&t.dataset.flk!==undefined&&t.closest('.fln');if(!b||b.contains(e.relatedTarget))return;FLN.flush();
  if(FLN.d!==b.dataset.flb)return;FLN.d='';setTimeout(()=>{if(b.isConnected)FLN.hid(b).dispatchEvent(new Event('change',{bubbles:true}))},0)},true);
addEventListener('pagehide',()=>FLN.flush());
/* A whole name pasted in an empty First name box is split */
addEventListener('paste',e=>{const t=e.target,b=t&&t.dataset&&t.dataset.flk!==undefined&&t.closest('.fln');if(!b||FLN.hid(b).value.trim())return;
  const v=((e.clipboardData&&e.clipboardData.getData('text'))||'').replace(/\s+/g,' ').trim();if(!v||v.length>120||!v.includes(' '))return;
  e.preventDefault();const h=FLN.hid(b);h.value=v;FLN.paint(h);FLN.write(b,'paste'+Date.now());const L=b.querySelectorAll('[data-flk]');L[L.length-1].focus()},true);
addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('[data-fladd]');if(!a)return;const b=a.closest('.fln'),R=FLN.read(b),h=FLN.hid(b);
  let i=R.findIndex(r=>!r[0].trim()&&!r[1].trim());if(i<0){i=R.length;b.querySelector('.flrs').innerHTML=FLN.rows([...R,['','']],FLN.opt(b),FLN.attr(h))}
  b.querySelectorAll('.flr')[i].querySelector('[data-flk]').focus()});
