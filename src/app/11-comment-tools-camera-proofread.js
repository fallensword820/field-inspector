/* ---------- Actions ---------- */
async function rerender(){const y=scrollY;await render();scrollTo(0,y)}
const cmtOrder=()=>localGet('cmtorder')||'used';
const showUses=()=>localGet('showuses')!=='0';
/* Comments keep their place while an inspection is open (Jacob 2026-12-22): "Most used first" sorts by the counts from when it was opened, so checking
   a comment never moves it. go('insp') or go('new') clears this, so the next time the inspection opens it sorts by the new counts.
   A comment is known by its words and row, or by its own record once its words are edited. One added while open goes last. */
const CORD={id:null,items:new Map(),reset(){this.id=null;this.items.clear()},
  uses(it){const id=(S.insp||{}).id;if(this.id!==id){this.reset();this.id=id}
    const C=(it.comments||[]).map(cm),key=c=>(c.mg||'')+'\u0001'+c.t;let o=this.items.get(it.id);const first=!o;if(first)this.items.set(it.id,o={k:new Map(),r:new WeakMap()});
    return C.map(c=>{let u=o.r.get(c);if(u===undefined)u=o.k.get(key(c));if(u===undefined)u=first?c.uses||0:-1;o.r.set(c,u);o.k.set(key(c),u);return u})}};
function orderComments(it){const a=(it.comments||[]).map((c,i)=>[cm(c),i]);if(cmtOrder()==='used'){const U=CORD.uses(it);a.sort((x,y)=>U[y[1]]-U[x[1]]||x[1]-y[1])}return defFirst(a)}
/* Apply fn to the matching comment in this item's list, the inspection's template copy and the saved template.
   add=true creates it where missing. */
/* mg = where the comment is filed: tells apart two comments with the same words under different options (a linked room has other row ids, so the option name counts then) */
async function libApply(it,text,fn,add=false,mg){
  const base=srcSec(it);
  const mg0=mg,touch=(list,ti)=>{const mg=mg0===undefined?mg0:rowMg(it,ti,mg0);for(let i=0;i<list.length;i++)list[i]=cm(list[i]);const tw=list.filter(x=>x.t===text);let c=mg!==undefined&&tw.length>1?tw.find(x=>(x.mg||'')===mg)||tw.find(x=>x.mg&&mg&&mgVal0(x.mg)===mgVal0(mg)):tw[0];if(!c&&add){c={t:text,color:'',hl:'',uses:0};list.push(c)}if(c){fn(c);if(c.mg)c.mg=rowMg(it,ti,c.mg)}return !!c};
  const inSecs=secs=>{const ts=(secs||[]).find(x=>x.name===base);const ti=ts&&ts.items.find(x=>x.name===itemBase(it));return ti?[[secs,ti]]:[]};
  const t=(await DB.all('templates')).find(x=>x.name===S.insp.templateName),inT=t&&!t.locked?inSecs(t.sections):[],all=[[S.insp.sections,it],...inSecs(S.insp.library),...inT];
  /* A list shared by several rooms (11b): the change goes to the linked rooms, and this room's name is saved as {room} */
  if(add&&all.some(([,ti])=>shLinked(ti)))text=shToRoom(text,secOfItem(it));
  if(add&&shSib(all))text=shToItem(text,it);
  shAll(all,ti=>{ti.comments=ti.comments||[];touch(ti.comments,ti)});
  if(inT.length)await DB.put('templates',t);
  return text;
}
/* The ★ beside a comment on the inspection screen (Jacob 2026-12-22): makes it the default for its option, or turns that off. One default per option.
   Saved in this inspection and in its template (unless that is a locked master). Undo puts the old default, its look and the picks back. */
async function starDef(it,ci){const c={...cm(it.comments[ci])},id=it.id,slot=cSlot(it,c),on=!c.def;
  if(on&&hasChoice(c.t)){toast('This comment asks you to choose a word each time, so it can\'t be a default.');return}
  if(on&&hasPlate(c.t)){toast('This comment is filled in when you read the data plate, so it can\'t be a default.');return}
  const tp=(await DB.all('templates')).find(x=>x.name===S.insp.templateName),ds=tp&&tp.defStyle?defSty(tp.defStyle):null;
  const was=(it.comments||[]).map(cm).filter(x=>x.def&&cSlot(it,x)===slot).map(x=>({...x})),clear=async L=>{for(const x of L)await libApply(it,x.t,y=>{delete y.def},false,x.mg||'')};
  let added=null,gone=[];await clear(was);const setOn=()=>libApply(it,c.t,x=>{x.def=true;if(ds)Object.assign(x,ds)},false,c.mg||'');
  const setOff=async()=>{if(on)await libApply(it,c.t,x=>{delete x.def;if(ds){for(const k of Object.keys(ds))delete x[k];Object.assign(x,defSty(c))}},false,c.mg||'');for(const x of was)await libApply(it,x.t,y=>{y.def=true},false,x.mg||'')};
  if(on){await setOn();
    if((slotAll(slot)||mgOn(it,slot))&&!rowBusy(it,cRow(it,c))&&!naOn(it,cRow(it,c))){gone=(it.picked||[]).filter(p=>p.auto&&cSlot(it,p)===slot);it.picked=(it.picked||[]).filter(p=>!gone.includes(p));
      if(!it.picked.some(p=>(p.text===c.t||p.src===c.t)&&cRow(it,p)===cRow(it,c))){added=autoPk(ds?{...c,...ds}:c,secOfItem(it),it);it.picked.push(added)}}}
  await saveInsp();
  /* ↶ and ↷ also change the ★ in the template */
  const st=HIST.past[HIST.past.length-1];if(st){st.star=async back=>{it=findItem(id);if(!it)return;if(back)await setOff();else{await clear(was);if(on)await setOn()}};st.what=`${it.name}: ★ default ${on?'set':'off'}`;HIST.paint()}
  await rerender();
  /* say where it was saved: the template only counts when it really holds this comment */
  const base=srcSec(it),ts=tp&&tp.sections.find(x=>x.name===base),ti=ts&&ts.items.find(x=>x.name===itemBase(it)),has=!!ti&&(ti.comments||[]).some(x=>cm(x).t===c.t);
  const f=slotAll(slot)?'':' for '+mgVal0(slot),where=has&&!tp.locked?'Saved to the template too.':has?'In this report only: the template is locked.':'In this report only.';
  UNDO.show(`★ Default${f} ${on?'set':'off'}. ${where}`,async()=>{if(!st||!HIST.past.includes(st))throw new Error('open the inspection first');await HIST.go(true,st)})}
/* Save an inspection comment back to the template (Jacob 2026-12-19). pkOrig = the template comment a pick came from.
   The button shows when the text is not in the template: typed comments, and picks edited by hand (p.ed; fill-in picks only once edited). */
const pkOrig=(it,p)=>{const L=(it.comments||[]).map(cm);return (p.src&&L.find(c=>c.t===p.src))||L.find(c=>c.t===p.text)||null};
/* A filled-in data plate comment is never saved back, or this house's serial number would land in the template */
const pkShowTpl=(it,p)=>!hasPlate(p.src)&&!!String(p.text||'').trim()&&!(it.comments||[]).some(c=>cm(c).t===p.text)&&(!p.src||!!p.ed);
/* mode 'upd' replaces the original's text (keeps its style, label, row, star, use count); 'add' puts a new comment right after the original (or at the end).
   Updates every copy of the item in this inspection (Bedroom 2…), the inspection's template copy and the saved template. Returns the saved template or null. */
async function tplSaveCmt(it,p,txt,orig,mode){
  const base=srcSec(it),ib=itemBase(it),ot=orig&&orig.t;
  const fix=(list,ti)=>{for(let i=0;i<list.length;i++)list[i]=cm(list[i]);const mg=rowMg(it,ti,p.mg)||'',at=ot&&mg?list.findIndex(c=>c.t===ot&&c.mg===mg):-1,k=at>=0?at:ot?list.findIndex(c=>c.t===ot):-1,dup=list.some(c=>c.t===txt);
    if(mode==='upd'&&k>=0){if(dup)list.splice(k,1);else list[k].t=txt;return}
    if(dup)return;const n={...(k>=0?list[k]:{}),t:txt,...sty(p),uses:1};delete n.def;
    if(p.label)n.label=p.label;if(mg&&!n.mg)n.mg=mg;if(p.lead)n.lead=true;list.splice(k>=0?k+1:list.length,0,n)};
  const inSecs=secs=>{const L=[];for(const ts of secs||[])for(const ti of ts.items||[])if(itemBase(ti)===ib&&(ti.from?ti.from===base:ts.name===base||baseName(ts)===base))L.push([secs,ti]);return L};
  const t=(await DB.all('templates')).find(x=>x.name===S.insp.templateName),inT=t&&!t.locked?inSecs(t.sections):[],all=[...inSecs(S.insp.sections),...inSecs(S.insp.library),...inT];
  /* A list shared by several rooms (11b) keeps {room} in the template; this report keeps the room's real name */
  /* The same for {item} and {row} when the template's comment has them, or the list is shared with another item of the section (Front Porch, Back Porch) */
  if(/\{item\}/.test(ot)||shSib(all))txt=shToItem(txt,it);if(/\{row\}/.test(ot))txt=shToWord(txt,rowWord(it,p.mg),'{row}');
  if(all.some(([,ti])=>shLinked(ti)))txt=shToRoom(txt,secOfItem(it));
  shAll(all,ti=>{ti.comments=ti.comments||[];fix(ti.comments,ti)});
  if(mode==='upd')for(const s of S.insp.sections)for(const ti of s.items)if(all.some(([,x])=>x===ti)||shRel(S.insp.sections,it).some(x=>x.it===ti))for(const q of ti.picked||[])if(q!==p&&(q.src===ot||(!q.src&&q.text===ot))&&!(ti.comments||[]).some(c=>cm(c).t===ot&&(cm(c).mg||'')===(q.mg||'')))q.src=txt;
  p.text=fillRoom(txt,secOfItem(it),it,p.mg);delete p.src;delete p.ed;if(p.text!==txt)p.src=txt;
  if(inT.length){HIST.tpl=true;await DB.put('templates',t);return t}return null}
function tplSaveDlg(it,p){const orig=pkOrig(it,p);return new Promise(res=>{const o=document.createElement('div');o.className='overlay';
  o.innerHTML=`<form class="dialog"><b>Save to template: ${esc(itemBase(it))}</b>
   <label class="f">Comment<textarea rows="4" required style="font-weight:400">${esc(p.text)}</textarea></label>
   ${orig?`<div class="muted" style="font-size:14px">The template now says:<div class="ctext" style="margin-top:4px;padding:8px;border-radius:8px;border:1px solid var(--line);${styleCSS(orig)}">${esc(orig.t)}</div></div>`:''}
   <div class="muted" style="font-size:13px">Saves to the "${esc(S.insp.templateName||'')}" template, so every new inspection has it.${(()=>{const ls=(S.insp.library||[]).find(x=>x.name===srcSec(it)),li=ls&&(ls.items||[]).find(x=>itemBase(x)===itemBase(it)),P=li&&shLinked(li)?[...new Set(shRel(S.insp.library,li).filter(x=>shGoes(li,{mg:p.mg},x)).map(x=>x.s.name))]:[];return P.length?` This is shared, so the other ${P.length} linked section${P.length===1?' gets':'s get'} it too.`:''})()}</div>
   ${orig?`<button type="submit" class="btn primary block" data-m="upd">Update the template comment</button><button type="submit" class="btn block" data-m="add">Add as a new comment (keep both)</button>`:`<button type="submit" class="btn primary block" data-m="add">Add to template</button>`}
   <button type="button" class="btn block" data-x>Cancel</button></form>`;
  document.body.appendChild(o);const ta=o.querySelector('textarea');let m='add';o.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{m=b.dataset.m});
  o.querySelector('[data-x]').onclick=()=>{o.remove();res(null)};
  o.querySelector('form').onsubmit=ev=>{ev.preventDefault();const t=ta.value.trim();if(!t)return;o.remove();res({t,m,orig})}})}
/* Color & highlight picker. Resolves {color,hl,save} or null. size:false leaves out the text size and keeps the one it had (labels: Jacob 2027-01-02). */
function styleDialog(cur,{title='Style: font, size, bold, underline, color & highlight',saveLabel='',text='',bg=false,size=true}={}){return new Promise(res=>{let font=cur.font||'',bgc=cur.bg||'';
  let color=cur.color||'',hl=hlKey(cur.hl),bo=!!cur.b,un=!!cur.u,sz=szKey(cur.sz);const o=document.createElement('div');o.className='overlay';
  o.innerHTML=`<form class="dialog"><b>${esc(title)}</b>
   <div class="ctext" data-prev style="padding:8px;border-radius:8px;border:1px solid var(--line)">${esc(text||'Sample comment text')}</div>
   <div class="swrow"><button type="button" class="hlbtn" data-bold style="font-weight:800;min-width:64px">B Bold</button><button type="button" class="hlbtn" data-under style="text-decoration:underline;min-width:64px">U Underline</button></div>
   ${bg?`<div class="muted">Heading background (the bar behind the heading)</div>${palRow('bg','bg','',`<button type="button" class="hlbtn" data-bg="">Template color</button><button type="button" class="hlbtn" data-bg="none">None</button><button type="button" class="hlbtn" data-bg="blank" title="No heading at all: the section name is not printed and takes no space">Blank</button>`)}<div class="muted" data-blanknote style="font-size:12.5px" hidden>Blank: the section name is not printed and takes no space in the report. Use it when your own header photo shows the section.</div>`:''}
   ${FNT.btns(font)}
   ${size?`<div class="muted">Text size</div><div class="swrow">${Object.entries(SZ).map(([k,v])=>`<button type="button" class="hlbtn" data-sz="${k}" style="font-size:${Math.round(13*v.k)}px">${v.l}</button>`).join('')}</div>`:'<div class="muted">Text size is set in the template settings: Aa Text sizes, fonts and colors.</div>'}
   <div class="muted">Text color</div>${palRow('text','col','',`<button type="button" class="sw" style="background:var(--ink)" data-col="" aria-label="Default (black)" title="Default (black)"></button>`)}
   <div class="muted">Highlight</div>${palRow('hl','hl','',`<button type="button" class="hlbtn" data-hl="">None</button>`)}
   ${saveLabel?`<label class="row" style="gap:8px;font-size:14px"><input type="checkbox" id="stsave" checked> ${esc(saveLabel)}</label>`:''}
   <div class="row"><button type="button" class="btn grow" data-x>Cancel</button><button class="btn primary grow">Apply</button></div></form>`;
  document.body.appendChild(o);
  const paint=()=>{o.querySelector('[data-prev]').setAttribute('style','padding:8px;border-radius:8px;border:1px solid var(--line);'+styleCSS({color,hl,b:bo,u:un,sz:size?sz:'',font}));
    o.querySelectorAll('[data-sz]').forEach(x=>x.classList.toggle('on',x.dataset.sz===sz));o.querySelectorAll('[data-font]').forEach(x=>x.classList.toggle('on',x.dataset.font===font));
    if(bg){o.querySelectorAll('[data-bg]').forEach(x=>x.classList.toggle('on',x.dataset.bg===bgc));const pv=o.querySelector('[data-prev]');const c=bgc==='none'?null:bgc==='blank'?bg:(bgc||bg);o.querySelector('[data-blanknote]').hidden=bgc!=='blank';pv.style.opacity=bgc==='blank'?'.35':'';pv.style.textDecoration=bgc==='blank'?'line-through':'';
      pv.style.background=c?'#'+c:'';if(!color)pv.style.color=c&&!isLight(c)?'#fff':'';}
    o.querySelector('[data-bold]').classList.toggle('on',bo);o.querySelector('[data-under]').classList.toggle('on',un);
    o.querySelectorAll('[data-col]').forEach(x=>x.classList.toggle('on',x.dataset.col===color));o.querySelectorAll('[data-hl]').forEach(x=>x.classList.toggle('on',x.dataset.hl===hl))};paint();
  o.addEventListener('click',e=>{const c=e.target.closest('[data-col]');if(c){color=c.dataset.col;paint()}const h=e.target.closest('[data-hl]');if(h){hl=h.dataset.hl;paint()}
    const z=e.target.closest('[data-sz]');if(z){sz=z.dataset.sz;paint()}const fo=e.target.closest('[data-font]');if(fo){font=fo.dataset.font;paint()}const bb=e.target.closest('[data-bg]');if(bb){bgc=bb.dataset.bg;paint()}if(e.target.closest('[data-bold]')){bo=!bo;paint()}if(e.target.closest('[data-under]')){un=!un;paint()}
    if(e.target.closest('[data-x]')){o.remove();res(null)}});
  o.querySelector('form').onsubmit=e=>{e.preventDefault();const sv=o.querySelector('#stsave');o.remove();res({color,hl,b:bo,u:un,sz,font,...(bg?{bg:bgc}:{}),save:!!(sv&&sv.checked)})};
})}
/* Section photos (Jacob 2026-12-16): any number of photos for the section itself (s.photos), handled through a stand-in item 'sp-<section id>'
   so the camera, gallery, markup, move and remove work exactly as on items. They print in a grid at the end of the section. */
const secPhItem=s=>({id:'sp-'+s.id,name:'Section photos',secph:true,get photos(){return s.photos||(s.photos=[])},set photos(v){s.photos=v}});
function findItem(id){if(String(id).startsWith('sp-')){const s=S.insp.sections.find(x=>'sp-'+x.id===id);if(s)return secPhItem(s)}for(const s of S.insp.sections)for(const it of s.items)if(it.id===id)return it}
/* Pick the rooms before starting (Jacob 2026-12-14): one screen with a count per area (0 leaves it out, 2+ adds Bedroom 1, Bedroom 2...).
   Foundation buttons set Basement / Crawl Space. Counts are remembered per template; areas left out can still be added later. Returns {sections,foundation} or null. */
/* Duplex / triplex (Jacob 2026-12-14): Units 1-4. With 2+, each area is Shared (one copy: roof, exterior...) or Each unit (Unit A - Kitchen, Unit B - Kitchen).
   Shared areas come first, then each unit's areas. The Shared / Each unit choice is remembered per template. */
const UNIT_L='ABCD';const SHARED_DEF=['Grounds','Deck, Stoops & Steps','Exterior','Roof','Detached Garage'];
const SECPICK_OFF=['Boiler','Detached Garage','Media Room','Bonus Room','Loft','Office','Sun Room','Front Room'];
const FOUND_SECS=[['Basement',{Basement:1,'Crawl Space':0}],['Crawlspace',{Basement:0,'Crawl Space':1}],['Basement & crawlspace',{Basement:1,'Crawl Space':1}],['Slab',{Basement:0,'Crawl Space':0}]];
function foundCounts(f){f=String(f||'').toLowerCase();if(!f)return null;const b=/basement/.test(f),c=/crawl/.test(f);return {Basement:b?1:0,'Crawl Space':c?1:0}}
/* Saved houses (Jacob 2026-12-27: a common house, then several by name: Ranch, Two-story, Duplex...). Each keeps the counts, foundation and units on
   the template (t.houses, so they sync). New inspections start with the starred one (t.houseDef). One unusual house never changes them: the last counts
   used (secpick:) only count while nothing is saved. Areas are found by id first, so renaming one keeps its count. What the booking says about
   foundation or a duplex wins. t.house is the starred house again, as first saved before houses had names: it is read when t.houses is missing. */
