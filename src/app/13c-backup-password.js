/* ---------- Password on backup files (Jacob 2026-12-26, optional) ----------
   With a password set on this device (More > Data and safety > Backups), every backup file saved from it is locked (AES-256-GCM, key made
   from the password with PBKDF2). A locked file is one header line of plain JSON (no client data), then the normal backup file in encrypted
   pieces of 4 MB. Each piece is tied to its place and to the header, so a cut-off, changed or mixed-up file is noticed.
   Opening gives back a file-like object that is unlocked piece by piece while it is read, so restore and check read it like any backup
   file, however big. Files without a password open as before.
   The password itself is never stored: settings _bkpw holds a key that can't be read out, on this device only (ids with _ are never synced
   or backed up). It is what lets this device save and open its own files without asking. There is no way back in without the password.
   Not locked: the automatic backup folder on a PC and the Google Drive backup, which run without anyone typing a password. */
const BKPW={FORMAT:'field-inspector/backup-locked',ITER:600000,SIZE:4194304,MIN:8,
  enc:s=>new TextEncoder().encode(s),
  b64:u=>btoa(String.fromCharCode(...u)),
  un64:s=>Uint8Array.from(atob(String(s||'')),c=>c.charCodeAt(0)),
  async saved(){const r=await DB.get('settings','_bkpw');return r&&r.key||null},
  base(pw){return crypto.subtle.importKey('raw',this.enc(String(pw).normalize('NFKC')),'PBKDF2',false,['deriveKey'])},
  /* every file has its own random salt, so its own key; the piece number can then be the nonce */
  fileKey(base,salt,iter){return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:iter},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])},
  gcm(n,head){const iv=new Uint8Array(12);new DataView(iv.buffer).setUint32(8,n);return {name:'AES-GCM',iv,additionalData:this.enc(head)}},
  CHK:0xffffffff,
  async lock(blob,base){const salt=crypto.getRandomValues(new Uint8Array(16)),k=await this.fileKey(base,salt,this.ITER);
    const h={format:this.FORMAT,version:1,exportedAt:new Date().toISOString(),iter:this.ITER,salt:this.b64(salt),size:this.SIZE,bytes:blob.size},head=JSON.stringify(h);
    const chk=this.b64(new Uint8Array(await crypto.subtle.encrypt(this.gcm(this.CHK,head),k,this.enc('ok'))));
    let parts=[JSON.stringify({...h,chk})+'\n'];
    for(let n=0;n*this.SIZE<blob.size;n++){parts.push(await crypto.subtle.encrypt(this.gcm(n,head),k,await blob.slice(n*this.SIZE,(n+1)*this.SIZE).arrayBuffer()));if(n%4===3)parts=[new Blob(parts)]}
    return new Blob(parts,{type:'application/json'})},
  /* For whatever saves a backup file: locks it when a password is set. tag goes in the file name. Fails loudly: never saves an unlocked file by mistake. */
  async wrap(blob){const base=await this.saved();return base?{blob:await this.lock(blob,base),tag:' locked'}:{blob,tag:''}},
  /* The header of a locked file, or null for any other file */
  async header(f){const u=new Uint8Array(await f.slice(0,4096).arrayBuffer()),nl=u.indexOf(10);if(nl<0)return null;let h;try{h=JSON.parse(new TextDecoder().decode(u.subarray(0,nl)))}catch(e){return null}
    if(!h||h.format!==this.FORMAT)return null;const {chk,...rest}=h;
    if(h.version!==1)throw new Error('This backup file was locked by a newer version of the app. Update the app, then try again.');
    if(!chk||!h.salt||!(h.size>0&&h.size<=67108864)||!(h.bytes>=0)||!(h.iter>0&&h.iter<=5e6))throw new Error('This locked backup file is damaged.');
    return {h,chk,head:JSON.stringify(rest),at:nl+1}},
  /* The file's key if this password (or saved key) is the right one, else null */
  async tryKey(L,base){const k=await this.fileKey(base,this.un64(L.h.salt),L.h.iter);try{await crypto.subtle.decrypt(this.gcm(this.CHK,L.head),k,this.un64(L.chk));return k}catch(e){return null}},
  reader(f,L,key){const T=this,N=Math.ceil(L.h.bytes/L.h.size);return {name:f.name,size:f.size,locked:true,
    stream(){let n=0;return new ReadableStream({async pull(c){try{if(n>=N)return c.close();
        const a=L.at+n*(L.h.size+16),z=a+Math.min(L.h.size,L.h.bytes-n*L.h.size)+16;
        if(z>f.size)throw new Error('The end of this locked file is missing. It was probably cut off while saving or copying.');
        let b;try{b=await crypto.subtle.decrypt(T.gcm(n,L.head),key,await f.slice(a,z).arrayBuffer())}catch(e){throw new Error('Part of this locked file is damaged.')}
        n++;c.enqueue(new Uint8Array(b))}catch(e){c.error(e)}}},{highWaterMark:0})}}},
  /* Any backup file in, a readable one out: the same file when it has no password, null when the password box was closed */
  async open(f){const L=await this.header(f);if(!L)return f;
    const base=await this.saved().catch(()=>null);if(base){const k=await BUSY.wrap('Opening the locked file…',()=>this.tryKey(L,base));if(k)return Object.assign(this.reader(f,L,k),{how:'saved'})}
    const k=await this.ask(f,L);return k&&Object.assign(this.reader(f,L,k),{how:'typed'})},
  box(html){const o=document.createElement('div');o.className='overlay';o.innerHTML=`<form class="dialog bkpw" role="dialog" aria-modal="true" autocomplete="off">${html}</form>`;document.body.appendChild(o);
    const sh=o.querySelector('[data-show]');if(sh)sh.onchange=()=>o.querySelectorAll('[data-pw]').forEach(i=>i.type=sh.checked?'text':'password');
    setTimeout(()=>{const i=o.querySelector('[data-pw]');if(i)i.focus()},50);return o},
  SHOW:'<label class="row bktick"><input type="checkbox" data-show><span class="grow">Show the password</span></label>',
  ask(f,L){return new Promise(res=>{const d=new Date(L.h.exportedAt);
    const o=this.box(`<b>&#128274; This backup file has a password</b><div class="muted" style="overflow-wrap:anywhere">${esc(f.name||'')}${isNaN(d)?'':`<br>Made ${esc(d.toLocaleString([],{dateStyle:'medium',timeStyle:'short'}))}`}</div>
     <label class="f">Password<input type="password" data-pw autocomplete="off" autocapitalize="off" spellcheck="false"></label>${this.SHOW}<div class="bkerr" role="alert"></div>
     <div class="muted">Use the password that was set when this file was made. Without it the file can't be opened.</div>
     <div class="row"><button type="button" class="btn grow" data-x="0">Cancel</button><button class="btn primary grow" data-ok>Open</button></div>`);
    const er=o.querySelector('.bkerr'),i=o.querySelector('[data-pw]'),bt=o.querySelector('[data-ok]'),end=v=>{o.remove();res(v)};
    o.addEventListener('click',e=>{if(e.target.closest('[data-x]'))end(null)});
    o.querySelector('form').onsubmit=async e=>{e.preventDefault();if(bt.disabled)return;if(!i.value){er.textContent='Type the password.';return}bt.disabled=true;er.textContent='';let k=null;
      try{k=await this.tryKey(L,await this.base(i.value))}finally{bt.disabled=false}if(!o.isConnected)return;if(k)return end(k);er.textContent='Wrong password. Try again.';i.select()}})},
  /* Set or change the password. Resolves to true when it was saved. */
  set(){return new Promise(async res=>{const had=!!(await this.saved());
    const o=this.box(`<b>&#128274; ${had?'Change the backup password':'Password for backup files'}</b>
     <div class="bkwarn" role="note"><b>A lost password can't be recovered.</b> Nobody can open a locked backup without it: not you, not the app, not a developer. Write it down and keep it somewhere other than this device.</div>
     <label class="f">${had?'New password':'Password'} (at least ${this.MIN} characters)<input type="password" data-pw autocomplete="new-password" autocapitalize="off" spellcheck="false"></label>
     <label class="f">Type it again<input type="password" data-pw autocomplete="new-password" autocapitalize="off" spellcheck="false"></label>${this.SHOW}
     <label class="row bktick"><input type="checkbox" data-sure><span class="grow">I wrote the password down. I understand that a lost password can't be recovered.</span></label>
     <div class="muted">${had?'Files you already saved keep their old password. ':'Backup files you already saved stay as they are. '}Set it on each device that saves backup files.</div>
     <div class="bkerr" role="alert"></div><div class="row"><button type="button" class="btn grow" data-x="0">Cancel</button><button class="btn primary grow" data-ok>${had?'Change password':'Turn on'}</button></div>`);
    const er=o.querySelector('.bkerr'),[a,b]=o.querySelectorAll('[data-pw]'),end=v=>{o.remove();res(v)};
    o.addEventListener('click',e=>{if(e.target.closest('[data-x]'))end(false)});
    o.querySelector('form').onsubmit=async e=>{e.preventDefault();const p=a.value;
      if(p.length<this.MIN){er.textContent=`Use at least ${this.MIN} characters.`;a.focus();return}if(p!==p.trim()){er.textContent='Take out the space at the start or end.';a.focus();return}
      if(p!==b.value){er.textContent='The two passwords are not the same.';b.focus();return}if(!o.querySelector('[data-sure]').checked){er.textContent='Tick the box to say you wrote it down.';return}
      try{await DB.put('settings',{id:'_bkpw',key:await this.base(p),t:Date.now()},true)}catch(x){er.textContent='The password could not be saved on this device, so nothing changed.';return}end(true)}})},
  async card(){const on=!!(await this.saved());return `<div style="margin-top:8px;font-weight:600">Password on backup files (optional)</div>
   <div class="muted" data-bkpwst>${on?'&#128274; <b>On.</b> Backup files saved from this device are locked. This device opens its own files without asking; any other device asks for the password.':'Off. Anyone who gets a backup file can read your clients, jobs and inspections in it.'}</div>
   ${on?`<div class="bkwarn" role="note"><b>A lost password can't be recovered.</b> Keep it written down somewhere other than this device.</div>`:''}
   <div class="muted">Not locked: ${BK.can()?'the automatic backup folder and the Google Drive backup.':'the Google Drive backup.'}</div>
   <div class="row">${on?'<button class="btn grow" data-a="bkpwset">Change password</button><button class="btn" data-a="bkpwoff">Turn off</button>':'<button class="btn grow" data-a="bkpwset">Add a password</button>'}</div>`},
  async off(){if(!(await ask('Turn off the password? New backup files will not be locked. Files you already saved still need their password.','Turn off')))return false;await DB.del('settings','_bkpw',true);return true}
};
