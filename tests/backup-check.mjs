// "Check a backup file" reads a file without restoring it: date, complete or not, inspections and photos.
// Run: node build-beta.mjs && node tests/backup-check.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
for(const size of ['phone','tablet','pc']){
  const p=await open(size),T=p.T;await T(`BK.auto=SNAP.auto=DBK.auto=async()=>{};0`);
  const text=ph=>T(`(async()=>await (await backupBlob(${ph})).text())()`);
  const all=await text('true'),none=await text(`'none'`),fold=await text(`'folder'`);
  const c=await T(`(async()=>({i:(await DB.all('inspections')).length,p:(await photoKeysAll()).length}))()`);
  ok(c.i>2&&c.p>3,`${size}: test data ready (${c.i} inspections, ${c.p} photos)`);
  /* everything stored in the app, to see that a check changes nothing */
  const state=()=>T(`(async()=>{const o={};for(const s of DB.db.objectStoreNames)if(s!=='thumbs')o[s]=(await DB.run(s,'readonly',x=>x.getAll())).map(r=>r.id+':'+(r._u||r.updatedAt||''));return JSON.stringify(o)+localGet('lastbackup')})()`);
  await p.data();const before=await state();
  const check=async(name,body)=>{await p.locator('#bkChkFile').setInputFiles({name,mimeType:'application/json',buffer:Buffer.from(body)});const d=p.locator('.bkchk');await d.waitFor();const s=(await d.innerText()).replace(/\s+/g,' ');return s},
    shut=async()=>{await p.locator('.bkchk [data-x]').click();await p.locator('.bkchk').waitFor({state:'detached'})};
  let s=await check('field-inspector-backup 2026-12-26.json',all);
  ok(/file is complete/.test(s)&&/Complete Yes/.test(s),size+': a good file is complete',s);ok(new RegExp(`Inspections ${c.i} Photos ${c.p} `).test(s),size+': counts inspections and photos',s);
  const yr=String(new Date().getFullYear());ok(new RegExp(`Made [^:]*${yr}`).test(s),size+': shows the date it was made',s);ok(/Nothing was restored/.test(s),size+': says nothing was restored');
  await p.shot('1-complete');await shut();
  const L=all.trimEnd().split('\n');
  s=await check('cut.json',L.slice(0,3).join('\n')+'\n'+L[3].slice(0,500));ok(/not complete/.test(s)&&/end of the file is missing/.test(s)&&new RegExp(`Photos 2 of ${c.p} can be read`).test(s)&&new RegExp(`Inspections ${c.i}`).test(s),size+': a cut-off file is not complete, and shows what is left',s);
  await p.shot('2-cut-off');await shut();
  s=await check('cut2.json',all.slice(0,3000));ok(/not complete/.test(s)&&/cut off/.test(s)&&new RegExp(yr).test(s)&&/Can't be read/.test(s),size+': cut off inside the data',s);await shut();
  s=await check('lost.json',[...L.slice(0,2),...L.slice(3)].join('\n')+'\n');ok(/not complete/.test(s)&&/1 of the \d+ photos are missing/.test(s),size+': one photo missing is noticed',s);await shut();
  s=await check('bent.json',[L[0],'{"p":"x","d":12}',...L.slice(2)].join('\n')+'\n');ok(/not complete/.test(s),size+': a damaged photo is noticed',s);await shut();
  s=await check('data.json',none);ok(/file is complete/.test(s)&&new RegExp(`None\\. This is a data-only backup\\. The device had ${c.p} photos`).test(s),size+': a data-only file says it has no photos',s);await shut();
  s=await check('folder.json',fold);ok(/file is complete/.test(s)&&/“photos” folder next to it/.test(s),size+': a file from the backup folder says where its photos are',s);await shut();
  const h=JSON.parse(L[0]),v1=JSON.stringify({format:h.format,version:1,exportedAt:'2026-12-10T12:00:00.000Z',templates:h.templates,inspections:h.inspections,photos:Object.fromEntries(L.slice(1,-1).map(x=>JSON.parse(x)).map(x=>[x.p,x.d]))});
  s=await check('old.json',v1);ok(/file is complete/.test(s)&&/Dec 10, 2026/.test(s)&&new RegExp(`Photos ${c.p}`).test(s),size+': an old version 1 file is read too',s);await shut();
  s=await check('one.json','{"format":"field-inspector/inspection","inspection":{"id":"x"}}');ok(/Not a backup file/.test(s)&&/one inspection/.test(s),size+': an inspection file is named as such',s);await shut();
  s=await check('photo.json','hello');ok(/Not a backup file/.test(s),size+': any other file',s);await shut();
  ok(await state()===before,size+': nothing on the device changed');
  await p.context().close()}
await done();