const HOUSES={
  of:t=>t.houses||(t.house?[{id:'common',name:'Common house',...t.house}]:[]),
  def(t){const L=this.of(t);return L.find(h=>h.id===t.houseDef)||L[0]||null},
  /* change the list (fn gets it and the template) on the newest copy of the template; true when saved */
  async put(t,fn){try{const tt=await DB.get('templates',t.id);if(!tt)throw new Error('The template was deleted');tt.houses=JSON.parse(JSON.stringify(this.of(tt)));fn(tt.houses,tt);
      const d=this.def(tt);if(d){tt.houseDef=d.id;tt.house={areas:d.areas,foundation:d.foundation,units:d.units}}else{delete tt.houseDef;delete tt.house}
      tt.updatedAt=Date.now();await DB.put('templates',tt);for(const k of ['houses','houseDef','house'])if(tt[k]===undefined)delete t[k];else t[k]=tt[k];return true}
    catch(e){toast('Not saved: '+(e.message||e));return false}},
  /* Save, star, rename, replace and remove. scr() = the numbers on the screen. Resolves to the id of a house just saved from the screen, or null. */
  dialog(t,scr){return new Promise(res=>{const o=document.createElement('div');o.className='overlay';let last=null;
    const taken=(n,id)=>this.of(t).find(h=>h.id!==id&&h.name.trim().toLowerCase()===n.toLowerCase()),close=()=>{o.remove();res(last)};
    const draw=()=>{const L=this.of(t),d=this.def(t);o.innerHTML=`<form class="dialog hsdlg" role="dialog" aria-modal="true"><b style="font-size:18px">Your houses</b>
      <label class="f">Save what is on the screen as<span class="row hsnew"><input type="text" id="hs_new" maxlength="40" autocomplete="off" placeholder="Ranch, Two-story, Duplex&hellip;"><button class="btn primary">Save</button></span></label>
      ${L.length?`<div class="muted">New inspections start with the &#9733; house. Tap a name to change it.</div><div class="hslist">${L.map(h=>`<div class="row hsrow"><button type="button" class="mini hsstar${h===d?' on':''}" data-star="${esc(h.id)}" aria-pressed="${h===d}" aria-label="Start new inspections with ${esc(h.name)}">${h===d?'&#9733;':'&#9734;'}</button><input type="text" maxlength="40" value="${esc(h.name)}" data-hname="${esc(h.id)}" aria-label="House name"><button type="button" class="btn small" data-hupd="${esc(h.id)}" title="Replace its numbers with what is on the screen">Update</button><button type="button" class="mini" data-hrm="${esc(h.id)}" data-x2="${esc(h.name)}" aria-label="Remove ${esc(h.name)}">&times;</button></div>`).join('')}</div><div class="muted">Update puts the numbers on the screen into that house.</div>`:''}
      <button type="button" class="btn block" data-x>Done</button></form>`};
    draw();o.addEventListener('submit',async e=>{e.preventDefault();const n=o.querySelector('#hs_new').value.trim();if(!n){toast('Type a name first');o.querySelector('#hs_new').focus();return}
      const w=taken(n);if(w){if(await ask(`Replace "${w.name}" with what is on the screen now?`,'Replace',false))await upd(w.id);return}
      const h={id:uid(),name:n,...scr()};if(await this.put(t,L=>L.push(h))){last=h.id;toast(`"${n}" saved`);draw()}});
    const upd=async id=>{if(await this.put(t,L=>{const h=L.find(x=>x.id===id);if(h)Object.assign(h,scr())})){last=id;toast(`"${(this.of(t).find(h=>h.id===id)||{}).name}" updated`);draw()}};
    /* no redraw here: it would take the Done button away from under the finger */
    o.addEventListener('change',async e=>{const id=e.target.dataset.hname;if(!id)return;const n=e.target.value.trim(),h=this.of(t).find(x=>x.id===id);if(!h)return;
      if(!n||taken(n,id)){if(n)toast(`There already is a "${n}"`);e.target.value=h.name;return}await this.put(t,L=>{const x=L.find(y=>y.id===id);if(x)x.name=n})});
    o.addEventListener('click',async e=>{if(e.target===o)return close();const b=e.target.closest('button');if(!b)return;
      if(b.hasAttribute('data-x'))return close();
      if(b.dataset.star){if(await this.put(t,(L,tt)=>{tt.houseDef=b.dataset.star}))draw()}
      else if(b.dataset.hupd){const h=this.of(t).find(x=>x.id===b.dataset.hupd);if(h&&await ask(`Replace the numbers of "${h.name}" with what is on the screen now?`,'Replace',false))await upd(h.id)}
      else if(b.dataset.hrm){if(await this.put(t,L=>{const k=L.findIndex(x=>x.id===b.dataset.hrm);if(k>=0)L.splice(k,1)})){if(last===b.dataset.hrm)last=null;draw()}}});
    document.body.appendChild(o)})}};
function askSecs(t,info={}){const secs=t.sections||[];if(secs.length<6)return Promise.resolve({sections:secs.map(x=>newSection(x)),foundation:info.foundation||''});
  return new Promise(res=>{let mem={};try{mem=JSON.parse(localGet('secpick:'+t.id)||'{}')}catch(e){}
  const isM=t.id==='tpl-master'||t.masterId==='tpl-master';const cnt={};let shared=null;try{shared=JSON.parse(localGet('secshared:'+t.id)||'null')}catch(e){}
  if(!shared){shared={};for(const x of secs)shared[x.name]=SHARED_DEF.includes(x.name)}
  const ty=String(info.type||'').toLowerCase();let units=/fourplex|4-?plex/.test(ty)?4:/triplex|3-?plex/.test(ty)?3:/duplex/.test(ty)?2:1;
  const tyU=units,off=x=>isM&&SECPICK_OFF.includes(x.name)?0:1;let found='';
  const bookF=()=>{found=info.foundation||found;const fc=info.foundation&&foundCounts(found);if(fc)for(const k in fc)if(k in cnt)cnt[k]=fc[k]};
  /* tap = picked by hand: then a duplex house counts even when the booking says it is a single house */
  const useHouse=(h,tap)=>{for(const x of secs){const a=h.areas.find(y=>y.id&&y.id===x.id)||h.areas.find(y=>y.name===x.name);cnt[x.name]=a?a.n:off(x);if(a)shared[x.name]=!!a.sh}
    found=h.foundation||'';units=tyU>1||(ty&&!tap)?tyU:h.units||1;bookF()};
  /* the choices on screen, to tell whether they still are the picked house (cur) */
  const now=()=>JSON.stringify([secs.map(x=>[cnt[x.name],units>1&&!!shared[x.name]]),found,units]),scr=()=>({areas:secs.map(x=>({id:x.id||x.name,name:x.name,n:cnt[x.name],sh:!!shared[x.name]})),foundation:found,units});
  let cur=null,key=null;const pickHouse=(h,tap)=>{useHouse(h,tap);cur=h.id;key=now()};
  if(HOUSES.def(t))pickHouse(HOUSES.def(t));else{for(const x of secs)cnt[x.name]=x.name in mem?mem[x.name]:off(x);bookF()}
  const o=document.createElement('div');o.className='overlay';
  const draw=()=>{const HL=HOUSES.of(t),hd=HOUSES.def(t),same=now()===key,n=secs.reduce((a,x)=>a+(cnt[x.name]||0)*(units>1&&!shared[x.name]?units:1),0);
    o.innerHTML=`<div class="dialog secpick" role="dialog" aria-modal="true"><b style="font-size:18px">What does this house have?</b>
    <div class="muted">${HL.length?'Tap a house, then &minus; or + for what is different here.':'Tap &minus; or + for each area. 0 leaves it out. You can still add any area later.'}</div>
    ${HL.length||(can('templates')&&!info.test)?`<div class="sphouse">${HL.map(h=>`<button type="button" class="btn small${same&&h.id===cur?' on':''}" data-house="${esc(h.id)}" aria-pressed="${same&&h.id===cur}">${h===hd?'&#9733; ':''}${esc(h.name)}</button>`).join('')}${can('templates')&&!info.test?`<button type="button" class="btn small spsave" data-savehouse>${HL.length?'Save / edit':'Save this house'}</button>`:''}</div>`:''}
    ${secs.some(x=>x.name==='Basement'||x.name==='Crawl Space')?`<div class="muted" style="margin-top:4px">Foundation</div><div class="seg">${FOUND_SECS.map(([l])=>`<button type="button" class="${found===l?'on':''}" data-f="${esc(l)}">${esc(l)}</button>`).join('')}</div>`:''}
    <div class="muted" style="margin-top:4px">Units (duplex, triplex)</div><div class="seg">${[1,2,3,4].map(u=>`<button type="button" class="${units===u?'on':''}" data-units="${u}">${u===1?'1 (house)':u+' units'}</button>`).join('')}</div>
    ${units>1?`<div class="muted">Tap Shared or Each unit under an area. Each unit areas are named Unit A, Unit B${units>2?', Unit C':''}${units>3?', Unit D':''}.</div>`:''}
    <div class="splist">${secs.map((x,i)=>`<div class="sprow${cnt[x.name]?'':' off'}" style="--sc:${edCol(i)}"><span class="grow">${esc(x.name)}${units>1?`<br><button type="button" class="spsh${shared[x.name]?'':' each'}" data-sh="${i}">${shared[x.name]?'Shared':'Each unit'}</button>`:''}</span><button type="button" class="mini" data-d="${i}" aria-label="One less ${esc(x.name)}" ${cnt[x.name]?'':'disabled'}>&minus;</button><b class="spn">${cnt[x.name]}</b><button type="button" class="mini" data-u="${i}" aria-label="One more ${esc(x.name)}">+</button></div>`).join('')}</div>
    <div class="row"><button type="button" class="btn grow" data-x>Cancel</button><button type="button" class="btn primary grow" data-go ${n?'':'disabled'}>Start (${n} area${n===1?'':'s'})</button></div></div>`};
  draw();o.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b){if(e.target===o){o.remove();res(null)}return}
    if(b.hasAttribute('data-x')){o.remove();res(null);return}
    if(b.dataset.house){const h=HOUSES.of(t).find(x=>x.id===b.dataset.house);if(!h||(h.id===cur&&now()===key))return;
      if(key!==null&&now()!==key&&!(await askReset(`The areas, foundation and units on this screen change to "${h.name}".`,'What you changed here is replaced.','Yes, use it')))return;pickHouse(h,true)}
    else if(b.hasAttribute('data-savehouse')){const id=await HOUSES.dialog(t,scr);if(id){cur=id;key=now()}}
    else if(b.dataset.units){units=+b.dataset.units}
    else if(b.dataset.sh){const k=secs[+b.dataset.sh].name;shared[k]=!shared[k]}
    else if(b.dataset.f){found=b.dataset.f;const m=FOUND_SECS.find(([l])=>l===found)[1];for(const k in m)if(k in cnt)cnt[k]=m[k]}
    else if(b.dataset.d){const k=secs[+b.dataset.d].name;cnt[k]=Math.max(0,cnt[k]-1)}
    else if(b.dataset.u){const k=secs[+b.dataset.u].name;cnt[k]=Math.min(9,cnt[k]+1)}
    else if(b.hasAttribute('data-go')){if(!info.test){localSet('secpick:'+t.id,JSON.stringify(cnt));if(units>1)localSet('secshared:'+t.id,JSON.stringify(shared))}o.remove();const out=[];
      const add=(x,u)=>{const n=cnt[x.name]||0,pre=u?`Unit ${u} - `:'';for(let k=1;k<=n;k++){const ns=newSection(x,pre+x.name+(n>1?' '+k:''));if(u){ns.unit=u;for(const it of ns.items)for(const p of it.picked||[])if(p.src)p.text=fillRoom(p.src,ns,it,p.mg)}out.push(ns)}};
      if(units<2)for(const x of secs)add(x,'');
      else{for(const x of secs)if(shared[x.name])add(x,'');for(const u of UNIT_L.slice(0,units))for(const x of secs)if(!shared[x.name])add(x,u)}
      res({sections:out,foundation:found,units:units>1?[...UNIT_L.slice(0,units)]:null});return}
    const sc=o.querySelector('.splist').scrollTop;draw();o.querySelector('.splist').scrollTop=sc});
  document.body.appendChild(o)})}
/* Add another copy of a room/area (Kitchen -> Kitchen 2). Returns the new section's index. */
function addCopy(base,unit=''){
  unit=unit||'';const secs=S.insp.sections;const pre=unit?`Unit ${unit} - `:'';const same=secs.map((s,i)=>[s,i]).filter(([s])=>baseName(s)===base&&(s.unit||'')===unit);
  const lib=(S.insp.library||[]).find(s=>s.name===base);
  const src=lib||(same.length?{name:base,items:same[0][0].items.map(i=>({name:i.name,comments:i.comments,mats:i.mats,mrows:i.mrows,matName:i.matName,locs:i.locs,...(i.from?{from:i.from,base:i.base}:{})})),locs:same[0][0].locs}:{name:base,items:[]});
  if(same.length===1&&same[0][0].name===pre+base)renameSec(same[0][0],pre+base+' 1');
  let n=same.length+1;while(secs.some(s=>s.name===`${pre}${base} ${n}`))n++;
  const ns=newSection(src,same.length?`${pre}${base} ${n}`:pre+base);ns.base=base;if(unit){ns.unit=unit;for(const it of ns.items)for(const p of it.picked||[])if(p.src)p.text=fillRoom(p.src,ns,it,p.mg)}
  const lastU=unit?secs.map((s,i)=>[s,i]).filter(([s])=>s.unit===unit).pop():null;
  /* A room type not in the inspection yet (Detached Garage, Bonus Room…) goes where it sits in the template,
     right after the nearest section that comes before it in the template (Jacob 2026-12-17). Moving it with Edit sections still works. */
  let at=same.length?same[same.length-1][1]+1:null;
  if(at===null){const L=S.insp.library||[],li=n=>L.findIndex(x=>x.name===n),me=li(base);
    if(me>=0){const inU=secs.map((s,i)=>[s,i]).filter(([s])=>(s.unit||'')===unit);
      const prev=inU.filter(([s])=>{const k=li(baseName(s));return k>=0&&k<me}).pop();
      const next=inU.find(([s])=>li(baseName(s))>me);
      at=prev?prev[1]+1:next?next[1]:null;
      if(prev)while(at<secs.length&&(secs[at].unit||'')===unit&&baseName(secs[at])===baseName(prev[0]))at++}}
  if(at===null)at=lastU?lastU[1]+1:secs.length;
  secs.splice(at,0,ns);return at;
}
async function exportInspection(insp){
  const ids=[insp.cover,insp.agreement&&insp.agreement.sig,...insp.sections.flatMap(s=>[typeof s.hphoto==='string'?s.hphoto:null,...(s.photos||[]),...(s.refs||[]).map(r=>r.pid),...s.items.flatMap(it=>it.photos||[])]),...docPids(insp)].filter(Boolean);
  const photos={};for(const p of ids){const r=await DB.get('photos',p);if(r)photos[p]=await photoOut(r)}
  const name=`${insp.info.date||today()} ${(insp.info.address||'inspection').replace(/[^\w\- ]+/g,'').trim()}.inspection.json`;
  await saveFile(name,{format:'field-inspector/inspection',version:1,exportedAt:new Date().toISOString(),inspection:insp,photos});
}

/* ---------- Hand off an inspection to another device over a cable (Jacob 2026-12-11) ----------
   Exterior on the phone, interior on the Surface: "Hand off" saves one file with the inspection, its photos and its job.
   The file is copied over the USB-C cable (the phone shows up as a drive in Windows) and opened on the other device.
   The device that handed it off keeps a read-only copy (insp.handoff.state 'out'), so the two copies can't drift apart.
   "Hand back" does the same in the other direction. Each hand-off has a number (n); an older file never overwrites newer work,
   and if both copies were changed anyway, both are kept and the inspection asks which one to keep. */
const HO_VIEWS=['insp','sec','info','agree','docs'];
const HO_OK=new Set(['ifold','ifoldall','pkfold','pkfoldall','loctog','back','home','menu','sec','info','agree','docs','report','word','pdf','export','ho-out','ho-open','ho-unlock','ho-again','mfgo','cfopen','cfkeep','barmenu','hdtog','syncnow','o-sync','slightoff','photo','viewphoto','zoom']);
const hoOut=i=>!!(i&&i.handoff&&i.handoff.state==='out');
const hoWhen=t=>new Date(t).toLocaleString([],{weekday:'short',hour:'numeric',minute:'2-digit'});
const hoDevName=()=>{const m=WHO(),ua=navigator.userAgent;return (m&&m!=='Unnamed device'?m+"'s ":'')+(/Android|iPhone/i.test(ua)?'phone':/Windows/i.test(ua)?'Windows tablet or PC':'computer')};
async function hoFile(insp,h){
  const ids=[insp.cover,insp.agreement&&insp.agreement.sig,...insp.sections.flatMap(s=>[typeof s.hphoto==='string'?s.hphoto:null,s.hpL,s.hpR,...(s.photos||[]),...(s.refs||[]).map(r=>r.pid),...s.items.flatMap(it=>it.photos||[])]),...docPids(insp)].filter(x=>typeof x==='string');
  const photos={};for(const p of ids){const r=await DB.get('photos',p);if(r)photos[p]=await photoOut(r)}
  const job=insp.jobId?await DB.get('jobs',insp.jobId):null;
  const name=`${insp.info.date||today()} ${(insp.info.address||'inspection').replace(/[^\w\- ]+/g,'').trim()} hand-off ${h.n}.inspection.json`;
  /* Straight to the Download folder (not the share sheet), where Windows finds it over the cable */
  await saveBlob(name,new Blob([JSON.stringify({format:'field-inspector/inspection',version:1,exportedAt:new Date().toISOString(),handoff:h,inspection:{...insp,handoff:{...h,state:'in'}},photos,job})],{type:'application/json'}),'application/json',true);
  return Object.keys(photos).length}
/* Hand off (or hand back): save the file, then lock this copy */
async function hoSend(){const i=S.insp;if(!i)return;await saveInsp();const back=i.handoff&&i.handoff.state==='in';
  if(!(await ask(`${back?'Hand this inspection back':'Hand this inspection off'} to your other device?\n\n1. This saves one file with the inspection and all its photos${i.jobId?' and the job':''}.\n2. Plug the phone into the Surface with the USB-C cable. On the phone, allow "File transfer". In Windows File Explorer, open the phone, then Download (or Internal storage > Download), and copy the file to the Surface.\n3. On the other device, open Field Inspector and tap "Open a file" on the home screen.\n\nThis copy becomes read-only so the two copies can't drift apart.`,back?'Save hand-back file':'Save hand-off file',false)))return;
  const h={hid:(i.handoff&&i.handoff.hid)||uid(),n:((i.handoff&&i.handoff.n)||0)+1,at:Date.now(),from:devId(),fromName:hoDevName()};
  toast('Making the file…');const np=await hoFile(i,h);
  i.handoff={...h,state:'out',u:i.updatedAt};await DB.put('inspections',i);
  toast(`File saved with ${np} photo${np===1?'':'s'}. Copy it to the other device and open it there.`);await rerender()}
/* Open a hand-off file (from the home screen's Open a file, or the button on a locked inspection) */
async function hoImport(d){const inc=d.inspection,h=d.handoff,ex=await DB.get('inspections',inc.id);
  const putJob=async()=>{const j=d.job;if(!j)return;const ej=await DB.get('jobs',j.id);if(!ej||(ej._u||0)<(j._u||0))await DB.put('jobs',j)};
  const fin=async(rec,msg)=>{await d.putPhotos(d.photos);await putJob();await DB.put('inspections',rec);toast(msg)};
  if(!ex){await fin(inc,`Inspection received from ${h.fromName||'your other device'}. When you're done here, tap Hand back.`);return}
  const eh=ex.handoff||{};
  if(eh.hid===h.hid&&(eh.n||0)>=h.n){
    if(eh.state==='out'&&eh.n===h.n){toast('That is the file this device sent. Open it on the other device.');return}
    if(sameRec({...ex,handoff:0},{...inc,handoff:0})){toast('This device already has that hand-off. Nothing changed.');return}
    toast(`That file is an older hand-off (number ${h.n}). This device already has number ${eh.n}. Nothing changed.`);return}
  /* Normal hand back: this copy was locked and nothing changed since */
  if(eh.state==='out'&&ex.updatedAt<=(eh.u||ex.updatedAt)){await fin(inc,`Inspection is back from ${h.fromName||'your other device'} and unlocked here.`);return}
  /* An older copy that never took part in a hand-off (from a backup or an earlier PC file): the newer one wins, as with Save file for PC */
  if(!ex.handoff&&ex.updatedAt<=inc.updatedAt){await fin(inc,`Inspection received from ${h.fromName||'your other device'}. When you're done here, tap Hand back.`);return}
  /* Both copies were changed: never overwrite, keep both */
  if(sameRec({...ex,handoff:0},{...inc,handoff:0})){await fin(inc,'Inspection received.');return}
  await d.putPhotos(d.photos);await putJob();
  await DB.put('inspections',{...inc,id:inc.id+'-ho'+h.n,conflictOf:inc.id,conflictAt:h.at,handoff:undefined,updatedAt:Date.now()});
  if(hoOut(ex)){ex.handoff={...eh,state:'active'};await DB.put('inspections',ex)}
  toast('This inspection was changed on both devices. Both copies are kept; open it to compare and keep one.')}
/* Banner on a locked or received inspection */
function hoBanner(i){const h=i.handoff;if(!h||h.state==='active')return '';
  if(h.state==='out')return `<div class="banner hoban" style="display:flex;flex-direction:column;gap:8px;border-color:#6a3fa0;background:color-mix(in srgb,#6a3fa0 12%,var(--surface))"><b>&#128274; Handed off ${esc(hoWhen(h.at))}. Read-only on this device.</b>
   <div>The other device has the working copy, so the two can't drift apart. When it taps <b>Hand back</b>, copy that file here and open it.</div>
   <label class="btn small primary" style="text-align:center">Open the hand-back file<input type="file" id="hoFile" accept=".json,application/json" hidden></label>
   <div class="row" style="flex-wrap:wrap"><button class="btn small grow" data-a="ho-again">Save the hand-off file again</button><button class="btn small grow" data-a="ho-unlock">Unlock here anyway</button></div></div>`;
  return `<div class="banner hoban" style="display:flex;flex-direction:column;gap:6px"><b>Received from ${esc(h.fromName||'your other device')} ${esc(hoWhen(h.at))}.</b><div>Work here. When you're done, tap <b>Hand back</b> to send it back with all photos.</div><button class="btn small primary" data-a="ho-out">Hand back</button></div>`}
/* Read-only: after each render, turn off every field on a locked inspection's screens */
function hoLock(){if(!HO_VIEWS.includes(S.view)||!hoOut(S.insp))return;
  for(const el of $app.querySelectorAll('main input,main textarea,main select,main button,main [contenteditable]')){if(el.closest('.hoban'))continue;
    if(el.tagName==='BUTTON'){if(!HO_OK.has(el.dataset.a))el.disabled=true}else if(el.isContentEditable)el.contentEditable='false';else el.disabled=true}
  if(S.view!=='insp'&&!$app.querySelector('.hoban'))($app.querySelector('main')||$app).insertAdjacentHTML('afterbegin',`<div class="banner hoban"><b>&#128274; Read-only.</b> This inspection was handed off to another device ${esc(hoWhen(S.insp.handoff.at))}.</div>`)}
document.addEventListener('click',e=>{if(!HO_VIEWS.includes(S.view)||!hoOut(S.insp))return;const b=e.target.closest('[data-a]');if(!b||b.closest('.hoban'))return;
  if(!HO_OK.has(b.dataset.a)){e.stopPropagation();e.preventDefault();toast('Read-only: this inspection is on your other device. Hand it back first.')}},true);

/* ---------- Data plate reader (Jacob 2026-12-12) ----------
   Photo of a water heater, furnace or A/C data plate -> brand, model, serial, size and age, read on the device (Tesseract,
   bundled in vendor/ocr, works offline, no outside service). The age comes from a date printed on the plate, or else from
   the brand's serial number date code. Everything is shown to check and fix before it goes in the report. */
/* PLATE-PARSE START */
const PLATE_BRANDS=[['American Standard',/AMERICAN\s*STANDARD/],['A.O. Smith',/A\.?\s?O\.?\s?SMITH|\bAOSMITH\b/],['Bradford White',/BRADFORD|B\s*R\s*A\s*D\s*F\s*O\s*R\s*D/],['Rheem',/RHEEM/],['Ruud',/\bRUUD\b/],
  ['Richmond',/RICHMOND/],['State',/\bSTATE\s+(?:WATER|INDUSTRIES|SELECT|PROLINE|PREMIER)|STATE\s*WATER\s*HEATERS/],['Reliance',/RELIANCE/],['American',/AMERICAN\s+(?:WATER|PROLINE)/],['GE',/GENERAL\s+ELECTRIC|\bGE\s+(?:APPLIANCES|SMARTWATER)/],
  ['Whirlpool',/WHIRLPOOL/],['Kenmore',/KENMORE|\bSEARS\b/],['Rinnai',/RINNAI/],['Navien',/NAVIEN/],['Bosch',/BOSCH/],['Noritz',/NORITZ/],['Takagi',/TAKAGI/],['Lochinvar',/LOCHINVAR/],['John Wood',/JOHN\s*WOOD|\bGSW\b/],['US/Craftmaster',/CRAFTMASTER/],['Marathon',/MARATHON/],['EcoSmart',/ECOSMART/],
  ['Carrier',/CARRIER/],['Bryant',/BRYANT/],['Payne',/\bPAYNE\b/],['Trane',/\bTRANE\b/],['Lennox',/LENNOX/],['Goodman',/GOODMAN/],['Amana',/\bAMANA\b/],['Janitrol',/JANITROL/],['Daikin',/DAIKIN/],
  ['York',/\bYORK\b|JOHNSON\s+CONTROLS/],['Coleman',/COLEMAN/],['Luxaire',/LUXAIRE/],['Champion',/\bCHAMPION\b/],['Heil',/\bHEIL\b/],['TempStar',/TEMPSTAR/],['Comfortmaker',/COMFORTMAKER/],['Arcoaire',/ARCOAIRE/],['KeepRite',/KEEP\s*RITE/],['Day & Night',/DAY\s*(?:&|AND)\s*NIGHT/],['International Comfort',/INTERNATIONAL\s+COMFORT|COMFORT\s+PRODUCTS|LEWISBURG/],
  ['Ducane',/DUCANE/],['AirEase',/AIR\s*EASE/],['Concord',/CONCORD/],['Armstrong Air',/ARMSTRONG/],['Allied Air',/ALLIED\s+AIR/],['WeatherKing',/WEATHER\s*KING/],
  ['Frigidaire',/FRIGIDAIRE/],['Maytag',/MAYTAG/],['Nordyne',/NORDYNE|NORTEK/],['Intertherm',/INTERTHERM/],['Gibson',/GIBSON/],['Miller',/\bMILLER\b/],['Tappan',/TAPPAN/],['Westinghouse',/WESTINGHOUSE/],['Kelvinator',/KELVINATOR/],['Broan',/\bBROAN\b/],
  ['Weil-McLain',/WEIL.?MCLAIN/],['Burnham',/BURNHAM/],['Mitsubishi',/MITSUBISHI/],['Fujitsu',/FUJITSU/],['LG',/\bLG\s+ELECTRONICS/],['Ameristar',/AMERISTAR/]];
/* Model number starts that only one maker uses (used only when no brand name was read) */
const PLATE_MODEL_BRANDS=[['International Comfort',/^N[4-9X][A-Z]\d|^N[89]MP|^N9M|^N8M/]];
const PLATE_MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
const PLATE_ML='ABCDEFGHJKLM';/* month letters A=Jan ... M=Dec, no I (Bradford White, Lennox/Allied, A.O. Smith, State, Rinnai) */
const PLATE_YM='ABCDEFGHKLMN';/* York/Coleman/Luxaire month letters: no I or J, so K=Sep, N=Dec */
const PLATE_YY='ABCDEFGHJKLMNPRSTVWXY';/* York/Coleman/Luxaire year letters before Oct 2004: A=1971 or 1992, 21-year cycle */
const PLATE_TY={W:1983,X:1984,Y:1985,Z:1986,B:1987,C:1988,D:1989,E:1990,F:1991,G:1992,H:1993,J:1994,K:1995,L:1996,M:1997,N:1998,P:1999,R:2000,S:2001};/* Trane 1983-2001 */
/* Letters OCR mistakes for digits, only where a digit must be */
const pDig=s=>String(s).replace(/[OQD]/g,'0').replace(/[IL|]/g,'1').replace(/Z/g,'2').replace(/S/g,'5').replace(/B/g,'8').replace(/G/g,'6');
/* Digits OCR mistakes for letters, only where a letter must be (8 for B, 6 for G, 0 for D, 4 for A) */
const pLet=c=>({8:'B',6:'G',0:'D',4:'A'})[c]||c;
const pYY=(yy,now)=>{yy=+yy;const c=now.getFullYear()%100;return yy<=c?2000+yy:1900+yy};
const pWeekMon=w=>Math.min(12,Math.max(1,Math.ceil((+w)*12/52.18)));
const pWk=(w,y,now)=>{w=+w;return w>=1&&w<=53?{y:typeof y==='number'?y:pYY(y,now),m:pWeekMon(w)}:null};
const pMo=(m,y,now)=>{m=+m;return m>=1&&m<=12?{y:typeof y==='number'?y:pYY(y,now),m}:null};
const D4='[0-9OIL]';const rx=s=>new RegExp(s.replace(/#/g,D4));
/* Date codes, checked from published serial guides (building-center.org, Energy Trust, InspectAPedia, NACHI, PICKHVAC; Dec 2026).
   Each f returns one reading, a list of readings (the code can mean more than one date), or null. kinds: wh / heat / cool. They only choose between a brand's own codes (Rheem water heater or Rheem A/C). */
const HV=['heat','cool'],WH=['wh'],ALL=['wh','heat','cool'];
const PLATE_CODES=[
  {brands:['Rheem','Ruud','Richmond','GE','Marathon'],kinds:WH,how:'Rheem water heater serial: week and year follow the first letter (WWYY)',
    f:(s,now)=>{const m=s.match(/^(?:RH[A-Z]{2})?[A-Z](\d{2})(\d{2})\d{5}$/);return m&&pWk(m[1],m[2],now)}},
  /* Ten digits and no letter: the first one is often a letter read as a digit (Q421738706 -> 0421738706), which is another date. Both are offered, none is filled in */
  {brands:['Rheem','Ruud','Richmond','GE','Marathon'],kinds:WH,how:'Rheem water heater serial with its first letter read as a number: week and year (WWYY)',unsure:true,
    f:(s,now)=>{const m=s.match(/^\d(\d{2})(\d{2})\d{5}$/);return m&&pWk(m[1],m[2],now)}},
  {brands:['Rheem','Ruud','Richmond','GE','Marathon','Intertherm'],kinds:WH,how:'Rheem water heater serial: month and year are the first 4 digits (MMYY)',
    f:(s,now)=>{if(/^(?:RH[A-Z]{2})?[A-Z]\d{9}$/.test(s))return null;const m=s.match(rx('^[A-Z]{0,4}(##)(##)'));return m&&pMo(pDig(m[1]),pDig(m[2]),now)}},
  {brands:['Rheem','Ruud','WeatherKing','Richmond'],kinds:HV,how:'Rheem/Ruud serial: week and year follow the first letter (WWYY)',
    f:(s,now)=>{const m=s.match(rx('^[A-Z](##)(##)\\d{5,}$'));return m&&pWk(pDig(m[1]),pDig(m[2]),now)}},
  {brands:['Rheem','Ruud','WeatherKing','Richmond','Nordyne','Frigidaire','Maytag','Intertherm','Gibson','Miller','Tappan','Westinghouse','Kelvinator','Broan'],kinds:HV,how:'Rheem-style serial: week and year follow the factory letter (F, M, G, N or W) in the middle (WWYY)',
    f:(s,now)=>{const m=s.match(/^[A-Z0-9]{3,8}?[FMGNW](\d{2})(\d{2})\d{3,6}$/);return m&&pWk(m[1],m[2],now)}},
  {brands:['Rheem','Ruud','Richmond'],kinds:HV,how:'Older Rheem/Ruud serial: month and year are the first 4 digits (MMYY)',
    f:(s,now)=>{const m=s.match(/^(\d{2})(\d{2})[A-Z]\d{5}$/);return m&&pMo(m[1],m[2],now)}},
  {brands:['A.O. Smith','State','Reliance','American','Whirlpool','US/Craftmaster','Kenmore','EcoSmart'],kinds:ALL,how:'A.O. Smith / State / American serial (2008 and newer): year and week are the first 4 digits (YYWW)',
    f:(s,now)=>{const m=s.match(rx('^(##)(##)'));return m&&pWk(pDig(m[2]),pDig(m[1]),now)}},
  {brands:['A.O. Smith'],kinds:ALL,how:'Older A.O. Smith serial: the 2nd letter is the month, then a 2-digit year',
    f:(s,now)=>{const m=s.match(/^[A-Z]([A-HJ-M])(\d{2})/);return m&&pMo(PLATE_ML.indexOf(m[1])+1,m[2],now)}},
  {brands:['A.O. Smith','State','Reliance','Kenmore'],kinds:ALL,how:'Older A.O. Smith / State serial: a month letter, then a 2-digit year',
    f:(s,now)=>{const m=s.match(/^([A-HJ-M])(\d{2})/);return m&&pMo(PLATE_ML.indexOf(m[1])+1,m[2],now)}},
  {brands:['Bradford White','Lochinvar'],kinds:ALL,how:'Bradford White serial: 1st letter is the year, 2nd letter the month (the letters repeat every 20 years)',
    f:(s,now)=>{s=pLet(s[0])+pLet(s[1])+s.slice(2);const m=s.match(/^([A-HJ-NPSTW-Z])([A-HJ-M])/);if(!m)return null;const i='ABCDEFGHJKLMNPSTWXYZ'.indexOf(m[1]),mm=PLATE_ML.indexOf(m[2])+1;let y=2004+i;while(y>now.getFullYear()||(y===now.getFullYear()&&mm>now.getMonth()+1))y-=20;return [{y,m:mm},{y:y-20,m:mm}]}},
  {brands:['John Wood'],kinds:WH,how:'John Wood / GSW serial: year and month are the first 4 digits (YYMM)',
    f:(s,now)=>{const m=s.match(rx('^(##)(##)'));return m&&pMo(pDig(m[2]),pDig(m[1]),now)}},
  {brands:['Navien'],kinds:ALL,how:'Navien serial: positions 6-7 are the year, position 8 the month (X, Y, Z = Oct, Nov, Dec)',
    f:(s,now)=>{let m=s.match(/^[0-9A-Z]{4}(20\d{2})(\d{2})\d{2}/);if(m)return pMo(m[2],+m[1],now);m=s.match(/^[0-9A-Z]{5}(\d{2})([1-9XYZ])\d/);return m&&pMo('123456789XYZ'.indexOf(m[2])+1,m[1],now)}},
  {brands:['Rinnai'],kinds:ALL,how:'Rinnai serial (2009 and newer): 1st letter is the year (A = 2009), 2nd letter the month',
    f:(s,now)=>{const m=s.match(/^([A-HJ-NP-Z])([A-HJ-M])/);if(!m)return null;const y='ABCDEFGHJKLMNPQRSTUVWXYZ'.indexOf(m[1])+2009,mm=PLATE_ML.indexOf(m[2])+1;return m[1]<='H'?{y,m:mm}:[{y,m:mm,note:'Rinnai skips some year letters after H, so check this against the plate'}]}},
  {brands:['Rinnai'],kinds:ALL,how:'Older Rinnai serial (before 2009): year and month are the first 4 digits (YYMM)',
    f:(s,now)=>{const m=s.match(/^(\d{2})(\d{2})\d{2}/);return m&&+m[1]<=9?pMo(m[2],m[1],now):null}},
  {brands:['Carrier','Bryant','Payne','Day & Night'],kinds:ALL,how:'Carrier / Bryant / Payne serial: week and year are the first 4 digits (WWYY)',
    f:(s,now)=>{const m=s.match(rx('^(##)(##)[A-Z]'));return m&&pWk(pDig(m[1]),pDig(m[2]),now)}},
  {brands:['Heil','TempStar','Comfortmaker','Arcoaire','KeepRite','Day & Night','International Comfort'],kinds:HV,how:'Heil / Tempstar / Comfortmaker / International Comfort (ICP) serial: year and week follow the first letter (YYWW)',
    f:(s,now)=>{const m=s.match(rx('^[A-Z](##)(##)\\d'));return m&&pWk(pDig(m[2]),pDig(m[1]),now)}},
  {brands:['Trane','American Standard'],kinds:HV,how:'Trane / American Standard serial (2010 and newer): year and week are the first 4 digits (YYWW)',
    f:(s,now)=>{const m=s.match(rx('^(##)(##)[0-9A-Z]{6}$'));if(!m)return null;const yy=+pDig(m[1]);return yy>=10?pWk(pDig(m[2]),pDig(m[1]),now):null}},
  {brands:['Trane','American Standard'],kinds:HV,how:'Trane / American Standard serial (2002-2009): 1st digit is the year, then the week',
    f:(s,now)=>{const m=s.match(/^([2-9])(\d{2})[0-9A-Z]{6}$/);return m&&pWk(m[2],2000+ +m[1],now)}},
  {brands:['Trane','American Standard'],kinds:HV,how:'Trane / American Standard serial (1983-2001): the first letter is the year, then the week',
    f:(s,now)=>{const m=s.match(/^([B-HJ-NPRSW-Z])(\d{2})[0-9A-Z]{6}$/);return m&&PLATE_TY[m[1]]?pWk(m[2],PLATE_TY[m[1]],now):null}},
  {brands:['Lennox','Armstrong Air','Ducane','AirEase','Concord','Allied Air'],kinds:HV,how:'Lennox / Allied (Armstrong, Ducane, AirEase, Concord) serial: digits 3-4 are the year, then a letter for the month',
    f:(s,now)=>{let fix='';if(/^\d{10}$/.test(s)&&!/[A-HJ-M]/.test(s[4])&&/[A-HJ-M]/.test(pLet(s[4]))){fix=s.slice(0,4)+pLet(s[4])+s.slice(5);s=fix}const m=s.match(rx('^##(##)([A-HJ-M])'));const r=m&&pMo(PLATE_ML.indexOf(m[2])+1,pDig(m[1]),now);return r&&fix?{...r,fix,note:`Read the 5th character as ${fix[4]}`}:r}},
  {brands:['Ducane','AirEase','Armstrong Air','Concord','Allied Air'],kinds:HV,how:'Older all-number Ducane / Allied serial: digits 7-8 are the year, 9-10 the week',
    f:(s,now)=>{const m=s.match(/^\d{6}(\d{2})(\d{2})$/);return m&&pWk(m[2],m[1],now)}},
  {brands:['Goodman','Amana','Janitrol','Daikin'],kinds:HV,how:'Goodman / Amana / Janitrol / Daikin serial: year and month are the first 4 digits (YYMM)',
    f:(s,now)=>{const m=s.match(rx('^(##)(##)\\d{4,}'));return m&&pMo(pDig(m[2]),pDig(m[1]),now)}},
  {brands:['Daikin'],kinds:HV,how:'Daikin serial: characters 5-6 are the year, 7-8 the month',
    f:(s,now)=>{const m=s.match(/^[A-Z]{4}(\d{2})(\d{2})/);return m&&pMo(m[2],m[1],now)}},
  {brands:['York','Coleman','Luxaire','Champion'],kinds:HV,how:'York / Coleman / Luxaire serial (Oct 2004 and newer): 2nd and 4th digits are the year, the 3rd letter is the month',
    f:(s,now)=>{const m=s.match(/^[A-Z]([0-9OIL])([A-HK-N])([0-9OIL])\d{5,}/);return m&&pMo(PLATE_YM.indexOf(m[2])+1,pDig(m[1]+m[3]),now)}},
  {brands:['York','Coleman','Luxaire','Champion'],kinds:HV,how:'Older York / Coleman / Luxaire serial (before Oct 2004): 2nd letter is the month, 3rd letter the year (the letters repeat every 21 years)',
    f:(s,now)=>{const m=s.match(/^[A-Z]([A-HK-N])([A-HJ-NPRSTV-Y])[A-Z]?\d{4,}/);if(!m)return null;const mm=PLATE_YM.indexOf(m[1])+1,i=PLATE_YY.indexOf(m[2]);return [{y:1992+i,m:mm},{y:1971+i,m:mm}].filter(r=>r.y<2004||(r.y===2004&&mm<10))}},
  {brands:['Coleman','Luxaire'],kinds:HV,how:'All-number Coleman / Luxaire serial: year then month (1992-2004), or month then year (before 1992)',
    f:(s,now)=>{const m=s.match(/^(\d{2})(\d{2})\d{4,}$/);if(!m)return null;const a=+m[1]<=12?pMo(m[1],m[2],now):null,b=pMo(m[2],m[1],now);const L=[];if(b&&b.y>=1992&&b.y<=2004)L.push(b);if(a&&a.y<1992)L.push(a);return L.length?L:null}},
  {brands:['Nordyne','Frigidaire','Maytag','Intertherm','Gibson','Miller','Tappan','Westinghouse','Kelvinator','Broan'],kinds:HV,how:'Nordyne-family serial (Frigidaire, Gibson, Intertherm, Maytag, Miller, Tappan, Westinghouse): after the first 3 letters, year then month (YYMM)',
    f:(s,now)=>{const m=s.match(/^[A-Z]{3}(\d{2})(\d{2})\d/);return m&&pMo(m[2],m[1],now)}},
  {brands:['Mitsubishi'],kinds:HV,how:'Mitsubishi serial: 1st digit is the last digit of the (April-to-March) year, 2nd the month (X, Y, Z = Oct, Nov, Dec); the decade is not in the code',
    f:(s,now)=>{const m=s.match(/^(\d)([1-9XYZ])/);if(!m)return null;const mm='123456789XYZ'.indexOf(m[2])+1;let y=now.getFullYear()-(now.getFullYear()%10)+ +m[1]+(mm<=3?1:0);while(y>now.getFullYear()||(y===now.getFullYear()&&mm>now.getMonth()+1))y-=10;return [{y,m:mm},{y:y-10,m:mm}]}}
];
/* A month word as the reader saw it: digits it mistook for letters are put back ("0CT" = OCT). loose: one wrong letter is forgiven when only one month fits ("WAR" = MAR). 0 = not a month */
const PLATE_MN=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
function plateMonth(w,loose){w=String(w).slice(0,3);if(w.replace(/[^A-Z]/g,'').length<2)return 0;w=w.replace(/0/g,'O').replace(/1/g,'I').replace(/5/g,'S').replace(/8/g,'B').replace(/4/g,'A');const i=PLATE_MN.indexOf(w)+1;if(i||!loose)return i;
  const near=PLATE_MN.map((x,k)=>[k+1,[0,1,2].filter(j=>x[j]!==w[j]).length]).filter(x=>x[1]===1);return near.length===1?near[0][0]:0}
/* A date as it is printed: 18OCT2017, OCT 18 2017, OCT 2017, 10/18/2017, 2017-10-18, 2017/10, 10/2017, 10/17. at = only at the very start of the text (right after its label). Returns {y,m} or null */
function plateDateIn(t,now,{at,loose}={}){t=String(t||'').toUpperCase();const ok=(y,m)=>{y=String(y).length===2?pYY(y,now):+y;return m>=1&&m<=12&&y>=1965&&(y<now.getFullYear()||(y===now.getFullYear()&&m<=now.getMonth()+1))?{y,m:+m}:null};
  const S='[\\s.,\\-\\/]*',Y4='(?:19|20)\\d{2}',W='([A-Z0-9]{3})',D='(3[01]|[12]\\d|0?[1-9])',mon=w=>plateMonth(w,loose);
  for(const [x,f] of [[`${D}${S}${W}[A-Z]*${S}(${Y4})(?!\\d)`,m=>ok(m[3],mon(m[2]))],[`([A-Z][A-Z0-9]{2})[A-Z]*${S}${D}(?:ST|ND|RD|TH)?[\\s.,\\-\\/]+(${Y4})(?!\\d)`,m=>ok(m[3],mon(m[1]))],[`${W}[A-Z]*${S}(${Y4})(?!\\d)`,m=>ok(m[2],mon(m[1]))],
    [`${D}${S}(${PLATE_MN.join('|')})[A-Z]*${S}(\\d{2})(?!\\d)`,m=>ok(m[3],mon(m[2]))],[`(${PLATE_MN.join('|')})[A-Z]*${S}(\\d{2})(?![\\d\\/])`,m=>ok(m[2],mon(m[1]))],
    [`(\\d{1,2})[\\/\\-.](\\d{1,2})[\\/\\-.](${Y4}|\\d{2})(?!\\d)`,m=>+m[2]>31||+m[1]>31?null:ok(m[3],+m[1]>12?+m[2]:+m[1])],[`(${Y4})[\\/\\-.](\\d{1,2})(?!\\d)`,m=>ok(m[1],+m[2])],[`(\\d{1,2})[\\/\\-.](${Y4}|\\d{2})(?![\\d\\/\\-])`,m=>ok(m[2],+m[1])]])
    for(const m of t.matchAll(new RegExp((at?'^':'(?<![A-Z0-9])')+x,'g'))){const d=f(m);if(d)return d}
  return null}
/* The date printed on the plate: after its label ("Manufacture Date.", also misread as "Dale"), or a day-month-year like 18OCT2017 anywhere, as long as the plate does not show two different ones
   (Jacob 2027-01-02: 18OCT2017 was missed, and April 2021 came from a serial number that was read wrong) */
function platePrinted(text,now){const U=String(text||'').toUpperCase();
  for(const m of U.matchAll(/(?:\bM[FE][GD]\b|\b[MW]A[NMW]U[A-Z]*|\bDA[TL1I]E[DO]?\b)(?:[^A-Z0-9]{0,14}(?:DA[TL1I]E|OF|ON|M[FE][GD]|[MW]A[NMW]U[A-Z]*)\b)*[^A-Z0-9]{0,14}/g)){const d=plateDateIn(U.slice(m.index+m[0].length,m.index+m[0].length+40),now,{at:1,loose:1});if(d)return d}
  const L=[];for(const l of U.split('\n')){if(/ANSI|EFFECTIVE|\bREV|PATENT|STANDARD|COMPL|CERTIF/.test(l))continue;
    for(const m of l.matchAll(/(?<![A-Z0-9])(?:0?[1-9]|[12]\d|3[01])[\s.\-\/]?[A-Z0-9]{3}[\s.\-\/]?(?:19|20)\d{2}(?![A-Z0-9])/g)){const d=plateDateIn(m[0],now,{at:1});if(d)L.push(d)}}
  return L.length&&L.every(d=>d.y===L[0].y&&d.m===L[0].m)?L[0]:null}
/* What the plate itself says it is, for an item whose name does not tell */
const plateKindText=t=>{const U=String(t||'').toUpperCase();return /WATER\s*HEATER|GALLONS?\b|\bGAL\b/.test(U)?'wh':/FURNACE|BOILER/.test(U)?'heat':/COMPRESSOR|REFRIGERANT|CONDENS|HEAT\s*PUMP|R-?(?:410A|22|32|454B)\b/.test(U)?'cool':''};
/* Every reading of this serial for this brand: the first is the best guess, the rest are other dates the same code can mean. unsure: none of them is good enough to fill in, alts holds them all */
function plateDecode(brand,serial,kind,now=new Date()){const s=String(serial||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(!s||!brand)return null;
  /* A kind this brand has no code for (or none known) must not hide the codes it has: Goodman on an item named "A/C" (Jacob 2027-01-02) */
  const B=PLATE_CODES.filter(c=>c.brands.includes(brand)),K=B.filter(c=>c.kinds.includes(kind));
  const ok=r=>r&&r.y>=1965&&(r.y<now.getFullYear()||(r.y===now.getFullYear()&&(r.m||1)<=now.getMonth()+1));const out=[];
  for(const c of K.length?K:B){let r;try{r=c.f(s,now)}catch(e){r=null}
    for(const x of [].concat(r||[]))if(ok(x)&&!out.some(o=>o.y===x.y&&o.m===x.m))out.push({...x,how:c.how,...(c.unsure?{unsure:true}:{})})}
  if(!out.length)return null;if(out.some(x=>x.unsure))return {unsure:true,alts:out};return {...out[0],alts:out.slice(1)}}
const plateCovered=()=>[...new Set(PLATE_CODES.flatMap(c=>c.brands))].sort((a,b)=>a.localeCompare(b));
function plateParse(text,kind,now=new Date()){const U=String(text||'').toUpperCase().replace(/[“”"]/g,'').replace(/\r/g,'');const lines=U.split('\n').map(x=>x.trim()).filter(Boolean);kind=kind||plateKindText(U);
  const out={brand:'',model:'',serial:'',y:0,m:0,how:'',size:'',fuel:''};
  for(const [n,re] of PLATE_BRANDS)if(re.test(U)){out.brand=n;break}
  const val=(labelRe,minLen)=>{for(let i=0;i<lines.length;i++){const m=lines[i].match(labelRe);if(!m)continue;
      let rest=lines[i].slice(m.index+m[0].length).replace(/^[\s.:#\-_=)]+/,'');let tok=(rest.match(/^[A-Z0-9][A-Z0-9\-\/]*/)||[''])[0];
      if(tok.length<minLen||/^(NO|NUMBER|NUM)$/.test(tok)){const nx=(lines[i+1]||'').match(/^[A-Z0-9][A-Z0-9\-\/]*/);tok=nx?nx[0]:tok}
      /* A gap the reader put inside the number ("E17110794 1") */
      const tail=rest.slice(tok.length).match(/^ ([0-9A-Z]{1,2})(?:\s|$)/);if(tail&&tok.length>=6&&/\d$/.test(tok)&&/^\d+$/.test(tail[1]))tok+=tail[1];
      tok=tok.replace(/[\-\/]+$/,'');if(tok.length>=minLen&&/\d/.test(tok))return tok}return ''};
  out.model=val(/\b(?:MODEL|MOD|M\/N|MDL)\b(?:\s*(?:NO|NUMBER|NUM|#)\b\.?)?/,4);
  out.serial=val(/\b(?:SERIAL|SER|S\/N|SN|SER[I1L]A[L1I]|SERAL|SERIA|ERIAL)\b(?:\s*(?:NO|NUMBER|NUM|#)\b\.?)?/,5);
  if(!out.model)out.model=val(/\b(?:PROD|PRODUCT)\b(?:\s*(?:NO|NUMBER|NUM|#)\b\.?)?/,6);
  /* No brand name on the plate: some model numbers tell the maker (ICP's N-series: N4A330AKG101) */
  if(!out.brand&&out.model){for(const [n,re] of PLATE_MODEL_BRANDS)if(re.test(out.model)){out.brand=n;break}}
  /* A date printed on the plate wins over the serial number */
  {const d=platePrinted(U,now);if(d){out.y=d.y;out.m=d.m;out.printed=true;out.how='Manufacture date printed on the plate'}}
  if(!out.y){const d=plateDecode(out.brand,out.serial,kind,now);if(d&&d.unsure){out.unsure=true;out.alts=d.alts}else if(d){out.y=d.y;out.m=d.m||0;out.how=d.how+(d.note?'. '+d.note:'');out.alts=d.alts;if(d.fix)out.serial=d.fix}}
  /* Size */
  let g;if(kind==='wh'&&((g=U.match(/(\d{2,3})\s*(?:U\.?\s?S\.?\s*)?GAL/))||(g=U.match(/GAL(?:LONS|\.)?\s*(?:CAP\w*)?[^0-9]{0,6}(\d{2,3})\b/)))&&+g[1]>=10&&+g[1]<=120)out.size=g[1]+' gallons';
  if(kind==='heat'&&(g=U.match(/INPUT[^0-9]{0,24}(\d{2,3}[,.]?\d{3})/)||U.match(/(\d{2,3}[,.]\d{3})\s*BTU/)))out.size=g[1].replace(/[.]/,',').replace(/^(\d+)(\d{3})$/,'$1,$2')+' BTU input';
  if(kind==='cool'&&out.model){const t=out.model.match(/(018|024|030|036|042|048|060)/);if(t)out.size=(+t[1]/12)+' ton'}
  /* Type (Jacob 2026-12-12): water heater Gas / Electric; furnace Gas / Electric / Heat pump with electric or gas backup */
  {const gas=/NATURAL\s*GAS|\bNAT\.?\s*GAS|\bLP\b|PROPANE|L\.P\.\s*GAS|GAS[\s-]*FIRED|\bGAS\b/.test(U.replace(/\bU\.?\s?S\.?\s*GAS?\b/g,' ')),hp=/HEAT\s*PUMP/.test(U),el=/VOLTS|\bWATTS|ELEMENT|\bKW\b|ELECTRIC\s+(?:FURNACE|HEAT)|HEATER\s+KIT|HEAT\s+KIT/.test(U);
   if(kind==='wh')out.fuel=gas?'Gas':el?'Electric':'';
   else if(kind==='heat')out.fuel=hp?(gas?'Heat pump with gas backup':'Heat pump with electric backup'):gas?'Gas':/ELECTRIC\s+(?:FURNACE|HEAT)|\bKW\b|HEATER\s+KIT|HEAT\s+KIT/.test(U)?'Electric':'';
   else out.fuel=gas?'Gas':'';}
  return out}
function plateAge(y,m,ref=new Date()){if(!y)return '';const mo=(ref.getFullYear()-y)*12+(ref.getMonth()+1-(m||6));const yrs=Math.floor(mo/12);return yrs<1?'less than 1 year old':yrs===1?'about 1 year old':`about ${yrs} years old`}
/* PLATE-PARSE END */
function plateKind(it){const n=(it.name||'').toLowerCase();if(/water heater/.test(n))return 'wh';if(/heating (system|equipment|unit)|furnace|boiler/.test(n))return 'heat';
  if(/cooling (system|equipment|unit)|a\/c unit|air condition|condenser|condensing unit|heat pump/.test(n))return 'cool';return ''}
/* The same for an item where he turned the reader on himself, whatever he named it: "A/C", "AC 2", "Mini split", or "Unit" in the section "Exterior A/C". '' = the names do not tell.
   Separate from plateKind, which also decides where the reader is on by itself. */
function plateKindOf(it){const k=plateKind(it);if(k)return k;const sec=secOfItem(it);
  for(const n of [it.name,sec&&sec.name]){const t=String(n||'').toLowerCase(),L=[/water heater|tankless/.test(t)&&'wh',/\bheat(ing|er)?\b(?! pump)|furnace|boiler/.test(t.replace(/water heater/g,''))&&'heat',/\ba\/?c\b|air.?condition|cooling|condens|heat pump|mini.?split/.test(t)&&'cool'].filter(Boolean);if(L.length===1)return L[0];if(L.length)return ''}
  return ''}
/* The reader: loaded on first use, kept for a couple of minutes */
const OCR={w:null,t:null,wp:null,onp:null,
  /* One worker, even when the button tap (warm-up) and the photo ask at the same time */
  get(onp){if(onp)this.onp=onp;clearTimeout(this.t);this.t=setTimeout(()=>this.stop(),180e3);if(this.w)return Promise.resolve(this.w);
    return this.wp||(this.wp=this.make().then(w=>{this.w=w;this.wp=null;return w},e=>{this.wp=null;throw e}))},
  async make(){
    if(!window.Tesseract)await new Promise((res,rej)=>{const sc=document.createElement('script');sc.src='vendor/ocr/tesseract.min.js';sc.onload=res;sc.onerror=()=>rej(new Error('The data plate reader is not downloaded on this device yet. Open the app once on Wi-Fi.'));document.head.appendChild(sc)});
    const u=f=>new URL('vendor/ocr/'+f,location.href).href;
    const w=await Tesseract.createWorker('eng',1,{workerPath:u('worker.min.js'),corePath:u('tesseract-core-simd-lstm.wasm.js'),langPath:new URL('vendor/ocr',location.href).href,workerBlobURL:false,cacheMethod:'none',gzip:true,logger:m=>{try{this.onp&&this.onp(m)}catch(e){}}});
    return w},
  async stop(){const w=this.w;this.w=null;if(w)try{await w.terminate()}catch(e){}},
  async read(canvas,onp,psm){this.onp=onp;const w=await this.get(onp);clearTimeout(this.t);this.t=setTimeout(()=>this.stop(),180e3);
    /* psm: page layout for one read (7 = one line, 11 = scattered text); back to tesseract.js's default (6) after */
    if(psm||this.psm){await w.setParameters({tessedit_pageseg_mode:String(psm||6)});this.psm=psm||0}
    const r=await w.recognize(canvas);return (r&&r.data&&r.data.text)||''}};
/* Get the reader ready while the camera is open (Jacob 2026-12-23: it took seconds to open) */
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.plbtn'))OCR.get().catch(()=>{})},true);
/* Grayscale, stretch the contrast and scale the photo so the text reads better */
async function plateCanvas(blob,rot=0){const img=await createImageBitmap(blob);const sc=Math.min(1,2200/Math.max(img.width,img.height)),w=Math.round(img.width*sc),h=Math.round(img.height*sc);
  const c=document.createElement('canvas'),sw=rot%180?h:w,sh=rot%180?w:h;c.width=sw;c.height=sh;const x=c.getContext('2d');x.translate(sw/2,sh/2);x.rotate(rot*Math.PI/180);x.drawImage(img,-w/2,-h/2,w,h);
  const d=x.getImageData(0,0,sw,sh),p=d.data,hist=new Uint32Array(256);for(let i=0;i<p.length;i+=4){const v=(p[i]*299+p[i+1]*587+p[i+2]*114)/1000|0;p[i]=v;hist[v]++}
  let lo=0,hi=255,n=0,cut=p.length/4*0.01;while(lo<255&&(n+=hist[lo])<cut)lo++;n=0;while(hi>0&&(n+=hist[hi])<cut)hi--;const k=hi>lo?255/(hi-lo):1;
  for(let i=0;i<p.length;i+=4){const v=Math.max(0,Math.min(255,(p[i]-lo)*k));p[i]=p[i+1]=p[i+2]=v}x.putImageData(d,0,0);return c}
/* One line cut from the photo (photo pixels X0..X1, Y0..Y1), turned upright, gray, contrast stretched, longer side = cap */
function plateCrop(bmp,X0,Y0,X1,Y1,rot,cap){const w=X1-X0,h=Y1-Y0,sc=Math.min(4,cap/Math.max(w,h)),W=Math.round(w*sc),H=Math.round(h*sc),c=document.createElement('canvas'),sw=rot%180?H:W,sh=rot%180?W:H;
  c.width=sw;c.height=sh;const x=c.getContext('2d');x.translate(sw/2,sh/2);x.rotate(rot*Math.PI/180);x.drawImage(bmp,X0,Y0,w,h,-W/2,-H/2,W,H);
  const d=x.getImageData(0,0,sw,sh),p=d.data,hist=new Uint32Array(256);for(let i=0;i<p.length;i+=4){const v=(p[i]*299+p[i+1]*587+p[i+2]*114)/1000|0;p[i]=v;hist[v]++}
  let lo=0,hi=255,n=0,cut=p.length/4*0.01;while(lo<255&&(n+=hist[lo])<cut)lo++;n=0;while(hi>0&&(n+=hist[hi])<cut)hi--;const k=hi>lo?255/(hi-lo):1;
  for(let i=0;i<p.length;i+=4){const v=Math.max(0,Math.min(255,(p[i]-lo)*k));p[i]=p[i+1]=p[i+2]=v}x.putImageData(d,0,0);return plateLevel(c)}
/* Level tilted text: find the angle (-30..30 degrees) where dark pixels line up in rows the most, and turn it back */
function plateSkew(c){const sc=Math.min(1,360/Math.max(c.width,c.height)),w=Math.max(1,Math.round(c.width*sc)),h=Math.max(1,Math.round(c.height*sc)),t=document.createElement('canvas');t.width=w;t.height=h;const x=t.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(c,0,0,w,h);
  /* Top and bottom edges of dark strokes (so logos and barcodes count less), scored by how sharply the rows change */
  const p=x.getImageData(0,0,w,h).data,dk=(i,y)=>p[(y*w+i)*4]<110,X=[],Y=[];for(let y=1;y<h-1;y++)for(let i=0;i<w;i++)if(dk(i,y)&&(!dk(i,y-1)||!dk(i,y+1))){X.push(i);Y.push(y)}if(X.length<20)return 0;
  const D=Math.ceil(Math.hypot(w,h))*2+2;let best=0,bs=-1;/* never exactly 0: whole-pixel rows would always win there */for(let a=-29.25;a<=30;a+=1.5){const r=a*Math.PI/180,sn=Math.sin(r),cs=Math.cos(r),b=new Float64Array(D);for(let j=0;j<X.length;j++)b[Math.round(Y[j]*cs-X[j]*sn)+(D>>1)]++;let v=0;for(let j=1;j<D;j++)v+=(b[j]-b[j-1])**2;if(v>bs*1.0001){bs=v;best=a}}return best}
function plateLevel(c){const a=plateSkew(c);if(Math.abs(a)<2)return c;const r=-a*Math.PI/180,W=c.width,H=c.height,w=Math.ceil(Math.abs(W*Math.cos(r))+Math.abs(H*Math.sin(r))),h=Math.ceil(Math.abs(W*Math.sin(r))+Math.abs(H*Math.cos(r))),o=document.createElement('canvas');o.width=w;o.height=h;
  const x=o.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,h);x.translate(w/2,h/2);x.rotate(r);x.drawImage(c,-W/2,-H/2);return o}
/* PLATE-LINE START: what one line says. k = serial | model -> the number; date -> {y,m} */
function plateLine(text,k,now=new Date()){const U=String(text||'').toUpperCase();
  if(k==='date'){const d=plateDateIn(U,now,{loose:1});if(d)return d;const m=U.match(/\b((?:19|20)\d{2})\b/);return m&&+m[1]>=1965&&+m[1]<=now.getFullYear()?{y:+m[1],m:0}:null}
  const t=U.replace(/\b(?:SERIAL|SER[I1L]?A?L|S\/N|SN|MODEL|MOD|M\/N|MDL|PROD(?:UCT)?|NO|NUMBER|NUM)\b[.:#]?/g,' ');let best='';
  for(const line of t.split('\n')){const tk=line.split(/\s+/).map(x=>x.replace(/[^A-Z0-9\-]/g,'').replace(/^-+|-+$/g,'')).filter(Boolean);
    for(let i=0;i<tk.length;i++){let v=tk[i];while(tk[i+1]&&(k==='model'||/\d$/.test(v))&&/^\d{1,3}$/.test(tk[i+1])&&v.length>=5)v+=tk[++i];
      if(/\d/.test(v)&&v.length>=(k==='serial'?5:4)&&v.length<=22&&v.length>best.length)best=v}}
  return best||null}
/* PLATE-LINE END */
/* What the reader fills in, per template item (Jacob 2026-12-12): ti.pcfg = {on, f:{brand,age,serial,model,size,fuel}}.
   Items with no setting: on for water heaters, furnaces and A/C units, pulling brand, age and serial. Read live from the template. */
const PLATE_F=[['brand','Manufacturer (brand)'],['age','Age'],['serial','Serial number'],['model','Model number'],['size','Size (gallons, BTU, tons)'],['fuel','Type (gas, electric, heat pump)']];
/* Jacob's defaults (2026-12-12): A/C manufacturer, serial, age; furnace and water heater also the type */
const plateDef=it=>{const k=plateKind(it);return k?{on:true,f:{brand:true,serial:true,age:true,...(k==='cool'?{}:{fuel:true})}}:{on:false,f:{}}};
const PLATE_TYPES={wh:['Gas','Electric'],heat:['Gas','Electric','Heat pump with electric backup','Heat pump with gas backup'],cool:['Gas','Electric']};
function plateTplItem(T,sec,it){if(!T||!sec)return null;const ts=(T.sections||[]).find(x=>x.name===srcSec(it,sec))||(!it.from&&(T.sections||[]).find(x=>x.name===sec.name));return ts&&(ts.items.find(x=>x.name===itemBase(it))||ts.items.find(x=>x.name===it.name))||null}
function plateCfgT(T,sec,it){const ti=plateTplItem(T,sec,it);return {...((ti&&ti.pcfg)||plateDef(it)),cmts:plateCmts(ti,it)}}
/* S.plT: the template the open section screen already loaded, so the reader opens without reading every template again */
async function plateCfg(it){const sec=S.insp.sections.find(s=>s.items.includes(it));const T=S.insp._tpl||(S.plT&&S.plT.name===S.insp.templateName?S.plT:null)||(await DB.all('templates')).find(x=>x.name===S.insp.templateName);return plateCfgT(T,sec,it)}
/* The item's own age buttons: "Less than 1 year old", "At least 5 or more years old", "10+ Years"... -> [comment, years, words].
   One button with a choice, "at least [1|5|10] or more years old", counts as one button per number, with that number filled in. */
const plateAgeNum=t=>{if(/less\s+th[ae]n\s+(1|one)\s+year/i.test(t))return 0;const m=t.match(/at\s+least\s+(\d+)(?:\s*\+|\s+or\s+more)?\s+years?/i)||t.match(/^\s*(\d+)\s*\+\s*years?\b/i);return m?+m[1]:null};
const plateAgeBtns=it=>(it.comments||[]).map(cm).flatMap(c=>{const t=c.t||'',g=[...t.matchAll(FILL_RE)];
  return (g.length===1?g[0][1].split('|').map(w=>t.replace(g[0][0],()=>w)):g.length?[]:[t]).map(x=>[c,plateAgeNum(x),x]).filter(x=>x[1]!==null)});
/* The button for an age: the highest one the unit has reached. "Less than 1 year" is only for units under a year, never a stand-in for a missing button (Jacob 2026-12-28) */
const plateAgeBest=(it,yrs)=>plateAgeBtns(it).filter(([,n])=>yrs<1?n===0:n>0&&n<=yrs).reduce((a,b)=>!a||b[1]>a[1]?b:a,null);
/* A new date replaces the age buttons that were picked before; the one that fits (keep) may stay */
const plateAgeDrop=(it,keep)=>{const B=plateAgeBtns(it),room=(x,c)=>fillRoom(x,secOfItem(it),it,c.mg),W=new Set(B.flatMap(([c,,x])=>[c.t,x,room(x,c)])),k=keep&&room(keep[2],keep[0]);it.picked=(it.picked||[]).filter(p=>p.text===k||!(W.has(p.text)||W.has(p.src)))};
const plateYears=(y,m,ref)=>Math.floor(((ref.getFullYear()-y)*12+(ref.getMonth()+1-(m||6)))/12);
const pNorm=v=>String(v||'').toLowerCase().replace(/[^a-z0-9]/g,'');
/* Turn what was read into button taps and data plate lines. Returns steps [{k, how, label, val, opt?, cmt?, add?}] */
function platePlan(it,cfg,r,ref){const f=cfg.f||{},opts=matsOf(it),find=v=>v&&opts.find(x=>pNorm(x)===pNorm(v)),steps=[];
  if(f.brand&&r.brand){const o=find(r.brand);steps.push(o?{k:'brand',how:'btn',label:'Manufacturer button',val:o,opt:o}:{k:'brand',how:'newbtn',label:'New manufacturer button',val:r.brand,opt:r.brand})}
  if(f.age&&r.y){const yrs=plateYears(r.y,r.m,ref),best=plateAgeBest(it,yrs),made=`${r.m?PLATE_MON[r.m-1]+' ':''}${r.y}`;
    steps.push(best?{k:'age',how:'cmt',label:'Age button',val:best[2],cmt:best[0],note:`made ${made}, ${plateAge(r.y,r.m,ref)}`}:{k:'age',how:'line',label:'Age line',val:`${plateAge(r.y,r.m,ref).replace(/^about /,'About ')} (made ${made})`,row:'Age'})}
  if(f.serial&&r.serial)steps.push({k:'serial',how:'line',label:'Serial line',val:r.serial,row:'Serial number'});
  if(f.model&&r.model)steps.push({k:'model',how:'line',label:'Model line',val:r.model,row:'Model number'});
  if(f.size&&r.size){const g=(r.size.match(/^(\d+)\s*gallons/)||[])[1],o=find(r.size)||(g&&find(g));steps.push(o?{k:'size',how:'btn',label:'Size button',val:o,opt:o}:{k:'size',how:'line',label:'Size line',val:r.size,row:'Size'})}
  if(f.fuel&&r.fuel){const kind=plateKindOf(it)||'wh',tr=mrowsOf(it).find(x=>/^(type|fuel)\b/i.test(x.name||'')),ro=tr&&(tr.opts||[]).find(x=>pNorm(x)===pNorm(r.fuel)),o=!ro&&find(r.fuel);
    steps.push(ro?{k:'fuel',how:'rowbtn',label:(tr.name||'Type')+' button',val:ro,opt:ro,rid:tr.id}:o?{k:'fuel',how:'btn',label:'Type button',val:o,opt:o}
      :{k:'fuel',how:'newrow',label:'New Type button',val:r.fuel,opt:r.fuel,rid:tr?tr.id:'rtype',rowName:tr?tr.name:'Type',opts:PLATE_TYPES[kind]||[r.fuel]})}
  return steps}
/* Data plate lines live in the item's material rows (id pl_*), so they print in Word and PDF like Material / type */
function plateSetRow(it,k,name,val){it.mrows=mrowsOf(it).slice();let row=it.mrows.find(x=>x.id==='pl_'+k);if(!row){row={id:'pl_'+k,name,opts:[]};it.mrows.push(row)}it.msel={...(it.msel||{}),['pl_'+k]:[val]}}
/* The check-and-fix screen */
async function plateDlg(it,file,cfg){const known=plateKindOf(it),kind=known||'wh',ref=plateRef(),f=plateFields(cfg),tick=new Map();
  /* Open at once with the photo as taken; the smaller copy for the report is made while it reads */
  let src=file,url=URL.createObjectURL(file),blobP=shrinkImage(file),blob=null,rot=0,raw='',z=1,tx=0,ty=0,crops=[];
  const brands=[...new Set([...matsOf(it).filter(x=>!/^\d|unknown|uknown|electric|gas|oil|heat pump|on demand|propane|tankless/i.test(x)),...PLATE_BRANDS.map(b=>b[0])])].sort((a,b)=>a.localeCompare(b));
  const yrs=[];for(let y=ref.getFullYear();y>=1965;y--)yrs.push(y);const hide=k=>f[k]?'':' style="display:none"';
  return new Promise(res=>{const o=document.createElement('div');o.className='overlay';
    o.innerHTML=`<form class="dialog plate" role="dialog" aria-modal="true" aria-label="Read data plate" style="max-width:560px">
     <b>Data plate: ${esc(it.name)}</b>
     <div class="plimg"><img alt="Data plate photo" src="${url}" draggable="false"><i class="plbox" hidden></i><div class="plhint" hidden><span data-ph></span><button type="button" class="btn small" data-x="pickx">Cancel</button></div></div><div class="pltools"><button type="button" class="btn small" data-x="zin" aria-label="Zoom in">&#65291; Zoom</button><button type="button" class="btn small" data-x="zout" aria-label="Zoom out">&minus;</button><button type="button" class="btn small" data-x="crop">&#9986; Crop</button><button type="button" class="btn small" data-x="uncrop" hidden>Undo crop</button></div>
     <div class="plst" aria-live="polite"><span data-st>Getting the reader ready…</span><div class="prog"><i data-pg style="width:5%"></i></div></div>
     <label class="f"${hide('brand')}>Manufacturer<input type="text" name="brand" list="plbr" autocomplete="off"><datalist id="plbr">${brands.map(b=>`<option value="${esc(b)}">`).join('')}</datalist></label>
     <label class="f"${hide('serial')}>Serial number<input type="text" name="serial" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>
     <label class="f"${hide('model')}>Model number<input type="text" name="model" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>
     <div class="grid2"${f.age||f.brand||f.serial?'':' style="display:none"'}><label class="f">Month made<select name="m"><option value="0">Not known</option>${PLATE_MON.map((x,i)=>`<option value="${i+1}">${x}</option>`).join('')}</select></label>
      <label class="f">Year made<select name="y"><option value="0">Not known</option>${yrs.map(y=>`<option>${y}</option>`).join('')}</select></label></div>
     <div class="muted" data-age></div>
     <div class="plpickrow"${f.serial||f.model||f.age?'':' style="display:none"'}><span class="muted">Wrong or missing? Read one line from the photo:</span> ${f.serial?'<button type="button" class="btn small" data-x="pick" data-k="serial">&#128269; Serial</button>':''}${f.model?'<button type="button" class="btn small" data-x="pick" data-k="model">&#128269; Model</button>':''}${f.age?'<button type="button" class="btn small" data-x="pick" data-k="date">&#128269; Date made</button>':''}</div>
     <div class="grid2"><label class="f"${hide('size')}>Size<input type="text" name="size" placeholder="${kind==='wh'?'40 gallons':kind==='cool'?'3 ton':'80,000 BTU input'}"></label><label class="f"${hide('fuel')}>Type<select name="fuel"><option value="">Not known</option>${(PLATE_TYPES[kind]||[]).map(x=>`<option>${esc(x)}</option>`).join('')}</select></label></div>
     <div class="plplan"><b>What will be tapped on ${esc(it.name)}</b><div data-plan class="muted">Nothing yet.</div></div>
     <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="addph" style="width:auto"> Add the photo to this item</label>
     <details><summary class="muted" style="cursor:pointer">Text the reader saw</summary><pre data-raw style="white-space:pre-wrap;font-size:12px;max-height:180px;overflow:auto"></pre></details>
     <div class="row plfoot" style="flex-wrap:wrap"><button type="button" class="btn" data-x="rot">&#8635; Turn photo, read again</button><span class="grow"></span><button type="button" class="btn" data-x="0">Cancel</button><button class="btn primary" data-x="1">Tap these</button></div></form>`;
    document.body.appendChild(o);const F=o.querySelector('form'),E=F.elements,st=o.querySelector('[data-st]'),pg=o.querySelector('[data-pg]');
    const cur=()=>({brand:E.brand.value.trim(),model:E.model.value.trim().toUpperCase(),serial:E.serial.value.trim().toUpperCase(),y:+E.y.value,m:+E.m.value,size:E.size.value.trim(),fuel:E.fuel.value.trim()});
    /* from: where the date came from: plate (printed on it), hand (picked), serial or ''. Only a date from the serial number is ever worked out again (Jacob 2027-01-02) */
    let how='',alts=[],from='';const mlab=x=>`${x.m?PLATE_MON[x.m-1]+' ':''}${x.y}`;const ICON={btn:'&#9673;',newbtn:'&#10133;',cmt:'&#9673;',line:'&#9998;',rowbtn:'&#9673;',newrow:'&#10133;'};
    const serialDate=()=>{if(from==='plate'||from==='hand')return;const d=plateDecode(E.brand.value.trim(),E.serial.value,known||plateKindText(raw),ref);alts=d?d.alts||[]:[];
      if(d&&!d.unsure){E.y.value=d.y;E.m.value=d.m||0;how=d.how+(d.note?'. '+d.note:'');from='serial'}else{if(from==='serial'){E.y.value=0;E.m.value=0}how='';from=''}};
    const altBtns=()=>alts.map((x,i)=>`<button type="button" class="btn small" data-x="alt" data-i="${i}">${esc(mlab(x))} (${esc(plateAge(x.y,x.m,ref))})</button>`).join(' ');
    let fillsNow=[],planHtml='';const planNow=r=>{const steps=platePlan(it,cfg,r,ref);fillsNow=plateFills(it,cfg,r,ref,steps,tick);return {steps,fills:fillsNow}};
    const upd=()=>{const r=cur(),cov=plateCovered().includes(r.brand);o.querySelector('[data-age]').innerHTML=r.y?`${esc(mlab(r))}: ${esc(plateAge(r.y,r.m,ref))} on the inspection date.${how?' '+esc(how)+'.':''}${alts.length?`<div class="plalt"><b>&#9888; This serial code can also mean:</b> ${altBtns()}<div>Check the unit's condition, refrigerant or a date sticker, and tap the right one.</div></div>`:''}`:alts.length?`<div class="plalt"><b>&#9888; No date filled in: this serial can mean more than one.</b> ${altBtns()}<div>Look for a date printed on the plate first. Also check the serial: its first character may be a letter (a Q looks like a 0).</div></div>`:esc(r.serial&&r.brand?(cov?'This serial did not match '+r.brand+"'s date code. Check the serial against the photo, or pick the year from the plate.":'No serial date code for '+r.brand+'. Look for a manufacture date on the plate and pick the year.'):r.serial&&!r.brand?'Pick the manufacturer, and the age is worked out from the serial number.':'');
      const {steps,fills}=planNow(r),P=plateLinesLeft(steps,plateSaid(fills.filter(x=>x.on)));const html=P.length||fills.length?fills.map((x,i)=>x.miss.length?`<div class="plstep"><span>&#9998;</span><span class="muted"><b>Comment not filled in:</b> ${esc(x.val)}<br>Still needs the ${esc(x.miss.map(k=>PLATE_LBL[k]).join(' and '))}. Type it in above to use this comment.</span></div>`:`<label class="plstep plcm"><input type="checkbox" data-pc="${i}"${x.on?' checked':''}><span><b>Comment:</b> <span class="ctext" style="${styleCSS(x.c)}">${esc(x.val)}</span></span></label>`).join('')+P.map(s=>`<div class="plstep"><span>${ICON[s.how]}</span><span><b>${esc(s.label)}:</b> ${esc(s.val)}${s.note?` <span class="muted">(${esc(s.note)})</span>`:''}${s.how==='newbtn'||s.how==='newrow'?' <span class="muted">(not on this item yet: it is added as a button here and in the template)</span>':''}${s.how==='line'&&s.k==='age'?' <span class="muted">(this item has no age buttons)</span>':''}</span></div>`).join(''):'Nothing found to tap yet. Fix the fields above, or Cancel.';
      /* Leaving a text box runs this again: redrawing the same list would swallow the tap on a tick box */
      if(html!==planHtml){planHtml=html;o.querySelector('[data-plan]').innerHTML=html}};
    F.addEventListener('input',e=>{if(e.target.dataset.pc!==undefined)tick.set(fillsNow[+e.target.dataset.pc].c.t,e.target.checked);if(['brand','serial'].includes(e.target.name))serialDate();if(['y','m'].includes(e.target.name)){how='';alts=[];from=+E.y.value?'hand':''}upd()});
    F.addEventListener('change',upd);
    const score=r=>(r.brand?1:0)+(r.model?1:0)+(r.serial?2:0)+(r.y?1:0);
    const run=async auto=>{st.textContent='Reading the plate…';pg.style.width='10%';
      try{const prog=m=>{if(m.status==='recognizing text'){pg.style.width=(10+m.progress*90)+'%';st.textContent='Reading the plate… '+Math.round(m.progress*100)+'%'}else if(/load|initializ/.test(m.status||'')){st.textContent='Getting the reader ready…'}};
        blob=blob||await blobP;raw=await OCR.read(await plateCanvas(crops.length?src:blob,rot),prog);let r=plateParse(raw,known,ref);
        /* Sideways or upside-down photo: try the other turns and keep the best */
        /* Turn only when the text did not look upright (few plate words), so a hard plate does not take four reads */
        const upright=new Set((raw.toUpperCase().match(/VOLT|MODEL|SERIAL|AMPS|\bPH\b|\bHZ\b|BTU|INPUT|PSI|LBS|FACTORY|CHARGE|COMPRESSOR|MOTOR|\bMIN\b|\bMAX\b|GALLON|WATTS|PRESSURE|OUTDOOR|INDOOR|REFRIGERANT|R-?410A|R-?22/g)||[])).size>=3;
        if(auto&&!upright&&score(r)<3)for(const t of [90,270,180]){st.textContent='Turning the photo and trying again…';const x=await OCR.read(await plateCanvas(crops.length?src:blob,t),prog),rr=plateParse(x,known,ref);if(score(rr)>score(r)){r=rr;raw=x;rot=t}if(score(r)>=4)break}
        applyT();
        o.querySelector('[data-raw]').textContent=raw||'(no text found)';
        const b=r.brand&&(brands.find(x=>pNorm(x)===pNorm(r.brand))||r.brand);
        if(b)E.brand.value=b;if(r.model)E.model.value=r.model;if(r.serial)E.serial.value=r.serial;if(r.size)E.size.value=r.size;if(r.fuel)E.fuel.value=r.fuel;if(r.printed&&from!=='hand'){E.y.value=r.y;E.m.value=r.m||0;how=r.how;alts=[];from='plate'}else serialDate();
        r={...r,y:+E.y.value};
        const want=PLATE_F.map(x=>x[0]).filter(k=>f[k]),got=want.filter(k=>k==='age'?r.y:r[k]),lbl={brand:'manufacturer',age:'age',serial:'serial',model:'model',size:'size',fuel:'type'};
        st.textContent=got.length?`Found ${got.map(k=>lbl[k]).join(', ')}${got.length<want.length?`; not ${want.filter(k=>!got.includes(k)).map(k=>lbl[k]).join(', ')}. Tap a 🔍 button below for what is missing`:''}. Check each against the photo.`:(f.serial||f.model||f.age?'Could not read it all. Tap a 🔍 button below and drag a box around that line on the photo.':'Could not read the plate. Try "Turn photo", get closer with less glare, or type it in.');pg.style.width='100%';upd()}
      catch(e){st.textContent=(e&&e.message)||'The reader did not work on this device. Type the details in.';pg.style.width='0'}};
    const close=v=>{o.remove();URL.revokeObjectURL(url);for(const c of crops)URL.revokeObjectURL(c.url);res(v)};
    /* Read one line: drag a box around it on the photo, or tap it (Jacob 2026-12-23: tilted ICP plate) */
    const PK={crop:'the data plate',serial:'the serial number',model:'the model number',date:'the date it was made (MFG DATE, DATE OF MANUFACTURE)'},pim=o.querySelector('.plimg'),pimg=pim.querySelector('img'),pbox=pim.querySelector('.plbox');let pick=null,p0=null,bmpP=null;
    /* Zoom and pan (Jacob 2026-12-23: crop/zoom). Buttons, two-finger pinch, mouse wheel; drag to move when zoomed in */
    /* tx, ty: the pan as a share of the photo box, so the same spot stays in view when the box grows to pick a line */
    const applyT=()=>{const m=(z-1)/2,W=pimg.offsetWidth,H=pimg.offsetHeight;tx=Math.max(-m,Math.min(m,tx));ty=Math.max(-m,Math.min(m,ty));pimg.style.transform=`translate(${tx*W}px,${ty*H}px) scale(${z}) rotate(${rot}deg)`;pim.style.touchAction=z>1||pick?'none':'pan-y'};
    const zoomTo=v=>{const k=Math.max(1,Math.min(6,v))/z;z*=k;tx*=k;ty*=k;if(z<1.01){z=1;tx=ty=0}applyT()};
    const ptr=new Map();let pinch=null;
    const pickEnd=()=>{pick=null;p0=null;o.classList.remove('plpick');pim.querySelector('.plhint').hidden=true;pbox.hidden=true;requestAnimationFrame(applyT)};
    const pickStart=k=>{pick=k;o.classList.add('plpick');pim.querySelector('[data-ph]').textContent=k==='crop'?'Drag a box around the data plate. Only that part is read.':`Drag a box around ${PK[k]}, or tap it.`;pim.querySelector('.plhint').hidden=false;pbox.hidden=true;pim.scrollIntoView({block:'nearest'});bmpP=bmpP||createImageBitmap(src,{imageOrientation:'from-image'});requestAnimationFrame(applyT)};
    /* Screen point -> point on the photo, undoing the turn */
    /* The photo sits letterboxed (object-fit: contain) in its box, turned around the box's center */
    const geo=()=>{const r=pimg.getBoundingClientRect(),nw=pimg.naturalWidth||1,nh=pimg.naturalHeight||1,sc=Math.min(pimg.offsetWidth/nw,pimg.offsetHeight/nh)*z,q=rot%180;return {cx:r.left+r.width/2,cy:r.top+r.height/2,sc,nw,nh,sw:(q?nh:nw)*sc,sh:(q?nw:nh)*sc}};
    const toImg=(px,py,bmp,g)=>{const a=-rot*Math.PI/180,dx=px-g.cx,dy=py-g.cy,x=dx*Math.cos(a)-dy*Math.sin(a),y=dx*Math.sin(a)+dy*Math.cos(a);return [(x/g.sc+g.nw/2)*bmp.width/g.nw,(y/g.sc+g.nh/2)*bmp.height/g.nh]};
    const boxPx=(bmp,x0,y0,x1,y1,g)=>{const pts=[[x0,y0],[x1,y0],[x0,y1],[x1,y1]].map(q=>toImg(q[0],q[1],bmp,g)),xs=pts.map(q=>q[0]),ys=pts.map(q=>q[1]);return [Math.max(0,Math.min(...xs)),Math.max(0,Math.min(...ys)),Math.min(bmp.width,Math.max(...xs)),Math.min(bmp.height,Math.max(...ys))]};
    /* Crop: the cut-out becomes the photo that is read (and added to the item); Undo crop goes back */
    const setSrc=(b,u)=>{src=b;url=u;pimg.src=u;bmpP=null;blob=null;blobP=shrinkImage(b);z=1;tx=ty=0;applyT();o.querySelector('[data-x="uncrop"]').hidden=!crops.length};
    const doCrop=async(x0,y0,x1,y1,g)=>{const bmp=await bmpP,[X0,Y0,X1,Y1]=boxPx(bmp,x0,y0,x1,y1,g);if(X1-X0<40||Y1-Y0<40){st.textContent='Drag a bigger box around the data plate.';return}
      const c=document.createElement('canvas');c.width=Math.round(X1-X0);c.height=Math.round(Y1-Y0);c.getContext('2d').drawImage(bmp,X0,Y0,X1-X0,Y1-Y0,0,0,c.width,c.height);
      const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.92));if(!b)return;crops.push({src,url});setSrc(b,URL.createObjectURL(b));run(true)};
    const readArea=async(k,x0,y0,x1,y1,g)=>{const bmp=await bmpP,[X0,Y0,X1,Y1]=boxPx(bmp,x0,y0,x1,y1,g);if(X1-X0<8||Y1-Y0<8){st.textContent='That box is outside the photo. Try again.';return}
      st.textContent='Reading that line…';pg.style.width='30%';const votes={};let n=0;
      try{for(const [psm,cap] of [[7,900],[11,900],[6,900],[7,1500],[11,1500],[6,1500]]){const t=await OCR.read(plateCrop(bmp,X0,Y0,X1,Y1,rot,cap),null,psm),v=plateLine(t,k);n++;pg.style.width=(30+n*11)+'%';
          if(v){const key=JSON.stringify(v);votes[key]=(votes[key]||0)+1;if(votes[key]>=2)break}}}
      catch(e){st.textContent=(e&&e.message)||'The reader did not work on this device.';pg.style.width='0';return}
      pg.style.width='100%';const best=Object.entries(votes).sort((a,b)=>b[1]-a[1]||b[0].length-a[0].length)[0];/* (a date with its month is longer than the year alone) */
      if(!best){st.textContent=`Could not read ${PK[k].replace(/ \(.*/,'')} there. Drag a tighter box around just that line, or type it in.`;return}
      const v=JSON.parse(best[0]);
      if(k==='date'){E.y.value=v.y;E.m.value=v.m||0;how='Manufacture date printed on the plate';alts=[];from='plate';upd()}
      else{E[k].value=v;if(k==='model'&&!E.brand.value.trim()){const mb=PLATE_MODEL_BRANDS.find(x=>x[1].test(v));if(mb){E.brand.value=mb[0];E.brand.dispatchEvent(new Event('input',{bubbles:true}))}}E[k].dispatchEvent(new Event('input',{bubbles:true}))}
      st.textContent=`Read ${k==='date'?'the date':'the '+k+' number'}: ${k==='date'?mlab(v):v}. Check it against the photo.`};
    const dist=()=>{const [a,b]=[...ptr.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])||1};
    pim.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;if(!pick){ptr.set(e.pointerId,[e.clientX,e.clientY]);try{pim.setPointerCapture(e.pointerId)}catch(x){}if(ptr.size===2)pinch={d:dist(),z};return}e.preventDefault();p0=[e.clientX,e.clientY];try{pim.setPointerCapture(e.pointerId)}catch(x){}});
    pim.addEventListener('pointermove',e=>{if(!pick&&ptr.has(e.pointerId)){const q=ptr.get(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);if(ptr.size===2&&pinch)zoomTo(pinch.z*dist()/pinch.d);else if(ptr.size===1&&z>1){tx+=(e.clientX-q[0])/pimg.offsetWidth;ty+=(e.clientY-q[1])/pimg.offsetHeight;applyT()}return}
      if(!pick||!p0)return;const r=pim.getBoundingClientRect(),x0=Math.min(p0[0],e.clientX),y0=Math.min(p0[1],e.clientY);Object.assign(pbox.style,{left:(x0-r.left)+'px',top:(y0-r.top)+'px',width:Math.abs(e.clientX-p0[0])+'px',height:Math.abs(e.clientY-p0[1])+'px'});pbox.hidden=false});
    const ptrEnd=e=>{ptr.delete(e.pointerId);if(ptr.size<2)pinch=null};pim.addEventListener('pointercancel',ptrEnd);
    pim.addEventListener('wheel',e=>{if(pick)return;e.preventDefault();zoomTo(z*(e.deltaY<0?1.2:1/1.2))},{passive:false});
    pim.addEventListener('pointerup',e=>{if(!pick){ptrEnd(e);return}if(!p0)return;const k=pick,a=p0,b=[e.clientX,e.clientY];let x0=Math.min(a[0],b[0]),x1=Math.max(a[0],b[0]),y0=Math.min(a[1],b[1]),y1=Math.max(a[1],b[1]);
      /* A tap: a strip across the photo around that spot */
      const g=geo(),pr=pim.getBoundingClientRect();if(k==='crop'){pickEnd();if(x1-x0<14&&y1-y0<14){st.textContent='Drag a box around the data plate (not a tap).';return}doCrop(x0,y0,x1,y1,g);return}
      if(x1-x0<14&&y1-y0<14){const hw=Math.min(g.sw,pr.width)*.34,hh=Math.min(g.sh,pr.height)*.04;x0=b[0]-hw;x1=b[0]+hw;y0=b[1]-hh;y1=b[1]+hh}
      pickEnd();readArea(k,x0,y0,x1,y1,g)});
    o.addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(!b||b.dataset.x==='1')return;e.preventDefault();if(b.dataset.x==='pick'){pickStart(b.dataset.k);return}if(b.dataset.x==='crop'){pickStart('crop');return}if(b.dataset.x==='zin'){zoomTo(z*1.5);return}if(b.dataset.x==='zout'){zoomTo(z/1.5);return}
      if(b.dataset.x==='uncrop'){const c=crops.pop();if(c){URL.revokeObjectURL(url);setSrc(c.src,c.url);run(true)}return}if(b.dataset.x==='pickx'){pickEnd();return}if(b.dataset.x==='alt'){const x=alts[+b.dataset.i],c={y:+E.y.value,m:+E.m.value};E.y.value=x.y;E.m.value=x.m||0;if(c.y)alts[+b.dataset.i]=c;else alts.splice(+b.dataset.i,1);how='';from='hand';upd();return}if(b.dataset.x==='rot'){rot=(rot+90)%360;applyT();run();return}if(b.dataset.x==='0')close(null)});
    F.addEventListener('submit',async e=>{e.preventDefault();const r=cur(),P=planNow(r),v={r,steps:P.steps,fills:P.fills.filter(x=>x.on),addph:E.addph.checked};v.blob=blob||await blobP;close(v)});
    upd();run(true)})}
/* Tap the buttons: manufacturer/size/fuel material buttons, the age comment, and data plate lines for serial and model */
async function plateApply(it,r){if(!r)return;
  /* Comments with data plate words: finished first (one may still ask for a [a|b] word). A cancelled one leaves its plain line instead. */
  const ref=plateRef(),done=[];for(const {c} of r.fills||[]){const txt=await pickAsk(fillPlate(fillRoom(c.t,secOfItem(it),it,c.mg),r.r,ref));if(txt!==null)done.push({c,txt})}
  r.steps=plateLinesLeft(r.steps,new Set(done.flatMap(({c})=>plateNeeds(c.t))));
  if(['brand','model','serial','size','fuel','y'].some(k=>r.r[k]))it.plate={...r.r};
  /* The plate photo is kept only when he ticks it: the box starts off every time (Jacob 2027-01-02) */
  if(r.addph){const id=uid();await DB.put('photos',{id,blob:r.blob,inspectionId:S.insp.id});it.photos.push(id)}
  it.mat=it.mat||[];const newOpts=[],newRows=[],was=optSnap(it);
  for(const s of r.steps){
    if(s.how==='btn'||s.how==='newbtn'){if(s.how==='newbtn')rowBack(it,'m');if(s.how==='newbtn'&&!matsOf(it).some(x=>pNorm(x)===pNorm(s.opt))){it.mats=[...matsOf(it),s.opt];newOpts.push(s.opt)}if(!it.mat.includes(s.opt))it.mat.push(s.opt)}
    else if(s.how==='cmt'){plateAgeDrop(it);if(!s.cmt.def)dropAuto(it,cRow(it,s.cmt));
      const txt=fillRoom(s.val,secOfItem(it),it,s.cmt.mg);it.picked.push({id:uid(),text:txt,...(txt!==s.cmt.t?{src:s.cmt.t}:{}),...sty(s.cmt),...(s.cmt.mg?{mg:s.cmt.mg}:{}),...(s.cmt.label?{label:s.cmt.label}:{})})}
    else if(s.how==='line')plateSetRow(it,s.k,s.row,s.val);
    else if(s.how==='rowbtn'||s.how==='newrow'){if(s.how==='newrow'){rowBack(it,s.rid);it.mrows=mrowsOf(it).slice();let row=it.mrows.find(x=>x.id===s.rid);if(!row){row={id:s.rid,name:s.rowName,opts:[]};it.mrows.push(row)}row.opts=[...new Set([...(row.opts||[]),...s.opts,s.opt])];newRows.push(s)}
      it.msel={...(it.msel||{}),[s.rid]:[s.opt]}}
    if(s.k==='fuel'&&s.how==='btn'){const T=new Set(Object.values(PLATE_TYPES).flat().map(pNorm));it.mat=it.mat.filter(x=>x===s.opt||!T.has(pNorm(x)))}}
  if(r.r.y&&done.some(({c})=>plateNeeds(c.t).includes('age')))plateAgeDrop(it,plateAgeBest(it,plateYears(r.r.y,r.r.m,ref)));
  optSync(it,was);platePutCmts(it,r.r,done);const nDone=r.steps.length+done.length;
  /* A new Type row goes into the template too */
  if(newRows.length){const sec=S.insp.sections.find(x=>x.items.includes(it)),add=T=>{const ti=plateTplItem({sections:T},sec,it);if(!ti)return false;for(const s of newRows){ti.mrows=mrowsOf(ti).slice();let row=ti.mrows.find(x=>x.id===s.rid);if(!row){row={id:s.rid,name:s.rowName,opts:[]};ti.mrows.push(row)}row.opts=[...new Set([...(row.opts||[]),...s.opts,s.opt])]}return true};
    add(S.insp.library);const t=(await DB.all('templates')).find(x=>x.name===S.insp.templateName);if(t&&!t.locked&&add(t.sections)){HIST.tpl=true;await DB.put('templates',t)}}
  /* A new manufacturer button goes into the template too, so it is there next time */
  if(newOpts.length){const sec=S.insp.sections.find(x=>x.items.includes(it)),add=T=>{const ti=plateTplItem({sections:T},sec,it);if(ti){ti.mats=[...new Set([...(ti.mats||MATS[ti.name]||[]),...newOpts])];return true}};
    add(S.insp.library);const t=(await DB.all('templates')).find(x=>x.name===S.insp.templateName);if(t&&!t.locked&&add(t.sections)){HIST.tpl=true;await DB.put('templates',t)}}
  await saveInsp();toast(`${nDone} thing${nDone===1?'':'s'} filled in on ${it.name}`)}
/* Data plate lines on screen: editable, with a remove button */
function plateLinesHTML(it){const R=mrowsOf(it).filter(x=>String(x.id).startsWith('pl_'));if(!R.length)return '';
  return `<div class="pllines">${R.map(x=>`<label class="pll"><span>${esc(x.name)}</span><input type="text" data-plrow="${it.id}:${x.id}" value="${esc(((it.msel||{})[x.id]||[])[0]||'')}" spellcheck="false"><button type="button" class="mini" data-a="plrowdel" data-item="${it.id}" data-r="${x.id}" data-x2="this row" title="Tap twice to remove" aria-label="Remove ${esc(x.name)}">&times;</button></label>`).join('')}</div>`}
/* Template editor: which data plate fields this item pulls */
function plateTplHTML(it,si,ii){const c=it.pcfg||plateDef(it),f=c.f||{};
  return `<div class="tmrow"><b style="font-size:13px">&#128269; Data plate reader</b>
   <label style="display:flex;gap:8px;align-items:center;font-size:14px"><input type="checkbox" data-tpcfg="${si}:${ii}:on" ${c.on?'checked':''} style="width:auto;flex:none"> Show "Read data plate" on this item</label>
   ${c.on?`<div class="muted" style="font-size:13px">Pull these from the plate:</div><div class="qchips">${PLATE_F.map(([k,l])=>`<label class="qchip${f[k]?' on':''}" style="display:inline-flex;gap:6px;align-items:center"><input type="checkbox" data-tpcfg="${si}:${ii}:${k}" ${f[k]?'checked':''} style="width:auto;flex:none">${esc(l)}</label>`).join('')}</div>
   <div class="muted" style="font-size:13px">Manufacturer, type and size tap this item's buttons (a missing one is added as a new button, here and in the template). Age taps the matching age comment (for example "At least 5 or more years old"), unless a comment with {year}, {made} or {age} already says it. Serial and model have no buttons, so they go on their own line under the item, like Material / type, and print in the report.</div>
   <div class="muted" style="font-size:13px"><b>In your own wording and color:</b> add a comment below, tap { } Insert and pick from "From the data plate", for example "Serial number: {serial}. Made in {year}, {age}." Reading the plate then picks that comment in place of the plain line.</div>`:''}</div>`}


/* ---------- In-app camera: take several photos in a row ---------- */
async function openCamera(it){
  await ROLL.ready().catch(()=>{});
  const fallback=()=>document.getElementById('cam_'+it.id).click();
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){fallback();return}
  let stream;try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1440}},audio:false})}
  catch(e){toast('Camera not available here, opening your phone camera');fallback();return}
  const track=stream.getVideoTracks()[0];let torch=false;const caps=track.getCapabilities?track.getCapabilities():{};
  /* A shot counts from the tap; its picture (blob, url) follows a moment later. Done waits for those (busy). */
  const insp=S.insp.id,shots=[],busy=new Set();const o=document.createElement('div');o.className='mk';o.setAttribute('role','dialog');o.setAttribute('aria-label','Camera');
  o.innerHTML=`<div class="mkbar"><b style="flex:1;padding-left:6px">${esc(it.name)}</b>${caps.torch?'<button data-torch>Light off</button>':''}<button data-native>Phone camera</button></div>
   <div class="mkstage" style="position:relative"><video playsinline muted autoplay style="max-width:100%;max-height:100%"></video><div data-flash style="position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;transition:opacity .15s"></div></div>
   <div class="mkbar" data-strip style="justify-content:flex-start;overflow-x:auto;flex-wrap:nowrap;min-height:64px"></div>
   <div class="mkbar"><button data-cancel style="flex:1">Cancel</button><button data-shoot aria-label="Take photo" style="width:72px;height:72px;border-radius:50%;background:#f2f6fa;border:5px solid #3a4652;padding:0"></button><button data-done class="save" style="flex:1">Done (0)</button></div>`;
  document.body.appendChild(o);const v=o.querySelector('video');v.srcObject=stream;
  const stop=()=>{stream.getTracks().forEach(t=>t.stop());o.remove()};
  const strip=o.querySelector('[data-strip]'),done=o.querySelector('[data-done]');
  const refresh=()=>{done.textContent=`Done (${shots.length})`;strip.innerHTML=shots.map((sh,i)=>`<div style="position:relative;flex:none">${sh.url?`<img src="${sh.url}" alt="" style="height:56px;border-radius:6px;display:block">`:'<div style="height:56px;width:74px;border-radius:6px;background:#3a4652"></div>'}<button data-rm="${i}" data-x2="this photo" aria-label="Remove (tap twice)" style="position:absolute;top:-6px;right:-6px;min-height:0;width:24px;height:24px;padding:0;border-radius:50%">&times;</button></div>`).join('');strip.scrollLeft=strip.scrollWidth};
  o.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-shoot')){if(!v.videoWidth)return;const f=o.querySelector('[data-flash]');f.style.opacity=.7;setTimeout(()=>f.style.opacity=0,120);
      const sc=Math.min(1,pq().px/Math.max(v.videoWidth,v.videoHeight));const c=document.createElement('canvas');c.width=Math.round(v.videoWidth*sc);c.height=Math.round(v.videoHeight*sc);
      c.getContext('2d').drawImage(v,0,0,c.width,c.height);
      if(ROLL.on()){/* the camera roll gets the whole picture, not the smaller report size */const at=Date.now();let r=c;if(sc<1){r=document.createElement('canvas');r.width=v.videoWidth;r.height=v.videoHeight;r.getContext('2d').drawImage(v,0,0)}r.toBlob(x=>ROLL.add(x,at),'image/jpeg',.92)}
      const sh={id:uid()};shots.push(sh);done.textContent=`Done (${shots.length})`;
      const p=new Promise(r=>c.toBlob(r,'image/jpeg',pq().q)).then(blob=>{if(sh.gone)return;if(!blob){const k=shots.indexOf(sh);if(k>=0)shots.splice(k,1);toast('Could not take that photo. Try again.')}else{sh.blob=blob;sh.url=URL.createObjectURL(blob);SHOTS.keep(sh,it,insp)}refresh()});busy.add(p);p.finally(()=>busy.delete(p))}
    else if(b.dataset.rm!==undefined){const [sh]=shots.splice(+b.dataset.rm,1);if(sh){sh.gone=true;SHOTS.drop([sh]);if(sh.url)URL.revokeObjectURL(sh.url)}refresh()}
    else if(b.hasAttribute('data-torch')){torch=!torch;try{await track.applyConstraints({advanced:[{torch}]});b.textContent=torch?'Light on':'Light off'}catch(err){}}
    else if(b.hasAttribute('data-native')){stop();fallback()}
    else if(b.hasAttribute('data-cancel')){if(shots.length&&!(await ask(`Discard ${shots.length} photo${shots.length>1?'s':''}?`,'Discard')))return;SHOTS.drop(shots);shots.forEach(x=>{x.gone=true;if(x.url)URL.revokeObjectURL(x.url)});stop()}
    else if(b.hasAttribute('data-done')){stop();while(busy.size)await Promise.all(busy);if(shots.length){const ok=await ADDP.add(it.id,shots,{ready:true,insp});SHOTS.drop(ok)}}
  });
}
/* Spell check for Proofread & edit (Jacob 2026-12-17). Works offline: Hunspell en_US dictionary + Typo.js in vendor/spell, saved with the app.
   Words added to the dictionary are kept in Report settings (REP.spellWords) so every device knows them. */
const SPELL_TRADE='GFCI GFCIs AFCI AFCIs HVAC PEX CSST TPR OSB PVC ABS CPVC soffit soffits fascia fascias efflorescence downspout downspouts underlayment flashings drip-edge sheathing joist joists rafter rafters truss trusses subfloor crawlspace crawlspaces sump backflow backdraft backdrafting bonding breaker breakers busbar neutrals unbonded overfused undersized oversized polybutylene galvanized kickout weatherstripping caulking caulked uncaulked grout regrout spalling spalled delaminated delamination wainscoting baluster balusters newel handrail handrails guardrail guardrails stairwell egress radon mildew microbial condensate evaporator furnace flue flues chimney chimneys creosote damper firebox hearth lintel lintels mortar tuckpointing parging rebar footings footer footers sill sills grading regrade downslope upslope septic leach dryer vent vents rangehood dishwasher disposal anti-tip unvented vented wye tee trap traps S-trap P-trap ductwork plenum thermocouple igniter inducer heat-exchanger refrigerant condenser AC A/C kW BTU BTUs amp amps amperage receptacle receptacles wirenut wirenuts romex Romex knob-and-tube aluminum shingles shingle reroof granule granules hail drywall sheetrock Sheetrock ok OK countertop countertops backsplash walkway walkways'.split(' ');
const SPELL={T:null,p:null,ign:new Set(),
  load(){if(this.T)return Promise.resolve(this.T);if(this.p)return this.p;
    this.p=(async()=>{if(!window.Typo)await new Promise((res,rej)=>{const sc=document.createElement('script');sc.src='vendor/spell/typo.js';sc.onload=res;sc.onerror=()=>{sc.remove();rej(new Error('The spelling dictionary is not on this device yet. Open the app once with signal.'))};document.head.appendChild(sc)});
      const g=async f=>{const r=await fetch('vendor/spell/'+f);if(!r.ok)throw new Error('The spelling dictionary is not on this device yet. Open the app once with signal.');return r.text()};
      const [aff,dic]=await Promise.all([g('en_US.aff'),g('en_US.dic')]);this.T=new Typo('en_US',aff,dic);return this.T})();
    this.p.catch(()=>{this.p=null});return this.p},
  mine(){return new Set([...SPELL_TRADE,...(REP.spellWords||[])].map(w=>w.toLowerCase()))},
  ok(w,M){if(w.length<2||/\d/.test(w)||/^[A-Z0-9\/&-]+$/.test(w))return true;const b=w.replace(/['’]s$/i,'').replace(/’/g,"'"),l=b.toLowerCase();
    if(M.has(l)||this.ign.has(l))return true;if(b.includes('-'))return b.split('-').every(x=>!x||this.ok(x,M));return this.T.check(b)||this.T.check(l)},
  async add(w){REP.spellWords=[...new Set([...(REP.spellWords||[]),w])];await saveRepNow()}};
const SPELL_RE=/[A-Za-z][A-Za-z'’\-]*[A-Za-z]|[A-Za-z]/g;
/* Mark misspelled words in the comments and notes of the laid-out report */
async function pfSpellMark(sheet){let T;try{T=await SPELL.load()}catch(e){toast(e.message);return -1}if(!sheet.isConnected)return -1;const M=SPELL.mine();let n=0;
  const els=[...sheet.querySelectorAll('[data-a="pfcm"],[data-a="pfit"]:not(.rhead)')];
  for(const el of els){const tw=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),nodes=[];while(tw.nextNode()){const t=tw.currentNode;if(t.parentElement.closest('[data-a]')===el)nodes.push(t)}
    for(const t of nodes){const s=t.data;let m,last=0,frag=null;SPELL_RE.lastIndex=0;
      while((m=SPELL_RE.exec(s))){const w=m[0].replace(/^['’\-]+|['’\-]+$/g,'');if(SPELL.ok(w,M))continue;frag=frag||document.createDocumentFragment();
        frag.append(s.slice(last,m.index));const mk=document.createElement('mark');mk.className='pfbad';mk.dataset.a='pfsp';mk.dataset.k=el.dataset.a+'|'+el.dataset.k;mk.dataset.w=w;mk.textContent=m[0];frag.append(mk);last=m.index+m[0].length;n++}
      if(frag){frag.append(s.slice(last));t.replaceWith(frag)}}}
  return n}
/* Replace a word in one comment or notes box, or everywhere in the inspection */
function spReplace(txt,w,r){return String(txt||'').replace(new RegExp('(^|[^A-Za-z\'’])'+w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![A-Za-z])','g'),(x,a)=>a+r)}
function spFields(k){const [a,id]=k.split('|');if(a==='pfcm'){const [iid,pid]=id.split(':'),it=findItem(iid),p=it&&(it.picked||[]).find(x=>x.id===pid);return p?[[p,'text']]:[]}
  const it=findItem(id);return it?[[it,'notes']]:[]}
function spAllFields(){const L=[];for(const s of S.insp.sections)for(const it of prnSec(s).items){for(const p of it.picked||[])L.push([p,'text']);if(it.notes)L.push([it,'notes'])}if(S.insp.notes)L.push([S.insp,'notes']);return L}
/* ---------- Proofread & edit (Jacob 2026-12-17): the report laid out in letter-size pages like the PDF, and every part can be tapped and changed.
   Changes go into the inspection itself (photo turned, sizes in insp.phsz, comment text/labels, section page breaks s.np, insp.split),
   so the Word report, the PDF and View report all match what is shown here. ---------- */
let PROOF=false;
const pfA=(a,k)=>PROOF?` data-a="${a}" data-k="${esc(k)}"`:'';
const pidOfURL=u=>{if(u===ROOM.BLANK)return '~room';for(const [k,v] of urlCache)if(v===u)return k;return ''};
/* Photo size in the report, in sixths of the page width (0 = the template's normal size) */
const PHSZ=[[0,'Normal'],[2,'Small (1/3)'],[3,'Half'],[4,'Large (2/3)'],[6,'Full width']];
const gridHTML=(urls,D,per,cls='rgrid',st='')=>{const Z=D._phsz||{},L=urls.map(u=>{const pid=pidOfURL(u);return {u,pid,n:(pid&&Z[pid])||0}});
  const ft=D.phPage!==false&&L.every(x=>x.pid)?' data-fit':'';
  if(!PROOF&&!L.some(x=>x.n))return `<div class="${cls}"${ft} style="grid-template-columns:repeat(${per},minmax(0,1fr))${st}">${urls.map(x=>`<img src="${x}" alt="">`).join('')}</div>`;
  const d=6/per;return `<div class="${cls}"${ft} style="grid-template-columns:repeat(6,minmax(0,1fr))${st}">${L.map(x=>{const n=Math.min(6,x.n||d);return `<img src="${x.u}" alt="" style="grid-column:span ${n}${n>=4?`;max-height:${n>=6?6.2:4.6}in`:''}"${PROOF&&x.pid?` data-a="pfph" data-k="${x.pid}"`:''}>`}).join('')}</div>`};
/* Turn a photo a quarter turn (deg 90 = right, -90 = left). The markup lines turn with it, so it can still be re-edited. */
async function rotPhoto(pid,deg){const r=await DB.get('photos',pid);if(!r)return false;const was={...r};
  const turn=async b=>{const bm=await createImageBitmap(b),c=document.createElement('canvas');c.width=bm.height;c.height=bm.width;const x=c.getContext('2d');x.translate(c.width/2,c.height/2);x.rotate(deg*Math.PI/180);x.drawImage(bm,-bm.width/2,-bm.height/2);
    return {b:await new Promise(res=>c.toBlob(res,'image/jpeg',.9)),W:bm.width,H:bm.height}};
  if(r.orig){const o=await turn(r.orig);r.orig=o.b;r.marks=(r.marks||[]).map(m=>({...m,p:m.p.map(([x,y])=>deg>0?[o.H-y,x]:[y,o.W-x])}))}
  r.blob=(await turn(r.blob)).b;await DB.put('photos',r);HIST.photo(pid,was,'Photo turned');const u=urlCache.get(pid);if(u){URL.revokeObjectURL(u);urlCache.delete(pid)}return true}
/* Where a photo lives in this inspection: an item, a section's own photos, a header spot or the cover */
function pfWhere(pid){const i=S.insp;if(i.cover===pid)return {cover:true};
  for(const s of i.sections){for(const it of s.items)if((it.photos||[]).includes(pid))return {s,it,list:it.photos};if((s.photos||[]).includes(pid))return {s,it:secPhItem(s),list:s.photos};
    for(const [,f] of HPK)if(s[f]===pid)return {s,head:f}}return {}}
async function vProof(){const i=S.insp;let r;PROOF=true;try{r=await pdfHTML(i)}finally{PROOF=false}S.pfHF=r.hf;
  const fit=localGet('pffit')!=='0';
  return topbar('Proofread & edit',i.info.address||'','back',`<button class="iconbtn" data-a="word" aria-label="Make Word report" style="font-size:14px;font-weight:700;width:auto;padding:0 10px">Word</button>`+(EMBEDDED?'':`<button class="iconbtn" data-a="print" aria-label="Print or save PDF" style="font-size:14px;font-weight:700;width:auto;padding:0 10px">PDF</button>`))+
  `<main class="pfmain"><div class="pftools"><span class="pfhint">Tap a photo, comment, item or section heading to change it. Changes save to the inspection, so Word and PDF match.</span>
   <span class="pfbtns"><button class="btn small" data-a="pftidy" title="Remove empty lines from notes and comments">&#10023; Remove blank lines</button>
   <button class="btn small${i.split?' primary':''}" data-a="pfsplit" aria-pressed="${!!i.split}" title="Fill the bottom of each page instead of moving a whole item to the next page">${i.split?'&#10003; ':''}Fill pages</button>
   <button class="btn small${S.pfSpell?' primary':''}" data-a="pfspell" aria-pressed="${!!S.pfSpell}">${S.pfSpell?'&#10003; ':''}abc Spell check</button>
   <button class="btn small" data-a="pfzoom">${fit?'Actual size':'Fit to screen'}</button></span></div>
   ${S.pfSpell?`<div class="pfspbar" id="pfspbar"><span id="pfspn">Checking spelling…</span><button class="btn small" data-a="pfspnext">Next &#9660;</button></div>`:''}
   <div class="pfwrap"><div class="pfzoom"><div class="pfsheet" id="pfsheet">${r.html}</div></div><div class="pfwait muted" id="pfwait">Laying out pages…</div></div>
   <input type="file" id="pf_cam" data-photo="" accept="image/*" capture="environment" hidden><input type="file" id="pf_gal" data-photo="" accept="image/*" multiple hidden></main>`}
/* Page layout on screen: letter paper, margins .75in top, .7in sides, .85in bottom (same as the PDF). Blocks that don't fit move to the next page. */
const PFPX={W:816,MT:72,MS:67,MB:82,GAP:22};
let pfSeq=0;
async function proofLayout(){const n=++pfSeq,sheet=document.getElementById('pfsheet');if(!sheet)return;const doc=sheet.querySelector('.pdfdoc');if(!doc)return;
  /* Pages are measured in real size, whatever the app's text size (uiZoom), like PHL.fit does. Otherwise larger text on the screen fills the pages too early */
  const zoom=sheet.parentElement;zoom.style.zoom=1/(parseFloat(getComputedStyle(document.documentElement).zoom)||1);
  await Promise.all([...sheet.querySelectorAll('img')].map(x=>x.decode().catch(()=>{})));if(n!==pfSeq||!sheet.isConnected)return;
  const hf=S.pfHF||{head:{l:'',c:'',r:''},foot:{l:'',c:'',r:''}},split=doc.classList.contains('pfsplit'),GAP=PFPX.GAP,W=hf.wide||{},MT=PFPX.MT+(W.xt||0),MB=PFPX.MB+(W.xb||0),PH=1056-MT-MB,
    /* Page 1 is the cover: without a header it keeps the normal margins */plain=!hf.cover,MT1=plain?PFPX.MT:MT,MB1=plain?PFPX.MB:MB,PH1=1056-MT1-MB1;
  /* Every photo can be tapped (header and cover photos too) */
  for(const im of sheet.querySelectorAll('img')){const pid=pidOfURL(im.getAttribute('src'));const own=pid&&(pfWhere(pid).it||pfWhere(pid).head||pfWhere(pid).cover);
    if(own){im.dataset.a='pfph';im.dataset.k=pid}else if(im.dataset.a){delete im.dataset.a;im.title='This picture comes from the template. Change it in Edit templates.'}}
  for(const sec of sheet.querySelectorAll('section[data-sid]')){const bd=sec.querySelector(':scope > .rband');if(bd){bd.dataset.a='pfsec';bd.dataset.k=sec.dataset.sid}}
  const hfRow=(o,k)=>['l','c','r'].map(x=>`<span>${esc(o[x]||'').replace(/\n/g,'<br>')}</span>`).join('');
  const wide=(p,H)=>`<div class="pfhf pfwide pf${p}" style="height:${H}px">${HFW.html(p,W[p],`<div class="pfspots" style="font-size:${hf.sz||8}pt">${hfRow(hf[p])}</div>`)}</div>`;
  const head=W.head?wide('head',MT):`<div class="pfhf pfhead${hf.line&&['l','c','r'].some(k=>(hf.head[k]||'').trim())?' line':''}" style="height:${MT}px;font-size:${hf.sz||8}pt">${hfRow(hf.head)}</div>`;
  const foot=W.foot?wide('foot',MB):`<div class="pfhf pffoot" style="height:${MB}px;font-size:${hf.sz||8}pt${['l','r'].some(k=>(hf.foot[k]||'').trim())?'':';grid-template-columns:0 1fr 0'}">${hfRow(hf.foot)}</div>`;
  const blank=(px,why)=>px>140?`<div class="pfblank" style="flex:1"><span>Blank space${why}</span></div>`:'<div style="flex:1"></div>';
  const first=document.createElement('div');first.className='pfgap';first.innerHTML=hf.cover?head:`<div class="pfhf" style="height:${MT1}px"></div>`;doc.prepend(first);
  /* Page k's footer */const footOf=k=>k===1&&plain?`<div class="pfhf pffoot" style="height:${MB1}px"></div>`:foot.replace('pffoot"','pffoot" data-pg="'+k+'"');
  /* The blocks that are kept whole on a page */
  const A=[];const walk=(el,forced)=>{let f=forced;for(const c of el.children){if(c.classList.contains('pfgap'))continue;
    const isSec=c.tagName==='SECTION',fb=isSec&&(c.classList.contains('pbreak')||c.classList.contains('pcover'));
    if(isSec||(c.classList.contains('ritem')&&(split||c.offsetHeight>PH))){walk(c,f||(c.classList.contains('pbreak')?c:null));f=null;continue}
    A.push({el:c,forced:f||(c.classList.contains('phnew')?c:null)});f=null}};walk(doc,null);
  const top0=()=>sheet.getBoundingClientRect().top,pos=el=>{const r=el.getBoundingClientRect(),t=top0();return [r.top-t,r.bottom-t]};
  let pageTop=MT1,page=1,last=MT1;const room=()=>page===1?PH1:PH;const gaps=[];
  for(const a of A){if(!a.el.offsetHeight&&!a.el.offsetWidth)continue;let [t,b]=pos(a.el);
    const brk=a.forced&&t>pageTop+4,over=b>pageTop+room()&&t>pageTop+4;
    if(brk||over){const rem=Math.max(0,pageTop+room()-t),g=document.createElement('div');g.className='pfgap';
      const sid=brk&&a.forced.dataset&&!a.forced.classList.contains('phnx')&&a.forced.dataset.sid;/* phnx: a break after photos on their own page (OWNP), which has no × here */
      g.innerHTML=blank(rem,a.el.classList.contains('phpage')?' (the photos start a new page)':brk?' (this section starts a new page)':' (the next part is kept whole on the next page)')+footOf(page)+
        `<div class="pfbrk" style="height:${GAP}px">${sid?`<button type="button" class="pfnp" data-a="pfnp" data-k="${sid}">&#10005; Remove this page break</button>`:''}</div>`+head;
      g.style.height=(rem+(page===1?MB1:MB)+GAP+MT)+'px';a.el.before(g);gaps.push(g);page++;[t,b]=pos(a.el);pageTop=t}
    last=Math.max(last,b)}
  const end=document.createElement('div');end.className='pfgap';const rem=Math.max(0,pageTop+room()-last);end.style.height=(rem+(page===1?MB1:MB))+'px';end.innerHTML='<div style="flex:1"></div>'+footOf(page);doc.append(end);
  /* Page numbers */
  const pages=page;for(const f of sheet.querySelectorAll('.pfhf'))f.innerHTML=f.innerHTML.replace(/\{pages\}/g,pages);
  let hp=1;for(const g of [first,...gaps]){const h=g.querySelector('.pfhead');if(h)h.innerHTML=h.innerHTML.replace(/\{page\}/g,hp);hp++}
  for(const f of sheet.querySelectorAll('.pffoot[data-pg]'))f.innerHTML=f.innerHTML.replace(/\{page\}/g,f.dataset.pg);
  pfFit();document.getElementById('pfwait')?.remove();
  if(S.pfSpell){const c=await pfSpellMark(sheet),el=document.getElementById('pfspn');if(el&&n===pfSeq)el.textContent=c<0?'Spell check could not start':c?`${c} word${c===1?'':'s'} to check. Tap a red word to fix it.`:'No spelling mistakes found.'}
  if(S.pfY!=null){scrollTo(0,S.pfY);S.pfY=null}}
function pfFit(){const z=document.querySelector('.pfzoom'),w=document.querySelector('.pfwrap');if(!z||!w)return;
  const k=localGet('pffit')==='0'?1:Math.min(1,(w.clientWidth-16)/PFPX.W);z.style.zoom=k;pfFrames()}
/* Page border: placed again whenever the zoom changes, since a zoomed page rounds its lines a little differently */
function pfFrames(){const sheet=document.getElementById('pfsheet');if(!sheet)return;sheet.querySelectorAll('.pfframe').forEach(x=>x.remove());const G=[...sheet.querySelectorAll('.pfgap')];if(G.length<2)return;
  const r=sheet.getBoundingClientRect(),q=sheet.offsetWidth/r.width,Y=e=>(e.getBoundingClientRect().bottom-r.top)*q,x=S.pfHF||{},xt=(x.wide||{}).xt||0,T=G.slice(0,-1).map((g,k)=>Y(g)-PFPX.MT-(k||x.cover?xt:0)),end=Y(G[G.length-1]);
  PBDR.proof(S.pfHF&&S.pfHF.bd,sheet,T.map((t,k)=>[t,(k+1<T.length?T[k+1]-PFPX.GAP:end)-t]))}
addEventListener('resize',()=>{if(S.view==='proof')pfFit()});
async function pfRedraw(){await saveInsp();S.pfY=scrollY;await render()}
/* Small sheet that opens from the bottom */
function pfSheet(html,wire){const o=document.createElement('div');o.className='overlay';o.innerHTML=`<div class="dialog pfdlg" role="dialog" aria-modal="true">${html}</div>`;document.body.appendChild(o);
  const close=()=>o.remove();o.addEventListener('click',e=>{if(e.target===o||e.target.closest('[data-x]'))close()});wire(o.firstElementChild,close);return o}
async function pfAct(a,b){const i=S.insp,k=b.dataset.k;
  if(a==='pfzoom'){localSet('pffit',localGet('pffit')==='0'?'1':'0');b.textContent=localGet('pffit')==='0'?'Fit to screen':'Actual size';pfFit();return}
  if(a==='pfspell'){S.pfSpell=!S.pfSpell;S.pfSpI=0;return pfRedraw()}
  if(a==='pfspnext'){const L=[...document.querySelectorAll('mark.pfbad')];if(!L.length){toast('No words left to check');return}const y=scrollY+120;const nx=L.find(x=>x.getBoundingClientRect().top+scrollY>y+4)||L[0];
    window.scrollTo({top:nx.getBoundingClientRect().top+scrollY-160,behavior:'smooth'});nx.classList.add('pfcur');setTimeout(()=>nx.classList.remove('pfcur'),1500);return}
  if(a==='pfsp'){const w=b.dataset.w,F=spFields(k);
    pfSheet(`<b>Spelling: <span class="pfbad" style="font-size:1.1em">${esc(w)}</span></b><div class="muted" data-sg>Finding suggestions…</div><div class="pfsugs" data-sl></div>
      <label class="f">Or type the right spelling<input type="text" data-own value="${esc(w)}" autocapitalize="off" spellcheck="true"></label>
      <label class="row" style="gap:8px;align-items:center;font-weight:400"><input type="checkbox" data-all checked style="width:auto"> Fix it everywhere in this report</label>
      <div class="row" style="gap:8px"><button type="button" class="btn grow" data-addw>+ Add to dictionary</button><button type="button" class="btn grow" data-ign>Ignore</button></div>
      <div class="row" style="gap:8px"><button type="button" class="btn grow" data-x>Cancel</button><button type="button" class="btn primary grow" data-ok>Fix</button></div>`,(d,close)=>{
      const fix=r=>{if(!r||r===w)return;const L=d.querySelector('[data-all]').checked?spAllFields():F;let c=0;for(const [o,f] of L){const v=spReplace(o[f],w,r);if(v!==o[f]){o[f]=v;c++}}close();toast(`Changed in ${c} place${c===1?'':'s'}`);pfRedraw()};
      const own=d.querySelector('[data-own]');
      setTimeout(()=>{let sg=[];try{sg=SPELL.T?SPELL.T.suggest(w,6):[]}catch(e){}d.querySelector('[data-sg]').textContent=sg.length?'Tap the right word:':'No suggestions. Type the right spelling below.';
        d.querySelector('[data-sl]').innerHTML=sg.map(x=>`<button type="button" class="btn" data-sug="${esc(x)}">${esc(x)}</button>`).join('');
        d.querySelectorAll('[data-sug]').forEach(x=>x.onclick=()=>fix(x.dataset.sug))},30);
      d.querySelector('[data-ok]').onclick=()=>fix(own.value.trim());
      d.querySelector('[data-addw]').onclick=async()=>{close();await SPELL.add(w);toast(`"${w}" added to the dictionary on every device`);pfRedraw()};
      d.querySelector('[data-ign]').onclick=()=>{close();SPELL.ign.add(w.toLowerCase().replace(/['’]s$/,''));pfRedraw()}});return}
  if(a==='pfsplit'){i.split=!i.split;toast(i.split?'Items can now split across pages, so pages fill up':'Each item is kept whole on one page again');return pfRedraw()}
  if(a==='pftidy'){let n=0;const t=x=>{const y=String(x||'').replace(/[ \t]+$/gm,'').replace(/\n{2,}/g,'\n').trim();if(y!==String(x||''))n++;return y};
    for(const s of i.sections)for(const it of s.items){if(it.notes!=null)it.notes=t(it.notes);for(const p of it.picked||[])p.text=t(p.text);const L=(it.picked||[]).length;it.picked=(it.picked||[]).filter(p=>p.text);n+=L-it.picked.length}
    if(i.notes!=null)i.notes=t(i.notes);toast(n?`Removed blank lines in ${n} place${n===1?'':'s'}`:'No blank lines found');return pfRedraw()}
  if(a==='pfnp'){const s=i.sections.find(x=>x.id===k);if(!s)return;s.np=false;toast(`${s.name} no longer starts a new page`);return pfRedraw()}
  if(a==='pfsec'){const s=i.sections.find(x=>x.id===k);if(!s)return;const D=await designOf(i),np=secNP(s,D);
    pfSheet(`<b>${esc(s.name)}</b><label class="row" style="gap:10px;align-items:center;font-weight:400"><input type="checkbox" data-np ${np?'checked':''} style="width:auto"> Start this section on a new page</label>
      <div class="muted">Only for this report. The template stays as it is.</div>
      <label class="btn" for="pf_gal" data-add="sp-${s.id}">+ Add section photos</label>
      <button type="button" class="btn" data-open>Open this section in the inspection</button><button type="button" class="btn primary" data-x>Done</button>`,(d,close)=>{
      d.querySelector('[data-np]').onchange=e=>{s.np=e.target.checked;close();pfRedraw()};
      d.querySelector('[data-add]').onclick=()=>{document.getElementById('pf_gal').dataset.photo='sp-'+s.id;S.pfY=scrollY;close()};
      d.querySelector('[data-open]').onclick=()=>{close();S.sec=i.sections.indexOf(s);go('sec')}});return}
  if(a==='pfph'){const W=pfWhere(k),url=await photoURL(k),Z=i.phsz||{},cur=Z[k]||0,inGrid=!!W.list;
    pfSheet(`<b>Photo${W.it&&W.it.name?': '+esc(W.it.name):W.head?' in the section header':W.cover?' on the cover':''}</b><img src="${url}" alt="" class="pfprev">
      <div class="row" style="gap:8px"><button type="button" class="btn grow" data-rot="-90">&#10226; Turn left</button><button type="button" class="btn grow" data-rot="90">Turn right &#10227;</button></div>
      ${inGrid?`<div class="muted">Size in the report</div><div class="seg pfsz">${PHSZ.map(([v,l])=>`<button type="button" class="${cur===v?'on':''}" data-sz="${v}">${l}</button>`).join('')}</div>
      <div class="row" style="gap:8px"><button type="button" class="btn grow" data-mv="-1">&#9664; Move earlier</button><button type="button" class="btn grow" data-mv="1">Move later &#9654;</button></div>`:''}
      <div class="row" style="gap:8px">${W.it||W.head||W.cover?`<button type="button" class="btn grow" data-mk>&#9998; Mark up</button>`:''}${inGrid?`<button type="button" class="btn grow danger" data-del>Delete photo</button>`:''}</div>
      <button type="button" class="btn primary" data-x>Done</button>`,(d,close)=>{
      d.querySelectorAll('[data-rot]').forEach(x=>x.onclick=async()=>{x.disabled=true;await rotPhoto(k,+x.dataset.rot);i.updatedAt=Date.now();d.querySelector('.pfprev').src=await photoURL(k);x.disabled=false;S.pfDirty=1});
      d.querySelectorAll('[data-sz]').forEach(x=>x.onclick=()=>{const v=+x.dataset.sz;i.phsz={...(i.phsz||{})};if(v)i.phsz[k]=v;else delete i.phsz[k];close();pfRedraw()});
      d.querySelectorAll('[data-mv]').forEach(x=>x.onclick=async()=>{const L=W.list,used=await PORD.used(k),n=L.filter(p=>!used.has(p)),j=n.indexOf(k)+ +x.dataset.mv;/* header photos are passed over */if(j<0||j>=n.length){toast(j<0?'Already the first photo':'Already the last photo');return}L.splice(0,L.length,...PORD.move(L,k,j,used));close();pfRedraw()});
      const mk=d.querySelector('[data-mk]');if(mk)mk.onclick=async()=>{close();S.pfY=scrollY;await openMarkup(W.it,k)};
      const del=d.querySelector('[data-del]');if(del)del.onclick=async()=>{close();if(!(await ask('Delete this photo from the inspection?','Delete')))return;W.list.splice(W.list.indexOf(k),1);hpUnlink(k);if(i.phsz)delete i.phsz[k];await DB.del('photos',k);pfRedraw()};
      d.closest('.overlay').addEventListener('click',e=>{if((e.target===d.parentElement||e.target.closest('[data-x]'))&&S.pfDirty){S.pfDirty=0;pfRedraw()}})});return}
  if(a==='pfcm'){const [iid,pkid]=k.split(':'),it=findItem(iid),p=it&&(it.picked||[]).find(x=>x.id===pkid);if(!p)return;
    const LB=await TRS.lblsOf(i);let lab=p.label||'',st=null;
    pfSheet(`<b>Comment: ${esc(it.name)}</b><textarea data-pfc rows="${Math.min(10,Math.max(3,Math.ceil(p.text.length/45)))}" style="${styleCSS(p)}" aria-label="Comment text">${esc(p.text)}</textarea>
      ${LB.length?`<div class="muted">Label (sets the look and whether it goes in the Summary)</div><div class="lbls pflbls">${LB.map(l=>`<button type="button" class="lbl${lab===l.k?' on':''}" style="${styleCSS(l)}" data-lk="${esc(l.k)}">${esc(l.name)}</button>`).join('')}<button type="button" class="lbl${lab?'':' on'}" data-lk="">No label</button></div>`:''}
      <div class="row" style="gap:8px"><button type="button" class="btn grow" data-sty>Aa Style</button><button type="button" class="btn grow danger" data-del>Remove from report</button></div>
      <div class="row" style="gap:8px"><button type="button" class="btn grow" data-x>Cancel</button><button type="button" class="btn primary grow" data-ok>Save</button></div>`,(d,close)=>{
      const ta=d.querySelector('textarea');
      d.querySelectorAll('[data-lk]').forEach(x=>x.onclick=()=>{lab=x.dataset.lk;d.querySelectorAll('[data-lk]').forEach(y=>y.classList.toggle('on',y===x));const l=LB.find(y=>y.k===lab);ta.setAttribute('style',styleCSS(l?sty(l):(st||sty({}))))});
      d.querySelector('[data-sty]').onclick=async()=>{const r=await styleDialog({...p,...(st||{})},{text:ta.value});if(r){st=sty(r);ta.setAttribute('style',styleCSS(st))}};
      d.querySelector('[data-del]').onclick=()=>{close();it.picked=it.picked.filter(x=>x.id!==p.id&&x.under!==p.id);pfRedraw()};
      d.querySelector('[data-ok]').onclick=()=>{const t=ta.value.trim();if(!t){toast('Type the comment, or tap Remove');return}p.text=t;
        if(lab!==(p.label||'')){const l=LB.find(y=>y.k===lab);if(l){Object.assign(p,sty(l));p.label=l.k}else{Object.assign(p,sty({}));delete p.label}}
        if(st)Object.assign(p,st);close();pfRedraw()};setTimeout(()=>ta.focus(),50)});return}
  if(a==='pfit'){const it=findItem(k);if(!it)return;const s=i.sections.find(x=>x.items.includes(it));
    pfSheet(`<b>${esc((s?s.name+': ':'')+it.name)}</b>
      <div class="row" style="gap:8px"><label class="btn grow" for="pf_cam" data-add>&#128247; Take photo</label><label class="btn grow" for="pf_gal" data-add>+ Add photos</label></div>
      <label class="f">Add a comment<textarea rows="3" data-new placeholder="Type a comment to add to this item"></textarea></label>
      <label class="f">Notes<textarea rows="3" data-notes>${esc(it.notes||'')}</textarea></label>
      <button type="button" class="btn" data-open>Open this item in the inspection</button>
      <div class="row" style="gap:8px"><button type="button" class="btn grow" data-x>Cancel</button><button type="button" class="btn primary grow" data-ok>Save</button></div>`,(d,close)=>{
      /* what was typed is kept whichever button is tapped */
      const keep=()=>{const t=d.querySelector('[data-new]').value.trim(),n=d.querySelector('[data-notes]').value;if(!t&&n===(it.notes||''))return false;if(t){it.picked=it.picked||[];it.picked.push({id:uid(),text:t,...sty({})})}it.notes=n;return true};
      d.querySelectorAll('[data-add]').forEach(x=>x.onclick=()=>{const c=document.getElementById('pf_cam'),g=document.getElementById('pf_gal');if(c)c.dataset.photo=it.id;if(g)g.dataset.photo=it.id;S.pfY=scrollY;if(keep())saveInsp();close()});
      d.querySelector('[data-open]').onclick=async()=>{const ch=keep();close();if(ch){i.updatedAt=Date.now();await saveInsp()}S.sec=i.sections.indexOf(s);go('sec')};
      d.querySelector('[data-ok]').onclick=()=>{keep();close();pfRedraw()}});return}}
/* ---------- Photo markup: arrows, circles, boxes, freehand ---------- */
/* Draws one mark. m.w = line width in the canvas's own pixels. Also used for the thumbnails (03c-thumbnails.js). */
function drawMark(ctx,m){const [a,b]=[m.p[0],m.p[m.p.length-1]];ctx.save();ctx.strokeStyle=m.c;ctx.fillStyle=m.c;ctx.lineWidth=m.w;ctx.lineCap='round';ctx.lineJoin='round';
  ctx.shadowColor=MKOPT.lum(m.c)<.12?'rgba(255,255,255,.6)':'rgba(0,0,0,.55)';ctx.shadowBlur=m.w*.8;ctx.beginPath();
  if(m.t==='text'){const fs=m.w*7;ctx.shadowBlur=0;ctx.font=`700 ${fs}px system-ui,Arial,sans-serif`;ctx.textBaseline='middle';
    const lines=String(m.s).split('\n'),tw=Math.max(...lines.map(l=>ctx.measureText(l).width)),pad=fs*.3,lh=fs*1.2,x=a[0],y=a[1];
    ctx.fillStyle=MKOPT.lum(m.c)>.65?'rgba(0,0,0,.72)':'rgba(255,255,255,.88)';ctx.fillRect(x-pad,y-lh/2-pad,tw+pad*2,lh*lines.length+pad*2-lh*.2);
    ctx.fillStyle=m.c;lines.forEach((l,i)=>ctx.fillText(l,x,y+i*lh));ctx.restore();return}
  if(m.t==='pen'){ctx.moveTo(m.p[0][0],m.p[0][1]);for(const q of m.p)ctx.lineTo(q[0],q[1]);ctx.stroke()}
  else if(m.t==='box'){ctx.strokeRect(Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]))}
  else if(m.t==='circle'){ctx.ellipse((a[0]+b[0])/2,(a[1]+b[1])/2,Math.abs(b[0]-a[0])/2||1,Math.abs(b[1]-a[1])/2||1,0,0,Math.PI*2);ctx.stroke()}
  else if(m.t==='arrow'){const ang=Math.atan2(b[1]-a[1],b[0]-a[0]),h=Math.min(m.w*4.5,Math.hypot(b[0]-a[0],b[1]-a[1])*.75);
    ctx.lineWidth=h/4.5;/* a fat arrow drawn very short gets smaller as a whole, so it still looks like an arrow */
    ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0]-Math.cos(ang)*h*.6,b[1]-Math.sin(ang)*h*.6);ctx.stroke();
    ctx.beginPath();ctx.moveTo(b[0],b[1]);ctx.lineTo(b[0]-h*Math.cos(ang-.45),b[1]-h*Math.sin(ang-.45));ctx.lineTo(b[0]-h*Math.cos(ang+.45),b[1]-h*Math.sin(ang+.45));ctx.closePath();ctx.fill()}
  ctx.restore()}
async function openMarkup(it,pid){
  const rec=await DB.get('photos',pid);if(!rec)return;
  let base;try{base=await createImageBitmap(rec.orig||rec.blob)}catch(e){toast('Could not open this photo');return}
  const W=base.width,H=base.height,LW=Math.max(4,Math.round(Math.max(W,H)/160));
  let marks=JSON.parse(JSON.stringify(rec.marks||[])),tool='arrow',color=MKOPT.color(),wide=MKOPT.wide(),cur=null;
  const TOOLS=[['arrow','Arrow'],['circle','Circle'],['box','Box'],['pen','Draw'],['text','Text']];
  const o=document.createElement('div');o.className='mk';o.setAttribute('role','dialog');o.setAttribute('aria-label','Mark up photo');
  o.innerHTML=`<div class="mkbar">${TOOLS.map(([k,l])=>`<button data-tool="${k}" class="${k===tool?'on':''}">${l}</button>`).join('')}</div>
   <div class="mkstage"><canvas width="${W}" height="${H}"></canvas></div>
   <div class="mkbar mkcols">${palRow('mark','mark',color)}</div>
   <div class="mkbar">${MKOPT.wideHTML(wide)}<button data-undo>Undo</button><button data-clear>Clear</button></div>
   <div class="mkbar"><button data-cancel style="flex:1">Cancel</button><button data-cover>Use as cover</button><button data-save class="save" style="flex:1">Save</button></div>`;
  document.body.appendChild(o);
  const cv=o.querySelector('canvas'),ctx=cv.getContext('2d'),stage=o.querySelector('.mkstage');
  const fit=()=>{const r=stage.getBoundingClientRect();const k=Math.min(r.width/W,r.height/H);cv.style.width=W*k+'px';cv.style.height=H*k+'px'};fit();
  const ro=new ResizeObserver(fit);ro.observe(stage);/* also when the RGB boxes open or close */
  const showCol=()=>{color=MKOPT.color(color);o.querySelectorAll('[data-col]').forEach(x=>x.classList.toggle('on',x.dataset.col===color));o.querySelector('.palrow').dataset.cur=color};document.addEventListener('palchange',showCol);
  const draw=()=>{ctx.drawImage(base,0,0);for(const m of marks)drawMark(ctx,m);if(cur)drawMark(ctx,cur)};draw();
  const pt=e=>{const r=cv.getBoundingClientRect();return [Math.round((e.clientX-r.left)*W/r.width),Math.round((e.clientY-r.top)*H/r.height)]};
  const askText=()=>new Promise(res=>{const d=document.createElement('div');d.className='overlay';d.style.zIndex=1001;
    d.innerHTML=`<form class="dialog"><b>Label text</b><textarea rows="2" placeholder="e.g. Missing flashing" required></textarea><div class="row"><button type="button" class="btn grow" data-x>Cancel</button><button class="btn primary grow">Add label</button></div></form>`;
    document.body.appendChild(d);const ta=d.querySelector('textarea');ta.focus();d.querySelector('[data-x]').onclick=()=>{d.remove();res(null)};d.querySelector('form').onsubmit=ev=>{ev.preventDefault();d.remove();res(ta.value.trim()||null)}});
  cv.addEventListener('pointerdown',async e=>{e.preventDefault();const q=pt(e);
    if(tool==='text'){const t=await askText();if(t){marks.push({t:'text',c:color,w:LW,p:[q],s:t});draw()}return}
    cv.setPointerCapture(e.pointerId);cur={t:tool,c:color,w:Math.round(LW*wide*10)/10,p:[q,q]};draw()});
  cv.addEventListener('pointermove',e=>{if(!cur)return;const q=pt(e);if(cur.t==='pen')cur.p.push(q);else cur.p[1]=q;draw()});
  const end=()=>{if(!cur)return;const [a,b]=[cur.p[0],cur.p[cur.p.length-1]];if(cur.t==='pen'?cur.p.length>2:Math.hypot(b[0]-a[0],b[1]-a[1])>LW*2)marks.push(cur);cur=null;draw()};
  cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
  const close=()=>{ro.disconnect();document.removeEventListener('palchange',showCol);o.remove()};
  o.addEventListener('click',async e=>{const t=e.target.closest('button');if(!t)return;
    if(t.dataset.tool){tool=t.dataset.tool;o.querySelectorAll('[data-tool]').forEach(x=>x.classList.toggle('on',x===t));o.querySelectorAll('[data-wide]').forEach(x=>x.disabled=tool==='text')/* labels have one size */}
    else if(t.dataset.col){color=t.dataset.col;localSet('mkcol',color,true);showCol()}
    else if(t.dataset.wide){wide=+t.dataset.wide;localSet('mkwide',wide,true);o.querySelectorAll('[data-wide]').forEach(x=>{x.classList.toggle('on',x===t);x.setAttribute('aria-pressed',x===t)})}
    else if(t.hasAttribute('data-undo')){marks.pop();draw()}
    else if(t.hasAttribute('data-clear')){marks=[];draw()}
    else if(t.hasAttribute('data-cancel'))close();
    else if(t.hasAttribute('data-cover')){const blob=await new Promise(r=>cv.toBlob(r,'image/jpeg',0.85));const id=uid();await DB.put('photos',{id,blob,inspectionId:S.insp.id});
      if(S.insp.cover)await DB.del('photos',S.insp.cover);S.insp.cover=id;await saveInsp();toast('Set as the report cover photo')}
    else if(t.hasAttribute('data-save')){
      const was={...rec};rec.orig=rec.orig||rec.blob;rec.marks=marks;
      rec.blob=marks.length?await new Promise(r=>cv.toBlob(r,'image/jpeg',0.8)):rec.orig;
      await DB.put('photos',rec);HIST.photo(pid,was,'Photo markup changed');const u=urlCache.get(pid);if(u){URL.revokeObjectURL(u);urlCache.delete(pid)}
      try{if(THUMB.has())await THUMB.make(pid)}catch(e){console.warn('thumbnail',pid,e)}/* the small photo shows the marks right away */
      S.insp.updatedAt=Date.now();await saveInsp();close();await rerender();toast('Photo saved')}
  });
}
