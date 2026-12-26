/* ---------- "Get this device ready for no signal" (Jacob 2026-12-26) ----------
   A reminder on Schedule and Home, on every device until Done is tapped there: install the app, put its icon where it is easy to find, open it once
   in airplane mode. Computers and phones/tablets get their own steps. The app ticks what it can see for itself: installed, and opened with no signal.
   Per device (localStorage): offdone = Done tapped, offinst = installed, offok = last opened with no signal. More > This device keeps the steps. */
const OFFR={ev:null,cold:!navigator.onLine,ready:!('serviceWorker' in navigator),
  os(){const u=navigator.userAgent;return /iPhone|iPad|iPod/.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1)?'ios':/Android/.test(u)?'android':'pc'},
  word(){const u=navigator.userAgent,o=this.os();return o==='pc'?'computer':o==='ios'?(/iPhone/.test(u)?'phone':'tablet'):/Mobile/.test(u)?'phone':'tablet'},
  /* running from its own icon, not in a browser tab */
  alone(){try{return ['standalone','window-controls-overlay','minimal-ui'].some(m=>matchMedia(`(display-mode: ${m})`).matches)||!!navigator.standalone}catch(e){return false}},
  menu(){const u=navigator.userAgent,o=this.os(),b=t=>`<b>${t}</b>`;
    if(o==='ios')return `Tap the Share button, then ${b('Add to Home Screen')}. Open it from the new icon from then on, because it keeps its own data there.`;
    if(o==='android')return /SamsungBrowser/.test(u)?`Tap the menu &#9776;, then ${b('Add to')} (or ${b('Add page to')}), then ${b('Home screen')}.`:`Tap Chrome's menu &#8942;, then ${b('Add to Home screen')} or ${b('Install app')}.`;
    return /Edg\//.test(u)?`Click Edge's menu &#8943;, then ${b('Apps')} (it may be under More tools), then the ${b('Install')} line.`:`Click Chrome's menu &#8942;, then ${b('Cast, save, and share')}, then ${b('Install page as app')}.`},
  steps(){const pc=this.os()==='pc',inst=this.alone()||!!localGet('offinst'),ok=+localGet('offok')||0,w=this.word();
    const li=(done,t,h)=>`<li class="${done?'ok':''}"><b>${t}</b>${done?' <span class="offrok">&#10003; Done</span>':''}<div>${h}</div></li>`;
    return `<ol class="offrs">
     ${li(inst,'Install the app',inst?'It has its own icon now.':this.ev?`<button type="button" class="btn small primary" data-offr="inst">Install the app</button>`:this.menu())}
     ${li(false,pc?'Pin it to the taskbar':'Put the icon on your Home screen',pc?'Open the app from its icon, right-click the icon in the taskbar, then click <b>Pin to taskbar</b>.':"If the icon is only in your apps list, hold it and drag it to the Home screen.")}
     ${li(ok,'Open it once with no signal',ok?`It opened with no signal ${esc(whenText(ok).replace(/^(Today|Yesterday)/,x=>x.toLowerCase()))}.`
       :!this.ready?'Wait: the app is still being saved on this '+w+'. Keep the internet on. This changes by itself when it is ready.'
       :`Turn on airplane mode, ${pc?'close the app':'swipe the app closed'}, then open it from its icon. If your Schedule shows, it works. Turn airplane mode off again.`)}
    </ol><div><b>If the app ever crashes with no signal,</b> open it again from its icon. Your work is saved on this ${w}. Don't clear the browser's data: that can erase work that hasn't synced.</div>`},
  show:()=>!EMBEDDED&&!localGet('offdone'),
  body(){return `<b>${this.os()==='pc'?'&#128187;':'&#128241;'} Get this ${this.word()} ready for no signal</b>${this.steps()}
     <button type="button" class="btn small" data-offr="done" style="margin-top:8px">Done</button>`},
  banner(){return this.show()?`<div class="banner offr" role="note">${this.body()}</div>`:''},
  card(){return EMBEDDED?'':`<div class="card" id="st-offr"><b>${this.os()==='pc'?'&#128187;':'&#128241;'} Get this ${this.word()} ready for no signal</b><div class="offrc">${this.steps()}</div>
     ${this.show()?'<div class="muted" style="margin-top:6px">The reminder stays on Schedule and Home until you tap Done.</div><button type="button" class="btn" data-offr="done">Done</button>':'<button type="button" class="btn" data-offr="again" style="margin-top:6px">Remind me again</button>'}</div>`},
  /* only this box is redrawn, so nothing else on the screen moves or loses typing */
  draw(){const b=document.querySelector('.banner.offr');if(b)b.innerHTML=this.body();const c=document.querySelector('.offrc');if(c)c.innerHTML=this.steps()},
  /* after start-up: note a start with no signal, and find out whether the whole app is saved on this device */
  start(){if(EMBEDDED)return;if(this.alone())localSet('offinst','1');if(this.cold)localSet('offok',String(Date.now()));this.draw();
    if(!this.ready)navigator.serviceWorker.ready.then(()=>{this.ready=true;this.draw()}).catch(()=>{})}};
addEventListener('beforeinstallprompt',e=>{e.preventDefault();OFFR.ev=e;localSet('offinst','');OFFR.draw()});
addEventListener('appinstalled',()=>{OFFR.ev=null;localSet('offinst','1');OFFR.draw()});
$app.addEventListener('click',async e=>{const b=e.target.closest('[data-offr]');if(!b)return;const a=b.dataset.offr;
  if(a==='inst'){const ev=OFFR.ev;if(!ev)return;OFFR.ev=null;try{await ev.prompt();await ev.userChoice}catch(x){}OFFR.draw();return}
  localSet('offdone',a==='done'?'1':'');await rerender();
  if(a==='done')UNDO.show('Reminder hidden on this '+OFFR.word()+'. The steps stay in More > This device.',async()=>{localSet('offdone','');await rerender()});
  else toast('The reminder is back on Schedule and Home')});
