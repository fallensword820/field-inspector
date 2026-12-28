/* ---------- Double taps (bug check 2026-12-24) ----------
   A quick second tap in the same spot (a double tap, a bouncing screen) used to land on whatever the first tap had put under the finger:
   "Delete item" took the next item too, and a box that had just opened was closed or answered at once. The second tap is ignored when
   it would land on something else than the first, or on a delete button again. Tapping an arrow or + twice still counts twice.
   Off in automated tests (they tap the next thing faster than a person can), except where a test sets TAP2.on. */
const TAP2={MS:300,PX:14,l:null,on:!navigator.webdriver,
  btn:t=>t.closest('button,a,label,select,input,textarea,summary,[data-a]')||t.closest('.overlay')||t,
  sig:e=>e.tagName+'|'+[...e.attributes].filter(a=>a.name.startsWith('data-')).map(a=>a.name+'='+a.value).join('|')+(e.id||'')+(e.closest('.overlay')?'|box':''),
  /* a data-x2 button is meant to be tapped twice (X2) */
  del:e=>!('x2' in e.dataset)&&/(del|rm)$/.test(e.dataset.a||''),
  /* true: ignore this tap */
  again(e){if(!this.on||!e.isTrusted||!e.detail||!e.target.closest)return false;const b=this.btn(e.target),n={t:Date.now(),x:e.clientX,y:e.clientY,s:this.sig(b),b},l=this.l;
    if(l&&l.b.tagName==='LABEL'&&l.b.control===e.target)return false;/* the browser's own click on a label's box */
    if(l&&n.t-l.t<this.MS&&Math.hypot(n.x-l.x,n.y-l.y)<this.PX&&(this.del(b)||(b!==l.b&&n.s!==l.s))){l.t=n.t;return true}
    this.l=n;return false}};
/* ---------- × buttons that need a double tap (Jacob 2026-12-24 for comments, 2026-12-26 for every × in the app) ----------
   Put data-x2="this photo" on the button (what it removes, for the message) and nothing else: the first tap turns it red for 3 seconds and goes
   no further, the second one, quick or slow, reaches the button's own code. data-x2say = a message of its own, for a button that removes nothing. Leave out the "are you sure?" box where Undo is offered; keep it where nothing can bring it back or there is a choice to make. Pressing Enter twice works too. */
const X2={MS:3000,
  arm(b){if(b.classList.contains('arm')){clearTimeout(b._arm);b.classList.remove('arm');return true}
    UNDO.pend=null;b.classList.add('arm');toast(b.dataset.x2say||`Tap the × again to remove ${b.dataset.x2||'this'}`);b._arm=setTimeout(()=>b.classList.remove('arm'),this.MS);return false}};
addEventListener('click',e=>{const x=!TAP2.again(e)&&(!e.target.closest||!e.target.closest('[data-x2]')||X2.arm(e.target.closest('[data-x2]')));if(!x){e.preventDefault();e.stopImmediatePropagation()}},true);
/* A double tap on a button that takes a moment opened its box twice, one on top of the other. The second copy is closed again (a tap beside the box = Cancel). */
if(!EMBEDDED)new MutationObserver(L=>{for(const m of L)for(const o of m.addedNodes){if(o.nodeType!==1||!o.classList.contains('overlay')||o.dataset.lock||!o.isConnected)continue;o._at=Date.now();
  const w=[...document.querySelectorAll('body>.overlay')].find(x=>x!==o&&x._at&&o._at-x._at<700&&x.textContent===o.textContent);if(!w)continue;o.click();if(o.isConnected)o.remove()}}).observe(document.body,{childList:true});
