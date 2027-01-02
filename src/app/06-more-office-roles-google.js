/* ---------- More: settings in 7 groups + "Find a setting" (Jacob 2026-12-17) ----------
   More lists the groups; each opens its own page (mgrp). On a wide screen (PC, Surface landscape) the open group shows
   beside the list instead. The cards still come from menuRaw(), vOffSet(true) and vRepSet(true), cut at their
   <!--§key--> markers, so a new card needs a marker there and its key in a group below. "Find a setting" searches the
   text of every card, so new cards are found with no extra work. */
const mgChunks=h=>{const o={},p=String(h).split(/<!--§(\w+)-->/);for(let i=1;i<p.length;i+=2)o[p[i]]=p[i+1];return o};
const mgPick=(h,keys)=>{const c=mgChunks(h);return keys.map(k=>c[k]||'').join('')};
const MG=[
 {k:'business',i:'&#128210;',c:'#2e7d4f',t:'Business',d:'Bookkeeping and taxes, analytics, quote tracking, change log',p:'analytics',x:['m.books','m.admin','m.qtrack','m.chlog']},
 {k:'company',i:'&#128101;',c:'#1f5fa8',t:'Company and people',d:'Company info and logo, time zone, inspectors, office staff, PINs and roles',p:'office',x:['r.biz','r.logo','o.tz','o.insp','o.staff','o.pin','o.roles','r.delpin']},
 {k:'reports',i:'&#128221;',c:'#6a3fa0',t:'Reports, Templates, & Agreements',d:'Templates (with their labels, summary and overview page), comment library, agreements and which inspection gets which, re-inspection report, WDI (NPMA-33) forms',x:['m.tpls','m.agrbtn','m.cmtlib','r.npma','m.reins']},
 {k:'booking',i:'&#128178;',c:'#c58a00',t:'Booking and prices',d:'Services, discounts, travel fee, age and size add-ons, booking defaults, the Still needed list, Google Maps, address suggestions, invoice design',p:'office',x:['o.svc','o.disc','o.travel','o.age','o.size','o.bookdef','o.need','o.maps','o.addr','o.rcbtn']},
 {k:'loanutil',i:'&#128167;',c:'#0b6e99',t:'Loan and utilities',d:'Water, sewer, utilities and loan questions on bookings, and when to ask about a termite (WDI) inspection or well water testing',p:'office',x:['o.wloan','o.wwater','o.wsewer','o.wutils','o.wsvc']},
 {k:'features',i:'&#127899;&#65039;',c:'#a3195b',t:'Features on or off',d:'Needs attention list, agent follow-up, how they found you, client card, on my way text, receipt reading, goals, license reminders, online booking, bank statement matching',p:'office',x:['o.feat','o.ftattn','o.ftctf','o.ftsrc','o.ftomw','o.ftlic','o.ftbook']},
 {k:'equip',i:'&#129520;',c:'#8a4b08',t:'Equipment',d:'Radon monitors and annual report, mold equipment, calibration and expiration dates, supplies left',tabs:[['radon','&#9762; Radon'],['mold','&#129514; Mold']],x:['r.radon','r.mold']},
 {k:'google',i:'&#128279;',c:'#00796b',t:'Google and automations',d:'Google account, sync, report PDFs in Drive, email signing, automations, website requests',p:'office',x:['o.google','o.stay','o.isync','m.sync','m.rptpdf','o.sign','o.auto','o.wreq']},
 {k:'device',i:'&#128241;',c:'#546e7a',t:'This device',d:'Text size, colors, open on, keep screen on, comment order, photo size, save photos to the camera roll, mobile data, get ready for no signal, check for updates, log out',x:['m.upd','m.zoom','m.colors','m.edcol','m.open','m.wake','m.corder','m.photo','m.roll','m.net','m.pin','m.offr','m.keys']},
 {k:'data',i:'&#128735;',c:'#b3261e',t:'Data and safety',d:'Backups, recently deleted, space, open a file, sync check, night-before sync reminder, error log, start fresh',x:['m.howkept','m.safe','m.space','m.bk','m.openfile','m.devices','m.srem','m.errlog','m.fresh']}];
/* which group holds a card id that other screens jump to (setup to-do list "Open", banners) */
const MGID={'st-google':'google','st-sync':'google','st-sign':'google','st-wreq':'google','aucard':'google','st-pdf':'google',
  'pincard':'company','st-tz':'company','st-insp':'company','st-staff':'company','st-biz':'company','st-logo':'company','st-delpin':'company','st-maps':'booking','st-addr':'booking','st-svc':'booking','st-npma':'reports','st-radon':'equip','st-mold':'equip','st-supplies':'equip','st-srem':'data','st-offr':'device','st-upd':'device','st-roll':'device','st-feat':'features','st-lic':'features','st-book':'features'};
const mgVis=()=>MG.filter(g=>!g.p||can(g.p));
const mgWide=()=>{try{return matchMedia('(min-width:1000px)').matches}catch(e){return false}};
async function mgBody(g){const src={},need=new Set(g.x.map(x=>x[0]));
  if(need.has('m'))src.m=await menuRaw(new Set(g.x.map(x=>x.slice(2))));if(need.has('o'))src.o=await vOffSet(true);
  if(need.has('r')){if(REP.logo&&!S.logoURL)S.logoURL=await photoURL(REP.logo);src.r=await vRepSet(true)}
  const ch={};for(const k in src)ch[k]=mgChunks(src[k]);
  /* a group with tabs shows one card set at a time (S.eqTab) */
  const tab=g.tabs&&(g.tabs.find(t=>t[0]===S.eqTab)||g.tabs[0])[0];
  return (tab?`<div class="seg mgtabs" role="group" aria-label="${g.t}">${g.tabs.map(([k,l])=>`<button type="button" class="${k===tab?'on':''}" data-a="mg-tab" data-v="${k}" aria-pressed="${k===tab}">${l}</button>`).join('')}</div>`:'')+g.x.filter(x=>!tab||x.endsWith('.'+tab)).map(x=>{const [a,k]=x.split('.'),h=ch[a][k];return h&&h.trim()?`<div class="mgc" id="mg-${k}">${h}</div>`:''}).join('')}
