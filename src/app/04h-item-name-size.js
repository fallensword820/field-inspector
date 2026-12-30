/* ---------- Bigger item names (Jacob 2026-12-27) ----------
   On the inspection screen the item names are as big as their colored bar allows, and the bar keeps the height it had with the old 16px names.
   Each bar is measured with the old size first; then the biggest size that doesn't make it taller is used, so a long name gets a smaller size
   (never under 16px) instead of a taller bar. A ResizeObserver runs it before the screen is painted: after a redraw, a turn of the phone,
   a drag of the side bar, or a change of the text size. On an upright phone "+ Another" goes on two lines (as it did on small phones)
   to give the name more room. */
const NAMEFIT={sizes:[24,22,20,19,18,17],
  sel:'.secv .item>.row:has(>h3>.ihead)',
  ro:null,
  look(){if(!window.ResizeObserver)return;if(this.ro)this.ro.disconnect();else this.ro=new ResizeObserver(es=>this.fit(es.map(e=>e.target)));
    for(const r of $app.querySelectorAll(this.sel))this.ro.observe(r)},
  /* one item drawn again */
  one(el){const r=el.matches('.secv .item')&&el.querySelector(':scope>.row:has(>h3>.ihead)');if(!r)return;if(this.ro)this.ro.observe(r);else this.look()},
  /* all bars are changed together and then measured together, so a long section takes a few layouts, not a few for each item */
  fit(rows){const high=r=>r.getBoundingClientRect().height,wide=x=>Math.max(x.b.getBoundingClientRect().right-x.r.getBoundingClientRect().right,0),
      /* the buttons beside the name never drop under it */
      under=x=>x.r.querySelector('.itbtns').getBoundingClientRect().top>=x.b.parentNode.getBoundingClientRect().bottom-1,
      plain=x=>{x.r.classList.remove('bign');x.r.style.minHeight='';x.b.style.fontSize=''};
    const all=rows.filter(r=>r.isConnected&&r.offsetHeight).map(r=>({r,b:r.querySelector('.ihead')}));let left=all;
    all.forEach(plain);
    for(const x of all){x.h=high(x.r);x.w=wide(x);x.u=under(x);x.css=parseFloat(getComputedStyle(x.r).height)}
    for(const n of this.sizes){if(!left.length)break;
      for(const x of left){x.r.classList.add('bign');x.b.style.fontSize=n+'px'}
      left=left.filter(x=>high(x.r)>x.h+.5||wide(x)>x.w+.5||under(x)>x.u)}
    left.forEach(plain);
    /* a long name can end up on fewer or tighter lines: the bar stays as tall as it was */
    for(const x of all)if(!left.includes(x))x.r.style.minHeight=x.css+'px'}};
