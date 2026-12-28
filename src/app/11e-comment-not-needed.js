/* ---------- X left of a Comments button: comments not needed (Jacob 2026-12-27) ----------
   "On ledger board I hit a N/A button so I don't need the comment under them." The X fades that row's Comments button and takes its yellow ? away, so the
   item counts as done. Nothing is deleted from the lists: the faded button still opens, and picking or typing a comment there takes the X off again.
   It takes a double tap, on and off (Jacob 2026-12-28).
   it.cna = ids of rows marked so in this inspection ('' = comments under no row, 'm' = first row). Never in the template and never in the report: the picked
   option prints as usual. A row that has a picked comment never counts as marked, whatever cna says (a comment can come in from another device), and naSweep
   clears it at the next save. An emptied list stays [], so merge3 can combine two devices' lists. */
const naHas=(it,row)=>(it.picked||[]).some(p=>pkRow(it,p)===row)||rowPicks(it,row).size>0;
const naOn=(it,row)=>(it.cna||[]).includes(row)&&!naHas(it,row);
const naSweep=it=>{if(it.cna.some(r=>naHas(it,r)))it.cna=it.cna.filter(r=>!naHas(it,r))};
const naBtn=(it,row,label)=>{const on=naOn(it,row),t=on?'Not needed. Tap twice to use these comments again':'Not needed on this inspection (tap twice)';
  return `<button type="button" class="cmtna${on?' on':''}" data-a="cmtna" data-x2 data-x2say="${on?'Tap the X again to use these comments again':'Tap the X again: comments not needed'}" data-item="${it.id}" data-row="${esc(row)}" aria-pressed="${on}" title="${t}" aria-label="${esc(label)}: ${t}"><span aria-hidden="true">&#10005;</span></button>`};
/* What stands on the button in place of the ? */
const naTag=(it,row,label)=>naOn(it,row)?'<span class="natag">N/A</span>':qMark(!optRow(it,row),label);
async function naTap(iid,row){let it=findItem(iid);if(!it)return;
  if(naOn(it,row)){it.cna=it.cna.filter(r=>r!==row);
    /* the row's ★ default comes back for the options picked now */
    if(S.insp.kind!=='reinsp'){const L=slotDefs(it,k=>(k?k.split('|')[0]:'')===row&&(slotAll(k)||mgOn(it,k)));
      it.picked=[...(it.picked||[]),...L.filter((c,k)=>!L.slice(0,k).some(y=>y.t===c.t)).map(c=>autoPk(c,secOfItem(it),it))]}
  }else{const gone=()=>{const G=rowPicks(it,row);for(const p of it.picked||[])if(pkRow(it,p)===row)G.add(p.id);return G};
    /* a ★ default goes without asking; anything he picked, typed or edited himself is asked about first */
    const own=it.picked?it.picked.filter(p=>gone().has(p.id)&&(!p.auto||p.ed)).length:0;
    if(own){if(!(await ask(`${own===1?'1 comment is':own+' comments are'} picked here. Take ${own===1?'it':'them'} out of the report and mark this as not needed?`,'Take out')))return;
      it=findItem(iid);if(!it)return}
    const G=gone();it.picked=(it.picked||[]).filter(p=>!G.has(p.id));it.cna=[...new Set([...(it.cna||[]),row])];
    OPEN.delete(row?iid+'~'+row:iid)}
  await saveInsp();await rerender()}
