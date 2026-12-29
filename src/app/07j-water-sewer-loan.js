/* ---------- Water, sewer and loan questions on a booking (Jacob 2026-12-29) ----------
   "Under utilities add public or private: public water or private well, public sewer or septic. If VA ask if they want a WDI inspection if not
   already present. If VA, USDA, FHA on private water/well ask if they need well water testing."
   Job: j.water 'public'|'well', j.sewer 'public'|'septic' (Access card, under Utilities), j.loan (the same names as on quotes, QLOAN; Services card),
   j.askNo {wdi,well: true} = the client said no. A yes is the service itself being on the booking, so taking the service off asks again.
   A VA buyer's termite inspection is free, the same as on quotes (dsc-va). Unanswered questions are also on the Still needed list. */
const WSL={
  OPT:{water:[['public','Public water'],['well','Private well']],sewer:[['public','Public sewer'],['septic','Septic']]},
  TEST:/water.{0,20}(test|sampl|quality|analys)|(test|sampl).{0,12}\bwater/i,
  Q:{wdi:{q:'VA loan: do they want a termite (WDI) inspection? It is free for VA buyers.',yes:'Yes, add it',no:'No WDI wanted'},
    well:{q:'loan with a private well: do they need well water testing?',yes:'Yes, add it',no:'No water test needed'}},
  lbl(j,k){return (this.OPT[k].find(x=>x[0]===j[k])||[])[1]||''},
  line(j){return ['water','sewer'].map(k=>this.lbl(j,k)).filter(Boolean).join(' · ')},
  has(j,k){return (j.services||[]).some(x=>{const n=x.name||'';return k==='wdi'?DSC_TERM.test(n):this.TEST.test(n)&&!/radon/i.test(n)})},
  /* does the question fit this booking (whether or not it was answered) */
  fits(j,k){if(!isJob(j)||isPick(j)||j.reOf||j.status==='cancelled'||j.visit&&!(j.services||[]).length||j.date&&j.date<today())return false;
    return k==='wdi'?j.loan==='VA':['VA','USDA','FHA'].includes(j.loan)&&j.water==='well'},
  open(j,k){return this.fits(j,k)&&!this.has(j,k)&&!(j.askNo||{})[k]},
  ask(j,k){return `<div class="banner wslq" data-wslq="${k}"><b>${k==='well'?esc(j.loan)+' ':''}${this.Q[k].q}</b><div class="seg"><button type="button" class="primary" data-wsl="yes" data-k="${k}">${this.Q[k].yes}</button><button type="button" data-wsl="no" data-k="${k}">No</button></div></div>`},
  seg(j,k,name,L){return `<div class="f fld" id="j${k}"><span>${name}</span><div class="seg" role="group" aria-label="${name}">${L.map(([v,l])=>`<button type="button" class="${j[k]===v?'on':''}" data-wsl="${k}" data-v="${v}" aria-pressed="${j[k]===v}">${l}</button>`).join('')}</div></div>`},
  /* Access card, under Utilities */
  utilHTML(j){if(!isJob(j)||j.status==='cancelled')return '';return `<div class="wsl2">${this.seg(j,'water','Water',this.OPT.water)}${this.seg(j,'sewer','Sewer',this.OPT.sewer)}</div>${this.open(j,'well')?this.ask(j,'well'):''}`},
  /* Services card, above the services */
  loanHTML(j){if(!isJob(j))return '';
    const free=this.fits(j,'wdi')&&this.has(j,'wdi')&&(j.services||[]).some(x=>DSC_TERM.test(x.name||'')&&+x.price>0)&&!(j.discounts||[]).some(d=>d.on==='termite');
    return this.seg(j,'loan','How are they buying the home?',QLOAN.map(v=>[v,v]))
     +['wdi','well'].map(k=>this.open(j,k)?this.ask(j,k):this.fits(j,k)&&!this.has(j,k)?`<div class="muted">${this.Q[k].no}. <button type="button" class="linkbtn" data-wsl="again" data-k="${k}">Change</button></div>`:'').join('')
     +(free?'<div class="muted">The termite inspection is at its normal price. <button type="button" class="linkbtn" data-wsl="free">Make it free (VA loan)</button></div>':'')},
  free(j){if((j.services||[]).some(x=>DSC_TERM.test(x.name||'')&&+x.price>0)&&!(j.discounts||[]).some(d=>d.on==='termite'))(j.discounts=j.discounts||[]).push({id:'dsc-va',name:'Free termite inspection (VA loan)',kind:'pct',value:100,on:'termite'})},
  no(j,k,on){const n={...(j.askNo||{})};if(on)n[k]=true;else delete n[k];if(Object.keys(n).length)j.askNo=n;else delete j.askNo},
  /* yes: the service from Pricing, or one by that name when Pricing has none */
  yes(j,k){this.no(j,k,false);if(this.has(j,k))return '';const s=OFF.services.find(x=>this.has({services:[x]},k)),L=j.services=j.services||[];
    if(k==='wdi'){L.push(s?{id:s.id,name:s.name,price:s.price,va:1}:{id:'va-wdi',name:'Termite inspection (WDI)',price:0,va:1});this.free(j);return 'Termite inspection added, free with the VA loan'}
    L.push(s?{id:s.id,name:s.name,price:s.price}:{id:'x-'+uid(),name:'Well water test',price:''});return s?`${s.name} added`:'Well water test added. Type its price under Services.'},
  /* leaving VA takes the free termite inspection off again, the same as on a quote */
  loan(j,v){const was=j.loan;j.loan=was===v?'':v;if(was!=='VA')return '';const n=(j.services||[]).length+(j.discounts||[]).length;
    j.services=(j.services||[]).filter(x=>!x.va);if(j.discounts)j.discounts=j.discounts.filter(d=>d.id!=='dsc-va');
    return j.services.length+(j.discounts||[]).length<n?'Not a VA loan now, so the free termite inspection came off':''}};
$app.addEventListener('click',async e=>{const b=e.target.closest('[data-wsl]'),j=S.job;if(!b||!j||S.view!=='job')return;const a=b.dataset.wsl,k=b.dataset.k,v=b.dataset.v;let m='';
  if(a==='water'||a==='sewer')j[a]=j[a]===v?'':v;
  else if(a==='loan')m=WSL.loan(j,v);
  else if(a==='yes')m=WSL.yes(j,k);
  else if(a==='no'||a==='again')WSL.no(j,k,a==='no');
  else if(a==='free')WSL.free(j);
  S.jobDirty=true;await rerender();if(m)toast(m)});
