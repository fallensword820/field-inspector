/* ---------- Old prices: the home age counts up to the inspection, not up to today (Jacob 2027-01-01) ----------
   The age add-on used today's year, so on January 1 an old booking could move into a higher age band and its price went up by itself.
   OFF.ageBy 'insp' = count up to the year of the inspection (ageAt in 06). Until somebody has seen the list of bookings whose price changes
   and tapped the button, everything stays as it was. Nothing is written on a booking: the fee is worked out each time.
   Locked months keep the fees they were locked with (LK.px), so they never show up here. Quotes have no inspection date and go by today. */
const OLDP={
  done:()=>OFF.ageBy==='insp',
  /* Runs f as if the switch were already on. f must not await. */
  as(f){const k=OFF.ageBy;OFF.ageBy='insp';try{return f()}finally{OFF.ageBy=k}},
  /* Every booking whose bill changes: {j, a (now), b (after), due0, due1, tax} */
  async list(){if(this.done()||!(OFF.ageTiers||[]).length)return [];await LK.sync();const J=(await DB.all('jobs')).filter(j=>isJob(j)&&j.yearBuilt&&j.date),out=[];
    const see=j=>({t:r2(rcptIds(j).reduce((s,b)=>s+billTotal(j,b),0)),due:jobDue(j),tax:JSON.stringify(payEvents(j).map(p=>[p.date,r2(p.amt),r2(p.tax)]))});
    for(const j of J){const a=see(j),b=this.as(()=>see(j));if(a.t!==b.t||a.due!==b.due||a.tax!==b.tax)out.push({j,a:a.t,b:b.t,due0:a.due,due1:b.due,books:a.tax!==b.tax})}
    return out.sort((x,y)=>y.j.date.localeCompare(x.j.date))},
  line(){return this.done()?'<div class="muted">The age is counted up to the day of the inspection, so old prices stay the same when a new year starts.</div>':'<div class="anwarn">The age is counted up to today, so the price of an old booking can go up when a new year starts.</div><button class="btn block" data-oldp="see">See which prices change</button>'},
  async card(){if(this.done())return '';const L=await this.list();if(!L.length)return '';
    return `<div class="card" id="oldpcard" style="border-left:5px solid var(--warn)"><b>${L.length} old price${L.length===1?' has':'s have'} moved</b><div class="muted">The home age add-on counts up to today's year, so these bookings cost something else now than on the day of the inspection. Look at the list, then fix them all at once.</div>${can('office')?'<button class="btn primary block" data-oldp="see">See the list</button>':''}</div>`},
  async see(){const L=await this.list(),$=money,ow=L.filter(x=>x.due0!==x.due1).length,bk=L.filter(x=>x.books).length;
    const ok=await new Promise(res=>{const o=document.createElement('div');o.className='overlay';o.innerHTML=`<div class="dialog stdlg" role="dialog" aria-modal="true" style="max-width:620px;text-align:left"><b>${L.length?`${L.length} price${L.length===1?' changes':'s change'}`:'No booking changes'}</b>
      <div class="muted">${L.length?`The age of the home will count up to the inspection, not up to today. ${ow?`${ow} of them change${ow===1?'s':''} what is still owed. `:''}${bk?`<b>${bk} change${bk===1?'s':''} a payment or its sales tax in your books.</b> `:''}Payments with an amount saved stay as they are.`:'Every booking already has the right price. Turning this on keeps it that way when a new year starts.'}</div>
      <div class="list" style="overflow:auto;max-height:calc(50*var(--vh))">${L.map(x=>`<div class="li oldpr" style="cursor:default"><span class="grow"><b>${esc(addrOf(x.j)||'Booking')}</b><br><span class="muted">${esc([fmtDate(x.j.date),cNames(x.j),'built '+x.j.yearBuilt].filter(Boolean).join(' · '))}${x.due0!==x.due1?`<br>Still owed: ${$(x.due0)} becomes ${$(x.due1)}`:''}${x.books?'<br>Changes your income or sales tax':''}</span></span><span style="text-align:right;white-space:nowrap"><span class="muted">${$(x.a)}</span><br><b>${$(x.b)}</b></span></div>`).join('')}</div>
      <div class="row"><button class="btn grow" data-x="no">Not now</button><button class="btn grow primary" data-x="ok">${L.length?'Fix these prices':'Turn it on'}</button></div></div>`;
      document.body.appendChild(o);o.onclick=e=>{const b=e.target.closest('[data-x]');if(b){o.remove();res(b.dataset.x==='ok')}}});
    if(!ok)return;OFF.ageBy='insp';await saveOff();toast(L.length?'Old prices are fixed':'Done');await rerender()}
};
$app.addEventListener('click',e=>{const b=e.target.closest('[data-oldp]');if(b&&can('office'))OLDP.see().catch(x=>{console.error(x);toast('That did not work: '+x.message)})});
