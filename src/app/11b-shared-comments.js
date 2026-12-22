/* ---------- Shared comments (Jacob 2026-12-22) ----------
   "If I update or add a comment under the living room I can update all areas of the template."
   Items in different sections can be linked: the same item.share id. A linked comment has the same c.sc id in every linked item, and a
   change to it in one item (words, look, label, star, row, order, delete) goes to the others. A comment with c.own stays in its own room only.
   item.scx = shared comments this room doesn't want (deleted or changed only here), so they are not put back.
   Rows (Outlets, Lights...) have their own id in every item, so linked rows carry the same r.rk; a comment is filed under the matching row.
   Changes are found by comparing an item with how it was after the last push (SHSNAP), so every button of the editor works without knowing about sharing. */
const SHSNAP=new WeakMap();
const shItems=secs=>(secs||[]).flatMap(s=>(s.items||[]).filter(i=>i.share).map(i=>({it:i,s})));
const shPeers=(secs,it)=>it.share?shItems(secs).filter(x=>x.it!==it&&x.it.share===it.share):[];
const shClone=o=>JSON.parse(JSON.stringify(o));
const shKey=it=>JSON.stringify([it.share,it.comments,it.mrows,it.mats,it.matName,it.scx]);
const shSnap=it=>({j:shKey(it),share:it.share,c:shClone((it.comments||[]).map(cm)),rows:shClone(mrowsOf(it)),mats:[...matsOf(it)],matName:matName(it)});
const SHKEEP=new Set(['uses','sc','own','osc','mg']); /* what stays each room's own; mg is translated to the other room's row */
const shLow=s=>String(s||'').trim().toLowerCase();
/* The section's own name in a comment ("living room", also "bedroom" in Bedroom 2) */
function shWords(s){if(/^(electric|plumb|heat|cool|hvac|roof|struct|insul|general)/i.test((s.name||'').trim()))return []; /* a system, not a room */
  const full=shLow((s.name||'').replace(/^Unit \w+ - /,'')),base=full.replace(/\s+\d+$/,'');return [...new Set([full,base])].filter(x=>x.length>2)}
const shRoomRe=s=>{const w=shWords(s);return w.length?new RegExp('\\b(?:'+w.map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/\s+/g,'\\s+')).join('|')+')\\b','gi'):null};
const shToRoom=(t,s)=>{const re=shRoomRe(s);return re?String(t||'').replace(re,'{room}'):String(t||'')};
const shNamesRoom=(t,s)=>shToRoom(t,s)!==String(t||'');
const shNorm=(t,s)=>shToRoom(t,s).toLowerCase().replace(/\s+/g,' ').replace(/[\s.]+$/,'').trim();
/* The same row in another item: linked rows first, then the same name */
function shRow(from,to,rid){if(rid==='m')return matsOf(to).length?'m':null;const r=mrowsOf(from).find(x=>x.id===rid);if(!r)return null;
  const q=mrowsOf(to).find(x=>r.rk&&x.rk===r.rk)||mrowsOf(to).find(x=>!x.rk&&shLow(r.name)&&shLow(x.name)===shLow(r.name));return q?q.id:null}
/* Where a comment goes in the other item: '' = General, null = that room has no such row. A missing choice (e.g. Baseboard) is added to the row. */
function shMg(from,to,mg,add=true){if(!mg||!mgKeys(from).includes(mg))return '';const [rid]=mg.split('|'),v=mgVal0(mg),r2=shRow(from,to,rid);if(r2===null)return null;
  if(v!=='*'&&add){if(r2==='m'){if(!matsOf(to).includes(v))to.mats=[...matsOf(to),v]}else{const r=mrowsOf(to).find(x=>x.id===r2);if(!(r.opts||[]).includes(v))r.opts=[...(r.opts||[]),v]}}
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
  /* one star per row */
  if(q.def&&(!keys||keys.includes('def'))){const r=cRow(p,q);for(const x of p.comments)if(x!==q&&x.def&&cRow(p,x)===r)delete x.def}
  return true}
