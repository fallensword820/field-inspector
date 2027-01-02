/* ---------- "Needs attention" at the top of Home (Jacob 2026-12-30) ----------
   One line per kind with a count; a tap opens the list under it. Nothing is stored: every line is worked out from the records, so it clears itself.
   OFF.attn {off:{kind:true}, days, fold}: kinds left out, how many days ahead agreements and access are checked, and folding the reminder cards.
   KINDS: key, name, the permission a person needs to see it. get() returns [{html, ...}] rows. */
const ATTN={
  KINDS:[['lock','Changes to a locked month','analytics'],['web','Online bookings: call to confirm','schedule'],['req','New website requests','quotes'],['late','Past-due bills','pay'],['rel','Refunds to finish','pay'],['sign','Agreements not signed','schedule'],['acc','Access not confirmed','schedule'],['quote','Quotes to follow up','quotes'],
    ['call','Calls to make','clients'],['quiet','Agents gone quiet','clients'],['lic','Licenses and insurance','office']],
  NEED:{call:'ctf',quiet:'ctf',lic:'lic',web:'book',lock:'mlock'},
  cfg(){const c=OFF.attn||{};return {off:c.off||{},days:+c.days>0?+c.days:7,fold:!!c.fold}},
  has(k){return !this.NEED[k]||FEAT.on(this.NEED[k])},
  shows(k){const x=this.KINDS.find(y=>y[0]===k);return FEAT.on('attn')&&this.has(k)&&!this.cfg().off[k]&&can(x[2])},
  soon(j){return isJob(j)&&!j.hold&&j.status!=='cancelled'&&j.date>=today()&&j.date<=ymd(new Date(parseYmd(today()).getTime()+this.cfg().days*864e5+36e5))},
  li(act,t,sub,pill=''){return `<button type="button" class="li" ${act}><span class="grow"><span class="t">${t}</span><br><span class="muted">${sub}</span></span>${pill}</button>`},
  async rows(k,jobs){const jl=(L,pill)=>L.map(j=>this.li(`data-a="o-job" data-id="${esc(j.id)}"`,`${esc(shortDay(j.date))} · ${esc(t12(j.start))}`,esc([cNames(j)||'(no name)',j.address||'(no address)'].join(' · ')),pill?pill(j):''));
    if(k==='lock'){await LK.sync();return LK.waiting().map(h=>this.li('data-lk="list"',esc(h.title),esc(`${LK.names(h.ms)} · from ${LK.who(h)}`)))}
    if(k==='web')return WEB.waiting(jobs).map(j=>WEB.row(j));
    if(k==='req')return WREQ.fresh().map(r=>this.li('data-a="o-wreq"',esc(r.name||'(no name)'),esc([wrAgo(r.received),r.address||'',wrWhen(r)].filter(Boolean).join(' · '))));
    if(k==='late')return jobs.filter(pastDue).sort((a,b)=>daysLate(b)-daysLate(a)).map(j=>this.li(`data-a="o-job" data-id="${esc(j.id)}"`,`${money(jobDue(j))} · ${esc(cNames(j)||'(no name)')}`,`${esc(rcptNo(j))} · ${daysLate(j)} day${daysLate(j)===1?'':'s'} late · ${esc(j.address||'')}`,LK.paid(j)?'<span class="pill na">Payment waiting</span>':''));
    if(k==='rel')return RLS.rows(jobs).map(({j,r})=>this.li(`data-a="o-job" data-id="${esc(j.id)}"`,`${money(r.amt)} · ${esc(billTo(j,r.bid).name||'(no name)')}`,esc([r.sign?'Release signed. Record the refund as paid':r.esign?'Waiting for them to sign the release':'Release not signed yet',j.address].filter(Boolean).join(' · ')),r.sign?'<span class="pill ok">Signed</span>':''));
    if(k==='sign')return jl(jobs.filter(j=>this.soon(j)&&!(j.agree&&j.agree.at)&&!(j.visit&&!(j.services||[]).length)&&agIdsForJob(j).length).sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start)),j=>j.esign?'<span class="pill na">Link sent</span>':'');
    if(k==='acc')return jl(jobs.filter(j=>accWarn(j)&&(this.soon(j)||isPick(j)&&this.soon({...j,kind:''}))).sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start)),j=>isPick(j)?'<span class="pill na">Pickup</span>':'');
    if(k==='quote')return (await DB.view('quotes')).filter(q=>qState(q)==='follow').sort((a,b)=>qLast(a)-qLast(b)).map(q=>this.li(`data-a="q-open" data-id="${esc(q.id)}"`,`${money(jobTotal(q))} · ${esc((q.client||{}).name||'(no name)')}`,esc([q.no,q.address,qWhen(q)].filter(Boolean).join(' · '))));
    if(k==='call')return (await CTF.calls()).map(x=>CTF.row(x.k,x.r,'call'));
    if(k==='quiet')return (await CTF.quiet(jobs)).map(x=>CTF.row('realtors',x.r,'quiet',x));
    if(k==='lic')return LICR.due().map(x=>this.li('data-a="o-offset" data-st="st-lic"',esc(LICR.name(x)),esc(LICR.when(x)),`<span class="pill ${LICR.days(x)<0?'bad':'warn'}">${LICR.days(x)<0?'Expired':'Soon'}</span>`));
    return []},
  sum(k,L,jobs){return k==='late'?money(r2(jobs.filter(pastDue).reduce((s,j)=>s+jobDue(j),0))):''},
  RED:new Set(['late','lic','web']),
  async home(){if(!FEAT.on('attn'))return '';const jobs=await DB.view('jobs'),out=[];let n=0;
    for(const [k,t] of this.KINDS){if(!this.shows(k))continue;let L=[];try{L=await this.rows(k,jobs)}catch(e){console.warn('attention',k,e)}if(!L.length)continue;n+=L.length;
      const s=this.sum(k,L,jobs),id='attn-'+k,all=OPEN.has(id+'all');
      out.push(`<details class="attnk" data-det="${id}"${OPEN.has(id)?' open':''}><summary><span class="grow">${t}${s?` <span class="muted">${s}</span>`:''}</span><span class="pill ${this.RED.has(k)?'bad':'warn'}">${L.length}</span></summary><div class="list">${L.slice(0,all?1e9:8).join('')}</div>${L.length>8&&!all?`<button type="button" class="btn block" data-attnall="${id}all">Show all ${L.length}</button>`:''}</details>`)}
    return `<section class="hgrp attn" id="attn"><h2>Needs attention${n?` (${n})`:''}</h2>${out.join('')||'<div class="muted">&#10003; All caught up.</div>'}</section>`},
  /* the reminder cards on Home, folded to one line when that is ticked */
  fold(h){const n=(h.match(/class="banner/g)||[]).length;return !FEAT.on('attn')||!this.cfg().fold||!n?h:`<details class="card attnrem" data-det="attnrem"${OPEN.has('attnrem')?' open':''}><summary><b>Reminders (${n})</b></summary>${h}</details>`},
  setHTML(){const c=this.cfg();return `<div class="card" id="st-attn"><b>Needs attention list</b><div class="muted">Pick what goes on it. Each person sees only what their role can open.</div>
     ${this.KINDS.map(([k,t])=>`<label class="abck"><input type="checkbox" data-attn="${k}"${c.off[k]?'':' checked'}${this.has(k)?'':' disabled'}><span>${t}${this.has(k)?'':' <span class="muted">(that feature is off)</span>'}</span></label>`).join('')}
     <label class="f">Check agreements and access this many days ahead<input type="number" inputmode="numeric" min="1" max="60" data-attnset="days" value="${c.days}" style="width:110px"></label>
     <label class="abck"><input type="checkbox" data-attnset="fold"${c.fold?' checked':''}><span>Fold the reminder cards on Home into one line<span class="muted" style="display:block">Sync, no-signal setup, radon and mold reminders. Tap the line to open them.</span></span></label></div>`}};
$app.addEventListener('click',async e=>{const b=e.target.closest('[data-attnall]');if(!b)return;OPEN.add(b.dataset.attnall);await rerender()});
$app.addEventListener('change',async e=>{const t=e.target,d=t.dataset||{};if(!d.attn&&!d.attnset||!can('office'))return;const c=OFF.attn={...(OFF.attn||{})};
  if(d.attn){c.off={...(c.off||{})};if(t.checked)delete c.off[d.attn];else c.off[d.attn]=true}
  else if(d.attnset==='days')c.days=Math.min(60,Math.max(1,Math.round(+t.value)||7));else c.fold=t.checked;
  await saveOff();await rerender()});
