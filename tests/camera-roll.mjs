// Photos taken in the app also go to the camera roll folder (ROLL, 04s-camera-roll.js).
// A folder inside the browser (OPFS) stands in for DCIM/Camera; the permission question is faked. The real Android prompts can't be tested here.
// Run: node build-beta.mjs && node tests/camera-roll.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async size=>{const p=await open(size),T=p.T,N=size+': ';
  const fake=()=>T(`(async()=>{const d=await (await navigator.storage.getDirectory()).getDirectoryHandle('Camera',{create:true});window.__d=d;window.__perm='granted';window.__asked=0;
    d.__proto__.queryPermission=async()=>__perm;d.__proto__.requestPermission=async()=>{__asked++;return __perm=window.__say||'granted'};window.showDirectoryPicker=async()=>d;
    window.__ls=async()=>{const L=[];for await(const [n,h] of d.entries())L.push([n,await h.getFile()]);return L.sort((a,b)=>a[0]<b[0]?-1:1)};
    const c=document.createElement('canvas');c.width=1920;c.height=1440;const g=c.getContext('2d');let h=0;setInterval(()=>{g.fillStyle='hsl('+(h+=40)+' 60% 50%)';g.fillRect(0,0,1920,1440)},60);navigator.mediaDevices.getUserMedia=async()=>c.captureStream(20);
    window.__sec=async()=>{S.insp=await DB.get('inspections','demo-insp-2');S.sec=0;S.stack=[{view:'home',sec:0}];S.view='sec';await render()}})()`);
  const cam=async n=>{await p.waitForFunction(()=>{const v=document.querySelector('.mk video');return v&&v.videoWidth});for(let k=0;k<n;k++){await p.locator('.mk [data-shoot]').click();await p.waitForTimeout(60)}};
  /* until this many photos are in the folder and none wait: on a busy computer a picture is ready only a while after the tap */
  const idle=n=>T(`(async()=>{for(let k=0;k<200;k++){let c=0;for await(const _ of __d.keys())c++;/* names only: a file that is being written can't be opened */if(c>=${n}&&!ROLL.p&&!(await ROLL.waiting()).length)return;await new Promise(r=>setTimeout(r,50))}})()`);
  const waits=n=>T(`(async()=>{for(let k=0;k<200&&(await ROLL.waiting()).length<${n};k++)await new Promise(r=>setTimeout(r,50))})()`);
  await fake();await T('__sec()');
  const tap=()=>p.locator('.secph [data-a="multicam"]').click();
  /* first time: asks once on a touch device; a PC is left alone */
  await tap();
  if(size==='pc'){await cam(0);ok(await p.locator('.overlay').count()===0,N+'no question on a PC without a touch screen');await p.locator('.mk [data-cancel]').click();await T('ROLL.choose()')}
  else{await p.locator('.overlay [data-x="go"]').waitFor();await p.shot('first-time');await p.locator('.overlay [data-x="go"]').click();await cam(0);await p.locator('.mk [data-cancel]').click()}
  ok(await T('ROLL.mode()')==='dir',N+'folder picked and remembered');
  /* three shots: in the folder while the camera is still open, full size, with the date inside */
  const before=await T('S.insp.sections[0].photos?.length||0');await tap();await cam(3);await idle(3);
  let r=await T(`(async()=>{const L=await __ls(),f=L[0][1],b=await createImageBitmap(f),t=new TextDecoder('latin1').decode(await f.slice(0,200).arrayBuffer());return {n:L.length,name:L[0][0],w:b.width,h:b.height,date:(t.match(/\\d{4}:\\d\\d:\\d\\d \\d\\d:\\d\\d:\\d\\d/g)||[]).length,left:(await ROLL.waiting()).length}})()`);
  ok(r.n===3&&!r.left,N+'3 shots are in the camera roll before Done',JSON.stringify(r));ok(r.w===1920&&r.h===1440,N+'full picture, not the smaller report size',JSON.stringify(r));
  ok(/^\d{8}_\d{6}_\d{3}\.jpg$/.test(r.name)&&r.date===2,N+'named and dated like a phone photo',JSON.stringify(r));
  await p.locator('.mk [data-done]').click();await p.waitForTimeout(900);
  r=await T(`(async()=>{const P=S.insp.sections[0].photos,b=await createImageBitmap((await DB.get('photos',P[P.length-1])).blob);return [P.length,b.width]})()`);
  ok(r[0]===before+3&&r[1]===1280,N+'the inspection still gets its own 1280 copies',r.join());
  /* permission gone after a restart: asked on the Camera tap */
  await T(`(()=>{__perm='prompt';__asked=0})()`);await tap();await cam(1);await idle(4);
  ok(await T('__asked')===1&&await T('__ls().then(L=>L.length)')===4,N+'asks again after a restart, on the Camera tap');
  /* cancelled photos stay in the camera roll, not in the inspection */
  await p.locator('.mk [data-cancel]').click();await p.locator('.overlay [data-x="1"]').click();
  ok(await T('__ls().then(L=>L.length)')===4&&await T('S.insp.sections[0].photos.length')===before+3,N+'Cancel leaves the camera roll copy');
  /* refused: the photos wait, and the Home banner saves them later */
  await T(`(()=>{__perm='prompt';window.__say='denied'})()`);await tap();await cam(2);await waits(2);await p.locator('.mk [data-done]').click();await p.waitForTimeout(900);
  ok(await T('ROLL.waiting().then(L=>L.length)')===2&&await T('S.insp.sections[0].photos.length')===before+5,N+'not allowed: photos wait and the inspection has them');
  await T(`(()=>{__perm='prompt';window.__say='granted'})()`);await p.show('home');const ban=p.locator('.banner [data-roll="allow"]');ok(await ban.count()===1,N+'Home says photos are waiting');await p.shot('home');
  await ban.click();await idle(6);ok(await T('__ls().then(L=>L.length)')===6&&await T('ROLL.waiting().then(L=>L.length)')===0,N+'Allow saves the waiting photos');
  await p.waitForTimeout(300);ok(await p.locator('.banner [data-roll]').count()===0,N+'the banner goes away');
  /* phone's own camera: the original file as it is; a gallery pick is not copied */
  await T('__sec()');const put=(sel,w)=>T(`(async()=>{const c=document.createElement('canvas');c.width=${w};c.height=3000;c.getContext('2d').fillRect(0,0,99,99);const b=await new Promise(r=>c.toBlob(r,'image/png')),i=document.querySelector('${sel}'),d=new DataTransfer();d.items.add(new File([b],'x.png',{type:'image/png'}));i.files=d.files;i.dispatchEvent(new Event('change',{bubbles:true}));await new Promise(r=>setTimeout(r,900));for(let k=0;k<100&&(ROLL.p||(await ROLL.waiting()).length);k++)await new Promise(r=>setTimeout(r,50));const L=await __ls();let m=0;for(const [,f] of L)m=Math.max(m,(await createImageBitmap(f)).width);return [L.length,m]})()`);
  r=await put('.secph input[id^="gal_"]',4000);ok(r[0]===6,N+'gallery picks are not copied again',r.join());
  r=await put('.secph input[id^="cam_"]',4000);ok(r[0]===7&&r[1]===4000,N+'the phone camera\'s full-size original is saved',r.join());
  /* settings card */
  await T(`(async()=>{S.stack=[{view:'home',sec:0}];S.view='menu';await render();mgOpen('device',null,1)})()`);await p.locator('#st-roll').waitFor();
  ok(/On\..*Camera/.test(await p.locator('#st-roll [data-rollst]').innerText()),N+'More > This device shows the folder');await p.shot('settings','#st-roll');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),N+'nothing runs off the screen');
  await p.locator('#st-roll [data-roll="off"]').click();await p.waitForTimeout(300);await T('__sec()');await tap();await cam(1);await p.waitForTimeout(1000);
  ok(await T('__ls().then(L=>L.length)')===7&&await T('ROLL.waiting().then(L=>L.length)')===0,N+'off: nothing is saved');
  await p.locator('.mk [data-cancel]').click();await p.locator('.overlay [data-x="1"]').click();
  /* Downloads instead */
  await T(`ROLL.tap('dl')`);const dl=p.waitForEvent('download');await T('__sec()');await tap();await cam(1);ok(/^\d{8}_\d{6}_\d{3}\.jpg$/.test((await dl).suggestedFilename()),N+'Downloads: the photo is downloaded');
}));
await done();
