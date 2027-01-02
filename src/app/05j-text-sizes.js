/* ---------- Text size of each part of the report (Jacob 2027-01-01) ----------
   Per template, in Report design & layout > Text size: design.tsz = {sec, item, row, opt, cmt, ref, 'l:<label key>'} in points; a part that isn't there
   follows the overall text size (design.text), as before. Row = the row's name, opt = what is picked in it, ref = always-in-report comments.
   Lines or words of one always-in-report comment can have their own size: pt on the styled run (capR), set with Size in the box's buttons.
   The screen and the PDF use --u = one report point (spCSS), so sizes never multiply each other; Word gets the points themselves. */
const TSZ={MIN:5,MAX:72,U:1.18,/* px per point in an app preview; the same number is the fallback in css() */
  of:(D,k)=>+((D&&D.tsz||{})[k])||0,
  /* A typed size (Jacob 2027-01-01: half numbers): "10.5", "10,5", "10.5 pt"; to the nearest half, the finest step Word has. '' = 0 (Auto), null = not a size */
  num(v){const t=String(v).trim().replace(/\s*pts?\.?$/i,'').replace(',','.');if(!t)return 0;if(!/^(\d+\.?\d*|\.\d+)$/.test(t))return null;const n=Math.round(+t*2)/2;return n>=this.MIN&&n<=this.MAX?n:null},
  bad(){toast(`Type a size from ${this.MIN} to ${this.MAX}, such as 10.5`)},
  css:pt=>pt?`font-size:calc(${Math.round(pt*100)/100} * var(--u,1.18px));`:'',
  span(pt,h){return pt&&h?`<span style="${this.css(pt)}">${h}</span>`:h},
  w:pt=>pt?{size:Math.round(pt*2)}:{},
  /* A heading with its own Small / Large (a section's Aa Section heading) is that much smaller or larger than the size set here */
  head(D,k,h){const p=this.of(D,k);return p?p*SZ[szKey(h&&h.sz)].k:0},
  /* A comment: its label's size, else the comment size. One made Small or Large by hand stays that much smaller or larger;
     the size that came with the label (D._lsz) doesn't count twice. 0 = nothing set */
  cmt(p,D){const l=p.label?this.of(D,'l:'+p.label):0,own=szKey(p.sz);if(l)return own&&own!==(D._lsz||{})[p.label]?l*SZ[own].k:l;
    const c=this.of(D,'cmt');return c?c*SZ[own||szKey(D.cmtSz)].k:0},
  lsz:t=>Object.fromEntries(labelsOf(t).map(l=>[l.k,szKey(l.sz)])),
  /* Row names ("Outlets:"): font, color, highlight, bold and underline like section and item headings (Jacob 2027-01-01): design.rowHead for the template,
     section.rhs for one section (D.rh). Nothing set = bold, in the text's own color and size. The space after it stays plain. */
  /* The row styles this section prints with */
  secs(s,D){const n=baseName(s);return {rowHead:(D.rh&&D.rh[n])||D.rowHead,optHead:(D.oh&&D.oh[n])||D.optHead}},
  row(D,label){const h=D.rowHead,p=this.head(D,'row',h);return h||p?`<span class="rrow" style="${hsCSS(h||H0,'',p)}">${esc(label)}:</span> `:`<b>${esc(label)}:</b> `},
  rowW(D,label,TextRun,Z,INK){const h=D.rowHead;return h||this.of(D,'row')?[new TextRun(hsRun(label+':',h||H0,INK,this.of(D,'row')*2||Z(22))),new TextRun({text:' '})]:[new TextRun({text:label+': ',bold:true})]},
  /* What is picked in a row ("Aluminum."): design.optHead, section.ohs for one section (D.oh). Nothing set = plain (not bold). The space after it stays plain. */
  O0:{b:false},
  opt(D,val,sep){const h=D.optHead,p=this.head(D,'opt',h),t=esc(val)+sep.trimEnd();return (h||p)&&t?`<span class="ropt" style="${hsCSS(h||this.O0,'',p)}">${t}</span>${sep.slice(sep.trimEnd().length)}`:esc(val)+sep},
  optW(D,val,sep,TextRun,Z,INK){const h=D.optHead,s=sep.trimEnd(),sp=sep.slice(s.length);return h||this.of(D,'opt')?[new TextRun(hsRun(val+s,h||this.O0,INK,this.of(D,'opt')*2||Z(22))),...(sp?[new TextRun({text:sp})]:[])]:[new TextRun({text:val+sep})]},
  /* Width of row names and picked values for SBS */
  sbs(D,k){const h=D[k==='row'?'rowHead':'optHead'];return {b:h?h.b!==false:k==='row',pt:this.head(D,k,h),sz:h&&h.sz,font:h&&h.font,hl:h&&h.hl}},
  /* Always-in-report lines: their own size, else the one for all of them */
  runs(r,D){const b=this.of(D,'ref'),R=r.capR||plainRuns(r.caption);return b?R.map(p=>p.map(x=>x.pt?x:{...x,pt:b})):R},
  /* What a part prints at while it follows the overall size, in points */
  auto(D,k,L){const K=TEXT[D.text].pt/11,z=h=>SZ[szKey(h&&h.sz)].k;const v=k==='sec'?(D.headStyle==='bar'&&barOf(D.secHead,D)?15:16)*K*z(D.secHead):k==='item'?12*K*z(D.itemHead)
      :k==='row'?11*K*z(D.rowHead):k==='opt'?11*K*z(D.optHead):k==='cmt'?11*K*SZ[szKey(D.cmtSz)].k:L?(this.of(D,'cmt')||11*K)*SZ[szKey(L.sz)||szKey(D.cmtSz)].k:11*K;return Math.round(v*2)/2},
  sel(D,k,n,ex,L){const v=this.of(D,k);
    const H={sec:'secHead',item:'itemHead',row:'rowHead',opt:'optHead'}[k],h=H&&D[H]||(k==='opt'?this.O0:H0),bg=k==='sec'&&!isBlankH(h)?barOf(h,D):null,id='tsz_'+k.replace(/\W/g,'_');
    return `<div class="tszrow"><label for="${id}" class="grow"><b${L?` style="${styleCSS({...L,sz:''})}"`:''}>${esc(n)}</b>${ex?`<small class="muted">${esc(ex)}</small>`:''}</label>${H?`<button type="button" class="stylebtn" data-a="hsedit" data-k="${H}" aria-label="${esc(n)}: font, color${k==='sec'?', background':''}" title="Font, color, highlight, bold, underline${k==='sec'?', background':''}" style="${hsCSS({...h,sz:''},bg&&!isLight(bg)?'#fff':'')}${bg?`background:#${bg};`:''}">Aa${k==='sec'&&isBlankH(h)?' Blank':' Style'}</button>`:''}<span class="tszpt"><input type="text" inputmode="decimal" autocomplete="off" maxlength="8" id="${id}" data-tsz="${esc(k)}" value="${v||''}" placeholder="Auto ${this.auto(D,k,L)}" aria-label="Text size in points: ${esc(n)}"> pt</span></div>`},
  card(D,t){const own=(t.sections||[]).filter(s=>this.of(D,'sec')&&s.hs&&szKey(s.hs.sz)||this.of(D,'item')&&s.ihs&&szKey(s.ihs.sz)||this.of(D,'row')&&s.rhs&&szKey(s.rhs.sz)||this.of(D,'opt')&&s.ohs&&szKey(s.ohs.sz)).map(s=>s.name);
    return `<div id="dz-sizes" class="tszbox"><b>Each part</b><div class="muted">Aa Style sets the font, color, highlight, bold and underline. Comments get theirs from their label (Edit template, Comment styles &amp; labels). Type any size, also halves such as 10.5. An empty box is Auto: it follows the size picked above. A part with its own size keeps it.</div>
   ${this.sel(D,'sec','Section','Roof')}${this.sel(D,'item','Item','Electric')}${this.sel(D,'row','Row','Outlets:')}${this.sel(D,'opt','Row options','Aluminum, Concrete')}${this.sel(D,'cmt','Comment','Comments without a label size, and extra notes')}
   <div class="muted">Labels (comments with that label)</div>${labelsOf(t).map(l=>this.sel(D,'l:'+l.k,l.name,szKey(l.sz)&&!this.of(D,'l:'+l.k)?`Auto keeps the ${SZ[l.sz].l} picked for this label earlier`:'',l)).join('')}
   <div class="muted">Comments that are always in the report</div>${this.sel(D,'ref','Always in report','To give one line its own size, tap the line in Edit template and type its Size')}
   ${own.length?`<div class="muted">${esc(own.join(', '))} ${own.length===1?'has its':'have their'} own Small or Large heading (Aa in the section), so ${own.length===1?'it prints':'they print'} a little smaller or larger than this.</div>`:''}</div>`},
  /* Sample for the design preview: an item with two rows, and one comment for each label */
  sample(t){const L=labelsOf(t);return {name:'Electric',rating:'',mat:[],mrows:[{id:'o',name:'Outlets'},{id:'l',name:'Lights'}],msel:{o:['Three-prong'],l:['LED']},
    picked:[{text:'Operated normally.',color:'green',mg:'o|*'},...L.map(l=>({text:`Comment with the label ${l.name}.`,...sty(l),label:l.k}))],comments:[],notes:'',photos:[]}},
  /* ---- Size in the box of an always-in-report comment ---- */
  has:key=>/^(sr|or):/.test(key||''),at:null,
  bar(key){return this.has(key)?`<label class="tszpt rte">Size <input type="text" inputmode="decimal" autocomplete="off" maxlength="8" data-rtesize="${key}" placeholder="Auto" aria-label="Text size in points of this line or the selected words"> pt</label>`:''},
  hint(key){return this.has(key)?'<div class="muted" style="font-size:12px">Tap a line, then type its size, such as 10.5. Select words to size only those. An empty box is the normal size.</div>':''},
  /* The size of a piece of text in the box, read from how it looks: the browser makes its own spans when you type or press Enter. Only whole and half points count, so pasted text stays normal. */
  read(el,root){const px=parseFloat(getComputedStyle(el).fontSize),base=parseFloat(getComputedStyle(root).fontSize);if(!px||Math.abs(px-base)<.05)return 0;const p=Math.round(px/this.U*2)/2;return p>=this.MIN&&p<=this.MAX&&Math.abs(px/this.U-p)<.01?p:0},
  /* Text nodes of each line: a new line starts at a <br> and at every block */
  lines(ed){const L=[[]],nl=()=>{if(L[L.length-1].length)L.push([])},go=n=>{for(const c of n.childNodes){if(c.nodeType===3)L[L.length-1].push(c);else if(c.nodeName==='BR')nl();else if(c.nodeType===1){const b=/^(DIV|P|LI)$/.test(c.nodeName);if(b)nl();go(c);if(b)nl()}}};go(ed);return L.filter(x=>x.length)},
  range(ed){const r=this.at;if(!r||!ed.contains(r.startContainer)||!ed.contains(r.endContainer))return null;if(!r.collapsed)return r;
    let n=r.startContainer;if(n.nodeType===1){n=n.childNodes[Math.min(r.startOffset,n.childNodes.length-1)]||n}
    const L=this.lines(ed).find(l=>l.some(x=>x===n||n.contains(x)));if(!L)return null;const o=document.createRange();o.setStart(L[0],0);const e=L[L.length-1];o.setEnd(e,e.length);return o},
  paint(ed){const s=ed.parentElement.querySelector('[data-rtesize]'),r=this.at;if(!s||!r||!ed.contains(r.startContainer))return;let n=r.startContainer;if(n.nodeType===1)n=n.childNodes[r.startOffset]||n;const e=n.nodeType===1?n:n.parentElement;s.value=String(this.read(ed.contains(e)?e:ed,ed)||'')},
  apply(ed,pt){const r=this.range(ed);if(!r){toast('Tap a line in the box first, then type its size');this.paint(ed);return}
    const s=getSelection(),c=r.cloneRange();ed.focus({preventScroll:true});s.removeAllRanges();s.addRange(c);
    try{document.execCommand('styleWithCSS',false,true)}catch(x){}
    /* The browser only knows seven sizes: mark the words with the biggest one, then give the marked pieces the real size */
    document.execCommand('fontSize',false,'7');
    for(const x of ed.querySelectorAll('span,font')){if(x.style.fontSize==='xxx-large'||x.getAttribute('size')==='7'){x.removeAttribute('size');x.style.fontSize=pt?`calc(${pt} * var(--u,1.18px))`:getComputedStyle(ed).fontSize}}
    rteSave(ed);const q=ed.parentElement.querySelector('[data-rtesize]');if(q)q.value=String(pt||'')}};