async function mgTop(g){return g.p==='office'?byLine(await DB.get('settings','office')):''}
const mgIcon=g=>`<span class="mgi" style="--mc:${g.c}" aria-hidden="true">${g.i}</span>`;
async function vMenu(){MGIDX=null;const G=mgVis(),wide=mgWide(),cur=wide?(G.find(g=>g.k===S.mg)||G[0]):null;
  return topbar('More')+`<div class="${cur?'mgwrap':''}"><main class="mgnav">${setupCard()}
  <label class="mgfind"><span aria-hidden="true">&#128269;</span><input type="search" id="mgq" placeholder="Find a setting…" autocomplete="off" enterkeyhint="search" aria-label="Find a setting"></label>
  <div id="mgres" class="mgres" hidden></div>
  <div class="mglist" id="mglist">${G.map(g=>`<button type="button" style="--cc:${g.c}" class="mgg${cur&&cur.k===g.k?' on':''}" data-a="mg-open" data-g="${g.k}"${cur&&cur.k===g.k?' aria-current="true"':''}>${mgIcon(g)}<span class="grow"><b>${g.t}</b><span class="muted">${g.d}</span></span><span class="mgch" aria-hidden="true">&#8250;</span></button>`).join('')}</div>
  <!--BETA_MORE--></main>${cur?`<main class="mgpane"><h2 class="mgh" style="--cc:${cur.c}">${mgIcon(cur)}${cur.t}</h2>${await mgTop(cur)}${await mgBody(cur)}</main>`:''}</div>`}
async function vMgrp(){const G=mgVis(),g=G.find(x=>x.k===S.mg)||G[0];return topbar(g.t)+`<main>${await mgTop(g)}${await mgBody(g)}</main>`}
async function mgOpen(g,k,keep){S.mg=g;if(g==='equip'&&k)S.eqTab=k;if(mgWide()){if(S.view!=='menu')go('menu');else{await rerender();if(!k&&!keep)scrollTo(0,0)}}else if(S.view==='mgrp'){await rerender();if(!k&&!keep)scrollTo(0,0)}else go('mgrp');if(k)stJump('mg-'+k)}
/* Find a setting: every card of every group, searched by its words */
let MGIDX=null;
async function mgIndex(){if(MGIDX)return MGIDX;const out=[],src={m:await menuRaw(),o:await vOffSet(true),r:await vRepSet(true)},ch={};for(const k in src)ch[k]=mgChunks(src[k]);
  const d=document.createElement('div');
  for(const g of mgVis())for(const x of g.x){const [a,k]=x.split('.'),h=ch[a][k];if(!h||!h.trim())continue;d.innerHTML=h;
    const tEl=d.querySelector('b,button,label'),t=(tEl?tEl.textContent:d.textContent).replace(/\s+/g,' ').trim().replace(/\s*\(\d+\)$/,'');
    out.push({g:g.k,gt:g.t,k,t,w:(t+' '+d.textContent+' '+[...d.querySelectorAll('input,textarea')].map(e=>e.placeholder||'').join(' ')).toLowerCase().replace(/\s+/g,' ')})}
  return MGIDX=out}
async function mgFilter(q){const res=document.getElementById('mgres'),list=document.getElementById('mglist');if(!res||!list)return;q=(q||'').trim().toLowerCase();
  if(!q){res.hidden=true;list.hidden=false;return}
  const R=q.split(/\s+/).map(w=>new RegExp('(^|[^a-z0-9])'+w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'))),inT=x=>R.every(r=>r.test(x.t.toLowerCase()))?1:0,L=(await mgIndex()).filter(x=>R.every(r=>r.test(x.w))).sort((a,b)=>inT(b)-inT(a)).slice(0,15);
  if((document.getElementById('mgq')||{}).value?.trim().toLowerCase()!==q)return;
  list.hidden=true;res.hidden=false;
  res.innerHTML=L.length?L.map(x=>`<button type="button" class="mgr" style="--cc:${(MG.find(g=>g.k===x.g)||{}).c}" data-a="mg-find" data-g="${x.g}" data-k="${x.k}"><b>${esc(x.t)}</b><span class="muted">${esc(x.gt)}</span></button>`).join(''):'<div class="empty">No setting matches. Try another word.</div>'}
$app.addEventListener('input',e=>{if(e.target.id==='mgq')mgFilter(e.target.value)});
$app.addEventListener('click',e=>{const b=e.target.closest('[data-a^="mg-"]');if(!b)return;
  if(b.dataset.a==='mg-tab'){S.eqTab=b.dataset.v;rerender()}else if(b.dataset.a==='mg-open')mgOpen(b.dataset.g);else if(b.dataset.a==='mg-find')mgOpen(b.dataset.g,b.dataset.k)});
/* want = the cards asked for: the ones that read the device are left out otherwise. A new card that awaits something needs W('key')? too. */
async function menuRaw(want){const W=k=>!want||want.has(k);return `
  <!--§setup-->${setupCard()}
  <!--§tsize-->
  <!--§devices--><button class="btn block" data-a="devices">&#128241; Devices and sync check</button>
  <!--§upd-->${UPD.card()}
  <!--§offr-->${OFFR.card()}
  <!--§srem-->${sremCard()}
  <!--§errlog--><button class="btn block" data-a="errlog">&#129520; Error log (${ERRLOG.get().length})</button>
  <!--§keys--><button class="btn block kbonly" data-a="keys">&#9000;&#65039; Keyboard shortcuts</button>
  <!--§wake--><div class="card"><b>Keep the screen on during inspections</b><label style="display:flex;flex-direction:row;gap:10px;align-items:flex-start"><input type="checkbox" data-wake ${WAKE.on()?'checked':''} style="margin-top:3px"><span>Keep it on<span class="muted" style="display:block">The phone won't lock while an inspection is open. It locks normally everywhere else. Uses a little more battery.</span></span></label></div>
  <!--§admin--><button class="btn block" data-a="o-admin">&#128200; Analytics</button>
  <!--§books--><button class="btn block" data-a="o-books">&#128210; Bookkeeping and taxes (year-end package, unpaid, 1099s, sales tax)</button>
  <!--§qtrack--><button class="btn block" data-a="q-track">&#128172; Quote tracking and automatic follow-ups</button>
  <!--§offbtn--><button class="btn block" data-a="o-offset">Office settings (inspectors, staff, Google Calendar, booking)</button>
  <!--§prbtn--><button class="btn block" data-a="o-pricing">&#128178; Pricing (services, prices, discounts, travel fee, add-ons)</button>
  <!--§chlog--><button class="btn block" data-a="o-chlog">Change log (who booked or changed what)</button>
  <!--§agrbtn--><button class="btn block" data-a="agrset">Agreements (wording, and which inspection gets which)</button>
  <!--§tpls--><button class="btn block" data-a="templates">Edit templates (comments, labels, summary, overview page, report design)</button>
  <!--§cmtlib--><button class="btn block" data-a="cmtlib">Comment library</button>
  <!--§edcol-->${edColCard(true)}
  <!--§open--><div class="card"><b>&#128197; When the app opens</b><div class="seg"><button type="button" class="${openSched()?'on':''}" data-a="opensched" data-v="1">Schedule</button><button type="button" class="${openSched()?'':'on'}" data-a="opensched" data-v="0">Home screen</button></div>
   <b style="margin-top:8px;font-size:14px">Schedule starts on</b><div class="seg">${CAL_MODES.map(([k,l])=>`<button type="button" class="${calDefault()===k?'on':''}" data-a="calview" data-v="${k}">${l}</button>`).join('')}</div>
   <div class="muted">This device only, so your phone can open on Today and your PC on Week. The back arrow on the Schedule takes you to the Home screen.</div></div>
  <!--§net--><div class="card"><b>Sync over mobile data</b><div class="muted">Choose what may sync on mobile data on this device. Anything set to Wi-Fi only waits for Wi-Fi. Tap the Sync box on the home screen to sync right away anyway.${NET.known()?` Right now: <b>${NET.cell()?'mobile data':esc(NET.type()==='wifi'?'Wi-Fi':NET.type())}</b>.`:' This browser does not say whether it is on Wi-Fi or mobile data, so it always syncs.'}</div>
   ${[['insp','Inspection text, ratings and comments'],['photo','Photos'],['office','Schedule, jobs and clients']].map(([k,l])=>`<label class="row" style="gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px"><span class="grow">${l}</span><select data-netmode="${k}" style="width:auto" aria-label="${l}"><option value="any" ${NET.mode(k)==='any'?'selected':''}>Wi-Fi and mobile data</option><option value="wifi" ${NET.mode(k)==='wifi'?'selected':''}>Wi-Fi only</option></select></label>`).join('')}<div class="muted" style="margin-top:4px">Photos are Wi-Fi only unless you change it: inspection text syncs on mobile data, and photos follow as soon as you're on Wi-Fi. Until then, another device shows that inspection without those photos.</div></div>
  <!--§pin-->${pinMode()?`<div class="card"><b>&#128274; Logged in as ${esc((mePerson()||{}).name||'(no name)')}</b><div class="muted">This device stays logged in as you until you log out, or until your PIN is changed. The next person logs in with their own PIN. PINs are set in More > Company and people > PIN login.</div><button class="btn" data-a="o-pinout">Log out of this device</button></div>`
  :`<div class="card"><b>&#128274; App PIN</b><div class="muted">This device is unlocked. The PIN is asked only once on each phone or computer, and again only if the app's data is cleared or it is reinstalled. Your inspections and jobs stay on your own devices and Google account, not on the website. For a PIN per person, set them in More > Company and people > PIN login.</div><button class="btn" data-a="pinlock">Lock this device now</button></div>`}
  <!--§reins--><button class="btn block" data-a="resettings">Re-inspection report settings (colors, layout, wording)</button>
  <!--§corder--><div class="card"><b>Pre-typed comment order</b><div class="row">
   <button class="btn grow ${cmtOrder()==='used'?'primary':''}" data-a="corder" data-v="used">Most used first</button>
   <button class="btn grow ${cmtOrder()==='mine'?'primary':''}" data-a="corder" data-v="mine">My order</button></div>
   <div class="muted">"Most used first" keeps comments in place while an inspection is open, and sorts them again the next time you open it. "My order" follows the order you set in Edit templates.</div>
   <b style="margin-top:6px">Times-used count (1×, 2×, 3×) on comments</b><div class="row">
   <button class="btn grow ${showUses()?'primary':''}" data-a="cuses" data-v="1">Show</button>
   <button class="btn grow ${showUses()?'':'primary'}" data-a="cuses" data-v="0">Hide</button></div>
   <div class="muted">The count still keeps track either way, so "Most used first" keeps working. This setting is for this device only.</div>
   <b style="margin-top:6px">Where picked comments show</b>${pkPlaceSeg()}
   <div class="muted">${esc((PKPLACE.find(x=>x[0]===pkPlace())||[])[2])}. The report does not change. This device only.</div>
   <b style="margin-top:6px">How picked comments are marked</b><div class="seg selsty">${SELSTY.map(([k,l])=>`<button type="button" class="${selSty()===k?'on':''}" data-a="selsty" data-v="${k}">${l}</button>`).join('')}</div>
   <div class="muted">${esc((SELSTY.find(x=>x[0]===selSty())||[])[2]||'')}. Your comment highlight colors stay the same. This device only.</div>
   <div class="chips" style="margin-top:6px"><button type="button" class="chip on" aria-pressed="true" style="${styleCSS({color:'blue',hl:'yellow'})}" tabindex="-1">Example: picked comment</button><button type="button" class="chip" aria-pressed="false" style="${styleCSS({color:'blue',hl:'yellow'})}" tabindex="-1">Example: not picked</button></div></div>
  <!--§sync-->${SYNC_MENU||Sync.on()?`<button class="btn block" data-a="sync">Sync phone and PC (Google Drive)${Sync.on()?' · On':''}</button>`:''}
  <!--§colors--><div class="card"><b>App colors</b><div class="muted">Changes the app's colors on this device. Reports are not affected.</div>
   <div class="seg">${[['auto','Auto'],['light','Light'],['dark','Dark'],['outdoor','Outdoor']].map(([k,l])=>`<button type="button" class="${uiMode()===k?'on':''}" data-a="uimode" data-v="${k}">${l}</button>`).join('')}</div><div class="muted">Outdoor (the default): black text on white with darker lines and bolder borders, easier to read in bright sunlight.</div>
   <div class="muted">Auto follows your phone or PC's dark mode setting.</div>
   <b style="margin-top:8px;font-size:14px">Comment and label colors in dark mode</b>
   <div class="seg"><button type="button" class="${cmtTrue()?'on':''}" data-a="cmtc" data-v="1">Same as the report</button><button type="button" class="${cmtTrue()?'':'on'}" data-a="cmtc" data-v="0">Softened for dark</button></div>
   <div class="muted">"Same as the report" shows comments and labels on a light background in the exact colors that print.</div>
   <div class="row" style="flex-wrap:wrap;gap:8px;margin-top:8px">${THEMES.map(([k,l,col])=>`<button type="button" class="btn ${uiTheme()===k?'primary':''}" data-a="uitheme" data-v="${k}" style="gap:6px"><span style="display:inline-block;width:18px;height:18px;border-radius:50%;background:${col};border:2px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.25)"></span>${l}</button>`).join('')}
    <label class="btn ${uiTheme().startsWith('#')?'primary':''}" style="gap:6px">Custom <input type="color" data-uicolor value="${themeCols().a}" style="width:30px;height:24px;border:0;padding:0;background:none"></label></div></div>
  <!--§zoom--><div class="card"><b>Size of text and buttons</b><div class="muted">Makes all text, buttons, icons and menus bigger or smaller on this device. Each phone and computer has its own size. Reports are not affected.</div>
   <div class="row" style="align-items:center;gap:8px"><button class="btn" data-a="uiz" data-v="-1" aria-label="Smaller" style="font-size:20px;min-width:52px">A&minus;</button><div class="grow" style="text-align:center;font-weight:700" data-uizpct>${uiZoom()}%</div><button class="btn" data-a="uiz" data-v="1" aria-label="Bigger" style="font-size:20px;min-width:52px">A+</button></div>
   <div class="seg">${UIZ.map(z=>`<button type="button" class="${uiZoom()===z?'on':''}" data-a="uiz" data-z="${z}">${z}%</button>`).join('')}</div>
   <label style="display:flex;gap:10px;align-items:flex-start;margin-top:4px"><input type="checkbox" data-pinch ${PINCH.on()?'checked':''} style="margin-top:3px"><span><b>Pinch to change the size</b><span class="muted" style="display:block">On any screen, spread two fingers apart for bigger or pinch them together for smaller. On photos and report pages a pinch still zooms in. Turn this off to have a pinch zoom the screen everywhere.</span></span></label>${CHZ.html()}</div>
  <!--§photo--><div class="card"><b>Photo size for new photos</b><div class="row">${Object.entries(PQ).map(([k,v])=>`<button class="btn grow ${pq()===v?'primary':''}" data-a="photoq" data-v="${k}">${v.l}</button>`).join('')}</div>
   <div class="muted">${esc(pq().d)} Word reports shrink photos to fit the page either way.</div></div>
  <!--§roll-->${W('roll')?await ROLL.card():''}
  <!--§rptpdf-->${W('rptpdf')?await rptSetCard():''}
  <!--§safe-->${W('safe')?await safeCard():''}
  <!--§space-->${Sync.on()&&W('space')?await spaceCard():''}
  <!--§bk-->${W('bk')?await bkCard():''}
  <!--§openfile--><label class="btn block" for="importFile">Open an inspection or backup file</label>
  <!--§fresh--><div class="card" id="st-fresh"><b>&#129529; Start fresh</b><div class="muted">For going live: clears every job, inspection, photo, invoice, payment, expense, mileage entry and quote on every device and in Google Drive, and starts invoice numbers over. Templates, labels, report design, settings, staff and prices stay. Asks for the delete PIN and saves a backup file first.${+localGet('freshdone')?` Last started fresh ${esc(new Date(+localGet('freshdone')).toLocaleString([],{dateStyle:'medium',timeStyle:'short'}))}.`:''}</div><button class="btn danger" data-a="freshstart">Start fresh&hellip;</button></div><input type="file" id="importFile" accept=".json,application/json" hidden>
  <!--§howkept-->${W('howkept')?await keptCard():''}
  `}
function vSync(){const on=Sync.on(),fixed=!!GCID_DEFAULT;
  return topbar('Sync phone and PC')+`<main>
  ${EMBEDDED?'<div class="card"><b>Not available in this preview</b><div class="muted">Sync works in the installed app at fallensword820.github.io/field-inspector. Turn it on there.</div></div>':''}
  <div class="card"><b>Status</b><div data-syncst>${esc(Sync.label())}</div><div data-syncerr style="color:var(--bad)">${Sync.state==='error'?esc(Sync.msg):''}</div>
   ${Sync.last()?`<div class="muted">Last synced ${esc(new Date(Sync.last()).toLocaleString([],{dateStyle:'medium',timeStyle:'short'}))}</div>`:''}</div>
  ${on?`<button class="btn primary block" data-a="syncnow" ${EMBEDDED?'disabled':''}>Sync now</button>
   <button class="btn block" data-a="syncoff">Turn off sync on this device</button>`
  :`${fixed?'':`<div class="card"><label class="f">Google Client ID (from Google Cloud, step 6)<input id="gcid" value="${esc(localGet('gcid')||'')}" placeholder="1234-abc.apps.googleusercontent.com" autocomplete="off" autocapitalize="off" spellcheck="false"></label></div>`}
   <button class="btn primary block" data-a="syncon" ${EMBEDDED?'disabled':''}>Connect Google Drive</button>`}
  <div class="card"><b>How it works</b><div class="muted">
   Turn sync on here on your phone, and again on your PC, signed in to the same Google account. Inspections, photos, templates and settings are kept in a hidden app folder in your own Google Drive that only this app can open. It does not show up in your Drive files and does not touch anything else there.<br><br>
   The app keeps working with no signal. It syncs on its own about 15 seconds after a change, every 5 minutes, and as soon as signal comes back. If one item is changed on both devices before they sync, the most recent save wins.<br><br>
   Google's sign-in lasts an hour. The app renews it by itself while you use it (a Google window may flash for a second). Only if that does not work does the sync light turn red; tap it once and pick the account.</div></div>
  </main>`}

/* ---------- Office: clients, real estate agents, scheduling, fees, payments, Google Calendar and Google Maps ----------
   Everyone in the office signs in to the one company Google account. Clients, agents, jobs and office settings are
   kept on each device and synced through that account's hidden app folder in Google Drive (files named o/<store>/<id>),
   separately from inspection sync. Each inspector gets their own Google Calendar in the company account, in their color.
   Jobs are made in the app and copied to Google Calendar. A job moved or deleted in Google Calendar is updated in the app. */
const OFF0={id:'office',address:'',mapsKey:'',dur:180,start:'09:00',buffer:15,inspectors:[],staff:[],dellog:[],
  services:[{id:'svc-home',name:'Home inspection',price:400},{id:'svc-radon',name:'Radon test',price:150},{id:'svc-sewer',name:'Sewer scope',price:200},{id:'svc-pd',name:'Pre-drywall inspection',price:300}],
  tiers:[{miles:25,fee:0},{miles:40,fee:35},{miles:60,fee:75}],stepMiles:10,stepFee:25,
  ageTiers:[],sqftTiers:[],sqftStepSize:'',sqftStepFee:'',
  mileRates:{2024:0.67,2025:0.70,2026:0.725},mileJobs:true,
  discounts:[{id:'dsc-vet',name:'Veteran discount',kind:'pct',value:100,on:'termite'},{id:'dsc-return',name:'Return client discount',kind:'amt',value:50,on:'job',auto:'return'}]};
let OFF=JSON.parse(JSON.stringify(OFF0));
const loadOff=r=>{OFF=Object.assign(JSON.parse(JSON.stringify(OFF0)),r||{});for(const k of ['inspectors','staff','dellog','discounts','services','tiers','ageTiers','sqftTiers'])if(!Array.isArray(OFF[k]))OFF[k]=[];if(!OFF.mileRates||typeof OFF.mileRates!=='object')OFF.mileRates={...OFF0.mileRates}};
let offTimer=null;const saveOffSoon=()=>{clearTimeout(offTimer);const g=LHIST.offG=LHIST.G;offTimer=setTimeout(()=>saveOff(g),500)};
async function saveOff(g){clearTimeout(offTimer);offTimer=null;LHIST.useG=typeof g==='number'?g:null;await DB.put('settings',OFF);OS.soon();try{AUTO&&AUTO.cfgSoon()}catch(e){}}
const ICOL=['#1f5fa8','#2e7d4f','#c55a11','#6a3fa0','#00796b','#b3261e','#9c6500','#1a2f6b','#c2185b','#546e7a'];
const PAYM=['Square','PayPal','Cash','Check','Other'];
const pad2=n=>String(n).padStart(2,'0');
const ymd=d=>`${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`;
const parseYmd=s=>{const [y,m,d]=String(s||today()).split('-').map(Number);return new Date(y,(m||1)-1,d||1)};
const t12=hm=>{if(!hm)return '';let [h,m]=hm.split(':').map(Number);const ap=h>=12?'PM':'AM';h=h%12||12;return `${h}:${pad2(m)} ${ap}`};
const tShort=hm=>{if(!hm)return '';let [h,m]=hm.split(':').map(Number);const ap=h>=12?'p':'a';h=h%12||12;return h+(m?':'+pad2(m):'')+ap};
const jobStart=j=>{const [h,m]=(j.start||'09:00').split(':').map(Number);const d=parseYmd(j.date);d.setHours(h,m,0,0);return d};
const jobEnd=j=>new Date(jobStart(j).getTime()+(+j.dur||180)*6e4);
const endT=j=>t12(localISO(jobEnd(j)).slice(11,16));
/* A job can have several inspectors: insps lists them, the first is the lead (also kept in insp for older copies) */
const jIns=j=>{const l=Array.isArray(j.insps)&&j.insps.length?j.insps:(j.insp?[j.insp]:[]);return l.filter((x,i)=>x&&l.indexOf(x)===i)};
/* Who drove to a job: every inspector on it (Jacob 2026-12-22: both get the miles), except anyone marked as riding along (j.noDrive) */
const jDrivers=j=>{const l=jIns(j),d=l.filter(x=>!(j.noDrive||[]).includes(x));return d.length?d:l.slice(0,1)};
const jLic=j=>{const l=jIns(j).map(inspById).filter(x=>x&&x.license);return l.length?l.map(x=>x.license).join(', '):(REP.license||'')};
const insOf=j=>{const l=jIns(j).map(inspById).filter(Boolean);return l.length?{...l[0],name:l.map(x=>x.name||'(no name)').join(' & ')}:null};
/* Access to the house: how it was confirmed with the seller or listing agent, plus a note (lockbox code etc.). The buttons: AB in 07g-access-buttons.js */
const accOK=j=>!!(j.access&&j.access.how)&&!accMoved(j); /* accMoved: confirmed for another day or time, 07h-access-moved.js */
const accLbl=j=>accOK(j)?AB.lbl('acc',j):'';
const ACC_RED='#c62828';
const accWarn=j=>!isOff(j)&&!isWork(j)&&!j.hold&&!accOK(j)&&j.status!=='cancelled'&&j.date>=today();
/* Calendar color: inspectors side by side (lead on the left). Upcoming jobs without confirmed access: inspector colors on the top half, red on the bottom half.
   Cancelled jobs: gray. */
const CX_GRAY='#a7b0ba';
function jobBg(j){if(!isOff(j)&&j.status==='cancelled')return CX_GRAY;const cols=jIns(j).map(inspColor);if(!cols.length)cols.push('#5f6b77');
  const split=cols.length===1?cols[0]:`linear-gradient(to right,${cols.map((c,i)=>`${c} ${(100*i/cols.length).toFixed(1)}% ${(100*(i+1)/cols.length).toFixed(1)}%`).join(',')})`;
  return accWarn(j)?`linear-gradient(to bottom,transparent 50%,${ACC_RED} 50%),${split}`:split}
const jobInk=j=>j.status==='cancelled'?'#1b2530':jIns(j).length<=1&&!accWarn(j)?inkOn(inspColor(jIns(j)[0])):'#fff';
const jobMix=j=>j.status!=='cancelled'&&(jIns(j).length>1||accWarn(j));
/* Time off: stored with the jobs (kind 'off') so it syncs and goes on the inspector's Google Calendar */
const isOff=j=>j&&j.kind==='off';
/* Who is off: an inspector or office staff (Jacob 2026-12-22), both kept in j.insp. Office staff have their own purples, no Google Calendar, and never block a booking. */
const offStaff=j=>(OFF.staff||[]).find(x=>x.id===j.insp);
const STAFF_COL=['#7b3fa0','#a23b72','#5a4fcf'];
const offName=j=>{const x=inspById(j.insp)||offStaff(j);return x?x.name||(offStaff(j)?'Office staff':'Inspector'):'Someone'};
const offColor=j=>{const i=inspById(j.insp)?-1:(OFF.staff||[]).findIndex(x=>x.id===j.insp);return i<0?inspColor(j.insp):STAFF_COL[i%STAFF_COL.length]};
/* Radon pickup: its own calendar visit (kind 'pickup') tied to the inspection job, with its own inspector and access.
   A service makes one when its pickup hours are set in Office settings (radon tests: 48 hours unless changed). */
const isPick=j=>!!j&&j.kind==='pickup';
/* Work appointment (Jacob 2026-12-21): a drive that is not an inspection, like the supply store or an agent meeting (kind 'work').
   what = business purpose, place = where, address, rtMiles = ROUND TRIP miles (a job's miles are one way; 0 = no driving). expRows puts it in the mileage log.
   Repeats are separate records that share j.series, so each date keeps its own miles and can be moved or removed by itself (see workDialog). */
const isWork=j=>!!j&&j.kind==='work';
const workName=j=>[j.what||'Work appointment',j.place].filter(Boolean).join(' · ');
const workNoMi=j=>isWork(j)&&j.status!=='cancelled'&&!has(j.rtMiles);
const isJob=j=>!!j&&!isOff(j)&&!isPick(j)&&!isWork(j);
const svcPick=s=>!s?0:(s.pickup!==undefined&&s.pickup!=='')?(+s.pickup||0):(/radon/i.test(s.name||'')?48:0);
const pkHours=j=>Math.max(0,...(j.services||[]).map(x=>svcPick(OFF.services.find(y=>y.id===x.id)||{name:x.name})));const offSpan=j=>{const out=[],e=parseYmd(j.endDate&&j.endDate>=j.date?j.endDate:j.date);for(let x=parseYmd(j.date);x<=e&&out.length<62;x.setDate(x.getDate()+1))out.push(ymd(x));return out};
/* Repeating time off: j.rep is '' (once), 'weekly', 'biweekly' (work appointments only), 'monthly' (same date each month) or 'monthlyNth' (e.g. 2nd Tuesday; 5th means last).
   Repeats until j.repUntil, or for 2 years if no end is set. Months without that date are skipped, like Google Calendar. */
const WDN=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],ORD=['','1st','2nd','3rd','4th','last'];
const nthOf=d=>{const n=Math.ceil(d.getDate()/7),ml=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();return d.getDate()+7>ml?5:n};
const offStarts=j=>{if(!j.rep)return [j.date];const s=parseYmd(j.date),lim=parseYmd(j.repUntil&&j.repUntil>=j.date?j.repUntil:ymd(new Date(s.getFullYear()+2,s.getMonth(),s.getDate()))),out=[];
  if(j.rep==='weekly'||j.rep==='biweekly'){for(let x=new Date(s);x<=lim&&out.length<120;x.setDate(x.getDate()+(j.rep==='weekly'?7:14)))out.push(ymd(x));return out}
  for(let k=0;k<30;k++){let d;if(j.rep==='monthly'){d=new Date(s.getFullYear(),s.getMonth()+k,s.getDate());if(d.getDate()!==s.getDate())continue}
    else{const n=nthOf(s),wd=s.getDay(),f=new Date(s.getFullYear(),s.getMonth()+k,1);d=new Date(f);d.setDate(1+((wd-f.getDay()+7)%7));if(n===5){while(new Date(d.getFullYear(),d.getMonth(),d.getDate()+7).getMonth()===d.getMonth())d.setDate(d.getDate()+7)}else d.setDate(d.getDate()+7*(n-1));if(d.getMonth()!==f.getMonth())continue}
    if(d>lim)break;out.push(ymd(d))}return out};
const OFFC=new Map();const offDays=j=>{const key=[j.date,j.endDate,j.rep,j.repUntil].join('|');let h=OFFC.get(j.id);if(h&&h.key===key)return h.days;
  const len=offSpan(j).length,days=[];for(const st of offStarts(j)){const x=parseYmd(st);for(let i=0;i<len;i++){days.push(ymd(x));x.setDate(x.getDate()+1)}}OFFC.set(j.id,{key,days});return days};
const repText=j=>{if(!j.rep)return '';const d=parseYmd(j.date),u=j.repUntil?` until ${shortDay(j.repUntil)}`:'';
  return (j.rep==='weekly'?`Every ${WDN[d.getDay()]}`:j.rep==='biweekly'?`Every other ${WDN[d.getDay()]}`:j.rep==='monthly'?`Monthly on day ${d.getDate()}`:`Monthly on the ${ORD[nthOf(d)]} ${WDN[d.getDay()]}`)+u};
const repShort=j=>j.rep==='weekly'?'every week':j.rep==='biweekly'?'every 2 weeks':'monthly';
const offWhen=j=>(j.rep?repText(j)+' · ':'')+(j.allDay?'All day':`${t12(j.start)}–${endT(j)}`)+(j.endDate&&j.endDate>j.date?(j.rep?` · ${offSpan(j).length} days each time`:` · ${shortDay(j.date)} to ${shortDay(j.endDate)}`):'');
/* Tech fix 7: the office time zone. Calendar events are sent and read in it, so a device set to another zone can't shift job times. */
const devTZ=()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch(e){return ''}};
const offTZ=()=>(typeof OFF!=='undefined'&&OFF.tz)||devTZ()||'America/Indiana/Indianapolis';
const TZS=[['America/Indiana/Indianapolis','Eastern, Indiana (Indianapolis)'],['America/New_York','Eastern (New York)'],['America/Chicago','Central (Chicago)'],['America/Indiana/Knox','Central, Indiana (Knox)'],['America/Denver','Mountain (Denver)'],['America/Phoenix','Arizona (no daylight time)'],['America/Los_Angeles','Pacific (Los Angeles)'],['America/Anchorage','Alaska'],['Pacific/Honolulu','Hawaii']];
/* Wall-clock date and time of an instant in the office time zone */
function tzWall(d,tz){try{const p={};for(const x of new Intl.DateTimeFormat('en-US',{timeZone:tz||offTZ(),year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(d))p[x.type]=x.value;
  return {date:`${p.year}-${p.month}-${p.day}`,time:`${p.hour==='24'?'00':p.hour}:${p.minute}`}}catch(e){return {date:ymd(d),time:`${pad2(d.getHours())}:${pad2(d.getMinutes())}`}}}
const tzOff=()=>{const d=devTZ(),o=offTZ();if(!d||d===o)return false;const n=new Date();return tzWall(n,d).time!==tzWall(n,o).time||tzWall(n,d).date!==tzWall(n,o).date};
const localISO=d=>`${ymd(d)}T${pad2(d.getHours())}:${pad2(d.getMinutes())}:00`;
const longDay=s=>parseYmd(s).toLocaleDateString([],{weekday:'long',month:'long',day:'numeric'});
const shortDay=s=>parseYmd(s).toLocaleDateString([],{weekday:'short',month:'short',day:'numeric'});
const money=n=>{n=Math.round((+n||0)*100)/100;return (n<0?'-$':'$')+Math.abs(n).toLocaleString('en-US',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2})};
const durText=m=>{m=+m||0;const h=Math.floor(m/60),r=m%60;return (h?h+' hr':'')+(h&&r?' ':'')+(r?r+' min':'')||'0 min'};
const inspById=id=>OFF.inspectors.find(x=>x.id===id);
const inspColor=id=>(inspById(id)||{}).color||'#5f6b77';
const inkOn=hex=>isLight(String(hex||'#5f6b77').replace('#',''))?'#111111':'#ffffff';
/* Google Calendar only takes full #RRGGBB colors */
const hex6=c=>{let h=String(c||'').trim().replace('#','');if(/^[0-9a-f]{3}$/i.test(h))h=h.replace(/./g,x=>x+x);return /^[0-9a-f]{6}$/i.test(h)?'#'+h.toLowerCase():'#5f6b77'};
const devId=()=>{let d=localGet('dev');if(!d){d=uid();localSet('dev',d)}return d};

/* Travel fee: "up to N miles costs $X" bands, then optionally $Y for every Z miles (or part of) past the last band */
/* "Up to N: $fee" bands, then $stepFee for every stepSize past the last band */
function bandFee(tiers,k,v,stepSize,stepFee){if(v===''||v==null||isNaN(+v))return 0;v=+v;const t=[...tiers].filter(x=>x[k]!==''&&x[k]!=null&&!isNaN(+x[k])).sort((a,b)=>a[k]-b[k]);
  for(const x of t)if(v<=+x[k])return +x.fee||0;
  const last=t[t.length-1];if(!last)return 0;if(!(+stepSize>0)||!(+stepFee))return +last.fee||0;
  return (+last.fee||0)+Math.ceil((v-last[k])/stepSize-1e-9)*(+stepFee)}
function travelFee(mi){return bandFee(OFF.tiers,'miles',mi,OFF.stepMiles,OFF.stepFee)}
/* Travel fee by distance On/Off in Pricing (OFF.travelOff, Jacob 2026-12-30). Off never changes the price of something already booked or quoted:
   bookings and quotes started while it is off carry j.noTravel, and so does an older one whose miles are first filled in while it is off.
   A travel fee typed by hand always counts. */
const noTrav=j=>!!j.noTravel||!!OFF.travelOff&&!travelFee(j.miles);
const setMiles=(j,mi)=>{if(OFF.travelOff&&noTrav(j))j.noTravel=true;j.miles=mi};
/* Home age: the band with the highest "N or more years old" that the house reaches */
/* j = the booking. Once OFF.ageBy is 'insp' (06f-old-prices.js) the age is counted up to the inspection's year; before that, up to today's year. */
const ageAt=j=>OFF.ageBy==='insp'&&j&&/^\d{4}-/.test(j.date||'')?+j.date.slice(0,4):new Date().getFullYear();
const ageOf=(yr,j)=>{yr=String(yr||'').trim();if(!/^\d{4}$/.test(yr))return null;const a=ageAt(j)-(+yr);return a>=0?a:null};
function ageFee(yr,j){const a=ageOf(yr,j);if(a==null)return 0;let f=0,best=-1;for(const x of OFF.ageTiers||[])if(has(x.age)&&a>=+x.age&&+x.age>best){best=+x.age;f=+x.fee||0}return f}
function sqftFee(sq){return bandFee(OFF.sqftTiers||[],'sqft',sq,OFF.sqftStepSize,OFF.sqftStepFee)}
/* Add-ons count when the job has at least one service that uses them (set per service in Office settings) */
/* Service lines (Jacob 2026-12-15): each line has a base price (x.price, copied from Pricing when tapped). The home age and size
   add-ons ride on one line: the first inspection service that uses add-ons (else the first service that does). A price typed by hand
   on a line (x.manual) replaces that line's base plus add-ons; clearing it or "Use calculated" goes back. */
const svcOf=x=>OFF.services.find(y=>y.id===x.id);
const modOnSvc=x=>{const o=svcOf(x);return !!o&&o.mods!==false};
const modIx=j=>{const lk=LK.px(j,'m');if(lk!==undefined)return lk;const sv=j.services||[];const m=sv.findIndex(x=>modOnSvc(x)&&/inspection/i.test(x.name||''));return m<0?sv.findIndex(modOnSvc):m};
const lnManual=x=>!!x&&has(x.manual);
/* Home age add-on On/Off in Pricing (OFF.ageOff, Jacob 2026-12-31), the same idea as the travel fee: off never changes the price of something already booked or quoted.
   Bookings and quotes started while it is off carry j.noAge, and so does an older one without an age fee whose year comes in while it is off. A year being corrected is
   cleared and retyped, so whether it had the fee is remembered from before the first keystroke (AGEHAD). Set the year on an open booking or quote through setYear(). */
/* LK.px: in a locked month these fees stay as they were when it was locked */
const ageAdd=j=>j.noAge?0:LK.px(j,'a')??ageFee(j.yearBuilt,j),sizeAdd=j=>LK.px(j,'z')??sqftFee(j.sqft),AGEHAD=new WeakMap();
const setYear=(j,y)=>{if(OFF.ageOff){if(!AGEHAD.has(j))AGEHAD.set(j,!!ageAdd(j));if(!AGEHAD.get(j))j.noAge=true}j.yearBuilt=y};
const modsApply=j=>{const m=modIx(j);return m>=0&&!lnManual(j.services[m])};
const lnMods=(j,i)=>i!==modIx(j)?[]:[{n:ageLbl(j),v:ageAdd(j)},{n:sizeLbl(j),v:sizeAdd(j)}].filter(x=>x.v);
const lnCalc=(j,i)=>Math.round(((+j.services[i].price||0)+lnMods(j,i).reduce((s,x)=>s+x.v,0))*100)/100;
const lnTot=(j,i)=>lnManual(j.services[i])?+j.services[i].manual:lnCalc(j,i);
const lnSub=x=>lnManual(x)?+x.manual:(+x.price||0);
const jobAgeFee=j=>modsApply(j)?ageAdd(j):0;
const jobSizeFee=j=>modsApply(j)?sizeAdd(j):0;
const ageLbl=j=>`Home age${ageOf(j.yearBuilt,j)!=null?` (built ${j.yearBuilt}, ${ageOf(j.yearBuilt,j)} yrs)`:''}`;
const sizeLbl=j=>`Home size${has(j.sqft)&&String(j.sqft).trim()?` (${Number(j.sqft).toLocaleString()} sq ft)`:''}`;
const has=v=>v!==''&&v!=null&&!isNaN(+v);
function modEx(){const y=new Date().getFullYear();
  return {age:(OFF.ageTiers||[]).length?'Examples: '+[10,30,50,80].map(a=>`${a} yrs (built ${y-a}): ${money(ageFee(y-a))}`).join(' · '):'',
    sqft:(OFF.sqftTiers||[]).length?'Examples: '+[1200,2000,3000,4500].map(q=>`${q.toLocaleString()} sq ft: ${money(sqftFee(q))}`).join(' · '):''}}
const jobSub=j=>(j.services||[]).reduce((s,x)=>s+lnSub(x),0);
const jobTravel=j=>has(j.travelManual)?+j.travelManual:j.noTravel?0:LK.px(j,'t')??travelFee(j.miles);
const jobGross=j=>jobSub(j)+jobTravel(j)+jobAgeFee(j)+jobSizeFee(j);
/* Discounts: presets in Office settings (OFF.discounts), copied onto the job when tapped (j.discounts) so later changes to a preset
   don't change old jobs. kind 'amt' ($) or 'pct' (%). on: 'job' (whole price), a service id, or 'termite' (any termite / WDI service). */
const DSC_TERM=/termite|wdi|wdo|wood.?destroy/i;
const dscSvcs=(j,d)=>(j.services||[]).filter(x=>d.on==='termite'?DSC_TERM.test(x.name||''):x.id===d.on);
const dscBase=(j,d)=>d.on==='job'||!d.on?jobGross(j):dscSvcs(j,d).reduce((t,x)=>t+lnTot(j,j.services.indexOf(x)),0);
/* Discounts together never take off more than there is: each one only gets what the ones before it left, on its service and on the job (Jacob 2026-12-21) */
function dscAmts(j){let left=Math.max(0,r2(jobGross(j)));const by=new Map();return (j.discounts||[]).map(d=>{const b=dscBase(j,d),v=+d.value||0,k=d.on||'job',l=by.has(k)?by.get(k):b;
  const a=r2(Math.max(0,Math.min(l,left,d.kind==='pct'?b*v/100:v)));by.set(k,l-a);left=r2(left-a);return a})}
const dscAmt=(j,d)=>{const i=(j.discounts||[]).indexOf(d);return i<0?0:dscAmts(j)[i]};
const jobDisc=j=>r2(dscAmts(j).reduce((t,a)=>t+a,0));
const dscOnLbl=on=>on==='job'||!on?'whole job':on==='termite'?'termite inspection':((OFF.services.find(x=>x.id===on)||{}).name||'a removed service');
const dscVal=d=>d.kind==='pct'?(+d.value||0)+'%':money(d.value);
const dscName=d=>(d.name||'Discount');
const isReturnClient=async j=>!!j.clientId&&(await DB.view('jobs')).some(x=>x.id!==j.id&&x.clientId===j.clientId&&!isOff(x)&&x.status!=='cancelled');
const jobCalc=j=>jobGross(j)-jobDisc(j);
const jobTotal=j=>has(j.priceManual)?+j.priceManual:jobCalc(j);
/* Paid so far: the client's invoice plus any separate invoices (a termite inspection billed to the seller) */
const jobPaid=j=>['main',...billsOf(j).map(b=>b.id)].reduce((s,id)=>s+billPaid(j,id),0);
const jobDue=j=>BILLM.get(j,'owed',()=>r2(['main',...billsOf(j).map(b=>b.id)].reduce((s,id)=>s+billDue(j,id),0)));
/* Paid more than an invoice's total (Jacob 2026-12-20): shown as overpaid so it can be refunded or moved */
const billOver=(j,bid)=>Math.max(0,r2(billPaid(j,bid)-billRefund(j,bid)-billTotal(j,bid)));
const jobOver=j=>r2(['main',...billsOf(j).map(b=>b.id)].reduce((s,id)=>s+billOver(j,id),0));
const payPill=j=>{const p=jobTotal(j)+jobTax(j)>0?jPayState(j):(j.pay||{}).status;if(pastDue(j))return '<span class="pill bad">Past due</span>';return p==='paid'?'<span class="pill ok">Paid</span>':p==='partial'?'<span class="pill warn">Part paid</span>':'<span class="pill bad">Unpaid</span>'};
const addrOf=j=>[j.address,j.city].filter(Boolean).join(', ');
const rcptNo=j=>j.invNo||'R-'+String(j.date||'').replace(/-/g,'').slice(2)+'-'+String(j.id).slice(-4).toUpperCase();

/* ---------- Roles and access (Jacob 2026-12-11) ----------
   Each person (inspector or office staff) has a role. A device acts as the person picked with "This is me". With roles on,
   each screen and button checks can(perm). Manager always has everything. Roles live in office settings (synced).
   A person can have a PIN, needed to switch a device to them, so Mary's phone can't just pick "Jacob".
   This is local access control on a shared app, not a login system. */
const PERMS=[['inspect','Do inspections (start, edit, reports)'],['templates','Edit templates, comments and report design'],['schedule','Book and change jobs'],['clients','Clients and agents'],
  ['quotes','Quotes and website requests'],['pay','Record payments, invoices and receipts'],['analytics','Analytics and quote tracking'],['expenses','Expenses and mileage'],['office','Office settings, pricing, automations, backups'],['roles','Change roles and access']];
const ROLES=[['manager','Manager'],['owner','Owner'],['inspector','Inspector'],['receptionist','Receptionist']];
const ALLP=Object.fromEntries(PERMS.map(p=>[p[0],true]));
const ROLE0={manager:ALLP,owner:ALLP,inspector:{inspect:true,templates:true,schedule:true,clients:true,quotes:true,pay:true,expenses:true},receptionist:{schedule:true,clients:true,quotes:true}};
function people2(){return [...OFF.inspectors.map(x=>({...x,kind:'insp'})),...(OFF.staff||[]).map(x=>({...x,kind:'staff'}))]}
function personRole(x){return x?(x.access||(x.kind==='insp'||OFF.inspectors.some(i=>i.id===x.id)?'inspector':'receptionist')):''}
function mePerson(){const id=localGet('mestaff')||localGet('myinsp');return people2().find(x=>x.id===id)||null}
function rolePerms(r){if(r==='manager')return ALLP;return {...(ROLE0[r]||{}),...((OFF.roles||{})[r]||{})}}
function can(p){if(!OFF.rolesOn)return true;const me=mePerson();if(!me)return false;return !!rolePerms(personRole(me))[p]}
const roleLbl=r=>(ROLES.find(x=>x[0]===r)||['',r||''])[1];
const VIEW_PERM={books:'analytics',bmatch:'analytics',stmt:'analytics',mlock:'analytics',bsheet:'analytics',bsopen:'analytics',bsrec:'analytics',admin:'analytics',qtrack:'analytics',expenses:'expenses',offset:'office',pricing:'office',rcptset:'office',agrset:'office',aulog:'office',chlog:'office',sync:'office',
  templates:'templates',tpl:'templates',design:'templates',cmtlib:'templates',new:'inspect',insp:'inspect',sec:'inspect',info:'inspect',report:'inspect',agree:'inspect',docs:'inspect',reports:'inspect',
  sched:'schedule',job:'schedule',route:'schedule',crm:'clients',contact:'clients',cimp:'clients',quote:'quotes',quotes:'quotes',wreq:'quotes',receipt:'pay',rel:'pay'};
const ACT_PERM={'o-books':'analytics','o-bkpkg':'analytics','o-bkcont':'office','o-pmore':'pay','o-pmdel':'pay','o-admin':'analytics','q-track':'analytics','o-exp':'expenses','o-expadd':'expenses','o-expsnap':'expenses','o-expoop':'expenses','o-reimb':'expenses','o-stimp':'expenses','o-stundo':'expenses','o-incadd':'expenses','o-ince':'expenses','o-expmi':'expenses','o-offset':'office','o-pricing':'office','o-rcset':'office','repset':'office','tplset':'templates','agrset':'office',
  'sync':'office','resettings':'office','backup':'office','backupfile':'office','bkpwset':'office','bkpwoff':'office','freshstart':'office','o-chlog':'office','templates':'templates','cmtlib':'templates','new':'inspect','open':'inspect','create':'inspect','unarch':'inspect',
  'o-openinsp':'inspect','o-signnow':'inspect','o-startinsp':'inspect','o-receipt':'pay','o-billadd':'pay','o-csv':'analytics','o-sched':'schedule','o-newjob':'schedule','o-work':'schedule','o-crm':'clients','q-new':'quotes','q-list':'quotes','o-wreq':'quotes','o-wrbook':'schedule','o-wrquote':'quotes'};
const viewOK=v=>!VIEW_PERM[v]||can(VIEW_PERM[v]);
/* Hide what this device's role can't use (after each render) */
function roleHide(root){if(!OFF.rolesOn)return;for(const el of (root||$app).querySelectorAll('[data-a]')){const p=ACT_PERM[el.dataset.a];if(p&&!can(p))el.style.display='none'}}
document.addEventListener('click',e=>{if(!OFF.rolesOn)return;const b=e.target.closest('[data-a]');if(!b)return;const p=ACT_PERM[b.dataset.a];
  if(p&&!can(p)){e.stopPropagation();e.preventDefault();toast(`Your role (${roleLbl(personRole(mePerson()))||'none'}) can't do that. Ask a manager.`)}},true);
function blockedHTML(){const me=mePerson();return topbar('Not available')+`<main><div class="card"><b>${me?`${esc(me.name||'This person')} (${esc(roleLbl(personRole(me)))}) can't open this screen.`:'Pick who you are first.'}</b>
  <div class="muted">${me?'Ask a manager to change your role in Office settings > Roles and access.':'Each phone or computer acts as one person. Pick your name on the home screen.'}</div><button class="btn" data-a="back">Back</button></div></main>`}
const canSetPins=()=>{if(!pinMode())return true;const me=mePerson();return !!me&&['owner','manager'].includes(personRole(me))};
const personPinHash=async(id,p)=>{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('fi-person:'+id+':'+p));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')};
/* Switch this device to a person; their PIN is needed when they have one and roles are on */
async function becomePerson(id){const x=people2().find(p=>p.id===id);if(!x)return false;const cur=mePerson();
  if((OFF.rolesOn||pinMode())&&x.pinH&&(!cur||cur.id!==id)){let ok=false;for(let n=0;n<3&&!ok;n++){const v=await pinAsk(`${x.name||'This person'}'s PIN`,n?'Wrong PIN. Try again.':'Needed to use this device as them.','OK');if(v===null)return false;ok=await personPinHash(id,v)===x.pinH}if(!ok){toast('Wrong PIN');return false}}
  if(pinMode()&&x.pinH){pinLoginAs(x);return true}
  if(x.kind==='insp'){localSet('myinsp',id);localSet('mestaff','')}else{localSet('mestaff',id)}return true}
/* The ON/OFF button for office staff on the Schedule. Turning it off goes back to the inspector this device had before.
   It never gets around PINs or roles: with either one on, the person being switched to needs their own PIN
   (with roles but no PIN login, an owner or manager can still hand the device to someone who has no PIN). */
async function officeSwitch(id){const off=localGet('mestaff')===id,to=off?localGet('myinsp'):id,x=people2().find(p=>p.id===to),me=mePerson(),
    locked=OFF.rolesOn||pinMode(),boss=!!me&&['owner','manager'].includes(personRole(me));
  if(!x){if(!off)return false;if(locked){toast('To change who uses this device, log out in More > This device.');return false}localSet('mestaff','');return true}
  if(!x.pinH&&(pinMode()||(locked&&!boss))){toast(`${x.name||'This person'} has no PIN yet. The owner or a manager can set one in More > Company and people > PIN login.`);return false}
  return becomePerson(to)}
/* Office settings card: each person's PIN (owner and managers change them) */
/* PIN vault (Jacob 2026-12-17: the owner and managers can see PINs).
   Each PIN is also kept encrypted (AES-GCM) with an office key (x.pinE). The office key is stored once per owner/manager,
   locked with a key made from that person's own PIN (OFF.pinVault.wraps[id]). So only an owner or manager who types their own PIN can see PINs.
   The unlocked key lives only in memory until the app is closed or "Hide PINs". */
const VAULT={key:null,plain:{},
  te:new TextEncoder(),td:new TextDecoder(),
  b64:u=>btoa(String.fromCharCode(...new Uint8Array(u))),ub64:t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0)),
  async kek(id,pin){const base=await crypto.subtle.importKey('raw',this.te.encode(String(pin)),'PBKDF2',false,['deriveKey']);
    return crypto.subtle.deriveKey({name:'PBKDF2',salt:this.te.encode('fi-vault:'+id),iterations:150000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])},
  async seal(key,bytes){const iv=crypto.getRandomValues(new Uint8Array(12));return {iv:this.b64(iv),ct:this.b64(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,bytes))}},
  async open(key,o){return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:this.ub64(o.iv)},key,this.ub64(o.ct)))},
  boss:x=>['owner','manager'].includes(personRole(x)),
  wraps(){OFF.pinVault=OFF.pinVault||{wraps:{}};return OFF.pinVault.wraps},
  rec(id){return OFF.inspectors.find(i=>i.id===id)||(OFF.staff||[]).find(i=>i.id===id)},
  /* Unlock with my own PIN. Returns '' or a reason. */
  async unlock(me,pin){if(!me)return 'Log in first.';if(await personPinHash(me.id,pin)!==me.pinH)return 'Wrong PIN.';
    const W=this.wraps(),w=W[me.id],a=(OFF.pinVault.ask||{})[me.id];let raw;
    if(w){try{raw=await this.open(await this.kek(me.id,pin),w)}catch(e){return 'Your PIN could not open the PIN list. Ask the other owner or manager to open Show PINs once, so your access is updated.'}}
    else if(a&&a.k&&a.h===me.pinH){try{const pk=await crypto.subtle.importKey('pkcs8',await this.open(await this.kek(me.id,pin),a.prv),this.RSA,false,['decrypt']);raw=new Uint8Array(await crypto.subtle.decrypt(this.RSA,pk,this.ub64(a.k)))}catch(e){return 'Your PIN could not open the PIN list. Ask the other owner or manager to change your PIN once.'}}
    else if(!this.holders().length)raw=crypto.getRandomValues(new Uint8Array(32));
    else return 'Your access to the PIN list is not set up yet. Ask the other owner or manager to open Show PINs once.';
    this.key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);this.raw=raw;
    if(!w){W[me.id]=await this.seal(await this.kek(me.id,pin),raw);const r=this.rec(me.id);if(r)r.pinE=await this.seal(this.key,this.te.encode(pin))}
    await this.readAll();await this.refresh();return ''},
  async readAll(){this.plain={};for(const x of people2())if(x.pinE&&x.pinH)try{this.plain[x.id]=this.td.decode(await this.open(this.key,x.pinE))}catch(e){}},
  /* Give every owner/manager with a known PIN their own lock; take it away from anyone else */
  async refresh(){if(!this.key)return;const W=this.wraps();
    for(const x of people2()){const pin=this.plain[x.id];
      if(this.boss(x)&&pin&&x.pinH&&await personPinHash(x.id,pin)===x.pinH)W[x.id]=await this.seal(await this.kek(x.id,pin),this.raw);else delete W[x.id]}
    const A=OFF.pinVault.ask||{};for(const id of Object.keys(A)){const x=people2().find(p=>p.id===id);
      if(!x||!this.boss(x)||x.pinH!==A[id].h||W[id])delete A[id];
      else A[id].k=this.b64(await crypto.subtle.encrypt(this.RSA,await crypto.subtle.importKey('spki',this.ub64(A[id].pub),this.RSA,false,['encrypt']),this.raw))}
    await saveOff()},
  async setPin(x,pin){const r=this.rec(x.id);if(!r)return;if(this.key){r.pinE=await this.seal(this.key,this.te.encode(pin));this.plain[x.id]=pin}else delete r.pinE},
  /* A new PIN for someone while the PIN list is locked (Forgot PIN?, 06c). Their old way in is gone with the old PIN, so an owner or manager leaves
     a request: OFF.pinVault.ask[id] = {h: which PIN it goes with, pub, prv: private key locked with the new PIN, k}. The next time another owner or
     manager opens Show PINs, refresh() puts the office key in k, locked with pub, and from then on the new PIN opens the list too.
     If nobody else can open the list, the next Show PINs starts a new one (older PINs then show as hidden). */
  RSA:{name:'RSA-OAEP',hash:'SHA-256'},
  holders(not){const W=this.wraps(),A=OFF.pinVault.ask||{};return people2().filter(x=>x.id!==not&&x.pinH&&this.boss(x)&&(W[x.id]||(A[x.id]&&A[x.id].k&&A[x.id].h===x.pinH)))},
  waiting(me){const a=((OFF.pinVault||{}).ask||{})[me.id];return !!a&&!a.k&&a.h===me.pinH},
  async lost(x,pin){const r=this.rec(x.id),W=this.wraps(),A=OFF.pinVault.ask=OFF.pinVault.ask||{};delete W[x.id];delete A[x.id];delete r.pinE;delete this.plain[x.id];
    if(!this.boss(r)||!this.holders(x.id).length)return;
    const kp=await crypto.subtle.generateKey({...this.RSA,modulusLength:2048,publicExponent:new Uint8Array([1,0,1])},true,['encrypt','decrypt']);
    A[x.id]={h:r.pinH,pub:this.b64(await crypto.subtle.exportKey('spki',kp.publicKey)),prv:await this.seal(await this.kek(x.id,pin),new Uint8Array(await crypto.subtle.exportKey('pkcs8',kp.privateKey)))}},
  lock(){this.key=null;this.raw=null;this.plain={}}};
