// Backups with photos and data-only backups are remembered apart, and the reminder says so.
// Run: node build-beta.mjs && node tests/backup-kinds.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start(),H=3600e3;
for(const size of ['phone','tablet','pc']){
  const p=await open(size,{folder:false}),T=p.T;
  /* ages in hours; null = never. lastbackup is the newest of them unless given */
  const set=async(full,data,last)=>{await T(`(()=>{const now=Date.now(),t=h=>h===null?'':String(now-h*${H});localSet('lastbk_full',t(${full}));localSet('lastbk_data',t(${data}));
    localSet('lastbackup',t(${last!==undefined?last:full===null?data:data===null?full:Math.min(full,data)}))})()`);await p.show('home')};
  /* photo stamps: what sync writes when a photo has gone up (_base = stamp) */
  const synced=async(how,on)=>T(`(async()=>{Sync.on=()=>${on};const L=(await PHM.all()).filter(r=>!r.x);let k=0;for(const r of L){const s='${how}'==='all'||('${how}'==='some'&&k++>1);await DB.run('settings','readwrite',o=>o.put({...r,b:s?r.s:undefined}))}return L.length})()`);
  const banner=async()=>{const L=p.locator('.banner',{hasText:'Back up your work'});return await L.count()?(await L.innerText()).replace(/\s+/g,' '):''};
  const n=await synced('none',false);ok(n>3,size+': the test data has photos',String(n));
  await set(50,null);let s=await banner();ok(/2 days ago, with photos/.test(s)&&!/not included/.test(s),size+': last backup had photos, nothing said about missing photos',s);
  await set(200,50);s=await banner();
  ok(/2 days ago, data only/.test(s)&&/Photos were not included\./.test(s),size+': last backup was data only and the reminder says photos were not included',s);
  ok(/None of the \d+ photos on this device are synced to Google Drive, and photo sync is off/.test(s),size+': says the photos are not in Google Drive',s);
  ok(/Last backup with photos: 8 days ago/.test(s),size+': still names the last backup with photos',s);
  if(size!=='tablet')await p.shot('1-reminder-not-synced','.banner:has-text("Back up your work")');
  await synced('some',true);await set(null,50);s=await banner();
  ok(new RegExp(`2 of the ${n} photos on this device are not synced to Google Drive yet`).test(s)&&/No backup with photos has been made/.test(s),size+': counts the photos still waiting',s);
  await synced('all',true);await set(200,50);s=await banner();
  ok(new RegExp(`All ${n} photos on this device are synced to Google Drive\\.`).test(s),size+': says when every photo is in Google Drive',s);
  await p.shot('2-reminder-synced','.banner:has-text("Back up your work")');
  /* nothing changed since a data-only backup: reminded only while photos are not safe anywhere else */
  await T(`BK.lastChange=async()=>1;0`);
  await p.show('home');ok(!(await banner()),size+': no reminder when nothing changed and the photos are in Google Drive');
  await synced('none',true);await p.show('home');ok(/Photos were not included/.test(await banner()),size+': still reminded while the photos are nowhere else');
  await T(`delete BK.lastChange;0`);
  /* from an older version of the app: only the old time is known */
  await T(`BK.lastChange=async()=>Date.now();0`);await set(null,null,50);s=await banner();ok(/older version of the app/.test(s)&&!/Photos were not included/.test(s),size+': an old backup time is not guessed at',s);
  /* saving a file marks the right kind, and closing the share screen marks nothing */
  await T(`window.__sb=saveBlob;window.__pb=photoBytes;window.__pick=pick;window.__names=[];saveBlob=async(n)=>{window.__names.push(n)};localSet('lastbk_full','');localSet('lastbk_data','');localSet('lastbackup','');0`);
  await T(`exportAll()`);ok(await T(`BKS.kind()`)==='full'&&await T(`BKS.data()`)===0,size+': a normal backup file is remembered as one with photos');
  await p.waitForTimeout(5);await T(`(async()=>{photoBytes=async()=>400*1048576;window.__msg='';pick=async(t,m,o)=>{window.__msg=m+JSON.stringify(o);return 'data'};await exportAll()})()`);
  ok(await T(`BKS.kind()`)==='data'&&await T(`BKS.full()>0`)&&/ data\.json/.test(await T(`window.__names[1]`)),size+': data only is remembered on its own, the one with photos is kept');
  const m=await T(`window.__msg`);ok(/not synced to Google Drive|None of the/.test(m)&&/\["all","[^"]*","primary"\]/.test(m),size+': the choice says where the photos are and suggests including them',m);
  const before=await T(`BK.last()`);await T(`(async()=>{saveBlob=async()=>false;await exportAll()})()`);ok(await T(`BK.last()`)===before,size+': closing the share screen does not count as a backup');
  await T(`saveBlob=window.__sb;photoBytes=window.__pb;pick=window.__pick;0`);
  await set(200,50);await p.data();s=await p.locator('[data-bkwhen]').innerText();ok(/data only/.test(s)&&/Photos were not included/.test(s),size+': More > Data and safety says the same',s);
  if(size==='pc')await p.shot('3-backup-card','[data-bkcard]');
  await p.context().close()}
await done();
