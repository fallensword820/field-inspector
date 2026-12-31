/* ---------- Left, center or right for each line of the overview page (Jacob 2026-12-27) ----------
   The side is kept on the first styled run of a line: al 'c' or 'r' (left = nothing saved), so it travels with the wording in templates, settings, sync and backups.
   The page title has its own: design.ovTitleAl per template, titleAl per inspection type (t.ovTypes) (unset = the template's; 'l' = left on purpose). */
const LAL={
  LIST:[['l','Left',[14,9,14,7]],['c','Center',[14,8,14,8]],['r','Right',[14,9,14,7]]],
  /* The boxes that have the buttons; other rich boxes (receipts, section comments) keep their own placement */
  has:key=>/^(intro$|walkthrough$|or:|ovt:)/.test(key),
  of:p=>(p&&p[0]&&p[0].al)||'',
  css:al=>al==='c'?'text-align:center':al==='r'?'text-align:right':'',
  word(al){const A=docx.AlignmentType;return al==='c'?{alignment:A.CENTER}:al==='r'?{alignment:A.RIGHT}:{}},
  icon(k,W){return `<svg viewBox="0 0 18 16" width="20" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">${W.map((w,i)=>{const x=k==='l'?2:k==='c'?9-w/2:16-w;return `<path d="M${x} ${2+i*4}h${w}"/>`}).join('')}</svg>`},
  btns:(at,cur='')=>LAL.LIST.map(([k,l,W])=>`<button type="button" class="lalb${cur===k?' on':''}" ${at(k)} aria-pressed="${cur===k}" title="${l}" aria-label="${l}">${LAL.icon(k,W)}</button>`).join(''),
  bar:key=>`<div class="lalbar" data-lalbar="${esc(key)}"><span class="muted">Line</span>${LAL.btns(k=>`data-lal="${k}"`)}</div>`,
  titleBar:(ix,cur)=>`<div class="lalbar"><span class="muted">Title</span>${LAL.btns(k=>`data-laltitle="${k}" data-ix="${ix}"`,cur)}</div>`,
  /* The saved styled lines, unless the plain wording was changed since (an older app version on another device saves only the plain wording) */
  rich:(txt,R)=>Array.isArray(R)&&runsText(R)===String(txt||'')?R:plainRuns(txt),
  styled:R=>R.some(p=>p.some(r=>r.color||r.hl||r.b||r.u||r.font||r.al)),
  /* The lines of a paragraph list, grouped by side */
  groups(R){const G=[];for(const p of R){const al=p.length?LAL.of(p):G.length?G[G.length-1].al:'',g=G[G.length-1];if(g&&g.al===al)g.L.push(p);else G.push({al,L:[p]})}return G},
  at:null,/* where the cursor last was: a tap on the buttons can take it out of the box */
  range(ed){const s=getSelection();if(s.rangeCount&&ed.contains(s.anchorNode))return s.getRangeAt(0);
    const r=LAL.at;return r&&ed.contains(r.startContainer)&&ed.contains(r.endContainer)?r:null},
  side(ed,r){let n=r.startContainer;if(n===ed)n=ed.childNodes[Math.min(r.startOffset,ed.childNodes.length-1)]||ed;const t=getComputedStyle(n.nodeType===1?n:n.parentElement).textAlign;return /center/.test(t)?'c':/right/.test(t)?'r':'l'},
  paint(ed){const bar=ed.parentElement.querySelector('[data-lalbar]');if(!bar)return;const r=LAL.range(ed),v=r?LAL.side(ed,r):'';
    for(const b of bar.querySelectorAll('[data-lal]')){const on=b.dataset.lal===v;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)}},
  /* every selected line, or the one with the cursor */
  set(ed,k){const r=LAL.range(ed);if(!r){toast('Tap a line in the box first, then tap left, center or right');return}
    const s=getSelection(),c=r.cloneRange();ed.focus({preventScroll:true});s.removeAllRanges();s.addRange(c);
    try{document.execCommand('styleWithCSS',false,true)}catch(x){}
    document.execCommand(k==='c'?'justifyCenter':k==='r'?'justifyRight':'justifyLeft');rteSave(ed);LAL.paint(ed)}};
document.addEventListener('selectionchange',()=>{const s=getSelection();if(!s.rangeCount)return;const n=s.anchorNode,el=n&&(n.nodeType===1?n:n.parentElement),ed=el&&el.closest('[data-rteed]');
  if(ed&&LAL.has(ed.dataset.rteed)){LAL.at=s.getRangeAt(0).cloneRange();LAL.paint(ed)}});
$app.addEventListener('mousedown',e=>{if(e.target.closest('[data-lal]'))e.preventDefault()});
$app.addEventListener('click',async e=>{const b=e.target.closest('[data-lal]');
  if(b){e.stopPropagation();const ed=document.querySelector(`[data-rteed="${CSS.escape(b.closest('[data-lalbar]').dataset.lalbar)}"]`);if(ed)LAL.set(ed,b.dataset.lal);return}
  const t=e.target.closest('[data-laltitle]');if(!t)return;e.stopPropagation();const v=t.dataset.laltitle;
  if(t.dataset.ix==='t'){const D=designFrom(S.tpl);D.ovTitleAl=v==='l'?'':v;S.tpl.design=D;if(S.view==='tpl')OPEN.add('tov')}
  else{const a=TRS.own(S.tpl)[+t.dataset.ix];if(!a)return;/* a second tap: same as the template again */if(a.titleAl===v)delete a.titleAl;else a.titleAl=v;TRS.redraw();return}
  await rerender()},true);
/* The boxes of an inspection type's overview (05f): the side buttons always show; font, color and bold open with Aa (as on Receipt design) */
const ovBox=(key,label,R)=>`<div class="f fld rcrt${S.rcAa===key?' aa':''}"><span class="row" style="gap:8px;align-items:center"><span class="grow">${label}</span><button type="button" class="hlbtn${S.rcAa===key?' on':''}" data-a="o-rcaa" data-k="${key}" aria-expanded="${S.rcAa===key}">Aa Font, color, bold</button></span>${rteHTML(key,R)}</div>`;
