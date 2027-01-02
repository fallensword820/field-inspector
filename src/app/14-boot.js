/* ---------- Boot ---------- */
async function seedExample(tpl){
  const sec=tpl.sections.map(s=>newSection(s));
  const bi=sec.findIndex(s=>s.name==='Bathroom');sec[bi].name='Bathroom 1';sec.splice(bi+1,0,newSection(tpl.sections.find(s=>s.name==='Bathroom'),'Bathroom 2'));
  const KC={S:'green',M:'orange',D:'red'};const set=(si,ii,r,n='',color='',hl='')=>{if(KC[r]){if(!n&&r==='S')n='Functional at the time of inspection.';color=color||KC[r];r=''}Object.assign(sec[si].items[ii],{rating:r,picked:n?[{id:uid(),text:n,color,hl}]:[]})};
  set(0,0,'M','Soil slopes toward the house at the northeast corner. Regrade so water drains away from the foundation.');
  set(0,1,'S');sec[0].items[1].mat=['Asphalt'];set(0,2,'S');set(0,3,'NP');
  set(1,0,'D','Several asphalt shingles lifted and creased on the south slope. Have a licensed roofer repair.','red','yellow');
  set(1,1,'S');set(1,2,'M','Gutters full of debris. Clean and confirm downspouts discharge at least 4 ft from the foundation.');
  set(5,1,'S');set(5,6,'D','No GFCI protection at the kitchen counter outlets left of the sink.','red');
  await DB.put('inspections',{id:'ex-'+uid(),example:true,templateName:tpl.name,library:JSON.parse(JSON.stringify(tpl.sections)),notes:'Example inspection to show how the app works. Delete it anytime.',
    info:{address:'1450 County Road 12 (example)',city:'Millbrook, OH 44000',client:'Sample Client',date:today(),time:'9:00 AM',inspector:'',weather:'Overcast',temp:'32–50°F',type:'Single family',foundation:'Basement',utilities:'All on',yearBuilt:'1978',sqft:'1850',occupancy:'Occupied',present:'Buyer'},
    sections:sec,createdAt:Date.now(),updatedAt:Date.now()});
}
/* PIN login (Jacob 2026-12-17). Once anyone has a personal PIN (Office settings > PIN login), every device asks for a PIN when the app opens,
   and the PIN decides who the device is (that person's role and calendar). The device stays logged in until "Log out", until that person's PIN changes, or until an owner or manager logs them out (FLOG).
   Until anyone has a personal PIN, the old office PIN below is used, asked once per device.
   Wrong PINs: after 5 tries the screen waits 30 s, doubling each time (up to 15 min). */
const PIN_HASH='72f00fc45a558eb516abf0b10776799b81c0cdb2fc1aa44aa207d947680e02f4';
async function pinHash(p){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('field-inspector:'+p));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
const pinPeople=()=>{try{return people2().filter(x=>x.pinH)}catch(e){return []}};
const pinMode=()=>pinPeople().length>0;
/* Is this device logged in as someone whose PIN is still the same? */
function pinSession(){const id=localGet('pinwho'),h=localGet('pinok2');const x=id&&pinPeople().find(p=>p.id===id);return x&&h===x.pinH&&FLOG.at(id)<=(+localGet('pinmk')||0)?x:null}
function pinLoginAs(x){localSet('pinwho',x.id);localSet('pinok2',x.pinH);localSet('pinmk',String(FLOG.at(x.id)));if(x.kind==='insp'){localSet('myinsp',x.id);localSet('mestaff','')}else localSet('mestaff',x.id)}
function pinLogout(){localSet('pinwho','');localSet('pinok2','');location.reload()}
const PINWAIT={get(){try{return JSON.parse(localGet('pinfail')||'{}')}catch(e){return {}}},
  left(){const f=this.get();return Math.max(0,Math.ceil(((f.until||0)-Date.now())/1000))},
  fail(){const f=this.get();f.n=(f.n||0)+1;if(f.n>=5&&f.n%5===0)f.until=Date.now()+Math.min(900,30*2**(f.n/5-1))*1000;localSet('pinfail',JSON.stringify(f))},
  ok(){localSet('pinfail','')}};
async function pinGate(){if(!(window.crypto&&crypto.subtle))return;
  try{await DB.open();const of=await DB.get('settings','office');if(of)loadOff(of);await LK.load();await FLOG.load()}catch(e){}
  const per=pinMode();
  if(per){const x=pinSession();if(x){pinLoginAs(x);return}}
  else if(localGet('pinok')===PIN_HASH)return;
  return pinForm(per,per?FLOG.why():'')}
const pinNew=()=>{try{return !people2().length}catch(e){return false}};
const pinWhich=(o,L)=>new Promise(res=>{const d=document.createElement('div');d.className='list';d.innerHTML=`<div class="muted">Two people have this PIN. Which one are you? Ask the owner or a manager to change one.</div>${L.map(x=>`<button type="button" class="btn block" data-two="${esc(x.id)}">${esc(x.name||'(no name)')}</button>`).join('')}`;
  d.onclick=e=>{const b=e.target.closest('[data-two]');if(b){d.remove();res(L.find(x=>x.id===b.dataset.two))}};o.querySelector('form').replaceChildren(d)});