/* Force log out (Jacob 2026-12-23): an owner or manager sends a person back to the PIN screen on every device they are logged in on.
   The mark is '!out/<person id>' = when, kept in the office deleted list (o/deleted.json), not in office settings: there the newest time
   always wins, so an older copy of the settings on some other device can't undo it. A device remembers which mark was there when the person
   logged in (localStorage pinmk); a later mark ends that login. Nothing on the device is deleted. */
const FLOG={map:{},K:'!out/',locked:null,
  at(id){return +this.map[this.K+id]||0},
  async load(){const t=await DB.get('settings','_otomb');this.map=(t&&t.map)||{}},
  async send(id){const t=(await DB.get('settings','_otomb'))||{id:'_otomb',map:{}},k=this.K+id;t.map[k]=Math.max(Date.now(),(+t.map[k]||0)+1);await DB.put('settings',t,true);this.map=t.map;OS.soon(300)},
  /* Is the person on this device still logged in? Runs after each office sync and when the app comes back on screen. */
  async check(){if(this.locked||!localGet('pinwho')||document.querySelector('.pinlogin'))return;try{await this.load()}catch(e){return}
    if(this.locked||!pinMode()||pinSession())return;this.lock().catch(e=>console.warn('log out',e))},   // not awaited: sync goes on behind the PIN screen, so a new PIN still arrives
  why(){const id=localGet('pinwho');return id&&this.at(id)>(+localGet('pinmk')||0)?'The owner or a manager logged you out.':id?'Your PIN was changed or removed, so you were logged out.':''},
  /* The PIN screen goes on top of the app instead of restarting it, so nothing half typed is lost: the same person carries on where they were. */
  async lock(){this.locked=localGet('pinwho');VAULT.lock();const a=document.activeElement;if(a&&a.blur)a.blur();
    const own=people2().find(x=>x.id===this.locked),open=isDirty(),hid=[...document.body.children].filter(x=>!x.inert&&!/^(SCRIPT|STYLE)$/.test(x.tagName));for(const x of hid)x.inert=true;
    const p=pinForm(true,this.why()+(open&&own?` This screen has changes that are not saved. Log in again as ${own.name||'the same person'} to keep them.`:''));
    if(S.savePending)try{await saveInsp()}catch(e){}
    const who=await p;if(who.id===this.locked){for(const x of hid)x.inert=false;this.locked=null;rerenderIdle();return}
    this.leaving=true;location.reload()}};
