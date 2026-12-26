/* ---------- Page border on the report (Jacob 2026-12-26) ----------
   Set per template in Report design & layout: D.bdW = width in points ('0' = none), D.bdC = hex color. Unset = thin blue.
   PDF: a real @page border, so it prints even with "Background graphics" off. Word: page borders. Proofread & edit draws the same frame. */
const PBDR={IN:.35,W:[['0','None'],['1','Thin'],['2.25','Medium'],['4.5','Thick']],
  of(D){const w=parseFloat(D.bdW);return {w:isNaN(w)?1:Math.max(0,Math.min(6,w)),c:/^[0-9a-f]{6}$/i.test(D.bdC||'')?D.bdC:'1F5FA8'}},
  /* The text area keeps the size it has without a border: margin + padding = the old margins (.75 / .7 / .85in) */
  page(b){if(!b||!b.w)return 'margin:.75in .7in .85in;';const p=x=>`calc(${(x-this.IN).toFixed(2)}in - ${b.w}pt)`;
    return `margin:${this.IN}in;border:${b.w}pt solid #${b.c};padding:${p(.75)} ${p(.7)} ${p(.85)};`},
  /* Header and footer boxes live in the page margin; these margins move them inside the frame */
  box(b,pre,k){if(!b||!b.w)return '';const side=k==='l'?`margin-left:${(.7-this.IN).toFixed(2)}in;`:k==='r'?`margin-right:${(.7-this.IN).toFixed(2)}in;`:'';
    return (pre==='top'?`height:.75in;margin-bottom:-${(.75-this.IN).toFixed(2)}in;`:`height:.85in;margin-top:-${(.85-this.IN).toFixed(2)}in;`)+side},
  word(X,b){if(!b.w)return {};const o={style:X.BorderStyle.SINGLE,size:Math.max(2,Math.round(b.w*8)),color:b.c.toUpperCase(),space:Math.round(this.IN*72)};
    return {borders:{pageBorders:{display:X.PageBorderDisplay.ALL_PAGES,offsetFrom:X.PageBorderOffsetFrom.PAGE,zOrder:X.PageBorderZOrder.FRONT},pageBorderTop:o,pageBorderBottom:o,pageBorderLeft:o,pageBorderRight:o}}},
  /* Proofread & edit: a frame on every sheet of paper */
  proof(b,sheet,tops){if(!b||!b.w)return;const i=this.IN*96;for(const [t,h] of tops){const d=document.createElement('div');d.className='pfframe';
    d.style.cssText=`top:${t+i}px;height:${h-2*i}px;left:${i}px;right:${i}px;border:${b.w}pt solid #${b.c}`;sheet.append(d)}}};
/* ---------- Photo packs (Jacob 2026-12-26; template settings in Report design & layout) ----------
   D.phPage: photo packs on (default) or the old grid. D.phSec: the pack on the section's own page (how many photos stay with the text, and how).
   One photo more than that still stays, so no photo ends up alone on a page. The rest go on photo pages after the section, D.phPack photos per page.
   Every photo on a page gets a box of the same size. A last page with fewer photos uses the next smaller pack that holds them, so they print bigger.
   D.phTrim: trim photos to fill their box, so upright and wide photos come out exactly alike (off: the whole photo shows).
   A size picked by hand in Proofread & edit (insp.phsz) always wins. */
