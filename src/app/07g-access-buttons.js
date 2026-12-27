/* ---------- The Access and Utilities buttons on a booking, and changing them (Jacob 2026-12-27) ----------
   "Under access give me the option to change and remove the buttons present for both access and utilities." Edit at the end of each row of buttons
   turns it into a list: rename, move up, remove (×, double tap), + Add. Shared by the whole office: OFF.accBtns and OFF.utBtns (missing = the standard ones).
   Access: {id,name,ask}: any of them confirms access; ask = "Still needed" wants the code or a note too. Job: j.access {how: button id, l: its name then, note, at}.
   Utilities: {id,name,how}: how 'on' = nothing left to do, 'off' = stays on the Still needed list and asks what is off. Job: j.utils {how, b: button id, l, note, at}.
   The job keeps its own how, so changing what a button means never changes bookings already made.
   A removed button stays in the list with off:1, so bookings that use it still show its name (and show the button until another one is picked). */
const AB={
  DEF:{acc:[{id:'supra',name:'Supra'},{id:'showing',name:'Showing time'},{id:'code',name:'Code',ask:1}],ut:[{id:'on',name:'All on',how:'on'},{id:'off',name:'Some are off',how:'off'}]},
  KEY:{acc:'accBtns',ut:'utBtns'},
  all(g){const L=OFF[this.KEY[g]];return Array.isArray(L)?L.filter(x=>x&&x.id):this.DEF[g]},
  live(g){return this.all(g).filter(x=>!x.off)},
  get(g,id){return this.all(g).find(x=>x.id===id)},
  cur(g,j){const a=(g==='acc'?j.access:j.utils)||{};return a.how?(g==='acc'?(accOK(j)?a.how:''):a.b||a.how):''},
  /* the name of the button picked on this booking */
  lbl(g,j){const id=this.cur(g,j);if(!id)return '';const x=this.get(g,id);return x?x.name:((g==='acc'?j.access:j.utils).l||'Other')},
  /* the buttons to show: the current ones, and a removed one while this booking still has it */
  show(g,j){const L=this.live(g),id=this.cur(g,j);return id&&!L.some(x=>x.id===id)?[...L,{id,name:this.lbl(g,j)}]:L},
  std(g){return JSON.stringify(this.live(g).map(x=>[x.id,x.name,x.ask?1:0,x.how||'']))===JSON.stringify(this.DEF[g].map(x=>[x.id,x.name,x.ask?1:0,x.how||'']))},
  /* change the list: f gets a copy to change */
  async put(g,f){const L=this.all(g).map(x=>({...x}));const r=f(L);if(r===false)return false;OFF[this.KEY[g]]=Array.isArray(r)?r:L;await saveOff();return true},
  editing(g,j){return S.abEdit===g+j.id&&can('office')},
  html(g,j){const T=g==='acc'?'Access confirmed by':'Utilities';if(this.editing(g,j))return this.edit(g);const c=this.cur(g,j);
    return `<div class="seg" role="group" aria-label="${T}">${this.show(g,j).map(x=>`<button type="button" class="${c===x.id?'on':''}" ${g==='acc'?'data-a="o-acc"':'data-nd="utils"'} data-v="${esc(x.id)}" aria-pressed="${c===x.id}">${esc(x.name)}</button>`).join('')}${can('office')?`<button type="button" class="abed" data-ab="edit" data-g="${g}" aria-label="Edit the ${g==='acc'?'access':'utilities'} buttons">Edit</button>`:''}</div>`},
  edit(g){const L=this.live(g),acc=g==='acc',w=acc?'access':'utilities';
    return `<div class="abox" data-abox="${g}"><div class="muted">These are the ${w} buttons on every booking. Bookings that already use one you remove keep it.</div>
     ${L.map((x,i)=>`<div class="abrow"><div class="abline"><input type="text" id="ab_${esc(x.id)}" data-abn="${esc(x.id)}" data-g="${g}" value="${esc(x.name)}" maxlength="40" autocomplete="off" aria-label="Button name"><button type="button" class="mini" data-ab="up" data-g="${g}" data-id="${esc(x.id)}" aria-label="Move ${esc(x.name)} up"${i?'':' disabled'}>&#8593;</button>${acc&&L.length<2?'':`<button type="button" class="mini abx" data-ab="del" data-g="${g}" data-id="${esc(x.id)}" data-x2="${esc(x.name)}" title="Tap twice to remove" aria-label="Remove ${esc(x.name)}">&times;</button>`}</div>
       ${acc?`<label class="abck"><input type="checkbox" data-abask="${esc(x.id)}"${x.ask?' checked':''}><span>Needs a code or note typed in</span></label>`
         :`<label class="abck"><span>Means</span><select data-abhow="${esc(x.id)}" aria-label="What ${esc(x.name)} means"><option value="on"${x.how==='on'?' selected':''}>All good, nothing left to do</option><option value="off"${x.how==='on'?'':' selected'}>Not ready, keep it under Still needed</option></select></label>`}</div>`).join('')}
     ${L.length?'':'<div class="muted">No buttons, so bookings don\'t ask about utilities.</div>'}
     <div class="row" style="gap:8px;flex-wrap:wrap"><button type="button" class="btn small" data-ab="add" data-g="${g}">+ Add a button</button>${this.std(g)?'':`<button type="button" class="btn small" data-ab="reset" data-g="${g}">Reset to standard</button>`}<button type="button" class="btn small primary" data-ab="done" data-g="${g}" style="margin-left:auto">Done</button></div></div>`},
  same(L,n,id){return L.find(x=>x.id!==id&&x.name.trim().toLowerCase()===n.toLowerCase())},
  addBox(g){const o=document.createElement('div');o.className='overlay';
    o.innerHTML=`<form class="dialog" role="dialog" aria-modal="true" aria-label="Add a button"><b>Add ${g==='acc'?'an access':'a utilities'} button</b><label class="f">Button name<input type="text" id="abnew" maxlength="40" autocomplete="off" placeholder="${g==='acc'?'e.g. Seller will be home':'e.g. Gas off'}"></label>
     ${g==='acc'?'<label class="abck"><input type="checkbox" id="abask"><span>Needs a code or note typed in</span></label>':'<label class="f">What it means<select id="abhow"><option value="off">Not ready, keep it under Still needed</option><option value="on">All good, nothing left to do</option></select></label>'}
     <div class="row"><button type="button" class="btn grow" data-x>Cancel</button><button class="btn grow primary">Add</button></div></form>`;
    o.addEventListener('click',e=>{if(e.target===o||e.target.closest('[data-x]'))o.remove()});
    o.querySelector('form').onsubmit=async e=>{e.preventDefault();const n=o.querySelector('#abnew').value.trim();if(!n)return;const ex=g==='acc'?{ask:o.querySelector('#abask').checked?1:0}:{how:o.querySelector('#abhow').value};
      /* a removed button with this name comes back as the same button */
      const r=await this.put(g,L=>{const h=this.same(L,n);if(h&&!h.off)return false;if(h){L.splice(L.indexOf(h),1);delete h.off;L.push(Object.assign(h,{name:n},ex))}else L.push({id:'b'+uid(),name:n,...ex})});
      if(!r){toast('There is already a button with that name');return}o.remove();await rerender()};
    document.body.appendChild(o);o.querySelector('#abnew').focus()}};
