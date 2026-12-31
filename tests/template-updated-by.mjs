// Templates list: when each template was last updated and by whom (Jacob 2026-12-31). Code: byShort in src/app/03-storage-and-sync.js
// Run: node build-beta.mjs && node tests/template-updated-by.mjs   (SHOTS=<folder> also saves phone, tablet and PC screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async z=>{const p=await open(z);await p.waitForSelector('#calbody');
  const row=id=>p.locator(`[data-a="edittpl"][data-id="${id}"] .tplby`).innerText(),id='tpl-standard';
  await p.T(`(async()=>{const t=await DB.get('templates','${id}');t._u=1;delete t._by;await DB.put('templates',t,true)})()`);
  await p.show('templates');ok(await row(id)==='Not changed yet',z+': a built-in template nobody changed has no date',await row(id));
  /* the app touches it up on its own: still nobody's change */
  await p.T(`(async()=>{const t=await DB.get('templates','${id}');await DB.put('templates',t,false,true)})()`);
  await p.show('templates');ok(await row(id)==='Not changed yet',z+': the app\'s own touch-up is not a change',await row(id));
  /* saved in the editor by the person on this device */
  await p.locator(`[data-a="edittpl"][data-id="${id}"]`).click();await p.waitForFunction(()=>window.__T(`S.view==='tpl'`));
  await p.T(`tplSave()`);const me=await p.T(`WHO()`);
  await p.show('templates');ok(new RegExp('^Updated today .+ by '+me+'$').test(await row(id)),z+': Save template shows today and the name',await row(id));
  /* someone else, some days ago, then a touch-up by the app here: name and date stay */
  await p.T(`(async()=>{const t=await DB.get('templates','${id}');t._u=Date.now()-3*864e5;t._by={p:'Sam Rivera',d:'phone'};await DB.put('templates',t,true)})()`);
  await p.show('templates');const a=await row(id);ok(/^Updated \w+, \w+ \d+ .+ by Sam Rivera$/.test(a),z+': another person\'s change from another device',a);
  await p.T(`(async()=>{const t=await DB.get('templates','${id}');await DB.put('templates',t,false,true);await DB.put('templates',t,false,true)})()`);
  await p.show('templates');ok(await row(id)===a,z+': the app\'s own touch-up keeps the name and date',await row(id));
  /* two devices' copies combined: the later person and the time of that change, not of the combining */
  const m=await p.T(`(()=>{const b={id:'x',name:'X',sections:[]},n=Date.now(),r=TPM.merge(b,{...b,_u:n-9e6,_by:{p:'Ann',d:''}},{...b,_u:n-5e6,_by:{p:'Bo',d:''}},false).t;return r._by.p+(byAt({...r,_u:n})===n-5e6)})()`);ok(m==='Botrue',z+': combined copies keep who and when',m);
  const s=await p.T(`(()=>{const t=new Date().getFullYear()-2;return [byShort({_u:+new Date(t,4,6),_by:{p:'',d:'Windows PC'}}),byShort({_u:Date.now(),_by:{p:'<i>x',d:''}}),byShort({_u:+new Date(t,4,6)}),t]})()`);
  ok(s[0].replace(/<[^>]+>/g,'')===`Updated May 6, ${s[3]} by Windows PC`,z+': an old one shows the year, and the device when there is no name',s[0]);ok(s[1].includes('&lt;i&gt;x'),z+': names are escaped');ok(!/ by /.test(s[2]),z+': no name known, date only',s[2]);
  /* pictures: a few templates with different people */
  await p.T(`(async()=>{const T=(await DB.all('templates')).sort((a,b)=>a.name.localeCompare(b.name)),P=['Alex Carter','Sam Rivera'];let k=0;for(const t of T.slice(0,-1)){t._u=Date.now()-[2,27,75,200,420][k%5]*36e5;t._by={p:P[k++%2],d:'phone'};await DB.put('templates',t,true)}})()`);
  await p.show('templates');ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),z+': fits the screen');
  await p.shot('templates',`[data-a="edittpl"]`)}));
await done();