/* redraw after logging back in, unless something on the screen is not saved yet */
const rerenderIdle=()=>{if(!isDirty()&&!document.querySelector('.overlay,.mk'))rerender()};
if(!EMBEDDED)document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')FLOG.check()});
/* while the PIN screen covers the app, its keyboard shortcuts are off */
window.addEventListener('keydown',e=>{if(FLOG.locked)e.stopPropagation()},true);
async function forceLogout(id){if(!canSetPins()){toast('Only the owner or a manager can log someone out.');return}
  const x=people2().find(p=>p.id===id);if(!x||!x.pinH)return;const n=x.name||'this person';
  let D=DEV.cache();if(DEV.ok())try{D=await Promise.race([DEV.list(),new Promise(r=>setTimeout(()=>r(D),2500))])}catch(e){}
  D=D.filter(d=>x.name&&d.w===x.name.slice(0,60)&&d.id!==devId());
  const c=await shAsk(`Log out ${n}?`,`${D.length?`Last used by ${n}:\n${D.slice(0,5).map(d=>`• ${d.n||'Device'}, synced ${agoText(+d.s||0)}`).join('\n')}\n\n`:''}Every phone and computer logged in as ${n} goes back to the PIN screen the next time it syncs, usually within 2 minutes if the app is open with signal. A device with no signal is logged out once it has signal.\n\nNothing on it is deleted. ${n} can log in again with the same PIN unless you change it too.${OG.on()?'':'\n\nThis device is not connected to Google, so other devices will not hear about it until it is.'}`,
    [['out','Log out','danger'],['pin','Log out and change PIN']]);if(!c)return;
  if(c==='pin'&&!(await pinChange(id))){toast(`${n} was not logged out`);return}
  await FLOG.send(id);toast(!OG.on()?`${n} will be logged out once this device is connected to Google`:navigator.onLine?`${n} is being logged out`:`${n} will be logged out when this device has signal`);await rerender()}
/* Set (or with rm, remove) a person's PIN. True when it was changed. */
async function pinChange(id,rm){let x=VAULT.rec(id);if(!x)return false;
  if(!canSetPins()){toast('Only the owner or a manager can change PINs.');return false}
  if(!VAULT.key&&pinMode()){const me=mePerson();if(me&&me.pinH){const v=await pinAsk('Your own PIN','Needed to change PINs.','OK',()=>PRST.app('login'));if(v===null)return false;const why=await VAULT.unlock(me,v);
    /* after Forgot PIN? the list stays locked until the other owner or manager opens it once; PINs can be changed meanwhile */
    if(why&&!(VAULT.waiting(me)&&await personPinHash(me.id,v)===me.pinH)){toast(why);return false}}}
  if(rm&&pinMode()&&pinPeople().length===1&&pinPeople()[0].id===x.id&&!(await ask('This is the last PIN. Without it, the app goes back to the shared office PIN. Remove it?','Remove')))return false;
  if(rm){if(await ask(`Remove ${x.name||'this person'}'s PIN?`,'Remove')){delete x.pinH;delete x.pinE;delete VAULT.plain[x.id];await VAULT.refresh();await saveOff();toast('PIN removed');await rerender();return true}return false}
  const a=await pinAsk(`PIN for ${x.name||'this person'}`,'4 to 12 digits. Needed to switch a phone or computer to them.','Next');if(a===null)return false;
  const b2=await pinAsk('Type it again','','Save');if(b2===null)return false;if(b2!==a){toast("PINs didn't match");return false}
  {let dup=false;for(const p of people2())if(p.id!==x.id&&p.pinH&&await personPinHash(p.id,a.trim())===p.pinH){dup=true;break}if(dup){toast('Someone else already has that PIN. Pick another.');return false}}
  const first=!pinMode(),me=mePerson(),h=await personPinHash(id,a.trim());
  /* a sync may have brought newer office settings while the PIN was typed: change the current record */
  x=VAULT.rec(id);if(!x)return false;x.pinH=h;
  /* The first PIN, or my own new PIN, keeps this device logged in as me */
  if(me&&me.id===x.id)pinLoginAs({...x,kind:OFF.inspectors.some(i=>i.id===x.id)?'insp':'staff'});
  if(first&&!VAULT.key){VAULT.raw=crypto.getRandomValues(new Uint8Array(32));VAULT.key=await crypto.subtle.importKey('raw',VAULT.raw,'AES-GCM',false,['encrypt','decrypt']);OFF.pinVault={wraps:{}}}
  if(VAULT.key){await VAULT.setPin(x,a.trim());await VAULT.refresh()}else await VAULT.lost(x,a.trim());
  await saveOff();toast(first?'PIN saved. From now on the app asks for a PIN on every device. Give yourself a PIN too.':'PIN saved');await rerender();return true}
function pinCard(){const L=people2(),ed=canSetPins(),me=mePerson(),on=pinMode();
  return `<div class="card" id="pincard"><b>PIN login</b>
   <div class="muted">${on?`Every phone and computer asks for a PIN when the app opens. The PIN decides who the device is, so "This is me" is set by itself. This device is logged in as <b>${esc(me?me.name||'(no name)':'nobody')}</b>.`:'Give each person a PIN. Once anyone has one, every phone and computer asks for a PIN when the app opens, and the PIN decides who the device is ("This is me" is set by itself).'}</div>
   ${L.length?`<div class="list" style="margin-top:6px">${L.map(x=>`<div class="li" style="cursor:default;flex-wrap:wrap"><span class="grow" style="flex:1 1 230px"><b>${esc(x.name||'(no name)')}</b><br><span class="muted">${esc(roleLbl(personRole(x)))} · ${x.pinH?(VAULT.key?(VAULT.plain[x.id]?`PIN <b class="pinshow" style="font-size:1.15em;letter-spacing:2px;color:var(--ink)">${esc(VAULT.plain[x.id])}</b>`:'&#128274; PIN hidden (set before PINs could be shown; change it to see it)'):'&#128274; has a PIN'):'no PIN yet'}</span></span>
     ${ed?`<button class="btn small" data-a="o-ppin" data-id="${esc(x.id)}">${x.pinH?'Change PIN':'Set PIN'}</button>${x.pinH?`<button class="btn small" data-a="o-ppin" data-id="${esc(x.id)}" data-rm>Remove</button>${me&&x.id!==me.id?`<button class="btn small" data-a="o-flog" data-id="${esc(x.id)}" aria-label="Log out ${esc(x.name||'this person')}">Log out</button>`:''}`:''}`:''}</div>`).join('')}</div>`:'<div class="empty">Add people under Inspectors and Office staff first.</div>'}
   <div class="muted">${ed?'Use 4 to 12 digits; 6 is safer. Each person needs a different PIN. Changing a person\'s PIN logs them out on every device. Log out sends a person back to the PIN screen everywhere, with the same PIN.':'Only the owner or a manager can set or change PINs.'}</div>
   ${on&&ed?`<button class="btn" data-a="${VAULT.key?'o-pinhide':'o-pinshow'}">${VAULT.key?'&#128065; Hide PINs':'&#128065; Show PINs'}</button>${VAULT.key?'<div class="muted">PINs show only on this device, until you tap Hide PINs or close the app.</div>':''}`:''}
   ${on&&ed?'<button class="btn" data-a="o-pinforgot">Forgot PIN?</button>':''}${ed?PRST.notes():''}
   ${on?'<button class="btn" data-a="o-pinout">Log out of this device</button>':''}</div>`}
function whoCard(){if(!OFF.rolesOn||mePerson())return '';
  return `<div class="card whocard"><b>Who is using this ${/Android|iPhone/i.test(navigator.userAgent)?'phone':'device'}?</b><div class="muted">Pick your name. What you can see and do depends on your role.</div>
   <div class="list">${people2().map(x=>`<button class="li" data-a="o-iam" data-id="${esc(x.id)}"><span class="grow"><b>${esc(x.name||'(no name)')}</b><br><span class="muted">${esc(roleLbl(personRole(x)))}</span></span>${x.pinH?'<span class="muted">&#128274; PIN</span>':''}</button>`).join('')}</div></div>`}
function rolesCard(){const on=!!OFF.rolesOn,me=mePerson(),edit=can('roles');
  const rs=x=>`<select data-prole="${esc(x.id)}" ${edit?'':'disabled'} style="width:auto;padding:6px 8px" aria-label="Role for ${esc(x.name||'')}">${ROLES.map(([k,l])=>`<option value="${k}" ${personRole(x)===k?'selected':''}>${l}</option>`).join('')}</select>`;
  return `<div class="card" id="rolecard"><b>Roles and access</b>
   <label style="display:flex;gap:10px;align-items:center;margin:6px 0;font-weight:600"><input type="checkbox" data-roleson ${on?'checked':''} ${edit?'':'disabled'} style="width:auto;flex:none"><span>Use roles (each person sees only what their role allows)</span></label>
   <div class="muted">${on?`This device is <b>${esc(me?me.name:'nobody yet')}</b>${me?` (${esc(roleLbl(personRole(me)))})`:''}.`:'Off: everyone can do everything. Set each person\'s role below, then turn it on from a manager\'s device.'}</div>
   <div class="list" style="margin-top:6px">${people2().map(x=>`<div class="li" style="cursor:default;flex-wrap:wrap"><span class="grow"><b>${esc(x.name||'(no name)')}</b><br><span class="muted">${x.kind==='insp'?'Inspector':'Office staff'}${x.pinH?' · &#128274; has a PIN':''}</span></span>${rs(x)}</div>`).join('')}</div>
   <div class="muted">Add people under Inspectors and Office staff below. PINs are set in PIN login above.</div>
   <details data-det="rolegrid" ${OPEN.has('rolegrid')?'open':''}><summary style="font-weight:600;cursor:pointer;margin-top:8px">What each role can do</summary>
    <div style="overflow-x:auto"><table class="pltab rolegrid"><thead><tr><th></th>${ROLES.map(([,l])=>`<th>${l}</th>`).join('')}</tr></thead><tbody>
    ${PERMS.map(([p,l])=>`<tr><td>${esc(l)}</td>${ROLES.map(([r])=>`<td><input type="checkbox" data-rperm="${r}.${p}" ${rolePerms(r)[p]?'checked':''} ${r==='manager'||!edit?'disabled':''} aria-label="${esc(roleLbl(r)+': '+l)}" style="width:auto"></td>`).join('')}</tr>`).join('')}
    </tbody></table></div><div class="muted">Manager always has everything, so nobody gets locked out.</div>${edit?'<button class="btn" data-a="o-roledef">Back to the suggested roles</button>':''}</details></div>`}
