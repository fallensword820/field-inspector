/* ---------- Data plate words in comments (Jacob 2026-12-27) ----------
   A template comment can hold {serial}, {model}, {brand}, {size}, {type}, {year}, {made} and {age}. The data plate reader fills them in and picks the
   comment, with its own label, color and font, in place of the plain "Serial number: ..." line. Tapped by hand, the app fills in what it knows and asks for the rest.
   it.plate = {brand,model,serial,size,fuel,y,m}: what was last read or typed for this item. A pick made by the reader has p.plate, so reading again replaces it. */
/* [word, reader field it needs, what the button says] */
const PW=[['serial','serial','Serial number'],['model','model','Model number'],['brand','brand','Manufacturer'],['size','size','Size'],['type','fuel','Type (gas, electric)'],['year','age','Year made'],['made','age','Month and year made'],['age','age','Age on inspection day']];
const PW_RE=/\{(serial|model|brand|size|type|year|made|age)\}/gi;
const plateWords=t=>[...new Set((String(t||'').match(PW_RE)||[]).map(x=>x.slice(1,-1).toLowerCase()))];
const hasPlate=t=>plateWords(t).length>0;
/* The reader fields a comment needs (year, made and age all come from the date) */
const plateNeeds=t=>[...new Set(plateWords(t).map(w=>PW.find(x=>x[0]===w)[1]))];
const PLATE_LBL={serial:'serial number',model:'model number',brand:'manufacturer',size:'size',fuel:'type',age:'year made'};
const plateHas=(r,k)=>k==='age'?!!(r&&r.y):!!(r&&r[k]);
/* Ages are worked out for the day of the inspection */
const plateRef=()=>S.insp&&S.insp.info&&/^\d{4}-\d\d-\d\d$/.test(S.insp.info.date||'')?new Date(S.insp.info.date+'T12:00'):new Date();
const plateMade=r=>r.y?`${r.m?PLATE_MON[r.m-1]+' ':''}${r.y}`:'';
const plateVals=(r,ref)=>({serial:r.serial,model:r.model,brand:r.brand,size:r.size,type:r.fuel,year:r.y?String(r.y):'',made:plateMade(r),age:r.y?plateAge(r.y,r.m,ref):''});
/* Type and age are small letters inside a sentence, with a capital at its start or after a colon. gap = what to show for a missing one */
const fillPlate=(t,r,ref,gap='not known')=>{const v=plateVals(r||{},ref||plateRef());
  return String(t||'').replace(PW_RE,(m,w,at,all)=>{w=w.toLowerCase();const x=v[w]||(typeof gap==='function'?gap(w):gap);if(v[w]&&w!=='type'&&w!=='age')return x;
    const cap=/(^|[.!?:]\s)\s*$/.test(all.slice(0,at));return cap?x.charAt(0).toUpperCase()+x.slice(1):x.charAt(0).toLowerCase()+x.slice(1)})};
/* What is known for an item: a plain data plate line that was corrected by hand wins over what was read */
const plateKnown=it=>{const r={...((it&&it.plate)||{})};for(const k of ['serial','model','size']){const v=(((it&&it.msel)||{})['pl_'+k]||[])[0];if(v)r[k]=v}return r};
/* Asks for the missing ones. Resolves to the finished text, or null when cancelled */
function plateAsk(t,it){const r=plateKnown(it),miss=plateNeeds(t).filter(k=>!plateHas(r,k)),ref=plateRef();if(!miss.length)return Promise.resolve(fillPlate(t,r,ref));
  const kind=it&&plateKindOf(it)||'wh',yrs=[];for(let y=ref.getFullYear();y>=1965;y--)yrs.push(y);
  return new Promise(res=>{const o=document.createElement('div');o.className='overlay';
    o.innerHTML=`<form class="dialog pwask" role="dialog" aria-modal="true" aria-label="Fill in the data plate details"><b>Fill in the data plate details</b><div class="fillprev" data-pv></div>
     ${miss.map(k=>k==='age'?`<div class="grid2"><label class="f">Year made<select name="y"><option value="0">Not known</option>${yrs.map(y=>`<option>${y}</option>`).join('')}</select></label><label class="f">Month made<select name="m"><option value="0">Not known</option>${PLATE_MON.map((x,i)=>`<option value="${i+1}">${x}</option>`).join('')}</select></label></div>`
      :k==='fuel'?`<label class="f">Type<select name="fuel"><option value="">Not known</option>${(PLATE_TYPES[kind]||[]).map(x=>`<option>${esc(x)}</option>`).join('')}</select></label>`
      :`<label class="f">${esc(PLATE_LBL[k].charAt(0).toUpperCase()+PLATE_LBL[k].slice(1))}<input type="text" name="${k}" autocomplete="off" spellcheck="false"${k==='serial'||k==='model'?' autocapitalize="characters"':''}></label>`).join('')}
     <div class="muted" style="font-size:13px">Anything left empty prints as "not known".</div>
     <div class="row"><button type="button" class="btn grow" data-x>Cancel</button><button class="btn primary grow">Add comment</button></div></form>`;
    const F=o.querySelector('form'),E=F.elements,cur=()=>{const x={...r};for(const k of miss)if(k==='age'){x.y=+E.y.value;x.m=+E.m.value}else{const v=E[k].value.trim();x[k]=k==='serial'||k==='model'?v.toUpperCase():v}return x};
    const draw=()=>{o.querySelector('[data-pv]').innerHTML=esc(cmtShow(fillPlate(t,cur(),ref,()=>'\u0001'))).replace(/\u0001/g,'<b class="fillgap">___</b>')};
    F.addEventListener('input',draw);o.addEventListener('click',e=>{if(e.target===o||e.target.closest('[data-x]')){o.remove();res(null)}});
    F.addEventListener('submit',e=>{e.preventDefault();const x=cur();if(it)it.plate=x;o.remove();res(fillPlate(t,x,ref))});
    document.body.appendChild(o);draw();const f=o.querySelector('input');if(f)f.focus()})}
