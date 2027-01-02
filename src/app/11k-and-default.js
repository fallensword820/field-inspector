
/* ---------- "And" on a default comment (Jacob 2027-01-02) ----------
   "On default comments give me a 'and' button. If I select this the default keeps its current place and does not remove if I add additional comments."
   p.and on a picked ★ default: dropAuto (02) leaves it alone. Off at first, in this inspection only. A default he ticked himself (no p.auto) already stays, so it
   shows as on. The button is beside every default in the comment list (always there, so the list doesn't shift when the default goes) and on its picked box, also when
   that is minimized. Tapped beside a default that is not in the report, it puts that default back, in first place. */
const ANDD={
  is:(it,p)=>!!p&&(!!p.auto||(it.comments||[]).some(c=>{c=cm(c);return c.def&&pkIs(it,p,c)})),
  on:p=>!p.auto||!!p.and,
  html(it,p,x='',ci){const on=!!p&&this.on(p);return `<button type="button" class="andb${on?' on':''}${x}" data-a="pkand" data-item="${it.id}" ${p?`data-pk="${p.id}"`:`data-c="${ci}"`} aria-pressed="${on}" aria-label="And: keep this default when I add other comments" title="${on?'This default stays when you add other comments (tap to turn off)':'Keep this default when I add other comments'}">${on?'&#10003; ':''}And</button>`},
  chip(it,c,ci){return this.html(it,(it.picked||[]).find(p=>pkIs(it,p,c)),'',ci)},
  card(it,p,x){return this.is(it,p)?this.html(it,p,' '+x):''},
  async tap(iid,pid,ci){const it=findItem(iid);let p=it&&(it.picked||[]).find(x=>x.id===pid);
    if(it&&!p&&ci!==undefined){const c=cm((it.comments||[])[+ci]);if(!c||!c.def)return;const {auto,...q}=autoPk(c,secOfItem(it),it),k=(it.picked=it.picked||[]).findIndex(x=>pkRow(it,x)===cRow(it,c));
      it.picked.splice(k<0?it.picked.length:k,0,q);await itRedraw(it);await saveInsp();toast('The default is back, and stays when you add other comments');return}
    if(!p)return;const on=!this.on(p);
    if(on)p.and=1;else{delete p.and;p.auto=true}
    await itRedraw(it);await saveInsp();toast(on?'And is on: this default stays when you add other comments':'And is off: adding another comment removes this default')}};
