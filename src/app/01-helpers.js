/* App display size (per device): scales icons, menus, buttons and boxes. Reports are not affected. */
/* App colors (per device): light/dark mode and a color theme for buttons and the top bar. Reports are not affected. */
const THEMES=[['blue','Blue','#1f5fa8','#16324f'],['green','Green','#2e7d4f','#1b3d2a'],['teal','Teal','#00796b','#103d38'],['red','Red','#b3261e','#4a1512'],['orange','Orange','#c25e00','#4a2a0c'],['purple','Purple','#6a3fa0','#2e1f47'],['brown','Brown','#6d4c41','#3a2a24'],['slate','Gray','#4f5d6b','#263038']];
const hx=h=>{h=h.replace('#','');return [0,2,4].map(i=>parseInt(h.substr(i,2),16))},xh=a=>'#'+a.map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join(''),mixC=(c,t,k)=>{const a=hx(c),b=hx(t);return xh(a.map((v,i)=>v+(b[i]-v)*k))};
const uiMode=()=>{try{return localStorage.getItem('fi_'+'uimode')||'outdoor'}catch(e){return 'outdoor'}},uiTheme=()=>{try{return localStorage.getItem('fi_'+'uitheme')||'blue'}catch(e){return 'blue'}};
const themeCols=()=>{const t=uiTheme(),p=THEMES.find(x=>x[0]===t);if(p)return {a:p[2],b:p[3]};if(/^#[0-9a-f]{6}$/i.test(t))return {a:t,b:mixC(t,'#000000',.6)};return {a:THEMES[0][2],b:THEMES[0][3]}};
/* Picked-comment look in the comment list, per device (Jacob 2026-12-13) */
const SELSTY=[['box','Check boxes','A box beside every comment, checked when picked'],['ring','Check + ring','A check mark and a thick ring around it'],['dim','Fade the rest','Check + ring, and the comments you did not pick fade out'],['bar','Thin bar (old)','A thin blue bar on the left, as before']];
const selSty=()=>{const v=(()=>{try{return localStorage.getItem('fi_'+'selsty')}catch(e){return null}})();return SELSTY.some(x=>x[0]===v)?v:'box'};
const cmtTrue=()=>{try{return localStorage.getItem('fi_'+'cmttrue')!=='0'}catch(e){return true}};
/* Rainbow colors below the section (Jacob 2026-12-22), each on its own, per device: rbi items, rbr rows, rbc comments. Shown by CSS from data-rbi / data-rbr / data-rbc on <html>.
   rbh = Home and More (05c-home-more-rainbow.js), on unless turned off. */
const RBK=['rbi','rbr','rbc','rbh'],rbOn=k=>{try{const v=localStorage.getItem('fi_'+k);return v===null?k==='rbh':v==='1'}catch(e){return false}};
const applyTheme=()=>{const r=document.documentElement,m=uiMode();r.setAttribute('data-cmtc',cmtTrue()?'true':'soft');r.setAttribute('data-selsty',selSty());for(const k of RBK)r.toggleAttribute('data-'+k,rbOn(k));if(m==='auto')r.removeAttribute('data-theme');else r.setAttribute('data-theme',m==='outdoor'?'light':m);r.toggleAttribute('data-hc',m==='outdoor');
  const {a,b}=themeCols(),da=mixC(a,'#ffffff',.38),db=mixC(a,'#000000',.78),dk=`--accent:${da};--accent-ink:#0b1622;--bar:${db}`;
  let el=document.getElementById('uitheme');if(!el){el=document.createElement('style');el.id='uitheme';document.head.appendChild(el)}
  el.textContent=`html:root{--accent:${a};--bar:${b}}@media (prefers-color-scheme: dark){html:root:not([data-theme="light"]){${dk}}}html:root[data-theme="dark"]{${dk}}html:root[data-hc]{--accent:${uiTheme()==='blue'?'#0f4c92':mixC(a,'#000000',.2)}}`;/* Outdoor: the picked color, a little darker */
  let mt=document.querySelector('meta[name="theme-color"]');if(mt)mt.content=b;try{localStorage.setItem('fi_'+'barc',b)}catch(e){}/* for the opening screen in 00-page.html */};
applyTheme();
const UIZ=[80,90,100,110,120,135,150];const uiZoom=()=>{let z=100;try{z=+localStorage.getItem('fi_'+'uizoom')||100}catch(e){}return z};const applyZoom=()=>{const e=document.documentElement,z=uiZoom()/100;e.style.zoom=z;e.style.setProperty('--uz',z);boxFit()};
/* Pop-up boxes sit in the part of the screen that shows, above the on-screen keyboard (.overlay uses --kbt, --kbb, --kbl and --kbr) */
const boxFit=()=>{const v=window.visualViewport,e=document.documentElement;if(!v)return;const z=uiZoom()/100,on=Math.abs(v.scale-1)<.02,set=(k,n)=>e.style.setProperty(k,(on&&n>1?n/z:0)+'px');
  set('--kbt',v.offsetTop);set('--kbb',innerHeight-v.height-v.offsetTop);set('--kbl',v.offsetLeft);const r=innerWidth-v.width-v.offsetLeft;set('--kbr',r>20?r:0)/* under 20 is just a PC scroll bar */};
addEventListener('resize',boxFit);
if(window.visualViewport)for(const k of ['resize','scroll'])visualViewport.addEventListener(k,boxFit);
applyZoom();
(()=>{
'use strict';
const RATINGS=[
  {k:'S',short:'S',label:'Satisfactory',cls:'ok'},
  {k:'M',short:'M',label:'Maintenance',cls:'warn'},
  {k:'D',short:'D',label:'Defect',cls:'bad'},
  {k:'NI',short:'NI',label:'Not inspected',cls:'na'},
  {k:'NP',short:'NP',label:'Not present',cls:'na'}];
const RMAP=Object.fromEntries(RATINGS.map(r=>[r.k,r]));
/* Buttons on each item: only Not inspected and Not present. Satisfactory, Maintenance and Defect come from comment colors. */
/* Not inspected / Not present buttons were removed (Jacob writes it as comment text). An older item that has one still shows it, so it can be tapped off. */
const RBTN=RATINGS.filter(r=>r.k==='NI'||r.k==='NP');
const RSHOW=st=>RATINGS.filter(r=>!(r.k==='NI'||r.k==='NP')||st.c[r.k]);
const KCOL={red:'D',darkred:'D',orange:'M',gold:'M',green:'S'},KRANK={D:3,M:2,S:1};
/* What an item counts as: NI/NP button, an older S/M/D rating, else the most serious comment color (red = defect, orange or gold = maintenance, green = satisfactory). */
/* Summary choices (per inspection): a picked comment with nosum, or an item with nosumN (its notes), is left out of the
   summary only; it still prints in its own section. An item whose comments and notes are all unchecked drops out of the summary. */
/* Standard (default, ★) comments never go in the summary (Jacob 2026-12-09). Every other comment starts checked or unchecked by its
   label, set in the inspection's template (D.sumLbl[labelKey or 'none']===false means unchecked; D = designOf); p.nosum true/false is a choice made in the preview. */
const isStdPick=(it,p)=>!!p.auto||(it.comments||[]).some(c=>{c=cm(c);return c.def&&c.t===p.text});
const sumOn=(it,p,D)=>isStdPick(it,p)?false:p.nosum!==undefined?!p.nosum:((D&&D.sumLbl)||REP.sumLbl||{})[p.label||'none']!==false;
/* Lead-in comments (Jacob 2026-12-15): a comment that ends with a colon, or is marked Lead-in in the template (lead), is a header.
   Comments picked on the same item after it get under = its id and print as bullets under it: one finding in the report, Summary,
   Word and PDF. "Make separate" clears under. A bullet whose lead-in was removed prints as a normal comment. */
const isLead=p=>!!(p&&(p.lead||/:\s*$/.test(p.text||'')));
/* Follow-on comments (Jacob 2026-12-16): in Edit template a lead-in comment (lid) can own follow-on comments (ul = its lid).
   On the inspection screen they stay hidden until the lead-in is picked, then show right under it, indented, ready to tap. */
const cLead=c=>isLead({lead:c.lead,text:c.t});
const folOf=(L,c)=>c.lid?(L||[]).map((x,k)=>[cm(x),k]).filter(([x])=>x.ul===c.lid&&x!==c):[];
/* ★ default comments always come first in their row, whatever they are filed "Under:" (Jacob 2026-12-22). Only the order on screen changes, so a comment
   goes back to its place when the ★ is turned off. A default lead-in brings its follow-ons along. L = [comment, index] pairs of one row. */
const defFirst=L=>{const D=L.filter(([c])=>c.def);if(!D.length)return L;const top=new Set(D.flatMap(x=>[x,...(x[0].lid&&cLead(x[0])?L.filter(([y])=>!y.def&&y.ul===x[0].lid):[])]));return [...top,...L.filter(x=>!top.has(x))]};
const defPinned=(it,c)=>!!(c.def||(folLead(it.comments,c)||{}).def);
const folLead=(L,c)=>c.ul?(L||[]).map(cm).find(x=>x.lid===c.ul&&cLead(x)):null;
const lastLead=it=>[...(it.picked||[])].reverse().find(isLead);
const isSub=(it,p)=>!!(p.under&&(it.picked||[]).some(x=>x.id===p.under&&isLead(x)));
const subsOf=(it,p)=>isLead(p)?(it.picked||[]).filter(x=>x.under===p.id):[];
/* Picked comments in print form: each lead-in carries its bullets in subs, and the bullets leave the list */
const pkJoin=it=>(it.picked||[]).filter(p=>!isSub(it,p)).map(p=>{const s=subsOf(it,p);return s.length?{...p,subs:s}:p});
const pkOrder=it=>pkJoin(it).flatMap(p=>[(it.picked||[]).find(x=>x.id===p.id),...(p.subs||[])]);
const subsHTML=(p,D)=>(p.subs||[]).length?`<ul class="rsub" style="margin:2px 0 var(--sp-m,6px);padding-left:24px">${p.subs.map(x=>`<li style="${styleCSS(D?effStyle(x,D):x)}">${esc(x.text)}</li>`).join('')}</ul>`:'';
const sumPicked=(it,D)=>pkJoin(it).filter(p=>sumOn(it,p,D));
const sumNotes=it=>it.notes&&!it.nosumN?it.notes:'';
const inSum=(it,D)=>!((it.picked||[]).length||(it.notes||'').trim())||sumPicked(it,D).length>0||!!sumNotes(it).trim();
function kindOf(it){if(it.rating)return it.rating;let k='';for(const p of it.picked||[]){const x=KCOL[p.color||''];if(x&&(!k||KRANK[x]>KRANK[k]))k=x}return k}
const isDone=it=>!!(it.rating||(it.picked||[]).length||(it.notes||'').trim()||(it.photos||[]).length||anyMat(it)||(it.cna||[]).length/* comments marked not needed (11e) */);
/* Comment text colors (v = on-screen token, hex = Word) and highlight colors (k = Word highlight name) */
const CCOL=[['','Black','var(--ink)','000000'],['red','Red','var(--c-red)','C00000'],['darkred','Dark red','var(--c-darkred)','7B1A12'],['orange','Orange','var(--c-orange)','C55A11'],['gold','Gold','var(--c-gold)','9C6500'],['green','Green','var(--c-green)','2E7D4F'],['teal','Teal','var(--c-teal)','00796B'],['blue','Blue','var(--c-blue)','1F5FA8'],['navy','Navy','var(--c-navy)','1A2F6B'],['purple','Purple','var(--c-purple)','6A3FA0'],['brown','Brown','var(--c-brown)','6D4C41'],['gray','Gray','var(--c-gray)','666666']].map(([k,label,v,hex])=>({k,label,v,hex}));
const CC=Object.fromEntries(CCOL.map(c=>[c.k,c]));
const HCOL=[['','None','transparent'],['yellow','Yellow','var(--hl-yellow)'],['green','Green','var(--hl-green)'],['cyan','Blue','var(--hl-cyan)'],['magenta','Pink','var(--hl-magenta)'],['lightGray','Gray','var(--hl-lightGray)']].map(([k,label,v])=>({k,label,v}));
const HC=Object.fromEntries(HCOL.map(c=>[c.k,c]));
const hlKey=h=>h===true?'yellow':(h||'');
/* Custom colors are stored as '#RRGGBB' alongside the named ones */
const isHex=v=>/^#[0-9a-f]{6}$/i.test(v||'');
const colOf=c=>isHex(c)?{k:c,label:c.toUpperCase(),v:c,hex:c.slice(1).toUpperCase()}:(CC[c||'']||CC['']);
const hlCss=h=>{h=hlKey(h);return isHex(h)?h:(HC[h]||HC['']).v};
/* Word: named highlights use Word's highlight; custom ones use shading so any color prints */
const hlWord=h=>{h=hlKey(h);return !h?{}:isHex(h)?{shading:{type:'clear',fill:h.slice(1).toUpperCase(),color:'auto'}}:{highlight:h}};
/* Comment text size, relative to the report's text size */
const SZ={'':{l:'Normal',k:1},S:{l:'Small',k:.85},L:{l:'Large',k:1.2},XL:{l:'Extra large',k:1.45}};
const szKey=v=>SZ[v]&&v?v:'';
const styleCSS=x=>`${x.font?`font-family:'${x.font}',sans-serif;`:''}${x.pt?TSZ.css(x.pt):szKey(x.sz)?`font-size:${SZ[x.sz].k}em;`:''}color:${colOf(x.color).v};${hlKey(x.hl)?`background:${hlCss(x.hl)};`:''}${x.b?'font-weight:700;':''}${x.u?'text-decoration:underline;':''}`;
/* Style a template gives all its ★ default comments (t.defStyle), so 'no defects' comments stand out (Jacob, 2026-12-06). */
const defSty=x=>({color:x.color||'',hl:hlKey(x.hl)||'',b:!!x.b,u:!!x.u,...(szKey(x.sz)?{sz:x.sz}:{}),...(x.font?{font:x.font}:{})});
const sty=x=>({color:x.color||'',hl:hlKey(x.hl),b:!!x.b,u:!!x.u,sz:szKey(x.sz),font:x.font||''});
/* Comment labels: one tap gives any comment (typed or pre-written) a saved look. Set per template in Edit template. */
const LBL0=()=>[{k:'maint',name:'Maintenance',color:'orange',hl:'',b:false,u:false},{k:'safety',name:'Safety',color:'red',hl:'yellow',b:true,u:false},
  {k:'aoc',name:'Area of concern',color:'blue',hl:'',b:false,u:false},{k:'major',name:'Major concern',color:'darkred',hl:'yellow',b:true,u:true}];
const edShut=t=>new Set(JSON.parse(localGet('edshut_'+(t&&t.id))||'[]'));
const edShutSave=(t,set)=>localSet('edshut_'+t.id,JSON.stringify([...set]));
/* Comment labels belong to each template (Jacob 2026-12-31: "Each template is independent"): t.lbls. A template that never changed its labels uses
   the list all templates shared before (REP.labels, from 2026-12-17; nothing changes it any more), and gets its own copy with the first change.
   Not t.labels: that is an even older list, still in many templates and out of date. If the shared list was never edited, it was the Master Inspection template's own labels (the master or its newest working copy with labels), else the standard four. */
let MLBL=null;
async function refreshMLbl(){try{const ts=(await DB.view('templates')).filter(x=>(x.id==='tpl-master'||x.masterId==='tpl-master')&&Array.isArray(x.labels)&&x.labels.length).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
  MLBL=ts.length?ts[0].labels.map(x=>({...x})):null}catch(e){}}
const uniLabels=()=>Array.isArray(REP.labels)?REP.labels:(MLBL||LBL0());
const labelsOf=t=>t&&Array.isArray(t.lbls)?t.lbls:uniLabels();
/* the template's own list, to change; id = k so sync can combine changes from two devices label by label */
const lblOwn=t=>{if(!Array.isArray(t.lbls))t.lbls=uniLabels().map(x=>({...x,id:x.k}));return t.lbls};
const lblRowsHTML=t=>labelsOf(t).map((l,li)=>`<div class="tplitem" style="gap:6px;flex-wrap:wrap"><input type="text" id="tl_${li}" data-tlbl="${li}" value="${esc(l.name)}" aria-label="Label name" style="font-weight:700;flex:1 1 220px;min-width:0"><button class="stylebtn" data-a="tlstyle" data-li="${li}" style="${styleCSS({...l,sz:''})};white-space:nowrap">Aa Sample</button><button class="mini" data-a="tlup" data-li="${li}" aria-label="Move up">&#8593;</button><button class="mini" data-a="tldel" data-li="${li}" data-x2="this label" title="Tap twice to remove" aria-label="Remove label">&times;</button></div>`).join('')+`<button class="btn small" data-a="tladd">+ Add a label</button>`;
/* Fill in missing labels (Jacob 2026-12-18): suggests a label for every template comment that has none of the current labels.
   Typical cracking = maintenance/recommendation; broken outlets or electrical = safety; mold or leaks = area of concern;
   operated / where an item is / plain fact = standard. He reviews every suggestion (tap to change or skip) before it is applied. */
const ALK={std:/standard|info|general|fyi|note|observ/i,maint:/maint|recommend|repair|minor|monitor/i,safety:/safe|hazard/i,aoc:/area\s*of\s*concern|^concern|attention|evaluat/i,major:/major|significant|serious/i};
function alKinds(t){const L=labelsOf(t),m={};for(const k of ['major','safety','aoc','maint','std']){const l=L.find(x=>ALK[k].test(x.name||'')&&!Object.values(m).includes(x.k));if(l)m[k]=l.k}
  for(const k of Object.keys(ALK))if(!m[k]&&L.some(l=>l.k===k)&&!Object.values(m).includes(k))m[k]=k;return m}
const alCount=t=>{const L=new Set(labelsOf(t).map(l=>l.k));let n=0;for(const s of t.sections||[])for(const it of s.items||[])for(const x of it.comments||[]){const c=cm(x);if(String(c.t||'').trim()&&!(c.label&&L.has(c.label)))n++}return n};
const AL_ELEC=/\b(outlets?|receptacles?|gfci|gfi|afci|wir(e|es|ed|ing)|breakers?|panel|junction|j-?box|electric(al)?|switch(es)?|fixtures?|lights?|cords?|conductors?|ground(ed|ing)?|polarity|neutral|amperage|amps?|fuses?|service drop|meter|splices?|romex|knob and tube|aluminum branch)\b/i;
const AL_BAD=/\b(broken|damaged?|loose|missing|inoperable|inoperative|not (work|function|operat|respond|trip|reset|grounded|secured|protected)|did not|does not|do not|failed|fail(s|ing)?|defective|faulty|exposed|open (ground|neutral|splice|knockout)|reverse(d)? polarity|double[- ]?tap+(ed|ing)?|ungrounded|scorch|burn(t|ed|ing)|melt|spark|arc(ing)?|overheat|improper(ly)?|incorrect(ly)?|unsafe|hazard(ous)?|no cover|without cover|uncovered|unprotected|undersized|oversized|cracked|worn|corrod|rust|frayed|abandoned|live|energized|tripped|hot)\b/i;
const AL_SAFE=/\b(safety|hazard(s|ous)?|trip(ping)? hazard|shock|electrocut|fire( hazard| risk|stop|wall| separation| rated)?|smoke (detector|alarm)s?|carbon monoxide|\bco (detector|alarm)s?|gas (leak|odor|smell)|smell(ed)? gas|natural gas odor|back ?draft(ing)?|flue gas|spill(age|ing)|handrails?|guard ?rails?|balusters?|graspable|fall(ing)? (hazard|risk)|egress|tempered|safety glass|t&p|tpr|relief valve|discharge (pipe|tube|line)|scald|anti[- ]?tip|auto[- ]?revers(e|ing)|reverse (feature|mechanism|sensor)|photo ?eyes?|pinch|self[- ]?clos(e|ing)|asbestos|lead paint|radon|knob and tube|extension cords?|space heater)\b/i;
const AL_AOC=/\b(mold|mould|mildew|microbial|fung(us|al|i)|leak(s|ing|ed|age)?|dripp?ing|drips|moisture|damp(ness)?|wet|water (damage|damaged|stain(s|ed|ing)?|intrusion|entry|penetration|infiltration|marks?|pooling|ponding|standing)|staining|rot(ted|ting)?|decay(ed)?|wood rot|seep(s|ing|age)?|flood(ed|ing)?|sewer gas|sewage|termite (damage|activity|tubes)|wood destroying|infestation|active (leak|water|termite|infestation))\b/i;
const AL_DEF=/\b(did not|didn'?t|would not|wouldn'?t|does not|doesn'?t|do not|was not|were not|is not|are not|has not|have not|not (operat\w*|work\w*|function\w*|dispens\w*|properly|secured?|attached|connected|sealed|installed|level|plumb|allowed|recommended|lock\w*|latch\w*|clos\w*|open\w*)|no (ground|cover|power|heat|hot water|water pressure|cap)|clogged|slow(ly)? drain\w*|holes?|coming (out|off|loose|apart)|pulling (away|loose)|leaning|stuck|inoperable|failed|failing|needs?|need(ed|s)? to|should|must|install(ed)? (a|an|proper)|have (it|them|an?|the) |recommend\w*|outdated|cap off|not in use|slop(es|ed|ing)|backwards|upside down|dead|take (it|them) (out|off))\b/i;
const AL_LIMIT=/\b(could not (be )?(test|inspect|access|view|see|determin|verif|operat|evaluat)\w*|cannot (be )?(test|inspect|access|view|determin|verif)\w*|unable to|not (accessible|tested|inspected|visible|evaluated|operated|on)\b|limit(ed|ing)? (the )?(inspection|view|access)|stored items|personal (items|belongings)|furnishings|outside (of )?the scope|beyond the scope|was off|were off|winterized)\b/i;
const AL_FIX=/\b(recommend\w*|repair\w*|replac\w*|needs?|need(ed|s)? to|should|must|have (it|them|an?|the) |install\w*|evaluat\w*|hazard\w*|safety|unsafe)\b/i;
/* text without "to prevent …", "can cause …" reasons, so preventive advice ("seal it to prevent water damage") is not read as an active leak */
const alCore=t=>t.replace(/\b(to (help )?(prevent|avoid|reduce|keep|protect|stop)|prevent(s|ing)?|which (can|could|may|will)|this (can|could|may|will)|it (can|could|may|will)|they (can|could|may|will)|(can|could|may|might|will) (lead|cause|result|allow|let|attract|create|contribute|promote)|risk of|reduce the|minimi[sz]e|extend (the|its)|protect (the|it)|possible|potential(ly)?|if (the|it|they|a|water|left)|in case|caused by|can be caused|so (that )?(water|moisture)|from (getting|entering)|usually|typically|over time|eventually)\b[^.;!?]*/gi,' ');
const AL_MAINT=/\b(crack(s|ed|ing)?|typical|minor|maintenance|maintain|recommend(ed|s)?|suggest(ed)?|advise[ds]?|consider|repair(s|ed)?|replac(e|ed|ement)|seal(ed|ing|ant)?|caulk(ed|ing)?|clean(ed|ing)?|service(d)?|adjust(ed|ment)?|tighten|secure|monitor(ed|ing)?|settl(ement|ing|ed)|shrinkage|peeling|chipp(ed|ing)|worn|wear|weather(ed|ing)|deteriorat(ed|ing|ion)|aged?|old(er)?|end of (its |their )?(useful )?life|rust(ed|ing|y)?|corro(ded|sion)|loose|missing|damaged?|broken|gaps?|sagg(ing|ed)|bow(ed|ing)|uneven|dent(s|ed)?|scratch(es|ed)?|torn|ripped|sticks?|sticking|rubs?|binding|hard to|difficult|evaluat(e|ion)|further|qualified|contractor|professional|licensed|not (present|installed)|should|needs?|improper(ly)?|inadequate|insufficient|lack(s|ing)?|no (insulation|caulk|seal))\b/i;
function alGuess(c,K){const t=String(c.t||c.text||'');if(!t.trim())return '';
  const pick=(...ks)=>{for(const k of ks)if(K[k])return K[k];return ''},core=alCore(t),bad=AL_BAD.test(t)||AL_DEF.test(t)||AL_MAINT.test(t);
  if(/\b(gas (leak|odor|smell)|smell(ed)? (of )?gas|carbon monoxide)\b/i.test(t))return pick('safety','aoc','maint');
  if(AL_LIMIT.test(t)&&!AL_FIX.test(t))return pick('std','maint');
  if(AL_ELEC.test(t)&&bad)return pick('safety','maint');
  if(/\b(typical|minor|normal|hairline|small|settlement)\b/i.test(t)&&/\bcrack/i.test(t)&&!/\b(hazard|safety|unsafe)\b/i.test(t))return pick('maint','std');
  if(AL_SAFE.test(t)&&(bad||/\b(hazard|safety|unsafe|shock|scald|asbestos|knob and tube|extension cord)/i.test(t)))return pick('safety','maint');
  if(AL_AOC.test(core)&&!/\b(no (visible |evidence of |signs? of |active )*(leaks?|moisture|water|mold|stains?|staining)|not (leaking|wet|actively leaking))\b/i.test(t))return pick('aoc','maint');
  if(bad)return pick('maint','std');
  if(AL_SAFE.test(t))return pick('safety','maint');
  return pick('std','maint')}
function alRows(t){const L=new Set(labelsOf(t).map(l=>l.k)),K=alKinds(t),out=[];
  (t.sections||[]).forEach((s,si)=>(s.items||[]).forEach((it,ii)=>(it.comments||[]).forEach((x,ci)=>{const c=cm(x);if(c.label&&L.has(c.label))return;if(!String(c.t||'').trim())return;out.push({si,ii,ci,sec:s.name,item:it.name,t:c.t,g:alGuess(c,K)})})));return out}
async function autoLabelDlg(){const t=S.tpl;if(!t)return;if(t.locked){toast('This master is locked');return}
  const L=labelsOf(t),rows=alRows(t);if(!rows.length){toast('Every comment in this template already has a label');return}
  let filt=null,shown=100;const PG=100;
  const pickHTML=(r,i)=>`<div class="alrow" data-i="${i}"><div class="alt">${esc(r.t)}</div><div class="pflbls alpk">${L.map(l=>`<button type="button" class="lbl${r.g===l.k?' on':''}" style="${styleCSS(l)}" data-al="${esc(l.k)}" aria-pressed="${r.g===l.k}">${esc(l.name)}</button>`).join('')}<button type="button" class="lbl alskip${r.g?'':' on'}" data-al="" aria-pressed="${!r.g}">No label</button></div></div>`;
  const listHTML=()=>{let h='',last='',n=0;const vis=[];rows.forEach((r,i)=>{if(filt===null||r.f===filt)vis.push(i)});
    for(const i of vis.slice(0,shown)){const r=rows[i],hd=r.sec+' › '+r.item;if(hd!==last){h+=`<div class="alhd">${esc(hd)}</div>`;last=hd}h+=pickHTML(r,i);n++}
    if(vis.length>shown)h+=`<button type="button" class="btn small" data-almore>Show ${Math.min(PG,vis.length-shown)} more (${vis.length-shown} not shown yet)</button>`;
    return h||'<div class="muted">None.</div>'};
  /* r.f = the suggestion it had when the list opened, so changing a label doesn't make the row jump out of the filter */
  for(const r of rows)r.f=r.g;
  const cnt=()=>{const m={};for(const r of rows)m[r.f]=(m[r.f]||0)+1;const ch=(k,nm,st,n)=>`<button type="button" class="lbl alf${filt===k?' on':''}" style="${st}" data-alf="${k===null?'*':esc(k)}" aria-pressed="${filt===k}">${esc(nm)} ${n}</button>`;
    return ch(null,'All','',rows.length)+L.filter(l=>m[l.k]).map(l=>ch(l.k,l.name,styleCSS(l),m[l.k])).join('')+(m['']?ch('','No label','',m['']):'')};
  const o=document.createElement('div');o.className='overlay';
  o.innerHTML=`<div class="dialog aldlg" role="dialog" aria-modal="true" aria-label="Fill in missing labels"><b style="font-size:18px">Fill in missing labels</b>
   <div class="muted">${rows.length} comment${rows.length===1?'':'s'} in "${esc(t.name)}" have no label. Comments that already have a label are left alone. Each one shows my suggestion: tap another label to change it, or No label to skip it. Tap a count to look through one label at a time.</div>
   <div class="alcnt"></div><div class="allist"></div>
   <div class="row"><button class="btn grow" data-x="0">Cancel</button><button class="btn primary grow" data-x="1">Apply labels</button></div></div>`;
  const upd=()=>{const n=rows.filter(r=>r.g).length;o.querySelector('[data-x="1"]').textContent=`Apply ${n} label${n===1?'':'s'}`};
  const redraw=()=>{o.querySelector('.alcnt').innerHTML=cnt();const li=o.querySelector('.allist');li.innerHTML=listHTML();li.scrollTop=0};
  document.body.appendChild(o);redraw();upd();
  return new Promise(res=>{o.addEventListener('click',async e=>{const b=e.target.closest('[data-al]');
    if(b){const row=b.closest('.alrow'),r=rows[+row.dataset.i];r.g=b.dataset.al;row.querySelectorAll('[data-al]').forEach(x=>{const on=x.dataset.al===r.g;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)});upd();return}
    const f=e.target.closest('[data-alf]');if(f){filt=f.dataset.alf==='*'?null:f.dataset.alf;shown=PG;redraw();return}
    const m=e.target.closest('[data-almore]');if(m){shown+=PG;const li=o.querySelector('.allist'),y=li.scrollTop;li.innerHTML=listHTML();li.scrollTop=y;return}
    const x=e.target.closest('[data-x]');if(!x)return;o.remove();if(x.dataset.x!=='1')return res(false);
    let n=0;for(const r of rows){if(!r.g)continue;const l=L.find(z=>z.k===r.g),list=t.sections[r.si].items[r.ii].comments;if(!l)continue;list[r.ci]=cm(list[r.ci]);Object.assign(list[r.ci],sty(l));list[r.ci].label=l.k;n++}
    await rerender();toast(`${n} comment${n===1?'':'s'} labeled. Tap Save template to keep it.`);res(true)})})}
const wordRun=(text,x,extra={})=>({text,...(x.font?{font:x.font}:{}),...(x.pt?TSZ.w(x.pt):szKey(x.sz)&&x.base?{size:Math.round(x.base*SZ[x.sz].k)}:{}),color:colOf(x.color).hex,...hlWord(x.hl),bold:x.b||undefined,underline:x.u?{}:undefined,...extra});
/* Library comments may be plain strings (older) or {t,color,hl,uses} */
const cm=c=>typeof c==='string'?{t:c,color:'',hl:'',uses:0}:c;
const styledHTML=it=>pkJoin(it).map(p=>`<div class="ctext" style="${styleCSS(p)}">${esc(p.text)}</div>${subsHTML(p)}`).join('')+(it.notes?`<div style="white-space:pre-wrap">${esc(it.notes)}</div>`:'');
const plainText=it=>[...(it.picked||[]).map(p=>p.text),it.notes||''].map(x=>x.trim()).filter(Boolean).join(' ');
const EMBEDDED=(()=>{try{return window.self!==window.top}catch(e){return true}})();
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
/* Comment search: true when every typed word is in the text, in any order. The end of a word may still be missing, so it works while typing. */
const hasWords=(text,q)=>{const t=String(text||'').toLowerCase();return String(q||'').toLowerCase().split(/\s+/).every(w=>t.includes(w))};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>{const d=new Date(),p=n=>n<10?'0'+n:n;return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`};

