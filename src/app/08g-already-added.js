/* ---------- "Looks already added" when an expense is typed in or snapped (Jacob 2027-01-01) ----------
   Importing a statement already skips purchases that are in the books. This is the other order: the statement first, the receipt after.
   A match = the same amount, within 3 days (the import's rule), or within 10 days at the same store, because a card can post late.
   Two stores we know by name that are different are never a match. Only for a new, one-time expense, never for miles.
   It never blocks: "It's the same one" keeps the record that is there (its amount, date, category and statement match stay) and moves the new
   receipt photo onto it; "It's a different purchase" saves a second one. Photos and notes are not part of a locked month (LK.cut), so that works there too. */
const XDUP={
  store(v){const k=RCPT_STORES.find(x=>x[1].test(v||''));return k?k[0]:''},
  word:v=>(stKey(v).replace(/[^a-z ]/g,'').split(' ').find(w=>w.length>2&&w!=='the')||''),
  /* true = the same store, false = surely another one, null = can't tell */
  same(a,b){const x=this.store(a),y=this.store(b);if(x&&y)return x===y;const p=this.word(a),q=this.word(b);return p&&p===q?true:null},
  /* n: {date, amt, vendor, oopBy}. Every expense it could be, best first: {e, d (the day it came due), k} */
  async find(n){const c=Math.round((+n.amt||0)*100),out=[];if(!(c>0)||!n.date)return out;const from=addDays(n.date,-10),to=addDays(n.date,10);
    for(const e of await DB.view('expenses')){if(isInc(e)||e.cat==='mile'||e.cat==='dist'||e.pr||e.bsi||!e.date||Math.round(expAmt(e)*100)!==c)continue;
      if(n.oopBy&&e.imp&&!e.oopBy&&e.imp.t!=='amazon')continue;/* paid with their own money: it can't be on the business card */
      const s=this.same(n.vendor,e.vendor);if(s===false)continue;
      for(const d of expOcc(e,from,to))if(s||stNear(d,n.date,3))out.push({e,d,k:e.id+'@'+d,s:!!s,ph:((e.rep?(e.rcptBy||{})[d]:e.rcpt)||[]).length})}
    const far=x=>Math.abs(parseYmd(x.d)-parseYmd(n.date));return out.sort((x,y)=>(y.s-x.s)||((x.ph>0)-(y.ph>0))||far(x)-far(y)).slice(0,3)},
  /* Called by the expense box. X: {o, F, added (new photos), done(record)} */
  bind(X){const {o,F}=X,box=o.querySelector('#xdup'),E=F.elements,no=new Set();let M=[],run=0,tried=false,busy=false,shown='';
    const now=()=>({date:E.date.value,amt:E.amt.value,vendor:E.vendor.value,oopBy:E.oop.value}),open=()=>M.filter(m=>!no.has(m.k));
    const row=m=>{const {e}=m,own=E.oop.value&&!e.oopBy;return `<div class="xdrow"><div><b>${esc(e.vendor||catShort(e.cat))}</b> · ${money(expAmt(e))} · ${esc(fmtDate(m.d))}<br><span class="muted">${esc([catShort(e.cat),e.note,e.imp?'from '+(e.acct||'a statement'):'typed in',e.rep?'repeats':'',e.oopBy?'paid by '+personName(e.oopBy):'',m.ph?'has a receipt photo':'no receipt photo'].filter(Boolean).join(' · '))}</span></div>
      ${own?`<div class="muted">That one isn't marked as paid with someone's own money. If it's the same purchase, cancel this and change that one.</div>`:`<button type="button" class="btn primary block" data-dup="${esc(m.k)}">It's the same one: ${X.added.length?`put my photo${X.added.length>1?'s':''} on it`:"don't add it again"}</button>`}</div>`};
    const draw=()=>{const L=open();box.hidden=!M.length;if(!M.length){box.innerHTML=shown='';return}box.classList.toggle('xdupok',!L.length);
      const h=L.length?`<b>&#9888;&#65039; Looks already added</b>${L.map(row).join('')}<button type="button" class="btn block" data-dup="no">It's a different purchase${tried?': add it':''}</button>`:'<span class="muted">OK, this will be saved as a separate purchase.</span>';
      if(h!==shown)box.innerHTML=shown=h/* tapping a button leaves the box typed in, which looks again: drawing the same buttons anew would lose the tap */};
    const get=async()=>E.cat.value==='mile'||E.rep.value?[]:this.find(now()),look=async()=>{const r=++run,L=await get();if(r!==run||!o.isConnected)return;M=L;if(!open().length)tried=false;draw()};
    F.addEventListener('input',look);F.addEventListener('change',look);
    box.addEventListener('click',async ev=>{const b=ev.target.closest('[data-dup]');if(!b||busy)return;
      if(b.dataset.dup==='no'){const go=tried;for(const m of M)no.add(m.k);tried=false;draw();if(go)F.requestSubmit();return}
      const m=M.find(x=>x.k===b.dataset.dup),e=m&&await DB.get('expenses',m.e.id);if(!e){toast('That expense is gone');look();return}
      busy=true;const ids=X.added.map(r=>r.id),note=E.note.value.trim(),put=note&&!e.note&&!e.rep;
      if(ids.length||put){for(const r of X.added)await putO('receipts',r);if(ids.length){if(e.rep)e.rcptBy={...(e.rcptBy||{}),[m.d]:[...((e.rcptBy||{})[m.d]||[]),...ids]};else e.rcpt=[...(e.rcpt||[]),...ids]}if(put)e.note=note;await putO('expenses',e)}
      o.remove();toast(ids.length?`Receipt photo${ids.length>1?'s':''} put on ${e.vendor||'the expense'}. Nothing was added twice.`:'Nothing was added. The one already there was kept.');X.done(e)});
    look();
    return {look,/* true = stop: there is a match nobody has answered yet */
      async stop(){const L=await get();run++;M=L;if(!open().length)return false;tried=true;draw();box.scrollIntoView({block:'center'});box.classList.remove('xdupgo');void box.offsetWidth;box.classList.add('xdupgo');return true}}}};
