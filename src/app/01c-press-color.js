/* ---------- Buttons change color the moment they are touched (Jacob 2026-12-26) ----------
   The color stays until the finger lifts and the new screen is drawn (or a moment later), so a tap never looks missed. Scrolling, swiping or dragging takes it off again. */
const PRESS={el:null,x:0,y:0,tm:0,
  off(){clearTimeout(this.tm);if(this.el)this.el.classList.remove('pressed');this.el=null},
  on(e){this.off();const b=e.button>0||!e.target.closest?null:e.target.closest('button,summary,label.btn,a.btn,[role="button"]');if(!b||b.disabled||b.closest('.splitbar'))return;
    this.el=b;this.x=e.clientX;this.y=e.clientY;b.classList.add('pressed');this.tm=setTimeout(()=>this.off(),3000)}};
document.addEventListener('pointerdown',e=>PRESS.on(e),{capture:true,passive:true});
document.addEventListener('pointermove',e=>{if(PRESS.el&&Math.hypot(e.clientX-PRESS.x,e.clientY-PRESS.y)>10)PRESS.off()},{capture:true,passive:true});
document.addEventListener('pointercancel',()=>PRESS.off(),{capture:true,passive:true});
document.addEventListener('pointerup',()=>{if(PRESS.el){clearTimeout(PRESS.tm);PRESS.tm=setTimeout(()=>PRESS.off(),220)}},{capture:true,passive:true});
