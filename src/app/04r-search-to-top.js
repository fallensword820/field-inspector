/* ---------- Search bar goes to the top while the on-screen keyboard is up (Jacob 2027-01-02) ---------- */
/* On a phone the keyboard covered the comments a search found. Tapping a comment search now moves it right under the page header, and its
   list gets only as tall as the part of the screen above the keyboard, so every match can be scrolled to. Touch and pen only: a mouse changes nothing.
   Searches in pop-up boxes don't need this, boxFit keeps those above the keyboard. */
const SUP={sel:'[data-isearch],[data-tcq],[data-tsearch]',touch:false,el:null,h:0,t:0,
  /* the part of the screen that shows, in screen px: under the header, above the keyboard and the bottom buttons */
  room(){const v=window.visualViewport,R=CBOX.room(),o=v?v.offsetTop:0;return {t:Math.max(R.t,o),b:Math.min(R.b,v?o+v.height:innerHeight)}},
  fit(){const d=SUP.el&&SUP.el.closest('details'),c=SUP.el&&SUP.el.dataset.isearch!==undefined&&d&&d.querySelector('.cbody>.chips');if(!c)return;
    const y=c.scrollTop;c.style.maxHeight='';const r=c.getBoundingClientRect(),z=r.height/c.offsetHeight||1,h=(SUP.room().b-r.top-8)/z;
    if(h<c.offsetHeight)c.style.maxHeight=Math.max(h,CBMIN)+'px';c.scrollTop=y},
  up(){const e=SUP.el;if(!e||!e.isConnected)return;
    /* space under the page (.sup), so a search near the end, or one that leaves only a match or two, can still reach the top */
    document.documentElement.classList.add('sup');
    for(let k=0;k<3;k++){const d=e.getBoundingClientRect().top-SUP.room().t-8;if(Math.abs(d)<1)break;scrollBy(0,d)}SUP.fit()},
  /* The space goes away once that can't move what is on the screen */
  done(){const c=document.documentElement;if(SUP.el||!c.classList.contains('sup'))return;const y=scrollY;c.classList.remove('sup');if(c.scrollHeight-innerHeight<y-1){c.classList.add('sup');scrollTo(0,y)}},
  off(e){if(SUP.el!==e||document.activeElement===e)return;SUP.el=null;const d=e.closest('details'),c=d&&d.querySelector('.cbody>.chips');if(c)c.style.maxHeight='';SUP.done()}
};
document.addEventListener('pointerdown',e=>{SUP.touch=e.pointerType!=='mouse'},true);
/* A moment later, so the tap itself is over before the page moves under the finger (and a tapped comment before the list changes) */
$app.addEventListener('focusin',e=>{const t=e.target;if(!SUP.touch||!t.matches(SUP.sel))return;SUP.el=t;SUP.h=window.visualViewport?visualViewport.height:innerHeight;setTimeout(SUP.up,80)});
$app.addEventListener('focusout',e=>{if(e.target===SUP.el)setTimeout(()=>SUP.off(e.target),350)});
$app.addEventListener('input',e=>{if(e.target===SUP.el)setTimeout(SUP.up)});
/* keyboard coming up: to the top again. Going away: only the list gets its height back */
const supSize=()=>{if(!SUP.el)return;const h=window.visualViewport?visualViewport.height:innerHeight,less=h<SUP.h-1;SUP.h=h;if(less)SUP.up();else SUP.fit()};
if(window.visualViewport)visualViewport.addEventListener('resize',supSize);else addEventListener('resize',supSize);
addEventListener('scroll',()=>{clearTimeout(SUP.t);SUP.t=setTimeout(SUP.done,200)},{passive:true});
