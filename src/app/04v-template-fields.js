/* ---------- Property & client settings chosen per template (Jacob 2027-01-02) ----------
   "Allow that [start X'd] in edit template. Also allow changing the order. Adding and deleting from template."
   t.flds = [{id, x:1 starts X'd, del:1 deleted, l: name of a setting of his own, opts: its choices}], in the order they show. A template without it uses FIELDS.
   Deleted ones stay in the list with del, so they can be put back and two devices' copies combine by id (merge3). A built-in setting the list doesn't know yet goes last.
   His own settings have ids c_..., are kept in insp.info like the others, and insp.fdef keeps their names in case the template is gone. Choices changed on an inspection
   go in FOPTS, as for every setting. Address, city, client, date and inspector can't be deleted: bookings, file names, agreements and the calendar need them.
   Inspections already started: order, new names and added settings are read from the template as it is now. Start X'd and deleted count only where the setting is still
   empty, so nothing filled in disappears from a report. A new inspection gets them written down (start): infoOff 1 = X'd, 2 = deleted in the template, 0 = brought back by hand. */
const TFL={by:new Map(),CORE:new Set(['address','city','client','date','inspector']),B:Object.fromEntries(FIELDS.map(f=>[f.k,f])),
  async need(){const A=await DB.view('templates');this.by=new Map([...A].reverse().map(t=>[t.name,t]))},
  tpl(i){return i._tpl||this.by.get(i.templateName)||null},
  own:k=>/^c_/.test(k),
  def(k,l,opts){return FMAP[k]={k,l:l||'Setting',opts:opts||[],mode:'multi'}},
  /* every setting the template knows, deleted ones too: [{k,f,x,del}] */
  rows(t){const out=[],seen=new Set();for(const e of (t&&t.flds)||[]){if(!e||seen.has(e.id))continue;const f=this.B[e.id]||(this.own(e.id)?this.def(e.id,e.l,e.opts):null);if(!f)continue;seen.add(e.id);out.push({k:e.id,f,x:!!e.x,del:!!e.del&&!this.CORE.has(e.id)})}
    for(const f of FIELDS)if(!seen.has(f.k))out.push({k:f.k,f,x:false,del:false});return out},
  all(i){const L=this.rows(this.tpl(i)),d=i.fdef||{};for(const k of Object.keys(d))if(!L.some(r=>r.k===k)&&String((i.info||{})[k]||'').trim())L.push({k,f:this.def(k,d[k]),x:false,del:false});return L},
  /* the ones an inspection shows */
  list(i){return this.all(i).filter(r=>!this.gone(i,r)).map(r=>r.f)},
  gone(i,r){const v=(i.infoOff||{})[r.k];return v===2?r.del||!this.tpl(i):v!==0&&r.del&&INFX.empty(i,r.k)},
  /* New inspection: no X'd ones, they come up faded once it is started */
  fresh(t){return this.rows(t).filter(r=>!r.del&&(!r.x||this.CORE.has(r.k))).map(r=>r.f)},
  /* what a new inspection keeps of it */
  start(t){const o={},d={};for(const r of this.rows(t)){if(r.del)o[r.k]=2;else if(r.x)o[r.k]=1;if(this.own(r.k)&&!r.del)d[r.k]=r.f.l}
    return {...(Object.keys(o).length?{infoOff:o}:{}),...(Object.keys(d).length?{fdef:d}:{})}},
  names(i){for(const f of this.list(i))if(this.own(f.k)&&(i.fdef||{})[f.k]!==f.l)i.fdef={...(i.fdef||{}),[f.k]:f.l}},
  /* another template picked on New inspection: its settings, with what was typed so far */
  swap(){const e=document.getElementById('n_fields'),s=document.getElementById('n_tpl');if(!e||!s)return;const t=(S.ntpls||[]).find(x=>x.id===s.value);if(!t)return;
    S.nv=S.nv||{};for(const x of e.querySelectorAll('[data-info]'))S.nv[x.dataset.info]=x.value;e.innerHTML=infoFields(S.nv,null,t)},
  /* ---- Edit template ---- */
  save(t){t=t||S.tpl;const old=new Map((t.flds||[]).map(e=>[e.id,e]));return t.flds=this.rows(t).map(r=>old.get(r.k)||{id:r.k})},
  n(t){return this.rows(t).filter(r=>!r.del).length},
  row(r){const n=esc(INFX.name(r.k)),own=this.own(r.k),c=own?optsFor(r.k).length:0;
    return `<div class="tfrow${r.x?' x':''}" data-tf="${r.k}"><button type="button" class="tfgrip" data-tfg aria-label="Move ${n}: drag, or use the up and down arrow keys" title="Drag to move">&#9776;</button>
     ${own?`<button type="button" class="tfname own" data-a="tfedit" data-k="${r.k}"><span>${n}</span><small>Yours${c?`, ${c} choice${c===1?'':'s'}`:''}. Tap to change</small></button>`:`<span class="tfname">${n}</span>`}
     <button type="button" class="qchip${r.x?' on':''}" data-a="tfx" data-k="${r.k}" aria-pressed="${r.x}" title="Starts X'd on every new inspection">Starts X'd</button>
     ${this.CORE.has(r.k)?'<span class="tflock" title="The app needs this one, so it can\'t be deleted">&#128274;</span>':`<button type="button" class="mini" data-a="tfdel" data-k="${r.k}" data-x2="${n}" aria-label="Delete ${n} (tap twice)" title="Delete (tap twice)">&times;</button>`}</div>`},
  body(t){const R=this.rows(t),D=R.filter(r=>r.del);
    return `<div class="muted">For this template only. Drag &#9776; to change the order on the inspection and in the report. <b>Starts X'd</b> means new inspections leave it out until you tap its X twice. Settings with a lock are needed by the app.</div>
     <div class="tflist">${R.filter(r=>!r.del).map(r=>this.row(r)).join('')}</div>
     <button type="button" class="btn" data-a="tfadd">+ Add your own setting</button>
     ${D.length?`<div style="font-weight:700;margin-top:6px">Deleted</div><div class="muted">Tap one to put it back.</div><div class="qchips">${D.map(r=>`<button type="button" class="qchip" data-a="tfback" data-k="${r.k}">+ ${esc(INFX.name(r.k))}</button>`).join('')}</div>`:''}
     <div class="muted">Inspections you already started keep everything that was filled in.</div>`},
  card(t){return `<details class="card cmts" data-det="tfld"${OPEN.has('tfld')?' open':''}><summary>Property &amp; client settings (<span id="tfn">${this.n(t)}</span>)</summary><div id="tfbox" style="display:flex;flex-direction:column;gap:8px;margin-top:6px">${this.body(t)}</div></details>`},
  /* only this card is drawn again: the whole editor takes 2 s on a phone */
  draw(){const e=document.getElementById('tfbox');if(!e)return;e.innerHTML=this.body(S.tpl);document.getElementById('tfn').textContent=this.n(S.tpl)},
  async tap(a,b){const t=S.tpl,k=b.dataset.k;if(!t||t.locked)return;if(a==='tfadd')return this.dialog();if(a==='tfedit')return this.dialog(k);
    const e=this.save(t).find(x=>x.id===k);if(!e)return;
    if(a==='tfx'){if(e.x)delete e.x;else e.x=1}else if(a==='tfdel')e.del=1;else if(a==='tfback')delete e.del;this.draw();
    const c=document.querySelector(`#tfbox [data-a="tfx"][data-k="${k}"]`);if(a!=='tfdel'&&c)c.focus({preventScroll:true})},
  dialog(k){const f=k?FMAP[k]:null,o=document.createElement('div');o.className='overlay';
    o.innerHTML=`<form class="dialog" role="dialog" aria-modal="true" aria-label="${f?'Change this setting':'Add your own setting'}"><b>${f?'Change this setting':'Add your own setting'}</b>
     <label class="f">Name<input type="text" id="tf_l" maxlength="60" value="${esc(f?f.l:'')}" placeholder="Number of stories"></label>
     <label class="f">Choices to tap, with a comma between them (optional)<input type="text" id="tf_o" value="${esc(f?optsFor(k).join(', '):'')}" placeholder="1, 1.5, 2"></label>
     <div class="muted">You can always type something else on the inspection.</div><div class="muted" data-err style="color:var(--bad)" role="alert"></div>
     <div class="row"><button type="button" class="btn grow" data-x>Cancel</button><button class="btn primary grow">${f?'Done':'Add'}</button></div></form>`;
    document.body.appendChild(o);const l=o.querySelector('#tf_l');l.focus();o.querySelector('[data-x]').onclick=()=>o.remove();l.oninput=()=>{o.querySelector('[data-err]').textContent=''};
    o.querySelector('form').onsubmit=async ev=>{ev.preventDefault();const t=S.tpl,n=l.value.replace(/\s+/g,' ').trim(),c=[...new Set(multiList(o.querySelector('#tf_o').value))],err=m=>{o.querySelector('[data-err]').textContent=m;l.focus()};
      if(!n)return err('Type a name first.');const same=this.rows(t).find(r=>r.k!==k&&[INFX.name(r.k),r.f.l].some(x=>x.toLowerCase()===n.toLowerCase()));
      if(same)return err(same.del?`"${n}" is in the Deleted list below. Put it back from there.`:`There is already a setting called "${n}".`);
      o.remove();const L=this.save(t);let e=L.find(x=>x.id===k);if(!e)L.push(e={id:'c_'+uid()});e.l=n;if(c.length)e.opts=c;else delete e.opts;
      if(FOPTS[e.id]&&JSON.stringify(FOPTS[e.id])!==JSON.stringify(c)){delete FOPTS[e.id];await saveFopts()}
      this.draw();const r=document.querySelector(`#tfbox [data-tf="${e.id}"]`);if(r){r.scrollIntoView({block:'nearest'});r.classList.add('flash');setTimeout(()=>r.classList.remove('flash'),1300)}}},
  /* the order on the screen becomes the order in the template; deleted ones keep their place at the end */
  order(){const K=[...document.querySelectorAll('#tfbox .tfrow')].map(x=>x.dataset.tf),L=this.save(),at=new Map(K.map((k,i)=>[k,i])),w=e=>at.has(e.id)?at.get(e.id):1e3;if(L.every((e,i)=>!i||w(L[i-1])<=w(e)))return;
    S.tpl.flds=[...L].sort((a,b)=>w(a)-w(b));THIST.soon(50)},
  /* what an undo step did */
  step(b,a){const B=new Map((b||[]).map(e=>[e.id,e])),A=new Map((a||[]).map(e=>[e.id,e])),nm=e=>this.own(e.id)?e.l:INFX.name(e.id),T='Property & client settings';
    for(const [k,e] of A){const o=B.get(k)||{};if(!!o.del!==!!e.del)return nm(e)+(e.del?' removed':' put back');if(!!o.x!==!!e.x)return nm(e)+(e.x?" starts X'd":" no longer starts X'd");if(!B.has(k)&&this.own(k))return nm(e)+' added'}
    for(const [k,e] of B)if(!A.has(k)){if(e.del)return nm(e)+' removed';if(e.x)return nm(e)+" starts X'd";if(this.own(k))return nm(e)+' added'}
    return T+' changed'}};
