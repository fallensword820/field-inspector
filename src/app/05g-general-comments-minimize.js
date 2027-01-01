/* ---------- Minimize "General comments" in Edit template (Jacob 2026-12-31) ----------
   The gray General comments bar of an item opens and closes its list, like the rows' "Comments for ..." do.
   The last tap is remembered on this device and used for every item (gcmin), so a long list stays out of the way until he opens one again.
   OPEN keeps an item's list open when the app opened it itself (+ Add comment, a move, undo, a search hit); that does not change what is remembered.
   Items without rows have no bar: their comments are the only ones there. Screen only; the template is never touched. */
const TCGEN={det:it=>'tcr_'+it.id+'_',of:it=>$app.querySelector(`details.tcgen[data-det="${CSS.escape(TCGEN.det(it))}"]`),
  wrap(it,rows,n,html){if(!rows)return html;const det=this.det(it);
    return `<details class="tcgen" data-det="${esc(det)}"${OPEN.has(det)||localGet('gcmin')!=='1'?' open':''}><summary class="cgh gen"><span class="grow">General comments (any material) · <span class="gcn">${n}</span></span><span class="edcar"><span class="m">&#9662; Minimize</span><span class="o">&#9656; Open</span></span></summary>${html}</details>`}};
$app.addEventListener('click',e=>{const s=e.target.closest&&e.target.closest('.tcgen>summary');if(!s)return;const shut=s.parentElement.open;/* before the tap does its work */
  localSet('gcmin',shut?'1':'');if(shut)for(const k of [...OPEN])if(/^tcr_.+_$/.test(k))OPEN.delete(k)});