/* Saving office records stamps them and schedules a sync; deletes leave an office tombstone */
/* bg: the app saved this on its own, so it is not an undo step */
async function putO(s,r,bg,hold){if(s==='jobs')try{AUTO&&AUTO.touch(r.id)}catch(e){}if(OM.S.has(s))try{const o=await DB.get(s,r.id);if(o&&DB.db)OM.fresh(s,r,o);if(s==='jobs'){accStamp(o,r);jLog(o,r,WHO())}}catch(e){console.warn('combine',e)}await DB.put(s,r,false,bg,hold);OS.soon()}
async function delO(s,id){await LK.del(s,id);if(s==='jobs')try{AUTO&&AUTO.touch(id,true)}catch(e){}if(s==='jobs')try{const o=await DB.get('jobs',id);if(o){const L=Array.isArray(OFF.dellog)?OFF.dellog:(OFF.dellog=[]);L.push({t:Date.now(),by:WHO(),id,title:jTitle(o),log:(o.log||[]).slice(-20)});if(L.length>300)L.splice(0,L.length-300);await DB.put('settings',OFF)}}catch(e){}
  await OS.tomb(s,id);await DB.del(s,id,true,'me');OS.soon()}
/* Who is using this device: office staff ("This is me" under Office staff) or an inspector ("This is me" under Inspectors) */
const WHO=()=>{const s=(OFF.staff||[]).find(x=>x.id===localGet('mestaff'));if(s)return s.name||'Office staff';const i=localGet('myinsp')&&typeof inspById==='function'&&inspById(localGet('myinsp'));return i?(i.name||'Inspector'):'Unnamed device'};
/* Change log: each saved change to a job, time off or pickup is written into the record (j.log) as {t, by, w:[lines]}; deleted ones go to OFF.dellog */
/* More than one client or agent on a job or quote (Jacob 2026-12-17). j.client / j.realtor stay the first person (everything older keeps working);
   the extra people live in j.clients2 / j.realtors2 as {name,phone,email,(company),id}. */
const pOK=p=>!!p&&[p.name,p.phone,p.email].some(v=>String(v||'').trim());
const jClients=j=>[j.client||{},...(j.clients2||[])].filter(pOK),jAgents=j=>[j.realtor||{},...(j.realtors2||[])].filter(pOK);
const andList=a=>a.length<2?(a[0]||''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
const cNames=j=>andList(jClients(j).map(c=>String(c.name||'').trim()).filter(Boolean));
const cFirsts=j=>andList(jClients(j).map(c=>String(c.name||'').trim().split(/\s+/)[0]).filter(Boolean));
const pEmails=l=>[...new Set(l.map(p=>String(p.email||'').trim()).filter(Boolean))].join(',');
const pPhones=l=>[...new Set(l.map(p=>String(p.phone||'').trim()).filter(Boolean))].join(', ');
function xPeopleHTML(j,f,k,agent){const L=j[k]||[],w=agent?'agent':'client';
  return L.map((c,i)=>`<div class="xperson"><div class="row" style="gap:8px;align-items:center"><b class="grow">${agent?'Agent':'Client'} ${i+2}</b>${c.id?'<span class="pill ok">Saved</span>':''}<button type="button" class="btn" data-a="o-xdel" data-k="${k}" data-i="${i}" aria-label="Remove ${w} ${i+2}">&times; Remove</button></div>
    ${FLN.html(c.name,`data-j="${k}.${i}.name"`,{ag:agent})}<div class="grid2">${agent?f(`${k}.${i}.email`,'Email','email')+f(`${k}.${i}.phone`,'Phone','tel'):f(`${k}.${i}.phone`,'Phone','tel')+f(`${k}.${i}.email`,'Email','email')}</div>${agent&&j.kind!=='quote'?f(`${k}.${i}.company`,'Brokerage','text','optional'):''}</div>`).join('')+
   `<button type="button" class="btn xadd" data-a="o-xadd" data-k="${k}">+ Add another ${w}</button>`}
const jTitle=j=>{if(isOff(j))return 'Time off, '+offName(j)+(j.note?' ('+j.note+')':'');if(isWork(j))return 'Work: '+workName(j);const c=cNames(j);return [(isPick(j)?'Radon pickup':j.visit?'Property visit':j.hold?'Hold':'')+'',c,[j.address,j.city].filter(Boolean).join(', ')].filter(Boolean).join(' · ')||'Job'};
const durTxt=m=>{m=+m||0;const h=Math.floor(m/60),r=m%60;return (h?h+' h':'')+(h&&r?' ':'')+(r?r+' min':'')||'0 min'};
function jDiff(o,n){const c=[],t=x=>String(x==null?'':x).trim(),q=x=>t(x)?'"'+t(x)+'"':'(blank)';
  if(!o)return [isOff(n)?'Time off added':isPick(n)?'Radon pickup added':isWork(n)?'Work appointment added'+(n.rep?', repeats: '+repText(n):''):n.hold?'Saved as a hold':n.visit?'Property visit booked':'Job booked'];
  const when=j=>(isOff(j)&&j.allDay?shortDay(j.date)+(j.endDate&&j.endDate!==j.date?' to '+shortDay(j.endDate):''):shortDay(j.date)+' at '+t12(j.start));
  if(o.date!==n.date||(o.start!==n.start&&!(isOff(n)&&n.allDay))||(o.endDate||'')!==(n.endDate||'')||!!o.allDay!==!!n.allDay)c.push(`Moved from ${when(o)} to ${when(n)}`);
  if(+o.dur!==+n.dur&&!(isOff(n)&&n.allDay))c.push(`Length ${durTxt(o.dur)} to ${durTxt(n.dur)}`);
  const ins=j=>isOff(j)?offName(j):jIns(j).filter(Boolean).map(x=>(inspById(x)||{}).name||'?').join(' & ')||'none';
  if(ins(o)!==ins(n))c.push(`Inspector ${ins(o)} to ${ins(n)}`);
  {const rd=j=>jIns(j).length>1?jIns(j).filter(x=>!jDrivers(j).includes(x)).map(x=>(inspById(x)||{}).name||'?').join(' & ')||'nobody':'nobody';if(rd(o)!==rd(n))c.push(`Riding along: ${rd(n)}`)}
  if(o.status!==n.status)c.push(n.status==='cancelled'?'Cancelled':'Restored (was cancelled)');
  if(!!o.hold!==!!n.hold)c.push(n.hold?'Changed to a hold':'Booking confirmed (was a hold)');
  if(!!o.visit!==!!n.visit)c.push(n.visit?'Marked as a property visit':'No longer a property visit');
  const ad=j=>[j.address,j.city].filter(x=>t(x)).join(', ');if(ad(o)!==ad(n))c.push(`Address ${q(ad(o))} to ${q(ad(n))}`);
  for(const [k,l] of [['client','Client'],['realtor','Agent']])for(const f of ['name','phone','email','company'])if(t((o[k]||{})[f])!==t((n[k]||{})[f]))c.push(`${l} ${f} ${q((o[k]||{})[f])} to ${q((n[k]||{})[f])}`);
  const sv=j=>(j.services||[]).map(x=>(x.name||'Service')+(lnManual(x)?' $'+x.manual+' by hand':t(x.price)?' $'+x.price:'')).join(', ')||'none';if(sv(o)!==sv(n))c.push(`Services ${sv(o)} to ${sv(n)}`);
  for(const [k,l] of [['yearBuilt','Year built'],['sqft','Square feet'],['miles','Miles'],['travelManual','Travel fee'],['priceManual','Price'],['what','What for'],['place','Place'],['rtMiles','Round trip miles']])if(t(o[k])!==t(n[k]))c.push(`${l} ${q(o[k])} to ${q(n[k])}`);
  if(t(o.src)!==t(n.src))c.push('How they found you: '+(LSRC.lbl(n)||'(blank)'));
  const ac=j=>j.access||{};if(t(ac(o).how)!==t(ac(n).how)||accOK(o)!==accOK(n))c.push(`Access ${accOK(n)?'confirmed: '+accLbl(n):accMoved(n)?'needs confirming for the new time (was '+accWas(n)+')':'not confirmed'}`);else if(accOK(n)&&ac(n).on&&(ac(o).on||accKey(o))!==ac(n).on)c.push(`Access confirmed for the new time: ${accLbl(n)}`);if(t(ac(o).note)!==t(ac(n).note))c.push(`Access note ${q(ac(n).note)}`);
  {const ut=j=>{const u=j.utils||{};return u.how?abLow(AB.lbl('ut',j))+(u.how==='off'&&t(u.note)?' ('+t(u.note)+')':''):'not confirmed'};if(ut(o)!==ut(n))c.push(`Utilities ${ut(n)}`)}
  for(const [k,l] of [['water','Water'],['sewer','Sewer']])if(t(o[k])!==t(n[k]))c.push(`${l}: ${WSL.lbl(n,k)||'not picked'}`);if(t(o.loan)!==t(n.loan))c.push(`Buying with: ${WSL.lbl(n,'loan')||'not picked'}`);
  {const an=(j,k)=>!!(j.askNo||{})[k];if(an(n,'wdi')&&!an(o,'wdi'))c.push('Client said no to a WDI inspection');if(an(n,'well')&&!an(o,'well'))c.push('Client said no to well water testing')}
  {const sk=j=>NEEDS.filter(x=>(j.needSkip||{})[x.k]).map(x=>x.l.toLowerCase()).join(', ')||'nothing';if(sk(o)!==sk(n))c.push(`Marked as not needed: ${sk(n)}`)}
  {const ds=j=>(j.discounts||[]).map(d=>dscName(d)+' '+dscVal(d)+(d.on&&d.on!=='job'?' off '+dscOnLbl(d.on):'')).join(', ')||'none';if(ds(o)!==ds(n))c.push(`Discounts ${ds(o)} to ${ds(n)}`)}
  if(t(o.notes)!==t(n.notes))c.push(`Notes changed to ${q(n.notes)}`);if(t(o.note)!==t(n.note))c.push(`Note changed to ${q(n.note)}`);
  const py=j=>j.pay||{};if(t(py(o).status)!==t(py(n).status)||t(py(o).amount)!==t(py(n).amount)||t(py(o).method)!==t(py(n).method))c.push(`Payment ${t(py(n).status)||'unpaid'}${t(py(n).amount)?' $'+py(n).amount:''}${t(py(n).method)?' by '+py(n).method:''}`);
  {const R=j=>[j.pay,...(j.bills||[]).map(b=>b.pay),...(j.voidBills||[]).map(b=>b.pay)].flatMap(payMore).filter(x=>x.kind==='refund'),a=R(o),b=R(n),no=(L,x)=>!L.some(y=>y.id===x.id);for(const x of b)if(no(a,x))c.push(`Refund of ${money(refAll(x))} recorded`);for(const x of a)if(no(b,x))c.push(`Refund of ${money(refAll(x))} removed`);
   for(const r of n.rels||[]){const y=(o.rels||[]).find(z=>z.id===r.id);if(!y)c.push(`Refund of ${money(r.amt)} waits for a signed release`);if(r.sign&&!(y&&y.sign))c.push('Release signed'+(r.sign.name?' by '+r.sign.name:''));else if(r.esign&&!(y&&y.esign))c.push('Release sent to sign')}}
  if(!(o.agree&&o.agree.at)&&n.agree&&n.agree.at)c.push('Agreement signed'+(n.agree.name?' by '+n.agree.name:''));
  if(!o.esign&&n.esign)c.push('Agreement sent to the client to sign');
  if(!o.inspectionId&&n.inspectionId||(o.moreInsp||[]).length<(n.moreInsp||[]).length)c.push('Inspection started');
  if(JSON.stringify(o.rep||null)!==JSON.stringify(n.rep||null))c.push(n.rep?'Repeats: '+repText(n):'No longer repeats');
  return c}
function jLog(o,n,by){const w=jDiff(o,n);if(!w.length)return;const L=Array.isArray(n.log)?n.log:(n.log=[]);L.push({t:Date.now(),by,w});if(L.length>100)L.splice(0,L.length-100)}
const logLi=(e,title,id)=>`<div class="lgi">${title?`<div>${id?`<button class="linkbtn" data-a="o-job" data-id="${esc(id)}" style="font-weight:600;text-align:left">${esc(title)}</button>`:`<b>${esc(title)}</b>`}</div>`:''}<div class="muted"><b style="color:var(--ink)">${esc(e.by||'?')}</b> · ${esc(new Date(e.t).toLocaleString([],{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}))}</div><ul>${(e.w||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`;
async function vChLog(){const L=S.chlog||(S.chlog={who:'',q:''}),all=await DB.view('jobs');let rows=[];
  for(const j of all)for(const e of j.log||[])rows.push({e,title:jTitle(j),id:j.id});
  for(const d of OFF.dellog||[])rows.push({e:{t:d.t,by:d.by,w:['Deleted']},title:d.title,id:''});
  const people=[...new Set(rows.map(r=>r.e.by).filter(Boolean))].sort();
  const q=(L.q||'').trim().toLowerCase();rows=rows.filter(r=>(!L.who||r.e.by===L.who)&&(!q||(r.title+' '+(r.e.w||[]).join(' ')).toLowerCase().includes(q))).sort((a,b)=>b.e.t-a.e.t);
  const shown=rows.slice(0,L.n||100);
  return oTop('Change log')+`<main>
   <div class="muted">Who booked, moved, changed or deleted each job, time off and pickup, newest first. Names come from "This is me" in Office settings on each phone or computer.</div>
   ${people.length>1?`<div class="qchips"><button class="qchip${L.who?'':' on'}" data-a="o-lgwho" data-v="">Everyone</button>${people.map(p=>`<button class="qchip${L.who===p?' on':''}" data-a="o-lgwho" data-v="${esc(p)}">${esc(p)}</button>`).join('')}</div>`:''}
   <input type="search" data-lgq value="${esc(L.q||'')}" placeholder="Search: client, address, change…" aria-label="Search the change log">
   <div id="lgres"><div class="card lglist">${shown.length?shown.map(r=>logLi(r.e,r.title,r.id)).join(''):'<div class="empty">No changes yet. Changes show here once a job is booked or edited.</div>'}</div>
   ${rows.length>shown.length?`<button class="btn block" data-a="o-lgmore">Show more (${rows.length-shown.length})</button>`:''}</div></main>`}

/* ---------- Google sign-in for the office (company account): Drive app folder + Calendar ---------- */
const OG={
  SCOPES:['https://www.googleapis.com/auth/drive.appdata','https://www.googleapis.com/auth/calendar','https://www.googleapis.com/auth/drive.file'],
  on(){return localGet('ogon')==='1'&&!!Sync.cid()},
  token(){try{const t=JSON.parse(localGet('otok')||'null');return t&&t.exp>Date.now()+60000?t.t:null}catch(e){return null}},
  acct:()=>localGet('oacct')||'',
  /* The first sign-in on a device asks "is this the company account?" and remembers it. Any other account is turned away after that. */
  async whoIs(t){try{const r=await fetchT('https://www.googleapis.com/calendar/v3/calendars/primary?fields=id',{headers:{Authorization:'Bearer '+t}});return String((await r.json()).id||'').toLowerCase()}catch(e){return ''}},
  /* A tap on Connect / Sign in always shows Google's account chooser, so the right account can be picked (not the device's default) */
  async grant(want,prompt){if(!Sync.cid())throw new Error('Paste the Google Client ID first.');await Sync.loadGIS();
    return new Promise((res,rej)=>{const tc=google.accounts.oauth2.initTokenClient({client_id:Sync.cid(),scope:this.SCOPES.join(' '),...(want?{login_hint:want}:{}),
      callback:x=>{if(!x||!x.access_token)return rej(new Error((x&&(x.error_description||x.error))||'Google sign-in failed'));
        if(google.accounts.oauth2.hasGrantedAllScopes&&!google.accounts.oauth2.hasGrantedAllScopes(x,...this.SCOPES))return rej(new Error('On the Google screen, tick every box so scheduling, sync and backups can work.'));res(x)},
      error_callback:e=>rej(new Error(e&&e.type==='popup_closed'?'The Google window was closed before finishing.':'Google sign-in did not open. Allow pop-ups for this site and try again.'))});
      tc.requestAccessToken({prompt})})},
  keep(r,em){localSet('oacct',em);localSet('otok',JSON.stringify({t:r.access_token,exp:Date.now()+(+r.expires_in||3600)*1000}));localSet('ogon','1');localSet('orenew',String(Date.now()));RENEW.fail=0},
  async connect(){const want=this.acct().toLowerCase(),r=await this.grant(want,this.on()?'select_account':'select_account consent');
    const em=await this.whoIs(r.access_token),drop=()=>{try{google.accounts.oauth2.revoke(r.access_token,()=>{})}catch(e){}};
    if(want&&em!==want){drop();throw new Error(`That was ${em||'a different account'}. This device uses the company account ${want}. Tap again and pick that one.`)}
    if(!want){if(!em){drop();throw new Error('Could not check which Google account that was. Try again with better signal.')}
      if(!(await ask(`You signed in as ${em}. Is this the company Google account that everyone in the office shares?`,'Yes, it is',false))){drop();throw new Error('Not connected. Tap Connect again and pick the company account.')}}
    this.keep(r,em)},
  off(){STAY.unlink();try{const t=this.token();if(t&&window.google&&google.accounts)google.accounts.oauth2.revoke(t,()=>{})}catch(e){}localSet('otok','');localSet('ogon','');localSet('oacct','')},
  async api(url,o={}){const t=this.token();if(!t)throw Object.assign(new Error('Google sign-in needed'),{auth:1});
    let r;for(let k=0;;k++){try{r=await gFetch(url,{...o,headers:{Authorization:'Bearer '+t,...(o.body&&typeof o.body==='string'?{'Content-Type':'application/json'}:{}),...(o.headers||{})}});break}
      catch(e){if(!OS.qmode||k>=2||e.guard||!(e.timeout||e instanceof TypeError))throw e;await new Promise(z=>setTimeout(z,3000*(k+1)))}}
    if(r.status===401){localSet('otok','');throw Object.assign(new Error('Google sign-in needed'),{auth:1})}
    if(o.soft&&(r.status===404||r.status===410))return r;
    if(!r.ok){let m='',why='';try{const er=(await r.json()).error||{};m=er.message||'';why=((er.errors||[])[0]||{}).reason||''}catch(e){}
      const what=(/calendar\/v3\/users\/me\/calendarList/.test(url)?'calendar colors':/\/acl/.test(url)?'calendar sharing':/\/events/.test(url)?'calendar event':/calendar\/v3\/calendars/.test(url)?'calendar':/upload\/drive/.test(url)?'Drive upload':'Drive')+' '+(o.method||'GET');
      console.warn('Google error',r.status,what,m,why,url);throw new Error(gPlain(r.status,m,why).replace(/\)$/,', '+what+')'))}
    return r},
  label(){if(EMBEDDED)return 'Preview · saved in this preview only';if(!this.on())return 'Not connected to Google · saved on this device';if(SGUARD.paused())return SGUARD.msg;if(OS.busy)return 'Syncing with Google…';if(OS.wifi&&!NET.ok('office'))return 'Waiting for Wi-Fi to sync';
    if(!navigator.onLine)return 'Offline · will sync when signal returns';if(!this.token())return STAY.busy?'Renewing Google sign-in…':STAY.ready()&&!STAY.err?'Google sign-in renews by itself':RENEW.pending()?'Renewing Google sign-in…':RENEW.fail&&this.acct()?'Google sign-in needed · tap the light':EDIT_VIEWS.includes(S.view)?'Google sign-in renews when you leave this screen · tap the light to do it now':'Sign-in will renew on your next tap';if(OS.err&&OS.part)return 'Schedule synced '+new Date(OS.qlast()).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})+' · the rest syncs when signal improves';if(OS.err)return 'Sync problem · tap ⟳ to retry';
    const l=OS.last();return l?'Synced with Google '+new Date(l).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):'Not synced yet · tap ⟳'}
};

