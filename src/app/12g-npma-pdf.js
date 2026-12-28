/* ---------- The filled-in NPMA-33 as a PDF, made on the device (Jacob 2026-12-28) ----------
   DXP turns a Word form into a real PDF file with no signal and no print screen. It is not a general Word converter: it knows what the
   NPMA-33 uses (tables with merged cells, borders, tabs with underlined blanks, check boxes, numbered text, page breaks, a footer with page
   numbers, pictures and ink signatures) in Arial / Helvetica. Sizes are points. The ink signature is drawn from the ink strokes in the Word
   file, the same ones Word draws. DXP.make(parts,doc,{title,filled}) gives the file; filled = the runs the app typed in, made a
   little smaller when long answers would push page 1 onto another page. Test: tests/view-reports.mjs */
const DXP={
  R:'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
  /* Letter widths of Helvetica (same as Arial), regular and bold: characters 32-126, then 128-255 of Windows-1252 */
  WD:['278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,556,0,222,556,333,1000,556,556,333,1000,667,333,1000,0,611,0,0,222,222,333,333,350,556,1000,333,1000,500,333,944,0,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,552,400,549,333,333,333,576,537,333,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,549,611,556,556,556,556,500,556,500','278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,556,0,278,556,500,1000,556,556,333,1000,667,333,1000,0,611,0,0,278,278,500,500,350,556,1000,333,1000,556,333,944,0,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,552,400,549,333,333,333,576,556,333,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,549,611,611,611,611,611,556,611,556'].map(s=>s.split(',').map(Number)),
  HI:'€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ',
  /* text -> Windows-1252 codes; a letter the PDF font lacks loses its accent, or becomes ? */
  enc(t){const o=[];for(let ch of String(t).normalize('NFC')){let c=ch.codePointAt(0);const h=this.HI.indexOf(ch);
      if(h>=0)c=128+h;else if(c===0x2011||c===0x2010||c===0x2212)c=45;else if(c===0x200b||c===0xfeff||c===0xad)continue;else if(c<32)c=32;
      else if(c>255||c===127||(c>127&&c<160)){const b=ch.normalize('NFD').charCodeAt(0);c=b>31&&b<127?b:/\s/.test(ch)?32:63}
      o.push(c)}return o},
  cw(c,b){const W=this.WD[b?1:0];return W[c<127?c-32:c-33]||0},
  tw(t,f){let w=0;for(const c of this.enc(t))w+=this.cw(c,f.b)*f.sz/1000*f.hs+f.sp;return w},
  kids:(e,n)=>e?[...e.childNodes].filter(x=>x.nodeType===1&&(!n||x.localName===n)):[],
  kid:(e,n)=>e?[...e.childNodes].find(x=>x.nodeType===1&&x.localName===n)||null:null,
  at:(e,n)=>e?e.getAttributeNS(NP.W,n)||e.getAttribute('w:'+n)||'':'',
  num(e,n){const v=parseFloat(this.at(e,n));return isNaN(v)?null:v/20},
  on(e){return !!e&&!/^(0|false|none|off)$/.test(this.at(e,'val'))},
  all:(e,n)=>e?[...e.getElementsByTagNameNS('*',n)]:[],
  /* ----- styles ----- */
  rp(e,o={}){if(!e)return o;for(const x of this.kids(e))switch(x.localName){
      case 'sz':o.sz=parseFloat(this.at(x,'val'))/2;break;case 'b':o.b=this.on(x);break;case 'i':o.i=this.on(x);break;case 'caps':o.caps=this.on(x);break;case 'vanish':o.hide=this.on(x);break;
      case 'u':o.u=this.on(x);break;case 'strike':o.st=this.on(x);break;case 'spacing':o.sp=this.num(x,'val')||0;break;case 'w':o.hs=(parseFloat(this.at(x,'val'))||100)/100;break;
      case 'color':{const v=this.at(x,'val');o.col=/^[0-9a-f]{6}$/i.test(v)?v:'000000';break}
      case 'rFonts':{const f=this.at(x,'ascii')||this.at(x,'hAnsi');if(f)o.fn=f;break}}return o},
  pp(e,o={}){if(!e)return o;for(const x of this.kids(e))switch(x.localName){
      case 'spacing':{for(const k of ['before','after']){const v=this.num(x,k);if(v!==null)o[k]=v}if(this.at(x,'line')){o.line=parseFloat(this.at(x,'line'));o.rule=this.at(x,'lineRule')||'auto'}break}
      case 'ind':{const l=this.num(x,'left')??this.num(x,'start'),r=this.num(x,'right')??this.num(x,'end'),f=this.num(x,'firstLine'),h=this.num(x,'hanging');
        if(l!==null)o.left=l;if(r!==null)o.right=r;if(h!==null)o.first=-h;else if(f!==null)o.first=f;break}
      case 'jc':o.jc=this.at(x,'val');break;case 'pageBreakBefore':o.pb=this.on(x);break;
      case 'numPr':o.nid=this.at(this.kid(x,'numId'),'val');o.lvl=+this.at(this.kid(x,'ilvl'),'val')||0;break;
      case 'tabs':{o.tabs=[...(o.tabs||[])];for(const t of this.kids(x,'tab')){const p=this.num(t,'pos'),v=this.at(t,'val');o.tabs=o.tabs.filter(y=>Math.abs(y.p-p)>.01);if(v!=='clear')o.tabs.push({p,v:v==='num'?'left':v})}o.tabs.sort((a,b)=>a.p-b.p);break}}return o},
  sty(id){const S=this.C.st;if(S.done[id])return S.done[id];const e=S.by[id];if(!e)return {r:{},p:{}};S.done[id]={r:{},p:{}};
    const b=this.at(this.kid(e,'basedOn'),'val'),B=b?this.sty(b):{r:{},p:{}};return S.done[id]={r:this.rp(this.kid(e,'rPr'),{...B.r}),p:this.pp(this.kid(e,'pPr'),{...B.p})}},
  font(o){return {sz:o.sz||10,b:!!o.b,i:!!o.i,u:!!o.u,st:!!o.st,sp:o.sp||0,hs:(o.hs||1)*(/narrow/i.test(o.fn||'')?.82:1),col:o.col||'000000',caps:!!o.caps}},
  /* ----- a paragraph -> its pieces (words, spaces, tabs, breaks, boxes, pictures) ----- */
  async pieces(p,pr,base){const out=[],C=this.C;let fld=0,skip=false,instr='';
    const txt=(t,f)=>{if(f.caps)t=t.toUpperCase();for(const m of t.match(/[☐☒☑]|[^\S\u00a0]+|[^\s☐☒☑]+|\u00a0+/g)||[]){
        if(/[☐☒☑]/.test(m)){out.push({k:'box',on:m!=='☐',w:f.sz,f});continue}
        if(/^[^\S\u00a0]/.test(m)){out.push({k:'sp',t:m.replace(/[^ ]/g,' '),w:this.tw(m,f),f});continue}
        /* a word may also break after a hyphen */
        for(const s of m.match(/[^-]*-+(?=[A-Za-z(])|[^]+?$/g)||[m])out.push({k:'t',t:s,w:this.tw(s,f),f})}};
    const run=async r=>{const rp=this.kid(r,'rPr'),rs=this.at(this.kid(rp,'rStyle'),'val'),o=this.rp(rp,{...base,...(rs?this.sty(rs).r:{})});if(o.hide)return;const f=this.font(o);if(C.filled&&C.filled.has(r))f.sz*=C.k;
      for(const x of this.kids(r))switch(x.localName){
        case 'fldChar':{const t=this.at(x,'fldCharType');if(t==='begin'){fld++;instr=''}else if(t==='separate'){const m=/\b(PAGE|NUMPAGES)\b/.exec(instr);if(m){out.push({k:'pg',v:m[1],w:this.tw('0',f),f});skip=true}}else{fld=Math.max(0,fld-1);skip=false}break}
        case 'instrText':instr+=x.textContent;break;
        case 't':if(!skip)txt(x.textContent,f);break;case 'noBreakHyphen':txt('-',f);break;
        case 'sym':{const c=this.at(x,'char').toUpperCase().slice(-2);out.push({k:'box',on:/^(FE|FD|78|53|54)$/.test(c),w:f.sz,f});break}
        case 'tab':out.push({k:'tab',w:0,f});break;case 'br':out.push({k:this.at(x,'type')==='page'?'page':'br',w:0,f});break;case 'cr':out.push({k:'br',w:0,f});break;
        case 'drawing':case 'pict':case 'AlternateContent':case 'object':{const d=await this.pic(x);if(d)out.push(d.inline?{k:'img',w:d.w,h:d.h,d,f}:{k:'float',w:0,d,f});break}}};
    const walk=async e=>{for(const x of this.kids(e))if(x.localName==='r')await run(x);else if(x.localName==='fldSimple'){const m=/\b(PAGE|NUMPAGES)\b/.exec(this.at(x,'instr'));if(m)out.push({k:'pg',v:m[1],w:this.tw('0',this.font(base)),f:this.font(base)});else await walk(x)}
      else if(/^(smartTag|sdt|sdtContent|hyperlink|ins)$/.test(x.localName))await walk(x)};
    await walk(p);
    if(pr.nid&&pr.nid!=='0'){const N=C.nums[pr.nid],L=N&&N[pr.lvl||0];if(L){const key=N.id+'/'+(pr.lvl||0),n=C.cnt[key]=(C.cnt[key]??L.start-1)+1;
        const t=L.fmt==='bullet'?'•':L.text.replace(/%\d/,L.fmt==='lowerLetter'?String.fromCharCode(96+n):n),f=this.font(this.rp(this.kid(this.kid(p,'pPr'),'rPr'),{...base}));out.unshift({k:'t',t,w:this.tw(t,f),f},{k:'tab',w:0,f,num:1})}}
    return out},
  /* ----- pictures and ink ----- */
  async pic(x){const C=this.C,E=12700,anchor=this.all(x,'anchor')[0],inl=this.all(x,'inline')[0],box=anchor||inl;if(!box)return null;const ex=this.kid(box,'extent');if(!ex)return null;
    const d={inline:!anchor,w:+ex.getAttribute('cx')/E,h:+ex.getAttribute('cy')/E,x:0,y:0};if(!(d.w>0&&d.h>0))return null;
    if(anchor){for(const [n,k] of [['positionH','x'],['positionV','y']]){const q=this.kid(anchor,n);d[k]=+((this.kid(q,'posOffset')||{}).textContent||0)/E;d[k+'r']=q?q.getAttribute('relativeFrom'):''}}
    const rel=(e,a)=>{const id=e&&(e.getAttributeNS(this.R,a)||e.getAttribute('r:'+a));return id&&C.rels[id]||''};
    const ink=this.all(box,'contentPart')[0];if(ink){const s=C.part(rel(ink,'id'));if(s)try{d.ink=this.ink(s);if(d.ink.length)return d}catch(e){console.warn('ink',e)}}
    const im=this.all(box,'blip')[0]||(x.localName==='AlternateContent'?this.all(x,'imagedata')[0]:null),name=im?rel(im,'embed')||rel(im,'id'):'';if(!name)return null;
    const u=C.raw(name);if(!u)return null;
    if(!C.imgs[name])try{const b=await createImageBitmap(new Blob([u],{type:/png$/i.test(name)?'image/png':/gif$/i.test(name)?'image/gif':'image/jpeg'})),k=Math.min(1,1600/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(b.width*k));c.height=Math.max(1,Math.round(b.height*k));
        const g=c.getContext('2d');g.drawImage(b,0,0,c.width,c.height);C.imgs[name]={n:Object.keys(C.imgs).length+1,w:c.width,h:c.height,d:g.getImageData(0,0,c.width,c.height).data}}catch(e){console.warn('picture in the form',name,e);return null}
    d.img=C.imgs[name];return d},
  /* Ink strokes: each number is a position, a step (') or a change of step (") from the one before */
  ink(s){const doc=new DOMParser().parseFromString(s,'application/xml'),br={};
    for(const b of this.all(doc,'brush')){const g=n=>{const q=this.all(b,'brushProperty').find(y=>y.getAttribute('name')===n);return q&&q.getAttribute('value')};br[b.getAttribute('xml:id')]={w:(parseFloat(g('width'))||.035)*72/2.54,c:(g('color')||'#000000').replace('#','')}}
    const L=this.all(doc,'trace').map(t=>{const m=['','',''],v=[0,0,0],p=[0,0,0],pts=[];
      for(const g of t.textContent.split(',')){[...g.matchAll(/(['"!]?)\s*(-?\d+(?:\.\d+)?)/g)].slice(0,3).forEach((q,k)=>{const n=+q[2];if(q[1])m[k]=q[1];if(m[k]==="'"){v[k]=n;p[k]+=n}else if(m[k]==='"'){v[k]+=n;p[k]+=v[k]}else p[k]=n});pts.push([p[0],p[1]])}
      return {pts,...(br[(t.getAttribute('brushRef')||'').replace('#','')]||{w:1,c:'000000'})}}).filter(t=>t.pts.length);
    const A=L.flatMap(t=>t.pts);if(!A.length)return L;let x0=1/0,y0=1/0,x1=-1/0,y1=-1/0;for(const [a,b] of A){x0=Math.min(x0,a);x1=Math.max(x1,a);y0=Math.min(y0,b);y1=Math.max(y1,b)}
    L.box=[x0,y0,x1-x0||1,y1-y0||1];return L},
  /* ----- lines of a paragraph. ops are drawn later: {x,y,...} from the paragraph's top left ----- */
  async para(p,W){const C=this.C,ppr=this.kid(p,'pPr'),sid=this.at(this.kid(ppr,'pStyle'),'val')||C.st.def,S=this.sty(sid);let nl={};
    {const q=this.pp(ppr,{}),n=q.nid||S.p.nid,L=n&&C.nums[n]&&C.nums[n][q.lvl||0];if(L)nl=L.p}
    const pr=this.pp(ppr,{...S.p,...nl}),base={...C.st.dr,...S.r},mk=this.kid(ppr,'rPr'),ms=this.at(this.kid(mk,'rStyle'),'val'),mf=this.font(this.rp(mk,{...base,...(ms?this.sty(ms).r:{})}));
    const P=await this.pieces(p,pr,base),left=pr.left||0,first=pr.first||0,maxX=W-(pr.right||0),lines=[];
    let ln,x;const start=f=>{ln={it:[],sz:0,ih:0};x=left+(f?first:0);ln.x0=x},end=k=>{ln.end=k||'';while(ln.it.length&&ln.it[ln.it.length-1].k==='sp'&&!ln.it[ln.it.length-1].f.u)ln.it.pop();if(!ln.sz)ln.sz=ln.last||mf.sz;lines.push(ln)};
    const put=q=>{ln.it.push({...q,x});x+=q.w;if(q.k!=='float')ln.sz=Math.max(ln.sz,q.f.sz);if(q.h)ln.ih=Math.max(ln.ih,q.h)};start(true);
    const stop=()=>{const T=[...(pr.tabs||[]),...(first<0?[{p:left,v:'left'}]:[])].sort((a,b)=>a.p-b.p);return T.find(t=>t.p>x+.05)||{p:(Math.floor((x+.05)/C.dt)+1)*C.dt,v:'left'}};
    for(let i=0;i<P.length;i++){const q=P[i];
      if(q.k==='br'||q.k==='page'){ln.last=q.f.sz;end(q.k);start(false);continue}
      if(q.k==='tab'){let t=stop();if(t.p>maxX+.5&&ln.it.some(y=>y.k!=='sp')&&x>=maxX-.5){end();start(false);t=stop()}
        let w=Math.min(t.p,Math.max(maxX,x+1))-x;if(t.v==='right'||t.v==='center'){let n=0;for(let j=i+1;j<P.length&&!/^(tab|br|page)$/.test(P[j].k);j++)n+=P[j].w;w=Math.max(0,t.p-x-(t.v==='right'?n:n/2))}
        put({...q,w});continue}
      if(q.k==='sp'||q.k==='float'){put(q);continue}
      /* the whole word, also when it is made of several runs */
      let w=q.w;for(let j=i+1;j<P.length&&/^(t|box|pg)$/.test(P[j].k)&&P[j-1].k==='t'&&!/-$/.test(P[j-1].t||'');j++)w+=P[j].w;
      const mid=i>0&&P[i-1].k==='t'&&!/-$/.test(P[i-1].t);
      if(!mid&&x+w>maxX+.05&&ln.it.some(y=>y.k!=='sp'&&y.k!=='float')){end();start(false)}
      /* one word longer than the line is cut */
      if(q.k==='t'&&x+q.w>maxX+.05&&!ln.it.some(y=>y.k!=='sp')&&q.w>maxX-left){let n=q.t.length;while(n>1&&x+this.tw(q.t.slice(0,n),q.f)>maxX)n--;if(n<q.t.length){const a=q.t.slice(0,n),b=q.t.slice(n);put({...q,t:a,w:this.tw(a,q.f)});P.splice(i+1,0,{...q,t:b,w:this.tw(b,q.f)});end();start(false);continue}}
      put(q)}
    if(ln.it.length||!lines.length||lines[lines.length-1].end!=='page')end();else lines[lines.length-1].tail=1;
    for(const l of lines){const n=Math.max(l.sz*1.149,l.ih+l.sz*.212),r=pr.rule,v=pr.line;l.h=!v?n:r==='exact'?v/20:r==='atLeast'?Math.max(n,v/20):n*v/240;l.base=r==='exact'&&v?l.h*.8:l.h-l.sz*(1.149-.921);
      const used=l.it.length?Math.max(...l.it.map(y=>y.x+y.w)):left;l.dx=pr.jc==='center'?Math.max(0,(maxX-used)/2):pr.jc==='right'||pr.jc==='end'?Math.max(0,maxX-used):0}
    return {lines,before:pr.before||0,after:pr.after||0,pb:pr.pb}},
  /* ----- tables ----- */
  async table(t,W){const grid=this.kids(this.kid(t,'tblGrid'),'gridCol').map(g=>this.num(g,'w')||0),sum=grid.reduce((a,b)=>a+b,0)||W,tp=this.kid(t,'tblPr'),tw=this.kid(tp,'tblW'),ty=this.at(tw,'type'),tv=parseFloat(this.at(tw,'w'))||0;
    const total=ty==='pct'&&tv?W*tv/5000:ty==='dxa'&&tv?tv/20:sum,G=grid.map(g=>g*total/sum),C=this.C,ind=this.num(this.kid(tp,'tblInd'),'w')||0,mar=(e,n,d)=>{const q=this.kid(e,n)||(n==='left'?this.kid(e,'start'):n==='right'?this.kid(e,'end'):null);return q&&this.at(q,'type')!=='nil'?(this.num(q,'w')??d):d};
    const TM=this.kid(tp,'tblCellMar'),DM={left:mar(TM,'left',5.4),right:mar(TM,'right',5.4),top:mar(TM,'top',0),bottom:mar(TM,'bottom',0)},TB=this.kid(tp,'tblBorders'),rows=[],R=this.kids(t,'tr');
    for(const [ri,r] of R.entries()){const trp=this.kid(r,'trPr'),hh=this.kid(trp,'trHeight'),row={min:this.num(hh,'val')||0,exact:this.at(hh,'hRule')==='exact',cells:[]};let col=+this.at(this.kid(trp,'gridBefore'),'val')||0;
      const tcs=this.kids(r).flatMap(x=>x.localName==='tc'?[x]:x.localName==='sdt'?this.kids(this.kid(x,'sdtContent'),'tc'):[]);
      for(const c of tcs){const cp=this.kid(c,'tcPr'),span=+this.at(this.kid(cp,'gridSpan'),'val')||1,vm=this.kid(cp,'vMerge'),x=G.slice(0,col).reduce((a,b)=>a+b,0),w=G.slice(col,col+span).reduce((a,b)=>a+b,0),cm_=this.kid(cp,'tcMar'),m={};for(const k in DM)m[k]=mar(cm_,k,DM[k]);
        const bd={},CB=this.kid(cp,'tcBorders');for(const k of ['top','left','bottom','right']){const own=this.kid(CB,k)||(k==='left'?this.kid(CB,'start'):k==='right'?this.kid(CB,'end'):null),edge=k==='top'?ri===0:k==='bottom'?ri===R.length-1:k==='left'?col===0:col+span>=G.length,q=own||this.kid(TB,edge?k:k==='top'||k==='bottom'?'insideH':'insideV');
          if(q&&!/^(nil|none)$/.test(this.at(q,'val')))bd[k]={w:Math.max(.25,(parseFloat(this.at(q,'sz'))||4)/8),c:/^[0-9a-f]{6}$/i.test(this.at(q,'color'))?this.at(q,'color'):'000000'}}
        /* the text starts below the line, not on it */
        if(bd.top)m.top+=bd.top.w;
        const cont=!!vm&&this.at(vm,'val')!=='restart',cell={x,w,col,span,m,bd,cont,start:!!vm&&!cont,va:this.at(this.kid(cp,'vAlign'),'val')};
        if(!cont){cell.body=await this.blocks(this.kids(c),Math.max(10,w-m.left-m.right));cell.h=this.bh(cell.body)+m.top+m.bottom}else cell.h=0;row.cells.push(cell);col+=span}
      row.h=Math.max(row.min,row.exact?0:Math.max(0,...row.cells.filter(c=>!c.start).map(c=>c.h)));rows.push(row)}
    /* merged cells: the last row grows when the text needs more than the rows together */
    rows.forEach((r,i)=>r.cells.forEach(c=>{if(!c.start)return;let j=i,h=r.h;while(rows[j+1]&&rows[j+1].cells.some(y=>y.cont&&y.col===c.col)){j++;h+=rows[j].h}if(c.h>h){rows[j].h+=c.h-h;h=c.h}c.full=h}));
    /* older Word files (before 2013) start the table a cell margin to the left */
    return {rows,x:ind-(C.compat<15?DM.left:0),w:total}},
  async blocks(L,W){const out=[];for(const e of L){if(e.localName==='p')out.push({k:'p',...(await this.para(e,W))});else if(e.localName==='tbl')out.push({k:'tbl',...(await this.table(e,W))});else if(e.localName==='sdt')out.push(...await this.blocks(this.kids(this.kid(e,'sdtContent')),W))}return out},
  /* between two paragraphs Word uses the larger of the space after and the space before, not both */
  gap:(B,i)=>B[i].k!=='p'?0:Math.max(0,B[i].before-(i&&B[i-1].k==='p'?B[i-1].after:0)),
  bh(B){return B.reduce((h,b,i)=>h+(b.k==='p'?this.gap(B,i)+b.after+b.lines.reduce((a,l)=>a+l.h,0):b.rows.reduce((a,r)=>a+r.h,0)),0)},
  /* ----- drawing (y from the top of the page) ----- */
  n:v=>(Math.round(v*100)/100).toString(),
  rgb(c){return [0,2,4].map(k=>this.n(parseInt(c.slice(k,k+2),16)/255)).join(' ')},
  pstr(t){return '('+this.enc(t).map(c=>c===40||c===41||c===92?'\\'+String.fromCharCode(c):c<127?String.fromCharCode(c):'\\'+c.toString(8).padStart(3,'0')).join('')+')'},
  line(pg,x1,y1,x2,y2,w,c){const n=this.n,H=this.C.H;pg.o.push(`${this.rgb(c)} RG ${n(w)} w ${n(x1)} ${n(H-y1)} m ${n(x2)} ${n(H-y2)} l S`)},
  dline(pg,l,x0,y,pt){const n=this.n,H=this.C.H,by=y+l.base;x0+=l.dx;let und=null;const flush=()=>{if(und){this.line(pg,und.a,by+und.f.sz*.13,und.b,by+und.f.sz*.13,Math.max(.4,und.f.sz*.065),und.f.col);und=null}};
    for(let i=0;i<l.it.length;i++){const q=l.it[i],f=q.f,x=x0+q.x;
      if(q.k==='float'||q.k==='img'){this.dpic(pg,q.d,q.k==='img'?{x,y:by-q.h}:{x:q.d.xr==='page'?q.d.x:q.d.xr==='margin'?this.C.mg.left+q.d.x:x0+q.d.x,y:q.d.yr==='page'?q.d.y:q.d.yr==='margin'?this.C.mg.top+q.d.y:pt+q.d.y});continue}
      if(q.k==='box'){const s=f.sz*.74,bx=x+(f.sz-s)/2,bt=by-s+f.sz*.06;pg.o.push(`0 0 0 RG ${n(f.sz*.06)} w ${n(bx)} ${n(H-bt-s)} ${n(s)} ${n(s)} re S`);
        if(q.on){const d=s*.2;pg.o.push(`${n(f.sz*.1)} w ${n(bx+d)} ${n(H-bt-d)} m ${n(bx+s-d)} ${n(H-bt-s+d)} l S ${n(bx+s-d)} ${n(H-bt-d)} m ${n(bx+d)} ${n(H-bt-s+d)} l S`)}flush();continue}
      const t=q.k==='pg'?null:q.t||'';
      if(q.k==='pg')pg.o.push({pg:q.v,x,by,f});
      else if(q.k==='t'||q.k==='sp'){if(q.k==='t')this.text(pg,t,x,by,f);else if(l.it.some((y,j)=>j>i&&y.k==='t'))pg.sp=1}
      if(f.u&&q.w>0){if(und&&und.f.sz===f.sz&&Math.abs(und.b-x)<.6)und.b=x+q.w;else{flush();und={a:x,b:x+q.w,f}}}else flush();
      if(f.st&&q.w>0)this.line(pg,x,by-f.sz*.28,x+q.w,by-f.sz*.28,f.sz*.06,f.col)}flush()},
  /* words of a line are written with their spaces, so the text can be searched and copied */
  text(pg,t,x,by,f){const n=this.n,sp=pg.sp?' ':'';pg.sp=0;pg.o.push(`BT ${this.rgb(f.col)} rg /F${1+(f.b?1:0)+(f.i?2:0)} ${n(f.sz)} Tf ${n(f.sp)} Tc ${n(f.hs*100)} Tz ${n(x-(sp?this.tw(' ',f):0))} ${n(this.C.H-by)} Td ${this.pstr(sp+t)} Tj ET`)},
  dpic(pg,d,o){const n=this.n,H=this.C.H;if(d.img){pg.im.add(d.img);pg.o.push(`q ${n(d.w)} 0 0 ${n(d.h)} ${n(o.x)} ${n(H-o.y-d.h)} cm /I${d.img.n} Do Q`);return}
    const [bx,by,bw,bh]=d.ink.box,sx=d.w/bw,sy=d.h/bh,X=p=>n(o.x+(p[0]-bx)*sx),Y=p=>n(H-o.y-(p[1]-by)*sy);
    for(const t of d.ink)pg.o.push(`q 1 J 1 j ${this.rgb(/^[0-9a-f]{6}$/i.test(t.c)?t.c:'000000')} RG ${n(t.w)} w ${X(t.pts[0])} ${Y(t.pts[0])} m ${(t.pts.length>1?t.pts.slice(1):t.pts).map(p=>`${X(p)} ${Y(p)} l`).join(' ')} S Q`)},
  dbody(pg,B,x,y){for(const [i,b] of B.entries())if(b.k==='p'){y+=this.gap(B,i);const pt=y;for(const l of b.lines){this.dline(pg,l,x,y,pt);y+=l.h}y+=b.after}else{for(const r of b.rows){this.drow(pg,r,x+b.x,y);y+=r.h}}return y},
  drow(pg,r,x,y){for(const c of r.cells){const h=c.full||r.h;
      if(c.body){const free=h-c.h;this.dbody(pg,c.body,x+c.x+c.m.left,y+c.m.top+(c.va==='center'?Math.max(0,free/2):c.va==='bottom'?Math.max(0,free):0))}
      const L=x+c.x,R=L+c.w,T=y,B=y+r.h,b=c.bd,e=(k)=>b[k]?b[k].w/2:0;
      if(b.top&&!c.cont)this.line(pg,L-e('left'),T,R+e('right'),T,b.top.w,b.top.c);if(b.bottom&&!c.start)this.line(pg,L-e('left'),B,R+e('right'),B,b.bottom.w,b.bottom.c);
      if(b.left)this.line(pg,L,T,L,B,b.left.w,b.left.c);if(b.right)this.line(pg,R,T,R,B,b.right.w,b.right.c)}},
  async layout(doc){const C=this.C,body=this.all(doc,'body')[0],sp=this.kid(body,'sectPr'),sz=this.kid(sp,'pgSz'),mg=this.kid(sp,'pgMar'),m=(k,d)=>this.num(mg,k)??d;C.cnt={};
    C.PW=this.num(sz,'w')||612;C.H=this.num(sz,'h')||792;C.mg={left:m('left',72),right:m('right',72),top:Math.abs(m('top',72)),bottom:Math.abs(m('bottom',72)),footer:m('footer',36),header:m('header',36)};
    const W=C.PW-C.mg.left-C.mg.right,X=C.mg.left,max=C.H-C.mg.bottom,pages=[],add=()=>{const p={o:[],im:new Set()};pages.push(p);y=C.mg.top;return p};let y,pg=add();
    const BL=await this.blocks(this.kids(body),W);
    for(const [bi,b] of BL.entries()){
      if(b.k==='tbl'){for(const r of b.rows){if(y+r.h>max+.5&&y>C.mg.top)pg=add();this.drow(pg,r,X+b.x,y);y+=r.h}continue}
      if(b.pb&&y>C.mg.top)pg=add();y+=this.gap(BL,bi);let pt=y;
      for(const l of b.lines){if(y+l.h>max+.5&&y>C.mg.top&&!(l.end==='page'&&!l.it.length)){pg=add();pt=y}this.dline(pg,l,X,y,pt);y+=l.h;if(l.end==='page'){pg=add();pt=y}}y+=b.after}
    for(const [k,ref,top] of [['ftr','footerReference',0],['hdr','headerReference',1]]){const R=this.kids(sp,ref),e=R.find(r=>this.at(r,'type')==='default')||R[0],id=e&&(e.getAttributeNS(this.R,'id')||e.getAttribute('r:id')),s=id&&C.part(C.rels[id]);if(!s)continue;
      const d=new DOMParser().parseFromString(s,'application/xml'),B=await this.blocks(this.kids(d.documentElement),W);for(const p of pages)this.dbody(p,B,X,top?C.mg.header:C.H-C.mg.footer-this.bh(B))}
    pages.forEach((p,i)=>{p.o=p.o.map(q=>{if(typeof q==='string')return q;const x={o:[]};this.text(x,String(q.pg==='PAGE'?i+1:pages.length),q.x,q.by,q.f);return x.o[0]})});return pages},
  setup(parts){const D=new TextDecoder(),by=new Map(parts.map(p=>[p.name,p.data])),part=n=>{const u=by.get(n);return u?D.decode(u):''},xml=n=>{const s=part(n);return s?new DOMParser().parseFromString(s,'application/xml'):null};
    const C=this.C={part,raw:n=>by.get(n),rels:{},imgs:{},nums:{},cnt:{},k:1,dt:36,compat:15,st:{by:{},done:{},dr:{},def:''}};
    const rl=xml('word/_rels/document.xml.rels');for(const r of this.all(rl,'Relationship'))if(r.getAttribute('TargetMode')!=='External'){const t=r.getAttribute('Target')||'';C.rels[r.getAttribute('Id')]=t.startsWith('/')?t.slice(1):('word/'+t).replace(/[^/]+\/\.\.\//g,'')}
    const st=xml('word/styles.xml');if(st){C.st.dr=this.rp(this.kid(this.all(st,'rPrDefault')[0],'rPr'),{});for(const s of this.all(st,'style')){const id=this.at(s,'styleId');C.st.by[id]=s;if(this.at(s,'type')==='paragraph'&&/^(1|true)$/.test(this.at(s,'default')))C.st.def=id}}
    const nm=xml('word/numbering.xml');if(nm){const A={};for(const a of this.all(nm,'abstractNum')){const id=this.at(a,'abstractNumId');A[id]={id};for(const l of this.kids(a,'lvl'))A[id][+this.at(l,'ilvl')]={start:+this.at(this.kid(l,'start'),'val')||1,fmt:this.at(this.kid(l,'numFmt'),'val'),text:this.at(this.kid(l,'lvlText'),'val'),p:this.pp(this.kid(l,'pPr'),{})}}
      for(const x of this.all(nm,'num')){const a=A[this.at(this.kid(x,'abstractNumId'),'val')];if(a)C.nums[this.at(x,'numId')]=a}}
    const se=xml('word/settings.xml');if(se){C.dt=this.num(this.all(se,'defaultTabStop')[0],'val')||36;const c=this.all(se,'compatSetting').find(x=>this.at(x,'name')==='compatibilityMode');C.compat=c?+this.at(c,'val')||15:12}
    return C},
  async deflate(u){return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer())},
  /* parts = the .docx files, doc = word/document.xml with the answers in it. Gives {blob,pages,k,over}; over = page 1 still runs on */
  async make(parts,doc,{title='',filled}={}){const C=this.setup(parts);C.filled=filled;
    const base=(await this.layout(NP.parse(parts.find(x=>x.name==='word/document.xml').data))).length;let P;
    for(const k of [1,.94,.88,.82,.76]){C.k=k;P=await this.layout(doc);if(P.length<=base)break}
    const over=P.length>base,E=new TextEncoder(),out=[],off=[];let len=0;const w=u=>{if(typeof u==='string')u=E.encode(u);out.push(u);len+=u.length},obj=(id,f)=>{off[id]=len;w(id+' 0 obj\n');f();w('\nendobj\n')},stream=(d,u)=>{w(`<<${d}/Length ${u.length}>>\nstream\n`);w(u);w('\nendstream')};
    const IM=Object.values(C.imgs),i0=8+P.length*2,F=['Helvetica','Helvetica-Bold','Helvetica-Oblique','Helvetica-BoldOblique'],hex=s=>'<FEFF'+[...Array(s.length).keys()].map(i=>s.charCodeAt(i).toString(16).padStart(4,'0')).join('')+'>';
    w('%PDF-1.4\n');w(new Uint8Array([37,226,227,207,211,10]));
    obj(1,()=>w('<</Type/Catalog/Pages 2 0 R/Lang(en-US)/ViewerPreferences<</DisplayDocTitle true>>>>'));obj(2,()=>w(`<</Type/Pages/Count ${P.length}/Kids[${P.map((p,i)=>8+i*2+' 0 R').join(' ')}]>>`));
    obj(3,()=>w(`<</Title${hex(title)}/Producer(Field Inspector)>>`));F.forEach((f,i)=>obj(4+i,()=>w(`<</Type/Font/Subtype/Type1/BaseFont/${f}/Encoding/WinAnsiEncoding>>`)));
    for(const [i,p] of P.entries()){const z=await this.deflate(E.encode(p.o.join('\n')));obj(8+i*2,()=>w(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${this.n(C.PW)} ${this.n(C.H)}]/Contents ${9+i*2} 0 R/Resources<</Font<<${F.map((f,k)=>`/F${k+1} ${4+k} 0 R`).join('')}>>${p.im.size?`/XObject<<${[...p.im].map(g=>`/I${g.n} ${i0+(g.n-1)*2} 0 R`).join('')}>>`:''}>>>>`));obj(9+i*2,()=>stream('/Filter/FlateDecode',z))}
    for(const g of IM){const n=g.w*g.h,c=new Uint8Array(n*3),a=new Uint8Array(n);for(let i=0;i<n;i++){c[i*3]=g.d[i*4];c[i*3+1]=g.d[i*4+1];c[i*3+2]=g.d[i*4+2];a[i]=g.d[i*4+3]}const id=i0+(g.n-1)*2,d=`/Type/XObject/Subtype/Image/Width ${g.w}/Height ${g.h}/BitsPerComponent 8/Filter/FlateDecode`,zc=await this.deflate(c),za=await this.deflate(a);
      obj(id,()=>stream(`${d}/ColorSpace/DeviceRGB/SMask ${id+1} 0 R`,zc));obj(id+1,()=>stream(d+'/ColorSpace/DeviceGray',za))}
    const x0=len,N=off.length;w(`xref\n0 ${N}\n0000000000 65535 f \n`+off.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<</Size ${N}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${x0}\n%%EOF\n`);
    this.C=null;return {blob:new Blob(out,{type:'application/pdf'}),pages:P.length,k:C.k,over}}
};
