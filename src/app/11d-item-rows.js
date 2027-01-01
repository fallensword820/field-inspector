/* ---------- Delete, duplicate or rename one row of an item during an inspection (Jacob 2026-12-27) ----------
   "I can delete this appliance section but I can't delete stove, fridge, or exhaust fan." Each row (Stove/Oven, Exhaust Fan...) has a ⋮ button beside its
   Comments button, or at the end of its choices when it has no comments. Only this inspection changes, never the template.
   it.xrows = ids of rows deleted here ('m' = the first row). It travels with the inspection, so combining with another device's copy doesn't bring the row back
   (rowSweep, called by merge3 and before every save). A comment the other person picked in that row meanwhile stays, under the item itself.
   row.of = the template row a duplicate was made from, so "Save to template", ★ and new choices go to that row in the template (rowMg). row.own keeps
   a duplicate out of the linked rooms (11b). */
const rowPl=r=>String(r.id).startsWith('pl_'),rowGone=(it,rid)=>(it.xrows||[]).includes(rid);
const rowBack=(it,rid)=>{if(!rowGone(it,rid))return;it.xrows=it.xrows.filter(x=>x!==rid);if(!it.xrows.length)delete it.xrows};
/* The rows as he sees them: the first row only counts when it has something in it; data plate lines have their own × */
const rowsSeen=it=>[...(!rowGone(it,'m')&&(matsOf(it).length||matName(it))?[{id:'m',name:matName(it),opts:matsOf(it)}]:[]),...mrowsOf(it).filter(r=>!rowPl(r))];
const rowNm=(it,r)=>(r.name||'').trim()||(r.id==='m'?itemBase(it):'Type');
const rowCan=(it,rid)=>!it.npma&&!NP.isWdi(S.insp)&&(L=>L.some(r=>r.id===rid)&&(rid!=='m'||L.length>1||!!it.xrows))(rowsSeen(it));
const rowBtn=(it,rid)=>{if(!rowCan(it,rid))return '';const n=esc(rowNm(it,rowsSeen(it).find(r=>r.id===rid)));
  return `<button type="button" class="rowmore" data-a="rowmenu" data-item="${it.id}" data-r="${esc(rid)}" aria-haspopup="dialog" title="Duplicate, rename or delete ${n}" aria-label="Duplicate, rename or delete ${n}">&#8942;</button>`};
/* The same, at the end of a row's choices, for a row that has no Comments button */
const rowBtnOpt=(it,rid)=>(it.comments||[]).some(c=>cRow(it,cm(c))===rid)?'':rowBtn(it,rid);
/* A comment's place (row|choice) of item `it`, in another copy of the item (the template's, another room's): a duplicate counts as the row it came from */
const rowMg=(it,ti,mg)=>{if(!mg||ti===it)return mg;const [rid,...v]=mg.split('|'),r=mrowsOf(it).find(x=>x.id===rid);return r&&r.of&&!mrowsOf(ti).some(x=>x.id===rid)?r.of+'|'+v.join('|'):mg};
const rowSweep=it=>{const X=it.xrows;if(!X||!X.length)return;const ro=x=>x&&x.mg?String(x.mg).split('|')[0]:'';
  if((it.mrows||[]).some(r=>X.includes(r.id)))it.mrows=it.mrows.filter(r=>!X.includes(r.id));
  if(X.includes('m')){if(!it.mats||it.mats.length)it.mats=[];if((it.mat||[]).length)it.mat=[];delete it.matName}
  for(const r of X)if(it.msel&&r in it.msel)delete it.msel[r];
  if((it.comments||[]).some(c=>X.includes(ro(c))))it.comments=it.comments.filter(c=>!X.includes(ro(c)));
  if((it.picked||[]).some(p=>X.includes(ro(p))))it.picked=it.picked.filter(p=>!(p.auto&&X.includes(ro(p)))).map(p=>{if(!X.includes(ro(p)))return p;const {mg,...q}=p;return q})};
/* After two copies were combined. The comment list of an item is taken whole from one side; a duplicate made on the other side still needs its comments. */
function rowsMerged(res,mine,theirs){if(!Array.isArray(res.sections))return;let by=null;
  const src=id=>{by=by||[mine,theirs].map(x=>new Map((x.sections||[]).flatMap(s=>(s.items||[]).map(i=>[i.id,i]))));return by.map(m=>m.get(id)).filter(Boolean)};
  for(const s of res.sections)for(const it of s.items||[]){rowSweep(it);
    for(const r of it.mrows||[])if(r.of){const own=c=>c&&String(c.mg||'').startsWith(r.id+'|');if((it.comments||[]).some(own))continue;
      for(const x of src(it.id)){const L=(x.comments||[]).filter(own);if(L.length){it.comments=[...(it.comments||[]),...L.map(c=>({...c}))];break}}}}}