/* Keeps the Google sign-in fresh while the app is in use: when it has under 10 minutes left (or has run out),
   the next tap renews it. Google shows its window for a moment, which looks like the screen flashing black, so (Jacob 2026-12-29):
   - never while an editor is open (EDIT_VIEWS). It waits for the first tap after leaving, or a tap on the sync light;
   - after a renewal that failed, not again for half an hour, unless the sync light is tapped. Locked to the company account. */
const EDIT_VIEWS=['tpl','design','agrset','agprev','rcptset','rel'];/* sync doesn't redraw these screens either (Sync.apply) */
const RENEW={tc:null,RETRY:30*60e3,
  need(){if(!OG.on()||EMBEDDED||!navigator.onLine||(STAY.ready()&&!STAY.err))return false;try{const t=JSON.parse(localGet('otok')||'null');return !t||t.exp-Date.now()<20*60e3}catch(e){return true}},
  busy:0,fail:0,
  /* True while a quiet renewal is under way (Google's window may be open for a moment) */
  pending(){return Date.now()-this.busy<20e3},
  prep(){if(this.tc||!Sync.cid()||!window.google||!google.accounts||!google.accounts.oauth2)return;
    this.tc=google.accounts.oauth2.initTokenClient({client_id:Sync.cid(),scope:OG.SCOPES.join(' '),...(OG.acct()?{login_hint:OG.acct()}:{}),
      callback:async x=>{if(!x||!x.access_token){RENEW.busy=0;RENEW.fail=Date.now();if(S.view==='sched')rerender();return OS.show()}const em=await OG.whoIs(x.access_token);
        if(OG.acct()&&em!==OG.acct().toLowerCase()){RENEW.busy=0;RENEW.fail=Date.now();if(S.view==='sched')rerender();try{google.accounts.oauth2.revoke(x.access_token,()=>{})}catch(e){}toast(`That was ${em||'a different account'}. Pick the company account, ${OG.acct()}.`);return}
        RENEW.busy=0;RENEW.fail=0;localSet('otok',JSON.stringify({t:x.access_token,exp:Date.now()+(+x.expires_in||3600)*1000}));Sync.show('idle','');OS.show();Sync.soon(500);OS.soon(500)},
      error_callback:()=>{RENEW.busy=0;RENEW.fail=Date.now();if(S.view==='sched')rerender();OS.show()}})},
  tap(e){if(!this.need())return;const b=e.target.closest&&e.target.closest('[data-a]');const a=b&&b.dataset.a;if(['o-gconnect','syncon','gbconnect','o-gdisc'].includes(a))return;
    /* The sync light only falls back to Google's account picker after a quiet renewal has just failed */
    const light=a==='o-sync'||a==='syncnow';if(light&&(this.fail>this.busy||!OG.acct()))return;
    if(!light&&(EDIT_VIEWS.includes(S.view)||(this.fail&&Date.now()-this.fail<this.RETRY)))return;
    if(Date.now()-(+localGet('orenew')||0)<90e3)return;this.prep();if(!this.tc)return;localSet('orenew',String(Date.now()));this.busy=Date.now();this.fail=0;
    try{this.tc.requestAccessToken({prompt:''})}catch(x){this.busy=0;this.fail=Date.now()}setTimeout(()=>OS.show(),0)}
};
document.addEventListener('click',e=>RENEW.tap(e),true);
/* ---------- Stay signed in (Jacob 2026-12-17) ----------
   Optional helper: the company's own Google Apps Script (src/stay.gs) keeps a long-lived Google key and hands linked
   devices a fresh 1-hour pass in the background, so nobody signs in again. URL in office settings (synced), a random
   device key per device (never synced). Without it, RENEW above still renews on the next tap. */
const STAY_GS=/*STAY_GS*/'';
const STAY={busy:null,err:'',
  url:()=>((OFF.stay||{}).url||'').trim(),key:()=>localGet('ostaykey')||'',
  ready(){return OG.on()&&!EMBEDDED&&!!this.url()&&!!this.key()},
  async call(body){let r,j;try{r=await fetchT(this.url(),{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(body),redirect:'follow'},30000)}
    catch(e){throw new Error('Could not reach the stay-signed-in script. Check the Web app URL and signal.')}
    try{j=await r.json()}catch(e){throw new Error('The stay-signed-in script did not answer. Check it is deployed as a Web app with access for Anyone.')}return j},
  /* Fills OG's token from the script. Quiet: never opens a Google window. */
  fetch(){if(!this.ready()||!navigator.onLine)return Promise.resolve(false);if(this.busy)return this.busy;
    this.busy=(async()=>{try{const j=await this.call({a:'token',key:this.key()});
        if(j.access_token){localSet('otok',JSON.stringify({t:j.access_token,exp:Date.now()+(+j.expires_in||3600)*1000}));this.err='';RENEW.fail=0;return true}
        if(j.error==='unknown device'){localSet('ostaykey','');this.err='This device was removed from "Stay signed in". Link it again in Office settings.'}
        else if(j.error==='relink')this.err='Google ended the long sign-in. Tap "Link this device" in Office settings once to start it again.';
        else if(j.error==='no secret')this.err='The stay-signed-in script is missing its Client secret.';
        else this.err=j.error||'Unknown problem';return false}
      catch(e){this.err=e.message;return false}finally{this.busy=null;OS.show()}})();return this.busy},
  async link(){if(!this.url())throw new Error('Paste the Web app URL first.');await Sync.loadGIS();
    const r=await new Promise((res,rej)=>{const cc=google.accounts.oauth2.initCodeClient({client_id:Sync.cid(),scope:OG.SCOPES.join(' '),ux_mode:'popup',...(OG.acct()?{login_hint:OG.acct()}:{}),select_account:true,
      callback:x=>{if(!x||!x.code)return rej(new Error((x&&(x.error_description||x.error))||'Google sign-in failed'));
        if(google.accounts.oauth2.hasGrantedAllScopes&&!google.accounts.oauth2.hasGrantedAllScopes(x,...OG.SCOPES))return rej(new Error('On the Google screen, tick every box so scheduling, sync and backups can work.'));res(x)},
      error_callback:e=>rej(new Error(e&&e.type==='popup_closed'?'The Google window was closed before finishing.':'Google sign-in did not open. Allow pop-ups for this site and try again.'))});
      cc.requestCode()});
    const key=[...crypto.getRandomValues(new Uint8Array(32))].map(b=>b.toString(16).padStart(2,'0')).join('');
    const j=await this.call({a:'link',code:r.code,key,name:devLabel()});
    if(j.error==='wrong account')throw new Error(`That was ${j.account||'a different account'}. Pick the company account${j.want?', '+j.want:''}, the one that owns the script.`);
    if(j.error==='no refresh token')throw new Error('Google did not hand out a long sign-in. Tap Link again and allow access on the Google screen.');
    if(j.error)throw new Error(j.error==='no secret'?'Paste the Client secret into the script first, save, and deploy a new version.':j.error);
    if(OG.acct()&&j.account&&j.account!==OG.acct().toLowerCase())throw new Error(`The script belongs to ${j.account}, but this device uses ${OG.acct()}.`);
    localSet('ostaykey',key);this.err='';RENEW.fail=0;localSet('otok',JSON.stringify({t:j.access_token,exp:Date.now()+(+j.expires_in||3600)*1000}))},
  async unlink(){const k=this.key();localSet('ostaykey','');if(k&&this.url())try{await this.call({a:'remove',key:k,id:'me'})}catch(e){}}
};
/* Before any Google work: if the pass has under 10 minutes left and this device is linked, get a new one quietly */
OG.ensure=async()=>{try{const t=JSON.parse(localGet('otok')||'null');if(t&&t.exp-Date.now()>10*60e3)return true}catch(e){}if(STAY.ready())await STAY.fetch();return !!OG.token()};
/* Google sign-in counts as a problem only when it cannot renew by itself on the next tap */
const gAuthBad=()=>OG.on()?(!OG.token()&&(RENEW.fail||!OG.acct())):(Sync.state==='auth'||!Sync.token());
/* ---------- Office sync through the company Drive app folder ---------- */
const OSTORES=['settings','clients','realtors','jobs','quotes','expenses','receipts','bank'];
const OS={busy:false,again:false,timer:null,err:'',changed:false,
  last:()=>+localGet('olast')||0,
  soon(ms=6000){if(EMBEDDED||!OG.on())return;clearTimeout(this.timer);this.timer=setTimeout(()=>this.run(),ms)},
  async tomb(s,id){const t=(await DB.get('settings','_otomb'))||{id:'_otomb',map:{}};t.map[s+'/'+id]=await DB.delU(s,id);await DB.put('settings',t,true)},
  show(){for(const el of document.querySelectorAll('[data-ost]'))el.textContent=OG.label();slRefresh();bkStatusSoon()},
  list(quick){return driveIdx(p=>OG.api('https://www.googleapis.com/'+p),'_oidx',n=>n.startsWith('o/'),quick)},
  async up(name,obj,u,fid,again){const B='fo'+uid();const meta=fid?{appProperties:{u}}:{name,parents:['appDataFolder'],appProperties:{u}};const data=JSON.stringify(obj);
    const body=`--${B}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${B}\r\nContent-Type: application/json\r\n\r\n${data}\r\n--${B}--`;
    const r=await OG.api('https://www.googleapis.com/upload/drive/v3/files'+(fid?'/'+fid:'')+'?uploadType=multipart&fields=id,sha256Checksum',{method:fid?'PATCH':'POST',headers:{'Content-Type':'multipart/related; boundary='+B},body,gk:'up:'+name});
    const j=await r.json(),nid=j.id;
    if(j.sha256Checksum){const ok=j.sha256Checksum===await sha256hex(data);FPR.add(ok,name);if(!ok){if(!again)return this.up(name,obj,u,nid,true);throw new Error('Google Drive received a damaged copy of '+name+'. It will try again.')}}
    if(nid)await idxEdit('_oidx',st=>{st.map[nid]={n:name,p:{u},h:j.sha256Checksum||''}})},
  async down(fid,h){const t=await (await OG.api('https://www.googleapis.com/drive/v3/files/'+fid+'?alt=media',{gk:'down:'+fid})).text();
    if(h){const ok=await sha256hex(t)===h;FPR.add(ok,fid);if(!ok){const m=await (await OG.api('https://www.googleapis.com/drive/v3/files/'+fid+'?fields=sha256Checksum')).json();if(m.sha256Checksum&&m.sha256Checksum!==await sha256hex(t))throw new Error('An office file from Google Drive arrived damaged. It will try again.')}}
    return JSON.parse(t)},
  async rm(fid){await OG.api('https://www.googleapis.com/drive/v3/files/'+fid,{method:'DELETE',soft:1});await idxDrop('_oidx',fid)},
  /* Stress-test fix 2: jobs, clients, agents, quotes, expenses and receipts travel in bundle files (o/b/<kind>/<n>.json, each record
     always in the same bundle), not one file per record, so a new device needs a few hundred requests instead of thousands.
     Each record keeps its own change stamp: newer wins, record by record. If two devices write the same bundle at once, the one
     whose change is missing sees that on its next sync and sends it again. Deletes still go through o/deleted.json.
     Older single-record files (o/<kind>/<id>) are read once, then removed from Drive a few hundred at a time. */
  NB:{jobs:32,clients:32,quotes:32,realtors:8,expenses:16,receipts:16,bank:8},
  bkt(s,id){let h=2166136261;for(const c of String(id))h=Math.imul(h^c.charCodeAt(0),16777619);return 'o/b/'+s+'/'+((h>>>0)%this.NB[s])+'.json'},
  async pass(){const R=new Map();
    for(const f of await this.list()){if(R.has(f.name)){await this.rm(f.id);continue}R.set(f.name,{fid:f.id,u:+(f.appProperties||{}).u||0,h:f.h||''})}
    const lt=(await DB.get('settings','_otomb'))||{id:'_otomb',map:{}};let T={};const tf=R.get('o/deleted.json');
    if(tf){try{T=(await this.down(tf.fid))||{}}catch(e){T={}}}
    let dirty=false;for(const [k,v] of Object.entries(lt.map))if(!(T[k]>=v)){T[k]=v;dirty=true}
    await FRESH.check(T);
    /* accounts, statements and month locks first: what comes after is checked against the locks */
    await this.bsync(R,T,['bank'],2);await LK.offFix();
    const pool=async(jobs)=>{let i=0;await Promise.all(Array.from({length:Math.min(4,jobs.length)},async()=>{while(i<jobs.length)await jobs[i++]()}))};
    const bad=async(n,why)=>{if(await BADF.add(n,why))this.badNew=(this.badNew||0)+1};
    /* 1. the office settings record, and older single-record files: one file per record, as before */
    const jobs=[],legacy=[];
    for(const s of OSTORES){const B=!!this.NB[s],pre='o/'+s+'/',loc=new Map();
      if(!B)for(const r of await DB.all(s)){if(s==='settings'&&r.id!=='office')continue;loc.set(r.id,r._u||1)}
      const ids=new Set(loc.keys());for(const n of R.keys())if(n.startsWith(pre))ids.add(n.slice(pre.length));
      for(const id of ids){const key=s+'/'+id,rf=R.get('o/'+key),ru=rf?rf.u:undefined,dt=T[key];
        if(B){if(!rf)continue;legacy.push(rf.fid);if(dt&&dt>=ru)continue;
          jobs.push(async()=>{const cur=await DB.get(s,id);if(cur&&(cur._u||0)>=ru)return;let rec;try{rec=await this.down(rf.fid,rf.h)}catch(e){if(!(e instanceof SyntaxError))throw e;return bad('o/'+key,'damaged or cut off')}
            if(!recOK(s,rec,id))return bad('o/'+key,'not a complete record');if(FRESH.dead(T,s,id,ru,rec))return;rec._u=ru;if(OM.S.has(s)&&DB.db)await OM.pull(s,rec);else await DB.put(s,rec,true);this.changed=true});continue}
        const lu=loc.get(id);
        if(dt&&dt>=Math.max(lu||0,ru||0)){if(lu!==undefined){await DB.del(s,id,true,s!=='settings');this.changed=true}if(rf)jobs.push(()=>this.rm(rf.fid));continue}
        if(lu!==undefined&&(ru===undefined||lu>ru))jobs.push(async()=>{const r=await DB.get(s,id);if(r)await this.up('o/'+key,r,String(r._u||1),rf&&rf.fid)});
        else if(ru!==undefined&&(lu===undefined||ru>lu))jobs.push(async()=>{let rec;try{rec=await this.down(rf.fid,rf.h)}catch(e){if(!(e instanceof SyntaxError))throw e;return bad('o/'+key,'damaged or cut off')}
          if(!recOK(s,rec,id))return bad('o/'+key,'not a complete record');
          const cur=await DB.get(s,id);if(cur&&(cur._u||0)>=ru)return;
          rec._u=ru;await DB.put(s,rec,true);BADF.clear('o/'+key);this.changed=true;if(s==='settings'){loadOff(rec);WHOME.look(true)}})}}
    await pool(jobs);await LK.offFix();
    await this.bsync(R,T,Object.keys(this.NB).filter(s=>s!=='bank'),4);
    /* 3. tidy up: older single-record files that are now in bundles (a few hundred per sync) */
    await pool(legacy.slice(0,300).map(fid=>()=>this.rm(fid).catch(e=>console.warn('office tidy',e))));
    if(dirty||(!tf&&Object.keys(T).length))await this.up('o/deleted.json',T,String(Date.now()),tf&&tf.fid);
    /* a delete or log out made here while this ran is kept, and goes up with the next sync */
    for(const [k,v] of Object.entries(((await DB.get('settings','_otomb'))||{}).map||{}))if(!(T[k]>=v))T[k]=v;
    await DB.put('settings',{id:'_otomb',map:T},true)},
  /* 2. bundles: fetch the ones that changed since this device last saw them, then send the ones this device has newer records for */
  async bsync(R,T,stores,np){const pool=async(jobs)=>{let i=0;await Promise.all(Array.from({length:Math.min(np,jobs.length)},async()=>{while(i<jobs.length)await jobs[i++]()}))};
    const bad=async(n,why)=>{if(await BADF.add(n,why))this.badNew=(this.badNew||0)+1};
    const seen=(await DB.get('settings','_obseen'))||{id:'_obseen',map:{}},bj=[],groups=new Map();
    for(const s of stores){for(const r of await DB.all(s)){const key=s+'/'+r.id;
        if(FRESH.dead(T,s,r.id,r._u||0,r)){const k=await LK.keep(s,r,T);if(k){const n=this.bkt(s,r.id);if(!groups.has(n))groups.set(n,{s,recs:[]});groups.get(n).recs.push(k);this.changed=true;continue}await DB.del(s,r.id,true,true);this.changed=true;continue}
        const n=this.bkt(s,r.id);if(!groups.has(n))groups.set(n,{s,recs:[]});groups.get(n).recs.push(r)}
      for(const n of R.keys())if(n.startsWith('o/b/'+s+'/')&&!groups.has(n))groups.set(n,{s,recs:[]})}
    for(const [n,g] of groups){const rf=R.get(n),sn=seen.map[n];if(!rf||(sn&&sn.u===rf.u))continue;
      bj.push(async()=>{let arr;try{arr=await this.down(rf.fid,rf.h)}catch(e){if(!(e instanceof SyntaxError))throw e;return bad(n,'damaged or cut off')}
        if(!Array.isArray(arr))return bad(n,'not a bundle');const ids={},have=new Map(g.recs.map(r=>[r.id,r]));
        for(const rec of arr){if(!rec||!recOK(g.s,rec,rec.id))continue;ids[rec.id]=rec._u||1;if(FRESH.dead(T,g.s,rec.id,rec._u||1,rec))continue;
          if(OM.S.has(g.s)&&DB.db){const x=await OM.pull(g.s,rec,have.has(rec.id));if(x.r)have.set(rec.id,x.r);else have.delete(rec.id);if(x.ch){DB.w=Date.now();this.changed=true}continue}
          const cur=have.get(rec.id);if(cur&&(cur._u||0)>=(rec._u||1))continue;await DB.put(g.s,rec,true);have.set(rec.id,rec);this.changed=true}
        g.recs=[...have.values()].filter(r=>!FRESH.dead(T,g.s,r.id,r._u||0,r));seen.map[n]={u:rf.u,ids};BADF.clear(n)})}
    await pool(bj);if(stores.includes('bank'))await LK.load();
    if(LK.any()){const ids=new Map(stores.map(s=>[s,new Set()]));for(const g of groups.values()){g.recs=await LK.sweep(g.s,g.recs,T);for(const r of g.recs)ids.get(g.s).add(r.id)}
      for(const s of stores)for(const r of await LK.revive(s,ids.get(s),T)){const n=this.bkt(s,r.id);if(!groups.has(n))groups.set(n,{s,recs:[]});groups.get(n).recs.push(r)}}
    await LK.flush();const up=[];
    for(const [n,g] of groups){const rf=R.get(n),sn=seen.map[n]||{ids:{}},L=g.recs;
      const need=!rf?L.length>0:L.some(r=>!((sn.ids||{})[r.id]>=(r._u||1)))||Object.keys(sn.ids||{}).some(id=>!L.some(r=>r.id===id));
      if(!need)continue;
      up.push(async()=>{const u=String(Date.now()),X=OM.S.has(g.s)&&DB.db;await this.up(n,X?L.map(r=>OM.strip(r)):L,u,rf&&rf.fid);if(X)await OM.sent(g.s,L);const ids={};for(const r of L)ids[r.id]=r._u||1;seen.map[n]={u:+u,ids}})}
    await pool(up);await DB.put('settings',seen,true);
  },
  /* Schedule first (Jacob 2026-12-17, weak signal in rural areas): before the full office sync, a small step brings over only the
     schedule: jobs (bundles that changed), deletions, the office settings (inspectors), then Google Calendar. A few small requests,
     each tried up to 3 times. If the full sync then fails on weak signal, the schedule is still current and the light is yellow. */
  async quick(){this.qmode=true;
    try{const L=await this.list(true);if(!L)return false;const R=new Map();for(const f of L)if(!R.has(f.name))R.set(f.name,{fid:f.id,u:+(f.appProperties||{}).u||0,h:f.h||''});
      const ot=(await DB.get('settings','_otomb'))||{id:'_otomb',map:{}},T=ot.map,tf=R.get('o/deleted.json');
      if(tf&&+localGet('otombu')!==tf.u){const rt=await this.down(tf.fid);let ch=false;for(const [k,v] of Object.entries(rt||{}))if(!(T[k]>=v)){T[k]=v;ch=true}
        if(ch){for(const [k,v] of Object.entries(((await DB.get('settings','_otomb'))||{}).map||{}))if(!(T[k]>=v))T[k]=v;await DB.put('settings',ot,true)}localSet('otombu',String(tf.u))}
      await FRESH.check(T);await this.bsync(R,T,['bank'],2);
      const of=R.get('o/settings/office');if(of){const cur=await DB.get('settings','office');if(!cur||(cur._u||0)<of.u){const rec=await this.down(of.fid,of.h);
        if(recOK('settings',rec,'office')){rec._u=of.u;await DB.put('settings',rec,true);loadOff(rec);WHOME.look(true);this.changed=true}}}
      await LK.offFix();await this.bsync(R,T,['jobs'],2);await CAL.flush();await CAL.pull();
      localSet('oqlast',String(Date.now()));return true}
    finally{this.qmode=false}},
  qlast:()=>+localGet('oqlast')||0,
  /* inspection sync waits for the schedule step, so photos don't take the little signal there is first */
  async qwait(){if(!OG.on())return;const sl=ms=>new Promise(r=>setTimeout(r,ms));for(let i=0;i<20&&!this.busy;i++)await sl(100);
    const t=Date.now();while(this.busy&&!this.qdone&&Date.now()-t<120e3)await sl(300)},
  async run(){if(EMBEDDED||!OG.on())return;if(this.busy){this.again=true;return}
    this.wifi=false;if(navigator.onLine&&STAY.ready())await OG.ensure();if(!navigator.onLine||!OG.token()){this.show();return}
    if(!NET.ok('office')){this.wifi=true;this.show();return}
    if(SGUARD.paused()){this.err=SGUARD.msg;this.show();return}
    if(!SGUARD.ok('office'))return;
    this.busy=true;this.changed=false;this.badNew=0;this.part=false;this.qdone=false;this.show();let qok=false;const t0=Date.now();
    try{try{qok=await this.quick()}finally{this.qdone=true}
      if(qok){await FLOG.check();this.err='';this.show();if(this.changed)this.redraw()}
      await this.pass();await flushEvDeletes();await CAL.inspectors();const pushed=await CAL.flush();localSet('opass',String(t0));DEV.beat(SREM.beat());await CAL.pull();if(pushed)await this.pass();try{if(await invDupFix())await this.pass()}catch(e){console.warn('inv no',e)}localSet('olast',String(Date.now()));this.err='';SGUARD.good('office')}
    catch(e){this.err=isFull(e)?FULLMSG:e.message||String(e);this.part=qok;if(!e.auth&&!e.guard)SGUARD.fail('office');if(/ 404/.test(this.err))await idxStale('_oidx');console.warn('office sync',e)}
    finally{this.busy=false;this.show()}
    FLOG.check();if(!this.err)SREM.tick();
    if(this.badNew)toast(`${this.badNew} office item${this.badNew===1?'':'s'} in Google Drive could not be read and ${this.badNew===1?'was':'were'} skipped. Everything else synced. See More, Backups.`);
    try{if(await ESIGN.poll())this.changed=true}catch(e){}
    if(this.changed)this.redraw();
    if(this.again){this.again=false;this.soon(1500)}},
  redraw(){const busy=document.querySelector('.overlay')||(document.activeElement&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName));
    if(!busy&&['sched','crm','home','offset','pricing','mgrp','admin','quotes','qtrack','expenses'].includes(S.view))rerender()}
};

