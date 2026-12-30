/* ---------- Year built and square feet from Indiana's property records (Jacob 2026-12-30) ----------
   Bookings and quotes: once the address and the city or ZIP are in, the house is looked up in the state's yearly property files and fills Year built and
   Square feet when they are blank. On/Off: More > Booking and prices > County records (OFF.recOff). Needs signal.
   The files are records/000.txt to 3ff.txt, made by scripts/make-house-records.mjs (no owner names). The phone only asks for one of the 1,024 small files, so no address is sent anywhere.
   It fills by itself only when exactly one house fits; otherwise it shows the ones that are close as buttons. A number typed by hand is never replaced.
   Square feet = finished space above ground. A finished basement is shown apart, with a button to count it, because the size sets the price.
   j.rec = what was filled in ({y,s,b,k}), so a changed address can take back its own numbers. */
/*HOUSE-KEY: scripts/make-house-records.mjs runs this same block, so the files and the app always agree. Changing it means making the files again. */
const HKEY={
  DIR:{NORTH:'N',SOUTH:'S',EAST:'E',WEST:'W',NORTHEAST:'NE',NORTHWEST:'NW',SOUTHEAST:'SE',SOUTHWEST:'SW',N:'N',S:'S',E:'E',W:'W',NE:'NE',NW:'NW',SE:'SE',SW:'SW'},
  SFX:{STREET:'ST',STR:'ST',ST:'ST',AVENUE:'AVE',AV:'AVE',AVE:'AVE',ROAD:'RD',RD:'RD',DRIVE:'DR',DRV:'DR',DR:'DR',LANE:'LN',LN:'LN',COURT:'CT',CRT:'CT',CT:'CT',CIRCLE:'CIR',CIR:'CIR',CR:'CIR',BOULEVARD:'BLVD',BLVD:'BLVD',BLV:'BLVD',PLACE:'PL',PL:'PL',TERRACE:'TER',TERR:'TER',TER:'TER',PARKWAY:'PKWY',PKWY:'PKWY',PKY:'PKWY',TRAIL:'TRL',TRL:'TRL',TR:'TRL',WAY:'WAY',WY:'WAY',LOOP:'LOOP',RUN:'RUN',PASS:'PASS',PATH:'PATH',PIKE:'PIKE',POINT:'PT',PT:'PT',RIDGE:'RDG',RDG:'RDG',SQUARE:'SQ',SQ:'SQ',COVE:'CV',CV:'CV',CROSSING:'XING',XING:'XING',BEND:'BND',BND:'BND',ALLEY:'ALY',ALY:'ALY'},
  ORD:{FIRST:'1ST',SECOND:'2ND',THIRD:'3RD',FOURTH:'4TH',FIFTH:'5TH',SIXTH:'6TH',SEVENTH:'7TH',EIGHTH:'8TH',NINTH:'9TH',TENTH:'10TH',ELEVENTH:'11TH',TWELFTH:'12TH'},
  /* "4510 E County Road 300 North" and "4510 E 300 N" are the same: {num:'4510',pre:'E',core:'300',sfx:'',post:'N',unit:''} */
  parse(a){let s=' '+String(a||'').toUpperCase().replace(/['’.]/g,'').replace(/#/g,' UNIT ').replace(/[^A-Z0-9\/-]+/g,' ').trim()+' ',unit='';
    s=s.replace(/ (?:APT|APARTMENT|UNIT|STE|SUITE|LOT|TRLR|BLDG)(?: (?:APT|UNIT|NO))* ([A-Z0-9-]+) $/,(m,u)=>{unit=u.replace(/^0+(?=.)/,'');return ' '});
    s=s.replace(/ (?:COUNTY ROAD|COUNTY RD|CO ROAD|CO RD|C R|CR) (?=(?:[NSEW]|NORTH|SOUTH|EAST|WEST)? ?\d)/,' ').replace(/ (?:(?:US|U S|STATE|ST|INDIANA|IN) (?:HIGHWAY|HWY|ROAD|RD|ROUTE|RTE)|HIGHWAY|HWY|S R|SR|U S|US) (?=\d)/,' HWY ');
    const m=s.trim().match(/^0*(\d+)(?:-\d+)?([A-Z]?)(?: 1\/2)? (.+)$/);if(!m)return null;let t=m[3].split(' ').filter(Boolean),pre='',post='',sfx='';
    if(t.length>1&&this.DIR[t[0]]&&!(t.length===2&&this.SFX[t[1]]))pre=this.DIR[t.shift()];
    if(t.length>1&&this.DIR[t[t.length-1]])post=this.DIR[t.pop()];
    if(t.length>1&&this.SFX[t[t.length-1]])sfx=this.SFX[t.pop()];
    if(!post&&t.length>1&&/^\d+$/.test(t[0])&&this.DIR[t[t.length-1]])post=this.DIR[t.pop()];/* "300 N Rd" */
    return {num:m[1]+m[2],pre,core:t.map((x,i)=>i===0&&x==='SAINT'?'ST':this.ORD[x]||x).join(''),sfx,post,unit}},
  file(p){let h=7;for(const c of p.num+' '+p.core)h=(h*31+c.charCodeAt(0))%65521;return (h%1024).toString(16).padStart(3,'0')}};
/*HOUSE-KEY-END*/
const CREC={T:0,seq:0,seen:{},st:null,info:null,files:new Map(),
  on:()=>!OFF.recOff,
  key(j){const a=(j.address||'').trim(),c=CSZ.parse(j.city||'');return a?[a,c.city,c.st,c.zip].join('|').toUpperCase():''},
  async load(f){if(this.files.has(f))return this.files.get(f);const r=await fetchT('records/'+f+'.txt',{},8000);if(r.status===404)return [];if(!r.ok)throw new Error('error '+r.status);
    let city='',zip='';const l=[];for(const x of (await r.text()).split('\n')){if(x[0]==='#'){[city,zip]=x.slice(1).split('|');continue}/* "#COLUMBUS|47201", then its houses: address|year|size|finished basement|1 = more houses there */
      const [a,y,s,b,more]=x.split('|'),p=a&&HKEY.parse(a);if(p)l.push({a,city,zip:zip||'',y:+y||'',s:+s||'',b:+b||0,more:!!more,p})}
    if(this.files.size>40)this.files.clear();this.files.set(f,l);return l},
  /* sure = exactly one house fits; list = that one, or the close ones to choose from */
  async find(address,cityText){const p=HKEY.parse(address),c=CSZ.parse(cityText||'');if(!p||!p.core)return {list:[]};if(c.st&&c.st!=='IN')return {list:[],out:1};
    const near=(await this.load(HKEY.file(p))).filter(x=>x.p.num===p.num&&x.p.core===p.core&&(!p.unit||!x.p.unit||x.p.unit===p.unit)),
      same=(a,b)=>!a||!b||a===b,city=c.city.toUpperCase().replace(/[^A-Z]/g,''),here=x=>c.zip&&x.zip?x.zip===c.zip:!!city&&x.city.toUpperCase().replace(/[^A-Z]/g,'')===city,
      fit=x=>same(p.pre,x.p.pre)&&same(p.post,x.p.post)&&same(p.sfx,x.p.sfx)&&(p.unit||'')===(x.p.unit||''),exact=x=>p.pre===x.p.pre&&p.post===x.p.post&&p.sfx===x.p.sfx;
    let l=near.filter(x=>here(x)&&fit(x));if(l.length>1&&l.filter(exact).length===1)l=l.filter(exact);
    if(l.length===1)return {list:l,sure:1};
    const r=x=>(here(x)?0:2)+(fit(x)?0:1);return {list:near.sort((a,b)=>r(a)-r(b)).slice(0,6)}},
  nice(x){return x.a.toLowerCase().replace(/(^|[\s-])([a-z])/g,(m,a,b)=>a+b.toUpperCase()).replace(/\b(Ne|Nw|Se|Sw|Us|Sr|Cr)\b/g,m=>m.toUpperCase())+(x.city||x.zip?', '+[x.city.toLowerCase().replace(/\b[a-z]/g,m=>m.toUpperCase()),x.zip].filter(Boolean).join(' '):'')},
  says:(y,s)=>[y&&'built '+y,s&&(+s).toLocaleString()+' sq ft'].filter(Boolean).join(', '),
  /* numbers go in like typed ones, so price, undo and quote saving follow; the shared cpk makes them one undo step */
  put(j,v){const k='rec-'+Date.now();for(const [f,x] of Object.entries(v)){const e=document.querySelector(`[data-j="${f}"]`);if(!e||S.job!==j)continue;e.dataset.cpk=k;e.value=x;e.dispatchEvent(new Event('input',{bubbles:true}));delete e.dataset.cpk}},
  use(j,x,all){const v={};if(x.y&&(all||!has(j.yearBuilt)))v.yearBuilt=x.y;if(x.s&&(all||!has(j.sqft)))v.sqft=x.s;j.rec={y:v.yearBuilt||'',s:v.sqft||'',b:x.b||0,more:x.more?1:0,k:this.key(j)};if(!x.y&&!x.s)delete j.rec;this.put(j,v);return Object.keys(v).length},
  /* the address changed: numbers that came from the old address's record, and were not changed by hand, go away */
  back(j){const r=j.rec;if(!r||r.k===this.key(j))return;const v={};if(r.y&&+j.yearBuilt===+r.y)v.yearBuilt='';if(r.s&&(+j.sqft===+r.s||+j.sqft===+r.s+ +r.b))v.sqft='';delete j.rec;this.put(j,v)},
  async look(j,fill){const k=this.key(j),n=++this.seq,was=()=>n!==this.seq||S.job!==j||this.key(j)!==k,set=o=>{this.st={id:j.id,k,...o};this.paint()};this.seen[j.id]=k;
    if(!this.on()||!k)return;if(!HKEY.parse(j.address)){this.st=null;this.paint();return}
    if(!navigator.onLine){set({say:'No signal, so county records were not checked.'});return}
    set({say:'Checking county records…'});let r;try{r=await this.find(j.address,j.city)}catch(e){if(!was())set({say:'County records did not answer. Try again in a moment.'});return}
    if(was())return;const c=CSZ.parse(j.city||'');
    if(r.out)return set({say:'County records here cover Indiana only.'});
    if(!r.list.length)return set({say:'This address is not in the county records loaded in the app. Zillow below may have it.'});
    if(r.sure){const x=r.list[0];if(!x.y&&!x.s)return set({say:'County records list this house without a year or size.'});
      if(fill&&this.use(j,x))return set({});if(+j.yearBuilt===+x.y&&+j.sqft===+x.s)return set({say:'County records say the same.'});return set({list:r.list,one:1})}
    set({list:r.list,wait:!c.city&&!c.zip})},
  soon(j,ms=900){clearTimeout(this.T);this.seq++;this.T=setTimeout(()=>{if(S.job!==j||!['job','quote'].includes(S.view)||!this.on()||this.seen[j.id]===this.key(j))return;this.back(j);this.look(j,true)},ms)},
  html(j){if(!this.on())return '';const s=this.st&&this.st.id===j.id&&this.st.k===this.key(j)?this.st:{},r=j.rec&&j.rec.k===this.key(j)?j.rec:null,
      y=r&&r.y&&+j.yearBuilt===+r.y?r.y:'',base=r&&r.s&&+j.sqft===+r.s,plus=r&&r.s&&r.b&&+j.sqft===+r.s+ +r.b,sz=base||plus?+j.sqft:'';
    if(y||sz)return `<div class="recok"><b>&#10003; From county records: ${esc(this.says(y,sz))}.</b> Please confirm, records can be wrong.${base&&r.b?`<div>Also ${(+r.b).toLocaleString()} sq ft of finished basement, not counted. <button type="button" class="linkbtn" data-rec="base">Count the basement too</button></div>`:plus?`<div>Includes ${(+r.b).toLocaleString()} sq ft of finished basement. <button type="button" class="linkbtn" data-rec="nobase">Leave the basement out</button></div>`:''}${r.more?'<div>There is more than one house on this property. This is the largest one.</div>':''}</div>`;
    if(s.list)return `<div class="recok"><b>${s.one?'County records say:':s.wait?'Add the city or ZIP, or tap the house:':'Is it one of these in the county records?'}</b>${s.list.map((x,i)=>`<button type="button" class="btn recb" data-rec="${i}"><span>${esc(this.nice(x))}</span><span class="muted">${esc(this.says(x.y,x.s)||'no year or size')}${s.one?' &middot; tap to use':''}</span></button>`).join('')}</div>`;
    if(s.say)return `<div class="muted">${esc(s.say)}${/did not answer|No signal/.test(s.say)?' <button type="button" class="linkbtn" data-rec="go">Try again</button>':''}</div>`;
    return this.key(j)&&(!has(j.yearBuilt)||!has(j.sqft))?'<button type="button" class="btn" data-rec="go" style="width:100%">Look up in county records</button>':''},
  /* drawn with the screen. A new booking that opens with an address, or an address that came in by paste, is looked up too; an older booking or quote is left as it is */
  box(j){const k=this.key(j);if(this.on()&&j.address!==undefined){if(!(j.id in this.seen)&&!(S.jobNew&&k))this.seen[j.id]=k;else if(k&&this.seen[j.id]!==k)this.soon(j,300)}return `<div id="recbox" aria-live="polite">${this.html(j)}</div>`},
  paint(){const e=document.getElementById('recbox');if(e&&S.job)e.innerHTML=this.html(S.job)},
  /* More > Booking and prices */
  setHTML(){if(!this.info)this.getInfo();return `<div class="card" id="st-rec"><div class="row" style="gap:8px;align-items:center"><b class="grow">County records (year built and square feet)</b><div class="seg" role="group" aria-label="County records">${[['1','On'],['','Off']].map(([v,l])=>`<button type="button" class="${this.on()===!!v?'on':''}" data-recon="${v}" aria-pressed="${this.on()===!!v}">${l}</button>`).join('')}</div></div>
   <div class="muted">${this.on()?'Type the address on a booking or quote and Year built and Square feet fill in from Indiana\'s property tax records. Free, needs signal. Numbers you type yourself are never replaced.':'Off. Year built and Square feet are typed by hand.'}</div>
   <div class="muted" id="recinfo">${this.infoText()}</div></div>`},
  infoText(){const i=this.info;return i&&i.counties?`Counties loaded: ${esc(i.counties.join(', '))}. ${(+i.homes).toLocaleString()} homes, state files for ${esc(String(i.year))}. New homes and recent additions can be missing until the next yearly file.`:''},
  async getInfo(){try{const r=await fetchT('records/info.json',{},8000);if(r.ok){this.info=await r.json();const e=document.getElementById('recinfo');if(e)e.innerHTML=this.infoText()}}catch(e){}}
};
for(const ev of ['input','change'])$app.addEventListener(ev,e=>{const f=e.target.dataset&&e.target.dataset.j,j=S.job;if(!j||!CREC.on()||!['job','quote'].includes(S.view))return;
  if(f==='address'||f==='city')CREC.soon(j,ev==='change'?250:900);else if(f==='yearBuilt'||f==='sqft')setTimeout(()=>CREC.paint())});/* after the app has stored the number */
$app.addEventListener('click',async e=>{const o=e.target.closest('[data-recon]');if(o){OFF.recOff=!o.dataset.recon;await saveOff();await rerender();toast(OFF.recOff?'County records are off':'County records are on');return}
  const b=e.target.closest('[data-rec]'),j=S.job;if(!b||!j)return;const d=b.dataset.rec,r=j.rec,l=CREC.st&&CREC.st.list;
  if(d==='go')CREC.look(j,true);else if(d==='base'&&r)CREC.put(j,{sqft:+r.s+ +r.b});else if(d==='nobase'&&r)CREC.put(j,{sqft:+r.s});
  else if(l&&l[+d]){CREC.use(j,l[+d],true);CREC.st=null;CREC.paint()}});
