/* ---------- Word report ---------- */
let docxLoading=null;
function loadDocx(){if(window.docx)return Promise.resolve();
  return docxLoading||(docxLoading=new Promise((res,rej)=>{const s=document.createElement('script');
    s.src=EMBEDDED?'https://cdn.jsdelivr.net/npm/docx@9.5.1/dist/index.iife.js':'vendor/docx.js';s.onload=res;s.onerror=()=>{docxLoading=null;rej()};document.head.appendChild(s)}))}
/* Progress card while the Word report is built */
const WP={o:null,n:0,total:1,
  open(total){this.close();this.n=0;this.total=Math.max(1,total);const o=document.createElement('div');o.className='overlay';
    o.innerHTML=`<div class="dialog" role="status" aria-live="polite"><b>Building Word report</b><div style="font-size:34px;font-weight:750;font-variant-numeric:tabular-nums" data-pct>0%</div><div class="prog" style="height:10px"><i data-bar style="width:0%"></i></div><div class="muted" data-lbl>Starting…</div></div>`;
    document.body.appendChild(o);this.o=o},
  set(pct,lbl){if(!this.o)return;pct=Math.max(0,Math.min(100,Math.round(pct)));this.o.querySelector('[data-pct]').textContent=pct+'%';this.o.querySelector('[data-bar]').style.width=pct+'%';if(lbl)this.o.querySelector('[data-lbl]').textContent=lbl},
  step(lbl){this.n++;this.set(this.n/this.total*92,lbl)},
  close(){if(this.o){this.o.remove();this.o=null}}};