/* ---------- Start fresh (Jacob 2026-12-17: the jobs and bookkeeping on the live app are fake; one office button clears them) ----------
   Clears jobs, inspections and their photos, invoices and payments (they live on jobs), quotes, expenses, mileage and receipts,
   so invoice numbers start over. Keeps templates, labels, report design, settings, staff, prices, scripts and time off.
   Clients and agents: kept unless the box is ticked.
   Every device and Google Drive together: the device that starts fresh writes one mark into both deleted lists in Drive
   ('!fresh' = when, '!freshc' = when, for clients and agents). Sync treats anything saved before that time as deleted, on every
   device and in Drive, so a phone that was offline can't bring the old jobs back. Each device clears its own copy once,
   the first time it sees the mark. Anything saved after the mark (a job booked on a phone that was offline) is kept. */
const FRESH={K:'!fresh',KC:'!freshc',
  MAIN:['inspections','photos','jobs','quotes','expenses','receipts','bank'],CONT:['clients','realtors'],
  at(T,s){return this.CONT.includes(s)?+(T&&T[this.KC])||0:this.MAIN.includes(s)?+(T&&T[this.K])||0:0},
  /* a record stamped u is gone: deleted on its own, or saved before the fresh start (time off is always kept) */
  dead(T,s,id,u,rec){const t=T[s+'/'+id];if(t&&t>=u)return true;const f=this.at(T,s);return !!f&&(u||0)<=f&&!(s==='jobs'&&isOff(rec))},
  /* Sync of inspections and photos: the time that counts as deleted for this file (photos: only inspection photos, never template pictures) */
  sAt(T,s,rf){if(s==='inspections')return this.at(T,s);if(s==='photos')return rf&&rf.p&&rf.p.insp&&!rf.p.ref?this.at(T,s):0;return 0},
  /* Runs at the start of every sync: clear this device's copy once per mark */
  async check(T){const f=+(T&&T[this.K])||0,fc=+(T&&T[this.KC])||0,d=+localGet('freshdone')||0,dc=+localGet('freshdonec')||0;
    if(f<=d&&fc<=dc)return false;
    const n=await this.clear(f>d?f:0,fc>dc?fc:0);if(f>d)localSet('freshdone',String(f));if(fc>dc)localSet('freshdonec',String(fc));
    if(n){toast('The office started fresh: old jobs and inspections were cleared from this device.');if(S.insp&&!(await DB.get('inspections',S.insp.id))){S.insp=null;S.stack=[];S.view='home'}setTimeout(()=>rerender(),50)}
    return true},
  /* Clears this device's records saved at or before f (main) / fc (clients and agents). No tombstones, nothing kept in Recently deleted. Returns how many. */
  async clear(f,fc,cal){let n=0;const evs=[];const old=(s,r)=>{const t=this.CONT.includes(s)?fc:f;return !!t&&((r._u||r.updatedAt||0)<=t)};
    const stores=[...(f?this.MAIN:[]),...(fc?this.CONT:[])];if(!stores.length)return 0;
    if(!DB.db){for(const s of stores)for(const [id,r] of DB.mem[s]){if(s==='photos'&&(r.ref||!r.inspectionId))continue;if(s==='jobs'&&isOff(r))continue;if(old(s,r)){DB.mem[s].delete(id);n++}}return n}
    for(const s of stores){
      if(s==='inspections'){for(const h of await IH.all()){if(h.example||!old(s,h))continue;await IH.del(h.id);await DB.run('settings','readwrite',o=>{o.delete('_ib-'+h.id);return o.delete('_cx-'+h.id)});n++}
        await ARCH.save({});await RFILES.fresh(f);await DB.run('settings','readwrite',o=>o.delete('_pinned'));continue}
      if(s==='photos'){const ids=[];await new Promise((res,rej)=>{const t=DB.db.transaction('photos','readonly'),c=t.objectStore('photos').openCursor();
          c.onsuccess=()=>{const k=c.result;if(!k)return;const v=k.value;if(v&&v.inspectionId&&!v.ref&&!v.example&&old(s,v))ids.push(v.id);k.continue()};t.oncomplete=res;t.onerror=()=>rej(t.error)});
        for(const id of ids){await PHM.del(id);const u=urlCache.get(id);if(u){URL.revokeObjectURL(u);urlCache.delete(id)}n++}continue}
      for(const r of await DB.all(s)){if(String(r.id).startsWith('_')||(s==='jobs'&&isOff(r))||!old(s,r))continue;
        if(cal&&s==='jobs')evs.push(r.ev,...Object.values(r.evx||{}));await DB.run(s,'readwrite',o=>o.delete(r.id));n++}}
    /* Google Calendar events of the cleared jobs come off at the next office sync, a few at a time */
    if(evs.filter(Boolean).length){const t=JSON.parse(localGet('oevdel')||'[]');t.push(...evs.filter(Boolean));localSet('oevdel',JSON.stringify(t))}
    /* Recently deleted and restore points would bring the old records back: clear those of the kinds cleared */
    for(const b of await BIN.all())if(stores.includes(b.s))await BIN.drop(b.id);
    if(f)for(const r of await SNAP.list())await DB.run('settings','readwrite',o=>o.delete(r.id));
    if(f&&S.insp&&!(await DB.get('inspections',S.insp.id))){S.insp=null;S.stack=[]}
    LHIST.clear();DB.w=Date.now();IH.mem=null;return n},
  async counts(){const c={inspections:0,photos:0,jobs:0,quotes:0,expenses:0,receipts:0,clients:0,realtors:0,arch:0,off:0};
    for(const h of await IH.all())if(!h.example)c.inspections++;c.arch=Object.keys(await ARCH.map()).length;
    if(DB.db)await new Promise(res=>{const t=DB.db.transaction('photos','readonly'),q=t.objectStore('photos').openCursor();q.onsuccess=()=>{const k=q.result;if(!k)return;if(k.value&&k.value.inspectionId&&!k.value.ref&&!k.value.example)c.photos++;k.continue()};t.oncomplete=res;t.onerror=res});
    for(const s of ['jobs','quotes','expenses','receipts','clients','realtors'])for(const r of await DB.all(s)){if(String(r.id).startsWith('_'))continue;if(s==='jobs'&&isOff(r)){c.off++;continue}c[s]++}
    c.inv=0;for(const j of await DB.all('jobs')){if(j.invNo)c.inv++}return c},
  /* The office button: PIN, backup file, then clear here and mark Drive so every device clears too */
  async start(){
    if(Sync.running||OS.busy){toast('Sync is running. Try again in a moment.');return}
    if(await LK.sync()){await pick('A month is locked',`${LK.names(LK.L.map(k=>k.m))} ${LK.L.length===1?'is':'are'} locked. Start fresh clears money records, so unlock first (Bookkeeping, Lock a month).`,[['ok','OK','primary']]);return}
    const c=await BUSY.wrap('Counting…',()=>this.counts());
    const contacts=await this.ask(c);if(contacts===null)return;
    if(!REP.delPin){if(!(await ask('Start fresh needs the delete PIN. Create one now?','Create PIN',false))||!(await delPinNew()))return}
    else{let ok=false;for(let k=0;k<3&&!ok;k++){const v=await pinAsk('Enter the delete PIN',k?'Wrong PIN. Try again.':'Last step before starting fresh.','Next',()=>PRST.app('del'));if(v===null)return;ok=await delHash(v)===REP.delPin}
      if(!ok){toast('Wrong PIN. Nothing was cleared.');return}}
    /* Backup first, so it can be undone with "Open an inspection or backup file" */
    let bkName='';try{let ph=true;const est=(await photoBytes())*1.37;if(est>350*1048576)ph=false;
      const {blob,tag}=await BUSY.wrap('Saving a backup first…',async()=>BKPW.wrap(await backupBlob(ph)));bkName=`field-inspector-backup before start fresh ${today()}${ph?'':' data'}${tag}.json`;
      await saveBlob(bkName,blob,'application/json',true);BKS.mark(ph)}
    catch(e){toast('The backup could not be saved, so nothing was cleared. '+(e.message||''));return}
    if(S.insp)await saveInsp();S.insp=null;S.stack=[];
    const at=Date.now();let n=0;
    await BUSY.wrap('Starting fresh…',async()=>{
      n=await this.clear(at,contacts?at:0,true);
      localSet('freshdone',String(at));if(contacts)localSet('freshdonec',String(at));
      for(const k of ['_tomb','_otomb']){const t=(await DB.get('settings',k))||{id:k,map:{}};t.map[this.K]=at;if(contacts)t.map[this.KC]=at;await DB.put('settings',t,true)}
      /* Invoice numbers start over: they count from "Start counting at" when no job has a number */
      OFF.dellog=[];OFF.bkStart=at;if(OFF.bk&&OFF.bk.imports)OFF.bk={...OFF.bk,imports:[]};await saveOff();
      try{await SNAP.take('After starting fresh')}catch(e){}});
    Sync.soon(800);OS.soon(800);S.view='home';await render();
    await pick('Started fresh',`${n} old item${n===1?' was':'s were'} cleared from this device.\n\nYour other phones and computers clear their copies the next time they sync, and the old files are taken out of Google Drive.\n\nThe backup file was saved first: ${bkName.replace(/\.json$/,'')}.${/ locked\.json$/.test(bkName)?' It is locked with your backup password.':''} To undo, open it with More > Open an inspection or backup file.`,[['ok','OK','primary']])},
  /* What will be cleared and kept, with the clients and agents box. Returns true/false for the box, or null on Cancel. */
  ask(c){return new Promise(res=>{const o=document.createElement('div');o.className='overlay';const nn=(k,one,many)=>`${c[k]} ${c[k]===1?one:many}`;
    o.innerHTML=`<div class="dialog" role="dialog" aria-modal="true" style="max-width:520px"><b style="font-size:18px">Start fresh?</b>
     <div class="muted">For going live when the jobs and numbers so far are only practice. This clears it on <b>every phone and computer and in Google Drive</b>.</div>
     <b style="margin-top:6px;color:var(--bad)">Clears</b>
     <ul style="margin:2px 0 0 18px;padding:0;line-height:1.5"><li>${nn('inspections','inspection','inspections')}${c.arch?` (plus ${c.arch} older one${c.arch===1?'':'s'} kept only in Google Drive)`:''}${c.photos?' and '+nn('photos','photo','photos'):''}</li><li>${nn('jobs','job','jobs')} with their invoices, payments and signed agreements${c.inv?` (${c.inv} invoice number${c.inv===1?'':'s'})`:''}</li>${c.quotes?`<li>${nn('quotes','quote','quotes')}</li>`:''}<li>${c.expenses?nn('expenses','expense, mileage and other income entry','expense, mileage and other income entries'):'Expenses, mileage and other income'}${c.receipts?', '+nn('receipts','receipt','receipts'):''}</li><li>Recently deleted, restore points, the deleted-jobs log and the list of imported statements</li><li>Invoice numbers start over at ${esc(String(bkOf().invStart||1001))}</li></ul>
     <b style="margin-top:6px;color:var(--ok,#2e7d4f)">Keeps</b>
     <div class="muted" style="margin-top:2px">Templates, comments and labels, report design, settings, inspectors and staff, prices and discounts, PINs, Google setup and scripts${c.off?`, and ${nn('off','time off entry','time off entries')} on the schedule`:''}.</div>
     <label class="row" style="gap:10px;align-items:flex-start;min-height:44px;flex-wrap:nowrap;margin-top:8px;border:1px solid var(--line);border-radius:10px;padding:10px"><input type="checkbox" data-fcont style="width:22px;height:22px;flex:none;margin-top:2px"><span class="grow"><b>Also clear saved clients and agents</b><br><span class="muted">${nn('clients','client','clients')} and ${nn('realtors','agent','agents')}. Leave unticked to keep them.</span></span></label>
     <div class="muted" style="margin-top:6px">Next: your delete PIN, then a backup file of everything is saved to this device first, so it can be undone.</div>
     <div class="row"><button class="btn grow" data-x="0">Cancel</button><button class="btn grow danger" data-x="1">Start fresh</button></div></div>`;
    o.addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(!b&&e.target!==o)return;const v=b&&b.dataset.x==='1'?!!o.querySelector('[data-fcont]').checked:null;o.remove();res(v)});
    document.body.appendChild(o)})}
};

