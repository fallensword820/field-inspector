/* ---------- Shared comments (Jacob 2026-12-22) ----------
   "If I update or add a comment under the living room I can update all areas of the template."
   Items in different sections can be linked: the same item.share id. A linked comment has the same c.sc id in every linked item, and a
   change to it in one item (words, look, label, star, row, order, delete) goes to the others. A comment with c.own stays in its own room only.
   item.scx = shared comments this room doesn't want (deleted or changed only here), so they are not put back.
   A row alone can be linked too ("rows to appear in multiple sections which can be updated"): the same r.rk in items that are not linked
   themselves. Then only that row, its choices and its comments go back and forth. r.own = this section's row only.
   Rows (Outlets, Lights...) have their own id in every item, so linked rows carry the same r.rk; a comment is filed under the matching row.
   Hidden letters (Jacob 2026-12-23): it.hid / r.hid (first row: it.mhid) tell two groups with the same name apart, e.g. "Electrical" A in the rooms and
   "Electrical" B outside. Only Edit template shows them. Same name and same letter = one group; a different letter is never matched by name.
   Changes are found by comparing an item with how it was after the last push (SHSNAP), so every button of the editor works without knowing about sharing. */
const SHSNAP=new WeakMap();
/* An item's rows as one list. The first row lives in it.mats / it.matName (id 'm', link in it.mrk / it.mown), the others in it.mrows. */
const shRows=it=>[...(matsOf(it).length||it.mrk?[{id:'m',get rk(){return it.mrk},set rk(v){if(v)it.mrk=v;else delete it.mrk},get own(){return it.mown},set own(v){if(v)it.mown=v;else delete it.mown},get hid(){return it.mhid},set hid(v){if(v)it.mhid=v;else delete it.mhid},get name(){return matName(it)},set name(v){if(v)it.matName=v;else delete it.matName},get opts(){return matsOf(it)},set opts(v){it.mats=v}}]:[]),...mrowsOf(it)];
const shRid=c=>c&&c.mg?c.mg.split('|')[0]:'';
const shRowOf=(it,c)=>{const k=cRow(it,c);return k?shRows(it).find(r=>r.id===k):undefined};
const shRks=it=>[it.mrk,...mrowsOf(it).map(r=>r.rk)].filter(Boolean);
const shLinked=it=>!!(it.share||it.mrk||(it.mrows||[]).some(r=>r.rk));
const shItems=secs=>(secs||[]).flatMap(s=>(s.items||[]).filter(shLinked).map(i=>({it:i,s})));
/* Everything linked with an item: full = the whole item is, else only the rows in rks */
function shRel(secs,it){const R=new Set(shRks(it)),out=[];if(!shLinked(it))return out;
  for(const x of shItems(secs)){if(x.it===it)continue;const full=!!it.share&&x.it.share===it.share,rks=new Set(shRks(x.it).filter(k=>R.has(k)));if(full||rks.size)out.push({...x,full,rks})}return out}
/* Does a change to comment c of `it` go to linked item x? Not from a row that is this section's own. */
const shGoes=(it,c,x)=>{const r=shRowOf(it,c);return x.full?!(r&&(r.own||shApart(x.it,r))):!!(r&&r.rk&&x.rks.has(r.rk))};
/* Does item p keep a row of this name apart from row r (another hidden letter)? */
const shApart=(p,r)=>!!(r.hid||p.mhid||(p.mrows||[]).some(y=>y.hid))&&!shFindRow(p,r)&&shRows(p).some(y=>shLow(y.name)===shLow(r.name)&&shHidOf(y)!==shHidOf(r));
const shPeers=(secs,it)=>it.share?shItems(secs).filter(x=>x.it!==it&&x.it.share===it.share):[];
const shClone=o=>JSON.parse(JSON.stringify(o));
const shKey=it=>JSON.stringify([it.share,it.comments,it.mrows,it.mats,it.matName,it.scx,it.mrk,it.mown,it.name]);
const shSnap=it=>({j:shKey(it),share:it.share,name:it.name,c:shClone((it.comments||[]).map(cm)),rows:shRows(it).map(r=>({id:r.id,rk:r.rk,own:r.own,name:r.name||'',opts:[...(r.opts||[])]}))});
const SHKEEP=new Set(['uses','sc','own','osc','mg']); /* what stays each room's own; mg is translated to the other room's row */
const shLow=s=>String(s||'').trim().toLowerCase();
const shHidOf=x=>shLow(x&&x.hid);
const shHidTag=x=>x&&x.hid?` <span class="shtag">${esc(x.hid)}</span>`:'';
/* The section's own name in a comment ("living room", also "bedroom" in Bedroom 2) */
function shWords(s){if(/^(electric|plumb|heat|cool|hvac|roof|struct|insul|general)/i.test((s.name||'').trim()))return []; /* a system, not a room */
  const full=shLow((s.name||'').replace(/^Unit \w+ - /,'')),base=full.replace(/\s+\d+$/,'');return [...new Set([full,base])].filter(x=>x.length>2)}
const shReMemo=new Map();
const shRoomRe=s=>{const n=s.name||'';if(!shReMemo.has(n)){const w=shWords(s);shReMemo.set(n,w.length?new RegExp('\\b(?:'+w.map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/\s+/g,'\\s+')).join('|')+')\\b','gi'):null)}const re=shReMemo.get(n);if(re)re.lastIndex=0;return re};
const shToRoom=(t,s)=>{const re=shRoomRe(s);return re?String(t||'').replace(re,'{room}'):String(t||'')};
/* Two items of one section (Front Porch, Back Porch; Jacob 2026-12-28) can be linked too. Each keeps its own name, and {item} prints it. */
const shToWord=(t,w,to)=>{const L=[shLow(w),shLow(w).replace(/\s+\d+$/,'')].filter((x,k,a)=>x.length>2&&a.indexOf(x)===k);return L.length?String(t||'').replace(new RegExp('(?<!\\w)(?:'+L.map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/\s+/g,'\\s+')).join('|')+')(?!\\w)','gi'),to):String(t||'')};
const shToItem=(t,it)=>shToWord(t,it.name,'{item}');
const shNamesItem=(t,it)=>shToItem(t,it)!==String(t||'');
/* targets = [[sections, item]...]: is one of them linked with another item of its own section? */
const shSib=T=>T.some(([secs,ti])=>{const s=(secs||[]).find(x=>(x.items||[]).includes(ti));return !!s&&shRel(secs,ti).some(x=>x.s===s)});
const shSecOf=it=>S.tpl.sections.find(s=>s.items.includes(it));
/* What the editor calls the linked ones: items when one is in the same section, else sections */
const shHere=it=>{const s=shSecOf(it);return !!s&&shTally(it).P.some(x=>x.s===s)};
const shWd=(it,n)=>(shHere(it)?'item':'section')+(n===1?'':'s');
const shRm=it=>shHere(it)?it.name:shSecOf(it).name;
const shPlace=(it,x)=>x.s===shSecOf(it)?x.it.name:x.s.name;
const shNamesRoom=(t,s)=>shToRoom(t,s)!==String(t||'');
/* it = also read the item's own name as {item} (only between items of one section) */
const shNorm=(t,s,it)=>shToRoom(it?shToItem(t,it):t,s).toLowerCase().replace(/\s+/g,' ').replace(/[\s.]+$/,'').trim();
/* The same row in another item: the linked one, else the first row for the first row, else the same name */
const shFindRow=(p,r,was)=>{const L=shRows(p),nm=[shLow(r.name),shLow(was)].filter(Boolean);
  return (r.rk&&L.find(x=>x.rk===r.rk))||L.find(x=>!x.rk&&!x.own&&shHidOf(x)===shHidOf(r)&&(r.id==='m'?x.id==='m':x.id!=='m'&&nm.includes(shLow(x.name))))||null};
const shRow=(from,to,rid)=>{const r=shRows(from).find(x=>x.id===rid),q=r&&!r.own?shFindRow(to,r):null;return q?q.id:null};
function shNewRow(p,r){if(r.id==='m'&&!shRows(p).some(x=>x.id==='m')){p.mats=[...(r.opts||[])];if(r.name)p.matName=r.name;if(r.hid)p.mhid=r.hid;return shRows(p)[0]}
  const q={id:'r'+uid().slice(-7),name:r.name||'Type',opts:[...(r.opts||[])],...(r.hid?{hid:r.hid}:{})};p.mrows=[...mrowsOf(p),q];return q}
/* Where a comment goes in the other item: '' = General, null = that room has no such row. A missing choice (e.g. Baseboard) is added to the row. */
function shMg(from,to,mg,add=true){if(!mg||!mgKeys(from).includes(mg))return '';const [rid]=mg.split('|'),v=mgVal0(mg),r2=shRow(from,to,rid);if(r2===null)return null;
  if(v!=='*'&&add){const r=shRows(to).find(x=>x.id===r2);if(!(r.opts||[]).includes(v))r.opts=[...(r.opts||[]),v]}
  return r2+'|'+v}
