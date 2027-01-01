// Adding photos (ADDP, 04n-add-photos.js): boxes right away, photos attached one by one, nothing lost, same screen as a full redraw.
// Run: node build-beta.mjs && node tests/add-photos.mjs   (SHOTS=<folder> also saves screenshots, SIZE=phone|tablet|pc for one size)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all((process.env.SIZE?[process.env.SIZE]:['phone','tablet','pc']).map(async size=>{const p=await open(size),T=p.T,N=size+': ';
  const setup=()=>T(`(async()=>{localSet('colorhint','1');for(const x of await DB.all('photos'))if(x.inspectionId==='demo-insp-2')await DB.del('photos',x.id,true,false);const i=await DB.get('inspections','demo-insp-2');i.cover='';for(const s of i.sections){s.photos=[];for(const f of ['hphoto','hpL','hpR'])delete s[f];for(const it of s.items)it.photos=[]}for(const it of i.sections[0].items){it.photos=[];it.rating=''}i.sections[0].items[0].rating='D';await DB.put('inspections',i);S.insp=i;S.sec=0;S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.view='sec';await render();
    window.__files=async n=>{const L=[];for(let k=1;k<=n;k++){const c=document.createElement('canvas');c.width=2400;c.height=1800;const g=c.getContext('2d');g.fillStyle='hsl('+k*47%360+' 40% 65%)';g.fillRect(0,0,2400,1800);g.fillStyle='#24384d';g.font='bold 700px sans-serif';g.fillText('#'+k,500,1150);L.push(new File([await new Promise(r=>c.toBlob(r,'image/jpeg',.9))],k+'.jpg',{type:'image/jpeg'}))}return L};window.__F=await __files(8);
    window.__sid='sp-'+S.insp.sections[0].id;window.__set=(sel,L)=>{const i=document.querySelector(sel),d=new DataTransfer();for(const f of L)d.items.add(f);i.files=d.files;i.dispatchEvent(new Event('change',{bubbles:true}))};window.__gal='#gal_'+CSS.escape(__sid);
    window.__idle=async()=>{while(ADDP.wait.size)await wait(20);await wait(120)};
    /* the section as the app would draw it from scratch, without what differs between two drawings */
    window.__same=async()=>{const n=()=>{const d=$app.cloneNode(true);d.querySelectorAll('.secroom,.toast').forEach(x=>x.innerHTML='');d.querySelectorAll('[style=""]').forEach(x=>x.removeAttribute('style'));return d.innerHTML.replace(/\\s+/g,' ').replace(/> </g,'><')};await wait(300);const a=n();await rerender();await wait(300);const b=n();if(a===b)return '';let k=0;while(a[k]===b[k])k++;return a.slice(k-60,k+90)+' <> '+b.slice(k-60,k+90)};
    window.__db=async()=>{const i=await DB.get('inspections','demo-insp-2'),t=JSON.stringify(i),L=(await DB.all('photos')).filter(x=>x.inspectionId===i.id);return {n:i.sections[0].photos.length,ids:i.sections[0].photos,lost:L.filter(x=>!t.includes(x.id)).length}}})()`);
  await setup();
  let r=await T(`(async()=>{__set(__gal,__F);/* A photo is in the section a moment before its box becomes the real tile, so count each photo once. On a busy computer the first box can take longer than 60 ms. */
    const seen=()=>new Set([...[...document.querySelectorAll('.secph .phwait')].map(x=>x.dataset.addp),...S.insp.sections[0].photos]).size;for(let k=0;k<100&&!seen();k++)await wait(20);const at=seen();await __idle();const d=await __db();
    const px=[];for(const id of d.ids){const b=await createImageBitmap((await DB.get('photos',id)).blob),c=document.createElement('canvas');c.width=c.height=1;c.getContext('2d').drawImage(b,0,0,9,9,0,0,1,1);const q=c.getContext('2d').getImageData(0,0,1,1).data;px.push([b.width,Math.round([q[0],q[1],q[2]].join('').length)&&q.join()])}
    const th=await Promise.all(d.ids.map(id=>THUMB.read(id)));
    return {at,...d,w:px.map(x=>x[0]),col:new Set(px.map(x=>x[1])).size,th:th.filter(x=>x.h&&x.h.blob&&x.h.s===x.m.s).length,off:ADDP.off,left:document.querySelectorAll('.phwait').length}})()`);
  ok(r.at===8,N+'a box for all 8 right away',JSON.stringify(r));ok(r.n===8&&!r.lost&&!r.left,N+'all 8 in the section, none left over',JSON.stringify(r));
  ok(r.w.every(x=>x===1280),N+'shrunk to 1280',r.w.join());ok(r.th===8&&!r.off,N+'thumbnails stored with the photos',r.th+' off:'+r.off);
  const order=await T(`(async()=>{const one=await __files(8),L=(await __db()).ids,c=async b=>{const m=await createImageBitmap(b),k=document.createElement('canvas');k.width=k.height=1;k.getContext('2d').drawImage(m,0,0,20,20,0,0,1,1);return [...k.getContext('2d').getImageData(0,0,1,1).data].slice(0,3)};let good=0;for(let k=0;k<8;k++){const a=await c(one[k]),b=await c((await DB.get('photos',L[k])).blob);if(a.every((v,j)=>Math.abs(v-b[j])<6))good++}return good})()`);
  ok(order===8,N+'in the order they were picked',order);
  r=await T('__same()');ok(!r,N+'screen matches a full redraw',r);
  /* one Undo step takes the whole batch out, Redo brings it back */
  r=await T(`(async()=>{await HIST.go(true);const a=(await __db()).n;await HIST.go(false);return [a,(await __db()).n]})()`);ok(r.join()==='0,8',N+'one Undo for the batch, Redo brings it back',r.join());
  if(size!=='pc')await T(`rerender()`);
  /* an item's own photos */
  r=await T(`(async()=>{const it=S.insp.sections[0].items[0];S.insp.sections[0].photos=[];await saveInsp();await render();const pill=()=>!!document.querySelector('#it_'+it.id+' .nophp'),a=pill();document.querySelector('[data-a="xtog"][data-item="'+it.id+'"]').click();await wait(400);__set('#gal_'+it.id,__F.slice(0,2));await wait(50);const at=document.querySelectorAll('#it_'+it.id+' .ph').length;await __idle();return {a,b:pill(),at,n:it.photos.length,same:await __same()}})()`);
  ok(r.a&&!r.b&&r.at===2&&r.n===2&&!r.same,N+'item photos: boxes, "No photo" goes away, same as a redraw',JSON.stringify(r));
  /* redrawn halfway, or the open copy replaced by a synced one */
  await setup();r=await T(`(async()=>{__set(__gal,__F);await wait(80);render();await wait(60);const c=await DB.get('inspections','demo-insp-2'),x=JSON.parse(JSON.stringify(c));x.notes='from tablet';x._u=(x._u||0)+5;await DB.put('inspections',x,true);Sync.keepOpen(x.id,c);Sync.pending=x;Sync.changed=new Set();await Sync.apply();await __idle();await wait(1700);return {...await __db(),notes:S.insp.notes,left:document.querySelectorAll('.phwait').length,same:await __same()}})()`);
  ok(r.n===8&&!r.lost&&r.notes==='from tablet'&&!r.left&&!r.same,N+'redraw and a synced change halfway: all there',JSON.stringify(r));
  /* another inspection opened halfway */
  await setup();r=await T(`(async()=>{const id='demo-insp-1',was=JSON.stringify((await DB.get('inspections',id)).sections);__set(__gal,__F);await wait(30);S.insp=await DB.get('inspections',id);S.view='insp';await render();await __idle();return {...await __db(),other:JSON.stringify((await DB.get('inspections',id)).sections)===was}})()`);
  ok(r.n===8&&!r.lost&&r.other,N+'another inspection opened halfway: photos go to the right one',JSON.stringify(r));
  /* ... and straight back again */
  await setup();r=await T(`(async()=>{__set(__gal,__F);await wait(30);S.insp=await DB.get('inspections','demo-insp-1');S.view='insp';await render();S.insp=await DB.get('inspections','demo-insp-2');S.view='sec';await render();await __idle();return {...await __db(),open:S.insp.sections[0].photos.length}})()`);
  ok(r.n===8&&r.open===8&&!r.lost,N+'opened another one and back halfway: all there',JSON.stringify(r));
  /* a device where workers don't work, and a file that is not a picture */
  await setup();r=await T(`(async()=>{ADDP.quit('test');__set(__gal,__F.slice(0,3));await __idle();const a=await __db();ADDP.off=false;__set(__gal,[new File(['x'],'x.jpg',{type:'image/jpeg'})]);await __idle();return {a:a.n,lost:a.lost,b:(await __db()).n}})()`);
  ok(r.a===3&&!r.lost&&r.b===4,N+'works without background workers',JSON.stringify(r));
  /* storage full */
  await setup();r=await T(`(async()=>{const f=PHM.put;let k=0;PHM.put=function(v){return v.id&&++k>4?Promise.reject(new DOMException('full','QuotaExceededError')):f.call(PHM,v)};__set(__gal,__F);await __idle();PHM.put=f;try{SAVEERR.ok()}catch(e){}return {...await __db(),left:document.querySelectorAll('.phwait').length,msg:[...document.querySelectorAll('.toast')].map(x=>x.innerText).join()}})()`);
  ok(r.n===4&&!r.lost&&!r.left&&/Could not save 4 photos/.test(r.msg),N+'device full: says how many were not saved',JSON.stringify(r));
  /* the app's camera: the flash comes with the tap, and Done right after the last tap keeps every shot */
  await setup();await T(`(()=>{const c=document.createElement('canvas');c.width=1920;c.height=1440;const g=c.getContext('2d');let h=0;setInterval(()=>{g.fillStyle='hsl('+(h+=40)+' 60% 50%)';g.fillRect(0,0,1920,1440)},60);navigator.mediaDevices.getUserMedia=async()=>c.captureStream(20)})()`);
  await p.locator('.secph [data-a="multicam"]').click();await p.waitForFunction(()=>{const v=document.querySelector('.mk video');return v&&v.videoWidth});
  r=await T(`(async()=>{const b=document.querySelector('[data-shoot]'),f=document.querySelector('[data-flash]');b.click();const fl=f.style.opacity,n1=document.querySelector('[data-done]').textContent;b.click();b.click();document.querySelector('[data-rm="1"]')?.click();document.querySelector('[data-done]').click();await wait(400);await __idle();await wait(300);return {fl,n1,...await __db(),kept:(await DB.all('settings')).filter(x=>String(x.id).startsWith('_shot-')).length,same:await __same()}})()`);
  ok(r.fl==='0.7'&&r.n1==='Done (1)',N+'camera: flash and count with the tap',JSON.stringify(r));ok(r.n===3&&!r.lost&&!r.kept&&!r.same,N+'camera: Done right away keeps all shots',JSON.stringify(r));
  /* app closed halfway: what is stored is in the section */
  await setup();await T(`(async()=>{const s=ADDP.store;let k=0;ADDP.store=async function(...a){if(++k>4)await new Promise(()=>{});return s.apply(this,a)};__set(__gal,__F);while(k<5)await wait(10);await wait(150)})()`);
  await p.shot('adding','.secph');await p.reload();await p.ready();r=await T(`(async()=>{const i=await DB.get('inspections','demo-insp-2'),t=JSON.stringify(i);return {n:i.sections[0].photos.length,lost:(await DB.all('photos')).filter(x=>x.inspectionId===i.id&&!t.includes(x.id)).length}})()`);
  ok(r.n===4&&!r.lost,N+'app closed halfway: finished photos are in the section',JSON.stringify(r));
}));
await done();
