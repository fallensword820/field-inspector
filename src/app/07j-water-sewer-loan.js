/* ---------- Water, sewer and loan questions on a booking, and their settings page (Jacob 2026-12-29) ----------
   "Under utilities add public or private: public water or private well, public sewer or septic. If VA ask if they want a WDI inspection if not
   already present. If VA, USDA, FHA on private water/well ask if they need well water testing." Then: "for loan and utilities give me settings page for these."
   Job: j.water and j.sewer (Access card, under Utilities), j.loan (Services card, also on quotes) hold the id of the button picked. The buttons and what
   they trigger are lists in AB (07g): OFF.waterBtns, sewerBtns, loanBtns; missing = the standard ones. Loan: wdi = ask about a termite inspection, free = it
   costs nothing, well = ask about well water testing on a private well. Water: well = a private well.
   OFF.asks {utils,water,sewer,loan,wdi,well: false} = that question is off. OFF.askSvc {wdi,well: service id} = what Yes adds; missing = found by its name.
   j.askNo {wdi,well: true} = the client said no. A yes is the service itself being on the booking, so taking the service off asks again.
   Unanswered questions are also on the Still needed list. */
const WSL={
  TEST:/water.{0,20}(test|sampl|quality|analys)|(test|sampl).{0,12}\bwater/i,
  NO:{wdi:'No WDI wanted',well:'No water test needed'},
  on(k){return (OFF.asks||{})[k]!==false},
  opt(j,g){return AB.get(g,j[g])||{}},
  lbl(j,g){return AB.lbl(g,j)},
  /* "VA loan", but "Cash" stays "Cash" */
  loanName(j){const n=this.lbl(j,'loan');return /loan|cash/i.test(n)?n:n+' loan'},
  aLoan(j){const n=this.loanName(j);return (/^([aeio]|FHA)/i.test(n)?'an ':'a ')+n},
  free1(j){const o=this.opt(j,'loan');return this.on('loan')&&!!(o.wdi&&o.free)},
  line(j){return ['water','sewer'].map(k=>this.lbl(j,k)).filter(Boolean).join(' · ')},
  byName(n,k){return k==='wdi'?DSC_TERM.test(n||''):this.TEST.test(n||'')&&!/radon/i.test(n||'')},
  svc(k){const id=(OFF.askSvc||{})[k];return id&&OFF.services.find(x=>x.id===id)||OFF.services.find(x=>this.byName(x.name,k))},
  is(x,k){const id=(OFF.askSvc||{})[k];return !!id&&x.id===id||this.byName(x.name,k)},
  has(j,k){return (j.services||[]).some(x=>this.is(x,k))},
  /* does the question fit this booking (whether or not it was answered) */
  fits(j,k){if(!this.on(k)||!this.on('loan')||!isJob(j)||j.reOf||j.status==='cancelled'||j.visit&&!(j.services||[]).length||j.date&&j.date<today())return false;
    const o=this.opt(j,'loan');return k==='wdi'?!!o.wdi:!!o.well&&this.on('water')&&!!this.opt(j,'water').well},
  open(j,k){return this.fits(j,k)&&!this.has(j,k)&&!(j.askNo||{})[k]},
  words(j,k){const n=this.loanName(j);return k==='wdi'?`${n}: do they want a termite (WDI) inspection?${this.free1(j)?` It is free with ${this.aLoan(j)}.`:''}`:`${n} with a private well: do they need well water testing?`},
  ask(j,k){return `<div class="banner wslq" data-wslq="${k}"><b>${esc(this.words(j,k))}</b><div class="seg"><button type="button" class="primary" data-wsl="yes" data-k="${k}">Yes, add it</button><button type="button" data-wsl="no" data-k="${k}">No</button></div></div>`},
  seg(j,g){return !this.on(g)||!can('office')&&!AB.show(g,j).length?'':`<div class="f fld" id="j${g}"><span>${AB.W[g][2]}</span>${AB.html(g,j)}</div>`},
  /* Access card, under Utilities */
  utilHTML(j){if(!isJob(j)||j.status==='cancelled')return '';return `<div class="wsl2">${this.seg(j,'water')}${this.seg(j,'sewer')}</div>${this.open(j,'well')?this.ask(j,'well'):''}`},
  /* Services card, above the services */
  loanHTML(j){if(!isJob(j)||!this.on('loan'))return '';
    return this.seg(j,'loan')
     +['wdi','well'].map(k=>this.open(j,k)?this.ask(j,k):this.fits(j,k)&&!this.has(j,k)?`<div class="muted">${this.NO[k]}. <button type="button" class="linkbtn" data-wsl="again" data-k="${k}">Change</button></div>`:'').join('')
     +(this.fits(j,'wdi')&&this.free1(j)&&this.paidTerm(j)?`<div class="muted">The termite inspection is at its normal price. <button type="button" class="linkbtn" data-wsl="free">Make it free (${esc(this.loanName(j))})</button></div>`:'')},
  /* the termite service on this booking that has a price and no discount of its own yet */
  paidTerm(j){return (j.services||[]).find(x=>this.is(x,'wdi')&&+x.price>0&&!(j.discounts||[]).some(d=>d.id==='dsc-va'||d.on===(DSC_TERM.test(x.name||'')?'termite':x.id)))},
  freeName(j){return `Free termite inspection (${this.loanName(j)})`},
  free(j){const x=this.paidTerm(j);if(x)(j.discounts=j.discounts||[]).push({id:'dsc-va',name:this.freeName(j),kind:'pct',value:100,on:DSC_TERM.test(x.name||'')?'termite':x.id})},
  no(j,k,on){const n={...(j.askNo||{})};if(on)n[k]=true;else delete n[k];if(Object.keys(n).length)j.askNo=n;else delete j.askNo},
  /* yes: the service from Pricing, or one by that name when Pricing has none. va:1 = came with the free termite inspection, so it goes when the loan changes */
  yes(j,k){this.no(j,k,false);if(this.has(j,k))return '';const s=this.svc(k),L=j.services=j.services||[],fr=k==='wdi'&&this.free1(j),n=k==='wdi'?'Termite inspection (WDI)':'Well water test';
    L.push(s?{id:s.id,name:s.name,price:s.price,...(fr?{va:1}:{})}:fr?{id:'va-wdi',name:n,price:0,va:1}:{id:'x-'+uid(),name:n,price:''});
    if(fr){this.free(j);return `Termite inspection added, free with ${this.aLoan(j)}`}return s?`${s.name} added`:`${n} added. Type its price under Services.`},
  /* leaving a loan with a free termite inspection takes it off again. always = quotes, where picking the loan also puts it on */
  loan(j,v,always){const was=j.loan;j.loan=was===v?'':v;if(was===j.loan)return '';if(!always&&this.free1(j)){const d=(j.discounts||[]).find(d=>d.id==='dsc-va');if(d)d.name=this.freeName(j);return ''}const n=(j.services||[]).length+(j.discounts||[]).length;
    j.services=(j.services||[]).filter(x=>!x.va);if(j.discounts)j.discounts=j.discounts.filter(d=>d.id!=='dsc-va');
    return j.services.length+(j.discounts||[]).length<n?'The free termite inspection came off with the loan change':''},
  /* ---- More > Loan and utilities: one card for each question ---- */
  QS:{loan:['Loan type','“How are they buying the home?” on bookings and quotes. Tick what each loan type should ask about.'],
    water:['Water','Public or private water, under Utilities on a booking.'],sewer:['Sewer','Public sewer or septic, under Utilities on a booking.'],utils:['Utilities on or off','Whether the water, gas and electric are on for the inspection.']},
  tick(k,l){return `<label class="abck"><input type="checkbox" data-wsset="${k}"${this.on(k)?' checked':''}><span>${l}</span></label>`},
  card(k){const [t,d]=this.QS[k];return `<!--§w${k}--><div class="card" id="st-w${k}"><b>${t}</b><div class="muted">${d}</div>${this.tick(k,'Ask this')}${this.on(k)?AB.edit(k==='utils'?'ut':k,true):'<div class="muted">Off. Answers already on bookings are kept.</div>'}</div>`},
  pick(k){const a=OFF.services.find(x=>this.byName(x.name,k)),id=(OFF.askSvc||{})[k]||'',gone=id&&!OFF.services.some(x=>x.id===id);
    return `<label class="f">Yes adds<select data-wssvc="${k}"><option value="">${esc(a?`${a.name} (found by its name)`:'None in Pricing yet, type the price on the booking')}</option>${OFF.services.map(x=>`<option value="${esc(x.id)}"${x.id===id?' selected':''}>${esc(x.name)} · ${money(x.price)}</option>`).join('')}</select></label>${gone?'<div class="muted">The service picked before is no longer in Pricing.</div>':''}`},
  setHTML(){const L=f=>AB.live('loan').filter(x=>x[f]).map(x=>esc(x.name)).join(', ')||'no loan type',W=AB.live('water').filter(x=>x.well).map(x=>esc(x.name)).join(', ')||'no water button',off=!this.on('loan');
    return ['loan','water','sewer','utils'].map(k=>this.card(k)).join('')+`<!--§wsvc--><div class="card" id="st-wsvc"><b>Termite (WDI) and well water questions</b>
     ${off?'<div class="muted">These need the Loan type question, which is off.</div>':''}
     <div class="abox">${this.tick('wdi','<b>Ask about a termite (WDI) inspection</b>')}<div class="muted">Asked for: ${L('wdi')}, when the booking doesn't have one.</div>${this.on('wdi')?this.pick('wdi'):''}</div>
     <div class="abox">${this.tick('well','<b>Ask about well water testing</b>')}<div class="muted">Asked for: ${L('well')}, with ${W}, when the booking doesn't have one.</div>${this.on('well')?this.pick('well'):''}${this.on('water')?'':'<div class="muted">This needs the Water question, which is off.</div>'}</div></div>`}};
$app.addEventListener('click',async e=>{const b=e.target.closest('[data-wsl]'),j=S.job;if(!b||!j||S.view!=='job')return;const a=b.dataset.wsl,k=b.dataset.k,v=b.dataset.v;let m='';
  if(a==='water'||a==='sewer')j[a]=j[a]===v?'':v;
  else if(a==='loan')m=WSL.loan(j,v);
  else if(a==='yes')m=WSL.yes(j,k);
  else if(a==='no'||a==='again')WSL.no(j,k,a==='no');
  else if(a==='free')WSL.free(j);
  S.jobDirty=true;await rerender();if(m)toast(m)});
$app.addEventListener('change',async e=>{const t=e.target,d=t.dataset||{},k=d.wsset||d.wssvc;if(!k||!can('office'))return;
  if(d.wsset){const a={...(OFF.asks||{})};if(t.checked)delete a[k];else a[k]=false;OFF.asks=a}
  else{const a={...(OFF.askSvc||{})};if(t.value)a[k]=t.value;else delete a[k];OFF.askSvc=a}
  await saveOff();await rerender()});