/* The PIN screen. Resolves with the person who logged in. */
function pinForm(per,note=''){return new Promise(res=>{const o=document.createElement('div');o.className='overlay pinlogin';o.dataset.lock='1';o.style.background='var(--bg,#eef1f4)';
    o.innerHTML=`<form class="dialog" style="max-width:340px;text-align:center" autocomplete="off"><div style="font-size:34px">&#128274;</div><b style="font-size:18px">Field Inspector</b>${note?`<div class="pinnote" role="status">${esc(note)}</div>`:''}
     <div class="muted">${per?'Enter your PIN. It opens the app as you on this device.':'Enter the office PIN to use the app on this device. You only need it once here.'}</div>
     <input id="pin_in" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="12" autocomplete="off" aria-label="PIN" style="text-align:center;font-size:26px;letter-spacing:8px">
     <div id="pin_err" class="muted" style="color:var(--bad);min-height:1.2em" role="alert"></div><button class="btn primary block">Log in</button><button type="button" class="btn block" data-forgot>Forgot PIN?</button>
     ${per?'<div class="muted" style="margin-top:8px">No PIN yet? The owner or a manager can set one in More > Company and people > PIN login.</div>':pinNew()?'<div class="muted" style="margin-top:8px">New device? Use the office PIN first. Once Google is connected, it asks who you are.</div>':''}</form>`;
    document.body.appendChild(o);const i=o.querySelector('#pin_in'),er=o.querySelector('#pin_err'),btn=o.querySelector('button');setTimeout(()=>i.focus(),50);
    /* Forgot PIN? (06c): the company Google account sets a new one, or brings over the newest PINs */
    const hi=who=>{pinLoginAs(who);o.remove();res(who);setTimeout(()=>{try{toast('Hi '+(who.name||''))}catch(e){}},600)};
    o.querySelector('[data-forgot]').onclick=async()=>{const r=await PRST.open('login',true);if(!r){i.focus();return}
      if(r.who)return hi(r.who);if(r.open){PINWAIT.ok();localSet('pinok',PIN_HASH);o.remove();res();return}
      const p=pinForm(pinMode(),pinMode()?'This device has the newest PINs now. Enter your PIN.':'');o.remove();res(await p)};
    let tm=null;const wait=()=>{clearInterval(tm);const t=()=>{const l=PINWAIT.left();btn.disabled=l>0;i.disabled=l>0;er.textContent=l>0?`Too many wrong PINs. Try again in ${l>60?Math.ceil(l/60)+' min':l+' s'}.`:'';if(!l){clearInterval(tm);i.focus()}};t();if(PINWAIT.left())tm=setInterval(t,1000)};wait();
    o.querySelector('form').onsubmit=async e=>{e.preventDefault();if(PINWAIT.left())return wait();const v=i.value.trim();i.value='';
      if(per){const L=[];for(const x of pinPeople())if(await personPinHash(x.id,v)===x.pinH)L.push(x);
        /* two devices without signal can give two people the same PIN: ask which one */
        const who=L.length>1?await pinWhich(o,L):L[0];
        if(who){PINWAIT.ok();try{await FLOG.load()}catch(e){}hi(who);return}}
      else if(await pinHash(v)===PIN_HASH){PINWAIT.ok();localSet('pinok',PIN_HASH);o.remove();res();return}
      PINWAIT.fail();er.textContent='Wrong PIN. Try again.';wait();i.focus()}})}
