/* ---------- x on an item leaves it out of the report instead of deleting it (Jacob 2026-12-29) ----------
   "Don't fully delete - if I double tap X minimize/fade. Don't print that row in said section." A double tap on the x at the right end of an item's bar
   (Flashing, Skylights...) sets it.off = 1: the item fades to its one top line and stays where it was with everything filled in. The same x, tapped twice, puts it back.
   Only this item in this section of this inspection; never the template. An item left out prints nowhere (section, Summary, counts, photos, NPMA-33) and is not
   counted as work left or as a Defect. The key is removed again when it comes back, so merge3 can combine two devices' copies.
   Report code gets its sections through prnInsp / prnSec, so nothing further down has to know about it. Photos he put in a header spot himself stay there. */
const prnSec=s=>s.items.some(x=>x.off)?{...s,items:s.items.filter(x=>!x.off)}:s;
const prnInsp=i=>{const inf=INFX.prn(i);/* Property & client settings left out (04u) */return inf!==i.info||i.sections.some(s=>s.items.some(x=>x.off))?{...i,info:inf,info0:i.info,sections:i.sections.map(prnSec)}:i};
const offX=it=>{const n=esc(it.name),t=it.off?`Put ${n} back in the report (tap twice)`:`Leave ${n} out of the report (tap twice)`;
  return `<button class="mini${it.off?' offon':''}" data-a="delitem" data-item="${it.id}" data-x2 data-x2say="${it.off?`Tap the × again to put ${n} back in the report`:`Tap the × again to leave ${n} out of the report`}" aria-pressed="${!!it.off}" title="${t}" aria-label="${t}">&times;</button>`};
const offCard=(it,col)=>`<div class="card item itoff" id="it_${it.id}" style="--ic:${col}"><div class="row"><h3 class="grow"><button type="button" class="ihead" data-a="offsay" data-item="${it.id}">${esc(it.name)}</button></h3><span class="itbtns">${offX(it)}</span></div><div class="offnote">Not in the report. Tap the &times; twice to put it back.</div></div>`;
async function offTap(iid){const it=findItem(iid);if(!it)return;if(it.off){delete it.off;UNDO.pend=null}else{it.off=1;if(UNDO.pend)UNDO.pend.msg=it.name+' left out of the report'}
  await saveInsp();await rerender();if(!it.off)toast(it.name+' is back in the report')}
