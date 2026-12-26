/* ---------- Full-width line and picture in the report header and footer (Jacob 2026-12-26) ----------
   Set per template in Report design & layout, beside the left / center / right spots: design.hf.head and design.hf.foot each take
   w = text, wa = its alignment (l, c, r), ws = its size in points ('' = same as the spots), wp = picture (photo id), wh = picture height in inches ('' = whole picture).
   Header, top down: picture, text, spots, line. Footer: spots, text, picture. The margins grow only when the normal ones are too small;
   xt / xb = the extra height at the top / bottom in px (96 per inch), so the text area is that much shorter.
   make() works out the sizes once per report (kept on D._hw); the PDF, Word and Proofread & edit all draw from it. */
const HFW={W:682,T:72,B:82,EDGE:40,/* paper edge to the outermost part: inside the page border */GAP:4,/* between two parts */BODY:8,/* to the report text */
  HMAX:1.5,HTS:[['','Whole picture'],['0.3','0.3 in high'],['0.5','0.5 in high'],['0.75','0.75 in high'],['1','1 in high'],['1.25','1.25 in high']],
  SIZES:[['','Same size as the rest'],['7','7 pt'],['8','8 pt'],['9','9 pt'],['10','10 pt'],['12','12 pt'],['14','14 pt'],['18','18 pt'],['24','24 pt']],
  AL:{l:'left',c:'center',r:'right'},pics:new Map(),FONT:'Calibri,Carlito,sans-serif',
  has:o=>!!(String(o.w||'').trim()||o.wp),
  /* The picture at its printed size (3 dots per px): the full width, trimmed top and bottom to wh. A tall picture shown whole stops at 1.5 inches and is centered. */
  pic(pid,wh){const k=pid+'|'+(wh||'');if(!this.pics.has(k)){const p=this.draw(pid,wh).catch(()=>null);this.pics.set(k,p);p.then(x=>{if(!x)this.pics.delete(k)});if(this.pics.size>8)this.pics.delete(this.pics.keys().next().value)}return this.pics.get(k)},
  async draw(pid,wh){const r=await DB.get('photos',pid);if(!r)return null;const bm=await createImageBitmap(r.blob),W=this.W,full=W*bm.height/bm.width,set=(parseFloat(wh)||0)*96,h=Math.max(4,Math.round(Math.min(full,set||this.HMAX*96))),
      c=document.createElement('canvas');c.width=W*3;c.height=h*3;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality='high';
    const w=set?W:Math.min(W,h*bm.width/bm.height),H=w*bm.height/bm.width;x.drawImage(bm,(W-w)/2*3,(h-H)/2*3,w*3,H*3);
    const blob=await new Promise(res=>c.toBlob(res,'image/jpeg',.92)),jpg=c.toDataURL('image/jpeg',.92);
    return {h,blob,jpg,narrow:w<W-2,svg:'data:image/svg+xml;base64,'+btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${h}"><image href="${jpg}" width="${W}" height="${h}"/></svg>`)}},
  textH(t,pt){if(!t.trim())return 0;const d=document.createElement('div');d.style.cssText=`position:absolute;left:0;top:0;visibility:hidden;width:${this.W}px;font:${pt}pt/1.25 ${this.FONT};white-space:pre-wrap;overflow-wrap:anywhere;zoom:${1/(parseFloat(getComputedStyle(document.documentElement).zoom)||1)}`;
    d.textContent=t.replace(/\{pages?\}/g,'99');document.body.append(d);const h=d.offsetHeight;d.remove();return Math.ceil(h)},
  /* Lines of the tallest spot. When the three don't fit beside each other, they share the width by their length and wrap. */
  lines(s,sz){const c=this._c||(this._c=document.createElement('canvas').getContext('2d'));c.font=`${sz*96/72}px ${this.FONT}`;const L=['l','c','r'].filter(k=>s[k].trim()).map(k=>s[k].split('\n').map(t=>c.measureText(t.replace(/\{pages?\}/g,'99')).width)),
      w=L.map(x=>Math.max(...x)),sum=w.reduce((a,b)=>a+b,0);return Math.max(...L.map((x,k)=>x.reduce((a,b)=>a+Math.max(1,sum>this.W?Math.ceil(b*1.08/(this.W*w[k]/sum)):1),0)))},
  /* null when neither the header nor the footer has a full-width part: then nothing changes */
  async make(D,info){const H=hfResolved(D,info);if(!this.has(H.head)&&!this.has(H.foot))return null;const o={xt:0,xb:0},sz=+H.sz||8;
    for(const p of ['head','foot']){const s=H[p],pt=+s.ws||sz,t=s.w||'',n=Math.max(0,...['l','c','r'].map(k=>s[k].trim()?s[k].split('\n').length:0));
      const pic=s.wp?await this.pic(s.wp,s.wh):null,th=this.textH(t,pt),sp=n?Math.ceil(this.lines(s,sz)*sz*96/72*1.25):0,parts=[pic&&pic.h,th,sp].filter(Boolean);
      if(!pic&&!th)continue;const line=p==='head'&&H.line?4:0,h=parts.reduce((a,b)=>a+b,0)+(parts.length-1)*this.GAP+line;
      o[p]={pic,t,th,pt,a:this.AL[s.wa]?s.wa:'c',sp,h,line}}
    if(o.head)o.xt=Math.max(0,this.EDGE+o.head.h+this.BODY-this.T);if(o.foot)o.xb=Math.max(0,this.EDGE+o.foot.h+this.BODY-this.B);return o.head||o.foot?o:null},
  px:D=>D._hw?D._hw.xt+D._hw.xb:0,
  /* PDF: the picture and the text sit in the page's corner boxes, stretched over the whole width.
     off = how far the page margin ends before the report text (the border has room inside it) */
  css(p,g,h){const b=h.bd,brd=b&&b.w?PBDR.IN*96:0,left=.7*96,head=p==='head',v=head?'top':'bottom',inner=head?'bottom':'top',
      off=brd?(head?this.T+h.wide.xt:this.B+h.wide.xb)-brd:0,side=-(this.W+(brd?left-brd:0)),font=pt=>`font:${pt}pt/1.25 ${this.FONT};color:#5f6b77;white-space:pre-wrap;`;
    let y=this.BODY,line=g.line,out='';const put=(H,draw)=>{out+=draw(`height:${H}px;margin-${inner}:${(y-off).toFixed(1)}px;${line?'border-bottom:1px solid #d5dbe2;padding-bottom:3px;':''}`);y+=H+line+this.GAP;line=0};
    if(g.sp)put(g.sp,c=>['l','c','r'].filter(k=>h[p][k].trim()||line).map(k=>`@${v}-${this.AL[k]}{${c}${brd&&k!=='c'?`margin-${this.AL[k]}:${left-brd}px;`:''}content:${cssContent(h[p][k])};${font(h.sz||8)}vertical-align:${head?'bottom':'top'}}`).join(''));
    if(g.th)put(g.th,c=>`@${v}-right-corner{${c}width:${this.W}px;margin-left:${side}px;content:${cssContent(g.t)};${font(g.pt)}overflow-wrap:anywhere;text-align:${this.AL[g.a]};vertical-align:top}`);
    if(g.pic)put(g.pic.h,c=>`@${v}-left-corner{${c}width:${this.W}px;margin-right:${side}px;content:url("${g.pic.svg}");line-height:0;text-align:left;vertical-align:top}`);
    return out},
  /* Proofread & edit and the preview in Report design: the same parts as HTML. spots = the left / center / right row */
  html(p,g,spots,url){const L=g.line?'border-bottom:1px solid #d5dbe2;padding-bottom:3px;':'',a=[];
    if(g.sp)a.push([`height:${g.sp}px;`,spots]);if(g.th)a.push([`height:${g.th}px;font-size:${g.pt}pt;text-align:${this.AL[g.a]};white-space:pre-wrap;overflow-wrap:anywhere;`,esc(g.t)]);
    if(g.pic)a.push([`height:${g.pic.h}px;`,`<img src="${url||g.pic.jpg}" alt="Full-width picture" style="display:block;width:100%;height:100%">`]);
    const r=a.map(([st,x],k)=>`<div class="hfw" style="${st}${k?'':L}">${x}</div>`);return (p==='head'?r.reverse():r).join('')},
  /* Word: paragraphs above (header) or below (footer) the table with the spots */
  async word(X,p,g,D,runs,table){const {Paragraph,TextRun,ImageRun,AlignmentType,BorderStyle}=X,A={l:AlignmentType.LEFT,c:AlignmentType.CENTER,r:AlignmentType.RIGHT},K=672/this.W,B={bottom:{style:BorderStyle.SINGLE,size:4,color:'D5DBE2',space:3}},gap=this.GAP*15,a=[];
    if(g.sp)a.push(table);
    if(g.th)a.push(l=>{const T=g.t.split('\n'),n=T.length;return T.map((t,k)=>new Paragraph({alignment:A[g.a],spacing:{before:0,after:k===n-1&&!l?gap:0},...(l&&k===n-1?{border:B}:{}),children:[new TextRun({children:runs(t),size:Math.round(g.pt*2),color:'5F6B77'})]}))});
    if(g.pic){const data=await g.pic.blob.arrayBuffer();a.push(l=>[new Paragraph({alignment:A.c,spacing:{before:0,after:l?0:gap},...(l?{border:B}:{}),children:[new ImageRun({type:'jpg',data,transformation:{width:672,height:Math.round(g.pic.h*K)}})]})])}
    const r=a.map((f,k)=>f(!k&&!!g.line));return (p==='head'?r.reverse():r).flat()},
  /* Word page margins in twips: the parts sit where they do in the PDF */
  margins(w){const g=w.head,f=w.foot;return {top:1080+w.xt*15,bottom:1080+w.xb*15,...(g?{header:Math.round((this.T+w.xt-this.BODY-g.h)*15)}:{}),...(f?{footer:Math.round((this.B+w.xb-this.BODY-f.h)*15)}:{})}},
  /* Settings under the three spots (Report design & layout) */
  fields(p,H){const o=H[p],n=p==='head'?'Header':'Footer',sel=(k,opts,l)=>`<select data-hf="${p}:${k}" aria-label="${n} ${l}" style="width:auto;padding:5px 6px;font-size:13px">${opts.map(([v,t])=>`<option value="${v}" ${String(o[k]||(k==='wa'?'c':''))===v?'selected':''}>${t}</option>`).join('')}</select>`,g=S.hfW&&S.hfW[p]&&S.hfW[p].pic;
    return `<label style="display:block;margin-top:4px"><span class="muted">Full width (its own line across the whole page)</span><textarea class="fld" rows="2" data-hf="${p}:w" style="font-size:13px;width:100%">${esc(o.w||'')}</textarea></label>
     <div class="row" style="gap:6px;flex-wrap:wrap;align-items:center;margin-top:6px">${String(o.w||'').trim()?sel('wa',[['l','Left'],['c','Center'],['r','Right']],'full-width text position')+sel('ws',this.SIZES,'full-width text size'):''}
     <label class="btn small" for="hfpic-${p}">${o.wp?'Change picture':'+ Full-width picture'}</label><input type="file" id="hfpic-${p}" data-hfpic="${p}" accept="image/*" hidden>
     ${o.wp?sel('wh',this.HTS,'picture height')+`<button type="button" class="btn small" data-a="hfpicdel" data-k="${p}">Remove picture</button>`:''}</div>
     ${g&&g.narrow?'<div class="muted">This picture is too tall to fill the page width. Pick a height to trim its top and bottom, or use a wide, short picture.</div>':''}`},
  async setPic(p,f){let blob=f;try{const bm=await createImageBitmap(f),k=Math.min(1,2100/bm.width),c=document.createElement('canvas');c.width=Math.round(bm.width*k);c.height=Math.round(bm.height*k);c.getContext('2d').drawImage(bm,0,0,c.width,c.height);
      const png=/png|gif|webp|svg/.test(f.type);blob=await new Promise(r=>c.toBlob(b=>r(b||f),png?'image/png':'image/jpeg',.92))}catch(e){toast('That file is not a picture the app can read');return false}
    const id='ref-hf-'+uid();await DB.put('photos',{id,blob,ref:true});const D=designFrom(S.tpl),H=hfOf(D);H[p].wp=id;D.hf=H;S.tpl.design=D;return true}
};
