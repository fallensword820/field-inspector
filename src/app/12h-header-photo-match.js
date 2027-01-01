/* ---------- Section header photos: one size in every section (Jacob 2026-12-28, 2027-01-01) ----------
   Used for every header with photos in the left / center / right spots; a full-width photo has its own size (wideHPHTML).
   Each template picture fits the same box, a third of the page wide and as tall as the height set in Report design & layout, also when the spots beside it are empty.
   So the section logo is the same size in every section. Left and right are as tall as each other and never taller than the logo.
   Photos of this inspection get that same height. Without any template picture: the height set in Report design, or 1.75" when none was picked.
   Every picture keeps its shape. Only photos of this inspection are ever trimmed (at the sides, when too wide for the space); template pictures never are, they often hold text.
   size() works the sizes out in px (96 per inch) on a 7" wide page, for the PDF, Proofread & edit (html), Word (word) and the preview in Report design. */
const HPM={W:672,GAP:8,DEF:168,MIN:72,/* a very flat picture doesn't shrink the others below 0.75" */
  dims(url){return new Promise(r=>{if(!url)return r(null);const m=new Image();m.onload=()=>r(m.naturalWidth&&m.naturalHeight?{w:m.naturalWidth,h:m.naturalHeight}:null);m.onerror=()=>r(null);m.src=url})},
  /* null = nothing in the header, or one full-width photo */
  async plan(s,D){const HP=headPids(s,D);if(HP.w)return null;const T=tplHP(s,D),K=['l','c','r'].filter(k=>HP[k]);if(!K.length)return null;
    const d={};for(const k of K)d[k]=await this.dims(await photoURL(HP[k]))||{w:4,h:3};
    const o=this.size(d,k=>HP[k]!==T[k],D);for(const k of K)o[k].pid=HP[k];return o},
  /* d = the pictures' own sizes by spot, own(k) = a photo of this inspection */
  size(d,own,D){const W=this.W,G=this.GAP,third=(W-2*G)/3,K=Object.keys(d),T=K.filter(k=>!own(k)),o={},
      tall=k=>Math.min(third/d[k].w*d[k].h,hpPx(D)),H=T.length?Math.max(this.MIN,Math.min(...T.map(tall))):D.hpIn?hpPx(D):this.DEF;
    for(const k of T){const h=k==='c'?tall(k):Math.min(tall(k),H);o[k]={w:d[k].w/d[k].h*h,h}}
    const need=k=>!d[k]?0:own(k)?d[k].w/d[k].h*H:o[k].w,cap={};
    if(d.c){/* the center stays in the middle, so both sides get the same room */const side=Math.max(third,(W-2*G-need('c'))/2),used=Math.max(...['l','r'].map(k=>Math.min(need(k),side)));cap.l=cap.r=side;cap.c=used?W-2*G-2*used:W}
    else for(const [k,q] of [['l','r'],['r','l']])cap[k]=d[q]?Math.max((W-G)/2,W-G-need(q)):W;
    for(const k of K)if(own(k)){const n=need(k),w=Math.min(n,cap[k]);o[k]={w,h:H,trim:n-w>1}}
    for(const k of K){o[k].w=Math.round(o[k].w);o[k].h=Math.round(o[k].h)}return o},
  /* On a narrower page (phone preview) everything shrinks together */
  html(o,u,D){const q=x=>`min(${x}px,${(x/this.W*100).toFixed(3)}cqw)`,im=(k,st)=>`<div style="${st}">${o[k]?`<img alt="" src="${u[k]}" style="display:inline-block;vertical-align:middle;width:${q(o[k].w)};height:${q(o[k].h)};max-width:none;max-height:none;object-fit:cover;border-radius:4px">`:''}</div>`,side=o.c?'flex:1 1 0;min-width:0;':'flex:none;';
    return `<div class="hpmatch" style="container-type:inline-size;margin:0 0 ${hpGapOf(D).px}px"><div style="display:flex;align-items:center;justify-content:space-between">${im('l',side+'text-align:left')}${o.c?im('c','flex:none'):''}${im('r',side+'text-align:right')}</div></div>`},
  /* img(blob, part) makes the Word picture; the columns are as wide as their photos, so nothing is squeezed */
  async word(X,o,D,NOB,img){const {Paragraph,TextRun,Table,TableRow,TableCell,WidthType,AlignmentType,VerticalAlign}=X,A={l:AlignmentType.LEFT,c:AlignmentType.CENTER,r:AlignmentType.RIGHT},W=this.W,
      c=o.c?o.c.w:0,cols=o.c?(o.l||o.r?[['l',(W-c)/2],['c',c],['r',(W-c)/2]]:[['c',W]]):o.l&&o.r?[['l',W-o.r.w],['r',o.r.w]]:[[o.l?'l':'r',W]],cw=cols.map(x=>Math.round(x[1]*15)),cells=[];
    for(const [i,[k]] of cols.entries()){const ph=o[k]&&await DB.get('photos',o[k].pid);cells.push(new TableCell({width:{size:cw[i],type:WidthType.DXA},verticalAlign:VerticalAlign.CENTER,margins:{top:0,bottom:0,left:0,right:0},children:[new Paragraph({alignment:A[k],spacing:{before:0,after:0},children:ph?[await img(ph.blob,o[k])]:[]})]}))}
    return [new Table({width:{size:cw.reduce((a,b)=>a+b,0),type:WidthType.DXA},columnWidths:cw,layout:'fixed',borders:NOB,rows:[new TableRow({cantSplit:true,children:cells})]}),new Paragraph({spacing:{before:0,after:hpGapOf(D).tw,line:20,lineRule:'exact'},children:[new TextRun({text:'',size:2})]})]}
};
