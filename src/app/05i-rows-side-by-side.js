/* Short rows side by side (Jacob 2027-01-01), On / Off per template section (section.sbs, Edit template > + Setting; off unless turned on):
   two named rows of ONE item that follow each other share a printed line when both fit on it whole ("Adequate Flow: Adequate   Adequate Drainage: Adequate").
   Never more than two, never cut or made smaller, and a row with more comments or bullets under it keeps its own line. A named row on the heading line
   ([Electric] Outlets: ...) can take the next row too; a comment there without a row name can't.
   The fit is worked out once, with Calibri's letter widths on any device, so the screen, the PDF and Word pair the same rows. If a device's own letters are wider, the second row just moves under the first. */
const SBS={GAP:24,W:672,TD:470,/* px at 96 per inch: between the two, the page's text, the right cell of a section printed as a table */
  on:(s,D)=>{const M=D.sbs||{};return !!(M[baseName(s)]??M[s.name])},
  /* Width of [[text, {b, sz, font}]...] with base letters of px pixels */
  cx:null,
  w(runs,px){const c=this.cx||(this.cx=document.createElement('canvas').getContext('2d')),T='The quick brown fox jumps over the lazy dog. INSPECTION 0123456789';c.font='100px Calibri,Carlito,sans-serif';const k=CALIBRI_W/c.measureText(T).width;let w=0;
    for(const [t,o={}] of runs){if(!t)continue;const own=o.font&&o.font!=='Calibri';c.font=`${o.b?'700 ':''}100px ${own?`'${o.font}',`:''}Calibri,Carlito,sans-serif`;w+=c.measureText(t).width/100*(o.pt?o.pt*96/72:px*SZ[szKey(o.sz)].k)*(own?1:k)}return w*1.02},
  px:D=>TEXT[D.text].pt*96/72,
  runs(R,D){const e=R.first?effStyle(R.first,D):{};return [[R.label?R.label+': ':'',{b:!D.rowHead||D.rowHead.b!==false,pt:TSZ.head(D,'row',D.rowHead),sz:D.rowHead&&D.rowHead.sz,font:D.rowHead&&D.rowHead.font}],[R.val+R.sep,{pt:TSZ.of(D,'opt')}],[R.first?R.first.text:'',{...e}]]},
  can:R=>!!(R&&R.label&&(R.val||R.first)&&!R.rest.length&&!/\n/.test(R.first?R.first.text:'')),
  /* Where the second row starts (px from the left): the middle of the line, so pairs line up under each other, or right after a longer first row. 0 = no room */
  x(a,b,W){const G=this.GAP,at=a+G<=W/2&&b<=W/2?W/2:a+G;return at+b<=W?at:0},
  /* blocks (blkRow results) -> [{R, R2, at}]: at = the second row's start as a share of the line. head = what stands on the heading line: {w, R} */
  plan(blocks,D,on,{W=this.W,head=null}={}){const px=this.px(D),out=[],wd=R=>this.w(this.runs(R,D),px);let k=0,hd=null;
    if(on&&head&&this.can(blocks[0])){const x=this.x(head,wd(blocks[0]),W);if(x)hd={R2:blocks[k++],at:x/W}}
    while(k<blocks.length){const R=blocks[k++],n=blocks[k],x=on&&this.can(R)&&this.can(n)?this.x(wd(R),wd(n),W):0;if(x){out.push({R,R2:n,at:x/W});k++}else out.push({R})}
    return {hd,rows:out}},
  /* Width of the heading line, when its only row is a named one and the rows print right under it; else 0 */
  head(it,D,BH){const b=BH.bits[0],o=D.order||[];if(BH.bits.length!==1||!b.label||!(b.val||b.cm)||/\n/.test(b.cm?b.cm.text:'')||o.indexOf('mat')!==o.indexOf('head')+1)return 0;
    const h=D.itemHead||H0,px=this.px(D),r=RMAP[it.rating];
    return this.w([[it.name+locTxt(it),{b:h.b!==false,sz:h.sz,font:h.font,pt:TSZ.head(D,'item',h)/(12/11)}]],px*12/11)+(r?this.w([['  '+r.label.toUpperCase()+'  ',{b:1}]],px)+8:0)+14+this.w(this.runs({label:b.label,val:b.val,sep:b.sep,first:b.cm},D),px)},
  /* Screen and PDF: two boxes that wrap under each other when they don't fit after all */
  html:(a,b,at)=>`<div class="sbs"><div style="min-width:calc(${(at*100).toFixed(2)}% - ${SBS.GAP}px)">${a}</div><div>${b}</div></div>`,
  /* Edit template */
  opt(s,si){const d=S.tpl.sections.filter(x=>x!==s&&!!x.sbs!==!!s.sbs).length;return `<div class="foldopt"><span>Short rows side by side in the report</span>${foldSeg('tsbs',s.sbs?1:0,si,[[0,'Off'],[1,'On']])}</div><div class="muted" style="font-size:13px">On: two short rows of the same item print on one line when both fit.</div>${d?`<button type="button" class="btn small" data-a="tsbsall" data-si="${si}" style="align-self:flex-start">Turn it ${s.sbs?'on':'off'} in the other ${d===1?'section':d+' sections'} too</button>`:''}`}};