/* Rows, choices and row names that changed in `it` go to the linked items too, so a comment's row is there for it */
function shPushRows(it,sn,peers){const has=new Map(sn.rows.map(r=>[r.id,r]));
  const add=(a,b)=>b.filter(v=>!a.includes(v)),mAdd=add(sn.mats,matsOf(it)),mDel=add(matsOf(it),sn.mats);
  for(const {it:p} of peers){if((mAdd.length||mDel.length)&&(matsOf(p).length||!sn.mats.length))p.mats=[...matsOf(p).filter(v=>!mDel.includes(v)),...add(matsOf(p),mAdd)];
    if(sn.matName!==matName(it)){if(matName(it))p.matName=it.matName;else delete p.matName}}
  for(const r of mrowsOf(it)){const o=has.get(r.id);has.delete(r.id);if(!shLow(r.name)&&!o)continue;
    if(!r.rk)r.rk=uid();
    for(const {it:p} of peers){let q=mrowsOf(p).find(x=>x.rk===r.rk)||mrowsOf(p).find(x=>!x.rk&&shLow(x.name)&&[shLow(r.name),shLow(o&&o.name)].includes(shLow(x.name)));
      if(!q){if(o&&shLow(o.name))continue;q={id:'r'+uid().slice(-7),name:r.name,opts:[...(r.opts||[])]};p.mrows=[...mrowsOf(p),q]}
      else if(o){const oa=add(o.opts||[],r.opts||[]),od=add(r.opts||[],o.opts||[]);if(oa.length||od.length)q.opts=[...(q.opts||[]).filter(v=>!od.includes(v)),...add(q.opts||[],oa)];if(o.name!==r.name)q.name=r.name}
      q.rk=r.rk}}
  for(const o of has.values())if(o.rk)for(const {it:p} of peers){const q=mrowsOf(p).find(x=>x.rk===o.rk);if(!q)continue;p.mrows=mrowsOf(p).filter(x=>x!==q);if(!p.mrows.length)delete p.mrows;
    for(const c of p.comments)if((c.mg||'').startsWith(q.id+'|'))delete c.mg}}
/* Send what changed in `it` since the snapshot to the items linked with it. Returns how many other rooms were changed. */
function shPush(secs,it,sn){if(!it.share||!sn||sn.share!==it.share)return 0;const peers=shPeers(secs,it);if(!peers.length)return 0;
  const sec=(secs||[]).find(s=>(s.items||[]).includes(it))||{};
  it.comments=(it.comments||[]).map(cm);for(const {it:p} of peers)p.comments=(p.comments||[]).map(cm);
  const rowsNow=JSON.stringify([mrowsOf(it).map(r=>[r.id,r.name,r.opts||[]]),matsOf(it),matName(it)]),rowsWas=JSON.stringify([sn.rows.map(r=>[r.id,r.name,r.opts||[]]),sn.mats,sn.matName]);
  const touched=new Set(),before=new Map(peers.map(x=>[x.it,JSON.stringify([x.it.comments,x.it.mrows,x.it.mats,x.it.matName])]));
  const was=new Map(sn.c.filter(c=>c.sc).map(c=>[c.sc,c])),wasMg=new Map(sn.c.filter(c=>c.sc).map(c=>[c.sc,c.mg||''])),seen=new Set(),fresh=[],upd=[];
  for(const c of it.comments){if(c.own){delete c.sc;continue}if(!String(c.t||'').trim()&&!c.sc)continue;
    if(!c.sc||seen.has(c.sc)||!was.has(c.sc)){c.sc=uid();fresh.push(c)}
    else{const o=was.get(c.sc),keys=[...new Set([...Object.keys(o),...Object.keys(c)])].filter(k=>!SHKEEP.has(k)&&!shSame(o[k],c[k]));if((c.mg||'')!==wasMg.get(c.sc))keys.push('mg');if(keys.length)upd.push([c,keys])}
    seen.add(c.sc)}
  const gone=[...was.keys()].filter(k=>!seen.has(k)&&!(it.scx||[]).includes(k)&&!it.comments.some(c=>c.osc===k));
  if(rowsNow!==rowsWas)shPushRows(it,sn,peers);
  const order=L=>L.filter(c=>c.sc&&was.has(c.sc)&&seen.has(c.sc)).map(c=>c.sc),moved=order(it.comments).join()!==order(sn.c).join();
  for(const {it:p,s} of peers){
    if(gone.length)p.comments=p.comments.filter(c=>!gone.includes(c.sc));
    /* a blanked-out comment is only sent once it has words again (a blank one is dropped on save, and then it counts as deleted) */
    for(const [c,keys] of upd)if(String(c.t||'').trim())shPut(it,p,c,p.comments.some(x=>x.sc===c.sc)?keys:null);
    for(const c of fresh){if(!p.comments.some(x=>x.sc===c.sc)){const n=shNorm(c.t,sec),q=p.comments.find(x=>!x.sc&&shNorm(x.t,s)===n);if(q){q.sc=c.sc;delete q.own;delete q.osc;if(q.def&&!c.def){shPut(it,p,c,Object.keys({...c,...q}).filter(k=>k!=='def'));continue}}}shPut(it,p,c,null)}
    if(moved){const pos=new Map(it.comments.map((c,i)=>[c.sc,i])),slots=[],L=[];p.comments.forEach((c,i)=>{if(c.sc&&pos.has(c.sc)){slots.push(i);L.push(c)}});L.sort((a,b)=>pos.get(a.sc)-pos.get(b.sc));slots.forEach((i,k)=>{p.comments[i]=L[k]})}
    if(JSON.stringify([p.comments,p.mrows,p.mats,p.matName])!==before.get(p))touched.add(p)}
  return touched.size}