/* Its picked comments, the way the screen shows them: a lead-in keeps its bullets with it */
function rowPicks(it,rid){const out=new Set();let on=false;for(const p of pkOrder(it)){if(!isSub(it,p))on=pkRow(it,p)===rid;if(on)out.add(p.id)}return out}
function rowDel(it,rid){const gone=rowPicks(it,rid);it.picked=(it.picked||[]).filter(p=>!gone.has(p.id));shDropRow(it,{id:rid},true);it.xrows=[...new Set([...(it.xrows||[]),rid])];rowSweep(it)}
/* A fresh copy right under the row: same choices and comments, nothing picked but its ★ default (as "+ Another" does for an item) */
function rowDup(it,rid){const L=rowsSeen(it),r=L.find(x=>x.id===rid);it.comments=(it.comments||[]).map(cm);
  /* older picks don't say their row, and would look picked in the copy too */
  for(const p of it.picked||[])if(!p.mg){const c=it.comments.find(c=>c.mg&&(c.t===p.text||c.t===p.src));if(c)p.mg=c.mg}
  const base=r.of?rowNm(it,r).replace(/\s+\d+$/,''):rowNm(it,r),has=n=>L.some(x=>rowNm(it,x).toLowerCase()===n.toLowerCase());let n=2;while(has(`${base} ${n}`))n++;
  const q={id:'r'+uid().slice(-7),of:r.of||r.id,own:1,name:`${base} ${n}`,opts:[...(r.opts||[])]};
  const C=it.comments.filter(c=>cRow(it,c)===rid).map(({sc,osc,...c})=>({...c,mg:q.id+'|'+mgVal0(c.mg),own:1,uses:c.uses||0}));
  /* lead-ins and their follow-ons are tied by lid / ul: the copy gets its own */
  const ids=new Map();for(const c of C)if(c.lid){ids.set(c.lid,uid());c.lid=ids.get(c.lid)}for(const c of C)if(ids.has(c.ul))c.ul=ids.get(c.ul);
  const M=mrowsOf(it).slice();M.splice(M.findIndex(x=>x.id===rid)+1,0,q);it.mrows=M;it.comments.push(...C);
  if(roSet(it,q.id))it.cnb=[...(it.cnb||[]),q.id];/* he asked for it, so it doesn't start faded (11j) */
  it.picked=[...(it.picked||[]),...slotDefs(it,k=>k.split('|')[0]===q.id&&slotAll(k)).map(c=>autoPk(c,secOfItem(it),it))];return q}
function rowRename(it,rid,name){reName(secOfItem(it),[it],()=>{if(rid==='m')it.matName=name;else{const r=mrowsOf(it).find(x=>x.id===rid);if(r)r.name=name}})}
function rowMenu(iid,rid){const it=findItem(iid),L=it?rowsSeen(it):[],r=L.find(x=>x.id===rid);if(!r)return;const nm=rowNm(it,r),n=rowPicks(it,rid).size,o=document.createElement('div');o.className='overlay';
  o.innerHTML=`<form class="dialog rowdlg"><b>${esc(it.name)}: ${esc(nm)}</b><label class="f">Name<input type="text" id="rowname" value="${esc((r.name||'').trim())}" placeholder="${esc(nm)}" autocomplete="off"></label>
    <button type="button" class="btn" data-dup>+ Duplicate ${esc(nm)}</button>
    ${L.length>1?`<button type="button" class="btn danger" data-del>Delete ${esc(nm)}${n?` and its ${n} picked comment${n>1?'s':''}`:''}</button>`:''}
    <div class="muted">Only this inspection changes. The template stays the same.</div>
    <div class="row"><button type="button" class="btn grow" data-x>Cancel</button><button class="btn primary grow">Save name</button></div></form>`;
  document.body.appendChild(o);
  /* the inspection may have been combined with another device's copy while the box was open: look the item up again */
  const now=()=>{o.remove();const x=findItem(iid);if(x&&rowsSeen(x).some(y=>y.id===rid)){if(S.savePending)HIST.note();return x}toast('That row is no longer here');return null};
  const go=id=>{const b=$app.querySelector(`[data-a="rowmenu"][data-item="${iid}"][data-r="${CSS.escape(id)}"]`),el=b&&(b.closest('.cmts')||b.closest('.qchips'));if(!el)return;const q=el.getBoundingClientRect();if(q.top<110||q.bottom>innerHeight-80)scrollBy(0,q.top-innerHeight/3);el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),1300)};
  o.addEventListener('click',e=>{if(e.target===o||e.target.closest('[data-x]'))o.remove()});
  o.querySelector('[data-dup]').onclick=async()=>{const x=now();if(!x)return;const q=rowDup(x,rid);await saveInsp();await rerender();go(q.id);toast(q.name+' added')};
  const d=o.querySelector('[data-del]');if(d)d.onclick=async()=>{const x=now();if(!x)return;UNDO.before('rowdel');UNDO.pend.msg=nm+' removed';rowDel(x,rid);await saveInsp();await rerender()};
  o.querySelector('form').onsubmit=async e=>{e.preventDefault();const v=o.querySelector('#rowname').value.trim(),x=now();if(!x||!v||v===(r.name||'').trim())return;rowRename(x,rid,v);await saveInsp();await rerender()}}
