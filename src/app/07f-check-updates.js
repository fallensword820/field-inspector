/* ---------- "Check for updates" button (Jacob 2026-12-27) ----------
   The app already looks for a new version by itself when it is opened, comes back on screen, and every 30 minutes (end of build.mjs). This does it on a tap,
   so nobody has to close and reopen the app. It sits beside the version in the top bar and in More > This device.
   A new version downloads fully first; then "Update now" shows in the top bar of every screen (Jacob 2026-12-31: in the header, not a box over the screen) until it is tapped.
   build.mjs / build-beta.mjs call it through window.fiUpdShow. Nothing reloads by itself. Not on the signing screen, where a client is holding the device. */
const UPD={st:'',on:false,
  bar(){return this.on&&S.view!=='agree'?'<button type="button" class="updnow" data-updnow title="A newer version of the app is ready" aria-label="A new version is available. Update now"><span class="unw">New version available</span><b>Update<span> now</span></b></button>':''},
  show(){this.on=true;const t=$app.querySelector('.top .topst');if(t&&!t.querySelector('.updnow'))t.insertAdjacentHTML('afterbegin',this.bar())},
  can:()=>!EMBEDDED&&'serviceWorker' in navigator,
  word(){return this.st==='check'?'Checking…':this.st==='load'?'Downloading…':'Check for updates'},
  btn(cls){return this.can()?`<button type="button" class="${cls}${this.st?' busy':''}" data-upd title="Check for updates" aria-label="${this.word()}"><i aria-hidden="true">&#8635;</i><span>${this.word()}</span></button>`:''},
  card(){return this.can()?`<div class="card" id="st-upd"><b>App version</b><div class="muted">Version ${esc(APP_BUILD.v)}${APP_BUILD.t?', updated '+esc(whenText(APP_BUILD.t).replace(/^(Today|Yesterday)/,x=>x.toLowerCase())):''}. The app also checks by itself when you open it and every 30 minutes.</div>${this.btn('btn updb')}</div>`:''},
  set(s){this.st=s;for(const b of document.querySelectorAll('[data-upd]')){b.classList.toggle('busy',!!s);b.setAttribute('aria-label',this.word());b.querySelector('span').textContent=this.word()}},
  /* the page can be older than the version already saved on this device, for example when an earlier "Update now" was missed */
  async behind(){try{const mine=window.fiCache,k=await caches.keys();return !!mine&&!k.includes(mine)&&k.some(x=>x.startsWith(mine.split('-')[0]+'-'))}catch(e){return false}},
  ready(){this.set('');window.fiUpdShow()},
  async check(){if(this.on){toast('A newer version is ready. Tap Update at the top of the screen.');return}if(this.st)return;
    if(!navigator.onLine){toast('No signal. Try again when you have signal.');return}
    this.set('check');const limit=(p,ms)=>{let t;return Promise.race([p,new Promise((_,no)=>{t=setTimeout(()=>no(new Error('slow')),ms)})]).finally(()=>clearTimeout(t))};
    let r;try{r=await navigator.serviceWorker.getRegistration();
      if(!r||!r.active){this.set('');toast('The app is still being saved on this device. Try again in a minute.');return}
      await limit(r.update(),20000)}
    catch(e){this.set('');toast('Could not check for updates. The signal may be weak. Try again in a minute.');return}
    const w=r.installing||r.waiting,on=r.active;
    /* a version that arrived a moment ago is still clearing out the old one; behind() can only tell once that is finished */
    if(!w&&on&&on.state==='activating')await limit(new Promise(yes=>{const f=()=>{if(on.state!=='activating')yes()};on.addEventListener('statechange',f);f()}),20000).catch(()=>{});
    if(!w){if(this.on){this.set('');return}if(await this.behind())return this.ready();
      this.set('');toast(`You have the newest version (${APP_BUILD.v}).`);return}
    this.set('load');
    /* a slow download keeps going in the background; the button just stops waiting for it */
    try{await limit(new Promise((yes,no)=>{const f=()=>{if(w.state==='activated')yes();else if(w.state==='redundant')no(new Error('stopped'))};w.addEventListener('statechange',f);navigator.serviceWorker.addEventListener('controllerchange',yes,{once:true});f()}),180000);this.ready()}
    catch(e){this.set('');toast(e.message==='slow'?'Still downloading the new version. "Update" shows at the top when it is ready.':'Could not finish downloading the new version. Try again when the signal is better.')}}};
document.addEventListener('click',e=>{if(e.target.closest('[data-updnow]'))location.reload();else if(e.target.closest('[data-upd]'))UPD.check()});
window.fiUpdBar=()=>UPD.show();
