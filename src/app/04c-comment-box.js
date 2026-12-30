/* ---------- Comment list box: steady size, drag taller ---------- */
/* The box around an item's comment list keeps one size while the page scrolls and scrolls inside itself (Jacob 2026-12-22). Its size is
   measured with --svh, not --vh: --vh follows the browser's address bar as it hides and shows, which made the box grow and shrink.
   The bar under the box makes it taller or shorter: drag the grip, or tap Bigger / Normal size. One size for every comment box, kept on this device. */
const CBMIN=130,CBGRIP='<div class="cbgrip" hidden><i role="separator" aria-orientation="horizontal" aria-label="Comment box height" tabindex="0" title="Drag to change the height of the comment boxes"></i><button type="button" class="cbbig" data-cbbig></button></div>';
const CBOX={
  size(){const v=+localGet('cmtbox');return v>0?Math.max(v,CBMIN):0},
  /* CSS keeps the size to 80% of the screen, so there is always page left to scroll with */
  show(){const h=CBOX.size(),e=document.documentElement;if(h)e.style.setProperty('--cbh',h+'px');else e.style.removeProperty('--cbh');e.classList.toggle('cbset',!!h);CBOX.bars()},
  save(h){localSet('cmtbox',h?Math.round(h):'');CBOX.show()},
  /* What the page header and the bottom buttons leave free, in screen px */
  room(){const t=$app.querySelector('.top'),b=$app.querySelector('.stickybar');return {t:t?t.getBoundingClientRect().bottom:0,b:b?b.getBoundingClientRect().top:innerHeight}},
  /* Bigger = the box and its bar fill the free part of the screen. When that is hardly bigger (tablet on its side, large text): 80% of the screen */
  full(c,g){const p=document.createElement('div');p.style.cssText='position:absolute;visibility:hidden;height:calc(100*var(--svh))';document.body.appendChild(p);const sv=p.offsetHeight;p.remove();
    const z=c.getBoundingClientRect().height/c.offsetHeight||1,R=CBOX.room(),h=sv-(R.t+Math.max(0,innerHeight-R.b))/z-g.offsetHeight-20;return h>c.offsetHeight*1.2?h:sv*.8},
  /* no bar under a short list that fits by itself */
  bars(root){const h=CBOX.size(),L=[];for(const g of (root||$app).querySelectorAll('.cbgrip')){const c=CBOX.chips(g);if(c&&c.offsetHeight)L.push([g,c.scrollHeight>c.clientHeight+1||(h&&c.scrollHeight>CBMIN+20)])}
    /* measured together first, changed after: one layout, not one per box */
    for(const [g,on] of L){g.hidden=!on;const b=g.lastElementChild;b.innerHTML=h?'&#8597; Normal size':'&#8597; Bigger'}},
  chips:g=>g.previousElementSibling&&g.previousElementSibling.querySelector('.chips'),
  /* Boxes higher up the page change too: hold this spot still on the screen while they do */
  hold(el,fn){const y=el.getBoundingClientRect().top;fn();for(let k=0;k<3;k++){const d=el.getBoundingClientRect().top-y;if(Math.abs(d)<1)break;scrollBy(0,d)}},
  /* Where each open list was scrolled to, so checking a comment does not jump the list back to its top */
  spots(){const m=new Map();for(const c of $app.querySelectorAll('.cbody>.chips'))if(c.scrollTop)m.set(c.closest('details').dataset.det,c.scrollTop);return m},
  back(m){if(m.size)for(const c of $app.querySelectorAll('.cbody>.chips')){const y=m.get(c.closest('details').dataset.det);if(y)c.scrollTop=y}},
  drag:null,
  end(e,keep){const d=CBOX.drag;if(!d||e.pointerId!==d.id)return;CBOX.drag=null;document.documentElement.classList.remove('cbsizing');
    CBOX.hold(d.g,()=>{d.c.style.maxHeight='';if(keep&&d.h)CBOX.save(d.h)})}
};
CBOX.show();
/* The search inside a Comments button. It always looks through every type, also the ones not tapped (Jacob 2026-12-28): the folded list of the other
   types opens without its "Show the other ... choices" button, every comment stays under its own type's heading, and headings with no match are hidden.
   With the search empty, the list is as it was before.
   The item's comments that sit under no row have their own "Other" button. While a row is searched, the ones that match are listed at the end too,
   under "General" (Jacob 2026-12-28). These are copies of the buttons there, so tapping one picks the same comment. */