document.addEventListener('selectionchange',()=>{const s=getSelection();if(!s.rangeCount)return;const n=s.anchorNode,el=n&&(n.nodeType===1?n:n.parentElement),ed=el&&el.closest('[data-rteed]');
  if(ed&&TSZ.has(ed.dataset.rteed)){TSZ.at=s.getRangeAt(0).cloneRange();TSZ.paint(ed)}});
$app.addEventListener('change',async e=>{const d=e.target.dataset;
  if(d.rtesize!==undefined){e.stopPropagation();const ed=document.querySelector(`[data-rteed="${CSS.escape(d.rtesize)}"]`);if(!ed)return;const v=TSZ.num(e.target.value);if(v===null){TSZ.bad();TSZ.paint(ed);return}TSZ.apply(ed,v);return}
  if(d.tsz===undefined)return;const D=designFrom(S.tpl),k=d.tsz,v=TSZ.num(e.target.value);if(v===null){TSZ.bad();e.target.value=TSZ.of(D,k)||'';return}if(v===TSZ.of(D,k)){e.target.value=v||'';return}D.tsz={...(D.tsz||{})};if(v)D.tsz[k]=v;else delete D.tsz[k];if(!Object.keys(D.tsz).length)delete D.tsz;
  /* Small / Large picked earlier for all headings or plain comments gives way: what is picked last is what prints */
  if(v&&k==='sec')D.secHead={...D.secHead,sz:''};if(v&&k==='item')D.itemHead={...D.itemHead,sz:''};if(v&&k==='row'&&D.rowHead)D.rowHead={...D.rowHead,sz:''};if(v&&k==='opt'&&D.optHead)D.optHead={...D.optHead,sz:''};if(v&&k==='cmt')D.cmtSz='';
  S.tpl.design=D;
  /* The next box may already be tapped: wait for that, and keep it ready for typing when the screen is drawn again */
  await new Promise(r=>setTimeout(r));const a=document.activeElement,id=a&&a.dataset.tsz!==undefined?a.id:'',typed=id&&a.value,
    dirty=id&&a!==e.target&&a.value!==a.defaultValue;await rerender();const n=id&&document.getElementById(id);if(n){n.focus({preventScroll:true});if(dirty)n.value=typed;else n.select()}});
/* A tap selects the size that is there, so typing replaces it; up and down arrows step by a half */
$app.addEventListener('focusin',e=>{const t=e.target;if(t.matches('[data-tsz],[data-rtesize]'))setTimeout(()=>{if(document.activeElement===t)t.select()})});
$app.addEventListener('keydown',e=>{const t=e.target;if(!t.matches('[data-tsz],[data-rtesize]')||e.key!=='ArrowUp'&&e.key!=='ArrowDown')return;e.preventDefault();
  const v=TSZ.num(t.value)||parseFloat((t.placeholder.match(/[\d.]+/)||[11])[0]);t.value=Math.min(TSZ.MAX,Math.max(TSZ.MIN,v+(e.key==='ArrowUp'?.5:-.5)))});
/* ...and the other way round: a new Small / Large in an Aa box takes the place of the points */
const tszDrop=(D,k,was,now)=>{if(D.tsz&&D.tsz[k]&&szKey(was)!==szKey(now)){D.tsz={...D.tsz};delete D.tsz[k]}};