/* ---------- Google Calendar: one calendar per inspector, in their color ---------- */
const CAL={
  base:'https://www.googleapis.com/calendar/v3/',
  tz:()=>offTZ(),
  evURL(cal,id){return this.base+'calendars/'+encodeURIComponent(cal)+'/events'+(id?'/'+encodeURIComponent(id):'')},
  /* Make each inspector's calendar once, and keep its name, color and sharing up to date */
  async inspectors(){let ch=false;
    for(const ins of OFF.inspectors){if(!ins.name)continue;
      if(!ins.calId){const tag='fi-ins:'+ins.id;
        const l=await (await OG.api(this.base+'users/me/calendarList?minAccessRole=owner&maxResults=250')).json();
        const ex=(l.items||[]).find(c=>(c.description||'').includes(tag));
        ins.calId=ex?ex.id:(await (await OG.api(this.base+'calendars',{method:'POST',body:JSON.stringify({summary:ins.name+' · Inspections',description:'Field Inspector schedule for '+ins.name+' ('+tag+')',timeZone:this.tz()})})).json()).id;
        ins.calDirty=true;ch=true}
      if(ins.calDirty){
        await OG.api(this.base+'calendars/'+encodeURIComponent(ins.calId),{method:'PATCH',body:JSON.stringify({summary:ins.name+' · Inspections'})});
        await OG.api(this.base+'users/me/calendarList/'+encodeURIComponent(ins.calId)+'?colorRgbFormat=true',{method:'PATCH',body:JSON.stringify({backgroundColor:hex6(ins.color),foregroundColor:inkOn(hex6(ins.color)),selected:true})});
        ins.calDirty=false;ch=true}
      const em=(ins.share||'').trim().toLowerCase();
      if(em&&ins.shared!==em&&/^\S+@\S+\.\S+$/.test(em)){
        await OG.api(this.base+'calendars/'+encodeURIComponent(ins.calId)+'/acl?sendNotifications=true',{method:'POST',body:JSON.stringify({role:'reader',scope:{type:'user',value:em}})});
        ins.shared=em;ch=true}}
    if(ch){await DB.put('settings',OFF,false,true);OS.changed=true}},
  body(j){if(isOff(j)){const ins=inspById(j.insp),days=offSpan(j),last=days[days.length-1],b={summary:`Time off: ${ins?ins.name:'Inspector'}${j.note?' – '+j.note:''}`,description:(j.note?j.note+'\n':'')+'Marked in Field Inspector',transparency:'opaque',extendedProperties:{private:{fiJob:j.id}}};
      const rr=j.rep?(()=>{const d=parseYmd(j.date),n=nthOf(d),bd=['SU','MO','TU','WE','TH','FR','SA'][d.getDay()],u=j.repUntil?`;UNTIL=${j.repUntil.replace(/-/g,'')}${j.allDay?'':'T235959Z'}`:'';
        return [j.rep==='weekly'?`RRULE:FREQ=WEEKLY${u}`:j.rep==='monthly'?`RRULE:FREQ=MONTHLY;BYMONTHDAY=${d.getDate()}${u}`:`RRULE:FREQ=MONTHLY;BYDAY=${n===5?-1:n}${bd}${u}`]})():null;
      if(j.allDay){const e=parseYmd(last);e.setDate(e.getDate()+1);return {...b,start:{date:j.date},end:{date:ymd(e)},...(rr?{recurrence:rr}:{})}}
      return {...b,start:{dateTime:localISO(jobStart(j)),timeZone:this.tz()},end:{dateTime:localISO(jobEnd(j)),timeZone:this.tz()},...(rr?{recurrence:rr}:days.length>1?{recurrence:[`RRULE:FREQ=DAILY;COUNT=${days.length}`]}:{})}}
    if(isWork(j)){const ins=insOf(j);return {summary:'Work: '+workName(j),description:[has(j.rtMiles)&&`Round trip: ${j.rtMiles} mi`,j.notes&&`Notes: ${j.notes}`,ins&&`Inspector: ${ins.name}`,'Booked in Field Inspector'].filter(Boolean).join('\n'),location:addrOf(j),
      start:{dateTime:localISO(jobStart(j)),timeZone:this.tz()},end:{dateTime:localISO(jobEnd(j)),timeZone:this.tz()},extendedProperties:{private:{fiJob:j.id}}}}
    if(isPick(j)){const ins=insOf(j),c=j.client||{};
      const acc=accHead(j);
      return {summary:`${accWarn(j)?'⚠ Access? · ':''}Radon pickup: ${j.address||'(no address)'}${c.name?' ('+c.name+')':''}`,
        description:[acc,'','Pick up the radon monitor.',c.name&&`Client: ${[c.name,c.phone].filter(Boolean).join(' · ')}`,j.notes&&`Notes: ${j.notes}`,ins&&`Inspector${jIns(j).length>1?'s':''}: ${ins.name}`,'Booked in Field Inspector'].filter(Boolean).join('\n'),location:addrOf(j),
        start:{dateTime:localISO(jobStart(j)),timeZone:this.tz()},end:{dateTime:localISO(jobEnd(j)),timeZone:this.tz()},extendedProperties:{private:{fiJob:j.id}}}}
    const ins=insOf(j),c=j.client||{},r=j.realtor||{},p=j.pay||{};
    const svc=jobLines(j).map(x=>`${x.n} ${money(x.v)}`).join(', ');
    const desc=[...jClients(j).map(c=>`Client: ${[c.name,c.phone,c.email].filter(Boolean).join(' · ')}`),...jAgents(j).map(r=>`Agent: ${[r.name,r.company,r.phone,r.email].filter(Boolean).join(' · ')}`),
      EQ.isMold(j)&&'TAKE THE MOLD EQUIPMENT',WSL.line(j)&&`Water and sewer: ${WSL.line(j)}`,svc&&`Services: ${svc}`,has(j.miles)&&`Distance: ${j.miles} mi`,`Total: ${money(jobTotal(j))} · ${p.status==='paid'?'PAID'+(p.method?' ('+p.method+')':''):p.status==='partial'?'PART PAID, '+money(jobDue(j))+' due':'UNPAID'}`,
      j.agree&&j.agree.at?`Agreement signed by ${j.agree.name}`:'Agreement not signed yet',...(j.esignX||[]).map(x=>x.agree?`Agreement also signed by ${x.agree.name}`:`Agreement sent to ${x.name||x.to}, not signed yet`),j.notes&&`Notes: ${j.notes}`,ins&&`Inspector${jIns(j).length>1?'s':''}: ${ins.name}`,'Booked in Field Inspector'].filter(Boolean);
    const acc=accHead(j);
    return {summary:`${j.hold?'HOLD · ':''}${accWarn(j)&&!j.hold?'⚠ Access? · ':''}${j.visit?'Property visit':'Inspection'}: ${j.address||'(no address)'}${cNames(j)?' ('+cNames(j)+')':''}`,description:[acc,'',...desc].join('\n'),location:addrOf(j),
      start:{dateTime:localISO(jobStart(j)),timeZone:this.tz()},end:{dateTime:localISO(jobEnd(j)),timeZone:this.tz()},extendedProperties:{private:{fiJob:j.id}}}},
  /* Extra inspectors on a job each get a copy of the event on their own calendar */
  async pushX(j){const want=j.status!=='cancelled'&&j.date&&!isOff(j)?jIns(j).slice(1).filter(id=>inspById(id)&&inspById(id).calId):[],X=j.evx||{};
    for(const id of Object.keys(X)){const ins=inspById(id);if(!want.includes(id)||!ins||X[id].cal!==ins.calId){await OG.api(this.evURL(X[id].cal,X[id].id),{method:'DELETE',soft:1});delete X[id]}}
    for(const id of want){const cal=inspById(id).calId,bd={...this.body(j),extendedProperties:{private:{fiJob:j.id,fiX:id}}};
      if(X[id]){const r=await OG.api(this.evURL(cal,X[id].id),{method:'PATCH',soft:1,body:JSON.stringify({...bd,status:'confirmed'})});if(r.ok)continue;delete X[id]}
      const e=await (await OG.api(this.evURL(cal),{method:'POST',body:JSON.stringify(bd)})).json();X[id]={cal,id:e.id}}
    if(Object.keys(X).length)j.evx=X;else delete j.evx},
  async push(j){await this.pushX(j);const ins=inspById(isOff(j)?j.insp:jIns(j)[0]),want=j.status!=='cancelled'&&ins&&ins.calId&&j.date;
    if(!want){if(j.ev)await OG.api(this.evURL(j.ev.cal,j.ev.id),{method:'DELETE',soft:1});j.ev=null}
    else{const cal=ins.calId;
      if(j.ev&&j.ev.cal!==cal){const r=await OG.api(this.evURL(j.ev.cal,j.ev.id)+'/move?destination='+encodeURIComponent(cal),{method:'POST',soft:1});j.ev=r.ok?{cal,id:j.ev.id}:null}
      if(j.ev){const r=await OG.api(this.evURL(cal,j.ev.id),{method:'PATCH',soft:1,body:JSON.stringify({...this.body(j),status:'confirmed'})});if(!r.ok)j.ev=null}
      if(!j.ev){const f=await (await OG.api(this.evURL(cal)+'?privateExtendedProperty='+encodeURIComponent('fiJob='+j.id))).json();const ex=(f.items||[])[0];
        if(ex){await OG.api(this.evURL(cal,ex.id),{method:'PATCH',body:JSON.stringify(this.body(j))});j.ev={cal,id:ex.id}}
        else{const e=await (await OG.api(this.evURL(cal),{method:'POST',body:JSON.stringify(this.body(j))})).json();j.ev={cal,id:e.id}}}}
    /* deleted while the event was being sent: don't bring it back, take the event off again. Changed meanwhile: DB.put combines both, and it goes out again */
    if(!(await DB.get('jobs',j.id))){dropEvents(j);return}
    j.calDirty=false;await DB.put('jobs',j,false,true)},
  async flush(){let n=0;for(const j of await DB.all('jobs'))if(j.calDirty){const ins=inspById(isOff(j)?j.insp:jIns(j)[0]);if(ins&&!ins.calId&&j.status!=='cancelled')continue;await this.push(j);n++}if(n)OS.changed=true;return n},
  /* Bring back changes made in Google Calendar: a job dragged to a new time or calendar, or deleted */
  async pull(){const seen=new Map();
    for(const ins of OFF.inspectors){if(!ins.calId)continue;const k='opull_'+ins.calId,since=+localGet(k)||0,t0=Date.now();let pt='';
      do{const u=this.evURL(ins.calId)+'?showDeleted=true&maxResults=250&singleEvents=true'+(since?'&updatedMin='+encodeURIComponent(new Date(since-120000).toISOString()):'&timeMin='+encodeURIComponent(new Date(Date.now()-120*864e5).toISOString()))+(pt?'&pageToken='+encodeURIComponent(pt):'');
        const r=await OG.api(u,{soft:1});if(!r.ok){if(r.status===404){ins.calId='';ins.shared='';await DB.put('settings',OFF,false,true)}break}
        const j=await r.json();for(const ev of j.items||[]){const pv=ev.extendedProperties&&ev.extendedProperties.private,id=pv&&pv.fiJob;if(!id||pv.fiX)continue;
          const prev=seen.get(id);if(!prev||(prev.ev.status==='cancelled'&&ev.status!=='cancelled'))seen.set(id,{ev,ins})}
        pt=j.nextPageToken}while(pt);
      localSet(k,String(t0))}
    for(const [id,{ev,ins}] of seen){const j=await DB.get('jobs',id);if(!j||isOff(j))continue;if((Date.parse(ev.updated)||0)<=(j._u||0)+3000)continue;
      const o0=JSON.parse(JSON.stringify(j));
      if(ev.status==='cancelled'){if(j.ev&&j.ev.id===ev.id&&j.ev.cal===ins.calId&&j.status!=='cancelled'){j.status='cancelled';jLog(o0,j,'Google Calendar');j.ev=null;if(j.evx)j.calDirty=true;await DB.put('jobs',j,false,true);OS.changed=true}continue}
      const s=new Date(ev.start.dateTime||ev.start.date+'T09:00:00'),e=new Date(ev.end.dateTime||ev.end.date+'T12:00:00');
      const was=jIns(j),when0=j.date+j.start,W=ev.start.dateTime?tzWall(s):{date:ymd(s),time:`${pad2(s.getHours())}:${pad2(s.getMinutes())}`};Object.assign(j,{date:W.date,start:W.time,dur:Math.max(15,Math.round((e-s)/6e4)),insp:ins.id,ev:{cal:ins.calId,id:ev.id},status:'booked'});
      if(was.length>1)j.insps=[ins.id,...was.filter(x=>x!==ins.id)];else delete j.insps;
      if(isPick(j)&&when0!==j.date+j.start)j.auto=false;accStamp(o0,j);if(accMoved(j))j.calDirty=true;/* its text still says confirmed */jLog(o0,j,'Google Calendar');
      await DB.put('jobs',j,false,true);OS.changed=true;if(isJob(j)&&when0!==j.date+j.start)await syncPickup(j,true)}}
};

/* ---------- Google Maps: driving miles from the office ---------- */
async function driveMiles(dest){
  if(!(OFF.mapsKey||'').trim())throw new Error('Add the Google Maps key in More > Booking and prices first, or type the miles.');
  if(!OFF.address)throw new Error('Add the office address in Office settings first.');
  return route(OFF.address,dest)}
async function route(from,dest){const key=(OFF.mapsKey||'').trim();if(!key)throw new Error('Add the Google Maps key in More > Booking and prices first.');
  if(!navigator.onLine)throw new Error('No signal. Type the miles for now.');
  const r=await fetchT('https://routes.googleapis.com/directions/v2:computeRoutes',{method:'POST',headers:{'Content-Type':'application/json','X-Goog-Api-Key':key,'X-Goog-FieldMask':'routes.distanceMeters,routes.duration'},
    body:JSON.stringify({origin:{address:from},destination:{address:dest},travelMode:'DRIVE',units:'IMPERIAL'})});
  let j={};try{j=await r.json()}catch(e){}
  if(!r.ok)throw new Error('Google Maps: '+((j.error&&j.error.message)||'error '+r.status));
  const rt=j.routes&&j.routes[0];if(!rt||rt.distanceMeters==null)throw new Error('Google Maps could not find a driving route to that address.');
  return {miles:Math.round(rt.distanceMeters/1609.344*10)/10,mins:Math.round((parseInt(rt.duration)||0)/60)}}
/* Drive time between two jobs, from Google Maps when there is a key. Remembered on this device so each pair is asked once. */
const DT=(()=>{try{return JSON.parse(localGet('dtime')||'{}')||{}}catch(e){return {}}})(),dtTried=new Set();
const dtKey=(a,b)=>(a+'|'+b).toLowerCase().replace(/\s+/g,' ').trim();
function dtGet(a,b){if(!a||!b)return null;if(a.trim().toLowerCase()===b.trim().toLowerCase())return 0;const v=DT[dtKey(a,b)]||DT[dtKey(b,a)];return v?v.mins:null}
async function dtFetch(a,b){const k=dtKey(a,b);if(dtTried.has(k)||!(OFF.mapsKey||'').trim()||!navigator.onLine||EMBEDDED)return false;dtTried.add(k);
  try{const r=await route(a,b);DT[k]={mins:r.mins,miles:r.miles,at:Date.now()};localSet('dtime',JSON.stringify(DT));return true}catch(e){return false}}
const bufMin=()=>has(OFF.buffer)?Math.max(0,+OFF.buffer):15;
/* Too little time between one job and the next for the same inspector: drive time plus the buffer from Office settings */
/* The visit just before and just after this one for the same inspector, that day */
function nearVisits(j,all){const ids=jIns(j);if(!ids.length||!j.date||j.status==='cancelled'||isOff(j))return [];const a=jobStart(j),b=jobEnd(j);
  const same=all.filter(x=>x.id!==j.id&&!isOff(x)&&x.status!=='cancelled'&&x.date===j.date&&jIns(x).some(y=>ids.includes(y)));
  const prev=same.filter(x=>jobEnd(x)<=a).sort((p,q)=>jobEnd(q)-jobEnd(p))[0],next=same.filter(x=>jobStart(x)>=b).sort((p,q)=>jobStart(p)-jobStart(q))[0];
  return [[prev,j],[j,next]].filter(x=>x[0]&&x[1]).map(([from,to])=>({from,to,who:jIns(from===j?to:from).filter(y=>ids.includes(y))}))}
function tightGaps(j,all){const out=[];
  for(const v of nearVisits(j,all)){const gap=Math.round((jobStart(v.to)-jobEnd(v.from))/6e4),drive=dtGet(addrOf(v.from),addrOf(v.to)),need=(drive||0)+bufMin();
    if(gap<need)out.push({...v,gap,drive,need})}
  return out}
const visitName=j=>isWork(j)?workName(j):isPick(j)?'the radon pickup at '+(j.address||'(no address)'):(j.address||'(no address)');
function gapText(g){const buf=bufMin();
  return `${g.who.map(y=>(inspById(y)||{}).name||'Inspector').join(' & ')}: ${g.gap>0?'only '+durText(g.gap):'no time'} between ${visitName(g.from)} (ends ${endT(g.from)}) and ${visitName(g.to)} (starts ${t12(g.to.start)}). `+
    (g.drive!=null?`The drive is about ${durText(g.drive)}${buf?`, plus your ${buf} min buffer`:''}.`:`Your buffer is ${buf} min${(OFF.mapsKey||'').trim()?'':'. Add a Google Maps key in More > Booking and prices to count the drive too'}.`)}
/* Double bookings on a set of days: two visits of the same inspector that overlap, one per pair, the earlier first. Same rule as clashes() on the job screen; time off is not counted here. */
function dayOver(list){const l=[...new Map(list.map(j=>[j.id,j])).values()].filter(j=>!isOff(j)&&j.status!=='cancelled'&&j.date&&jIns(j).length).sort((a,b)=>jobStart(a)-jobStart(b)||(a.id<b.id?-1:1)),out=[];
  l.forEach((a,i)=>{for(const b of l.slice(i+1)){if(b.date!==a.date||jobStart(b)>=jobEnd(a))break;const who=jIns(a).filter(y=>jIns(b).includes(y));if(who.length)out.push({from:a,to:b,who,over:true})}});return out}
const overText=g=>{const v=j=>`${j.hold?'the hold at ':''}${visitName(j)} (${t12(j.start)}–${endT(j)})`;
  return `${g.who.map(y=>(inspById(y)||{}).name||'Inspector').join(' & ')}: ${v(g.from)} and ${v(g.to)} overlap.`};
/* Every tight spot on a set of days, one per pair of visits */
function dayTight(list){const out=[],seen=new Set();for(const j of list)for(const g of tightGaps(j,list)){const k=g.from.id+'>'+g.to.id;if(!seen.has(k)){seen.add(k);out.push(g)}}return out}