/* The comments the reader can fill: the template's, read live like the rest of the reader's settings, so one added after the inspection was started works too */
const plateCmts=(ti,it)=>{const L=x=>((x&&x.comments)||[]).map(cm).filter(c=>hasPlate(c.t)),a=L(ti);return a.length?a:L(it)};
/* What the check screen reads: the ticked fields, plus whatever the comments ask for */
const plateFields=cfg=>{const f={...(cfg.f||{})};for(const c of cfg.cmts||[])for(const k of plateNeeds(c.t))f[k]=true;return f};
/* Which comments get filled: [{c, miss, on, val}]. A comment is ticked when everything it needs was read, its option is picked, and it adds something a ticked one
   does not already say (★ first, then the one with the most in it), so "past its life at {age}" waits for Jacob's own tick. pick = his ticks: text -> true/false */
function plateFills(it,cfg,r,ref,steps,pick){const sec=secOfItem(it),keys=mgKeys(it),
    on=k=>{if(!keys.includes(k))return true;const [rid,...v]=k.split('|'),val=v.join('|'),S0=steps.filter(s=>rid==='m'?s.how==='btn'||s.how==='newbtn':s.rid===rid);if(val==='*')return S0.length>0||mgOn(it,k);
      return S0.some(s=>s.opt===val)||(mgOn(it,k)&&(rid==='m'||!S0.length))};
  const L=(cfg.cmts||[]).filter(c=>!c.mg||on(c.mg)).map(c=>{const need=plateNeeds(c.t),miss=need.filter(k=>!plateHas(r,k));return {c,need,miss,on:false,val:cmtShow(fillPlate(fillRoom(c.t,sec,it,c.mg),r,ref,w=>`{${w}}`))}}),got=new Set(),take=x=>{x.on=true;x.need.forEach(k=>got.add(k))};
  const full=L.filter(x=>!x.miss.length);for(const x of full)if(pick.get(x.c.t)===true)take(x);
  for(const x of full.filter(x=>!pick.has(x.c.t)).sort((a,b)=>(b.c.def?1:0)-(a.c.def?1:0)||b.need.length-a.need.length))if(x.need.some(k=>!got.has(k)))take(x);
  return L}
/* A plain line, or an age button, is left out when a comment already says it: "2019" and an age button would say it twice (Jacob 2026-12-28) */
const plateLinesLeft=(steps,said)=>steps.filter(s=>!(s.how==='line'||s.k==='age')||!said.has(s.k));
const plateSaid=fills=>new Set(fills.flatMap(x=>x.need));
/* Put the filled comments on the item. A second reading replaces what the first one put there. */
function platePutCmts(it,r,done){const known=k=>plateHas(r,k);it.picked=(it.picked||[]).filter(p=>!(p.plate&&plateNeeds(p.src).some(known))&&!done.some(({c})=>p.src===c.t));
  for(const {c,txt} of done){const mg=c.mg&&mgKeys(it).includes(c.mg)?c.mg:'';if(!(it.comments||[]).some(x=>cm(x).t===c.t))it.comments=[...(it.comments||[]),{...c}];
    it.picked.push({id:uid(),text:txt,src:c.t,plate:1,...(c.lead?{lead:true}:{}),...sty(c),...(mg?{mg}:{}),...(c.label?{label:c.label}:{})})}
  /* plain lines from an earlier reading that a comment now says */
  const said=new Set(done.flatMap(({c})=>plateNeeds(c.t)));for(const k of said){const id='pl_'+k;if(mrowsOf(it).some(x=>x.id===id)){it.mrows=mrowsOf(it).filter(x=>x.id!==id);if(it.msel)delete it.msel[id]}}}
