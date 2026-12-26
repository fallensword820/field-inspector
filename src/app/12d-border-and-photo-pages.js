/* ---------- Page border on the report (Jacob 2026-12-26) ----------
   One setting for every report, REP.border {w,c}: w = width in points (0 = none), c = hex color. Unset = thin blue.
   PDF: a real @page border, so it prints even with "Background graphics" off. Word: page borders. Proofread & edit draws the same frame. */
const PBDR={IN:.35,W:[['0','None'],['1','Thin'],['2.25','Medium'],['4.5','Thick']],
  get(){const b=REP.border||{};return {w:b.w==null?1:Math.max(0,Math.min(6,+b.w||0)),c:/^[0-9a-f]{6}$/i.test(b.c||'')?b.c:'1F5FA8'}},
  /* The text area keeps the size it has without a border: margin + padding = the old margins (.75 / .7 / .85in) */
  page(){const b=this.get();if(!b.w)return 'margin:.75in .7in .85in;';const p=x=>`calc(${(x-this.IN).toFixed(2)}in - ${b.w}pt)`;
    return `margin:${this.IN}in;border:${b.w}pt solid #${b.c};padding:${p(.75)} ${p(.7)} ${p(.85)};`},
  /* Header and footer boxes live in the page margin; these margins move them inside the frame */
  box(pre,k){if(!this.get().w)return '';const side=k==='l'?`margin-left:${(.7-this.IN).toFixed(2)}in;`:k==='r'?`margin-right:${(.7-this.IN).toFixed(2)}in;`:'';
    return (pre==='top'?`height:.75in;margin-bottom:-${(.75-this.IN).toFixed(2)}in;`:`height:.85in;margin-top:-${(.85-this.IN).toFixed(2)}in;`)+side},
  word(D){const b=this.get();if(!b.w)return {};const o={style:D.BorderStyle.SINGLE,size:Math.max(2,Math.round(b.w*8)),color:b.c.toUpperCase(),space:Math.round(this.IN*72)};
    return {borders:{pageBorders:{display:D.PageBorderDisplay.ALL_PAGES,offsetFrom:D.PageBorderOffsetFrom.PAGE,zOrder:D.PageBorderZOrder.FRONT},pageBorderTop:o,pageBorderBottom:o,pageBorderLeft:o,pageBorderRight:o}}},
  /* Proofread & edit: a frame on every sheet of paper */
  proof(sheet,tops){const b=this.get();if(!b.w)return;const i=this.IN*96;for(const [t,h] of tops){const d=document.createElement('div');d.className='pfframe';
    d.style.cssText=`top:${t+i}px;height:${h-2*i}px;left:${i}px;right:${i}px;border:${b.w}pt solid #${b.c}`;sheet.append(d)}},
  card(){const b=this.get(),ln=(w,o='')=>`<i style="width:${w}%;${o}"></i>`;
    return `<div class="card" id="st-border"><b>Border around the report pages</b><div class="muted">Prints on every page of every report, in the PDF and in Word.</div>
     <div class="pbset"><div class="grow"><div class="muted">Width</div><div class="seg">${this.W.map(([v,l])=>`<button type="button" class="${+v===b.w?'on':''}" data-a="pbdrw" data-v="${v}" aria-pressed="${+v===b.w}">${l}</button>`).join('')}</div>
     ${b.w?`<div class="muted" style="margin-top:8px">Color</div>${palRow('bg','pbdr',b.c.toUpperCase())}`:''}</div>
     <div class="pbprev" role="img" aria-label="Preview of a page with the border">${b.w?`<div style="border:${b.w}pt solid #${b.c}">`:'<div>'}${ln(45,'height:3px')}${ln(100,'height:8px;background:#16324f')}${ln(90)}${ln(96)}${ln(70)}<span><u></u><u></u></span>${ln(88)}${ln(60)}</div></div></div></div>`},
  async set(o){REP.border={...this.get(),...o};await saveRepNow();await rerender()}};
/* ---------- Photos sized to the page (Jacob 2026-12-26; template setting D.phPage, on unless turned off) ----------
   Up to 3 photos in a section: they stay with the section's text. 4 or more: the first 2 stay, the rest go on photo pages of their own.
   Sizes are worked out to fill the page. A size picked by hand in Proofread & edit (insp.phsz) always wins. */