function cmtSearch(t){const q=t.value.trim(),det=t.closest('details'),box=det&&det.querySelector('.cbody>.chips');if(!box)return;if(q)det.open=true;
  const gen=[...box.children].filter(x=>x.dataset.gen),[iid,row]=det.dataset.det.split('~');
  if(!q)gen.forEach(x=>x.remove());
  else if(row&&!gen.length){const o=[...$app.querySelectorAll('details.cg')].find(x=>x.dataset.det===iid),src=o?[...o.querySelector('.cbody>.chips').children].filter(x=>!x.dataset.gen):[];
    if(src.length){const h=document.createElement('div');h.className='cgh gen';h.textContent='General';for(const x of [h,...src.map(x=>x.cloneNode(true))]){x.dataset.gen=1;box.append(x)}}}
  for(const ch of box.querySelectorAll('.chip'))ch.style.display=hasWords(ch.textContent,q)?'':'none';
  const hits=el=>[...(el.matches('.chip')?[el]:el.querySelectorAll('.chip'))].some(c=>c.style.display!=='none');
  const heads=list=>{let h=null;for(const el of list.children){if(el.matches('.cgh')){h=el;h.hidden=!!q}else if(el.matches('.cgoff')){h=null;el.hidden=!!q&&!hits(el);heads(el)}else if(h&&hits(el))h.hidden=false}};heads(box);
  for(const g of box.querySelectorAll('.cgoff')){if(q){if(g.dataset.was===undefined)g.dataset.was=g.open?1:'';g.open=true}else if(g.dataset.was!==undefined){g.open=!!g.dataset.was;delete g.dataset.was}}
  box.classList.toggle('srch',!!q);box.classList.toggle('nohit',!!q&&!hits(box))}
$app.addEventListener('toggle',e=>{if(e.target.matches&&e.target.matches('details.cmts'))CBOX.bars()},true);
$app.addEventListener('input',e=>{if(e.target.matches('[data-isearch]'))setTimeout(()=>CBOX.bars())});
addEventListener('resize',()=>CBOX.bars());
$app.addEventListener('click',e=>{const b=e.target.closest('[data-cbbig]');if(!b)return;e.preventDefault();e.stopPropagation();const g=b.parentElement,c=CBOX.chips(g),big=!CBOX.size();
  CBOX.hold(c,()=>CBOX.save(big?CBOX.full(c,g):0));
  /* bring the box on screen, just under the page header */
  const r=c.getBoundingClientRect(),R=CBOX.room(),low=g.getBoundingClientRect().bottom-R.b;
  if(r.top<R.t)scrollBy(0,r.top-R.t-8);else if(low>0)scrollBy(0,Math.min(low+4,r.top-R.t-8))},true);
$app.addEventListener('pointerdown',e=>{const i=e.target.closest('.cbgrip>i');if(!i||e.button>0||CBOX.drag)return;const g=i.parentElement,c=CBOX.chips(g);if(!c)return;
  const r=c.getBoundingClientRect(),z=r.height/c.offsetHeight||1;CBOX.drag={g,c,z,id:e.pointerId,y:e.clientY,h0:c.offsetHeight,h:0};document.documentElement.classList.add('cbsizing');try{i.setPointerCapture(e.pointerId)}catch(_){}});
document.addEventListener('pointermove',e=>{const d=CBOX.drag;if(!d||e.pointerId!==d.id||!d.g.isConnected)return;if(!d.h&&Math.abs(e.clientY-d.y)<4)return;
  /* never taller than its own list, so the bar stays under the finger */
  d.h=Math.max(CBMIN,Math.min(d.h0+(e.clientY-d.y)/d.z,d.c.scrollHeight+2));d.c.style.maxHeight=`min(${d.h}px,calc(80*var(--svh)))`});
document.addEventListener('pointerup',e=>CBOX.end(e,true));
document.addEventListener('pointercancel',e=>CBOX.end(e,false));
$app.addEventListener('keydown',e=>{if(!e.target.matches('.cbgrip>i')||!['ArrowUp','ArrowDown','Home'].includes(e.key))return;e.preventDefault();const g=e.target.parentElement,c=CBOX.chips(g);
  CBOX.hold(g,()=>CBOX.save(e.key==='Home'?0:Math.max(CBMIN,c.offsetHeight+(e.key==='ArrowDown'?30:-30))))});