const PHL={W:682,PH:902,GAP:8,CAP:17,HEAD:34,ar:new Map(),
  /* key: [photos, columns, name] */
  SEC:{a1:[1,1,'1 photo'],s2:[2,1,'2 stacked'],r2:[2,2,'2 side by side'],g4:[4,2,'4 photos']},
  PACK:{1:1,2:1,3:1,4:2,6:2,8:2},
  sec(D){return this.SEC[D.phSec]||this.SEC.s2},
  max(D){return this.PACK[D.phPack]?+D.phPack:6},
  packFor(n,D){return Object.keys(this.PACK).map(Number).filter(k=>k<=this.max(D)).find(k=>k>=n)||this.max(D)},
  /* Width / height of a photo */
  ratio(u){if(this.ar.has(u))return this.ar.get(u);const p=new Promise(r=>{const i=new Image();i.onload=()=>r(i.naturalWidth/i.naturalHeight||4/3);i.onerror=()=>r(4/3);i.src=u});this.ar.set(u,p);if(this.ar.size>600)this.ar.delete(this.ar.keys().next().value);return p},
  /* Which photos of a section stay (s) and which go on photo pages (rest: [{pid,cap}]). Works on a copy; the inspection is not changed. */
  split(s,D){const own=s.photos||[],n=own.length+s.items.reduce((a,it)=>a+(it.photos||[]).length,0),keep=this.sec(D)[0];if(D.phPage===false||n<=keep+1)return {s,rest:[]};
    let left=keep;const rest=[],cut=(L,cap)=>L.filter(pid=>{if(left>0){left--;return true}rest.push({pid,cap});return false});
    const items=s.items.map(it=>(it.photos||[]).length?{...it,photos:cut(it.photos,it.name+locTxt(it)),_ph:1}:it);return {s:{...s,items,photos:cut(own,'')},rest}},
  /* Photos in order, left to right, then down. Photos sized by hand (k, in sixths of the width) share a row only with each other. */
  lines(P,cols){const R=[];for(const p of P){const l=R[R.length-1];if(l&&(p.k?l[0].k&&l.reduce((a,x)=>a+x.k,0)+p.k<=6:!l[0].k&&l.length<cols))l.push(p);else R.push([p])}return R},
  handW(p){return Math.min((this.W-(6/p.k-1)*this.GAP)*p.k/6,595*p.ar)},
  boxW(cols){return (this.W-(cols-1)*this.GAP)/cols},
  /* Rows to print: w = box widths, pw / ph = the photo itself, h = row height */
  row(P,w,h,D){const o=P.map(p=>{if(p.k){const x=this.handW(p);return {w:x,pw:x,ph:x/p.ar}}if(D.phTrim)return {w,pw:w,ph:h,t:1};const x=Math.min(w,h*p.ar);return {w,pw:x,ph:x/p.ar}});
    return {P,w:o.map(x=>x.w),pw:o.map(x=>x.pw),ph:o.map(x=>x.ph),t:o.map(x=>!!x.t),h:Math.max(...o.map(x=>x.ph))}},
  /* Tallest box that is of use: the shape of a normal photo when trimming, otherwise as tall as the tallest photo needs */
  need(P,w,D){const A=P.filter(p=>!p.k);return !A.length?0:D.phTrim?w*.75:Math.max(...A.map(p=>w/p.ar))},
  /* One photo page, or null when the photos sized by hand leave too little room */
  page(P,D){const cols=this.PACK[this.packFor(P.length,D)],w=this.boxW(cols),R=this.lines(P,cols),H=this.PH-this.HEAD-(R.length-1)*this.GAP-R.filter(r=>r.some(p=>p.cap)).length*this.CAP,
      hand=R.filter(r=>r[0].k).reduce((a,r)=>a+Math.max(...r.map(p=>this.handW(p)/p.ar)),0),n=R.filter(r=>!r[0].k).length,h=n?Math.min((H-hand)/n,this.need(P,w,D)):0;
    if(P.length>1&&(hand>H||(n&&h<150)))return null;return {rows:R.map(r=>this.row(r,w,Math.max(h,60),D))}},
  pages(P,D){const out=[],m=this.max(D);for(let i=0;i<P.length;){const left=P.length-i;let k=left===m+1&&m>2?m-1:Math.min(m,left),b=null;/* 5 + 2 rather than 6 + 1: no photo alone on the last page */while(!(b=this.page(P.slice(i,i+k),D)))k--;out.push(b);i+=k}return out},
  /* When one photo of a row has a label, the others get an empty line, so the photos line up.
     Rows as HTML: widths are shares of the page width, so a phone screen shows the same layout */
  rowsHTML(rows){return rows.map(r=>`<div class="phrow">${r.P.map((p,i)=>`<figure style="width:${(r.w[i]/this.W*100).toFixed(2)}%"><img src="${p.u}" alt="${esc(p.cap||'')}" style="width:${(r.pw[i]/r.w[i]*100).toFixed(2)}%${r.t[i]?`;aspect-ratio:${(r.pw[i]/r.ph[i]).toFixed(4)};object-fit:cover`:''}">${r.P.some(x=>x.cap)?`<figcaption>${esc(p.cap)}</figcaption>`:''}</figure>`).join('')}</div>`).join('')},
  async restPages(rest,D){if(!rest.length)return [];const Z=D._phsz||{},P=[];for(const x of rest){const u=await photoURL(x.pid);if(u)P.push({...x,u,k:Z[x.pid]||0,ar:await this.ratio(u)})}return this.pages(P,D)},
  title:s=>`${s.name} photos`,
  async restHTML(s,rest,D){return (await this.restPages(rest,D)).map(b=>`<div class="phpage"><h3 class="ph2" style="color:#${D.accent}">${esc(this.title(s))}</h3>${this.rowsHTML(b.rows)}</div>`).join('')},
  /* Photos that stay with the text: measured on a hidden page, then given equal boxes as big as the page has room for (or smaller, so they stay on it).
     Only in sections that start on a new page; a section longer than one page keeps the normal sizes. */
  async fit(html,D){const box=document.createElement('div');box.setAttribute('aria-hidden','true');box.style.cssText=`position:absolute;left:0;top:0;width:${this.W}px;visibility:hidden;overflow:hidden;height:0;zoom:${1/(parseFloat(getComputedStyle(document.documentElement).zoom)||1)}`;
    box.innerHTML=html;const map={};if(!box.querySelector('[data-fit]'))return {html,map};document.body.append(box);
    try{await Promise.all([...box.querySelectorAll('section[data-sid] img')].map(i=>i.complete&&i.naturalWidth?0:new Promise(r=>{i.onload=i.onerror=r;setTimeout(r,8000)})));
      for(const sec of box.querySelectorAll('section[data-sid]')){const G=[...sec.querySelectorAll('[data-fit]')];if(!G.length||!sec.classList.contains('pbreak'))continue;
        const nx=sec.nextElementSibling,hid=[...sec.querySelectorAll('.phpage')],grow=!!hid.length||!nx||nx.classList.contains('pbreak');hid.forEach(x=>x.style.display='none');
        const avail=this.PH-8-(sec.getBoundingClientRect().height-G.reduce((a,g)=>a+g.getBoundingClientRect().height,0));hid.forEach(x=>x.style.display='');
        const PG=G.map(g=>[...g.querySelectorAll('img')].map(i=>({u:i.getAttribute('src'),pid:pidOfURL(i.getAttribute('src')),ar:i.naturalWidth/i.naturalHeight||4/3,k:0,cap:''})));
        const now=Math.max(...G.flatMap(g=>[...g.querySelectorAll('img')].map(i=>i.getBoundingClientRect().height))),b=this.inline(PG,avail,grow?560:now,D);if(!b)continue;
        G.forEach((g,i)=>{g.removeAttribute('data-fit');g.className=g.className.replace('rgrid','phgrid');g.style.gridTemplateColumns='';g.innerHTML=this.rowsHTML(b[i]);map[PG[i].map(p=>p.pid).join()]=b[i]})}
      box.querySelectorAll('[data-fit]').forEach(g=>g.removeAttribute('data-fit'));return {html:box.innerHTML,map}}finally{box.remove()}},
  /* PG: the photo groups (one per item) of one section. One box size for all of them; stacked photos go side by side when the page has little room. */
  inline(PG,H,cap,D){const all=PG.flat(),go=cols=>{const w=this.boxW(cols),R=PG.map(P=>this.lines(P,cols)),n=R.flat().length,h=Math.min((H-(n-PG.length)*this.GAP)/n,this.need(all,w,D),cap);return {R,w,h}};
    let b=go(all.length===1?1:this.sec(D)[1]);const wd=x=>Math.min(x.w,x.h*all[0].ar);if(all.length>1&&(b.h<200||all.length>this.sec(D)[0])){const t=go(2);if(wd(t)>wd(b))b=t}if(b.h<140)return null;
    return b.R.map(R=>R.map(P=>this.row(P,b.w,b.h,D)))},
  /* ---- The settings card (Report design & layout) ---- */
  cells(n,cols){return `<span class="pkc" style="grid-template-columns:repeat(${cols},1fr)">${Array.from({length:n},(_,i)=>`<u>${i+1}</u>`).join('')}</span>`},
  mini(D,body){const b=PBDR.of(D);return `<div class="pbprev"><div style="border:${b.w}pt solid #${b.c}">${body}</div></div>`},
  demo(D){const S_=this.sec(D),m=this.max(D),ln=w=>`<i style="width:${w}%"></i>`,bar=`<i style="height:8px;background:#${D.accent}"></i>`;
    return `<div class="pkdemo" role="img" aria-label="Preview: a section page and a photo page">${this.mini(D,bar+ln(92)+ln(70)+(D.phPage?this.cells(S_[0],S_[1]):this.cells(2,2))+ln(85))}${D.phPage?this.mini(D,`<i style="width:45%;height:5px;background:#${D.accent}"></i>`+this.cells(m,this.PACK[m])):''}</div>`},
  card(D,seg){const b=PBDR.of(D),pk=(k,v,n,c,l)=>`<button type="button" class="pkb${String(D[k])===v?' on':''}" data-a="dz" data-k="${k}" data-v="${v}" aria-pressed="${String(D[k])===v}">${this.cells(n,c)}<b>${l}</b></button>`;
    return `<div class="card" id="dz-border"><b>Page border</b><div class="muted">Prints on every page of reports made from this template, in the PDF and in Word.</div>
     <div class="muted">Width</div>${seg('bdW',PBDR.W)}${b.w?`<div class="muted">Color</div>${palRow('bg','pbdr',b.c.toUpperCase())}`:''}</div>
    <div class="card" id="dz-packs"><b>Photo packs</b><div class="muted">Photos on the same page all print the same size. The numbers show the order they print in.</div>${seg('phPage',[['true','Photo packs'],['false','Simple grid']])}
     ${this.demo(D)}
     ${D.phPage?`<div style="font-weight:600">1. On the section's page</div><div class="pks">${Object.entries(this.SEC).map(([k,[n,c,l]])=>pk('phSec',k,n,c,l)).join('')}</div>
     <div style="font-weight:600">2. The rest, on photo pages after the section</div><div class="pks">${Object.entries(this.PACK).map(([n,c])=>pk('phPack',n,+n,c,n==='1'?'1 per page':n+' per page')).join('')}</div>
     <div class="muted">A page with fewer photos uses a smaller pack, so they print bigger. One photo more than fits in step 1 stays with the section too, so it isn't alone on a page.</div>
     <div style="font-weight:600">Upright and wide photos together</div>${seg('phTrim',[['false','Show the whole photo'],['true','Trim to the same shape']])}
     <div class="muted">${D.phTrim?'Every photo is trimmed to the same shape. An upright photo loses its top and bottom, so check that nothing important is cut off.':'Every photo gets the same space and nothing is cut off, so an upright photo looks narrower than a wide one.'} A size you pick in Proofread &amp; edit stays as you set it.</div>`:''}</div>`}};
