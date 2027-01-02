/* ---------- Undo and redo on every other screen (Jacob 2026-12-26: "undo and redo for all changes") ----------
   The same two buttons in the top bar everywhere. Which steps they use depends on the screen (UR.main):
   - inspection, Proofread & edit: HIST. Edit template: THIST (both in 04e-undo-steps.js).
   - screens with one open record: DHIST. A booking, client, agent or report design only saves with its Save button, so Undo changes what is
     on the screen and Save keeps it. A quote saves by itself, so there it is saved right away. The New inspection form works the same way.
   - everything else: LHIST, the list of saved changes (booking saved, client deleted, price changed, app color changed...).
   LHIST is filled by DB.put / DB.del / localSet themselves, so new features are covered without extra code. A save the app does on its own
   (calendar sync, a client signing by email) must pass bg=true to DB.put / putO, or it would show up as something the person did.
   A step holds only the parts that changed. Undo puts those back into the record as it is now, so work done since, here or on another device, stays.
   Not covered on purpose: signatures and emails already sent, invoice numbers, PINs, who uses this device, Google connections,
   restoring a backup and Start fresh. */
const REP0=JSON.parse(JSON.stringify(REP));
const LHIST={__proto__:HIST,past:[],next:[],obj:null,cur:new Map(),busy:false,MAX:40,CHARS:3e7,G:0,no:-1,live:false,
  root:()=>true,look(){},note(){},save(){},where:()=>null,on:()=>true,can:()=>true,tail:()=>'',
  /* one tap, or typing in one box until a pause, is one step */
  act(){this.G++;this.live=true},
  /* what the current tap goes on to save is not a step (restoring a backup) */
  skip(){this.no=this.G},
  clear(){this.past=[];this.next=[];UR.paint()},
  SETS:new Set(['office','report','fieldopts','cmtlib','palette']),STORES:new Set(['jobs','clients','realtors','quotes','expenses','receipts','bank','templates','inspections']),
  /* parts that are never a step and never put back */
  SKIP:{'*':['id','updatedAt','createdAt','_u','_by','_base','_b','_h','_s','_un'],jobs:['log','calDirty','ev','evx','esign','esignX','agree','agreeDoc','repSent','invNo','invAt','invOld','reqMarked','noAuto','online','webSt','walk'],
    quotes:['no','sentAt','sentVia','lastSent','sends','follows','reqMarked','total'],office:['dellog','bkStart','signSecret','pinVault','pinResets'],report:['delPin']},
  skips(s,id,k){return this.SKIP['*'].includes(k)||(this.SKIP[s==='settings'?id:s]||[]).includes(k)},
  /* the same, deeper inside a part: calendar ids, PINs, use counts */
  DROP:{office:new Set(['calId','shared','calDirty','pinH','pinE','key']),radon:new Set(['log']),use:new Set(['uses']),none:new Set()},
  drop(s,id,k){return s==='templates'||id==='cmtlib'?this.DROP.use:id==='office'?this.DROP.office:id==='report'&&k==='radon'?this.DROP.radon:this.DROP.none},
  js(v,D){return v===undefined?undefined:D.size?JSON.stringify(v,(k,x)=>D.has(k)?undefined:x):JSON.stringify(v)},
  same(a,b,D){const x=this.js(a,D),y=this.js(b,D);return x===y||(x!==undefined&&y!==undefined&&x.length===y.length&&stab(JSON.parse(x))===stab(JSON.parse(y)))},
  /* v with the dropped parts taken from c, the record as it is now */
  carry(v,c,D){if(!D.size)return v;if(Array.isArray(v))return idList(v)&&Array.isArray(c)?v.map(x=>{const m=c.find(y=>y&&y.id===x.id);return m?this.carry(x,m,D):x}):v;
    if(!isObj(v)||!isObj(c))return v;const o={};for(const k of Object.keys(v))if(!D.has(k))o[k]=this.carry(v[k],c[k],D);for(const k of D)if(k in c)o[k]=c[k];return o},
  def(id){return id==='office'?OFF0:id==='report'?REP0:id==='palette'?PALDEF():id==='cmtlib'?{groups:[]}:{map:{}}},
  tracks(s,id){if(!this.live||this.busy||HIST.busy||this.no===this.G||!DB.db)return false;id=String(id);if(id.startsWith('_')||id.startsWith('tmpex')||id.startsWith('tst-'))return false;
    if(s==='settings')return this.SETS.has(id);
    /* picking a comment counts its use in the template on every tap: only real template changes are read and compared */
    if(s==='templates'&&HIST.VIEWS.includes(S.view))return !!HIST.tpl;return this.STORES.has(s)},
  /* DB.put, before it writes. The tap it belongs to is taken now: a slow save can end after the next tap. */
  async before(s,id,bg){const g=this.useG??this.G;this.useG=null;if(bg||!this.tracks(s,id))return null;
    if(s==='inspections')return {g,old:await DB.run('inspections','readonly',o=>o.getKey(id))!==undefined?null:undefined};
    try{return {g,old:await DB.get(s,id)}}catch(e){return null}},
  after(s,v,t){try{if(this.busy||t.old===null)return;const id=v.id;let e;
      if(t.old===undefined&&s!=='settings')e={s,id,k:'new',rec:this.fp(s,v),label:this.title(s,v)};
      else{const old=t.old||this.def(id),ch=new Map();for(const k of new Set([...Object.keys(old),...Object.keys(v)])){if(this.skips(s,id,k))continue;if(!this.same(old[k],v[k],this.drop(s,id,k)))ch.set(k,[old[k],v[k]].map(x=>x===undefined?undefined:JSON.stringify(x)))}
        if(!ch.size)return;e={s,id,k:'mod',ch,label:this.words(s,old,v,ch),now:this.STORES.has(s)?this.fp(s,v):null}}
      this.push(e,t.g)}catch(x){console.warn('undo step',x)}},
  gone(s,id,rec){this.push({s,id,k:'del',rec:['inspections','templates','receipts'].includes(s)?null:rec,label:this.title(s,rec)},this.G)},
  /* a new record may only be taken away again while it is still as it was made */
  fp(s,v){const o={};for(const k of Object.keys(v).sort())if(!this.skips(s,v.id,k)&&k!=='library'&&k!=='libRef'&&k!=='miles'&&k!=='mins'&&k!=='milesFor')o[k]=v[k];return LIB.fp(stab(o))},
  push(e,g){if(S.view==='quote'&&e.s==='quotes'&&S.job&&S.job.id===e.id)g='q-'+e.id;/* one visit to a quote is one step: on the quote itself DHIST has the small ones */
    const l=this.past[this.past.length-1];let st=l;
    if(l&&l.g===g&&!this.next.length){const o=l.e.find(x=>x.s===e.s&&x.id===e.id&&(x.k!=='pref'||x.key===e.key));
      if(!o)l.e.push(e);
      else if(o.k==='new'){if(e.k==='del')l.e.splice(l.e.indexOf(o),1);else o.rec=e.now||o.rec}
      else if(e.k==='del')l.e.splice(l.e.indexOf(o),1,e);
      else if(o.k==='del'){if(e.k==='new')l.e.splice(l.e.indexOf(o),1)}
      else if(o.k==='pref')o.a=e.a;
      else{const D=k=>this.drop(e.s,e.id,k),P=x=>x===undefined?undefined:JSON.parse(x);
        for(const [k,[b,a]] of e.ch){if(o.ch.has(k))o.ch.get(k)[1]=a;else o.ch.set(k,[b,a]);const [x,y]=o.ch.get(k);if(this.same(P(x),P(y),D(k)))o.ch.delete(k)}
        if(!o.ch.size)l.e.splice(l.e.indexOf(o),1)}
      l.t=Date.now();if(!l.e.length)this.past.pop()}
    else{st={g,t:Date.now(),e:[e],ch:new Map()};this.past.push(st);this.next=[];if(this.past.length>this.MAX)this.past.shift()}
    let n=0;for(let i=this.past.length-1;i>=0;i--){for(const x of this.past[i].e)if(x.ch&&x.ch.size)for(const [b,a] of x.ch.values())n+=(b||'').length+(a||'').length;if(n>this.CHARS&&i<this.past.length-1){this.past.splice(0,i+1);break}}
    UR.paint()},
  /* ---- app settings kept on this device (localSet) ---- */
  PREF:{uitheme:'App colors',uimode:'Screen brightness mode',uizoom:'Display size',chipsz:'Choice button size',cmttrue:'Comment colors',selsty:'Selected comment style',showuses:'Times-used count',cmtorder:'Comment order',photoq:'Photo size',opensched:'Opening screen',calview:'Schedule start view',
    keepdays:'Days kept on this device',wake:'Keep screen on',pkplace:'Place of picked comments',edcol:'Edit template colors',edcolc:'Edit template color',devname:'Device name',pinchsize:'Pinch to change size',rbi:'Item colors',rbr:'Row colors',rbc:'Comment colors',tightx:'Schedule warning',sremno:'Reminder',offdone:'Reminder'},
  pref(k,b,a){if(!this.live||this.busy||this.no===this.G||(b||'')===(a||''))return;const l=k.startsWith('net_')?'Sync on Wi-Fi or mobile data':this.PREF[k];if(l)this.push({s:'device',id:k,key:k,k:'pref',b,a:String(a),label:l+(['tightx','sremno','offdone'].includes(k)?' dismissed':' changed')},this.G)},
  /* ---- words ---- */
  KIND:{jobs:'Job',clients:'Client',realtors:'Agent',quotes:'Quote',expenses:'Expense',receipts:'Receipt',bank:'Bank statement',templates:'Template',inspections:'Inspection'},
  title(s,r){try{return s==='jobs'?jTitle(r):s==='quotes'?'Quote '+(r.no||''):this.KIND[s]+' '+BIN.name({s,rec:r})}catch(e){return this.KIND[s]||'Record'}},
  OFFL:{accBtns:'Access buttons',utBtns:'Utilities buttons',address:'Office address',mapsKey:'Google Maps key',addrSt:'Address suggestions',addrOff:'Address suggestions',dur:'Usual inspection length',start:'Usual start time',buffer:'Time between jobs',inspectors:'Inspectors',staff:'Office staff',services:'Services and prices',travelOff:'Travel fee by distance',ageBy:'Home age on old jobs',tiers:'Travel fees',stepMiles:'Travel fees',stepFee:'Travel fees',ageOff:'Home age add-on',ageTiers:'Age fees',sqftTiers:'Square feet fees',sqftStepSize:'Square feet fees',sqftStepFee:'Square feet fees',
    mileRates:'Mileage rates',mileJobs:'Mileage log',discounts:'Discounts',quote:'Quote settings',esMail:'Agreement email',signPage:'Signing page',webReq:'Website requests',auto:'Automatic emails',bk:'Bookkeeping',roles:'Roles',rolesOn:'Roles',need:'Still needed list',srem:'Sync reminder',setup:'Setup to-do list',rptDrive:'Reports in Google Drive',taxCats:'Bookkeeping'},
  REPL:{company:'Company name',inspectorName:'Inspector name',license:'License',phone:'Phone',email:'Email',website:'Website',logo:'Logo',intro:'Overview text',walkthrough:'Walk-through text',introR:'Overview text',walkthroughR:'Walk-through text',agreement:'Agreement text',agreements:'Agreements',agStd:'Agreements',labels:'Comment labels',sumLbl:'Summary choices',ovTypes:'Overview pages',rcpt:'Receipt design',rcptBy:'Receipt design',radon:'Radon settings',spellWords:'Dictionary',npma:'NPMA-33 settings',fee:'Fee'},
  words(s,o,n,ch){const K=[...ch.keys()];
    if(s==='jobs'){let d=[];try{d=jDiff(o,n)}catch(e){}return this.title(s,n)+': '+(d.length?d.slice(0,2).join(', ')+(d.length>2?' and more':''):'changed')}
    if(s!=='settings')return this.title(s,n)+' changed';
    const id=n.id;if(id==='fieldopts')return 'Quick options changed';if(id==='palette')return 'Color choices changed';if(id==='cmtlib')return 'Comment library changed';
    const k=K[0],l=(id==='office'?this.OFFL:this.REPL)[k]||(id==='office'?'Settings':'Report settings'),b=o[k],a=n[k];
    if((idList(a)||idList(b))&&Array.isArray(a||[])&&Array.isArray(b||[])){const add=(a||[]).find(x=>!(b||[]).some(y=>y.id===x.id)),rm=(b||[]).find(x=>!(a||[]).some(y=>y.id===x.id));if(add&&!rm)return `${l}: ${add.name||'new line'} added`;if(rm&&!add)return `${l}: ${rm.name||'line'} removed`}
    return l+' changed'},
  name(st){const E=st.e,m=this.main(st),w=m.k==='new'?m.label+' added':m.k==='del'?m.label+' deleted':m.label;
    const n=E.filter(x=>x.s===m.s).length,t=n>3?`${n} ${{jobs:'bookings',clients:'clients',realtors:'agents',expenses:'expenses',templates:'templates',receipts:'receipts',quotes:'quotes'}[m.s]||'changes'} ${m.k==='new'?'added':m.k==='del'?'deleted':'changed'}`:w;return t.length>110?t.slice(0,107)+'…':t},
  main(st){const R=['inspections','jobs','quotes','expenses','realtors','clients','receipts','bank','templates','settings','device'];return [...st.e].sort((a,b)=>R.indexOf(a.s)-R.indexOf(b.s))[0]},
  /* only settings changed: such a step can also be undone on a screen that has its own steps */
  side(st){return !!st&&st.e.every(x=>x.s==='settings')},
  /* ---- putting back ---- */
  async flush(){if(offTimer)await saveOff(LHIST.offG);if(repTimer)await saveRepNow(LHIST.repG);if(libTimer&&S.lib)await libPut(S.lib);if(S.view==='quote')await qSave()},
  async one(e,back){
    if(e.k==='pref'){const v=back?e.b:e.a;if(v===null||v===undefined)localDel(e.key);else localSet(e.key,v);applyTheme();applyZoom();CHZ.apply();WAKE.sync();PINCH.sync();if(e.key==='calview'&&S.cal){S.cal.mode=v||S.cal.mode;weekSnap(S.cal)}return true}
    const cur=await DB.get(e.s,e.id),add=back?e.k==='del':e.k==='new';
    if(e.k!=='mod'){
      if(add){if(cur)return false;await BIN.putBack(e.s,e.id,e.rec&&typeof e.rec==='object'?e.rec:null);if(e.s==='jobs'){const j=await DB.get('jobs',e.id);this.keepEvents(j)}return true}
      if(!cur)return false;
      if(back){if(this.fp(e.s,cur)!==e.rec)throw new Error('it was changed since');
        if(e.s==='quotes'&&cur.sentAt)throw new Error('it was already sent. Mark it as not booked instead');
        if(e.s==='jobs'){if(cur.esign||cur.agree)throw new Error('its agreement was already emailed or signed. Cancel or delete the job instead');
          const m=/^(\D*)(\d+)$/.exec(cur.invNo||'');if(m&&(await DB.all('jobs')).some(x=>{const y=/^(\D*)(\d+)$/.exec(x.invNo||'');return y&&y[1]===m[1]&&+y[2]>+m[2]}))throw new Error('a later booking already has the next invoice number. Cancel the job instead')}}
      if(OSTORES.includes(e.s)){await delO(e.s,e.id);if(e.s==='jobs')dropEvents(cur)}
      else{if(e.s==='inspections')await inspPhotosGone(cur);await DB.del(e.s,e.id);if(e.s==='inspections'){await DB.del('settings','_ib-'+e.id,true);if(S.insp&&S.insp.id===e.id)S.insp=null}}
      return true}
    if(!cur&&e.s!=='settings')throw new Error('it was deleted since');
    const C=cur||{id:e.id},F={...C},W={...C},P=x=>x===undefined?undefined:JSON.parse(x),put=(o,k,v)=>{if(v===undefined)delete o[k];else o[k]=v};let direct=true,out={...C},ch=false;
    for(const [k,ba] of e.ch){const D=this.drop(e.s,e.id,k),f=this.carry(P(ba[back?1:0]),C[k],D),w=this.carry(P(ba[back?0:1]),C[k],D);put(F,k,f);put(W,k,w);put(out,k,w);if(!this.same(C[k],f,D))direct=false}
    if(!direct){out=OM.S.has(e.s)?OM.merge(F,W,C,false):merge3(F,W,C,false).res;for(const k of ['_u','_by','_base'])if(C[k]!==undefined)out[k]=C[k]}
    for(const k of e.ch.keys())if(!this.same(C[k],out[k],this.drop(e.s,e.id,k)))ch=true;
    if(!ch){if([...e.ch.keys()].every(k=>this.same(C[k],W[k],this.drop(e.s,e.id,k))))return false;throw new Error('that part was changed again since')}
    /* pictures that come back with it (logo, template pictures) */
    for(const m of new Set(JSON.stringify([...e.ch.values()].map(x=>x[back?0:1])).match(/(?:logo|ref)-[\w-]+/g)||[]))if(!(await DB.get('photos',m))&&await BIN.get('photos/'+m))await BIN.putBack('photos',m);
    out.updatedAt=e.s==='settings'?out.updatedAt:Date.now();if(out.updatedAt===undefined)delete out.updatedAt;
    if(e.s==='jobs'){out.calDirty=true;if((C.status==='cancelled')!==(out.status==='cancelled')&&isJob(out)){const T=esOpenToks(out,true);out.status==='cancelled'?ESQC.add(T,'cancelled'):ESQC.drop(T)}}
    if(OSTORES.includes(e.s)&&e.s!=='settings')await putO(e.s,out);else await DB.put(e.s,out);
    if(e.s==='settings')await this.reload(e.id);if(e.s==='templates'&&S.tpl&&S.tpl.id===e.id&&S.view!=='tpl'&&S.view!=='design')S.tpl=await DB.get('templates',e.id);return true},
  /* a booking that comes back keeps its calendar event if that was not taken off yet */
  keepEvents(j){if(!j)return;const ids=new Set([j.ev,...Object.values(j.evx||{})].filter(Boolean).map(x=>x.id));if(!ids.size)return;localSet('oevdel',JSON.stringify(JSON.parse(localGet('oevdel')||'[]').filter(x=>!ids.has(x.id))));OS.soon(800)},
  async reload(id){const r=await DB.get('settings',id);if(!r)return;if(id==='office'){loadOff(r);OS.soon();try{AUTO.cfgSoon()}catch(e){}}
    else if(id==='report'){for(const k of Object.keys(REP))if(!(k in r)){if(k in REP0)REP[k]=JSON.parse(JSON.stringify(REP0[k]));else delete REP[k]}Object.assign(REP,r);S.logoURL=REP.logo?await photoURL(REP.logo):''}
    else if(id==='fieldopts')FOPTS=r.map||{};else if(id==='palette')palLoad(r,true);else if(id==='cmtlib'&&S.lib)S.lib=r},
  /* All records of one step. True when something was put back. */
  async apply(st,back){if(await LK.sync())for(const e of st.e)if(LK.S.has(e.s)){/* a locked month: the whole step or none of it */const c=await DB.get(e.s,e.id)||null;let n;if(e.k==='mod'){if(!c)continue;n={...c};for(const [k,ba] of e.ch){const v=ba[back?0:1];if(v===undefined)delete n[k];else n[k]=JSON.parse(v)}}else n=(back?e.k==='del':e.k==='new')?(e.rec&&typeof e.rec==='object'?e.rec:((await BIN.get(e.s+'/'+e.id))||{}).rec)||null:null;const ms=c||n?LK.hit(e.s,c,n):[];if(ms.length)throw LK.err(ms)}
    const m=this.main(st),L=back?[...st.e].reverse():[...st.e];let did=await this.one(m,back),err=null;UNDO.skip=true;
    try{for(const e of L)if(e!==m)try{if(await this.one(e,back))did=true}catch(x){err=x}}finally{UNDO.skip=false}
    if(!did&&err)throw err;return did},
  async step(back){const from=back?this.past:this.next,to=back?this.next:this.past;
    for(;;){const st=from[from.length-1];if(!st)return null;let did;UNDO.skip=true;
      try{did=await this.apply(st,back)}catch(e){from.pop();throw e}finally{UNDO.skip=false}
      from.pop();if(!did)continue;/* already like that, for example put back from Recently deleted */
      st.ut=Date.now();for(const e of st.e)if(e.k==='del'&&!back)e.rec=e.rec&&(await BIN.get(e.s+'/'+e.id)||{}).rec||e.rec;to.push(st);return st}},
  async go(back,upTo){if(this.busy)return;const ae=document.activeElement;if(ae&&ae.blur&&!ae.closest('.top'))ae.blur();await this.flush();await wait(0);return HIST.go.call(this,back,upTo)},
  async showAt(){await rerender()}};
