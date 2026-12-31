/* ---------- Address or client changed in the inspection: update the booking and the client too? (Jacob 2026-12-28) ----------
   "In an inspection if I update the address or client name, ask me if I want to update the calendar and client data info."
   BKUP keeps what Property & client said when it was opened (localStorage 'bkup', so it survives a restart). After that page is left, whichever way,
   note() runs with the next redraw: every field he changed that the booking or the client's card still has differently is shown, and he is asked once.
   An emptied field never empties the booking. Yes changes the booking (and its radon pickup, Google Calendar), the client's card with that client's other
   bookings, and the booking's other reports that still had the old text. With no signal it all waits for the next sync, like any saved booking. */
const BKUP={K:['address','city','client','phone','email'],L:{address:'Address',city:'City',client:'Client',phone:'Phone',email:'Email'},
  tx(k,v){const s=String(v??'').trim();return k==='city'?CSZ.norm(s):s},
  pick(info){return Object.fromEntries(this.K.map(k=>[k,this.tx(k,(info||{})[k])]))},
  get(){try{return JSON.parse(localGet('bkup')||'null')}catch(e){return null}},
  done(){localSet('bkup','')},
  /* after every redraw */
  note(){const i=S.insp;if(!i||i.test||i.archived||i.conflictOf||hoOut(i))return;const w=this.get(),mine=w&&w.i===i.id;
    if(S.view==='info'){if(!mine)localSet('bkup',JSON.stringify({i:i.id,v:this.pick(i.info),d:[i.info.date||'',i.info.time||'']}));return}
    if(mine&&['insp','sec','report','docs','proof','agree','home','sched','job','reports'].includes(S.view)&&!document.querySelector('.overlay')&&!this.busy){this.busy=true;CALI.when(i,w.d).then(()=>this.run(i,w.v)).catch(e=>console.warn('update booking',e)).finally(()=>{this.busy=false})}},
  /* "Pat and Sue Example", "Pat, Lee & Sue" */
  names:v=>String(v||'').split(/\s*(?:,|&|\+|\band\b)\s*/i).filter(Boolean),phones:v=>String(v||'').split(/\s*[,;/]\s*/).filter(Boolean),
  /* What to change on each client of the booking: [{n: which client, name?, phone?, email?}]. odd = names that can't be matched to the booking's clients */
  people(j,was,now,ch){const L=jClients(j).length?jClients(j):[{}],out=L.map((_,n)=>({n}));let odd=false;
    for(const [k,f,cut] of [['client','name',this.names],['phone','phone',this.phones]]){if(!ch.includes(k))continue;
      if(L.length===1){out[0][f]=now[k];continue}
      const a=cut(was[k]),b=cut(now[k]),own=f==='phone'?L.filter(c=>String(c.phone||'').trim()).length:L.length;if(b.length!==L.length||own!==L.length){odd=true;continue}
      b.forEach((v,n)=>{if(v!==a[n])out[n][f]=v})}
    if(ch.includes('email'))out[0].email=now.email;
    return {odd,list:out.filter(x=>['name','phone','email'].some(f=>x[f]&&x[f]!==String(L[x.n][f]||'').trim()))}},
  /* A fixed typo or a new last name, not somebody else */
  alike(a,b){a=a.toLowerCase();b=b.toLowerCase();const W=s=>s.split(/[^\p{L}\p{N}]+/u).filter(x=>x.length>1);if(W(a).some(x=>W(b).includes(x)))return true;
    let r=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const n=[i];for(let k=1;k<=b.length;k++)n[k]=Math.min(r[k]+1,n[k-1]+1,r[k-1]+(a[i-1]===b[k-1]?0:1));r=n}
    return r[b.length]<=Math.max(2,Math.floor(Math.max(a.length,b.length)/3))},
  async run(i,was){const now=this.pick(i.info),ch=this.K.filter(k=>now[k]&&now[k]!==was[k]);if(!ch.length){this.done();return}
    const j0=await jobOfInsp(i),j=j0&&can('schedule')&&j0.status!=='cancelled'?j0:null;let P={odd:false,list:[]},where=[],card=null,rows=[];
    if(j){P=this.people(j,was,now,ch);where=['address','city'].filter(k=>ch.includes(k)&&this.tx(k,j[k])!==now[k]);const L=jClients(j).length?jClients(j):[{}];
      rows=[...where.map(k=>[this.L[k],this.tx(k,j[k]),now[k]]),...P.list.flatMap(x=>['name','phone','email'].filter(f=>x[f]&&x[f]!==String(L[x.n][f]||'').trim()).map(f=>[f==='name'?'Client':this.L[f],String(L[x.n][f]||'').trim(),x[f]]))]}
    else if(!j0&&can('clients')&&was.client){/* no booking: only the client's card, when it is clear which one */
      const all=(await DB.all('clients')).filter(c=>(c.name||'').trim().toLowerCase()===was.client.toLowerCase()),hit=all.length>1?all.filter(c=>(was.phone&&c.phone===was.phone)||(was.email&&c.email===was.email)):all;
      if(hit.length===1){card=hit[0];rows=[['client','name'],['phone','phone'],['email','email']].filter(([k,f])=>ch.includes(k)&&String(card[f]||'').trim()!==now[k]).map(([k,f])=>[this.L[k],String(card[f]||'').trim(),now[k]])}}
    if(!rows.length&&!P.odd){this.done();return}
    const others=[];if(j&&rows.length)for(const id of [j.inspectionId,...(j.moreInsp||[])])if(id&&id!==i.id){const x=await DB.get('inspections',id);if(x&&!x.archived&&!x.conflictOf&&!hoOut(x)&&ch.some(k=>this.tx(k,(x.info||{})[k])===was[k]))others.push(x)}
    const cl=j?jClients(j):[],nm=P.list.find(x=>x.name&&String((cl[x.n]||{}).name||'').trim());
    /* he may have gone on in the meantime */
    if(S.insp!==i&&(!S.insp||S.insp.id!==i.id)||S.view==='info'||document.querySelector('.overlay'))return;
    const a=j&&j.walk===i.id&&!P.odd?(nm&&!this.alike(cl[nm.n].name.trim(),nm.name)?'new':'same'):await this.ask({rows,j,card,others,odd:P.odd,nm:nm&&{old:cl[nm.n].name.trim(),now:nm.name}});this.done();
    if(!a)return;if(a==='open'){const x=await DB.get('jobs',j.id);if(x){S.job=JSON.parse(JSON.stringify(x));S.jobNew=false;S.jobDirty=false;await go('job')}return}
    if(j)await this.job(j.id,where,P.list,now,a==='new');else{Object.assign(card,{...(ch.includes('client')?{name:now.client}:{}),...(ch.includes('phone')?{phone:now.phone}:{}),...(ch.includes('email')?{email:now.email}:{})});await putO('clients',card);await ciJobs([['clients',card]])}
    for(const o of others){const x=await DB.get('inspections',o.id);if(!x)continue;for(const k of ch)if(this.tx(k,(x.info||{})[k])===was[k])x.info[k]=now[k];x.updatedAt=Date.now();await DB.put('inspections',x)}
    if(S.view==='job'&&S.jobDirty)return;if(['sched','job','home','reports'].includes(S.view))await rerender();
    toast(j?'Updated the calendar'+(P.list.length?' and the client':''):'Updated the client')},
  /* other = another person than the one booked: the booking gets that person, the old client's card stays as it is */
  async job(id,where,list,now,other){const j=await DB.get('jobs',id);if(!j)return;const cards=[];
    const put=async(x,edit)=>{for(const k of where)x[k]=now[k];
      const L=jClients(x).length?jClients(x):[x.client=x.client||{}];
      for(const p of list){const c=L[p.n];if(!c)continue;const first=c===x.client,key=first?'clientId':'id',h=first?x:c;
        if(other&&p.name)delete h[key];for(const f of ['name','phone','email'])if(p[f])c[f]=p[f];
        if(!edit)continue;const {id:_,...snap}=c;await upsertContact('clients',key,snap,h);const r=h[key]&&await DB.get('clients',h[key]);if(r&&!(other&&p.name))cards.push(['clients',r])}};
    const before=addrOf(j);await put(j,true);
    j.calDirty=true;j.updatedAt=Date.now();await putO('jobs',j);await syncPickup(j);if(cards.length)await ciJobs(cards);
    /* the booking may still be open under the inspection */
    const s=S.job;if(s&&s.id===id&&s.kind!=='quote'){if(S.jobDirty){await put(s,false);for(const p of list){const a=jClients(j)[p.n],b=jClients(s)[p.n];if(a&&b){if(b===s.client)s.clientId=j.clientId;else b.id=a.id}}}else S.job=JSON.parse(JSON.stringify(await DB.get('jobs',id)))}
    if(where.length&&addrOf(j)!==before)this.miles(id)},
  /* The drive to the corrected address, looked up afterwards so saving never waits for it. The price he agreed on with the client never changes by itself. */
  async miles(id){try{const j=await DB.get('jobs',id);if(!j||!j.address||!has(j.miles)||has(j.travelManual)||!OFF.mapsKey||!navigator.onLine)return;const to=addrOf(j),r=await driveMiles(to),x=await DB.get('jobs',id);
      if(!x||addrOf(x)!==to||x.miles===r.miles)return;
      if(jobTravel({...x,miles:r.miles})!==jobTravel(x)){toast(`The drive is now ${r.miles} miles. The travel fee on the booking was left as it was.`);return}
      const m={miles:r.miles,mins:r.mins,milesFor:to};await putO('jobs',Object.assign(x,m));if(S.job&&S.job.id===id&&S.job.kind!=='quote')Object.assign(S.job,m)}catch(e){}},
  /* '' = only this report, 'same' = yes, 'new' = yes, and it is another person, 'open' = open the booking */
  ask({rows,j,card,others,odd,nm}){return new Promise(res=>{const o=document.createElement('div');let who=nm&&!this.alike(nm.old,nm.now)?'new':'same';o.className='overlay';o.dataset.lock='1';
    const T=j?(rows.length?'Update the calendar and client too?':'Change the clients on the booking too?'):'Update the client\'s card too?';
    const sent=j&&(j.esign||(j.agree&&j.agree.at));
    o.innerHTML=`<div class="dialog bkup" role="dialog" aria-modal="true" aria-label="${esc(T)}" tabindex="-1"><b>${esc(T)}</b>
     <div>${j?`You changed this report. The booking${j.date?' on '+esc(shortDay(j.date))+(j.start?' at '+esc(t12(j.start)):''):''} still has the old details.`:'You changed this report. The saved client still has the old details.'}</div>
     ${rows.map(([l,a,b])=>`<div class="bkrow"><span class="muted">${esc(l)}</span>${a?`<s>${esc(a)}</s>`:''}<b>${esc(b)}</b></div>`).join('')}
     ${nm?`<div class="f fld"><span>${esc(nm.now)} is</span><div class="seg" role="group" aria-label="Same client or someone else"><button type="button" data-w="same">The same client, name fixed</button><button type="button" data-w="new">A different client</button></div><div class="muted" data-wn></div></div>`:''}
     ${odd?`<div class="muted">This booking has more than one client, and the ${rows.length?'names or phones':'new names or phones'} don't line up with them. Change those on the booking.</div>`:''}
     ${others.length?`<div class="muted">Also fixes ${others.length===1?'the other report':`the ${others.length} other reports`} for this booking: ${esc(others.map(x=>x.templateName).join(', '))}.</div>`:''}
     ${sent&&rows.length?`<div class="muted">The agreement that was already ${j.agree&&j.agree.at?'signed':'sent'} keeps the old details.</div>`:''}
     ${rows.length?`<button type="button" class="btn primary" data-x="yes">${j?'Yes, update them':'Yes, update it'}</button>`:''}
     ${odd?'<button type="button" class="btn" data-x="open">Open the booking</button>':''}
     <button type="button" class="btn" data-x="">No, only this report</button></div>`;
    const paint=()=>{for(const b of o.querySelectorAll('[data-w]')){const on=b.dataset.w===who;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)}
      const n=o.querySelector('[data-wn]');if(n)n.textContent=who==='same'?`Renames the saved client ${nm.old}, on all of their bookings.`:`${nm.old} stays in your clients. This booking changes to ${nm.now}.`};paint();
    o.addEventListener('click',e=>{const w=e.target.closest('[data-w]'),b=e.target.closest('[data-x]');if(w){who=w.dataset.w;paint();return}if(!b)return;o.remove();res(b.dataset.x==='yes'?who:b.dataset.x)});
    document.body.appendChild(o);o.firstElementChild.focus()})}
};
