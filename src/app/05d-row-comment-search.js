/* ---------- Search box in a row's comments, in Edit template (Jacob 2026-12-29) ---------- */
/* "Comments for Main wire (51)" gets a search box on top. Typing hides the comments that don't match; nothing in the template changes.
   The comments under no row have the same box. Lists shorter than TCQ.MIN have none.
   TCQ.q keeps what was typed per list, so a re-drawn item (tiPatch, render) keeps its search. It is dropped when the row or the item is closed,
   when a comment is added, and when the app has to show a comment that the search hides (undo, the section search). */
const TCQ={MIN:4,q:new Map(),
  html(det,n,label){return n<this.MIN?'':`<div class="tcsr"><input type="search" class="isrch" id="tcq_${esc(det)}" data-tcq="${esc(det)}" value="${esc(this.q.get(det)||'')}" placeholder="&#128269; Search ${esc(label)}" aria-label="Search ${esc(label)}" autocomplete="off"><span class="tcqn" role="status"></span></div>`},
  apply(root){for(const t of root.querySelectorAll('[data-tcq]'))this.run(t)},
  run(t){const list=t.closest('.tcsr').parentElement,q=(this.q.get(t.dataset.tcq)||'').trim(),B=[...list.querySelectorAll(':scope>.tcbox')];let n=0,h=null;
    for(const el of list.children){if(el.matches('.tcsub')){h=el;h.hidden=!!q}else if(el.matches('.tcbox')){const hit=!q||hasWords(el.querySelector('textarea').value,q);el.hidden=!hit;if(hit){n++;if(h)h.hidden=false}}}
    /* the up and down arrows would swap with a hidden comment, so they are away while searching */
    list.classList.toggle('tcqon',!!q);t.closest('.tcsr').querySelector('.tcqn').textContent=!q?'':n?`${n} of ${B.length}`:'No comment matches.'},
  clear(det){if(!this.q.delete(det))return;const t=$app.querySelector(`[data-tcq="${CSS.escape(det)}"]`);if(t){t.value='';this.run(t)}},
  /* the item was closed */
  drop(it){for(const k of [...this.q.keys()])if(k.startsWith('tcr_'+it.id+'_'))this.q.delete(k)},
  show(ta){const b=ta&&ta.closest('.tcbox');for(let d=b&&b.closest('details');d;d=d.parentElement.closest('details'))d.open=true;if(b&&b.hidden){const t=b.parentElement.querySelector(':scope>.tcsr>[data-tcq]');if(t)this.clear(t.dataset.tcq)}}};
$app.addEventListener('input',e=>{const t=e.target;if(!t.dataset||t.dataset.tcq===undefined)return;if(t.value.trim())TCQ.q.set(t.dataset.tcq,t.value);else TCQ.q.delete(t.dataset.tcq);TCQ.run(t)});
$app.addEventListener('toggle',e=>{const d=e.target;if(d.matches&&d.matches('details.tcrow,details.tcgen')&&!d.open&&d.isConnected)TCQ.clear(d.dataset.det)},true);
