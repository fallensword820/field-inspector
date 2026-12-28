/* ---------- ZIP buttons for the city (Jacob 2026-12-28) ----------
   Under the ZIP box: every ZIP of the city in the City box, tap one to fill it, tap it again to clear it. Columbus shows 47201 and 47203.
   The list (ZIPLIST) is in the app, so it works with no signal. Indiana only. Drawn and updated together with the boxes in CSZ. */
const ZIPB={
  MANY:12,all:'',/* the city whose long list is open (Indianapolis) */
  key:c=>String(c||'').toLowerCase().replace(/[^a-z ]+/g,' ').trim().replace(/^(st|mt|ft|n|s|e|w) /,(m,a)=>({st:'saint',mt:'mount',ft:'fort',n:'north',s:'south',e:'east',w:'west'})[a]+' ').replace(/ /g,''),
  map:null,
  of(city,st){if(st!==HOME_ST)return [];if(!this.map){this.map=new Map();for(const x of ZIPLIST.split('|')){const m=x.match(/^(.*?) ([\d ]+)$/);this.map.set(this.key(m[1]),m[2].split(' '))}}
    return this.map.get(this.key(city))||[]},
  html(p){const l=this.of(p.city,p.st),z=String(p.zip||'').slice(0,5),k=this.key(p.city);if(!l.length)return '';
    const b=x=>`<button type="button" class="qchip${x===z?' on':''}" data-a="zippick" data-v="${x}" aria-pressed="${x===z}">${x}</button>`,
      head=`<span class="muted">ZIP for ${esc(p.city.trim())}:</span>`;
    if(l.length<=this.MANY)return head+l.map(b).join('');
    if(this.all===k)return head+l.map(b).join('')+'<button type="button" class="qchip add" data-a="zipall">Fewer</button>';
    /* a long list: only the picked one, or the ones that fit what is typed so far */
    const near=z?l.filter(x=>x.startsWith(z)):[];
    return head+(near.length<=this.MANY?near.map(b).join(''):'')+`<button type="button" class="qchip add" data-a="zipall">Show all ${l.length}</button>`},
  /* only when it changed: a button redrawn while it is being tapped would lose the tap */
  draw(p){const r=document.getElementById('fo_zip');if(!r)return;const h=this.html(p);if(r._h===h)return;r._h=h;r.innerHTML=h;r.hidden=!h},
  toggle(){const p=CSZ.read(),k=this.key(p.city);this.all=this.all===k?'':k;this.draw(p)},
  pick(v){const h=document.getElementById('i_city');if(!h)return;const n=CSZ.read();n.zip=n.zip.trim().slice(0,5)===v?'':v;this.all='';
    h.dataset.cpk='cp-zip'+Date.now();h.value=CSZ.join(n);CSZ.paint();
    h.dispatchEvent(new Event('input',{bubbles:true}));h.dispatchEvent(new Event('change',{bubbles:true}))}
};
