/* ---------- What the last backup held (Jacob 2026-12-26) ----------
   Backups with photos and data-only backups are remembered apart (localStorage lastbk_full / lastbk_data, per device).
   'lastbackup' stays the newest of any kind. A device updated from an older version has only 'lastbackup' until its next
   backup, and then the app says it doesn't know whether photos were in it. The automatic Google Drive backup is always
   data only and has its own time (DBK.last), so it never counts as a backup file here. */
const BKS={
  mark(full){const t=String(Date.now());localSet('lastbackup',t);localSet(full?'lastbk_full':'lastbk_data',t)},
  full:()=>+localGet('lastbk_full')||0,
  data:()=>+localGet('lastbk_data')||0,
  /* the newest backup: 'full', 'data', '' (from an older version of the app, not known) or 'none' */
  kind(){const l=BK.last(),f=this.full(),d=this.data();return !l?'none':l>Math.max(f,d)?'':f>=d?'full':'data'},
  /* photos on this device, and how many of them Google Drive does not have in their newest form */
  async photos(){let n=0,miss=0;const add=(id,s,b,x)=>{if(x||String(id).startsWith('tmpex'))return;n++;if(s!==b)miss++};
    const pm=await PHM.all();if(pm)for(const r of pm)add(r.p,r.s,r.b,r.x);else for(const r of await DB.all('photos'))add(r.id,Sync.stamp(r),r._base,r.example);
    return {n,miss,on:Sync.on()}},
  photoText(p){if(!p.n)return 'There are no photos on this device.';const all=p.n===1?'The 1 photo':`All ${p.n} photos`;
    if(!p.miss)return p.on?`${all} on this device ${p.n===1?'is':'are'} synced to Google Drive.`:`${all} on this device ${p.n===1?'was':'were'} sent to Google Drive earlier. Photo sync is off now.`;
    const some=p.miss===p.n?(p.n===1?'The 1 photo on this device is':`None of the ${p.n} photos on this device are`):`${p.miss} of the ${p.n} photos on this device ${p.miss===1?'is':'are'}`;
    return `${some} ${p.miss===p.n&&p.n>1?'':'not '}synced to Google Drive${p.on?` yet. ${NET.photoWait()?'They are waiting for Wi-Fi.':'They go up with the next sync.'}`:', and photo sync is off.'}`},
  /* "2 days ago, data only" for the lines that name the last backup */
  lastText(){const k=this.kind();return agoText(BK.last())+(k==='full'?', with photos':k==='data'?', data only':'')},
  /* One or two sentences under it (HTML). Empty when the last backup had the photos in it. */
  async note(){const k=this.kind();if(k==='full'||k==='none')return '';
    if(!k)return 'It was made by an older version of the app, which did not note whether photos were included.';
    const p=await this.photos(),f=this.full();
    return `<b>Photos were not included.</b> ${esc(this.photoText(p))} ${f?`Last backup with photos: ${agoText(f)}.`:'No backup with photos has been made on this device yet.'}`},
  /* The last backup left the photos out and Google Drive doesn't have them all: worth a reminder even when nothing else changed */
  async photosAtRisk(){return this.kind()==='data'&&(await this.photos()).miss>0}
};
/* ---------- Check a backup file (Jacob 2026-12-26) ----------
   Reads a backup file from start to end and says what is in it. Nothing is restored, saved or changed.
   Unlike a restore it doesn't stop at the first problem, so a cut-off file still shows how much of it is there. */
