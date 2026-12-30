/* ---------- Forgot PIN? (Jacob 2026-12-29) ----------
   Whoever can sign in to the company Google account can set a new login PIN for an owner or manager, or a new delete PIN. Needs signal once.
   - Works on the PIN screen too, where the app has not started and does not sync: after the sign-in it first fetches the newest office settings
     (people and PINs) and force log outs, so a PIN that was changed on another device also reaches a device that was closed while logged out.
   - Which account counts as the company's: the one this device is connected to (oacct). If it is not connected to any, the account has to hold this
     company's own office file, and when this device already lists people, that file must name at least one of the same people.
   - A device last used by someone who is not an owner or manager only gets the newest PINs: its browser may still be signed in to the company
     account, and Google then asks for no password.
   - Nothing on the device is deleted. A device that is not connected to Google stays that way (the new PIN then works only there). A device with
     no people yet, like a new phone, is connected, the same as tapping Connect.
   - The PIN list (VAULT) is locked with the forgotten PIN: see VAULT.lost.
   Each reset is noted in OFF.pinResets and shows in the PIN login card.
   The test version only pretends to ask Google (src/beta-seed.js). */
const PRST={
  boss:()=>{const B=people2().filter(x=>VAULT.boss(x));return B.length?B:people2().filter(x=>x.kind==='insp')},   // nobody is owner or manager yet: the inspectors
  here(){const me=mePerson();return !me||this.boss().some(x=>x.id===me.id)},
  prep:()=>Sync.loadGIS(),
  not:em=>`${em} is not this company's Google account. Nothing was changed. Try again and pick the company account${OG.acct()?', '+OG.acct():''}.`,
  /* The two office files that matter here, straight from Google Drive */
  async pull(t){const get=async u=>{const r=await fetchT('https://www.googleapis.com/drive/v3/files'+u,{headers:{Authorization:'Bearer '+t}});if(!r.ok)throw new Error('Google Drive did not answer. Try again in a moment.');return r},
      N={'o/settings/office':null,'o/deleted.json':null},q=encodeURIComponent(Object.keys(N).map(n=>`name = '${n}'`).join(' or '));
    for(const f of (await (await get('?spaces=appDataFolder&pageSize=100&fields=files(id,name,appProperties)&q='+q)).json()).files||[]){const u=+((f.appProperties||{}).u)||0;if(f.name in N&&!(N[f.name]&&N[f.name].u>=u))N[f.name]={id:f.id,u}}
    const read=async f=>{if(!f)return null;const x=await (await get('/'+f.id+'?alt=media')).text();try{return JSON.parse(x)}catch(e){return null}};
    const o=N['o/settings/office'],office=await read(o);return {office:office&&recOK('settings',office,'office')?office:null,u:o?o.u:0,out:await read(N['o/deleted.json'])||{}}},
  /* From a tap: Google's window, then the checks. Throws a plain reason when it is not the company account. */
  async check(){const want=OG.acct().toLowerCase(),r=await OG.grant(want,'select_account'),t=r.access_token,em=await OG.whoIs(t),drop=()=>{try{google.accounts.oauth2.revoke(t,()=>{})}catch(e){}};
    if(!em)throw new Error('Could not check which Google account that was. Try again with better signal.');
    if(want&&em!==want){drop();throw new Error(this.not(em))}
    const g=await this.pull(t),mine=new Set(people2().map(x=>x.id)),fresh=!mine.size;
    if(!want){const L=g.office?[...(g.office.inspectors||[]),...(g.office.staff||[])]:[];
      if(!g.office||(!fresh&&!L.some(x=>x&&mine.has(x.id)))){drop();throw new Error(this.not(em))}}
    if(!want&&!fresh)return;
    OG.keep(r,em);
    const cur=await DB.get('settings','office');
    if(g.office&&(!cur||fresh||(+cur._u||0)<g.u)){g.office._u=g.u;await DB.put('settings',g.office,true);loadOff(g.office)}
    const T=(await DB.get('settings','_otomb'))||{id:'_otomb',map:{}};let ch=false;for(const [k,v] of Object.entries(g.out))if(k.startsWith(FLOG.K)&&!(T.map[k]>=v)){T.map[k]=v;ch=true}
    if(ch)await DB.put('settings',T,true);await FLOG.load()},
  note(what,id){OFF.pinResets=[...(OFF.pinResets||[]),{t:Date.now(),what,id:id||'',d:devLabel()}].slice(-10)},
  notes(){const L=(OFF.pinResets||[]).filter(r=>Date.now()-r.t<30*864e5).slice(-3).reverse();
    return L.map(r=>`<div class="pinnote">${r.what==='del'?'The delete PIN':esc(((people2().find(x=>x.id===r.id)||{}).name||'Someone'))+"'s PIN"} was reset with Google on ${esc(r.d||'a device')}, ${esc(new Date(r.t).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}))}.</div>`).join('')},
  async setLogin(id,pin,screen){const x=VAULT.rec(id);if(!x)throw new Error('That person is no longer in the list.');
    for(const p of people2())if(p.id!==id&&p.pinH&&await personPinHash(p.id,pin)===p.pinH)throw new Error('Someone else already has that PIN. Pick another.');
    const me=mePerson(),first=!pinMode();x.pinH=await personPinHash(id,pin);this.note('login',id);
    if(first)OFF.pinVault={wraps:{}};
    if(VAULT.key&&!first){await VAULT.setPin(x,pin);await VAULT.refresh()}else await VAULT.lost(x,pin);
    await saveOff();const who=people2().find(p=>p.id===id);if(screen||(me&&me.id===id))pinLoginAs(who);PINWAIT.ok();return who},
  async setDel(pin){REP.delPin=await delHash(pin);await saveRepNow();this.note('del');await saveOff()},
  /* The box. kind 'login' or 'del'; screen = on the PIN screen. Resolves with {who}, {del}, {open} (company account, but nobody has a PIN), {again} (newest PINs are here) or null. */
  open(kind,screen){return new Promise(res=>{const o=document.createElement('div');o.className='overlay pinreset'+(screen?' pinscr':'');o.dataset.lock='1';let checked=false;
    const end=v=>{removeEventListener('online',net);o.remove();res(v||(checked&&screen?{again:true}:null))};
    const draw=(title,html,back='Cancel')=>{o.innerHTML=`<form class="dialog" role="dialog" aria-modal="true" aria-labelledby="prst_t" autocomplete="off"><h2 id="prst_t" tabindex="-1">${esc(title)}</h2>${html}<div class="prsterr" role="alert"></div>${back?`<button type="button" class="btn block" data-back>${esc(back)}</button>`:''}</form>`;
      const b=o.querySelector('[data-back]');if(b)b.onclick=()=>end();o.querySelector('form').onsubmit=e=>e.preventDefault();o.querySelector('h2').focus()};
    const err=m=>{o.querySelector('.prsterr').textContent=m||''};
    const start=(why='')=>{draw(kind==='del'?'Forgot the delete PIN?':'Forgot your PIN?',`<div>Sign in with the company Google account${OG.acct()?` (<b>${esc(OG.acct())}</b>)`:''}. Then you can choose a new ${kind==='del'?'delete PIN':'PIN for the owner or a manager'}.</div>
       <div class="muted">Nothing on this device is deleted, and work that is not synced yet stays here. ${kind==='del'?'':'Everyone else gets a new PIN from the owner or a manager. '}You need signal for this.</div><button type="button" class="btn primary block" data-go disabled>Getting Google ready…</button>`);
      if(why)err(why);ready()};
    /* Google's window has to open right at the tap, so its script is loaded before the button works */
    const ready=async()=>{const b=o.querySelector('[data-go]');if(!b)return;if(!navigator.onLine){b.disabled=true;b.textContent='No signal';return}
      b.disabled=true;b.textContent='Getting Google ready…';let bad='';try{await this.prep()}catch(e){bad=e.message}
      if(!b.isConnected)return;b.disabled=false;b.textContent=bad?'Try again':'Sign in with Google';if(bad)err(bad);b.onclick=bad?()=>{err('');ready()}:go};
    const net=()=>ready();
    const go=async()=>{const b=o.querySelector('[data-go]');b.disabled=true;b.textContent='Checking…';err('');
      try{await this.check()}catch(e){if(o.isConnected)start(e.message);return}
      if(!o.isConnected)return;checked=true;
      if(kind==='del')return newPin('Choose a new delete PIN','You need it to delete an inspection, a booked job or a template, on every device.',async v=>{await this.setDel(v);end({del:true})});
      if(screen&&!pinMode())return end({open:true});
      if(!this.here())return draw('Reset it on another device',`<div>${esc(mePerson().name||'Someone else')} used this device last, so the owner's and managers' PINs can't be reset on it. Use a phone or computer of the owner or a manager.</div>${screen?'<div class="muted">This device now has the newest PINs. If you were given a new one, it works here.</div>':''}`,screen?'Enter a PIN':'Close');
      const L=this.boss();draw('Whose PIN do you want to reset?',`<div class="list">${L.map(x=>`<button type="button" class="li" data-who="${esc(x.id)}"><span class="grow"><b>${esc(x.name||'(no name)')}</b><br><span class="muted">${esc(roleLbl(personRole(x)))}</span></span><span class="whobtn">New PIN</span></button>`).join('')}</div>`,screen?'I know my PIN':'Cancel');
      for(const b of o.querySelectorAll('[data-who]'))b.onclick=()=>{const x=L.find(p=>p.id===b.dataset.who);newPin(`New PIN for ${x.name||'this person'}`,`The old PIN stops working, and ${x.name||'this person'} is logged out on other devices once they sync.${OG.on()||PRST.pretend?'':' This device is not connected to Google, so the new PIN works only here until it is.'}`,async v=>{const who=await this.setLogin(x.id,v,screen);end({who})})}};
    const newPin=(title,msg,save)=>{draw(title,`<div class="muted">${esc(msg)}</div><label class="f">New PIN, 4 to 12 digits<input type="password" inputmode="numeric" pattern="[0-9]*" maxlength="12" autocomplete="off" data-n1></label><label class="f">Type it again<input type="password" inputmode="numeric" pattern="[0-9]*" maxlength="12" autocomplete="off" data-n2></label><button class="btn primary block">Save new PIN</button>`);
      const a=o.querySelector('[data-n1]'),b=o.querySelector('[data-n2]'),s=o.querySelector('.btn.primary');a.focus();
      o.querySelector('form').onsubmit=async e=>{e.preventDefault();if(s.disabled)return;const v=a.value.trim();if(!/^\d{4,12}$/.test(v)){err('Use 4 to 12 digits.');a.focus();return}
        if(v!==b.value.trim()){err(b.value?'The two PINs are not the same.':'Type the new PIN again in the second box.');b.value='';b.focus();return}
        s.disabled=true;try{await save(v)}catch(x){s.disabled=false;err(x.message||String(x))}}};
    addEventListener('online',net);document.body.appendChild(o);start()})},
  /* Inside the app: the buttons in PIN login and Delete PIN, and "Forgot PIN?" in the boxes that ask for one */
  async app(kind){if(!canSetPins()){toast('Only the owner or a manager can reset this PIN.');return}
    const r=await this.open(kind);if(!r)return;toast(r.del?'New delete PIN saved':`New PIN saved for ${r.who.name||'this person'}`);if(!isDirty())await rerender()}
};
