/* ---------- Add an item from another section during an inspection (Jacob 2026-12-31) ----------
   "In report editor give me the option to add an item from another section." The button sits at the bottom of the open section, and in its ⋮ menu. It lists every
   other section of the template with its items; one or several can be ticked. Each comes in fresh: its rows, choices, comments and ★ defaults, nothing filled in.
   Only this section of this inspection changes, never the template.
   it.from = the template section the item came from. Whatever looks up or saves to "the template's copy of this item" must ask srcSec(it), not
   baseName(secOfItem(it)), so Optional, ★, Save to template and new choices keep working with that section's own item. */
const srcSec=(it,s)=>it.from||baseName(s||{...secOfItem(it),name:secOfItem(it).name||''});
const IFS={
  secs(){const i=S.insp,s=i&&i.sections[S.sec];if(!s||NP.isWdi(i)||RN.is(i))return [];const b=baseName(s),T=S.plT&&S.plT.name===i.templateName?S.plT:null,L=(i.library||[]).length?i.library:(T&&T.sections)||[];
    return L.filter(x=>x.name!==b).map(x=>({s:x,items:(x.items||[]).filter(it=>(it.name||'').trim()&&!it.npma)})).filter(x=>x.items.length)},
  btn(cls=''){return this.secs().length?`<button type="button" class="btn ${cls}" data-a="itfrom">+ Add an item from another section</button>`:''},
  /* A fresh copy of template item ti into section s, before item `before` (or at the end) */
  add(s,ti,from,before){const c=JSON.parse(JSON.stringify(ti)),base=c.name.trim(),has=n=>s.items.some(x=>x.name.trim().toLowerCase()===n.toLowerCase());let name=base;for(let n=2;has(name);n++)name=`${base} ${n}`;
    const ni={...newItem(c),name,base:c.name,from};fillPicks(ni,s);itFold(ni,false);const at=before?s.items.indexOf(before):-1;s.items.splice(at<0?s.items.length:at,0,ni);return ni},
  open(){const s=S.insp.sections[S.sec],L=this.secs(),on=new Set(),sid=s.id,o=document.createElement('div');o.className='overlay';if(!L.length)return;
    const here=n=>s.items.some(x=>itemBase(x).trim().toLowerCase()===n.trim().toLowerCase());
    o.innerHTML=`<form class="dialog ifsdlg" role="dialog" aria-modal="true" aria-label="Add an item from another section"><b>Add an item to ${esc(s.name)}</b>
      <input type="search" data-q placeholder="Search items or sections" aria-label="Search items or sections" autocomplete="off">
      <div class="ifslist">${L.map((x,k)=>`<details data-k="${k}"><summary><span class="grow">${esc(x.s.name)}</span><span class="muted" data-n></span></summary>${x.items.map((it,j)=>`<label class="ifsit" data-j="${j}"><input type="checkbox" value="${k}:${j}"><span class="grow">${esc(it.name)}${here(it.name)?` <span class="muted">(this section has one)</span>`:''}</span></label>`).join('')}</details>`).join('')}<div class="muted" data-none hidden>Nothing found.</div></div>
      ${s.items.length?`<label class="f">Put it<select data-at><option value="">At the end of this section</option>${s.items.map(it=>`<option value="${esc(it.id)}">Above ${esc(it.name)}</option>`).join('')}</select></label>`:''}
      <div class="muted">Only this inspection changes. The template stays the same.</div>
      <div class="row"><button type="button" class="btn grow" data-x>Cancel</button><button class="btn primary grow" data-go disabled>Add item</button></div></form>`;
    const D=[...o.querySelectorAll('details')],q=o.querySelector('[data-q]'),go=o.querySelector('[data-go]'),opened=new Set();
    const paint=()=>{go.disabled=!on.size;go.textContent=on.size>1?`Add ${on.size} items`:'Add item';
      D.forEach((d,k)=>{const n=[...on].filter(v=>v.startsWith(k+':')).length;d.querySelector('[data-n]').textContent=n?`✓ ${n}`:String(L[k].items.length)})};
    const find=()=>{const v=q.value.trim();let any=false;D.forEach((d,k)=>{let n=0;for(const l of d.querySelectorAll('.ifsit')){const hit=!v||hasWords(L[k].s.name+' '+L[k].items[+l.dataset.j].name,v);l.hidden=!hit;if(hit)n++}d.hidden=!n;d.open=v?!!n:opened.has(k);any=any||!!n});o.querySelector('[data-none]').hidden=any};
    D.forEach((d,k)=>d.querySelector('summary').addEventListener('click',()=>{if(!q.value.trim())d.open?opened.delete(k):opened.add(k)}));
    q.oninput=find;o.addEventListener('change',e=>{if(e.target.type!=='checkbox')return;e.target.checked?on.add(e.target.value):on.delete(e.target.value);paint()});
    o.addEventListener('click',e=>{if(e.target===o||e.target.closest('[data-x]'))o.remove()});
    q.addEventListener('keydown',e=>{if(e.key==='Enter')e.preventDefault()});
    o.querySelector('form').onsubmit=async e=>{e.preventDefault();if(!on.size)return;const at=(o.querySelector('[data-at]')||{}).value;o.remove();
      /* combined with another device's copy while the box was open: look the section up again */
      const s=S.insp&&S.insp.sections.find(x=>x.id===sid);if(!s){toast('That section is no longer here');return}
      if(S.savePending)HIST.note();const before=s.items.find(x=>x.id===at),picks=L.flatMap((x,k)=>x.items.map((it,j)=>[k+':'+j,it,x.s.name])).filter(([v])=>on.has(v)),N=picks.map(([,it,from])=>this.add(s,it,from,before));
      await saveInsp();await rerender();const el=document.getElementById('it_'+N[0].id);if(el){el.scrollIntoView({block:'start'});scrollBy(0,-110);el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),1300)}
      toast(N.length>1?`${N.length} items added`:`${N[0].name} added`)};
    paint();document.body.appendChild(o)}};