/* US Letter for every Word file, like the PDF (Jacob 2026-12-23; docx uses A4 unless told). With 0.75" margins the text is 7" (672 px) wide. */
const LETTER={width:12240,height:15840};
async function exportWord(insp){await TFL.need();insp=prnInsp(insp);
  try{await loadDocx()}catch(e){WP.close();toast('Could not load the Word builder. Open the app once with signal so it can save it for offline use.');return}
  const {Document,Packer,Paragraph,TextRun,HeadingLevel,Table,TableRow,TableCell,WidthType,ImageRun,BorderStyle,AlignmentType,ShadingType,Header,Footer,PageNumber,VerticalAlign}=window.docx;
  /* A picked comment, then its lead-in bullets (Word bullet list) */
  const wSubs=(p,D,after)=>[new Paragraph({spacing:{after:(p.subs||[]).length?20:after},keepNext:!!(p.subs||[]).length,children:[new TextRun(wordRun(p.text,effStyle(p,D)))]}),...(p.subs||[]).map((x,k)=>new Paragraph({bullet:{level:0},spacing:{after:k===p.subs.length-1?after:20},children:[new TextRun(wordRun(x.text,effStyle(x,D)))]}))];
  const inf=insp.info,st=stats(insp);
  const D=await designOf(insp),PH=PHOTO[D.photo];
  /* Row spacing (SPI / SPR). An empty spacing paragraph is a whole line high; with Tight it shrinks to almost nothing */
  /* One row of an item, and the tab before a second row on the same line (SBS) */
  const rowRuns=(R,DR)=>[...(R.label?TSZ.rowW(DR,R.label,TextRun,Z,INK):[]),...(R.val?TSZ.optW(DR,R.val,R.sep,TextRun,Z,INK):[]),...(R.first?[new TextRun(wordRun(R.first.text,effStyle(R.first,D)))]:[])],
    sbTab=(more,W=SBS.W)=>more.length?{tabStops:more.map(m=>({type:window.docx.TabStopType.LEFT,position:Math.round(m.at*W*15)}))}:{},sbRuns=(more,D)=>more.flatMap(m=>[new TextRun({children:[new window.docx.Tab()]}),...rowRuns(m.R,D)]);
  const IG=n=>Math.round(n*spI(D).w),RG=n=>Math.round(n*spR(D).w),spacer=s=>new Paragraph(D.spI==='S'?{spacing:{before:IG(s.before||0),after:IG(s.after||0),line:20,lineRule:'exact'},children:[new TextRun({text:'',size:2})]}:{spacing:{before:IG(s.before||0),after:IG(s.after||0)},children:[]});
  const K=TEXT[D.text].pt/11,Z=n=>Math.round(n*K);const NAVY=D.accent,INK='1B2530',MUTED='5F6B77',LIGHT='EEF1F4';
  const COL={S:'2E7D4F',M:'A86A00',D:'B3261E',NI:'5F6B77',NP:'5F6B77'};
  const NB={style:BorderStyle.NONE,size:0,color:'FFFFFF'},NOB={top:NB,bottom:NB,left:NB,right:NB,insideHorizontal:NB,insideVertical:NB};
  const HAIR={style:BorderStyle.SINGLE,size:4,color:'D5DBE2'};
  const P=(text,o={})=>new Paragraph({spacing:{after:100},...o,children:[new TextRun({text:String(text),...(o.run||{})})]});
  const richParas=(R,al)=>R.map(p=>new Paragraph({...(al?{alignment:al}:LAL.word(LAL.of(p))),spacing:{after:p.length?100:0},children:p.map(r=>new TextRun(wordRun(r.t,r)))}));
  const lines=(t,o)=>String(t||'').split('\n').filter(x=>x.trim()).map(x=>P(x,o));
  const fit=async(blob,maxW,maxH)=>{WP.step(`Adding photos… ${WP.n+1} of ${WP.total}`);let w=maxW,h=Math.round(maxW*.75),out=blob;try{const bm=await createImageBitmap(blob);const k=Math.min(maxW/bm.width,maxH/bm.height);w=Math.round(bm.width*k);h=Math.round(bm.height*k);
      /* Keep about twice the printed size: sharp on paper, much smaller file */
      const tw=Math.min(bm.width,w*2);if(tw<bm.width*0.9){const c=document.createElement('canvas');c.width=tw;c.height=Math.round(bm.height*tw/bm.width);c.getContext('2d').drawImage(bm,0,0,c.width,c.height);out=await new Promise(r=>c.toBlob(b=>r(b||blob),'image/jpeg',0.75))}}catch(e){}
    return new ImageRun({type:'jpg',data:await out.arrayBuffer(),transformation:{width:w,height:h}})};
  /* Full-width header photo: page width, trimmed top and bottom to the height set in Edit template (same as wideHPHTML) */
  const fitWide=async(blob,o)=>{const PW=PAGEIN*96,h=parseFloat(o.h)||0;if(!h)return fit(blob,PW,HPWMAX*96);
    let src=blob;try{const bm=await createImageBitmap(blob),ch=Math.round(bm.width*h/PAGEIN);if(ch<bm.height){const c=document.createElement('canvas');c.width=bm.width;c.height=ch;
      c.getContext('2d').drawImage(bm,0,-Math.round((bm.height-ch)*(HPY[o.y||'']??.5)));src=await new Promise(r=>c.toBlob(b=>r(b||blob),'image/jpeg',.9))}}catch(e){}
    return fit(src,PW,HPWMAX*96)};
  const band=(text,o={},h=D.secHead||H0)=>{const SP=TSZ.of(D,'sec')*2;const bg=barOf(h,D);
    if(D.headStyle==='bar'&&bg)return new Paragraph({spacing:{before:0,after:200},shading:{type:ShadingType.CLEAR,fill:bg,color:'auto'},...o,children:[new TextRun(hsRun(o.alignment===AlignmentType.CENTER?text:o.alignment===AlignmentType.RIGHT?text+'\u00a0\u00a0':'  '+text,h,isLight(bg)?INK:'FFFFFF',SP||Z(30)))]});
    if(D.headStyle==='bar')return new Paragraph({spacing:{before:o.pageBreakBefore?0:240,after:200},...o,children:[new TextRun(hsRun(text,h,NAVY,SP||Z(32)))]});
    return new Paragraph({spacing:{before:o.pageBreakBefore?0:240,after:200},border:{bottom:{style:BorderStyle.SINGLE,size:18,color:bg||NAVY,space:2}},...o,children:[new TextRun(hsRun(text,h,NAVY,SP||Z(32)))]})};
  const kvTable=(rows,w=38,sz)=>new Table({width:{size:100,type:WidthType.PERCENTAGE},columnWidths:[w,100-w].map(x=>Math.round(x*100.8)),borders:{...NOB,insideHorizontal:HAIR,bottom:HAIR,top:HAIR},
    rows:rows.map(([k,v])=>new TableRow({children:[
      new TableCell({width:{size:w,type:WidthType.PERCENTAGE},shading:{type:ShadingType.CLEAR,fill:LIGHT,color:'auto'},margins:{top:60,bottom:60,left:120,right:120},children:[new Paragraph({children:[new TextRun({text:k,bold:true,color:NAVY,...(sz?{size:Z(sz)}:{})})]})]}),
      new TableCell({width:{size:100-w,type:WidthType.PERCENTAGE},margins:{top:60,bottom:60,left:120,right:120},children:[new Paragraph({children:[new TextRun({text:String(v),...(sz?{size:Z(sz)}:{})})]})]})]}))});
  const kv4=list=>{const L=(k,w)=>new TableCell({width:{size:w,type:WidthType.PERCENTAGE},shading:{type:ShadingType.CLEAR,fill:LIGHT,color:'auto'},margins:{top:40,bottom:40,left:100,right:80},children:[new Paragraph({children:[new TextRun({text:k,bold:true,color:NAVY,size:Z(19)})]})]});
    const V=(v,w)=>new TableCell({width:{size:w,type:WidthType.PERCENTAGE},margins:{top:40,bottom:40,left:100,right:80},children:[new Paragraph({children:[new TextRun({text:String(v),size:Z(19)})]})]});
    const rows=[];for(let k=0;k<list.length;k+=2){const a=list[k],b=list[k+1]||['',''];rows.push(new TableRow({cantSplit:true,children:[L(a[0],22),V(a[1],28),L(b[0],22),V(b[1],28)]}))}
    return new Table({width:{size:100,type:WidthType.PERCENTAGE},borders:{...NOB,insideHorizontal:HAIR,bottom:HAIR,top:HAIR},rows})};
  /* Rows of photos sized to the page (PHL), scaled for Word: each row is its own table, with a very thin line between so Word doesn't join them.
     whole: the rows stay together on one page (a photo page) */
  const trimTo=async(blob,ar)=>{try{const bm=await createImageBitmap(blob),w=Math.min(bm.width,bm.height*ar),h=w/ar,c=document.createElement('canvas');c.width=Math.round(w);c.height=Math.round(h);c.getContext('2d').drawImage(bm,-(bm.width-w)/2,-(bm.height-h)/2);return await new Promise(r=>c.toBlob(b=>r(b||blob),'image/jpeg',.9))}catch(e){return blob}};
  const PHW=672,photoRows=async(rows,k,whole)=>{const out=[];for(const [ri,r] of rows.entries()){const keepNext=!!whole&&ri<rows.length-1,cells=[],cw=r.w.map(w=>Math.round((w*k+PHL.GAP)*15));
      for(const [i,p] of r.P.entries()){const ph=await DB.get('photos',p.pid),room=Math.max(0,Math.round((r.bh[i]-r.ph[i])*k*7.5));/* half the blank space of the box, above and below the photo */const kids=[new Paragraph({keepNext,spacing:{before:room,after:room},alignment:AlignmentType.CENTER,children:ph?[await fit(r.t[i]?await trimTo(ph.blob,r.pw[i]/r.ph[i]):ph.blob,Math.round(r.pw[i]*k),Math.round(r.ph[i]*k)+1)]:[]})];
        if(r.P.some(x=>x.cap))kids.push(new Paragraph({keepNext,alignment:AlignmentType.CENTER,children:[new TextRun({text:p.cap||'',size:Z(17),color:MUTED})]}));
        cells.push(new TableCell({width:{size:cw[i],type:WidthType.DXA},verticalAlign:VerticalAlign.BOTTOM,margins:{top:40,bottom:20,left:0,right:0},children:kids}))}
      out.push(new Table({alignment:AlignmentType.CENTER,width:{size:cw.reduce((a,b)=>a+b,0),type:WidthType.DXA},columnWidths:cw,layout:'fixed',borders:NOB,rows:[new TableRow({cantSplit:true,children:cells})]}),new Paragraph({keepNext,spacing:{before:0,after:0,line:20,lineRule:'exact'},children:[new TextRun({text:'',size:2})]}))}
    return out};
  /* Sizes of the photos that stay with the text, and the ones that moved to a photo page, as measured for the PDF */
  let PFIT={},PMOV={},PMORE={},ONE={};try{const r=await pdfHTML(insp),f=r.fit;ONE=r.one;if(D.phPage!==false){PFIT=f.map;PMOV=f.moved;PMORE=f.more}}catch(e){}
  /* Smaller text on the overview / property page when it would just run onto another page (onePage) */
  const KS=(k,base)=>k&&k<1?{size:Z(base*k)}:{};
  /* Smaller only when a row is wider than Word's page */
  const wideK=rows=>Math.min(1,...rows.map(r=>(PHW-r.w.length*PHL.GAP)/r.w.reduce((a,w)=>a+w,0)));
  const photoGrid=async(ids,captions,per=PH.per,pw=PH.w,phh=PH.h)=>{if(!captions&&PFIT[ids.join()])return photoRows(PFIT[ids.join()],wideK(PFIT[ids.join()]));const cells=[];const cw=Math.floor(100/per);
    /* Photo sizes picked in Proofread & edit (insp.phsz, in sixths of the page width) */
    const ZS=D._phsz||{};if(per>=1&&per<=3&&ids.some(p=>ZS[p])){const d=6/per,PW={1:95,2:200,3:300,4:400,5:480,6:600},rows=[];let row=[],used=0;
      const pad=()=>{if(!row.length)return;if(used<6)row.push(new TableCell({columnSpan:6-used,width:{size:Math.round((6-used)*100/6),type:WidthType.PERCENTAGE},children:[new Paragraph('')]}));rows.push(new TableRow({cantSplit:true,children:row}));row=[];used=0};
      for(const [n,pid] of ids.entries()){const ph=await DB.get('photos',pid);if(!ph)continue;const k=Math.min(6,ZS[pid]||d);if(used+k>6)pad();
        const kids=[new Paragraph({alignment:AlignmentType.CENTER,children:[await fit(ph.blob,PW[k],Math.round(PW[k]*(k>=6?.78:.8)))]})];
        if(captions&&captions[n])kids.push(new Paragraph({spacing:{before:60},children:[new TextRun({text:captions[n],italics:true,size:Z(18),color:MUTED})]}));
        row.push(new TableCell({...(k>1?{columnSpan:k}:{}),width:{size:Math.round(k*100/6),type:WidthType.PERCENTAGE},margins:{top:80,bottom:80,left:60,right:60},children:kids}));used+=k}
      pad();if(!rows.length)return [];
      return [new Table({width:{size:100,type:WidthType.PERCENTAGE},columnWidths:[1,1,1,1,1,1].map(()=>1700),borders:NOB,rows}),new Paragraph({spacing:{after:120},children:[]})]}
    for(const [n,pid] of ids.entries()){const ph=await DB.get('photos',pid);if(!ph)continue;
      const kids=[new Paragraph({alignment:AlignmentType.CENTER,children:[await fit(ph.blob,pw,phh)]})];
      if(captions&&captions[n])kids.push(new Paragraph({spacing:{before:60},children:[new TextRun({text:captions[n],italics:true,size:Z(18),color:MUTED})]}));
      cells.push(new TableCell({width:{size:cw,type:WidthType.PERCENTAGE},margins:{top:80,bottom:80,left:60,right:60},children:kids}))}
    if(!cells.length)return [];
    const rows=[];for(let k=0;k<cells.length;k+=per){const row=cells.slice(k,k+per);while(row.length<per)row.push(new TableCell({width:{size:cw,type:WidthType.PERCENTAGE},children:[new Paragraph('')]}));rows.push(new TableRow({cantSplit:true,children:row}))}
    return [new Table({width:{size:100,type:WidthType.PERCENTAGE},borders:NOB,rows}),new Paragraph({spacing:{after:120},children:[]})]};
  const addr=[inf.address,inf.city].filter(Boolean).join(', ');
  const inspectorName=INFX.insp(inf);

  /* ---- Page 1: cover (parts, order, alignment and sizes from Report design) ---- */
  const AL={left:AlignmentType.LEFT,center:AlignmentType.CENTER,right:AlignmentType.RIGHT};let cover=[];const CP=[];
  const VIS=cvOf(D).filter(x=>x.on),INROW=new Set(VIS.filter((x,k)=>x.join&&k>0||(VIS[k+1]&&VIS[k+1].join)).map(x=>x.k));
  for(const x of cvOf(D)){if(!x.on)continue;CP.push({x,n0:cover.length});const MW=INROW.has(x.k)?(x.align==='center'?320:160):650;const o={alignment:AL[x.align]||AlignmentType.CENTER,spacing:{before:Math.round((CVGAP[x.gap]?.in||0)*1440),after:80}};
    if(x.k==='logo'&&REP.logo){const lg=await DB.get('photos',REP.logo);if(lg){let h=Math.round((CVLOGO[x.size]||1)*96),w=h*2;try{const bm=await createImageBitmap(lg.blob);w=Math.round(bm.width*h/bm.height);if(w>MW){h=Math.round(h*MW/w);w=MW}}catch(e){}
      cover.push(new Paragraph({...o,children:[new ImageRun({type:/png/.test(lg.blob.type)?'png':'jpg',data:await lg.blob.arrayBuffer(),transformation:{width:w,height:h}})]}))}}
    else if(x.k==='title'&&D.cvTitleImg){const ti=await DB.get('photos',D.cvTitleImg);if(ti){let h=Math.round((CVTIMG[x.size]||.8)*96),w=h*3;try{const bm=await createImageBitmap(ti.blob);w=Math.round(bm.width*h/bm.height);if(w>MW){h=Math.round(h*MW/w);w=MW}}catch(e){}
      cover.push(new Paragraph({...o,children:[new ImageRun({type:/png/.test(ti.blob.type)?'png':'jpg',data:await ti.blob.arrayBuffer(),transformation:{width:w,height:h}})]}))}}
    else if(x.k==='title'){if(D.cvTitle)cover.push(new Paragraph({...o,children:[new TextRun({text:D.cvTitle,bold:true,font:'Times New Roman',size:Math.round(CVPT.title*2*(CVSZ[x.size]?.k||1)),color:INK})]}))}
    else if(x.k==='photo'&&insp.cover){const ph=await DB.get('photos',insp.cover);if(ph)cover.push(new Paragraph({...o,children:[await fit(ph.blob,Math.round((CVPHOTO[x.size]||6)*96),Math.round(7*96))]}))}
    else if(['address','client','date'].includes(x.k)){const sz=Math.round(CVPT[x.k]*2*(CVSZ[x.size]?.k||1));
      if(x.k==='address'&&(inf.address||inf.city))cover.push(new Paragraph({...o,children:[new TextRun({text:inf.address||'',bold:true,size:sz,color:INK}),...(inf.city?[new TextRun({text:inf.city,bold:true,size:sz,color:INK,break:inf.address?1:0})]:[])]}));
      if(x.k==='client'&&inf.client)cover.push(new Paragraph({...o,children:[new TextRun({text:'Prepared for ',size:sz,color:MUTED}),new TextRun({text:inf.client,bold:true,size:sz,color:INK})]}));
      if(x.k==='date'&&inf.date)cover.push(new Paragraph({...o,children:[new TextRun({text:'Inspection date ',size:sz,color:MUTED}),new TextRun({text:fmtDate(inf.date),bold:true,size:sz,color:INK})]}))}}
  /* Parts ticked "Same line as the part above" share a row: a borderless 3-column table, each part in the column of its alignment (Jacob 2026-12-21) */
  {const G=[];CP.forEach((c,k)=>{c.ps=cover.slice(c.n0,k+1<CP.length?CP[k+1].n0:cover.length);if(!c.ps.length)return;if(c.x.join&&G.length)G[G.length-1].push(c);else G.push([c])});
    const out=[];for(const g of G){if(g.length===1){out.push(...g[0].ps);continue}const gap=CVGAP[g[0].x.gap]?.in||0;if(gap)out.push(new Paragraph({spacing:{before:Math.round(gap*1440),after:0},children:[]}));
      out.push(new Table({width:{size:10080,type:WidthType.DXA},columnWidths:[2520,5040,2520],layout:'fixed',borders:NOB,rows:[new TableRow({children:['left','center','right'].map(a=>{const ps=g.filter(c=>(c.x.align||'center')===a).flatMap(c=>c.ps);
        return new TableCell({width:{size:a==='center'?5040:2520,type:WidthType.DXA},margins:{left:0,right:0},verticalAlign:VerticalAlign.CENTER,children:ps.length?ps:[new Paragraph('')]})})})]}))}
    cover=out}
  if(!cover.length)cover.push(new Paragraph(''));

  /* ---- Receipt pages (Report design says where) ---- */
  const RC=await reportRcpts(insp,D);const rcW=async()=>{const out=[];if(!RC)return out;for(const id of RC.ids)out.push(new Paragraph({pageBreakBefore:true,spacing:{after:0},children:[]}),...await rcptDocx(RC.j,id));return out};
  /* ---- Summary block: placed where Report design says (sumPos) ---- */
  const SA=sumAt(insp,D),sumBlock=async()=>{
  if(D.summary){body.push(band('Summary',{pageBreakBefore:body.length>0}),P(RSHOW(st).map(r=>`${r.label}: ${st.c[r.k]}`).join('     '),{run:{color:MUTED}}));
  for(const [rk,title] of [['D','Defects / repairs'],['M','Maintenance items']]){
    const list=[];for(const s of insp.sections)for(const it of s.items)if(kindOf(it)===rk&&inSum(it,D))list.push([s,it]);
    if(!list.length)continue;
    body.push(new Paragraph({heading:HeadingLevel.HEADING_2,spacing:{before:200,after:100},children:[new TextRun({text:`${title} (${list.length})`,color:COL[rk]})]}));
    for(const [s,it] of list){const SP=sumPicked(it,D),k=SP.findIndex(p=>(p.subs||[]).length),A=k<0?SP:SP.slice(0,k+1),R=k<0?[]:SP.slice(k+1);
      body.push(new Paragraph({bullet:{level:0},spacing:{after:k<0?80:20},children:[new TextRun({text:`${s.name}: ${it.name}${locTxt(it)}. `,bold:true}),...A.map(p=>new TextRun(wordRun(p.text+' ',effStyle(p,D)))),...(k<0?[new TextRun({text:sumNotes(it).replace(/\n/g,' '),...TSZ.w(TSZ.of(D,'cmt'))})]:[])]}));
      if(k>=0){for(const x of SP[k].subs)body.push(new Paragraph({bullet:{level:1},spacing:{after:20},children:[new TextRun(wordRun(x.text,effStyle(x,D)))]}));
        const tail=[...R.flatMap(p=>[new TextRun(wordRun(p.text+' ',effStyle(p,D))),...(p.subs||[]).map(x=>new TextRun(wordRun('• '+x.text+' ',effStyle(x,D))))]),new TextRun({text:sumNotes(it).replace(/\n/g,' '),...TSZ.w(TSZ.of(D,'cmt'))})];
        if(R.length||sumNotes(it).trim())body.push(new Paragraph({indent:{left:720},spacing:{after:80},children:tail}))}}
  }
  }
  if(insp.notes){body.push(new Paragraph({heading:HeadingLevel.HEADING_2,spacing:{before:200,after:100},children:[new TextRun({text:'General notes',color:NAVY})]}),...lines(insp.notes))}

  if(RC&&RC.pos==='summary')body.push(...await rcW());
  };
  /* ---- Page 2: overview ---- */
  const OV=await overviewOf(insp);
  /* The final walk-through note prints under the property information when that has its own page, so the overview stays on one page (Jacob 2026-12-27) */
  const PG=D.propAt==='own'?propGroups(inf,addr,inspectorName):[],WALK=!D.ovOn||!D.walk||!OV.walkthrough.trim()?'':PG.length?'prop':'ov';
  /* One paragraph per side; Word draws paragraphs with the same border and shading as one box */
  const walkW=(k=WALK==='prop'?ONE.prop:ONE.ov)=>LAL.groups(OV.walkR).map((g,gi,G)=>new Paragraph({...LAL.word(g.al),spacing:{before:gi?0:300,after:gi===G.length-1?100:0},shading:{type:ShadingType.CLEAR,fill:'FFF4D6',color:'auto'},
    border:{top:{style:BorderStyle.SINGLE,size:8,color:'A86A00',space:6},bottom:{style:BorderStyle.SINGLE,size:8,color:'A86A00',space:6},left:{style:BorderStyle.SINGLE,size:8,color:'A86A00',space:6},right:{style:BorderStyle.SINGLE,size:8,color:'A86A00',space:6}},
    children:[...(gi?[]:[new TextRun({text:'Final walk-through: ',bold:true,...KS(k,22)})]),...g.L.flatMap((p,i)=>[...(i?[new TextRun({text:'',break:1})]:[]),...p.map(r=>new TextRun(wordRun(r.t,r,KS(k,22))))])]}));
  const body=[];const ovBlock=async()=>{if(D.ovOn){{const al=OV.titleAl||D.ovTitleAl||'';body.push(band(OV.title||D.ovTitle||'Inspection Overview',{pageBreakBefore:body.length>0,...LAL.word(al)}))};if(D.ovIntro)body.push(...OV.introR.map(p=>new Paragraph({...LAL.word(LAL.of(p)),spacing:{after:p.length?100:0},children:p.map(r=>new TextRun(wordRun(r.t,r,KS(ONE.ov,22))))})));
  for(const r of OV.refs){if(r.pid){const ph=await DB.get('photos',r.pid);if(ph)body.push(new Paragraph({alignment:AlignmentType.CENTER,spacing:{before:120,after:60},children:[await fit(ph.blob,420,300)]}))
    if(r.caption)body.push(new Paragraph({alignment:AlignmentType.CENTER,spacing:{after:120},children:[new TextRun({text:r.caption,italics:true,size:Z(18),color:MUTED})]}))}else body.push(...richParas(TSZ.runs(r,D)))}
  /* Word's table maker stops on a table without rows, so leave out what is not filled in yet */
  if(D.propAt==='ov'){const a=[['Address',addr],['Client',inf.client]].filter(x=>x[1]),b=[['Inspection date',fmtDate(inf.date)],['Inspector',inspectorName],...homeKV(inf)].filter(x=>x[1]);
    if(a.length||b.length)body.push(new Paragraph({heading:HeadingLevel.HEADING_2,spacing:{before:240,after:120},children:[new TextRun({text:'Property information',color:NAVY})]}));
    if(a.length)body.push(kvTable(a),new Paragraph({spacing:{after:0},children:[]}));if(b.length)body.push(kv4(b))}
  if(D.ovRate)body.push(
    new Paragraph({heading:HeadingLevel.HEADING_2,spacing:{before:240,after:120},children:[new TextRun({text:'How items are rated',color:NAVY})]}),
    kvTable(RATE_DEF,16,19*(ONE.ov||1)));
  if(WALK==='ov')body.push(...walkW())}

  if(RC&&RC.pos==='overview')body.push(...await rcW())};
  /* ---- Property information on its own page ---- */
  const propBlock=async()=>{if(!PG.length)return;body.push(band('Property Information',{pageBreakBefore:body.length>0}));
    for(const [t,r] of PG)body.push(new Paragraph({heading:HeadingLevel.HEADING_2,spacing:{before:200,after:120},children:[new TextRun({text:t,color:NAVY})]}),kvTable(r,38,ONE.prop<1?22*ONE.prop:0));if(WALK==='prop')body.push(...walkW())};
  const docsBlock=async()=>{
  {const L=(insp.docs||[]).filter(d=>d.inReport!==false&&((d.note||'').trim()||(d.files||[]).length));if(L.length){body.push(band('Additional Information',{pageBreakBefore:body.length>0}));
    for(const d of L){body.push(P(d.title||'Document',{spacing:{before:160,after:80},run:{bold:true,size:Z(26),color:NAVY}}),...lines(d.note));
      for(const f of d.files||[]){const im=docImgs(f);if(!im.length){body.push(P('Attached separately: '+(f.name||'file'),{run:{italics:true,color:MUTED}}));continue}
        for(const pid of im){const ph=await DB.get('photos',pid);if(ph)body.push(new Paragraph({alignment:AlignmentType.CENTER,spacing:{after:120},children:[await fit(ph.blob,620,750-HFW.px(D))]}))}}}}}
  };
  const agreeBlock=async()=>{
  {const g=insp.agreement;if(g&&g.signedAt&&g.attach){body.push(band('Pre-Inspection Agreement',{pageBreakBefore:body.length>0}));for(const l of g.text.split('\n'))if(l.trim())body.push(P(l));
    const ph=await DB.get('photos',g.sig);if(ph)body.push(new Paragraph({spacing:{before:240},children:[new ImageRun({type:'png',data:await ph.blob.arrayBuffer(),transformation:{width:260,height:90}})]}));
    body.push(P(`${g.name}, Client`,{run:{bold:true}}),P('Signed '+new Date(g.signedAt).toLocaleString([],{dateStyle:'long',timeStyle:'short'}),{run:{color:MUTED}}))}}
  };
  /* ---- Radon results page (Jacob 2026-12-21): chart, EPA average, EPA risk scale, test conditions, then the radon information pages ---- */
  const radonBlock=async()=>{if(!RN.is(insp))return;const R=insp.radon||{},C=RN.cfg();body.push(band(D.rnTitle||'Radon Test Results',{pageBreakBefore:body.length>0}));
    if(R.chart){const ph=await DB.get('photos',R.chart);if(ph)body.push(P('Radon Inspection Chart',{alignment:AlignmentType.CENTER,spacing:{after:40},run:{bold:true}}),new Paragraph({alignment:AlignmentType.CENTER,spacing:{after:80},children:[await fit(ph.blob,620,350-HFW.px(D))]}))}
    if(R.epa)body.push(new Paragraph({spacing:{before:60,after:60},children:[new TextRun({text:'EPA Average: ',size:Z(40)}),new TextRun({text:R.epa+' pCi/L',bold:true,size:Z(40),color:'1A56DB'}),...(R.result?[new TextRun({text:`  (test result: ${R.result})`,size:Z(22),color:MUTED})]:[])]}));
    body.push(new Paragraph({spacing:{before:120,after:60},children:[new TextRun({text:'EPA Radon Risk Information',bold:true,size:Z(26),color:NAVY})]}),P(RN.INTRO,{spacing:{after:60},run:{size:Z(20)}}));
    const lv=R.epa!==undefined&&R.epa!==''?Math.max(1,Math.ceil(+R.epa||0)):0,TB={style:BorderStyle.SINGLE,size:4,color:'333333'},BB={style:BorderStyle.SINGLE,size:18,color:'000000'};
    body.push(new Table({width:{size:100,type:WidthType.PERCENTAGE},borders:{top:TB,bottom:TB,left:TB,right:TB,insideHorizontal:TB,insideVertical:TB},rows:[new TableRow({cantSplit:true,children:RN.SCALE.flatMap((g,gi)=>g.map(n=>{const on=+n===lv;
      return new TableCell({width:{size:5,type:WidthType.PERCENTAGE},shading:{type:ShadingType.CLEAR,fill:RN.SCOL[gi],color:'auto'},...(on?{borders:{top:BB,bottom:BB,left:BB,right:BB}}:{}),margins:{top:30,bottom:30},children:[new Paragraph({alignment:AlignmentType.CENTER,children:[new TextRun({text:n,bold:true,size:Z(18),color:'000000'})]})]})}))})]}));
    body.push(...RN.LEG.map((t,k)=>P('\u25B2 '+t,{spacing:{before:k?0:60,after:k===RN.LEG.length-1?100:0},run:{size:Z(18)}})));
    const det=RN.rows(insp),rows=[],L=(k,w)=>new TableCell({width:{size:w,type:WidthType.PERCENTAGE},shading:{type:ShadingType.CLEAR,fill:LIGHT,color:'auto'},margins:{top:30,bottom:30,left:90,right:60},children:[new Paragraph({children:[new TextRun({text:k,bold:true,color:NAVY,size:Z(18)})]})]}),
      V=(v,w,span)=>new TableCell({width:{size:w,type:WidthType.PERCENTAGE},...(span?{columnSpan:span}:{}),margins:{top:30,bottom:30,left:90,right:60},children:[new Paragraph({children:[new TextRun({text:String(v),size:Z(19),color:'1A56DB'})]})]});
    let half=[];const flush=()=>{if(!half.length)return;const c=[];for(const [k,v] of half)c.push(L(k,22),V(v,28));if(half.length<2)c.push(L('',22),V('',28));rows.push(new TableRow({cantSplit:true,children:c}));half=[]};
    for(const r of det){if(r[2]){flush();rows.push(new TableRow({cantSplit:true,children:[L(r[0],22),V(r[1],78,3)]}))}else{half.push(r);if(half.length===2)flush()}}flush();
    if(rows.length)body.push(new Table({width:{size:100,type:WidthType.PERCENTAGE},borders:{...NOB,insideHorizontal:HAIR,bottom:HAIR,top:HAIR},rows}));
    for(const pid of C.pages){const ph=await DB.get('photos',pid);if(ph)body.push(new Paragraph({pageBreakBefore:true,alignment:AlignmentType.CENTER,children:[await fit(ph.blob,672,850-HFW.px(D))]}))}};
  /* ---- Report order (Report design > Order of the report): blocks before the first section, or after a section ---- */
  const runB=async k=>{if(k==='radon')await radonBlock();else if(k==='overview')await ovBlock();else if(k==='prop')await propBlock();else if(k==='summary')await sumBlock();else if(k==='docs')await docsBlock();else if(k==='agree')await agreeBlock()};
  const FP=flowPlan(insp,D);for(const k of FP.start)await runB(k);
  /* ---- Sections ---- */
  for(const [six,s0] of insp.sections.entries()){const S1=PHL.split(hpStrip(s0,D),D),{s,rest}=PHL.kick(S1.s,S1.rest,PMOV[s0.id]);
    {const o={pageBreakBefore:OWNP.np(insp,six,D)&&body.length>0};body.push(isBlankH(secHS(s,D))?new Paragraph({...o,spacing:{before:0,after:0,line:20,lineRule:'exact'},children:[new TextRun({text:'',size:2})]}):band(s.name,o,secHS(s,D)))}const IH=itemHS(s,D);
    {const HP=headPids(s,D),HM=await HPM.plan(s,D);
     if(HM)body.push(...await HPM.word(docx,HM,D,NOB,async(b,o)=>fit(o.trim?await trimTo(b,o.w/o.h):b,o.w,o.h)));
     else if(HP.w){const ph=await DB.get('photos',HP.w);if(ph)body.push(new Paragraph({alignment:AlignmentType.CENTER,spacing:{after:hpGapOf(D).tw},children:[await fitWide(ph.blob,wideOf(s,D))]}))}}
    const G=refGroups(s,D);
    const refBlock=async(list=[])=>{const rph=list.filter(x=>x.pid),rtx=list.filter(x=>!x.pid&&(x.caption||'').trim());if(!rph.length&&!rtx.length)return [];const out=[spacer({before:120})];
      const AL={left:AlignmentType.LEFT,center:AlignmentType.CENTER,right:AlignmentType.RIGHT},grid=rph.filter(x=>!x.align);
      for(const x of rtx)out.push(...richParas(TSZ.runs(x,D),AL[x.align]));out.push(...await photoGrid(grid.map(x=>x.pid),grid.map(x=>x.caption)));
      for(const x of rph.filter(x=>x.align)){const ph=await DB.get('photos',x.pid);if(!ph)continue;out.push(new Paragraph({alignment:AL[x.align],spacing:{before:80,after:40},children:[await fit(ph.blob,PH.w,PH.h)]}));
        if((x.caption||'').trim())out.push(new Paragraph({alignment:AL[x.align],spacing:{after:100},children:[new TextRun({text:x.caption,size:Z(18),color:MUTED})]}))}
      return out};
    if(isTbl(s,D)){const DH={...D,...TSZ.secs(s,D)},BD={style:BorderStyle.SINGLE,size:10,color:'000000'},CB={top:BD,bottom:BD,left:BD,right:BD},rows=[],phs=[];
      for(const it of s.items){if(!D.unrated&&!hasContent(it))continue;const r=RMAP[it.rating],right=[];
        if(r&&!(it.picked||[]).length)right.push(P(r.label,{spacing:{after:RG(40)}}));{const M=matBlocks(it,pkJoin(it)),one=matLines(it).length===1&&matLines(it)[0].n==='',pw=p=>wSubs(p,D,RG(40));
        for(const {R,more} of SBS.plan(M.blocks.map(b=>blkRow(b,one)),DH,SBS.on(s,D),{W:SBS.TD}).rows){if(R.label||R.val||R.first)right.push(new Paragraph({spacing:{after:RG(40)},...sbTab(more,SBS.TD),children:[...rowRuns(R,DH),...sbRuns(more,DH)]}));right.push(...R.rest.flatMap(pw))}
        right.push(...M.rest.flatMap(pw))}
        if(it.notes)for(const l of it.notes.split('\n'))right.push(new Paragraph({spacing:{after:RG(40)},children:[new TextRun(wordRun(l,effStyle({},D)))]}));
        rows.push(new TableRow({children:[new TableCell({width:{size:27,type:WidthType.PERCENTAGE},borders:CB,verticalAlign:VerticalAlign.CENTER,margins:{left:100,right:100,top:IG(40),bottom:IG(40)},children:[P(it.name,{spacing:{after:0},run:TSZ.w(TSZ.of(D,'item'))})]}),
          new TableCell({width:{size:73,type:WidthType.PERCENTAGE},borders:CB,verticalAlign:VerticalAlign.CENTER,margins:{left:100,right:100,top:IG(40),bottom:IG(40)},children:right.length?right:[new Paragraph('')]})]}));
        phs.push(...(it.photos||[]))}
      phs.push(...(s.photos||[]));
      if(rows.length)body.push(new Table({width:{size:100,type:WidthType.PERCENTAGE},rows}),new Paragraph({spacing:{after:120},children:[]}));
      if(phs.length)body.push(...await photoGrid(phs));
    }else{
    const take=async (k,tight)=>{const l=G[k];delete G[k];const o=await refBlock(l||[]);if(tight&&o.length)o.shift();return o};
    body.push(...await take('top',true));const secG=[];
    for(const it of s.items){const kp=keepPh(it,D),iph=kp?(it.photos||[]):[];if(!kp)secG.push(...(it.photos||[]));
      body.push(...await take('before:'+it.name),...await take('before:'+itemBase(it)));
      if(D.unrated||hasContent(it)){
      const r=RMAP[it.rating],BH=besideHead(it,D),RI=BH.on,DH={...D,itemHead:IH,...TSZ.secs(s,D)},SB=SBS.plan(BH.blocks,DH,SBS.on(s,D),{head:SBS.head(it,DH,BH)});
      const LN=ITL.word(docx,D,IG(200));body.push(...LN);
      const B={
        head:()=>[new Paragraph({spacing:{before:LN.length&&D.order[0]==='head'?IG(60):IG(200),after:RG(80)},keepNext:true,...(RI||LN.length?{}:{border:{bottom:HAIR}}),...sbTab(SB.hd),children:[new TextRun(hsRun(it.name+locTxt(it),IH,INK,TSZ.of(D,'item')*2||Z(24))),
          ...(r?[new TextRun({text:'   '}),new TextRun({text:` ${r.label.toUpperCase()} `,bold:true,size:Z(16),color:'FFFFFF',shading:{type:ShadingType.CLEAR,fill:COL[r.k],color:'auto'}})]:[]),
          ...BH.bits.flatMap((x,i)=>[new TextRun({text:i?' ':'  '}),...(x.label?TSZ.rowW(DH,x.label,TextRun,Z,INK):[]),...(x.val?TSZ.optW(DH,x.val,x.sep.trimEnd()+(x.cm&&x.sep?' ':''),TextRun,Z,INK):[]),...(x.cm?[new TextRun(wordRun(x.cm.text,effStyle(x.cm,D)))]:[])]),...sbRuns(SB.hd,DH)]}),
          ...(D._re&&(it.prev||[]).length?[new Paragraph({spacing:{after:RG(60)},children:[new TextRun({text:`Original finding${it.prevDate?' ('+fmtDate(it.prevDate)+')':''}: `,bold:true,color:MUTED,size:Z(20)}),new TextRun({text:it.prev.map(p=>p.text).join(' '),size:Z(20),color:MUTED})]}),
            new Paragraph({spacing:{after:RG(40)},children:[new TextRun({text:'Re-inspection:',bold:true,color:MUTED,size:Z(20)})]})]:[])],
        mat:()=>SB.rows.flatMap(({R,more})=>{return [...(R.label||R.val||R.first?[new Paragraph({spacing:{before:RG(60),after:RG(R.rest.length?40:80)},keepNext:!!R.rest.length,...sbTab(more),children:[...rowRuns(R,DH),...sbRuns(more,DH)]})]:[]),...R.rest.flatMap(p=>wSubs(p,D,RG(80)))]}),
        cmt:()=>BH.rest.flatMap(p=>wSubs(p,D,RG(80))),
        notes:()=>lines(it.notes,{spacing:{after:RG(100)},run:TSZ.w(TSZ.of(D,'cmt'))}),
        photos:async()=>{const g=await photoGrid(iph);if(g.length&&D.spI==='S')g[g.length-1]=spacer({after:120});return g}};
      if(D.beside&&iph.length){
        for(const k of D.order)if(k==='head'||k==='mat')body.push(...B[k]());
        const left=[];for(const k of D.order)if(k==='cmt'||k==='notes')left.push(...B[k]());
        const right=[];for(const pid of iph){const ph=await DB.get('photos',pid);if(ph)right.push(new Paragraph({spacing:{after:80},alignment:AlignmentType.CENTER,children:[await fit(ph.blob,250,200)]}))}
        body.push(new Table({width:{size:100,type:WidthType.PERCENTAGE},borders:NOB,rows:[new TableRow({children:[
          new TableCell({width:{size:58,type:WidthType.PERCENTAGE},margins:{right:160},children:left.length?left:[new Paragraph('')]}),
          new TableCell({width:{size:42,type:WidthType.PERCENTAGE},children:right})]})]}),spacer({after:80}));
      }else for(const k of D.order)body.push(...await B[k]());
      }
      {const sh=D.unrated||hasContent(it);body.push(...await take('after:'+it.name,sh),...await take('after:'+itemBase(it),sh))}
    }
    body.push(...await take('bottom'));
    secG.push(...(s.photos||[]));
    if(secG.length)body.push(new Paragraph({spacing:{before:120,after:0},children:[]}),...await photoGrid(secG));
    }
    const more=PMORE[s0.id]||{fresh:!!s0.phOwn};for(const [bi,b] of (await PHL.restPages(rest,D,more.top)).entries()){body.push(new Paragraph({keepNext:true,...(more.fresh&&!bi?{pageBreakBefore:true}:{}),spacing:{before:0,after:0,line:120,lineRule:'exact'},children:[new TextRun({text:'',size:2})]}),...await photoRows(b.rows,wideK(b.rows),true))}
    if(RC&&RC.at(s))body.push(...await rcW());
    if(six===insp.sections.length-1&&RC&&RC.pos==='end')body.push(...await rcW());
    for(const k of FP.after.get(six)||[])await runB(k);
  }
  if(!insp.sections.length&&RC&&RC.pos==='end')body.push(...await rcW());
  if(RC&&RC.pos==='last')body.push(...await rcW());
  const HF=hfResolved(D,inf),hsz=Z(2*(+HF.sz||8));
  const hfRuns=t=>t.split(/(\{pages?\})/).filter(Boolean).map(x=>x==='{page}'?PageNumber.CURRENT:x==='{pages}'?PageNumber.TOTAL_PAGES:x);
  const hfBlock=(o,top)=>{const ks=['l','c','r'].filter(k=>o[k].trim());if(!ks.length)return [new Paragraph({children:[]})];
    const AL3={l:AlignmentType.LEFT,c:AlignmentType.CENTER,r:AlignmentType.RIGHT};
    const w=ks.map(k=>Math.max(8,...o[k].split('\n').map(l=>l.replace(/\{pages?\}/g,'99').length))),tw=w.reduce((a,b)=>a+b,0);
    const bord=top&&HF.line?{...NOB,bottom:HAIR}:NOB;
    return [new Table({width:{size:100,type:WidthType.PERCENTAGE},borders:bord,rows:[new TableRow({children:ks.map((k,j)=>new TableCell({width:{size:Math.round(100*w[j]/tw),type:WidthType.PERCENTAGE},margins:{bottom:top?60:0,top:top?0:60},
      children:o[k].split('\n').map(l=>new Paragraph({alignment:AL3[k],children:[new TextRun({children:hfRuns(l),size:hsz,color:MUTED})]}))}))})]}),new Paragraph({spacing:{after:0},children:[new TextRun({text:'',size:2})]})]};
  const HW=D._hw||{},hfPart=async(o,k)=>HW[k]?await HFW.word(window.docx,k,HW[k],D,hfRuns,()=>hfBlock(o,k==='head')):hfBlock(o,k==='head');
  const header=new Header({children:await hfPart(HF.head,'head')});
  const footer=new Footer({children:await hfPart(HF.foot,'foot')});
  const page={size:LETTER,...PBDR.word(window.docx,PBDR.of(D)),margin:{top:1080,bottom:1080,left:1080,right:1080}},pageW=D._hw?{...page,margin:{...page.margin,...HFW.margins(D._hw)}}:page;
  const doc=new Document({creator:inspectorName||'Field Inspector',title:'Home Inspection Report',
    styles:{default:{document:{run:{font:'Calibri',size:Z(22),color:INK}}}},
    sections:[...(D.coverOn?[{properties:{page:HF.cover?pageW:page},...(HF.cover?{headers:{default:header},footers:{default:footer}}:{}),children:cover}]:[]),{properties:{page:pageW},headers:{default:header},footers:{default:footer},children:body}]});
  WP.set(95,'Putting the file together…');await new Promise(r=>setTimeout(r,30));
  const blob=await Packer.toBlob(await FNT.word(doc));WP.set(100,'Done');WP.close();
  const nf=insp.info0||inf,name=`${nf.date||today()} ${(nf.address||'inspection').replace(/[^\w\- ]+/g,'').trim()} report.docx`;
  await RFILES.keep(insp,{k:'word',label:RN.is(insp)?'Radon':'Inspection report',name,blob});
  await saveBlob(name,blob,'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
}
/* ---------- Backup files, version 2 (Jacob 2026-12-16) ----------
   Line 1: the data (inspections, templates, settings, office). Then one line per photo. Last line: {"end":1,"photos":N}.
   Built in pieces, so a big backup never has to fit in memory as one string, and read back line by line.
   The end line shows a cut-off file before anything is restored. photos: 'inline' (in this file), 'folder' (photos/<id>.json
   beside it, PC backup folder) or 'none' (Drive backup: photos are already in Google Drive through sync). Version 1 files still open. */
async function photoKeysAll(){if(!DB.db)return [...DB.mem.photos.keys()].map(String);return ((await DB.run('photos','readonly',o=>o.getAllKeys()))||[]).map(String)}
const phLine=async(id,r)=>{const o=await photoOut(r);return JSON.stringify(typeof o==='string'?{p:id,d:o}:{p:id,d:o.d,o:o.o,m:o.m})};
const phRec=async(id,v)=>{if(typeof v==='string')v={d:v};return v.o?{id,blob:await dataURLToBlob(v.d),orig:await dataURLToBlob(v.o),marks:v.m}:{id,blob:await dataURLToBlob(v.d)}};
async function backupBlob(photos=true){const ins=await DB.all('inspections'),tpls=await DB.all('templates');
  const settings=[];for(const id of ['report','fieldopts','palette','office','cmtlib']){const r=await DB.get('settings',id);if(r)settings.push(r)}
  const office={};for(const k of ['clients','realtors','jobs','quotes','expenses','receipts','bank'])office[k]=await DB.all(k);
  const ids=await photoKeysAll();
  let parts=[JSON.stringify({format:'field-inspector/backup',version:2,exportedAt:new Date().toISOString(),photos:photos===true?'inline':photos||'none',photoIds:ids,templates:tpls,inspections:ins,settings,office})+'\n'],n=0,sz=0;
  if(photos===true)for(const id of ids){const r=await DB.get('photos',id);if(!r||!r.blob)continue;const l=await phLine(id,r)+'\n';parts.push(l);n++;sz+=l.length;
    if(sz>8e6){parts=[new Blob(parts)];sz=0}}
  parts.push(JSON.stringify({end:1,photos:n})+'\n');return new Blob(parts,{type:'application/json'})}
async function photoBytes(){let t=0;for(const id of await photoKeysAll()){const r=await DB.get('photos',id);if(r){t+=(r.blob&&r.blob.size||0)+(r.orig&&r.orig.size||0)}}return t}
async function exportAll(){let ph=true;const by=await photoBytes(),est=by*1.37;
  if(est>350*1048576){const ps=await BKS.photos(),c=await pick('Backup file',`With all photos this file is about ${mb(est)}. A file that big is slow to save and to copy.\n\nData only is small and keeps every inspection, template, job and client, but no photos. ${BKS.photoText(ps)}`,[['data','Data only (small)',ps.miss?'':'primary'],['all',`Include photos (${mb(est)})`,ps.miss?'primary':''],['','Cancel','']]);
    if(!c)return;ph=c==='all'}
  const {blob,tag}=await BUSY.wrap('Making the backup file…',async()=>BKPW.wrap(await backupBlob(ph)));if((await saveBlob(`field-inspector-backup ${today()}${ph?'':' data'}${tag}.json`,blob,'application/json'))===false)return;BKS.mark(ph)}
/* Lines of a file, without reading it into memory in one piece */
async function* fileLines(f){const rd=f.stream().pipeThrough(new TextDecoderStream()).getReader();let pend=[];
  for(;;){const {value,done}=await rd.read();if(done)break;let s=value,i;
    while((i=s.indexOf('\n'))>=0){pend.push(s.slice(0,i));const l=pend.join('');pend=[];if(l.trim())yield l;s=s.slice(i+1)}
    if(s)pend.push(s)}
  const l=pend.join('');if(l.trim())yield l}
async function firstLine(f){for await(const l of fileLines(f))return l;return ''}
/* Photo sources for a restore: each(fn) calls fn(id,record) for every photo */
function phFromV1(d){const E=Object.entries(d.photos||{});return {n:E.length,async each(fn){for(const [id,v] of E)await fn(id,await phRec(id,v))}}}
async function phFromFile(f){let n=0,end=null,first=true;
  for await(const l of fileLines(f)){if(first){first=false;continue}let v;try{v=JSON.parse(l)}catch(e){throw new Error('This backup file is damaged (a photo line could not be read). Nothing was changed.')}
    if(v.end){end=v;continue}if(end||!v.p)throw new Error('This backup file is damaged. Nothing was changed.');n++}
  if(!end)throw new Error('This backup file is not complete. It was probably cut off while saving or copying. Nothing was changed.');
  if(end.photos!==n)throw new Error(`This backup file is missing photos (${n} of ${end.photos}). Nothing was changed.`);
  return {n,async each(fn){let first=true;for await(const l of fileLines(f)){if(first){first=false;continue}const v=JSON.parse(l);if(v.end)break;await fn(v.p,await phRec(v.p,v))}}}}
const bkPhName=id=>String(id).replace(/[^\w.-]/g,'_')+'.json';
async function phFromFolder(dir,ids){let ph=null;try{ph=await dir.getDirectoryHandle('photos')}catch(e){}
  const have=new Map();if(ph)for await(const [n,e] of ph.entries())if(e.kind==='file')have.set(n,e);
  const L=(ids||[]).filter(id=>have.has(bkPhName(id)));
  return {n:L.length,missing:(ids||[]).length-L.length,async each(fn){for(const id of L){let v;try{v=JSON.parse(await (await have.get(bkPhName(id)).getFile()).text())}catch(e){continue}await fn(id,await phRec(id,v))}}}}
const BK_KINDS=[['inspections','inspections'],['templates','templates'],['jobs','jobs'],['clients','clients'],['realtors','agents'],['quotes','quotes'],['expenses','expenses'],['receipts','receipts'],['bank','bank accounts and statements']];
const BK_SET=['report','fieldopts','palette','office','cmtlib'];
const stampOf=r=>(r&&(r._u||r.updatedAt))||0;
/* Shows what's in a backup, then restores it the way you pick. A restore point is saved first. Nothing on this device is deleted. */
async function restoreFlow(d,src){
  if(!d||typeof d!=='object'||!Array.isArray(d.inspections||[])||!Array.isArray(d.templates||[]))throw new Error('This backup file is damaged. Nothing was changed.');
  const listOf=k=>((k==='inspections'||k==='templates')?d[k]:(d.office||{})[k])||[];
  const lines=[];let total=0;
  for(const [k,lab] of BK_KINDS){const L=listOf(k).filter(r=>recOK(k,r));if(!L.length)continue;total+=L.length;let add=0,nw=0,old=0;
    for(const r of L){const ex=await DB.get(k,r.id);if(!ex)add++;else if(stampOf(r)>stampOf(ex))nw++;else if(stampOf(r)<stampOf(ex))old++}
    lines.push(`• ${L.length} ${lab}: ${[add&&add+' not on this device',nw&&nw+' newer than yours',old&&old+' older than yours'].filter(Boolean).join(', ')||'same as yours'}`)}
  const bad=BK_KINDS.reduce((a,[k])=>a+listOf(k).filter(r=>!recOK(k,r)).length,0);
  let phNote=src.n?`• ${src.n} photos`:'';
  if(d.photos==='none'||(!src.n&&(d.photoIds||[]).length)){const keys=new Set(await photoKeysAll()),miss=(d.photoIds||[]).filter(id=>!keys.has(String(id))).length;phNote=`• Photos are not in this file${miss?` (${miss} not on this device; they come back from Google Drive when sync is on)`:''}`}
  if(src.missing)phNote+=`\n• ${src.missing} photos are missing from the backup folder`;
  const when=d.exportedAt?new Date(d.exportedAt).toLocaleString([],{dateStyle:'medium',timeStyle:'short'}):'unknown date';
  const c=await pick('Restore backup',`Backup made ${when}.\n\n${lines.join('\n')}${phNote?'\n'+phNote:''}${bad?`\n• ${bad} damaged records will be skipped`:''}\n\nA restore point is saved first, so you can undo. Nothing on this device is deleted. What you restore also goes to your other devices.`,
    [['newer','Add missing + newer copies (recommended)','primary'],['missing','Add only what\'s missing',''],['replace','Replace with the backup\'s copies','danger'],['','Cancel','']]);
  if(!c)return false;
  if(c==='replace'&&!(await ask('Replace your copies with the ones in the backup, even where yours are newer?','Replace')))return false;
  /* counts live outside the try block: they are read after it to say what was restored */
  let nph=0;const cnt={};let office=false;
  BUSY.on('Restoring the backup…');try{await saveInsp();try{await SNAP.take('Before restoring a backup')}catch(e){}
  const want=(r,ex)=>!ex||c==='replace'||(c==='newer'&&stampOf(r)>stampOf(ex));
  LHIST.clear();LHIST.skip();/* a restore point was saved: that is the way back */
  await src.each(async(id,rec)=>{if(c!=='replace'&&await DB.get('photos',id))return;await DB.put('photos',rec);nph++;const u=urlCache.get(id);if(u){URL.revokeObjectURL(u);urlCache.delete(id)}});
  for(const st of d.settings||[])if(st&&BK_SET.includes(st.id)&&want(st,await DB.get('settings',st.id))){await DB.put('settings',st,false,false,true);if(st.id==='office'){loadOff(st);office=true}}
  for(const [k] of BK_KINDS)for(const r of listOf(k)){if(!recOK(k,r))continue;if(r.kind==='lock'||r.kind==='held'){/* month locks: the two histories together, never an older one over a newer one */const ex=await DB.get(k,r.id);await DB.put(k,ex?LK.mergeRec({},ex,r,{...ex}):r,false,true);continue}if(!want(r,await DB.get(k,r.id)))continue;await DB.put(k,r,false,false,true);cnt[k]=(cnt[k]||0)+1;if(OSTORES.includes(k))office=true}
  if(office)OS.soon();
  }finally{BUSY.off()}
  const said=BK_KINDS.filter(([k])=>cnt[k]).map(([k,lab])=>cnt[k]+' '+(cnt[k]===1?lab.replace(/s$/,''):lab));if(nph)said.push(nph+(nph===1?' photo':' photos'));
  await pick('Backup restored',said.length?'Restored '+said.join(', ')+'.\n\nThe app reloads now.':'Nothing needed restoring. This device already had everything in the backup.',[['ok','OK','primary']]);
  if(said.length)location.reload();return true}
/* PC: restore from the backup folder (data file + photos folder) */
async function restoreFromFolder(h){const files=[];for await(const [n,e] of h.entries())if(e.kind==='file'&&/^field-inspector-backup (latest|\d{4}-\d{2}-\d{2})\.json$/.test(n))files.push(n);
  if(!files.length)throw new Error('No Field Inspector backup in that folder.');files.sort().reverse();
  let name=files[0];if(files.length>1){name=await pick('Which backup?','Pick the backup to restore.',[...files.slice(0,8).map(n=>[n,n.replace('field-inspector-backup ','').replace('.json','').replace('latest','Latest'),'']),['','Cancel','']]);if(!name)return}
  const f=await BKPW.open(await (await h.getFileHandle(name)).getFile());if(!f)return;let d;try{d=JSON.parse(await firstLine(f))}catch(e){throw new Error('That backup file is damaged. Nothing was changed.')}
  let src=phFromV1(d);if(d.version===2){src=await phFromFile(f);if(d.photos==='folder')src=await phFromFolder(h,d.photoIds)}
  await restoreFlow(d,src)}
/* ---------- PDF report: a print layout that mirrors the Word report; the phone/PC print screen saves it as PDF (works offline) ---------- */
async function coverHTML(inf,coverPid,D,{sample}={}){let h='';const CP=[];
  for(const x of cvOf(D)){if(!x.on)continue;CP.push({x,n0:h.length});const st=`text-align:${x.align};margin-top:${CVGAP[x.gap]?.in||0}in`;
    if(x.k==='logo'){if(REP.logo)h+=`<div style="${st}"><img src="${await photoURL(REP.logo)}" alt="Company logo" style="height:${CVLOGO[x.size]||1}in;max-width:100%;object-fit:contain;display:inline-block"></div>`}
    else if(x.k==='title'&&D.cvTitleImg){h+=`<div style="${st}"><img src="${await photoURL(D.cvTitleImg)}" alt="${esc(D.cvTitle||'Report title')}" style="height:${CVTIMG[x.size]||.8}in;max-width:100%;object-fit:contain;display:inline-block"></div>`}
    else if(x.k==='title'){if(D.cvTitle)h+=`<div style="${st};font-size:${(CVPT.title*(CVSZ[x.size]?.k||1)).toFixed(1)}pt;line-height:1.2;font-weight:700;font-family:Georgia,'Times New Roman',serif">${esc(D.cvTitle)}</div>`}
    else if(x.k==='photo'){const src=coverPid?await photoURL(coverPid):sample?SAMPLE_PH:'';if(src)h+=`<div style="${st}"><img src="${src}" alt="" style="width:${CVPHOTO[x.size]||6}in;max-width:100%;max-height:${D.hf&&D.hf.cover?'calc(7in - var(--hfx,0px))':'7in'};object-fit:contain;display:inline-block"></div>`}
    else{const v=x.k==='address'?[inf.address,inf.city].filter(Boolean).join('<br>'):x.k==='client'?(inf.client||''):fmtDate(inf.date);const pt=CVPT[x.k]*(CVSZ[x.size]?.k||1);
      const lab=x.k==='client'?'Prepared for ':x.k==='date'?'Inspection date ':'';
      if(v)h+=`<div style="${st};font-size:${pt.toFixed(1)}pt;line-height:1.25">${lab?`<span style="color:#5f6b77">${lab}</span>`:''}<b>${x.k==='address'?v.split('<br>').map(esc).join('<br>'):esc(v)}</b></div>`}}
  /* "Same line as the part above": one row, each part in the column of its alignment */
  const G=[];CP.forEach((c,k)=>{c.h=h.slice(c.n0,k+1<CP.length?CP[k+1].n0:h.length);if(!c.h)return;if(c.x.join&&G.length)G[G.length-1].push(c);else G.push([c])});
  h=G.map(g=>g.length===1?g[0].h:`<div style="display:grid;grid-template-columns:1fr auto 1fr;align-items:center;column-gap:.15in;margin-top:${CVGAP[g[0].x.gap]?.in||0}in">${['left','center','right'].map((a,j)=>`<div style="grid-column:${j+1};justify-self:${a==='left'?'start':a==='right'?'end':'center'};text-align:${a}">${g.filter(c=>(c.x.align||'center')===a).map(c=>c.h.replace(/margin-top:[\d.]+in/,'margin-top:0in')).join('')}</div>`).join('')}</div>`).join('');
  return `<section class="pcover">${h}</section>`}
const RATE_DEF=[['Satisfactory','Functional at the time of inspection with no material issues observed.'],['Maintenance','Needs routine maintenance or minor repair.'],['Defect','Not functioning as intended, a safety concern, or needs repair or further evaluation by a qualified contractor.']];
/* The overview and the property information page each stay on one page: when the text would run over (a longer overview, or a device without Calibri, whose letters are wider),
   the letters get smaller, down to 80%. Text that still doesn't fit keeps its size and runs on. Word always has Calibri's widths, so it is measured apart (.word). */
async function onePage(html,D){const word={};if(!html.includes('pone'))return {html,word};
  const box=document.createElement('div');box.setAttribute('aria-hidden','true');box.style.cssText=`position:absolute;left:0;top:0;width:${PHL.W}px;visibility:hidden;overflow:hidden;height:0;zoom:${1/(parseFloat(getComputedStyle(document.documentElement).zoom)||1)}`;
  box.innerHTML=html;document.body.append(box);
  try{const S1=[...box.querySelectorAll('section.pone')];await Promise.all(S1.flatMap(s=>[...s.querySelectorAll('img')]).map(i=>i.complete&&i.naturalWidth?0:new Promise(r=>{i.onload=i.onerror=r;setTimeout(r,8000)})));
    const c=document.createElement('canvas').getContext('2d'),T='The quick brown fox jumps over the lazy dog. INSPECTION 0123456789';c.font='100px '+getComputedStyle(box.querySelector('.paper')).fontFamily;const wide=c.measureText(T).width/CALIBRI_W;
    /* 30 px spare: the bar's space above it, and a little for how each printer rounds lines */
    const PH=PHL.PH-HFW.px(D)-30,fit=(s,PH_=PH)=>{for(let k=100;k>=80;k-=2){s.style.fontSize=k===100?'':k+'%';if(k===100)s.style.removeProperty('--u');else s.style.setProperty('--u',k/100+'pt');if(s.offsetHeight<=PH_)return k/100}s.style.fontSize='';s.style.removeProperty('--u');return 1};
    /* Word's page starts its text lower: 30 px more spare */
    box.style.width=PHL.W*wide+'px';for(const s of S1)word[s.dataset.one]=fit(s,PH-30);box.style.width=PHL.W+'px';for(const s of S1)fit(s);
    return {html:box.innerHTML,word}}finally{box.remove()}}
const CALIBRI_W=2875;/* width of T at 100px in Calibri (Carlito has the same widths) */
/* only: lay out one section and what stands before it on its page (12f-photo-room.js) */
async function pdfHTML(insp,{only}={}){await TFL.need();insp=prnInsp(insp);const D=await designOf(insp),OV=await overviewOf(insp),inf=insp.info,st=stats(insp);
  const addr=[inf.address,inf.city].filter(Boolean).join(', '),insp_=INFX.insp(inf),A='#'+D.accent;
  const kv=rows=>`<table class="pkv">${rows.map(([k,v])=>`<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table>`;
  const kv4=rows=>{let h='';for(let i=0;i<rows.length;i+=2){const a=rows[i],b=rows[i+1];h+=`<tr><th>${esc(a[0])}</th><td>${esc(a[1])}</td>${b?`<th>${esc(b[0])}</th><td>${esc(b[1])}</td>`:'<th></th><td></td>'}</tr>`}return `<table class="pkv pkv4">${h}</table>`};
  const h2=t=>`<h3 class="ph2" style="color:${A}">${esc(t)}</h3>`;
  const contact=[insp_&&`Inspector: ${insp_}`,licOf(insp_)&&`License #${licOf(insp_)}`,REP.phone,REP.email,REP.website].filter(Boolean);
  let h=D.coverOn&&!only?await coverHTML(inf,insp.cover,D):'';const RC=await reportRcpts(insp,D),SA=sumAt(insp,D);
  const sumH=async()=>{let h='';
  if(D.summary){let sm='';for(const [rk,title] of [['D','Defects / repairs'],['M','Maintenance items']]){const list=[];for(const s of insp.sections)for(const it of s.items)if(kindOf(it)===rk&&inSum(it,D))list.push([s,it]);if(!list.length)continue;
      sm+=`<h3 class="ph2" style="color:${RCOL[rk]}">${title} (${list.length})</h3><ul class="psum">${list.map(([s,it])=>`<li><b>${esc(s.name)}: ${esc(it.name+locTxt(it))}.</b> ${sumPicked(it,D).map(p=>`<span style="${styleCSS(effStyle(p,D))}">${esc(p.text)}</span>${subsHTML(p,D)}`).join(' ')} ${TSZ.span(TSZ.of(D,'cmt'),esc(sumNotes(it).replace(/\n/g,' ')))}</li>`).join('')}</ul>`}
    h+=`<section class="pbreak">${bandHTML('Summary',D)}<div class="pmuted">${RSHOW(st).map(r=>`${r.label}: ${st.c[r.k]}`).join('&nbsp;&nbsp;&nbsp;&nbsp; ')}</div>${sm}
      ${insp.notes?h2('General notes')+`<div style="white-space:pre-wrap">${esc(insp.notes)}</div>`:''}</section>`}
  else if(insp.notes)h+=`<section>${h2('General notes')}<div style="white-space:pre-wrap">${esc(insp.notes)}</div></section>`;
  if(RC&&RC.pos==='summary')h+=await rcH();
  return h};
  const rcH=async()=>{let x='';for(const id of RC.ids)x+=`<section class="pbreak rcpt">${await receiptHTML(RC.j,id,{inner:true})}</section>`;return x};
  let ovr='';for(const r of OV.refs)ovr+=r.pid?`<figure class="pfig"><img src="${await photoURL(r.pid)}" alt="">${r.caption?`<figcaption>${esc(r.caption)}</figcaption>`:''}</figure>`:`<div class="prich">${runsHTML(TSZ.runs(r,D))}</div>`;
  const PG=D.propAt==='own'?propGroups(inf,addr,insp_):[],WALK=!D.ovOn||!D.walk||!OV.walkthrough.trim()?'':PG.length?'prop':'ov',walkH=`<div class="pwalk">${LAL.of(OV.walkR[0])?`<div style="${LAL.css(LAL.of(OV.walkR[0]))}"><b>Final walk-through:</b></div>`:'<b>Final walk-through:</b> '}${runsHTML(OV.walkR)}</div>`;
  const ovH=async()=>{let h='';if(D.ovOn)h+=`<section class="pbreak${PG.length?' pone':''}" data-one="ov">${bandHTML(OV.title||D.ovTitle||'Inspection Overview',D,null,false,OV.titleAl||D.ovTitleAl)}${D.ovIntro?`<div class="prich">${runsHTML(OV.introR)}</div>`:''}${ovr}
    ${D.propAt==='ov'?`${h2('Property information')}${kv([['Address',addr],['Client',inf.client]].filter(x=>x[1]))}${kv4([['Inspection date',fmtDate(inf.date)],['Inspector',insp_],...homeKV(inf)].filter(x=>x[1]))}`:''}
    ${D.ovRate?`${h2('How items are rated')}${kv(RATE_DEF).replace('pkv','pkv prate')}`:''}
    ${WALK==='ov'?walkH:''}</section>`;
  if(RC&&RC.pos==='overview')h+=await rcH();return h};
  const propH=()=>PG.length?`<section class="pbreak pone ppropinfo" data-one="prop">${bandHTML('Property Information',D)}${PG.map(([t,r])=>h2(t)+kv(r)).join('')}${WALK==='prop'?walkH:''}</section>`:'';
  const docsH=async()=>{const dh=await docsHTML(insp);return dh?`<section class="pbreak">${bandHTML('Additional Information',D)}${dh}</section>`:''};
  const agreeH=async()=>insp.agreement&&insp.agreement.signedAt&&insp.agreement.attach?`<section class="pbreak">${bandHTML('Pre-Inspection Agreement',D)}${await agreeHTML(insp)}</section>`:'';
  const runH=async k=>k==='radon'?(RN.is(insp)?await rnPageHTML(insp,D):''):k==='overview'?await ovH():k==='prop'?propH():k==='summary'?await sumH():k==='docs'?await docsH():k==='agree'?await agreeH():'';
  const FP=flowPlan(insp,D),to=only?insp.sections.findIndex(s=>s.id===only):-1;let from=Math.max(0,to);while(from>0&&!OWNP.np(insp,from,D))from--;if(only)D._room=only;
  if(!only||(from===0&&!secNP(insp.sections[0],D)))for(const k of FP.start)h+=await runH(k);
  for(const [six,s] of insp.sections.entries()){if(only&&six<from)continue;h+=`<section data-sid="${s.id}" class="${secNP(s,D)?'pbreak':OWNP.np(insp,six,D)?'pbreak phnx':''}">${await sectionHTML(s,D)}</section>`;if(six===to)break;if(RC&&RC.at(s))h+=await rcH();
    if(six===insp.sections.length-1&&RC&&RC.pos==='end')h+=await rcH();for(const k of FP.after.get(six)||[])h+=await runH(k)}
  if(!insp.sections.length&&RC&&RC.pos==='end')h+=await rcH();
  if(RC&&RC.pos==='last')h+=await rcH();
  const FT=await PHL.fit(`<div class="paper pdfdoc${insp.split?' pfsplit':''}" style="${D._hw?`--hfx:${HFW.px(D)}px;`:''}${spCSS(D,'1pt')}font-size:${(11*TEXT[D.text].pt/11).toFixed(1)}pt">${h}</div>`,D);
  if(only)return {fit:FT};
  const O=await onePage(FT.html,D);
  await FNT.need(O.html);return {html:O.html,one:O.word,fit:FT,addr,company:REP.company||'',hf:{...hfResolved(D,inf),...(D.coverOn?{}:{cover:true}),bd:PBDR.of(D),wide:D._hw}}}
const cssStr=t=>'"'+String(t).replace(/["\\]/g,'').replace(/\n/g,' ')+'"';
async function exportPDF(insp){if(EMBEDDED){toast('PDF works in the installed app, not this preview');return}
  toast('Preparing PDF…');const {html,addr,company,hf}=await pdfHTML(insp);
  await printDoc({html,addr,company,hf,title:`${inf_date(insp)} ${(insp.info.address||'inspection').replace(/[^\w\- ]+/g,'').trim()} report`});
  const f=()=>{removeEventListener('afterprint',f);setTimeout(()=>RPT.on()&&RPT.ready()?RPT.offer(insp):RFILES.offer(insp),400)};addEventListener('afterprint',f)}
const cssContent=t=>{const p=String(t).replace(/["\\]/g,'').split(/(\{pages?\}|\n)/).filter(Boolean).map(x=>x==='{page}'?'counter(page)':x==='{pages}'?'counter(pages)':x==='\n'?'"\\A "':'"'+x+'"');return p.length?p.join(' '):'""'};
const hfCSS=h=>{const box=(pos,t,line,pre,k)=>`@${pos}{${PBDR.box(h.bd,pre,k)}content:${cssContent(t)};font:${h.sz||8}pt Calibri,Carlito,sans-serif;color:#5f6b77;white-space:pre-wrap;${line?'border-bottom:.75pt solid #d5dbe2;vertical-align:bottom;padding-bottom:3pt;':'vertical-align:top;padding-top:3pt;'}}`;
  const W=h.wide||{},any=o=>['l','c','r'].some(k=>o[k].trim()),hl=h.line&&any(h.head);
  const side=(o,pre,line)=>['l','c','r'].filter(k=>o[k].trim()||line).map(k=>box(pre+'-'+{l:'left',c:'center',r:'right'}[k],o[k],line,pre,k)).join('');
  return (W.head?HFW.css('head',W.head,h):side(h.head,'top',hl))+(W.foot?HFW.css('foot',W.foot,h):side(h.foot,'bottom',false))};
const colorHint=()=>new Promise(res=>{const o=document.createElement('div');o.className='overlay';
  o.innerHTML=`<div class="dialog"><b>Keep the PDF in full color</b>
   <div>The print screen opens next. Before you save:</div>
   <ul style="margin:4px 0 4px 18px;padding:0;line-height:1.5"><li>Set the printer to <b>Save as PDF</b>.</li><li>Set <b>Color</b> to <b>Color</b>, not Black &amp; white (phone: tap the small arrow under the printer name).</li><li>On a PC, open <b>More settings</b> and tick <b>Background graphics</b>.</li></ul>
   <label class="row" style="gap:8px;align-items:center"><input type="checkbox" id="ch_no"> Don't show this again</label>
   <button class="btn primary" data-ok>Open print screen</button></div>`;
  document.body.appendChild(o);o.querySelector('[data-ok]').onclick=()=>{if(o.querySelector('#ch_no').checked)localSet('colorhint','1');o.remove();res()}});
async function printDoc({html,addr,company,title,firstHeader,hf}){if(EMBEDDED){toast('PDF works in the installed app, not this preview');return}
  if(!localGet('colorhint'))await colorHint();
  document.getElementById('pdfroot')?.remove();document.getElementById('pdfpage')?.remove();
  const root=document.createElement('div');root.id='pdfroot';root.innerHTML=html;document.body.appendChild(root);
  const st=document.createElement('style');st.id='pdfpage';st.textContent=hf?`@page{size:letter;${PBDR.page(hf.bd,hf.wide)}${hfCSS(hf)}}${hf.cover?'':`@page:first{${hf.wide?PBDR.page(hf.bd)+['top','bottom'].flatMap(v=>['left','right'].map(k=>`@${v}-${k}-corner{content:none;border:0}`)).join(''):''}@top-left{content:none;border:0}@top-center{content:none;border:0}@top-right{content:none;border:0}@bottom-left{content:none}@bottom-center{content:none}@bottom-right{content:none}}`}`:`@page{size:letter;margin:.7in .7in .75in;@top-right{content:${cssStr(addr)};font:8pt Calibri,Carlito,sans-serif;color:#5f6b77}@bottom-center{content:${cssStr(company?company+'   |   ':'')} "Page " counter(page) " of " counter(pages);font:8pt Calibri,Carlito,sans-serif;color:#5f6b77}}${firstHeader?'':'@page:first{@top-right{content:none}@bottom-center{content:none}}'}`;
  document.head.appendChild(st);
  await FNT.need(html);await Promise.all([...root.querySelectorAll('img')].map(i=>i.decode().catch(()=>{})));
  const oldTitle=document.title;document.title=title;
  const done=()=>{document.title=oldTitle;root.remove();st.remove();document.body.classList.remove('printing');removeEventListener('afterprint',done)};addEventListener('afterprint',done);
  document.body.classList.add('printing');setTimeout(()=>window.print(),60)}
const inf_date=i=>i.info.date||today();
/* ---------- Additional information and documents (lab results, county records…) ----------
   insp.docs=[{id,title,note,inReport,files:[{pid,name,type,pages:[pids]}]}]. Files live in the photos store so they back up and sync with the inspection.
   A PDF's pages are turned into pictures (pdf.js 3.11.174, kept in vendor/ so it works offline) so they print in the Word and PDF reports. */
const DOCKINDS=['County records request','Mold lab results','Water sample results','Radon results','Septic records','Other'];
let PDFJS=null;
async function loadPdfJs(){if(PDFJS)return PDFJS;const B='vendor/';
  await new Promise((res,rej)=>{const sc=document.createElement('script');sc.src=B+'pdf.min.js';sc.onload=res;sc.onerror=()=>{sc.remove();rej(new Error('offline'))};document.head.appendChild(sc)});
  window.pdfjsLib.GlobalWorkerOptions.workerSrc=B+'pdf.worker.min.js';return PDFJS=window.pdfjsLib}
async function pdfPages(blob,max=40){const L=await loadPdfJs(),pdf=await L.getDocument({data:await blob.arrayBuffer()}).promise,n=Math.min(pdf.numPages,max),out=[];
  for(let k=1;k<=n;k++){toast(`Adding PDF page ${k} of ${n}…`);const pg=await pdf.getPage(k),v0=pg.getViewport({scale:1}),v=pg.getViewport({scale:Math.min(3,1600/v0.width)});
    const c=document.createElement('canvas');c.width=Math.round(v.width);c.height=Math.round(v.height);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
    await pg.render({canvasContext:x,viewport:v}).promise;out.push(await new Promise(r=>c.toBlob(r,'image/jpeg',.82)))}return out}
async function docMakePages(f){const ph=await DB.get('photos',f.pid);if(!ph)return false;try{const pgs=await pdfPages(ph.blob),ids=[];
    for(const b of pgs){const id=uid();await DB.put('photos',{id,blob:b,inspectionId:S.insp.id,docPage:1});ids.push(id)}f.pages=ids;return true}catch(e){return false}}
const docImgs=f=>f.pages&&f.pages.length?f.pages:(/^image\//.test(f.type||'')?[f.pid]:[]);
async function docsHTML(insp){const L=(insp.docs||[]).filter(d=>d.inReport!==false&&((d.note||'').trim()||(d.files||[]).length));let h='';
  for(const d of L){h+=`<h3 class="ph2">${esc(d.title||'Document')}</h3>${(d.note||'').trim()?`<div style="white-space:pre-wrap;margin-bottom:8px">${esc(d.note)}</div>`:''}`;
    for(const f of d.files||[]){const im=docImgs(f);if(!im.length){h+=`<div class="pmuted">Attached separately: ${esc(f.name||'file')}</div>`;continue}
      for(const pid of im)h+=`<div style="break-inside:avoid;page-break-inside:avoid;margin:0 0 10px"><img src="${await photoURL(pid)}" alt="${esc(f.name||'')}" style="display:block;max-width:100%;max-height:calc(8.4in - var(--hfx,0px));margin:0 auto;border:1px solid #d5dbe2"></div>`}}
  return h}
async function vDocs(){const i=S.insp,L=i.docs||[];
  return topbar('Additional information',i.info.address||'')+`<main>
  <div class="muted">Add lab results, county records or anything else that came in after the inspection. Notes, photos and PDF pages go at the end of the Word and PDF reports.</div>
  ${L.map((d,k)=>`<div class="card">
   <label class="f">Title<input type="text" data-docf="title" data-ix="${k}" value="${esc(d.title||'')}" placeholder="Water sample results"></label>
   <div class="qchips">${DOCKINDS.map(t=>`<button type="button" class="qchip${d.title===t?' on':''}" data-a="doctitle" data-ix="${k}" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div>
   <label class="f">Notes or summary (optional)<textarea data-docf="note" data-ix="${k}" rows="4" placeholder="For example: Coliform bacteria absent. Nitrate 2.1 mg/L (limit 10 mg/L).">${esc(d.note||'')}</textarea></label>
   ${(d.files||[]).map((f,fi)=>`<div class="row" style="gap:8px;align-items:center;border-top:1px solid var(--line);padding:6px 0"><span class="grow" style="min-width:0;overflow-wrap:anywhere">${/pdf/.test(f.type||'')?'&#128196;':'&#128247;'} ${esc(f.name||'File')}<br><span class="muted">${f.pages&&f.pages.length?`${f.pages.length} page${f.pages.length>1?'s':''} in the report`:/^image\//.test(f.type||'')?'Photo in the report':'Listed in the report, pages not added yet'}</span></span>
     <button type="button" class="btn small" data-a="docopen" data-ix="${k}" data-fi="${fi}">Open</button><button type="button" class="btn small danger" data-a="docfdel" data-ix="${k}" data-fi="${fi}">Remove</button></div>`).join('')}
   ${(d.files||[]).some(f=>/pdf/.test(f.type||'')&&!(f.pages&&f.pages.length))?`<div class="banner">This PDF's pages could not be added to the report. <button type="button" class="linkbtn" data-a="docpages" data-ix="${k}">Try again now</button></div>`:''}
   <label class="btn" style="text-align:center">+ Add PDF or photo<input type="file" accept="image/*,application/pdf" multiple data-docfile="${k}" style="display:none"></label>
   <label class="row" style="gap:8px;align-items:center"><input type="checkbox" data-docrep="${k}" ${d.inReport!==false?'checked':''}> Put this in the report</label>
   <button type="button" class="btn danger small" data-a="docdel" data-ix="${k}" style="align-self:flex-start">Delete</button></div>`).join('')}
  <button class="btn block${L.length?'':' primary'}" data-a="docadd">+ Add information or document</button>
  <button class="btn block${L.length?' primary':''}" data-a="back">Done</button></main>`}
/* ---------- NPMA-33 form (Jacob 2026-12-20) ----------
   The WDI template's answers go into the company's own Word copy of the NPMA-33 (NPMA owns the form, so the app does not carry it).
   Jacob 2026-12-21: each inspector loads his own .docx (REP.npma.forms[name lower case] {name,at,b64}; syncs with Report settings to every device),
   and the inspection uses the form of its inspector. Section I of that file stays exactly as it is (name, license line, ink signature, company,
   business license); only the date, property address and structures inspected are filled in there. "Save as PDF" (12g-npma-pdf.js) and "Make Word file" also fill the check boxes
   (w14:checkbox), findings, recommendations, obstruction numbers, comments and attachments.
   Per inspection, insp.npma {key:value} keeps hand edits; the rest comes from the WDI items (it.npma). */
const NP={
  KEYS:[
   {k:'date',l:'Date of inspection',s:'I'},{k:'address',l:'Address of property inspected',s:'I'},{k:'struct',l:'Structure(s) inspected',s:'I'},
   {k:'A',l:'A. No visible evidence of wood destroying insects',s:'II',chk:1},{k:'B',l:'B. Visible evidence observed',s:'II',chk:1},
   {k:'B1c',l:'1. Live insects',s:'II',chk:1},{k:'B1',l:'Live insects: description and location',s:'II',big:1},
   {k:'B2c',l:'2. Dead insects, parts, frass, shelter tubes, exit holes or staining',s:'II',chk:1},{k:'B2',l:'Dead insects…: description and location',s:'II',big:1},
   {k:'B3c',l:'3. Visible damage',s:'II',chk:1},{k:'B3',l:'Visible damage: description and location',s:'II',big:1},
   {k:'R0c',l:'No action and/or treatment recommended',s:'III',chk:1},{k:'R0',l:'Explanation (if box B is checked)',s:'III',big:1},
   {k:'R1c',l:'Recommend action(s) and/or treatment(s)',s:'III',chk:1},{k:'R1',l:'For the control of',s:'III',big:1},
   ...WDI_OBS_AREAS.flatMap(a=>[{k:'O:'+a,l:a,s:'IV',chk:1},{k:'Oc:'+a,l:a+': numbers or words',s:'IV'}]),
   {k:'V',l:'Additional comments',s:'V',big:1},{k:'att',l:'Attachments',s:'V'}],
  SECT:{I:'Section I: General information',II:'Section II: Inspection findings',III:'Section III: Recommendations',IV:'Section IV: Obstructions and inaccessible areas',V:'Section V: Additional comments and attachments'},
  key:k=>NP.KEYS.find(x=>x.k===k),
  cfg(){REP.npma=REP.npma||{};REP.npma.forms=REP.npma.forms||{};return REP.npma},
  formOf(insp){return NP.cfg().forms[NP.insName(insp).toLowerCase()]||null},
  isWdi:insp=>!!insp&&insp.sections.some(s=>s.items.some(it=>/^(B1|B2|B3|R1)$/.test(NP.tagIn(s,it)))),
  /* Which NPMA-33 spot an item fills: its own tag, else its name (copied or renamed items) */
  tagIn(s,it){if(it.npma)return it.npma;const n=String(it.name||'').toLowerCase().trim(),sn=String(s.name||'');
    const a=WDI_OBS_AREAS.find(a=>a.toLowerCase()===n);if(a)return /obstruct|inaccess/i.test(sn)?'O:'+a:'';
    if(/^structure/.test(n))return 'struct';if(/^b1\b|live insect/.test(n))return 'B1';if(/^b2\b|dead insect|frass|shelter tube/.test(n))return 'B2';if(/^b3\b|visible damage/.test(n))return 'B3';
    if(/previous treatment/.test(n))return 'prev';if(/^no treatment/.test(n))return 'R0';if(/treatment recommended|recommend treatment/.test(n))return 'R1';if(/^attachment/.test(n))return 'att';
    if(/additional comment|conditions that attract|conducive/.test(n))return 'V';return ''},
  items(insp,k){return insp.sections.flatMap(s=>prnSec(s).items.map(it=>({s,it}))).filter(x=>NP.tagIn(x.s,x.it)===k).map(x=>x.it)},
  said(it){return (it.picked||[]).map(p=>String(p.text||'').trim()).filter(Boolean).concat(String(it.notes||'').trim()?[it.notes.trim()]:[])},
  sent:t=>{t=String(t||'').trim();return t&&!/[.!?:]$/.test(t)?t+'.':t},
  /* What and where for a findings item: "Subterranean termites (Basement, Sill plate). <comments>" */
  finding(it){const ins=it.mat||[],wh=((it.msel||{}).where)||[],head=ins.length?ins.join(', ')+(wh.length?` (${wh.join(', ')})`:''):wh.join(', ');
    return [head&&NP.sent(head),...NP.said(it).map(NP.sent)].filter(Boolean).join(' ')},
  insName:insp=>String((insp.info||{}).inspector||REP.inspectorName||'').split(/,| and | & /)[0].trim(),
  auto(insp){const inf=insp.info||{},v={},all=k=>NP.items(insp,k),has=it=>NP.said(it).length||anyMat(it);
    v.date=fmtDate(inf.date)||'';v.address=[inf.address,inf.city].filter(Boolean).join(', ');
    v.struct=all('struct').map(it=>NP.said(it).join(' ')||(it.mat||[]).join(', ')).filter(Boolean).join(' ');
    for(const b of ['B1','B2','B3']){const L=all(b).filter(has);v[b]=L.map(NP.finding).filter(Boolean).join(' ');v[b+'c']=!!L.length}
    v.B=v.B1c||v.B2c||v.B3c;v.A=!v.B;
    const r1=all('R1').filter(has);v.R1=r1.map(it=>[(it.mat||[]).join(', '),...NP.said(it)].filter(Boolean).map(NP.sent).join(' ')).join(' ');v.R1c=!!r1.length;
    v.R0=all('R0').flatMap(NP.said).filter(t=>!/^no (action and\/or )?treatment recommended\.?$/i.test(t)).map(NP.sent).join(' ');v.R0c=!v.R1c;
    for(const a of WDI_OBS_AREAS){const L=all('O:'+a),codes=L.flatMap(it=>(it.mat||[]).map(m=>parseInt(m,10)).filter(n=>n>0));
      const words=L.flatMap(NP.said).filter(t=>!/^(no obstructions|not present)\.?$/i.test(t));
      v['Oc:'+a]=[codes.join(','),...words].filter(Boolean).join('; ');v['O:'+a]=!!(codes.length||words.length)}
    v.V=[...all('prev'),...all('V')].flatMap(NP.said).map(NP.sent).join(' ');
    v.att=all('att').flatMap(it=>[...(it.mat||[]),...NP.said(it)]).join(', ');
    return v},
  vals(insp){const a=NP.auto(insp),o=insp.npma||{},v={...a};for(const k in o)if(o[k]!==undefined&&o[k]!==null)v[k]=o[k];return {v,a}},
  /* ----- the Word file ----- */
  b64:{to:u=>{let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)},
       from:b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0))},
  async unzip(buf){const dv=new DataView(buf.buffer,buf.byteOffset,buf.byteLength);let e=buf.length-22;while(e>=0&&dv.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw new Error('That file is not a Word .docx file');
    let p=dv.getUint32(e+16,true);const n=dv.getUint16(e+10,true),out=[];
    for(let k=0;k<n;k++){const m=dv.getUint16(p+10,true),cs=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),xl=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),lo=dv.getUint32(p+42,true),name=new TextDecoder().decode(buf.subarray(p+46,p+46+nl));
      const ds=lo+30+dv.getUint16(lo+26,true)+dv.getUint16(lo+28,true),raw=buf.subarray(ds,ds+cs);
      const data=m===0?raw.slice():new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
      if(!name.endsWith('/'))out.push({name,data});p+=46+nl+xl+cl}return out},
  async load(file,nm){if(!nm){toast('Put the inspector name on the inspection first');return}if(!/\.docx$/i.test(file.name||'')&&!/wordprocessingml/.test(file.type||'')){toast('Pick the NPMA-33 Word file (.docx)');return}
    try{const buf=new Uint8Array(await file.arrayBuffer()),parts=await NP.unzip(buf),d=parts.find(x=>x.name==='word/document.xml');if(!d)throw new Error('That Word file has no text');
      const doc=NP.parse(d.data),t=[...doc.getElementsByTagNameNS(NP.W,'t')].map(x=>x.textContent).join(' ');
      if(!/Section II/i.test(t)||!/Obstruction/i.test(t))throw new Error("That doesn't look like the NPMA-33 form");
      const C=NP.cfg();C.forms[nm.toLowerCase()]={who:nm,name:file.name,at:Date.now(),b64:NP.b64.to(buf)};await saveRepNow();toast(`${nm}'s NPMA-33 form loaded. It goes to the other devices with the next sync.`);rerender()}
    catch(e){console.warn('npma load',e);toast(e.message||'Could not read that Word file')}},
  W:'http://schemas.openxmlformats.org/wordprocessingml/2006/main',W14:'http://schemas.microsoft.com/office/word/2010/wordml',
  parse:u=>new DOMParser().parseFromString(new TextDecoder().decode(u),'application/xml'),
  ptext(p){return [...p.getElementsByTagNameNS(NP.W,'t')].map(x=>x.textContent).join('')},
  /* The inspector line in the loaded form ("Jacob Millsap  Category 12  F262412") and whose it is */
  _di:{},
  async docInfo(F){if(!F)return null;const c=NP._di[F.who+F.at];if(c)return c;
    const parts=await NP.unzip(NP.b64.from(F.b64)),doc=NP.parse(parts.find(x=>x.name==='word/document.xml').data),P=[...doc.getElementsByTagNameNS(NP.W,'p')];
    const ix=P.findIndex(p=>/Inspector.s Name/i.test(NP.ptext(p)));const line=ix>=0&&P[ix+1]?NP.ptext(P[ix+1]).replace(/\s+$/,''):'';
    const lic=P.findIndex(p=>/Business Lic/i.test(NP.ptext(p)));
    return NP._di[F.who+F.at]={line,bizLic:lic>=0&&P[lic+1]?NP.ptext(P[lic+1]).trim():'',hasSig:ix>=0&&!!P[ix+1]&&P[ix+1].getElementsByTagNameNS(NP.W,'drawing').length>0}},
  /* The inspector's Word file with this inspection's answers in it. made = the answers typed on the blank lines (the PDF makes those smaller when they don't fit) */
  fill:async insp=>{const F=NP.formOf(insp),made=new Set(),{v}=NP.vals(insp),W=NP.W,parts=await NP.unzip(NP.b64.from(F.b64)),dp=parts.find(x=>x.name==='word/document.xml');
    const doc=NP.parse(dp.data),P=[...doc.getElementsByTagNameNS(W,'p')],el=n=>doc.createElementNS(W,'w:'+n);
    const runs=p=>[...p.childNodes].filter(n=>n.localName==='r'),hasT=r=>r.getElementsByTagNameNS(W,'t').length>0,isDraw=r=>[...r.getElementsByTagNameNS('*','*')].some(x=>x.localName==='drawing'||x.localName==='AlternateContent'||x.localName==='pict');
    const mkRun=(text,rPrFrom,style)=>{const r=el('r');if(style){const rp=el('rPr'),rs=el('rStyle');rs.setAttributeNS(W,'w:val',style);rp.appendChild(rs);r.appendChild(rp)}
      else if(rPrFrom){const rp=[...rPrFrom.childNodes].find(n=>n.localName==='rPr');if(rp)r.appendChild(rp.cloneNode(true))}
      const t=el('t');t.setAttribute('xml:space','preserve');t.textContent=text;r.appendChild(t);if(style)made.add(r);return r};
    /* Replace a paragraph's text (fields and old text go; drawings stay unless dropDraw) */
    const setPara=(p,text,{dropDraw,style}={})=>{const R=runs(p),first=R.find(hasT);for(const r of R)if(dropDraw||!isDraw(r))r.remove();
      for(const n of [...p.childNodes])if(n.localName==='fldSimple')n.remove();if(text)p.appendChild(mkRun(text,first,style))};
    /* A description line: an underlined blank line (a tab in style insideuChar); the text goes in front of the tab */
    const setLine=(p,text)=>{for(const r of runs(p))if(hasT(r))r.remove();if(!text)return;const tab=runs(p).find(r=>r.getElementsByTagNameNS(W,'tab').length);
      const r=mkRun(text,null,'insideuChar');if(tab)p.insertBefore(r,tab);else p.appendChild(r)};
    const at=re=>P.findIndex(p=>re.test(NP.ptext(p).trim()));
    const after=(re,fn)=>{const k=at(re);if(k>=0&&P[k+1])fn(P[k+1])};
    after(/^Date of Inspection/i,p=>setPara(p,v.date));
    after(/^Address of Property Inspected/i,p=>setPara(p,v.address));
    after(/^Structure\(s\) Inspected/i,p=>setPara(p,v.struct));
    /* Check boxes: the words right after each box say which one it is */
    const CHK=[[/^A\. No visible/i,'A'],[/^B\. Visible/i,'B'],[/^1\. Live/i,'B1c'],[/^2\. Dead/i,'B2c'],[/^3\. Visible damage/i,'B3c'],[/^No action/i,'R0c'],[/^Recommend action/i,'R1c'],
      ...WDI_OBS_AREAS.map(a=>[new RegExp('^'+a+'\\s*:','i'),'O:'+a])];
    P.forEach((p,k)=>{const sdt=[...p.getElementsByTagNameNS(W,'sdt')].find(s=>s.getElementsByTagNameNS(NP.W14,'checkbox').length);if(!sdt)return;
      const words=NP.ptext(p).replace(/^[\s☐☒]+/,'');const hit=CHK.find(([re])=>re.test(words));if(!hit)return;const key=hit[1],on=!!v[key];
      const ck=sdt.getElementsByTagNameNS(NP.W14,'checked')[0];if(ck)ck.setAttributeNS(NP.W14,'w14:val',on?'1':'0');
      const t=sdt.getElementsByTagNameNS(W,'t')[0];if(t)t.textContent=on?'☒':'☐';
      if(/^O:/.test(key)){const val=on?(v['Oc:'+key.slice(2)]||''):'';let seen=false,colon=null;
        for(const r of runs(p)){if(!hasT(r))continue;const tx=r.getElementsByTagNameNS(W,'t')[0];if(seen){r.remove();continue}if(tx.textContent.includes(':')){const i=tx.textContent.indexOf(':');tx.textContent=tx.textContent.slice(0,i+1);tx.setAttribute('xml:space','preserve');seen=true;colon=r}}
        if(colon&&val)colon.parentNode.insertBefore(mkRun(val,colon),colon.nextSibling);return}
      const line={B1c:'B1',B2c:'B2',B3c:'B3',R0c:'R0',R1c:'R1'}[key];if(line&&P[k+1])setLine(P[k+1],v[line])});
    /* Section V: comments on the first blank line(s) after the heading; attachments after the word Attachments */
    const sv=at(/^Section V\./i),ak=at(/^Attachments/i);
    if(sv>=0&&ak>sv){const blanks=P.slice(sv+1,ak);for(const b of blanks)setLine(b,'');if(blanks[0])setLine(blanks[0],v.V||'')}
    if(ak>=0&&v.att){const p=P[ak],tab=runs(p).find(r=>r.getElementsByTagNameNS(W,'tab').length),r=mkRun(' '+v.att,null,'insideuChar');if(tab)p.insertBefore(r,tab);else p.appendChild(r)}
    return {parts,doc,dp,made}},
  /* kind 'word' or 'pdf'. A copy is kept for View reports (RFILES), and the PDF also goes to Google Drive when that is on */
  async make(insp,kind='word'){if(!NP.formOf(insp)){toast(`Load ${NP.insName(insp)||'the inspector'}'s NPMA-33 Word file first`);return}
    const {parts,doc,dp,made}=await NP.fill(insp),name=`${inf_date(insp)} ${(insp.info.address||'inspection').replace(/[^\w\- ]+/g,'').trim()} NPMA-33`;let blob,over=false;
    if(kind==='pdf')({blob,over}=await DXP.make(parts,doc,{title:name,filled:made}));
    else{dp.data=new TextEncoder().encode(new XMLSerializer().serializeToString(doc));blob=makeZip(parts.map(x=>({name:x.name,data:x.data})))}
    await RFILES.keep(insp,{k:'npma-'+kind,label:RFILES.WDI,name:name+(kind==='pdf'?'.pdf':'.docx'),blob});
    if(kind==='pdf')RFILES.toDrive(insp,'npma-pdf');
    await saveBlob(name+(kind==='pdf'?'.pdf':'.docx'),blob,RFILES.type(kind));
    if(over)toast('The PDF was made, but the answers are too long for page 1, so it runs on to an extra page.')},
};
/* Jacob 2026-12-21: tap buttons for Structure(s) inspected (House, Garage, Detached Garage, Shed…); the list is the company's (REP.npma.structs), add/delete */
const NP_ST0=['House','Garage','Detached Garage','Shed'];
const npStructs=()=>{const C=NP.cfg();return Array.isArray(C.structs)?C.structs:NP_ST0};
const npStSplit=v=>String(v||'').split(/\s*[,\/]\s*/).map(x=>x.trim()).filter(Boolean);
function npStructChips(val){const on=new Set(npStSplit(val).map(x=>x.toLowerCase())),ed=S.npStEdit;
  return `<div class="qchips npst" role="group" aria-label="Structures inspected">${npStructs().map((o,k)=>`<button type="button" class="qchip${!ed&&on.has(o.toLowerCase())?' on':''}" data-npa="${ed?'stdel':'st'}" data-ix="${k}" aria-pressed="${!ed&&on.has(o.toLowerCase())}"${ed?` data-x2="${esc(o)}" title="Tap twice to remove"`:''}>${esc(o)}${ed?' &times;':''}</button>`).join('')}
    <button type="button" class="qchip add" data-npa="stadd" aria-label="Add a structure">+</button><button type="button" class="qchip add" data-npa="stedit">${ed?'Done':'Edit'}</button></div>
    ${S.npStAdd?`<div class="row" style="gap:6px"><input type="text" id="npstnew" class="grow" placeholder="Pole barn" aria-label="New structure"><button type="button" class="btn small primary" data-npa="stsave">Add</button><button type="button" class="btn small" data-npa="stcancel">Cancel</button></div>`:''}`}
/* Section IV on the NPMA-33 screen (Jacob 2026-12-21): the 1-26 key, and per area its number buttons (they tick the inspection's own
   obstruction items, so the report and the form agree). "Make these my usual" saves them as the WDI template's starting ticks (ti.defMat). */
function npObsCard(i,v,o){const leg=WDI_OBS.map((t,k)=>`<li><b>${k+1}</b> ${esc(t)}</li>`).join('');S.npObsOpen=S.npObsOpen||new Set();
  /* Jacob 2026-12-21 (phone): the key scrolled away. Each number button now carries its words, and an area with numbers folds to a list of
     what is ticked ("Change" opens its buttons again), so the meaning is always next to the number. */
  const rows=WDI_OBS_AREAS.map(a=>{const it=NP.items(i,'O:'+a)[0],on=!!v['O:'+a],codes=new Set(((it&&it.mat)||[]).map(m=>parseInt(m,10))),ch=o['O:'+a]!==undefined||o['Oc:'+a]!==undefined;
    const open=on&&it&&(!codes.size||S.npObsOpen.has(a)),picked=[...codes].sort((x,y)=>x-y).filter(n=>WDI_OBS[n-1]);
    return `<div class="npobs${on?' on':''}"><label class="row npk" style="gap:8px;align-items:center"><input type="checkbox" data-npv="O:${esc(a)}" ${on?'checked':''}> <span class="grow">${esc(a)}${on&&v['Oc:'+a]?`: <span class="npcodes">${esc(v['Oc:'+a])}</span>`:''}</span>${ch?`<button type="button" class="linkbtn" data-npa="reset2" data-k="${esc(a)}">Undo my change</button>`:''}</label>
      ${on&&it&&!open&&picked.length?`<div class="npsel">${picked.map(n=>`<span class="npsi"><b>${n}</b> ${esc(WDI_OBS[n-1])}</span>`).join('')}<button type="button" class="btn small" data-npa="obsopen" data-k="${esc(a)}">Change</button></div>`:''}
      ${open?`<div class="npnums" role="group" aria-label="${esc(a)} obstructions">${WDI_OBS.map((t,k)=>`<button type="button" class="npn${codes.has(k+1)?' on':''}" data-npa="obs" data-k="${esc(a)}" data-n="${k+1}" aria-pressed="${codes.has(k+1)}"><b>${k+1}</b> ${esc(t)}</button>`).join('')}</div>${codes.size?`<button type="button" class="btn small" data-npa="obsclose" data-k="${esc(a)}">Done with ${esc(a)}</button>`:''}`:''}</div>`}).join('');
  return `<div class="card"><b>${NP.SECT.IV}</b>
    <details class="npleg" data-det="npleg"${OPEN.has('npleg')?' open':''}><summary>Key: what the numbers mean</summary><ol class="npkey">${leg}</ol></details>
    <div class="muted">Tick an area, then tap what blocked your view. Each button shows its number and words. Your usual ones start ticked on every new WDI inspection; tap Change to adjust them for this house.</div>
    ${rows}
    <label class="f npk">Other obstructions (written out)<textarea data-npv="Oc:Other" rows="2" placeholder="Blank">${esc(v['Oc:Other']||'')}</textarea></label>
    <button type="button" class="btn small" data-npa="obsusual">Make these my usual (new WDI inspections start with them)</button></div>`}
/* Ready-made comments under a box (Jacob 2026-12-21: the NPMA-33 screen is the whole WDI inspection). They come from the WDI template's
   items (Edit template changes them); a tap adds the comment to that item, so the report and the form agree. */
const NP_CK={B1:['B1'],B2:['B2'],B3:['B3'],R0:['R0'],R1:['R1'],V:['prev','V']};
function npCmtChips(i,k){const tags=NP_CK[k];if(!tags)return '';const L=[];
  for(const tg of tags)for(const it of NP.items(i,tg))(it.comments||[]).map(cm).forEach((c,ci)=>{if(c&&c.t)L.push({id:it.id,ci,t:c.t,on:(it.picked||[]).some(p=>p.text===c.t||p.src===c.t)})});
  if(!L.length)return '';return `<div class="npcm">${L.map(c=>`<button type="button" class="npcmb${c.on?' on':''}" data-npa="cmt" data-k="${k}" data-item="${c.id}" data-ci="${c.ci}">${c.on?'&#10003; ':'+ '}${esc(cmtShow(c.t))}</button>`).join('')}</div>`}
/* Change the ready-made comment buttons (Jacob 2026-12-21: "i want a way to change these pre typed buttons"). The same editor shows on the
   NPMA-33 screen ("Change these buttons") and at the top of Edit template for the WDI template, box by box like the form. A change goes to
   the WDI template, and on the NPMA-33 screen also to this inspection, so the buttons update right away. */
const NP_CKADD={B1:'B1',B2:'B2',B3:'B3',R0:'R0',R1:'R1',V:'V'};
const npHasTags=secs=>(secs||[]).some(s=>(s.items||[]).some(it=>/^(B1|B2|B3|R1)$/.test(NP.tagIn(s,it))));
const npSecItems=(secs,tg)=>(secs||[]).flatMap(s=>(s.items||[]).filter(it=>NP.tagIn(s,it)===tg));
function npCmOp(secs,k,op,old,nw){const tags=NP_CK[k]||[];let done=false;
  if(op==='add'){const it=npSecItems(secs,NP_CKADD[k])[0];if(!it)return false;it.comments=(it.comments||[]).map(cm);if(it.comments.some(c=>c.t===nw))return false;it.comments.push({t:nw});return true}
  for(const tg of tags)for(const it of npSecItems(secs,tg)){it.comments=(it.comments||[]).map(cm);const ci=it.comments.findIndex(c=>c.t===old);if(ci<0||done)continue;
    if(op==='del')it.comments.splice(ci,1);else if(op==='edit')it.comments[ci]={...it.comments[ci],t:nw};else if(op==='up'&&ci>0)[it.comments[ci-1],it.comments[ci]]=[it.comments[ci],it.comments[ci-1]];else if(op==='down'&&ci<it.comments.length-1)[it.comments[ci+1],it.comments[ci]]=[it.comments[ci],it.comments[ci+1]];done=true}
  return done}
function npCmEditor(secs,k){const tags=NP_CK[k];if(!tags)return '';const L=[];for(const tg of tags)for(const it of npSecItems(secs,tg))(it.comments||[]).map(cm).forEach(c=>{if(c&&c.t)L.push(c.t)});
  return `<div class="npce">${L.map((t,n)=>`<div class="npcer"><textarea rows="${Math.min(6,Math.ceil(t.length/34))}" data-npce="${k}" data-old="${esc(t)}" aria-label="Ready-made comment">${esc(t)}</textarea>
    <div class="npceb"><button type="button" class="mini" data-npe="up" data-k="${k}" data-old="${esc(t)}" aria-label="Move up"${n?'':' disabled'}>&#8593;</button><button type="button" class="mini" data-npe="down" data-k="${k}" data-old="${esc(t)}" aria-label="Move down"${n<L.length-1?'':' disabled'}>&#8595;</button><button type="button" class="mini" data-npe="del" data-k="${k}" data-old="${esc(t)}" data-x2="this comment" title="Tap twice to remove" aria-label="Delete">&times;</button></div></div>`).join('')||'<div class="muted">No ready-made comments yet.</div>'}
    <div class="row" style="gap:6px"><input type="text" class="grow" data-npenew="${k}" placeholder="Type a new ready-made comment" aria-label="New ready-made comment"><button type="button" class="btn small primary" data-npe="add" data-k="${k}">+ Add</button></div></div>`}
/* Template editor card for the WDI template: the same boxes as the NPMA-33 screen */
function npTplCard(t){if(!npHasTags(t.sections))return '';
  return `<div class="card npmain npedit" id="npbtns"><b>NPMA-33 ready-made comment buttons</b><div class="muted">These are the buttons under each box on the NPMA-33 screen. Change the words, add, delete or move them. Use [word|word] for words you pick when you tap it, for example [basement|crawlspace]. Changes save right away; inspections already started keep their own buttons.</div>
    ${NP.KEYS.filter(K=>NP_CK[K.k]).map(K=>`<div class="npebox"><div class="npk" style="font-weight:700">${esc(K.l)}</div>${npCmEditor(t.sections,K.k)}</div>`).join('')}</div>`}
async function npCmApply(k,op,old,nw){nw=String(nw||'').trim();if((op==='add'||op==='edit')&&!nw)op=op==='edit'?'del':'';if(!op||(op==='edit'&&nw===old))return;
  if(op==='del'&&!(await ask(`Delete this ready-made comment?\n\n${cmtShow(old)}`,'Delete')))return rerender();
  if(S.view==='tpl'&&S.tpl){if(S.tpl.locked){toast('This master is locked');return}await TPM.fresh(S.tpl);npCmOp(S.tpl.sections,k,op,old,nw);S.tpl.updatedAt=Date.now();await DB.put('templates',S.tpl);toast('Saved');return rerender()}
  const i=S.insp;if(!i)return;const t=(await DB.all('templates')).find(x=>x.name===i.templateName);
  npCmOp(i.sections,k,op,old,nw);npCmOp(i.library,k,op,old,nw);
  if(t&&!t.locked){npCmOp(t.sections,k,op,old,nw);t.updatedAt=Date.now();await DB.put('templates',t)}
  await saveInsp();toast(t&&!t.locked?'Saved to the WDI template':'Changed for this inspection only (template not found or locked)');rerender()}
$app.addEventListener('click',async e=>{const b=e.target.closest('[data-npe]');if(!b)return;const k=b.dataset.k,op=b.dataset.npe;
  if(op==='add'){const inp=$app.querySelector(`[data-npenew="${k}"]`);const v=(inp&&inp.value||'').trim();if(!v){inp&&inp.focus();return}return npCmApply(k,'add','',v)}
  npCmApply(k,op,b.dataset.old,'')});
$app.addEventListener('change',e=>{const t=e.target;if(t.dataset.npce===undefined)return;npCmApply(t.dataset.npce,'edit',t.dataset.old,t.value)});
$app.addEventListener('keydown',e=>{const t=e.target;if(e.key==='Enter'&&t.dataset&&t.dataset.npenew!==undefined){e.preventDefault();$app.querySelector(`[data-npe="add"][data-k="${t.dataset.npenew}"]`)?.click()}});
/* More > Reports and templates (Jacob 2026-12-21): load or replace each inspector's own NPMA-33 Word file, one row per inspector */
function npFormsCard(){const C=NP.cfg(),names=[...new Set([...(OFF.inspectors||[]).map(x=>(x.name||'').trim()).filter(Boolean),...Object.values(C.forms).map(f=>f.who)])];
  const row=(nm,k)=>{const F=C.forms[nm.toLowerCase()];return `<div class="row" style="gap:8px;align-items:center;border-top:1px solid var(--line);padding:8px 0">
    <span class="grow" style="min-width:0;overflow-wrap:anywhere"><b>${esc(nm)}</b><br><span class="muted">${F?`&#128196; ${esc(F.name)} · loaded ${esc(new Date(F.at).toLocaleDateString())}`:'No form loaded yet'}</span></span>
    <label class="btn small${F?'':' primary'}" for="npf_${k}">${F?'Replace':'Load'}</label><input type="file" id="npf_${k}" data-npfile2="${esc(nm)}" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" hidden>
    ${F?`<button type="button" class="btn small danger" data-npform="del" data-who="${esc(nm)}">Remove</button>`:''}</div>`};
  return `<div class="card" id="st-npma"><b>WDI (NPMA-33) forms</b><div class="muted">Each inspector's own Word copy of the NPMA-33, with their name, license and signature. A WDI inspection fills in the form of the inspector on it. Section I stays exactly as it is in the file, except the date, property address and structures.</div>
    ${names.length?names.map(row).join(''):'<div class="muted">Add inspectors first (Company and people, Inspectors).</div>'}</div>`}
$app.addEventListener('change',async e=>{const t=e.target;if(t.dataset.npfile2===undefined)return;const fl=t.files[0];t.value='';if(fl)await NP.load(fl,t.dataset.npfile2)});
$app.addEventListener('click',async e=>{const b=e.target.closest('[data-npform]');if(!b)return;const nm=b.dataset.who;
  if(!(await ask(`Remove ${nm}'s NPMA-33 form? Their WDI inspections can't make the form until one is loaded again.`,'Remove')))return;
  delete NP.cfg().forms[nm.toLowerCase()];await saveRepNow();toast('Form removed');rerender()});
const npMakeBtns=i=>`<div class="row" style="gap:8px"><button type="button" class="btn primary grow" data-npa="makepdf">Save as PDF</button><button type="button" class="btn primary grow" data-npa="make">Make Word file</button></div>${RFILES.skip(i)?'':'<button type="button" class="btn block" data-rf="open">&#128196; View reports</button>'}`;
async function vNpma(asInsp){const i=S.insp,C=NP.cfg(),{v}=NP.vals(i),o=i.npma||{},nm=NP.insName(i),F=NP.formOf(i),di=await NP.docInfo(F);
  const field=K=>{const ch=o[K.k]!==undefined,val=v[K.k];
    if(K.chk)return `<label class="row npk" style="gap:8px;align-items:center"><input type="checkbox" data-npv="${K.k}" ${val?'checked':''}> <span class="grow">${esc(K.l)}</span>${ch?`<button type="button" class="linkbtn" data-npa="reset" data-k="${K.k}">Undo my change</button>`:''}</label>`;
    return `<label class="f npk">${esc(K.l)}${ch?` <button type="button" class="linkbtn" data-npa="reset" data-k="${K.k}">Undo my change</button>`:''}
      <textarea data-npv="${K.k}" rows="${K.big?3:1}" placeholder="Blank">${esc(val||'')}</textarea></label>${K.k==='struct'?npStructChips(val):S.npCmEdit?npCmEditor(i.sections,K.k):npCmtChips(i,K.k)}`};
  const others=Object.values(C.forms).filter(f=>f!==F).map(f=>f.who);
  const pick=`<input type="file" id="npfile" data-npfile accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" hidden>`;
  const secs=Object.keys(NP.SECT).map(s=>s==='IV'?npObsCard(i,v,o):`<div class="card"><b>${NP.SECT[s]}</b>${s==='I'?'<div class="muted">The rest of Section I (company, business license, your name, license and signature) prints exactly as it is in your Word file.</div>':''}${NP.KEYS.filter(K=>K.s===s).map(field).join('')}</div>`).join('');
  return topbar(asInsp?'WDI inspection':'NPMA-33 form',[i.info.address,i.info.client].filter(Boolean).join(' · '))+`<main class="npmain">${testBanner(i)}
   ${!nm?`<div class="banner">Pick the inspector for this inspection. Each inspector's own NPMA-33 is used. <button type="button" class="btn small primary" data-npa="switch">Pick inspector</button></div>`
    :F?`<div class="card"><b>&#128196; ${esc(F.who)}'s NPMA-33 form</b><div class="row" style="gap:8px;align-items:center"><span class="grow">${esc(F.name)}<br><span class="muted">${di&&di.line?esc(di.line)+' · ':''}loaded ${esc(new Date(F.at).toLocaleDateString())}</span></span>
      </div><div class="row" style="gap:8px"><button type="button" class="btn grow" data-npa="switch">Switch inspector</button><label class="btn grow" for="npfile" style="text-align:center">Replace Word file</label></div>${pick}
      ${npMakeBtns(i)}<div class="muted">The PDF is ready to send. The Word file is for changes by hand: those are not in the app's PDF, so save that one as PDF from Word.</div></div>`
    :`<div class="card"><b>Load ${esc(nm)}'s NPMA-33 Word file</b><div class="muted">Each inspector loads their own copy, with their own name, license and signature. Section I stays exactly as it is in the file; the app fills in only the date, property address and structures there, plus Sections II to V. Load it once; it goes to the other devices.</div>
      <label class="btn primary" for="npfile" style="text-align:center">Choose ${esc(nm)}'s NPMA-33 Word file</label>${pick}<button type="button" class="btn" data-npa="switch">Switch inspector</button></div>`}
   ${others.length?`<div class="muted">Forms also loaded for: ${esc(others.join(', '))}.</div>`:''}
   ${asInsp?`<button class="li" data-a="info"><div class="grow"><div class="t">Property &amp; client</div><div class="muted">${esc([i.info.client,i.info.inspector&&'Inspector: '+i.info.inspector].filter(Boolean).join(' · ')||'Client, inspector, date')}</div></div></button>`:''}
   <div class="row npedbar" style="gap:8px;align-items:center"><span class="muted grow">${S.npCmEdit?'Changing the ready-made comment buttons. Changes go to your WDI template too.':'Type in any box, or tap a ready-made comment under it to add it. Check boxes tick themselves from what you fill in; tap one to change it.'}</span><button type="button" class="btn small${S.npCmEdit?' primary':''}" data-npa="cmedit">${S.npCmEdit?'Done changing':'&#9998; Change buttons'}</button></div>
   ${secs}
   ${F?npMakeBtns(i):''}
   ${asInsp?`<button class="btn block" data-a="agree">Pre-inspection agreement${i.agreement&&i.agreement.signedAt?' (signed)':''}</button>
     <button class="btn block" data-npa="full">Show the full inspection screen (sections, photos, reports)</button>
     <button class="btn danger" data-a="delinsp">Delete inspection</button>`:''}</main>`}
$app.addEventListener('click',async e=>{const b=e.target.closest('[data-npa]');if(!b)return;const a=b.dataset.npa,i=S.insp;if(!i)return;
  if(a==='make'||a==='makepdf'){await saveInsp();try{await NP.make(i,a==='make'?'word':'pdf')}catch(err){console.error(err);toast('Could not make the form: '+err.message)}return}
  if(a==='reset'){if(i.npma)delete i.npma[b.dataset.k];await saveInsp();rerender();return}
  if(a==='switch'){const C=NP.cfg(),cur=NP.insName(i).toLowerCase(),names=[...new Set([...(OFF.inspectors||[]).map(x=>(x.name||'').trim()).filter(Boolean),...Object.values(C.forms).map(f=>f.who)])];
    if(!names.length){toast('Add inspectors first (More, Company and people)');return}
    const o=document.createElement('div');o.className='overlay';
    o.innerHTML=`<div class="dialog" role="dialog" aria-modal="true"><b>Which inspector did this WDI inspection?</b><div class="muted">Their own NPMA-33 form (name, license, signature) is used.</div>
      ${names.map((n,k)=>{const F=C.forms[n.toLowerCase()];return `<button type="button" class="btn${n.toLowerCase()===cur?' primary':''}" data-k="${k}" style="text-align:left">${n.toLowerCase()===cur?'&#10003; ':''}${esc(n)}<br><span style="font-weight:400;font-size:13px;opacity:.85">${F?'Form: '+esc(F.name):'No form loaded yet'}</span></button>`}).join('')}
      <button type="button" class="btn" data-x>Cancel</button></div>`;
    o.addEventListener('click',async ev=>{if(ev.target===o||ev.target.closest('[data-x]')){o.remove();return}const bb=ev.target.closest('[data-k]');if(!bb)return;o.remove();
      i.info.inspector=names[+bb.dataset.k];await saveInsp();toast('Inspector: '+i.info.inspector);rerender()});
    document.body.appendChild(o);return}
  if(a==='cmedit'){S.npCmEdit=!S.npCmEdit;rerender();return}
  if(a==='full'){S.wdiFull=i.id;scrollTo(0,0);render();return}
  if(a==='nofull'){S.wdiFull='';scrollTo(0,0);render();return}
  if(a==='cmt'){const it=i.sections.flatMap(s=>s.items).find(x=>x.id===b.dataset.item),sec=i.sections.find(s=>s.items.includes(it));if(!it)return;const c=cm((it.comments||[])[+b.dataset.ci]);if(!c)return;
    const k=b.dataset.k,had=(it.picked||[]).findIndex(p=>p.text===c.t||p.src===c.t);
    if(had>=0){it.picked.splice(had,1);await saveInsp();rerender();return}
    const t=await fillAsk(c.t,sec,it,c.mg);if(t===null)return;
    if(i.npma&&i.npma[k]!==undefined){i.npma[k]=[i.npma[k],t].filter(x=>String(x).trim()).join(' ')}
    else{dropAuto(it);it.picked=it.picked||[];it.picked.push({id:uid(),text:t,...(t!==c.t?{src:c.t}:{}),...sty(c)})}
    await saveInsp();rerender();return}
  if(a==='reset2'){if(i.npma){delete i.npma['O:'+b.dataset.k];delete i.npma['Oc:'+b.dataset.k]}await saveInsp();rerender();return}
  if(a==='obs'){const ar=b.dataset.k,n=+b.dataset.n,it=NP.items(i,'O:'+ar)[0];if(!it)return;const opt=obsOpt(WDI_OBS[n-1],n-1);it.mat=it.mat||[];
    const k=it.mat.findIndex(m=>parseInt(m,10)===n);if(k>=0)it.mat.splice(k,1);else it.mat.push(opt);it.mat.sort((x,y)=>parseInt(x,10)-parseInt(y,10));
    if(i.npma){delete i.npma['Oc:'+ar];if(it.mat.length)delete i.npma['O:'+ar]}await saveInsp();rerender();return}
  if(a==='obsopen'){S.npObsOpen=S.npObsOpen||new Set();S.npObsOpen.add(b.dataset.k);rerender();return}
  if(a==='obsclose'){S.npObsOpen&&S.npObsOpen.delete(b.dataset.k);rerender();return}
  if(a==='obsusual'){const t=(await DB.all('templates')).find(x=>x.name===i.templateName);if(!t){toast('Template not found on this device');return}
    if(!(await ask('Save the numbers ticked here as your usual obstructions? New WDI inspections will start with them. Inspections already started are not changed.','Save')))return;
    const put=secs=>{for(const x of secs||[])for(const ti of x.items||[]){const tg=NP.tagIn(x,ti);if(!/^O:/.test(tg))continue;const it=NP.items(i,tg)[0];ti.defMat=it&&NP.vals(i).v[tg]?[...(it.mat||[])]:[]}};
    put(t.sections);put(i.library);t.updatedAt=Date.now();await DB.put('templates',t);await saveInsp();toast('Saved as your usual obstructions');return}
  const C=NP.cfg(),L=[...npStructs()];
  if(a==='st'){const o=L[+b.dataset.ix],cur=npStSplit(NP.vals(i).v.struct),has=cur.some(x=>x.toLowerCase()===o.toLowerCase());
    let nx=has?cur.filter(x=>x.toLowerCase()!==o.toLowerCase()):[...cur,o];const ord=x=>{const k=L.findIndex(y=>y.toLowerCase()===x.toLowerCase());return k<0?99:k};nx.sort((x,y)=>ord(x)-ord(y));
    const val=nx.join(', ');i.npma=i.npma||{};if(val===(NP.auto(i).struct||''))delete i.npma.struct;else i.npma.struct=val;await saveInsp();rerender();return}
  if(a==='stedit'){S.npStEdit=!S.npStEdit;S.npStAdd=0;rerender();return}
  if(a==='stadd'){S.npStAdd=1;S.npStEdit=0;await rerender();document.getElementById('npstnew')?.focus();return}
  if(a==='stcancel'){S.npStAdd=0;rerender();return}
  if(a==='stsave'){const t=(document.getElementById('npstnew')?.value||'').trim();if(t&&!L.some(x=>x.toLowerCase()===t.toLowerCase())){L.push(t);C.structs=L;await saveRepNow()}S.npStAdd=0;rerender();return}
  if(a==='stdel'){const o=L[+b.dataset.ix];if(!(await ask(`Remove "${o}" from the buttons? Forms already made are not changed.`,'Remove')))return;L.splice(+b.dataset.ix,1);C.structs=L;await saveRepNow();rerender();return}});
$app.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='npstnew'){e.preventDefault();document.querySelector('[data-npa="stsave"]')?.click()}});
$app.addEventListener('change',async e=>{const t=e.target;
  if(t.dataset.npfile!==undefined){const fl=t.files[0];t.value='';if(fl)await NP.load(fl,NP.insName(S.insp));return}
  if(t.dataset.npv!==undefined&&t.type==='checkbox'){const i=S.insp;i.npma=i.npma||{};const k=t.dataset.npv,a=NP.auto(i)[k];if(!!t.checked===!!a)delete i.npma[k];else i.npma[k]=t.checked;await saveInsp();rerender()}});
$app.addEventListener('input',e=>{const t=e.target,i=S.insp;if(!i)return;
  if(t.dataset.npv===undefined||t.type==='checkbox')return;const k=t.dataset.npv;
  i.npma=i.npma||{};if(t.value===(NP.auto(i)[k]||''))delete i.npma[k];else i.npma[k]=t.value;saveInspSoon()});
/* ---------- Pre-inspection agreement with signature ---------- */
/* Several agreements: the standard one (REP.agreement, named REP.agName) plus extra ones in REP.agreements [{id,name,text,svcs:[service ids]}].
   Each service (inspection type) gets one or more (Jacob 2026-12-22): every extra one that lists it in svcs, plus the standard one if no
   extra does or if the service is in REP.agStd. A job gets the agreements of all its services, each once. If that is more than one,
   the client signs them together as one document. A job (agreeIds) or an inspection (agreement.aids) can pick by hand instead. */
const AGS=()=>[{id:'std',name:(REP.agName||'').trim()||'Standard agreement',text:REP.agreement},...(REP.agreements||[])];
const agIdsForSvc=sid=>{const x=(REP.agreements||[]).filter(a=>(a.svcs||[]).includes(sid)).map(a=>a.id);return !x.length||(REP.agStd||[]).includes(sid)?['std',...x]:x};
const agSvcSet=(sid,ids)=>{const x=ids.filter(i=>i!=='std');for(const a of REP.agreements||[]){a.svcs=(a.svcs||[]).filter(s=>s!==sid);if(x.includes(a.id))a.svcs.push(sid)}
  REP.agStd=(REP.agStd||[]).filter(s=>s!==sid);if(x.length&&ids.includes('std'))REP.agStd.push(sid)};
const agById=id=>AGS().find(a=>a.id===id);
const agIdsForJob=j=>{let ids=((j&&j.agreeIds)||[]).filter(agById);if(ids.length)return ids;
  const need=new Set(((j&&j.services)||[]).flatMap(x=>agIdsForSvc(x.id)));ids=AGS().map(a=>a.id).filter(x=>need.has(x));return ids.length?ids:['std']};
/* Read the text of a Word (.docx) file on the device: a .docx is a zip; take word/document.xml and keep one line per paragraph */
async function docxText(file){const buf=new Uint8Array(await file.arrayBuffer()),dv=new DataView(buf.buffer);
  let e=buf.length-22;while(e>=0&&dv.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw new Error('That file is not a Word .docx file');
  let p=dv.getUint32(e+16,true);const n=dv.getUint16(e+10,true);let ent=null;
  for(let k=0;k<n;k++){const nl=dv.getUint16(p+28,true),xl=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),name=new TextDecoder().decode(buf.subarray(p+46,p+46+nl));
    if(name==='word/document.xml')ent={m:dv.getUint16(p+10,true),cs:dv.getUint32(p+20,true),off:dv.getUint32(p+42,true)};p+=46+nl+xl+cl}
  if(!ent)throw new Error('No text found in that Word file');
  const lo=ent.off,ds=lo+30+dv.getUint16(lo+26,true)+dv.getUint16(lo+28,true),raw=buf.subarray(ds,ds+ent.cs);
  let xml;if(ent.m===0)xml=new TextDecoder().decode(raw);else{const st=new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'));xml=await new Response(st).text()}
  const doc=new DOMParser().parseFromString(xml,'application/xml'),W='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  return [...doc.getElementsByTagNameNS(W,'p')].map(pp=>[...pp.getElementsByTagNameNS('*','*')].map(x=>x.localName==='t'?x.textContent:x.localName==='tab'?'\t':x.localName==='br'?'\n':'').join('').replace(/[  ]+$/,'')).join('\n').replace(/\n{3,}/g,'\n\n').trim()}
const AG_HEAD='Client: {client}\nProperty: {address}\nInspection date: {date}\nInspection fee: {fee}\nInspector: {inspector}, {company}\n\n';
/* More than one: a line above each says which one starts there, because they are signed as one document */
const agText=ids=>{const L=ids.map(agById).filter(Boolean);return L.map((a,k)=>(L.length>1?`Agreement ${k+1} of ${L.length}${(a.name||'').trim()?': '+a.name.trim():''}\n\n`:'')+(a.text||'')).join('\n\n')};
/* Picked by hand on the inspection and on the job: the later pick wins */
async function agIdsForInsp(i){const g=i.agreement||{},a=(g.aids||[]).filter(agById),j=i.jobId?await DB.get('jobs',i.jobId):null;if(a.length&&!(j&&(j.agreeAt||0)>(g.aidsAt||0)))return a;if(j)return agIdsForJob(j);
  /* no job: go by the services that use this inspection's template (More > Booking and prices), when they all have the same agreements */
  const t=(await DB.all('templates')).find(x=>x.name===i.templateName),L=t?OFF.services.filter(x=>x.tpl===t.id).map(x=>agIdsForSvc(x.id)):[];
  return L.length&&L.every(x=>x.join()===L[0].join())?L[0]:['std']}
/* The price an agreement shows (Jacob 2026-12-22): the client's invoice total on the job as it stands now, not the price from when the
   inspection was started. A fee typed by hand on the agreement (feeHand) wins. Without a job: the saved fee, then the default fee. */
const agJobFee=j=>{if(!j||!(j.services||[]).length&&!jobTotal(j))return '';const m=billTotal(j,'main');return money(m||jobTotal(j))};
const agFeeFor=(g,jf)=>jf&&!g.feeHand?jf:g.fee!=null?g.fee:(jf||REP.fee||'');
const agJobOfInsp=async i=>i.jobId?await DB.get('jobs',i.jobId):null;
/* What to save for the fee box: only a price that differs from the job's counts as typed by hand */
const agFeeSave=async(i,fee)=>{const jf=agJobFee(await agJobOfInsp(i));return {fee,feeHand:!!jf&&fee!==jf}};
/* The agreements in use, with a + to switch them (Jacob 2026-12-24): on the booking's Agreement card and on the signing screen */
const agUsed=(ids,act)=>`<div class="agused">${ids.map(agById).filter(Boolean).map(a=>`<span class="agone">&#128196; ${esc(a.name||'(no name)')}</span>`).join('')}<button type="button" class="qchip add" data-a="${act}">+ Switch agreement</button></div>`;
/* Pick from all agreements. cur: ids in use; auto: what the services call for. Gives the new ids, or null if closed. */
const agPickDlg=(cur,auto)=>new Promise(res=>{const o=document.createElement('div');o.className='overlay';
  o.innerHTML=`<form class="dialog" role="dialog" aria-modal="true" aria-label="Switch agreement"><b>Which agreement?</b><div class="muted">Tick the one to use. Tick more than one and the client signs them together.</div>
   <div class="agpl">${AGS().map(a=>`<label class="agpk"><input type="checkbox" value="${esc(a.id)}"${cur.includes(a.id)?' checked':''}><span class="grow"><b>${esc(a.name||'(no name)')}</b>${auto.includes(a.id)?'<span class="muted">Normal for this inspection</span>':''}</span></label>`).join('')}</div>
   ${can('office')?`<button type="button" class="linkbtn" data-n style="align-self:flex-start">${AGS().length===1?'You have one agreement so far. Add another':'Add or edit agreements'}</button>`:''}
   <div class="row"><button type="button" class="btn grow" data-x>Cancel</button><button class="btn primary grow">Use this</button></div></form>`;
  document.body.appendChild(o);const end=v=>{o.remove();res(v)},q=x=>o.querySelector(x),boxes=[...o.querySelectorAll('.agpk input')],on=()=>boxes.filter(x=>x.checked).map(x=>x.value);
  const lbl=()=>{const n=on().length,b=q('.btn.primary');b.disabled=!n;b.textContent=n>1?`Use these ${n}`:'Use this'};lbl();o.addEventListener('change',lbl);
  q('[data-x]').onclick=()=>end(null);if(q('[data-n]'))q('[data-n]').onclick=()=>{end(null);go('agrset')};
  q('form').onsubmit=e=>{e.preventDefault();if(on().length)end(on())}});
const agSame=(a,b)=>[...a].sort().join()===[...b].sort().join();
/* An emailed signing link (j.esign, or another client's in j.esignX) that still has other agreements than the job uses now */
const agOld=(j,e)=>!!(e&&e.ids&&!e.agree&&!agSame(e.ids,agIdsForJob(j)));
const agreeFill=(txt,i,fee)=>String(txt||'').replace(/\{(client|address|date|fee|company|inspector)\}/g,(m,k)=>({client:i.info.client||'the Client',address:[i.info.address,i.info.city].filter(Boolean).join(', ')||'the property',
  date:fmtDate(i.info.date)||'the inspection date',fee:fee||REP.fee||'as agreed',company:REP.company||REP.inspectorName||'the Inspector',inspector:i.info.inspector||REP.inspectorName||'the Inspector'})[k]);
/* The signed agreement laid out like the PDF the signing script makes: header, agreement, signature, signature record */
function signedPdfHTML(d){const when=t=>new Date(t).toLocaleString([],{dateStyle:'long',timeStyle:'short'});
  return `<div class="paper pdfdoc sgpdf" style="font-size:10.5pt"><div class="pco" style="text-align:center;font-weight:700;letter-spacing:1px;margin-bottom:10px">${esc((REP.company||'').toUpperCase())}</div>
   <h1 style="font-size:15pt;margin:0 0 2px">${esc(d.title||'Pre-Inspection Agreement')}</h1><div class="pmuted" style="border-bottom:1px solid #c9d1d9;padding-bottom:8px;margin-bottom:12px">Property: <b>${esc(d.address||'')}</b>${d.date?`<br>Inspection: ${esc(d.date)}`:''}<br>Client: ${esc(d.name)}</div>
   ${String(d.text||'').split('\n').map(l=>l.trim()?`<p>${esc(l)}</p>`:'').join('')}
   <div class="psig" style="margin-top:18px;page-break-inside:avoid"><img src="${d.sig}" alt="Client signature" style="height:70px;display:block;border-bottom:1px solid #1b2530"><div><b>${esc(d.name)}</b>, Client</div><div class="pmuted">Signed electronically ${esc(when(d.at))}</div></div>
   <div style="margin-top:16px;border:1px solid #c9d1d9;border-radius:6px;padding:8px 10px;font-size:8.5pt;page-break-inside:avoid"><b>Electronic signature record</b>${d.proof&&SIGP.rows(d)||`<br>${d.remote?`Signing link emailed to ${esc(d.to||'the client')}${d.sentAt?' on '+esc(when(d.sentAt)):''}.`:'Signed in person on the inspector\'s device.'}<br>Signed by ${esc(d.name)} on ${esc(when(d.at))}${d.remote?', who ticked: "I have read this agreement and agree to sign it electronically."':'.'}${d.token?`<br>Record ID: ${esc(d.token)}`:''}`}</div></div>`}
async function agreeDocOf(j){if(j.agreeDoc&&j.agreeDoc.sig)return {text:j.agreeDoc.text,sig:j.agreeDoc.sig,name:j.agree.name,at:j.agree.at,remote:true,to:(j.esign||{}).to,sentAt:(j.esign||{}).sentAt,token:(j.esign||{}).token,proof:j.agreeDoc.proof,address:addrOf(j),date:`${longDay(j.date)} at ${t12(j.start)}`};
  for(const id of [j.inspectionId,...(j.moreInsp||[])].filter(Boolean)){const i=await DB.get('inspections',id),g=i&&i.agreement;if(g&&g.signedAt)return {text:g.text,sig:await photoURL(g.sig),name:g.name,at:g.signedAt,proof:g.proof,remote:!!g.remote,to:(j.esign||{}).to,sentAt:(j.esign||{}).sentAt,address:addrOf(j),date:`${longDay(j.date)} at ${t12(j.start)}`}}
  return null}
async function agreeHTML(i){const g=i.agreement;if(!g||!g.signedAt)return '';
  return `<div class="pagree">${g.text.split('\n').map(l=>l.trim()?`<p>${esc(l)}</p>`:'').join('')}
    <div class="psig"><img src="${await photoURL(g.sig)}" alt="Client signature"><div><b>${esc(g.name)}</b>, Client</div><div class="pmuted">Signed ${esc(new Date(g.signedAt).toLocaleString([],{dateStyle:'long',timeStyle:'short'}))}</div></div></div>`}
/* More > Reports, Templates, & Agreements > Agreements (Jacob 2026-12-22): which inspection gets which, then the wording of each one */
function vAgrSet(){const L=AGS(),sv=OFF.services;
  const used=id=>sv.filter(x=>agIdsForSvc(x.id).includes(id)).map(x=>x.name||'(no name)').join(', ');
  const docx='accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" hidden';
  return topbar('Agreements')+`<main>
  <div class="card" id="st-agmap"><b>Which inspection gets which agreement</b><div class="muted">Tap the agreements each inspection needs. You can turn on more than one. A job gets the agreements for everything booked on it, and the client signs them together with one signature.</div>
   ${sv.map(x=>{const on=agIdsForSvc(x.id);return `<div class="agmap" data-svc="${esc(x.id)}"><b>${esc(x.name||'(no name)')}</b><div class="qchips">${L.map(a=>{const y=on.includes(a.id);return `<button type="button" class="qchip${y?' on':''}" data-a="agxsvc" data-id="${esc(a.id)}" data-sid="${esc(x.id)}" aria-pressed="${y}">${y?'&#10003; ':''}<span data-agn="${esc(a.id)}">${esc(a.name||'(no name)')}</span></button>`}).join('')}</div></div>`}).join('')||'<div class="muted">Add services under More &gt; Booking and prices first.</div>'}
   ${L.length===1?'<div class="muted">You have one agreement, so every inspection uses it. Add another below.</div>':''}
   <button type="button" class="btn block" data-a="agp-open">&#128065; Preview what the client sees</button></div>
  <div class="card" id="st-agree"><b>Your agreements</b><div class="muted">Tap one to change its name or wording. These words fill in automatically: {client}, {address}, {date}, {fee}, {company}, {inspector}. For a release signed before a refund, also {refund} (what they get back) and {paid}. Have your own attorney review your agreement wording. Agreements already signed keep their wording.</div>
  ${L.map(a=>{const std=a.id==='std',u=used(a.id),det='ag_'+a.id;return `<details class="agdoc" data-det="${esc(det)}"${OPEN.has(det)?' open':''}><summary><span class="grow"><b data-agn="${esc(a.id)}">${esc(a.name||'(no name)')}</b><span class="muted">${u?'Used for: '+esc(u):'Not used for an inspection. You can still pick it for a refund.'}</span></span></summary><div class="agdocb">
   <label class="f">Agreement name${std?`<input type="text" id="rs_agname" data-rs="agName" value="${esc(REP.agName||'')}" placeholder="Standard agreement">`:`<input type="text" id="agn_${esc(a.id)}" data-agx="${esc(a.id)}" data-agf="name" value="${esc(a.name||'')}" placeholder="Septic inspection agreement">`}</label>
   ${std?'<div class="muted">Any inspection with no other agreement turned on uses this one, so it can\'t be deleted.</div>':''}
   <label class="f">Agreement wording${std?`<textarea id="rs_agree" data-rs="agreement" rows="14">${esc(REP.agreement)}</textarea>`:`<textarea id="agt_${esc(a.id)}" data-agx="${esc(a.id)}" data-agf="text" rows="14">${esc(a.text||'')}</textarea>`}</label>
   <div class="row" style="flex-wrap:wrap"><button type="button" class="btn small" data-a="agp-open" data-ag="${esc(a.id)}">&#128065; Preview</button><label class="btn small" for="agimp_${esc(a.id)}">Replace with a Word file (.docx)…</label>${std?'':`<button type="button" class="btn small danger" data-a="agxdel" data-id="${esc(a.id)}">Delete this agreement</button>`}</div><input type="file" id="agimp_${esc(a.id)}" data-agimp="${esc(a.id)}" ${docx}></div></details>`}).join('')}
  <div class="row"><button type="button" class="btn grow" data-a="agxadd">+ Add an agreement</button><label class="btn grow" for="agimp_new">+ Add from a Word file…</label></div><input type="file" id="agimp_new" data-agimp="new" ${docx}></div>
  <div class="card"><label class="f">Default inspection fee<input type="text" id="rs_fee" data-rs="fee" value="${esc(REP.fee||'')}" placeholder="$450"></label><div class="muted">Fills in {fee} when an inspection has no job. With a job, the agreement shows the job's invoice total.</div></div>
  ${SIGP.settings()}
  <button class="btn primary block" data-a="back">Done</button></main>`}
async function vAgree(){const i=S.insp,g=i.agreement||{};
  if(g.signedAt)return topbar('Agreement',i.info.address||'')+`<main><div class="card"><span class="pill ok" style="align-self:flex-start">Signed</span>${await agreeHTML(i)}</div>
    ${await SIGP.card(i)}
    <label class="row card" style="gap:8px;flex-direction:row;align-items:center"><input type="checkbox" data-agattach ${g.attach?'checked':''}> Add the signed agreement to the end of the Word and PDF reports</label>
    <div class="row">${EMBEDDED?'':'<button class="btn primary grow" data-a="agpdf">Save agreement as PDF</button>'}<button class="btn grow danger" data-a="agreset">Remove signature</button></div></main>`;
  const jf=agJobFee(await agJobOfInsp(i)),fee=agFeeFor(g,jf),aids=await agIdsForInsp(i);S.agIds=aids;
  return topbar('Agreement',i.info.address||'')+`<main>
   <div class="card"><b>Which agreement</b>${agUsed(aids,'agpick')}${aids.length>1?'<div class="muted">The client signs them together, with one signature.</div>':''}</div>
   <div class="card"><label class="f">Inspection fee<input type="text" id="ag_fee" data-agfee value="${esc(fee)}" placeholder="$450"></label>${jf?`<div class="muted">${fee===jf?"This is the client's invoice total on the job.":`Typed by hand. The client's invoice on the job is ${esc(jf)}. <button type="button" class="linkbtn" data-a="agfeejob">Use ${esc(jf)}</button>`}</div>`:''}</div>
   <div class="card agtext" id="agtext">${agreeFill(agText(aids),i,fee).split('\n').map(l=>l.trim()?`<p style="margin:0 0 8px">${esc(l)}</p>`:'').join('')}</div>
   <div class="card">${FLN.html(g.name||i.info.client,'data-agname',{id:'ag_name',pre:'Client ',add:1})}
    <div class="muted">Client signs with a finger in the box below</div><canvas id="agsig" class="sigpad" aria-label="Signature pad"></canvas>
    <label class="agok"><input type="checkbox" id="ag_ok"><span>I have read this agreement and agree to sign it electronically.</span></label>
    <div class="muted">${SIGP.note(i)}</div>
    <div class="row"><button class="btn grow" data-a="agclear">Clear</button><button class="btn primary grow" data-a="agsign">Sign agreement</button></div></div>
   <div class="muted">Change the wording in More &gt; Reports, Templates, &amp; Agreements &gt; Agreements.</div></main>`}
function sigPad(){const cv=document.getElementById('agsig');if(!cv||cv._on)return;cv._on=1;const dpr=devicePixelRatio||1,r=cv.getBoundingClientRect();cv.width=r.width*dpr;cv.height=r.height*dpr;
  const x=cv.getContext('2d');x.scale(dpr,dpr);x.lineWidth=2.4;x.lineCap='round';x.lineJoin='round';x.strokeStyle='#0b1d30';cv._ink=false;let last=null;
  const pt=e=>{const b=cv.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]};
  cv.addEventListener('pointerdown',e=>{e.preventDefault();cv.setPointerCapture(e.pointerId);last=pt(e);x.beginPath();x.arc(last[0],last[1],1.1,0,7);x.fillStyle='#0b1d30';x.fill();cv._ink=true});
  cv.addEventListener('pointermove',e=>{if(!last)return;const q=pt(e);x.beginPath();x.moveTo(last[0],last[1]);x.lineTo(q[0],q[1]);x.stroke();last=q});
  const up=()=>last=null;cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up)}
