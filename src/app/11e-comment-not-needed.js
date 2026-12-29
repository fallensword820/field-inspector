/* ---------- X left of a Comments button: comments not needed (Jacob 2026-12-27) ----------
   "On ledger board I hit a N/A button so I don't need the comment under them." The X fades that row's Comments button and takes its yellow ? away, so the
   item counts as done. Nothing is deleted from the lists: the faded button still opens, and picking or typing a comment there takes the X off again.
   It takes a double tap, on and off (Jacob 2026-12-28).
   it.cna = ids of rows marked so in this inspection ('' = comments under no row, 'm' = first row). Never in the template and never in the report: the picked
   option prints as usual. A row that has a picked comment never counts as marked, whatever cna says (a comment can come in from another device), and naSweep
   clears it at the next save. An emptied list stays [], so merge3 can combine two devices' lists. */
const naHas=(it,row)=>(it.picked||[]).some(p=>pkRow(it,p)===row)||rowPicks(it,row).size>0;
const naOn=(it,row,ti)=>!naHas(it,row)&&((it.cna||[]).includes(row)||naAuto(it,row,ti));
/* ---------- Comments faded from the start (Jacob 2026-12-29) ----------
   "For electrical panel location I hit garage, I have no need for any of the comments, so I double tap X to hide it every time." Set per row in Edit template
   ("Start comments faded") and read from there like Optional, so it also works in inspections already started: item.msna = first row, row.sna = another row,
   item.csna = the comments under no row. Nothing is written into the inspection until he taps the X. The row is not faded while a picked option has comments of
   its own (Bathroom), nor when he brought it back himself: it.cnb = those row ids. A ★ default still picks itself, and a row with a picked comment is never faded. */
const snaGet=(ti,row)=>!!(row==='m'?ti.msna:row===''?ti.csna:(mrowsOf(ti).find(r=>r.id===row)||{}).sna);
const naWake=(it,row)=>!!row&&(it.comments||[]).some(c=>{c=cm(c);return c.mg&&c.mg.split('|')[0]===row&&!slotAll(c.mg)&&mgKeys(it).includes(c.mg)&&mgOn(it,c.mg)});
function naAuto(it,row,ti){if((it.cnb||[]).includes(row))return false;ti=ti||tplItem(it,PHN.sec(secOfItem(it)));
  const own=mrowsOf(it).find(r=>r.id===row),b=own&&own.of||row; /* a duplicate goes by the row it was made from (11d) */
  return (!b||b==='m'?snaGet(ti,b):!!(tplRow(it,b,ti)||{}).sna)&&!naWake(it,row)}
/* An item with nothing but faded comments (no options to pick) has nothing left to do, just as if he had tapped the X on all of them */
function itDone(it,ts){if(isDone(it))return true;const C=(it.comments||[]).map(cm);if(!C.length||matsOf(it).length||mrowsOf(it).some(r=>(r.opts||[]).length))return false;
  const ti=tplItem(it,ts);return [...new Set(C.map(c=>cRow(it,c)))].every(r=>naOn(it,r,ti))}
/* Edit template: the button in each row's box. Linked rows (11b) get the same setting. */
function snaSet(it,row,on){const o=!row||row==='m'?it:mrowsOf(it).find(r=>r.id===row),k=row==='m'?'msna':row===''?'csna':'sna';if(!o)return;if(on)o[k]=1;else delete o[k]}
function snaTap(it,row){const on=!snaGet(it,row);snaSet(it,row,on);let n=0;const r=row?shRows(it).find(x=>x.id===row):null;
  for(const x of shRel(S.tpl.sections,it)){if(!row){if(x.full){snaSet(x.it,'',on);n++}continue}
    if(!r||r.own||!(x.full||(r.rk&&x.rks.has(r.rk))))continue;const id=shRow(it,x.it,row);if(id!=null){snaSet(x.it,id,on);n++}}
  return n}
function snaChip(si,ii,it,row){if(S.tpl.id===RE_TPL)return '';const L=(it.comments||[]).map(cm).filter(c=>cRow(it,c)===row),on=snaGet(it,row);if(!L.length&&!on)return '';
  return `<button type="button" class="qchip snac${on?' on':''}" data-a="tisna" data-k="${si}:${ii}" data-r="${esc(row)}" aria-pressed="${on}">${on?'&#10003; ':'&#10005; '}Start comments faded</button>`}
function snaHint(it,row){if(S.tpl.id===RE_TPL||!snaGet(it,row))return '';const L=(it.comments||[]).map(cm).filter(c=>cRow(it,c)===row),
    own=[...new Set(L.filter(c=>!slotAll(cSlot(it,c))).map(c=>mgVal0(c.mg)))],st=L.some(c=>c.def&&slotAll(cSlot(it,c)));
  return `<div class="muted snah">Not needed unless you double tap the X${own.length?` or pick ${esc(own.length>1?own.slice(0,-1).join(', ')+' or '+own[own.length-1]:own[0])}`:''}.${st?' The &#9733; default still picks itself, so turn the &#9733; off if you want this row faded.':''}</div>`}
const naSweep=it=>{if(it.cna.some(r=>naHas(it,r)))it.cna=it.cna.filter(r=>!naHas(it,r))};
const naBtn=(it,row,label)=>{const on=naOn(it,row),t=on?'Not needed. Tap twice to use these comments again':'Not needed on this inspection (tap twice)';
  return `<button type="button" class="cmtna${on?' on':''}" data-a="cmtna" data-x2 data-x2say="${on?'Tap the X again to use these comments again':'Tap the X again: comments not needed'}" data-item="${it.id}" data-row="${esc(row)}" aria-pressed="${on}" title="${t}" aria-label="${esc(label)}: ${t}"><span aria-hidden="true">&#10005;</span></button>`};
/* What stands on the button in place of the ? */
const naTag=(it,row,label)=>naOn(it,row)?'<span class="natag">N/A</span>':qMark(!optRow(it,row),label);
async function naTap(iid,row){let it=findItem(iid);if(!it)return;
  if(naOn(it,row)){if(it.cna)it.cna=it.cna.filter(r=>r!==row);if(naAuto(it,row))it.cnb=[...(it.cnb||[]),row];
    /* the row's ★ default comes back for the options picked now */
    if(S.insp.kind!=='reinsp'){const L=slotDefs(it,k=>(k?k.split('|')[0]:'')===row&&(slotAll(k)||mgOn(it,k)));
      it.picked=[...(it.picked||[]),...L.filter((c,k)=>!L.slice(0,k).some(y=>y.t===c.t)).map(c=>autoPk(c,secOfItem(it),it))]}
  }else{const gone=()=>{const G=rowPicks(it,row);for(const p of it.picked||[])if(pkRow(it,p)===row)G.add(p.id);return G};
    /* a ★ default goes without asking; anything he picked, typed or edited himself is asked about first */
    const own=it.picked?it.picked.filter(p=>gone().has(p.id)&&(!p.auto||p.ed)).length:0;
    if(own){if(!(await ask(`${own===1?'1 comment is':own+' comments are'} picked here. Take ${own===1?'it':'them'} out of the report and mark this as not needed?`,'Take out')))return;
      it=findItem(iid);if(!it)return}
    const G=gone();it.picked=(it.picked||[]).filter(p=>!G.has(p.id));if(it.cnb)it.cnb=it.cnb.filter(r=>r!==row);if(!naOn(it,row))it.cna=[...new Set([...(it.cna||[]),row])];
    OPEN.delete(row?iid+'~'+row:iid)}
  await saveInsp();await rerender()}
