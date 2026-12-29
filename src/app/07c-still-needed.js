/* ---------- "Still needed" list on a booking (Jacob 2026-12-24) ----------
   What an upcoming booking is missing before inspection day: at the top of a saved job, at the bottom of a new booking (what is left to ask
   while the client is on the phone), and as one line under the job in the Schedule's lists. Tap one to open its card.
   NEEDS: k = key, l = label, c = card (data-ck), f = field to put the cursor in, at = id to scroll to instead, when(j) = does it apply, miss(j) = is it missing (a string = a better label).
   Which ones are checked for every booking: OFF.need {key:true/false} over the defaults here (off:1 = off until turned on).
   Not needed on one booking: j.needSkip {key:true}. Utilities: j.utils {how:'on'|'off', b, note, at}, see 07g. */
const NEEDS=(()=>{const t=x=>String(x??'').trim(),svc=j=>!j.visit||(j.services||[]).length>0;return [
  {k:'time',l:'Start time',c:'when',f:'start',miss:j=>!t(j.start)},
  {k:'insp',l:'Inspector',c:'when',when:()=>OFF.inspectors.length>0,miss:j=>!jIns(j).length},
  {k:'addr',l:'Address',c:'prop',f:'address',miss:j=>!t(j.address)},
  {k:'access',l:'Access confirmed',c:'access',miss:j=>accMoved(j)?'Access for the new time':!accOK(j)},
  {k:'code',l:'Door or lockbox code',c:'access',f:'access.note',when:j=>accOK(j)&&!!(AB.get('acc',j.access.how)||{}).ask,miss:j=>t(j.access.note)?false:j.access.how==='code'?true:`Code or note for ${accLbl(j)}`},
  {k:'utils',l:'Utilities on',c:'access',when:j=>svc(j)&&WSL.on('utils')&&(AB.live('ut').length>0||!!(j.utils||{}).how),miss:j=>(j.utils||{}).how==='on'?false:(j.utils||{}).how==='off'?'Utilities: '+abLow(AB.lbl('ut',j)):true},
  {k:'water',l:'Public water or private well',c:'access',at:'jwater',when:j=>svc(j)&&WSL.on('water')&&AB.live('water').length>0&&!j.reOf,miss:j=>!j.water},
  {k:'sewer',l:'Public sewer or septic',c:'access',at:'jsewer',when:j=>svc(j)&&WSL.on('sewer')&&AB.live('sewer').length>0&&!j.reOf,miss:j=>!j.sewer},
  {k:'client',l:'Client name',c:'client',f:'client.name',miss:j=>!t((j.client||{}).name)},
  {k:'phone',l:'Client phone',c:'client',f:'client.phone',miss:j=>!t((j.client||{}).phone)},
  {k:'email',l:'Client email',c:'client',f:'client.email',miss:j=>!t((j.client||{}).email)},
  {k:'agent',l:'Agent phone or email',c:'agent',f:'realtor.phone',when:j=>!!t((j.realtor||{}).name),miss:j=>!t(j.realtor.phone)&&!t(j.realtor.email)},
  {k:'svc',l:'Services',c:'svc',when:j=>!j.visit,miss:j=>!(j.services||[]).length},
  {k:'loan',l:'How they are buying',c:'svc',at:'jloan',when:j=>svc(j)&&WSL.on('loan')&&AB.live('loan').length>0&&!j.reOf,miss:j=>!j.loan},
  {k:'wdi',l:'Ask about a WDI',c:'svc',at:'jloan',miss:j=>WSL.open(j,'wdi')},
  {k:'well',l:'Ask about well water testing',c:'svc',at:'jloan',miss:j=>WSL.open(j,'well')},
  {k:'agree',l:'Signed agreement',c:'agree',when:j=>svc(j)&&!(S.jobNew&&S.job&&S.job.id===j.id),miss:j=>j.agree&&j.agree.at?false:j.esign?'Agreement sent, not signed yet':true},
  {k:'size',l:'Year built and square feet',c:'prop',f:'yearBuilt',off:1,miss:j=>!t(j.yearBuilt)||!t(j.sqft)},
  {k:'paid',l:'Payment',c:'pay',off:1,when:svc,miss:j=>jobDue(j)>0}]})();
const needOn=x=>{const v=(OFF.need||{})[x.k];return v===undefined?!x.off:!!v};
const needFor=j=>isJob(j)&&!j.hold&&j.status!=='cancelled'&&(!j.date||j.date>=today());
/* [{k,l,c,f,skip}]: everything missing, with the ones marked as not needed */
function needList(j){if(!needFor(j))return [];return NEEDS.filter(x=>needOn(x)&&(!x.when||x.when(j))).map(x=>{const m=x.miss(j);return m?{k:x.k,l:typeof m==='string'?m:x.l,c:x.c,f:x.f,skip:!!(j.needSkip||{})[x.k]}:null}).filter(Boolean)}
/* One line for the Schedule's lists */
function needLine(j){const L=needList(j).filter(x=>!x.skip);if(!L.length)return '';
  return `<div class="needline">Still needed: ${esc(L.slice(0,3).map(x=>x.l.toLowerCase()).join(', '))}${L.length>3?` +${L.length-3} more`:''}</div>`}