const shSame=(a,b)=>JSON.stringify(a===undefined||a===false||a===''?null:a)===JSON.stringify(b===undefined||b===false||b===''?null:b);
/* Put comment c of item `it` into item p. keys = only these fields (null = all). Returns true when p has it now. */
function shPut(it,p,c,keys){const mg=shMg(it,p,c.mg);let q=p.comments.find(x=>x.sc===c.sc);
  if(!q){if((p.scx||[]).includes(c.sc)||mg===null)return false;
    q={t:c.t,uses:0,sc:c.sc};const L=it.comments,at=L.findIndex(x=>x.sc===c.sc);let k=-1;
    for(let i=at-1;i>=0&&k<0;i--)if(L[i].sc){const j=p.comments.findIndex(x=>x.sc===L[i].sc);if(j>=0)k=j+1}
    for(let i=at+1;i<L.length&&k<0;i++)if(L[i].sc){const j=p.comments.findIndex(x=>x.sc===L[i].sc);if(j>=0)k=j}
    p.comments.splice(k<0?p.comments.length:k,0,q);keys=null}
  for(const k of keys||new Set([...Object.keys(c),...Object.keys(q)])){if(SHKEEP.has(k))continue;if(c[k]===undefined)delete q[k];else q[k]=shClone(c[k])}
  if((!keys||keys.includes('mg'))&&mg!==null){if(mg)q.mg=mg;else delete q.mg}
  /* one star per option */
  if(q.def&&(!keys||keys.includes('def'))){const r=cSlot(p,q);for(const x of p.comments)if(x!==q&&x.def&&cSlot(p,x)===r)delete x.def}
  return true}
/* Rows, choices and row names that changed in `it` go to the linked items too, so a comment's row is there for it */
function shPushRows(it,sn,peers){const has=new Map(sn.rows.map(r=>[r.id,r])),add=(a,b)=>b.filter(v=>!a.includes(v));
  const L=shRows(it);if(has.has('m')&&!L.some(r=>r.id==='m'))L.unshift({id:'m',rk:has.get('m').rk,name:matName(it),opts:[]});
  for(const r of L){const o=has.get(r.id);has.delete(r.id);if(r.own||(!shLow(r.name)&&!o&&r.id!=='m'))continue;
    if(!r.rk&&r.id!=='m'&&it.share)r.rk=uid();
    for(const {it:p,full} of peers){let q=full?shFindRow(p,r,o&&o.name):r.rk&&shRows(p).find(x=>x.rk===r.rk);
      if(!q){if(!full||(o&&(r.id==='m'||shLow(o.name)))||(p.mrows||[]).some(x=>x.own&&shLow(x.name)===shLow(r.name))||shApart(p,r))continue;q=shNewRow(p,r)}
      else if(o){const oa=add(o.opts,r.opts||[]),od=add(r.opts||[],o.opts);if(oa.length||od.length)q.opts=[...(q.opts||[]).filter(v=>!od.includes(v)),...add(q.opts||[],oa)];if(o.name!==(r.name||''))q.name=r.name}
      if(r.rk)q.rk=r.rk}}
  for(const o of has.values())if(o.rk)for(const {it:p} of peers){const q=shRows(p).find(x=>x.rk===o.rk);if(q)shDropRow(p,q)}}
/* Take a row out of an item. Its comments go to General, or with it (withC). */
function shDropRow(p,q,withC){p.comments=(p.comments||[]).map(cm);const mine=p.comments.filter(c=>shRid(c)===q.id);
  if(withC){p.scx=[...new Set([...(p.scx||[]),...mine.map(c=>c.sc).filter(Boolean)])];if(!p.scx.length)delete p.scx;p.comments=p.comments.filter(c=>!mine.includes(c))}else for(const c of mine)delete c.mg;
  if(q.id==='m'){p.mats=[];delete p.matName;delete p.mrk;delete p.mown;delete p.mhid}else{p.mrows=mrowsOf(p).filter(x=>x.id!==q.id);if(!p.mrows.length)delete p.mrows}}
/* Give an item a new name. What it had because of its old name (built-in choices, data plate reader, always-in-report photos next to it) stays. */
function shRename(sec,p,name){name=String(name||'').trim();if(!name||p.name===name||sec.items.some(x=>x!==p&&shLow(x.name)===shLow(name)))return false;const old=p.name;
  if(!p.mats&&matsOf(p).length)p.mats=[...matsOf(p)];if(!p.pcfg){const d=plateDef(p);if(d)p.pcfg=d}
  const pin=v=>v===`before:${old}`||v===`after:${old}`?v.replace(/:.*$/,()=>':'+name):v;for(const x of sec.refs||[])if(x.pos)x.pos=pin(x.pos);if(sec.refsPos)sec.refsPos=pin(sec.refsPos);
  p.name=name;return true}
/* Send what changed in `it` since the snapshot to the items linked with it. Returns how many other sections were changed. */
function shPush(secs,it,sn){if(!sn||!shLinked(it)||sn.share!==it.share)return 0;const peers=shRel(secs,it);if(!peers.length)return 0;
  const sec=(secs||[]).find(s=>(s.items||[]).includes(it))||{};
  it.comments=(it.comments||[]).map(cm);for(const {it:p} of peers)p.comments=(p.comments||[]).map(cm);
  const rj=L=>JSON.stringify(L.map(r=>[r.id,r.name||'',r.opts||[]])),rowsNow=rj(shRows(it)),rowsWas=rj(sn.rows);
  const touched=new Set(),before=new Map(peers.map(x=>[x.it,JSON.stringify([x.it.comments,x.it.mrows,x.it.mats,x.it.matName,x.it.name])]));
  const was=new Map(sn.c.filter(c=>c.sc).map(c=>[c.sc,c])),wasMg=new Map(sn.c.filter(c=>c.sc).map(c=>[c.sc,c.mg||''])),seen=new Set(),fresh=[],upd=[];
  for(const c of it.comments){if(c.own){delete c.sc;continue}
    if(!peers.some(x=>shGoes(it,c,x))){const rw=shRowOf(it,c);if(c.sc)shOwn(it,c);if(it.share&&rw&&rw.own)c.own=1;else delete c.own;continue} /* now in a row the others don't share */
    if(!String(c.t||'').trim()&&!c.sc)continue;
    if(!c.sc&&c.osc&&!seen.has(c.osc)&&peers.some(x=>x.it.comments.some(y=>y.sc===c.osc))){c.sc=c.osc;delete c.osc;it.scx=(it.scx||[]).filter(k=>k!==c.sc);upd.push([c,null])} /* back in a shared row */
    else if(!c.sc||seen.has(c.sc)||!was.has(c.sc)){c.sc=uid();delete c.osc;fresh.push(c)}
    else{const o=was.get(c.sc),keys=[...new Set([...Object.keys(o),...Object.keys(c)])].filter(k=>!SHKEEP.has(k)&&!shSame(o[k],c[k]));if((c.mg||'')!==wasMg.get(c.sc))keys.push('mg');if(keys.length)upd.push([c,keys])}
    seen.add(c.sc)}
  const gone=[...was.keys()].filter(k=>!seen.has(k)&&!(it.scx||[]).includes(k)&&!it.comments.some(c=>c.osc===k));
  if(rowsNow!==rowsWas)shPushRows(it,sn,peers);
  if(shLow(it.name)&&it.name!==sn.name)for(const x of peers)if(x.full&&shLow(x.it.name)===shLow(sn.name))shRename(x.s,x.it,it.name);
  const order=L=>L.filter(c=>c.sc&&was.has(c.sc)&&seen.has(c.sc)).map(c=>c.sc),moved=order(it.comments).join()!==order(sn.c).join();
  for(const x of peers){const {it:p,s}=x;
    if(gone.length)p.comments=p.comments.filter(c=>!gone.includes(c.sc));
    /* a blanked-out comment is only sent once it has words again (a blank one is dropped on save, and then it counts as deleted) */
    for(const [c,keys] of upd)if(String(c.t||'').trim()){const q=p.comments.find(y=>y.sc===c.sc);if(shGoes(it,c,x))shPut(it,p,c,q?keys:null);else if(q&&keys&&keys.includes('mg'))delete q.sc}
    for(const c of fresh){if(!shGoes(it,c,x))continue;if(!p.comments.some(x=>x.sc===c.sc)){const n=shNorm(c.t,sec),q=p.comments.find(x=>{if(x.sc||shNorm(x.t,s,s===sec&&p)!==n)return false;const w=shRowOf(p,x);return !w||!w.hid||shRow(it,p,shRid(c))===w.id});if(q){q.sc=c.sc;delete q.own;delete q.osc;if(q.def&&!c.def){shPut(it,p,c,Object.keys({...c,...q}).filter(k=>k!=='def'));continue}}}shPut(it,p,c,null)}
    if(moved){const pos=new Map(it.comments.map((c,i)=>[c.sc,i])),slots=[],L=[];p.comments.forEach((c,i)=>{if(c.sc&&pos.has(c.sc)){slots.push(i);L.push(c)}});L.sort((a,b)=>pos.get(a.sc)-pos.get(b.sc));slots.forEach((i,k)=>{p.comments[i]=L[k]})}
    if(JSON.stringify([p.comments,p.mrows,p.mats,p.matName,p.name])!==before.get(p))touched.add(p)}
  return touched.size}
/* Template editor: find what changed since last time and send it on. Called before every redraw, after a box is changed and before saving. */
let shNote='';
function shFlush(){const t=S.tpl;if(!t||t.locked||!Array.isArray(t.sections))return 0;const L=shItems(t.sections);if(!L.length)return 0;let n=0,w='section';
  for(const {it} of L){const sn=SHSNAP.get(it);if(!sn||sn.j===shKey(it))continue;const k=shPush(t.sections,it,sn);if(k){if(shHere(it))w='item';n=Math.max(n,k);for(const p of shRel(t.sections,it))SHSNAP.set(p.it,shSnap(p.it));SHSNAP.set(it,shSnap(it))}}
  for(const {it} of L){const sn=SHSNAP.get(it);if(!sn||sn.j!==shKey(it))SHSNAP.set(it,shSnap(it))}
  if(n){shNote=`Updated in ${n} other ${w}${n===1?'':'s'}`;shCounts()}
  return n}
