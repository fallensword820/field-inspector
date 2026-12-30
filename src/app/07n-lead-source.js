/* ---------- How they found you (Jacob 2026-12-30) ----------
   Buttons on the Client card of a booking and a quote. The job or quote keeps the button's id in src; a quote's answer goes along to the booking.
   The buttons are the list 'src' in AB (07g): OFF.srcBtns, missing = the standard ones. The website form asks too (name="source", src/requests.gs). */
const LSRC={
  on(){return FEAT.on('src')},
  lbl(j){return j.src?AB.lbl('src',j):''},
  html(j){if(!this.on()||j.kind!=='quote'&&!isJob(j))return '';const L=AB.show('src',j);return L.length?`<div class="f fld" id="jsrc"><span>How did they find you?</span><div class="seg" role="group" aria-label="How did they find you">${L.map(x=>`<button type="button" class="${j.src===x.id?'on':''}" data-src="${esc(x.id)}" aria-pressed="${j.src===x.id}">${esc(x.name)}</button>`).join('')}</div></div>`:''},
  /* the words from the website form -> the button */
  find(w){w=String(w||'').trim().toLowerCase();const x=w&&AB.all('src').find(y=>y.name.trim().toLowerCase()===w);return x?x.id:''},
  /* Analytics: jobs and dollars for each answer */
  group(j,amt){return [[j.src||'none',j.src?this.lbl(j):'Not asked',amt]]},
  form(){const L=this.on()?AB.live('src'):[];return L.length?`  <label>How did you hear about us?<select name="source"><option value="">Pick one (optional)</option>${L.map(x=>`<option>${esc(x.name)}</option>`).join('')}</select></label>\n`:''},
  setHTML(){return `<div class="card" id="st-src"><b>How they found you</b>${AB.edit('src',true)}<div class="muted">To ask on your website too, copy the form and the setup script again in Google and automations > Website requests.</div></div>`}};
$app.addEventListener('click',async e=>{const b=e.target.closest('[data-src]'),j=S.job;if(!b||!j||!['job','quote'].includes(S.view))return;const v=b.dataset.src;if(j.src===v)delete j.src;else j.src=v;S.jobDirty=true;await rerender()});