/* Template editor: find what changed since last time and send it on. Called before every redraw, after a box is changed and before saving. */
let shNote='';
function shFlush(){const t=S.tpl;if(!t||t.locked||!Array.isArray(t.sections))return 0;const L=shItems(t.sections);if(!L.length)return 0;let n=0;
  for(const {it} of L){const sn=SHSNAP.get(it);if(!sn||sn.j===shKey(it))continue;const k=shPush(t.sections,it,sn);if(k){n=Math.max(n,k);for(const p of shPeers(t.sections,it))SHSNAP.set(p.it,shSnap(p.it));SHSNAP.set(it,shSnap(it))}}
  for(const {it} of L){const sn=SHSNAP.get(it);if(!sn||sn.j!==shKey(it))SHSNAP.set(it,shSnap(it))}
  if(n){shNote=`Updated in ${n} other room${n===1?'':'s'}`;shCounts()}
  return n}
/* The comment counts of the other rooms on screen */
function shCounts(){shMemo=null;if(S.view!=='tpl')return;for(const {it,s} of shItems(S.tpl.sections)){const w=$app.querySelector(`[data-tiw="${S.tpl.sections.indexOf(s)}:${s.items.indexOf(it)}"]`),b=w&&w.querySelector('[data-a="ticmt"]');if(!b)continue;b.innerHTML=shCmtLbl(it);
    const sum=w.closest('.edsec').querySelector('.edsum');if(sum){const nc=s.items.reduce((a,i)=>a+(i.comments||[]).length,0);sum.innerHTML=` &middot; ${esc(s.name)} &middot; ${s.items.length} item${s.items.length===1?'':'s'} &middot; ${nc} comment${nc===1?'':'s'}`}}
  const st=document.getElementById('shst');if(st&&shNote){st.textContent='✓ '+shNote+'. Tap Save template to keep it.';clearTimeout(shCounts.t);shCounts.t=setTimeout(()=>{shNote='';const e=document.getElementById('shst');if(e)e.textContent=''},8000)}
  for(const b of $app.querySelectorAll('.shchip[data-k]')){const [si,ii,ci]=b.dataset.k.split(':').map(Number),it=((S.tpl.sections[si]||{}).items||[])[ii],c=it&&it.comments[ci];if(c){const h=shChip(si,ii,it,c,ci);if(h)b.outerHTML=h}}}
/* Rooms per shared comment, worked out once per redraw: {all, n: shared id -> number of rooms that have it} */
let shMemo=null;
function shTally(it){if(shMemo&&shMemo.it===it)return shMemo;const n=new Map(),P=shPeers(S.tpl.sections,it);for(const x of [{it},...P])for(const c of x.it.comments||[])if(c&&c.sc)n.set(c.sc,(n.get(c.sc)||0)+1);
  if(!shMemo)queueMicrotask(()=>{shMemo=null});return shMemo={it,all:P.length+1,n}}