/* The comment counts of the other sections on screen */
function shCounts(){shMemo=null;if(S.view!=='tpl')return;for(const {it,s} of shItems(S.tpl.sections)){const w=$app.querySelector(`[data-tiw="${S.tpl.sections.indexOf(s)}:${s.items.indexOf(it)}"]`),b=w&&w.querySelector('[data-a="ticmt"]');if(!b)continue;b.innerHTML=shCmtLbl(it);const ni=document.getElementById('ti_'+it.id);if(ni&&ni!==document.activeElement&&ni.value!==it.name)ni.value=it.name;
    const sum=w.closest('.edsec').querySelector('.edsum');if(sum){const nc=s.items.reduce((a,i)=>a+(i.comments||[]).length,0);sum.innerHTML=` &middot; ${esc(s.name)} &middot; ${s.items.length} item${s.items.length===1?'':'s'} &middot; ${nc} comment${nc===1?'':'s'}`}}
  const st=document.getElementById('shst');if(st&&shNote){st.textContent='✓ '+shNote+'. Tap Save template to keep it.';clearTimeout(shCounts.t);shCounts.t=setTimeout(()=>{shNote='';const e=document.getElementById('shst');if(e)e.textContent=''},8000)}
  for(const b of $app.querySelectorAll('.shchip[data-k]')){const [si,ii,ci]=b.dataset.k.split(':').map(Number),it=((S.tpl.sections[si]||{}).items||[])[ii],c=it&&it.comments[ci];if(c){const h=shChip(si,ii,it,c,ci);if(h)b.outerHTML=h}}
  for(const b of $app.querySelectorAll('.shrchip')){const [si,ii,rid]=b.dataset.k.split(':'),it=((S.tpl.sections[+si]||{}).items||[])[+ii];if(it&&shRows(it).some(r=>r.id===rid))b.outerHTML=shRowChip(+si,+ii,it,rid)}}
/* Rooms per shared comment, worked out once per redraw: {all, n: shared id -> number of sections that have it} */
let shMemo=null;
function shTally(it){if(shMemo&&shMemo.it===it)return shMemo;const n=new Map(),P=shRel(S.tpl.sections,it);for(const x of [{it},...P])for(const c of x.it.comments||[])if(c&&c.sc)n.set(c.sc,(n.get(c.sc)||0)+1);
  if(!shMemo)queueMicrotask(()=>{shMemo=null});return shMemo={it,P,all:P.filter(x=>x.full).length+1,n}}
/* How many sections a change to this comment reaches, this one included */
const shAllOf=(it,c)=>shLinked(it)&&S.tpl&&Array.isArray(S.tpl.sections)?1+shTally(it).P.filter(x=>shGoes(it,c,x)).length:1;
const shOn=it=>!!it.share&&!!S.tpl&&Array.isArray(S.tpl.sections)&&shTally(it).all>1;
/* On the item's own line (wide screens; on a phone it is in Copy/Move and in the opened item) */
function shLine(si,ii,it){const t=S.tpl;if(!t||t.locked||t.id===RE_TPL||it.npma)return '';const n=shPeers(t.sections,it).length;
  return `<button type="button" class="mini shline${n?' on':''}" data-a="shlink" data-k="${si}:${ii}" title="Use this in other sections too and keep them the same">&#128279; ${n?`${n+1} ${shWd(it)}`:'Share'}</button>`}
const shCmtLbl=it=>`${it.hid&&shHidOk()?`<span class="shtag shpl">${esc(it.hid)}</span> `:shOn(it)?'<span class="shic" aria-label="Shared with other sections">&#128279;</span> ':''}${(it.comments||[]).length} cmt`;
/* On every comment of a linked item: who gets a change to it */
function shChip(si,ii,it,c,ci){const all=shAllOf(it,c),N=all>1?shTally(it).n:null;if(all<2){const rw=shOn(it)&&shRowOf(it,c);return rw&&rw.own?`<span class="mini shchip own" style="display:inline-flex;align-items:center">Only this section</span>`:''}const n=c.sc?N.get(c.sc)||1:0;
  const blank=!c.own&&!c.sc,l=c.own||n===1?`Only this ${shWd(it,1)}`:blank||n===all?`All ${all} ${shWd(it)}`:`${n} of ${all} ${shWd(it)}`;
  return `<button type="button" class="mini shchip${c.own||n===1?' own':''}" data-a="shcmt" data-k="${si}:${ii}:${ci}" title="Which ${shWd(it)} this comment is in">${c.own||n===1?'':'&#128279; '}${l}</button>`}
/* Shown under a comment that has the room's name typed in it, because the other sections would print it too */
const shHint=(si,ii,it,c,ci)=>{const s=S.tpl&&S.tpl.sections[si];return !c.own&&s&&shAllOf(it,c)>1&&shNamesRoom(c.t,s)?`<div class="shhint">This says “${esc((c.t.match(shRoomRe(s))||[''])[0])}” in every linked section. <button type="button" class="linkbtn" data-a="shroom" data-k="${si}:${ii}:${ci}">Change it to {room}</button></div>`:!c.own&&s&&shAllOf(it,c)>1&&shNamesItem(c.t,it)&&shTally(it).P.some(x=>x.s===s&&shGoes(it,c,x))?`<div class="shhint">This says “${esc(it.name)}” in the linked item too. <button type="button" class="linkbtn" data-a="shroom" data-k="${si}:${ii}:${ci}:i">Change it to {item}</button></div>`:''};
function shBar(si,ii,it,btn=''){const t=S.tpl;if(!t||t.locked)return '';const P=shPeers(t.sections,it);
  if(!P.length)return `<div class="shbar"><span class="grow">Use this in other sections or items too, and keep them the same?</span><button type="button" class="btn small" data-a="shlink" data-k="${si}:${ii}">&#128279; Share</button>${btn}${shHidBtn(si,ii,it)}</div>`;
  return `<div class="shbar on"><div class="grow"><b>&#128279; Shared with ${P.length} other ${shWd(it,P.length)}</b><div class="muted" style="font-size:13px">${P.map(x=>esc(shPlace(it,x))).join(', ')}. ${shHere(it)?'Rows':'Its name, rows'} and comments change in all of them together.</div><div id="shst" role="status">${shNote?'✓ '+esc(shNote)+'. Tap Save template to keep it.':''}</div></div><button type="button" class="btn small" data-a="shlink" data-k="${si}:${ii}">Change ${shWd(it)}</button>${btn}${shHidBtn(si,ii,it)}</div>`}
/* How another item compares: same = comments they already have in common, add = this room's comments it would get, skip = no matching row, keep = only there */
function shCompare(s,it,s2,it2){const h=s===s2;const A=(it.comments||[]).map(cm).filter(c=>c.t.trim()&&!c.own),B=(it2.comments||[]).map(cm).filter(c=>c.t.trim()),m=new Map();
  for(const c of B){const k=shNorm(c.t,s2,h&&it2);m.set(k,(m.get(k)||0)+1)}let same=0,add=0,skip=0;const rows=new Set();
  for(const c of A){const k=shNorm(c.t,s,h&&it);if(m.get(k)){m.set(k,m.get(k)-1);same++}else if(shMg(it,it2,c.mg,false)===null){skip++;const r=mrowsOf(it).find(x=>x.id===shRid(c));rows.add(r&&r.name||matLbl(it))}else add++}
  return {same,add,skip,rows:[...rows],keep:B.length-same,pct:Math.min(A.length,B.length)?same/Math.min(A.length,B.length):0}}
const shName=it=>shLow(itemBase(it));
/* Items that look like the same list in several sections, for the card at the top of the template: [{si,ii,name,n}] */
function shFound(t){const G=new Map();t.sections.forEach((s,si)=>s.items.forEach((it,ii)=>{const k=shName(it)&&shName(it)+'|'+shHidOf(it);if(!k||it.npma||!(it.comments||[]).length)return;if(!G.has(k))G.set(k,[]);G.get(k).push({s,it,si,ii})}));const out=[];
  for(const L of G.values()){if(L.length<2)continue;
    /* start from the room whose list the others match best */
    for(const x of L)x.k=new Set(x.it.comments.map(c=>shNorm(cm(c).t,x.s)));for(const x of L)x.m=L.reduce((n,y)=>{if(y!==x)for(const k of y.k)if(x.k.has(k))n++;return n},0);
    const big=L.reduce((a,b)=>b.m>a.m||b.m===a.m&&b.k.size>a.k.size?b:a),R=L.filter(x=>x!==big&&shCompare(big.s,big.it,x.s,x.it).pct>=.3),on=L.filter(x=>x.it.share&&shPeers(t.sections,x.it).length);
    const src=on.length?on.reduce((a,b)=>b.it.comments.length>a.it.comments.length?b:a):big;
    if(R.length||on.length)out.push({si:src.si,ii:src.ii,name:itemBase(src.it),hid:src.it.hid,n:R.length+1,on:on.length?shPeers(t.sections,src.it).length+1:0})}
  return out.sort((a,b)=>b.n-a.n)}
function shCard(t){if(t.locked||t.id===RE_TPL)return '';const F=shFound(t);if(!F.length)return '';const on=F.filter(f=>f.on).length;
  return `<details class="card cmts" data-det="tshare"${OPEN.has('tshare')?' open':''}><summary>&#128279; Shared comments (${on?`${on} of ${F.length} lists linked`:`${F.length} list${F.length===1?'':'s'} repeat in several sections`})</summary><div class="muted" style="margin:6px 0">These items are in more than one section. Share one, and what you change in any of its sections changes in all of them.</div>
   ${F.map(f=>`<div class="shrow"><span class="grow"><b>${esc(f.name)}</b>${shHidTag(f)} <span class="muted">${f.on?`&#128279; linked in ${f.on} sections`:`in ${f.n} sections`}</span></span><button type="button" class="btn small" data-a="shlink" data-k="${f.si}:${f.ii}" aria-label="${f.on?'Change sections for':'Share'} ${esc(f.name)}">${f.on?'Change sections':'Share'}</button></div>`).join('')}</details>`}
