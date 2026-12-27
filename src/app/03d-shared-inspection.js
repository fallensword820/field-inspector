/* ---------- Two inspectors on one inspection (Jacob 2026-12-26) ----------
   Who is on it: the inspectors picked on the job (the first is the lead), or insp.team when there is no job.
   With signal: every device of theirs gets the inspection by itself. Any open inspection looks for changes every 30 seconds, so one person
   can also go from a phone to a computer (that replaced the old read-only hand-off; copies handed off before can still be handed back).
   Without signal: "Send to ..." saves one file with the whole inspection and its photos. It goes to the other device over a USB-C cable
   (or Quick Share), is opened there, and both people's work is combined. Nobody is locked out, and the file can go back the same way.

   To combine two copies, merge3 needs the last copy both of them came from. Every file sent has a number, and insp.cab lists the newest
   file of each device that is already in a copy ({device: number}). Both devices keep what was in the file (settings _cx-<id>), so any two
   copies that hold the same file have a known starting point. Google sync uses the same starting points (Sync.conflict).

   Google's copies: Sync.push sends _anc, the stamps of every version that copy was built on. If this device's own last upload is not in
   that list, the other device overwrote it without having seen it, and the two are combined again (driveBase). */
const SHR={ANC:400,open:null,mineJobs:new Set(),
  strip(r){const d={...r};for(const k of ['_u','_base','updatedAt','_anc','_ancU'])delete d[k];return d},
  joinCab(a,b){const o={...(a||{})};for(const [k,n] of Object.entries(b||{}))o[k]=Math.max(o[k]||0,n);return Object.keys(o).length?o:undefined},
  /* ----- who is on it ----- */
  async job(i){if(!i)return null;if(i.jobId){const j=await DB.get('jobs',i.jobId);if(j)return j}return null},
  async people(i){const j=await this.job(i),l=j&&jIns(j).length?jIns(j):i&&i.team||[];return l.map(inspById).filter(Boolean)},
  /* Inspections of jobs this person is on. The lead's stay like any of their own; the others' go back to Google Drive only after 14 days. */
  async refresh(){const me=localGet('myinsp'),out=new Set();if(me)for(const j of await DB.view('jobs')){const l=jIns(j),k=l.indexOf(me);if(l.length<2||k<0||(k&&j.date<ymd(new Date(Date.now()-14*864e5))))continue;
    for(const id of [j.inspectionId,...(j.moreInsp||[])])if(id)out.add(id)}
    this.mineJobs=out;return out},
  tm(i){return (i.team||[]).slice(0,4).join(',').slice(0,100)},
  /* ----- faster updates while an inspection is on screen ----- */
  live(){return !!this.open&&!!S.insp&&this.open===S.insp.id&&HIST.VIEWS.includes(S.view)},
  async tick(){if(document.hidden||!S.insp||S.insp.test||!HIST.VIEWS.includes(S.view)||!Sync.on()||Sync.running||!navigator.onLine||!NET.ok('insp')||!Sync.token()||SGUARD.paused()||!SGUARD.ok('insp'))return;
    const id=S.insp.id;if(S.insp.example||S.insp.conflictOf||hoOut(S.insp)){this.open=null;return}this.open=id;
    const f=(await Sync.list()).find(x=>x.name==='inspections/'+id),h=(await IH.all()).find(x=>x.id===id);
    if(f&&h&&![h._u||0,h.b].includes(+f.appProperties.u))await Sync.run()},
  /* ----- the copy two versions both came from ----- */
  /* the stamps for _anc. A 0 in front means older ones are not listed (a long history, or a copy from before this was added) */
  anc(ib,base){const l=ib.u?[...(ib.anc||[0]),ib.u]:base!==undefined?[0,base]:[];return l.length>this.ANC?[0,...l.slice(1-this.ANC)]:l},
  driveBase(ib,rec,u){if(!ib||!ib.d)return null;const A=rec._ancU&&rec._ancU===rec._u&&Array.isArray(rec._anc)?rec._anc:null;/* no list: an older app version. An empty one: a copy put there on its own, such as a restored backup, and then the newest wins as before */
    if(!A||!A.length||ib.u===undefined)return ib;
    const known=x=>x===u||A.includes(x)||(A[0]===0&&x<(A[1]||u));for(const c of [ib,...(ib.prev||[])])if(c.d&&known(c.u))return c;return ib.own?null:ib},
  async files(id){return ((await DB.get('settings','_cx-'+id))||{}).list||[]},
  async keep(id,x){const l=(await this.files(id)).filter(y=>!(y.dev===x.dev&&y.n===x.n));l.push(x);l.sort((a,b)=>a.t-b.t);await DB.put('settings',{id:'_cx-'+id,list:l.slice(-8)},true)},
  async base(id,a,b,drv){const has=(r,f)=>((r.cab||{})[f.dev]||0)>=f.n;
    const N=(await this.files(id)).filter(f=>has(a,f)&&has(b,f)).map(f=>({f,d:f.d,cab:f.d.cab||{},bu:f.bu||0}));if(drv&&drv.d)N.unshift({u:drv.u||0,d:drv.d,cab:drv.d.cab||{},bu:drv.u||0});
    const from=(x,y)=>x!==y&&(y.f?(x.cab[y.f.dev]||0)>=y.f.n:x.bu>=y.u);   /* x was built on y */
    const top=N.filter(y=>!N.some(x=>from(x,y)&&!from(y,x)));if(!top.length)return N.length?N[N.length-1].d:null;
    let v=top[0];for(const t of top.slice(1)){const old=N.filter(x=>from(v,x)&&from(t,x)).pop();v={...t,d:merge3(old?old.d:{},v.d,t.d,false).res}}return v.d},
  /* mine and theirs into one; null when there is no common starting point */
  async combine(id,mine,theirs,drv,later,loose){let b=await this.base(id,mine,theirs,drv);if(!b){if(!loose)return null;b={}}
    const r=merge3(b,mine,theirs,later),cab=this.joinCab(mine.cab,theirs.cab);if(cab)r.res.cab=cab;return r},
  flag(res,flags,by){if(flags.length&&by)res.mergeFrom=by;const l=[...(res.mergeFlags||[]),...flags];if(l.length)res.mergeFlags=l;else delete res.mergeFlags},
  /* ----- the file ----- */
  async make(i){const dev=devId(),n=((i.cab||{})[dev]||0)+1;i.cab={...(i.cab||{}),[dev]:n};await saveInsp();i=S.insp;
    const ib=await DB.get('settings','_ib-'+i.id),t=Date.now(),d=JSON.parse(JSON.stringify(this.strip(i)));await this.keep(i.id,{dev,n,t,bu:ib&&ib.u||0,d});
    const parts=[],ids=[...inspPhotoIds(i)];let np=0;
    /* photo by photo, so 60 photos never have to fit in one string */
    for(const p of ids){const r=await DB.get('photos',p);if(!r||!r.blob)continue;parts.push((np++?',':'')+JSON.stringify(p)+':'+JSON.stringify({v:await photoOut(r),u:r._u||1,b:r._base,i:r.inspectionId}))}
    const job=await this.job(i),jo=job?{...job}:null;if(jo)for(const k of ['_b','_s'])delete jo[k];
    const same=ib&&ib.d&&stab(ib.d.library)===stab(i.library),bd=ib&&ib.d&&ib.u?{u:ib.u,anc:ib.anc,d:{...ib.d,...(same?{library:0}:{})},same}:null;
    const head=JSON.stringify({format:'field-inspector/combine',version:1,at:t,dev,n,by:byTag(),id:i.id,inspection:{...JSON.parse(JSON.stringify(i)),_base:undefined},base:bd,job:jo});
    const hm=new Date(t).toTimeString().slice(0,5).replace(':',''),solo=(await this.people(i)).length<2,who=(!solo&&byTag().p||devLabel()).split(' ')[0].replace(/[^\w-]/g,'');
    return {np,name:`COMBINE ${(i.info.address||'inspection').replace(/[^\w\- ]+/g,'').trim().slice(0,40)} from ${who} ${hm}.json`,blob:new Blob([head.slice(0,-1),',"photos":{',...parts,'}}'],{type:'application/json'})}},
  async send(share){const i=S.insp;if(!i)return;await saveInsp();toast('Making the file…');const f=await this.make(S.insp);
    /* phones refuse to share .json files, so a shared one is named .txt; it opens the same */
    const viaShare=share&&/Android/i.test(navigator.userAgent);if(viaShare){f.name=f.name.replace(/json$/,'txt');f.blob=new Blob([f.blob],{type:'text/plain'})}
    await saveBlob(f.name,f.blob,f.blob.type,!viaShare);
    if(!viaShare)toast(`Saved in Downloads with ${f.np} photo${f.np===1?'':'s'} (${(f.blob.size/1048576).toFixed(1)} MB): ${f.name}`);await rerender()},
  async receive(d){const inc=d.inspection;if(!recOK('inspections',inc)||inc.id==null||!d.dev||!(d.n>0)){toast('That file is damaged or incomplete. Nothing was changed.');return}
    if(d.dev===devId()){toast('That is the file this device sent. Open it on the other device.');return}
    if(S.insp&&S.insp.id===inc.id)await saveInsp();
    const r=await INSP1.run(()=>this.take(d,inc));if(r)await this.done(inc.id,d,r)},
  async take(d,inc){const ex=await DB.get('inspections',inc.id);
    if(ex&&hoOut(ex)){toast('This inspection is handed off and read-only here. Open the hand-back file first.');return}
    if(ex&&((ex.cab||{})[d.dev]||0)>=d.n){toast('This device already has everything in that file. Nothing changed.');return}
    toast('Combining…');
    /* photos first, with the stamps they had, so Google sync sees the same photo on both devices */
    let np=0;for(const [id,p] of Object.entries(d.photos||{})){const old=await DB.get('photos',id);if(old&&(old._u||1)>=p.u)continue;const v=p.v,b=await dataURLToBlob(typeof v==='string'?v:v.d);if(!b.size)continue;
      await DB.put('photos',{id,blob:b,...(typeof v==='string'?{}:{orig:v.o?await dataURLToBlob(v.o):undefined,marks:v.m}),...(p.i?{inspectionId:p.i}:{}),_u:p.u,...(p.b!==undefined?{_base:p.b}:{})},true);if(!old)np++;
      const u=urlCache.get(id);if(u){URL.revokeObjectURL(u);urlCache.delete(id)}}
    if(d.job&&d.job.id&&!(await DB.get('jobs',d.job.id))){const j={...d.job};delete j._u;await DB.put('jobs',j,false,true)}
    const B=d.base&&d.base.d?{...d.base,d:{...d.base.d,...(d.base.same?{library:inc.library}:{})}}:null;
    const snap={dev:d.dev,n:d.n,t:d.at||Date.now(),bu:B&&B.u||0,d:this.strip(inc)};
    if(!ex){const m=await ARCH.map();if(m[inc.id]){delete m[inc.id];await ARCH.save(m)}await OWN.pin(inc.id,true);
      if(B)await DB.put('settings',{id:'_ib-'+inc.id,d:B.d,u:B.u,anc:B.anc},true);await DB.put('inspections',{...inc,...(B?{_base:B.u}:{})},false,true);await this.keep(inc.id,snap);
      return {isNew:true,np,items:0,flags:0}}
    const ib=await DB.get('settings','_ib-'+inc.id);
    /* the older of the two Google versions is in both copies */
    const drv=ib&&ib.u&&B?(ib.u<=B.u?ib:B):null,{res,flags}=await this.combine(inc.id,ex,inc,drv,Sync.stamp(ex)>(inc._u||0),true);
    Object.assign(res,{id:ex.id,_u:ex._u,_base:ex._base,updatedAt:Date.now()});if(ex._base===undefined)delete res._base;this.flag(res,flags,d.by);
    const was=new Map(ex.sections.flatMap(s=>s.items.map(it=>[it.id,stab(it)]))),items=res.sections.flatMap(s=>s.items).filter(it=>was.get(it.id)!==stab(it)).length;
    await DB.put('inspections',res,false,true);await this.keep(inc.id,snap);
    if(S.insp&&S.insp.id===res.id){Sync.openBase=null;S.insp=res;HIST.look()}
    return {np,items,flags:flags.length}},
  async done(id,d,r){const me=byTag().p,own=d.by&&d.by.d&&(!d.by.p||d.by.p===me),who=own?'your '+(d.by.d==='Surface / tablet'?'Surface':d.by.d):d.by&&d.by.p||'the other device',n=(k,w)=>`${k} ${w}${k===1?'':'s'}`;S.insp=await DB.get('inspections',id);S.stack=[{view:'home',sec:0}];S.view='insp';await render();scrollTo(0,0);
    const a=await pick(r.isNew?'Inspection received':'Combined',r.isNew?own?`This device now has the inspection from ${who}, with ${n(r.np,'photo')}. Keep working here. If you add more on ${who}, send it again and it is combined.`:`You now have ${who}'s inspection with ${n(r.np,'photo')}. You can both keep working. When you're done, send your part back the same way.`
      :`${r.items||r.np?`Added ${who}'s work: ${n(r.items,'item')} updated, ${n(r.np,'new photo')}.`:`${who}'s file had nothing new.`} This device now has ${own?'everything from both devices':"both people's work"}.${r.flags?` ${n(r.flags,'spot')} changed on both; they are listed at the top to check.`:''}`,[['ok','OK','primary'],...(r.isNew?[]:[['back','Send it back to '+who]])]);
    if(a==='back')await this.send()},
  /* ----- the card on the inspection screen ----- */
  async card(i){if(i.test||i.example||EMBEDDED||hoOut(i)||(i.handoff&&i.handoff.state==='in'))return '';const P=await this.people(i);this.open=i.conflictOf?null:i.id;
    if(P.length<2)return (OFF.inspectors.length>1?'<button class="btn block" data-shr="who">&#128101; + Second inspector (work on this together)</button>':'<span hidden></span>')+await this.solo(i);
    const me=localGet('myinsp'),oth=P.filter(x=>x.id!==me),o=oth.length===1?(oth[0].name||'the other inspector').split(' ')[0]:'the others',F=(await this.files(i.id)).pop();
    return `<div class="card" id="shrcard"><div class="row" style="flex-wrap:nowrap"><div class="grow"><b>&#128101; Shared inspection</b><div>${P.map((x,k)=>esc(x.name||'(no name)')+(k?'':' (lead)')).join(' and ')}</div></div><button class="btn small" data-shr="who">Change</button></div>
     <div class="muted">${Sync.on()?'With signal, both devices update by themselves in about a minute.'+(NET.photoWait()?' Photos wait for Wi-Fi.':''):'Google sync is off on this device, so use the file below.'}</div>
     <b>No signal?</b><div class="row"><button class="btn grow primary" data-shr="send">Send to ${esc(o)}</button><label class="btn grow" for="shrFile">Open ${esc(o==='the others'?'their':o+"'s")} file</label></div><input type="file" id="shrFile" accept=".json,.txt,application/json,text/plain" hidden>
     ${F?`<div class="muted">Last file: ${F.dev===devId()?'sent':'received'} ${esc(whenText(F.t))}</div>`:''}
     ${this.how('Open their file')}</div>`},
  how(open){return `<details class="cmts" data-det="shrhow"${OPEN.has('shrhow')?' open':''}><summary>How to use the USB-C cable</summary><ol style="margin:6px 0 0;padding-left:20px;line-height:1.5"><li>On the first device, tap <b>Send to</b>. The file goes to its Downloads.</li><li>Plug the phone into the Surface. On the phone, tap <b>Allow</b>, or pick <b>Transferring files</b> in the USB notification.</li><li>On the Surface, open File Explorer, then the phone, Internal storage, Download. Copy the newest <b>COMBINE</b> file to the Surface's Downloads (or from the Surface to the phone's Download folder).</li><li>On the other device, open this inspection and tap <b>${open}</b>. If it doesn't have this inspection yet, use <b>Open a file</b> on Home.</li></ol>
      <div class="muted" style="margin-top:6px">One trip is enough for the second device to have everything. Send it back only if both need it.</div><button class="btn small" data-shr="share" style="margin-top:6px">Send with Quick Share instead</button></details>`},
  /* one person, two devices: exterior on the phone, interior on the computer */
  async solo(i){const F=(await this.files(i.id)).pop();return `<div class="card" id="solocard"><b>&#8644; Switch to my other device</b>
     ${Sync.on()?`<div class="muted">With signal: tap Sync now, wait for the green light, then open this inspection on the other device. Both copies keep each other up to date.</div><button class="btn primary" data-a="syncnow">Sync now</button>`:'<div class="muted">Google sync is off on this device, so use the file below.</div>'}
     <b>No signal?</b><div class="row"><button class="btn grow${Sync.on()?'':' primary'}" data-shr="send">Send to my other device</button><label class="btn grow" for="shrFile">Open the file here</label></div><input type="file" id="shrFile" accept=".json,.txt,application/json,text/plain" hidden>
     ${F?`<div class="muted">Last file: ${F.dev===devId()?'sent':'received'} ${esc(whenText(F.t))}</div>`:''}${this.how('Open the file here')}</div>`},
  async who(){const i=S.insp;await saveInsp();const j=await this.job(i),P=(await this.people(i)).map(x=>x.id),me=localGet('myinsp'),lead=P[0]||(inspById(me)?me:'')||(OFF.inspectors.find(x=>x.name&&multiList(i.info.inspector).includes(x.name))||{}).id||OFF.inspectors[0].id;
    const oth=OFF.inspectors.filter(x=>x.id!==lead),sel=P.slice(1);
    const r=await pick('Second inspector',`Lead: ${(inspById(lead)||{}).name||'(no name)'}. Who else is working on this inspection?`,[...oth.map(x=>[x.id,(sel.includes(x.id)?'\u2713 ':'')+(x.name||'(no name)'),sel.includes(x.id)?'primary':'']),...(sel.length?[['none','Nobody else']]:[]),['','Cancel']]);if(!r)return;
    const l=r==='none'?[lead]:[lead,...(sel.includes(r)?sel.filter(x=>x!==r):[...sel,r])],nm=l.map(x=>(inspById(x)||{}).name).filter(Boolean);
    if(j){if(l.length>1)j.insps=l;else delete j.insps;j.insp=l[0];j.calDirty=true;await putO('jobs',j)}else if(l.length>1)S.insp.team=l;else delete S.insp.team;
    S.insp.info.inspector=nm.join(', ');await saveInsp();if(l.length>1)Sync.soon(500);await rerender();toast(l.length>1?`${nm.slice(1).join(' and ')} can work on this inspection too`:'Only '+(nm[0]||'the lead')+' is on this inspection')},
  /* Before starting a job two people are on: has the other one started it already? Returns '' to go ahead, an inspection id to open, or null to stop. */
  async before(j){if(jIns(j).length<2)return '';const o=jIns(j).filter(x=>x!==localGet('myinsp')).map(x=>((inspById(x)||{}).name||'').split(' ')[0]).filter(Boolean).join(' or ')||'the other inspector';let ok=false;
    if(OG.on()&&navigator.onLine){toast('Checking if '+o+' started it…');for(let k=0;k<40&&OS.busy;k++)await new Promise(r=>setTimeout(r,250));await OS.run();ok=!OS.err&&!!OG.token();
      const n=await DB.get('jobs',j.id);if(n&&n.inspectionId){j.inspectionId=n.inspectionId;return n.inspectionId}}
    if(ok)return '';
    return (await pick(`Has ${o} already started this one?`,`This device can't check without Google. Only one of you should tap Start. If ${o} started it, have ${o} tap "Send to" on that device and open the file here, so your work can be combined.`,[['go',`Start it here (${o} hasn't)`,'primary'],['','Cancel']]))==='go'?'':null},
  async fetchOpen(id){toast('Getting the inspection…');const x=await DB.get('inspections',id)||(Sync.on()?await ARCH.fetch(id):null);if(!x){toast('Not in Google Drive yet. Try again in a minute, or open a file from the other device.');return}S.insp=x;go('insp')}
};
document.addEventListener('click',async e=>{const b=e.target.closest('[data-shr]');if(!b||b.disabled)return;e.preventDefault();b.disabled=true;
  try{const a=b.dataset.shr;if(a==='who')await SHR.who();else if(a==='send')await SHR.send();else if(a==='share')await SHR.send(true);else if(a==='get')await SHR.fetchOpen(b.dataset.id)}
  catch(x){console.error('shared inspection',x);toast(isFull(x)?'This device is out of storage space. Free some up and try again.':'That did not work: '+(x.message||x))}finally{b.disabled=false}});
/* A COMBINE file can also be dragged from File Explorer onto the app */
document.addEventListener('dragover',e=>{if([...(e.dataTransfer||{}).types||[]].includes('Files'))e.preventDefault()});
document.addEventListener('drop',async e=>{const f=e.dataTransfer&&e.dataTransfer.files[0];if(!f)return;e.preventDefault();if(document.querySelector('.overlay'))return;if(!/^COMBINE .*\.(json|txt)$/i.test(f.name)){toast('Only COMBINE files can be dropped here. Use Open a file for other files.');return}
  try{await importFile(f)}catch(x){console.error('drop',x);toast('That file could not be opened: '+(x.message||x))}});
setInterval(()=>{SHR.tick().catch(e=>console.warn('shared check',e))},30e3);
