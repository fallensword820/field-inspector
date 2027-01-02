/* ---------- Refunds: signed release first, and more than was paid (Jacob 2027-01-02) ----------
   Sometimes the client signs a release before the refund, and sometimes they get more back than they paid (a double refund of a 400 inspection = 800 in all).
   More than was paid: the refund entry in pay.more keeps amt = the part that gives their money back (income goes down, sales tax with it) and
     extra = the part above it. extra is never negative income: expRows lists it as an expense ('refx') on the same day, so profit is right and income can't go below zero.
     refAll(x) is the whole amount that left the business: receipts, the bank statement match and the month lock use it.
   Release: j.rels [{id, bid, amt, m, n, aid, at, by}] = a refund that waits. It is no money yet: nothing in the books changes until it is recorded as paid,
     and that entry carries rel: the id. aid = an agreement from More > Agreements (none is built in; Jacob adds his own), which can be switched until it is signed.
     Signed: r.sign {name, at, how: 'onsite' | 'remote' | 'paper'} and r.doc {text, sig, proof, pdf}, or r.photo (a 'receipts' record) for a paper copy.
     By email it uses the same signing script as the agreements (token in r.esign); d.title there gives the page, PDF and email the release's own name. */
const refAll=x=>r2((+x.amt||0)+(+x.extra||0));
const RLS={
  V:3,/* the signing script that knows titles */
  ico:'&#128221;',
  name(r){const a=r.aid&&agById(r.aid);return a?a.name||'(no name)':r.doc&&r.doc.name||''},
  all:j=>Array.isArray(j&&j.rels)?j.rels:[],
  entry(j,r){for(const p of [j.pay,...billsOf(j).map(b=>b.pay),...(j.voidBills||[]).map(b=>b.pay)]){const x=payMore(p).find(x=>x.rel===r.id);if(x)return x}return null},
  open(j){return this.all(j).filter(r=>!this.entry(j,r))},
  waits(j){return this.all(j).filter(r=>!r.sign&&r.esign)},
  old:r=>!!(r.esign&&!r.sign&&r.esign.aid!==r.aid),
  /* what is left of their money, and everything already given back */
  sums(j,bid){const paid=billPaid(j,bid),back=billRefund(j,bid);return {paid,back,left:Math.max(0,r2(paid-back)),all:r2(payMore(billPay(j,bid)).filter(x=>x.kind==='refund').reduce((s,x)=>s+refAll(x),0))}},
  split(amt,left){const a=Math.min(r2(amt),left);return {amt:r2(a),extra:r2(amt-a)}},
  /* the agreement picked for a new one: the last one used, or one that is named like a release */
  guess(){const l=localGet('relag');if(l&&agById(l))return l;const a=AGS().find(x=>x.id!=='std'&&/releas|refund|settle|liabilit/i.test(x.name||''));return a?a.id:''},
  opts(cur){return `<option value=""${cur?'':' selected'}>Pick it later</option>${AGS().map(a=>`<option value="${esc(a.id)}"${a.id===cur?' selected':''}>${esc(a.name||'(no name)')}</option>`).join('')}`},
  words(t,refund,paid){return String(t||'').replace(/\{refund\}/g,()=>refund).replace(/\{paid\}/g,()=>paid)},
  text(j,r){const to=billTo(j,r.bid),ins=insOf(j),a=agById(r.aid);return a?agreeFill(this.words(a.text,money(r.amt),money(billPaid(j,r.bid))),{info:{client:to.name||cNames(j),address:j.address,city:j.city,date:j.date,inspector:ins?ins.name:''}},money(billTotal(j,r.bid))):''},
  /* ----- the refund box. R = a release that is being paid: its amount is fixed, because that is what they signed ----- */
  dlg(j,bid,R){return new Promise(res=>{const s=this.sums(j,bid),over=billOver(j,bid),dbl=r2(s.paid*2-s.all),start=R?R.amt:over||s.left,o=document.createElement('div');o.className='overlay';
    const q=(l,v,d)=>v>0?`<button type="button" data-q="${v}"${d?' data-dbl':''}>${l}<small>${money(v)}</small></button>`:'';
    o.innerHTML=`<form class="dialog" role="dialog" aria-modal="true" aria-label="Record a refund" style="max-width:440px;text-align:left"><b>${R&&R.sign?'Refund paid':'Record a refund'}</b>
     <div class="muted">They paid ${money(s.paid)}${s.all>0?` and got ${money(s.all)} back so far`:''}. A refund counts on the day you give it. The invoice is not owed again.</div>
     ${R?'':`<div class="seg rlq" role="group" aria-label="How much">${q(s.all>0?'The rest':'Full refund',s.left)}${q('Double',dbl,1)}</div>`}
     <div class="grid2"><label class="f">Amount ($)<input type="number" inputmode="decimal" step="0.01" min="0" name="a" value="${start>0?start:''}" required${R&&R.sign?' readonly':''}></label><label class="f" data-day>Date<input type="date" name="d" value="${today()}" required></label></div>
     ${R&&R.sign?'<div class="muted">The amount on the release they signed.</div>':''}
     <div class="anwarn" id="rlx" hidden><span></span>${R&&R.sign?'':'<label class="agok"><input type="checkbox" name="xok"><span>Yes, give back more than they paid</span></label>'}</div>
     <label class="f">How<select name="m">${PAYM2.map(x=>`<option${R&&R.m===x?' selected':''}>${x}</option>`).join('')}</select></label>
     <label class="f">Note (check or transaction number, reason)<input type="text" name="n" value="${esc(R&&R.n||'')}" placeholder="optional"></label>
     ${R?'':`<label class="agok"><input type="checkbox" name="rel"><span><b>They sign a release first</b><span class="muted" style="display:block">The refund waits, and stays out of your books, until it is signed and you record it as paid.</span></span></label>
     <div id="rlpick" hidden><label class="f">Which agreement<select name="aid">${this.opts(this.guess())}</select></label><div class="muted">You can change it until they sign. Add your release under More, Reports, Templates, &amp; Agreements, Agreements.</div></div>`}
     <div class="rlerr" role="alert"></div>
     <div class="row"><button type="button" class="btn grow" data-x>Cancel</button><button class="btn grow primary">Save</button></div></form>`;
    document.body.appendChild(o);const F=o.querySelector('form'),E=F.elements,$q=x=>o.querySelector(x),err=t=>{$q('.rlerr').textContent=t};
    const draw=()=>{const a=r2(E.a.value),x=this.split(a,s.left),rel=!R&&E.rel.checked;$q('#rlx').hidden=!(x.extra>0);
      if(x.extra>0)$q('#rlx span').innerHTML=`<b>${money(x.extra)} more than ${s.all>0&&s.left>0?'is left of what they paid':'they paid'}.</b> ${x.amt>0?`${money(x.amt)} comes off your income and ${money(x.extra)} is`:`All of it is`} counted as an expense (${esc(TF().short)} line ${esc(expLn('refx'))}).`;
      for(const b of o.querySelectorAll('[data-q]'))b.classList.toggle('on',+b.dataset.q===a);
      if(!R){$q('#rlpick').hidden=!rel;$q('[data-day]').hidden=rel;E.d.required=!rel}$q('.btn.primary').textContent='Save'};
    o.addEventListener('click',e=>{const b=e.target.closest('[data-q]');if(b){E.a.value=b.dataset.q;E.xok.checked=!!b.dataset.dbl||b.hasAttribute('data-dbl');err('');draw();return}if(e.target.closest('[data-x]')){o.remove();res(null)}});
    F.addEventListener('input',e=>{if(e.target===E.a&&E.xok)E.xok.checked=false;err('');draw()});F.addEventListener('change',draw);draw();if(!R)setTimeout(()=>E.a.focus(),50);
    F.onsubmit=e=>{e.preventDefault();const a=r2(E.a.value);if(!(a>0))return err('Type the amount.');const x=this.split(a,s.left);
      if(x.extra>0&&E.xok&&!E.xok.checked)return err(`That is more than was paid. Tick the box if you mean to, or type ${s.left>0?money(s.left)+' or less':'a smaller amount'}.`);
      o.remove();if(!R&&E.rel.checked){res({rel:{id:'rl-'+uid(),bid,amt:a,m:E.m.value,n:E.n.value.trim(),aid:E.aid.value,at:Date.now(),by:WHO()}});return}
      res({pay:{id:'pm-'+uid(),kind:'refund',amt:x.amt,...(x.extra>0?{extra:x.extra}:{}),date:E.d.value||today(),method:E.m.value,note:E.n.value.trim(),by:WHO(),at:Date.now(),...(R?{rel:R.id}:{})}})}})},
  payOf(j,bid){return bid==='main'?(j.pay=j.pay||{}):((billsOf(j).find(x=>x.id===bid)||{}).pay)},
  async add(j,bid){if(!(billPaid(j,bid)>0)){toast('Nothing paid on this invoice to refund.');return}const x=await this.dlg(j,bid);if(!x)return;
    if(x.pay){const p=this.payOf(j,bid);if(!p)return;(p.more=payMore(p).slice()).push(x.pay);S.jobDirty=true;await rerender();toast('Refund recorded. Tap Save.');return}
    (j.rels=this.all(j).slice()).push(x.rel);if(x.rel.aid)localSet('relag',x.rel.aid);S.jobDirty=true;const ok=await saveJob();await rerender();toast(ok?'Refund saved. It waits for the signed release.':'Tap Save to keep this refund.')},
  /* ----- under the payments on the booking ----- */
  html(j,bid){const L=this.open(j).filter(r=>r.bid===bid||bid==='main'&&!rcptIds(j).includes(r.bid)),dt=t=>esc(new Date(t).toLocaleString([],{dateStyle:'medium',timeStyle:'short'}));
    return L.map(r=>{const g=r.sign,nm=this.name(r),b=(act,t,c='',x='')=>`<button type="button" class="btn grow${c}" data-rl="${act}" data-id="${esc(r.id)}"${x}>${t}</button>`,to=billTo(j,r.bid),ex=this.split(r.amt,this.sums(j,r.bid).left).extra;
      return `<div class="rlcard" data-rel="${esc(r.id)}"><div class="row" style="gap:8px;align-items:center"><b class="grow">Refund waiting: ${money(r.amt)}</b><span class="pill ${g?'ok':'warn'}">${g?'Release signed':r.esign?'Sent to sign':'Not signed'}</span><button type="button" class="mini" data-rl="del" data-id="${esc(r.id)}" data-x2="this refund" title="Tap twice to remove" aria-label="Remove this waiting refund" style="color:var(--bad)">&times;</button></div>
       ${ex>0?`<div class="muted">${money(ex)} of it is more than they paid.</div>`:''}${r.n?`<div class="muted">${esc(r.n)}</div>`:''}
       ${g?`<div class="muted">${g.how==='paper'?'Signed on paper, photo added':`Signed by ${esc(g.name)}${g.how==='remote'?' from the email':' on this app'}`}, ${dt(g.at)}.</div>${r.doc?esDelivHTML(r.doc,(r.esign||{}).token,(r.esign||{}).to):''}<div class="row" style="flex-wrap:wrap">${b('see','See the release')}${b('pay','Record it as paid',' primary')}</div>`
       :`<div class="agused">${nm?`<span class="agone">&#128196; ${esc(nm)}</span><button type="button" class="qchip add" data-rl="pick" data-id="${esc(r.id)}">Change agreement</button>`:`<button type="button" class="qchip add" data-rl="pick" data-id="${esc(r.id)}">+ Pick the agreement to sign</button>`}</div>
        ${nm?'':'<div class="muted">No agreement is picked yet. You can still add a photo of a signed paper copy.</div>'}
        ${r.esign?`<div class="muted">Emailed to ${esc(r.esign.to)}, ${dt(r.esign.sentAt)}.</div>${SIGP.openLine(r.esign)}${this.old(r)?'<div class="banner agold">Their link still has the other agreement. Email it again so they don\'t sign the wrong one.</div>':''}`:''}
        <div class="row" style="flex-wrap:wrap">${nm?b('sign','Sign on this device',r.esign?'':' primary'):''}${nm&&ESIGN.on()?b('mail',this.old(r)?'Email the new one':r.esign?'Email it again':'Email it to sign',this.old(r)?' primary':''):''}${r.esign?b('check','Check now'):''}<label class="btn grow" style="cursor:pointer;text-align:center">&#128247; Photo of a paper copy<input type="file" accept="image/*" hidden data-rlph="${esc(r.id)}"></label></div>
        ${nm&&!ESIGN.on()?'<div class="muted">To email it, set up Email signing under More, Google and automations.</div>':nm&&!/^\S+@\S+\.\S+$/.test((to.email||'').trim())?`<div class="muted">To email it, add ${bid==='main'?'the client':'their'}${bid==='main'?"'s":''} email first.</div>`:''}
        <button type="button" class="linkbtn" data-rl="skip" data-id="${esc(r.id)}">Refund without a signed release</button>`}</div>`}).join('')},
  /* ----- the signing screen ----- */
  cur(){return S.job&&this.all(S.job).find(r=>r.id===S.relId)},
  view(){const j=S.job,r=this.cur();if(!r||r.sign||!agById(r.aid))return topbar('Release','')+`<main><div class="card"><b>${r&&r.sign?'This release is already signed.':'This refund is not waiting for a signature any more.'}</b><button class="btn" data-a="back">Back</button></div></main>`;
    const to=billTo(j,r.bid);return topbar(this.name(r),j.address||'')+`<main>
     <div class="card agtext" id="agtext">${this.text(j,r).split('\n').map(l=>l.trim()?`<p style="margin:0 0 8px">${esc(l)}</p>`:'').join('')}</div>
     <div class="card">${FLN.html(to.name||'','data-rlname',{id:'ag_name',add:1})}
      <div class="muted">Sign with a finger in the box below</div><canvas id="agsig" class="sigpad" aria-label="Signature pad"></canvas>
      <label class="agok"><input type="checkbox" id="ag_ok"><span>I have read this agreement and agree to sign it electronically.</span></label>
      <div class="muted">${SIGP.note({info:{inspector:(insOf(j)||{}).name||''}})}</div>
      <div class="row"><button class="btn grow" data-a="agclear">Clear</button><button class="btn primary grow" data-rl="done">Sign</button></div></div></main>`},
  /* change one release on the stored booking and on the open one */
  async put(j,id,fn){const d=await DB.get('jobs',j.id),r=d&&this.all(d).find(x=>x.id===id);if(!r)return null;fn(r);d.updatedAt=Date.now();await putO('jobs',d);this.copy(d);return r},
  /* into the same object, because which cards are open goes with it (CKOPEN) */
  copy(d){const j=S.job;if(!j||j.id!==d.id||j===d)return;const c=JSON.parse(JSON.stringify(d));if(S.jobDirty)j.rels=c.rels||[];else{for(const k of Object.keys(j))delete j[k];Object.assign(j,c)}},
  close(r){if(r.esign)ESQC.add([r.esign.token],'onsite')},
  async sign(b){const j=S.job,r=this.cur(),cv=document.getElementById('agsig'),name=document.getElementById('ag_name').value.trim();if(!r||!cv)return;
    if(!name||FLN.people(name).rows.some(r=>!r[1])){toast('Type their first and last name');return}if(!cv._ink){toast('Have them sign in the box first');return}
    if(!document.getElementById('ag_ok').checked){toast('Have them tick the box to agree first');return}if(b.disabled)return;b.disabled=true;b.textContent='Saving\u2026';
    try{const at=Date.now(),out=document.createElement('canvas');out.width=cv.width;out.height=cv.height;const x=out.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,out.width,out.height);x.drawImage(cv,0,0);
      const blob=await new Promise(k=>out.toBlob(k,'image/png')),text=this.text(j,r),nm=this.name(r),proof=await SIGP.make({text,name,blob,at,insp:{info:{inspector:(insOf(j)||{}).name||''}}}),sig=await blobToDataURL(blob);
      const ok=await this.put(j,r.id,r=>{if(r.sign)return;r.sign={name,at,how:'onsite'};r.doc={name:nm,text,sig,proof};this.close(r)});
      if(!ok){toast('The signature was not saved: this refund was removed on another device.');back();return}back();toast('Release signed. Now record the refund as paid once you give the money.')}
    catch(e){b.disabled=false;b.textContent='Sign';toast('Not saved: '+errPlain(e))}},
  async see(j,r){if(r.photo){const p=await DB.get('receipts',r.photo);if(p&&p.d)rcptView(p.d);else toast('That photo is not on this device yet. It comes with the next sync.');return}
    const d=r.doc,e=r.esign||{};if(!d)return;await printDoc({html:signedPdfHTML({title:d.name||'Release',text:d.text,sig:d.sig,name:r.sign.name,at:r.sign.at,proof:d.proof,remote:r.sign.how==='remote',to:e.to,sentAt:e.sentAt,token:e.token,address:addrOf(j),date:longDay(j.date)}),addr:addrOf(j),company:REP.company||'',title:`${ymd(new Date(r.sign.at))} ${(j.address||'refund').replace(/[^\w\- ]+/g,'').trim()} ${(d.name||'release').replace(/[^\w\- ]+/g,'').trim()}`,firstHeader:true})},
  /* ----- by email, through the signing script ----- */
  mailDlg(j,r,to){return new Promise(res=>{const o=document.createElement('div'),co=REP.company||REP.inspectorName||'',n=this.name(r);o.className='overlay';
    const body=`Hi ${String(to.name||'').trim().split(/\s+/)[0]||'there'},\n\nPlease read and sign the ${n} for ${j.address||'your inspection'}. Your refund of ${money(r.amt)} follows once it is signed.\n\nIf you have any questions, reply to this email${REP.phone?' or call '+REP.phone:''}.\n\nThank you,\n${co}`;
    o.innerHTML=`<form class="dialog" role="dialog" aria-modal="true" aria-label="Email it to sign" style="max-width:480px;text-align:left"><b>Email it to sign</b><div class="muted">To ${esc((to.email||'').trim())}</div>
     <label class="f">Subject<input type="text" name="s" value="${esc(`${n} for ${addrOf(j)||'your inspection'}`)}" required></label><label class="f">Message<textarea name="b" rows="10" required>${esc(body)}</textarea></label><div class="muted">The signing button goes under the message. They get a signed copy by email.</div>
     <div class="row"><button type="button" class="btn grow" data-x>Cancel</button><button class="btn grow primary">Send</button></div></form>`;
    document.body.appendChild(o);o.querySelector('[data-x]').onclick=()=>{o.remove();res(null)};const F=o.querySelector('form');F.onsubmit=e=>{e.preventDefault();const v={subject:F.elements.s.value.trim(),body:F.elements.b.value};o.remove();res(v)}})},
  async mail(j,r){const to=billTo(j,r.bid),em=(to.email||'').trim();if(!/^\S+@\S+\.\S+$/.test(em)){toast('Add their email first');return}if(!navigator.onLine){toast('No signal. Try again when you have signal.');return}
    const m=await this.mailDlg(j,r,to);if(!m)return;toast('Sending\u2026');
    /* an older copy of the script would call this a pre-inspection agreement on the page and the signed PDF */
    const v=await ESIGN.call({action:'ping'});if((+v.v||1)<this.V){toast('Your signing script is an older copy and can\'t send a release yet. In More, Google and automations, tap Copy setup script and deploy it again.');return}
    const ins=insOf(j),token=r.esign&&r.esign.token||Array.from(crypto.getRandomValues(new Uint8Array(24)),x=>'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x%57]).join('');ESQC.drop([token]);
    const s=await ESIGN.call({action:'send',token,job:j.id,to:em,title:this.name(r),client:to.name||'',code:!!OFF.signCode,address:addrOf(j),date:longDay(j.date),company:REP.company||REP.inspectorName||'',inspector:ins?ins.name:(REP.inspectorName||''),phone:REP.phone||'',email:REP.email||'',...m,text:this.text(j,r),page:esPage()});
    await this.put(j,r.id,x=>{x.esign={token,to:em,aid:r.aid,sentAt:Date.now(),url:s.url||''}});toast('Sent. This booking updates when they sign.')},
  /* answers from the script (ESIGN.poll) */
  async got(j0,status){let n=0;for(const r0 of this.waits(j0)){const st=status&&status[r0.esign.token];if(!st)continue;
      if(!st.at){const o=st.opened;if(o&&(r0.esign.opened||{}).last!==o.last){const d=await DB.get('jobs',j0.id),r=d&&this.all(d).find(x=>x.id===r0.id);if(r&&r.esign&&!r.sign){r.esign.opened=o;await putO('jobs',d,true);this.copy(d)}}continue}
      if(st.mail==='pending')continue;const d=await DB.get('jobs',j0.id),r=d&&this.all(d).find(x=>x.id===r0.id);if(!r||r.sign)continue;
      r.sign={name:st.name,at:Date.parse(st.at)||Date.now(),how:'remote'};r.doc={name:this.name(r),text:st.text,sig:st.sig,pdf:st.pdf||'',...(st.proof?{proof:{...st.proof,to:r.esign.to}}:{}),...esDeliv(st)};await putO('jobs',d,true);this.copy(d);n++;toast(`${st.name} signed the release for ${d.address||'the refund'}`)}
    return n},
  rows(jobs){return jobs.filter(isJob).flatMap(j=>this.open(j).map(r=>({j,r})))},
  async tap(a,id,b){const j=S.job;if(a==='done')return this.sign(b);const r=this.all(j).find(x=>x.id===id);if(!r)return;
    if(a==='see')return this.see(j,r);
    if(a==='del'){if(r.sign&&!await ask(`Remove this refund? The ${r.photo?'photo of the ':''}signed release goes with it.`,'Remove'))return;if(r.esign&&!r.sign)ESQC.add([r.esign.token],'withdrawn');j.rels=this.all(j).filter(x=>x.id!==id);S.jobDirty=true;if(await saveJob())toast('Removed');return rerender()}
    if(a==='pick'){const ids=await this.pickDlg(r);if(ids===null)return;if(ids)localSet('relag',ids);r.aid=ids;S.jobDirty=true;if(!await saveJob())toast('Tap Save to keep this.');return rerender()}
    if(a==='pay'||a==='skip'){if(!this.payOf(j,r.bid)){toast('That invoice was voided. Remove this refund and record it on another invoice.');return}
      if(a==='skip'&&!await ask('Record this refund without a signed release?','Record it'))return;const x=await this.dlg(j,r.bid,r);if(!x)return;const p=this.payOf(j,r.bid);(p.more=payMore(p).slice()).push(x.pay);
      if(a==='skip'){if(r.esign)ESQC.add([r.esign.token],'withdrawn');delete x.pay.rel;j.rels=this.all(j).filter(y=>y.id!==id)}S.jobDirty=true;await rerender();toast('Refund recorded. Tap Save.');return}
    if(S.jobDirty&&!(await saveJob()))return;
    if(a==='sign'){S.relId=id;SIGP.shownAt=Date.now();SIGP.find();return go('rel')}
    try{if(a==='mail')await this.mail(S.job,this.all(S.job).find(x=>x.id===id));if(a==='check'&&!(await ESIGN.poll(true)))toast('Not signed yet')}catch(e){toast(e.message)}return rerender()},
  pickDlg(r){return new Promise(res=>{const o=document.createElement('div');o.className='overlay';
    o.innerHTML=`<form class="dialog" role="dialog" aria-modal="true" aria-label="Which agreement" style="text-align:left"><b>Which agreement do they sign?</b><div class="agpl">${AGS().map(a=>`<label class="agpk"><input type="radio" name="ag" value="${esc(a.id)}"${a.id===r.aid?' checked':''}><span class="grow"><b>${esc(a.name||'(no name)')}</b></span></label>`).join('')}</div>
     ${can('office')?'<button type="button" class="linkbtn" data-n style="align-self:flex-start">Add or edit agreements</button>':''}<div class="row"><button type="button" class="btn grow" data-x>Cancel</button><button class="btn primary grow">Use this</button></div></form>`;
    document.body.appendChild(o);const end=v=>{o.remove();res(v)};o.querySelector('[data-x]').onclick=()=>end(null);const n=o.querySelector('[data-n]');if(n)n.onclick=()=>{end(null);go('agrset')};
    o.querySelector('form').onsubmit=e=>{e.preventDefault();const v=e.target.elements.ag,x=v&&(v.value||'');if(x)end(x);else toast('Pick one first')}})}
};
$app.addEventListener('click',async e=>{const b=e.target.closest('[data-rl]');if(!b||!S.job)return;if(!can('pay')){toast('Your role can\'t do refunds. Ask a manager.');return}await RLS.tap(b.dataset.rl,b.dataset.id,b)});
$app.addEventListener('change',async e=>{const id=e.target.dataset&&e.target.dataset.rlph;if(!id||!S.job)return;const f=[...e.target.files].slice(0,1);e.target.value='';if(!f.length)return;const [p]=await rcptAddFiles(f);if(!p){toast('That file is not a picture');return}
  if(S.jobDirty&&!(await saveJob()))return;await putO('receipts',p);const r=await RLS.put(S.job,id,r=>{if(r.sign)return;r.sign={name:billTo(S.job,r.bid).name||'',at:Date.now(),how:'paper'};r.photo=p.id;r.doc=null;RLS.close(r)});if(r)toast('Photo added. The release counts as signed.');await rerender()});
