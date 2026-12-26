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
