/* ---------- X on a Property & client setting: not needed on this inspection (Jacob 2027-01-02) ----------
   "Give me the option to X these sections. If something isn't filled in show on missing report info." Works like the x on an item (11f): a double tap fades the setting to
   one line and leaves it out of the report, what was filled in is kept, and the same X tapped twice brings it back.
   insp.infoOff = {email:1}: this inspection only. 0 = brought back by hand. Which ones start X'd or are deleted is set per template (04v, which also explains 2).
   Report code gets its details through prnInsp, where a setting left out is blank (info._x names them, so the office's inspector name does not take its place).
   File names, the booking, the signed agreement, the radon page and the NPMA-33 form keep using what was filled in.
   Empty settings that are not left out are listed by RCHK (04r) and counted on the inspection screen: INFX.blank. */
const INFX={
  off(i,k){if(!i)return false;const v=(i.infoOff||{})[k];if(v===1)return true;if(v===0)return false;const r=TFL.all(i).find(r=>r.k===k);return v===2?!r||r.del||!TFL.tpl(i):!!(r&&r.x)&&this.empty(i,k)},
  name:k=>{const f=FMAP[k];return k==='city'?'City':f.l},
  empty:(i,k)=>{const v=String((i.info||{})[k]||'').trim();return !v||(k==='city'&&!CSZ.parse(v).city)},
  blank(i){return TFL.list(i).filter(f=>!this.off(i,f.k)&&this.empty(i,f.k))},
  /* the details as the report prints them */
  prn(i){const L=TFL.all(i),K=L.map(r=>r.k).filter(k=>this.off(i,k));return K.length||(TFL.tpl(i)||{}).flds||i.fdef?{...i.info,...Object.fromEntries(K.map(k=>[k,''])),_x:Object.fromEntries(K.map(k=>[k,1])),_f:L.map(r=>r.f)}:i.info},/* _f: the settings in the template's order */
  insp:inf=>inf._x&&inf._x.inspector?'':inf.inspector||REP.inspectorName,
  btn(i,k){const on=this.off(i,k),n=esc(this.name(k)),t=on?`Put ${n} back in the report (tap twice)`:`Leave ${n} out of the report (tap twice)`;
    return `<button type="button" class="mini fldx${on?' offon':''}" data-a="infox" data-k="${k}" data-x2 data-x2say="${on?`Tap the × again to put ${n} back in the report`:`Tap the × again: ${n} not needed`}" aria-pressed="${on}" title="${t}" aria-label="${t}">&times;</button>`},
  /* one field's box on the Property & client page (not on New inspection, where there is no inspection yet) */
  wrap(i,k,html,full){if(!i)return html;
    return this.off(i,k)?`<div class="f fld${full?' full':''} fldoff" id="fx_${k}"><span class="fldn">${esc(FMAP[k].l)}</span><span class="offnote">Not in the report. Tap the &times; twice to put it back.</span>${this.btn(i,k)}</div>`
      :html.replace(/^<div /,`<div id="fx_${k}" `).replace(/<\/div>$/,this.btn(i,k)+'</div>')},
  async tap(k){const i=S.insp;if(!i||!FMAP[k])return;const on=!this.off(i,k),o={...(i.infoOff||{})};o[k]=on?1:0;i.infoOff=o;
    if(!on)UNDO.pend=null;else if(UNDO.pend)UNDO.pend.msg=this.name(k)+' left out of the report';
    await saveInsp();await rerender();if(!on)toast(this.name(k)+' is back in the report')},
  /* what an undo step did */
  step(b,a){const K=Object.keys({...b,...a}).filter(k=>!!(b||{})[k]!==!!(a||{})[k]);return K.length===1&&FMAP[K[0]]?this.name(K[0])+': '+((a||{})[K[0]]?'left out of the report':'back in the report'):'Property & client changed'},
  /* opens the page at one setting, with a yellow frame around it for a moment */
  go(k){go('info');setTimeout(()=>{const el=document.getElementById('fx_'+k);if(!el)return;scrollTo(0,el.getBoundingClientRect().top+scrollY-(document.querySelector('.top')?.offsetHeight||56)-16);el.style.outline='3px solid var(--warn)';setTimeout(()=>el.style.outline='',2500)},250)}};
