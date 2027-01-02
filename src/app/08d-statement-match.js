/* ---------- Match my bank statement (Jacob 2027-01-01) ----------
   Feature switch 'bmatch' (off until turned on). Off: importing works as before and nothing below runs.
   Everything is in its own 'bank' store, so it syncs record by record (never in OFF, where the newest save replaces the whole thing):
   - account   {id:'ba-', kind:'acct', name, type:'bank'|'card', last4}
   - statement {id:'bs-', kind:'stmt', acct, from, to, open, close, imp, file, unread:[text], lines:[{id, d, a, n, m, k, fit, pay, ans}]}
     a = money in (+) or out (-). Balances are kept the same way round, so what is owed on a card is a minus number. k = the line without the account name.
     pay = a payout from Square, PayPal or Stripe.
   A line's answer: ans {ref:[keys], fee:{amt, exp}} = matched to records, or ans {why, note} = a reason from BM.WHY.
   Keys: pay:<job>:<invoice>:<payment>, exp:<expense>[@day] (other income too), back:<expense>[@day] = paying someone back.
   Nothing is stored about whether a match is still right: BM.state works it out from the records each time, so a payment changed
   later shows as not matched again. A match never adds or changes income. The one record it can make is a fee expense, when asked to. */
const BM={
  WHY:[['xfer','Transfer between my accounts'],['cardpay','Card payment'],['pers','Personal'],['draw','Owner draw'],['tax','Income tax payment'],['payroll','Payroll, already on Employee pay'],['amazon','Amazon, counted from the order list'],['other','Other (say why)']],
  on:()=>FEAT.on('bmatch'),
  c:n=>Math.round((+n||0)*100),
  $:n=>{const v=Math.abs(n)/100;return (n<0?'-$':'$')+v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})},
  payout:r=>r.amt>0&&/square|\bsq\b|paypal|stripe/i.test((r.desc||'')+' '+(r.memo||'')),
  recName(x){return x.kind==='acct'?x.name||'(no name)':x.kind==='stmt'?`${x.from?fmtDate(x.from):''} to ${x.to?fmtDate(x.to):''}${x.file?' · '+x.file:''}`:x.kind==='ev'?((BS.T[x.t]||{}).t||'Paid in cash')+(x.name?' · '+x.name:''):x.kind==='open'?'Opening balances':x.name||'(no name)'},
  day:(d,n)=>addDays(d,n),
  /* a balance as it is typed: what is owed on a card is stored as a minus number */
  typed(s){s=String(s==null?'':s).trim();if(!s)return '';const n=stNum(s);return isNaN(n)?NaN:r2(n)},
  shown(v,card){return has(v)?r2(card?-v||0:+v).toFixed(2):''},
  put:x=>putO('bank',x),
  /* ----- Everything the screens need, worked out once ----- */
  async ctx(){const B=await DB.view('bank'),A=B.filter(x=>x.kind==='acct').sort((a,b)=>(a.name||'').localeCompare(b.name||'')),St=B.filter(x=>x.kind==='stmt').sort((a,b)=>(a.from||'').localeCompare(b.from||'')||String(a.id).localeCompare(String(b.id)));
    const X={A,St,acct:id=>A.find(a=>a.id===id),recs:await this.recs(),used:new Map()};
    for(const s of St)for(const l of s.lines||[])for(const k of [...((l.ans&&l.ans.ref)||[]),...(l.ans&&l.ans.fee&&l.ans.fee.exp?['exp:'+l.ans.fee.exp]:[])])(X.used.get(k)||X.used.set(k,[]).get(k)).push(l.id);
    return X},
  /* every record a statement line can stand for: key -> {k, a (cents, money in +), d, t (title), s (detail), g (kind), how} */
  async recs(){const M=new Map(),add=r=>M.set(r.k,r);
    for(const j of await DB.view('jobs'))if(isJob(j))for(const p of payEvents(j)){const a=this.c(p.amt)-this.c(p.extra||0);if(!a)continue;
      add({k:`pay:${j.id}:${p.bid}:${p.first?'first':p.id||'n'+p.i}`,a,d:p.date,g:p.kind==='refund'?'refund':'pay',how:p.method||'',t:(p.vb?p.vb.to||{}:billTo(j,p.bid)).name||addrOf(j)||'Job',s:[p.kind==='refund'?'Refund given':'Job payment',p.method,p.vb?voidNo(j,p.vb):billNo(j,p.bid),addrOf(j)].filter(Boolean).join(' · ')})}
    for(const e of await DB.view('expenses')){if(!e.date)continue;if(e.bsi&&e.cat==='int')continue;/* interest inside a loan payment: the payment is the record (08f) */
      if(isInc(e)){add({k:'exp:'+e.id,a:this.c(e.amt),d:e.date,g:'inc',how:'',t:e.vendor||'Income',s:['Income not from a job',e.note].filter(Boolean).join(' · ')});continue}
      if(e.pr&&!e.oopBy){add({k:'exp:'+e.id,a:-this.c(e.amt),d:e.date,g:'pr',how:'',t:e.pr.name||e.vendor||'Payroll',s:'Employee pay · '+expCat(e.cat)[3]});continue}
      for(const d of expOcc(e,'0000-01-01','9999-12-31')){const at=e.rep?'@'+d:'',a=-this.c(expAmt(e));if(!a)continue;
        if(e.oopBy){const b=e.rep?(e.reimbBy||{})[d]:e.reimb;if(b&&b.at)add({k:'back:'+e.id+at,a,d:b.at,g:'back',how:b.method||'',t:'Paid back to '+personName(e.oopBy),s:[e.vendor||expCat(e.cat)[3],e.note,'bought '+fmtDate(d)].filter(Boolean).join(' · ')});continue}
        if(e.cat==='mile')continue;add({k:'exp:'+e.id+at,a,d,g:'exp',how:e.payM||'',h:e.imp&&e.imp.h||'',c:e.cat,z:!!(e.imp&&e.imp.t==='amazon'),t:e.vendor||expCat(e.cat)[3],s:[expCat(e.cat)[3],e.note,e.acct].filter(Boolean).join(' · ')})}}
    await BS.recs(add);return M},
  /* Is this line answered, and is the answer still right? {ok, kind, text} */
  state(l,X){const A=l.ans;if(!A)return {ok:false};
    if(A.why){const w=this.WHY.find(x=>x[0]===A.why);return {ok:true,kind:'why',text:A.why==='other'?A.note||'Other':(w?w[1]:A.why)+(A.note?': '+A.note:'')}}
    const ks=A.ref||[],rs=ks.map(k=>X.recs.get(k));if(!ks.length)return {ok:false};
    if(rs.some(r=>!r))return {ok:false,bad:'What this was matched to is gone. Match it again.'};
    if(ks.some(k=>X.used.get(k).length>1))return {ok:false,bad:'The same record is matched to another line too. Keep one of them.'};
    const fee=A.fee?this.c(A.fee.amt):0,sum=rs.reduce((t,r)=>t+r.a,0)-fee;
    if(sum!==this.c(l.a))return {ok:false,bad:`What this was matched to now adds up to ${this.$(sum)}, not ${this.$(this.c(l.a))}.`};
    if(A.fee&&A.fee.exp){const e=X.recs.get('exp:'+A.fee.exp);if(!e||e.a!==-fee)return {ok:false,bad:'The fee expense for this was changed or deleted. Match it again.'}}
    return {ok:true,kind:'rec',text:rs.length===1?`${rs[0].t} · ${rs[0].s}`:`${rs.length} records: `+rs.map(r=>`${r.t} ${this.$(r.a)}`).join(', '),fee}},
  /* One statement: does it add up, and what still needs an answer */
  sum(s,X){const L=s.lines||[],tot=L.reduce((t,l)=>t+this.c(l.a),0),full=has(s.open)&&has(s.close),want=full?this.c(s.close)-this.c(s.open):0;
    const st=L.map(l=>this.state(l,X)),need=L.filter((l,i)=>!st[i].ok);return {tot,full,diff:full?want-tot:null,ok:full&&want===tot,need,n:L.length,st}},
  stmts:(id,X)=>X.St.filter(s=>s.acct===id),
  /* Missing statements, dates that overlap, and balances that don't carry over */
  warn(id,X){const L=this.stmts(id,X),W=[],card=(X.acct(id)||{}).type==='card';for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i];if(!a.to||!b.from)continue;const nx=this.day(a.to,1);
      if(b.from>nx)W.push({k:'gap',id:b.id,t:`Missing statement: nothing from ${fmtDate(nx)} to ${fmtDate(this.day(b.from,-1))}.`});
      else if(b.from<nx)W.push({k:'over',id:b.id,t:`Two statements cover the same days (${fmtDate(b.from)} to ${fmtDate(a.to<b.to?a.to:b.to)}). Check the dates.`});
      if(b.from<=nx&&has(a.close)&&has(b.open)&&this.c(a.close)!==this.c(b.open))W.push({k:'open',id:b.id,t:`The statement from ${fmtDate(b.from)} opens at ${this.$(this.c(card?-b.open:b.open))}, but the one before it closed at ${this.$(this.c(card?-a.close:a.close))}.`})}
    const last=L[L.length-1];if(last&&last.to&&last.to<this.day(today(),-45))W.push({k:'late',t:`No statement since ${fmtDate(last.to)}.`});return W},
  /* Suggestions for the lines without an answer. Each record is suggested once; two equal choices are left for a person. */
  sugg(s,X){const out=new Map(),taken=new Set(),acct=X.acct(s.acct)||{},free=[...X.recs.values()].filter(r=>!X.used.has(r.k)),byA=new Map();for(const r of free)(byA.get(r.a)||byA.set(r.a,[]).get(r.a)).push(r);
    for(const l of s.lines||[]){if(l.ans)continue;const a=this.c(l.a),d=l.n+' '+(l.m||'');
      const C=(byA.get(a)||[]).filter(r=>!taken.has(r.k)&&r.g!=='pr'&&stNear(r.d,l.d,r.g==='exp'||r.g==='inc'?5:10)&&!(l.pay&&r.how&&!/square|paypal|card|other/i.test(r.how)));
      if(C.length===1){taken.add(C[0].k);out.set(l.id,{ref:[C[0].k],t:`${C[0].t} · ${C[0].s} · ${fmtDate(C[0].d)}`});continue}
      if(C.length>1){out.set(l.id,{n:C.length});continue}
      if(l.pay){out.set(l.id,{pay:1});continue}
      const w=a<0&&STTAX.test(d)?'tax':STXFER.test(d)?(acct.type==='card'||/card|autopay|auto pay|payment thank|crcardpmt|epayment|e-payment/i.test(d)?'cardpay':'xfer'):a<0&&/amazon|amzn/i.test(d)?'amazon':'';
      if(w==='tax'&&BS.on())continue;/* the balance sheet has to know which tax */if(w==='amazon'&&!(X.amz||(X.amz=this.amz(X))).some(x=>stNear(x,l.d,10)))continue;if(w)out.set(l.id,{why:w,t:this.WHY.find(x=>x[0]===w)[1]})}
    return out},
  amz:X=>[...X.recs.values()].filter(r=>/\bAmazon\b/.test(r.s)&&r.g==='exp').map(r=>r.d),
  /* In the books but on no statement: not cash, and inside days that every account has statements for. Money takes a few days to arrive. */
  loose(X){const A=X.A.map(a=>this.stmts(a.id,X).filter(s=>s.from&&s.to)).filter(L=>L.length);if(!A.length)return [];const from=A.map(L=>L[0].from).sort().pop(),to=A.map(L=>L.map(s=>s.to).sort().pop()).sort()[0];
    return [...X.recs.values()].filter(r=>!X.used.has(r.k)&&r.g!=='pr'&&!/^cash$|payroll/i.test(r.how)&&r.d>=from&&r.d<=this.day(to,-5)).sort((a,b)=>b.d.localeCompare(a.d))},
  /* ----- Import: which account, the statement's dates and balances ----- */
  async pickAcct(o,t){const box=o.querySelector('#stbm'),nm=o.querySelector('#stacct');if(!box)return;box.innerHTML='';nm.hidden=true;if(t==='amazon')return;
    const L=(await DB.view('bank')).filter(x=>x.kind==='acct'&&x.type===t).sort((a,b)=>(a.name||'').localeCompare(b.name||'')),last=localGet('stacct');
    box.innerHTML=`<label class="f">Which account?<select name="ba">${L.map(a=>`<option value="${esc(a.id)}" ${a.id===last?'selected':''}>${esc(a.name)}${a.last4?' · '+esc(a.last4):''}</option>`).join('')}<option value="">+ New account</option></select></label><label class="f" id="stl4">Last 4 digits (optional)<input type="text" inputmode="numeric" maxlength="4" name="l4" placeholder="1234"></label>`;
    const sel=box.querySelector('select'),up=()=>{const nw=!sel.value;nm.hidden=!nw;box.querySelector('#stl4').hidden=!nw};sel.onchange=up;up();o._A=L},
  /* After a file is chosen: the account it goes to. Returns a message when something is wrong. */
  picked(o,R,text){const sel=o.querySelector('#stbm select');if(!sel)return 'Try again.';const id=sel.value,nm=o.querySelector('[name="a"]').value.trim(),l4=(o.querySelector('[name="l4"]').value||'').replace(/\D/g,'');
    const file4=(/<(?:CC)?ACCTID>([^<\r\n]*)/i.exec(text)||[])[1],f4=file4?file4.replace(/\D/g,'').slice(-4):'',L=o._A||[];let a=L.find(x=>x.id===id);
    if(!a){if(!nm)return 'Type a name for the account first.';if(L.some(x=>(x.name||'').toLowerCase()===nm.toLowerCase()))return 'You already have an account with that name. Pick it in the list.';a={id:'ba-'+uid(),kind:'acct',name:nm,type:R.t,last4:l4||f4,createdAt:Date.now(),by:WHO()};R.newA=true}
    if(f4&&a.last4&&f4!==a.last4)return `That file is for the account ending in ${f4}, but ${a.name} ends in ${a.last4}. Pick the right account.`;
    R.st={acct:a};R.acct=a.name;localSet('stacct',a.id);R.b0=this.fileBal(text);return ''},
  /* Balances in a Quicken file: only a closing one, on its own day. Never an opening one: working it out backwards would make every check pass. */
  fileBal(t){const g=k=>(new RegExp('<'+k+'>([^<\\r\\n]*)','i').exec(t)||[])[1],b=/<LEDGERBAL>([\s\S]*?)(?:<\/LEDGERBAL>|<AVAILBAL>|$)/i.exec(t),m=b&&/<BALAMT>([^<\r\n]*)/i.exec(b[1]),d=b&&/<DTASOF>([^<\r\n]*)/i.exec(b[1]);
    return {from:stmDate(g('DTSTART')),to:stmDate(g('DTEND')),close:m?stNum(m[1]):NaN,at:d?stmDate(d[1]):''}},
  /* A CSV with a running balance column: both balances can be read from it, but only when it adds up line by line */
  run(R,from,to){if(R.ofx||R.st.acct.type==='card'||!R.hdr)return null;const ix=R.hdr.findIndex(h=>/^(running |ledger )?bal(ance)?\.?$|running bal/i.test(String(h).trim()));if(ix<0)return null;
    const L=stLines(R).map(l=>({...l,b:stNum(R.data[l.i][ix])}));if(L.length<2||L.some(l=>isNaN(l.b)))return null;
    const c=this.c,chain=A=>A.every((l,i)=>!i||c(A[i-1].b)+c(l.amt)===c(l.b)),B=chain(L)?L:chain([...L].reverse())?[...L].reverse():null;if(!B)return null;
    const I=B.filter(l=>l.date>=from&&l.date<=to);if(!I.length)return null;return {open:r2(I[0].b-I[0].amt),close:r2(I[I.length-1].b)}},
  /* The file's lines that belong on this statement: inside its dates, and not on another statement of the account */
  only(R,L){const s=R.st,ks=new Map();L=L.map(r=>{const k=`${r.date}|${r.amt}|${stKey(r.desc)}`,n=(ks.get(k)||0)+1;ks.set(k,n);return {...r,k:k+'|'+n}});
    s.out=0;s.dup=0;return L.filter(r=>{if(r.date<s.from||r.date>s.to){s.out++;return false}if((r.fit&&s.fits.has(r.fit))||(!r.fit&&s.keys.has(r.k))){s.dup++;return false}return true})},
  async dates(R){const X=await this.ctx(),s=R.st,prev=this.stmts(s.acct.id,X);s.fits=new Set(prev.flatMap(p=>(p.lines||[]).map(l=>l.fit).filter(Boolean)));s.keys=new Set(prev.flatMap(p=>(p.lines||[]).map(l=>l.k)));
    const L=stLines(R),ds=L.map(l=>l.date).sort(),f0=R.b0||{};let from=f0.from||ds[0]||'',to=f0.to||ds[ds.length-1]||'';
    const last=prev.filter(x=>x.to&&ds[0]&&x.to<ds[0]).pop();if(last&&stNear(ds[0],last.to,35))from=this.day(last.to,1);
    return this.dlg({acct:s.acct,from,to,L,R,prev,X},v=>{Object.assign(s,v)})},
  /* Dates and balances, with the check worked out as they are typed. c: {acct, from, to, open, close, L (lines), R (an import), id} */
  dlg(c,save){return new Promise(res=>{const card=c.acct.type==='card',o=document.createElement('div');o.className='overlay';const W=card?['Owed at the start','Owed at the end']:['Opening balance','Closing balance'];
    o.innerHTML=`<form class="dialog" role="dialog" aria-modal="true" style="max-width:480px;text-align:left" autocomplete="off"><b>${esc(c.acct.name)}: statement dates and balances</b>
     <div class="muted">Copy these from the statement itself. ${card?'Type what you owed. If the card company owed you, type it with a minus.':'If the account was overdrawn, type it with a minus.'}</div>
     <div class="grid2"><label class="f">First day<input type="date" name="f" value="${esc(c.from||'')}" required></label><label class="f">Last day<input type="date" name="t" value="${esc(c.to||'')}" required></label></div>
     <div class="grid2"><label class="f">${W[0]} ($)<input type="text" inputmode="decimal" name="o" value="${esc(this.shown(c.open,card))}" placeholder="0.00"></label><label class="f">${W[1]} ($)<input type="text" inputmode="decimal" name="c" value="${esc(this.shown(c.close,card))}" placeholder="0.00"></label></div>
     <div class="muted" id="bmhint"></div><div id="bmchk" class="bmchk" role="status"></div>
     <div class="row"><button type="button" class="btn grow" data-x>Cancel</button><button class="btn grow primary">${c.R?'Next':'Save'}</button></div></form>`;
    document.body.appendChild(o);const F=o.querySelector('form'),E=F.elements,touched={o:has(c.open),c:has(c.close)};
    const fill=()=>{const f=E.f.value,t=E.t.value,H=[];if(!c.R||!f||!t)return H;const run=this.run(c.R,f,t),p=(c.prev||[]).filter(s=>s.to&&s.to<f).pop(),b=c.R.b0||{};
      const set=(k,v)=>{if(!touched[k])E[k].value=v===''?'':this.shown(v,card)};
      const near=p&&this.day(p.to,1)===f&&has(p.close);set('o',run?run.open:near?p.close:'');set('c',run?run.close:!isNaN(b.close)&&b.at===t?b.close:'');
      if(run)H.push('Both balances were read from the file\'s running balance. Check them against your statement.');
      else{if(near&&!touched.o)H.push(`The first balance is how the last statement ended.`);if(!isNaN(b.close))H.push(b.at===t?'The last balance was read from the file. Check it against your statement.':`The file says ${this.$(this.c(card?-b.close:b.close))}${b.at?' on '+fmtDate(b.at):''}, which may not be the day your statement ended.`);if(!H.length)H.push('This file has no balances in it, so type them from the statement.')}
      const out=c.L.filter(l=>l.date<f||l.date>t).length;if(out)H.push(`<b>${out} line${out===1?' is':'s are'} outside these dates and will be left out.</b> Import the same file again for the other statement.`);return H};
    const chk=()=>{const f=E.f.value,t=E.t.value,a=this.typed(E.o.value),b=this.typed(E.c.value),box=o.querySelector('#bmchk');const n=(c.L||[]).filter(l=>l.date>=f&&l.date<=t),tot=n.reduce((x,l)=>x+this.c(l.amt),0);
      if(a===''||b===''||isNaN(a)||isNaN(b)){box.className='bmchk';box.textContent=`${n.length} line${n.length===1?'':'s'} in these dates. Type both balances to check them.`;return}
      const d=(card?-1:1)*(this.c(b)-this.c(a))-tot;box.className='bmchk '+(d?'bad':'ok');box.textContent=d?`Off by ${this.$(Math.abs(d))}. You can go on and look for it on the next screen.`:'Adds up to the cent.'};
    const all=()=>{const H=fill();o.querySelector('#bmhint').innerHTML=H.join('<br>');chk()};all();
    F.addEventListener('input',e=>{if(e.target.name==='o'||e.target.name==='c'){touched[e.target.name]=e.target.value.trim()!=='';chk()}else all()});
    o.querySelector('[data-x]').onclick=()=>{o.remove();res(false)};
    F.onsubmit=async ev=>{ev.preventDefault();const f=E.f.value,t=E.t.value,a=this.typed(E.o.value),b=this.typed(E.c.value);if(t<f){toast('The last day is before the first day.');return}
      if((a!==''&&isNaN(a))||(b!==''&&isNaN(b))){toast('A balance is not a number.');return}const sg=v=>v===''?'':r2(card?-v||0:v);
      await save({from:f,to:t,open:sg(a),close:sg(b)});o.remove();res(true)}})},
  /* Called by stSave: every line is kept, skipped ones too. made = line fingerprint -> the record just added for it */
  async save(R,b,made){const s=R.st,id='bs-'+uid();if(R.newA)await this.put(s.acct);const old=new Map((await DB.all('expenses')).filter(e=>e.imp&&e.imp.h).map(e=>[e.imp.h,e.id])),X=await this.ctx();
    await this.put({id,kind:'stmt',acct:s.acct.id,from:s.from,to:s.to,open:s.open,close:s.close,imp:b,file:R.file,unread:(R.unread||[]).slice(0,30),unreadN:(R.unread||[]).length,createdAt:Date.now(),by:WHO(),
      lines:R.rows.map((r,i)=>{const k=made.get(r.h)||old.get(r.h),free=k&&!X.used.has('exp:'+k);return {id:'l'+i+'-'+uid().slice(-5),d:r.date,a:r2(r.amt),n:r.desc,...(r.memo?{m:r.memo}:{}),k:r.k,...(r.fit?{fit:r.fit}:{}),...(this.payout(r)?{pay:1}:{}),...(free?{ans:{ref:['exp:'+k]}}:{})}})});
    return id},
  /* Undo of an import takes its statement out too */
  async undone(b){for(const s of (await DB.all('bank')).filter(x=>x.kind==='stmt'&&x.imp===b)){await this.dropFees(s.lines||[]);await delO('bank',s.id);if(S.stm===s.id)S.stm=''}},
  async dropFees(L){for(const l of L){const f=l.ans&&l.ans.fee;if(f&&f.exp&&await DB.get('expenses',f.exp))await delO('expenses',f.exp)}},
  /* Save answers: [[line id, ans or null]] */
  async answer(id,L){const s=await DB.get('bank',id);if(!s)return;if(await LK.sync()){const ms=[...new Set((s.lines||[]).filter(l=>L.some(x=>x[0]===l.id)&&LK.locked(l.d)).map(l=>l.d.slice(0,7)))];if(ms.length){await LK.tell(ms);return}}const M=new Map(L),gone=[];
    s.lines=s.lines.map(l=>{if(!M.has(l.id))return l;const a=M.get(l.id),f=l.ans&&l.ans.fee;if(f&&f.exp&&!(a&&a.fee&&a.fee.exp===f.exp))gone.push(l);const x={...l};if(a)x.ans={...a,by:WHO(),at:Date.now()};else delete x.ans;return x});
    await this.dropFees(gone);await this.put(s)},
  /* ----- Screens ----- */
  pills(s,X){const q=this.sum(s,X);return (q.full?q.ok?'<span class="pill ok">Adds up</span>':`<span class="pill bad">Off by ${this.$(Math.abs(q.diff))}</span>`:'<span class="pill warn">No balances</span>')+' '+(q.need.length?`<span class="pill warn">${q.need.length} to answer</span>`:'<span class="pill ok">All matched</span>')},
  async card(){if(!this.on())return '';const X=await this.ctx(),n=X.St.reduce((t,s)=>{const q=this.sum(s,X);return t+(q.ok&&!q.need.length?0:1)},0),w=X.A.reduce((t,a)=>t+this.warn(a.id,X).length,0);
    return `<div class="card" id="bmcard"><div class="row" style="align-items:center"><b class="grow">Match my bank statement</b>${X.St.length?n||w?`<span class="pill warn">${n?`${n} to finish`:`${w} warning${w===1?'':'s'}`}</span>`:'<span class="pill ok">All matched</span>':''}</div><div class="muted">${X.St.length?`${X.St.length} statement${X.St.length===1?'':'s'} in ${X.A.length} account${X.A.length===1?'':'s'}.`:'Checks that each statement adds up to the cent and that every line matches your books or has a reason.'}</div><button class="btn block" data-bm="list">Open statements &rsaquo;</button></div>`},
  async vList(){const X=await this.ctx(),loose=this.loose(X),ed=can('expenses');
    return oTop('Bank statements')+`<main class="bmpage">
    ${ed?'<button class="btn primary block" data-a="o-stimp">&#11014; Add a statement</button>':''}
    ${X.A.map(a=>{const L=this.stmts(a.id,X).reverse(),W=this.warn(a.id,X);return `<div class="card"><div class="row" style="align-items:center"><b class="grow">${esc(a.name)}${a.last4?` <span class="muted">· ${esc(a.last4)}</span>`:''}</b><span class="muted">${a.type==='card'?'Card':'Bank'}</span>${ed?`<button class="btn small" data-bm="acct" data-id="${esc(a.id)}">Edit</button>`:''}</div>
      ${W.map(w=>`<div class="anwarn" style="margin:0">${esc(w.t)}</div>`).join('')}
      <div class="list">${L.map(s=>`<button class="li bmst" data-bm="open" data-id="${esc(s.id)}"><span class="grow"><b>${esc(fmtDate(s.from))} to ${esc(fmtDate(s.to))}</b><br><span class="muted">${(s.lines||[]).length} line${(s.lines||[]).length===1?'':'s'}${has(s.close)?` · ${a.type==='card'?'owed':'ended at'} ${this.$(this.c(a.type==='card'?-s.close:s.close))}`:''}</span></span><span class="bmp">${this.pills(s,X)}</span></button>`).join('')||'<div class="empty">No statements yet.</div>'}</div></div>`}).join('')||'<div class="card"><b>No statements yet</b><div class="muted">Download last month\'s file from your bank or card (Quicken .QFX or CSV), then tap Add a statement. The first one sets up the account.</div></div>'}
    ${X.St.length?`<div class="card"><b>In your books, but on no statement</b><div class="muted">Payments and expenses in the days your statements cover. One of these may never have arrived, been entered twice, or been paid in cash. Nothing here changes your totals.</div>
      <div class="list">${loose.slice(0,40).map(r=>`<div class="li" style="cursor:default"><span class="grow"><b>${esc(r.t)}</b><span class="muted"> · ${esc(fmtDate(r.d))}</span><br><span class="muted">${esc(r.s)}</span></span><b>${this.$(r.a)}</b></div>`).join('')||'<div class="empty">None.</div>'}${loose.length>40?`<div class="muted">+ ${loose.length-40} more</div>`:''}</div></div>`:''}
    </main>`},
  async vStmt(){const X=await this.ctx(),s=X.St.find(x=>x.id===S.stm);if(!s)return this.vList();const a=X.acct(s.acct)||{name:'(removed account)',type:'bank'},card=a.type==='card',q=this.sum(s,X),G=this.sugg(s,X),ed=can('expenses'),W=this.warn(s.acct,X).filter(w=>w.id===s.id);
    let f=S.stmF||'need';const L=(s.lines||[]).map((l,i)=>[l,q.st[i]]),vis=L.filter(([,t])=>f==='all'||(f==='need')===!t.ok),ns=[...G.values()].filter(g=>g.ref||g.why).length,m=v=>this.$(this.c(card?-v||0:v));
    return oTop(a.name)+`<main class="bmpage"><div class="card" id="bmhead"><div class="row" style="align-items:center"><b class="grow">${esc(fmtDate(s.from))} to ${esc(fmtDate(s.to))}</b>${ed?'<button class="btn small" data-bm="edit">Dates and balances</button>':''}</div>
      <table class="pltab"><tbody><tr><td>${card?'Owed at the start':'Opening balance'}</td><td>${has(s.open)?m(s.open):'not typed yet'}</td></tr><tr><td>${card?'Purchases less payments':'Every line added up'} (${q.n})</td><td>${this.$(card?-q.tot||0:q.tot)}</td></tr><tr class="tot"><td>Should end at</td><td>${has(s.open)?this.$((card?-1:1)*(this.c(s.open)+q.tot)||0):''}</td></tr><tr><td>${card?'Owed at the end':'Closing balance'}</td><td>${has(s.close)?m(s.close):'not typed yet'}</td></tr></tbody></table>
      <div class="bmchk ${q.full?q.ok?'ok':'bad':''}" role="status">${q.full?q.ok?'&#10003; Adds up to the cent.':`Off by ${this.$(Math.abs(q.diff))}. Check both balances and the dates, and that the file has every line.`:'Type both balances to check this statement.'}</div>
      ${s.unreadN?`<div class="anwarn" style="margin:0"><b>${s.unreadN} row${s.unreadN===1?'':'s'} in the file could not be read</b> (no date or no amount). Often just a heading or a total: ${esc((s.unread||[]).slice(0,3).join(' | '))}</div>`:''}
      ${W.map(w=>`<div class="anwarn" style="margin:0">${esc(w.t)}</div>`).join('')}</div>
     <div class="seg" role="group" aria-label="Show">${[['need',`Needs an answer (${q.need.length})`],['done',`Answered (${q.n-q.need.length})`],['all','All']].map(([k,t])=>`<button class="${f===k?'on':''}" data-bm="show" data-v="${k}">${t}</button>`).join('')}</div>
     ${ed&&ns>1&&f!=='done'?`<button class="btn block" data-bm="sugall">&#10003; Accept the ${ns} suggestions below</button>`:''}
     <div class="list">${vis.map(([l,t])=>{const g=t.ok?null:G.get(l.id);return `<div class="li bmln" data-l="${esc(l.id)}"><button class="bmopen" ${ed?'':'disabled'} data-bm="line" data-id="${esc(l.id)}"><span class="grow"><b>${esc(l.n)}</b><span class="muted"> · ${esc(fmtDate(l.d))}</span>${l.m?`<br><span class="muted">${esc(l.m)}</span>`:''}<br><span class="bmt ${t.ok?'ok':t.bad?'bad':''}">${t.ok?`&#10003; ${esc(t.text)}${t.fee?` · fee ${this.$(t.fee)}`:''}`:t.bad?esc(t.bad):g&&g.n?`${g.n} records could be this one. Tap to pick.`:g&&g.pay?'Payout: tap to pick the payments in it.':g?`Looks like: ${esc(g.t)}`:'Tap to say what this is.'}</span></span><b class="${l.a>0?'good':''}">${l.a>0?'+':'-'}${this.$(Math.abs(this.c(l.a)))}</b></button>${ed&&g&&(g.ref||g.why)?`<button class="btn small" data-bm="sug" data-id="${esc(l.id)}" aria-label="Accept: ${esc(g.t)}">&#10003; Yes</button>`:''}</div>`}).join('')||`<div class="empty">${f==='need'?'Every line is answered.':'No lines here.'}</div>`}</div>
     ${ed?'<button class="btn danger" data-bm="del">Delete this statement</button>':''}</main>`},
  /* One line: match it, give a reason, or add it to the books */
  async line(s,id){const X=await this.ctx(),l=(s.lines||[]).find(x=>x.id===id);if(!l)return;if(await LK.sync()&&LK.locked(l.d))return LK.tell([l.d.slice(0,7)]);const A=l.ans||{},a=this.c(l.a),inn=a>0,g=this.sugg(s,X).get(id)||{},mine=new Set(A.ref||[]),sel=new Set((A.ref||g.ref||[]).filter(k=>X.recs.has(k)));let why=A.why||g.why||'',q='',made='';
    const o=document.createElement('div');o.className='overlay';o.style.alignItems='center';const free=[...X.recs.values()].filter(r=>mine.has(r.k)||!X.used.has(r.k));
    const list=()=>{const ql=q.trim(),L=free.filter(r=>sel.has(r.k)||(ql?hasWords(`${r.t} ${r.s} ${(Math.abs(r.a)/100).toFixed(2)} ${fmtDate(r.d)}`,ql):(inn?r.a>0||l.pay:r.a<0)&&r.d>=this.day(l.d,-60)&&r.d<=this.day(l.d,15)));
      const pm=r=>l.pay&&/square|paypal|card/i.test(r.how)?0:1,dist=r=>Math.abs(parseYmd(r.d)-parseYmd(l.d));return L.sort((x,y)=>(sel.has(y.k)-sel.has(x.k))||((y.a===a)-(x.a===a))||pm(x)-pm(y)||dist(x)-dist(y)).slice(0,60)};
    const canAdd=!(inn&&l.pay);
    o.innerHTML=`<div class="dialog stdlg bmdlg" role="dialog" aria-modal="true" style="max-width:640px;text-align:left"><div><b style="overflow-wrap:anywhere">${esc(l.n)}</b><div class="muted">${esc(fmtDate(l.d))} · ${inn?'Money in':'Money out'}${l.m?' · '+esc(l.m):''}</div><div class="bmamt ${inn?'good':''}">${inn?'+':'-'}${this.$(Math.abs(a))}</div></div>
     <div class="bmbody"><b>${l.pay?'Which job payments are in this payout?':'Match it to your books'}</b>
      <input type="search" name="q" placeholder="Search by name, address or amount" aria-label="Search your books"><div class="list" id="bmrec"></div>
      ${inn?`<div class="grid2"><label class="f">Fee taken out ($)<input type="text" inputmode="decimal" name="fee" value="${A.fee?esc((+A.fee.amt).toFixed(2)):''}" placeholder="0.00"></label><label class="f" id="bmfw" hidden>What about the fee?<select name="fw"><option value="">Choose…</option><option value="add" ${A.fee&&A.fee.exp?'selected':''}>Add it to my expenses (Fees)</option><option value="no" ${A.fee&&!A.fee.exp?'selected':''}>Don't add it</option></select></label></div><div class="muted" id="bmfh" hidden>Use the fee on the ${l.pay?'payout':'deposit'} report, not the difference. Adding it lowers your profit, because it is a real cost. Already in your expenses? Leave this blank and tick that expense in the list instead.</div>`:''}
      <b style="margin-top:8px">Or give a reason</b><div class="muted">For lines that don't belong in your books. They never count as income or an expense.${inn?'':' To count an owner draw under Owner distributions, add it to your books below.'}</div>
      <div class="qchips">${this.WHY.filter(w=>BS.on()&&w[0]!==A.why?['xfer','cardpay','amazon'].includes(w[0])&&!(inn&&w[0]==='amazon'):true).filter(w=>inn?!['tax','payroll','amazon'].includes(w[0]):true).map(([k,t])=>`<button type="button" class="qchip" data-w="${k}">${t}</button>`).join('')}</div>
      <label class="f" id="bmnote" hidden>Note<input type="text" name="note" maxlength="120" value="${esc(A.note||'')}"></label>
      ${canAdd?`<b style="margin-top:8px">Or add it to your books</b><label class="f">What is it?<select name="cat"><option value="">Choose…</option>${BS.on()?`<optgroup label="Balance sheet">${Object.entries(BS.T).filter(([,x])=>x.dir===(inn?1:-1)).map(([k,x])=>`<option value="b:${k}">${esc(x.t)}</option>`).join('')}</optgroup>`:''}${inn?`<optgroup label="Income not from a job">${Object.entries(INCLN).map(([k,t])=>`<option value="i:${k}">${esc(t)}</option>`).join('')}</optgroup>`:''}<optgroup label="${inn?'Refund that lowers an expense':'Business expense'}">${EXPCAT.filter(c=>c[0]!=='mile'&&catOK(c[0])).map(c=>`<option value="x:${c[0]}">${esc(c[1])}</option>`).join('')}</optgroup></select></label>`:''}</div>
     <div id="bmsum" class="bmchk" role="status"></div><div class="row"><button type="button" class="btn grow" data-x="no">Cancel</button>${l.ans?'<button type="button" class="btn grow" data-x="clear">Clear answer</button>':''}<button type="button" class="btn grow primary" data-x="ok">Save</button></div></div>`;
    document.body.appendChild(o);const el=n=>o.querySelector(`[name="${n}"]`),fee=()=>{const e=el('fee');if(!e)return 0;const v=this.typed(e.value);return v===''?0:isNaN(v)||v<0?NaN:this.c(v)},cat=()=>(el('cat')||{}).value||'';
    const calc=()=>{const f=fee(),n=[...sel].reduce((t,k)=>t+X.recs.get(k).a,0),box=o.querySelector('#bmsum'),d=a-(n-(f||0)),hit=sel.size>0&&!isNaN(f)&&d===0;
      const fw=o.querySelector('#bmfw');if(fw){fw.hidden=!f;o.querySelector('#bmfh').hidden=!(f||l.pay)}
      box.hidden=!sel.size;box.className='bmchk '+(sel.size?hit?'ok':'bad':'');box.textContent=!sel.size?'Nothing ticked yet.':isNaN(f)?'The fee is not a number.':`Ticked ${this.$(n)}${f?` less the fee ${this.$(f)} = ${this.$(n-f)}`:''}. `+(hit?'Matches to the cent.':`This line is ${this.$(a)}, so ${this.$(Math.abs(d))} is not explained.`);
      for(const b of o.querySelectorAll('[data-w]'))b.classList.toggle('on',b.dataset.w===why),b.setAttribute('aria-pressed',b.dataset.w===why);o.querySelector('#bmnote').hidden=!why;
      const ready=cat()?true:why?(why!=='other'||!!el('note').value.trim()):hit&&(!f||!!el('fw').value);o.querySelector('[data-x="ok"]').disabled=!ready};
    const draw=()=>{const L=list();o.querySelector('#bmrec').innerHTML=L.map(r=>`<label class="li bmrec${r.a===a?' eq':''}"><input type="checkbox" data-k="${esc(r.k)}" ${sel.has(r.k)?'checked':''}><span class="grow"><b>${esc(r.t)}</b><span class="muted"> · ${esc(fmtDate(r.d))}</span><br><span class="muted">${esc(r.s)}</span></span><b>${this.$(r.a)}</b></label>`).join('')||`<div class="empty">${q?'Nothing found.':'Nothing in your books near this date that isn\'t matched already.'}</div>`;calc()};draw();
    o.addEventListener('input',e=>{const n=e.target.name;if(n==='q'){q=e.target.value;draw()}else if(n==='fee'||n==='note')calc()});
    o.addEventListener('change',e=>{const t=e.target;if(t.dataset.k){t.checked?sel.add(t.dataset.k):sel.delete(t.dataset.k);why='';if(el('cat'))el('cat').value='';calc()}else if(t.name==='cat'){if(t.value){why='';sel.clear();draw()}calc()}else if(t.name==='fw')calc()});
    o.addEventListener('click',async e=>{const w=e.target.closest('[data-w]');if(w){why=why===w.dataset.w?'':w.dataset.w;sel.clear();if(el('cat'))el('cat').value='';draw();if(why==='other')el('note').focus();return}
      const b=e.target.closest('[data-x]');if(!b||b.disabled)return;if(b.dataset.x==='no'){o.remove();return}
      if(b.dataset.x==='clear'){o.remove();await this.answer(s.id,[[id,null]]);await rerender();return}
      b.disabled=true;let ans;const acct=X.acct(s.acct)||{},v=cat(),now=Date.now();
      if(v[0]==='b'&&v[1]===':'){o.remove();const k=await BS.dlg(v.slice(2),null,{date:l.d,amt:Math.abs(a)});if(k)await this.answer(s.id,[[id,{ref:[k]}]]);await rerender();return}
      if(v){const c0={date:l.d,acct:acct.name||'',by:WHO(),createdAt:now,vendor:l.n.replace(/\s+/g,' ').slice(0,80),note:l.m||''};made=(v[0]==='i'?'inc-':'exp-')+uid();
        await putO('expenses',v[0]==='i'?{id:made,kind:'inc',line:v.slice(2),amt:r2(l.a),...c0}:{id:made,cat:v.slice(2),amt:r2(-l.a),miles:'',insp:'',rep:'',repUntil:'',rcpt:[],payM:acct.type==='card'?'Card':'',...c0});ans={ref:['exp:'+made]}}
      else if(why){const n=el('note').value.trim();ans={why,...(n?{note:n}:{})}}
      else{const f=fee();ans={ref:[...sel]};if(f){const amt=f/100,old=A.fee&&A.fee.exp;let ex='';
          if(el('fw').value==='add'){ex=old&&+A.fee.amt===amt&&await DB.get('expenses',old)?old:'exp-'+uid();if(ex!==old)await putO('expenses',{id:ex,date:l.d,cat:'fees',amt,miles:'',vendor:/paypal/i.test(l.n)?'PayPal':/stripe/i.test(l.n)?'Stripe':/square|\bsq\b/i.test(l.n)?'Square':'Fee',note:'Fee taken out of the '+fmtDate(l.d)+' payout',insp:'',rep:'',repUntil:'',rcpt:[],acct:acct.name||'',payM:'',by:WHO(),createdAt:now,bmFee:l.id})}
          ans.fee={amt,...(ex?{exp:ex}:{})}}}
      o.remove();await this.answer(s.id,[[id,ans]]);await rerender()})},
  acctDlg(a){return new Promise(res=>{const o=document.createElement('div');o.className='overlay';o.innerHTML=`<form class="dialog" role="dialog" aria-modal="true" style="max-width:420px;text-align:left" autocomplete="off"><b>Account</b><label class="f">Name<input type="text" name="n" value="${esc(a.name)}" maxlength="60" required></label><label class="f">Last 4 digits (optional)<input type="text" inputmode="numeric" name="l" maxlength="4" value="${esc(a.last4||'')}"></label>
     <div class="row"><button type="button" class="btn danger" data-x="del">Delete</button><button type="button" class="btn grow" data-x="no">Cancel</button><button class="btn grow primary">Save</button></div></form>`;document.body.appendChild(o);const F=o.querySelector('form');
    o.addEventListener('click',async e=>{const b=e.target.closest('[data-x]');if(!b)return;
      if(b.dataset.x==='del'){if((await DB.all('bank')).some(s=>s.kind==='stmt'&&s.acct===a.id)){toast('Delete its statements first.');return}if(await ask(`Delete ${a.name}?`)){await delO('bank',a.id);o.remove();res(true)}return}o.remove();res(false)});
    F.onsubmit=async e=>{e.preventDefault();const x=await DB.get('bank',a.id);if(!x)return;x.name=F.elements.n.value.trim()||x.name;x.last4=F.elements.l.value.replace(/\D/g,'');await this.put(x);o.remove();res(true)}})},
  async tap(b){const a=b.dataset.bm,id=b.dataset.id;if(a==='list')return go('bmatch');if(a==='open'){S.stm=id;S.stmF='need';return go('stmt')}
    if(a==='show'){S.stmF=b.dataset.v;return rerender()}if(!can('expenses'))return;
    if(a==='acct'){const x=await DB.get('bank',id);if(x&&await this.acctDlg(x))await rerender();return}
    const s=await DB.get('bank',S.stm);if(!s)return rerender();
    if(a==='line')return this.line(s,id);
    if(a==='edit'){const X=await this.ctx(),ac=X.acct(s.acct)||{name:'Account',type:'bank'};if(await this.dlg({acct:ac,from:s.from,to:s.to,open:s.open,close:s.close,L:s.lines.map(l=>({date:l.d,amt:l.a}))},async v=>{const x=await DB.get('bank',s.id),out=x.lines.filter(l=>l.d<v.from||l.d>v.to).length;if(out){toast(`${out} line${out===1?' is':'s are'} outside those dates. The dates were not changed.`);delete v.from;delete v.to}await this.put(Object.assign(x,v))}))await rerender();return}
    if(a==='sug'||a==='sugall'){const X=await this.ctx(),G=this.sugg(s,X),L=[...G].filter(([k,g])=>(a==='sugall'||k===id)&&(g.ref||g.why)).map(([k,g])=>[k,g.ref?{ref:g.ref}:{why:g.why}]);if(L.length)await this.answer(s.id,L);return rerender()}
    if(a==='del'){const recs=(await DB.all('expenses')).filter(e=>e.imp&&e.imp.b===s.imp),n=recs.length,c=await pick('Delete this statement?',`The matches on it go too${(s.lines||[]).some(l=>l.ans&&l.ans.fee&&l.ans.fee.exp)?', and the fees added from it':''}. You can undo this.`,[['st',n?'Only the statement':'Delete it','danger'],...(n?[['all',`The statement and the ${n} item${n===1?'':'s'} added from it`,'danger']]:[]),['','Cancel','']]);if(!c)return;
      if(!await LK.may([['bank',s,null],...(c==='all'?recs.map(e=>['expenses',e,null]):[])]))return;
      if(c==='all'){for(const e of recs)await delO('expenses',e.id);const B=bkOf();bkSave({...B,imports:(B.imports||[]).filter(i=>i.id!==s.imp)});await saveOff()}
      await this.dropFees(s.lines||[]);await delO('bank',s.id);S.stm='';back()}}
};
$app.addEventListener('click',e=>{const b=e.target.closest('[data-bm]');if(!b||b.disabled||!BM.on()||!can('analytics'))return;BM.tap(b).catch(x=>{console.error(x);toast('That did not work: '+x.message)})});
