// Photo grids show small thumbnails; markup and reports keep the full photo; thumbnails follow markup, turning, undo and deleting,
// and photos from before the update get theirs in the background.
// Run: node build-beta.mjs && node tests/thumbnails.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
const setup=`(async()=>{const cv=document.createElement('canvas');cv.width=1280;cv.height=960;const g=cv.getContext('2d');window.__ph=[];
  for(let n=0;n<8;n++){const G=g.createLinearGradient(0,0,1280,960);G.addColorStop(0,'hsl('+n*40+' 40% 45%)');G.addColorStop(1,'hsl('+(n*40+60)+' 35% 70%)');g.fillStyle=G;g.fillRect(0,0,1280,960);
    g.fillStyle='rgba(0,0,0,.25)';for(let k=0;k<400;k++)g.fillRect((k*379)%1280,(k*211)%960,60,8);g.fillStyle='#fff';g.font='bold 200px sans-serif';g.fillText(String(n+1),560,560);
    const id='th-'+n;await DB.put('photos',{id,blob:await new Promise(r=>cv.toBlob(r,'image/jpeg',.72)),inspectionId:'demo-insp-2'});window.__ph.push(id)}
  const i=S.insp=await DB.get('inspections','demo-insp-2'),s=i.sections[0];s.items[0].photos=window.__ph.slice(0,6);s.photos=window.__ph.slice(6);await DB.put('inspections',i);return s.items[0].id})()`;
for(const size of ['phone','tablet','pc']){
  const p=await open(size),T=p.T;const item=await T(setup);
  const go=async()=>{await T(`(async()=>{S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.sec=0;S.view='sec';OPEN.add('xt_${item}');OPEN.add('sp_'+S.insp.sections[0].id);await render()})()`);await p.waitForTimeout(300)};
  const idle=async()=>{for(let k=0;k<100;k++){if(await T(`!THUMB.busy&&!THUMB.q.size`))return;await p.waitForTimeout(100)}};
  const sizes=()=>p.evaluate(()=>[...document.querySelectorAll('.ph .edit img')].map(i=>[i.naturalWidth,i.naturalHeight]));
  /* size and middle color of a stored picture */
  const look=(store,id,x,y)=>T(`(async()=>{const r=await DB.run('${store}','readonly',o=>o.get('${id}'));if(!r||!r.blob)return null;const b=await createImageBitmap(r.blob),c=document.createElement('canvas');c.width=b.width;c.height=b.height;const g=c.getContext('2d');g.drawImage(b,0,0);return {w:b.width,h:b.height,kb:Math.round(r.blob.size/1024),px:[...g.getImageData(Math.round(b.width*${x??.5}),Math.round(b.height*${y??.5}),1,1).data].slice(0,3)}})()`);
  const red=v=>v&&v.px[0]>200&&v.px[1]<110&&v.px[2]<110;
  await idle();await go();let s=await sizes();
  ok(s.length===8&&s.every(([w,h])=>w===400&&h===300),size+': all 8 grid pictures are small',JSON.stringify(s));
  let th=await look('thumbs','th-0'),fu=await look('photos','th-0');ok(fu.w===1280&&fu.h===960&&th.kb<40&&th.kb<fu.kb/3,size+`: the full photo is untouched (${fu.kb} KB, thumbnail ${th.kb} KB)`,JSON.stringify([th,fu]));
  await p.shot('1-photo-grid','.photos');
  ok(await T(`(async()=>{const i=new Image();i.src=await photoURL('th-0');await i.decode();return i.naturalWidth})()`)===1280,size+': reports still get the full photo');
  /* markup, by hand */
  const eb=p.locator('.ph .edit').first();await eb.click({position:{x:14,y:(await eb.boundingBox()).height-12}});const cv=p.locator('.mkstage canvas');await cv.waitFor();ok(await cv.evaluate(c=>c.width)===1280,size+': markup opens the full photo');
  await p.locator('.mk [data-tool=box]').click();const b=await cv.boundingBox();
  await p.mouse.move(b.x+b.width*.1,b.y+b.height*.1);await p.mouse.down();await p.mouse.move(b.x+b.width*.5,b.y+b.height*.9,{steps:4});await p.mouse.up();
  await p.locator('.mk [data-save]').click();await cv.waitFor({state:'detached'});await idle();
  th=await look('thumbs','th-0',.1,.3);ok(red(th)&&th.w===400,size+': the thumbnail shows the markup',JSON.stringify(th));ok(red(await look('photos','th-0',.1,.3)),size+': so does the full photo');
  await go();s=await sizes();ok(s.every(([w])=>w===400),size+': the grid is small again after markup',JSON.stringify(s));await p.shot('2-after-markup','.photos');
  /* turn, undo, delete */
  await T(`rotPhoto('th-0',90)`);await idle();th=await look('thumbs','th-0');ok(th.w===300&&th.h===400,size+': the thumbnail turns with the photo',JSON.stringify(th));
  await T(`HIST.go(true)`);await idle();th=await look('thumbs','th-0',.1,.3);ok(th.w===400&&red(th),size+': undo puts the thumbnail back too',JSON.stringify(th));
  await go();const n0=await p.evaluate(()=>document.querySelectorAll('.ph .edit img').length);await T(`DB.del('photos','th-1')`);ok(n0===8&&await look('thumbs','th-1')===null,size+': deleting a photo removes its thumbnail');
  /* sync marking a photo as sent keeps the thumbnail; a changed photo is never shown with the old picture */
  await T(`(async()=>{const r=await DB.get('photos','th-2');window.__s=r._u;await DB.put('photos',{...r,_base:r._u},true)})()`);ok(await look('thumbs','th-2')!==null,size+': sync marking a photo as sent keeps its thumbnail');
  ok(await T(`(async()=>{THUMB.go=async()=>{};const r=await DB.get('photos','th-2'),q=await DB.get('photos','th-3');await thumbURL('th-2');await DB.put('photos',{...r,blob:q.blob});const u=await thumbURL('th-2');delete THUMB.go;return u===await photoURL('th-2')})()`),size+': right after a change the full new photo shows, not the old thumbnail');
  ok(!/th-0/.test(await T(`(async()=>JSON.stringify((await DB.all('settings')).filter(x=>/thumb/.test(x.id))))()`))&&!/thumbs/.test(await T(`(async()=>await firstLine(await backupBlob(true)))()`)),size+': thumbnails stay out of backup files');
  await p.context().close()}
