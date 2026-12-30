/* ---------- Report design & layout (saved per template) ---------- */
/* Heading bar background: '' = the template's heading color, 'none' = no bar, or a hex color. Text turns dark on light bars. */
const BGCOLS=[['16324F','Navy'],['1F5FA8','Blue'],['2E7D4F','Green'],['00796B','Teal'],['B3261E','Red'],['7B1A12','Maroon'],['6A3FA0','Purple'],['37474F','Charcoal'],['000000','Black'],['6D4C41','Brown'],['C55A11','Orange'],['DCE8F5','Light blue'],['E3F1E6','Light green'],['FFF4D6','Light yellow'],['EEF1F4','Light gray']];
const isLight=h=>{const n=parseInt(h,16),r=n>>16,g=(n>>8)&255,b=n&255;return (r*299+g*587+b*114)/1000>160};
const barOf=(h,D)=>h&&h.bg==='none'?null:((h&&h.bg&&h.bg!=='blank'&&h.bg)||D.accent);
/* Blank (Jacob 2026-12-09): a section heading set to Blank prints nothing and takes no space; his own header photos carry the section name. */
const isBlankH=h=>!!(h&&h.bg==='blank');
const DCOLS=[['16324F','Navy'],['1F5FA8','Blue'],['2E7D4F','Green'],['00796B','Teal'],['B3261E','Red'],['7B1A12','Maroon'],['6A3FA0','Purple'],['37474F','Charcoal'],['6D4C41','Brown'],['C55A11','Orange']];
const BLOCKS={head:'Item name',mat:'Material / type',cmt:'Comments',notes:'Extra notes',photos:'Photos'};
const PHOTO={S:{per:3,w:200,h:160,label:'Small',sub:'3 per row'},M:{per:2,w:300,h:240,label:'Medium',sub:'2 per row'},L:{per:1,w:560,h:420,label:'Large',sub:'1 per row'}};
const RCOL={S:'#2E7D4F',M:'#A86A00',D:'#B3261E',NI:'#5F6B77',NP:'#5F6B77'};
const TEXT={S:{pt:10,l:'Small',sub:'10 pt'},M:{pt:11,l:'Normal',sub:'11 pt'},L:{pt:12,l:'Large',sub:'12 pt'},XL:{pt:14,l:'Extra large',sub:'14 pt'}};
const HPH={S:{w:280,h:190,l:'Small'},M:{w:440,h:300,l:'Medium'},L:{w:640,h:420,l:'Large'}};
/* Header photo height in inches and the space under the header (Jacob 2026-12-16: header photos too large). D.hpIn overrides the old Small/Medium/Large. */
const HPIN=['0.75','1','1.25','1.5','1.75','2','2.5','3'];
const HPGAP={'0':{l:'None',px:0,tw:0},S:{l:'Small',px:6,tw:60},M:{l:'Medium',px:14,tw:180},L:{l:'Large',px:26,tw:360}};
const hpPx=D=>D.hpIn?Math.round(parseFloat(D.hpIn)*96):HPH[D.hph||'M'].h;
const hpGapOf=D=>HPGAP[D.hpGap||'S']||HPGAP.S;
/* Row spacing (Jacob 2026-12-27), per template: D.spI = between items, D.spR = between the rows inside an item. S / M / L; M is the spacing reports always had.
   Items: i = space, l = above the line under an item, c = top and bottom of a table row (px); w = Word multiplier. Rows: r = space, m = extra above a material row, t = under a comment, and between lines in a table row (px). */
const SPI={S:{l:'Tight',i:3,ln:2,c:1,w:.3},M:{l:'Normal',i:10,ln:4,c:3,w:1},L:{l:'Roomy',i:20,ln:8,c:7,w:2}};
const SPR={S:{l:'Tight',r:1,m:0,t:0,w:.25},M:{l:'Normal',r:4,m:6,t:3,w:1},L:{l:'Roomy',r:6,m:9,t:8,w:2}};
const spI=D=>SPI[D.spI]||SPI.M,spR=D=>SPR[D.spR]||SPR.M;
const spCSS=D=>{const i=spI(D),r=spR(D);return `--sp-i:${i.i}px;--sp-l:${i.ln}px;--sp-c:${i.c}px;--sp-r:${r.r}px;--sp-m:${r.m}px;--sp-t:${r.t}px;`};
/* One header photo across the full page width (Jacob 2026-12-23), set per section in Edit template. s.hpW = which spot's photo is used (hpL / hphoto / hpR);
   s.hpH = its height in inches ('' = the whole photo); a shorter height trims the top and bottom, and s.hpY (top / bottom, '' = middle) picks the part kept. */
const HPWH=['1','1.5','2','2.5','3','3.5','4','5'],HPWMAX=7.5,PAGEIN=7;
const HPY={top:0,'':.5,bottom:1};
/* Heights are a share of the page width (cqw), so a small preview trims the photo exactly like the printed page */
const wideHPHTML=(u,o,gap)=>{const h=parseFloat(o.h)||0,q=x=>(x/PAGEIN*100).toFixed(2)+'cqw';
  return `<div class="hpwide" style="container-type:inline-size;margin:0 0 ${gap}px"><img alt="" src="${u}" style="display:block;border-radius:4px;${h?`width:100%;height:auto;max-height:${q(h)};object-fit:cover;object-position:50% ${100*(HPY[o.y||'']??.5)}%`:`width:100%;height:auto;max-height:${q(HPWMAX)};object-fit:contain`}"></div>`};
function headRowHTML(u,D){const h=hpPx(D),g=hpGapOf(D);
  if(u.w)return wideHPHTML(u.w,u.wo||{},g.px);
  if(u.l||u.r){const im=(x,al)=>`<div style="flex:1;min-width:0;text-align:${al}">${x?`<img alt="" src="${x}" style="max-width:100%;max-height:${h}px;border-radius:4px">`:''}</div>`;
    return `<div style="display:flex;gap:8px;align-items:center;margin:0 0 ${g.px}px">${im(u.l,'left')}${im(u.c,'center')}${im(u.r,'right')}</div>`}
  if(u.c)return `<div style="text-align:center;margin:0 0 ${g.px}px"><img alt="" src="${u.c}" style="max-width:${D.hpIn?100:Math.round(HPH[D.hph||'M'].w/6.4)}%;max-height:${h}px;border-radius:4px"></div>`;
  return ''}
/* Heading styles: color ('' = automatic), highlight, bold, underline, size, font */
const FONTS=['','Calibri','Arial','Cambria','Georgia','Times New Roman','Verdana','Tahoma'];
const H0={b:true};
const hsCSS=(h,auto)=>`${h.color?`color:${colOf(h.color).v};`:auto?`color:${auto};`:''}${hlKey(h.hl)?`background:${hlCss(h.hl)};padding:0 3px;`:''}font-weight:${h.b===false?400:700};${h.u?'text-decoration:underline;':''}${szKey(h.sz)?`font-size:${SZ[h.sz].k}em;`:''}${h.font?`font-family:'${h.font}',sans-serif;`:''}`;
const hsRun=(text,h,autoHex,size)=>({text,bold:h.b!==false,color:h.color?colOf(h.color).hex:autoHex,...hlWord(h.hl),underline:h.u?{}:undefined,size:Math.round(size*SZ[szKey(h.sz)].k),font:h.font||undefined});
const secHS=(s,D)=>(D.sh&&D.sh[baseName(s)])||D.secHead||H0;
const itemHS=(s,D)=>(D.ih&&D.ih[baseName(s)])||D.itemHead||H0;
const COVERS={classic:{l:'Classic',sub:'Title, photo, details'},photo:{l:'Photo first',sub:'Big photo on top'},banner:{l:'Color banner',sub:'Title in a color band'}};
const LOGO={S:{h:70,l:'Small'},M:{h:100,l:'Medium'},L:{h:140,l:'Large'}};
/* Cover page builder: Jacob's five parts, each with show/hide, order, alignment, size and space above */
const CVK={logo:'Company logo',title:'Report title',photo:'Cover photo',address:'Address',client:'Client name',date:'Inspection date'};
const CV0=[{k:'logo',on:true,align:'center',size:'M',gap:'0'},{k:'title',on:false,align:'center',size:'M',gap:'S'},{k:'photo',on:true,align:'center',size:'L',gap:'S'},{k:'address',on:true,align:'center',size:'M',gap:'M'},{k:'client',on:true,align:'center',size:'M',gap:'S'},{k:'date',on:true,align:'center',size:'M',gap:'0'}];
const CVSZ={S:{l:'Small',k:.75},M:{l:'Medium',k:1},L:{l:'Large',k:1.3},XL:{l:'Extra large',k:1.6}};
const CVGAP={'0':{l:'None',in:0},S:{l:'Small',in:.15},M:{l:'Medium',in:.4},L:{l:'Large',in:1},XL:{l:'Extra large',in:2}};
const CVPHOTO={S:3,M:4.5,L:6,XL:7};   /* photo width in inches */
const CVLOGO={S:.7,M:1,L:1.4,XL:1.9}; /* logo height in inches */
const CVTIMG={S:.5,M:.8,L:1.2,XL:1.7}; /* title picture height in inches (Jacob 2026-12-21: a picture can be the report title) */
const CVPT={address:22,client:14,date:13,title:28}; /* text size in pt at Medium */
const HF0={head:{l:'{address}',c:'',r:'Page {page} of {pages}'},foot:{l:'',c:'This confidential report is prepared exclusively for {client}\n{company}   |   {phone}',r:''},line:true,cover:false,sz:'8'};
/* License number of the inspector named on an inspection (set per inspector in Office settings); older single license as fallback */
const licOf=name=>{const n=String(name||'').trim().toLowerCase();const x=n&&typeof OFF!=='undefined'&&(OFF.inspectors||[]).find(y=>(y.name||'').trim().toLowerCase()===n);return (x&&x.license)||REP.license||''};
const HFKEYS=['address','client','date','company','phone','email','website','inspector','license','page','pages'];
const hfOf=D=>{const h=D.hf||{};return {...HF0,...h,head:{...HF0.head,...(h.head||{})},foot:{...HF0.foot,...(h.foot||{})}}};
const hfVals=i=>({address:[i.address,i.city].filter(Boolean).join(', '),client:i.client||'the client',date:fmtDate(i.date)||'',company:REP.company||'',phone:REP.phone||'',email:REP.email||'',website:REP.website||'',inspector:i.inspector||REP.inspectorName||'',license:licOf(i.inspector)});
const hfFill=(t,v)=>String(t||'').replace(/\{(\w+)\}/g,(m,k)=>k in v?v[k]:m).split('\n').map(l=>l.replace(/^[\s|·•,]+|[\s|·•,]+$/g,'').replace(/\s*\|\s*(\|\s*)+/g,'   |   ')).filter(l=>l.trim()).join('\n');
const hfResolved=(D,info)=>{const h=hfOf(D),v=hfVals(info),m=o=>({...o,l:hfFill(o.l,v),c:hfFill(o.c,v),r:hfFill(o.r,v),...(o.w?{w:hfFill(o.w,v)}:{})});return {...h,head:m(h.head),foot:m(h.foot)}};
const cvOf=D=>{const a=Array.isArray(D.cv)?D.cv.filter(x=>CVK[x.k]):[];for(const d of CV0)if(!a.some(x=>x.k===d.k))a.push({...d});return a.map(x=>({...CV0.find(d=>d.k===x.k),...x}))};
const DESIGN0={hpGap:'S',spI:'M',spR:'M',runin:true,coverOn:true,ovOn:true,ovTitle:'Inspection Overview',ovIntro:true,ovProp:true,ovRate:true,sumPos:'overview',cover:'classic',logoSize:'M',walk:false,secHead:{b:true},itemHead:{b:true},hph:'M',summary:true,text:'M',cmtSz:'',accent:'16324F',headStyle:'bar',photo:'M',cmtColor:'',cmtHl:'',cmtB:false,cmtU:false,order:['head','mat','cmt','notes','photos'],beside:false,secPh:false,refsPos:'bottom',phPage:true,phSec:'r2',phTrim:false,bdW:'1',bdC:'1F5FA8',newPage:true,unrated:true,rcptPos:'none'};
/* D.propAt: where the property information prints. 'own' = its own page (D.flow slot 'prop'), 'ov' = on the overview page, 'off' = left out.
   A template saved before this setting (Jacob 2026-12-27) gets its own page when its overview has opening text; short overviews (septic, WDI) and re-inspections keep it on the overview. */
const propAtOf=(d,t)=>['own','ov','off'].includes(d.propAt)?d.propAt:!d.ovOn||d.ovProp===false?'off':!d.ovIntro||(t&&t.id===RE_TPL)?'ov':'own';
const designFrom=t=>{const d={...DESIGN0,...((t&&t.design)||{})};d.propAt=propAtOf(d,t);if(!TEXT[d.text])d.text='M';d.order=[...new Set([...(d.order||[]),...DESIGN0.order])].filter(k=>BLOCKS[k]);return d};
/* Overview page for a template: its own text if set, else Report settings; plus always-in-report comments and photos */
/* ---------- Rich text (overview page): paragraphs of styled runs {t,color,hl,b,u} ---------- */
/* ---------- Shared color palette (editable: add any color from the color wheel, remove swatches) ---------- */
const PALDEF=()=>({text:CCOL.map(c=>c.k).filter(Boolean),hl:HCOL.map(h=>h.k).filter(Boolean),bg:BGCOLS.map(b=>b[0]),
  /* invoices and receipts (Jacob 2026-12-27): their own list, so removing a color there never takes it out of the template editor */
  rc:['#000000','#5f6b77','#16324f','#0000ff','#1f5fa8','#1a2f6b','#2e7d4f','#00796b','#b3261e','#c2185b','#c55a11','#9c6500','#6a3fa0','#546e7a']});
let PAL=PALDEF();
/* Takes over a stored palette. A kind it doesn't have (saved before that kind existed) is left as it is, or with def put back to the standard colors. */
const palLoad=(r,def)=>{const D=PALDEF();for(const k of Object.keys(D))if(Array.isArray(r[k]))PAL[k]=r[k];else if(def)PAL[k]=D[k]};
const savePal=()=>DB.put('settings',{id:'palette',...PAL});
const palCss=(kind,v)=>kind==='text'?colOf(v).v:kind==='hl'?hlCss(v):kind==='rc'?v:'#'+v;
const palLabel=(kind,v)=>kind==='text'?colOf(v).label:kind==='hl'?(HC[v]?HC[v].label:v.toUpperCase()):kind==='rc'?v.toUpperCase():((BGCOLS.find(b=>b[0]===v)||[])[1]||'#'+v);
/* How a swatch applies its value in each place it is used */
const palAttrs=(mk,v)=>mk==='col'?`data-col="${esc(v)}"`:mk==='hl'?`data-hl="${esc(v)}"`:mk==='bg'?`data-bg="${esc(v)}"`:mk==='dzacc'?`data-a="dz" data-k="accent" data-v="${esc(v)}"`
  :mk==='pbdr'?`data-a="dz" data-k="bdC" data-v="${esc(v)}"`:mk.startsWith('rc:')?`data-a="o-rcv" data-k="${mk.slice(3)}" data-v="${esc(v)}"`:mk==='rtefore'?`data-rte="fore" data-v="#${colOf(v).hex}"`:mk==='rtehili'?`data-rte="hili" data-v="${isHex(v)?v:'#'+HLHEX[v]}"`:'';
const palBtn=(kind,mk,v,on)=>`<button type="button" class="sw${on?' on':''}" ${palAttrs(mk,v)} style="background:${palCss(kind,v)}" title="${esc(palLabel(kind,v))}" aria-label="${esc(palLabel(kind,v))}"><span class="palx" data-paldel="${kind}|${esc(v)}" data-x2="this color" title="Tap twice to remove" aria-label="Remove this color">&times;</span></button>`;
function palRow(kind,mk,cur,lead=''){return `<div class="swrow palrow" data-pal="${kind}" data-mk="${mk}">${lead}${PAL[kind].map(v=>palBtn(kind,mk,v,cur===v)).join('')}
   <label class="sw palplus" title="Pick any color from the color wheel" aria-label="Pick any color"><input type="color" data-palpick value="${kind==='bg'?'#16324f':'#c00000'}"></label>
   <button type="button" class="hlbtn paledit" data-paledit>Edit colors</button><button type="button" class="hlbtn palreset" data-palreset>Reset colors</button></div>`}
/* Palette events work in dialogs and pages alike */
document.addEventListener('click',e=>{
  const x=e.target.closest('[data-paldel]');if(x&&x.closest('.palrow.editing')){e.preventDefault();e.stopPropagation();const [kind,v]=x.dataset.paldel.split('|');
    PAL[kind]=PAL[kind].filter(c=>c!==v);savePal();document.querySelectorAll(`.palrow[data-pal="${kind}"] [data-paldel="${kind}|${CSS.escape(v)}"]`).forEach(n=>n.parentElement.remove());return}
  const ed=e.target.closest('[data-paledit]');if(ed){e.preventDefault();e.stopPropagation();const row=ed.closest('.palrow');row.classList.toggle('editing');ed.textContent=row.classList.contains('editing')?'Done':'Edit colors';
    if(row.dataset.pal==='rc'&&!row.classList.contains('editing'))rerender();/* a removed color that is still in use shows again, with Save this color */return}
  const rs=e.target.closest('[data-palreset]');if(rs){e.preventDefault();e.stopPropagation();const row=rs.closest('.palrow'),kind=row.dataset.pal;
    askReset(`Your ${{text:'text',hl:'highlight',bg:'heading and border',rc:'receipt'}[kind]||''} color buttons go back to the ones the app came with. Colors you added are removed from the buttons.`,'Anything that already uses a color keeps it.').then(y=>{if(!y)return;PAL[kind]=PALDEF()[kind];savePal();
    document.querySelectorAll(`.palrow[data-pal="${kind}"]`).forEach(r=>{r.querySelectorAll('.sw:not(.palplus)').forEach(n=>{if(n.querySelector('[data-paldel]'))n.remove()});r.querySelector('.palplus').insertAdjacentHTML('beforebegin',PAL[kind].map(v=>palBtn(kind,r.dataset.mk,v,false)).join(''))});
    row.classList.remove('editing');row.querySelector('[data-paledit]').textContent='Edit colors';toast('Colors reset');if(kind==='rc')rerender()});return}
  const sv=e.target.closest('[data-palsave]');if(sv){e.preventDefault();e.stopPropagation();const [kind,v]=sv.dataset.palsave.split('|');if(!PAL[kind].includes(v)){PAL[kind].push(v);savePal()}
    document.querySelectorAll(`.palrow[data-pal="${kind}"]`).forEach(r=>{const own=[...r.querySelectorAll('.palown')].find(n=>n.dataset.v===v);if(own)own.remove();
      if(!r.querySelector(`[data-paldel="${kind}|${CSS.escape(v)}"]`))r.querySelector('.palplus').insertAdjacentHTML('beforebegin',palBtn(kind,r.dataset.mk,v,!!own))});toast('Color saved to your colors');return}
},true);
document.addEventListener('change',e=>{const t=e.target;if(t.dataset.palpick===undefined)return;e.stopPropagation();const row=t.closest('.palrow'),kind=row.dataset.pal,mk=row.dataset.mk;
  const v=kind==='bg'?t.value.slice(1).toUpperCase():t.value.toLowerCase();
  let b=[...row.querySelectorAll('.sw')].find(n=>n.querySelector(`[data-paldel="${kind}|${v}"]`));
  if(!b){row.querySelector('.palplus').insertAdjacentHTML('beforebegin',palBtn(kind,mk,v,false));b=row.querySelector('.palplus').previousElementSibling;
    /* Picked colors are saved to "my colors" right away (Jacob 2026-12-06), so they are there for every other comment, section and template, and sync with the palette */
    if(!PAL[kind].includes(v)){PAL[kind].push(v);savePal();document.querySelectorAll(`.palrow[data-pal="${kind}"]`).forEach(r=>{if(r!==row)r.querySelector('.palplus').insertAdjacentHTML('beforebegin',palBtn(kind,r.dataset.mk,v,false))});toast('Color added to your colors')}}
  b.click()},true);
