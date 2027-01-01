/* ---------- Items and rows that start faded (Jacob 2027-01-01) ----------
   "Give me the option to have rows start faded. Also rows that are shared across the template to be individually faded." Set in Edit template:
   - item.soff = the whole item (Skylights...) starts left out of the report, as if its x was tapped twice (11f). Written once, when the section is added to an
     inspection (newSection), so an item already filled in never disappears from a report.
   - row.sro, first row item.msro = one row (choices and comments) starts faded: no ?, its ★ default not picked. Read live from the template like
     "Start comments faded" (11e). Picking anything in the row, or a double tap on its X (it.cnb), brings the whole row back.
   - item.msna / row.sna / item.csna = only the row's comments (11e).
   Each place has its own setting, also when the item or the row is shared (11b never sends these keys on). On a shared one the button opens a list of its places. */
const roSet=(it,row,ti)=>{if(!row)return false;if(!ti){const s=secOfItem(it);if(!s.items)return false/* not in an inspection */;ti=tplItem(it,PHN.sec(s))}const own=mrowsOf(it).find(r=>r.id===row),b=own&&own.of||row;return b==='m'?!!ti.msro:!!(tplRow(it,b,ti)||{}).sro};
const roVals=(it,row)=>row==='m'?it.mat||[]:(it.msel||{})[row]||[];
const roOn=(it,row,ti)=>!!row&&!roVals(it,row).length&&!(it.cnb||[]).includes(row)&&!naHas(it,row)&&roSet(it,row,ti);
/* Called by optSync: the first choice picked in a faded row brings its ★ default, taking the last one away fades it again. had = rows that had a choice before */
function roSync(it,had,rows){for(const row of rows){if((it.cnb||[]).includes(row)||!roSet(it,row))continue;const now=roVals(it,row).length>0;
  if(now&&!had.has(row)&&!naHas(it,row)&&!(it.cna||[]).includes(row))for(const c of slotDefs(it,k=>k.split('|')[0]===row&&slotAll(k)))it.picked.push(autoPk(c,secOfItem(it),it));
  if(!now&&had.has(row))it.picked=it.picked.filter(p=>!(p.auto&&!p.ed&&pkRow(it,p)===row))}}