/* A device from before the update: database version 7, photos without thumbnails */
{const p=await open('phone'),url=p.url();await p.T(setup);await p.waitForTimeout(500);
  await p.route('**/blank.html',r=>r.fulfill({contentType:'text/html',body:'<p>blank'}));
  const old=async()=>{await p.goto(new URL('blank.html',url).href);await p.evaluate(async()=>{const op=(v,up)=>new Promise((res,rej)=>{const r=indexedDB.open('field-inspector-beta',v);r.onupgradeneeded=()=>up&&up(r.result);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
      const d=await op(),all={};for(const s of d.objectStoreNames)if(s!=='thumbs')all[s]=await new Promise(r=>{const q=d.transaction(s).objectStore(s).getAll();q.onsuccess=()=>r(q.result)});d.close();await new Promise(r=>{indexedDB.deleteDatabase('field-inspector-beta').onsuccess=r});
      const n=await op(7,x=>{for(const s in all)x.createObjectStore(s,{keyPath:'id'})});for(const s in all)await new Promise(r=>{const t=n.transaction(s,'readwrite');for(const v of all[s])t.objectStore(s).put(v);t.oncomplete=r});n.close()})};
  await old();await p.goto(url);await p.ready();const T=p.T;
  ok(await T(`DB.db.version===8&&THUMB.has()`),'update: the older database opens with its data');
  let left=9;for(let k=0;k<40&&left;k++){await p.waitForTimeout(500);left=await T(`(async()=>{const [a,b]=await THUMB.keys();return a.filter(x=>!b.includes(x)).length})()`)}
  ok(left===0,'update: every existing photo gets a thumbnail in the background, without opening it',left+' left');
  ok(await T(`(async()=>{for(const id of window.__ph||['th-0','th-7']){const r=await DB.get('photos',id);if(!r||(await createImageBitmap(r.blob)).width!==1280)return false}return true})()`),'update: the photos themselves are unchanged');
  await T(`(async()=>{await DB.run('thumbs','readwrite',o=>o.put({id:'long-gone',s:1}));await THUMB.fill()})()`);ok(await T(`(async()=>!(await THUMB.keys())[1].includes('long-gone'))()`),'thumbnails without a photo are cleaned up');
  /* two windows */
  const q=await p.context().newPage();await q.goto(url);await q.waitForFunction(()=>!!window.__T);await q.waitForTimeout(3000);const u1=await T(`thumbURL('th-3')`);await q.evaluate(()=>window.__T(`rotPhoto('th-3',90)`));await p.waitForTimeout(1500);
  ok(await T(`(async()=>{const u=await thumbURL('th-3');const i=new Image();i.src=u;await i.decode();return u!=='${u1}'&&i.naturalHeight>i.naturalWidth})()`),'a photo turned in another window shows turned here');
  await p.context().close()}
await done();
