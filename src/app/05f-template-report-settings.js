/* ---------- Report settings inside each template (Jacob 2026-12-31: "Each template is independent. Have these setting options in each template.") ----------
   Comment labels (t.lbls, helpers in 01), which labels start checked in the Summary (t.sumLbl) and overviews for inspection types (t.ovTypes) used to be
   shared by every template on a Report settings page. Until a template changes one of them it uses the old shared one (REP.labels, REP.sumLbl, REP.ovTypes),
   which nothing changes any more, and the first change gives it a copy of its own. So no report changed by itself, and no template was saved by the update.
   All of it is part of the open template (S.tpl): Save template keeps it, Undo takes it back, and it syncs with the template. Test: tests/template-report-settings.mjs */
const TRS={
  sum:t=>(t&&t.sumLbl)||REP.sumLbl||{},
  tplOf:async i=>i._tpl||(await DB.view('templates')).find(x=>x.name===i.templateName),
  /* the labels of an inspection = its template's */
  async lblsOf(i){if(!Array.isArray(REP.labels))await refreshMLbl();return labelsOf(await this.tplOf(i))},
  /* ---- Summary ---- */
  brk:n=>esc(n).replace(/\//g,'/<wbr>'),
  sumCard(t){const SL=this.sum(t),row=(k,name,st)=>`<div class="row" style="align-items:center;gap:8px;flex-wrap:wrap"><span class="grow" data-sumn="${esc(k)}" style="${st||''};padding:6px 8px;border-radius:8px;font-weight:600;min-width:min-content;overflow-wrap:break-word">${this.brk(name)}</span><div class="seg" role="group" style="display:flex;flex-direction:row;min-width:220px">${[['1','Checked'],['0','Unchecked']].map(([v,l])=>{const on=(SL[k]!==false)===(v==='1');return `<button type="button" class="${on?'on':''}" aria-pressed="${on}" data-a="sumlbl" data-k="${esc(k)}" data-v="${v}" style="flex:1">${l}</button>`}).join('')}</div></div>`;
    return `<details class="card cmts" data-det="tsum"${OPEN.has('tsum')?' open':''}><summary>Summary: which comments start checked</summary><div style="display:flex;flex-direction:column;gap:8px;margin-top:6px">
   <div class="muted">For this template only. On each report preview (View report), every comment in the summary has a checkbox. Here you choose how each label starts. You can still check or uncheck any comment on any inspection. Unchecked comments still print in their own section.</div>
   ${labelsOf(t).map(l=>row(l.k,l.name,styleCSS(l))).join('')}${row('none','Comments with no label','')}
   <div class="row" style="align-items:center;gap:8px"><span class="grow" style="padding:6px 8px;font-weight:600">&#9733; Standard (default) comments</span><span class="muted">Never in the summary</span></div></div></details>`},
  /* a label renamed in the box above shows its new name in the Summary list too */
  named(l){const e=document.querySelector(`[data-sumn="${CSS.escape(l.k)}"]`);if(e)e.innerHTML=this.brk(l.name)},
  /* only the two buttons change: a full redraw of a big template takes 2 s on a phone */
  setSum(b){const t=S.tpl,k=b.dataset.k,m={...this.sum(t)};if(b.dataset.v==='1')delete m[k];else m[k]=false;t.sumLbl=m;
    for(const x of b.parentElement.children){const on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)}},
  /* ---- Overviews for inspection types ---- */
  /* a service can be tied to a template (More > Prices): one tied to another template never makes a report from this one */
  mine:(t,id)=>{const x=((OFF.services||[]).find(y=>y.id===id)||{}).tpl;return !x||x===t.id},
  types(t){if(t&&Array.isArray(t.ovTypes))return t.ovTypes;const L=REP.ovTypes||[];return t?L.filter(a=>!(a.svcs||[]).length||a.svcs.some(id=>this.mine(t,id))):L},
  own(t){if(!Array.isArray(t.ovTypes))t.ovTypes=JSON.parse(JSON.stringify(this.types(t)));return t.ovTypes},
  typeCard(t){if(t.id===RE_TPL)return '';const L=this.types(t);
    return `<div id="ovtbox" style="display:flex;flex-direction:column;gap:8px;margin-top:8px;padding-top:10px;border-top:1px solid var(--line)"><b style="font-size:14px">Overviews for inspection types</b><div class="muted" style="margin-top:-4px">For when this template is used for different kinds of inspections (for example buyer's, pre-listing or new construction). A report gets this overview when its job has one of the chosen services. Leave a box blank to use the template's text above.</div>
  ${L.map((a,k)=>{const sv=(OFF.services||[]).filter(x=>this.mine(t,x.id)||(a.svcs||[]).includes(x.id));return `<div class="card" style="background:var(--surface-2)"><label class="f">Name<input type="text" data-ovt="${k}" data-ovf="name" value="${esc(a.name||'')}" placeholder="Pre-listing inspection"></label>
   <div class="f fld"><span>Use it for these services</span><div class="qchips">${sv.map(x=>`<button type="button" class="qchip${(a.svcs||[]).includes(x.id)?' on':''}" data-a="ovtsvc" data-ix="${k}" data-sid="${x.id}">${esc(x.name||'(no name)')}</button>`).join('')||'<span class="muted">Add services under More &gt; Booking and prices first.</span>'}</div>${(a.svcs||[]).length?'':'<div class="muted" style="color:var(--bad)">Pick at least one service, or no report will use it.</div>'}</div>
   <label class="f">Overview page title (blank = the template's title)<input type="text" data-ovt="${k}" data-ovf="title" value="${esc(a.title||'')}" placeholder="Pre-Listing Inspection Overview"></label>${LAL.titleBar(k,a.titleAl||'')}<div class="muted" style="margin-top:-4px">None picked = the same side as the template. Tap a picked one again to clear it.</div>
   ${ovBox(`ovt:${k}:intro`,'What a home inspection is (blank = the template\'s text)',LAL.rich(a.intro,a.introR))}
   ${ovBox(`ovt:${k}:walkthrough`,'Final walk-through note (blank = the template\'s text)',LAL.rich(a.walkthrough,a.walkthroughR))}
   <button type="button" class="btn danger" data-a="ovtdel" data-ix="${k}">Delete this overview</button></div>`}).join('')}
  <button type="button" class="btn" data-a="ovtadd">+ Add an overview for an inspection type</button></div>`},
  redraw(){const e=document.getElementById('ovtbox');if(e){e.outerHTML=this.typeCard(S.tpl);roleHide(document.getElementById('ovtbox'))}},
  async tap(a,b){const t=S.tpl;if(a==='ovtadd'){const o=ovFrom(t);this.own(t).push({id:'ov-'+uid(),name:'',svcs:[],title:'',intro:o.intro,...(LAL.styled(o.introR)?{introR:JSON.parse(JSON.stringify(o.introR))}:{}),walkthrough:''})}
    else{const L=this.own(t),x=L[+b.dataset.ix];if(!x)return;
      if(a==='ovtdel'){if(!(await ask(`Delete the overview "${x.name||'(no name)'}"? Reports from its services go back to the template's overview.`,'Delete')))return;L.splice(L.indexOf(x),1)}
      else{const sid=b.dataset.sid,on=(x.svcs||[]).includes(sid);for(const y of L)y.svcs=(y.svcs||[]).filter(z=>z!==sid);if(!on)x.svcs.push(sid)}}
    this.redraw();if(a==='ovtadd')toast('Added. Its text starts as a copy of this template\'s overview.')},
  /* Opens a template at one of its cards (det = data-det) */
  async open(id,det){await USES.flush();const t=await DB.get('templates',id);if(!t){toast('That template was deleted');return}S.tpl=t;await refreshMLbl();S.openCmt=null;OPEN.add(det);go('tpl');
    const sc=n=>{const el=document.querySelector(`[data-det="${det}"]`);if(el&&S.view==='tpl')el.scrollIntoView({block:'start'});else if(n)setTimeout(()=>sc(n-1),100)};setTimeout(()=>sc(30),50)}};
