/* ---------- Pinch to change the size of text and buttons ---------- */
/* Two fingers on the screen step through the same sizes as More > This device > Size of text and buttons (Jacob 2026-12-22).
   On or off per device, on to start with. Where a picture or a report page is showing, a pinch still zooms in on it, as it always has:
   to keep that on a new screen, add what it shows to PINCH.look. A box to type in (.rte) only looks like a report page and doesn't count,
   nor does a sample preview beside settings (.dzprev). */
const PINCH={
  look:'.mk,main .paper:not(.dzprev *,.rte),.overlay :is(img,canvas,video,iframe,.paper:not(.rte)),main iframe',
  on:()=>localGet('pinchsize')!=='0',
  set(v){localSet('pinchsize',v?'1':'0');PINCH.sync()},
  /* The page is already zoomed in (say, on a photo just closed): leave the pinch to the browser, so it can zoom back out */
  free:()=>!PINCH.on()||(window.visualViewport&&visualViewport.scale>1.02)||!!document.querySelector(PINCH.look),
  sync(){document.documentElement.classList.toggle('pinchsz',!PINCH.free())},
  g:null,
  dist:t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY),
  /* The size nearest to z. It takes a little extra to leave the size now showing, so it doesn't flicker between two. */
  step(z){const now=uiZoom(),far=x=>Math.abs(Math.log(z/x)),n=UIZ.reduce((a,b)=>far(b)<far(a)?b:a);return far(n)+.02<far(now)?n:now},
  /* Change the size and keep what is between the fingers where it is */
  apply(z,x,y){const el=document.elementFromPoint(x,y),hold=e=>{const r=e.getBoundingClientRect(),part=r.height?(y-r.top)/r.height:0;return ()=>{const q=e.getBoundingClientRect();return q.top+q.height*part-y}};
    let sc=el;while(sc&&sc!==document.body&&!(sc.scrollHeight>sc.clientHeight+1&&/auto|scroll/.test(getComputedStyle(sc).overflowY)))sc=sc.parentElement;
    if(sc===document.body)sc=null;const off=el&&hold(el),box=sc&&hold(sc),page=n=>scrollBy({top:n,behavior:'instant'});
    localSet('uizoom',String(z),true);applyZoom();dispatchEvent(new Event('resize'));/* boxes measured on a size change follow */
    /* Inside a list that scrolls by itself: first the page puts the list back, then the list its own rows */
    if(box){page(box());sc.scrollTop+=off()/(z/100)}if(off)page(off());
    /* The size card in More, if it is showing */
    const n=document.querySelector('[data-uizpct]');if(n){n.textContent=z+'%';document.querySelectorAll('[data-a="uiz"][data-z]').forEach(b=>b.classList.toggle('on',+b.dataset.z===z))}
    PINCH.tell(z)},
  tell(z){let d=document.getElementById('pinchtip');if(!d){d=document.createElement('div');d.id='pinchtip';d.setAttribute('role','status');document.body.appendChild(d)}
    d.textContent='Size '+z+'%';clearTimeout(PINCH.tm);PINCH.tm=setTimeout(()=>d.remove(),1400)}
};
/* The first finger may have started a Schedule swipe: put the days back as the second one lands (pointerdown comes before touchstart, and
   the Schedule would then follow the second finger, so that is ended in touchstart as well) */
PINCH.unswipe=()=>{if(SW)swipeEnd({pointerId:SW.id,type:'pointercancel'})};
document.addEventListener('pointerdown',e=>{if(SW&&e.pointerType==='touch'&&!e.isPrimary&&!PINCH.free())PINCH.unswipe()},true);
document.addEventListener('touchstart',e=>{PINCH.g=null;if(e.touches.length!==2||document.documentElement.matches('.splitting,.cbsizing')||PINCH.free())return;
  PINCH.unswipe();
  PINCH.g={d:PINCH.dist(e.touches),z:0}},{passive:true,capture:true});
document.addEventListener('touchmove',e=>{const g=PINCH.g,t=e.touches;if(!g||t.length!==2)return;const d=PINCH.dist(t);
  /* The first 24 px don't count, so scrolling or resting two fingers changes nothing */
  if(!g.z){if(Math.abs(d-g.d)<24)return;g.d=d;g.z=uiZoom()}
  const z=PINCH.step(g.z*d/g.d);if(z===uiZoom())return;
  PINCH.apply(z,(t[0].clientX+t[1].clientX)/2,(t[0].clientY+t[1].clientY)/2)},{passive:true,capture:true});
for(const k of ['touchend','touchcancel'])document.addEventListener(k,()=>{PINCH.g=null},{passive:true,capture:true});
/* Screens replace what is in $app, pop-up boxes are added to body */
{const m=new MutationObserver(PINCH.sync);m.observe($app,{childList:true});m.observe(document.body,{childList:true});}
if(window.visualViewport)visualViewport.addEventListener('resize',PINCH.sync);
$app.addEventListener('change',e=>{if(e.target.dataset.pinch!==undefined){PINCH.set(e.target.checked);toast(e.target.checked?'Pinch changes the size of text and buttons':'Pinch zooms the screen')}});
PINCH.sync();