function needInner(j){const A=needList(j),L=A.filter(x=>!x.skip),K=A.filter(x=>x.skip),pick=S.needPick===j.id&&A.length>0;
  const n=j.date?Math.round((parseYmd(j.date)-parseYmd(today()))/864e5):9,soon=L.length&&!S.jobNew&&n<=1?`<span class="pill bad">${n?'Inspection is tomorrow':'Inspection is today'}</span>`:'';
  if(!A.length)return '<div class="needok">&#10003; Nothing is missing for this booking.</div>';
  const chip=x=>`<button type="button" class="qchip needc${x.skip?' skip':''}" data-nd="${pick?'skip':'go'}" data-k="${x.k}"${pick?` aria-pressed="${x.skip}"`:''}>${esc(x.l)}${pick?'':' &#8250;'}</button>`;
  return `<div class="row needh"><strong class="grow">${L.length?`Still needed (${L.length})`:'&#10003; Nothing else is needed'}</strong>${soon}</div>
   ${pick?'<div class="muted">Tap what this booking doesn\'t need. Tap it again to put it back.</div>':''}
   ${pick||L.length?`<div class="qchips">${(pick?A:L).map(chip).join('')}</div>`:''}
   ${!pick&&K.length?`<div class="muted">Not needed here: ${esc(K.map(x=>x.l.toLowerCase()).join(', '))}</div>`:''}
   <button type="button" class="linkbtn" data-nd="pick">${pick?'Done':K.length?'Change what is not needed':'Something here not needed?'}</button>`}
const needCard=j=>needFor(j)?`<div class="card need${needList(j).some(x=>!x.skip)?'':' done'}" id="jneed">${needInner(j)}</div>`:'';
/* Follows the form while typing, without redrawing it */
function needDraw(){const el=document.getElementById('jneed'),j=S.job;if(S.view!=='job'||!j)return;const h=needCard(j);
  if(el){if(h){const d=document.createElement('div');d.innerHTML=h;if(d.firstElementChild.outerHTML!==el.outerHTML)el.replaceWith(d.firstElementChild)}else el.remove()}
  else if(h&&!S.jobNew){const c=document.querySelector('main>.card[data-ck="when"]');if(c)c.insertAdjacentHTML('beforebegin',h)}}
let needT=null;const needSoon=()=>{if(S.view!=='job')return;clearTimeout(needT);needT=setTimeout(needDraw,150)};
$app.addEventListener('input',needSoon);$app.addEventListener('change',needSoon);
/* Utilities, on the Access card: asked at the same time as how to get in */
function utilsHTML(j){if(!isJob(j)||j.status==='cancelled'||!WSL.on('utils'))return '';const u=j.utils||{};if(!can('office')&&!AB.show('ut',j).length)return '';
  return `<div class="f fld" id="jutils"><span>Utilities (water, gas, electric)</span>${AB.html('ut',j)}
   ${u.how==='off'?`<label class="f">What is off, and who turns it on<input type="text" data-j="utils.note" value="${esc(u.note||'')}" placeholder="e.g. Gas off, agent is calling"></label>`:''}</div>`}
/* More > Booking and prices */
const needSetHTML=()=>`<div class="card" id="st-need"><b>Still needed list on bookings</b><div class="muted">Pick what every upcoming booking is checked for. On one booking you can still mark something as not needed.</div>
   <div class="qchips">${NEEDS.map(x=>`<button type="button" class="qchip${needOn(x)?' on':''}" data-nd="cfg" data-k="${x.k}" aria-pressed="${needOn(x)}">${esc(x.l)}</button>`).join('')}</div></div>`;
async function needGo(k){const j=S.job,x=NEEDS.find(y=>y.k===k);if(!x||!j)return;
  if(k==='code'&&!document.getElementById('jaccnote')){S.accNote=true;ckOpen().access=1;await rerender()}
  const c=document.querySelector(`main>.card[data-ck="${x.c}"]`);if(!c)return;
  if(c.classList.contains('min')){const h=c.querySelector('[data-ckh]');if(h)ckToggle(h)}
  /* the city line, square feet...: go to the first one of the card's fields that is empty */
  let el=k==='utils'||x.at?document.getElementById(x.at||'jutils'):x.f&&c.querySelector(`[data-j="${x.f}"]`);if(k==='size'&&has(j.yearBuilt))el=c.querySelector('[data-j="sqft"]')||el;
  if(el&&el.matches('input,textarea'))FLN.at(el).focus({preventScroll:true});
  if(el&&el!==c.querySelector('[data-j]'))el.scrollIntoView({block:'center'});else{c.style.scrollMarginTop='70px';c.scrollIntoView({block:'start'})}}
$app.addEventListener('click',async e=>{const b=e.target.closest('[data-nd]');if(!b)return;const a=b.dataset.nd,k=b.dataset.k,j=S.job;
  if(a==='cfg'){const x=NEEDS.find(y=>y.k===k);if(!x)return;OFF.need={...(OFF.need||{}),[k]:!needOn(x)};saveOffSoon();const on=needOn(x);b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);return}
  if(!j)return;
  if(a==='go')await needGo(k);
  else if(a==='pick'){S.needPick=S.needPick===j.id?'':j.id;needDraw()}
  else if(a==='skip'){const s={...(j.needSkip||{})};if(s[k])delete s[k];else s[k]=true;if(Object.keys(s).length)j.needSkip=s;else delete j.needSkip;S.jobDirty=true;needDraw()}
  else if(a==='utils'){const u={...(j.utils||{})},v=b.dataset.v,x=AB.get('ut',v);if(AB.cur('ut',j)===v){u.how='';delete u.b;delete u.l}else if(x){u.how=x.how==='on'?'on':'off';u.b=v;u.l=x.name}u.at=Date.now();j.utils=u;S.jobDirty=true;await rerender()}});
