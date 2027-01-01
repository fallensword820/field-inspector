/* ---------- Pick a color by its RGB numbers (Jacob 2027-01-01) ----------
   An RGB button on every row of color buttons (palRow: text, highlight, heading and border, receipt) opens three boxes, 0 to 255. They start with the color in use,
   so its numbers can be read and copied too. Use goes the same way as the color wheel (palUse), so the color joins "my colors" and syncs. */
const PRGB={
  btn:'<button type="button" class="hlbtn" data-palrgb aria-expanded="false" title="Type a color by its RGB numbers">RGB</button>',
  /* the six hex digits of a palette color, as it looks on the button */
  hex:(kind,v)=>v?String(kind==='text'?colOf(v).hex:kind==='hl'?(isHex(v)?v:HLHEX[v]||''):v).replace('#','').toUpperCase():'',
  nums:h=>/^[0-9A-F]{6}$/.test(h)?[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)):null,
  /* The color in use: the button that is on, else what the row was drawn with, else the color of the selected words */
  now(row){const kind=row.dataset.pal,on=row.querySelector('.sw.on'),x=on&&on.querySelector('[data-paldel]');
    if(x)return this.hex(kind,x.dataset.paldel.split('|')[1]);if(on)return this.hex(kind,(on.closest('.palown')||{dataset:{}}).dataset.v);if(row.dataset.cur)return this.hex(kind,row.dataset.cur);
    const w=row.dataset.mk==='rtefore'&&row.closest('[data-rtewrap]'),n=w&&RTE_SEL&&RTE_SEL.ed.dataset.rteed===w.dataset.rtewrap&&RTE_SEL.ed.isConnected&&RTE_SEL.r.startContainer;
    return n?rgbHex(getComputedStyle(n.nodeType===1?n:n.parentElement).color)||'':''},
  toggle(row){const b=row.querySelector('[data-palrgb]'),old=row.querySelector('.rgbbox');b.setAttribute('aria-expanded',!old);b.classList.toggle('on',!old);if(old){old.remove();return}
    const v=this.nums(this.now(row))||['','',''];
    row.insertAdjacentHTML('beforeend',`<span class="rgbbox" role="group" aria-label="Color by RGB numbers">${['Red','Green','Blue'].map((l,i)=>`<label>${l}<input type="text" inputmode="numeric" autocomplete="off" data-rgb="${i}" value="${v[i]}" placeholder="0-255"></label>`).join('')}<span class="rgbsw" aria-hidden="true"></span><button type="button" class="btn primary" data-rgbuse>Use</button></span>`);
    this.paint(row);const i=row.querySelector('[data-rgb]');i.focus();i.select()},
  read(row){const v=[...row.querySelectorAll('[data-rgb]')].map(i=>i.value.trim());return v.every(x=>/^\d{1,3}$/.test(x)&&+x<=255)?v.map(x=>(+x).toString(16).padStart(2,'0')).join(''):''},
  paint(row){const h=this.read(row),s=row.querySelector('.rgbsw');s.style.background=h?'#'+h:'';s.classList.toggle('none',!h)},
  use(row){const h=this.read(row);if(!h){toast('Type a number from 0 to 255 in all three boxes');const i=[...row.querySelectorAll('[data-rgb]')].find(i=>!i.value.trim());if(i)i.focus();return}
    const kind=row.dataset.pal,same=PAL[kind].find(v=>this.hex(kind,v)===h.toUpperCase());this.toggle(row);palUse(row,same||(kind==='bg'?h.toUpperCase():'#'+h))}};
document.addEventListener('click',e=>{const o=e.target.closest('[data-palrgb]'),u=e.target.closest('[data-rgbuse]');if(!o&&!u)return;e.preventDefault();e.stopPropagation();const row=(o||u).closest('.palrow');if(o)PRGB.toggle(row);else PRGB.use(row)},true);
/* The boxes are only for picking: nothing else in the app listens to them, and Enter doesn't press Apply in a pop-up */
document.addEventListener('keydown',e=>{if(e.target.dataset&&e.target.dataset.rgb!==undefined&&e.key==='Enter'){e.preventDefault();e.stopPropagation();PRGB.use(e.target.closest('.palrow'))}},true);
document.addEventListener('change',e=>{if(e.target.dataset.rgb!==undefined)e.stopPropagation()},true);
document.addEventListener('input',e=>{const t=e.target;if(t.dataset.rgb===undefined)return;e.stopPropagation();const row=t.closest('.palrow'),B=[...row.querySelectorAll('[data-rgb]')],P=t.value.match(/\d+/g)||[];
  /* "31, 95, 168" pasted in one box fills all three */
  if(P.length===3)P.forEach((x,i)=>{B[i].value=Math.min(255,+x)});else{const v=t.value.replace(/\D/g,'').slice(0,3),n=v&&+v>255?'255':v;if(n!==t.value)t.value=n}
  PRGB.paint(row)},true);
