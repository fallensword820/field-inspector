// Optional password on backup files: clear warning, locked files, wrong password, cut-off and changed files, and old backups still open.
// Run: node build-beta.mjs && node tests/backup-password.mjs   (SHOTS=<folder> also saves screenshots)
import fs from 'node:fs';import {start} from './_app.mjs';
const {open,ok,done}=await start(),PW='Gutter-Ladder 42é';
for(const size of ['phone','tablet','pc']){
  const p=await open(size),T=p.T;await T(`BK.auto=SNAP.auto=DBK.auto=async()=>{};0`);
  /* small pieces on the phone and tablet, so files of many pieces are covered; the real size on the PC */
  if(size!=='pc')await T(`BKPW.SIZE=100003;0`);
  const box=p.locator('.bkpw'),err=()=>p.locator('.bkerr').innerText();
  const save=async()=>{const [d]=await Promise.all([p.waitForEvent('download'),T(`exportAll()`)]);return {name:d.suggestedFilename(),buf:fs.readFileSync(await d.path())}};
  await p.data();const plain=await save();ok(!/locked/.test(plain.name)&&/"field-inspector\/backup"/.test(plain.buf.subarray(0,100).toString()),size+': without a password backup files are as before',plain.name);
  /* setting it */
  await p.locator('[data-a=bkpwset]').click();await box.waitFor();let s=(await box.innerText()).replace(/\s+/g,' ');
  ok(/A lost password can't be recovered/.test(s)&&/Write it down/.test(s),size+': the box warns that a lost password can not be recovered',s);
  const [a,b]=[box.locator('[data-pw]').nth(0),box.locator('[data-pw]').nth(1)],go=()=>box.locator('[data-ok]').click();
  await a.fill('short');await go();ok(/at least 8/.test(await err()),size+': a short password is refused');
  await a.fill(PW);await b.fill(PW+'x');await go();ok(/not the same/.test(await err()),size+': both must match');
  await b.fill(PW);await go();ok(/Tick the box/.test(await err()),size+': must confirm it is written down');
  await box.locator('.bkerr').evaluate(e=>e.textContent='');await box.locator('[data-sure]').check();await p.waitForTimeout(3100);await p.shot('1-set-password');await go();await box.waitFor({state:'detached'});
  await p.locator('[data-a=bkpwoff]').waitFor();ok(/On\./.test(await p.locator('[data-bkpwst]').innerText()),size+': the card shows it is on');await p.shot('2-card-on','[data-bkpwst]');
  ok(!(await T(`(async()=>{const r=await DB.get('settings','_bkpw');let x='';try{x=JSON.stringify(await crypto.subtle.exportKey('raw',r.key))}catch(e){x='refused'}return x+JSON.stringify(r)+JSON.stringify(localStorage)+await firstLine(await backupBlob('none'))})()`)).includes('Gutter-Ladder'),size+': the password itself is not stored or backed up');
  /* a locked file */
  const f=await save();ok(/ locked\.json$/.test(f.name),size+': the file name says locked',f.name);
  const raw=f.buf.toString('latin1'),client=await T(`(async()=>(await DB.get('inspections','demo-insp-2')).info.client)()`);
  ok(client.length>3&&plain.buf.toString().includes(client)&&!raw.includes(client)&&!raw.includes('"inspections"')&&!raw.includes('data:image'),size+': nothing in it can be read without the password');
  if(size!=='pc')ok(f.buf.length>5*100019,size+': the file is made of many pieces');
  const put=(sel,buf,name='x.json')=>p.locator(sel).setInputFiles({name,mimeType:'application/json',buffer:buf}),chk=p.locator('.bkchk'),shut=async()=>{await chk.locator('[data-x]').click();await chk.waitFor({state:'detached'})};
  await put('#bkChkFile',f.buf,f.name);await chk.waitFor();s=(await chk.innerText()).replace(/\s+/g,' ');ok(/file is complete/.test(s)&&/saved on this device/.test(s),size+': this device opens its own file without asking',s);await shut();
  /* another device: no saved password */
  await T(`DB.del('settings','_bkpw',true)`);const n0=await T(`(async()=>(await DB.all('inspections')).length)()`);
  await put('#bkChkFile',f.buf,f.name);await box.waitFor();await box.locator('[data-pw]').fill('Gutter-Ladder 42');await go();await p.waitForFunction(()=>document.querySelector('.bkerr')?.textContent);
  ok(/Wrong password/.test(await err()),size+': a wrong password is refused');await p.shot('3-ask-password');
  await box.locator('[data-pw]').fill(PW);await go();await chk.waitFor();s=(await chk.innerText()).replace(/\s+/g,' ');ok(/file is complete/.test(s)&&new RegExp(`Inspections ${n0} `).test(s)&&/password you typed is right/.test(s),size+': the right one opens it for a check',s);await shut();
  const bad=async(name,buf,re)=>{await put('#bkChkFile',buf,name);await box.waitFor();await box.locator('[data-pw]').fill(PW);await go();await chk.waitFor();const t=(await chk.innerText()).replace(/\s+/g,' ');ok(/not complete/.test(t)&&re.test(t),`${size}: ${name}`,t);await shut()};
  await bad('a cut-off locked file is noticed',f.buf.subarray(0,f.buf.length-200),/end of this locked file is missing/);
  const ch=Buffer.from(f.buf);ch[ch.length-900]^=1;await bad('a changed locked file is noticed',ch,/damaged/);
  /* Restore on this "other device": delete two things, open the file */
  const restore=async(buf,name,pw)=>{await T(`(async()=>{for(const [s,id] of [['inspections','demo-insp-2'],['photos','demo-ph-1']])await DB.del(s,id,true,false)})()`);
    if(await T(`(async()=>!!(await DB.get('inspections','demo-insp-2'))||!!(await DB.get('photos','demo-ph-1')))()`))return 'not deleted';
    await T(`window.__say=[];window.__pk=window.__pk||pick;pick=async(t,m,o)=>{window.__say.push(t+': '+m);return o[0][0]};0`);await p.evaluate(()=>{window.__rl=0});
    const nav=p.waitForEvent('load',{timeout:15000}).catch(()=>null);await put('#importFile',buf,name);if(pw){await box.waitFor();await box.locator('[data-pw]').fill(pw);await go()}
    await nav;await p.ready();return T(`(async()=>{const i=await DB.get('inspections','demo-insp-2'),h=await DB.get('photos','demo-ph-1');return i&&h&&h.blob.size>500?'ok '+i.info.client:'missing'})()`)};
  /* the demo data is put back at start, so it is kept away: what comes back can only be from the file */
  await T(`localSet('freshdone','1')`);
  s=await restore(f.buf,f.name,PW);ok(s==='ok '+client,size+': the locked file restores inspections and photos on another device',s);
  await p.data();s=await restore(plain.buf,plain.name);ok(s==='ok '+client,size+': a backup without a password still opens, with no question',s);
  if(size==='phone'){const L=plain.buf.toString().trimEnd().split('\n'),h=JSON.parse(L[0]);await p.data();
    s=await restore(Buffer.from(JSON.stringify({format:h.format,version:1,exportedAt:h.exportedAt,templates:h.templates,inspections:h.inspections,photos:Object.fromEntries(L.slice(1,-1).map(x=>JSON.parse(x)).map(x=>[x.p,x.d]))})),'old.json');ok(s==='ok '+client,size+': the oldest kind of backup (version 1) still opens',s)}
  /* closing the box changes nothing; turning it off */
  await p.data();const v0=await T(`S.view`);await put('#importFile',f.buf,f.name);await box.waitFor();await box.locator('[data-x]').click();await box.waitFor({state:'detached'});await p.waitForTimeout(300);ok(await T(`S.view`)===v0&&!(await p.locator('.overlay').count()),size+': closing the password box stops there');
  await T(`(async()=>{await DB.put('settings',{id:'_bkpw',key:await BKPW.base('another one')},true)})()`);await p.data();await p.locator('[data-a=bkpwoff]').click();await p.locator('.overlay button',{hasText:'Turn off'}).click();await p.locator('[data-bkpwst]:has-text("Off.")').waitFor();
  ok(!/locked/.test((await save()).name),size+': turned off, new files are not locked');
  await p.context().close()}
await done();
