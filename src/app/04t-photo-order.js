/* ---------- Order of the photos (Jacob 2027-01-02: "Sometimes the last photo i add i want to show up first or 3rd") ----------
   Every photo in a photo grid shows its number. Tapping it shows the photos small; a tap on a place puts the photo there and the others move over.
   Photos in a section header spot have no number: they keep their place in the list and are passed over.
   The numbers are counted by CSS (.ord in 00-page), so adding, deleting or a header button never needs a redraw for them. */
const PORD={
  /* the list with pid at place `to` (0 = first) among the photos not in `used` */
  move(L,pid,to,used=new Set()){const V=L.filter(p=>!used.has(p)),at=V.indexOf(pid);if(at<0)return L;V.splice(at,1);V.splice(Math.max(0,Math.min(to,V.length)),0,pid);let k=0;return L.map(p=>used.has(p)?p:V[k++])},
  async used(pid){const s=S.insp.sections.find(x=>secAllPh(x).includes(pid));return s?hpItemSet(s,await designOf(S.insp)):new Set()},
  async ask(item,pid){const it=findItem(item);if(!it)return;const used=await this.used(pid),V=(it.photos||[]).filter(p=>!used.has(p)),at=V.indexOf(pid);if(at<0||V.length<2||document.querySelector('.pordov'))return;
    const pics=await Promise.all(V.map(async p=>`<img alt="" src="${await thumbURL(p)}">`)),o=document.createElement('div');o.className='overlay pordov';
    o.innerHTML=`<div class="dialog" role="dialog" aria-modal="true" aria-label="Change the order of the photos"><b>Where should photo ${at+1} go?</b><div class="muted">Tap a place. The other photos move over. The report uses this order.</div>
      <div class="pordg">${V.map((p,i)=>`<button type="button" class="pordb${i===at?' on':''}" data-to="${i}" aria-label="${i===at?`Photo ${i+1}, the one you are moving`:`Put it at place ${i+1}`}">${pics[i]}<b>${i+1}</b>${i===at?'<span>This one</span>':''}</button>`).join('')}</div><button type="button" class="btn" data-x>Cancel</button></div>`;
    document.body.appendChild(o);o.querySelector('.pordb.on').focus({preventScroll:true});
    o.onclick=async e=>{const b=e.target.closest('.pordb');if(!b){if(e.target===o||e.target.closest('[data-x]'))o.remove();return}
      o.remove();const to=+b.dataset.to;if(to===at)return;
      /* looked up again: sync may have brought in a newer copy while the box was open */
      const now=findItem(item);if(!now||!(now.photos||[]).includes(pid))return;now.photos=this.move(now.photos,pid,to,await this.used(pid));await saveInsp();await rerender();toast(`Photo ${at+1} is now photo ${to+1}`)}}
};