/* ---------- Undo and redo on screens with one open record: booking, quote, client or agent, report design, new inspection ---------- */
const DHIST={__proto__:HIST,past:[],next:[],obj:null,cur:null,base:null,tk:null,busy:false,dirty:false,timer:null,
  VIEWS:['job','quote','receipt','contact','design','new'],FORM:{id:'new'},
  root(){const v=S.view;return v==='new'?this.FORM:v==='contact'?(S.contact||{}).r:v==='design'?S.tpl:['job','quote','receipt'].includes(v)?S.job:null},
  on(){return this.VIEWS.includes(S.view)&&!!this.root()},can(){return this.on()},isQ:()=>S.view==='quote',
  /* noPick: adding or removing the radon pickup is saved right away, so it is one of the saved steps */
  skips(k){return LHIST.skips(S.job&&S.view!=='contact'?S.job.kind==='quote'?'quotes':'jobs':'clients','',k)||['noPick','inspectionId','moreInsp','fromReq'].includes(k)},
  form(){return [...document.querySelectorAll('#app main input,#app main select,#app main textarea')].filter(e=>e.id&&e.type!=='file')},
  pieces(o){const M=new Map();if(!o)return M;if(S.view==='new'){for(const e of this.form())M.set(e.id,JSON.stringify(e.type==='checkbox'?e.checked:e.value));return M}
    if(S.view==='design'){M.set('design',JSON.stringify(o.design||null));return M}
    for(const k of Object.keys(o))if(!this.skips(k)&&o[k]!==undefined)M.set(k,JSON.stringify(o[k]));return M},
  set(P){const o=this.root();if(S.view==='new'){const n=P.get('n_tpl'),s=document.getElementById('n_tpl');if(n&&s){s.value=JSON.parse(n);TFL.swap()}for(const [k,v] of P){const e=document.getElementById(k);if(!e||v===undefined)continue;const x=JSON.parse(v);if(e.type==='checkbox')e.checked=x;else e.value=x;const r=e.dataset.info&&document.getElementById('fo_'+e.dataset.info);if(e.id==='i_client')FLN.paint(e);if(e.id==='i_city')CSZ.paint();else if(r)r.innerHTML=chipRow(e.dataset.info,e.value)}return}
    for(const [k,v] of P){if(v===undefined||(k==='design'&&S.view==='design'&&v==='null'))delete o[k];else o[k]=JSON.parse(v)}},
  look(){if(!this.on()){if(this.obj&&S.view!=='menu'&&S.view!=='mgrp'){this.obj=null;this.past=[];this.next=[]}return}
    const o=this.root(),key=(S.view==='receipt'?'job':S.view)+'/'+o.id;
    if(this.obj!==o||this.key!==key){const M=this.pieces(o),same=this.key===key&&this.obj&&this.cur&&this.cur.size===M.size&&[...M].every(([k,v])=>this.cur.get(k)===v);
      if(!same){this.past=[];this.next=[];this.base=null}this.obj=o;this.key=key;this.cur=M;this.tk=null;this.dirty=false}
    else this.soon(250);
    if(S.job&&!S.jobDirty&&!this.dirty)this.base=this.cur;UR.paint()},
  soon(ms){this.dirty=true;clearTimeout(this.timer);this.timer=setTimeout(()=>this.note(),ms)},
  note(){clearTimeout(this.timer);if(this.busy||!this.on()||this.root()!==this.obj)return;this.dirty=false;const n=this.past.length,l=this.past[n-1],was=this.cur;HIST.note.call(this);
    const st=this.past[this.past.length-1];if(st&&(st!==l||this.past.length!==n||st.t>=Date.now()-50))st.what=this.words(st);if(was!==this.cur&&!S.jobDirty)this.base=this.cur;UR.paint()},
  LBL:{address:'Address',city:'City',date:'Date',start:'Start time',dur:'Length',client:'Client',clientId:'Client',realtor:'Agent',realtorId:'Agent',clients2:'Other clients',realtors2:'Other agents',services:'Services',discounts:'Discounts',pay:'Payment',bills:'Invoices',notes:'Notes',note:'Note',miles:'Miles',access:'Access',utils:'Utilities',water:'Water',sewer:'Sewer',loan:'How they are buying',askNo:'Answer',insp:'Inspector',insps:'Inspectors',yearBuilt:'Year built',sqft:'Square feet',priceManual:'Price',travelManual:'Travel fee',agreeIds:'Agreement',agreeAt:'Agreement',status:'Status',
    name:'Name',phone:'Phone',email:'Email',company:'Company',validDays:'Days the quote is good',design:'Report design',needSkip:'Still needed list',rcptOff:'Invoice in the report',visit:'Property visit',hold:'Hold'},
  words(st){const K=[...st.ch.keys()];if(S.view==='new'){const e=document.getElementById(K[0]),l=e&&e.closest('.f,.fld,label');return ((FMAP[(e&&e.dataset.info)||'']||{}).l||(e&&e.id==='n_tpl'?'Template':(l&&l.firstChild&&l.firstChild.textContent||'').trim())||'Form')+' changed'}
    if(['job','quote','receipt'].includes(S.view)){const o={...this.root()},n={...o};for(const [k,[b,a]] of st.ch){if(b===undefined)delete o[k];else o[k]=JSON.parse(b);if(a===undefined)delete n[k];else n[k]=JSON.parse(a)}
      try{const d=jDiff(o,n);if(d.length)return d[0].length>90?d[0].slice(0,88)+'…':d[0]}catch(e){}}
    return (this.LBL[K.find(k=>this.LBL[k])]||'Details')+' changed'},
  tail(st){return this.isQ()||S.view==='new'||st.saved?'':S.view==='design'||S.view==='contact'?(isDirty()?'. Tap Save to keep it.':''):S.jobDirty?'. Tap Save to keep it.':''},
  where:()=>null,
  async step(back){const st=await HIST.step.call(this,back);if(!st)return st;const j=S.job;st.saved=false;
    if(this.isQ()){S.jobDirty=true;if(!(await qSave(j))&&!qWorth(j)&&await DB.get('quotes',j.id)){UNDO.skip=true;try{await delO('quotes',j.id)}finally{UNDO.skip=false}}}
    else if(S.view==='job'||S.view==='receipt'){
      /* cancel, restore and void are saved at once by their buttons, so taking one back is too */
      if(!S.jobNew&&(st.ch.has('status')||st.ch.has('void'))){const T=esOpenToks(j,true);j.status==='cancelled'?ESQC.add(T,'cancelled'):ESQC.drop(T);j.calDirty=true;await putO('jobs',j);if(!isPick(j))await syncPickup(j);OS.soon(800);S.jobDirty=false;st.saved=true;this.base=this.pieces(j)}
      else{const M=this.pieces(j),B=this.base;S.jobDirty=!B||S.jobNew||B.size!==M.size||[...M].some(([k,v])=>B.get(k)!==v)}}
    return st},
  save(){},async showAt(){if(S.view!=='new')await rerender()}};
