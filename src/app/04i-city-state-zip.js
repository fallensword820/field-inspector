/* ---------- City, state and ZIP in their own boxes (Jacob 2026-12-27) ----------
   Bookings, quotes and the inspection's Property & client page show three boxes, but the record still keeps ONE text, `city` ("Columbus, IN 47201").
   So reports, agreements, invoices, maps, mileage, search and exports need no change, old records need no conversion, and a device
   that still runs an older version reads and writes the same field.
   parse() splits that text, join() makes it. Text it does not understand stays whole in the City box; nothing is dropped.
   The real box is a hidden input (data-j="city" or data-info="city", id i_city). The three visible ones (data-cp) only write to it, so every
   listener for that field (miles, undo, saving) works as before.
   City buttons are the quick options of the field 'city' (FOPTS.city): + and Edit sit beside them, one list for every screen and device. */
const HOME_ST='IN';
const STATES={AL:'Alabama',AK:'Alaska',AZ:'Arizona',AR:'Arkansas',CA:'California',CO:'Colorado',CT:'Connecticut',DE:'Delaware',DC:'District of Columbia',FL:'Florida',GA:'Georgia',HI:'Hawaii',ID:'Idaho',IL:'Illinois',IN:'Indiana',IA:'Iowa',KS:'Kansas',KY:'Kentucky',LA:'Louisiana',ME:'Maine',MD:'Maryland',MA:'Massachusetts',MI:'Michigan',MN:'Minnesota',MS:'Mississippi',MO:'Missouri',MT:'Montana',NE:'Nebraska',NV:'Nevada',NH:'New Hampshire',NJ:'New Jersey',NM:'New Mexico',NY:'New York',NC:'North Carolina',ND:'North Dakota',OH:'Ohio',OK:'Oklahoma',OR:'Oregon',PA:'Pennsylvania',RI:'Rhode Island',SC:'South Carolina',SD:'South Dakota',TN:'Tennessee',TX:'Texas',UT:'Utah',VT:'Vermont',VA:'Virginia',WA:'Washington',WV:'West Virginia',WI:'Wisconsin',WY:'Wyoming'};
const CSZ={
  NAMES:Object.entries(STATES).map(([k,n])=>[k,n.toLowerCase()]).sort((a,b)=>b[1].length-a[1].length),
  /* "Columbus, IN 47201" to {city,st,zip}. A city that is also a state name (Nevada, Port Washington) stays a city. */
  parse(v){const all=String(v??'').trim();let s=all,zip='',st='',m;
    if((m=s.match(/^(|.*?[,\s])(\d{5}(?:-\d{0,4})?)$/))){zip=m[2];s=m[1]}
    else if((m=s.match(/^((?:.*[,\s])?([A-Z]{2}))\s+(\d{1,4})$/))&&STATES[m[2]]){zip=m[3];s=m[1]}/* a ZIP that is still being typed */
    s=s.replace(/[,\s]+$/,'');
    if((m=s.match(/^(?:(.*?)(\s*,\s*|\s+))?([A-Za-z]{2})\.?$/))){const c=m[3].toUpperCase(),comma=/,/.test(m[2]||'');
      if(STATES[c]&&(m[3]===c||(m[1]&&(comma||zip||c===HOME_ST)))){st=c;s=m[1]||''}}
    if(!st){const l=s.toLowerCase(),hit=this.NAMES.find(([,n])=>l.endsWith(n)&&(l.length===n.length||/[,\s]/.test(l[l.length-n.length-1])));
      if(hit){const [c,n]=hit,b=s.slice(0,s.length-n.length),city=b.replace(/[,\s]+$/,''),comma=/,\s*$/.test(b);
        if(city?(comma||c===HOME_ST||(zip&&c!=='WA')):(c===HOME_ST&&zip)){st=c;s=city}}}
    return {city:s.trim(),st,zip}},
  join({city='',st='',zip=''}){city=String(city).trim().replace(/[,\s]+$/,'');zip=String(zip).trim();
    if(!city&&!zip&&st===HOME_ST)return '';/* only the state that is always there */
    return [[city,st].filter(Boolean).join(', '),zip].filter(Boolean).join(' ')},
  /* a plain city name, so the state can only be missing */
  plain:c=>/^\p{L}[\p{L}.' -]*$/u.test(c),
  st(p){return p.st||(!p.city||this.plain(p.city)?HOME_ST:'')},
  /* the same text with Indiana added when only the state is missing */
  norm(v){const s=String(v??'').trim();if(!s)return s;const p=this.parse(s);return p.st||!this.st(p)?s:this.join({...p,st:this.st(p)})},
  /* on saving a booking or quote: the screen showed Indiana, so the record says it too. Miles stay. */
  fix(o){const v=this.norm(o.city);if(v===String(o.city??'').trim())return;const was=addrOf(o);o.city=v;if(o.milesFor&&o.milesFor===was)o.milesFor=addrOf(o)},
  leave(){if(S.view!=='info'||!S.insp)return;const v=this.norm(S.insp.info.city);if(v!==String(S.insp.info.city||'').trim()){S.insp.info.city=v;saveInspSoon()}},
  html(v,attr,blank){const p=this.parse(v),st=this.st(p),
    /* first data- attribute on purpose: a redraw puts half-typed text back by it (typingNow), and that must be the same record, not the next screen */
    own=k=>`data-cpr="${k}:${esc(S.view+':'+((S.view==='info'?S.insp:S.view==='new'?null:S.job)||{id:''}).id)}"`;
    return `<div class="cszb"><input type="hidden" id="i_city" ${attr} value="${esc(v||'')}">
     <label class="f cszc">City<input type="text" ${own('city')} data-cp="city" class="${blank&&!p.city?'blank':''}" value="${esc(p.city)}" placeholder="Columbus" autocomplete="off"></label>
     <div class="qchips cszo" id="fo_city">${chipRow('city',v)}</div>
     <label class="f cszs">State<select ${own('st')} data-cp="st">${st?'':'<option value="" selected>Pick a state</option>'}${Object.entries(STATES).map(([k,n])=>`<option value="${k}" ${k===st?'selected':''}>${n}</option>`).join('')}</select></label>
     <label class="f cszz">ZIP<input type="text" inputmode="numeric" maxlength="10" ${own('zip')} data-cp="zip" value="${esc(p.zip)}" placeholder="47201" autocomplete="off"></label>
     ${(z=>`<div class="qchips cszl" id="fo_zip" role="group" aria-label="ZIP codes for this city"${z?'':' hidden'}>${z}</div>`)(ZIPB.html({...p,st}))}</div>`},
  box:()=>document.querySelector('.cszb'),
  part:k=>document.querySelector(`.cszb [data-cp="${k}"]`),
  /* what the three boxes say. A whole "Columbus, IN 47201" pasted in the City box counts too. */
  read(){const o={city:this.part('city').value,st:this.part('st').value,zip:this.part('zip').value},p=this.parse(o.city);
    return p.city&&(p.st||p.zip)?{city:p.city,st:p.st||o.st,zip:p.zip||o.zip}:o},
  write(ev,k){const h=document.getElementById('i_city');if(!h)return;h.dataset.cpk='cp-'+k;/* each box is its own undo step */h.value=this.join(this.read());h.dispatchEvent(new Event(ev,{bubbles:true}));this.chips()},
  chips(){const h=document.getElementById('i_city'),r=document.getElementById('fo_city');if(h&&r)r.innerHTML=chipRow('city',h.value);if(this.box())ZIPB.draw(this.read())},
  /* boxes from the kept text (after undo, a button or a paste) */
  paint(){const h=document.getElementById('i_city');if(!h||!this.box())return;const p=this.parse(h.value),c=this.part('city');c.value=p.city;c.classList.toggle('blank',S.view==='info'&&!p.city);
    this.part('zip').value=p.zip;this.part('st').value=this.st(p);this.chips()},
  same:(a,b)=>{const x=CSZ.parse(a).city.toLowerCase();return !!x&&x===CSZ.parse(b).city.toLowerCase()},
  /* a city button: fills the city, another tap clears it. Changing to another city drops the old city's ZIP and goes back to Indiana. */
  pick(v){const h=document.getElementById('i_city');if(!h)return;const n=this.read(),p=this.parse(v),was=n.city.trim();
    if(this.same(h.value,v))n.city='';
    else{if(was){n.zip='';n.st=HOME_ST}n.city=p.city;n.st=p.st||n.st||HOME_ST;if(p.zip)n.zip=p.zip}
    h.dataset.cpk='cp-pick'+Date.now();h.value=this.join(n);this.paint();if(!n.city){this.part('st').value=n.st||HOME_ST;this.part('zip').value=n.zip}
    h.dispatchEvent(new Event('input',{bubbles:true}));h.dispatchEvent(new Event('change',{bubbles:true}))}
};
/* Typing in one of the three boxes is passed on as typing in the real one. Caught on window, before the undo steps see it, so it counts once. */
for(const ev of ['input','change'])addEventListener(ev,e=>{const t=e.target,k=t&&t.dataset&&t.dataset.cp;if(!k||!t.closest('.cszb'))return;e.stopImmediatePropagation();
  if(k==='zip'){const v=t.value.replace(/[^\d-]/g,'');if(v!==t.value)t.value=v}
  if(k==='city')t.classList.toggle('blank',S.view==='info'&&!t.value.trim());
  if(ev==='input'){CSZ.write('input',k);return}
  CSZ.write('input',k);if(k==='city'){const r=CSZ.read();if(r.city!==t.value){t.value=r.city;CSZ.part('st').value=r.st;CSZ.part('zip').value=r.zip}}
  /* miles are looked up once, after the last of the three boxes, not after each one */
  setTimeout(()=>{const a=document.activeElement;if(a&&a.dataset&&a.dataset.cp)return;const h=document.getElementById('i_city');if(h)h.dispatchEvent(new Event('change',{bubbles:true}))},0)},true);
