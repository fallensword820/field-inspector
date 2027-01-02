/* ---------- Is anything missing from the report? (Jacob 2027-01-02) ----------
   Proofread & edit, Word and PDF all ask this first. Something missing: a box lists it by section, and a tap on a line goes there. Nothing missing: it says so and goes on by itself.
   Same rules as the yellow sections (secStats): optional items, items and settings left out and "Photos not needed here" never count. */
/* Opens a section at one item, with a yellow frame around it for a moment */
function goItem(ix,id){S.sec=ix;go('sec');if(id)setTimeout(()=>{const el=document.getElementById('it_'+id);if(el){itFold(findItem(id),false);scrollTo(0,el.getBoundingClientRect().top+scrollY-(document.querySelector('.top')?.offsetHeight||56)-12);el.style.outline='3px solid var(--warn)';setTimeout(()=>el.style.outline='',2500)}},250);}
const RCHK={
  /* [{n: section or part of the report, L: what is missing, ix: section number, id: first item to look at, go: another screen}] */
  async list(i){await PHN.load(i);const D=await designOf(i),out=[],names=(L,max=4)=>L.slice(0,max).join(', ')+(L.length>max?` and ${L.length-max} more`:'');
    /* every empty setting that is not X'd (04u). A report that prints no property details (radon) needs only the first four. */
    const need=INFX.blank(i).map(f=>f.k).filter(k=>D.propAt!=='off'||['address','client','date','inspector'].includes(k));
    if(need.length)out.push({n:'Property and client',L:['Missing: '+need.map(INFX.name).join(', ')],go:'info',k:need[0]});
    if(!i.cover&&D.coverOn&&cvOf(D).some(x=>x.k==='photo'&&x.on))out.push({n:'Cover page',L:['No cover photo'],go:'insp'});
    if(RN.is(i)&&!(i.radon&&String(i.radon.epa||'').trim()))out.push({n:'Radon',L:['No radon monitor PDF or EPA average yet'],go:'insp'});
    i.sections.forEach((s,ix)=>{const q=secStats(s),ts=PHN.sec(s,i),L=[],un=[],np=[],ids=[];
      for(const it of prnSec(s).items){const empty=!itDone(it,ts);if(empty?!optAll(it,ts):lacksPhoto(s,it)){(empty?un:np).push(it.name);ids.push(it.id)}else if(!empty&&itMiss(it,s,ts).length)ids.push(it.id)}
      if(un.length)L.push('Nothing filled in: '+names(un));
      if(q.part.length)L.push('Still needed: '+names(q.part.map(p=>`${p.name} (${names(p.miss,2)})`)));
      if(np.length)L.push('Defect or Maintenance without a photo: '+names(np));
      if(q.noph)L.push('No photos');
      if(L.length)out.push({n:s.name,L,ix,id:ids[0]||''})});
    if(!(i.agreement&&i.agreement.signedAt))out.push({n:'Pre-inspection agreement',L:['Not signed'],go:'agree'});
    return out},
  GO:{proof:'Proofread anyway',word:'Make Word anyway',pdf:'Make PDF anyway'},
  /* '' = stay here, 'ok' = nothing is missing, 'any' = go on although something is missing */
  async run(i,k){if(document.querySelector('[data-rchk]'))return '';const L=await this.list(i);if(!L.length){if(k!=='proof')await this.fine();return 'ok'}
    return new Promise(res=>{const o=document.createElement('div'),n=L.length;o.className='overlay';o.dataset.rchk='';
      o.innerHTML=`<div class="dialog rchk" role="dialog" aria-modal="true" aria-label="Missing from this report"><b class="rchkt">&#9888; Missing in ${n} place${n===1?'':'s'}</b><div class="muted">Tap a line to go there.</div>
       <div class="rchkl">${L.map((x,j)=>`<button type="button" class="rchkb" data-j="${j}"><span class="grow"><b>${esc(x.n)}</b>${x.L.map(t=>`<span class="rchkm">${esc(t)}</span>`).join('')}</span><span aria-hidden="true">&#8250;</span></button>`).join('')}</div>
       <div class="row" style="flex-wrap:nowrap"><button type="button" class="btn grow" data-x="0">Go back</button><button type="button" class="btn primary grow" data-x="1">${this.GO[k]}</button></div></div>`;
      o.addEventListener('click',e=>{const b=e.target.closest('[data-x],[data-j]');if(!b&&e.target!==o)return;o.remove();res(b&&b.dataset.x==='1'?'any':'');
        const x=b&&L[b.dataset.j];if(!x)return;if(x.ix!=null)goItem(x.ix,x.id);else if(x.k)INFX.go(x.k);else if(x.go!==S.view)go(x.go)});
      document.body.appendChild(o);o.querySelector('[data-x="1"]').focus({preventScroll:true})})},
  /* Word and PDF: the message stays a moment before the report is made (a tap goes on at once); the print window would hide a toast */
  fine(){return new Promise(res=>{const o=document.createElement('div');o.className='overlay';o.dataset.rchk='';o.innerHTML='<div class="dialog rchkok" role="status"><b>&#10003; Nothing is missing</b><div class="muted">Making the report…</div></div>';
    const end=()=>{clearTimeout(t);o.remove();res()},t=setTimeout(end,1600);o.onclick=end;document.body.appendChild(o)})},
  toast(){toast('✓ Nothing is missing from this report');const t=document.querySelector('.toast:not(.undobar)');if(t)t.classList.add('tok')}};
