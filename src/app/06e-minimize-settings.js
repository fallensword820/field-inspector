/* ---------- Minimize the cards in More (Jacob 2026-12-31) ----------
   "in settings for everything. such as company, booking, features, give me minimize feature."
   Every settings card with a heading folds to its heading: tap the heading or its arrow. "Minimize all" and "Open all" sit above the cards of a page.
   Runs after render() (colorCards calls paint), so a new card in an MG group folds with no extra work, as long as it starts with a <b> heading
   (or a .row that starts with one). The choice is kept per card on this device (mgmin). Cards start open.
   A jump to a card (Find a setting, the to-do list's Open) opens it for that visit only; what is remembered does not change. */
const MGF={pg:'',tmp:new Set(),
  get(){try{return JSON.parse(localGet('mgmin')||'{}')||{}}catch(e){return {}}},
  save(o){localSet('mgmin',JSON.stringify(o))},
  key:c=>(c.parentElement.classList.contains('mgc')?c.parentElement:c).id,
  cards:()=>[...$app.querySelectorAll('.mgf')],
  paint(){const pg=S.view+':'+(S.mg||'');if(pg!==this.pg){this.pg=pg;this.tmp.clear()}
    if(!['menu','mgrp','agrset'].includes(S.view))return;const M=this.get();let n=0,first=null;
    for(const c of $app.querySelectorAll(S.view==='agrset'?'main>.card[id]':'.mgc>.card')){const f=c.firstElementChild,h=f&&(f.tagName==='B'||f.matches('.row')&&f.firstElementChild&&f.firstElementChild.tagName==='B')?f:null;
      if(!h||!this.key(c))continue;n++;first=first||c;if(h.classList.contains('mgfh'))continue;
      const t=(h.tagName==='B'?h:h.firstElementChild).textContent.replace(/\s+/g,' ').trim(),v=document.createElement('button');
      c.classList.add('mgf');h.classList.add('mgfh');v.type='button';v.className='mgfv';v.setAttribute('aria-label',t);h.appendChild(v);this.set(c,!!M[this.key(c)]&&!this.tmp.has(this.key(c)))}
    if(n>1&&!$app.querySelector('.mgfall')){const d=document.createElement('div');d.className='mgfall';d.innerHTML='<button type="button" class="btn" data-mgfall="1">&#9652; Minimize all</button><button type="button" class="btn" data-mgfall="">&#9662; Open all</button>';
      const at=first.closest('.mgc')||first,box=at.parentElement;box.insertBefore(d,box.querySelector(':scope>.mgc')||at)}},
  set(c,min){c.classList.toggle('min',min);const v=c.querySelector('.mgfv');v.textContent=min?'\u25B8':'\u25BE';v.title=min?'Open':'Minimize';v.setAttribute('aria-expanded',String(!min))},
  put(cards,min){const M=this.get();for(const c of cards){const k=this.key(c);this.tmp.delete(k);if(min)M[k]=1;else delete M[k];this.set(c,min)}this.save(M)},
  /* a jump to something inside a minimized card */
  show(el){const c=el&&(el.closest('.mgf.min')||el.querySelector(':scope>.mgf.min'));if(c){this.tmp.add(this.key(c));this.set(c,false)}}};
$app.addEventListener('click',e=>{const t=e.target,a=t.closest('[data-mgfall]');if(a){MGF.put(MGF.cards(),!!a.dataset.mgfall);return}
  const h=t.closest('.mgfh');if(!h)return;const b=t.closest('button,a,input,select,textarea,label');if(b&&h.contains(b)&&!b.classList.contains('mgfv'))return;
  const c=h.parentElement;MGF.put([c],!c.classList.contains('min'))});