const shOn=it=>!!it.share&&!!S.tpl&&Array.isArray(S.tpl.sections)&&shTally(it).all>1;
const shCmtLbl=it=>`${shOn(it)?'<span aria-label="Shared with other rooms">&#128279;</span> ':''}${(it.comments||[]).length} cmt`;
/* On every comment of a linked item: who gets a change to it */
function shChip(si,ii,it,c,ci){if(!shOn(it))return '';const {all,n:N}=shTally(it),n=c.sc?N.get(c.sc)||1:0;
  const blank=!c.own&&!c.sc,l=c.own||n===1?'Only this room':blank?`All ${all} rooms`:n===all?`All ${all} rooms`:`${n} of ${all} rooms`;
  return `<button type="button" class="mini shchip${c.own||n===1?' own':''}" data-a="shcmt" data-k="${si}:${ii}:${ci}" title="Which rooms this comment is in">${c.own||n===1?'':'&#128279; '}${l}</button>`}
/* Shown under a comment that has the room's name typed in it, because the other rooms would print it too */
const shHint=(si,ii,it,c,ci)=>{const s=S.tpl&&S.tpl.sections[si];return shOn(it)&&!c.own&&s&&shNamesRoom(c.t,s)?`<div class="shhint">This says “${esc((c.t.match(shRoomRe(s))||[''])[0])}” in every linked room. <button type="button" class="linkbtn" data-a="shroom" data-k="${si}:${ii}:${ci}">Change it to {room}</button></div>`:''};
function shBar(si,ii,it){const t=S.tpl;if(!t||t.locked)return '';const P=shPeers(t.sections,it);
  if(!P.length)return `<div class="shbar"><span class="grow">Do other rooms use these same comments?</span><button type="button" class="btn small" data-a="shlink" data-k="${si}:${ii}">&#128279; Share with other rooms</button></div>`;
  return `<div class="shbar on"><div class="grow"><b>&#128279; Shared with ${P.length} other room${P.length===1?'':'s'}</b><div class="muted" style="font-size:13px">${P.map(x=>esc(x.s.name)).join(', ')}. What you add, change or delete here happens there too.</div><div id="shst" role="status">${shNote?'✓ '+esc(shNote)+'. Tap Save template to keep it.':''}</div></div><button type="button" class="btn small" data-a="shlink" data-k="${si}:${ii}">Change rooms</button></div>`}
/* How another item compares: same = comments they already have in common, add = this room's comments it would get, skip = no matching row, keep = only there */
function shCompare(s,it,s2,it2){const A=(it.comments||[]).map(cm).filter(c=>c.t.trim()&&!c.own),B=(it2.comments||[]).map(cm).filter(c=>c.t.trim()),m=new Map();
  for(const c of B){const k=shNorm(c.t,s2);m.set(k,(m.get(k)||0)+1)}let same=0,add=0,skip=0;const rows=new Set();
  for(const c of A){const k=shNorm(c.t,s);if(m.get(k)){m.set(k,m.get(k)-1);same++}else if(shMg(it,it2,c.mg,false)===null){skip++;const r=mrowsOf(it).find(x=>x.id===c.mg.split('|')[0]);rows.add(r?r.name||'unnamed':matLbl(it))}else add++}
  return {same,add,skip,rows:[...rows],keep:B.length-same,pct:Math.min(A.length,B.length)?same/Math.min(A.length,B.length):0}}
const shName=it=>shLow(itemBase(it));
/* Items that look like the same list in several rooms, for the card at the top of the template: [{si,ii,name,n}] */
function shFound(t){const G=new Map();t.sections.forEach((s,si)=>s.items.forEach((it,ii)=>{const k=shName(it);if(!k||it.npma||!(it.comments||[]).length)return;if(!G.has(k))G.set(k,[]);G.get(k).push({s,it,si,ii})}));const out=[];
  for(const L of G.values()){if(L.length<2)continue;
    /* start from the room whose list the others match best */
    for(const x of L)x.k=new Set(x.it.comments.map(c=>shNorm(cm(c).t,x.s)));for(const x of L)x.m=L.reduce((n,y)=>{if(y!==x)for(const k of y.k)if(x.k.has(k))n++;return n},0);
    const big=L.reduce((a,b)=>b.m>a.m||b.m===a.m&&b.k.size>a.k.size?b:a),R=L.filter(x=>x!==big&&shCompare(big.s,big.it,x.s,x.it).pct>=.3),on=L.filter(x=>x.it.share&&shPeers(t.sections,x.it).length);
    const src=on.length?on.reduce((a,b)=>b.it.comments.length>a.it.comments.length?b:a):big;
    if(R.length||on.length)out.push({si:src.si,ii:src.ii,name:itemBase(src.it),n:R.length+1,on:on.length?shPeers(t.sections,src.it).length+1:0})}
  return out.sort((a,b)=>b.n-a.n)}
