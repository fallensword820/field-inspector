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
   D.phPage: photo packs on (default) or the old grid. D.phSec: photos per row on the section's own page, which is filled first.
   Photos without room there go on photo pages after the section, always up to 6 per page (Jacob 2026-12-28; the old D.phPack and section.phPack are ignored).
   Every photo has a box of the same size, 2.4, 2.2 or 2 inches high, on the section's page and on photo pages (see HTS and inRows).
   D.phTrim: trim photos to fill their box (off: the whole photo shows, with blank space beside or above it).
   A template section can ask for a pack of its own (phUse, set in Edit template, read through D._sph): '2' = at most 2 photos under its text, '6' = all photos on the next page.
   A size picked by hand in Proofread & edit (insp.phsz) always wins. */
const PHL={W:682,PH:902,GAP:8,CAP:17,ar:new Map(),
  /* key: [columns, name]. The section's own page is filled with rows of photos (Jacob 2026-12-28). Before that a pack said how many photos stayed there: old a1 = s2, g4 = r2 */
  SEC:{r2:[2,'2 side by side'],s2:[1,'1 per row']},
  /* Photos on a photo page, and how many per row */
  PER:6,ROW:2,
  secKey:D=>D.phSec==='s2'||D.phSec==='a1'?'s2':'r2',
  cols(D){return this.SEC[this.secKey(D)][0]},
  /* The most photos that fit under a line or two of text, at 2 inches */
  most(D){return this.cols(D)*4},
  /* The pack picked for this section in Edit template, and how many photos it allows under the text */
  use:(s,D)=>{const M=D._sph||{};return M[baseName(s)]??M[s.name]??''},
  cap(s,D){const u=this.use(s,D);return u==='2'?2:u==='6'?0:Infinity},
  /* Width / height of a photo */
  ratio(u){if(this.ar.has(u))return this.ar.get(u);const p=new Promise(r=>{const i=new Image();i.onload=()=>r(i.naturalWidth/i.naturalHeight||4/3);i.onerror=()=>r(4/3);i.src=u});this.ar.set(u,p);if(this.ar.size>600)this.ar.delete(this.ar.keys().next().value);return p},
  /* Photos beside the comments (D.beside) are not measured by fit: there the first 2 stay (s) and the rest go on photo pages (rest: [{pid,cap}]).
     In every other layout all photos stay here, and fit moves the ones without room. Works on a copy; the inspection is not changed. */
  split(s,D){if(s.phOwn){const P=secAllPh(s);return P.length?this.kick(s,[],P):{s,rest:[]}}/* "Photos on their own page", 12i */const own=s.photos||[],n=own.length+s.items.reduce((a,it)=>a+(it.photos||[]).length,0),keep=2;if(!D.beside||D.phPage===false||n<=keep+1)return {s,rest:[]};
    let left=keep;const rest=[],cut=(L,cap)=>L.filter(pid=>{if(left>0){left--;return true}rest.push({pid,cap});return false});
    const items=s.items.map(it=>(it.photos||[]).length?{...it,photos:cut(it.photos,it.name+locTxt(it)),_ph:1}:it);return {s:{...s,items,photos:cut(own,'')},rest}},
  /* Kept for the measuring step (fit): the photos already on photo pages and the item each photo belongs to */
  reg(s,rest,D){const cap={};for(const it of s.items)for(const p of it.photos||[])cap[p]=it.name+locTxt(it);(D._reg=D._reg||{})[s.id]={s,rest,cap}},
  handW(p){return Math.min((this.W-(6/p.k-1)*this.GAP)*p.k/6,595*p.ar)},
  /* One photo page: every photo 2.4, 2.2 or 2 inches high, the biggest that fits (Jacob 2026-12-28: "photo size should be between 2 and 2.4", no large photos for the last ones).
     null = too many photos for one page. PROOM is what fits on a page in Word, a little less than in the PDF, so both keep the same sizes */
  PROOM:820,
  page(P,D,top=Infinity){const room=this.PROOM-HFW.px(D),tall=R=>R.reduce((a,r)=>a+r.h+this.GAP+(r.P.some(p=>p.cap)?this.CAP+4:0),0);let R;
    for(const h of this.HTS){if(h>top)continue;R=this.inRows(P,this.ROW,h,false,D);if(tall(R)<=room)return {rows:R}}return P.length>1?null:{rows:R}},
  pages(P,D,top){const out=[],m=this.PER;for(let i=0;i<P.length;){const left=P.length-i;let k=left===m+1?m-1:Math.min(m,left),b=null;/* 5 + 2 rather than 6 + 1: no photo alone on the last page */while(!(b=this.page(P.slice(i,i+k),D,top)))k--;out.push(b);i+=k}return out},
  /* When one photo of a row has a label, the others get an empty line, so the photos line up.
     Rows as HTML: widths are shares of the page width, so a phone screen shows the same layout */
  rowsHTML(rows){return rows.map(r=>`<div class="phrow">${r.P.map((p,i)=>`<figure style="width:${(r.w[i]/this.W*100).toFixed(2)}%"><div class="phbox" style="aspect-ratio:${(r.w[i]/r.bh[i]).toFixed(4)}"><img src="${p.u}" alt="${esc(p.cap||'')}" style="width:${(r.pw[i]/r.w[i]*100).toFixed(2)}%;aspect-ratio:${(r.pw[i]/r.ph[i]).toFixed(4)}${r.t[i]?';object-fit:cover':''}"></div>${r.P.some(x=>x.cap)?`<figcaption>${esc(p.cap)}</figcaption>`:''}</figure>`).join('')}</div>`).join('')},
  /* top: the height of the boxes under the section's text, so the boxes on its photo page are not larger */
  async restPages(rest,D,top){if(!rest.length)return [];const Z=D._phsz||{},P=[];for(const x of rest){const u=await photoURL(x.pid);if(u)P.push({...x,u,k:Z[x.pid]||0,ar:await this.ratio(u)})}return this.pages(P,D,top)},
  /* The photos of one photo page are kept whole, without a title and without a fixed page break (Jacob 2026-12-28). There is no room for them under the text,
     so they start a new page; when the last lines of the section run on to that page, they print right under those lines. Word does the same (photoRows).
     fresh: there may be room, but the section's pack says next page (phnew has a fixed page break) */
  async restHTML(rest,D,{fresh,top}={}){return (await this.restPages(rest,D,top)).map((b,i)=>`<div class="phpage${fresh&&!i?' phnew':''}">${this.rowsHTML(b.rows)}</div>`).join('')},
  /* The same section after photos were moved to the photo page because they did not fit (ids: their photo ids) */
  kick(s,rest,ids){if(!ids||!ids.length)return {s,rest};const X=new Set(ids),mv=[],cut=(L,cap)=>(L||[]).filter(p=>{if(!X.has(p))return true;mv.push({pid:p,cap});return false});
    const items=s.items.map(it=>(it.photos||[]).some(p=>X.has(p))?{...it,photos:cut(it.photos,it.name+locTxt(it)),_ph:1}:it),photos=cut(s.photos,'');return {s:{...s,items,photos},rest:[...mv,...rest]}},
  /* Heights of all section photos (Jacob 2026-12-26 and 2026-12-28): 2.4, 2.2 or 2 inches, the biggest that fits */
  HTS:[2.4*96,2.2*96,2*96],
  /* Rows of one photo group at box height h. Every photo gets a box of the same size (4:3), upright, wide or very wide, and is shown whole in the middle of it
     or trimmed to fill it (D.phTrim), so how many photos fit never depends on their shape (Jacob 2026-12-29). flow: as many per row as the page is wide, instead of
     the pack's columns. w, bh: the box; pw, ph: the photo in it. A size picked by hand (k) has no box */
  BOX:4/3,
  inRows(P,cols,h,flow,D){const box=p=>{if(p.k){const w=this.handW(p);return {w,bh:w/p.ar,pw:w,ph:w/p.ar,t:false}}const w=h*this.BOX,pw=D.phTrim?w:Math.min(w,h*p.ar);return {w,bh:h,pw,ph:D.phTrim?h:pw/p.ar,t:!!D.phTrim}},R=[];
    for(const p of P){const b=box(p),l=R[R.length-1];if(l&&(flow||(l.P.length<cols&&!p.k===!l.P[0].k))&&l.B.reduce((a,x)=>a+x.w+this.GAP,0)+b.w<=this.W+.5){l.P.push(p);l.B.push(b)}else R.push({P:[p],B:[b]})}
    return R.map(r=>{const o={P:r.P,h:Math.max(...r.B.map(b=>b.bh))};for(const k of ['w','bh','pw','ph','t'])o[k]=r.B.map(b=>b[k]);return o})},
  /* How many pages the blocks take when each block is kept whole, like the printed page. Infinity when the last section's own photos would start a page
     by themselves (Jacob 2026-12-27: 2 photos alone on a page and the other 2 on the next one). slack: room left free at the bottom of each page */
  count(secs,split,D,slack){let n=1,start=null,alone=false;const PH=this.PH-HFW.px(D)-slack,last=secs[secs.length-1],walk=el=>{for(const c of el.children){if(c.classList.contains('ritem')&&(split||c.offsetHeight>PH)){walk(c);continue}if(!c.offsetHeight)continue;
      const r=c.getBoundingClientRect();if(start==null)start=r.top;if(c.classList.contains('phnew')||(r.bottom-start>PH&&r.top>start+4)){n++;start=r.top;if(c.parentElement===last&&c.classList.contains('phgrid'))alone=true}while(r.bottom-start>PH){n++;start+=PH}}};for(const s of secs)walk(s);return alone?Infinity:n},
  /* Printed lines come out a little taller or shorter than measured, and over several pages that adds up. A layout must work at each of these */
  SLACK:[20,10,0],
  /* Photos that stay with the text: tried on a hidden page at 2.4, 2.2 and 2 inches high, first in the template's columns, then closer together.
     As many photos as possible stay, then the biggest height that keeps that many (Jacob 2026-12-28: no dead space under 2 photos while the rest is on another page).
     The others move to the section's photo page, last one first. In sections that run together, up to 3 photos without any room run on to the next page instead. */
  async fit(html,D){const box=document.createElement('div');box.setAttribute('aria-hidden','true');box.style.cssText=`position:absolute;left:0;top:0;width:${this.W}px;visibility:hidden;overflow:hidden;height:0;zoom:${1/(parseFloat(getComputedStyle(document.documentElement).zoom)||1)}`;
    box.innerHTML=html;const map={},moved={},more={},Z=D._phsz||{},REG=D._reg||{};if(!box.querySelector('[data-fit]'))return {html,map,moved,more};document.body.append(box);
    try{await Promise.all([...box.querySelectorAll('section img')].map(i=>i.complete&&i.naturalWidth?0:new Promise(r=>{i.onload=i.onerror=r;setTimeout(r,8000)})));const split=!!box.querySelector('.pfsplit');
      for(const sec of box.querySelectorAll('section[data-sid]')){const G=[...sec.querySelectorAll('[data-fit]')];if(!G.length)continue;const sid=sec.dataset.sid,reg=REG[sid]||{rest:[],cap:{}},own=sec.classList.contains('pbreak');
        const PG=G.map(g=>[...g.querySelectorAll('img')].map(i=>{const u=i.getAttribute('src'),pid=pidOfURL(u);return {u,pid,ar:i.naturalWidth/i.naturalHeight||4/3,k:Z[pid]||0,cap:g.classList.contains('rcap')?reg.cap[pid]||'':''}}));
        G.forEach(g=>{g.removeAttribute('data-fit');g.className=g.className.replace('rgrid','phgrid');g.style.gridTemplateColumns=''});
        const pgs=[...sec.querySelectorAll(':scope > .phpage')];pgs.forEach(x=>x.remove());
        const secs=[sec];if(!own)for(let e=sec.previousElementSibling;e&&!e.classList.contains('pcover');e=e.previousElementSibling){secs.unshift(e);if(e.classList.contains('pbreak'))break}
        const total=PG.flat().length,cap=reg.s?this.cap(reg.s,D):Infinity,lim=Math.min(total,cap),cols=this.cols(D),put=(n,h,flow)=>{let left=n;const out=PG.map(P=>{const Q=P.slice(0,Math.max(0,left));left-=P.length;return this.inRows(Q,cols,h,flow,D)});G.forEach((g,i)=>{g.innerHTML=this.rowsHTML(out[i]);g.style.display=out[i].length?'':'none'});return out};
        put(0,0);const cnt=()=>this.SLACK.map(x=>this.count(secs,split,D,x)),base=cnt(),tryIt=(n,h,flow)=>{const o=put(n,h,flow);return cnt().every((x,i)=>x<=base[i])?o:null},low=this.HTS[2],fits=n=>!!(tryIt(n,low,false)||tryIt(n,low,true));
        /* The most photos that fit at 2 inches, found by halving */
        let R=null,n=0,top;if(lim&&fits(lim))n=lim;else for(let hi=lim;hi-n>1;){const m=(n+hi)>>1;if(fits(m))n=m;else hi=m}
        if(n)for(const flow of [false,true]){for(const h of this.HTS)if(R=tryIt(n,h,flow)){top=h;break}if(R)break}
        if(R);else if(!own&&total<=Math.min(3,cap)&&!reg.rest.length&&D._room!==sid){n=total;R=put(n,low,false)}else{n=0;put(0,0)}
        if(R)PG.forEach((P,i)=>{if(R[i].length)map[R[i].flatMap(r=>r.P.map(p=>p.pid)).join()]=R[i]});
        G.forEach(g=>{if(!g.innerHTML)g.remove()});
        if(n<total){const mv=PG.flat().slice(n).map(p=>({pid:p.pid,cap:reg.cap[p.pid]||''}));moved[sid]=mv.map(x=>x.pid);
          /* A 2 pack is full, or a 6 pack belongs on the next page. When the section's text already runs on to a next page, the 6 pack may print under it */
          more[sid]={top,fresh:cap===2?n>0:cap===0&&!(own&&base[0]>1)};sec.insertAdjacentHTML('beforeend',await this.restHTML([...mv,...reg.rest],D,more[sid]))}
        else pgs.forEach(x=>sec.append(x))}
      return {html:box.innerHTML,map,moved,more}}finally{box.remove()}},
  /* ---- The settings card (Report design & layout) ---- */
  cells(n,cols){return `<span class="pkc" style="grid-template-columns:repeat(${cols},1fr)">${Array.from({length:n},(_,i)=>`<u>${i+1}</u>`).join('')}</span>`},
  mini(D,body){const b=PBDR.of(D);return `<div class="pbprev"><div style="border:${b.w}pt solid #${b.c}">${body}</div></div>`},
  demo(D){const c=this.cols(D),ln=w=>`<i style="width:${w}%"></i>`,bar=`<i style="height:8px;background:#${D.accent}"></i>`;
    return `<div class="pkdemo" role="img" aria-label="Preview: a section page and a photo page">${this.mini(D,bar+ln(92)+ln(70)+(D.phPage?this.cells(c*2,c):this.cells(2,2))+ln(85)+ln(60))}${D.phPage?this.mini(D,this.cells(this.PER,this.ROW)):''}</div>`},
  card(D,seg){D={...D,phSec:this.secKey(D)};const b=PBDR.of(D),pk=(k,v,n,c,l)=>`<button type="button" class="pkb${String(D[k])===v?' on':''}" data-a="dz" data-k="${k}" data-v="${v}" aria-pressed="${String(D[k])===v}">${this.cells(n,c)}<b>${l}</b></button>`;
    return `<div class="card" id="dz-border"><b>Page border</b><div class="muted">Prints on every page of reports made from this template, in the PDF and in Word.</div>
     <div class="muted">Width</div>${seg('bdW',PBDR.W)}${b.w?`<div class="muted">Color</div>${palRow('bg','pbdr',b.c.toUpperCase())}`:''}</div>
    <div class="card" id="dz-packs"><b>Photo packs</b><div class="muted">The numbers show the order photos print in.</div>${seg('phPage',[['true','Photo packs'],['false','Simple grid']])}
     ${this.demo(D)}
     ${D.phPage?`<div style="font-weight:600">1. On the section's page</div><div class="pks">${Object.entries(this.SEC).map(([k,[c,l]])=>pk('phSec',k,c*2,c,l)).join('')}</div>
     <div class="muted">Photos fill the space under the section's text, row by row. The boxes are 2.4, 2.2 or 2 inches high: smaller when that fits another row. Photos that don't fit go on a photo page. In Edit template, each section can use a 2 pack or a 6 pack instead.</div>
     <div style="font-weight:600">2. The rest, on photo pages after the section</div><div class="muted">Photos without room go on a photo page, up to ${this.PER} on a page, in boxes of the same size, also 2 to 2.4 inches high.</div>
     <div style="font-weight:600">Upright and wide photos in the boxes</div>${seg('phTrim',[['false','Show the whole photo'],['true','Trim to fill the box']])}
     <div class="muted">${D.phTrim?'Every photo fills its box. An upright photo loses its top and bottom and a very wide one its sides, so check that nothing important is cut off.':'Nothing is cut off. An upright or very wide photo has blank space around it in its box.'} A size you pick in Proofread &amp; edit stays as you set it.</div>`:''}</div>`}};
