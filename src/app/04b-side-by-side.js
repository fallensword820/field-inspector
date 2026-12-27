/* ---------- Side-by-side panels: drag bar ---------- */
/* Drag the bar between two panels to change their widths (Jacob 2026-12-22). Each screen keeps its own width on this device, as a percent
   of the two panels together, so it still fits when the window or the text size changes. Double-tap the bar to go back to the normal width;
   on the open section (SHUT) it minimizes the section list instead, and brings it back at the width it had (Jacob 2026-12-26).
   To give a new side-by-side screen a bar: add its box here, and a --sbw / grid-template-columns rule beside .splitbar in 00-page.html.
   [css selector, saved name, narrowest left panel, narrowest right panel] */
const SPLITS=[['.wide2.tplw','tpl',120,420],['.wide2','sec',120,420],['.bookw.d3','book3',300,420],['.bookw','book',240,420],['.mgwrap','more',270,360],['.dzgrid:not(.tplgrid)','dz',280,320]];
const SHUT=['sec'];
const SPLIT={
  key:k=>'split_'+(k==='dz'?S.view:k),
  find(){for(const [q,k,l,r] of SPLITS){const g=$app.querySelector(q);if(g)return {g,n:k,k:SPLIT.key(k),l,r}}return null},
  /* px here are the page's own px: the text size setting (page zoom) makes them differ from the pointer's px */
  geo(s){const g=s.g.getBoundingClientRect(),c=getComputedStyle(s.g),z=g.width/s.g.offsetWidth||1,pl=parseFloat(c.paddingLeft)||0,w=s.g.clientWidth-pl-(parseFloat(c.paddingRight)||0),bar=s.g.querySelector(':scope>.splitbar').offsetWidth;return {z,x0:g.left+pl*z,w,bar}},
  set(s,pct){s.g.style.gridTemplateColumns=pct?`clamp(${s.l}px,${pct}%,max(${s.l}px,100% - var(--sbw) - ${s.r}px)) var(--sbw) minmax(0,1fr)`:'';s.pct=pct},
  now(s){const G=SPLIT.geo(s);return s.g.firstElementChild.getBoundingClientRect().width/G.z/G.w*100},
  aria(s){const b=s.g.querySelector(':scope>.splitbar');if(b&&b.offsetWidth)b.setAttribute('aria-valuenow',Math.round(SPLIT.now(s)))},
  /* px from the left edge of the panels -> percent, kept inside the limits so the bar never runs away from the finger */
  pct(s,px){const G=SPLIT.geo(s);return Math.round(Math.max(s.l,Math.min(px,G.w-G.bar-s.r))/G.w*1e4)/100},
  save(s){localSet(s.k,s.pct||'');SPLIT.aria(s)},
  isShut:s=>s.g.classList.contains('navshut'),
  /* minimize or bring back the left panel; remembered on this device like the width */
  shut(s,on){s.g.classList.toggle('navshut',on);const b=s.g.querySelector(':scope>.splitbar');if(b)b.title=on?'Double-click to bring the list back.':SHUT.includes(s.n)?'Drag to change the width. Double-click to minimize the list.':'Drag to change the width. Double-click for the normal width.'},
  /* the text beside it gets wider or narrower: what was at the top of the screen stays there */
  toggle(s){const on=!SPLIT.isShut(s),h=$app.querySelector('.top'),y=h?h.getBoundingClientRect().bottom:0,a=[...s.g.lastElementChild.children].find(x=>x.getBoundingClientRect().bottom>y+10),t=a&&a.getBoundingClientRect().top;
    SPLIT.shut(s,on);localSet(s.k+'_shut',on?1:'');SPLIT.aria(s);if(a&&scrollY>0)scrollBy(0,a.getBoundingClientRect().top-t);
    toast(on?'List minimized. Double-tap the bar to bring it back.':'List is back')},
  /* after every render */
  add(){const s=SPLIT.find();if(!s||s.g.children.length<2)return;
    if(!s.g.querySelector(':scope>.splitbar'))s.g.firstElementChild.insertAdjacentHTML('afterend','<div class="splitbar" role="separator" aria-orientation="vertical" aria-label="Panel width" aria-valuemin="0" aria-valuemax="100" tabindex="0"><i></i></div>');
    const v=+localGet(s.k);SPLIT.set(s,v>0&&v<100?v:0);SPLIT.shut(s,SHUT.includes(s.n)&&!!localGet(s.k+'_shut')&&!(SPLIT.drag&&SPLIT.drag.moved));SPLIT.aria(s);if(SPLIT.drag&&SPLIT.drag.s.k===s.k){SPLIT.set(s,SPLIT.drag.s.pct);SPLIT.drag.s=s}},
  drag:null,still:false,
  end(e,keep){const d=SPLIT.drag;if(!d||e.pointerId!==d.id)return;SPLIT.drag=null;document.documentElement.classList.remove('splitting');
    SPLIT.still=keep&&!d.moved;if(!keep){SPLIT.set(d.s,d.was);SPLIT.shut(d.s,d.shut)}else if(d.moved){SPLIT.save(d.s);if(d.shut)localSet(d.s.k+'_shut','')}}
};
/* No text selecting or picture dragging from the bar: the browser would take over and stop the drag */
$app.addEventListener('mousedown',e=>{if(e.target.closest('.splitbar'))e.preventDefault()});
/* Double-tap. Done on dblclick, not when the finger lifts: the panels move, and the click would land on whatever button slid under the finger */
$app.addEventListener('dblclick',e=>{if(!e.target.closest('.splitbar')||!SPLIT.still)return;const s=SPLIT.find();if(!s)return;if(SHUT.includes(s.n))return SPLIT.toggle(s);SPLIT.set(s,0);SPLIT.save(s);toast('Normal width')});
$app.addEventListener('pointerdown',e=>{const b=e.target.closest('.splitbar');if(!b||e.button>0||SPLIT.drag)return;const s=SPLIT.find();if(!s||!s.g.contains(b))return;
  s.pct=+localGet(s.k)||0;const G=SPLIT.geo(s),w=s.g.firstElementChild.getBoundingClientRect().width/G.z;
  SPLIT.drag={s,id:e.pointerId,x:e.clientX,off:(e.clientX-G.x0)/G.z-w,was:s.pct,shut:SPLIT.isShut(s),moved:false};document.documentElement.classList.add('splitting');try{b.setPointerCapture(e.pointerId)}catch(_){}});
