/* ---------- Inspections started without a booking go on the Schedule too (Jacob 2026-12-30) ----------
   "I used the new inspection button on the home screen... it does not show on the calendar." The Schedule draws bookings (jobs) only, and that button made none.
   place() runs before a new inspection is made: a booking that day at that address, or for that client, is offered instead of making a second one.
   add() makes the booking or joins the inspection to the one picked. Its id comes from the inspection's id, so two devices make the same one.
   j.walk = the inspection's id until somebody saves the booking: while it is there, the booking follows the inspection's address, client, day and start time
   (BKUP, 07i) without asking, and goes away with the inspection. The price is only the usual one for that kind of inspection, so no emails go out on their own (noAuto). */
const CALI={
  on(){return can('schedule')},
  /* "7:45 PM", "14:30", "9" -> "19:45"; '' when it is not a time */
  hm(v){const m=/^\s*(\d{1,2})(?::(\d{2}))?\s*(?:([ap])\.?\s?m\.?)?\s*$/i.exec(String(v||''));if(!m)return '';let h=+m[1];const n=+(m[2]||0),ap=(m[3]||'').toLowerCase();if(h>23||n>59||ap&&(h<1||h>12))return '';
    if(ap)h=h%12+(ap==='p'?12:0);else if(h&&h<7)h+=12;return pad2(h)+':'+pad2(n)},
  start(info){const t=this.hm(info.time);if(t)return t;if(info.date!==today())return OFF.start||'09:00';const d=new Date();return pad2(d.getHours())+':'+pad2(d.getMinutes()-d.getMinutes()%15)},
  who(info){const L=multiList(info.inspector).map(n=>OFF.inspectors.find(x=>(x.name||'').trim().toLowerCase()===n.toLowerCase())).filter(Boolean).map(x=>x.id);return [...new Set(L)]},
  /* what it is billed as: the service set to this template, else the one of the same kind, else the first */
  svc(i,t){if(i.kind==='reinsp'){const s=OFF.services.find(x=>/re-?\s?inspect/i.test(x.name||''));return s?{...s}:{id:'x-'+uid(),name:'Re-inspection',price:''}}
    const L=OFF.services,n=i.templateName||'',K=[/drywall/i,/termite|wdi|npma|wood.?destroy/i,/radon/i,/mold/i,/sewer/i,/home inspection|residential|standard/i].find(r=>r.test(n));
    const s=t&&L.find(x=>x.tpl===t.id)||K&&L.find(x=>K.test(x.name||''))||L[0];return s?{...s}:null},
  /* the same address, or the same client with the same house number (a typo in the street) or no address on the booking yet */
  async find(info){const a=normAddr(info.address),no=x=>(/^\d+/.exec(normAddr(x))||[''])[0],c=String(info.client||'').trim().toLowerCase();return (await DB.view('jobs')).filter(j=>isJob(j)&&j.status!=='cancelled'&&j.date===info.date&&(a&&normAddr(j.address)===a||c&&cNames(j).trim().toLowerCase()===c&&(!a||!normAddr(j.address)||no(a)&&no(a)===no(j.address)))).sort((x,y)=>(x.start||'').localeCompare(y.start||''))},
  /* null = cancel, '' = make a new booking, else the booking's id */
  async place(info){const L=await this.find(info);if(!L.length)return '';
    const line=j=>[t12(j.start),j.address,cNames(j)].filter(Boolean).join(', ');
    const r=await pick('Already on the calendar?',`${L.length===1?'This booking looks':'These bookings look'} like the same inspection:\n${L.map(line).join('\n')}`,[...L.map((j,k)=>['j'+k,L.length===1?'Yes, use that booking':'Use '+line(j),k?'':'primary']),['new','No, add it as a new one',''],['','Cancel','']]);
    return !r?null:r==='new'?'':L[+r.slice(1)].id},
  async add(i,jid){let j=jid&&await DB.get('jobs',jid);const made=!j,I=i.info;
    if(made){bkStart();/* a first booking ever still gets an invoice number */j=await DB.get('jobs','job-i-'+i.id)||newJob(I.date);const who=this.who(I),t=(await DB.view('templates')).find(x=>x.name===i.templateName),s=this.svc(i,t);
      Object.assign(j,{id:'job-i-'+i.id,date:I.date||today(),start:this.start(I),address:I.address||'',city:CSZ.norm(I.city),yearBuilt:/^\d{4}$/.test(String(I.yearBuilt||'').trim())?String(I.yearBuilt).trim():'',sqft:String(I.sqft||'').replace(/\D/g,''),
        client:{name:I.client||'',phone:I.phone||'',email:I.email||''},services:s?[s]:[],inspectionId:i.id,walk:i.id,calDirty:true,updatedAt:Date.now()});
      if(who.length)j.insp=who[0];if(who.length>1)j.insps=who;if(i.kind==='reinsp')j.dur=90;if(autoCfg().on)j.noAuto=true;
      await this.join(i,j);await upsertContact('clients','clientId',j.client,j);await giveInvNo(j);await putO('jobs',j,false,true);if(await DB.get('jobs',j.id))await syncPickup(j);else{/* dated in a locked month (LK): the inspection starts, its booking waits for the owner */i.jobId='';await this.save(i);j.waits=true}}
    else{const set={client:cNames(j),phone:pPhones(jClients(j)),email:(j.client||{}).email,time:t12(j.start),yearBuilt:j.yearBuilt,sqft:j.sqft};for(const k in set)if(set[k]&&!String(I[k]||'').trim())I[k]=String(set[k]);
      if(!j.inspectionId)j.inspectionId=i.id;else if(j.inspectionId!==i.id&&!(j.moreInsp||[]).includes(i.id))j.moreInsp=[...(j.moreInsp||[]),i.id];await this.join(i,j);await putO('jobs',j);await linkAgree(j)}
    OS.soon(800);
    return j},
  /* the inspection is saved once, with its booking's id: a second save in the same tap would make Undo think somebody changed it */
  async join(i,j){i.jobId=j.id;if(!i.agreement)i.agreement={fee:agJobFee(j)||undefined};await this.save(i)},
  async save(i){i.updatedAt=Date.now();await DB.put('inspections',i)},
  /* saves the inspection, with its booking unless jid is null. A problem with the booking must never stop the inspection. */
  async put(i,jid){if(!this.on()||jid==null)return this.save(i);try{const j=await this.add(i,jid);if(!j.waits)toast(`${jid?'Joined to the booking':'On the calendar'}: ${shortDay(j.date)} at ${t12(j.start)}`)}catch(e){console.warn('calendar',e);delete i.jobId;await this.save(i);toast('The inspection started, but it is not on the calendar. Tap "Not on the calendar" to try again.')}},
  box(){return this.on()?'<div class="card calibox"><label class="abck"><input type="checkbox" id="n_cal" checked><span><b>Put it on the calendar</b><span class="muted" style="display:block">At the date and start time above. With no start time, it uses the time now.</span></span></label></div>':''},
  /* on the inspection screen: not on the calendar yet, or put there by itself and not looked at yet */
  async row(i){if(!this.on()||i.test||i.example||i.conflictOf||i.archived||hoOut(i))return '';const L=await DB.view('jobs'),j=i.jobId?L.find(x=>x.id===i.jobId):L.find(x=>x.inspectionId===i.id||(x.moreInsp||[]).includes(i.id));
    if(!j)return i.jobId?'':`<button class="li" data-cali="add"><div class="grow"><div class="t">Not on the calendar</div><div class="muted">Tap to add it on ${esc(shortDay(i.info.date||today()))}.</div></div><span class="pill warn">Add</span></button>`;
    if(j.walk!==i.id||j.status==='cancelled')return '';
    return `<button class="li" data-cali="open" data-id="${esc(j.id)}"><div class="grow"><div class="t">On the calendar</div><div class="muted">${esc(shortDay(j.date))} at ${esc(t12(j.start))} · ${esc((j.services||[]).map(x=>x.name).join(', '))} ${esc(money(jobTotal(j)))}. Tap to check the time and price.</div></div><span class="pill ok">Booked</span></button>`},
  /* the inspection's day or start time was changed while the booking still follows it. was = [date, time] when Property & client was opened */
  async when(i,was){if(!was||!can('schedule'))return;const I=i.info,d=I.date&&I.date!==was[0],t=I.time!==was[1]&&this.hm(I.time);if(!d&&!t)return;const j=await jobOfInsp(i);if(!j||j.walk!==i.id||j.status==='cancelled')return;
    if(d)j.date=I.date;if(t)j.start=t;j.calDirty=true;j.updatedAt=Date.now();await putO('jobs',j);await syncPickup(j);toast(`Calendar changed to ${shortDay(j.date)} at ${t12(j.start)}`)},
  /* the inspection is deleted: a booking nobody has touched comes off the calendar with it. It has an invoice number, so it is voided, never deleted (as in o-jdel). */
  async mine(i){const j=i.jobId&&await DB.get('jobs',i.jobId);return j&&j.walk===i.id&&j.status!=='cancelled'&&!jobPaid(j)?j:null},
  async gone(j){j.void={at:Date.now(),by:WHO()};j.status='cancelled';delete j.walk;ESQC.add(esOpenToks(j,true),'cancelled');j.calDirty=true;await putO('jobs',j,false,true);await syncPickup(j);OS.soon(800)}
};
$app.addEventListener('click',async e=>{const b=e.target.closest('[data-cali]'),i=S.insp;if(!b||!i||CALI.busy)return;
  if(b.dataset.cali==='open'){const j=await DB.get('jobs',b.dataset.id);if(!j)return;await saveInsp();S.job=JSON.parse(JSON.stringify(j));S.jobNew=false;S.jobDirty=false;await go('job');return}
  CALI.busy=true;try{await saveInsp();if(!i.info.date)i.info.date=today();const r=await CALI.place(i.info);if(r!==null&&S.insp===i){await CALI.put(i,r);await rerender()}}finally{CALI.busy=false}});
