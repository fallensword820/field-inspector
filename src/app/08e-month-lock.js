/* ---------- Lock a month (Jacob 2027-01-01) ----------
   Feature switch 'mlock' (off until turned on). A lock works for as long as its record says so, whatever the switch says: the switch lives in OFF,
   which the newest save replaces whole, so an old phone could turn it off by accident. Turning the switch off unlocks every month, with a PIN and a reason.
   Records in the 'bank' store (each syncs on its own, saved with bg so Undo never touches them):
   - month  {id:'lk-2026-12', kind:'lock', m, hist:[{id, t, by, d, act:'lock'|'unlock', why, warn:[text]}], data:{id, v, fz, px, set, tot}}
     Locked = its newest history line is a 'lock'. Two devices' histories are combined, never replaced (OM.merge calls mergeRec), so nothing is lost from them.
     data belongs to that line: fz = the fingerprint of every record with money in the month ("jobs/<id>": hash), px = each job's travel, age and size fee at
     that moment (they are worked out live from Pricing and today's year, so without it a new price list or a new year would change a locked month),
     set = the settings that change totals, tot = the month's totals.
   - change that waits {id:'hd-', kind:'held', s, rid, ms, title, by, t, base, mine, b:[before], a:[after], del, mv, st:'wait'|'add'|'move'|'no', done}
     Its id comes from the change itself, so two devices that catch the same change make one record, and a change that was turned down stays turned down.
   How it guards: cut(s, r, m) is everything in a record that counts in month m. A save may not change the cut of a locked month, unless the result is
   exactly what was locked. A person gets a message; a save the app does by itself (bg, Google Calendar) and a change from another device keep everything
   else, put the money parts back (graft) and hold the change for the owner. In sync the locks always come first (OS.bsync 'bank').
   V: raise it when cut() changes, or every record would look changed. Months locked with another V are then only guarded change by change. */