function shCard(t){if(t.locked||t.id===RE_TPL)return '';const F=shFound(t);if(!F.length)return '';const on=F.filter(f=>f.on).length;
  return `<details class="card cmts" data-det="tshare"${OPEN.has('tshare')?' open':''}><summary>&#128279; Shared comments (${on?`${on} of ${F.length} lists linked`:`${F.length} list${F.length===1?'':'s'} repeat in several rooms`})</summary><div class="muted" style="margin:6px 0">These items have mostly the same comments in more than one room. Link one, and a comment you add or change in any of its rooms changes in all of them.</div>
   ${F.map(f=>`<div class="shrow"><span class="grow"><b>${esc(f.name)}</b> <span class="muted">${f.on?`&#128279; linked in ${f.on} rooms`:`in ${f.n} rooms`}</span></span><button type="button" class="btn small" data-a="shlink" data-k="${f.si}:${f.ii}" aria-label="${f.on?'Change rooms for':'Share'} ${esc(f.name)}">${f.on?'Change rooms':'Share'}</button></div>`).join('')}</details>`}
function shLinkDlg(si,ii){const T=S.tpl,s=T.sections[si],it=s.items[ii],nm=itemBase(it)||'this item',mine=it.share;
  const all=T.sections.flatMap((s2,a)=>s2.items.map((x,b)=>({s:s2,it:x,k:a+':'+b}))).filter(x=>x.it!==it&&(x.it.name||'').trim()).map(x=>({...x,on:!!mine&&x.it.share===mine,same:shName(x.it)===shName(it),r:shCompare(s,it,x.s,x.it)}));
  const main=all.filter(x=>x.on||x.same||x.r.pct>=.5),rest=all.filter(x=>!main.includes(x)),sel=new Set(main.filter(x=>x.on||(!mine&&(x.r.pct>=.3||!(x.it.comments||[]).length&&x.same))).map(x=>x.k));
  const lit=(it.comments||[]).map((c,k)=>[cm(c),k]).filter(([c])=>!c.own&&shNamesRoom(c.t,s)),fix=new Set(lit.map(x=>x[1]));let mode='match';
  return new Promise(res=>{const o=document.createElement('div');o.className='overlay';const d=document.createElement('div');d.className='dialog mvdlg shdlg';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','Share comments with other rooms');o.appendChild(d);
    const p=(n,w)=>`${n} ${w}`,info=x=>x.on?'<span class="tkgood">Linked now</span>':[p(x.r.same,'the same'),x.r.add+x.r.skip?p(x.r.add+x.r.skip,`only in ${esc(s.name)}`):'',x.r.keep?p(x.r.keep,'only there'):''].filter(Boolean).join(' · ')+(x.r.skip?`<br>No ${esc(x.r.rows.join(' or '))} row there`:'')+(x.it.share&&x.it.share!==mine?'<br>Leaves the rooms it is linked with now':'');
    const row=x=>`<label class="mvck"><input type="checkbox" data-ck="${x.k}"${sel.has(x.k)?' checked':''}><span style="display:block"><b>${esc(x.s.name||'Unnamed section')}</b>${x.same?'':' › '+esc(x.it.name)}<span class="muted shinfo">${info(x)}</span></span></label>`;
    d.innerHTML=`<b>&#128279; Share “${esc(nm)}” comments</b><div class="muted">${mine?`Tick the rooms that share this list with ${esc(s.name)}.`:`Tick the rooms that use the same comments. After that, a comment you add or change in one room changes in all of them.`}</div>
     <div class="mvbody">${main.length?main.map(row).join(''):'<div class="muted">No other room has an item like this.</div>'}
     ${rest.length?`<details class="mvgrp"><summary>Other items (${rest.length})</summary>${rest.map(row).join('')}</details>`:''}
     <div class="shmode" role="radiogroup" aria-label="Comments that are not in every room"><b>Comments that are not in every room</b>${[['match','Leave them as they are'],['add',`Add ${esc(s.name)}'s to the other rooms`],['exact',`Make the other rooms exactly like ${esc(s.name)}`]].map(([v,l])=>`<label class="mvck"><input type="radio" name="shmode" value="${v}"${v===mode?' checked':''}><span style="display:block">${l}${v==='exact'?'<span class="muted shinfo" data-exn></span>':''}</span></label>`).join('')}</div>
     ${lit.length?`<details class="mvgrp"${lit.length<=6?' open':''}><summary>${lit.length} comment${lit.length===1?' says':'s say'} “${esc(shWords(s)[0])}”</summary><div class="muted" style="margin:0 4px 6px">Ticked ones change to {room}, so each room prints its own name.</div>${lit.map(([c,k])=>`<label class="mvck"><input type="checkbox" data-fx="${k}" checked><span>${esc(shToRoom(c.t,s))}</span></label>`).join('')}</details>`:''}</div>
     <div class="row"><button type="button" class="btn grow" data-x>Cancel</button><button type="button" class="btn primary grow" data-ok></button></div>`;
    const ok=d.querySelector('[data-ok]'),lab=()=>{const n=sel.size;ok.textContent=n?(mine?`Save (${n+1} rooms)`:`Link ${n+1} rooms`):mine?'Stop sharing':'Link';ok.disabled=!n&&!mine;
      const add=all.filter(x=>sel.has(x.k)&&!x.on),del=add.reduce((a,x)=>a+x.r.keep,0);d.querySelector('.shmode').hidden=!add.length;d.querySelector('[data-exn]').textContent=del?`Removes ${del} comment${del===1?'':'s'} that only the other rooms have`:'Nothing to remove';if(mode==='exact'&&del)ok.textContent+=`, remove ${del}`};lab();
    const done=v=>{o.remove();res(v)};
    o.addEventListener('click',e=>{if(e.target===o||e.target.closest('[data-x]'))return done(null);const t=e.target;
      if(t.matches('[data-ck]')){t.checked?sel.add(t.dataset.ck):sel.delete(t.dataset.ck);return lab()}
      if(t.name==='shmode'){mode=t.value;return lab()}
      if(t.matches('[data-fx]')){t.checked?fix.add(+t.dataset.fx):fix.delete(+t.dataset.fx);return}
      if(t.closest('[data-ok]'))done({pick:all.filter(x=>sel.has(x.k)),drop:all.filter(x=>x.on&&!sel.has(x.k)),fix:[...fix],mode})});
    document.body.appendChild(o)})}
function shUnlink(it){delete it.share;delete it.scx;it.comments=(it.comments||[]).map(cm);for(const c of it.comments){delete c.sc;delete c.own;delete c.osc}for(const r of mrowsOf(it))delete r.rk;SHSNAP.delete(it)}
/* Link items to `it`. Comments they already have in common become one shared comment; what only one room has stays there
   (mode 'match'), or this item's go to the others too ('add'), or the others also lose what this item doesn't have ('exact'). An empty list gets everything. */
function shLink(secs,s,it,picks,fix=[],mode='match'){it.comments=(it.comments||[]).map(cm);for(const k of fix){const c=it.comments[k];if(c)c.t=shToRoom(c.t,s)}
  if(!it.share)it.share=uid();for(const r of mrowsOf(it))if(!r.rk&&shLow(r.name))r.rk=uid();
  for(const c of it.comments)if(!c.own&&!c.sc&&c.t.trim())c.sc=uid();
  for(const {it:p,s:s2} of picks){if(p.share===it.share)continue;shUnlink(p);p.share=it.share;
    for(const r of mrowsOf(it)){const q=r.rk&&mrowsOf(p).find(x=>!x.rk&&shLow(x.name)===shLow(r.name));if(q)q.rk=r.rk}
    const by=new Map();for(const c of p.comments){const k=shNorm(c.t,s2);if(c.t.trim()){if(!by.has(k))by.set(k,[]);by.get(k).push(c)}}
    for(const c of it.comments){if(!c.sc)continue;const L=by.get(shNorm(c.t,s)),q=L&&L.shift();if(q){q.sc=c.sc;const star=q.def,mg=q.mg;shPut(it,p,c,Object.keys({...c,...q}).filter(k=>k!=='def'&&k!=='mg'));if(star)q.def=star;if(mg)q.mg=mg}}
    if(mode==='exact')p.comments=p.comments.filter(c=>c.sc||!c.t.trim());
    for(const c of p.comments)if(!c.sc&&c.t.trim())c.own=1;
    const all=mode!=='match'||!p.comments.length;
    /* Added comments don't bring their star (unless the row is left without one), so linking doesn't change what is pre-picked on a report */
    for(const c of it.comments)if(c.sc&&!p.comments.some(x=>x.sc===c.sc)){if(all)shPut(it,p,{...c,def:undefined},null);else p.scx=[...(p.scx||[]),c.sc]}
    if(mode==='exact')for(const c of it.comments)if(c.def&&c.sc){const q=p.comments.find(x=>x.sc===c.sc),row=q&&cRow(p,q);if(q&&!p.comments.some(x=>x.def&&cRow(p,x)===row))q.def=true}}
  /* what no other room has is this room's own */
  const P=shPeers(secs,it);for(const c of it.comments)if(c.sc&&!P.some(x=>x.it.comments.some(y=>y.sc===c.sc))){for(const x of P)if(x.it.scx){x.it.scx=x.it.scx.filter(y=>y!==c.sc);if(!x.it.scx.length)delete x.it.scx}delete c.sc;c.own=1}
  for(const {it:x} of shItems(secs))if(x.share===it.share)SHSNAP.set(x,shSnap(x))}
async function shLinkGo(k){shFlush();const [si,ii]=k.split(':').map(Number),T=S.tpl,s=T.sections[si],it=s.items[ii],r=await shLinkDlg(si,ii);if(!r)return;
  for(const x of r.drop)shUnlink(x.it);
  if(r.pick.length)shLink(T.sections,s,it,r.pick,r.fix,r.mode);
  shMemo=null;for(const x of shItems(T.sections))if(!shPeers(T.sections,x.it).length)shUnlink(x.it);
  await rerender();toast(r.pick.length?`“${itemBase(it)}” is shared by ${r.pick.length+1} rooms. Tap Save template to keep it.`:'Sharing stopped. Every room keeps its comments. Tap Save template to keep it.')}
/* A small box with a few choices. Resolves the choice's key, or null. */
function shAsk(title,msg,opts){return new Promise(res=>{const o=document.createElement('div');o.className='overlay';
  o.innerHTML=`<div class="dialog" role="dialog" aria-modal="true"><b>${esc(title)}</b>${msg?`<div style="white-space:pre-line">${esc(msg)}</div>`:''}${opts.map(([k,l,c])=>`<button type="button" class="btn block ${c||''}" data-x="${k}">${esc(l)}</button>`).join('')}<button type="button" class="btn block" data-x="">Cancel</button></div>`;
  o.addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(b||e.target===o){o.remove();res(b&&b.dataset.x||null)}});document.body.appendChild(o)})}
const shQuote=c=>{const t=cmtShow(c.t).trim();return `“${t.length>140?t.slice(0,137)+'…':t}”`};
/* This room goes its own way with a shared comment; the others keep theirs */
function shOwn(it,c){if(c.sc){it.scx=[...new Set([...(it.scx||[]),c.sc])];c.osc=c.sc;delete c.sc}c.own=1}
async function shCmt(k){shFlush();const [si,ii,ci]=k.split(':').map(Number),T=S.tpl,it=T.sections[si].items[ii],c=it.comments[ci],P=shPeers(T.sections,it),rm=T.sections[si].name,ot=P.length===1?P[0].s.name:`the other ${P.length} rooms`;if(!c||!P.length)return;
  if(!c.t.trim()){toast('Type the comment first');return}
  const have=c.sc?P.filter(x=>x.it.comments.some(y=>y.sc===c.sc)):[];
  const ask=!have.length?null:await shAsk(have.length===P.length?`In all ${P.length+1} rooms`:`In ${have.length+1} of ${P.length+1} rooms`,shQuote(c),[...(have.length<P.length?[['share',`Put it in all ${P.length+1} rooms`]]:[]),['own',`Change it only in ${rm}`],['mine',`Keep it only in ${rm}, take it out of the others`]]);if(have.length&&!ask)return;
  if(!have.length||ask==='share'){const back=c.osc&&P.some(x=>x.it.comments.some(y=>y.sc===c.osc));
    const r=ask||await shAsk('Only in '+rm,shQuote(c),[['share',back?`Use this wording in ${ot} too`:`Share with ${ot}`,'primary']]);if(!r)return;
    if(back){c.sc=c.osc;it.scx=(it.scx||[]).filter(x=>x!==c.sc)}else if(!c.sc)c.sc=uid();delete c.own;delete c.osc;
    for(const x of P){if(x.it.scx)x.it.scx=x.it.scx.filter(y=>y!==c.sc);const n=shNorm(c.t,T.sections[si]);if(!x.it.comments.some(y=>y.sc===c.sc)){const q=x.it.comments.find(y=>!y.sc&&shNorm(y.t,x.s)===n);if(q){q.sc=c.sc;delete q.own;delete q.osc}}shPut(it,x.it,c,null)}
    const n=P.filter(x=>x.it.comments.some(y=>y.sc===c.sc)).length;for(const x of [{it},...P])SHSNAP.set(x.it,shSnap(x.it));await tiPatch(si+':'+ii);shCounts();
    toast(n===P.length?`Shared with all ${P.length+1} rooms. Tap Save template to keep it.`:`Shared with ${n} of ${P.length} rooms. The others don't have that row. Tap Save template to keep it.`);return}
  const r=ask,sc=c.sc;if(r==='own')shOwn(it,c);else{delete c.sc;c.own=1;for(const x of P)x.it.comments=x.it.comments.filter(y=>y.sc!==sc)}
  for(const x of [{it},...P])SHSNAP.set(x.it,shSnap(x.it));await tiPatch(si+':'+ii);shCounts();
  toast(r==='own'?`Now changes to it stay in ${rm}. Tap Save template to keep it.`:`Taken out of the other rooms. Tap Save template to keep it.`)}
/* Deleting a shared comment: everywhere or only here. Returns true when it may be deleted. */
async function shDelAsk(it,c,rm){const n=c.sc?shPeers(S.tpl.sections,it).filter(x=>x.it.comments.some(y=>y&&y.sc===c.sc)).length:0;if(!n)return null;
  const r=await shAsk('Delete this comment?',shQuote(c),[['all',`Delete it in all ${n+1} rooms`,'danger'],['one',`Delete it only in ${rm}`]]);if(r==='one')it.scx=[...new Set([...(it.scx||[]),c.sc])];return !!r}
function shRoomFix(k){const [si,ii,ci]=k.split(':').map(Number),s=S.tpl.sections[si],it=s.items[ii],c=it.comments[ci];if(!c)return;c.t=shToRoom(c.t,s);shFlush();return tcRedraw(si,ii,it,ci)||tiPatch(si+':'+ii)}
/* After typing in a comment (leaving the box): send it on, and show or hide the room-name note */
function shTyped(ta){const [si,ii,ci]=ta.dataset.tc.split(':').map(Number),it=S.tpl.sections[si]&&S.tpl.sections[si].items[ii];if(!it||!shOn(it))return;shFlush();
  const box=ta.closest('.tcbox'),h=box&&box.querySelector('.shhint'),n=shHint(si,ii,it,cm(it.comments[ci]),ci);if(h)h.remove();if(n)ta.insertAdjacentHTML('afterend',n)}
/* Inspections: change some items ([sections, item]) with fn, then send each change to the items linked with it in the same list of sections.
   All snapshots come first, because a new inspection's items can hold the very same comment objects as its template copy. */
function shAll(targets,fn){const S0=targets.map(([,ti])=>ti.share?shSnap(ti):null);targets.forEach(([,ti])=>fn(ti));targets.forEach(([secs,ti],k)=>{if(S0[k])shPush(secs,ti,S0[k])})}
