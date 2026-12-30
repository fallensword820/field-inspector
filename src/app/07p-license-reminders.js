/* ---------- License and insurance reminders (Jacob 2026-12-30) ----------
   OFF.lic [{id,name,who,no,due,note}]: a license, policy or certificate and the day it runs out. who = a person's id, '' = the company. OFF.licDays = how early to warn.
   Shown on the Needs attention list; when that list is off (or leaves this out), on a card of its own on Home. */
const LICR={
  IDEAS:['Home inspector license','E&O insurance','General liability insurance','Termite (WDI) license','Radon license'],
  all(){return Array.isArray(OFF.lic)?OFF.lic.filter(x=>x&&x.id):[]},
  soon(){return +OFF.licDays>0?+OFF.licDays:60},
  days(x){return x.due?Math.round((parseYmd(x.due)-parseYmd(today()))/864e5):null},
  name(x){const p=people2().find(y=>y.id===x.who);return [x.name||'License',p&&p.name].filter(Boolean).join(', ')},
  when(x){const n=this.days(x);return n===null?'No date':n<0?`Expired ${fmtDate(x.due)}`:n===0?'Runs out today':`Runs out in ${n} day${n===1?'':'s'} (${fmtDate(x.due)})`},
  due(){return FEAT.on('lic')?this.all().filter(x=>{const n=this.days(x);return n!==null&&n<=this.soon()}).sort((a,b)=>a.due.localeCompare(b.due)):[]},
  banner(){if(ATTN.shows('lic')||!can('office'))return '';const L=this.due();return L.length?`<div class="banner"><b>&#128203; Licenses and insurance</b>${L.map(x=>`<div>${esc(this.name(x))}: ${esc(this.when(x))}</div>`).join('')}<div class="row"><button type="button" class="btn small" data-a="o-offset" data-st="st-lic">Open</button></div></div>`:''},
  setHTML(){const L=this.all(),have=new Set(L.map(x=>x.name));return `<div class="card" id="st-lic"><b>Licenses and insurance</b><div class="muted">Add each one with the day it runs out. After you renew, change the date.</div>
     ${L.map(x=>{const n=this.days(x);return `<div class="tplsec" data-lic="${esc(x.id)}"><div class="row"><input type="text" class="grow" data-licf="name" value="${esc(x.name||'')}" placeholder="e.g. E&amp;O insurance" aria-label="Name" maxlength="60"><button type="button" class="mini" data-licx="${esc(x.id)}" data-x2="this one" title="Tap twice to remove" aria-label="Remove ${esc(x.name||'this one')}" style="color:var(--bad)">&times;</button></div>
      <div class="grid2"><label class="f">Runs out on<input type="date" data-licf="due" value="${esc(x.due||'')}"></label><label class="f">Whose<select data-licf="who"><option value="">The company</option>${people2().map(p=>`<option value="${esc(p.id)}"${p.id===x.who?' selected':''}>${esc(p.name||'(no name)')}</option>`).join('')}</select></label></div>
      <label class="f">Number or note (optional)<input type="text" data-licf="no" value="${esc(x.no||'')}" maxlength="80"></label>
      <div><span class="pill ${n===null?'na':n<0?'bad':n<=this.soon()?'warn':'ok'}">${esc(this.when(x))}</span></div></div>`}).join('')}
     <div class="qchips">${this.IDEAS.filter(n=>!have.has(n)).map(n=>`<button type="button" class="qchip add" data-licadd="${esc(n)}">+ ${esc(n)}</button>`).join('')}<button type="button" class="qchip add" data-licadd="">+ Other</button></div>
     <label class="f">Warn me this many days before<input type="number" inputmode="numeric" min="1" max="365" data-licdays value="${this.soon()}" style="width:110px"></label></div>`},
  async put(f){const L=this.all().map(x=>({...x}));OFF.lic=f(L)||L;await saveOff();await rerender()}};
$app.addEventListener('click',async e=>{const a=e.target.closest('[data-licadd]'),x=e.target.closest('[data-licx]');if(!a&&!x||!can('office'))return;
  if(x)await LICR.put(L=>L.filter(y=>y.id!==x.dataset.licx));
  else{const id='lic-'+uid();await LICR.put(L=>[...L,{id,name:a.dataset.licadd,who:'',no:'',due:''}]);const el=document.querySelector(`[data-lic="${id}"] [data-licf="${a.dataset.licadd?'due':'name'}"]`);if(el)el.focus()}});
$app.addEventListener('change',async e=>{const t=e.target,d=t.dataset||{};if(d.licf===undefined&&d.licdays===undefined||!can('office'))return;
  if(d.licdays!==undefined){OFF.licDays=Math.min(365,Math.max(1,Math.round(+t.value)||60));await saveOff();await rerender();return}
  const id=t.closest('[data-lic]').dataset.lic;await LICR.put(L=>{const x=L.find(y=>y.id===id);if(x)x[d.licf]=t.value.trim()})});
