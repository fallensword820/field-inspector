/* Short rows side by side (Jacob 2027-01-01, up to 3 since 2027-01-02), per template section (section.sbs, Edit template > + Setting): unset = every row on its own line, 1 = up to 2 on a line (the first "On"), 3 = up to 3.
   Named rows of ONE item that follow each other share a printed line when they fit on it whole ("Adequate Flow: Adequate   Adequate Drainage: Adequate").
   With 3, a line that has no room for three takes two. Never cut or made smaller, and a row with more comments or bullets under it keeps its own line. A named row on the heading line
   ([Electric] Outlets: ...) can take the next rows too; a comment there without a row name can't.
   The fit is worked out once, with Calibri's letter widths on any device, so the screen, the PDF and Word put the same rows together. If a device's own letters are wider, the last row just moves under the first. */
const SBS={GAP:24,W:672,TD:470,/* px at 96 per inch: between the two, the page's text, the right cell of a section printed as a table */
  on:(s,D)=>{const M=D.sbs||{};const v=M[baseName(s)]??M[s.name];return v?v===3?3:2:0},/* most rows on one line, 0 = off */
  /* Width of [[text, {b, sz, font}]...] with base letters of px pixels */
  cx:null,
  w(runs,px){const c=this.cx||(this.cx=document.createElement('canvas').getContext('2d')),T='The quick brown fox jumps over the lazy dog. INSPECTION 0123456789';c.font='100px Calibri,Carlito,sans-serif';const k=CALIBRI_W/c.measureText(T).width;let w=0;
    for(const [t,o={}] of runs){if(!t)continue;const own=o.font&&o.font!=='Calibri';c.font=`${o.b?'700 ':''}100px ${own?`'${o.font}',`:''}Calibri,Carlito,sans-serif`;w+=c.measureText(t).width/100*(o.pt?o.pt*96/72:px*SZ[szKey(o.sz)].k)*(own?1:k)+(hlKey(o.hl)?6:0)}return w*1.02},
  px:D=>TEXT[D.text].pt*96/72,
  runs(R,D){const e=R.first?effStyle(R.first,D):{};return [[R.label?R.label+': ':'',TSZ.sbs(D,'row')],[R.val+R.sep,TSZ.sbs(D,'opt')],[R.first?R.first.text:'',{...e}]]},
  can:R=>!!(R&&R.label&&(R.val||R.first)&&!R.rest.length&&!/\n/.test(R.first?R.first.text:'')),
  /* Where the rows after the first start (px from the left), from their widths: at the next column (halves or thirds of the line), so lines match up under each other,
     or else right after the row before. null = no room */
  at(ws,W,n){const G=this.GAP,C=W/n;for(const col of [1,0]){const out=[];let end=ws[0],ok=true;for(const w of ws.slice(1)){const x=col?Math.ceil((end+G)/C-1e-6)*C:end+G;if(x+w>W+.01){ok=false;break}out.push(x);end=x+w}if(ok)return out}return null},
  /* blocks (blkRow results) -> [{R, more: [{R, at}]}]: more = the rows beside it, at = where each starts as a share of the line. n = most rows on a line (SBS.on). head = width of what stands on the heading line; hd = the rows beside that */
  plan(blocks,D,n,{W=this.W,head=0}={}){const px=this.px(D),out=[],wd=R=>this.w(this.runs(R,D),px);let k=0,hd=[];
    const take=w=>{const c=[];while(c.length<n-1&&this.can(blocks[k+c.length]))c.push(blocks[k+c.length]);
      for(;c.length;c.pop()){const at=this.at([w,...c.map(wd)],W,n);if(at){k+=c.length;return c.map((R,i)=>({R,at:at[i]/W}))}}return []};
    if(n&&head)hd=take(head);
    while(k<blocks.length){const R=blocks[k++];out.push({R,more:n&&this.can(R)?take(wd(R)):[]})}
    return {hd,rows:out}},
  /* Width of the heading line, when its only row is a named one and the rows print right under it; else 0 */
  head(it,D,BH){const b=BH.bits[0],o=D.order||[];if(BH.bits.length!==1||!b.label||!(b.val||b.cm)||/\n/.test(b.cm?b.cm.text:'')||o.indexOf('mat')!==o.indexOf('head')+1)return 0;
    const h=D.itemHead||H0,px=this.px(D),r=RMAP[it.rating];
    return this.w([[it.name+locTxt(it),{b:h.b!==false,sz:h.sz,font:h.font,pt:TSZ.head(D,'item',h)/(12/11)}]],px*12/11)+(r?this.w([['  '+r.label.toUpperCase()+'  ',{b:1}]],px)+8:0)+14+this.w(this.runs({label:b.label,val:b.val,sep:b.sep,first:b.cm},D),px)},
  /* Screen and PDF: boxes that wrap under each other when they don't fit after all. a = the first row's HTML, more = [{R, at}], row = draws one */
  html(a,more,row,cls=''){const X=[0,...more.map(m=>m.at)];return `<div class="sbs">${[a,...more.map(m=>row(m.R))].map((h,i)=>`<div${i&&cls?` class="${cls}"`:''}${i<more.length?` style="min-width:calc(${((X[i+1]-X[i])*100).toFixed(2)}% - ${SBS.GAP}px)"`:''}>${h}</div>`).join('')}</div>`},
  /* Edit template */
  set(s,v){if(+v)s.sbs=+v;else delete s.sbs},
  txt:v=>v?v===3?'up to 3':'up to 2':'1',
  opt(s,si){const d=S.tpl.sections.filter(x=>x!==s&&(x.sbs||0)!==(s.sbs||0)).length;return `<div class="foldopt"><span>Short rows on one line in the report</span>${foldSeg('tsbs',s.sbs||0,si,[[0,'1'],[1,'Up to 2'],[3,'Up to 3']])}</div><div class="muted" style="font-size:13px">2 or 3: short rows of the same item (Brand, Age, Serial Number) print beside each other when they fit. A long row keeps its own line.</div>${d?`<button type="button" class="btn small" data-a="tsbsall" data-si="${si}" style="align-self:flex-start">Use ${this.txt(s.sbs)} in the other ${d===1?'section':d+' sections'} too</button>`:''}`}};
