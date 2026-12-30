/* ---------- Reads a receipt photo (Jacob 2026-12-30) ----------
   Uses the data plate reader (OCR, 11), so it works with no signal and nothing leaves the device. It only fills boxes that are still empty
   (and the date when nobody changed it), and always says to check them. When the total isn't clear it is left blank, never guessed. */
/* RECEIPT-PARSE START: text -> {vendor, date, total}; each one is '' when it isn't clear */
const RCPT_STORES=[['Home Depot',/home\s*depot/i],["Lowe's",/\blowe'?s\b/i],['Menards',/\bmenards?\b/i],['Harbor Freight',/harbor\s*freight/i],['Ace Hardware',/ace\s*hardware/i],['Rural King',/rural\s*king/i],['Tractor Supply',/tractor\s*supply/i],['Walmart',/wal[\s*-]?mart/i],["Sam's Club",/sam'?s\s*club/i],['Costco',/\bcostco\b/i],['Target',/\btarget\b/i],['Meijer',/\bmeijer\b/i],['Kroger',/\bkroger\b/i],['Staples',/\bstaples\b/i],['Office Depot',/office\s*(depot|max)/i],['Best Buy',/best\s*buy/i],['Amazon',/\bamazon\b/i],['AutoZone',/auto\s*zone/i],["O'Reilly Auto Parts",/o'?\s?reilly/i],['Advance Auto Parts',/advance\s*auto/i],['Jiffy Lube',/jiffy\s*lube/i],['Speedway',/\bspeedway\b/i],['Circle K',/\bcircle\s*k\b/i],["Casey's",/\bcasey'?s\b/i],['Marathon',/\bmarathon\b/i],['Shell',/\bshell\b/i],['BP',/\bBP\b/],['Sunoco',/\bsunoco\b/i],["Love's",/\blove'?s\s*(travel|country)/i],['Pilot',/\bpilot\s*(travel|flying)/i],['FedEx',/\bfed\s?ex\b/i],['UPS Store',/\bups\s*store\b/i],['USPS',/\busps\b|united\s*states\s*postal/i]];
function receiptParse(text,now=new Date()){const L=String(text||'').split(/\r?\n/).map(s=>s.replace(/[|]/g,' ').replace(/\s+/g,' ').trim()).filter(Boolean),U=L.map(s=>s.toUpperCase().replace(/T[O0]TA[L1I]/g,'TOTAL').replace(/SU[B8][\s.-]*TOTAL/g,'SUBTOTAL'));
  const amts=s=>[...s.matchAll(/(-\s*\$?\s*|\(\s*\$?\s*)?(\d{1,3}(?:,\d{3})+|\d{1,6})\s?[.,]\s?(\d{2})(?![\d%])(\s?-)?/g)].map(m=>(m[1]||m[4]?-1:1)*(+(m[2].replace(/,/g,'')+'.'+m[3])));
  const at=i=>{const a=amts(U[i]);if(a.length)return a[a.length-1];/* the amount can sit on the next line by itself */const n=U[i+1];return n&&/^[\s$]*[\d,]+\s?[.,]\s?\d{2}\s*$/.test(n)?amts(n)[0]:null};
  const pick=(re,no)=>{const r=[];U.forEach((s,i)=>{if(re.test(s)&&!no.test(s)){const v=at(i);if(v!=null)r.push(v)}});return r};
  const NO=/SUBTOTAL|SAVING|SAVED|ITEMS?\b|QTY|DISCOUNT|POINTS|REWARD|TOTAL\s*TAX|TAX\s*TOTAL|TOTAL\s*(BEFORE|GALLONS|SOLD)|YOUR?\s*SAV|CHANGE|TENDER/;
  let total='',back=U.some(s=>!/POLICY|WITHIN|DAYS|RECEIPT/.test(s)&&/\b(REFUND|RETURN(ED)? (TOTAL|ITEMS?)|CREDIT MEMO)\b/.test(s));
  if(!back){for(const re of [/GRAND\s*TOTAL|TOTAL\s*(DUE|AMOUNT|PAID|SALE|USD|CHARGED)|(AMOUNT|BALANCE)\s*DUE|\bAMOUNT\s*PAID/,/\bTOTAL\b/,/\b(VISA|MASTERCARD|MASTER CARD|DEBIT|AMEX|AMERICAN EXPRESS|DISCOVER|AMOUNT|CHARGED|CREDIT CARD)\b/]){
      const r=[...new Set(pick(re,NO).filter(v=>v>0))];if(!r.length)continue;
      if(r.length===1){total=r[0];break}
      /* two different totals: only the one that is subtotal + tax counts, otherwise it isn't clear */
      const s=pick(/SUBTOTAL/,/SAVING/)[0],x=pick(/\bTAX\b/,/TOTAL|EXEMPT|TAXABLE/).reduce((a,b)=>a+b,0),m=s!=null&&r.find(v=>Math.abs(v-s-x)<.015);if(m){total=m;break}break}}
  /* the date: not in the future and not older than two years */
  const MN=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'],p2=n=>String(n).padStart(2,'0'),lim=now.getTime()+36e5*14;
  const good=(y,m,d)=>{y=+y;m=+m;d=+d;if(y<100)y+=2000;const t=new Date(y,m-1,d);return t.getFullYear()===y&&t.getMonth()===m-1&&t.getDate()===d&&t.getTime()<=lim&&now.getTime()-t.getTime()<2*366*864e5?`${y}-${p2(m)}-${p2(d)}`:''};
  let date='';for(const s of U){if(/RETURN|EXPIRE|VALID|POLICY|UNTIL|THRU/.test(s))continue;let r='';
    for(const m of s.matchAll(/(?<![\d\/-])(\d{1,2})\s?[\/\-.]\s?(\d{1,2})\s?[\/\-.]\s?(20\d{2}|\d{2})(?!\d)/g))if((r=good(m[3],m[1],m[2])))break;
    if(!r)for(const m of s.matchAll(/(?<!\d)(20\d{2})[\/\-.](\d{1,2})[\/\-.](\d{1,2})(?!\d)/g))if((r=good(m[1],m[2],m[3])))break;
    if(!r){const m=s.match(/\b(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)[A-Z]*\.?\s*(\d{1,2})(?:ST|ND|RD|TH)?,?\s*(20\d{2}|'?\d{2})\b/)||0;if(m)r=good(m[3].replace("'",''),MN.indexOf(m[1])+1,m[2])}
    if(!r){const m=s.match(/\b(\d{1,2})[\s-](JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)[A-Z]*[\s-](20\d{2}|\d{2})\b/);if(m)r=good(m[3],MN.indexOf(m[2])+1,m[1])}
    if(r){date=r;break}}
  /* the store: a name we know near the top, else the first line that reads like a name */
  const top=L.slice(0,8).join('\n'),known=RCPT_STORES.find(x=>x[1].test(top))||RCPT_STORES.find(x=>!['Target','Shell','Marathon','Staples','BP'].includes(x[0])&&x[1].test(L.join('\n')));let vendor=known?known[0]:'';
  if(!vendor)for(const s of L.slice(0,4)){const a=s.replace(/[^A-Za-z]/g,'');if(a.length<4||a.length<s.replace(/\s/g,'').length*.75||s.length>40||/welcome|receipt|invoice|thank|store|phone|street|avenue|\b(st|ave|rd|blvd|dr|hwy|in)\b|order|customer|cashier|date|copy/i.test(s))continue;
    vendor=s.replace(/^[^A-Za-z]+|[^A-Za-z.')]+$/g,'').toLowerCase().replace(/(^|[\s&-])([a-z])/g,(m,p,c)=>p+c.toUpperCase());break}
  return {vendor,date,total}}
/* RECEIPT-PARSE END */
const RCPR={
  on(){return FEAT.on('rcpr')},
  async read(file){const c=await plateCanvas(file);return receiptParse(await OCR.read(c))},
  /* called by the expense box after a photo is added. X = {o: the box, isNew, v0: the date it opened with} */
  async into(file,X){if(!this.on()||!file)return;const {o}=X,F=o.querySelector('form'),E=F.elements,say=(t,bad)=>{let el=o.querySelector('#xrcr');if(!el){el=document.createElement('div');el.id='xrcr';el.className='banner';el.setAttribute('role','status');o.querySelector('#xrc').after(el)}el.textContent=t;el.classList.toggle('warnb',!!bad)};
    if(E.cat.value==='mile')return;const n=X.n=(X.n||0)+1;say('Reading the receipt…');let r;
    try{r=await this.read(file)}catch(e){console.warn('receipt',e);if(o.isConnected&&n===X.n)say('Could not read this receipt. Type it in.',true);return}
    if(!o.isConnected||n!==X.n)return;const got=[];
    if(r.total&&E.amt.value===''){E.amt.value=Number(r.total).toFixed(2);got.push('amount')}
    if(r.vendor&&!E.vendor.value.trim()){E.vendor.value=r.vendor;got.push('store')}
    if(r.date&&X.isNew&&!E.rep.value&&E.date.value===X.v0){if(E.date.value!==r.date)E.date.value=r.date;got.push('date')}
    F.dispatchEvent(new Event('input'));
    say(got.length?`Filled in from the receipt: ${andList(got)}. Check ${got.length===1?'it':'them'} before you save.${!r.total&&E.amt.value===''?' The total was not clear, so type it in.':''}`:E.amt.value===''?'Could not read the total. Type it in.':'Nothing new to fill in from this receipt.',!got.length)}};
