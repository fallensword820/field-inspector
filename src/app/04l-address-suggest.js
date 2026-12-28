/* ---------- Addresses suggested while typing (Jacob 2026-12-28) ----------
   Bookings, quotes and the inspection's property address: with signal and a Google Maps key, Google's matching addresses show under the box.
   A tap fills street, city, state and ZIP. Only the states in OFF.addrSt (Indiana unless changed) are shown. Places near the office come first.
   Google can't be told "Indiana only", so other states are taken out here; when that leaves few, the state's name is added and it asks again.
   No signal, a slow answer or no key: nothing shows and the boxes work as always (ZIP buttons are the offline help).
   Cost: Google gives 10,000 lookups a month free (checked 2026-12-28). CAP keeps each device far under it. Google's rules: the words "Google Maps" stay with the list. */
const AD={
  SEL:'[data-j="address"],[data-info="address"]',CAP:2000,WAIT:300,
  el:null,list:[],at:-1,seq:0,tok:'',t:0,cache:new Map(),bad:'',slow:0,homeTry:'',
  key:()=>(OFF.mapsKey||'').trim(),
  states(){const l=(Array.isArray(OFF.addrSt)?OFF.addrSt:[]).filter(s=>STATES[s]);return l.length?l:[HOME_ST]},
  used(){const [m,n]=String(localGet('adcnt')||'').split(':');return m===today().slice(0,7)?+n||0:0},
  on(){return !OFF.addrOff&&!!this.key()&&this.bad!==this.key()&&navigator.onLine&&!EMBEDDED&&Date.now()>this.slow&&this.used()<this.CAP},
  async call(path,mask,body){localSet('adcnt',today().slice(0,7)+':'+(this.used()+1));
    const r=await fetchT('https://places.googleapis.com/v1/'+path,{method:body?'POST':'GET',headers:{...(body?{'Content-Type':'application/json'}:{}),'X-Goog-Api-Key':this.key(),'X-Goog-FieldMask':mask},...(body?{body:JSON.stringify(body)}:{})},5000);
    let j={};try{j=await r.json()}catch(e){}
    if(!r.ok)throw Object.assign(new Error((j.error&&j.error.message)||'error '+r.status),{status:r.status});return j},
  /* one suggestion: street, city, state and Google's id */
  read(x){const p=x&&x.placePrediction;if(!p||!p.placeId)return null;const all=((p.text||{}).text||'').replace(/,\s*(USA|United States)$/,''),m=all.match(/^(.*),\s*([A-Z]{2})(?:\s+(\d{5}))?$/);if(!m)return null;
    const f=p.structuredFormat||{},cut=m[1].lastIndexOf(','),street=((f.mainText||{}).text||(cut<0?m[1]:m[1].slice(0,cut))).trim(),rest=m[1].startsWith(street)?m[1].slice(street.length).replace(/^[,\s]+/,''):cut<0?'':m[1].slice(cut+1);
    return {id:p.placeId,street,city:rest.split(',').pop().trim(),st:m[2],zip:m[3]||''}},
  async raw(input){const h=this.home();
    const j=await this.call('places:autocomplete','suggestions.placePrediction.placeId,suggestions.placePrediction.text.text,suggestions.placePrediction.structuredFormat.mainText.text',
      {input,sessionToken:this.tok||(this.tok=crypto.randomUUID?crypto.randomUUID():uid()),includedRegionCodes:['us'],languageCode:'en',includedPrimaryTypes:['street_address','premise','subpremise','route'],...(h?{locationBias:{circle:{center:{latitude:h.lat,longitude:h.lng},radius:50000}}}:{})});
    if(localGet('adok')!==this.key())localSet('adok',this.key());
    return (j.suggestions||[]).map(x=>this.read(x)).filter(Boolean)},
  async find(q){const S0=this.states(),k=S0.join()+'|'+q.toLowerCase();if(this.cache.has(k))return this.cache.get(k);
    const l=await this.raw(q);let ok=l.filter(x=>S0.includes(x.st));
    if(ok.length<3&&ok.length<l.length)for(const s of S0.filter(s=>!ok.some(x=>x.st===s)||S0.length===1).slice(0,2))for(const x of await this.raw(q+', '+STATES[s]))if(S0.includes(x.st)&&!ok.some(y=>y.id===x.id))ok.push(x);
    this.cache.set(k,ok);return ok},
  /* where the office is, asked once per office address and kept on this device: nearby streets come first */
  home(){const a=(OFF.address||'').trim();if(!a)return null;try{const h=JSON.parse(localGet('adhome')||'null');if(h&&h.a===a)return h}catch(e){}
    if(this.homeTry!==a){this.homeTry=a;(async()=>{try{const t=uid(),j=await this.call('places:autocomplete','suggestions.placePrediction.placeId',{input:a,sessionToken:t,includedRegionCodes:['us']}),id=(((j.suggestions||[])[0]||{}).placePrediction||{}).placeId;if(!id)return;
      const p=(await this.call('places/'+encodeURIComponent(id)+'?sessionToken='+t,'location')).location;if(p)localSet('adhome',JSON.stringify({a,lat:p.latitude,lng:p.longitude}))}catch(e){}})()}
    return null},
  /* the city already picked first, then the cities on his buttons */
  sort(l){const c=(CSZ.box()?CSZ.read().city:'').trim().toLowerCase(),B=optsFor('city').map(x=>CSZ.parse(x).city.toLowerCase()),r=x=>{const y=x.city.toLowerCase();return c&&y===c?0:B.includes(y)?1:2};return l.map((x,i)=>[x,i]).sort((a,b)=>r(a[0])-r(b[0])||a[1]-b[1]).map(x=>x[0])},
  typed(t){clearTimeout(this.t);const q=t.value.replace(/\s+/g,' ').trim(),n=++this.seq;
    if(!this.on()||q.length<4||!/[a-z]/i.test(q)){this.close();return}
    this.t=setTimeout(async()=>{let l;try{l=await this.find(q)}catch(e){if(n!==this.seq)return;this.close();
        if(e.status===403||e.status===400){this.bad=this.key();this.note(t)}else this.slow=Date.now()+(e.timeout?60e3:15e3);return}
      if(n!==this.seq||!t.isConnected||document.activeElement!==t)return;this.show(t,this.sort(l))},this.WAIT)},
  close(){const o=document.getElementById('adlist');if(o)o.remove();if(this.el){this.el.removeAttribute('aria-activedescendant');this.el.setAttribute('aria-expanded','false')}this.el=null;this.list=[];this.at=-1},
  place(t,html){this.close();const box=t.closest('.f');if(!box)return null;box.style.position='relative';const o=document.createElement('div');o.id='adlist';o.className='adlist';o.style.top=(t.offsetTop+t.offsetHeight+4)+'px';o.innerHTML=html;box.append(o);this.el=t;return o},
  show(t,l){if(!l.length){this.close();return}
    const o=this.place(t,l.map((x,i)=>`<button type="button" role="option" id="ad_${i}" class="adit" data-ad="${i}" tabindex="-1"><b>${esc(x.street)}</b><span>${esc([x.city,x.st].filter(Boolean).join(', ')+(x.zip?' '+x.zip:''))}</span></button>`).join('')+'<div class="adby"><span translate="no">Google Maps</span></div>');
    if(!o)return;o.setAttribute('role','listbox');o.setAttribute('aria-label','Matching addresses');this.list=l;t.setAttribute('aria-expanded','true');t.setAttribute('aria-controls','adlist')},
  /* only when it has worked with this key before: until Places API is turned on, the box is as it always was */
  note(t){if(localGet('adok')===this.key()&&document.activeElement===t)this.place(t,'<div class="adno">Google said no to address suggestions. Whoever manages the app can check it in <b>More &gt; Booking and prices &gt; Address suggestions</b>.</div>')},
  mark(i){this.at=i;document.querySelectorAll('#adlist .adit').forEach((b,k)=>b.classList.toggle('on',k===i));if(this.el)i<0?this.el.removeAttribute('aria-activedescendant'):this.el.setAttribute('aria-activedescendant','ad_'+i)},
  /* Google sometimes knows the road but not the house number: the number that was typed stays */
  street(typed,s){const m=typed.trim().match(/^(\d+[a-z]?(?:-\d+)?)\s+\S/i);return m&&!s.toLowerCase().startsWith(m[1].toLowerCase()+' ')?m[1]+' '+s:s},
  async pick(i){const x=this.list[i],t=this.el;if(!x||!t)return;this.seq++;clearTimeout(this.t);
    const typed=t.value,sel=t.dataset.j?'[data-j="address"]':'[data-info="address"]',rec=()=>S.view+':'+((S.view==='info'?S.insp:S.view==='new'?null:S.job)||{id:''}).id,was=rec(),b=document.getElementById('ad_'+i);if(b)b.classList.add('wait');
    let {city,st,zip}=x;const tok=this.tok;this.tok='';
    try{const j=await this.call('places/'+encodeURIComponent(x.id)+'?sessionToken='+tok,'addressComponents'),g=(k,s)=>{const c=(j.addressComponents||[]).find(c=>(c.types||[]).includes(k));return c?(s?c.shortText:c.longText)||'':''};
      zip=g('postal_code')||zip;city=city||g('locality')||g('sublocality');st=g('administrative_area_level_1',true)||st}catch(e){}
    const el=document.querySelector(sel),h=document.getElementById('i_city');if(rec()!==was||!el||el.value!==typed){this.close();return}
    this.close();const k='ad-pick'+Date.now(),go=(e,ev)=>e.dispatchEvent(new Event(ev,{bubbles:true}));/* one undo step for all the boxes */
    el.value=this.street(typed,x.street);el.dataset.cpk=k;go(el,'input');
    if(h){h.dataset.cpk=k;h.value=CSZ.join({city,st,zip});CSZ.paint();go(h,'input');go(h,'change')}
    delete el.dataset.cpk;if(!zip)toast('Google gave no ZIP for this address. Pick or type it.')},
  /* More > Booking and prices */
  setHTML(){const l=this.states(),k=this.key();return `<div class="card" id="st-addr"><b>Address suggestions</b><div class="muted">Start typing an address on a booking, quote or inspection and matching addresses show under the box. Tap one to fill in the street, city, state and ZIP. Needs signal and the Google Maps key above.</div>
   <label class="row" style="gap:8px"><input type="checkbox" data-adon ${OFF.addrOff?'':'checked'}> Suggest addresses while typing</label>
   <div class="f fld"><span>Look in these states</span><div class="qchips">${l.map(s=>`<span class="qchip on adst">${esc(STATES[s])}${l.length>1?` <button type="button" data-adrm="${s}" data-x2="${esc(STATES[s])}" title="Tap twice to remove" aria-label="Remove ${esc(STATES[s])}">&times;</button>`:''}</span>`).join('')}</div>
   <select data-adadd aria-label="Add a state"><option value="">+ Add a state</option>${Object.entries(STATES).filter(([s])=>!l.includes(s)).map(([s,n])=>`<option value="${s}">${n}</option>`).join('')}</select>${l.length>1?'':'<div class="muted">To change to another state, add it first, then remove this one.</div>'}</div>
   <div class="row"><button type="button" class="btn" data-adtest>Test address suggestions</button></div><div class="muted" id="adres" role="status">${k?'':'Add the Google Maps key above first.'}</div>
   <details><summary>One-time setup in Google</summary><ol class="muted"><li>Open <a href="https://console.cloud.google.com/apis/library/places.googleapis.com" target="_blank" rel="noopener">Places API (New)</a> in the Google Cloud project that has your Maps key, and tap <b>Enable</b>.</li><li>Open <a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noopener">Credentials</a>, tap your Maps key, and under <b>API restrictions</b> tick <b>Places API (New)</b> next to Routes API. Tap <b>Save</b>.</li><li>Wait about 5 minutes, then tap Test above.</li></ol></details></div>`},
  async test(){const r=document.getElementById('adres'),say=s=>{const e=document.getElementById('adres');if(e)e.textContent=s};if(!r)return;if(!this.key()){say('Add the Google Maps key above first.');return}if(!navigator.onLine){say('No signal right now.');return}
    say('Asking Google…');this.bad='';this.slow=0;this.homeTry='';this.cache.clear();try{await saveOff();const l=await this.find('100 Main St');say(l.length?'Works. For example: '+l.slice(0,2).map(x=>`${x.street}, ${x.city}, ${x.st}`).join(' and ')+'.':'Google answered, but found nothing in your states.')}
    catch(e){say(e.timeout?'No answer from Google. Check the signal and try again.':e.status===403?'Google said no: Places API (New) is not turned on for this key yet. Follow the one-time setup below.':'Google said: '+e.message)}}
};
$app.addEventListener('input',e=>{if(e.isTrusted&&e.target.matches(AD.SEL))AD.typed(e.target)});
$app.addEventListener('focusin',e=>{const t=e.target;if(!t.matches(AD.SEL))return;if(AD.on())t.setAttribute('autocomplete','off');/* or the browser's own list covers this one */t.setAttribute('role','combobox');t.setAttribute('aria-autocomplete','list');t.setAttribute('aria-expanded','false')});
$app.addEventListener('focusout',e=>{if(e.target===AD.el&&!document.querySelector('#adlist .wait')){AD.seq++;AD.close()}});
$app.addEventListener('mousedown',e=>{if(e.target.closest('#adlist'))e.preventDefault()});/* the box keeps the cursor, so the list stays for the tap */
$app.addEventListener('click',e=>{const b=e.target.closest('[data-ad]');if(b){e.preventDefault();AD.pick(+b.dataset.ad);return}
  const r=e.target.closest('[data-adrm]');if(r){OFF.addrSt=AD.states().filter(s=>s!==r.dataset.adrm);saveOff().then(()=>rerender());return}
  if(e.target.closest('[data-adtest]'))AD.test()});
$app.addEventListener('change',e=>{const d=e.target.dataset;if(d.adon!==undefined){OFF.addrOff=!e.target.checked;saveOff();return}
  if(d.adadd!==undefined&&e.target.value){OFF.addrSt=[...AD.states(),e.target.value];saveOff().then(()=>rerender())}});
addEventListener('keydown',e=>{if(!AD.el||e.target!==AD.el||!document.getElementById('adlist'))return;const n=AD.list.length,k=e.key;
  if(k==='Escape'){AD.seq++;AD.close()}else if(k==='ArrowDown'&&n)AD.mark((AD.at+1)%n);else if(k==='ArrowUp'&&n)AD.mark(AD.at<=0?n-1:AD.at-1);else if(k==='Enter'&&AD.at>=0)AD.pick(AD.at);else return;
  e.preventDefault();e.stopImmediatePropagation()},true);