const PHL={W:682,PH:902,GAP:8,CAP:17,HEAD:34,KEEP:2,MAXIN:3,ar:new Map(),
  /* Width / height of a photo */
  ratio(u){if(this.ar.has(u))return this.ar.get(u);const p=new Promise(r=>{const i=new Image();i.onload=()=>r(i.naturalWidth/i.naturalHeight||4/3);i.onerror=()=>r(4/3);i.src=u});this.ar.set(u,p);if(this.ar.size>600)this.ar.delete(this.ar.keys().next().value);return p},
  /* Which photos of a section stay (s) and which go on photo pages (rest: [{pid,cap}]). Works on a copy; the inspection is not changed. */
  split(s,D){const own=s.photos||[],n=own.length+s.items.reduce((a,it)=>a+(it.photos||[]).length,0);if(D.phPage===false||n<=this.MAXIN)return {s,rest:[]};
    let left=this.KEEP;const rest=[],cut=(L,cap)=>L.filter(pid=>{if(left>0){left--;return true}rest.push({pid,cap});return false});
    const items=s.items.map(it=>(it.photos||[]).length?{...it,photos:cut(it.photos,it.name+locTxt(it)),_ph:1}:it);return {s:{...s,items,photos:cut(own,'')},rest}},
  /* Every way to put photos i..j-1 in rows of 1 to 3, in order */
  combos(n){const C=this._c=this._c||{};if(C[n])return C[n];const out=[];const go=(l,r)=>{if(!l)return out.push(r);for(let k=1;k<=Math.min(3,l);k++)go(l-k,[...r,k])};go(n,[]);return C[n]=out},
  /* One row across the full width. P: {ar,k,cap}; k = size picked by hand, in sixths of the width */
  row(P){const hand=P.filter(p=>p.k).length;if(hand){if(hand<P.length||P.reduce((a,p)=>a+p.k,0)>6)return null;
      const w=P.map(p=>Math.min((this.W-(6/p.k-1)*this.GAP)*p.k/6,595*p.ar));return {P,w,h:Math.max(...w.map((x,i)=>x/P[i].ar)),hand:true}}
    const h=(this.W-(P.length-1)*this.GAP)/P.reduce((a,p)=>a+p.ar,0);return {P,w:P.map(p=>h*p.ar),h}},
  /* Best page of photos: rows scaled together to fit height H. Gives {rows,fill,min} */
  page(P,H){let best=null;for(const c of this.combos(P.length)){let i=0,ok=true;const R=[];for(const k of c){const r=this.row(P.slice(i,i+k));i+=k;if(!r){ok=false;break}R.push(r)}if(!ok)continue;
      const extra=(R.length-1)*this.GAP+R.filter(r=>r.P.some(p=>p.cap)).length*this.CAP,fixed=R.filter(r=>r.hand).reduce((a,r)=>a+r.h,0),auto=R.filter(r=>!r.hand).reduce((a,r)=>a+r.h,0);
      const s=auto?Math.min(1,(H-extra-fixed)/auto):1;if(s<=.1||(!auto&&R.length>1&&fixed+extra>H))continue;
      let area=0,min=1e9;const rows=R.map(r=>{const q=r.hand?1:s;for(const w of r.w){const x=w*q*r.h*q;area+=x;if(!r.hand)min=Math.min(min,Math.sqrt(x))}return {P:r.P,w:r.w.map(w=>w*q),h:r.h*q}});
      const fill=area/(this.W*H);if(!best||fill>best.fill)best={rows,fill,min}}return best},
  /* Photos of one section over as few pages as possible, as long as each page is well filled and no photo gets small (4 landscape photos make 2 pages of 2 big ones, not 1 page that is 40% blank) */
  pages(P){const H=this.PH-this.HEAD,n=P.length,at=[{0:{f:0,L:[]}}],memo={};
    const pg=(i,j)=>memo[i+'_'+j]??(memo[i+'_'+j]=(()=>{const b=this.page(P.slice(i,j),H);return b&&(j-i===1?n===1||P[i].k:b.min>=225)?b:0})());
    let best=null;for(let p=1;p<=n;p++){const cur={};for(const i in at[p-1])for(let k=1;k<=6&&+i+k<=n;k++){const b=pg(+i,+i+k);if(!b)continue;const f=at[p-1][i].f+b.fill,j=+i+k;if(!cur[j]||f>cur[j].f+1e-9)cur[j]={f,L:[...at[p-1][i].L,b]}}
      at.push(cur);const e=cur[n];if(e){if(e.f/p>=.58)return e.L;if(!best||e.f/p>best.f)best={f:e.f/p,L:e.L}}}
    return best?best.L:P.map(p=>this.page([p],H)).filter(Boolean)},
  /* Rows as HTML: widths are shares of the page width, so a phone screen shows the same layout */
  rowsHTML(rows){return rows.map(r=>`<div class="phrow">${r.P.map((p,i)=>`<figure style="width:${(r.w[i]/this.W*100).toFixed(2)}%"><img src="${p.u}" alt="${esc(p.cap||'')}">${p.cap?`<figcaption>${esc(p.cap)}</figcaption>`:''}</figure>`).join('')}</div>`).join('')},
  async restPages(rest,D){if(!rest.length)return [];const Z=D._phsz||{},P=[];for(const x of rest){const u=await photoURL(x.pid);if(u)P.push({...x,u,k:Z[x.pid]||0,ar:await this.ratio(u)})}return P.length?this.pages(P):[]},
  title:s=>`${s.name} photos`,
  async restHTML(s,rest,D){return (await this.restPages(rest,D)).map(b=>`<div class="phpage"><h3 class="ph2" style="color:#${D.accent}">${esc(this.title(s))}</h3>${this.rowsHTML(b.rows)}</div>`).join('')},
  /* Photos that stay with the text: measured on a hidden page, then made as big as the page has room for (or smaller, so they stay on it).
     Only in sections that start on a new page; a section longer than one page keeps the normal sizes. */
  async fit(html,font){const box=document.createElement('div');box.setAttribute('aria-hidden','true');box.style.cssText=`position:absolute;left:0;top:0;width:${this.W}px;visibility:hidden;overflow:hidden;height:0;zoom:${1/(parseFloat(getComputedStyle(document.documentElement).zoom)||1)}`;
    box.innerHTML=html;const map={};if(!box.querySelector('[data-fit]'))return {html,map};document.body.append(box);
    try{await Promise.all([...box.querySelectorAll('section[data-sid] img')].map(i=>i.complete&&i.naturalWidth?0:new Promise(r=>{i.onload=i.onerror=r;setTimeout(r,8000)})));
      const S_=[...box.querySelectorAll('section[data-sid]')];
      for(const sec of S_){const G=[...sec.querySelectorAll('[data-fit]')];if(!G.length||!sec.classList.contains('pbreak'))continue;
        const nx=sec.nextElementSibling,hid=[...sec.querySelectorAll('.phpage')],grow=!!hid.length||!nx||nx.classList.contains('pbreak');hid.forEach(x=>x.style.display='none');
        const avail=this.PH-8-(sec.getBoundingClientRect().height-G.reduce((a,g)=>a+g.getBoundingClientRect().height,0));hid.forEach(x=>x.style.display='');
        const PG=[];for(const g of G){const L=[];for(const i of g.querySelectorAll('img'))L.push({u:i.getAttribute('src'),pid:pidOfURL(i.getAttribute('src')),ar:i.naturalWidth/i.naturalHeight||4/3,k:0,cap:''});PG.push(L)}
        const now=Math.max(...G.map(g=>Math.max(...[...g.querySelectorAll('img')].map(i=>i.getBoundingClientRect().height)))),b=this.inline(PG,avail,grow?560:now);if(!b)continue;
        G.forEach((g,i)=>{g.removeAttribute('data-fit');g.className=g.className.replace('rgrid','phgrid');g.style.gridTemplateColumns='';g.innerHTML=this.rowsHTML(b[i]);map[PG[i].map(p=>p.pid).join()]=b[i]})}
      box.querySelectorAll('[data-fit]').forEach(g=>g.removeAttribute('data-fit'));return {html:box.innerHTML,map}}finally{box.remove()}},
  /* PG: the photo groups of one section. Finds the rows and one shared height limit that give the largest photos within H */
  inline(PG,H,cap){let best=null;const rec=(i,acc)=>{if(i<PG.length){for(const c of this.combos(PG[i].length))rec(i+1,[...acc,c]);return}
      const R=acc.map((c,g)=>{let k=0;return c.map(n=>this.row(PG[g].slice(k,k+=n)))}),all=R.flat(),gaps=R.reduce((a,r)=>a+(r.length-1)*this.GAP,0),sum=m=>all.reduce((a,r)=>a+Math.min(r.h,m),0)+gaps;
      let lo=0,hi=cap;if(sum(cap)<=H)lo=cap;else for(let k=0;k<24;k++){const m=(lo+hi)/2;if(sum(m)<=H)lo=m;else hi=m}
      if(Math.min(...all.map(r=>Math.min(r.h,lo)))<150)return;
      /* side by side unless stacking makes the photos clearly bigger */
      const area=all.reduce((a,r)=>{const q=Math.min(1,lo/r.h);return a+r.w.reduce((x,w)=>x+w*r.h*q*q,0)},0)*Math.pow(.85,all.length-PG.length);
      if(!best||area>best.area)best={area,G:R.map(rs=>rs.map(r=>{const q=Math.min(1,lo/r.h);return {P:r.P,w:r.w.map(w=>w*q),h:r.h*q}}))}};
    rec(0,[]);return best&&best.G}};