const LKMON=['January','February','March','April','May','June','July','August','September','October','November','December'];
const LK={V:1,S:new Set(['jobs','expenses','bank']),L:[],held:[],pxm:new Map(),g:-1,q:[],
  on(){return FEAT.on('mlock')||this.L.length>0},
  any(){return this.L.length>0},
  name:m=>`${LKMON[+m.slice(5)-1]} ${m.slice(0,4)}`,
  names(L){return L.map(m=>this.name(m)).join(', ')},
  end:m=>ymd(new Date(+m.slice(0,4),+m.slice(5),0)),
  last:r=>(r&&r.hist||[]).slice(-1)[0],
  locked(d){const m=String(d||'').slice(0,7);return this.L.find(r=>r.m===m)||null},
  /* ----- the locks, kept in memory; read again when the store changed ----- */
  async load(){const g=DB.gen('bank'),B=await DB.all('bank');this.g=g;this.all=B.filter(r=>r.kind==='lock');this.L=this.all.filter(r=>{const h=this.last(r);return h&&h.act==='lock'}).sort((a,b)=>a.m.localeCompare(b.m));
    this.held=B.filter(r=>r.kind==='held');this.pxm=new Map();for(const r of this.L)for(const [k,v] of Object.entries((r.data||{}).px||{}))this.pxm.set(k,v)},
  async sync(){if(this.g!==DB.gen('bank')||!DB.db||WIN.others())await this.load();return this.L.length>0},
  waiting(){return this.held.filter(h=>h.st==='wait')},
  /* ----- travel, age and size fees as they were when the month was locked. Only while what they are worked out from is unchanged. ----- */
  pxk:j=>JSON.stringify([(j.services||[]).map(x=>[x.id||'',has(x.price)?+x.price:'',lnManual(x)?1:0]),has(j.miles)?+j.miles:'',String(j.yearBuilt||'').trim(),has(j.sqft)?+j.sqft:'',j.noAge?1:0,j.noTravel?1:0]),
  px(j,k){if(!this.pxm.size||!j)return undefined;const p=this.pxm.get(j.id);return p&&p.k===this.pxk(j)?p[k]:undefined},
  /* ----- what counts in month m ----- */
  nm:v=>has(v)?r2(v):'',
  cut(s,r,m){if(!r)return '';const out=[],inm=d=>String(d||'').slice(0,7)===m;
    if(s==='jobs'){if(isOff(r)||isPick(r))return '';
      if(isWork(r)){if(!inm(r.date)||!(+r.rtMiles>0))return '';return JSON.stringify(['work',r.date,r.status==='cancelled'?1:0,r2(r.rtMiles),jDrivers(r)])}
      if(inm(r.date))out.push(['job',r.date,r.status==='cancelled'?1:0,r.void?1:0,rcptIds(r).map(b=>[b,billLines(r,b).filter(l=>r2(l.v)).map(l=>[l.k,r2(l.v)]).sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0)]),this.nm(r.miles),+r.miles>0?jDrivers(r):0,(r.voidBills||[]).map(b=>[b.id,r2(b.total)])]);
      for(const p of payEvents(r))if(inm(p.date))out.push(['pay',p.bid,p.date,r2(p.amt),r2(p.tax),p.method||'',...(p.extra>0?[r2(p.extra)]:[])])}
    else if(s==='expenses'){const a=m+'-01',b=this.end(m);if(!r.date)return '';const L=isInc(r)?[['inc',this.nm(r.amt),r.line||'',r.vendor||'']]:[['exp',r.cat||'',this.nm(r.amt),this.nm(r.miles),this.nm(r.rate),r.vendor||'',r.oopBy||'',r.cont||'',r.payM||'',r.insp||'']];
      for(const d of isInc(r)?[r.date]:expOcc(r,a,b))if(d>=a&&d<=b)out.push([d,...L]);
      if(r.oopBy)for(const [d,x] of r.rep?Object.entries(r.reimbBy||{}):[[r.date,r.reimb]])if(x&&inm(x.at))out.push(['back',d,x.at,x.method||'',this.nm(r.amt),this.nm(r.miles)])}
    else if(s==='bank'&&r.kind==='stmt'){if(!r.from||!r.to||r.to<m+'-01'||r.from>this.end(m))return '';
      out.push(['stmt',r.acct,r.from,r.to,this.nm(r.open),this.nm(r.close),(r.lines||[]).filter(l=>inm(l.d)).map(l=>{const A=l.ans;return [l.id,l.d,r2(l.a),A?[A.why||'',A.note||'',[...(A.ref||[])].sort(),A.fee?[r2(A.fee.amt),A.fee.exp||'']:0]:0]})])}
    else if(s==='bank'&&r.kind==='ev'){if(inm(r.date))out.push(['ev',r.t,r.date,...['amt','prin','fin','cost','dep'].map(k=>this.nm(r[k])),...['loan','who','dr','cr','exp','k'].map(k=>r[k]||'')])}
    else if(s==='bank'&&r.kind==='open'){if(m>String(r.date).slice(0,7)){const o=x=>Object.entries(x||{}).map(([k,v])=>[k,this.nm(v)]).filter(x=>x[1]).sort((a,b)=>a[0]<b[0]?-1:1);out.push(['open',r.date,o(r.acct),o(r.loans),o(r.ol),...['cash','way','equip','dep','stax','ptax','stock','paid','re'].map(k=>this.nm(r[k])||0)])}}
    return out.length?JSON.stringify(out):''},
  fp(s,r,m){const c=this.cut(s,r,m);return c?LIB.fp(c):''},
  was:(k,s,id)=>k.data&&k.data.v===LK.V?(k.data.fz||{})[s+'/'+id]||'':null,
  /* The locked months that would change when a becomes b. Ending up exactly as it was locked is always fine. */
  hit(s,a,b){const id=(b||a).id,out=[];for(const k of this.L){const y=this.fp(s,b,k.m);if(y===this.fp(s,a,k.m))continue;const z=this.was(k,s,id);if(z!==null&&y===z)continue;out.push(k.m)}return out},
  /* r is, in every locked month, exactly what was locked */
  good(s,r,id){return this.L.every(k=>{const z=this.was(k,s,id);return z===null||this.fp(s,r,k.m)===z})},
  /* ----- keeping everything in `bad` but its changes to locked months ----- */
  G:{jobs:[['date'],['status','void','cxSelf'],['services'],['discounts'],['priceManual'],['travelManual'],['miles','mins','milesFor','noTravel'],['yearBuilt','noAge'],['sqft'],['taxRate'],['insp','insps','noDrive'],['bills','voidBills'],['pay'],['rtMiles','rtFor']],
    expenses:[['date'],['amt'],['miles'],['rate'],['cat'],['line'],['kind'],['vendor'],['oopBy'],['cont'],['payM'],['insp'],['reimb'],['reimbBy'],['rep'],['repUntil']],
    bank:[['acct'],['from'],['to'],['open'],['close'],['lines']]},
  mixPay(o,g){const A=o||{},B=g||{},c=x=>{const {more,...r}=x;return r},lk=x=>!!this.locked(x.date),more=[...payMore(B).filter(lk),...payMore(A).filter(x=>!lk(x))];return [A,B].map(x=>({...c(x),...(more.length?{more}:{})}))},
  graft(s,good,bad){const C=x=>JSON.parse(JSON.stringify(x)),out=C(bad),take=(o,ks,x)=>{for(const k of ks)if(x[k]===undefined)delete o[k];else o[k]=C(x[k])},gs=this.G[s],ok=x=>!this.hit(s,good,x).length;
    for(const ks of gs)take(out,ks,good);if(!ok(out))return C(good);
    for(const ks of gs){if(ks.every(k=>meq(bad[k]??null,good[k]??null)))continue;const V=[bad];
      if(ks[0]==='pay')V.push(...this.mixPay(bad.pay,good.pay).map(pay=>({pay})));
      if(ks[0]==='bills'&&Array.isArray(bad.bills)){const by=new Map(billsOf(good).map(b=>[b.id,b]));for(const i of [0,1])V.push({voidBills:bad.voidBills,bills:bad.bills.map(b=>({...b,pay:this.mixPay(b.pay,(by.get(b.id)||{}).pay)[i]}))})}
      if(ks[0]==='lines'){const by=new Map((good.lines||[]).map(l=>[l.id,l]));V.push({lines:(bad.lines||[]).map(l=>this.locked(l.d)&&by.get(l.id)||l)})}
      for(const v of V){const t={...out};take(t,ks,v);if(ok(t)){take(out,ks,v);break}}}
    return out},
  /* a job that came with a payment in a locked month, without that payment (nothing else to compare it with) */
  bare(r){const c=JSON.parse(JSON.stringify(r)),f=p=>{const m=payMore(p).filter(x=>!this.locked(x.date));return {status:'unpaid',...(m.length?{more:m}:{})}};c.pay=f(c.pay);if(c.bills)c.bills=c.bills.map(b=>({...b,pay:f(b.pay)}));return c},
  /* ----- words: what a record says in those months ----- */
  facts(s,r,ms){if(!r)return [];const out=[],inm=d=>ms.includes(String(d||'').slice(0,7)),$=n=>BM.$(BM.c(n));
    if(s==='jobs'){if(inm(r.date)){out.push(`${isWork(r)?'Appointment':'Inspection'} on ${fmtDate(r.date)}${r.status==='cancelled'?', cancelled':''}`);if(!isWork(r))out.push(`Price ${$(rcptIds(r).reduce((t,b)=>t+billTotal(r,b),0))}`);
        const mi=isWork(r)?+r.rtMiles:2*+r.miles;if(mi>0)out.push(`${r2(mi)} miles, driven by ${jDrivers(r).map(x=>(inspById(x)||{}).name||'?').join(' & ')||'nobody picked'}`)}
      if(!isWork(r))for(const p of payEvents(r))if(inm(p.date))out.push(`${p.kind==='refund'?'Refund':'Payment'} ${$(refAll({amt:Math.abs(p.amt),extra:p.extra}))}${p.method?' by '+p.method:''} on ${fmtDate(p.date)}`)}
    else if(s==='expenses'){const n=`${isInc(r)?'Income':expCat(r.cat)[3]}${r.vendor?', '+r.vendor:''}`,v=isInc(r)?r2(r.amt):expAmt(r);for(const m of ms)for(const d of isInc(r)?[r.date].filter(inm):expOcc(r,m+'-01',this.end(m)))out.push(`${n}: ${$(v)} on ${fmtDate(d)}${r.oopBy?', paid by '+personName(r.oopBy):''}`);
      if(r.oopBy)for(const [,x] of r.rep?Object.entries(r.reimbBy||{}):[[r.date,r.reimb]])if(x&&inm(x.at))out.push(`${n}: ${$(v)} paid back on ${fmtDate(x.at)}`)}
    else if(r.kind==='open')out.push(`Opening balances on ${fmtDate(r.date)}`);
    else if(r.kind==='ev'){if(inm(r.date))out.push(`${BM.recName(r)}: ${$(r.prin||r.amt||r.fin||0)} on ${fmtDate(r.date)}`)}
    else if(r.kind==='stmt'){out.push(`Statement ${fmtDate(r.from)} to ${fmtDate(r.to)}, from ${has(r.open)?$(r.open):'no balance'} to ${has(r.close)?$(r.close):'no balance'}`);for(const l of r.lines||[])if(inm(l.d))out.push(`${l.n} ${$(l.a)}: ${!l.ans?'no answer':l.ans.why?(BM.WHY.find(w=>w[0]===l.ans.why)||['',l.ans.why])[1]:'matched to '+(l.ans.ref||[]).length+' record'+((l.ans.ref||[]).length===1?'':'s')}`)}
    return out},
  title(s,r){try{return s==='jobs'?[addrOf(r)||jTitle(r),cNames(r)].filter(Boolean).join(' · '):s==='expenses'?`${isInc(r)?'Income':'Expense'}${r.vendor?' · '+r.vendor:''}`:BM.recName(r)}catch(e){return 'Record'}},
  /* ----- changes that wait ----- */
  clean(r,all){if(!r)return null;const x=JSON.parse(JSON.stringify(r));for(const k of ['_u','_b','_h','_s','_un','_base','log',...(all?[]:['agree','agreeDoc','esign','esignX'])])delete x[k];return x},
  hold(s,id,good,bad,ms,by){const fa=this.facts(s,good,ms),fb=this.facts(s,bad,ms),b=fa.filter(x=>!fb.includes(x)),a=fb.filter(x=>!fa.includes(x)),r=bad||good;if(bad&&!a.length&&b.length)a.push(good&&good.date!==bad.date&&bad.date?'Moved to '+fmtDate(bad.date):'Taken out');
    const h={id:'hd-'+LIB.fp([s,id,...ms.map(m=>m+this.cut(s,bad,m))].join('|')),kind:'held',s,rid:id,ms,title:this.title(s,r),by:by||{p:(r._by||{}).p||'',d:(r._by||{}).d||''},t:Date.now(),at:bad?+bad._u||Date.now():Date.now(),base:this.clean(good,!bad),mine:this.clean(bad,!good),b,a,...(bad?{}:{del:true}),st:'wait'};
    if(bad&&!b.length&&a.length&&(s==='jobs'&&good?a.every(x=>/^(Payment|Refund) /.test(x)):s==='expenses'&&!good&&!bad.rep&&!bad.oopBy))h.mv=true;
    if(!this.q.some(x=>x.id===h.id))this.q.push(h);return h},
  async flush(){let n=0;while(this.q.length){const h=this.q.shift(),c=await DB.get('bank',h.id);if(c&&c.st!=='wait'&&h.at>c.done.t)h.id+='-'+h.at.toString(36);/* decided before, and now somebody did it again */else if(c){if(c.st==='wait'&&!(c.by||{}).p&&h.by.p){c.by=h.by;await putO('bank',c,true)}continue}
      await putO('bank',h,true);n++;if(!h.base&&h.mine&&!await DB.get(h.s,h.rid))await OS.tomb(h.s,h.rid)/* taken out of Google Drive too; the whole record is in the waiting change */}
    if(n){await this.load();toast(`${n===1?'A change':n+' changes'} to a locked month ${n===1?'is':'are'} waiting. Nothing was lost. See Bookkeeping, Lock a month.`)}return n},
  /* Two copies of one lock or one waiting change (OM.merge) */
  mergeRec(b,m,t,out){if(out.kind==='lock'){const M=new Map();for(const h of [...(t.hist||[]),...(m.hist||[])])M.set(h.id,h);out.hist=[...M.values()].sort((x,y)=>x.t-y.t||(x.id<y.id?-1:1));const l=this.last(out),d=[m.data,t.data].find(d=>d&&l&&d.id===l.id);if(d)out.data=d;else delete out.data;return out}
    const kn=x=>(x.by||{}).p?2:(x.by||{}).d!=='another device'?1:0,d=[m,t].filter(x=>x.st!=='wait').sort((x,y)=>((x.done||{}).t||0)-((y.done||{}).t||0))[0]||[m,t].sort((x,y)=>kn(y)-kn(x)||(x.t||0)-(y.t||0))[0];return OM.core(JSON.parse(JSON.stringify(d)))},
  /* ----- saves and deletes on this device (DB.put, DB.del, delO) ----- */
  err(ms,act='change'){const e=new Error(`${this.names(ms)} ${ms.length===1?'is':'are'} locked, so nothing was saved.`);e.lock=ms;if(!LHIST.busy)this.tell(ms,act);return e},
  telling:false,
  async tell(ms,act){if(this.telling)return;this.telling=true;try{const boss=this.boss(mePerson())&&can('analytics');
      const k=await pick(`${this.names(ms)} ${ms.length===1?'is':'are'} locked`,`That would change ${ms.length===1?"that month's":"those months'"} money records, so nothing was saved.\n\nUse a date in an open month, or ${boss?'unlock it first':'ask an owner or manager to unlock it'} (Bookkeeping, Lock a month).`,[['ok','OK','primary'],...(boss&&!document.querySelector('.overlay')?[['go','Open Lock a month','']]:[])]);
      if(k==='go')await go('mlock');else if(S.view==='job'&&S.job&&!S.jobNew&&!S.jobDirty){S.jobReload=S.job.id;await rerender()}else if(!document.querySelector('.overlay')&&!['job','quote','receipt','contact','new','insp','sec','info','mlock'].includes(S.view))await rerender()}finally{this.telling=false}},
  /* Returns true when the save must not go on (a new record that now waits). Throws when a person has to be told. */
  async put(s,v,soft){if(s==='settings'){if(v.id==='office'){await this.office(v,soft);await this.flush()}return false}if(!this.S.has(s)||v.kind==='lock'||v.kind==='held'||v.kind==='acct'||!await this.sync())return false;
    const old=await DB.get(s,v.id)||null,ms=this.hit(s,old,v);if(!ms.length)return false;if(!soft)throw this.err(ms);
    const by=byTag();if(!old){const g=s==='jobs'?this.bare(v):null;if(g&&!this.hit(s,null,g).length){this.hold(s,v.id,g,v,ms,by);OM.into(v,g);await this.flush();return false}this.hold(s,v.id,null,v,ms,by);await this.flush();return true}
    const g=this.graft(s,old,v);this.hold(s,v.id,old,v,ms,by);if(s==='jobs'&&(!meq(g.date,v.date)||!meq(g.status,v.status)))g.calDirty=true;OM.into(v,g);await this.flush();return false},
  async del(s,id){if(!this.S.has(s))return;const on=await this.sync();if(!on&&s!=='bank')return;const old=await DB.get(s,id);if(!old)return;if(old.kind==='lock'||old.kind==='held')throw new Error('The lock history can\'t be deleted.');if(!on)return;const ms=this.hit(s,old,null);if(ms.length)throw this.err(ms,'delete')},
  /* Several saves that belong together: [[store, old, new]]. False = told them, nothing may be saved. */
  async may(L){if(!await this.sync())return true;const ms=[...new Set(L.flatMap(([s,a,b])=>a||b?this.hit(s,a||null,b||null):[]))].sort();if(!ms.length)return true;if(LHIST.busy)throw this.err(ms);await this.tell(ms);return false},
  /* ----- settings that change old totals ----- */
  sets:(m,O=OFF)=>({rate:(o=>{const k=OFF;OFF=o;try{return mileRate(m+'-15')}finally{OFF=k}})(O),form:(O.bk||{}).form||'scorp',back:!!(O.bk||{}).mileReimb,jobs:O.mileJobs!==false}),
  SL:{rate:'Mileage rate',form:'Tax form',back:'Paying back job miles',jobs:'Counting miles to jobs'},
  setTxt:(k,v)=>k==='rate'?`$${v} a mile`:k==='form'?v==='scorp'?'Form 1120-S':'Schedule C':v?'on':'off',
  async office(o,soft){if(!await this.sync())return false;const b=[],a=[],ms=[];let bad={};
    for(const k of this.L){const w=(k.data||{}).set;if(!w)continue;const n=this.sets(k.m,o);for(const f of Object.keys(w))if(n[f]!==w[f]){const y=f==='rate'?' '+k.m.slice(0,4):'',x=`${this.SL[f]}${y}: ${this.setTxt(f,w[f])}`;if(!ms.includes(k.m))ms.push(k.m);if(!b.includes(x)){b.push(x);a.push(`${this.SL[f]}${y}: ${this.setTxt(f,n[f])}`)}bad[f+y]=n[f]}}
    if(!ms.length)return false;
    for(const k of this.L){const w=(k.data||{}).set;if(!w)continue;const n=this.sets(k.m,o);if(n.rate!==w.rate)o.mileRates={...(o.mileRates||{}),[k.m.slice(0,4)]:w.rate};if(n.form!==w.form)o.bk={...(o.bk||{}),form:w.form};if(n.back!==w.back)o.bk={...(o.bk||{}),mileReimb:w.back};if(n.jobs!==w.jobs)o.mileJobs=w.jobs}
    if(!soft){const e=this.err(ms);if(S.view!=='job')rerender();throw e}
    this.q.push({id:'hd-'+LIB.fp('office|'+JSON.stringify(bad)+ms.join()),kind:'held',s:'settings',rid:'office',ms,title:'Settings',by:{p:(o._by||{}).p||'',d:(o._by||{}).d||''},t:Date.now(),at:+o._u||Date.now(),b,a,st:'wait'});return 'fixed'},
  async offFix(){if(!await this.sync()||await this.office(OFF,true)!=='fixed')return;await DB.put('settings',OFF,false,true);await this.flush();OS.changed=true},
  /* ----- sync: one record that came in (inside the save step, so nothing awaits). cur = what was here, rec = what came, out = what would be kept ----- */
  pull(s,cur,rec,out){if(s==='bank'&&cur&&out&&['lock','held'].includes(rec.kind)){/* made on two devices on their own: still one history */const m=this.mergeRec({},cur,rec,{...OM.core(out)});return meq(OM.core(m),OM.core(out))?out:this.stamp(m,cur._u||0,rec,cur._h)}
    if(!out||!this.L.length||!this.S.has(s)||out===cur||['lock','held','acct'].includes(out.kind))return out;const ms=this.hit(s,cur||null,out);if(!ms.length)return out;const id=out.id;
    if(!cur){const z=this.L.filter(k=>ms.includes(k.m)).map(k=>this.was(k,s,id));if(z.some(x=>x))return out;/* locked with it, and this device only now gets it */
      const g=s==='jobs'?this.bare(rec):null;if(g&&!this.hit(s,null,g).length){this.hold(s,id,g,rec,ms);return this.stamp(g,0,rec)}this.hold(s,id,null,rec,ms);return undefined}
    const good=[cur,rec,cur._b].find(x=>x&&this.good(s,x,id))||(this.L.every(k=>this.was(k,s,id)===null)?cur:null);if(!good)return out;
    const bad=[rec,cur].find(x=>x!==good&&this.hit(s,good,x).length)||out,g=this.graft(s,good,out);this.hold(s,id,good,bad,this.hit(s,good,bad),bad._by);if(s==='jobs')g.calDirty=true;return this.stamp(g,cur._u||0,rec,cur._h)},
  stamp(g,cu,rec,h){const ru=rec._u||1;return {...g,_u:Math.max(Date.now(),cu+1,ru+1),_h:[...new Set([...(h||[]),...(rec._h||[]),...(cu?[cu]:[]),ru])].sort((a,b)=>a-b).slice(-20),_b:OM.strip(rec)}},
  /* After the records came in, before this device sends its own: changes made here before the lock was known, and records a locked month does not have */
  async sweep(s,recs,T){if(!this.L.length||!this.S.has(s)||!DB.db)return recs;const out=[];
    for(const r of recs){if(['lock','held','acct'].includes(r.kind)||this.good(s,r,r.id)){out.push(r);continue}
      const ms=this.L.filter(k=>{const z=this.was(k,s,r.id);return z!==null&&this.fp(s,r,k.m)!==z}).map(k=>k.m),b=r._b&&this.good(s,r._b,r.id)?r._b:null,none=this.L.every(k=>!this.was(k,s,r.id)),g=b||(s==='jobs'?(x=>this.good(s,x,r.id)?x:null)(this.bare(r)):null);
      if(g){const x=this.graft(s,g,r);this.hold(s,r.id,g,r,ms);if(s==='jobs')x.calDirty=true;out.push(await OM.tx(s,r.id,c=>c&&c._u===r._u?{...x,_u:Math.max(Date.now(),(r._u||0)+1),_h:[...(r._h||[]),r._u||1].slice(-20),_b:r._b||OM.strip(r)}:c));OS.changed=true;continue}
      if(none){this.hold(s,r.id,null,r,ms);if(s==='jobs')dropEvents(r);await OS.tomb(s,r.id);T[s+'/'+r.id]=Math.max(Date.now(),r._u||0);await DB.del(s,r.id,true,true);OS.changed=true;continue}
      out.push(r)/* no copy here is the locked one: the month's totals show it */}
    return out},
  /* A delete that reached a locked month: the record stays, and the delete waits. r = the copy here, or none when it was deleted on this device. */
  async keep(s,r,T){const t=T[s+'/'+r.id];if(!t||!this.L.length||!this.L.some(k=>this.was(k,s,r.id))||!this.good(s,r,r.id))return null;const d=(OFF.dellog||[]).filter(x=>x.id===r.id).pop();
    this.hold(s,r.id,r,null,this.L.filter(k=>this.was(k,s,r.id)).map(k=>k.m),{p:d&&d.by||'',d:d?'':'another device'});return OM.tx(s,r.id,c=>c?{...c,...(s==='jobs'?{calDirty:true}:{}),_u:Math.max(Date.now(),t+1,(c._u||0)+1),_h:[...(c._h||[]),c._u||1].slice(-20)}:c)},
  async revive(s,ids,T){const out=[];for(const k of this.L)for(const key of Object.keys((k.data||{}).fz||{})){if(!key.startsWith(s+'/')||this.was(k,...[s,key.slice(s.length+1)])===null)continue;const id=key.slice(s.length+1);if(ids.has(id))continue;ids.add(id);
      const b=await BIN.get(key);if(!b||!b.rec||!this.good(s,b.rec,id))continue;const x=JSON.parse(JSON.stringify(b.rec)),t=Math.max(T[key]||0,x._u||0);for(const q of ['_b','_h','_s','_u'])delete x[q];x._un=t+1;if(s==='jobs')x.calDirty=true;
      this.hold(s,id,b.rec,null,this.L.filter(y=>this.was(y,s,id)).map(y=>y.m),b.by==='sync'?{p:'',d:'another device'}:byTag());await DB.put(s,x,false,true);await BIN.drop(key);out.push(await DB.get(s,id));OS.changed=true}
    return out},
  /* ----- the month's totals, for the record and to check later ----- */
  async totals(ms){const T={};if(!ms.length)return T;const S0=[...ms].sort(),from=S0[0]+'-01',to=this.end(S0[S0.length-1]),all=await DB.view('jobs'),pool=all.filter(j=>isJob(j)&&j.date),c=incomeRows({basis:'cash'},from,to,pool),a=incomeRows({basis:'accrual'},from,to,pool),x=await expRows({},from,to,all),o=await incRows({},from,to);
    for(const m of ms){const f=L=>L.filter(r=>r.date.slice(0,7)===m),C=schedC(f(c),f(x),f(o));T[m]={inc:C.gi,exp:C.tot,net:C.net,acc:r2(f(a).reduce((t,r)=>t+r.amt,0)),mi:r2(f(x).filter(e=>e.cat==='mile').reduce((t,e)=>t+(+e.miles||0),0))}}
    return T},
  TL:{inc:'Income',exp:'Expenses',net:'Profit',acc:'Booked work (by job date)',mi:'Business miles'},
  show:(k,v)=>k==='mi'?`${r2(v)} mi`:BM.$(BM.c(v)),
  async differ(){const T=await this.totals(this.L.map(k=>k.m)),out=new Map();for(const k of this.L){const a=(k.data||{}).tot||{},b=T[k.m],D=Object.keys(this.TL).filter(x=>has(a[x])&&r2(a[x])!==r2(b[x]));if(D.length)out.set(k.m,D.map(x=>`${this.TL[x]}: ${this.show(x,a[x])} when locked, ${this.show(x,b[x])} now`))}return out},
  /* ----- before locking: what is not finished ----- */
  async check(m){const a=m+'-01',b=this.end(m),W=[];
    if(!BM.on())W.push('Statement matching is off, so no account was checked.');else{const X=await BM.ctx();if(!X.A.length)W.push('No bank or card account is set up, so nothing was matched.');
      for(const ac of X.A){const L=BM.stmts(ac.id,X).filter(s=>s.to>=a&&s.from<=b);let d=a;for(const s of [...L].sort((x,y)=>x.from.localeCompare(y.from))){if(s.from>d)break;if(s.to>=d)d=addDays(s.to,1)}
        if(d<=b)W.push(`${ac.name}: ${L.length?(e=>`no statement for ${fmtDate(d)}${e>d?' to '+fmtDate(e):''}`)(L.filter(s=>s.from>d).map(s=>addDays(s.from,-1)).sort()[0]||b):'no statement for this month'}.`);
        for(const s of L){const q=BM.sum(s,X);if(!q.ok)W.push(`${ac.name}: the statement to ${fmtDate(s.to)} ${q.full?`is off by ${BM.$(Math.abs(q.diff))}`:'has no balances'}.`);const n=q.need.filter(l=>l.d>=a&&l.d<=b).length;if(n)W.push(`${ac.name}: ${n} line${n===1?' still needs':'s still need'} an answer.`)}}}
    const un=[];for(const j of await DB.view('jobs'))if(isJob(j))for(const p of payEvents(j))if(p.first&&p.date>=a&&p.date<=b){const y=p.vb?p.vb.pay||{}:billPay(j,p.bid);if(!y.date)un.push(`${cNames(j)||addrOf(j)||'Job'} ${BM.$(BM.c(p.amt))}`)}
    if(un.length)W.push(`${un.length} payment${un.length===1?' has':'s have'} no date, so the app had to guess the month: ${un.slice(0,4).join(', ')}${un.length>4?' and more':''}.`);
    if(OG.on()){const t=new Date(+m.slice(0,4),+m.slice(5),1).getTime();let L=[];try{L=await DEV.list()}catch(e){L=DEV.cache()}for(const d of L)if(d.id!==devId()&&+d.s<t)W.push(`${[d.w,d.n].filter(Boolean).join(' · ')||'A device'} has not synced since the month ended${+d.s?` (last ${whenText(+d.s)})`:''}.`);if(OS.err||!navigator.onLine||!OG.token())W.push('This device could not sync just now, so a change on another device may be missing.')}
    else W.push('Google Drive is not connected here, so changes on other devices could not be checked.');
    if(!has((OFF.mileRates||{})[m.slice(0,4)]))W.push(`The IRS mileage rate for ${m.slice(0,4)} is not in the app yet, so an older one (${this.sets(m).rate}) is used.`);
    const w=this.waiting().filter(h=>h.ms.includes(m)).length;if(w)W.push(`${w} change${w===1?' is':'s are'} still waiting for this month.`);
    return W},
  /* ----- who may unlock ----- */
  boss:x=>!!x&&['owner','manager'].includes(personRole(x)),
  keyholder(){return people2().some(x=>this.boss(x)&&x.pinH)},
  async pin(title,msg){const me=mePerson();if(!this.boss(me)){toast(me?'Only an owner or manager can unlock a month.':'Pick who you are on this device first (More, This is me).');return null}
    if(!me.pinH){toast('Set your own PIN first: More, Company and people, PIN login.');return null}
    let bad='';for(let n=0;n<3;n++){const r=await new Promise(res=>{const o=document.createElement('div');o.className='overlay';o.innerHTML=`<form class="dialog" role="dialog" aria-modal="true" style="max-width:420px;text-align:left" autocomplete="off"><b>${esc(title)}</b><div class="muted">${esc(msg)}</div>
        <label class="f">Why?<textarea name="why" rows="2" maxlength="300" required placeholder="The reason goes in the history"></textarea></label><label class="f">${esc(me.name||'Your')}${me.name?"'s":''} PIN<input type="password" inputmode="numeric" name="pin" maxlength="12" autocomplete="off" required style="font-size:22px;letter-spacing:6px;min-height:48px;padding:8px 12px;border:2px solid var(--muted);border-radius:10px;background:var(--surface-2);color:var(--ink);width:100%;box-sizing:border-box"></label><div class="bmchk bad" ${bad?'':'hidden'} role="alert">Wrong PIN. Try again.</div>
        <div class="row"><button type="button" class="btn grow" data-x>Cancel</button><button class="btn grow primary">Unlock</button></div></form>`;document.body.appendChild(o);const F=o.querySelector('form'),E=F.elements;E.why.value=bad;(bad?E.pin:E.why).focus();
        o.querySelector('[data-x]').onclick=()=>{o.remove();res(null)};F.onsubmit=e=>{e.preventDefault();const w=E.why.value.trim();if(!w){E.why.value='';E.why.focus();return}o.remove();res({why:w,pin:E.pin.value.trim()})}});
      if(!r)return null;if(await personPinHash(me.id,r.pin)===me.pinH)return r.why;bad=r.why}
    toast('Wrong PIN. The month is still locked.');return null},
  async add(m,act,why,warn,data){const r=await DB.get('bank','lk-'+m)||{id:'lk-'+m,kind:'lock',m,hist:[]},l=this.last(r),h={id:uid(),t:Math.max(Date.now(),(l&&l.t||0)+1),by:WHO(),d:devLabel(),act,...(why?{why}:{}),...(warn&&warn.length?{warn}:{})};r.hist=[...(r.hist||[]),h];if(data)r.data={id:h.id,...data};else delete r.data;await putO('bank',r,true);await this.load()},
  async freeze(m){const J=await DB.view('jobs'),px={},fz={};for(const j of J){if(!isJob(j)||!this.cut('jobs',j,m))continue;px[j.id]={k:this.pxk(j),m:modIx(j),a:ageAdd(j),z:sizeAdd(j),t:jobTravel({...j,travelManual:''})}}
    for(const s of this.S)for(const r of await DB.view(s)){const f=this.fp(s,r,m);if(f)fz[s+'/'+r.id]=f}return {v:this.V,fz,px,set:this.sets(m),tot:(await this.totals([m]))[m]}},
  async lock(m){if(!FEAT.on('mlock')||!can('analytics'))return;if(this.end(m)>=today()){toast('A month can be locked after it ends.');return}
    if(!this.keyholder()){await pick('Set a PIN first','Only an owner or manager can unlock a month, with their own PIN. Nobody has both yet, so a locked month could never be opened.\n\nSet it under More, Company and people.',[['ok','OK','primary']]);return}
    const W=await BUSY.wrap('Checking the month…',async()=>{if(OG.on()&&navigator.onLine&&OG.token()){for(let i=0;i<60&&OS.busy;i++)await wait(500);await OS.run()}return this.check(m)}),T=(await this.totals([m]))[m];
    const ok=await new Promise(res=>{const o=document.createElement('div');o.className='overlay';o.innerHTML=`<div class="dialog lkdlg" role="dialog" aria-modal="true" style="max-width:520px;text-align:left"><b>Lock ${esc(this.name(m))}?</b>
      ${W.length?`<div class="lkwarn"><b>Not finished</b><ul>${W.map(w=>`<li>${esc(w)}</li>`).join('')}</ul></div><div class="muted">You can still lock. These go in the history.</div>`:'<div class="bmchk ok">&#10003; Every account is matched and nothing is missing.</div>'}
      <table class="pltab"><tbody>${Object.entries(this.TL).map(([k,l])=>`<tr><td>${l}</td><td>${this.show(k,T[k])}</td></tr>`).join('')}</tbody></table>
      <div class="muted">These totals are saved with the lock. After that, nothing can add, change or delete this month's money records until an owner or manager unlocks it. Reports, photos and notes still work.</div>
      <div class="row"><button class="btn grow" data-x="no">Cancel</button><button class="btn grow primary" data-x="ok">${W.length?'Lock it anyway':'Lock it'}</button></div></div>`;document.body.appendChild(o);o.onclick=e=>{const b=e.target.closest('[data-x]');if(b){o.remove();res(b.dataset.x==='ok')}}});
    if(!ok)return;await this.add(m,'lock','',W,await this.freeze(m));toast(`${this.name(m)} is locked`);await rerender()},
  async unlock(ms,title,msg,pre=''){const why=await this.pin(title||`Unlock ${this.names(ms)}?`,msg||'Its records can then be changed again. Lock it again when you are done.');if(why===null)return false;for(const m of ms)await this.add(m,'unlock',pre+why);return true},
  /* the switch turned off (FEAT.set). False = leave it on. */
  async off(){await this.sync();if(!this.any())return true;return this.unlock(this.L.map(k=>k.m),'Turn off Lock a month?',`This unlocks ${this.names(this.L.map(k=>k.m))}.`,'Feature turned off: ')},
  /* ----- a waiting change is decided ----- */
  async close(h,st,o={}){const x=await DB.get('bank',h.id);if(!x)return;x.st=st;x.done={t:Date.now(),by:WHO(),d:devLabel(),...o};await putO('bank',x,true);await this.load()},
  async use(h){const ms=h.ms.filter(m=>this.L.some(k=>k.m===m));if(ms.length&&!await this.unlock(ms,`Unlock ${this.names(ms)} and use this change?`,'The month stays open until you lock it again.','To use a change that was waiting: '))return;
    const cur=await DB.get(h.s,h.rid);
    if(h.del){if(cur){if(h.s==='jobs')dropEvents(cur);await delO(h.s,h.rid)}}
    else{let x;if(cur&&h.base){const u=cur._u;x=OM.merge(h.base,h.mine,this.clean(cur,true),true);x._u=u}else if(cur){toast('That record is already in your books.');return}else{x=JSON.parse(JSON.stringify(h.mine));x._un=(+(((await DB.get('settings','_otomb'))||{}).map||{})[h.s+'/'+h.rid]||0)+1}
      if(h.s==='jobs')x.calDirty=true;x.updatedAt=Date.now();await putO(h.s,x)}
    await this.close(h,'add');toast(ms.length?`Added. ${this.names(ms)} is open now: lock it again when you are done.`:'Added');await rerender()},
  async move(h){const d=await new Promise(res=>{const o=document.createElement('div');o.className='overlay';o.innerHTML=`<form class="dialog" role="dialog" aria-modal="true" style="max-width:400px;text-align:left"><b>Record it in an open month</b><div class="muted">${esc(h.a.join('. '))}. It counts on the date you pick, and the real date goes in its note.</div><label class="f">Date<input type="date" name="d" value="${today()}" max="${today()}" required></label><div class="bmchk bad" hidden role="alert"></div><div class="row"><button type="button" class="btn grow" data-x>Cancel</button><button class="btn grow primary">Save</button></div></form>`;
      document.body.appendChild(o);o.querySelector('[data-x]').onclick=()=>{o.remove();res('')};o.querySelector('form').onsubmit=e=>{e.preventDefault();const v=e.target.elements.d.value;if(this.locked(v)){const b=o.querySelector('.bmchk');b.hidden=false;b.textContent=this.name(v.slice(0,7))+' is locked too. Pick another date.';return}o.remove();res(v)}});
    if(!d)return;const nt=(n,x)=>[n,`Dated ${fmtDate(x)}, recorded later because that month was locked`].filter(Boolean).join('. ');
    if(h.s==='expenses'){const x=JSON.parse(JSON.stringify(h.mine));x.id=(isInc(x)?'inc-':'exp-')+uid();x.note=nt(x.note,x.date);x.date=d;await putO('expenses',x)}
    else{const j=await DB.get('jobs',h.rid);if(!j){toast('That booking is gone.');return}const c=p=>p.bid+'|'+p.date+'|'+p.amt+'|'+p.method+'|'+(p.extra||''),had=new Set(payEvents(h.base).map(c));
      for(const p of payEvents(h.mine)){if(had.has(c(p))||!h.ms.includes(p.date.slice(0,7)))continue;const b=billsOf(j).find(x=>x.id===p.bid),y=b?b.pay||(b.pay={status:'unpaid'}):j.pay||(j.pay={status:'unpaid'}),amt=r2(Math.abs(p.amt)),bid=b?b.id:'main';
        if(p.amt>0&&!billPaid0(j,bid)&&!payMore(y).length)Object.assign(y,{status:amt>=billTotal(j,bid)?'paid':'partial',amount:amt,method:p.method||'',date:d,note:nt(p.note,p.date)});
        else y.more=[...payMore(y),{id:uid(),kind:p.kind==='refund'?'refund':'pay',date:d,amt,...(p.extra>0?{extra:r2(p.extra)}:{}),...(p.rel?{rel:p.rel}:{}),method:p.method||'',note:nt(p.note,p.date)}]}
      j.updatedAt=Date.now();await putO('jobs',j)}
    await this.close(h,'move',{to:d});toast('Recorded on '+fmtDate(d));await rerender()},
  async no(h){if(!await ask(`Leave this change out? It stays in the history.`,'Leave it out'))return;await this.close(h,'no');await rerender()},
  /* ----- screens ----- */
  who:h=>[(h.by||{}).p,(h.by||{}).d].filter(Boolean).join(', ')||'Somebody on another device',
  /* on a booking, so nobody chases a client who paid */
  note(j){const L=this.held.filter(h=>h.st==='wait'&&h.s==='jobs'&&h.rid===j.id);return L.map(h=>`<div class="banner lknote" role="note"><b>${h.a.some(x=>/^Payment /.test(x))?'A payment is waiting':'A change is waiting'}</b> because ${esc(this.names(h.ms))} is locked: ${esc((h.del?['Delete this booking']:h.a.length?h.a:h.b).join('. '))}. From ${esc(this.who(h))}. An owner or manager decides in Bookkeeping, Lock a month.</div>`).join('')},
  paid(j){return this.held.some(h=>h.st==='wait'&&h.s==='jobs'&&h.rid===j.id&&h.a.some(x=>/^Payment /.test(x)))},
  async card(){await this.sync();if(!this.on())return '';const w=this.waiting().length,D=await this.differ(),l=this.L[this.L.length-1];return `<div class="card" id="lkcard"><div class="row" style="align-items:center"><b class="grow">Lock a month</b>${D.size?'<span class="pill bad">Totals changed</span>':w?`<span class="pill warn">${w} waiting for you</span>`:''}</div><div class="muted">${l?`${this.L.length} month${this.L.length===1?'':'s'} locked, up to ${esc(this.name(l.m))}.`:'Once a month is finished, lock it so its money records can\'t change by accident.'}</div><button class="btn block" data-lk="list">Open &rsaquo;</button></div>`},
  async view(){await this.sync();if(!this.on())return vBooks();const boss=this.boss(mePerson()),W=this.waiting().sort((a,b)=>b.t-a.t),D=await this.differ(),ms=[],n=S.lkN||12,t=parseYmd(today()),recs=[...(await DB.view('jobs')).map(j=>j.date),...(await DB.view('expenses')).map(e=>e.date)].filter(Boolean).sort(),old=(recs[0]||today()).slice(0,7);
    for(let i=1;i<=n;i++){const m=ymd(new Date(t.getFullYear(),t.getMonth()-i,1)).slice(0,7);if(m>=old||i===1)ms.push(m)}for(const k of this.L)if(!ms.includes(k.m))ms.push(k.m);ms.sort().reverse();
    const at=x=>new Date(x).toLocaleString([],{dateStyle:'medium',timeStyle:'short'}),H=[...this.all.flatMap(r=>(r.hist||[]).map(h=>({t:h.t,x:`<b>${esc(this.name(r.m))} ${h.act==='lock'?'locked':'unlocked'}</b> by ${esc([h.by,h.d].filter(Boolean).join(', '))}${h.why?`<br>Why: ${esc(h.why)}`:''}${h.warn?`<br>Not finished when it was locked: ${esc(h.warn.join(' '))}`:''}`}))),
      ...this.held.map(h=>({t:h.t,x:`<b>Change held for ${esc(this.names(h.ms))}</b>: ${esc(h.title)}, from ${esc(this.who(h))}<br>${esc(h.del?'Delete':h.a.join('. ')||'Removed: '+h.b.join('. '))}`})),...this.held.filter(h=>h.done).map(h=>({t:h.done.t,x:`<b>${h.st==='add'?'Waiting change used':h.st==='move'?`Waiting change recorded on ${esc(fmtDate(h.done.to))}`:'Waiting change left out'}</b> by ${esc([h.done.by,h.done.d].filter(Boolean).join(', '))}: ${esc(h.title)}`}))].sort((a,b)=>b.t-a.t);
    return oTop('Lock a month')+`<main class="lkpage">
     ${W.length?`<div class="card" id="lkwait"><b>Waiting for you (${W.length})</b><div class="muted">Changes that reached a locked month after it was locked. Nothing was lost, and the month was not changed.${boss?'':' An owner or manager decides.'}</div>
      ${W.map(h=>`<div class="lkheld" data-h="${esc(h.id)}"><div><b>${esc(h.title)}</b> <span class="pill warn">${esc(this.names(h.ms))}</span><br><span class="muted">From ${esc(this.who(h))} · ${esc(at(h.at||h.t))}</span></div>
        <div class="lkba"><div><span class="muted">Locked as</span>${(h.b.length?h.b:['Nothing']).map(x=>`<div>${esc(x)}</div>`).join('')}</div><div><span class="muted">Wants to be</span>${(h.del?['Deleted']:h.a.length?h.a:['Nothing']).map(x=>`<div><b>${esc(x)}</b></div>`).join('')}</div></div>
        ${boss?`<div class="lkbtns">${h.s==='settings'?'':`<button class="btn" data-lk="use" data-id="${esc(h.id)}">${h.ms.some(m=>this.L.some(k=>k.m===m))?'Unlock and use it':'Use it'}</button>`}${h.mv?`<button class="btn" data-lk="move" data-id="${esc(h.id)}">Record it in an open month</button>`:''}<button class="btn" data-lk="no" data-id="${esc(h.id)}">Leave it out</button></div>${h.s==='settings'?'<div class="muted">To use it, unlock the month and change it in settings.</div>':''}`:''}</div>`).join('')}</div>`:''}
     <div class="card"><b>Months</b><div class="muted">A locked month's payments, prices, expenses, mileage and statements can't be added to, changed or deleted. Reports, photos, notes and scheduling still work.</div>
      <div class="list">${ms.map(m=>{const k=this.L.find(r=>r.m===m),h=k&&this.last(k),d=D.get(m);return `<div class="li lkm" data-m="${m}" style="cursor:default"><span class="grow"><b>${esc(this.name(m))}</b><br><span class="muted">${k?`&#128274; Locked by ${esc(h.by)}, ${esc(at(h.t))}`:'Open'}</span>${d?`<div class="bmchk bad" role="alert"><b>This month's totals are not what was locked.</b><br>${d.map(esc).join('<br>')}</div>`:''}</span>${k?`<button class="btn small" data-lk="unlock" data-m="${m}">Unlock</button>`:`<button class="btn small" data-lk="lock" data-m="${m}">Lock</button>`}</div>`}).join('')}</div>
      ${ymd(new Date(t.getFullYear(),t.getMonth()-n-1,1)).slice(0,7)>=old?'<button class="btn block" data-lk="more">Show older months</button>':''}</div>
     <div class="card"><b>History</b><div class="muted">Who locked and unlocked, when and why. It can't be changed.</div>${H.slice(0,S.lkH||15).map(h=>`<div class="lgi"><div class="muted">${esc(at(h.t))}</div><div>${h.x}</div></div>`).join('')||'<div class="empty">Nothing yet.</div>'}${H.length>(S.lkH||15)?'<button class="btn block" data-lk="hist">Show all</button>':''}</div></main>`},
  async tap(b){const a=b.dataset.lk,m=b.dataset.m,h=b.dataset.id&&await DB.get('bank',b.dataset.id);if(a==='list')return go('mlock');if(a==='more'){S.lkN=(S.lkN||12)+12;return rerender()}if(a==='hist'){S.lkH=1e9;return rerender()}
    await this.sync();if(a==='lock')return this.lock(m);if(a==='unlock'){if(await this.unlock([m])){toast(this.name(m)+' is open');await rerender()}return}
    if(!h||h.st!=='wait'||!this.boss(mePerson()))return rerender();if(a==='use')return this.use(h);if(a==='move')return this.move(h);if(a==='no')return this.no(h)}};
$app.addEventListener('click',async e=>{const b=e.target.closest('[data-lk]');if(!b||!can('analytics')||LK.busy)return;LK.busy=true;try{await LK.tap(b)}finally{LK.busy=false}});