/* Edit template. kind: 'item' = the whole item, 'row' = a row, 'cmt' = a row's comments */
const FADE={
  get:(it,row,kind)=>kind==='item'?!!it.soff:kind==='cmt'?snaGet(it,row):!!(row==='m'?it.msro:(mrowsOf(it).find(r=>r.id===row)||{}).sro),
  set(it,row,kind,on){if(kind==='cmt')return snaSet(it,row,on);const o=kind==='item'||row==='m'?it:mrowsOf(it).find(r=>r.id===row),k=kind==='item'?'soff':row==='m'?'msro':'sro';if(!o)return;if(on)o[k]=1;else delete o[k]},
  /* This place first, then the other places it is shared with: [{s,it,row}] */
  places(it,row,kind){const out=[{s:shSecOf(it),it,row}],r=row?shRows(it).find(x=>x.id===row):null;
    for(const x of shRel(S.tpl.sections,it)){if(!row){if(x.full)out.push({s:x.s,it:x.it,row:''});continue}
      if(!r||r.own||!(x.full||(r.rk&&x.rks.has(r.rk))))continue;const id=shRow(it,x.it,row);if(id!=null)out.push({s:x.s,it:x.it,row:id})}
    return out},
  WHAT:{item:'Start this item faded',row:'Start row faded',cmt:'Start comments faded'},
  chip(si,ii,it,row,kind){const on=this.get(it,row,kind),P=this.places(it,row,kind),n=P.length>1?P.filter(x=>this.get(x.it,x.row,kind)).length:0;
    return `<button type="button" class="qchip snac${on?' on':''}" data-a="tisna" data-k="${si}:${ii}" data-r="${esc(row)}" data-kind="${kind}" aria-pressed="${on}"${P.length>1?' aria-haspopup="dialog"':''}>${on?'&#10003; ':'&#10005; '}${this.WHAT[kind]}${n?` <span class="snan">(${n} of ${P.length})</span>`:''}</button>`},
  rowChip(si,ii,it,row){const o=row==='m'?matsOf(it):(mrowsOf(it).find(r=>r.id===row)||{}).opts||[];return S.tpl.id===RE_TPL||(!o.length&&!this.get(it,row,'row'))?'':this.chip(si,ii,it,row,'row')},
  rowHint(it,row){if(S.tpl.id===RE_TPL||!this.get(it,row,'row'))return '';return `<div class="muted snah">The whole row starts faded: no ?, and nothing from it prints${(it.comments||[]).some(c=>{c=cm(c);return c.def&&slotAll(c.mg)&&cRow(it,c)===row})?', not even its &#9733; default':''}. Picking something in it${(it.comments||[]).some(c=>cRow(it,cm(c))===row)?' or a double tap on its X':''} brings it back.</div>`},
  itemHTML(si,ii,it){return S.tpl.id===RE_TPL||it.npma?'':`<div class="foldbox"><div class="shchips">${this.chip(si,ii,it,'','item')}</div><div class="muted" style="font-size:13px">On new inspections it is one faded line and not in the report, until you tap its &times; twice.</div></div>`},
  /* Shown on the item's own line while it is on (on a phone the small part name in the box says it) */
  tag:it=>it.soff?'<span class="sofft">Starts faded</span>':'',
  async tap(k,row,kind){shFlush();const [si,ii]=k.split(':').map(Number),it=S.tpl.sections[si].items[ii],P=this.places(it,row,kind);
    if(P.length<2){this.set(it,row,kind,!this.get(it,row,kind));return tiPatch(k)}
    const on=await this.dlg(it,row,kind,P);if(!on)return;
    P.forEach((x,j)=>this.set(x.it,x.row,kind,on.has(j)));const key=x=>S.tpl.sections.indexOf(x.s)+':'+x.s.items.indexOf(x.it);
    await tiPatch(...P.map(key));toast(`Starts faded in ${on.size} of ${P.length} ${shHere(it)?'places':'sections'}. Tap Save template to keep it.`)},
  dlg(it,row,kind,P){const nm=row?shRowNm(it,shRows(it).find(r=>r.id===row)):itemBase(it)||'this item',on=new Set(P.map((x,j)=>j).filter(j=>this.get(P[j].it,P[j].row,kind)));
    const name=x=>{const two=P.filter(y=>y.s===x.s).length>1||(row&&shLow(x.it.name)!==shLow(it.name));return esc(x.s.name||'Unnamed section')+(two?' &rsaquo; '+esc(x.it.name):'')};
    return new Promise(res=>{const o=document.createElement('div');o.className='overlay';
      o.innerHTML=`<form class="dialog mvdlg fadedlg" role="dialog" aria-modal="true" aria-label="Where it starts faded"><b>${kind==='cmt'?'Comments of ':''}“${esc(nm)}”: where does it start faded?</b><div class="muted">Tick the places. It stays shared: its wording still changes in all of them together.</div>
       <div class="row"><button type="button" class="btn small grow" data-all="1">Tick all</button><button type="button" class="btn small grow" data-all="">Untick all</button></div>
       <div class="mvlist">${P.map((x,j)=>`<label class="mvck"><input type="checkbox" value="${j}"${on.has(j)?' checked':''}><span>${name(x)}${j?'':' <span class="muted">(you are here)</span>'}</span></label>`).join('')}</div>
       <div class="row"><button type="button" class="btn grow" data-x>Cancel</button><button class="btn primary grow">Done</button></div></form>`;
      const done=v=>{o.remove();res(v)};
      o.addEventListener('click',e=>{if(e.target===o||e.target.closest('[data-x]'))return done(null);const b=e.target.closest('[data-all]');if(b)for(const c of o.querySelectorAll('input'))c.checked=!!b.dataset.all});
      o.querySelector('form').onsubmit=e=>{e.preventDefault();done(new Set([...o.querySelectorAll('input:checked')].map(c=>+c.value)))};
      document.body.appendChild(o)})}};
