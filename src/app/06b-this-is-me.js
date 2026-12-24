/* ---------- "This is me" on every device (Jacob 2026-12-24) ----------
   Whose device this is decides which inspections it keeps, the night-before sync reminder, new bookings and the change log. So a device that
   nobody has picked yet asks before the app can be used: with the person's own PIN when PINs are used (the PIN screen, pinForm), else by tapping a name.
   A brand-new device has no list of people until its first Google sync. It is not held up before that; it asks as soon as the list arrives. */
const WHOME={el:null,busy:false,due:false,tm:null,
  people:()=>people2().filter(x=>(x.name||'').trim()),
  need(){return !EMBEDDED&&!mePerson()&&this.people().length>0},
  /* synced: the list of people just came in from Google. Without that, More is left alone, so names can be typed in there on a first set-up.
     Never on top of an open box, the camera or a client signing: it waits for those. */
  look(synced){if(this.el){if(this.need())this.draw();else this.close();return}
    if(!this.need()){this.due=false;return}if(synced)this.due=true;if(this.busy||(!this.due&&['offset','mgrp','pricing'].includes(S.view)))return;
    clearTimeout(this.tm);if(S.view==='agree'||document.querySelector('.overlay,.mk')){this.tm=setTimeout(()=>this.look(),1000);return}
    this.open().catch(e=>console.warn('this is me',e))},
  async open(){this.busy=true;const a=document.activeElement;if(a&&a.blur)a.blur();
    this.hid=[...document.body.children].filter(x=>!x.inert&&x.id!=='fiupd'&&!/^(SCRIPT|STYLE)$/.test(x.tagName));for(const x of this.hid)x.inert=true;
    if(pinMode()){await pinForm(true);this.done();return}
    const o=this.el=document.createElement('div');o.className='overlay whome';o.dataset.lock='1';
    o.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.who)this.pick(b.dataset.who);else this.again(b)};
    document.body.appendChild(o);this.draw();const f=o.querySelector('h2');if(f)f.focus()},
  draw(){this.el.innerHTML=`<div class="dialog" role="dialog" aria-modal="true" aria-labelledby="whome_t"><h2 id="whome_t" tabindex="-1">Who uses this ${/Android.*Mobile|iPhone/i.test(navigator.userAgent)?'phone':'device'}?</h2>
    <div class="muted">Tap your name. The app then knows which inspections, bookings and reminders are yours here. You only pick once on each device.</div>
    <div class="list">${this.people().map(x=>`<button type="button" class="li" data-who="${esc(x.id)}"><span class="grow"><b>${esc(x.name)}</b><br><span class="muted">${x.pinH?'&#128274; Asks for your PIN':esc(roleLbl(personRole(x)))}</span></span><span class="whobtn">This is me</span></button>`).join('')}</div>
    <div class="muted">Not listed? The owner or a manager adds you on their device in More &gt; Company and people. Then tap Check again.</div>
    <button type="button" class="btn">Check again</button></div>`},
  async pick(id){const x=this.people().find(p=>p.id===id);if(!x)return;
    if(pinMode()&&!x.pinH){toast(`${x.name} has no PIN yet. The owner or a manager can set one in More > Company and people > PIN login.`);return}
    if(!(await becomePerson(id)))return;this.done();toast(`This device is now ${WHO()}. Change it in More > Company and people.`)},
  async again(b){if(!OG.on()){toast('This device is not connected to Google, so it only knows the names listed here.');return}if(!navigator.onLine){toast('No signal. Try again when you have signal.');return}
    b.disabled=true;b.textContent='Checking…';try{if(!OG.token()&&STAY.ready())await STAY.fetch();if(!OG.token())await OG.connect();await OS.run();if(OS.err)toast(OS.err)}catch(e){toast(e.message)}if(this.el)this.draw()},
  close(){if(this.el)this.el.remove();this.el=null;for(const x of this.hid||[])x.inert=false;this.hid=null;this.busy=false;this.due=false},
  /* tell the other devices right away whose this one is, and fetch that person's inspections */
  done(){this.close();rerenderIdle();if(DEV.ok())DEV.beat(true).catch(()=>{});OS.soon(500);if(Sync.on())Sync.soon(800)}};
/* while it covers the app, keyboard shortcuts (and Esc, which closes boxes) are off; its own PIN box keeps Esc */
window.addEventListener('keydown',e=>{if(!WHOME.busy)return;const o=[...document.querySelectorAll('.overlay')].pop();if(!o||o.matches('.whome,.pinlogin'))e.stopPropagation()},true);
