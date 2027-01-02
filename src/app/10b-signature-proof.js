/* ---------- Proof of signing (Jacob 2026-12-28) ----------
   What is kept with a signed agreement, beside the name, signature, time and exact wording:
   by email: every time the link was sent and opened, device, IP address, emailed code (setting), fingerprint. Made by src/signing.gs, arrives as j.agreeDoc.proof.
   in person: the "I agree" tick, who was there, device, location (setting, only if the device allows it), fingerprint. Made here, kept in insp.agreement.proof.
   Goes on the signed agreement PDF only, never in the inspection report: agents and sellers read that. */
/* Same number as VERSION in signing.gs */
const SGVER=3;
const SIGP={id:null,shownAt:0,loc:null,locWhy:'',locP:null,n:0,
  locOn:()=>OFF.agLoc!==false,
  /* After every draw. When the signing screen opens: note the time and start looking for the location, so signing doesn't wait for it. */
  look(){const i=S.view==='agree'&&S.insp;if(!i||(i.agreement||{}).signedAt){this.id=null;return}
    if(this.id!==i.id){this.id=i.id;this.shownAt=Date.now();this.find()}this.say()},
  find(){const n=++this.n;this.loc=null;this.locWhy='';this.locP=null;if(!this.locOn()){this.locWhy='Turned off in settings';return}
    if(!navigator.geolocation){this.locWhy='Not available on this device';return}
    this.locP=new Promise(ok=>navigator.geolocation.getCurrentPosition(p=>{if(n===this.n){const c=p.coords;this.loc={lat:+c.latitude.toFixed(5),lng:+c.longitude.toFixed(5),ft:Math.max(1,Math.round(c.accuracy*3.281)),at:p.timestamp};this.say()}ok()},
      e=>{if(n===this.n){this.locWhy=e.code===1?'Not allowed on this device':'Could not be found';this.say()}ok()},{enableHighAccuracy:true,timeout:30000,maximumAge:60000}))},
  say(){const el=document.getElementById('ag_loc');if(el)el.textContent=this.loc?`Location found (within about ${this.loc.ft} feet).`:this.locWhy?`Location: ${this.locWhy.toLowerCase()}. The client can still sign.`:'Finding the location…'},
  by(i){const m=mePerson();return m&&m.name||i.info.inspector||REP.inspectorName||''},
  note(i){const w=this.by(i);return `Saved with the signature: date and time, this device${w?`, ${esc(w)} as the person present`:''}${this.locOn()?', and the location. <span id="ag_loc"></span>':'.'}`},
  /* The fingerprint: worked out exactly as seal_() in signing.gs */
  async seal({id,name,at,text,sig}){return sha256hex(['FI1',id,name,new Date(at).toISOString(),await sha256hex(text),await sha256hex(sig)].join('\n'))},
  b64:async blob=>String(await blobToDataURL(blob)).split(',')[1]||'',
  async make({text,name,blob,at,insp}){const shownAt=this.shownAt||at;
    if(this.locP&&!this.loc&&!this.locWhy)await Promise.race([this.locP,new Promise(r=>setTimeout(r,3000))]);
    let dev=devLabel();try{dev=await esGS().help().dev()}catch(e){}const n=localGet('devname');
    const p={onsite:true,token:uid(),by:this.by(insp),shownAt,dev:n?`${n}: ${dev}`:dev,ua:navigator.userAgent.slice(0,300),tz:Intl.DateTimeFormat().resolvedOptions().timeZone||'',loc:this.loc,locWhy:this.loc?'':this.locWhy||'Could not be found in time'};
    try{p.seal=await this.seal({id:p.token,name,at,text,sig:await this.b64(blob)})}catch(e){console.warn('fingerprint',e)}
    return p},
  /* The record's lines, from rec_() in signing.gs, so this PDF and the script's say the same. '' when that can't run here. */
  rows(d){const f=esGS().rec;if(!f)return '';
    return `<table class="sgrec">${f({to:d.to,sentAt:d.sentAt,token:d.token,...d.proof,name:d.name,signedAt:d.at}).map(([k,v])=>`<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table>`},
  /* true, false, or null when it can't be checked here (no fingerprint, or the signature picture is not on this device) */
  async check(g){try{const ph=await DB.get('photos',g.sig);if(!g.proof||!g.proof.seal||!ph||!ph.blob)return null;return await this.seal({id:g.proof.token,name:g.name,at:g.signedAt,text:g.text,sig:await this.b64(ph.blob)})===g.proof.seal}catch(e){return null}},
  async card(i){const g=i.agreement;if(!g||!g.proof)return '';const ok=await this.check(g),r=this.rows({...g,at:g.signedAt});if(!r)return '';
    return `<div class="card" id="ag_proof"><b>Signature record</b>${ok===null?'':ok?'<div><span class="pill ok">&#10003; Fingerprint matches</span> <span class="muted">The wording, name, signature and time are the same as when it was signed.</span></div>':'<div class="anwarn"><b>Fingerprint does not match.</b> Something in this agreement changed after it was signed. Use the copy that was emailed or saved as a PDF.</div>'}${r}
     <div class="muted">Goes on the agreement PDF. It is left out of the inspection report.</div></div>`},
  /* The emailed link was opened (told by the signing script while the client hasn't signed) */
  async opened(j0,st){const o=st&&st.opened;if(!o||(j0.esign.opened||{}).last===o.last)return;const j=await DB.get('jobs',j0.id);if(!j||!j.esign||j.esign.token!==j0.esign.token||(j.agree&&j.agree.at))return;
    j.esign.opened=o;await putO('jobs',j,true);if(S.job&&S.job.id===j.id&&S.job.esign)S.job.esign.opened=o},
  openLine(e){const o=e.opened,w=t=>esc(new Date(t).toLocaleString([],{dateStyle:'medium',timeStyle:'short'}));return o?`<div class="muted"><b>Link opened</b> ${w(o.first)}${o.n>1?`, last ${w(o.last)}`:''}. Not signed yet.</div>`:''},
  oldNote:()=>ESIGN.old()?'<div class="anwarn">Your signing script is an older copy. Clients can still sign agreements, but it can\'t email a release for a refund'+(+localGet('sgver')<2?', does not record when the link was opened, the device, the IP address or the fingerprint, and can\'t email codes':'')+'. Tap <b>Copy setup script</b>, paste it over the old one at script.google.com, then click Deploy, Manage deployments, the pencil, New version, Deploy.</div>':'',
  settings(){const t=(k,on,l,d)=>`<label style="display:flex;gap:10px;align-items:flex-start;margin:6px 0;font-weight:600;min-height:44px"><input type="checkbox" ${k}${on?' checked':''} style="width:24px;height:24px;flex:none;margin-top:1px"><span>${l}<br><span class="muted" style="font-weight:400">${d}</span></span></label>`;
    return `<div class="card" id="st-agproof"><b>Proof of signing</b><div class="muted">Always saved with a signature: name, date and time, the exact wording, the "I agree" tick, the device, and a fingerprint that shows if anything was changed later. Emailed agreements also save when the link was sent and opened, and the client's IP address.</div>
     ${this.oldNote()}
     ${t('data-signcode',OFF.signCode,'Emailed agreements: ask for a one-time code','The client gets a 6-digit code by email and types it before signing. Stronger proof, but one more step for them. Applies to agreements emailed from now on.')}
     ${t('data-agloc',this.locOn(),'In person: save the location','The device may ask once if the app can use its location. If it can\'t be found, the client can still sign.')}</div>`},
  /* Made-up record for "Preview what the client sees" */
  sample:(at,to,code)=>({log:[{e:'sent',at,to},{e:'opened',at,dev:'Android phone, Chrome'}],dev:'Android phone, Chrome',ip:'203.0.113.25',codeAt:code?at:'',seal:'(made when it is signed)'})
};