const HLHEX={yellow:'FFF176',green:'B9F6CA',cyan:'B3ECFF',magenta:'F8BBD0',lightGray:'DFE3E8'};
const plainRuns=txt=>String(txt||'').split('\n').map(l=>l?[{t:l}]:[]);
const runsText=R=>R.map(p=>p.map(r=>r.t).join('')).join('\n');
const runsHTML=R=>R.map(p=>`<div${LAL.of(p)?` style="${LAL.css(LAL.of(p))}"`:''}>${p.length?p.map(r=>`<span style="${styleCSS(r)}">${esc(r.t)}</span>`).join(''):'<br>'}</div>`).join('');
const rgbHex=c=>{const m=/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/.exec(c||'');if(!m||(m[4]!==undefined&&+m[4]===0))return null;return [m[1],m[2],m[3]].map(x=>(+x).toString(16).padStart(2,'0')).join('').toUpperCase()};
function rteParse(root){const P=[[]],AL=LAL.has(root.dataset.rteed||''),side=[];
  const styleAt=el=>{const cs=getComputedStyle(el),hex=rgbHex(cs.color);const c=CCOL.find(x=>x.hex===hex);const ccol=c?c.k:(hex&&hex!=='1B2530'?'#'+hex.toLowerCase():'');let hl='',u=false;
    for(let a=el;a&&a!==root.parentElement;a=a.parentElement){const s=getComputedStyle(a);if(!u&&/underline/.test(s.textDecorationLine))u=true;if(!hl&&a!==root){const h=rgbHex(s.backgroundColor);if(h)hl=Object.keys(HLHEX).find(k=>HLHEX[k]===h)||('#'+h.toLowerCase())}}
    const fam=(cs.fontFamily.split(',')[0]||'').replace(/["']/g,'').trim();const font=FONTS.includes(fam)&&fam!=='Calibri'?fam:'';
    return {color:ccol,hl,b:+cs.fontWeight>=600,u,font}};
  const walk=n=>{for(const c of n.childNodes){
    if(c.nodeType===3){const t=c.data.replace(/\u00a0/g,' ');if(t){P[P.length-1].push({t,...styleAt(c.parentElement)});if(AL&&!side[P.length-1]){const a=getComputedStyle(c.parentElement).textAlign;side[P.length-1]=/center/.test(a)?'c':/right/.test(a)?'r':'l'}}}
    else if(c.nodeName==='BR'){P.push([])}
    else if(c.nodeType===1){const blk=/^(DIV|P)$/.test(c.nodeName);if(blk&&P[P.length-1].length)P.push([]);walk(c);if(blk&&P[P.length-1].length)P.push([])}}};
  walk(root);while(P.length>1&&!P[P.length-1].length)P.pop();
  return P.map((p,pi)=>p.reduce((a,r)=>{const l=a[a.length-1];if(l&&l.color===r.color&&l.hl===r.hl&&!!l.b===!!r.b&&!!l.u===!!r.u&&(l.font||'')===(r.font||''))l.t+=r.t;else a.push({...r});return a},[]).map((r,ri)=>{const o={t:r.t};if(!ri&&/[cr]/.test(side[pi]||''))o.al=side[pi];if(r.color)o.color=r.color;if(r.hl)o.hl=r.hl;if(r.b)o.b=true;if(r.u)o.u=true;if(r.font)o.font=r.font;return o}))}
function rteHTML(key,R,barStyle=''){return `<div data-rtewrap="${key}" style="display:flex;flex-direction:column;gap:4px;${barStyle}"><div class="rtebar">
   <select data-rtefont="${key}" aria-label="Font for selected words" style="width:auto;padding:4px 6px;font-size:13px;min-height:30px"><option value="">Font…</option>${FONTS.map(f=>`<option value="${esc(f||'Calibri')}">${f||'Report default (Calibri)'}</option>`).join('')}</select>
   <button type="button" class="hlbtn" data-rte="bold" style="font-weight:800">B</button><button type="button" class="hlbtn" data-rte="underline" style="text-decoration:underline">U</button>
   </div><div class="muted" style="font-size:12px">Text color</div>${palRow('text','rtefore','',`<button type="button" class="sw" data-rte="fore" data-v="#1B2530" style="background:#1b2530" title="Default" aria-label="Default text color"></button>`)}
   <div class="muted" style="font-size:12px">Highlight</div>${palRow('hl','rtehili','',`<button type="button" class="hlbtn" data-rte="hili" data-v="transparent">None</button>`)}<div class="rtebar">
   <button type="button" class="hlbtn" data-rte="clear">Clear style</button></div></div>${LAL.has(key)?LAL.bar(key):''}
   <div class="paper rte" contenteditable="true" data-rteed="${key}" spellcheck="true">${runsHTML(R)}</div>`}
const ovFrom=t=>{const o=(t&&t.overview)||{};const intro=o.intro!=null?o.intro:REP.intro,walkthrough=o.walkthrough!=null?o.walkthrough:REP.walkthrough;
  return {intro,walkthrough,introR:o.intro!=null?o.introR||plainRuns(intro):LAL.rich(intro,REP.introR),walkR:o.walkthrough!=null?o.walkthroughR||plainRuns(walkthrough):LAL.rich(walkthrough,REP.walkthroughR),refs:(o.refs||[]).filter(r=>r.pid||(r.caption||'').trim())}};
/* Overviews for inspection types (Report settings > Overview page): REP.ovTypes [{id,name,svcs:[service ids],title,intro,walkthrough}].
   A report looks at its job's services tied to its template (More > Prices); if none are, at the services tied to no template. The first with an overview wins. Blank fields fall back to the template's text. */
async function ovTypeOf(insp,t){const L=REP.ovTypes||[];if(!L.length||!insp.jobId||insp.kind==='reinsp')return null;const j=await DB.get('jobs',insp.jobId);if(!j)return null;
  const tp=x=>((OFF.services.find(y=>y.id===x.id)||{}).tpl||''),sv=j.services||[],mine=t?sv.filter(x=>tp(x)===t.id):[];
  for(const x of mine.length?mine:sv.filter(x=>!tp(x))){const r=L.find(r=>(r.svcs||[]).includes(x.id));if(r)return r}return null}
async function overviewOf(insp){const t=insp._tpl||(await DB.all('templates')).find(x=>x.name===insp.templateName),o=ovFrom(t);
  const ty=await ovTypeOf(insp,t);if(ty){const has=v=>String(v||'').trim()!=='';
    return {...o,type:ty.name||'',title:has(ty.title)?ty.title.trim():'',titleAl:ty.titleAl,...(has(ty.intro)?{intro:ty.intro,introR:LAL.rich(ty.intro,ty.introR)}:{}),...(has(ty.walkthrough)?{walkthrough:ty.walkthrough,walkR:LAL.rich(ty.walkthrough,ty.walkthroughR)}:{})}}
  if(insp.kind==='reinsp'&&insp.templateName===((await DB.get('templates',RE_TPL))||{}).name){const dt=fmtDate(insp.reOf)||'an earlier date',sub=x=>String(x||'').replace(/\{date\}/g,dt);
    return {...o,intro:sub(o.intro),introR:o.introR.map(p=>p.map(r=>({...r,t:sub(r.t)})))}}
  if(insp.kind==='reinsp'){const t=`This re-inspection was limited to the items listed below from the inspection on ${fmtDate(insp.reOf)||'an earlier date'}. Each item shows the original finding, then what was found at this visit. Items not listed were not re-inspected. Repairs should be done by qualified contractors, and we recommend getting receipts and any warranties for the work.`;
    return {...o,intro:t,introR:plainRuns(t),refs:[],walkthrough:''}}
  return o}
async function designOf(insp){const t=insp._tpl||(await DB.all('templates')).find(x=>x.name===insp.templateName);const d=designFrom(t||{design:insp.design});if(insp.kind==='reinsp'){d._re=true;if(!t||t.id!==RE_TPL){d.ovOn=true;d.ovIntro=true;d.ovRate=false;d.ovTitle='Re-Inspection Report';d.summary=true;if(d.propAt==='own')d.propAt='ov'}}if(t){d._tn=(t.sections||[]).map(x=>x.name);d._sph=Object.fromEntries((t.sections||[]).filter(x=>x.phUse).map(x=>[x.name,x.phUse]))}if(insp.kind==='reinsp')d._tn=[...new Set(insp.sections.map(baseName))];
  d._phsz=insp.phsz||{};d._hw=await HFW.make(d,insp.info||{});return withSecOpts(d,t)}
const withSecOpts=(d,t)=>{d.hp={};d.hpw={};d.rp={};d.sh={};d.ih={};d.tb={};for(const x of (t&&t.sections)||[]){if(x.table)d.tb[x.name]=1;if(x.hphoto)d.hp[x.name]=x.hphoto;if(x.hpL)(d.hpl=d.hpl||{})[x.name]=x.hpL;if(x.hpR)(d.hpr=d.hpr||{})[x.name]=x.hpR;if(x.hpW)d.hpw[x.name]={f:x.hpW,h:x.hpH||'',y:x.hpY||''};if(x.refsPos)d.rp[x.name]=x.refsPos;if(x.hs)d.sh[x.name]=x.hs;if(x.ihs)d.ih[x.name]=x.ihs}return d};
/* Always-in-report items above (top) or below the section's comments: section setting, else the template's default */
/* Where a section's always-in-report comments print: top / bottom of the section, or above / below one item (refsPos 'before:Item' / 'after:Item', Jacob 2026-12-06). */
const refsWhere=(s,D)=>{const v=(D.rp&&D.rp[baseName(s)])||D.refsPos||'';const m=/^(before|after):(.*)$/.exec(v);
  if(m&&s.items.some(it=>it.name===m[2]||itemBase(it)===m[2]))return {w:m[1],item:m[2]};return {w:v==='top'?'top':'bottom'}};
const refsTop=(s,D)=>refsWhere(s,D).w==='top';
/* Each always-in-report comment/photo can have its own spot (r.pos: top, bottom, before:Item, after:Item); '' follows the section setting. */
const refPos=(r,s,D)=>{const v=r.pos||'',m=/^(before|after):(.*)$/.exec(v);if(m&&s.items.some(it=>it.name===m[2]||itemBase(it)===m[2]))return v;if(v==='top'||v==='bottom')return v;const W=refsWhere(s,D);return W.item?W.w+':'+W.item:W.w};
const refGroups=(s,D)=>{const G={};for(const x of (s.refs||[]).filter(x=>!x.off)){const k=refPos(x,s,D);(G[k]=G[k]||[]).push(x)}return G};
/* Section header photos: left, center (the original header photo) and right slots (Jacob 2026-12-07). Left/right come from the template. */
/* Open header spots (Jacob 2026-12-16): a spot the template leaves empty can take a photo from this inspection (s.hpL / s.hphoto / s.hpR):
   a new camera/gallery photo, or one of the section's own item photos, which then prints in the header instead of under its item. */
const HPK=[['l','hpL','Left','hpl'],['c','hphoto','Center','hp'],['r','hpR','Right','hpr']];
const hpOff=s=>!!s.hpOff||s.hphoto===false;
const tplHP=(s,D)=>{const off=hpOff(s),b=baseName(s),o={};for(const [k,,,dk] of HPK)o[k]=off?null:(D[dk]&&D[dk][b])||null;return o};
const ownHP=s=>({l:typeof s.hpL==='string'?s.hpL:null,c:typeof s.hphoto==='string'?s.hphoto:null,r:typeof s.hpR==='string'?s.hpR:null});
/* Full-width header of this section: {f: spot used, h, y}, or null for the usual left / center / right */
const wideOf=(s,D)=>(D.hpw&&D.hpw[baseName(s)])||null;
const HPWIDE='Full-width';
const headPids=(s,D)=>{const T=tplHP(s,D),O=ownHP(s),W=wideOf(s,D);
  if(W){const k=HPK.find(x=>x[1]===W.f)[0];return {l:null,c:null,r:null,w:k==='c'?O.c||T.c:T[k]||O[k]}}
  return {l:T.l||O.l,c:O.c||T.c,r:T.r||O.r}};
/* Item photos placed in a header spot: left out of the item photos so they print once */
const secAllPh=s=>[...(s.photos||[]),...s.items.flatMap(it=>it.photos||[])];
const hpItemSet=(s,D)=>{const H=headPids(s,D),all=new Set(secAllPh(s));return new Set([H.l,H.c,H.r,H.w].filter(p=>p&&all.has(p)))};
/* This inspection's own photos in a spot that doesn't print them (a full-width header, or the template now has its own picture there) print with the section photos, so none goes missing */
const hpLeft=(s,D)=>{const H=Object.values(headPids(s,D));return [...new Set(HPK.map(([,f])=>s[f]).filter(p=>typeof p==='string'&&!H.includes(p)&&!isItemPid(s,p)))]};
const hpStrip=(s,D)=>{const X=hpItemSet(s,D),L=hpLeft(s,D);if(L.length)s={...s,photos:[...(s.photos||[]),...L]};return X.size?{...s,photos:(s.photos||[]).filter(p=>!X.has(p)),items:s.items.map(it=>(it.photos||[]).some(p=>X.has(p))?{...it,photos:it.photos.filter(p=>!X.has(p))}:it)}:s};
const isItemPid=(s,pid)=>secAllPh(s).includes(pid);
/* Spots with no template photo and no photo of this inspection yet */
const hpOpen=(s,D)=>{const T=tplHP(s,D),O=ownHP(s),W=wideOf(s,D);if(W)return HPK.filter(([k,f])=>f===W.f&&!T[k]&&!O[k]).map(([k,f,,d])=>[k,f,HPWIDE,d]);return HPK.filter(([k])=>!T[k]&&!O[k])};
/* One-tap buttons on a photo for each open header spot (Jacob 2026-12-16: "Top Left" / "Top Right" above Move, no menu).
   Short labels TL / TC / TR in one row (Jacob 2026-12-26), each at its own side of the photo, so the photo stays visible */
const hpBtns=(pid,open)=>open.length?`<span class="hpbs">${open.map(([,f,l])=>`<button type="button" class="hpb${l===HPWIDE?' fw':' t'+l[0].toLowerCase()}" data-a="hpto" data-k="${f}" data-pid="${pid}" title="${l===HPWIDE?'Full width':'Top '+l.toLowerCase()}" aria-label="Put this photo in the top ${l.toLowerCase()} header spot">${l===HPWIDE?'Full width':'T'+l[0]}</button>`).join('')}</span>`:'';
/* Take a photo out of every header spot (it was deleted or moved to another item) */
const hpUnlink=pid=>{for(const s of S.insp.sections)for(const [,f] of HPK)if(s[f]===pid)delete s[f]};
const ALIGNS=[['left','Left'],['center','Center'],['right','Right']];
const effStyle=(p,D)=>({color:p.color||D.cmtColor,hl:hlKey(p.hl)||D.cmtHl,b:p.b||D.cmtB,u:p.u||D.cmtU,sz:szKey(p.sz)||szKey(D.cmtSz),base:2*TEXT[D.text].pt});
/* Section photos together (Jacob 2026-12-13, template setting D.secPh, off by default): item photos print in one grid after the
   section's text instead of under each item. With the Summary on, photos of items in the Summary stay under their own comments. */
const keepPh=(it,D)=>!D.secPh||!!(D.summary&&!D._re&&['D','M'].includes(kindOf(it))&&inSum(it));
const hasContent=it=>it.rating||(it.picked||[]).length||it.notes||(it.photos||[]).length||it._ph||anyMat(it);
function bandHTML(text,D,h,sec,al){h=h||D.secHead||H0;al=al==='c'||al==='r'?';'+LAL.css(al):'';if(sec&&isBlankH(h))return '';const a='#'+D.accent,bg=barOf(h,D);
  if(D.headStyle==='bar')return bg?`<div class="rband" style="background:#${bg}${al}"><span style="${hsCSS(h,isLight(bg)?'#1b2530':'#fff')}">${esc(text)}</span></div>`:`<div class="rband" style="background:none;padding-left:0${al}"><span style="${hsCSS(h,a)}">${esc(text)}</span></div>`;
  const line=bg?'#'+bg:a;return `<div class="rband text" style="border-color:${line}${al}"><span style="${hsCSS(h,a)}">${esc(text)}</span></div>`}
/* D.runin (Jacob 2026-12-08, 2026-12-27): "Comment beside the heading" starts on the heading line, right after the item name, and wraps under it,
   in this order: picked types (Concrete), then the first comment. Several rows follow each other there until the first comment; the rest prints under.
   A template that prints comments before the types keeps the comment first. Used by the screen/PDF (itemHTML) and Word.
   on = something sits beside the heading, bits = [{label,val,sep,cm}] there, blocks (blkRow results) and rest = what prints under it. */
function besideHead(it,D){const M=matBlocks(it,pkJoin(it)),blocks=M.blocks.map(b=>blkRow(b)),rest=[...M.rest],bits=[],o={on:false,bits,blocks,rest};
  if(!D.runin||D._re)return o;
  const plain=p=>p&&!(p.subs||[]).length,ord=D.order||[],cmtFirst=ord.indexOf('cmt')<ord.indexOf('mat')&&rest.length;let open=true;
  if(!cmtFirst)while(open&&blocks.length){const R=blocks[0],own=R.first||R.rest.length;
    if(R.label||R.val||R.first){bits.push({label:R.label,val:R.val,sep:R.sep,cm:R.first});if(R.rest.length)blocks[0]={label:'',val:'',sep:'',first:null,rest:R.rest};else blocks.shift()}
    else if(plain(R.rest[0])){bits.push({label:'',val:'',sep:'',cm:R.rest[0]});blocks[0]={...R,rest:R.rest.slice(1)}}
    if(own)open=false}
  if(open&&plain(rest[0]))bits.push({label:'',val:'',sep:'',cm:rest.shift()});
  bits.forEach((x,i)=>{if(i<bits.length-1&&!x.cm&&x.val)x.sep=/[.!?]$/.test(x.val)?' ':'. '});
  o.on=bits.length>0;return o}
function itemHTML(it,D,urls){const r=RMAP[it.rating],per=PHOTO[D.photo].per,BH=besideHead(it,D),ri=BH.on,pc=p=>pfA('pfcm',it.id+':'+p.id);
  const grid=(u,n)=>u.length?gridHTML(u,D,n):'';
  const B={head:`<div class="rhead"${pfA('pfit',it.id)}${ri?' style="border-bottom:0;padding-bottom:0;font-size:inherit"':''}><span style="${hsCSS(D.itemHead||H0,'')}">${esc(it.name+locTxt(it))}</span>${r?` <span class="rbadge" style="background:${RCOL[r.k]}">${r.label.toUpperCase()}</span>`:''}${BH.bits.map(x=>(x.label||x.val?` <span class="ctext">${x.label?`<b>${esc(x.label)}:</b> `:''}${esc(x.val)}${x.sep}</span>`:' ')+(x.cm?`<span class="ctext"${pc(x.cm)} style="font-weight:normal;${styleCSS(effStyle(x.cm,D))}">${esc(x.cm.text)}</span>`:'')).join('')}</div>${D._re&&(it.prev||[]).length?`<div class="rmat" style="margin:2px 0 6px"><b>Original finding${it.prevDate?' ('+esc(fmtDate(it.prevDate))+')':''}:</b> ${it.prev.map(p=>esc(p.text)).join(' ')}</div><div class="rmat"><b>Re-inspection:</b></div>`:''}`,
    mat:BH.blocks.map(R=>{return (R.label||R.val||R.first?`<div class="ctext" style="margin-top:var(--sp-m,6px)">${R.label?`<b>${esc(R.label)}:</b> `:''}${esc(R.val)}${R.sep}${R.first?`<span${pc(R.first)} style="${styleCSS(effStyle(R.first,D))}">${esc(R.first.text)}</span>`:''}</div>`:'')+R.rest.map(p=>`<div class="ctext"${pc(p)} style="${styleCSS(effStyle(p,D))}">${esc(p.text)}</div>${subsHTML(p,D)}`).join('')}).join(''),
    cmt:BH.rest.map(p=>`<div class="ctext"${pc(p)} style="${styleCSS(effStyle(p,D))}">${esc(p.text)}</div>${subsHTML(p,D)}`).join(''),
    notes:it.notes?`<div${pfA('pfit',it.id)} style="white-space:pre-wrap">${esc(it.notes)}</div>`:'',photos:grid(urls,per)};
  if(D.beside&&urls.length){const top=D.order.filter(k=>k==='head'||k==='mat').map(k=>B[k]).join('');const left=D.order.filter(k=>k==='cmt'||k==='notes').map(k=>B[k]).join('');
    return `<div class="ritem"${ri?' style="border-bottom:1px solid #d5dbe2;padding-bottom:var(--sp-l,4px)"':''}>${top}<div class="rbeside"><div>${left}</div><div>${gridHTML(urls,{...D,phPage:false},1)}</div></div></div>`}
  return `<div class="ritem"${ri?' style="border-bottom:1px solid #d5dbe2;padding-bottom:var(--sp-l,4px)"':''}>${D.order.map(k=>B[k]).join('')}</div>`}
const isTbl=(s,D)=>!!(D.tb&&(D.tb[s.name]||D.tb[baseName(s)]));
async function sectionHTML(s0,D){s0=prnSec(s0);const {s,rest}=PHL.split(hpStrip(s0,D),D),more=await PHL.restHTML(rest,D);PHL.reg(s,rest,D);
  const HP=headPids(s,D),U=async k=>HP[k]?await photoURL(HP[k]):'';const HU={l:await U('l'),c:await U('c'),r:await U('r'),w:await U('w'),wo:wideOf(s,D)},HM=await HPM.plan(s,D),head=HM?HPM.html(HM,HU,D):headRowHTML(HU,D);
  if(isTbl(s,D)){let rows='',ph='';for(const it of s.items){if(!D.unrated&&!hasContent(it))continue;const r=RMAP[it.rating];
      rows+=`<tr><th>${esc(it.name+locTxt(it))}</th><td>${r&&!(it.picked||[]).length?esc(r.label):''}${(()=>{const M=matBlocks(it,pkJoin(it)),one=matLines(it).length===1&&matLines(it)[0].n==='',pc=p=>`<div><span style="${styleCSS(effStyle(p,D))}">${esc(p.text)}</span></div>${subsHTML(p,D)}`;return M.blocks.map(b=>{const R=blkRow(b,one);return (R.label||R.val||R.first?`<div>${R.label?`<b>${esc(R.label)}:</b> `:''}${esc(R.val)}${R.sep}${R.first?`<span style="${styleCSS(effStyle(R.first,D))}">${esc(R.first.text)}</span>`:''}</div>`:'')+R.rest.map(pc).join('')}).join('')+M.rest.map(pc).join('')})()}${it.notes?`<div style="white-space:pre-wrap;${styleCSS(effStyle({},D))}">${esc(it.notes)}</div>`:''}</td></tr>`;
      for(const p of it.photos||[])ph+=`<figure style="margin:0"><img src="${await photoURL(p)}" alt=""><figcaption class="muted">${esc(it.name)}</figcaption></figure>`}
    for(const p of s.photos||[])ph+=`<figure style="margin:0"><img src="${await photoURL(p)}" alt=""></figure>`;
    if(D.phPage!==false&&ph){const U=[];for(const p of [...s.items.flatMap(it=>it.photos||[]),...(s.photos||[])])U.push(await photoURL(p));return bandHTML(s.name,D,secHS(s,D),1)+head+`<table class="ptbl">${rows}</table>`+gridHTML(U,D,PHOTO[D.photo].per,'rgrid rcap')+more}
    return bandHTML(s.name,D,secHS(s,D),1)+head+`<table class="ptbl">${rows}</table>`+(ph?`<div class="rgrid" style="grid-template-columns:repeat(${PHOTO[D.photo].per},minmax(0,1fr))">${ph}</div>`:'')+more}
  const G=refGroups(s,D);const mk=async on=>{if(!on||!on.length)return '';const alp=on.filter(x=>x.pid&&x.align);on=on.filter(x=>!(x.pid&&x.align));return `<div class="ritem">${on.filter(x=>!x.pid&&x.caption).map(x=>`<div style="margin:4px 0;text-align:${x.align||'left'}">${runsHTML(x.capR||plainRuns(x.caption))}</div>`).join('')}
    ${on.some(x=>x.pid)?`<div class="rgrid" style="grid-template-columns:repeat(${PHOTO[D.photo].per},minmax(0,1fr))">${(await Promise.all(on.filter(x=>x.pid).map(async x=>`<figure style="margin:0"><img src="${await photoURL(x.pid)}" alt=""><figcaption class="muted">${esc(x.caption||'')}</figcaption></figure>`))).join('')}</div>`:''}${(await Promise.all(alp.map(async x=>`<div style="text-align:${x.align};margin:6px 0"><figure style="display:inline-block;margin:0;max-width:${Math.round(100/PHOTO[D.photo].per)}%;text-align:center"><img src="${await photoURL(x.pid)}" alt="" style="max-width:100%"><figcaption class="muted">${esc(x.caption||'')}</figcaption></figure></div>`))).join('')}</div>`}
  const take=async k=>{const l=G[k];delete G[k];return mk(l)};
  const DI={...D,itemHead:itemHS(s,D)};
  const secG=[];let items='';for(const it of s.items){items+=await take('before:'+it.name)+await take('before:'+itemBase(it));const shown=D.unrated||hasContent(it);let ih='';const kp=keepPh(it,D);if(!kp)for(const p of it.photos||[])secG.push(await photoURL(p));if(shown){const urls=[];if(kp)for(const p of it.photos||[])urls.push(await photoURL(p));ih=itemHTML(it,DI,urls)}
    /* Always-in-report comments right after an item sit tight under it; the item's divider moves below them (Jacob 2026-12-09, option A) */
    let aft=await take('after:'+it.name)+await take('after:'+itemBase(it));
    if(aft&&ih){const LN='border-bottom:1px solid #d5dbe2;padding-bottom:var(--sp-l,4px)',had=ih.startsWith(`<div class="ritem" style="${LN}">`);
      if(had)ih=ih.replace(`<div class="ritem" style="${LN}">`,'<div class="ritem" style="margin-bottom:0">');else ih=ih.replace('<div class="ritem">','<div class="ritem" style="margin-bottom:0">');
      aft=aft.replace('<div class="ritem">',`<div class="ritem" style="margin-top:2px;${had?LN:''}">`).replace('<div style="margin:4px 0;','<div style="margin:0 0 4px;')}
    items+=ih+aft}
  const rtop=(await take('top')).replace('<div class="ritem">','<div class="ritem" style="margin-top:0">').replace('<div style="margin:4px 0;','<div style="margin:0 0 4px;'),rbot=await take('bottom');
  for(const p of s.photos||[])secG.push(await photoURL(p));
  const sg=secG.length?gridHTML(secG,D,PHOTO[D.photo].per,'rgrid rsecph',';margin-top:10px'):'';
  return bandHTML(s.name,D,secHS(s,D),1)+head+rtop+items+rbot+sg+more}
/* Sample photo for the layout preview */
const SAMPLE_PH='data:image/svg+xml;utf8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#9cc3e6"/><rect y="200" width="400" height="100" fill="#5e9e48"/><polygon points="80,140 200,60 320,140" fill="#6b4f3a"/><rect x="100" y="140" width="200" height="110" fill="#e8dcc4"/><rect x="185" y="190" width="30" height="60" fill="#7a3b2e"/></svg>');
async function vDesign(){const t=S.tpl,D=designFrom(t);
  const HV={address:'123 Main St, Anytown',client:'Pat Client',date:today(),inspector:REP.inspectorName||''};S.hfW=await HFW.make(D,HV);
  const seg=(k,opts)=>`<div class="seg">${opts.map(([v,l])=>`<button type="button" class="${String(D[k])===String(v)?'on':''}" data-a="dz" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div>`;
  const sample={name:'Roof covering',rating:'',mat:['Architectural shingle'],picked:[{text:'Lifted, creased or missing shingles noted. Recommend repair by a licensed roofer.',color:'red',hl:''},{text:'Recommend further evaluation by a qualified roofing contractor.',color:'red',hl:'yellow',b:true}],notes:'South slope, above the garage.',photos:[]};
  const sample2={name:'Gutters & downspouts',rating:'',mat:['Aluminum'],picked:[{text:'Functional at the time of inspection.',color:'green',hl:''}],notes:'',photos:[]};
  const refs=`<div class="ritem"><p style="margin:4px 0">Having exterior lights on at night helps to prevent trip hazards, improves security, and helps to brighten up the home.</p></div>`;
  const items=D.secPh?itemHTML(sample,D,[])+itemHTML(sample2,D,[])+`<div class="rgrid" style="grid-template-columns:repeat(${PHOTO[D.photo].per},minmax(0,1fr));margin-top:10px">${[1,2,3,4].map(()=>`<img src="${SAMPLE_PH}" alt="">`).join('')}</div>`:itemHTML(sample,D,[SAMPLE_PH,SAMPLE_PH,SAMPLE_PH])+itemHTML(sample2,D,[SAMPLE_PH]);
  return topbar('Report design & layout',t.name)+`<main style="max-width:1200px"><div class="dzgrid"><div class="dzctl">
  <div class="muted">Applies to every report made from this template, including inspections already started. Changes show in the preview right away.</div>
  <div class="card"><div class="row" style="gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px"><span class="muted grow">Example report with sample data, to check the design (not added to your inspections)</span><button class="btn small" data-a="exword">Example Word</button><button class="btn small" data-a="expdf">Example PDF</button></div></div>
  <div class="card"><b>Pages in this report</b><div class="muted">Turn whole pages or parts on or off for reports made from this template (for example, a septic report without the home inspection overview).</div>
   <div class="muted">Cover page</div>${seg('coverOn',[['true','Include cover'],['false','Leave it out']])}
   <div class="muted">Overview page</div>${seg('ovOn',[['true','Include overview'],['false','Leave it out']])}
   ${D.ovOn?`<label class="f">Overview page title<input type="text" data-dzt="ovTitle" value="${esc(D.ovTitle||'')}" placeholder="Inspection Overview"></label>${LAL.titleBar('t',D.ovTitleAl||'l')}
   <div class="muted">Opening text (edit the words in Edit templates, Inspection overview page)</div>${seg('ovIntro',[['true','Show it'],['false','Leave it out']])}
   <div class="muted">"How items are rated" table</div>${seg('ovRate',[['true','Show it'],['false','Leave it out']])}`:''}
   <div id="dz-prop"><div class="muted">Property information (address, age, weather, times)</div>${seg('propAt',[['own','Its own page'],...(D.ovOn?[['ov','On the overview page']]:[]),[D.ovOn||D.propAt!=='ov'?'off':'ov','Leave it out']])}</div>
   <div class="muted">Summary page (defects and maintenance list)</div>${seg('summary',[['true','Include summary'],['false','Leave it out']])}
  </div>
  <details class="card" data-det="dzflow"${OPEN.has('dzflow')?' open':''}><summary><b>Order of the report</b></summary><div class="muted">Move any page or section up, down, or between others with &#8593; &#8595; and &#8645;. Moving a section here also moves it in the template.</div>
   <div class="tplitem"><span class="grow" style="padding:8px 10px;border:1px solid var(--line);border-radius:9px;background:var(--surface-2)">Cover page ${D.coverOn?'(always first)':'(turned off)'}</span></div>
   ${flowOf(D,(t.sections||[]).map(x=>x.name)).map((k,ix)=>{const off=(k==='overview'&&!D.ovOn)||(k==='summary'&&!D.summary);return `<div class="tplitem"><span class="grow" style="padding:8px 10px;border:1px solid var(--line);border-radius:9px;background:${k.startsWith('sec:')?'var(--surface)':'var(--surface-2)'};${k.startsWith('sec:')?'':'font-weight:700;'}${off?'opacity:.55;':''}">${ix+1}. ${esc(FLOWB[k]||k.slice(4))}${off?' (turned off)':''}</span><button class="mini" data-a="flup" data-ix="${ix}" aria-label="Move up">&#8593;</button></div>${k.startsWith('sec:')?(()=>{const n=k.slice(4),np=secNP({name:n},D);return `<div class="seg" style="display:flex;flex-direction:row;margin:-2px 0 8px 18px"><button type="button" class="${np?'on':''}" data-a="secnp" data-n="${esc(n)}" data-v="1" style="flex:1">New page</button><button type="button" class="${np?'':'on'}" data-a="secnp" data-n="${esc(n)}" data-v="0" style="flex:1">Runs on</button></div>`})():''}`}).join('')}
   <div class="muted">"Sections" under Layout sets the default for every section; the choice here overrides it for one section. The receipt's place is set under Layout. Sections added during an inspection (like Kitchen 2) print next to the first one.</div></details>
  <div class="card"><b>Cover page (page 1)</b><div class="muted">Only these parts print on the cover. Tick to show, ↑ to move up, and set each one's alignment, size and space above it.</div>
   ${cvOf(D).map((x,ix)=>{/* the logo's picture and buttons sit in one row with its position, size and space (Jacob 2026-12-28) */
     const logoBtns=`${REP.logo?`<img src="${S.logoURL||''}" alt="Logo" style="max-height:44px;max-width:110px;background:#fff;border-radius:4px;padding:2px">`:''}<label class="btn small" for="logo_in">${REP.logo?'Change':'+ Add logo'}</label>${REP.logo?'<button type="button" class="btn small" data-a="logodel">Remove</button>':''}`;
     const sel=(f,opts)=>`<select data-cv="${ix}:${f}" aria-label="${CVK[x.k]} ${f}" style="width:auto;padding:5px 6px;font-size:13px">${opts.map(([v,l])=>`<option value="${v}" ${String(x[f])===String(v)?'selected':''}>${l}</option>`).join('')}</select>`;
     return `<div class="cvrow"><div class="row" style="gap:8px;align-items:center"><label class="row grow" style="gap:8px;align-items:center;font-weight:600"><input type="checkbox" data-cvon="${ix}" ${x.on?'checked':''}> ${ix+1}. ${CVK[x.k]}</label><button class="mini" data-a="cvup" data-ix="${ix}" aria-label="Move ${CVK[x.k]} up" ${ix?'':'disabled'}>&#8593;</button></div>
       ${x.on&&ix>0?`<label class="row" style="gap:8px;align-items:center;font-size:14px"><input type="checkbox" data-cvjoin="${ix}" ${x.join?'checked':''}> Same line as the part above</label>`:''}
       ${x.k==='logo'||x.on?`<div class="row${x.k==='logo'?' cvlogo':''}" style="gap:6px;flex-wrap:wrap">${x.k==='logo'?`<div class="row" style="gap:6px;flex-wrap:nowrap">${logoBtns}</div>`:''}${x.on?`${x.k==='logo'?'<div class="row cvlset">':''}${sel('align',[['left','Left'],['center','Center'],['right','Right']])}${sel('size',Object.entries(CVSZ).map(([k,v])=>[k,(x.k==='photo'?'Photo ':x.k==='title'&&D.cvTitleImg?'Picture ':'Text ')+v.l.toLowerCase()].map((y,n)=>n&&x.k==='logo'?v.l:y)))}${x.join&&ix>0?'':sel('gap',Object.entries(CVGAP).map(([k,v])=>[k,(x.k==='logo'?'Space: ':'Space above: ')+v.l.toLowerCase()]))}${x.k==='logo'?'</div>':''}`:''}</div>${x.k==='logo'?'<div class="muted" style="font-size:13px">Same logo for every template. Position, size and space above are for this template.</div>':''}${x.k==='title'&&x.on?(D.cvTitleImg?`<div class="row" style="gap:8px;align-items:center"><img src="${S.cvTitleURL||''}" alt="Title picture" style="max-height:56px;max-width:60%;background:#fff;border:1px solid var(--line);border-radius:6px;padding:2px"><span class="grow muted" style="font-size:13px">This picture is the title. Size sets its height.</span></div>
       <div class="row" style="gap:8px"><label class="btn small" for="cvtimg">Change picture</label><button type="button" class="btn small" data-a="cvtimgdel">Use typed text instead</button></div>`
      :`<input type="text" data-dzt="cvTitle" value="${esc(D.cvTitle||'')}" placeholder="RADON Inspection" aria-label="Report title text"><label class="btn small" for="cvtimg" style="align-self:flex-start">Use a picture instead…</label>`)+'<input type="file" id="cvtimg" data-cvtimg accept="image/*" hidden>':''}`:''}</div>`}).join('')}
   <input type="file" id="logo_in" data-logo accept="image/*" hidden></div>
  <div class="card"><b>Header &amp; footer</b><div class="muted">Prints at the top and bottom of every page in Word and PDF. Full-width text or a picture (like a banner with your logo) goes across the whole page, above the header's three spots and below the footer's. Leave a box empty to skip it. Fill-ins: ${HFKEYS.map(k=>'{'+k+'}').join(' ')}. Company and phone come from Settings.</div>
   ${(()=>{const H=hfOf(D),ta=(p,k,l)=>`<label class="grow" style="min-width:0"><span class="muted">${l}</span><textarea class="fld" rows="2" data-hf="${p}:${k}" style="font-size:13px;width:100%">${esc(H[p][k])}</textarea></label>`;
     const row=(p,n)=>`<div style="margin-top:6px;font-weight:600">${n}</div><div class="row" style="gap:6px;align-items:flex-start">${ta(p,'l','Left')}${ta(p,'c','Center')}${ta(p,'r','Right')}</div>`;
     const V={address:'123 Main St, Anytown',client:'Pat Client',date:fmtDate(today()),company:REP.company||'Your Company',phone:REP.phone||'(555) 555-0100',email:REP.email||'',website:REP.website||'',inspector:REP.inspectorName||'',license:REP.license||''};
     const sp=(o,top)=>`<div style="display:flex;gap:8px;font-size:${(+H.sz||8)+1}px;color:#5f6b77;${top?'border-bottom:1px solid #d5dbe2;padding-bottom:3px':''}">${['l','c','r'].map(k=>`<div style="flex:1;white-space:pre-wrap;text-align:${{l:'left',c:'center',r:'right'}[k]}">${esc(hfFill(o[k],V).replace(/\{page\}/g,'2').replace(/\{pages\}/g,'14'))}</div>`).join('')}</div>`;
     /* The same order as on the page: header = picture, text, spots; footer = spots, text, picture. The line goes under the lowest header part. */
     const pv=(o,top)=>{const g=S.hfW&&S.hfW[top?'head':'foot'],ln=top&&H.line,L='border-bottom:1px solid #d5dbe2;padding-bottom:3px;',has=['l','c','r'].some(k=>(o[k]||'').trim()),a=[];if(!g)return sp(o,ln);if(has)a.push(sp(o,ln));
       if(g.th)a.push(`<div style="white-space:pre-wrap;overflow-wrap:anywhere;color:#5f6b77;font-size:${g.pt+1}px;text-align:${HFW.AL[g.a]};${ln&&!a.length?L:''}">${esc(g.t.replace(/\{page\}/g,'2').replace(/\{pages\}/g,'14'))}</div>`);
       if(g.pic)a.push(`<div style="${ln&&!a.length?L:''}"><img src="${g.pic.jpg}" alt="Full-width picture" style="display:block;width:100%;height:auto"></div>`);return `<div style="display:flex;flex-direction:column;gap:4px">${(top?a.reverse():a).join('')}</div>`};
     return row('head','Header')+HFW.fields('head',H)+row('foot','Footer')+HFW.fields('foot',H)+`<div class="row" style="gap:12px;flex-wrap:wrap;margin-top:8px;align-items:center"><label class="row" style="gap:6px;align-items:center"><input type="checkbox" data-hfo="line" ${H.line?'checked':''}> Line under header</label><label class="row" style="gap:6px;align-items:center"><input type="checkbox" data-hfo="cover" ${H.cover?'checked':''}> Also on cover page</label><select data-hfo="sz" aria-label="Header and footer text size" style="width:auto;padding:5px 6px;font-size:13px">${[['7','Text 7 pt'],['8','Text 8 pt'],['9','Text 9 pt'],['10','Text 10 pt']].map(([v,l])=>`<option value="${v}" ${String(H.sz)===v?'selected':''}>${l}</option>`).join('')}</select><button class="btn small" data-a="hfreset">Reset to default</button></div>
     <div class="muted" style="margin-top:8px">Preview (page 2)</div><div style="background:#fff;border:1px solid var(--line);border-radius:6px;padding:8px 10px">${pv(H.head,true)}<div style="height:34px"></div>${pv(H.foot,false)}</div>`})()}</div>
  <div class="card"><b>Text size</b><div class="muted">Size of all text in the report: headings, comments, notes and the cover grow or shrink together</div>
   ${seg('text',Object.entries(TEXT).map(([k,v])=>[k,`${v.l}<small>${v.sub}</small>`]))}
   <div class="muted">Each comment can also have its own size: tap Aa on a comment.</div></div>
  <div class="card" id="dz-spacing"><b>Row spacing</b><div class="muted">How much space the report leaves, in the PDF and in Word. Tight fits more on a page.</div>
   <div class="muted">Between items (Roof covering, then Gutters)</div>${seg('spI',Object.entries(SPI).map(([k,v])=>[k,v.l]))}
   <div class="muted">Between the rows inside an item (material, comments, notes)</div>${seg('spR',Object.entries(SPR).map(([k,v])=>[k,v.l]))}</div>
  <div class="card"><b>Colors</b>
   <div class="muted">Section heading color</div>${palRow('bg','dzacc',D.accent)}
   <div class="muted">Heading style</div>${seg('headStyle',[['bar','Color bar'],['text','Colored text']])}
   <div class="muted">The default comment style is in Edit template, under Comment styles &amp; labels.</div></div>
  ${PHL.card(D,seg)}
  <div class="card"><b>Photos</b><div class="muted">Photo size${D.phPage?' where a pack is not used (sections that run together or are longer than a page, always-in-report photos)':' in the report'}</div>${seg('photo',Object.entries(PHOTO).map(([k,v])=>[k,`${v.label}<small>${v.sub}</small>`]))}
   ${seg('beside',[['false','Photos below text'],['true','Photos beside text']])}
   <div class="muted" style="margin-top:6px">Where item photos print</div>${seg('secPh',[['false','Under each item'],['true','Together at the end of the section']])}
   ${D.secPh?`<div class="muted">All of a section's photos print in one grid after its text${D.summary?'. Items in the Summary keep their photos under their own comments':''}.</div>`:''}</div>
  <div class="card"><b>Comments and the item heading</b><div class="muted">Beside saves space: the picked type (like Concrete) and then the first comment start on the heading line and wrap under it.</div>${seg('runin',[['false','Comment under the heading'],['true','Comment beside the heading']])}</div>
  <div class="card"><b>Layout of each item</b><div class="muted">Order things print in. Use ↑ to move a part up.</div>
   ${D.order.map((k,ix)=>`<div class="tplitem"><span class="grow" style="padding:8px 10px;border:1px solid var(--line);border-radius:9px;background:var(--surface-2)">${ix+1}. ${BLOCKS[k]}</span><button class="mini" data-a="dzup" data-ix="${ix}" aria-label="Move ${BLOCKS[k]} up" ${ix?'':'disabled'}>&#8593;</button></div>`).join('')}
   <div class="muted">Always-in-report comments &amp; photos (default; each section can change it in Edit templates)</div>${seg('refsPos',[['top','Above the comments'],['bottom','Below the comments']])}
   <div class="muted">Sections</div>${seg('newPage',[['true','Each on a new page'],['false','Run together']])}
   <div class="muted">Section header photo height${D.hpIn?'':` (now ${HPH[D.hph||'M'].l.toLowerCase()}, about ${(HPH[D.hph||'M'].h/96).toFixed(1)}")`}. This is the height of your template's own header pictures. A photo added during an inspection prints as tall as the picture already in that header; with no picture there it uses this height${D.hpIn?'':', or 1.75" until you pick one'}. A full-width header photo has its own height, in Edit template.</div>${seg('hpIn',HPIN.map(v=>[v,v+'"']))}
   <div class="muted">Space under the header photos</div>${seg('hpGap',Object.entries(HPGAP).map(([k,v])=>[k,v.l]))}
   <div class="muted">Final walk-through note on page 2</div>${seg('walk',[['true','Show it'],['false','Leave it out']])}
   <div class="muted">Items with nothing recorded</div>${seg('unrated',[['true','Show them'],['false','Leave them out']])}
   <div class="muted">Receipt (from the scheduled job)</div><select data-dzsel="rcptPos" aria-label="Where the receipt goes in the report">${RCPOS(t).map(([v,l])=>`<option value="${esc(v)}" ${D.rcptPos===v?'selected':''}>${esc(l)}</option>`).join('')}</select>
   <div class="muted">Prints the job's receipt on its own page at that spot. On each job, under Payment, you choose which receipts go in. <button class="linkbtn" data-a="o-rcset">Receipt design</button></div></div>
  <button class="btn" data-a="dzreset">Reset to default</button></div>
  <div class="dzprev" id="dzprev"><h2>Preview</h2><div class="paper" id="dzcover" style="font-size:${(11*TEXT[D.text].pt/11).toFixed(1)}px;margin-bottom:10px"></div><div class="paper" style="${spCSS(D)}font-size:${(13*TEXT[D.text].pt/11).toFixed(1)}px">${bandHTML('Roof',D)}${headRowHTML({l:SAMPLE_PH,c:SAMPLE_PH,r:SAMPLE_PH},D)}${D.refsPos==='top'?refs+items:items+refs}</div></div></div></main>
  <nav class="stickybar"><button class="btn dzjump" data-a="dzjump">See preview &#8595;</button><button class="btn primary" data-a="dzsave">Save design</button></nav>`}
async function vReport(){
  const i=S.insp,st=stats(i),inf=i.info;/* items left out of the report (11f) are skipped, positions stay those of the real list */
  const kv=infoKV(inf);
  const imgs=async ids=>{if(!ids||!ids.length)return '';const a=[];for(const p of ids)a.push(`<img alt="" src="${await photoURL(p)}">`);return `<div class="rp">${a.join('')}</div>`};
  const flagged=[];for(const s of i.sections)for(const it of s.items){if(it.off)continue;const k=kindOf(it);if(k==='D'||k==='M')flagged.push([s,it])}
  flagged.sort((a,b)=>(kindOf(a[1])==='D'?0:1)-(kindOf(b[1])==='D'?0:1));
  const addr=(s,it)=>i.sections.indexOf(s)+':'+s.items.indexOf(it);let nOn=0,nAll=0;
  const sumRow=(key,on,inner)=>{nAll++;if(on)nOn++;return `<label class="sumpick${on?'':' off'}"><input type="checkbox" data-sumon="${key}" ${on?'checked':''} aria-label="Put this in the summary">${inner}</label>`};
  let sum='';for(const [s,it] of flagged){const a=addr(s,it),out=!inSum(it);
    const rows=(it.picked||[]).map((p,pi)=>isSub(it,p)?'':isStdPick(it,p)?`<div class="sumpick off std"><span class="stdmark" title="Standard comment">&#9733;</span><div class="ctext" style="${styleCSS(p)}">${esc(p.text)}</div></div>`:sumRow(a+':'+pi,sumOn(it,p),`<div><div class="ctext" style="${styleCSS(p)}">${esc(p.text)}</div>${subsHTML({subs:subsOf(it,p)})}</div>`)).join('')+((it.notes||'').trim()?sumRow(a+':n',!it.nosumN,`<div style="white-space:pre-wrap">${esc(it.notes)}</div>`):'');
    sum+=`<tr class="${out?'sumout':''}"><td><span class="pill ${RMAP[kindOf(it)].cls}">${RMAP[kindOf(it)].label}</span></td><td><b>${esc(s.name)}: ${esc(it.name+locTxt(it))}</b>${out?' <span class="muted">(not in the summary)</span>':''}${rows}</td></tr>`}
  const D=await designOf(i),OV=await overviewOf(i);let body='';for(const s of i.sections)body+=await sectionHTML(s,D);
  let ovr='';for(const r of OV.refs)ovr+=r.pid?`<figure style="margin:8px 0"><img alt="" src="${await photoURL(r.pid)}" style="max-width:100%;border-radius:6px">${r.caption?`<figcaption class="muted">${esc(r.caption)}</figcaption>`:''}</figure>`:`<div style="margin:6px 0">${runsHTML(r.capR||plainRuns(r.caption))}</div>`;
  return topbar('Report',inf.address||'',`back`,`<button class="iconbtn" data-a="proof" aria-label="Proofread and edit the report" style="font-size:14px;font-weight:700;width:auto;padding:0 10px">&#9998; Edit</button><button class="iconbtn" data-a="word" aria-label="Make Word report" style="font-size:14px;font-weight:700;width:auto;padding:0 10px">Word</button>`+(EMBEDDED?'':`<button class="iconbtn" data-a="print" aria-label="Print or save PDF" title="Print / Save as PDF" style="font-size:14px;font-weight:700;width:auto;padding:0 10px">PDF</button>`))+
  `<main><div class="report">
  ${D.coverOn?`<div class="paper" style="margin-bottom:12px">${await coverHTML(i.info,i.cover,D)}</div>`:'<div class="muted">No cover page (turned off in this template\'s Report design).</div>'}
  ${D.ovOn?`<h4 style="${LAL.css(OV.titleAl||D.ovTitleAl)}">${esc(OV.title||D.ovTitle||'Inspection overview')}</h4>${OV.type?`<div class="muted" style="font-size:12px">Overview for: ${esc(OV.type)} (Report settings)</div>`:''}${D.ovIntro?`<div class="paper" style="font-size:13px;padding:8px;border:0;box-shadow:none">${runsHTML(OV.introR)}</div>`:''}${ovr}`:'<div class="muted">No overview page (turned off in this template\'s Report design).</div>'}
  ${D.ovOn&&D.walk&&OV.walkthrough.trim()?`<div class="banner paper" style="margin-top:8px;background:#FFF4D6"><b>Final walk-through:</b> ${runsHTML(OV.walkR)}</div>`:''}
  <h4>Property &amp; client</h4><div class="kv">${kv.map(([k,v])=>`<div><span class="muted">${k}:</span> ${esc(v)}</div>`).join('')}</div>
  ${D.summary?`<h4>Summary</h4><div class="row" style="margin-bottom:8px">${RSHOW(st).map(r=>`<span class="pill ${r.cls}">${r.label}: ${st.c[r.k]}</span>`).join('')}</div>
  ${flagged.length?`<div class="banner" style="margin:0 0 8px">Uncheck a comment to leave it out of the summary. It still prints in its own section of the report. <b>${nOn} of ${nAll}</b> in the summary. &#9733; Standard comments never go in the summary. <button class="linkbtn" data-a="repset">Which labels start checked</button></div><div class="tblwrap"><table>${sum}</table></div>`:'<div class="muted">No defects or maintenance items recorded.</div>'}`:'<div class="muted" style="margin-top:12px">Summary is turned off in this template\'s Report design &amp; layout.</div>'}
  ${i.notes?`<h4>General notes</h4><div style="white-space:pre-wrap">${esc(i.notes)}</div>`:''}
  </div><div class="paper" style="${spCSS(D)}font-size:${(13*TEXT[D.text].pt/11).toFixed(1)}px">${body}</div>
  ${await (async()=>{const RC=await reportRcpts(i,D);if(!RC)return '';let x=`<h4>Receipt in the report (${esc((RCPOS({sections:i.sections}).find(o=>o[0]===RC.pos)||['','At the end'])[1].toLowerCase())})</h4>`;for(const id of RC.ids)x+=await receiptHTML(RC.j,id);return x})()}</main>`;
}

async function vTemplates(){
  const tpls=(await DB.view('templates')).sort((a,b)=>a.name.localeCompare(b.name));
  const li=t=>`<div class="secrow"><button class="li" data-a="edittpl" data-id="${t.id}" style="flex:1;min-width:0"><div class="grow"><div class="t">${t.locked?'&#128274; ':''}${esc(t.name)}</div><div class="muted">${t.sections.length} sections · ${t.sections.reduce((n,s)=>n+s.items.length,0)} items${t.masterId?' · copy of '+esc((tpls.find(x=>x.id===t.masterId)||{name:'a deleted master'}).name):''}</div></div><span class="count">${t.locked?'View':'Edit'}</span></button><button class="btn" data-a="tsttpl" data-id="${t.id}" style="flex:none;white-space:nowrap;font-size:14px" title="Open a blank test inspection from this template. Nothing in it is saved.">&#9654; Test inspection</button></div>`;
  const M=tpls.filter(t=>t.locked),U=tpls.filter(t=>!t.locked),L=await libGet();
  return topbar('Templates')+`<main><div class="muted">Changes to a template apply to new inspections. Inspections you already started keep their own copy.</div>
  <button class="btn block" data-a="cmtlib">&#128218; Comment library (${L.groups.reduce((n,g)=>n+g.comments.length,0)} comments${L.locked?', locked':''})</button>
  ${M.length?`<h2>&#128274; Master templates (locked)</h2><div class="muted">Locked so they stay as they are. Open one and tap "Make a working copy" to get a copy you can change and use.</div><div class="list">${M.map(li).join('')}</div><h2>Templates in use</h2>`:''}
  <div class="list">${U.map(li).join('')}</div>
  <button class="btn primary block" data-a="newtpl">+ New blank template</button>
  <div class="card"><b>Copy templates to another device</b><div class="muted">Makes your phone match your PC (or the other way). Tap <b>Share templates</b> here, send the small file by Google Drive, email or USB, then on the other device tap <b>Open templates file</b>. Only templates, their pictures and the comment library go in the file. No inspections, clients or jobs.</div>
   <div class="row"><button class="btn grow" data-a="tplshare">Share templates</button><label class="btn grow" for="tplFile">Open templates file</label></div>
   <input type="file" id="tplFile" accept=".json,application/json" hidden></div>
  ${M.length?'':'<div class="muted">Tip: open a template and tap "Lock as a master" to keep a clean master copy, then make working copies of it to change.</div>'}</main>`;
}
const REFURL={};
/* Template editor section colors (per device): rainbow (a color per section), one color, or plain */
const EDPAL=['#1f5fa8','#2e7d4f','#c55a11','#6a3fa0','#00796b','#b3261e','#9c6500','#c2185b','#546e7a','#1a2f6b'];
const edMode=()=>localGet('edcol')||'rainbow',edOne=()=>localGet('edcolc')||'#1f5fa8';
const edColCard=more=>`<div class="card" style="padding:10px 12px"><div class="row" style="gap:8px;align-items:center;flex-wrap:wrap"><b class="grow" style="font-size:14px">Section colors</b><div class="seg">${[['rainbow','Rainbow'],['one','One color'],['plain','Plain']].map(([v,l])=>`<button type="button" class="${edMode()===v?'on':''}" data-a="edcol" data-v="${v}">${l}</button>`).join('')}</div>${edMode()==='one'?`<label class="sw palplus" aria-label="Pick the section color" style="background:${edOne()}"><input type="color" data-edcolc value="${edOne()}"></label>`:''}</div>
  ${RBNAMES.filter(x=>more||x[0]!=='rbh').map(([k,l,x])=>`<div class="row rbline"><span class="grow"><b>${l}</b><span class="muted">${x}</span></span><div class="seg" role="group" aria-label="${l}">${[['1','Rainbow'],['','Plain']].map(([v,n])=>`<button type="button" class="${rbOn(k)===!!v?'on':''}" data-a="rbset" data-k="${k}" data-v="${v}" aria-pressed="${rbOn(k)===!!v}">${n}</button>`).join('')}</div></div>`).join('')}
  <div class="muted" style="font-size:12.5px">How the inspection screens and template editor look on this device. Label colors and the report are not changed.</div></div>`;
/* Item, row and comment rainbows. Items and rows carry their color inline (--ic, --rc) and CSS shows it only when that rainbow is on.
   Items start one color after their section. Rows start three after their item and step by two: always an odd distance, so a row never matches its item or the row before it, also across items.
   Comments are colored by their place in the list (CSS), so adding, deleting or sorting them needs no redraw. Only their left edge is colored: words and highlight belong to the label. */
const RBNAMES=[['rbi','Item colors','The whole line, like Walls or Electric'],['rbr','Row colors','A line inside an item, like Outlets or Lights'],['rbc','Comment colors','A color stripe beside each comment'],['rbh','Home and More colors','Buttons, headings and lists on Home and in the settings. Calendar colors stay the same']];
const rbPal=n=>EDPAL[n%EDPAL.length],itCol=(si,ii)=>rbPal(si+1+ii),rwCol=(si,ii,ri)=>rbPal(si+4+ii+2*ri);
{const st=document.createElement('style');st.textContent=EDPAL.map((c,k)=>`:root[data-rbc] :is(:is(.chips,.cgoff,.folgrp)>.crow:nth-child(${EDPAL.length}n+${k+1} of .crow),.tcbox:nth-child(${EDPAL.length}n+${k+1} of .tcbox),.picked>.pk:nth-child(${EDPAL.length}n+${k+1})){--kc:${c}}`).join('\n');document.head.append(st)}
/* Colored card headings (Jacob 2026-12-08, option A): on the job screen each card's title sits on a color bar, colors follow Section colors (rainbow / one / plain). */
const CBAR_VIEWS=new Set(['job','home','npma']);
function colorCards(root){if(HRB.look())return;if(!CBAR_VIEWS.has(S.view)&&!(S.view==='insp'&&S.insp&&NP.isWdi(S.insp)&&S.wdiFull!==S.insp.id))return;const m=(root||$app).querySelector('main')||root;if(!m)return;let i=0;
  if(S.view==='home'){for(const g of m.querySelectorAll('section.hgrp'))g.style.setProperty('--cc',edCol(i++));return}
  for(const c of m.querySelectorAll(':scope > .card, :scope > details.card')){const f=c.firstElementChild;if(!f)continue;
    const h=f.tagName==='B'||f.tagName==='SUMMARY'?f:(f.classList.contains('row')&&f.firstElementChild&&f.firstElementChild.tagName==='B'?f:null);
    if(!h)continue;c.classList.add('cbar');h.classList.add('cbarh');c.style.setProperty('--cc',edCol(i++));if(c.dataset.ck)ckSetup(c,h)}}
/* Minimize job cards (Jacob 2026-12-20): tap a colored heading to fold the card; the heading then shows the key info (date and time, address, client...).
   Jacob 2026-12-22: a saved job always opens with every card minimized; a new booking opens with every card open.
   A tap's open/minimized choice stays while that job is on screen (CKOPEN, keyed by the job copy that was opened: 1 open, 0 minimized), then a saved job folds again next time.
   Jacob 2026-12-24: on a new booking, a section he minimized stayed minimized only until the next tap (any button redraws the screen); now the choice is kept for new bookings too. */
const CKOPEN=new WeakMap(),ckOpen=()=>{const j=S.job||{};let o=CKOPEN.get(j);if(!o){o={};CKOPEN.set(j,o)}return o};
function ckSum(k,j){const c=j.client||{},a=j.realtor||{},nm=x=>(x||'').trim();
  switch(k){
  case 'when':return [j.date?fmtDate(j.date):'No date',j.start?t12(j.start):'',j.dur?durText(+j.dur):'',jIns(j).map(id=>(inspById(id)||{}).name).filter(Boolean).map(n=>n.split(' ')[0]).join(', ')].filter(Boolean).join(' \u00B7 ');
  case 'prop':return addrOf(j)||'No address';
  case 'client':return [nm(c.name)||'No client',nm(c.phone),(j.clients2||[]).length?'+'+j.clients2.length+' more':''].filter(Boolean).join(' \u00B7 ');
  case 'agent':return nm(a.name)?[nm(a.name),nm(a.company)].filter(Boolean).join(' \u00B7 '):'No agent';
  case 'svc':{const n=(j.services||[]).length;return n?`${n} service${n===1?'':'s'} \u00B7 ${money(jobTotal(j)+jobTax(j))}`:'No services'}
  case 'pay':{const st=(j.pay||{}).status||'unpaid';return st==='paid'?'Paid':(st==='partial'?'Part paid':'Unpaid')+(jobDue(j)>0?' \u00B7 '+money(jobDue(j))+' due':'')}
  case 'agree':return j.agree&&j.agree.at?'Signed':j.esign?'Not signed \u00B7 link emailed':'Not signed'}
  return ''}
function ckSetup(c,h,on){const k=c.dataset.ck;if(on===undefined){const st=ckOpen()[k];on=st===undefined?!S.jobNew:!st}c.classList.add('ck');c.classList.toggle('min',on);
  h.setAttribute('role','button');h.tabIndex=0;h.dataset.ckh=k;h.setAttribute('aria-expanded',on?'false':'true');h.title=on?'Tap to open':'Tap to minimize';
  const t=h.tagName==='B'?h:h.firstElementChild;let sm=t.querySelector('.cbsum');if(!sm){sm=document.createElement('span');sm.className='cbsum';t.appendChild(sm)}
  let v=h.querySelector('.cbchev');if(!v){v=document.createElement('span');v.className='cbchev';v.setAttribute('aria-hidden','true');h.appendChild(v)}
  v.textContent=on?'\u25B8':'\u25BE';let x=on?(c.dataset.cks!==undefined?c.dataset.cks:ckSum(k,S.job||{})):'';
  if(on&&k==='when'){const cl=c.querySelector('#jclash');if(cl&&cl.textContent.trim())x='\u26A0 '+x}
  sm.textContent=x}
function ckToggle(h){const c=h.closest('.card');if(!c)return;const k=c.dataset.ck,m=ckOpen(),on=!c.classList.contains('min');m[k]=on?0:1;ckSetup(c,h,on)}
$app.addEventListener('click',e=>{const h=e.target.closest('[data-ckh]');if(h&&!e.target.closest('button,a,input,select,label'))ckToggle(h)});
$app.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('[data-ckh]')){e.preventDefault();ckToggle(e.target)}});
const edCol=si=>edMode()==='plain'?'#8a96a3':edMode()==='one'?edOne():EDPAL[si%EDPAL.length];
/* Comment library: one shared library of pre-written comments in groups (settings record 'cmtlib'). It can be locked so it stays as it is.
   Comments are copied into a template item from the template editor ("+ From library"), and the copy in the template can always be changed. */
async function libGet(){const r=await DB.get('settings','cmtlib');const L=r||{id:'cmtlib',locked:false,groups:[]};if(!Array.isArray(L.groups))L.groups=[];for(const g of L.groups)g.comments=(g.comments||[]).map(cm);return L}
async function libPut(L){clearTimeout(libTimer);libTimer=null;L.updatedAt=Date.now();await DB.put('settings',L)}
let libTimer=null;const libSaveSoon=()=>{clearTimeout(libTimer);libTimer=setTimeout(()=>S.lib&&libPut(S.lib),500)};
function libAdd(L,gname,comments){let g=L.groups.find(x=>x.name.trim().toLowerCase()===gname.trim().toLowerCase());if(!g){g={id:uid(),name:gname,comments:[]};L.groups.push(g)}
  let n=0;for(const c of comments){const t=(c.t||'').trim();if(t&&!g.comments.some(x=>x.t.trim()===t)){g.comments.push({...cm(c),t,uses:0});n++}}return n}
async function vCmtLib(){const L=S.lib=await libGet(),lk=L.locked,q=(S.libq||'').trim().toLowerCase(),tpls=(await DB.view('templates')).sort((a,b)=>a.name.localeCompare(b.name));
  const gs=L.groups.map((g,gi)=>({g,gi,cs:g.comments.map((c,ci)=>({c,ci})).filter(x=>hasWords(g.name+' '+x.c.t,q))})).filter(x=>!q||x.cs.length);
  return topbar('Comment library')+`<main>
  <div class="card">${lk?`<div class="banner"><b>&#128274; Locked.</b> The library stays as it is. You can still copy its comments into any template and change them there.</div><button class="btn block" data-a="libunlock">Unlock to change the library</button>`
    :`<div class="muted">Your master list of pre-written comments, in groups (for example "Roof: Shingles"). In Edit templates, open an item's comments and tap "+ From library" to copy comments into it. Changes in a template don't change the library.</div><button class="btn block" data-a="liblock">&#128274; Lock the library</button>`}
   ${lk?'':`<label class="f" style="margin-top:6px">Fill the library from a template<select data-libfill><option value="">Pick a template…</option>${tpls.map(t=>`<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select></label><div class="muted">Adds every comment in that template, grouped by section and item. Comments already in the library are skipped.</div>`}</div>
  <input type="search" data-libq value="${esc(S.libq||'')}" placeholder="Search the library" aria-label="Search the comment library">
  <div id="libres">${gs.length?gs.map(({g,gi,cs})=>`<details class="card cmts" data-det="lg_${g.id}"${OPEN.has('lg_'+g.id)||q?' open':''}><summary>${esc(g.name||'(no name)')} (${g.comments.length})</summary><div style="display:flex;flex-direction:column;gap:6px;margin-top:6px">
    ${lk?cs.map(({c})=>`<div class="chip" style="${styleCSS(c)};cursor:default">${esc(c.t)}</div>`).join(''):`<div class="tplitem"><input type="text" data-lgn="${gi}" value="${esc(g.name)}" aria-label="Group name" style="font-weight:700"><button class="mini" data-a="libgdel" data-gi="${gi}" data-x2="this group" title="Tap twice to remove" aria-label="Delete group" style="color:var(--bad)">&times;</button></div>
     ${cs.map(({c,ci})=>`<div class="tcrow" style="padding-left:0"><textarea rows="${Math.max(2,Math.ceil(c.t.length/38))}" data-lc="${gi}:${ci}" style="${styleCSS(c)}" aria-label="Comment">${esc(c.t)}</textarea><div style="display:flex;flex-direction:column;gap:4px"><button class="mini" data-a="libcup" data-k="${gi}:${ci}" aria-label="Move up">&#8593;</button><button class="mini" data-a="libcdel" data-k="${gi}:${ci}" data-x2="this comment" title="Tap twice to remove" aria-label="Delete comment">&times;</button></div></div>`).join('')}
     <button class="btn small" data-a="libcadd" data-gi="${gi}">+ Add comment</button>`}</div></details>`).join(''):`<div class="empty">${q?'Nothing matches.':'The library is empty. Fill it from a template above, or add a group.'}</div>`}</div>
  ${lk?'':'<button class="btn block" data-a="libgadd">+ Add group</button>'}</main>`}
/* Pick comments from the library into a template item */
async function libPick(it){const L=await libGet();if(!L.groups.length){toast('The comment library is empty. Fill it in More > Comment library.');return}
  const o=document.createElement('div');o.className='overlay';const nm=(it.name||'').trim().toLowerCase();
  const draw=q=>{q=(q||'').trim().toLowerCase();return L.groups.map((g,gi)=>{const cs=g.comments.map((c,ci)=>({c,ci})).filter(x=>hasWords(g.name+' '+x.c.t,q));if(q&&!cs.length)return '';
    const op=q||(nm&&g.name.toLowerCase().includes(nm));return `<details${op?' open':''} style="border-top:1px solid var(--line);padding:4px 0"><summary style="font-weight:600;cursor:pointer">${esc(g.name)} (${g.comments.length})</summary>
    ${cs.map(({c,ci})=>{const have=(it.comments||[]).some(x=>cm(x).t.trim()===c.t.trim());return `<label style="display:flex;flex-direction:row;flex-wrap:nowrap;gap:8px;align-items:flex-start;margin:6px 0;font-weight:400"><input type="checkbox" data-pk="${gi}:${ci}" ${have?'disabled checked':''} style="margin-top:3px"><span style="${styleCSS(c)}">${esc(c.t)}${have?' <i class="muted">(already here)</i>':''}</span></label>`}).join('')}</details>`}).join('')||'<div class="muted">Nothing matches.</div>'};
  o.innerHTML=`<form class="dialog" style="display:flex;flex-direction:column"><b>Add comments to ${esc(it.name||'this item')}</b><input type="search" id="lp_q" placeholder="Search the library" style="margin:6px 0"><div id="lp_l" style="overflow:auto;flex:1;min-height:120px">${draw('')}</div>
   <div class="muted">They are copied into this template, so you can change them here without changing the library.</div><div class="row"><button type="button" class="btn grow" data-x>Cancel</button><button class="btn primary grow">Add</button></div></form>`;
  document.body.appendChild(o);const sel=new Set();o.addEventListener('change',e=>{const k=e.target.dataset.pk;if(k)e.target.checked?sel.add(k):sel.delete(k)});
  o.querySelector('#lp_q').oninput=e=>{o.querySelector('#lp_l').innerHTML=draw(e.target.value);o.querySelectorAll('[data-pk]').forEach(x=>{if(sel.has(x.dataset.pk))x.checked=true})};
  return new Promise(res=>{o.querySelector('[data-x]').onclick=()=>{o.remove();res(0)};o.querySelector('form').onsubmit=e=>{e.preventDefault();o.remove();let n=0;it.comments=it.comments||[];
    for(const k of sel){const [gi,ci]=k.split(':').map(Number),c=L.groups[gi].comments[ci];if(!it.comments.some(x=>cm(x).t.trim()===c.t.trim())){it.comments.push({...c,uses:0});n++}}res(n)}})}
/* Master templates: a locked template can't be changed; "Make a working copy" gives an editable copy that remembers its master (masterId) */
function tplMerge(dst,src){let n=0;const cl=x=>JSON.parse(JSON.stringify(x));
  for(const ms of src.sections){const ds=dst.sections.find(x=>x.name.trim().toLowerCase()===ms.name.trim().toLowerCase());
    if(!ds){const c=cl(ms);c.id=uid();for(const i of c.items)i.id=uid();dst.sections.push(c);n+=1;continue}
    for(const mi of ms.items){const di=ds.items.find(x=>x.name.trim().toLowerCase()===mi.name.trim().toLowerCase());
      if(!di){const c=cl(mi);c.id=uid();ds.items.push(c);n++;continue}
      di.comments=di.comments||[];for(const c of (mi.comments||[]).map(cm))if(!di.comments.some(x=>cm(x).t.trim()===c.t.trim())){di.comments.push({...cl(c),uses:0});n++}
      if(mi.mats){di.mats=[...new Set([...(di.mats||MATS[di.name]||[]),...mi.mats])]}}}
  return n}
/* Header photos of one section in Edit template: left, center, right, or one photo across the full width with its own height */
function hpTplHTML(s,si){const W=s.hpW,inp=(k,l,has)=>`<label class="btn small" for="thp_${k}_${s.id}" style="width:100%">${has?'Change '+l:'+ '+l}</label><input type="file" id="thp_${k}_${s.id}" data-thphoto="${si}" data-k="${k}" accept="image/*" hidden>`;
  const seg=(k,cur,opts,lbl)=>`<div class="seg" role="group" aria-label="${lbl}">${opts.map(([v,l])=>`<button type="button" class="${cur===v?'on':''}" aria-pressed="${cur===v}" data-a="thpw" data-si="${si}" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div>`;
  const mode=seg('hpW',W?'1':'',[['','Left, center, right'],['1','One photo, full width']],'Header photo layout');
  const top=`<div class="muted" style="font-size:13px;margin-top:4px">Header photos (print under the section heading). Leave a spot empty and an inspection photo can fill it.</div>${mode}`;
  if(!W)return `${top}
    <div class="row" style="gap:6px;flex-wrap:wrap;margin:4px 0">${[['hpL','Left'],['hphoto','Center'],['hpR','Right']].map(([k,l])=>`<div style="display:flex;flex-direction:column;align-items:center;gap:4px;flex:1;min-width:88px">${s[k]?`<div style="position:relative"><img alt="" src="${REFURL[s[k]]||''}" style="width:72px;height:48px;object-fit:cover;border-radius:6px"><button class="mini" data-a="thpdel" data-si="${si}" data-k="${k}" data-x2="this photo" title="Tap twice to remove" aria-label="Remove ${l.toLowerCase()} header photo" style="position:absolute;top:-8px;right:-14px">&times;</button></div>`:''}${inp(k,s[k]?l.toLowerCase():l,s[k])}</div>`).join('')}</div>`;
  const have=HPK.filter(([,f])=>s[f]),pick=have.length>1||(have.length&&!s[W]);
  return `${top}
    <div class="hpwbox">${pick?`<div class="muted">Which photo to use (the others are kept but don't print)</div>${seg('use',W,have.map(([,f,l])=>[f,l]),'Which photo to use')}`:''}
     ${s[W]?`<div style="position:relative">${wideHPHTML(REFURL[s[W]]||'',{h:s.hpH,y:s.hpY},0)}<button class="mini" data-a="thpdel" data-si="${si}" data-k="${W}" data-x2="this photo" title="Tap twice to remove" aria-label="Remove full-width header photo" style="position:absolute;top:4px;right:4px">&times;</button></div>`:''}
     ${inp(W,'full-width photo',s[W])}
     <div class="muted">Height on the page</div>${seg('hpH',s.hpH||'',[['','Whole photo'],...HPWH.map(v=>[v,v+'"'])],'Height on the page')}
     ${s.hpH?`<div class="muted">The photo keeps the full width, so a shorter height trims it. Part to keep:</div>${seg('hpY',s.hpY||'',[['top','Top'],['','Middle'],['bottom','Bottom']],'Part of the photo to keep')}`:''}</div>`}
/* Live report preview for the template being edited: overview page, then each section with the first comment of each item as a sample */
async function tplPreviewHTML(t){const D=withSecOpts(designFrom(t),t),ov=ovFrom(t);D.unrated=true;
  let ovr='';for(const r of ov.refs)ovr+=r.pid?`<figure style="margin:8px 0;text-align:center"><img alt="" src="${await photoURL(r.pid)}" style="max-width:70%;border-radius:4px">${r.caption?`<figcaption class="muted">${esc(r.caption)}</figcaption>`:''}</figure>`:`<div style="margin:6px 0">${runsHTML(r.capR||plainRuns(r.caption))}</div>`;
  const wk=D.walk&&ov.walkthrough.trim()?`<div style="margin:10px 0;padding:8px;border:1px solid #A86A00;background:#FFF4D6"><b>Final walk-through:</b> ${runsHTML(ov.walkR)}</div>`:'';
  let h=(await coverHTML({address:'1450 County Road 12',city:'Millbrook, OH 44000',client:'Sample Client',date:today()},null,D,{sample:true}))+'<hr style="border:0;border-top:2px dashed #d5dbe2;margin:14px 0">'+bandHTML(D.ovTitle||'Inspection Overview',D,null,false,D.ovTitleAl)+`<div>${runsHTML(ov.introR)}</div>${ovr}${D.propAt==='own'?'':wk}`;
  if(D.propAt==='own')h+=bandHTML('Property Information',D)+'<div style="color:#5f6b77">Address, client, age, style, weather and times are listed here, on their own page.</div>'+wk;
  if(D.summary)h+=bandHTML('Summary',D)+'<div style="color:#5f6b77">Defects and maintenance items are listed here.</div>';
  for(const x of t.sections){const sample={name:x.name,base:x.name,hphoto:x.hphoto,refs:(x.refs||[]).map(r=>({...r,off:false})),
    items:x.items.filter(i=>i.name.trim()).map(i=>{const c=(i.comments||[]).map(cm).find(c=>c.t.trim());return {name:i.name,rating:'',mat:[],notes:'',photos:[],picked:c?[{text:c.t,...sty(c)}]:[]}})};
    h+=await sectionHTML(sample,D)}
  return `<div class="paper" style="${spCSS(D)}font-size:${(13*TEXT[D.text].pt/11).toFixed(1)}px">${h}</div>`}
let tplPrevTimer=null;
/* The preview is only rebuilt while it is on screen . It sits below the sections, so it is rebuilt when scrolled to, not after every tap. */
let tplPrevIO=null,tplPrevDirty=false;
function tplPreviewSoon(){shFlush();clearTimeout(tplPrevTimer);tplPrevTimer=setTimeout(async()=>{const el=document.getElementById('tplprevbody');if(!el||S.view!=='tpl'||!S.tpl)return;const r=el.getBoundingClientRect();
  if(r.bottom<0||r.top>innerHeight||!r.width){tplPrevDirty=true;if(!tplPrevIO||tplPrevIO.el!==el){if(tplPrevIO)tplPrevIO.disconnect();tplPrevIO=new IntersectionObserver(es=>{if(tplPrevDirty&&es.some(e=>e.isIntersecting)){tplPrevDirty=false;tplPreviewSoon()}});tplPrevIO.el=el;tplPrevIO.observe(el)}return}
  tplPrevDirty=false;el.innerHTML=await tplPreviewHTML(S.tpl)},500)}
function tplSearch(si,raw){const q=(raw||'').trim().toLowerCase(),box=document.getElementById('tsr_'+si);if(!box)return;if(!q){box.innerHTML='';return}
  const sec=S.tpl.sections[si],hits=[];sec.items.forEach((it,ii)=>(it.comments||[]).map(cm).forEach((c,ci)=>{if(hasWords(it.name+' '+c.t,q))hits.push([it,ii,c,ci])}));
  box.innerHTML=hits.length?`<div class="muted">${hits.length} match${hits.length===1?'':'es'}. Tap one to edit it.</div>`+hits.slice(0,40).map(([it,ii,c,ci])=>`<button class="chip" data-a="tsgo" data-k="${si}:${ii}" data-ci="${ci}" style="${styleCSS(c)}"><b style="color:var(--ink-2);font-size:12px">${esc(it.name)}:</b> ${esc(c.t)}</button>`).join(''):'<div class="muted">No matching comments in this section.</div>'}
/* Which item has its comments open is kept as "section:item" numbers. When a section or item above it is deleted or moved, follow the item instead of opening its neighbor. */
const openMark=()=>{const [a,b]=String(S.openCmt||'').split(':'),s=S.openCmt&&S.tpl.sections[+a];S.openAt={t:S.tpl,k:S.openCmt,it:s&&s.items[+b]}};
function openFollow(){const o=S.openAt;if(o&&o.it&&o.t===S.tpl&&o.k===S.openCmt){const si=S.tpl.sections.findIndex(s=>s.items.includes(o.it));S.openCmt=si<0?null:si+':'+S.tpl.sections[si].items.indexOf(o.it)}openMark()}
async function vTplEdit(){S.tplMasterName=S.tpl.masterId?((await DB.get('templates',S.tpl.masterId))||{name:'(deleted)'}).name:'';S.tplPrev=await tplPreviewHTML(S.tpl);for(const s of S.tpl.sections)for(const k of ['hphoto','hpL','hpR'])if(s[k])REFURL[s[k]]=await photoURL(s[k]);for(const r of (S.tpl.overview&&S.tpl.overview.refs)||[])if(r.pid)REFURL[r.pid]=await photoURL(r.pid);for(const s of S.tpl.sections)for(const r of s.refs||[])if(r.pid)REFURL[r.pid]=await photoURL(r.pid);return vTplEditSync()}
/* In-place comment changes in Edit template: touch only the one comment box (and fix the numbers after it), so a 450-comment item stays instant on the phone.
   Each returns false when the layout is not the simple case; the caller then re-draws the item (tiPatch). */
function tcBox(it,ci){const ta=document.getElementById(`tc_${it.id}_${ci}`);return ta&&ta.closest('.tcbox')}
function tcBoxEl(si,ii,it,ci){const tp=document.createElement('template');tp.innerHTML=tcBoxHTML(si,ii,it,cm(it.comments[ci]),ci);const n=tp.content.firstElementChild;addMoveBtns(n);roleHide(n);return n}
function tcCounts(si,ii,d,box){const s=S.tpl.sections[si],it=s.items[ii],w=$app.querySelector(`[data-tiw="${si}:${ii}"]`);if(!w)return;
  const cb=w.querySelector('[data-a="ticmt"]');if(cb)cb.innerHTML=shCmtLbl(it);
  const row=box&&box.closest('.tcrow');if(row){const sm=row.querySelector(':scope>summary');if(sm)sm.innerHTML=sm.innerHTML.replace(/\((\d+)\)\s*$/,(m,n)=>`(${+n+d})`)}
  else{const g=w.querySelector('.cgh.gen');if(g)g.innerHTML=g.innerHTML.replace(/(\d+)\s*$/,(m,n)=>String(+n+d))}
  const sum=w.closest('.edsec')&&w.closest('.edsec').querySelector('.edsum');if(sum){const nc=s.items.reduce((a,i)=>a+(i.comments||[]).length,0);sum.innerHTML=` &middot; ${esc(s.name)} &middot; ${s.items.length} item${s.items.length===1?'':'s'} &middot; ${nc} comment${nc===1?'':'s'}`}}
function tcReindex(si,ii,it,from,d){const w=$app.querySelector(`[data-tiw="${si}:${ii}"]`);if(!w)return;const pre=si+':'+ii+':';
  for(const el of w.querySelectorAll('[data-k],[data-tcmg],[data-tc]'))for(const a of ['k','tcmg','tc']){const v=el.dataset[a];if(v&&v.startsWith(pre)){const n=+v.slice(pre.length);if(n>=from)el.dataset[a]=pre+(n+d)}}
  for(const ta of w.querySelectorAll(`textarea[id^="tc_${it.id}_"]`)){const n=+ta.id.slice(`tc_${it.id}_`.length);if(n>=from)ta.id=`tc_${it.id}_${n+d}`}}
function tcDelFast(si,ii,it,ci){const box=tcBox(it,ci);if(!box||!S.tpl||S.view!=='tpl')return false;
  const prev=box.previousElementSibling,next=box.nextElementSibling;if(prev&&prev.classList.contains('tcsub')&&!(next&&next.classList.contains('tcbox')))prev.remove();
  tcCounts(si,ii,-1,box);const sr=box.parentElement.querySelector(':scope>.tcsr>[data-tcq]');box.remove();tcReindex(si,ii,it,ci+1,-1);if(sr)TCQ.run(sr);tplPreviewSoon();return true}
/* The comment just above (d=-1) or below (d=1) this one on screen: the nearest one under the same row, so the arrows never swap with another row's comment, or with the default that stays on top */
function tcStep(it,ci,d){const keys=mgKeys(it),at=k=>{const c=cm(it.comments[k]),m=c.mg;return (c.def?'def ':defPinned(it,c)?'fol ':'')+(keys.includes(m)?m:'')},g=at(ci);
  for(let k=ci+d;k>=0&&k<it.comments.length;k+=d)if(at(k)===g)return k;return -1}
function tcAddFast(si,ii,it){const ci=it.comments.length-1,c=cm(it.comments[ci]);if(S.view!=='tpl')return false;
  if(c.mg&&mgKeys(it).includes(c.mg)){const rid=c.mg.split('|')[0],hk=x=>tcHeadKey(it,x[0]);
    const L=tcRowList(it,rid),pos=L.findIndex(x=>x[1]===ci),prev=L[pos-1],next=L[pos+1];
    const add=$app.querySelector(`[data-tiw="${si}:${ii}"] [data-a="tcadd"][data-mg="${CSS.escape(rid)}|*"]`),row=add&&add.closest('.tcrow');if(!row)return false;row.open=true;if(L.length===1||L.length===TCQ.MIN)return false;/* its first comment also brings "Start comments faded", a longer list the search box */
    let at=next?tcBox(it,next[1]):add.closest('.row');/* above the two buttons, not between them */if(!at)return false;if(next&&hk(next)!==c.mg&&at.previousElementSibling&&at.previousElementSibling.classList.contains('tcsub'))at=at.previousElementSibling;
    const n=tcBoxEl(si,ii,it,ci);at.before(n);
    if(!prev||hk(prev)!==c.mg){const h=document.createElement('div');h.className='tcsub';const rn=(row.querySelector(':scope>summary').textContent.match(/Comments for (.*) \(\d+\)\s*$/)||[])[1]||'';h.innerHTML=tcHeadTxt(c.mg,rn);n.before(h)}
    tcCounts(si,ii,1,n);tplPreviewSoon();return true}if([1,TCQ.MIN].includes(it.comments.filter(x=>!cRow(it,cm(x))).length))return false;const ab=$app.querySelector(`[data-tiw="${si}:${ii}"] [data-a="tcadd"]:not([data-mg])`),row=ab&&ab.closest('.row');if(!row)return false;
  const n=tcBoxEl(si,ii,it,ci);row.before(n);tcCounts(si,ii,1,n);tplPreviewSoon();return true}
function tcRedraw(si,ii,it,...cis){for(const ci of cis){const box=tcBox(it,ci);if(!box)return false;box.replaceWith(tcBoxEl(si,ii,it,ci))}tplPreviewSoon();return true}
/* What may stay blank in this item (Jacob 2026-12-27): the whole item, or one row of it. See optRow in 04-inspection-screens.js.
   Below it, one tap gives every item with the same name in this template the same setting (rows are matched by name). */
const optParts=it=>{const R=mrowsOf(it),K=mgKeys(it),L=[];if(matsOf(it).length)L.push({id:'m',n:matName(it)||'Type'});for(const r of R)L.push({id:r.id,n:r.name||'Row'});
  if((it.comments||[]).some(c=>{c=cm(c);return !(c.mg&&K.includes(c.mg))}))L.push({id:'',n:(it.comments||[]).some(c=>K.includes(cm(c).mg))?'Other comments':'Comments'});return L};
const optGet=(it,id)=>id==='all'?!!it.opt:id==='m'?!!it.mopt:id===''?!!it.copt:!!(mrowsOf(it).find(r=>r.id===id)||{}).opt;
function optSet(it,id,on){const o=id==='all'||id==='m'||id===''?it:mrowsOf(it).find(r=>r.id===id),k={m:'mopt','':'copt'}[id]||'opt';if(!o)return;if(on)o[k]=1;else delete o[k]}
const optSame=it=>{const n=it.name.trim().toLowerCase();return n?S.tpl.sections.flatMap((s,si)=>s.items.map((x,ii)=>({x,k:si+':'+ii}))).filter(({x})=>x!==it&&x.name.trim().toLowerCase()===n):[]};
/* the parts both have in common decide whether the others already match */
const optDiff=it=>{const P=optParts(it);return optSame(it).filter(({x})=>!!x.opt!==!!it.opt||optParts(x).some(q=>{const p=P.find(p=>p.n.toLowerCase()===q.n.toLowerCase());return p&&optGet(it,p.id)!==optGet(x,q.id)}))};
function optCopy(it){const P=optParts(it),L=optDiff(it);for(const {x} of L){optSet(x,'all',!!it.opt);for(const q of optParts(x)){const p=P.find(p=>p.n.toLowerCase()===q.n.toLowerCase());if(p)optSet(x,q.id,optGet(it,p.id))}}return L}
function optHTML(si,ii,it){const P=optParts(it),k=si+':'+ii,chip=(id,l)=>{const on=optGet(it,id);return `<button type="button" class="qchip${on?' on':''}" data-a="tiopt" data-k="${k}" data-p="${esc(id)}" aria-pressed="${on}">${on?'&#10003; ':''}${esc(l)}</button>`},same=optSame(it),d=optDiff(it).length;
  return `<div class="foldbox optbox"><b>Optional (OK to leave blank)</b><div class="muted" style="font-size:13px">No ? and never counted as unfinished. It still prints when you fill it in.</div>
    <div class="qchips">${chip('all','This whole item')}${it.opt||!P.length||(P.length===1&&P[0].id==='')?'':P.map(p=>chip(p.id,p.n)).join('')}</div>
    ${d?`<button type="button" class="btn small" data-a="tioptall" data-k="${k}">Do the same for the other ${d} \u201c${esc(it.name.trim())}\u201d item${d>1?'s':''}</button>`:same.length?`<div class="muted" style="font-size:13px">&#10003; Same in all ${same.length+1} \u201c${esc(it.name.trim())}\u201d items</div>`:''}</div>`}
/* Faded names of the parts, inside the boxes (Jacob 2026-12-28), so he and Claude call them the same thing. The words are the agreed ones: Section, Item, Row, Row options, Comment, Labels. */
const ptag=(l,cls='')=>`<span class="ptag${cls?' '+cls:''}" aria-hidden="true"><i>${l}</i></span>`;
/* One item row of Edit template (and its open comments panel). Wrapped so a comment change re-draws only this item (tiPatch), not the whole template. */
function tiHTML(s,si,it,ii){if(S.openCmt!==si+':'+ii)TCQ.drop(it);return `<div class="tiw" data-tiw="${si}:${ii}" style="display:contents;--ic:${itCol(si,ii)}"><div class="tplitem" style="padding-left:12px">${ptag('Item')}<input type="text" id="ti_${it.id}" data-titem="${si}:${ii}" value="${esc(it.name)}">${shHidLine(si,ii,it)}<button class="mini" data-a="ticmt" data-k="${si}:${ii}" aria-label="Edit comments and materials" title="Comments and materials" style="width:auto;padding:0 8px;font-size:12px">${shCmtLbl(it)}</button>${shLine(si,ii,it)}<button class="mini" data-a="ticopy" data-si="${si}" data-ii="${ii}" aria-label="Copy, duplicate or move ${esc(it.name||'this item')}" title="Copy, duplicate or move to another section or template" style="width:auto;padding:0 6px;font-size:11.5px;line-height:1.1">Copy<br>Move</button><button class="mini" data-a="tiup" data-si="${si}" data-ii="${ii}" aria-label="Move item up">&#8593;</button><button class="mini" data-a="tidel" data-si="${si}" data-ii="${ii}" data-x2="this item" title="Tap twice to remove" aria-label="Delete item">&times;</button></div>
    ${S.openCmt===si+':'+ii?`<div class="tplsec" style="margin-left:12px;background:var(--surface)">${shBar(si,ii,it)}<div class="rwg rwon" style="--rc:${rwCol(si,ii,0)}"><label class="f">First row name (leave blank for no name)${ptag('Row','up')}<input type="text" id="tmn_${it.id}" data-tmatn="${si}:${ii}" value="${esc(it.matName||'')}" placeholder=""></label><label class="f">${matName(it)?esc(matName(it))+' options':'First row options'} (separate with commas)${ptag('Row options','up')}<input type="text" id="tm_${it.id}" data-tmat="${si}:${ii}" value="${esc((it.mats||MATS[it.name]||[]).join(', '))}"></label>${(it.mats||MATS[it.name]||[]).length?`<div class="shchips">${snaChip(si,ii,it,'m')}${shRowChip(si,ii,it,'m')}${shHidBtn(si,ii,it,'m')}</div>${snaHint(it,'m')}`+tcRowCmts(si,ii,it,'m',matName(it)||'the first row'):''}</div>
      ${mrowsOf(it).map((r,ri)=>`<div class="tmrow rwon" style="--rc:${rwCol(si,ii,ri+1)}"><div class="row" style="gap:6px">${ptag('Row')}<input type="text" id="tmrn_${r.id}" data-tmrn="${si}:${ii}:${ri}" value="${esc(r.name||'')}" placeholder="Row name, e.g. Amperage" style="flex:1;font-weight:600"><button class="mini" data-a="tmrup" data-k="${si}:${ii}:${ri}" aria-label="Move row up">&#8593;</button><button class="mini" data-a="tmrdel" data-k="${si}:${ii}:${ri}" data-x2="this row" title="Tap twice to remove" aria-label="Remove this row">&times;</button></div><div class="shchips">${snaChip(si,ii,it,r.id)}${shRowChip(si,ii,it,r.id)}${shHidBtn(si,ii,it,r.id)}</div>${snaHint(it,r.id)}${ptag('Row options','up')}<input type="text" id="tmro_${r.id}" data-tmro="${si}:${ii}:${ri}" value="${esc((r.opts||[]).join(', '))}" placeholder="Options, separate with commas (e.g. 100 amp, 150 amp, 200 amp)">${tcRowCmts(si,ii,it,r.id,r.name||'this row')}</div>`).join('')}
      <button class="btn small" data-a="tmradd" data-k="${si}:${ii}">+ Add a row (its own comment button, e.g. Approx. age)</button>
      <label class="f">&#128205; Location tags for this item (blank = the section's tags)<input type="text" id="til_${it.id}" data-tiloc="${si}:${ii}" value="${esc((it.locs||[]).join(', '))}" placeholder="${esc((s.locs||LOC0).join(', '))}"></label>
      ${S.tpl.id===RE_TPL?'':`<div class="foldopt"><span>In the report editor, this item starts</span><div class="seg">${[['','Same as section'],['0','Open'],['1','Minimized']].map(([v,l])=>`<button type="button" class="${String(it.fold??'')===v?'on':''}" aria-pressed="${String(it.fold??'')===v}" data-a="tifold" data-k="${si}:${ii}" data-v="${v}">${l}</button>`).join('')}</div></div>
      <div class="foldopt"><span>Material types for this item</span><div class="seg">${[['','Same as section'],['0','Show'],['2','Hide']].map(([v,l])=>`<button type="button" class="${String(it.matHide??'')===v?'on':''}" aria-pressed="${String(it.matHide??'')===v}" data-a="timat" data-k="${si}:${ii}" data-v="${v}">${l}</button>`).join('')}</div></div>`}
      ${S.tpl.id===RE_TPL?'':optHTML(si,ii,it)}
      ${plateTplHTML(it,si,ii)}
      <div class="row" style="align-items:center;gap:8px"><b class="grow" style="font-size:13px">Comments for ${esc(it.name||'this item')}</b><button type="button" class="btn small" data-a="tplkeys">? Shortcuts</button></div><div class="muted" style="font-size:13px">&#9734; makes a comment the default: it is pre-selected on new reports and drops off when you pick another comment from the same row. It always shows first in its row. Each row (and Other comments) can have its own default.</div>
      ${(()=>{const keys=mgKeys(it),L=defFirst((it.comments||[]).map((c,ci)=>[cm(c),ci]).filter(([c])=>!(c.mg&&keys.includes(c.mg))));return (keys.length?`<div class="cgh gen" style="margin-top:8px">General comments (any material) · ${L.length}</div>`:'')+`<div class="shchips">${snaChip(si,ii,it,'')}</div>${snaHint(it,'')}`+TCQ.html('tcr_'+it.id+'_',L.length,keys.length?'general comments':(it.name||'item')+' comments')+L.map(([c,ci])=>tcBoxHTML(si,ii,it,c,ci)).join('')})()}
      <div class="row"><button class="btn small grow" data-a="tcadd" data-k="${si}:${ii}">+ Add comment</button><button class="btn small grow" data-a="tcsort" data-k="${si}:${ii}">Sort by most used</button></div>
      <div class="row"><button class="btn small grow" data-a="tclib" data-k="${si}:${ii}">+ From library</button><button class="btn small grow" data-a="tc2lib" data-k="${si}:${ii}">Save these to the library</button></div></div>`:''}</div>`}
/* Re-draw only the given items ("si:ii") of Edit template. On a big template (thousands of comments) a full render takes 0.5 s on a PC and about 2 s on a phone. Falls back to a full render if an item isn't on screen. */
async function tiPatch(...keys){if(S.view!=='tpl'||!S.tpl)return rerender();shFlush();openMark();const t=S.tpl;
  for(const k of keys){if(!k)continue;const [si,ii]=k.split(':').map(Number),s=t.sections[si],it=s&&s.items[ii],old=$app.querySelector(`[data-tiw="${k}"]`);if(!it||!old)return rerender();
    it.comments=(it.comments||[]).map(cm);const tp=document.createElement('template');tp.innerHTML=tiHTML(s,si,it,ii);const nu=tp.content.firstElementChild;old.replaceWith(nu);addMoveBtns(nu);roleHide(nu);TCQ.apply(nu);
    const sum=nu.closest('.edsec')&&nu.closest('.edsec').querySelector('.edsum');if(sum){const nc=s.items.reduce((a,i)=>a+(i.comments||[]).length,0);sum.innerHTML=` &middot; ${esc(s.name)} &middot; ${s.items.length} item${s.items.length===1?'':'s'} &middot; ${nc} comment${nc===1?'':'s'}`}}
  tplPreviewSoon()}
/* Quick links on the left of Edit template (big screens only, Jacob 2026-12-22). All sections stay in one column; a link scrolls to its section and the section on screen is marked. */
function tplNavHTML(t){const b=(to,cls,inner,st='')=>`<button type="button" class="secnavb${cls}" data-a="tplgo" data-to="${to}"${st}>${inner}</button>`;
  return `<aside class="secnav tplnav" aria-label="Quick links">${b('top',' plain','<span class="grow">Template settings</span>')}
   ${t.sections.map((s,si)=>b(esc(s.id),'',`<span class="secnum">${si+1}</span><span class="grow">${esc(s.name)||'(no name)'}</span>`,` style="--sc:${edCol(si)}"`)).join('')}
   ${b('prev',' plain','<span class="grow">Report preview</span>')}</aside>`}
const tplTopY=()=>{const h=$app.querySelector('.top');return (h?h.getBoundingClientRect().bottom:0)+10};
const tplSecEl=id=>$app.querySelector(`.edsec[data-sid="${CSS.escape(id)}"]`);
function tplGo(to){if(to==='top'){scrollTo(0,0);return tplNavSync()}
  const el=to==='prev'?document.getElementById('tplprev'):tplSecEl(to);if(!el)return;
  for(let d=el.closest('details');d;d=d.parentElement.closest('details'))d.open=true;
  if(el.classList.contains('shut'))edShutToggle(el);
  for(let k=0;k<2;k++)scrollBy(0,el.getBoundingClientRect().top-tplTopY());
  S.tplAt=to;tplNavSync()}
/* A section near the end of the page may not reach the top of the screen, so the link just tapped stays marked until the next scroll */
function tplNavSync(){const nav=$app.querySelector('.tplnav');if(!nav||!nav.offsetWidth)return;let at=S.tplAt;S.tplAt=null;S.tplAtY=at?scrollY:S.tplAtY;
  if(!at){at='top';const y=tplTopY()+60;for(const el of [...$app.querySelectorAll('.edsec[data-sid]'),document.getElementById('tplprev')]){if(!el||el.closest('details:not([open])'))continue;if(el.getBoundingClientRect().top>y)break;at=el.dataset.sid||'prev'}}
  for(const b of nav.children){const on=b.dataset.to===at;if(on===b.classList.contains('on'))continue;b.classList.toggle('on',on);if(on){b.setAttribute('aria-current','true');
    const r=b.getBoundingClientRect(),n=nav.getBoundingClientRect();if(r.top<n.top)nav.scrollTop+=r.top-n.top-8;else if(r.bottom>n.bottom)nav.scrollTop+=r.bottom-n.bottom+8}else b.removeAttribute('aria-current')}}
let tplNavRaf=0;addEventListener('scroll',()=>{if(S.view!=='tpl'||tplNavRaf)return;tplNavRaf=requestAnimationFrame(()=>{tplNavRaf=0;if(S.view==='tpl'&&scrollY!==S.tplAtY){S.tplAtY=null;tplNavSync()}})},{passive:true});
function edShutToggle(box){const set=edShut(S.tpl),id=box.dataset.sid;set.has(id)?set.delete(id):set.add(id);edShutSave(S.tpl,set);const sh=set.has(id),h=box.querySelector('.edsecno');box.classList.toggle('shut',sh);h.setAttribute('aria-expanded',!sh);h.querySelector('.edcar').innerHTML=sh?'&#9656; Open':'&#9662; Minimize'}
/* Save template: stays in the editor (Jacob 2026-12-22). Blank comments and items without a name are left out of the saved copy but stay on screen,
   so nothing is redrawn and the scroll position, open comments and cursor stay put. Returns true when it was saved. */
async function tplSave(){const t=S.tpl;if(t.locked){toast('This master is locked');return false}shFlush();
  const mixed=await TPM.fresh(t);/* another device's changes came in while this was open */
  const skip=t.sections.reduce((n,s)=>n+s.items.filter(i=>!i.name.trim()&&(i.comments||[]).some(c=>cm(c).t.trim())).length,0);
  const rec={...t,updatedAt:Date.now(),sections:t.sections.map(s=>({...s,items:s.items.filter(i=>i.name.trim()).map(i=>({...i,comments:(i.comments||[]).map(cm).map(c=>({...c,t:c.t.trim()})).filter(c=>c.t)}))}))};
  const json=GUARD.tpl.str(t);await DB.put('templates',rec);for(const k of ['updatedAt','_u','_by'])t[k]=rec[k];
  if(S.view==='tpl'&&S.tpl===t){LSNAP.tpl={obj:t,json};const by=$app.querySelector('#tplmain>.byline');if(by)by.outerHTML=byLine(t)}
  if(mixed&&S.view==='tpl'&&S.tpl===t)await rerender();
  toast('Template saved'+(TPM.held()?' on this device only. Tap the sync light to send it to your other devices':'')+(mixed?'. Changes from your other device were added':'')+(skip?`, but ${skip} item${skip===1?' has':'s have'} no name and ${skip===1?'was':'were'} left out. Name ${skip===1?'it':'them'} and save again.`:''));return true}
/* Legend of what the template editor understands (Jacob 2026-12-22). Keep it in step with FILL_RE/NAME_RE/fillRoom, PW (11c), isLead, citedCodes, tcBoxHTML and the keydown handler. */
const TPLKEYS=[
  ['Type these in a comment',[
    ['{room}','Fills in the section\'s name. Use lowercase and curly brackets.','The outlet in the {room} was loose','The outlet in the kitchen was loose'],
    ['{item}','Fills in the item\'s name, so two items can use the same comments.','The {item} had cracks','The front porch had cracks'],
    ['{row}','Fills in the name of the row the comment is under (the item\'s name if it is under no row).','The {row} did not work','The exhaust fan did not work'],
    ['[loose|damaged|missing]','You tap one word when you pick the comment. The | is Shift + \\ on a PC, or in the symbols on a phone keyboard.','The handrail was [loose|damaged|missing]','The handrail was loose'],
    ['{serial}','Filled in from the data plate, in this comment\'s own label and color. Also {model}, {brand}, {size}, {type}, {year}, {made} and {age}. With a ★ it still waits until the plate is read.','Serial number: {serial}. Made in {year}, {age}.','Serial number: 2214B07731. Made in 2014, about 12 years old.'],
    [':  at the end','Makes it a lead-in. Comments you pick after it print as bullets under it.','The gutters were:','The gutters were: • full of leaves • loose'],
    ['R311.7','A code number becomes a link to its chapter during the inspection, if the section has code links.']],
    'These work in an item\'s comments only, not in notes or always-in-report text. Don\'t put [ | ] choices in a ★ default comment: it is picked for you, so the app never asks.'],
  ['Buttons on a comment',[
    ['{ } Insert','Tap to put {room}, {item}, {row}, word choices, a list colon or data plate words in the comment without typing them.'],
    ['☆','Default: already picked on new reports, and always first in its row.'],
    ['☰ Lead-in','Same as ending the comment with a colon.'],
    ['↳ Follow-ons','Choose the comments that appear under a lead-in.'],
    ['Under:','Puts the comment under one option or row. A ★ default under one option prints only when that option is picked; under "Any type" it always prints.'],
    ['Aa','Color, highlight, bold and underline.'],
    ['Label buttons','Give the comment that label and its look.'],
    ['🔗 All sections','The comment is shared with other sections. A change here changes them all; tap it to keep a change in this section only.'],
    ['🔗 Share','Puts the whole item in other sections, or links it with another item of its section (Front Porch, Back Porch), and keeps them the same. On a phone it is under Copy/Move.'],
    ['🔗 Share only …','The same for one group in an item, such as Lights.']]],
  ['PC keyboard',[
    ['Ctrl + S','Save the template and keep editing.'],
    ['Ctrl + Z','Undo the last change. While you are typing in a box, it undoes the typing.'],
    ['Ctrl + Y','Put back what you undid.'],
    ['Ctrl + F','Go to a section\'s comment search.'],
    ['Esc','Close a box, or go back.'],
    ['?','Show this list (when you are not typing in a box).']],'',true]];
function showTplKeys(){const o=document.createElement('div');o.className='overlay';
  o.innerHTML=`<div class="dialog tplkeysdlg" role="dialog" aria-modal="true" aria-label="Template editor shortcuts"><b>Template editor shortcuts</b><div class="tkbody">${TPLKEYS.map(([h,L,note,kb])=>`<section${kb?' class="kbonly"':''}><h3>${esc(h)}</h3><dl>${L.map(([k,d,ex,out])=>`<dt><kbd>${esc(k)}</kbd></dt><dd>${esc(d)}${ex?`<div class="tkex"><span>${esc(ex)}</span><span>&#8594; <b>${esc(out)}</b></span></div>`:''}</dd>`).join('')}</dl>${note?`<div class="muted">${esc(note)}</div>`:''}</section>`).join('')}</div><button type="button" class="btn primary" data-x="ok">Close</button></div>`;
  o.addEventListener('click',e=>{if(e.target===o||e.target.closest('[data-x]'))o.remove()});document.body.appendChild(o);o.querySelector('[data-x]').focus({preventScroll:true})}
/* How one section opens in the report editor (Jacob 2026-12-23). The card that set every section at once is gone (Jacob 2026-12-27) */
const foldSeg=(a,on,si,L)=>`<div class="seg">${L.map(([v,l])=>`<button type="button" class="${on===v?'on':''}" aria-pressed="${on===v}" data-a="${a}" data-si="${si}" data-v="${v}">${l}</button>`).join('')}</div>`;
const foldOpts=(s,si)=>`<div class="foldopt"><span>Items start</span>${foldSeg('tfold',s.fold?1:0,si,[[0,'Open'],[1,'Minimized']])}</div><div class="foldopt"><span>&#128205; Location tags start</span>${foldSeg('tlocshow',s.locShow?1:0,si,[[0,'Hidden'],[1,'Showing']])}</div><div class="foldopt"><span>Material types</span>${foldSeg('tmathide',s.matHide||0,si,[[0,'Show'],[1,'Hide empty'],[2,'Hide all']])}</div><div class="foldopt"><span>&#128247; Remind me if there are no photos</span>${foldSeg('tphoff',s.phOff?1:0,si,[[0,'Yes'],[1,'No']])}</div><div class="foldopt"><span>&#128247; Section photos in the report</span>${foldSeg('tphuse',s.phUse||'',si,[['','Fill the page'],['2','2 pack, same page'],['6','6 pack, next page']])}</div>`;
/* ---------- Edit template opens in two steps (Jacob 2026-12-26) ----------
   The Master template has over 20,000 fields and buttons; drawing them all took 1.7 s on a phone. When a template is opened, the first sections are drawn
   right away and the others get only their bar; TLITE fills them in a moment later, the ones on the screen first. Any tap besides the top bar
   or a text box finishes them first, so everything else can count on the whole page. Every other redraw of the editor is complete at once. */
function tplSecHTML(t,s,si,lite){const shut=edShut(t).has(s.id),nc=s.items.reduce((a,i)=>a+(i.comments||[]).length,0);return `<div class="tplsec edsec${shut?' shut':''}${lite?' lite':''}" data-sid="${s.id}" style="--sc:${edCol(si)}"><button type="button" class="edsecno" data-a="edshut" data-sid="${s.id}" aria-expanded="${!shut}"><span class="grow">Section ${si+1} of ${t.sections.length}<span class="edsum"> &middot; ${esc(s.name)} &middot; ${s.items.length} item${s.items.length===1?'':'s'} &middot; ${nc} comment${nc===1?'':'s'}</span></span><span class="edcar">${shut?'&#9656; Open':'&#9662; Minimize'}</span></button>${lite?'<div class="edlite muted">Loading…</div>':tplSecBody(t,s,si)}</div>`}
function tplSecBody(t,s,si){return `
    <div class="tplitem edhead">${ptag('Section')}<input type="text" id="ts_${s.id}" data-tsec="${si}" value="${esc(s.name)}" style="font-weight:700"><button class="mini" data-a="tscopy" data-si="${si}" aria-label="Copy section to a template" title="Copy to template" style="width:auto;padding:0 8px;font-size:12px">Copy</button><button class="mini" data-a="tsup" data-si="${si}" aria-label="Move section up">&#8593;</button><button class="mini" data-a="tsdel" data-si="${si}" data-x2="this section" title="Tap twice to remove" aria-label="Delete section">&times;</button></div>
    <label class="muted" style="display:flex;flex-direction:row;flex-wrap:nowrap;gap:6px;align-items:center;font-size:13px;margin:-2px 0 4px 4px"><input type="checkbox" data-ttable="${si}" ${s.table?'checked':''}> Print as a table (item on the left, answer on the right)</label>
    <label class="f" style="font-size:13px;margin:0 0 4px 4px">&#128205; Location tags for this section (separate with commas, blank = ${LOC0.join(', ')})<input type="text" id="tsl_${s.id}" data-tsloc="${si}" value="${esc((s.locs||[]).join(', '))}" placeholder="${esc(LOC0.join(', '))}" style="font-size:14px"></label>
    ${t.id===RE_TPL?'':`<div class="foldbox"><b>In the report editor</b>${foldOpts(s,si)}</div>`}
    ${s.items.map((it,ii)=>tiHTML(s,si,it,ii)).join('')}
    <button class="btn small" data-a="tiadd" data-si="${si}">+ Add item</button>
    ${s.items.some(it=>(it.comments||[]).length)?`<input type="search" id="tsq_${s.id}" data-tsearch="${si}" placeholder="Search comments in ${esc(s.name)}" style="font-size:14px;padding:8px;margin-top:4px" aria-label="Search comments in this section"><div id="tsr_${si}" style="display:flex;flex-direction:column;gap:4px"></div>`:''}
    ${hpTplHTML(s,si)}
    <div class="row" style="gap:6px;margin:2px 0 4px"><button class="stylebtn" data-a="shsedit" data-si="${si}" data-k="hs" style="${s.hs?hsCSS(s.hs,''):''}">Aa Section heading${s.hs?'':' (default)'}</button>${s.hs?`<button class="mini" data-a="shsreset" data-si="${si}" data-k="hs" data-x2="this heading style" title="Tap twice to remove" aria-label="Use template heading style">&times;</button>`:''}
     <button class="stylebtn" data-a="shsedit" data-si="${si}" data-k="ihs" style="${s.ihs?hsCSS(s.ihs,''):''}">Aa Item headings${s.ihs?'':' (default)'}</button>${s.ihs?`<button class="mini" data-a="shsreset" data-si="${si}" data-k="ihs" data-x2="this heading style" title="Tap twice to remove" aria-label="Use template item heading style">&times;</button>`:''}</div>
    <details class="cmts" data-det="tlk_${s.id}"${OPEN.has('tlk_'+s.id)?' open':''}><summary>Code links (${(s.links||[]).length})</summary>
     <div class="muted" style="margin:4px 0">Links shown at the top of this section during an inspection. Tap one to open the code book page.</div>
     ${(s.links||[]).map((l,li)=>`<div class="tplitem" style="flex-wrap:wrap"><input type="text" id="tlt_${s.id}_${li}" data-tlk="${si}:${li}:t" value="${esc(l.t)}" placeholder="Label, e.g. Ch. 6 Wall Construction" style="flex:1 1 60%"><a class="mini" href="${esc(l.u)}" target="_blank" rel="noopener" aria-label="Open link" style="display:grid;place-items:center;text-decoration:none">&#8599;</a><button class="mini" data-a="tlkdel" data-si="${si}" data-li="${li}" data-x2="this link" title="Tap twice to remove" aria-label="Remove link">&times;</button>
       <input type="text" inputmode="url" autocapitalize="off" spellcheck="false" id="tlu_${s.id}_${li}" data-tlk="${si}:${li}:u" value="${esc(l.u)}" placeholder="https://…" style="flex:1 1 100%;font-size:13px"></div>`).join('')}
     <div class="row" style="margin-top:6px"><button class="btn small grow" data-a="tlkadd" data-si="${si}">+ Link</button><select class="grow" data-tlkch="${si}" aria-label="Add a code chapter"><option value="">+ Code chapter…</option>${Object.keys(CODE_CH).map(n=>`<option value="${n}">Ch. ${n} ${CODE_CH[n]}</option>`).join('')}</select></div></details>
    <details class="cmts" data-det="tin_${s.id}"${OPEN.has('tin_'+s.id)?' open':''}><summary>&#128221; Inspector notes${(s.inote||'').trim()?' ✓':''}</summary>
     <div class="muted" style="margin:4px 0">Only for you during the inspection. Never printed in the report. For example: which code year the GFCI rules changed.</div>
     <textarea id="tin_${s.id}" data-tinote="${si}" rows="4" placeholder="Notes for ${esc(s.name)}">${esc(s.inote||'')}</textarea></details>
    <details class="cmts" data-det="tref_${s.id}"${OPEN.has('tref_'+s.id)?' open':''}><summary>Always-in-report comments &amp; photos (${(s.refs||[]).length})</summary>
     <div class="muted" style="margin:6px 0 2px">Print these</div><div class="seg">${[['','Template default'],['top','Above the comments'],['bottom','Below the comments']].map(([v,l])=>`<button type="button" class="${(s.refsPos||'')===v?'on':''}" data-a="trpos" data-si="${si}" data-v="${v}">${l}</button>`).join('')}</div>
     <select data-trposi="${si}" style="margin-top:6px;font-size:14px" aria-label="Print next to an item"><option value="">Or print next to an item…</option>${s.items.filter(x=>x.name.trim()).map(x=>['before','after'].map(w=>`<option value="${w}:${esc(x.name)}"${s.refsPos===w+':'+x.name?' selected':''}>${w==='before'?'Above':'Below'} ${esc(x.name)}</option>`).join('')).join('')}</select>
     <div class="muted" style="margin:4px 0">These print in this section of every report, whatever the condition. Use them for general advice, e.g. "Having exterior lights on at night helps prevent trip hazards…". Add a photo, a comment, or both.</div>
     <div class="reftpl">${(s.refs||[]).map((r,ri)=>`<figure${r.pid?'':' style="grid-column:1/-1"'}>${r.pid?`<img alt="" src="${REFURL[r.pid]||''}">`:''}<button class="mini" data-a="trefdel" data-si="${si}" data-ri="${ri}" data-x2="this" title="Tap twice to remove" aria-label="Remove">&times;</button>
       <div class="seg" style="margin:4px 0;width:calc(100% - 44px)">${(r.pid?[['','Grid'],...ALIGNS]:ALIGNS).map(([v,l])=>`<button type="button" class="${(r.align||(r.pid?'':'left'))===v?'on':''}" data-a="trefal" data-si="${si}" data-ri="${ri}" data-v="${v}">${l}</button>`).join('')}</div>
       <select data-trefpos="${si}:${ri}" style="font-size:13px;padding:4px 6px;margin:4px 0;width:calc(100% - 44px)" aria-label="Where this prints"><option value="">Where: section setting</option><option value="top"${r.pos==='top'?' selected':''}>Top of section</option><option value="bottom"${r.pos==='bottom'?' selected':''}>Bottom of section</option>${s.items.filter(x=>x.name.trim()).map(x=>['before','after'].map(w=>`<option value="${w}:${esc(x.name)}"${r.pos===w+':'+x.name?' selected':''}>${w==='before'?'Above':'Below'} ${esc(x.name)}</option>`).join('')).join('')}</select>
       ${r.pid?`<textarea id="trc_${s.id}_${ri}" data-trc="${si}:${ri}" rows="2" placeholder="Caption (optional)" style="font-size:14px;padding:8px;min-height:0">${esc(r.caption||'')}</textarea>`:rteHTML(`sr:${si}:${ri}`,r.capR||plainRuns(r.caption),'padding-right:44px')}</figure>`).join('')}</div>
     <div class="row" style="margin-top:6px"><button class="btn small grow" data-a="trefaddtxt" data-si="${si}">+ Comment</button><label class="btn small grow" for="tref_${s.id}">+ Photos</label></div>
     <input type="file" id="tref_${s.id}" data-tref="${si}" accept="image/*" multiple hidden></details>`}
const TLITE={FIRST:3,want:false,tm:0,
  left:()=>S.view==='tpl'?[...$app.querySelectorAll('.edsec.lite')]:[],
  fill(el){const si=S.tpl.sections.findIndex(s=>s.id===el.dataset.sid),b=el.querySelector('.edlite');if(si<0||!b){el.classList.remove('lite');return}
    const s=S.tpl.sections[si];for(const i of s.items)i.comments=(i.comments||[]).map(cm);const tp=document.createElement('template');tp.innerHTML=tplSecBody(S.tpl,s,si);b.replaceWith(tp.content);el.classList.remove('lite');addMoveBtns(el);roleHide(el)},
  /* everything that is left, now */
  /* which items repeat in several sections takes a while to work out (0.2 s on a phone), so that card comes last */
  card(){const e=document.getElementById('shlite');if(e)e.outerHTML=shCard(S.tpl)},
  all(){clearTimeout(this.tm);this.tm=0;for(const el of this.left())this.fill(el);if(S.view==='tpl')this.card()},
  start(ms=60){clearTimeout(this.tm);this.tm=0;if(this.left().length||document.getElementById('shlite'))this.tm=setTimeout(()=>this.step(),ms)},
  step(){this.tm=0;const t0=performance.now();let L=this.left();while(L.length&&performance.now()-t0<20){const on=L.find(e=>{const r=e.getBoundingClientRect();return r.bottom>-200&&r.top<innerHeight*1.5});this.fill(on||L[0]);L=this.left()}
    /* the gaps, and the card in a turn of its own, let a tap in between */
    if(L.length)this.tm=setTimeout(()=>this.step(),40);else if(S.view==='tpl')this.tm=setTimeout(()=>{this.tm=0;if(S.view==='tpl'){this.card();tplNavSync()}},120)}};
/* a finger on the screen: wait with filling in, so the tap (Back, for example) is answered first */
document.addEventListener('pointerdown',()=>{if(TLITE.tm&&S.view==='tpl'){clearTimeout(TLITE.tm);TLITE.start(700)}},{capture:true,passive:true});
document.addEventListener('click',e=>{if(S.view!=='tpl'||!e.target.closest)return;if(e.target.closest('.top [data-a="back"]')){if(TLITE.tm){clearTimeout(TLITE.tm);TLITE.start(700)}return}if(e.target.closest('.top,.savebar,input[type="text"],textarea'))return;TLITE.all()},true);
function vTplEditSync(){const lite=TLITE.want&&!npHasTags(S.tpl.sections);TLITE.want=false;
  const t=S.tpl;for(const s of t.sections)for(const i of s.items)i.comments=(i.comments||[]).map(cm);shFlush();openFollow();
  return topbar('Edit template',t.name,'back',`<button class="iconbtn tplkeys" data-a="tplkeys" aria-label="Shortcuts" title="Shortcuts you can use in this editor"><b>?</b><span> Shortcuts</span></button><button class="iconbtn" data-a="tpljump" style="font-size:14px;font-weight:700;width:auto;padding:0 10px">Preview</button>`)+`<div class="wide2 tplw">${tplNavHTML(t)}<main id="tplmain">${byLine(t)}<div class="dzgrid tplgrid"><div class="dzctl" style="gap:12px">
  ${t.locked?`<div class="card"><div class="banner" style="margin:0"><b>&#128274; Locked master template.</b> It can't be changed, so it stays a clean master. Make a working copy to change and use, or unlock it to change the master.</div>
   <div class="row" style="margin-top:8px"><button class="btn primary grow" data-a="tplcopy">Make a working copy</button><button class="btn grow" data-a="tplunlock">Unlock</button></div>
   <div class="row" style="margin-top:6px"><button class="btn small grow" data-a="exword">Example Word</button><button class="btn small grow" data-a="expdf">Example PDF</button><button class="btn small grow" data-a="tsttpl">&#9654; Test inspection</button></div></div>`
   :t.masterId?`<div class="card"><div class="muted">Working copy of the master <b>${esc(S.tplMasterName||'template')}</b>. Change it freely. The master stays as it is.</div>
   <div class="row" style="margin-top:6px"><button class="btn small grow" data-a="tplpull">Add what's new in the master</button><button class="btn small grow" data-a="tplreset">Reset to the master</button></div></div>`:''}
  <fieldset ${t.locked?'disabled':''} style="border:0;padding:0;margin:0;min-width:0;display:flex;flex-direction:column;gap:12px">
  ${t.id===RE_TPL?`<div class="banner"><b>Re-inspection settings.</b> Everything here applies to re-inspection reports: tap Report design &amp; layout for colors, layout, pages and order. The overview text is in "Inspection overview page" ({date} becomes the original inspection date). The comments on "Each re-inspected item" are the status choices offered on every item.</div>`:''}
  <div class="card"><label class="f">Template name<input type="text" id="tpl_name" data-tplname value="${esc(t.name)}"></label>
   <button class="btn" data-a="design">Report design &amp; layout (page border, photo packs, colors, text size, preview)</button>
   ${(()=>{const n=alCount(t);return n&&!t.locked?`<div class="row" style="gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px"><span class="muted grow">${n} comment${n===1?' has':'s have'} no label</span><button class="btn small" data-a="autolbl">Fill in missing labels</button></div>`:''})()}
   <div class="row" style="gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px"><span class="muted grow">Example report with sample data, to check the design (not added to your inspections)</span><button class="btn small" data-a="exword">Example Word</button><button class="btn small" data-a="expdf">Example PDF</button><button class="btn small" data-a="tsttpl">&#9654; Test inspection</button></div>
   <div class="muted" style="margin-top:4px">Heading styles for the whole template (each section can have its own below)</div>
   <div class="row"><button class="stylebtn grow" data-a="hsedit" data-k="secHead" style="${(()=>{const D=designFrom(t),bg=barOf(D.secHead,D);return hsCSS(D.secHead,bg&&!isLight(bg)?'#fff':'')+(bg?`background:#${bg};`:'')})()}">Aa Section headings &amp; background${isBlankH(designFrom(t).secHead)?' (Blank)':''}</button><button class="stylebtn grow" data-a="hsedit" data-k="itemHead" style="${hsCSS(designFrom(t).itemHead,'')}">Aa Item headings</button></div></div>
  <details class="card cmts" data-det="tlbl"${OPEN.has('tlbl')?' open':''}><summary>Comment styles &amp; labels (${labelsOf(t).length} label${labelsOf(t).length===1?'':'s'})</summary><div style="display:flex;flex-direction:column;gap:8px;margin-top:6px">
   <div class="row" style="gap:8px;align-items:center;flex-wrap:wrap"><b class="grow">&#9733; Default comments</b><button class="stylebtn" style="${styleCSS(t.defStyle||{})}" data-a="tdefsty">Aa ${t.defStyle?'Change':'Pick a color'}</button></div>
   <div class="muted">Every &#9733; default comment (no defects found) in this template uses this color and style, in the app and in the report.${t.defStyle&&KCOL[t.defStyle.color]==='S'?' Green also counts the item as Satisfactory.':''}</div>
   ${(()=>{const D=designFrom(t);return `<div class="row" style="gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px;padding-top:10px;border-top:1px solid var(--line)"><b class="grow">Plain comments</b><button class="stylebtn" style="${styleCSS({color:D.cmtColor,hl:D.cmtHl,b:D.cmtB,u:D.cmtU})}" data-a="dzstyle">Aa Change</button></div>`})()}
   <div class="muted">Comments with no label and no color of their own print like this.</div>
   <div style="font-weight:700;margin-top:8px;padding-top:10px;border-top:1px solid var(--line)">Labels</div>
   <div class="muted">One list for every template. During an inspection, each comment has these buttons. One tap gives the comment that label's bold, underline, text color and highlight. Tap Aa to set the look. You can pick any color from the color wheel and save it to your colors.</div>
   ${alCount(t)&&!t.locked?`<button class="btn small" data-a="autolbl">Fill in missing labels (${alCount(t)} comment${alCount(t)===1?'':'s'} without one)</button>`:''}
   ${lblRowsHTML()}<div class="muted">These labels are the same in every template. Changes here save right away and show everywhere, also in Report settings.</div></div></details></fieldset>
  ${(()=>{const o=t.overview||{},ov=ovFrom(t),R=o.refs||[];return `<details class="card cmts" data-det="tov"${OPEN.has('tov')?' open':''}><summary>Inspection overview page (page 2)</summary><div style="display:flex;flex-direction:column;gap:8px;margin-top:6px">
   <div class="muted">Select words, then pick a font, a color, a highlight, B or U. For left, center or right, tap a line (or select several) and use the buttons above the box.</div>
   <label class="f">Overview page title<input type="text" data-dzt="ovTitle" value="${esc(designFrom(t).ovTitle||'')}" placeholder="Inspection Overview"></label>${LAL.titleBar('t',designFrom(t).ovTitleAl||'l')}
   <div class="f fld"><span>What a home inspection is</span>${rteHTML('intro',ov.introR)}</div>
   <label class="row" style="gap:8px;font-size:14px;align-items:center"><input type="checkbox" data-walk ${designFrom(t).walk?'checked':''}> Print the final walk-through note on page 2</label>
   ${designFrom(t).walk?`<div class="f fld"><span>Final walk-through note</span>${rteHTML('walkthrough',ov.walkR)}</div>`:''}
   ${o.intro!=null||o.walkthrough!=null?'<button class="linkbtn" data-a="tovreset">Use the standard text from Report settings instead</button>':'<div class="muted">Starts with the standard text from Report settings. Edit it here to give this template its own.</div>'}
   ${(REP.ovTypes||[]).length?`<div class="muted">Inspection types can replace this text: ${esc(REP.ovTypes.map(x=>x.name||'(no name)').join(', '))} (Report settings &gt; Overview page).</div>`:''}
   <b style="font-size:14px;margin-top:6px">Always-in-report comments &amp; photos</b><div class="muted" style="margin-top:-6px">Printed on the overview page of every report from this template.</div>
   <div class="reftpl">${R.map((r,ri)=>`<figure${r.pid?'':' style="grid-column:1/-1"'}>${r.pid?`<img alt="" src="${REFURL[r.pid]||''}">`:''}<button class="mini" data-a="orefdel" data-ri="${ri}" data-x2="this" title="Tap twice to remove" aria-label="Remove">&times;</button>
     ${r.pid?`<textarea id="orc_${ri}" data-orc="${ri}" rows="2" placeholder="Caption (optional)" style="font-size:14px;padding:8px;min-height:0">${esc(r.caption||'')}</textarea>`:rteHTML('or:'+ri,r.capR||plainRuns(r.caption),'padding-right:44px')}</figure>`).join('')}</div>
   <div class="row" style="margin-top:6px"><button class="btn small grow" data-a="orefaddtxt">+ Comment</button><label class="btn small grow" for="oref_in">+ Photos</label></div>
   <input type="file" id="oref_in" data-oref accept="image/*" multiple hidden></div></details>`})()}
  ${lite?'<details class="card cmts" id="shlite"><summary>&#128279; Shared comments</summary></details>':shCard(t)}
  ${npTplCard(t)}
  ${edColCard()}
  ${npHasTags(t.sections)?`<details class="card" data-det="npsecs"${OPEN.has('npsecs')?' open':''}><summary>The sections behind the NPMA-33 form (advanced)</summary><div class="muted">The NPMA-33 screen reads these. Change the buttons above instead; you rarely need this.</div>`:''}
  <div class="row edshutbar"><span class="muted grow">Tap a section's bar to minimize or open it.</span><button class="btn small" data-a="edshutall" data-v="1">&#9652; Minimize all</button><button class="btn small" data-a="edshutall" data-v="0">&#9662; Expand all</button></div>
  ${t.locked||t.id===RE_TPL?'':'<div class="row"><button type="button" class="btn grow" data-a="dupc">&#128269; Find repeated comments</button></div>'}
  ${t.sections.map((s,si)=>tplSecHTML(t,s,si,lite&&si>=TLITE.FIRST)).join('')}
  ${npHasTags(t.sections)?'</details>':''}
  <button class="btn block" data-a="tsadd">+ Add section</button>
  <div class="row"><button class="btn primary grow" data-a="tplsave">Save template</button><button class="btn grow" data-a="tpldup">Duplicate</button><button class="btn danger" data-a="tpldel">Delete</button></div>
  ${t.id===RE_TPL||t.masterId||t.locked?'':`<button class="btn block" data-a="tpllock">&#128274; Lock as a master template</button><div class="muted" style="margin-top:-6px">Saves it and locks it. Then make working copies to change and use.</div>`}</div>
  <div class="dzprev" id="tplprev"><h2>Report preview</h2><div class="muted" style="margin:0 2px 6px">Updates as you edit. Shows the first comment of each item as a sample.</div><div id="tplprevbody" style="max-height:calc(100*var(--vh) - 140px);overflow:auto;border-radius:6px">${S.tplPrev||''}</div></div></div></main></div>`;
}
async function vRepSet(raw){await refreshMLbl();const LB=uniLabels(),TPLS=(await DB.view('templates')).filter(t=>t.id!==RE_TPL).sort((a,b)=>a.name.localeCompare(b.name));
  const SL=REP.sumLbl||{},sumRow=(k,name,st)=>`<div class="row" style="align-items:center;gap:8px;flex-wrap:wrap"><span class="grow" style="${st||''};padding:6px 8px;border-radius:8px;font-weight:600;min-width:min-content;overflow-wrap:break-word">${esc(name).replace(/\//g,'/<wbr>')}</span><div class="seg" style="display:flex;flex-direction:row;min-width:220px"><button type="button" class="${SL[k]!==false?'on':''}" data-a="sumlbl" data-k="${esc(k)}" data-v="1" style="flex:1">Checked</button><button type="button" class="${SL[k]===false?'on':''}" data-a="sumlbl" data-k="${esc(k)}" data-v="0" style="flex:1">Unchecked</button></div></div>`;
  const f=(k,l,t='text')=>`<label class="f">${l}<input type="${t}" id="rs_${k}" data-rs="${k}" value="${esc(REP[k]||'')}"></label>`;
  const H=`
  <!--§logo--><div class="card" id="st-logo"><b>Company logo</b><div class="muted">Prints above the cover photo. Choose its size and the cover layout in Edit templates, then Report design &amp; layout.</div>
   <div class="row" style="align-items:center;gap:8px">${REP.logo?`<img src="${S.logoURL||''}" alt="Logo" style="max-height:60px;max-width:180px;background:#fff;border-radius:4px;padding:2px">`:''}<label class="btn small" for="logo_in">${REP.logo?'Change logo':'+ Add logo'}</label>${REP.logo?'<button class="btn small" data-a="logodel">Remove</button>':''}</div>
   <input type="file" id="logo_in" data-logo accept="image/*" hidden></div>
  <!--§biz--><div class="card" id="st-biz"><b>Your business</b>${f('company','Company name')}<div class="muted">Each inspector's name and license number are set under Inspectors, below.</div>
  <div class="grid2">${f('phone','Phone','tel')}${f('email','Email','email')}</div>${f('website','Website')}</div>
  <!--§delpin--><div class="card" id="st-delpin"><b>Delete PIN</b><div class="muted">Deleting an inspection, a booked job on the Schedule or a whole template asks for this PIN, on every device. Deleting a section inside an inspection does not.${REP.delPin?'':' No PIN yet: the first delete asks you to create one.'}</div>
   <div class="row">${REP.delPin?'<span class="muted" style="align-self:center">&#10003; PIN is set</span><button class="btn grow" data-a="delpinchg">Change PIN</button>'+(canSetPins()?'<button class="btn" data-a="delpinforgot">Forgot PIN?</button>':''):'<button class="btn grow primary" data-a="delpinnew">Create PIN</button>'}</div></div>
  <!--§labels--><div class="card" id="st-labels"><b>Comment labels</b><div class="muted">One list for every template. During an inspection, each comment has these buttons. One tap gives the comment that label's look. Tap Aa to set the look. Changes save right away.</div>
   <div style="display:flex;flex-direction:column;gap:8px;margin-top:6px">${lblRowsHTML()}</div></div>
  <!--§summary--><div class="card"><b>Summary: which comments start checked</b><div class="muted">On each report preview (View report), every comment in the summary has a checkbox. Here you choose how each label starts. You can still check or uncheck any comment on any inspection. Unchecked comments still print in their own section.</div>
   ${LB.map(l=>sumRow(l.k,l.name,styleCSS(l))).join('')}${sumRow('none','Comments with no label','')}
   <div class="row" style="align-items:center;gap:8px"><span class="grow" style="padding:6px 8px;font-weight:600">&#9733; Standard (default) comments</span><span class="muted">Never in the summary</span></div></div>
  <!--§overview--><div class="card" id="st-overview"><b>Overview page</b><div class="muted">Each report uses the first overview that fits: 1. one for its inspection type (below), 2. its template's own overview, 3. the standard overview.</div>
  <div style="font-weight:700;margin-top:6px">Standard overview</div><div class="muted" style="margin-top:-4px">Used by every template and inspection type that doesn't have its own. Tap a line, then left, center or right.</div>
  ${ovBox('rs:intro','What a home inspection is',LAL.rich(REP.intro,REP.introR))}
  ${ovBox('rs:walkthrough','Final walk-through note',LAL.rich(REP.walkthrough,REP.walkthroughR))}
  <div style="font-weight:700;margin-top:8px;padding-top:10px;border-top:1px solid var(--line)">Each template</div><div class="muted" style="margin-top:-4px">Tap Edit to give a template its own overview text, colors, title and always-in-report photos.</div>
  ${TPLS.map(t=>{const o=t.overview||{},own=o.intro!=null||o.walkthrough!=null||(o.refs||[]).length;return `<div class="row" style="align-items:center;gap:8px"><span class="grow" style="min-width:0"><b>${esc(t.name)}</b><br><span class="muted" style="font-size:13px">${esc(designFrom(t).ovOn===false?'Overview page turned off':(own?'Own overview':'Uses the standard overview')+' · title: '+(designFrom(t).ovTitle||'Inspection Overview'))}</span></span><button type="button" class="btn small" data-a="tplovedit" data-id="${esc(t.id)}">${t.locked?'View':'Edit'}</button></div>`}).join('')}
  <div style="font-weight:700;margin-top:8px;padding-top:10px;border-top:1px solid var(--line)">Inspection types</div><div class="muted" style="margin-top:-4px">For when one template is used for different kinds of inspections (for example buyer's, pre-listing or new construction). A report gets this overview when its job has one of the chosen services. Leave a box blank to use the template's text.</div>
  ${(REP.ovTypes||[]).map((a,k)=>`<div class="card" style="background:var(--surface-2)"><label class="f">Name<input type="text" data-ovt="${k}" data-ovf="name" value="${esc(a.name||'')}" placeholder="Pre-listing inspection"></label>
   <div class="f fld"><span>Use it for these services</span><div class="qchips">${OFF.services.map(x=>`<button type="button" class="qchip${(a.svcs||[]).includes(x.id)?' on':''}" data-a="ovtsvc" data-ix="${k}" data-sid="${x.id}">${esc(x.name||'(no name)')}</button>`).join('')||'<span class="muted">Add services under More &gt; Prices and services first.</span>'}</div>${(a.svcs||[]).length?'':'<div class="muted" style="color:var(--bad)">Pick at least one service, or no report will use it.</div>'}</div>
   <label class="f">Overview page title (blank = the template's title)<input type="text" data-ovt="${k}" data-ovf="title" value="${esc(a.title||'')}" placeholder="Pre-Listing Inspection Overview"></label>${LAL.titleBar(k,a.titleAl||'')}<div class="muted" style="margin-top:-4px">None picked = the same side as the template. Tap a picked one again to clear it.</div>
   ${ovBox(`ovt:${k}:intro`,'What a home inspection is (blank = the template\'s text)',LAL.rich(a.intro,a.introR))}
   ${ovBox(`ovt:${k}:walkthrough`,'Final walk-through note (blank = the template\'s text)',LAL.rich(a.walkthrough,a.walkthroughR))}
   <button type="button" class="btn danger" data-a="ovtdel" data-ix="${k}">Delete this overview</button></div>`).join('')}
  <button type="button" class="btn" data-a="ovtadd">+ Add an overview for an inspection type</button></div>
  <!--§npma-->${npFormsCard()}
  <!--§radon-->${rnSetCard()}
  <!--§mold-->${eqSetCard()}
  <!--§rc--><div class="card"><b>Receipts and invoices</b><div class="muted">Your logo, color, mailing address, how to pay, and any other text on every receipt.</div><button class="btn" data-a="o-rcset">Receipt design</button></div>
  `;
  if(raw)return H;
  return topbar('Report settings')+'<main><div class="muted">Comment labels, the summary and the overview page, for every report. Agreements have their own button under More &gt; Reports, Templates, &amp; Agreements. Company name, logo and the delete PIN are under More &gt; Company and people.</div>'+mgPick(H,['labels','summary','overview'])+'<button class="btn primary block" data-a="back">Done</button></main>'}
/* More > Final reports in Google Drive (office-wide switch, off by default) */
async function rptSetCard(){if(EMBEDDED)return '';const n=(await DB.pre('_rpq-')).length;
  return `<div class="card" id="st-pdf"><label style="display:flex;flex-direction:row;flex-wrap:nowrap;gap:10px;align-items:flex-start"><input type="checkbox" data-rptdrive ${RPT.on()?'checked':''} style="margin-top:3px"><span><b>&#128196; Keep final report PDFs in Google Drive</b><span class="muted" style="display:block">Each inspection gets an <b>Add the final PDF</b> button, and can hold more PDFs (radon, sewer scope, re-inspection). PDFs go to the folder <b>${esc(RPT.ROOT)}</b>, one folder per year, in the connected Google account, and stays there for good. Removing an old inspection's photos from a phone never removes its report. Only the PDF is kept, not the Word file, since the app can make the Word file again from the inspection. Same setting on every device.</span></span></label>
   ${RPT.on()?`${RPT.ready()?'':'<div class="banner">Connect Google first (Office settings, Google), or the PDFs can\'t go to Drive.</div>'}${n?`<div class="muted">${n} report${n===1?'':'s'} waiting on this device to go to Drive.</div>`:''}<button class="btn" data-a="reports">Find a past report</button>`:''}</div>`}
async function spaceCard(){let est='';try{const e=await navigator.storage.estimate();est=`This device is using about ${(e.usage/1048576).toFixed(0)} MB for the app. `}catch(e){}
  const d=ARCH.days(),opt=[[0,'Never (keep everything)'],[7,'After 7 days'],[14,'After 14 days'],[30,'After 30 days'],[60,'After 60 days'],[90,'After 90 days'],[180,'After 6 months']];
  return `<div class="card"><b>Space on this device</b><div class="muted">${est}Old inspections can live in Google Drive only, to save space on this phone. They download again when you tap them.${RPT.on()?' Their final report PDFs stay one tap away, without downloading the photos.':''}</div>
   <label class="f">Remove inspections from this device<select data-keepdays>${opt.map(([v,l])=>`<option value="${v}" ${d===v?'selected':''}>${l}</option>`).join('')}</select></label>
   <button class="btn" data-a="freeup">Free up space now${d?'':' (older than 30 days)'}</button>
   <div class="muted">Only inspections that are fully sent to Google are removed. Each phone and computer has its own setting. On the office PC we suggest: download other inspectors' inspections, remove after 6 months, and keep the automatic PC folder backup on, so the PC has the last 6 months, Google Drive has everything, and the backup folder has a full copy.</div>
   <label style="display:flex;flex-direction:row;flex-wrap:nowrap;gap:10px;align-items:flex-start;margin-top:10px"><input type="checkbox" data-allinsp ${OWN.all()?'checked':''} style="margin-top:3px"><span><b>Download other inspectors' inspections to this device</b><span class="muted" style="display:block">Off: only your own inspections and photos are kept here. Other inspectors' are listed on the home screen and download when you tap one. Turn on for the office PC. The calendar, jobs, templates and report settings always sync either way.</span></span></label>
   <div class="row" style="gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px"><span class="muted grow">Who are you on this device? ${localGet('myinsp')&&typeof inspById==='function'&&inspById(localGet('myinsp'))?'<b>'+esc(inspById(localGet('myinsp')).name)+'</b>':'Pick "This is me" under Inspectors in Office settings, so your phone and PC both know which inspections are yours.'}</span></div></div>`}
/* "How your data is kept" (Jacob 2026-12-18): says what THIS device really does right now, one line per kind of data */
async function keptCard(){const ok='&#9989;',no='&#9898;',warn='&#9888;&#65039;',L=[];const row=(i,t,d)=>L.push(`<div class="kprow"><span aria-hidden="true">${i}</span><div><b>${t}</b><div class="muted">${d}</div></div></div>`);
  let dir=null;try{dir=BK.can()?await BK.dir():null}catch(e){}const snaps=(await SNAP.brief()).length,days=ARCH.days();
  row(PERSIST.state==='no'?warn:ok,'On this device',`Everything you work on is saved on this device first, so the app works with no signal.${PERSIST.state==='no'?' This browser may clear it if the device runs low on space; install the app to protect it.':PERSIST.state==='yes'?' Protected from being cleared by the browser.':''}`);
  row(OG.on()?ok:no,'Schedule, jobs, clients and settings',OG.on()?`Synced through the company Google account${OG.acct()?' ('+esc(OG.acct())+')':''}, the same on every device.`:'Only on this device. Connect the company Google account to share them with other devices.');
  row(Sync.on()?ok:no,'Inspections and photos',Sync.on()?`Synced to Google Drive, so your other devices get them.${OWN.all()?' Other inspectors\' inspections are downloaded to this device too.':' Other inspectors\' inspections stay in Google Drive until you open one.'}`:'Only on this device. Turn on inspection sync to keep a copy in Google Drive.');
  if(Sync.on())row(days?ok:no,'Older inspections',days?`Your inspections not changed for ${days} days are removed from this device to save space and stay in Google Drive. They come back when you open one.`:'All kept on this device (no automatic clean-up).');
  row(RPT.on()?ok:no,'Final report PDFs',RPT.on()?`Saved in Google Drive in the “${esc(RPT.ROOT)}” folder, kept for good.`:'Not kept in Google Drive. Turn on "Keep final report PDFs in Google Drive" under Google and automations.');
  row(DBK.on()?ok:no,'Google Drive backup',DBK.on()?`On. A copy of your data (no photos) in the “${esc(DBK.FOLDER)}” folder, last saved ${agoText(DBK.last())}.`:'Off.');
  if(BK.can())row(dir?ok:no,'Backup folder on this computer',dir?`“${esc(dir.name)}”, with photos, last saved ${agoText(BKS.full()||BK.last())}.`:'Not chosen yet.');
  else row(BK.last()?(await BKS.photosAtRisk()?warn:ok):no,'Backup file on this phone',BK.last()?`Last saved ${BKS.lastText()}. ${await BKS.note()} Android needs a tap each time, so the home screen reminds you.`:'Never saved yet.');
  row(snaps?ok:no,'Restore points',`${snaps} cop${snaps===1?'y':'ies'} kept inside the app to undo a bad edit, every ${BK.mins()} minutes while you work.`);
  return `<div class="card"><b>How your data is kept on this device</b>${L.join('')}<div class="muted">Settings for these are on this page under Backups, and under Google and automations.</div></div>`}
async function bkCard(){const sel=(k,cur,opts,label)=>`<select data-bkset="${k}" aria-label="${label}" style="width:auto;padding:6px 8px">${opts.map(([v,l])=>`<option value="${v}" ${+cur===v?'selected':''}>${l}</option>`).join('')}</select>`;
  const dir=BK.can()?await BK.dir():null,snaps=await SNAP.brief();
  const nt=await BKS.note(),bkWhen=`<div class="muted" data-bkwhen style="margin-top:6px">Last file saved: <b>${BKS.lastText()}</b>. ${nt}</div>`;
  return `<div class="card" data-bkcard><b>Backups</b>
   <div class="row" style="gap:8px;align-items:center;flex-wrap:wrap"><span class="grow">Automatic backups every</span>${sel('bkint',BK.mins(),[[5,'5 minutes'],[10,'10 minutes'],[15,'15 minutes'],[30,'30 minutes'],[60,'1 hour'],[240,'4 hours'],[1440,'1 day']],'Backup interval')}</div>
   <div class="muted">Backups run while the app is open, and only when something changed.${BK.can()?' This covers the folder, Google Drive and restore points.':' On this phone that means the restore points below and Google Drive.'}</div>
   <div style="margin-top:6px;font-weight:600">${BK.can()?'Backup folder on this computer':'Backup file on this phone'}</div>
   ${BK.can()?(dir?`<div class="muted">Saving to “${esc(dir.name)}”. Last saved ${agoText(BKS.full()||BK.last())}. The file “field-inspector-backup latest.json” is updated each time, and one dated copy a day is kept for 14 days.</div>
     <div class="muted">Photos go in a “photos” folder inside it. Only new or changed photos are copied, so each backup stays quick.</div>
     <div class="row"><button class="btn grow" data-a="backup">Back up to the folder now</button><button class="btn" data-a="bkpick">Change folder</button><button class="btn" data-a="bkoff">Turn off</button></div>
     <button class="btn block" data-a="backupfile">Save one backup file</button>
     <button class="btn block" data-a="bkrestore">Restore from a backup folder…</button>`
     :`<div class="muted">Pick a folder once, for example in Documents or OneDrive, and the app saves to it automatically.</div>${bkWhen}<div class="row"><button class="btn grow primary" data-a="bkpick">Choose backup folder…</button><button class="btn" data-a="backup">Save a file now</button></div>
     <button class="btn block" data-a="bkrestore">Restore from a backup folder…</button>`)
   :`<div class="muted">Android needs a tap to save a file, so the home screen reminds you.</div>${bkWhen}
     <div class="row" style="gap:8px;align-items:center;flex-wrap:wrap"><span class="grow">Remind me after</span>${sel('bkrem',BK.remH(),[[1,'1 hour'],[4,'4 hours'],[8,'8 hours'],[24,'1 day'],[72,'3 days'],[168,'1 week']],'Reminder interval')}</div>
     <button class="btn block primary" data-a="backup">Save backup file</button>`}
   <label class="btn block" for="bkChkFile">Check a backup file</label><input type="file" id="bkChkFile" accept=".json,application/json" hidden>
   <div class="muted">Reads a backup file and tells you if it is complete, without restoring anything.</div>
   ${await BKPW.card()}
   <div style="margin-top:8px;font-weight:600">Google Drive backup</div>
   ${EMBEDDED?'<div class="muted">Works in the installed app.</div>':!Sync.cid()?`<div class="muted">Not set up yet. It needs a one-time Google setup on your PC (a Client ID). Once that is pasted here, tap Connect.</div>
     <div class="row"><input id="gbcid" placeholder="Google Client ID (ends in .apps.googleusercontent.com)" style="flex:1;min-width:0"><button class="btn" data-a="gbcid">Save</button></div>`
     :DBK.on()?`<div class="muted">On. Saves your data (no photos, so it stays small) to the “${DBK.FOLDER}” folder in your Google Drive. ${Sync.on()?'Photos are kept in Google Drive by sync.':'<b>Turn on sync so photos are kept in Google Drive too.</b>'} Last saved ${agoText(DBK.last())}.${DBK.token()?'':' Signed out, tap Sign in to continue.'}</div>
     <div class="row">${DBK.token()?'<button class="btn grow" data-a="gbnow">Back up to Drive now</button>':'<button class="btn grow primary" data-a="gbconnect">Sign in</button>'}<button class="btn" data-a="gboff">Turn off</button></div>`
     :`<div class="muted">Saves a backup of your data (no photos, so it stays small) to a “${DBK.FOLDER}” folder in your own Google Drive. ${Sync.on()?"Photos are kept in Google Drive by sync.":"Photos go to Google Drive only while photo sync is on."}</div><button class="btn block" data-a="gbconnect">Connect Google Drive</button>`}
   <details style="margin-top:8px"><summary style="font-weight:600;cursor:pointer">Restore points (${snaps.length})</summary>
    <div class="muted">Copies of your inspections and templates kept inside the app, so you can undo a bad edit or a lost inspection. Photos removed since then come back from Recently deleted for 30 days. To go back on one inspection only, open it and tap History. Clearing the browser's data removes these too.</div>
    ${snaps.length?snaps.map(r=>`<div class="row" style="gap:8px;align-items:center;border-top:1px solid var(--line);padding:6px 0"><span class="grow">${whenText(r.t)}<span class="muted" style="display:block">${r.ni} inspections, ${r.nt} templates${r.why?' · '+esc(r.why):''}</span></span><button class="btn small" data-a="snaprestore" data-id="${r.id}">Restore</button></div>`).join(''):'<div class="muted">None yet. The first one is made after your next change.</div>'}
   </details></div>`}
/* Home screen warnings: data could be cleared, storage almost full, Drive items that could not be read */
/* Tech fix 6: the app is made for Chrome and Edge (Android, Windows). Other browsers get a notice once per device. */
const odd=()=>{const u=navigator.userAgent;return /Firefox|FxiOS/.test(u)||/iPhone|iPad|iPod/.test(u)||(/Safari\//.test(u)&&!/Chrome\/|Chromium|Edg\//.test(u))||/Macintosh/.test(u)&&navigator.maxTouchPoints>1};
function browserBanner(){if(EMBEDDED||!odd()||localGet('brok'))return '';
  return `<div class="banner" role="note"><b>Use Chrome or Edge for Field Inspector.</b> This browser can't do some things the app needs, such as backups to a PC folder and saving photos reliably offline. <button class="linkbtn" data-a="brok">OK, hide this</button></div>`}
async function safeBanner(){if(EMBEDDED)return '';let h='';
  if(PERSIST.state==='no'&&(+localGet('persistx')||0)<Date.now())h+=`<div class="banner row" style="gap:8px"><span class="grow"><b>This phone could clear the app's saved work</b> if it runs low on space. Install the app (Chrome menu &#8942;, then Add to Home screen or Install app) and open it from that icon, then tap Check again.</span><span class="row" style="gap:6px"><button class="btn small primary" data-a="persistchk">Check again</button><button class="btn small" data-a="persistx">Later</button></span></div>`;
  if(DRIVEQ.warn())h+=`<div class="banner row${DRIVEQ.pct()>=90?' bad':''}" style="gap:8px"><span class="grow"><b>Google Drive is ${DRIVEQ.pct()>=90?'almost out of space':DRIVEQ.pct()>=80?'getting full':'filling up'}.</b> ${DRIVEQ.text()} When it is full, sync, backups and report PDFs stop. Delete old files in Drive or buy more Google storage.</span><a class="btn small primary" href="https://drive.google.com/settings/storage" target="_blank" rel="noopener">Drive storage</a></div>`;
  if(SPACE.pct()>=80)h+=`<div class="banner row${SPACE.pct()>=90?' bad':''}" style="gap:8px"><span class="grow"><b>${SPACE.pct()>=90?'Almost out of space. ':''}Storage for the app on this device is ${SPACE.pct()}% full</b> (${mb(SPACE.u)} of ${mb(SPACE.q)}). When it is full, new photos and changes can't be saved.</span><button class="btn small primary" data-a="menu">Free up space</button></div>`;
  const nb=await BADF.n();if(nb)h+=`<div class="banner row" style="gap:8px"><span class="grow">${nb} item${nb===1?'':'s'} in Google Drive could not be read, so ${nb===1?'it was':'they were'} skipped. Everything else syncs.</span><button class="btn small" data-a="menu">Details</button></div>`;
  return h}
/* More: storage bar, protection, Recently deleted, unreadable items */
async function safeCard(){/* can take a quarter second with a full archive: then the last reading is shown */await Promise.race([SPACE.check(),wait(SPACE.q?60:5000)]);const p=SPACE.pct(),bin=await BIN.all(),bn=bin.filter(r=>r.s!=='photos').length,bad=await BADF.map(),bk=Object.entries(bad);
  return `<div class="card"><b>Data safety on this device</b>
   <div class="row" style="gap:8px;align-items:center;flex-wrap:nowrap"><span class="grow">Storage used by the app</span><b>${SPACE.q?p+'%':'?'}</b></div>
   <div class="prog spacebar${p>=80?' full':''}" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100" aria-label="Storage used"><i style="width:${Math.max(2,p)}%"></i></div>
   <div class="muted">${SPACE.q?`${mb(SPACE.u)} of the ${mb(SPACE.q)} this browser lets the app use. `:''}${p>=80?'<b>Almost full.</b> Remove old inspections from this device below, empty Recently deleted, or delete photos and videos from the phone.':'You get a warning on the home screen at 80%, and a red one at 90%.'}</div>
   <div style="margin-top:6px">${PERSIST.state==='yes'?'&#9989; <b>Protected.</b> The browser will not clear the app\'s saved work when the device is low on space.'
     :PERSIST.state==='no'?'&#9888;&#65039; <b>Not protected.</b> When the device is low on space, the browser may clear the app\'s saved work. Install the app (Chrome menu &#8942;, Add to Home screen or Install app) and open it from that icon, then tap Check again.<div class="row" style="margin-top:6px"><button class="btn small" data-a="persistchk">Check again</button></div>'
     :'Protection status is not available in this browser.'}</div>
   ${DRIVEQ.get()?`<div style="margin-top:8px"><b>Google Drive</b></div><div class="prog spacebar${DRIVEQ.pct()>=80?' full':''}" aria-label="Google Drive used"><i style="width:${Math.max(2,DRIVEQ.pct())}%"></i></div>
     <div class="muted">${DRIVEQ.text()} Checked ${agoText(DRIVEQ.get().t)}. You get a warning on the home screen at 80%, a red one at 90%, and one when it will be full within 2 months.</div>`:Sync.on()||OG.on()||DBK.on()?'<div class="muted" style="margin-top:8px">Google Drive space is checked after the next sync.</div>':''}
   <button class="btn block" data-a="bin" style="margin-top:8px">&#128465;&#65039; Recently deleted (${bn})</button>
   ${bk.length?`<details style="margin-top:6px" open><summary style="font-weight:600;cursor:pointer">Items in Google Drive that could not be read (${bk.length})</summary>
     <div class="muted">The copy in Google Drive is damaged or incomplete, so sync skipped it and kept going. Your copy on this device is not touched. If the item is fine on another device, change anything in it there and the good copy replaces the damaged one.</div>
     ${bk.map(([k,v])=>`<div class="muted" style="border-top:1px solid var(--line);padding:4px 0">${esc(BIN.KIND[k.replace(/^o\//,'').split('/')[0]]||k.split('/')[0])} ${esc(k.split('/').pop())} · ${esc(v.why||'')} · ${whenText(v.t)}</div>`).join('')}
     <button class="btn small" data-a="badfclr">Try them again</button></details>`:''}</div>`}
/* Recently deleted */
/* ---------- Devices list (sync fix 2): each device leaves a small marker in the app's Drive folder after it syncs ---------- */
const gapi=(path,o)=>OG.on()?OG.api('https://www.googleapis.com/'+path,o):Sync.api(path,o);
const DEV={last:0,
  ok(){return !EMBEDDED&&navigator.onLine&&(OG.on()?!!OG.token():Sync.on()&&!!Sync.token())},
  props(){let w='';try{w=WHO()}catch(e){}return {fiDev:'1',id:devId(),n:devLabel().slice(0,60),w:(w==='Unnamed device'?'':w).slice(0,60),s:String(Date.now()),o:localGet('opass')||'',t:/Windows/.test(navigator.userAgent)&&navigator.maxTouchPoints>0?'1':'',i:localGet('mestaff')?'':localGet('myinsp')||'',v:String(APP_BUILD.v),q:String(Sync.waiting||0)}},
  async beat(force){if(!this.ok()||(!force&&Date.now()-this.last<10*60e3))return;this.last=Date.now();const P=this.props(),fid=localGet('devfid');
    try{if(fid){const r=await gapi('drive/v3/files/'+fid,{method:'PATCH',body:JSON.stringify({appProperties:P}),headers:{'Content-Type':'application/json'}}).catch(e=>{if(/404/.test(e.message))return null;throw e});if(r)return}
      const j=await (await gapi('drive/v3/files?fields=id',{method:'POST',body:JSON.stringify({name:'dev/'+devId()+'.json',parents:['appDataFolder'],appProperties:P}),headers:{'Content-Type':'application/json'}})).json();if(j.id)localSet('devfid',j.id)}
    catch(e){console.warn('device marker',e)}},
  cache(){try{return JSON.parse(localGet('devcache')||'[]')}catch(e){return []}},
  async list(){if(!this.ok())return this.cache();
    const j=await (await gapi('drive/v3/files?spaces=appDataFolder&pageSize=200&fields=files(id,appProperties)&q='+encodeURIComponent("appProperties has { key='fiDev' and value='1' }"))).json();
    const L=(j.files||[]).map(f=>({fid:f.id,...(f.appProperties||{})})).sort((a,b)=>(+b.s||0)-(+a.s||0));localSet('devcache',JSON.stringify(L));localSet('devcacheT',String(Date.now()));return L},
  async rm(fid){await gapi('drive/v3/files/'+fid,{method:'DELETE'});localSet('devcache',JSON.stringify(this.cache().filter(x=>x.fid!==fid)))}};
/* ---------- Missing-photo check (sync fix 4): photos an inspection uses that are neither here nor in Google Drive ---------- */
const PHCHK={
  async html(i){try{if(!Sync.on()||!i||i.example||i.test)return '';const st=await DB.get('settings','_gidx');if(!st||!st.full)return '';
    const inDrive=new Set(Object.values(st.map).map(v=>v.n)),loc=new Set(((await PHM.all())||[]).map(r=>r.p));
    const miss=[...inspPhotoIds(i)].filter(p=>!loc.has(p)&&!inDrive.has('photos/'+p));if(!miss.length)return '';
    const who=i._by?byText(i._by):'',d=who&&DEV.cache().find(x=>[x.w,x.n].filter(Boolean).join(' · ')===who);
    return `<div class="banner" role="note"><b>${miss.length} photo${miss.length===1?' has':'s have'}n't reached Google Drive yet.</b> ${miss.length===1?'It is':'They are'} only on the device that added ${miss.length===1?'it':'them'}${who?`, most likely <b>${esc(who)}</b>${d?` (last synced ${esc(whenText(+d.s))})`:''}`:''}. That device sends ${miss.length===1?'it':'them'} by itself the next time it syncs with signal.</div>`}catch(e){console.warn('photo check',e);return ''}}};
/* ---------- Weekly check (sync fix 5): compares this device with Google Drive, and fixes what it can ---------- */
const CHECK={busy:false,
  last(){try{return JSON.parse(localGet('chk')||'null')}catch(e){return null}},
  async run(){if(this.busy||!Sync.on()||!navigator.onLine||!Sync.token())return null;this.busy=true;
    try{await idxStale('_gidx');const files=await Sync.list(),names=new Map(files.map(f=>[f.name,f])),T=((await DB.get('settings','_tomb'))||{}).map||{},arch=await ARCH.map();
      let up=0,here=0,ph=0;const skip=r=>String(r.id).startsWith('_')||String(r.id).startsWith('tmpex')||r.example;
      /* a) marked as sent, but not in Drive: send again */
      for(const s0 of ['templates','inspections'])for(const r of await DB.all(s0)){if(skip(r))continue;if(r._base!==undefined&&Sync.stamp(r)===r._base&&!names.has(s0+'/'+r.id)&&!T[s0+'/'+r.id]){delete r._base;await DB.put(s0,r,true);up++}}
      for(const m of (await PHM.all())||[]){if(m.x||String(m.p).startsWith('tmpex'))continue;if(m.b!==undefined&&m.s===m.b&&!names.has('photos/'+m.p)&&!T['photos/'+m.p]){const r=await DB.get('photos',m.p);if(r){delete r._base;await DB.put('photos',r,true);up++}}}
      /* b) in Drive, should be here, but isn't: fetch it */
      const locI=new Set((await DB.all('inspections')).map(x=>x.id)),locT=new Set((await DB.all('templates')).map(x=>x.id)),locP=new Set(((await PHM.all())||[]).map(r=>r.p));
      for(const [n,f] of names){const [s0,id]=[n.slice(0,n.indexOf('/')),n.slice(n.indexOf('/')+1)];const p=f.appProperties||{};if(T[n]||(s0==='inspections'&&+p.u<=FRESH.at(T,s0)))continue;
        if(s0==='templates'&&!locT.has(id))here++;
        else if(s0==='inspections'&&!locI.has(id)&&!arch[id]&&(OWN.all()||OWN.mine(p.own,p.i,id,p.t)))here++}
      for(const i of await DB.all('inspections'))for(const pid of inspPhotoIds(i))if(!locP.has(pid)&&names.has('photos/'+pid))ph++;
      const f=FPR.get(),res={t:Date.now(),up,here,ph,fn:f.n||0,fbad:f.bad||0,files:files.length};localSet('chk',JSON.stringify(res));
      if(up||here||ph){console.warn('sync check',JSON.stringify(res));Sync.soon(800)}return res}
    finally{this.busy=false}},
  auto(){const l=this.last();if(!l||Date.now()-l.t>7*864e5)this.run().then(r=>{if(r&&(r.up||r.here||r.ph))toast(`Weekly sync check: ${r.up+r.here+r.ph} item${r.up+r.here+r.ph===1?'':'s'} out of step, now being fixed.`)}).catch(e=>console.warn('sync check',e))},
  text(r){if(!r)return 'Not run yet on this device.';const n=r.up+r.here+r.ph;
    return `${esc(whenText(r.t))}: ${n?`${n} item${n===1?'':'s'} out of step (${[r.up?r.up+' sent again to Drive':'',r.here?r.here+' downloaded from Drive':'',r.ph?r.ph+' photo'+(r.ph===1?'':'s')+' downloaded':''].filter(Boolean).join(', ')})`:'everything matches Google Drive'} · ${r.files} files checked`}};
async function vDevices(){let L=DEV.cache(),err='';try{L=await DEV.list()}catch(e){err=errPlain(e)}const me=devId(),c=CHECK.last(),f=FPR.get(),old=x=>Date.now()-(+x.s||0)>2*864e5;
  return topbar('Devices and sync check')+`<main>
   <div class="card"><b>This device</b><div class="muted">Shows up to others as <b>${esc([byTag().p,devLabel()].filter(Boolean).join(' · '))}</b>. Every change made here is marked with this name.</div><button class="btn" data-a="devname">Rename this device</button></div>
   <h2>Phones and computers</h2>
   ${!DEV.ok()&&!L.length?'<div class="empty">Connect Google sync to see every device.</div>':''}${err?`<div class="anwarn">${esc(err)}</div>`:''}
   ${L.length?`<div class="list">${L.map(x=>`<div class="li" style="cursor:default;flex-wrap:wrap"><span class="grow"><b>${esc([x.w,x.n].filter(Boolean).join(' · ')||'Device')}</b>${x.id===me?' <span class="pill ok">this device</span>':''}<br>
     <span class="muted" ${old(x)?'style="color:var(--warn)"':''}>Last synced ${esc(whenText(+x.s||0))}${+x.q?` · <b>${esc(x.q)} change${+x.q===1?'':'s'} not sent</b>`:''} · version ${esc(x.v||'?')}</span></span>
     ${x.id!==me&&canSetPins()?`<button class="btn small" data-a="devrm" data-fid="${esc(x.fid)}" aria-label="Remove from list">Remove</button>`:''}</div>`).join('')}</div>
     <div class="muted">Orange means more than 2 days since that device last synced. Open the app there with signal so its work reaches everyone.</div>`:''}
   <h2>Sync check</h2>
   <div class="card"><div class="muted">Compares this device with Google Drive: anything marked as sent but missing in Drive is sent again, and anything missing here is downloaded. Runs by itself once a week.</div>
    <div style="margin:6px 0"><b>Last check:</b> ${CHECK.text(c)}</div>
    <div class="muted">File fingerprints: ${f.n||0} files checked on upload and download${f.bad?`, <b>${f.bad} arrived damaged and were sent again</b>`:', all arrived intact'}.</div>
    <button class="btn primary" data-a="chknow" ${Sync.on()?'':'disabled'}>Check now</button></div></main>`}
async function vErrLog(){const L=ERRLOG.get().slice().reverse();
  return topbar('Error log')+`<main>
   <div class="muted">Problems the app ran into on this device, newest first (last ${ERRLOG.MAX}). Kept only here and never sent anywhere. If something goes wrong, tap Copy and paste it into a message.</div>
   <div class="row" style="gap:8px"><button class="btn grow primary" data-a="errcopy"${L.length?'':' disabled'}>Copy error log</button><button class="btn grow" data-a="errclear"${L.length?'':' disabled'}>Clear</button></div>
   ${L.length?`<div class="list">${L.map(e=>`<div class="li" style="cursor:default;display:block"><div class="muted">${esc(new Date(e.t).toLocaleString([],{dateStyle:'medium',timeStyle:'short'}))} · ${esc(e.k)}${e.w?' · '+esc(e.w):''}${e.n>1?' · ×'+e.n:''}</div><div style="white-space:pre-wrap;word-break:break-word;font-size:.9em">${esc(e.m)}</div></div>`).join('')}</div>`:'<div class="empty">No problems logged.</div>'}
  </main>`}
async function vBin(){const all=(await BIN.all()).sort((a,b)=>b.t-a.t),L=all.filter(r=>r.s!=='photos'),ph=all.filter(r=>r.s==='photos');
  const sz=ph.reduce((a,r)=>a+((r.rec&&r.rec.blob&&r.rec.blob.size)||0),0),left=r=>Math.max(0,BIN.DAYS-Math.floor((Date.now()-r.t)/864e5));
  return topbar('Recently deleted')+`<main>
   <div class="muted">Things deleted on this device, or on another device and then synced here, are kept here for ${BIN.DAYS} days with their photos. Restoring one puts it back on every device.</div>
   ${L.length?`<div class="list">${L.map(r=>`<div class="li" style="cursor:default"><div class="grow"><div class="t">${esc(BIN.KIND[r.s]||r.s)}: ${esc(BIN.name(r))}</div><div class="muted">${r.by==='merge'?'Changed on two devices, this copy was kept':'Deleted'} ${whenText(r.t)}${r.by==='sync'?' on another device':''} · ${left(r)} day${left(r)===1?'':'s'} left</div></div>
     <div class="row" style="gap:6px;flex-wrap:nowrap"><button class="btn small primary" data-a="binrest" data-id="${esc(r.id)}">Restore</button><button class="btn small" data-a="bindrop" data-id="${esc(r.id)}" data-x2="this for good" title="Tap twice to remove" aria-label="Delete for good">&#10005;</button></div></div>`).join('')}</div>`
     :'<div class="empty">Nothing deleted in the last 30 days.</div>'}
   ${ph.length?`<div class="muted">Also kept: ${ph.length} removed photo${ph.length===1?'':'s'} (${mb(sz)}). They come back when you restore their inspection or an earlier version of it (inspection, History).</div>`:''}
   ${all.length?'<button class="btn danger" data-a="binempty">Empty now (frees space)</button>':''}</main>`}
/* An inspection's earlier versions, from the restore points */
async function vIHist(){const i=S.insp,cur=JSON.stringify(i.sections)+JSON.stringify(i.info);const seen=new Set([cur]),rows=[];
  for(const r of await SNAP.list()){const v=(r.inspections||[]).find(x=>x.id===i.id);if(!v)continue;const k=JSON.stringify(v.sections)+JSON.stringify(v.info);if(seen.has(k))continue;seen.add(k);rows.push({r,v})}
  const nNow=inspPhotoIds(i).size,keys=new Set(await photoKeysAll()),binK=new Set((await BIN.all()).filter(x=>x.s==='photos').map(x=>x.rid));
  return topbar('History',i.info.address||'')+`<main>
   <div class="muted">Earlier saved versions of this inspection on this device. A version is kept every ${BK.mins()} minutes while you work (about the last ${Math.round(BK.mins()*12/60)||1} hours), plus one a day for a week. Restoring one saves the current version first, so you can undo.</div>
   ${rows.length?`<div class="list">${rows.map(({r,v})=>{const st=stats(v),ids=[...inspPhotoIds(v)],n=ids.length,gone=ids.filter(p=>!keys.has(p)&&!binK.has(p)).length,d=n-nNow;
     return `<div class="li" style="cursor:default"><div class="grow"><div class="t">${whenText(r.t)}</div><div class="muted">${st.done} of ${st.total} items done · ${n} photo${n===1?'':'s'}${d?` (${d>0?d+' more':-d+' fewer'} than now)`:''}${gone?` · ${gone} photo${gone===1?' is':'s are'} gone for good`:''}${r.why?' · '+esc(r.why):''}</div></div>
       <button class="btn small" data-a="ihrest" data-id="${esc(r.id)}">Restore</button></div>`}).join('')}</div>`
     :'<div class="empty">No earlier versions yet. One is saved after your next change.</div>'}</main>`}
