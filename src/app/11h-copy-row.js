/* ---------- Copy a row to other items or sections (Jacob 2026-12-31) ----------
   "Give me the option to copy a row to another item or section. Keep the share feature as is. I want the row names to be the same but have slightly
   different comments." The copy (name, options, comments) has its own ids and no link (rk, sc, hid), so nothing done to it reaches the row it came from.
   In an item that is shared with other sections the copy is marked own (only this section), or sharing would send it on to all of them.
   An item that already has a row of that name can't be picked: two rows with one name in an item can't be told apart. */
const RCP={
  btn(si,ii,it,rid){const t=S.tpl;if(!t||t.locked||t.id===RE_TPL||it.npma||!shRows(it).some(r=>r.id===rid))return '';
    return `<button type="button" class="mini shchip rcpb" data-a="rcopy" data-k="${si}:${ii}:${esc(rid)}" title="Puts a separate copy of this row in other items or sections">&#10697; Copy row to…</button>`},
  has:(p,nm)=>shRows(p).some(r=>shLow(r.name)===shLow(nm)),
  /* Put row r of item `it` in item p of section s2. pick = the comments to take, room = a typed "living room" becomes {room} in another section */
  put(s,it,r,s2,p,pick,room){const id='r'+uid(),own=!!p.share&&shPeers(S.tpl.sections,p).length>0,lids=new Map();
    for(const c of pick)if(c.lid)lids.set(c.lid,uid());
    p.mrows=[...mrowsOf(p),{id,name:r.name,opts:[...(r.opts||[])],...(optGet(it,r.id)?{opt:1}:{}),...(snaGet(it,r.id)?{sna:1}:{}),...(FADE.get(it,r.id,'row')?{sro:1}:{}),...(own?{own:1}:{})}];
    p.comments=[...(p.comments||[]).map(cm),...pick.map(c=>{const x=shClone(c);for(const k of ['sc','own','osc'])delete x[k];x.uses=0;x.mg=id+'|'+(mgVal0(c.mg)||'*');
      /* follow-ons stay with their lead-in when both are copied */
      if(x.lid)x.lid=lids.get(x.lid);if(x.ul){if(lids.has(x.ul))x.ul=lids.get(x.ul);else delete x.ul}
      if(room&&s2!==s)x.t=shToRoom(x.t,s);if(own)x.own=1;return x})];
    return id},
  dlg(si,ii,rid){const T=S.tpl,s=T.sections[si],it=s.items[ii],r=shRows(it).find(x=>x.id===rid),nm=r.name,A=shRowC(it,r).filter(c=>c.t.trim()),nw=(it.name||'').trim()||nm;
    const cn=n=>`${n} comment${n===1?'':'s'}`,sel=new Set(),take=new Set(A.keys()),lit=A.filter(c=>shNamesRoom(c.t,s)).length;let q='';const open=new Set();
    const P=T.sections.map((s2,a)=>({s:s2,a,L:[...s2.items.map((x,b)=>({k:a+':'+b,s:s2,it:x})).filter(x=>x.it!==it&&(x.it.name||'').trim()&&!x.it.npma).map(x=>({...x,has:RCP.has(x.it,nm)})),
      ...(s2.items.some(x=>shLow(x.name)===shLow(nw))?[]:[{k:a+':',s:s2,nu:1}])]})),all=P.flatMap(x=>x.L);
    const same=all.filter(x=>x.it&&!x.has&&x.s!==s&&shName(x.it)===shName(it));
    return new Promise(res=>{const o=document.createElement('div');o.className='overlay';const d=document.createElement('div');d.className='dialog mvdlg shdlg rcpdlg';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','Copy a row to other items');o.appendChild(d);
      const info=x=>{if(x.has)return `Already has a “${esc(nm)}” row`;const n=x.it&&x.it.share?shPeers(T.sections,x.it).length:0;return n?`Only here, not in the ${n===1?'other section':n+' other sections'} it is shared with`:''};
      const line=(x,full)=>{const i=x.nu?'':info(x);return `<label class="mvck${x.has?' off':''}"><input type="checkbox" data-ck="${x.k}"${sel.has(x.k)?' checked':''}${x.has?' disabled':''}><span style="display:block">${full?`<b>${esc(x.s.name||'Unnamed section')}</b> › `:''}${x.nu?`+ New item “${esc(nw)}” with only this row`:esc(x.it.name)}${i?`<span class="muted shinfo">${i}</span>`:''}</span></label>`};
      const list=()=>{if(q){const H=all.filter(x=>hasWords((x.s.name||'')+' '+(x.nu?nw:x.it.name),q));return H.map(x=>line(x,1)).join('')||'<div class="muted">No item matches.</div>'}
        return (same.length?`<div class="shhd rcph">“${esc(itemBase(it))}” in other sections</div>${same.map(x=>line(x,1)).join('')}<div class="shhd">All sections</div>`:'')+
          P.filter(x=>x.L.length).map(x=>`<details class="mvgrp" data-s="${x.a}"${open.has(x.a)?' open':''}><summary>${esc(x.s.name||'Unnamed section')}${x.s===s?' <span class="muted">(this section)</span>':''}</summary>${x.L.map(y=>line(y)).join('')}</details>`).join('')};
      d.innerHTML=`<b>&#10697; Copy “${esc(nm)}” to…</b><div class="muted">Each copy is separate: same row name, and you can change its comments without changing this one.</div>
       <div class="mvbody"><input type="search" data-mvq placeholder="Find a section or item…" aria-label="Find a section or item"><div class="mvlist rcpl">${list()}</div>
       ${A.length?`<details class="mvgrp"><summary>Comments to copy: <span data-cn></span></summary>${A.map((c,k)=>`<label class="mvck"><input type="checkbox" data-tk="${k}" checked><span>${c.def?'&#9733; ':''}${esc(cmtShow(c.t))}</span></label>`).join('')}</details>`:'<div class="muted">This row has no comments yet. Its name and options are copied.</div>'}
       ${lit?`<label class="mvck"><input type="checkbox" data-room checked><span style="display:block">${lit===1?'1 comment says':lit+' comments say'} “${esc(shWords(s)[0])}”. In the copies, use that section's own name<span class="muted shinfo">Changes it to {room} in the copies only.</span></span></label>`:''}</div>
       <div class="row"><button type="button" class="btn" data-x>Cancel</button><button type="button" class="btn grow" data-go hidden>Copy and open</button><button type="button" class="btn primary grow" data-ok></button></div>`;
      const ok=d.querySelector('[data-ok]'),go=d.querySelector('[data-go]'),lab=()=>{const n=sel.size;ok.disabled=!n;ok.textContent=n>1?`Copy to ${n} places`:'Copy';go.hidden=n!==1;const c=d.querySelector('[data-cn]');if(c)c.textContent=take.size===A.length?`all ${A.length}`:`${take.size} of ${A.length}`};lab();
      const done=v=>{o.remove();res(v)};
      o.addEventListener('click',e=>{const t=e.target;if(t===o||t.closest('[data-x]'))return done(null);
        if(t.matches('[data-ck]')){t.checked?sel.add(t.dataset.ck):sel.delete(t.dataset.ck);for(const y of d.querySelectorAll(`[data-ck="${t.dataset.ck}"]`))y.checked=t.checked;return lab()}
        if(t.matches('[data-tk]')){t.checked?take.add(+t.dataset.tk):take.delete(+t.dataset.tk);return lab()}
        if(t.closest('[data-ok],[data-go]')&&sel.size){const rm=d.querySelector('[data-room]');done({L:all.filter(x=>sel.has(x.k)),pick:A.filter((c,k)=>take.has(k)),room:!!rm&&rm.checked,nw,open:!!t.closest('[data-go]')})}});
      o.addEventListener('toggle',e=>{const g=e.target.closest&&e.target.closest('.mvgrp[data-s]');if(g)g.open?open.add(+g.dataset.s):open.delete(+g.dataset.s)},true);
      o.addEventListener('input',e=>{if(e.target.matches('[data-mvq]')){q=e.target.value.trim();d.querySelector('.rcpl').innerHTML=list()}});
      document.body.appendChild(o)})},
  async go(k){shFlush();const [a,b,rid]=k.split(':'),T=S.tpl,s=T.sections[+a],it=s.items[+b];it.comments=(it.comments||[]).map(cm);const r=shRows(it).find(x=>x.id===rid);if(!r)return;
    if(!shLow(r.name)){toast('Give the row a name first');return}
    const w=await this.dlg(+a,+b,rid);if(!w)return;const nm=r.name;let last;
    for(const x of w.L){let p=x.it;if(!p){p={id:uid(),name:w.nw,mats:[],comments:[]};x.s.items.push(p)}last={s:x.s,p,id:this.put(s,it,r,x.s,p,w.pick,w.room)}}
    if(w.open){S.openCmt=T.sections.indexOf(last.s)+':'+last.s.items.indexOf(last.p);OPEN.add('tcr_'+last.p.id+'_'+last.id)}
    await rerender();if(w.open)this.show(last);
    toast(`Copied “${nm}” to ${w.L.length===1?`${last.s.name} › ${last.p.name}`:w.L.length+' places'}. Tap Save template to keep it.`)},
  /* Go to the new row. The sections further down are drawn a moment after the page (Edit template opens in two steps). */
  show({s,id},n=0){const el=document.getElementById('tmrn_'+id);if(!el){if(n<40)setTimeout(()=>this.show({s,id},n+1),100);return}
    const sec=tplSecEl(s.id);if(sec&&sec.classList.contains('shut'))edShutToggle(sec);for(let d=el.closest('details');d;d=d.parentElement.closest('details'))d.open=true;
    const box=el.closest('.tmrow'),to=()=>{if(box.isConnected)scrollBy(0,box.getBoundingClientRect().top-tplTopY()-8)};to();/* again once the comments above have their real height (content-visibility) */for(const ms of [60,200,400])setTimeout(to,ms);box.classList.add('flash');setTimeout(()=>box.classList.remove('flash'),1300)}};