document.addEventListener('click',()=>{LHIST.act();if(!DHIST.on())return;if(DHIST.dirty)DHIST.note();DHIST.soon(250)},true);
document.addEventListener('pointerup',()=>{if(DHIST.on())DHIST.soon(400)},true);
for(const ev of ['input','change'])document.addEventListener(ev,e=>{const t=e.target||{},k=(t.dataset&&t.dataset.cpk)||t.id||(t.dataset&&JSON.stringify({...t.dataset}))||t.tagName||'box',n=Date.now();
  if(k!==LHIST.box||n-(LHIST.boxT||0)>4000)LHIST.act();LHIST.box=k;LHIST.boxT=n;
  if(!DHIST.on()||DHIST.busy)return;if(DHIST.dirty&&DHIST.tk!==k)DHIST.note();if(ev==='input')DHIST.tk=k;DHIST.soon(350)},true);
/* ---------- Which steps the two buttons use ----------
   A screen with its own steps uses those first. A setting changed from there (a comment label, a quick option) is a saved change, so when
   that was the last thing done, the buttons take it back too. */
const UR={
  main(){const v=S.view;if(HIST.VIEWS.includes(v))return HIST.on()?HIST:null;if(v==='tpl')return THIST.on()?THIST:null;if(DHIST.on())return DHIST;return ['agree','ihist'].includes(v)?null:LHIST},
  hid(){return HIST.VIEWS.includes(S.view)&&!!S.insp&&hoOut(S.insp)},
  pick(back){const m=this.main(),L=back?LHIST.past:LHIST.next,l=L[L.length-1];if(m===LHIST)return l?LHIST:null;const M=m?(back?m.past:m.next):[],s=M[M.length-1];
    if(this.hid())return null;if(LHIST.side(l)&&(!s||(back?l.t>s.t:l.ut>(s.ut||0))))return LHIST;return s?m:null},
  btns(){if(this.hid())return '';const own=HIST.VIEWS.includes(S.view)||S.view==='tpl',b=(a,ic,l)=>`<button type="button" class="iconbtn histb${own?'':' hq'}" data-a="${a}" aria-label="${l}" title="${l}" disabled><i aria-hidden="true">${ic}</i><span aria-hidden="true">${l}</span></button>`;
    return b('hundo','&#8630;','Undo')+b('hredo','&#8631;','Redo')},
  /* Undo is gray when there is nothing to undo; Redo only shows after an undo. On phones the closed bar shows them only when they can be used (.hq) */
  paint(){for(const [a,back,l,k] of [['hundo',true,'Undo','Ctrl+Z'],['hredo',false,'Redo','Ctrl+Y']]){const b=$app.querySelector(`.top [data-a="${a}"]`);if(!b)continue;const o=this.pick(back),st=o&&(back?o.past:o.next).slice(-1)[0];
    b.disabled=!st;if(!back)b.hidden=!st;const t=st?`${l}: ${o.name(st)}`:`Nothing to ${l.toLowerCase()}`;b.setAttribute('aria-label',t);b.title=st?`${t} (${k})`:t}},
  async go(back){const m=this.main();if(m&&m!==LHIST)m.note();await LHIST.flush();const o=this.pick(back);if(o)await o.go(back)}};