const BKCHK={
  async read(f){const r={ok:false,why:'',when:null,insp:0,photos:0,mode:'',want:null,n:{},badRec:0};let line='';
    try{line=await firstLine(f)}catch(e){r.insp=r.photos=null;r.why=e.message||'The file could not be read.';return r}
    let d;try{d=JSON.parse(line)}catch(e){
      /* the data part itself is cut short: its first words still say what it was */
      if(!/^\s*\{\s*"format"\s*:\s*"field-inspector\/backup"/.test(line)){r.not='This is not a Field Inspector backup file, or it is too damaged to tell.';return r}
      const m=/"exportedAt"\s*:\s*"([^"]+)"/.exec(line.slice(0,2000));r.when=m?m[1]:null;r.insp=r.photos=null;r.why='The file is cut off or damaged inside its main data, so nothing in it can be restored.';return r}
    const F=d&&d.format;if(F==='field-inspector/inspection'){r.not='This file holds one inspection. It is not a backup file.';return r}
    if(F==='field-inspector/templates'){r.not='This file holds templates. It is not a backup file.';return r}
    if(F!=='field-inspector/backup'){r.not='This is not a Field Inspector backup file.';return r}
    r.when=d.exportedAt||null;
    for(const [k] of BK_KINDS){const L=(k==='inspections'||k==='templates'?d[k]:(d.office||{})[k])||[];if(!Array.isArray(L)){r.why='The main data in this file is damaged.';return r}r.n[k]=L.filter(x=>recOK(k,x)).length;r.badRec+=L.length-r.n[k]}
    r.insp=r.n.inspections;
    const good=v=>{const s=typeof v==='string'?v:v&&v.d;return typeof s==='string'&&/^data:[^,]*,./.test(s)};
    if(d.version!==2){/* version 1: everything in one piece, so if it can be read at all it is whole */
      r.mode='inline';const L=Object.values(d.photos||{});r.photos=L.filter(good).length;r.want=L.length;r.ok=r.photos===r.want;if(!r.ok)r.why=`${r.want-r.photos} of the ${r.want} photos can't be read.`;return r}
    r.mode=d.photos||'none';r.listed=(d.photoIds||[]).length;let end=null,bad=0,first=true;
    try{for await(const l of fileLines(f)){if(first){first=false;continue}let v=null;try{v=JSON.parse(l)}catch(e){}
        if(v&&v.end){end=v;continue}if(end||!v||!v.p||!good(v))bad++;else r.photos++}}
    catch(e){r.why=e.message||'The file could not be read to the end.';return r}
    if(!end){r.why='The end of the file is missing. It was probably cut off while saving or copying.';if(r.mode==='inline')r.want=r.listed;return r}
    r.want=end.photos;if(bad||r.photos!==end.photos){r.why=`${Math.max(bad,end.photos-r.photos)} of the ${end.photos} photos are missing or damaged.`;return r}
    r.ok=true;return r},
  /* [label, value] lines for the box */
  rows(r){const L=[],num=(n,one,many)=>`${n.toLocaleString()} ${n===1?one:many}`;
    L.push(['Made',r.when&&!isNaN(new Date(r.when))?new Date(r.when).toLocaleString([],{dateStyle:'medium',timeStyle:'short'}):'Unknown date']);
    L.push(['Complete',r.ok?'Yes':'No. '+r.why]);
    L.push(['Inspections',r.insp===null?"Can't be read":r.insp.toLocaleString()]);
    L.push(['Photos',r.photos===null?"Can't be read":r.mode==='none'?`None. This is a data-only backup.${r.listed?` The device had ${num(r.listed,'photo','photos')} when it was made.`:''}`
      :r.mode==='folder'?`Not in this file. ${r.listed===1?'The 1 photo is':`The ${r.listed.toLocaleString()} photos are`} in the “photos” folder next to it, which this check does not open.`
      :!r.ok&&r.want?`${r.photos.toLocaleString()} of ${r.want.toLocaleString()} can be read`:r.photos.toLocaleString()]);
    const o=BK_KINDS.filter(([k])=>k!=='inspections'&&r.n[k]).map(([k,l])=>num(r.n[k],l.replace(/s$/,''),l));if(o.length)L.push(['Also in it',o.join(', ')]);
    L.push(['Password',r.pw?`Locked.${r.pw==='saved'?' Opened with the password saved on this device. Other devices ask for it.':' The password you typed is right.'}`:'None']);
    if(r.badRec)L.push(['Damaged',`${num(r.badRec,'record','records')} can't be read and would be skipped`]);
    return L},
  async run(f0){let f;try{f=await BKPW.open(f0)}catch(e){return this.show(f0,{ok:false,why:e.message||String(e),when:null,insp:null,photos:null,mode:'',n:{},badRec:0})}if(!f)return;
    const r=await BUSY.wrap('Checking the backup file…',()=>this.read(f));if(f.locked){r.pw=f.how;r.when=r.when||(await BKPW.header(f0)).h.exportedAt}this.show(f,r)},
  show(f,r){const o=document.createElement('div');o.className='overlay';const head=r.not?'Not a backup file':r.ok?'This backup file is complete':'This backup file is not complete';
    o.innerHTML=`<div class="dialog bkchk" role="dialog" aria-modal="true" aria-label="${head}"><div class="bkhead ${r.not||!r.ok?'bad':'good'}"><span aria-hidden="true">${r.not||!r.ok?'&#9888;&#65039;':'&#9989;'}</span><b>${head}</b></div>
     <div class="muted" style="overflow-wrap:anywhere">${esc(f.name||'')}${f.size?` · ${f.size<1048576?Math.max(1,Math.round(f.size/1024))+' KB':mb(f.size)}`:''}</div>
     ${r.not?`<div>${esc(r.not)}</div>`:`<dl>${this.rows(r).map(([a,b])=>`<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>`}
     <div class="muted">Nothing was restored or changed on this device.</div><button class="btn primary" data-x="ok">OK</button></div>`;
    o.addEventListener('click',e=>{if(e.target.closest('[data-x]')||e.target===o)o.remove()});document.body.appendChild(o);o.querySelector('[data-x]').focus()}
};