/* Which sections have this item, or should get it. One line per section: use an item it already has (also one with another name, like Electric), or add it. */
function shLinkDlg(si,ii){const T=S.tpl,s=T.sections[si],it=s.items[ii],nm=itemBase(it)||'this item',mine=it.share;it.comments=(it.comments||[]).map(cm);
  const nA=it.comments.filter(c=>c.t.trim()&&(!c.own||!mine)).length,rows=[];
  T.sections.forEach((s2,a)=>{if(s2===s)return;const on=mine?s2.items.filter(x=>x.share===mine):[];if(on.length){for(const x of on)rows.push({k:a+':'+x.id,s:s2,it:x,on:true,good:true});return}
    const C=s2.items.filter(x=>(x.name||'').trim()&&!x.npma).map(x=>({it:x,same:shName(x)===shName(it),r:shCompare(s,it,s2,x)}));
    const best=C.find(x=>x.same&&shHidOf(x.it)===shHidOf(it))||C.find(x=>x.same)||C.filter(x=>x.r.pct>=.3&&x.r.same>2).sort((x,y)=>y.r.same-x.r.same)[0]||null;
    rows.push({k:a+':',s:s2,C,use:best?best.it.id:'',good:!!best,tick:!mine&&!!best&&!best.it.share&&['',shHidOf(it)].includes(shHidOf(best.it))&&(best.r.pct>=.3||!(best.it.comments||[]).length)})});
  /* Other items of this section: they keep their own name. The likely one (same last word, or much the same comments) shows at once. */
  const lastW=x=>shLow(itemBase(x)).split(/[^a-z0-9]+/).filter(Boolean).pop(),HR=s.items.filter(x=>x!==it&&(x.name||'').trim()&&!x.npma).map(x=>{const on=!!mine&&x.share===mine,r=shCompare(s,it,s,x);return {k:si+':'+x.id,s,it:x,here:true,on,use:x.id,C:[{it:x,same:true,r}],good:on||lastW(x)===lastW(it)||r.pct>=.3&&r.same>2}});
  rows.unshift(...HR.filter(x=>x.good));rows.push(...HR.filter(x=>!x.good));
  const main=rows.filter(x=>x.good),more=rows.filter(x=>x.here&&!x.good),rest=rows.filter(x=>!x.good&&!x.here),sel=new Set(rows.filter(x=>x.on||x.tick).map(x=>x.k)),cur=x=>x.use?x.C.find(y=>y.it.id===x.use):null;
  const lit=it.comments.map((c,k)=>[c,k]).filter(([c])=>!c.own&&shNamesRoom(c.t,s)),fix=new Set(lit.map(x=>x[1])),litI=it.comments.map((c,k)=>[c,k]).filter(([c])=>!c.own&&shNamesItem(c.t,it)),fixI=new Set(litI.map(x=>x[1])),anyH=()=>rows.some(x=>x.here&&sel.has(x.k));let mode='add';
  return new Promise(res=>{const o=document.createElement('div');o.className='overlay';const d=document.createElement('div');d.className='dialog mvdlg shdlg';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','Use this item in other places');o.appendChild(d);
    const p=(n,w)=>`${n} ${w}`,cn=n=>`${n} comment${n===1?'':'s'}`;
    const info=x=>{if(x.on)return `<span class="tkgood">Linked now</span>${x.here||shName(x.it)===shName(it)?'':' as '+esc(x.it.name)}`;const c=cur(x);if(!c)return `Doesn't have it yet. Added with ${cn(nA)}`;
      return [p(c.r.same,'the same'),c.r.add+c.r.skip?p(c.r.add+c.r.skip,`only in ${esc(x.here?it.name:s.name)}`):'',c.r.keep?p(c.r.keep,x.here?`only in ${esc(c.it.name)}`:'only there'):''].filter(Boolean).join(' · ')+(c.same?'':`<br>“${esc(c.it.name)}” there gets the name “${esc(nm)}”`)+(c.it.hid&&shHidOf(c.it)!==shHidOf(it)?`<br>Kept apart now by its hidden letter ${esc(c.it.hid)}`:'')+(shLinked(c.it)?'<br>Leaves the sections it is linked with now':'')};
    const line=x=>`<div class="shsec" data-sec="${esc(x.k)}"><label class="mvck"><input type="checkbox" data-ck="${esc(x.k)}"${sel.has(x.k)?' checked':''}><span style="display:block"><b>${esc(x.here?x.it.name:x.s.name||'Unnamed section')}</b>${x.here?` <span class="muted">in ${esc(s.name||'this section')}, keeps its name</span>`:''}<span class="muted shinfo">${info(x)}</span></span></label>${!x.here&&!x.on&&sel.has(x.k)&&x.C.length?`<select data-use="${esc(x.k)}" aria-label="What to use in ${esc(x.s.name)}"><option value="">Add it as a new item</option>${x.C.map(c=>`<option value="${esc(c.it.id)}"${c.it.id===x.use?' selected':''}>Use “${esc(c.it.name)}”${c.it.hid?' '+esc(c.it.hid):''} (${cn((c.it.comments||[]).length)})</option>`).join('')}</select>`:''}</div>`;
    d.innerHTML=`<b>&#128279; Use “${esc(nm)}”${shHidTag(it)} in other places</b><div class="muted">Tick them. After that, its name, rows and comments change in all of them together. Other items in ${esc(s.name||'this section')} keep their own name.</div>
     <div class="mvbody"><div class="shmode" role="radiogroup" aria-label="Sections that already have it"><b>Ones that already have comments</b>${[['add',`Add what's missing, keep their own comments too`],['exact',`Make them exactly like this one`],['match','Only link the comments that are the same']].map(([v,l])=>`<label class="mvck"><input type="radio" name="shmode" value="${v}"${v===mode?' checked':''}><span style="display:block">${l}${v==='exact'?'<span class="muted shinfo" data-exn></span>':''}</span></label>`).join('')}</div>
     ${main.map(line).join('')}${more.length?`<details class="mvgrp"><summary>Other items in ${esc(s.name||'this section')} (${more.length})</summary>${more.map(line).join('')}</details>`:''}${rest.length?`${main.length||more.length?`<div class="shhd">Sections without it</div>`:''}${rest.map(line).join('')}`:''}
     ${lit.length?`<details class="mvgrp"${lit.length<=6?' open':''}><summary>${lit.length} comment${lit.length===1?' says':'s say'} “${esc(shWords(s)[0])}”</summary><div class="muted" style="margin:0 4px 6px">Ticked ones change to {room}, so each section prints its own name.</div>${lit.map(([c,k])=>`<label class="mvck"><input type="checkbox" data-fx="${k}" checked><span>${esc(shToRoom(c.t,s))}</span></label>`).join('')}</details>`:''}
     ${litI.length?`<details class="mvgrp" data-liti${litI.length<=6?' open':''}><summary>${litI.length} comment${litI.length===1?' says':'s say'} “${esc(lowName(it.name))}”</summary><div class="muted" style="margin:0 4px 6px">Ticked ones change to {item}, so each item prints its own name.</div>${litI.map(([c,k])=>`<label class="mvck"><input type="checkbox" data-fi="${k}" checked><span>${esc(shToItem(c.t,it))}</span></label>`).join('')}</details>`:''}</div>
     <div class="row"><button type="button" class="btn grow" data-x>Cancel</button><button type="button" class="btn primary grow" data-ok></button></div>`;
    const ok=d.querySelector('[data-ok]'),lab=()=>{const n=sel.size,li=d.querySelector('[data-liti]');if(li)li.hidden=!anyH();ok.textContent=n?`${mine?'Save':'Share'} (${n+1} ${anyH()?'items':'sections'})`:mine?'Stop sharing':'Share';ok.disabled=!n&&!mine;
      const add=rows.filter(x=>sel.has(x.k)&&!x.on&&x.use),del=add.reduce((a,x)=>a+cur(x).r.keep,0);d.querySelector('.shmode').hidden=!add.length;d.querySelector('[data-exn]').textContent=del?`Removes ${cn(del)} that only the others have`:'Nothing to remove';if(add.length&&mode==='exact'&&del)ok.textContent+=`, remove ${del}`};lab();
    const redo=k=>{const x=rows.find(y=>y.k===k),el=d.querySelector(`[data-sec="${CSS.escape(k)}"]`),f=document.activeElement&&el.contains(document.activeElement)?document.activeElement.tagName:'';el.outerHTML=line(x);if(f){const e=d.querySelector(`[data-sec="${CSS.escape(k)}"] ${f==='SELECT'?'select':'input'}`);if(e)e.focus({preventScroll:true})}lab()};
    const done=v=>{o.remove();res(v)};
    o.addEventListener('change',e=>{const k=e.target.dataset.use;if(k===undefined)return;rows.find(y=>y.k===k).use=e.target.value;redo(k)});
    o.addEventListener('click',e=>{if(e.target===o||e.target.closest('[data-x]'))return done(null);const t=e.target;
      if(t.matches('[data-ck]')){t.checked?sel.add(t.dataset.ck):sel.delete(t.dataset.ck);return redo(t.dataset.ck)}
      if(t.name==='shmode'){mode=t.value;return lab()}
      if(t.matches('[data-fx]')){t.checked?fix.add(+t.dataset.fx):fix.delete(+t.dataset.fx);return}
      if(t.matches('[data-fi]')){t.checked?fixI.add(+t.dataset.fi):fixI.delete(+t.dataset.fi);return}
      if(t.closest('[data-ok]'))done({fixI:anyH()?[...fixI]:[],pick:rows.filter(x=>sel.has(x.k)&&!x.on).map(x=>({s:x.s,it:x.use?cur(x).it:null})),drop:rows.filter(x=>x.on&&!sel.has(x.k)),n:sel.size,fix:[...fix],mode})});
    document.body.appendChild(o)})}
/* Put a linked copy of `it` in section s2, after the same neighbor it has in its own section */
function shAddItem(s,it,s2){const c=shClone(it),ids={};c.id=uid();c.mrows=(c.mrows||[]).filter(r=>!r.own).map(r=>({...r,id:ids[r.id]='r'+uid().slice(-7)}));if(!c.mrows.length)delete c.mrows;
  c.comments=(c.comments||[]).filter(x=>x.sc).map(x=>{const y={...x,uses:0};if(y.mg){const [a,...b]=y.mg.split('|');if(ids[a])y.mg=ids[a]+'|'+b.join('|');else if(a!=='m')delete y.mg}return y});
  delete c.scx;delete c.osc;delete c.defMat;if(c.mown){delete c.mown;delete c.mrk;delete c.mhid;c.mats=[];delete c.matName}
  const nms=s2.items.map(shName);let at=s2.items.length;for(let i=s.items.indexOf(it)-1;i>=0;i--){const k=nms.lastIndexOf(shName(s.items[i]));if(k>=0){at=k+1;break}}
  s2.items.splice(at,0,c);return c}
/* keep = its hidden letters stay (it was only left without a partner) */
function shUnlink(it,keep){if(!keep){delete it.hid;delete it.mhid;for(const r of mrowsOf(it))delete r.hid}delete it.share;delete it.scx;it.comments=(it.comments||[]).map(cm);for(const c of it.comments){delete c.sc;delete c.own;delete c.osc}for(const r of mrowsOf(it)){delete r.rk;delete r.own}delete it.mrk;delete it.mown;SHSNAP.delete(it)}
/* Make comments A of `it` and comments B of linked item p one list: same words = one shared comment, then by mode (see shLink). fresh = B's row was just made for A. */
function shJoin(it,s,p,s2,A,B,mode,fresh,whole){const by=new Map(),had=B.some(c=>c.t.trim());B=[...B];for(const c of B)if(!c.sc&&c.t.trim()){const k=shNorm(c.t,s2,s===s2&&p!==it&&whole&&p);if(!by.has(k))by.set(k,[]);by.get(k).push(c)}
  for(const c of A){if(!c.sc||p.comments.some(x=>x.sc===c.sc))continue;const L=by.get(shNorm(c.t,s)),q=L&&L.shift();
    if(q){q.sc=c.sc;delete q.own;delete q.osc;const star=q.def,mg=q.mg;shPut(it,p,c,Object.keys({...c,...q}).filter(k=>k!=='def'&&k!=='mg'));if(star)q.def=star;if(mg)q.mg=mg;
      /* sharing the whole item: a comment that sat in General goes to the row it has here */
      if(whole&&mode!=='match'&&(mode==='exact'||!cRow(p,q))){const m=shMg(it,p,c.mg);if(m){q.mg=m;if(q.def&&p.comments.some(x=>x!==q&&x.def&&cSlot(p,x)===cSlot(p,q)))delete q.def}else if(mode==='exact')delete q.mg}}}
  if(mode==='exact'&&!fresh)p.comments=p.comments.filter(c=>!B.includes(c)||c.sc||!c.t.trim());
  if(!fresh)for(const c of B)if(!c.sc&&c.t.trim())c.own=1;
  const all=mode!=='match'||fresh||!had;
  /* Added comments don't bring their star (unless the row is new or left without one), so linking doesn't change what is pre-picked on a report */
  for(const c of A)if(c.sc&&!p.comments.some(x=>x.sc===c.sc)){if(all){p.scx=(p.scx||[]).filter(k=>k!==c.sc);if(!p.scx.length)delete p.scx;shPut(it,p,fresh?c:{...c,def:undefined},null)}else p.scx=[...new Set([...(p.scx||[]),c.sc])]}
  if(mode==='exact')for(const c of A)if(c.def&&c.sc){const q=p.comments.find(x=>x.sc===c.sc),row=q&&cSlot(p,q);if(q&&!p.comments.some(x=>x.def&&cSlot(p,x)===row))q.def=true}}
/* Link items to `it`. Comments they already have in common become one shared comment; what only one room has stays there
   (mode 'match'), or this item's go to the others too ('add'), or the others also lose what this item doesn't have ('exact'). An empty list gets everything. */
function shLink(secs,s,it,picks,fix=[],mode='match',fixI=[]){it.comments=(it.comments||[]).map(cm);for(const k of fixI){const c=it.comments[k];if(c)c.t=shToItem(c.t,it)}for(const k of fix){const c=it.comments[k];if(c)c.t=shToRoom(c.t,s)}
  if(!it.share)it.share=uid();for(const r of mrowsOf(it))if(!r.rk&&!r.own&&shLow(r.name))r.rk=uid();
  for(const c of it.comments)if(!c.own&&!c.sc&&c.t.trim())c.sc=uid();
  for(const {it:p,s:s2} of picks){if(!p){shAddItem(s,it,s2);continue}if(p.share===it.share)continue;shUnlink(p);p.share=it.share;if(it.hid)p.hid=it.hid;if(s2!==s)shRename(s2,p,itemBase(it));
    for(const r of mrowsOf(it)){const q=r.rk&&mrowsOf(p).find(x=>!x.rk&&shLow(x.name)===shLow(r.name));if(q){q.rk=r.rk;if(r.hid)q.hid=r.hid}}if(it.mhid&&!it.mown&&shRows(p).some(x=>x.id==='m'))p.mhid=it.mhid;
    /* the whole item: rows and choices it doesn't have come along ('exact' also takes out rows this item doesn't have) */
    if(mode!=='match')for(const w of shRows(it)){if(w.own||w.id!=='m'&&!shLow(w.name))continue;const q=shFindRow(p,w)||shNewRow(p,w);if(w.rk)q.rk=w.rk;q.opts=mode==='exact'?[...(w.opts||[])]:[...new Set([...(q.opts||[]),...(w.opts||[])])];if(mode==='exact'||!q.name)q.name=w.name}
    if(mode==='exact')for(const q of shRows(p))if(!shRows(it).some(w=>!w.own&&(w.rk?w.rk===q.rk:w.id==='m'&&q.id==='m')))shDropRow(p,q);
    shJoin(it,s,p,s2,it.comments,p.comments,mode,false,true);
    if(mode==='exact'){const pos=new Map(it.comments.map((c,i)=>[c.sc,i]));p.comments.sort((a,b)=>(pos.has(a.sc)?pos.get(a.sc):1e9)-(pos.has(b.sc)?pos.get(b.sc):1e9))}}
  /* what no other room has is this room's own */
  shAlone(secs,it);
  for(const {it:x} of shItems(secs))SHSNAP.set(x,shSnap(x))}
/* A shared comment nobody else has is just this section's own */
function shAlone(secs,it){const P=shRel(secs,it);for(const c of it.comments)if(c.sc&&!P.some(x=>x.it.comments.some(y=>y.sc===c.sc))){for(const x of P)if(x.it.scx){x.it.scx=x.it.scx.filter(y=>y!==c.sc);if(!x.it.scx.length)delete x.it.scx}delete c.sc;c.own=1}}
async function shLinkGo(k){shFlush();const [si,ii]=k.split(':').map(Number),T=S.tpl,s=T.sections[si],it=s.items[ii],r=await shLinkDlg(si,ii);if(!r)return;
  for(const x of r.drop)shUnlink(x.it);
  if(r.pick.length)shLink(T.sections,s,it,r.pick,r.fix,r.mode,r.fixI);
  /* {item} added to an item that was linked before goes to all of them */
  else if(r.fixI.length){for(const k of r.fixI)it.comments[k].t=shToItem(it.comments[k].t,it);shFlush()}
  shPrune(T.sections);
  await rerender();toast(r.n?shHere(it)?`These ${r.n+1} items now share their comments. Tap Save template to keep it.`:`“${itemBase(it)}” is in ${r.n+1} sections. Tap Save template to keep it.`:'Sharing stopped. Each one keeps its comments. Tap Save template to keep it.')}
/* Delete an item: when it is shared, ask where. Returns false on Cancel. */
async function shItemDel(si,ii){const T=S.tpl,s=T.sections[si],it=s&&s.items[ii];if(!it)return false;const P=shPeers(T.sections,it);if(!P.length){s.items.splice(ii,1);shPrune(T.sections);return true}
  const r=await shAsk(`Delete “${it.name}”?`,shHere(it)?`It shares its comments with ${P.map(x=>shPlace(it,x)).join(', ')}.`:`It is in ${P.length+1} sections: ${[s.name,...P.map(x=>x.s.name)].join(', ')}.`,[['all',shHere(it)?`Delete ${P.length===1?'both':`all ${P.length+1}`} items`:`Delete it in ${P.length===1?'both':`all ${P.length+1}`} sections`,'danger'],['one',shHere(it)?`Delete only ${it.name}`:`Delete it only in ${s.name}`]]);if(!r)return false;
  s.items.splice(s.items.indexOf(it),1);if(r==='all')for(const x of P)x.s.items.splice(x.s.items.indexOf(x.it),1);shPrune(T.sections);return true}
/* Links with nobody left on the other end are cleared */
function shPrune(secs){shMemo=null;for(const {it} of shItems(secs)){const P=shRel(secs,it);if(!P.length){shUnlink(it,true);continue}
  if(P.some(x=>x.full))continue;delete it.share;for(const r of shRows(it))if(r.rk&&!P.some(x=>x.rks.has(r.rk)))delete r.rk;
  for(const c of (it.comments=(it.comments||[]).map(cm)))if(!P.some(x=>shGoes(it,c,x))){delete c.sc;delete c.own;delete c.osc}
  for(const r of shRows(it))delete r.own}
  for(const {it} of shItems(secs))SHSNAP.set(it,shSnap(it))}
/* A small box with a few choices. Resolves the choice's key, or null. */
function shAsk(title,msg,opts){return new Promise(res=>{const o=document.createElement('div');o.className='overlay';
  o.innerHTML=`<div class="dialog" role="dialog" aria-modal="true"><b>${esc(title)}</b>${msg?`<div style="white-space:pre-line">${esc(msg)}</div>`:''}${opts.map(([k,l,c])=>`<button type="button" class="btn block ${c||''}" data-x="${k}">${esc(l)}</button>`).join('')}<button type="button" class="btn block" data-x="">Cancel</button></div>`;
  o.addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(b||e.target===o){o.remove();res(b&&b.dataset.x||null)}});document.body.appendChild(o)})}
const shQuote=c=>{const t=cmtShow(c.t).trim();return `“${t.length>140?t.slice(0,137)+'…':t}”`};
/* This room goes its own way with a shared comment; the others keep theirs */
function shOwn(it,c){if(c.sc){it.scx=[...new Set([...(it.scx||[]),c.sc])];c.osc=c.sc;delete c.sc}c.own=1}
async function shCmt(k){shFlush();const [si,ii,ci]=k.split(':').map(Number),T=S.tpl,it=T.sections[si].items[ii],c=it.comments[ci],P=c?shRel(T.sections,it).filter(x=>shGoes(it,c,x)):[],rm=shRm(it),W=shWd(it),ot=P.length===1?shPlace(it,P[0]):`the other ${P.length} ${W}`;if(!c||!P.length)return;
  if(!c.t.trim()){toast('Type the comment first');return}
  const have=c.sc?P.filter(x=>x.it.comments.some(y=>y.sc===c.sc)):[];
  const ask=!have.length?null:await shAsk(have.length===P.length?`In all ${P.length+1} ${W}`:`In ${have.length+1} of ${P.length+1} ${W}`,shQuote(c),[...(have.length<P.length?[['share',`Put it in all ${P.length+1} ${W}`]]:[]),['own',`Change it only in ${rm}`],['mine',`Keep it only in ${rm}, take it out of the others`]]);if(have.length&&!ask)return;
  if(!have.length||ask==='share'){const back=c.osc&&P.some(x=>x.it.comments.some(y=>y.sc===c.osc));
    const r=ask||await shAsk('Only in '+rm,shQuote(c),[['share',back?`Use this wording in ${ot} too`:`Share with ${ot}`,'primary']]);if(!r)return;
    if(back){c.sc=c.osc;it.scx=(it.scx||[]).filter(x=>x!==c.sc)}else if(!c.sc)c.sc=uid();delete c.own;delete c.osc;
    for(const x of P){if(x.it.scx)x.it.scx=x.it.scx.filter(y=>y!==c.sc);const n=shNorm(c.t,T.sections[si]);if(!x.it.comments.some(y=>y.sc===c.sc)){const q=x.it.comments.find(y=>!y.sc&&shNorm(y.t,x.s)===n);if(q){q.sc=c.sc;delete q.own;delete q.osc}}shPut(it,x.it,c,null)}
    const n=P.filter(x=>x.it.comments.some(y=>y.sc===c.sc)).length;for(const x of [{it},...P])SHSNAP.set(x.it,shSnap(x.it));await tiPatch(si+':'+ii);shCounts();
    toast(n===P.length?`Shared with all ${P.length+1} ${W}. Tap Save template to keep it.`:`Shared with ${n} of ${P.length} ${W}. The others don't have that row. Tap Save template to keep it.`);return}
  const r=ask,sc=c.sc;if(r==='own')shOwn(it,c);else{delete c.sc;c.own=1;for(const x of P)x.it.comments=x.it.comments.filter(y=>y.sc!==sc)}
  for(const x of [{it},...P])SHSNAP.set(x.it,shSnap(x.it));await tiPatch(si+':'+ii);shCounts();
  toast(r==='own'?`Now changes to it stay in ${rm}. Tap Save template to keep it.`:`Taken out of the other ${W}. Tap Save template to keep it.`)}
/* Deleting a shared comment: everywhere or only here. Returns true when it may be deleted. */
async function shDelAsk(it,c,rm){const n=c.sc?shRel(S.tpl.sections,it).filter(x=>x.it.comments.some(y=>y&&y.sc===c.sc)).length:0;if(!n)return null;
  const r=await shAsk('Delete this comment?',shQuote(c),[['all',`Delete it in all ${n+1} ${shWd(it)}`,'danger'],['one',`Delete it only in ${shHere(it)?it.name:rm}`]]);if(r==='one')it.scx=[...new Set([...(it.scx||[]),c.sc])];return !!r}
function shRoomFix(k){const [si,ii,ci]=k.split(':').map(Number),s=S.tpl.sections[si],it=s.items[ii],c=it.comments[ci];if(!c)return;c.t=/:i$/.test(k)?shToItem(c.t,it):shToRoom(c.t,s);shFlush();return tcRedraw(si,ii,it,ci)||tiPatch(si+':'+ii)}
/* After typing in a comment (leaving the box): send it on, and show or hide the room-name note */
function shTyped(ta){const [si,ii,ci]=ta.dataset.tc.split(':').map(Number),it=S.tpl.sections[si]&&S.tpl.sections[si].items[ii];if(!it||!shLinked(it))return;shFlush();
  const box=ta.closest('.tcbox'),h=box&&box.querySelector('.shhint'),n=shHint(si,ii,it,cm(it.comments[ci]),ci);if(h)h.remove();if(n)ta.insertAdjacentHTML('afterend',n)}
/* Inspections: change some items ([sections, item]) with fn, then send each change to the items linked with it in the same list of sections.
   All snapshots come first, because a new inspection's items can hold the very same comment objects as its template copy. */
function shAll(targets,fn){const S0=targets.map(([,ti])=>shLinked(ti)?shSnap(ti):null);targets.forEach(([,ti])=>fn(ti));targets.forEach(([secs,ti],k)=>{if(S0[k])shPush(secs,ti,S0[k])})}
/* ---------- One row in several sections ---------- */
const shRowNm=(it,r)=>r.name||(r.id==='m'?'First row':'this row');
const shRowSecs=(it,r)=>r.rk?shRel(S.tpl.sections,it).filter(x=>x.rks.has(r.rk)):r.id==='m'&&!r.own&&it.share?shPeers(S.tpl.sections,it).filter(x=>shFindRow(x.it,r)):[];
function shRowChip(si,ii,it,rid){const t=S.tpl;if(!t||t.locked||t.id===RE_TPL)return '';const r=shRows(it).find(x=>x.id===rid);if(!r)return '';const n=shRowSecs(it,r).length;
  return `<button type="button" class="mini shchip shrchip${n?'':' own'}" data-a="shrow" data-k="${si}:${ii}:${esc(rid)}" title="Which sections have this row">&#128279; ${n?`“${esc(shRowNm(it,r))}” in ${n+1} ${shWd(it)}`:r.own?`“${esc(shRowNm(it,r))}” only in this section`:`Share only “${esc(shRowNm(it,r))}”`}</button>`}
const shRowC=(it,r)=>(it.comments||[]).filter(c=>c&&cRow(it,c)===r.id);
function shRowDlg(si,ii,rid){const T=S.tpl,s=T.sections[si],it=s.items[ii],row=shRows(it).find(x=>x.id===rid),nm=shRowNm(it,row),linked=new Set(shRowSecs(it,row).map(x=>x.it)),any=linked.size>0;
  const A=shRowC(it,row).filter(c=>c.t.trim()&&(!c.own||row.own||!any)),keys=c=>shNorm(c.t,s);
  const all=T.sections.flatMap((s2,a)=>s2.items.map((x,b)=>({s:s2,it:x,k:a+':'+b}))).filter(x=>x.it!==it&&(x.it.name||'').trim()&&!x.it.npma).map(x=>{x.it.comments=(x.it.comments||[]).map(cm);const on=linked.has(x.it),q=on?null:shPick(x.it,row),L=q?shRowC(x.it,q).filter(c=>c.t.trim()):[],B=new Set(L.map(c=>shNorm(c.t,x.s))),n=A.filter(c=>B.has(keys(c))).length;
    return {...x,on,q,has:!!q,same:shName(x.it)===shName(it),n,add:A.length-n,keep:Math.max(0,L.length-n)}});
  const main=all.filter(x=>x.on||x.same||x.has&&row.id!=='m'),rest=all.filter(x=>!main.includes(x)),sel=new Set(main.filter(x=>x.on||!any&&x.has&&x.same&&!x.q.rk&&['',shHidOf(row)].includes(shHidOf(x.q))).map(x=>x.k));
  const lit=A.filter(c=>shNamesRoom(c.t,s)).map(c=>[c,it.comments.indexOf(c)]),fix=new Set(lit.map(x=>x[1]));let mode='match';
  return new Promise(res=>{const o=document.createElement('div');o.className='overlay';const d=document.createElement('div');d.className='dialog mvdlg shdlg';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','Share a row with other sections');o.appendChild(d);
    const cn=n=>`${n} comment${n===1?'':'s'}`,info=x=>x.on?'<span class="tkgood">Has this row, linked now</span>':x.has?(x.q.hid&&shHidOf(x.q)!==shHidOf(row)?`Kept apart by its hidden letter ${esc(x.q.hid)}: `:'Has this row: ')+[`${x.n} the same`,x.add?`${x.add} only in ${esc(s.name)}`:'',x.keep?`${x.keep} only there`:''].filter(Boolean).join(' · '):`No such row yet. Adds it${A.length?` with ${cn(A.length)}`:''}`;
    const line=x=>`<label class="mvck"><input type="checkbox" data-ck="${x.k}"${sel.has(x.k)?' checked':''}><span style="display:block"><b>${esc(x.s.name||'Unnamed section')}</b>${x.same?'':' › '+esc(x.it.name)}<span class="muted shinfo">${info(x)}</span></span></label>`;
    d.innerHTML=`<b>&#128279; Share only “${esc(nm)}”${shHidTag(row)}</b><div class="muted">Tick the sections that should have it. The rest of ${esc(it.name)} stays separate. After that, its name, choices and comments change in all of them together.</div>
     <div class="mvbody">${main.map(line).join('')||'<div class="muted">No other section has this item. Look under Other items.</div>'}
     ${rest.length?`<details class="mvgrp"><summary>Other items (${rest.length})</summary>${rest.map(line).join('')}</details>`:''}
     <div class="shmode" role="radiogroup" aria-label="Comments that are not in every section"><b>Where the row's comments differ</b>${[['match','Leave them as they are'],['add',`Add ${esc(s.name)}'s to the other sections`],['exact',`Make the row exactly like ${esc(s.name)}`]].map(([v,l])=>`<label class="mvck"><input type="radio" name="shmode" value="${v}"${v===mode?' checked':''}><span style="display:block">${l}${v==='exact'?'<span class="muted shinfo" data-exn></span>':''}</span></label>`).join('')}</div>
     ${lit.length?`<details class="mvgrp"${lit.length<=6?' open':''}><summary>${lit.length} comment${lit.length===1?' says':'s say'} “${esc(shWords(s)[0])}”</summary><div class="muted" style="margin:0 4px 6px">Ticked ones change to {room}, so each section prints its own name.</div>${lit.map(([c,k])=>`<label class="mvck"><input type="checkbox" data-fx="${k}" checked><span>${esc(shToRoom(c.t,s))}</span></label>`).join('')}</details>`:''}</div>
     <div class="row"><button type="button" class="btn grow" data-x>Cancel</button><button type="button" class="btn primary grow" data-ok></button></div>`;
    const ok=d.querySelector('[data-ok]'),lab=()=>{const n=sel.size;ok.textContent=n?`${any?'Save':'Share'} (${n+1} sections)`:any?'Stop sharing':'Share';ok.disabled=!n&&!any;
      const add=all.filter(x=>sel.has(x.k)&&!x.on&&x.has&&(x.add||x.keep)),del=add.reduce((a,x)=>a+x.keep,0);d.querySelector('.shmode').hidden=!add.length;d.querySelector('[data-exn]').textContent=del?`Removes ${cn(del)} that only the other sections have`:'Nothing to remove';if(add.length&&mode==='exact'&&del)ok.textContent+=`, remove ${del}`};lab();
    const done=v=>{o.remove();res(v)};
    o.addEventListener('click',e=>{if(e.target===o||e.target.closest('[data-x]'))return done(null);const t=e.target;
      if(t.matches('[data-ck]')){t.checked?sel.add(t.dataset.ck):sel.delete(t.dataset.ck);return lab()}
      if(t.name==='shmode'){mode=t.value;return lab()}
      if(t.matches('[data-fx]')){t.checked?fix.add(+t.dataset.fx):fix.delete(+t.dataset.fx);return}
      if(t.closest('[data-ok]'))done({pick:all.filter(x=>sel.has(x.k)&&!x.on),drop:all.filter(x=>x.on&&!sel.has(x.k)),n:sel.size,fix:[...fix],mode})});
    document.body.appendChild(o)})}
/* The row of another item that would be linked: by name (also one that is linked elsewhere or kept apart now), or first row to first row of the same kind of item */
const shPick=(p,r)=>shRows(p).filter(x=>shLow(r.name)&&shLow(x.name)===shLow(r.name)).sort((a,b)=>(shHidOf(b)===shHidOf(r))-(shHidOf(a)===shHidOf(r)))[0]||(r.id==='m'&&!shLow(r.name)?shRows(p).find(x=>x.id==='m'&&!shLow(x.name)):null)||null;
/* This section goes its own way with a row; the others keep theirs and stay linked */
function shRowOwn(it,r){for(const c of shRowC(it,r)){if(it.share)shOwn(it,c);else{if(c.sc)it.scx=[...new Set([...(it.scx||[]),c.sc])];delete c.sc;delete c.own;delete c.osc}}r.rk=undefined;if(r.id!=='m')delete r.rk;if(it.share)r.own=1}
function shRowLink(secs,s,it,rid,picks,fix=[],mode='match'){it.comments=(it.comments||[]).map(cm);for(const k of fix){const c=it.comments[k];if(c)c.t=shToRoom(c.t,s)}
  const r=shRows(it).find(x=>x.id===rid),
    /* a row nobody shares yet: its comments were only kept here because the others had no such row */
    mine=r.own||!shRel(secs,it).some(x=>r.rk?x.rks.has(r.rk):r.id==='m'&&x.full);if(!r.rk){r.rk=uid();
    /* the first row of a linked item is linked without a mark of its own; the mark goes on all of them */
    if(rid==='m'&&!mine&&it.share)for(const {it:p} of shPeers(secs,it)){const q=shRows(p).find(x=>x.id==='m');if(q&&!q.own&&!q.rk)q.rk=r.rk}}
  if(r.own){if(r.id==='m')r.own=0;else delete r.own}
  const A=shRowC(it,r);for(const c of A){if(mine){const back=c.osc&&picks.some(x=>(x.it.comments||[]).some(y=>y.sc===c.osc));if(back){c.sc=c.osc;it.scx=(it.scx||[]).filter(k=>k!==c.sc)}delete c.own;delete c.osc}if(!c.own&&!c.sc&&c.t.trim())c.sc=uid()}
  for(const {it:p,s:s2,row} of picks){p.comments=(p.comments||[]).map(cm);let q=row||shPick(p,r);const fresh=!q;if(q&&q.rk===r.rk)continue;let B;
    if(fresh){q=shNewRow(p,r);
      /* the row's comments may already be there under General: they move into the new row */
      B=p.comments.filter(c=>!cRow(p,c)&&!(c.sc&&A.some(a=>a.sc===c.sc)));q.rk=r.rk;const N=new Set(A.map(c=>shNorm(c.t,s)));B=B.filter(c=>N.has(shNorm(c.t,s2)));for(const c of B){if(c.sc)p.scx=[...new Set([...(p.scx||[]),c.sc])];delete c.sc;delete c.own;delete c.osc;c.mg=q.id+'|*'}}
    else{B=shRowC(p,q);for(const c of B)if(!(c.sc&&A.some(a=>a.sc===c.sc))){if(c.sc)p.scx=[...new Set([...(p.scx||[]),c.sc])];delete c.sc;delete c.own;delete c.osc}q.rk=r.rk;if(q.id==='m')q.own=0;else delete q.own;if(mode==='exact')q.opts=[...(r.opts||[])]}
    q.hid=r.hid;if(!q.hid&&q.id!=='m')delete q.hid;
    shJoin(it,s,p,s2,A,B,mode,fresh)}
  shAlone(secs,it);shPrune(secs)}
async function shRowGo(k){shFlush();const [a,b,rid]=k.split(':'),si=+a,ii=+b,T=S.tpl,s=T.sections[si],it=s.items[ii];it.comments=(it.comments||[]).map(cm);const row=shRows(it).find(x=>x.id===rid);if(!row)return;
  if(row.id!=='m'&&!shLow(row.name)){toast('Give the row a name first');return}
  const P=shRowSecs(it,row),nm=shRowNm(it,row);let how='pick';
  if(P.length){how=await shAsk(`“${nm}” is in ${P.length+1} sections`,[s.name,...P.map(x=>x.s.name+(shName(x.it)===shName(it)?'':' › '+x.it.name))].join(', ')+'.\nIts name, choices and comments change in all of them together.',[['pick','Add or change sections','primary'],['own',`Change it only in ${s.name}`]]);if(!how)return}
  if(how==='own'){shRowOwn(it,row);shPrune(T.sections);await tiPatch(a+':'+b);toast(`Now changes to the “${nm}” row stay in ${s.name}. Tap Save template to keep it.`);return}
  const r=await shRowDlg(si,ii,rid);if(!r)return;
  for(const x of r.drop){const q=row.rk?shRows(x.it).find(y=>y.rk===row.rk):shFindRow(x.it,row);if(q)shRowOwn(x.it,q)}
  if(r.pick.length)shRowLink(T.sections,s,it,rid,r.pick,r.fix,r.mode);else shPrune(T.sections);
  await rerender();toast(r.n?`The “${nm}” row is in ${r.n+1} sections. Tap Save template to keep it.`:'Sharing stopped. Each one keeps its row and comments. Tap Save template to keep it.')}
/* Remove a row: here or in every section that shares it, with or without its comments. Asks only when there is one of those to choose */
async function shRowDel(k){shFlush();const [si,ii,ri]=k.split(':').map(Number),T=S.tpl,s=T.sections[si],it=s.items[ii],r=mrowsOf(it)[ri];if(!r)return;it.comments=(it.comments||[]).map(cm);
  const P=shRowSecs(it,r),n=shRowC(it,r).filter(c=>c.t.trim()).length,nm=shRowNm(it,r);
  const w=!n&&!P.length?{h:'one',c:false}:await new Promise(res=>{const o=document.createElement('div');o.className='overlay';
    o.innerHTML=`<div class="dialog" role="dialog" aria-modal="true"><b>Delete the “${esc(nm)}” row?</b>${n?`<label class="mvck"><input type="checkbox" data-wc><span style="display:block">Delete its ${n} comment${n===1?'':'s'} too<span class="muted shinfo">If not ticked, they move to General comments.</span></span></label>`:''}
     ${P.length?`<button type="button" class="btn block danger" data-x="all">Delete it in ${P.length===1?`both`:`all ${P.length+1}`} sections</button><button type="button" class="btn block" data-x="one">Delete it only in ${esc(s.name)}</button>`:'<button type="button" class="btn block danger" data-x="one">Delete the row</button>'}<button type="button" class="btn block" data-x="">Cancel</button></div>`;
    o.addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(b||e.target===o){const c=o.querySelector('[data-wc]');o.remove();res(b&&b.dataset.x?{h:b.dataset.x,c:!!(c&&c.checked)}:null)}});document.body.appendChild(o)});
  if(!w)return;
  if(w.h==='one'&&P.length&&!w.c)shRowOwn(it,r);
  if(w.h==='all')for(const x of P){x.it.comments=(x.it.comments||[]).map(cm);const q=shRows(x.it).find(y=>y.rk===r.rk);if(q)shDropRow(x.it,q,w.c)}
  shDropRow(it,r,w.c);shPrune(T.sections);await rerender();
  toast(`“${nm}” row deleted${w.h==='all'?` in ${P.length+1} sections`:''}. Tap Save template to keep it.`)}
/* ---------- Hidden letters: two groups with the same name that stay different ---------- */
const shHidOk=()=>S.tpl&&!S.tpl.locked&&S.tpl.id!==RE_TPL;
/* The button in an opened item (r = one of its rows), and the small one on the item's line, only there once it has a letter */
function shHidBtn(si,ii,it,rid){if(!shHidOk()||it.npma)return '';const x=rid?shRows(it).find(r=>r.id===rid):it;if(!x)return '';
  return `<button type="button" class="mini shchip shhid${x.hid?'':' own'}" data-a="shhid" data-k="${si}:${ii}${rid?':'+esc(rid):''}" title="Tells apart groups with the same name. Never on the report">${x.hid?`Hidden letter: <b>${esc(x.hid)}</b>`:'+ Hidden letter'}</button>`}
const shHidLine=(si,ii,it)=>it.hid&&shHidOk()?`<button type="button" class="mini shhl" data-a="shhid" data-k="${si}:${ii}" aria-label="Hidden letter ${esc(it.hid)}, change it" title="Hidden letter, never on the report">${esc(it.hid)}</button>`:'';
/* Every item (or row) with the same name as this one: {s, it, x: the item or row itself, key: its group, '' = on its own} */
function shHidAll(it,rid){const out=[],nm=(i,r)=>shLow(r.name)||(r.id==='m'?shName(i)+'|m':''),me=rid&&shRows(it).find(r=>r.id===rid),n0=rid?nm(it,me):shName(it);
  for(const s of S.tpl.sections)for(const i of s.items||[]){if(i.npma)continue;
    if(!rid){if(i===it||n0&&shName(i)===n0)out.push({s,it:i,x:i,key:i.hid?'h'+shHidOf(i):i.share?'l'+i.share:''})}
    else for(const r of shRows(i))if(i===it?r.id===rid:n0&&nm(i,r)===n0)out.push({s,it:i,x:r,key:r.hid?'h'+shHidOf(r):r.own?'':r.rk?'l'+r.rk:r.id==='m'&&i.share?'lm'+i.share:''})}
  return out}
function shHidDlg(nm,sec,me,mine,groups){const L=groups.map(g=>g.hid).filter(Boolean),used=new Set([...L,me.x.hid].map(shLow)),next=[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].find(c=>!used.has(c.toLowerCase()))||'',n=mine.length;
  return new Promise(res=>{const o=document.createElement('div');o.className='overlay';const names=l=>{const a=[...new Set(l.map(x=>x.s.name||'Unnamed section'))];return esc(a.slice(0,4).join(', '))+(a.length>4?` and ${a.length-4} more`:'')};
    o.innerHTML=`<div class="dialog mvdlg shdlg" role="dialog" aria-modal="true" aria-label="Hidden letter"><b>Hidden letter for “${esc(nm)}” in ${esc(sec)}</b><div class="muted">Keeps groups with the same name apart. Only you see it, here in Edit template. It never prints on the report.</div>
     <div class="mvbody">${me.x.hid||n>1?`<div class="shnow">Now: ${me.x.hid?`<span class="shtag">${esc(me.x.hid)}</span>`:'no letter'} ${n>1?`<span class="muted">shared by ${names(mine)}</span>`:'<span class="muted">only in this section</span>'}</div>`:''}
     ${groups.length?`<div class="shhd">Use the same one as</div>${groups.map((g,k)=>`<button type="button" class="btn mvit" data-g="${k}">${g.hid?`<span class="shtag">${esc(g.hid)}</span>`:'<span class="muted">No letter</span>'}<span class="grow">${names(g.L)}</span></button>`).join('')}`:''}
     <div class="shhd">${me.x.hid?'Change the letter':'New letter'}</div><label class="f">A letter or a short word, like B or Outside<input type="text" data-hid maxlength="14" autocomplete="off" value="${esc(next)}"></label>
     ${n>1?`<button type="button" class="btn block primary" data-to="one">Only ${esc(sec)}, make it separate</button><button type="button" class="btn block" data-to="all">All ${n} sections that share it now</button>`:'<button type="button" class="btn block primary" data-to="all">Use this letter</button>'}
     ${me.x.hid?`<button type="button" class="btn block" data-to="off">Remove the letter</button>`:''}</div>
     <button type="button" class="btn block" data-x>Cancel</button></div>`;
    const done=v=>{o.remove();res(v)};
    o.addEventListener('click',e=>{if(e.target===o||e.target.closest('[data-x]'))return done(null);const g=e.target.closest('[data-g]'),t=e.target.closest('[data-to]');if(g)return done({join:groups[+g.dataset.g]});if(!t)return;
      if(t.dataset.to==='off')return done({to:'all',hid:''});let v=o.querySelector('[data-hid]').value.replace(/\s+/g,' ').trim();if(!v){toast('Type a letter or a short word first');return}if(v.length===1)v=v.toUpperCase();
      const same=groups.find(x=>shLow(x.hid)===shLow(v));if(same&&t.dataset.to==='all'&&n>1){toast(`${v} is already used by another group. Pick another letter.`);return}
      done(same?{join:same}:{to:t.dataset.to,hid:v})});
    document.body.appendChild(o)})}
async function shHidGo(k){shFlush();const [a,b,rid]=k.split(':'),T=S.tpl,s=T.sections[+a],it=s.items[+b];it.comments=(it.comments||[]).map(cm);
  const all=shHidAll(it,rid),me=all.find(x=>x.it===it);if(!me)return;const nm=rid?shRowNm(it,me.x):itemBase(it)||'this item';if(rid&&rid!=='m'&&!shLow(me.x.name)){toast('Give the row a name first');return}
  const mine=me.key?all.filter(x=>x.key===me.key):[me],G=new Map();for(const x of all)if(x.key&&x.key!==me.key){if(!G.has(x.key))G.set(x.key,{hid:x.x.hid,L:[]});G.get(x.key).L.push(x)}
  const r=await shHidDlg(nm,s.name||'this section',me,mine,[...G.values()].sort((x,y)=>shLow(x.hid||'~').localeCompare(shLow(y.hid||'~'))));if(!r)return;let msg;
  if(r.join){/* the group's list comes here; the other members of the letter are tied in too if they were not linked yet */
    const L=r.join.L,src=L.find(x=>rid?x.x.rk:x.it.share)||L[0],B=(rid?shRowC(it,me.x):it.comments).filter(c=>c.t.trim()),A=new Set((rid?shRowC(src.it,src.x):src.it.comments||[]).map(cm).map(c=>shNorm(c.t,src.s))),keep=B.filter(c=>!A.has(shNorm(c.t,s))).length,tag=r.join.hid?` ${r.join.hid}`:'';
    const mode=!keep?'add':await shAsk(`Use “${nm}”${tag} in ${s.name}`,`${keep} comment${keep===1?' here is':'s here are'} not in “${nm}”${tag}.`,[['exact',`Take ${keep===1?'it':'them'} out, use only the comments of “${nm}”${tag}`,mine.length>1?'primary':''],['add',`Keep ${keep===1?'it':'them'} too, only in ${s.name}`,mine.length>1?'':'primary']]);if(!mode)return;
    const rest=L.filter(x=>x!==src),put=(l,m)=>{if(l.length)rid?shRowLink(T.sections,src.s,src.it,src.x.id,l.map(x=>({s:x.s,it:x.it,row:x.x})),[],m):shLink(T.sections,src.s,src.it,l.map(x=>({s:x.s,it:x.it})),[],m)};
    put(rest,'match');put([me],mode);msg=`“${nm}”${tag} is shared by ${L.length+1} sections`}
  else if(r.to==='one'){if(rid)shRowOwn(it,me.x);else shUnlink(it);me.x.hid=r.hid;msg=`“${nm}” in ${s.name} is now ${r.hid}, separate from the others`}
  else{const rk=rid&&mine.length>1&&(me.x.rk||uid());for(const x of mine){if(rk)x.x.rk=rk;if(r.hid)x.x.hid=r.hid;else if(x.x.id==='m')x.x.hid='';else delete x.x.hid}msg=r.hid?`“${nm}” has the hidden letter ${r.hid}${mine.length>1?` in ${mine.length} sections`:''}`:'Letter removed'}
  shPrune(T.sections);await rerender();toast(msg+'. Tap Save template to keep it.')}
