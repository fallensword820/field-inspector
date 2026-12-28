/* ---------- Page border on the report (Jacob 2026-12-26) ----------
   Set per template in Report design & layout: D.bdW = width in points ('0' = none), D.bdC = hex color. Unset = thin blue.
   PDF: a real @page border, so it prints even with "Background graphics" off. Word: page borders. Proofread & edit draws the same frame. */
const PBDR={IN:.35,W:[['0','None'],['1','Thin'],['2.25','Medium'],['4.5','Thick']],
  of(D){const w=parseFloat(D.bdW);return {w:isNaN(w)?1:Math.max(0,Math.min(6,w)),c:/^[0-9a-f]{6}$/i.test(D.bdC||'')?D.bdC:'1F5FA8'}},
  /* The text area keeps the size it has without a border: margin + padding = the old margins (.75 / .7 / .85in) */
  page(b,x){const T=.75+(x?x.xt/96:0),B=.85+(x?x.xb/96:0);if(!b||!b.w)return `margin:${T.toFixed(3)}in .7in ${B.toFixed(3)}in;`;const p=x=>`calc(${(x-this.IN).toFixed(3)}in - ${b.w}pt)`;
    return `margin:${this.IN}in;border:${b.w}pt solid #${b.c};padding:${p(T)} ${p(.7)} ${p(B)};`},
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
   Every photo on a photo page is the same height. On the section's page photos are 2.4, 2.2 or 2 inches high (see fit). A last page with fewer photos uses the next smaller pack that holds them, so they print bigger.
   D.phTrim: trim photos to fill their box, so upright and wide photos come out exactly alike (off: the whole photo shows).
   A size picked by hand in Proofread & edit (insp.phsz) always wins. */
const PHL={W:682,PH:902,GAP:8,CAP:17,HEAD:34,ar:new Map(),
  /* key: [columns, name]. The section's own page is filled with rows of photos (Jacob 2026-12-28). Before that a pack said how many photos stayed there: old a1 = s2, g4 = r2 */
  SEC:{r2:[2,'2 side by side'],s2:[1,'1 per row']},
  PACK:{1:1,2:1,3:1,4:2,6:2,8:2},
  secKey:D=>D.phSec==='s2'||D.phSec==='a1'?'s2':'r2',
  cols(D){return this.SEC[this.secKey(D)][0]},
  /* The most photos that fit under a line or two of text, at 2 inches */
  most(D){return this.cols(D)*4},
  max(D){return this.PACK[D.phPack]?+D.phPack:6},
  packFor(n,D){return D._pick?this.max(D):Object.keys(this.PACK).map(Number).filter(k=>k<=this.max(D)).find(k=>k>=n)||this.max(D)},
  /* The design with the photo page picked for this section on the inspection (12f): always that layout, also with fewer photos */
  forSec(s,D){return this.PACK[s.phPack]?{...D,phPack:s.phPack,_pick:1}:D},
  /* Width / height of a photo */
  ratio(u){if(this.ar.has(u))return this.ar.get(u);const p=new Promise(r=>{const i=new Image();i.onload=()=>r(i.naturalWidth/i.naturalHeight||4/3);i.onerror=()=>r(4/3);i.src=u});this.ar.set(u,p);if(this.ar.size>600)this.ar.delete(this.ar.keys().next().value);return p},
  /* Photos beside the comments (D.beside) are not measured by fit: there the first 2 stay (s) and the rest go on photo pages (rest: [{pid,cap}]).
     In every other layout all photos stay here, and fit moves the ones without room. Works on a copy; the inspection is not changed. */
  split(s,D){const own=s.photos||[],n=own.length+s.items.reduce((a,it)=>a+(it.photos||[]).length,0),keep=2;if(!D.beside||D.phPage===false||n<=keep+1)return {s,rest:[]};
    let left=keep;const rest=[],cut=(L,cap)=>L.filter(pid=>{if(left>0){left--;return true}rest.push({pid,cap});return false});
    const items=s.items.map(it=>(it.photos||[]).length?{...it,photos:cut(it.photos,it.name+locTxt(it)),_ph:1}:it);return {s:{...s,items,photos:cut(own,'')},rest}},
  /* Kept for the measuring step (fit): the photos already on photo pages and the item each photo belongs to */
  reg(s,rest,D){const cap={};for(const it of s.items)for(const p of it.photos||[])cap[p]=it.name+locTxt(it);(D._reg=D._reg||{})[s.id]={s,rest,cap}},
  /* Photos in order, left to right, then down. Photos sized by hand (k, in sixths of the width) share a row only with each other. */
  lines(P,cols){const R=[];for(const p of P){const l=R[R.length-1];if(l&&(p.k?l[0].k&&l.reduce((a,x)=>a+x.k,0)+p.k<=6:!l[0].k&&l.length<cols))l.push(p);else R.push([p])}return R},
  handW(p){return Math.min((this.W-(6/p.k-1)*this.GAP)*p.k/6,595*p.ar)},
  boxW(cols){return (this.W-(cols-1)*this.GAP)/cols},
  /* Rows to print: w = box widths, pw / ph = the photo itself, h = row height */
  row(P,w,h,D){const o=P.map(p=>{if(p.k){const x=this.handW(p);return {w:x,pw:x,ph:x/p.ar}}if(D.phTrim){const x=Math.min(w,h*4/3);return {w,pw:x,ph:x*.75,t:1}}const x=Math.min(w,h*p.ar);return {w,pw:x,ph:x/p.ar}});
    return {P,w:o.map(x=>x.w),pw:o.map(x=>x.pw),ph:o.map(x=>x.ph),t:o.map(x=>!!x.t),h:Math.max(...o.map(x=>x.ph))}},
  /* Tallest useful height. All photos on the page get this same height, so the widest one decides (very wide panoramas don't count) */
  need(P,w,D){const A=P.filter(p=>!p.k);return !A.length?0:D.phTrim?w*.75:Math.min(...A.map(p=>w/Math.min(p.ar,1.8)))},
  /* One photo page, or null when the photos sized by hand leave too little room */
  page(P,D){const cols=this.PACK[this.packFor(P.length,D)],w=this.boxW(cols),R=this.lines(P,cols),H=this.PH-HFW.px(D)-this.HEAD-(R.length-1)*this.GAP-R.filter(r=>r.some(p=>p.cap)).length*this.CAP,
      hand=R.filter(r=>r[0].k).reduce((a,r)=>a+Math.max(...r.map(p=>this.handW(p)/p.ar)),0),n=R.filter(r=>!r[0].k).length,h=n?Math.min((H-hand)/n,this.need(P,w,D)):0;
    if(P.length>1&&(hand>H||(n&&h<150)))return null;return {rows:R.map(r=>this.row(r,w,Math.max(h,60),D))}},
  pages(P,D){const out=[],m=this.max(D);for(let i=0;i<P.length;){const left=P.length-i;let k=left===m+1&&m>2?m-1:Math.min(m,left),b=null;/* 5 + 2 rather than 6 + 1: no photo alone on the last page */while(!(b=this.page(P.slice(i,i+k),D)))k--;out.push(b);i+=k}return out},
  /* When one photo of a row has a label, the others get an empty line, so the photos line up.
     Rows as HTML: widths are shares of the page width, so a phone screen shows the same layout */
  rowsHTML(rows){return rows.map(r=>`<div class="phrow">${r.P.map((p,i)=>`<figure style="width:${(r.w[i]/this.W*100).toFixed(2)}%"><img src="${p.u}" alt="${esc(p.cap||'')}" style="width:${(r.pw[i]/r.w[i]*100).toFixed(2)}%;aspect-ratio:${(r.pw[i]/r.ph[i]).toFixed(4)}${r.t[i]?';object-fit:cover':''}">${r.P.some(x=>x.cap)?`<figcaption>${esc(p.cap)}</figcaption>`:''}</figure>`).join('')}</div>`).join('')},
  async restPages(rest,D){if(!rest.length)return [];const Z=D._phsz||{},P=[];for(const x of rest){const u=await photoURL(x.pid);if(u)P.push({...x,u,k:Z[x.pid]||0,ar:await this.ratio(u)})}return this.pages(P,D)},
  title:s=>`${s.name} photos`,
  async restHTML(s,rest,D){return (await this.restPages(rest,this.forSec(s,D))).map(b=>`<div class="phpage"><h3 class="ph2" style="color:#${D.accent}">${esc(this.title(s))}</h3>${this.rowsHTML(b.rows)}</div>`).join('')},
  /* The same section after photos were moved to the photo page because they did not fit (ids: their photo ids) */
  kick(s,rest,ids){if(!ids||!ids.length)return {s,rest};const X=new Set(ids),mv=[],cut=(L,cap)=>(L||[]).filter(p=>{if(!X.has(p))return true;mv.push({pid:p,cap});return false});
    const items=s.items.map(it=>(it.photos||[]).some(p=>X.has(p))?{...it,photos:cut(it.photos,it.name+locTxt(it)),_ph:1}:it),photos=cut(s.photos,'');return {s:{...s,items,photos},rest:[...mv,...rest]}},
  /* Heights of photos on the section's own page (Jacob 2026-12-26): 2.4, 2.2 or 2 inches, the biggest that fits */
  HTS:[2.4*96,2.2*96,2*96],
  /* Rows of one photo group at height h. flow: as many per row as the page is wide, instead of the pack's columns */
  inRows(P,cols,h,flow,D){const box=p=>{if(p.k){const w=this.handW(p);return {w,ph:w/p.ar}}const w=Math.min(this.W,h*(D.phTrim?4/3:p.ar));return {w,ph:D.phTrim?h:w/p.ar,t:!!D.phTrim}},R=[];
    for(const p of P){const b=box(p),l=R[R.length-1];if(l&&(flow||(l.P.length<cols&&!p.k===!l.P[0].k))&&l.w.reduce((a,x)=>a+x+this.GAP,0)+b.w<=this.W+.5){l.P.push(p);l.B.push(b);l.w.push(b.w)}else R.push({P:[p],B:[b],w:[b.w]})}
    return R.map(r=>({P:r.P,w:r.w,pw:r.w,ph:r.B.map(b=>b.ph),t:r.B.map(b=>!!b.t),h:Math.max(...r.B.map(b=>b.ph))}))},
  /* How many pages the blocks take when each block is kept whole, like the printed page. Infinity when the last section's own photos would start a page
     by themselves (Jacob 2026-12-27: 2 photos alone on a page and the other 2 on the next one). slack: room left free at the bottom of each page */
  count(secs,split,D,slack){let n=1,start=null,alone=false;const PH=this.PH-HFW.px(D)-slack,last=secs[secs.length-1],walk=el=>{for(const c of el.children){if(c.classList.contains('ritem')&&(split||c.offsetHeight>PH)){walk(c);continue}if(!c.offsetHeight)continue;
      const r=c.getBoundingClientRect();if(start==null)start=r.top;if(c.classList.contains('phpage')){n++;start=r.top;continue}if(r.bottom-start>PH&&r.top>start+4){n++;start=r.top;if(c.parentElement===last&&c.classList.contains('phgrid'))alone=true}while(r.bottom-start>PH){n++;start+=PH}}};for(const s of secs)walk(s);return alone?Infinity:n},
  /* Printed lines come out a little taller or shorter than measured, and over several pages that adds up. A layout must work at each of these */
  SLACK:[20,10,0],
  /* Photos that stay with the text: tried on a hidden page at 2.4, 2.2 and 2 inches high, first in the template's columns, then closer together.
     As many photos as possible stay, then the biggest height that keeps that many (Jacob 2026-12-28: no dead space under 2 photos while the rest is on another page).
     The others move to the section's photo page, last one first. In sections that run together, up to 3 photos without any room run on to the next page
     instead, unless a photo page was picked for the section. */
  async fit(html,D){const box=document.createElement('div');box.setAttribute('aria-hidden','true');box.style.cssText=`position:absolute;left:0;top:0;width:${this.W}px;visibility:hidden;overflow:hidden;height:0;zoom:${1/(parseFloat(getComputedStyle(document.documentElement).zoom)||1)}`;
    box.innerHTML=html;const map={},moved={},Z=D._phsz||{},REG=D._reg||{};if(!box.querySelector('[data-fit]'))return {html,map,moved};document.body.append(box);
    try{await Promise.all([...box.querySelectorAll('section img')].map(i=>i.complete&&i.naturalWidth?0:new Promise(r=>{i.onload=i.onerror=r;setTimeout(r,8000)})));const split=!!box.querySelector('.pfsplit');
      for(const sec of box.querySelectorAll('section[data-sid]')){const G=[...sec.querySelectorAll('[data-fit]')];if(!G.length)continue;const sid=sec.dataset.sid,reg=REG[sid]||{rest:[],cap:{}},own=sec.classList.contains('pbreak');
        const PG=G.map(g=>[...g.querySelectorAll('img')].map(i=>{const u=i.getAttribute('src'),pid=pidOfURL(u);return {u,pid,ar:i.naturalWidth/i.naturalHeight||4/3,k:Z[pid]||0,cap:g.classList.contains('rcap')?reg.cap[pid]||'':''}}));
        G.forEach(g=>{g.removeAttribute('data-fit');g.className=g.className.replace('rgrid','phgrid');g.style.gridTemplateColumns=''});
        const pgs=[...sec.querySelectorAll(':scope > .phpage')];pgs.forEach(x=>x.remove());
        const secs=[sec];if(!own)for(let e=sec.previousElementSibling;e&&!e.classList.contains('pcover');e=e.previousElementSibling){secs.unshift(e);if(e.classList.contains('pbreak'))break}
        const total=PG.flat().length,cols=this.cols(D),put=(n,h,flow)=>{let left=n;const out=PG.map(P=>{const Q=P.slice(0,Math.max(0,left));left-=P.length;return this.inRows(Q,cols,h,flow,D)});G.forEach((g,i)=>{g.innerHTML=this.rowsHTML(out[i]);g.style.display=out[i].length?'':'none'});return out};
        put(0,0);const cnt=()=>this.SLACK.map(x=>this.count(secs,split,D,x)),base=cnt(),tryIt=(n,h,flow)=>{const o=put(n,h,flow);return cnt().every((x,i)=>x<=base[i])?o:null},low=this.HTS[2],fits=n=>!!(tryIt(n,low,false)||tryIt(n,low,true));
        /* The most photos that fit at 2 inches, found by halving */
        let R=null,n=0;if(fits(total))n=total;else for(let hi=total;hi-n>1;){const m=(n+hi)>>1;if(fits(m))n=m;else hi=m}
        if(n)for(const flow of [false,true]){for(const h of this.HTS)if(R=tryIt(n,h,flow))break;if(R)break}
        if(R);else if(!own&&total<=3&&!reg.rest.length&&D._room!==sid&&!(reg.s&&reg.s.phPack)){n=total;R=put(n,low,false)}else{n=0;put(0,0)}
        if(R)PG.forEach((P,i)=>{if(R[i].length)map[R[i].flatMap(r=>r.P.map(p=>p.pid)).join()]=R[i]});
        G.forEach(g=>{if(!g.innerHTML)g.remove()});
        if(n<total){const mv=PG.flat().slice(n).map(p=>({pid:p.pid,cap:reg.cap[p.pid]||''}));moved[sid]=mv.map(x=>x.pid);sec.insertAdjacentHTML('beforeend',await this.restHTML(reg.s,[...mv,...reg.rest],D))}
        else pgs.forEach(x=>sec.append(x))}
      return {html:box.innerHTML,map,moved}}finally{box.remove()}},
  /* ---- The settings card (Report design & layout) ---- */
  cells(n,cols){return `<span class="pkc" style="grid-template-columns:repeat(${cols},1fr)">${Array.from({length:n},(_,i)=>`<u>${i+1}</u>`).join('')}</span>`},
  mini(D,body){const b=PBDR.of(D);return `<div class="pbprev"><div style="border:${b.w}pt solid #${b.c}">${body}</div></div>`},
  demo(D){const c=this.cols(D),m=this.max(D),ln=w=>`<i style="width:${w}%"></i>`,bar=`<i style="height:8px;background:#${D.accent}"></i>`;
    return `<div class="pkdemo" role="img" aria-label="Preview: a section page and a photo page">${this.mini(D,bar+ln(92)+ln(70)+(D.phPage?this.cells(c*2,c):this.cells(2,2))+ln(85)+ln(60))}${D.phPage?this.mini(D,`<i style="width:45%;height:5px;background:#${D.accent}"></i>`+this.cells(m,this.PACK[m])):''}</div>`},
  card(D,seg){D={...D,phSec:this.secKey(D)};const b=PBDR.of(D),pk=(k,v,n,c,l)=>`<button type="button" class="pkb${String(D[k])===v?' on':''}" data-a="dz" data-k="${k}" data-v="${v}" aria-pressed="${String(D[k])===v}">${this.cells(n,c)}<b>${l}</b></button>`;
    return `<div class="card" id="dz-border"><b>Page border</b><div class="muted">Prints on every page of reports made from this template, in the PDF and in Word.</div>
     <div class="muted">Width</div>${seg('bdW',PBDR.W)}${b.w?`<div class="muted">Color</div>${palRow('bg','pbdr',b.c.toUpperCase())}`:''}</div>
    <div class="card" id="dz-packs"><b>Photo packs</b><div class="muted">The numbers show the order photos print in.</div>${seg('phPage',[['true','Photo packs'],['false','Simple grid']])}
     ${this.demo(D)}
     ${D.phPage?`<div style="font-weight:600">1. On the section's page</div><div class="pks">${Object.entries(this.SEC).map(([k,[c,l]])=>pk('phSec',k,c*2,c,l)).join('')}</div>
     <div class="muted">Photos fill the space under the section's text, row by row. They print 2.4, 2.2 or 2 inches high: smaller when that fits another row. Photos that don't fit go on a photo page.</div>
     <div style="font-weight:600">2. The rest, on photo pages after the section</div><div class="pks">${Object.entries(this.PACK).map(([n,c])=>pk('phPack',n,+n,c,n==='1'?'1 per page':n+' per page')).join('')}</div>
     <div class="muted">Photos on a photo page are all the same height. A page with fewer photos uses a smaller pack, so they print bigger.</div>
     <div style="font-weight:600">Upright and wide photos together</div>${seg('phTrim',[['false','Show the whole photo'],['true','Trim to the same shape']])}
     <div class="muted">${D.phTrim?'Every photo is trimmed to the same shape. An upright photo loses its top and bottom, so check that nothing important is cut off.':'Every photo is the same height and nothing is cut off, so an upright photo is narrower than a wide one.'} A size you pick in Proofread &amp; edit stays as you set it.</div>`:''}</div>`}};
