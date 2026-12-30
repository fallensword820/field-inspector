/* ---------- Paste from Zillow (Jacob 2026-12-29) ----------
   Look up on Zillow opens the house; he copies the part with the size and year (or the whole page), comes back and taps Paste from Zillow.
   The numbers are picked out on this device: the app never reads Zillow itself (browsers don't allow it, and neither do Zillow's rules).
   A paste replaces what is in the two boxes (he asked for it), as one undo step. If the text is about another house number, it asks first. */
const ZP={
  /* {year, sqft, addr}: only what was found. Skips the lot size, price per square foot, garage and similar homes further down */
  read(text){const t=String(text||'').replace(/\u00a0/g,' ').replace(/\r/g,''),o={},nowY=new Date().getFullYear(),yr=y=>+y>=1700&&+y<=nowY+2?+y:'',n=s=>+s.replace(/,/g,'');let m;
    if((m=t.match(/\byear\s*built\s*:?\s*((?:17|18|19|20)\d\d)\b/i)||t.match(/\bbuilt\s*(?:in)?\s*:?\s*((?:17|18|19|20)\d\d)\b/i)||t.match(/\b((?:17|18|19|20)\d\d)\s*year\s*built\b/i))&&yr(m[1]))o.year=yr(m[1]);
    /* some layouts put the number above its word: "3  2  1,850" over "beds  baths  sqft" */
    if((m=t.match(/([^\n]*\d[^\n]*)\n+[^\S\n]*(?:beds?|bd)\b[^\n]*\bba(?:ths?)?\b[^\S\n]*sq\.?\s?ft\b/i))){const l=m[1].match(/\d[\d,]*/g).pop();if(n(l)>=200&&n(l)<=30000)o.sqft=n(l)}
    if(!o.year&&(m=t.match(/\b((?:17|18|19|20)\d\d)\b[^\n]*\n+[^\n]*\byear\s*built\b/i))&&yr(m[1]))o.year=yr(m[1]);
    const N='(\\d{1,3}(?:,\\d{3})+|\\d{3,5})',U='\\s*(?:sq\\.?\\s*(?:ft|feet)|sqft|square\\s*(?:feet|foot))(?![a-z])',ok=v=>v>=200&&v<=30000;
    if(!o.sqft&&(m=t.match(new RegExp('\\b(?:total\\s+)?(?:interior\\s+)?livable\\s+area\\s*:?\\s*'+N,'i')))&&ok(n(m[1])))o.sqft=n(m[1]);
    if(!o.sqft&&(m=t.match(new RegExp('\\bba(?:ths?|throoms?)?\\b[\\s,|·•-]{0,6}'+N+U,'i')))&&ok(n(m[1])))o.sqft=n(m[1]);
    if(!o.sqft)for(const x of t.matchAll(new RegExp('(^|[^\\d$,.])'+N+U+'(\\s*lot)?','gi'))){const b=t.slice(Math.max(0,x.index-28),x.index+1);
      if(x[3]||/(?:\$|\blot\b|\bsize\s*:?|garage|basement|structure|parcel|price per)[^\n]*$/i.test(b)||/\blot(?: size)?\s*:?\s*$/i.test(b)||!ok(n(x[2])))continue;o.sqft=n(x[2]);break}
    if(!o.sqft&&(m=t.match(new RegExp('\\b(?:sq\\.?\\s*ft\\.?|sqft|square\\s*(?:feet|footage))\\s*:\\s*'+N+'\\b','i')))&&ok(n(m[1])))o.sqft=n(m[1]);
    if((m=t.match(/(?:^|\n)\s*(\d{1,6}[A-Za-z]?\s+[^\n,]{2,40}),\s*[A-Za-z .'-]{2,30},\s*[A-Z]{2}\s+\d{5}/)))o.addr=m[1].trim();
    return o},
  no:a=>(String(a||'').trim().match(/^\d+/)||[''])[0],
  says:o=>[o.year&&'built '+o.year,o.sqft&&o.sqft.toLocaleString()+' sq ft'].filter(Boolean).join(', '),
  async use(j,o){if(o.addr&&this.no(o.addr)&&this.no(j.address)&&this.no(o.addr)!==this.no(j.address)&&!(await ask(`This Zillow page is for ${o.addr}, but this ${j.kind==='quote'?'quote':'booking'} is for ${j.address}. Use these numbers anyway?`,'Use them',false)))return;if(S.job!==j)return;
    const k='zp-'+Date.now();for(const [f,v] of [['yearBuilt',o.year],['sqft',o.sqft]]){const e=v&&document.querySelector(`[data-j="${f}"]`);if(!e)continue;e.dataset.cpk=k;e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));delete e.dataset.cpk}
    toast(`From Zillow: ${this.says(o)}.${o.year&&o.sqft?' Please check.':o.year?' No square feet found.':' No year built found.'}`)},
  async tap(){const j=S.job;if(!j)return;let c='';try{if(navigator.clipboard&&navigator.clipboard.readText)c=(await navigator.clipboard.readText())||''}catch(e){}
    if(S.job!==j)return;const o=this.read(c);if(o.year||o.sqft)return this.use(j,o);this.dlg(j,c)},
  /* the browser would not hand over the copied text, or there was nothing in it */
  dlg(j,c){const o=document.createElement('div');o.className='overlay';c=c.trim();
    o.innerHTML=`<div class="dialog pastedlg" role="dialog" aria-modal="true" aria-label="Paste from Zillow"><b style="font-size:17px">Paste from Zillow</b>
     <div class="muted">${c?'No year built or square feet in what you copied last. ':''}On Zillow, copy the part that shows the square feet and "Built in", then long-press here and tap Paste.</div>
     <textarea id="zptext" rows="5" aria-label="Text from Zillow"></textarea><div id="zpout" role="status" style="min-height:24px"></div>
     <div class="row pbbar"><button type="button" class="btn grow" data-x="0">Cancel</button><button type="button" class="btn grow primary" data-x="1" disabled>Fill in</button></div></div>`;
    document.body.appendChild(o);const ta=o.querySelector('textarea'),ok=o.querySelector('[data-x="1"]');let r={};
    ta.addEventListener('input',()=>{r=this.read(ta.value);ok.disabled=!r.year&&!r.sqft;o.querySelector('#zpout').textContent=!ta.value.trim()?'':ok.disabled?'No year built or square feet found yet.':'Found: '+this.says(r)+'.'});setTimeout(()=>ta.focus(),50);
    o.addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(!b&&e.target!==o)return;o.remove();if(b&&b.dataset.x==='1'&&S.job===j)this.use(j,r)})},
  /* on a computer Zillow opens in its own window over the right half of the screen, so both show at once; a phone or tablet gets a new tab */
  win(){const s=window.screen||{};if(!matchMedia('(pointer:fine)').matches||!(s.availWidth>=1100))return '';const w=Math.min(900,Math.round(s.availWidth/2));return `popup,width=${w},height=${s.availHeight||800},left=${(s.availLeft||0)+s.availWidth-w},top=${s.availTop||0}`},
  /* Android gives Zillow links to the Zillow app; src/zillow.html goes there without a tap, which keeps it in the browser */
  url(a){const p=a.replace(/,/g,' ').trim().replace(/\s+/g,'-');return /Android/i.test(navigator.userAgent)&&!EMBEDDED?new URL('zillow/index.html#'+encodeURIComponent(p),location.href).href:'https://www.zillow.com/homes/'+encodeURIComponent(p)+'_rb/'},
  html:()=>`<div class="zprow"><button type="button" class="btn" data-a="o-zillow">Look up on Zillow &#8599;</button><button type="button" class="btn" data-zp>&#128203; Paste from Zillow</button></div>
   <div class="muted">On Zillow, copy the part with the square feet and "Built in", then come back and tap Paste from Zillow. Both boxes fill in.</div>`
};
$app.addEventListener('click',e=>{if(e.target.closest('[data-zp]'))ZP.tap()});