document.addEventListener('pointermove',e=>{const d=SPLIT.drag;if(!d||e.pointerId!==d.id)return;if(!d.s.g.isConnected)return;if(!d.moved&&Math.abs(e.clientX-d.x)<4)return;
  /* a minimized list comes back once the bar is pulled out a little */
  if(!d.moved&&d.shut){if(e.clientX-d.x<40)return;SPLIT.shut(d.s,false)}d.moved=true;
  const G=SPLIT.geo(d.s);SPLIT.set(d.s,SPLIT.pct(d.s,(e.clientX-G.x0)/G.z-d.off))});
document.addEventListener('pointerup',e=>SPLIT.end(e,true));
document.addEventListener('pointercancel',e=>SPLIT.end(e,false));
$app.addEventListener('keydown',e=>{if(!e.target.classList.contains('splitbar')||e.altKey||e.ctrlKey||e.metaKey)return;const s=SPLIT.find();if(!s)return;
  if(e.key==='Enter'&&SHUT.includes(s.n)){e.preventDefault();SPLIT.toggle(s);return}
  if(SPLIT.isShut(s))return;
  if(e.key==='Home'){e.preventDefault();SPLIT.set(s,0);SPLIT.save(s)}
  else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();const G=SPLIT.geo(s);SPLIT.set(s,SPLIT.pct(s,SPLIT.now(s)/100*G.w+(e.key==='ArrowRight'?20:-20)));SPLIT.save(s)}});