/* dragging a row by its grip; near the top or bottom edge the page scrolls along */
(()=>{let d=null;const rows=()=>[...document.querySelectorAll('#tfbox .tfrow')];
  const place=()=>{if(!d)return;const top=(document.querySelector('.top')?.offsetHeight||56);if(d.y<top+70)scrollBy(0,-9);else if(d.y>innerHeight-110)scrollBy(0,9);
    for(const r of rows()){if(r===d.r)continue;const q=r.getBoundingClientRect(),up=r.compareDocumentPosition(d.r)&Node.DOCUMENT_POSITION_FOLLOWING;if(up?d.y<q.top+q.height/2:d.y>q.top+q.height/2){if(up){r.before(d.r);break}else r.after(d.r)}}
    d.f=requestAnimationFrame(place)};
  const end=()=>{if(!d)return;cancelAnimationFrame(d.f);d.r.classList.remove('drag');d=null;TFL.order()};
  $app.addEventListener('pointerdown',e=>{const g=e.target.closest('[data-tfg]');if(!g||g.disabled||e.button>0||d||S.tpl.locked)return;e.preventDefault();g.focus({preventScroll:true});d={r:g.closest('.tfrow'),y:e.clientY,id:e.pointerId};d.r.classList.add('drag');d.f=requestAnimationFrame(place)});
  /* on the window: moving the row in the page would end a capture on the grip */
  addEventListener('pointermove',e=>{if(d&&e.pointerId===d.id)d.y=e.clientY});addEventListener('pointerup',e=>{if(d&&e.pointerId===d.id)end()});addEventListener('pointercancel',e=>{if(d&&e.pointerId===d.id)end()});
  $app.addEventListener('keydown',e=>{const g=e.target.closest('[data-tfg]');if(!g||g.disabled||!['ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const r=g.closest('.tfrow'),n=e.key==='ArrowUp'?r.previousElementSibling:r.nextElementSibling;if(!n)return;if(e.key==='ArrowUp')n.before(r);else n.after(r);g.focus();TFL.order()});
  $app.addEventListener('change',e=>{if(e.target.id==='n_tpl'&&S.view==='new')TFL.swap()})})();