$app.addEventListener('click',async e=>{const b=e.target.closest('[data-ab]');if(!b||!S.job||!can('office'))return;const a=b.dataset.ab,g=b.dataset.g,id=b.dataset.id;
  if(a==='edit'){S.abEdit=g+S.job.id;await rerender()}
  else if(a==='done'){S.abEdit='';await rerender()}
  else if(a==='add')AB.addBox(g);
  else if(a==='del'){const x=AB.get(g,id);if(!x||g==='acc'&&AB.live(g).length<2)return;await AB.put(g,L=>{L.find(y=>y.id===id).off=1});await rerender();toast(`${x.name} removed`)}
  else if(a==='up'){await AB.put(g,L=>{const V=L.filter(y=>!y.off),k=V.findIndex(y=>y.id===id);if(k<1)return false;const p=L.indexOf(V[k-1]),q=L.indexOf(V[k]);[L[p],L[q]]=[L[q],L[p]]});await rerender()}
  else if(a==='reset'){const D=AB.DEF[g];if(!(await askReset(`The ${g==='acc'?'access':'utilities'} buttons go back to ${D.map(x=>x.name).join(', ')}, on every booking.`,'Bookings that already use one of your own buttons keep it.')))return;
    await AB.put(g,L=>[...D.map(x=>({...x})),...L.filter(x=>!D.some(d=>d.id===x.id)).map(x=>({...x,off:1}))]);await rerender()}});
$app.addEventListener('change',async e=>{const t=e.target,d=t.dataset||{};if(!can('office'))return;
  if(d.abn){const g=d.g,x=AB.get(g,d.abn),n=t.value.trim();if(!x)return;if(!n||AB.same(AB.live(g),n,x.id)){t.value=x.name;toast(n?'There is already a button with that name':'A button needs a name. Tap × twice to remove it.');return}
    if(n!==x.name)await AB.put(g,L=>{L.find(y=>y.id===d.abn).name=n});t.value=n}
  else if(d.abask)await AB.put('acc',L=>{L.find(y=>y.id===d.abask).ask=t.checked?1:0});
  else if(d.abhow)await AB.put('ut',L=>{L.find(y=>y.id===d.abhow).how=t.value})});
/* for the middle of a sentence: "All on" -> "all on", "HOA has it" stays */
const abLow=s=>/^[A-Z][a-z ]/.test(s)?s[0].toLowerCase()+s.slice(1):s;
