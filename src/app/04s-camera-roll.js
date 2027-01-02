/* ---------- Photos taken in the app also go to the camera roll (Jacob 2027-01-02) ----------
   "I want photos taken within the app to save directly to the camera role." Only photos TAKEN in the app; gallery picks are already there.
   Each photo is first kept as settings '_roll-<time>-<id>' on this device, then written to the folder picked once (DCIM/Camera on Android,
   Pictures > Camera Roll on Windows) with File System Access. So nothing is lost while the camera is open, without permission, or when the app closes.
   Android keeps the folder but forgets the permission when the app restarts (Chrome has no lasting one there), and only a tap may ask for it:
   ready() asks on the Camera tap. Removing a photo in the app never touches the copy in the camera roll.
   Mode per device (fi_roll): '' not asked yet, 'dir' the folder, 'dl' the Downloads folder (browsers that can't write to a folder), 'off'. */
const ROLL={
  can:()=>!EMBEDDED&&'showDirectoryPicker' in window,
  win:()=>/Windows/i.test(navigator.userAgent),
  mode:()=>localGet('roll')||'',
  on(){return ['dir','dl'].includes(this.mode())},
  async dir(){try{const r=await DB.get('settings','_rolldir');return r&&r.h||null}catch(e){return null}},
  async granted(h){try{return !!h&&(await h.queryPermission({mode:'readwrite'}))==='granted'}catch(e){return false}},
  steps(){return this.win()?'In the window that opens: click Pictures, then Camera Roll, then Select Folder. If it asks, choose Allow on every visit.':'On the next screen:\n1. Tap the \u2630 menu and pick your phone or tablet\'s name.\n2. Open DCIM, then Camera.\n3. Tap Use this folder, then Allow.'},
  /* must come straight from a tap */
  async choose(){let h;try{h=await showDirectoryPicker({id:'fi-roll',mode:'readwrite',...(this.win()?{startIn:'pictures'}:{})})}
    catch(e){if(e.name!=='AbortError')toast('Could not use that folder. '+(e.message||''));return false}
    await DB.put('settings',{id:'_rolldir',h},true);localSet('roll','dir');toast(`Saved. Photos you take in the app now also go to the “${h.name}” folder.`);this.run();return true},
  async setup(){const a=await pick('Save photos to the camera roll too?',`Photos you take in the app can also be saved on this device, in the same place as your other photos. You pick the folder once.\n\n${this.steps()}`,[['go','Choose the folder','primary'],['no','Not on this device']]);
    if(a==='go')return this.choose();if(a==='no')localSet('roll','off');return false},
  /* Before the camera opens, or right after the phone's own camera gave a photo. Never stops the photo from going into the inspection. */
  async ready(){const m=this.mode();
    if(!m)return this.can()&&navigator.maxTouchPoints>0&&!this.later?(this.later=true,this.setup()):false;
    if(m!=='dir')return m==='dl';
    const h=await this.dir();if(!h)return false;if(await this.granted(h)){this.run();return true}
    try{if(!(navigator.userActivation&&navigator.userActivation.isActive)&&(await pick('Save to the camera roll?','Android asks again each time the app is restarted. Tap Allow, then Allow once more.',[['go','Allow','primary'],['','Later']]))!=='go')return false;
      if((await h.requestPermission({mode:'readwrite'}))==='granted'){this.run();return true}}catch(e){console.warn('camera roll',e)}
    return false},
  async add(blob,t=Date.now()){if(!this.on()||!blob)return;try{await DB.put('settings',{id:`_roll-${t}-${uid()}`,t,blob},true)}catch(e){console.warn('camera roll',e);toast('Could not save that photo to the camera roll. This device may be full.');return}return this.run()},
  waiting:async()=>(DB.db?(await DB.run('settings','readonly',o=>o.getAllKeys(IDBKeyRange.bound('_roll-','_roll-\uffff')))):(await DB.pre('_roll-')).map(r=>r.id)),
  /* one at a time; photos added meanwhile are picked up before it stops */
  run(){return this.p||(this.p=this.flush().catch(e=>console.warn('camera roll',e)).finally(()=>{this.p=null}))},
  async flush(){const go=async()=>{let n=0;const m=this.mode();if(!this.on())return 0;const h=m==='dir'?await this.dir():null;if(m==='dir'&&!await this.granted(h))return 0;
      for(let L;(L=await this.waiting()).length;)for(const id of L){const r=await DB.get('settings',id);if(r&&r.blob){const b=await this.dated(r.blob,r.t),f=this.name(r.t,b.type);
          try{m==='dir'?await this.write(h,f,b):await this.down(f,b)}catch(e){console.warn('camera roll',e);if(!this.told){this.told=true;toast(e.name==='NotFoundError'?'Could not find the camera roll folder. Choose it again in More > This device. Your photos are still in the inspection.':'Could not save to the camera roll just now. The app tries again. Your photos are still in the inspection.')}return n}
          n++;this.told=false;localSet('rolllast',String(Date.now()))}
        await DB.del('settings',id,true)}
      return n};
    /* two windows of the app never write the same photo twice */
    return navigator.locks?navigator.locks.request('roll '+location.pathname,go):go()},
  async write(h,f,b){const x=await h.getFileHandle(f,{create:true});let w;try{w=await x.createWritable();await w.write(b);await w.close()}catch(e){try{if(w)await w.abort()}catch(_){}try{await h.removeEntry(f)}catch(_){}throw e}},
  async down(f,b){const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=f;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);await new Promise(r=>setTimeout(r,500))},
  /* Same style as the phone's own names, so they sort together; the thousandths keep them apart */
  name(t,type){const d=new Date(t),p=(n,k=2)=>String(n).padStart(k,'0');return `${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}_${p(d.getMilliseconds(),3)}.${({'image/png':'png','image/webp':'webp','image/heic':'heic'})[type]||'jpg'}`},
  /* The app's camera makes pictures without a date inside. Galleries sort by that date, so it is put in (EXIF DateTime and DateTimeOriginal). Others are left as they are. */
  async dated(b,t){const h=new Uint8Array(await b.slice(0,4).arrayBuffer());if(h[0]!==255||h[1]!==216||h[2]!==255||h[3]!==224)return b;
    const d=new Date(t),p=n=>String(n).padStart(2,'0'),s=`${d.getFullYear()}:${p(d.getMonth()+1)}:${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}\0`;
    /* TIFF: 8 head, IFD0 at 8 (2 tags, 30 bytes), Exif IFD at 38 (1 tag, 18 bytes), the date twice at 56 and 76 */
    const a=new Uint8Array(106),v=new DataView(a.buffer),T=10,tag=(o,id,ty,n,x)=>{v.setUint16(T+o,id);v.setUint16(T+o+2,ty);v.setUint32(T+o+4,n);v.setUint32(T+o+8,x)};
    v.setUint16(0,0xFFE1);v.setUint16(2,104);a.set([69,120,105,102,0,0,77,77,0,42],4);v.setUint32(T+4,8);
    v.setUint16(T+8,2);tag(10,0x0132,2,20,56);tag(22,0x8769,4,1,38);v.setUint16(T+38,1);tag(40,0x9003,2,20,76);
    for(let i=0;i<20;i++)a[T+56+i]=a[T+76+i]=s.charCodeAt(i);
    return new Blob([b.slice(0,2),a,b.slice(2)],{type:'image/jpeg'})},
  async card(){if(EMBEDDED)return '';const m=this.mode(),h=m==='dir'?await this.dir():null,n=m==='off'||!m?0:(await this.waiting()).length,last=+localGet('rolllast')||0,ok=m!=='dir'||await this.granted(h);
    return `<div class="card" id="st-roll"><b>Save photos to the camera roll</b>
   <div class="muted">A copy of every photo you <b>take</b> in the app is also saved on this device with your other photos. Removing a photo in the app does not remove it from the camera roll. Each phone and computer has its own setting.</div>
   <div data-rollst>${m==='dir'&&h?`&#10003; <b>On.</b> Saving to the “${esc(h.name)}” folder.`:m==='dl'?'&#10003; <b>On.</b> Saving to the Downloads folder. In the phone\'s Gallery it is the Download album.':'<b>Off.</b>'}${last&&this.on()?` Last photo saved ${agoText(last)}.`:''}${n?` <b>${n} photo${n>1?'s':''} waiting.</b>`:''}</div>
   ${m==='dir'&&!ok?`<button class="btn primary block" data-roll="allow">Allow saving${n?` (${n} waiting)`:''}</button>`:''}
   ${this.can()?`${m==='dir'?'':`<div class="muted" style="white-space:pre-line">${esc(this.steps())}</div>`}<button class="btn ${m==='dir'?'':'primary '}block" data-roll="dir">${m==='dir'?'Choose another folder':'Choose the camera folder'}</button>`:''}
   <div class="row">${m==='dl'?'':`<button class="btn grow" data-roll="dl">Use Downloads instead</button>`}${this.on()?'<button class="btn grow" data-roll="off">Turn off</button>':''}</div></div>`},
  /* Home: only while photos wait for a tap */
  async banner(){if(this.mode()!=='dir')return '';const n=(await this.waiting()).length;if(!n||await this.granted(await this.dir()))return '';
    return `<div class="banner row" style="gap:8px"><span class="grow">${n} photo${n>1?'s are':' is'} waiting to go to the camera roll.</span><button class="btn small primary" data-roll="allow">Allow</button></div>`},
  async tap(k){if(k==='dir')await this.choose();
    else if(k==='allow'){if(await this.ready()){await this.p;toast('Saved to the camera roll')}}
    else if(k==='dl'){localSet('roll','dl');this.run();toast('Photos you take now also go to the Downloads folder')}
    else{const n=(await this.waiting()).length;if(n&&!await ask(`${n} photo${n>1?'s have':' has'} not been saved to the camera roll yet. Turn it off anyway? ${n>1?'They stay':'It stays'} in the inspection.`,'Turn off'))return;
      localSet('roll','off');await this.p;for(const id of await this.waiting())await DB.del('settings',id,true);await DB.del('settings','_rolldir',true);toast('Camera roll copies are off on this device')}
    await rerender()}};
$app.addEventListener('click',e=>{const b=e.target.closest('[data-roll]');if(b)ROLL.tap(b.dataset.roll)});
/* The phone's own camera, opened from the app: Chrome keeps that photo to itself, so the full-size original is saved too */
document.addEventListener('change',e=>{const t=e.target;if(!t.matches||!t.matches('input[type=file][capture]')||!t.files.length)return;const L=[...t.files],at=Date.now();
  (async()=>{if(!ROLL.mode()&&!await ROLL.ready())return;if(!ROLL.on())return;for(const f of L)await ROLL.add(f,f.lastModified||at);if(ROLL.mode()==='dir'&&(await ROLL.waiting()).length)await ROLL.ready()})().catch(x=>console.warn('camera roll',x))},true);
if(!EMBEDDED){setTimeout(()=>ROLL.run(),8000);document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ROLL.on())ROLL.run()})}