(async()=>{
  await pinGate();
  TSIZE.apply();
  await DB.open();
  if(DB.failed)SAVEERR.bar();
  WIN.start();
  /* Opening speed (Jacob 2027-01-02: white screen of 2.5 s when reopening): until the first render() below, read only what that screen needs.
     Never read every inspection, photo or settings record here; do that after the first screen (BIN.purge at the bottom). Test: tests/open-speed.mjs */
  PERSIST.check().then(()=>{if(PLACE.on&&S.view==='home'&&PERSIST.state==='no')rerender()});SPACE.check().then(()=>{if(PLACE.on&&S.view==='home'&&SPACE.pct()>=80)rerender()});
  try{const st=await DB.get('settings','fieldopts');if(st&&st.map)FOPTS=st.map}catch(e){}
  try{const rs=await DB.get('settings','report');if(rs)Object.assign(REP,rs)}catch(e){}
  try{const of=await DB.get('settings','office');if(of)loadOff(of);await LK.load()}catch(e){}
  try{const pl=await DB.get('settings','palette');if(pl)palLoad(pl)}catch(e){}
  let tpls=0;try{tpls=DB.db?await DB.run('templates','readonly',o=>o.count()):DB.mem.templates.size}catch(e){}
  let fresh=false;if(!tpls){await DB.put('templates',{...makeStdTemplate(),_u:1},true);fresh=true}
  if(!localGet('pd-added')){try{if(!(await DB.get('templates','tpl-predrywall')))await DB.put('templates',{...makePreDrywallTemplate(),_u:1},true)}catch(e){}localSet('pd-added','1')}
  if(!localGet('re-added')){try{if(!(await DB.get('templates',RE_TPL)))await DB.put('templates',{...makeReinspTemplate(),_u:1},true)}catch(e){}localSet('re-added','1')}
  if(!localGet('master-added')){try{if(!(await DB.get('templates','tpl-master')))await DB.put('templates',{...makeMasterTemplate(),_u:1},true)}catch(e){}localSet('master-added','1')}
  try{await masterCmtPatch()}catch(e){}
  masterFilePatch().catch(e=>console.warn('master comments',e)).then(()=>masterPanelPatch()).then(()=>masterRoofPatch()).then(()=>masterTypePatch()).then(()=>masterPanelCondPatch()).then(()=>masterSecPhPatch()).then(()=>masterDeckNotePatch()).then(()=>masterTidyPatch()).then(()=>masterAgePatch()).catch(e=>console.warn('main panel rows',e));
  await refreshMLbl();
  if(!localGet('wdi-added')){try{if(!(await DB.get('templates','tpl-wdi')))await DB.put('templates',{...makeWdiTemplate(),_u:1},true)}catch(e){}localSet('wdi-added','1')}
  if(!localGet('wdi-obsdef')){try{const t=await DB.get('templates','tpl-wdi');if(t){let ch=false;for(const x of t.sections)for(const it of x.items)if(/^O:/.test(it.npma||'')&&!it.defMat){it.defMat=wdiDefMat(it.npma.slice(2));ch=true}if(ch)await DB.put('templates',t,true)}}catch(e){}localSet('wdi-obsdef','1')}
  if(!localGet('radon-added')){try{if(!(await DB.get('templates','tpl-radon')))await DB.put('templates',{...makeRadonTemplate(),_u:1},true)}catch(e){}localSet('radon-added','1')}
  if(!localGet('sep-added')){try{if(!(await DB.get('templates','tpl-septic')))await DB.put('templates',{...makeSepticTemplate(),_u:1},true)}catch(e){}localSet('sep-added','1')}
  if(!localGet('pd-links')){try{const t=await DB.get('templates','tpl-predrywall');if(t){let ch=false;for(const x of t.sections)if(!x.links&&PD_LINKS[x.name]){x.links=pdLinks(x.name);ch=true}if(ch)await DB.put('templates',t,true)}}catch(e){}localSet('pd-links','1')}
  await addBuiltinRefs();
  if(openSched()&&viewOK('sched')){S.stack=[{view:'home',sec:0}];S.view='sched'}
  tstClean().catch(()=>{});
  if(fresh&&!localGet('seeded')){await seedExample(await DB.get('templates','tpl-standard'));localSet('seeded','1')}
  const shots=await SHOTS.back().catch(()=>0),kept=await PLACE.back().catch(e=>{console.warn('place',e);return false});PLACE.on=true;
  render().then(()=>{if(kept)PLACE.land();if(shots)toast(`${shots} photo${shots>1?'s':''} from the camera put back in the inspection`)});
  OFFR.start();setTimeout(()=>BIN.purge().catch(()=>{}),6000);
  if(Sync.on())Sync.countWaiting().then(n=>{if(n&&S.view==='home')rerender()});
  addEventListener('online',()=>{Sync.show();Sync.soon(1500)});addEventListener('online',()=>setTimeout(()=>RPT.flush(),4000));addEventListener('online',()=>setTimeout(()=>ESIGN.flushWait(),5000));setTimeout(()=>ESIGN.flushWait(),9000);setInterval(()=>ESIGN.flushWait(),180000);setTimeout(()=>RPT.flush(),8000);setInterval(()=>RPT.flush(),180000);addEventListener('offline',()=>Sync.show());
  if(!EMBEDDED){setTimeout(bkTick,4000);setTimeout(()=>LIB.compact().then(()=>LIB.sweepSoon()),20000);setTimeout(()=>THUMB.fill().catch(e=>console.warn('thumbnails',e)),12000);setInterval(bkTick,60e3);addEventListener('visibilitychange',()=>{if(document.hidden)SNAP.auto(true)});if(Sync.on()){Sync.loadGIS().catch(()=>{});setTimeout(()=>Sync.run(),OG.on()?300:0)}setInterval(()=>Sync.run(),300000);
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')Sync.soon(1500)})
    if(OG.on()){Sync.loadGIS().catch(()=>{});OS.run()}setInterval(()=>OS.run(),120000);setInterval(()=>{if(!OG.on())ESIGN.poll().then(n=>{if(n&&['sched','home'].includes(S.view))rerender()}).catch(()=>{})},120000);addEventListener('online',()=>OS.soon(1500));addEventListener('offline',()=>OS.show());
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')OS.soon(1500)})}
})();
})();
