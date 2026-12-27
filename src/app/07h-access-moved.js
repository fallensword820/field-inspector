/* ---------- Access has to be confirmed again when a booking moves (Jacob 2026-12-27) ----------
   "If that appointment changes time and or day, force confirm updated access details." Confirmed access counts for one day and time only:
   j.access.on = 'YYYY-MM-DD|HH:MM' it was confirmed for. When the booking is at another day or time, accOK (06) is false: half red on the calendar,
   back on the Still needed list, "Access?" on Google Calendar. It is worked out from the two times, not stored, so every way a booking moves is
   covered (form, dragging, Schedule, Google Calendar, another device, a pickup that follows its job), and moving it back or Undo confirms it again.
   Saving a moved booking asks (accAsk). "Not confirmed yet" is kept as j.access.later = the time it was answered for, so it asks once per move.
   Bookings from before this have no `on`: accStamp fills it in from the copy that was stored, just before a change is saved. */
const accKey=j=>(j.date||'')+'|'+(j.start||'');
/* Past bookings are left alone: correcting the time afterwards is not a move */
function accMoved(j){const a=j.access;if(!a||!a.how||!a.on||!(j.date>=today()))return false;const [d,s]=a.on.split('|');return d!==j.date||!!s&&s!==(j.start||'')}
/* the way in that was picked, also when it is no longer confirmed */
const accWas=j=>{const a=j.access||{},x=AB.get('acc',a.how);return x?x.name:a.l||'Other'};
const accWhen=k=>{const [d,s]=k.split('|');return shortDay(d)+(s?' at '+t12(s):'')};
/* o = the stored copy (none for a new booking), n = the copy being saved */
function accStamp(o,n){const a=n&&n.access;if(!a||!a.how||a.on||!n.date)return;const b=(o||{}).access||{};
  a.on=o&&b.how===a.how&&(b.at||0)===(a.at||0)?b.on||accKey(o):accKey(n)}
function accConfirm(j,how){const a=j.access=j.access||{};a.how=how;a.l=accWas(j);a.at=Date.now();delete a.later;
  /* a new booking has no time to move from until it is saved */
  if(S.jobNew&&S.job===j)delete a.on;else a.on=accKey(j)}
/* First lines of the Google Calendar event */
const accHead=j=>(accOK(j)?`ACCESS CONFIRMED: ${accLbl(j)}`:accMoved(j)?`ACCESS NOT CONFIRMED FOR THE NEW TIME\nFor ${accWhen(j.access.on)} it was: ${accWas(j)}`:'ACCESS NOT CONFIRMED YET')+(j.access&&j.access.note?'\n'+j.access.note:'');
const accPill=j=>j.status==='cancelled'?'':accOK(j)?'<span class="pill ok">Access confirmed</span>':`<span class="pill bad">${accMoved(j)?'Confirm access again':'Access not confirmed'}</span>`;
const accMvHTML=j=>j.status!=='cancelled'&&accMoved(j)?`<div class="banner"><b>The ${isPick(j)?'pickup':'booking'} moved, so confirm access again.</b><br>${esc(accWas(j))} was confirmed for ${esc(accWhen(j.access.on))}. It is now ${esc(accWhen(accKey(j)))}.
   <button type="button" class="btn primary" data-am="same" style="margin-top:8px;width:100%">&#10003; ${esc(accWas(j))} still works for the new time</button></div>`:'';
/* The Access card follows the date and time while they change, without redrawing the form */
let accShown='';const accState=j=>accMoved(j)?accKey(j):accOK(j)?'ok':'';
function accDraw(){const j=S.job,c=document.getElementById('jaccess');if(!c||!j||S.view!=='job'||accState(j)===accShown)return;accShown=accState(j);
  const p=document.getElementById('jaccst'),m=document.getElementById('jaccmv'),b=document.getElementById('jaccbt');if(p)p.innerHTML=accPill(j);if(m)m.innerHTML=accMvHTML(j);if(b&&!AB.editing('acc',j))b.innerHTML=AB.html('acc',j);needSoon()}
$app.addEventListener('input',accDraw);$app.addEventListener('change',accDraw);
$app.addEventListener('click',async e=>{if(!e.target.closest('[data-am="same"]')||!S.job)return;accConfirm(S.job,S.job.access.how);S.jobDirty=true;await rerender()});
/* Asks for the access details of the new time. '' = go back (nothing changed), 'ok' = confirmed, 'later' = saved as not confirmed */
const accNeedsAsk=j=>!isOff(j)&&!isWork(j)&&!j.hold&&j.status!=='cancelled'&&accMoved(j)&&j.access.later!==accKey(j);
function accAsk(j,back=true){return new Promise(res=>{const a=j.access,L=AB.live('acc'),o=document.createElement('div');let how=a.how;if(!L.some(x=>x.id===how))L.push({id:how,name:accWas(j)});
  o.className='overlay';o.innerHTML=`<div class="dialog accask" role="dialog" aria-modal="true" aria-label="Confirm access for the new time" tabindex="-1"><b>Confirm access for the new time</b>
    <div>The ${isPick(j)?'radon pickup':'booking'}${j.address?' at '+esc(j.address):''} moved.</div>
    <div class="accft"><span>Was</span><s>${esc(accWhen(a.on))}</s><span>Now</span><b>${esc(accWhen(accKey(j)))}</b></div>
    <div class="f fld"><span>How to get in</span><div class="seg" role="group" aria-label="How to get in">${L.map(x=>`<button type="button" data-h="${esc(x.id)}">${esc(x.name)}</button>`).join('')}</div></div>
    <label class="f">Access note<textarea id="aanote" rows="2" placeholder="Code, lockbox, showing time, gate…">${esc(a.note||'')}</textarea></label>
    <button type="button" class="btn primary" data-x="ok">&#10003; Access confirmed for the new time</button>
    <button type="button" class="btn" data-x="later">Not confirmed yet</button><div class="muted">Not confirmed yet saves the new time and keeps the booking half red until access is confirmed.</div>
    ${back?'<button type="button" class="linkbtn" data-x="">Go back without saving</button>':''}</div>`;
  const paint=()=>{for(const b of o.querySelectorAll('[data-h]')){const on=b.dataset.h===how;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)}};paint();
  o.addEventListener('click',e=>{const h=e.target.closest('[data-h]'),b=e.target.closest('[data-x]');if(h){how=h.dataset.h;paint();return}if(!b)return;const r=b.dataset.x;o.remove();
    if(r){a.note=o.querySelector('#aanote').value.trim();if(r==='ok')accConfirm(j,how);else a.later=accKey(j)}res(r)});
  document.body.appendChild(o);o.firstElementChild.focus()})}
