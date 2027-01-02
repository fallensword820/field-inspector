/* ---------- Actions ---------- */
/* ---------- Analytics (admin) ---------- */
function anRange(A){const t=parseYmd(today()),y=t.getFullYear(),m=t.getMonth(),f=d=>ymd(d),q0=m-m%3;
  if(A.range==='month')return [f(new Date(y,m,1)),f(new Date(y,m+1,0))];if(A.range==='last')return [f(new Date(y,m-1,1)),f(new Date(y,m,0))];
  if(A.range==='tq')return [f(new Date(y,q0,1)),f(new Date(y,q0+3,0))];if(A.range==='lq')return [f(new Date(y,q0-3,1)),f(new Date(y,q0,0))];
  if(/^q[1-4]$/.test(A.range)){const s=(+A.range[1]-1)*3;return [f(new Date(y,s,1)),f(new Date(y,s+3,0))]}
  if(/^y\d{4}$/.test(A.range)){const yy=+A.range.slice(1);return [f(new Date(yy,0,1)),f(new Date(yy,11,31))]}
  if(A.range==='year')return [f(new Date(y,0,1)),f(new Date(y,11,31))];if(A.range==='lastyear')return [f(new Date(y-1,0,1)),f(new Date(y-1,11,31))];
  if(A.range==='12m')return [f(new Date(y,m-11,1)),f(new Date(y,m+1,0))];if(A.range==='custom')return [A.from||'0000-01-01',A.to||'9999-12-31'];return ['0000-01-01','9999-12-31']}
const jobText=j=>{return [isWork(j)&&'work appointment '+workName(j),...jClients(j).flatMap(c=>[c.name,c.email,c.phone]),...jAgents(j).flatMap(r=>[r.name,r.company,r.email]),j.address,j.city,j.notes,j.access&&j.access.note,accLbl(j),...(j.services||[]).map(x=>x.name),insOf(j)&&insOf(j).name,(j.pay||{}).method,(j.pay||{}).note].filter(Boolean).join(' ').toLowerCase()};
/* Payment state worked out from the money (covers separate invoices too) */
const jPayState=j=>jobDue(j)<=0?'paid':jobPaid(j)>0?'partial':'unpaid';
/* The jobs the Analytics filters pick (no time off, no radon pickups). pool = the same filters without the dates, for cash-basis income. */
async function anList(){const A=S.an||(S.an={range:'year',q:'',insp:''});const [from,to]=anRange(A),q=(A.q||'').trim().toLowerCase();
  const all=await DB.view('jobs');
  const pool=all.filter(j=>isJob(j)&&j.date&&(!A.insp||jIns(j).includes(A.insp))&&(!A.svc||(j.services||[]).some(x=>(x.name||'').trim().toLowerCase()===A.svc))
    &&(!A.pay||(j.status!=='cancelled'&&jPayState(j)===A.pay))&&(!q||q.split(/\s+/).every(w=>jobText(j).includes(w))));
  const list=pool.filter(j=>j.date>=from&&j.date<=to).sort((a,b)=>(b.date+b.start).localeCompare(a.date+a.start));
  return {A,from,to,q,list,pool,all}}

/* ---------- Expenses and the tax report (Jacob 2026-12-11) ----------
   Expenses live in their own 'expenses' store and sync with the office data. Categories follow IRS Schedule C, Part II,
   so the tax summary adds up by line number. Driving to jobs can count as business miles automatically
   (round trip from the office, at the IRS standard rate for that year). Not tax advice: a starting point for the tax preparer. */
const EXPCAT=[['adv','Advertising and marketing','8','Advertising'],['mile','Business miles (IRS standard rate)','9','Business miles'],['car','Car and truck, actual costs (gas, repairs)','9','Car costs'],['fees','Commissions and fees (card fees, referral fees)','10','Fees'],
  ['labor','Contract labor (1099 inspectors, helpers)','11','Contract labor'],['equip','Equipment and tools (drone, ladders, meters)','13','Equipment'],['ins','Insurance (E&O, general liability)','15','Insurance'],['int','Interest (business loans, cards)','16b','Interest'],
  ['legal','Legal and professional (accountant, lawyer)','17','Accountant, legal'],['office','Office expense (postage, printer, paper)','18','Office'],['rentv','Rent: vehicles and equipment','20a','Equipment rent'],['rent','Rent: office or storage','20b','Office rent'],
  ['repair','Repairs and maintenance','21','Repairs'],['supplies','Supplies (shoe covers, test kits, batteries)','22','Supplies'],['tax','Taxes and licenses (inspector license, permits)','23','Licenses, taxes'],['travel','Travel (overnight trips)','24a','Travel'],
  ['meals','Meals (50% deductible)','24b','Meals (50%)'],['util','Utilities and phone','25','Utilities, phone'],['wages','Wages (W-2 employees)','26','Wages'],['other','Other: software, dues, training, lab fees','27a','Other'],
  /* the part of a refund above what was paid (08h). It comes from the booking, so it isn't a choice when typing in an expense */
  ['refx','Refunds above what was paid (settlements)','27a','Refund above the fee','auto'],
  /* S corp only (Jacob 2026-12-19): owners' payroll, benefits and distributions. Schedule C has no line for owner pay or distributions. */
  ['offpay','Officer pay (owner salary through payroll)','','Officer pay','sc'],['shhealth','Owner health insurance (2%+ shareholder, goes on their W-2)','','Owner health ins.','sc'],
  ['benefit','Employee benefits (staff health insurance)','14','Employee benefits','sc'],['pension','Retirement plan contributions','19','Retirement plan','sc'],
  ['dist','Owner distribution (not an expense)','','Distribution','sc']];
/* Business tax form (Jacob 2026-12-19): LLC taxed as an S corporation files Form 1120-S. Setting in Bookkeeping can switch back to Schedule C.
   OFF.bk.form 'scorp' (default) | 'schc'. Line '' = not a deduction on that form (counts as $0). */
const SCORP_LN={adv:'16',mile:'20',car:'20',fees:'20',labor:'20',equip:'20',ins:'20',int:'13',legal:'20',office:'20',rentv:'11',rent:'11',repair:'9',supplies:'20',tax:'12',travel:'20',meals:'20',util:'20',wages:'8',other:'20',offpay:'7',shhealth:'7',benefit:'18',pension:'17',refx:'20',dist:''};
const F1120S={'7':'Compensation of officers','8':'Salaries and wages','9':'Repairs and maintenance','11':'Rents','12':'Taxes and licenses','13':'Interest','14':'Depreciation','16':'Advertising','17':'Pension, profit-sharing plans','18':'Employee benefit programs','20':'Other deductions'};
const isSCorp=()=>(bkOf().form||'scorp')==='scorp';
const TF=()=>isSCorp()?{sc:true,name:'Form 1120-S (S corporation)',short:'Form 1120-S',col:'Form 1120-S line',names:F1120S,order:['7','8','9','11','12','13','14','16','17','18','20'],gross:'1a',oth:'5',gi:'6',tot:'21',net:'22',netName:'Ordinary business income'}
  :{sc:false,name:'Schedule C',short:'Schedule C',col:'Schedule C line',names:SCHC,order:SCHC_ORDER,gross:'1',oth:'6',gi:'7',tot:'28',net:'31',netName:'Net profit'};
const expLn=k=>isSCorp()?(SCORP_LN[k]!=null?SCORP_LN[k]:'20'):expCat(k)[2];
const lnName=ln=>TF().names[ln]||'';
const catOK=(k,cur)=>{const c=EXPCAT.find(x=>x[0]===k);return !!c&&(!c[4]||c[4]==='sc'&&isSCorp()||k===cur)};
const SCHC={'14':'Employee benefit programs','19':'Pension and profit-sharing plans','8':'Advertising','9':'Car and truck expenses','10':'Commissions and fees','11':'Contract labor','13':'Depreciation and section 179','15':'Insurance (other than health)','16b':'Interest (other)','17':'Legal and professional services','18':'Office expense','20a':'Rent or lease: vehicles, machinery, equipment','20b':'Rent or lease: other business property','21':'Repairs and maintenance','22':'Supplies','23':'Taxes and licenses','24a':'Travel','24b':'Deductible meals','25':'Utilities','26':'Wages','27a':'Other expenses'};
const SCHC_ORDER=['8','9','10','11','13','14','15','16b','17','18','19','20a','20b','21','22','23','24a','24b','25','26','27a'];
const expCat=k=>EXPCAT.find(c=>c[0]===k)||EXPCAT[EXPCAT.length-1];
const mileRate=d=>{const R=OFF.mileRates||{},y=String(d||today()).slice(0,4);if(has(R[y]))return +R[y];const ys=Object.keys(R).filter(k=>has(R[k])).sort();if(!ys.length)return 0.725;
  const lo=ys.filter(k=>k<=y);return +R[lo.length?lo[lo.length-1]:ys[0]]};
const r2=n=>Math.round((+n||0)*100)/100;
const expAmt=e=>e.cat==='mile'?r2((+e.miles||0)*(has(e.rate)?+e.rate:mileRate(e.date))):r2(e.amt);
const expDed=e=>!expLn(e.cat)?0:e.cat==='meals'?r2(expAmt(e)/2):expAmt(e);
/* The days an expense counts on, as [day it counts, day it was bought]. On an S corp, something a person paid for counts on the day the business paid them
   back (Jacob 2027-01-01), so December's receipt paid back in January is next year's expense. Not paid back yet: listed on the day it was bought, counted as $0.
   bought = true goes by the day it was bought (a contractor's 1099 is for the year they got the money). */
function expDays(e,from,to,bought){if(bought||!e.oopBy||!isSCorp())return expOcc(e,from,to).map(d=>[d,d]);
  return expOcc(e,'0000-01-01','9999-12-31').map(d=>{const r=e.rep?(e.reimbBy||{})[d]:e.reimb;return [r&&r.at>d?r.at:d,d]}).filter(([x])=>x>=from&&x<=to)}
/* Every expense row in the dates: the ones typed in, plus driving to jobs (one row per job, not saved) */
async function expRows(A,from,to,all){const rows=[];
  for(const e of await DB.view('expenses'))if(e.date&&!isInc(e)&&(!A.insp||e.insp===A.insp))for(const [dt,d] of expDays(e,from,to,A.bought))rows.push({...e,id:e.rep?e.id+'@'+d:e.id,sid:e.id,date:dt,occ:d,rcpt:e.rep?((e.rcptBy||{})[d]||[]):(e.rcpt||[]),reimb:e.oopBy?(e.rep?(e.reimbBy||{})[d]:e.reimb)||null:null,amount:expAmt(e),ded:expDed(e)});
    for(const r of rows)if(r.oopBy&&!r.reimb&&isSCorp()&&!r.pend){r.pend=true;r.ded=0}
  /* What a refund gave back above what was paid: an expense on the refund's day, not income below zero (08h, Jacob 2027-01-02) */
  for(const j of all||await DB.view('jobs'))if(isJob(j)&&(!A.insp||jIns(j).includes(A.insp)))for(const p of payEvents(j))if(p.extra>0&&p.date>=from&&p.date<=to)rows.push({id:`refx:${j.id}:${p.id||p.i}`,jobId:j.id,refx:true,date:p.date,cat:'refx',amount:r2(p.extra),ded:r2(p.extra),vendor:(p.vb?p.vb.to||{}:billTo(j,p.bid)).name||addrOf(j)||'Client',note:[`Refund above what was paid, invoice ${p.vb?voidNo(j,p.vb):billNo(j,p.bid)}`,p.note].filter(Boolean).join(': '),insp:A.insp||jIns(j)[0]||''});
  if(OFF.mileJobs!==false){const tod=today();for(const j of all||await DB.view('jobs')){if(!isJob(j)||!j.date||j.date<from||j.date>to||j.date>tod||j.status==='cancelled'||!has(j.miles)||+j.miles<=0)continue;
    /* One row for each inspector who drove, so each person's own log has it */
    const mi=r2(+j.miles*2),rate=mileRate(j.date),amount=r2(mi*rate),pd=isSCorp()&&!bkOf().mileReimb,dr=jDrivers(j);
    for(const who of dr.length?dr:[''])if(!A.insp||who===A.insp)rows.push({id:'job:'+j.id+(who&&who!==dr[0]?':'+who:''),jobId:j.id,auto:true,date:j.date,cat:'mile',miles:mi,rate,amount,ded:pd?0:amount,pend:pd,vendor:addrOf(j),note:'Drive to inspection and back'+((j.services||[]).length?' ('+j.services.map(x=>x.name).filter(Boolean).join(', ')+')':''),insp:who})}}
  /* Work appointments with miles count from their day on, by the same pay-back rule as driving to jobs */
  {const tod=today(),pd=isSCorp()&&!bkOf().mileReimb;for(const j of all||await DB.view('jobs')){if(!isWork(j)||!j.date||j.date<from||j.date>to||j.date>tod||j.status==='cancelled'||!(+j.rtMiles>0))continue;
    const mi=r2(j.rtMiles),rate=mileRate(j.date),amount=r2(mi*rate),dr=jDrivers(j);for(const who of dr.length?dr:[''])if(!A.insp||who===A.insp)rows.push({id:'job:'+j.id+(who&&who!==dr[0]?':'+who:''),jobId:j.id,auto:true,work:true,date:j.date,cat:'mile',miles:mi,rate,amount,ded:pd?0:amount,pend:pd,vendor:[j.place,addrOf(j)].filter(Boolean).join(', '),note:[j.what,j.notes].filter(Boolean).join(': '),insp:who})}}
  return rows.sort((a,b)=>b.date.localeCompare(a.date)||(a.auto?1:0)-(b.auto?1:0))}
/* Income in the dates. Cash basis: money counts on the day it was paid (each invoice's payment date). Accrual: the job's price on the job's date. */
function payEvents(j){return [...rcptIds(j).flatMap(bid=>taxShares(payList(j,bid),billTotal(j,bid),billTax(j,bid)).map(x=>({...x,bid}))),
    ...(j.voidBills||[]).flatMap(b=>taxShares(voidPays(j,b),+b.total||0,voidTax(j,b)).map(x=>({...x,bid:b.id,vb:b})))].map(x=>({...x,amt:x.kind==='refund'?-x.amt:x.amt,date:x.date||j.date,method:x.method||''}))}
/* The sales tax in each payment: worked out on the running total, so the parts always add up to the invoice's own tax to the cent (Jacob 2027-01-01) */
function taxShares(L,tot,tx){let paid=0,had=0;return L.map(x=>{paid=r2(paid+(x.kind==='refund'?-x.amt:x.amt));const now=tot>0&&tx?r2(paid*tx/tot):0,tax=r2(now-had);had=now;return {...x,tax}})}
/* A voided separate invoice keeps the money that was paid on it: it came in, so it stays in income until a refund is recorded (Jacob 2027-01-01) */
const voidPays=(j,b)=>payList({...j,bills:[b]},b.id).map(x=>x.first&&!has((b.pay||{}).amount)?{...x,amt:r2(b.total)}:x);
const voidTax=(j,b)=>has(b.tax)?+b.tax:taxRateOf(j)?r2((+b.total||0)-(+b.total||0)/(1+taxRateOf(j)/100)):0;
const voidPaid=j=>r2((j.voidBills||[]).reduce((s,b)=>s+voidPays(j,b).reduce((t,x)=>t+(x.kind==='refund'?-x.amt:x.amt),0),0));
function incomeRows(A,from,to,pool){const out=[];
  /* Sales tax collected is owed to the state, not income (Jacob 2026-12-20), so each payment's tax share is left out */
  if((A.basis||'cash')==='cash'){for(const j of pool)for(const p of payEvents(j))if(p.date>=from&&p.date<=to)out.push({j,date:p.date,amt:r2(p.amt-p.tax)})}
  /* Accrual: the job's price on its date; refunds come off on their own dates; a cancelled job counts the money kept (cancellation fee) */
  else for(const j of pool){const ev=payEvents(j),refs=ev.filter(p=>p.amt<0&&!p.vb);
    if(j.status==='cancelled'){const kept=r2(ev.reduce((s,p)=>s+p.amt-p.tax,0));if(kept>0&&j.date>=from&&j.date<=to)out.push({j,date:j.date,amt:kept});continue}
    if(j.date>=from&&j.date<=to)out.push({j,date:j.date,amt:jobTotal(j)});
    for(const p of refs)if(p.date>=from&&p.date<=to)out.push({j,date:p.date,amt:r2(p.amt-p.tax)})}
  return out}
/* oth = income not from a job (incRows): line 1 adds to gross receipts, line 6 is other income. gi = gross income (line 7). */
function schedC(inc,ex,oth=[]){const L=new Map(),T=TF();for(const e of ex){const ln=expLn(e.cat);if(!ln||!e.ded)continue;L.set(ln,r2((L.get(ln)||0)+e.ded))}
  const l1o=r2(oth.filter(x=>x.line!=='6').reduce((t,x)=>t+x.amt,0)),l6=r2(oth.filter(x=>x.line==='6').reduce((t,x)=>t+x.amt,0));
  const gross=r2(inc.reduce((t,x)=>t+x.amt,0)+l1o),gi=r2(gross+l6),tot=r2([...L.values()].reduce((t,v)=>t+v,0));
  return {gross,l1o,l6,gi,lines:T.order.filter(k=>L.get(k)).map(k=>[k,T.names[k],L.get(k)]),tot,net:r2(gi-tot),T}}
const csvCell=v=>{v=v==null?'':String(v);if(/^[=+\-@]/.test(v)&&!/^-?\d/.test(v))v="'"+v;return /[",\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
const csvBlob=(H,rows)=>new Blob(['﻿'+[H,...rows].map(r=>r.map(csvCell).join(',')).join('\r\n')],{type:'text/csv'});
const rngName=(from,to)=>from==='0000-01-01'?'all dates':from+' to '+to;
async function exportExpCSV(){const {A,from,to,all}=await anList(),rows=await expRows(A,from,to,all);if(!rows.length){toast('No expenses in these dates.');return}
  const n2=v=>r2(v).toFixed(2);
  const out=[...rows].reverse().map(e=>{const c=expCat(e.cat),ln=expLn(e.cat);return [e.date,ln||'Not a deduction',lnName(ln),c[1],e.vendor||'',e.note||'',(inspById(e.insp)||{}).name||'',e.cat==='mile'?e.miles:'',e.cat==='mile'?e.rate:'',n2(e.amount),n2(e.ded),e.work?'Work appointment':e.auto||e.refx?'From the job':'Typed in',e.rep?repLbl(e.rep):'',(e.rcpt||[]).length?'Yes':'',e.oopBy?'Out of pocket':e.auto?'':'Business',e.oopBy?personName(e.oopBy):'',e.reimb?e.reimb.at:'',e.reimb?e.reimb.method:'',e.oopBy&&!e.reimb?n2(e.amount):'']});
  await saveBlob(`expenses ${rngName(from,to)}.csv`,csvBlob(['Date',TF().col,'Line name','Category','Paid to / where','What for','Inspector','Miles','Rate per mile','Amount $','Deductible $','Source','Repeats','Receipt photo','Paid with','Paid by','Paid back on','Paid back how','Still owed $'],out),'text/csv')}
/* Each person has their own mileage log (Jacob 2026-12-21). Groups miles rows by who drove; miles with nobody picked come last. */
function mileByPerson(rows){const m=new Map();for(const e of rows)if(e.cat==='mile'){const id=inspById(e.insp)?e.insp:'';(m.get(id)||m.set(id,[]).get(id)).push(e)}
  return [...OFF.inspectors.map(x=>x.id),''].filter(id=>m.has(id)).map(id=>{const l=m.get(id);return {id,name:id?inspById(id).name||'(no name)':'No person picked',rows:l,mi:r2(l.reduce((t,e)=>t+(+e.miles||0),0)),amt:r2(l.reduce((t,e)=>t+e.amount,0))}})}
const fileSafe=s=>String(s).replace(/[\\/:*?"<>|]+/g,' ').trim()||'no name';
const mileWho=async G=>{const k=await pick('Whose mileage log?','Each person has their own.',G.map((g,i)=>['g'+i,`${g.name} · ${g.mi.toLocaleString()} mi`,'']));return k?G[+k.slice(1)]:null};
async function exportMileCSV(who){const {A,from,to,all}=await anList(),G=mileByPerson(await expRows(A,from,to,all));if(!G.length){toast('No business miles in these dates.');return}
  const g=who!==undefined?G.find(x=>x.id===who):G.length===1?G[0]:await mileWho(G);if(!g)return;const rows=g.rows;
  const out=[...rows].reverse().map(e=>[e.date,e.auto?OFF.address||'Office':'',e.vendor||'',e.note||'',(inspById(e.insp)||{}).name||'',e.miles,e.rate,r2(e.amount).toFixed(2)]);
  out.push(['Total','','','','',r2(rows.reduce((t,e)=>t+(+e.miles||0),0)),'',r2(rows.reduce((t,e)=>t+e.amount,0)).toFixed(2)]);
  await saveBlob(`mileage log ${fileSafe(g.name)} ${rngName(from,to)}.csv`,csvBlob(['Date','Start','Destination','Business purpose','Driver','Miles','Rate per mile','Deduction $'],out),'text/csv')}
async function exportTaxCSV(){const {A,from,to,pool,all}=await anList(),inc=incomeRows(A,from,to,pool),ex=await expRows(A,from,to,all),C=schedC(inc,ex,await incRows(A,from,to)),n2=v=>r2(v).toFixed(2);
  const out=[['','Dates',from==='0000-01-01'?'All dates':fmtDate(from)+' to '+fmtDate(to)],['','Income counted',(A.basis||'cash')==='cash'?'When paid (cash basis)':'When booked (accrual)'],...taxLines(C,n2,[]),
    ['','Business miles',r2(ex.filter(e=>e.cat==='mile').reduce((t,e)=>t+(+e.miles||0),0))],['','Prepared by Field Inspector. Not tax advice; review with your tax preparer.','']];
  await saveBlob(`tax summary ${rngName(from,to)}.csv`,csvBlob([TF().col,'Item','Amount $'],out),'text/csv')}
/* S corp extras under the tax summary: owner pay vs distributions, and out-of-pocket not paid back yet */
function scorpSums(ex){const t=k=>r2(ex.filter(e=>e.cat===k).reduce((s,e)=>s+e.amount,0));return {off:t('offpay'),hl:t('shhealth'),dist:t('dist'),pend:r2(ex.filter(e=>e.pend).reduce((s,e)=>s+e.amount,0))}}
function scorpPkgRows(ex,n2){const S=scorpSums(ex);return [['','Officer pay (in line 7)',n2(S.off)],['','Owner health insurance (in line 7; add to the owner\'s W-2 box 1)',n2(S.hl)],['','Owner distributions (Schedule K line 16d, not a deduction)',n2(S.dist)],
  ...(S.pend?[['','Paid personally, not paid back yet (not counted)',n2(S.pend)]]:[])]}
/* Tax summary lines for the form in use (CSV rows) */
function taxLines(C,n2,extra){const T=C.T||TF();return [[T.gross,'Gross receipts',n2(C.gross)],...extra,...(C.l1o?[['','  of which work not booked as a job',n2(C.l1o)]]:[]),...(C.l6?[[T.oth,'Other income',n2(C.l6)]]:[]),[T.gi,T.sc?'Total income':'Gross income',n2(C.gi)],...C.lines.map(([k,n,v])=>[k,n,n2(v)]),[T.tot,T.sc?'Total deductions':'Total expenses',n2(C.tot)],[T.net,T.sc?T.netName+' (goes to the owners\' K-1s)':'Net profit (before home office, line 30)',n2(C.net)]]}
/* ---------- Bookkeeping (Jacob 2026-12-15): payments and refunds, past due, invoice numbers, voids, sales tax, 1099 contractors,
   year-end package for the accountant, keeping records. Records only: no payment system is ever linked. ----------
   Payments: the first payment is pay {status, method, amount, date, note} as before; any more payments and refunds go in
   pay.more [{id, kind:'pay'|'refund', date, amt, method, note}]. A refund is money given back: it lowers income on its date
   but does not make the invoice owed again.
   Invoice numbers: a job saved after this feature started (OFF.bkStart) gets j.invNo once and keeps it for good: the letter of
   the person who booked it plus the next number for that letter (J1001, T1001, M1001), so phones that book offline never collide.
   A separate invoice gets b.no (2, 3, ...) once and never reuses it. Removing a separate invoice voids it (j.voidBills);
   deleting a job that has a number or money voids the job instead (j.void), so the records stay complete.
   Sales tax: off by default. When it is on, new jobs carry j.taxRate (a copy of the rate when booked) and every invoice
   gets a tax line on its own items. */
const BK0={payDays:0,invStart:1001,invPfx:{},tax:{on:false,rate:'',name:'Sales tax'},contractors:[]};
const bkOf=()=>({...BK0,...(OFF.bk||{}),tax:{...BK0.tax,...((OFF.bk||{}).tax||{})}});
function bkStart(){if(!OFF.bkStart){OFF.bkStart=Date.now();saveOffSoon()}return OFF.bkStart}
const PAYM2=['Square','PayPal','Cash','Check','Card','Other'];
/* Payments beyond the first, and refunds */
const payMore=p=>Array.isArray(p&&p.more)?p.more:[];
const payExtra=(p,kind)=>r2(payMore(p).filter(x=>(x.kind||'pay')===kind).reduce((s,x)=>s+(+x.amt||0),0));
const billRefund=(j,bid)=>payExtra(billPay(j,bid),'refund');
const jobRefund=j=>r2(rcptIds(j).reduce((s,id)=>s+billRefund(j,id),0));
/* Every payment and refund on one invoice, oldest first */
function payList(j,bid){const p=billPay(j,bid),out=[],base=billPaid0(j,bid);
  if(base>0)out.push({kind:'pay',amt:base,date:p.date||(p.at?ymd(new Date(p.at)):j.date&&j.date<=today()?j.date:j.updatedAt?ymd(new Date(j.updatedAt)):today()),method:p.method||'',note:p.note||'',first:true});
  for(const [i,x] of payMore(p).entries())if(+x.amt>0||+x.extra>0)out.push({...x,kind:x.kind||'pay',amt:r2(x.amt),i});
  return out.sort((a,b)=>(a.date||'').localeCompare(b.date||''))}
const payLbl=x=>`${x.kind==='refund'?'Refunded':'Paid'}${x.method?(x.kind==='refund'?' by ':' by ')+x.method:''}${x.date?' on '+fmtDate(x.date):''}${x.note?' · '+x.note:''}`;
/* Sales tax */
const taxRateOf=j=>has(j&&j.taxRate)&&+j.taxRate>0?+j.taxRate:0;
const billTax=(j,bid)=>taxRateOf(j)?BILLM.get(j,'x:'+bid,()=>r2(billLines(j,bid).filter(l=>l.tax).reduce((s,l)=>s+l.v,0))):0;
const jobTax=j=>r2(rcptIds(j).reduce((s,id)=>s+billTax(j,id),0));
/* Due date and past due */
const addDays=(d,n)=>{const x=parseYmd(d);x.setDate(x.getDate()+(+n||0));return ymd(x)};
const jDueDate=j=>j.dueDate||BILLM.get(j,'due',()=>addDays(j.date,bkOf().payDays));
const pastDue=j=>!!j&&isJob(j)&&!j.hold&&!j.void&&j.status!=='cancelled'&&jobDue(j)>0&&!!j.date&&today()>jDueDate(j);
const daysLate=j=>BILLM.get(j,'late',()=>Math.max(0,Math.round((parseYmd(today())-parseYmd(jDueDate(j)))/864e5)));
/* Invoice numbers */
const meId=()=>localGet('mestaff')&&(OFF.staff||[]).some(x=>x.id===localGet('mestaff'))?localGet('mestaff'):(localGet('myinsp')||'');
const pfxOf=id=>{const B=bkOf(),x=people().find(p=>p.id===id);return String((B.invPfx||{})[id]||(x&&x.name||'').trim().charAt(0)||'A').toUpperCase().replace(/[^A-Z0-9]/g,'')||'A'};
function nextInvNo(all,pfx){let n=(+bkOf().invStart||1001)-1;const re=new RegExp('^'+pfx+'(\\d+)$');for(const j of all){const m=re.exec(j.invNo||'');if(m)n=Math.max(n,+m[1])}return pfx+(n+1)}
/* Two devices of one person booking while offline can hand out the same number. After a sync the later one gets the next free number;
   the old number is kept in j.invOld (Jacob 2026-12-20). */
async function invDupFix(){const all=await DB.all('jobs'),by=new Map();for(const j of all)if(j.invNo){const a=by.get(j.invNo)||[];a.push(j);by.set(j.invNo,a)}
  let n=0;for(const [no,a] of by){if(a.length<2)continue;a.sort((x,y)=>(x.invAt||x.createdAt||0)-(y.invAt||y.createdAt||0)||String(x.id).localeCompare(String(y.id)));
    const pfx=(/^([A-Z0-9]*?)\d+$/.exec(no)||[])[1]||'A';for(const j of a.slice(1)){j.invOld=[...(j.invOld||[]),no];j.invNo=nextInvNo(all,pfx);j.invAt=Date.now();j.updatedAt=Date.now();await putO('jobs',j,true);n++}}
  if(n)toast(`${n} invoice number${n===1?' was':'s were'} used on two devices while offline and ${n===1?'was':'were'} given a new number.`);return n}
async function giveInvNo(j){const st=bkStart();if(j.invNo||!isJob(j)||j.hold||j.kind==='quote'||(!S.jobNew&&(j.createdAt||0)<st))return;j.invNo=nextInvNo(await DB.all('jobs'),pfxOf(meId()));j.invAt=Date.now()}
const nextBillNo=j=>Math.max(1,...billsOf(j).map((b,i)=>+b.no||i+2),...(j.voidBills||[]).map(b=>+b.no||0))+1;
/* Contractors (1099-NEC). Payments by card or PayPal are left out: the card company reports those on a 1099-K. */
const CONTPAY=['Check','Cash','Direct deposit (ACH)','Zelle','Card','PayPal or Venmo (business)','Other'];
const contById=id=>(bkOf().contractors||[]).find(c=>c.id===id);
const nec1099Min=y=>+y>=2026?2000:600;
const contCounts=m=>!/^(Card|PayPal)/.test(m||'');
/* All payment events for the year (cash basis), with invoice, payer and the sales tax share of each one */
function bkPayEvents(jobs,from,to){const out=[];for(const j of jobs){if(!isJob(j))continue;
  for(const x of payEvents(j)){if(x.date<from||x.date>to)continue;const b=x.vb;
    out.push({j,bid:x.bid,date:x.date,amt:x.amt,kind:x.kind,method:x.method,...(x.extra?{extra:x.extra}:{}),note:[x.note,x.extra>0&&`plus $${r2(x.extra).toFixed(2)} above what was paid, listed in expenses`,b&&'Invoice voided'].filter(Boolean).join(' · '),no:b?voidNo(j,b):billNo(j,x.bid),payer:(b?b.to||{}:billTo(j,x.bid)).name||'',tax:x.tax})}}
  return out.sort((a,b)=>a.date.localeCompare(b.date))}
const voidNo=(j,b)=>rcptNo(j)+'-'+b.no;
/* Every invoice dated in the range, voided ones too */
function bkInvoices(jobs,from,to){const out=[];for(const j of jobs){if(!isJob(j)||j.hold||!j.date||j.date<from||j.date>to||(j.visit&&!(j.services||[]).length))continue;
  const vj=j.status==='cancelled';for(const bid of rcptIds(j)){const tot=billTotal(j,bid);if(!tot&&vj&&!payList(j,bid).length)continue;
    const paid=billPaid(j,bid),ref=billRefund(j,bid),due=billDue(j,bid);
    out.push({j,bid,no:billNo(j,bid),date:j.date,dueDate:jDueDate(j),to:billTo(j,bid).name||'',kind:bid==='main'?'Client':billToLbl(billsOf(j).find(b=>b.id===bid)),
      sub:r2(tot-billTax(j,bid)),tax:billTax(j,bid),tot,paid,ref,due:vj?0:due,
      over:billOver(j,bid),st:j.void?'Void':vj?(paid?'Cancelled (paid)':'Cancelled'):billOver(j,bid)>0?'Overpaid':due<=0?'Paid':today()>jDueDate(j)?'Past due':paid?'Part paid':'Unpaid'})}
  for(const b of j.voidBills||[]){const vp=voidPays(j,b),add=k=>r2(vp.filter(x=>x.kind===k).reduce((s,x)=>s+x.amt,0)),tax=voidTax(j,b);out.push({j,bid:b.id,no:voidNo(j,b),date:j.date,dueDate:'',to:(b.to||{}).name||'',kind:billToLbl(b),sub:r2((b.total||0)-tax),tax,tot:b.total||0,paid:add('pay'),ref:add('refund'),due:0,st:'Void',voidAt:b.voidAt,voidBy:b.voidBy})}}
  return out.sort((a,b)=>a.date.localeCompare(b.date)||String(a.no).localeCompare(String(b.no)))}
/* 1099 totals for a year */
async function bk1099(y){const from=y+'-01-01',to=y+'-12-31',m=new Map();
  for(const e of await expRows({bought:true},from,to,[]))if(e.cont&&!e.auto){const g=m.get(e.cont)||{c:contById(e.cont)||{id:e.cont,name:'(removed contractor)'},all:0,nec:0,n:0};g.n++;g.all=r2(g.all+e.amount);if(contCounts(e.payM))g.nec=r2(g.nec+e.amount);m.set(e.cont,g)}
  for(const c of bkOf().contractors||[])if(!m.has(c.id))m.set(c.id,{c,all:0,nec:0,n:0});
  return [...m.values()].sort((a,b)=>b.nec-a.nec)}
/* ----- A plain .zip (no compression) for the year-end package ----- */
const CRCT=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc32=u=>{let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=CRCT[(c^u[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0};
function makeZip(files){const enc=new TextEncoder(),parts=[],cen=[];let off=0;const d=new Date(),dt=((d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1))&0xFFFF,dd=(((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate())&0xFFFF;
  for(const f of files){const nm=enc.encode(f.name),data=typeof f.data==='string'?enc.encode(f.data):f.data,crc=crc32(data);
    const h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(8,0,true);h.setUint16(10,dt,true);h.setUint16(12,dd,true);h.setUint32(14,crc,true);h.setUint32(18,data.length,true);h.setUint32(22,data.length,true);h.setUint16(26,nm.length,true);h.setUint16(28,0,true);
    parts.push(new Uint8Array(h.buffer),nm,data);
    const c=new DataView(new ArrayBuffer(46));c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(10,0,true);c.setUint16(12,dt,true);c.setUint16(14,dd,true);c.setUint32(16,crc,true);c.setUint32(20,data.length,true);c.setUint32(24,data.length,true);c.setUint16(28,nm.length,true);c.setUint32(42,off,true);
    cen.push(new Uint8Array(c.buffer),nm);off+=30+nm.length+data.length}
  const csz=cen.reduce((s,u)=>s+u.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,csz,true);e.setUint32(16,off,true);
  return new Blob([...parts,...cen,new Uint8Array(e.buffer)],{type:'application/zip'})}
const csvText=(H,rows)=>'﻿'+[H,...rows].map(r=>r.map(csvCell).join(',')).join('\r\n');
const dataURLBytes=d=>{const b=atob(String(d).split(',')[1]||'');const u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
/* Everything the accountant needs for one year, in one .zip */
async function bkPackage(y){const from=y+'-01-01',to=y+'-12-31',all=await DB.all('jobs'),jobs=all.filter(isJob),n2=v=>r2(v).toFixed(2),files=[],insName=id=>(inspById(id)||{}).name||'';
  toast('Putting the package together…');
  const ev=bkPayEvents(jobs,from,to),inv=bkInvoices(jobs,from,to),ex=await expRows({},from,to,all),oth=await incRows({},from,to),C=schedC(ev.map(x=>({date:x.date,amt:r2(x.amt-x.tax)})),ex,oth),taxIn=r2(ev.reduce((s,x)=>s+x.tax,0));
  const miles=ex.filter(e=>e.cat==='mile'),mi=r2(miles.reduce((t,e)=>t+(+e.miles||0),0)),N=await bk1099(y),min=nec1099Min(y);
  /* Receipt photos, named so they match the expense list */
  const rcName=new Map();let rn=0;
  for(const e of ex){const ids=e.rcpt||[];const nm=[];for(const id of ids){const r=await DB.get('receipts',id);if(!r||!r.d)continue;rn++;const f=`Receipts/${e.date} ${String(e.vendor||expCat(e.cat)[3]).replace(/[^\w\- ]+/g,'').trim().slice(0,40)} ${n2(e.amount)}${ids.length>1?' ('+(nm.length+1)+')':''}.jpg`;files.push({name:f,data:dataURLBytes(r.d)});nm.push(f.slice(9))}rcName.set(e.id,nm.join('; '))}
  const T=C.T;files.unshift({name:`1 Tax summary (${T.short}).csv`,data:csvText([T.col,'Item','Amount $'],[['','Tax year',String(y)],['','Tax form',T.name],['','Income counted','When paid (cash basis)'],...taxLines(C,n2,[]),...(taxIn?[['','Sales tax collected (owed to the state, not in the income above)',n2(taxIn)]]:[]),...(T.sc?scorpPkgRows(ex,n2):[]),['','Business miles',String(mi)],['','Refunds given (already taken out of line 1)',n2(-ev.filter(x=>x.kind==='refund').reduce((s,x)=>s+x.amt,0))],['','Prepared by Field Inspector. Not tax advice; review with your tax preparer.','']])});
  files.push({name:'2 Income - payments received.csv',data:csvText(['Date','Invoice number','Type','Paid by','Property','Inspector','Method','Amount $','Sales tax in it $','Note'],
    ev.map(x=>[x.date,x.no,x.kind==='refund'?'Refund':'Payment',x.payer,addrOf(x.j),jIns(x.j).map(insName).filter(Boolean).join(' + '),x.method,n2(x.amt),n2(x.tax),x.note]).concat([['Total','','','','','','',n2(ev.reduce((s,x)=>s+x.amt,0)),n2(taxIn),'']]))});
  /* Income by month and inspector (a job with two inspectors is split between them) */
  const ins=OFF.inspectors.map(x=>x.id),byM=new Map();for(const x of ev){const k=x.date.slice(0,7),r=byM.get(k)||byM.set(k,{t:0,by:{}}).get(k);const a=x.amt-x.tax;r.t+=a;const l=jIns(x.j);for(const id of l.length?l:['']){r.by[id]=(r.by[id]||0)+a/(l.length||1)}}
  files.push({name:'3 Income by month and inspector.csv',data:csvText(['Month',taxIn?'Total before sales tax $':'Total $',...OFF.inspectors.map(x=>x.name||'(no name)'),'No inspector'],[...byM.entries()].sort().map(([k,r])=>[k,n2(r.t),...ins.map(id=>n2(r.by[id]||0)),n2(r.by['']||0)]))});
  files.push({name:'4 Invoices.csv',data:csvText(['Invoice number','Date','Due date','Status','Bill to','Who pays','Property','Services','Subtotal $','Sales tax $','Total $','Paid $','Refunded $','Balance due $','Voided on'],
    inv.map(x=>[x.no,x.date,x.dueDate,x.st,x.to,x.kind,addrOf(x.j),x.bid==='main'?(x.j.services||[]).map(s=>s.name).filter(Boolean).join('; '):'',n2(x.sub),n2(x.tax),n2(x.tot),n2(x.paid),n2(x.ref),n2(x.due),x.voidAt?fmtDate(ymd(new Date(x.voidAt))):x.j.void?fmtDate(ymd(new Date(x.j.void.at))):'']))});
  const owed=jobs.filter(j=>j.status!=='cancelled'&&!j.hold&&j.date&&j.date<=to&&jobDue(j)>0);
  files.push({name:'5 Unpaid invoices.csv',data:csvText(['Invoice number','Date','Due date','Days late (today)','Bill to','Property','Balance due $'],owed.flatMap(j=>rcptIds(j).filter(id=>billDue(j,id)>0).map(id=>[billNo(j,id),j.date,jDueDate(j),String(daysLate(j)),billTo(j,id).name||'',addrOf(j),n2(billDue(j,id))])))});
  files.push({name:'6 Expenses.csv',data:csvText(['Date',T.col,'Line name','Category','Paid to / where','What for','Inspector','Miles','Rate per mile','Amount $','Deductible $','Contractor (1099)','How paid','Receipt photo file','Paid with'],
    [...ex].reverse().map(e=>{const c=expCat(e.cat),ln=expLn(e.cat);return [e.date,ln||'Not a deduction',lnName(ln),c[1],e.vendor||'',e.note||'',insName(e.insp),e.cat==='mile'?e.miles:'',e.cat==='mile'?e.rate:'',n2(e.amount),n2(e.ded),e.cont?(contById(e.cont)||{}).name||'(removed)':'',e.payM||'',rcName.get(e.id)||'',e.oopBy?'Out of pocket: '+personName(e.oopBy)+(e.reimb?(e.occ!==e.date?', bought '+e.occ:'')+', paid back '+e.reimb.at:', NOT paid back yet'+(T.sc?' (not counted)':'')):e.auto?'':'Business']}))});
  {const used=new Set();for(const g of mileByPerson(miles)){let nm=fileSafe(g.name);for(let k=2;used.has(nm.toLowerCase());k++)nm=fileSafe(g.name)+' '+k;used.add(nm.toLowerCase());files.push({name:`7 Mileage log - ${nm}.csv`,data:csvText(['Date','Start','Destination','Business purpose','Driver','Miles','Rate per mile','Deduction $'],[...g.rows].reverse().map(e=>[e.date,e.auto?OFF.address||'Office':(e.from||''),e.vendor||'',e.note||'',insName(e.insp),e.miles,e.rate,n2(e.amount)]).concat([['Total','','','','',String(g.mi),'',n2(g.amt)]]))})}}
  files.push({name:'8 Contractors 1099-NEC.csv',data:csvText(['Contractor','Business name','Address','Email','W-9 on file','Tax ID type','Tax ID last 4','Paid in '+y+' $','Counts for 1099-NEC $ (not card or PayPal)','Needs a 1099-NEC (at least $'+min+')'],
    N.map(g=>[g.c.name||'',g.c.biz||'',g.c.addr||'',g.c.email||'',g.c.w9?'Yes'+(g.c.w9At?' ('+g.c.w9At+')':''):'No',g.c.tinType||'',g.c.tin4||'',n2(g.all),n2(g.nec),g.nec>=min?'Yes, file by Jan 31':'No']))});
  if(taxIn||inv.some(x=>x.tax)){const m=new Map();for(const x of ev){const k=x.date.slice(0,7),r=m.get(k)||m.set(k,{s:0,t:0}).get(k);r.s+=x.amt-x.tax;r.t+=x.tax}
    files.push({name:'9 Sales tax collected.csv',data:csvText(['Month','Sales before tax $','Sales tax collected $'],[...m.entries()].sort().map(([k,r])=>[k,n2(r.s),n2(r.t)]).concat([['Total',n2([...m.values()].reduce((s,r)=>s+r.s,0)),n2(taxIn)]]))})}
  if(oth.length)files.push({name:'10 Income not from jobs.csv',data:csvText(['Date',T.col,'Paid by','What for','From statement','Amount $'],[...oth].reverse().map(e=>[e.date,e.line==='6'?T.oth:T.gross,e.vendor||'',e.note||'',e.acct||'',n2(e.amt)]).concat([['Total','','','','',n2(oth.reduce((s,e)=>s+e.amt,0))]]))});
  const bsF=await BS.files(+y);files.push(...bsF);
  files.unshift({name:'READ ME.txt',data:`${REP.company||'Field Inspector'}: records for ${y}\r\nMade ${new Date().toLocaleString()} by Field Inspector.\r\n\r\n1 Tax summary: ${T.name} lines, cash basis (income counts on the day it was paid).${T.sc?' Owner pay and distributions are listed under it.':''}\r\n2 Every payment and refund, with its invoice number.\r\n3 Income by month and inspector.\r\n4 Every invoice dated ${y}, voided ones included (numbers are never reused).\r\n5 Invoices still unpaid.\r\n6 Expenses by ${T.short} line; receipt photos are in the Receipts folder.${T.sc?' Expenses an owner or employee paid personally count once the business paid them back (accountable plan).':''}\r\n7 Mileage log, one file per person: date, start, destination, purpose and miles.\r\n8 Contractors paid, and who needs a 1099-NEC.\r\n${files.some(f=>f.name.startsWith('9'))?'9 Sales tax collected by month.\r\n':''}${oth.length?`10 Income not from inspection jobs (${T.short} line ${T.gross} or ${T.oth}).\r\n`:''}${bsF.length?'11 Balance sheet. 12 Book profit and tax profit. 13 The records behind them. All three are a DRAFT for accountant review.\r\n':''}\r\nTotals: income $${n2(C.gi)}, ${T.sc?'deductions':'expenses'} $${n2(C.tot)}, net $${n2(C.net)}, ${mi} business miles, ${rn} receipt photos.\r\nThe spreadsheets open in Excel or Google Sheets and import into QuickBooks.\r\nKeep this file for at least 7 years.\r\nNot tax advice; your tax preparer decides how each item is reported.\r\n`});
  await saveBlob(`${y} records for the accountant.zip`,makeZip(files),'application/zip');localSet('bkpkg',JSON.stringify({...JSON.parse(localGet('bkpkg')||'{}'),[y]:Date.now()}))}
/* Add a payment (a refund has its own box, 08h) */
function payDlg(amt){return new Promise(res=>{const o=document.createElement('div');o.className='overlay';
  o.innerHTML=`<form class="dialog" role="dialog" aria-modal="true" style="max-width:400px;text-align:left"><b>Record another payment</b>
   <div class="grid2"><label class="f">Amount ($)<input type="number" inputmode="decimal" step="0.01" min="0" name="a" value="${amt>0?r2(amt):''}" required></label><label class="f">Date<input type="date" name="d" value="${today()}" required></label></div>
   <label class="f">How<select name="m">${PAYM2.map(x=>`<option>${x}</option>`).join('')}</select></label>
   <label class="f">Note (check or transaction number, reason)<input type="text" name="n" placeholder="optional"></label>
   <div class="row"><button type="button" class="btn grow" data-x>Cancel</button><button class="btn grow primary">Save</button></div></form>`;
  document.body.appendChild(o);const F=o.querySelector('form');setTimeout(()=>F.elements.a.focus(),50);o.querySelector('[data-x]').onclick=()=>{o.remove();res(null)};
  F.onsubmit=ev=>{ev.preventDefault();if(!(+F.elements.a.value>0))return;o.remove();res({id:'pm-'+uid(),kind:'pay',amt:r2(F.elements.a.value),date:F.elements.d.value||today(),method:F.elements.m.value,note:F.elements.n.value.trim(),by:WHO(),at:Date.now()})}})}
/* The payment list and buttons under an invoice in the job editor */
function payMoreHTML(j,bid){const p=billPay(j,bid),M=payMore(p),due=billDue(j,bid),ov=billOver(j,bid);
  return `${ov>0?`<div class="anwarn">Overpaid by ${money(ov)}. Record a refund, or if it was meant for another invoice on this job, lower this payment and add it there.</div>`:''}${M.length?`<div class="list" style="margin:6px 0">${M.map((x,i)=>`<div class="li" style="cursor:default"><span class="grow">${esc(payLbl({...x,kind:x.kind||'pay'}))}</span><b class="${x.kind==='refund'?'neg':''}">${x.kind==='refund'?'-':''}${money(refAll(x))}</b>${x.rel&&RLS.all(j).some(r=>r.id===x.rel&&r.sign)?`<button type="button" class="btn small" data-rl="see" data-id="${esc(x.rel)}">Release</button>`:''}<button type="button" class="mini" data-a="o-pmdel" data-b="${bid}" data-i="${i}" data-x2="this entry" title="Tap twice to remove" aria-label="Remove this entry" style="color:var(--bad)">&times;</button></div>`).join('')}</div>`:''}
   <div class="row" style="flex-wrap:wrap">${due>0?`<button type="button" class="btn grow" data-a="o-pmore" data-b="${bid}" data-k="pay">+ Another payment</button>`:''}${billPaid(j,bid)>0?`<button type="button" class="btn grow" data-a="o-pmore" data-b="${bid}" data-k="refund">Record a refund</button>`:''}</div>${RLS.html(j,bid)}`}
/* ---------- W-2 payroll (Jacob 2026-12-20) ----------
   Records what the payroll service (Gusto, QuickBooks Payroll, ADP, a bookkeeper) already paid; the app does not figure withholding
   or file payroll taxes. Each payday is saved as expenses so the tax summary, P&L and year-end package pick it up with no extra code:
   gross pay -> 'wages' (or 'offpay' for an owner, 1120-S line 7) and the business's own payroll taxes -> 'tax' (line 12).
   Both records carry pr {run, emp, name, gross, wh, net, er, owner}; wh/net are for the per-person W-2 check only. */
const prRuns=ex=>{const m=new Map();for(const e of ex)if(e.pr&&e.pr.run){const r=m.get(e.pr.run)||{...e.pr,date:e.date,ids:[]};r.ids.push(e.id);m.set(e.pr.run,r)}return [...m.values()].sort((a,b)=>b.date.localeCompare(a.date))};
async function bkPayrollCard(y,from,to,ed){const runs=prRuns((await DB.view('expenses')).filter(e=>e.date>=from&&e.date<=to)),by=new Map();
  for(const r of runs){const k=r.emp||r.name;const g=by.get(k)||{name:r.name,owner:r.owner,gross:0,wh:0,er:0,n:0};g.gross=r2(g.gross+(+r.gross||0));g.wh=r2(g.wh+(+r.wh||0));g.er=r2(g.er+(+r.er||0));g.n++;by.set(k,g)}
  const G=[...by.values()],tg=r2(G.reduce((s,g)=>s+g.gross,0)),te=r2(G.reduce((s,g)=>s+g.er,0));
  return `<div class="card"><div class="row" style="align-items:center"><b class="grow">Employee pay (W-2)</b><b>${money(Math.round(tg+te))}</b></div>
   <div class="muted">Copy each payday from your payroll service's report. The service figures the withholding, pays the payroll taxes and sends the W-2s; this keeps your books and tax summary matching it.</div>
   ${G.length?`<div style="overflow-x:auto"><table class="pltab"><tbody><tr><th style="text-align:left">${y}</th><th>Gross</th><th>Withheld</th><th>Employer tax</th></tr>${G.map(g=>`<tr><td>${esc(g.name||'Employee')}${g.owner?' <span class="muted">(owner)</span>':''}</td><td>${money(Math.round(g.gross))}</td><td>${money(Math.round(g.wh))}</td><td>${money(Math.round(g.er))}</td></tr>`).join('')}</tbody></table></div>
   <div class="muted">Gross pay should match box 1 of each W-2 (before pre-tax benefits). Employer tax = the business's share of Social Security and Medicare plus unemployment.</div>
   <div class="list" style="margin-top:6px">${runs.slice(0,12).map(r=>`<button class="li" data-a="o-prun" data-id="${esc(r.run)}"><span class="grow">${esc(fmtDate(r.date))} · ${esc(r.name||'Employee')}</span><b>${money(+r.gross||0)}</b></button>`).join('')}</div>`:'<div class="muted" style="margin-top:6px">No paydays recorded for '+y+'.</div>'}
   ${ed?'<button class="btn" data-a="o-prun" style="margin-top:6px">+ Record a payday</button>':''}</div>`}
async function prDlg(run){const ex=run?(await DB.all('expenses')).filter(e=>e.pr&&e.pr.run===run):[],r0=ex[0]?{...ex[0].pr,date:ex[0].date}:{run:'pr-'+uid(),date:today(),emp:'',name:'',gross:'',wh:'',net:'',er:'',owner:false};
  const P=people();return new Promise(res=>{const o=document.createElement('div');o.className='overlay';
  o.innerHTML=`<form class="dialog" role="dialog" aria-modal="true" style="max-width:440px;text-align:left" autocomplete="off"><b>${run?'Change payday':'Record a payday'}</b>
   <div class="muted">Numbers from your payroll service's report for this payday.</div>
   <div class="grid2"><label class="f">Payday<input type="date" name="d" value="${esc(r0.date)}" required></label><label class="f">Employee<select name="p">${P.map(x=>`<option value="${esc(x.id)}" ${x.id===r0.emp?'selected':''}>${esc(x.name)}</option>`).join('')}<option value="" ${r0.emp?'':'selected'}>Someone else</option></select></label></div>
   <label class="f">Name (if someone else)<input type="text" name="n" value="${esc(r0.emp?'':r0.name||'')}"></label>
   <label style="display:flex;gap:10px;align-items:center;margin:8px 0;font-weight:600"><input type="checkbox" name="o" ${r0.owner?'checked':''} style="width:auto;flex:none"><span>This person is an owner (officer pay)</span></label>
   <div class="grid2"><label class="f">Gross pay ($)<input type="number" inputmode="decimal" step="0.01" name="g" value="${esc(r0.gross)}" required></label><label class="f">Withheld from check ($)<input type="number" inputmode="decimal" step="0.01" name="w" value="${esc(r0.wh)}" placeholder="all taxes taken out"></label></div>
   <div class="grid2"><label class="f">Net pay ($)<input type="number" inputmode="decimal" step="0.01" name="t" value="${esc(r0.net)}" placeholder="optional"></label><label class="f">Business payroll taxes ($)<input type="number" inputmode="decimal" step="0.01" name="e" value="${esc(r0.er)}" placeholder="employer share"></label></div>
   <div class="row">${run?'<button type="button" class="btn danger" data-x="del">Delete</button>':''}<button type="button" class="btn grow" data-x="no">Cancel</button><button class="btn grow primary">Save</button></div></form>`;
  document.body.appendChild(o);const F=o.querySelector('form');
  o.addEventListener('click',async ev=>{const b=ev.target.closest('[data-x]');if(!b)return;o.remove();
    if(b.dataset.x==='del'){if(await ask('Delete this payday?','Delete')){for(const e of ex)await delO('expenses',e.id);toast('Payday deleted');res('del')}else res(null)}else res(null)});
  F.onsubmit=async ev=>{ev.preventDefault();const g=r2(F.elements.g.value);if(!(g>0))return;const w=r2(F.elements.w.value),t=has(F.elements.t.value)?r2(F.elements.t.value):'',er=r2(F.elements.e.value);
    if(w>g){toast("Withheld can't be more than gross pay.");return}if(t!==''&&Math.abs(r2(g-w)-t)>.01&&!(await ask(`Gross ${money(g)} minus withheld ${money(w)} is ${money(r2(g-w))}, not ${money(t)}. Save anyway?`,'Save')))return;
    const emp=F.elements.p.value,nm=emp?((P.find(x=>x.id===emp)||{}).name||''):F.elements.n.value.trim(),own=F.elements.o.checked,d=F.elements.d.value||today();
    const pr={run:r0.run,emp,name:nm,gross:g,wh:w,net:t,er,owner:own},old=new Map(ex.map(e=>[e.pr.part,e]));o.remove();
    const mk=(part,cat,amt,vendor)=>({...(old.get(part)||{}),id:(old.get(part)||{}).id||'exp-'+uid(),date:d,cat,amt,vendor,note:part==='wage'?'W-2 pay':'Employer payroll taxes',pr:{...pr,part},updatedAt:Date.now()});
    await putO('expenses',mk('wage',own?'offpay':'wages',g,nm||'Employee'));
    if(er>0)await putO('expenses',mk('er','tax',er,'Payroll taxes'));else if(old.get('er'))await delO('expenses',old.get('er').id);
    toast('Payday saved');res('ok')}})}
/* Contractor card */
function contDlg(c0){return new Promise(res=>{const c=c0?{...c0}:{id:'ct-'+uid(),name:'',biz:'',addr:'',email:'',phone:'',w9:false,w9At:'',tinType:'',tin4:'',note:''},o=document.createElement('div');o.className='overlay';
  o.innerHTML=`<form class="dialog" role="dialog" aria-modal="true" style="max-width:440px;text-align:left" autocomplete="off"><b>${c0?'Change contractor':'Add a contractor'}</b>
   <div class="muted">Someone you pay for work who is not an employee, like a radon or termite tech or a helper.</div>
   <label class="f">Name<input type="text" name="name" value="${esc(c.name)}" required></label><label class="f">Business name (optional)<input type="text" name="biz" value="${esc(c.biz||'')}"></label>
   <label class="f">Mailing address (for the 1099)<textarea name="addr" rows="2">${esc(c.addr||'')}</textarea></label>
   <div class="grid2"><label class="f">Email<input type="email" name="email" value="${esc(c.email||'')}"></label><label class="f">Phone<input type="tel" name="phone" value="${esc(c.phone||'')}"></label></div>
   <label style="display:flex;gap:10px;align-items:center;margin:8px 0;font-weight:600"><input type="checkbox" name="w9" ${c.w9?'checked':''} style="width:auto;flex:none"><span>I have their W-9</span></label>
   <div class="grid2"><label class="f">W-9 date<input type="date" name="w9At" value="${esc(c.w9At||'')}"></label><label class="f">Tax ID type<select name="tinType">${['','SSN','EIN'].map(x=>`<option ${c.tinType===x?'selected':''} value="${x}">${x||'Not known'}</option>`).join('')}</select></label></div>
   <label class="f">Last 4 digits of the tax ID<input type="text" inputmode="numeric" maxlength="4" name="tin4" value="${esc(c.tin4||'')}" placeholder="1234"></label>
   <div class="muted">Keep the full number on the paper W-9 in the office, not on phones.</div>
   <div class="row">${c0?'<button type="button" class="btn danger" data-x="del">Remove</button>':''}<button type="button" class="btn grow" data-x="no">Cancel</button><button class="btn grow primary">Save</button></div></form>`;
  document.body.appendChild(o);const F=o.querySelector('form'),v=n=>F.elements[n].value.trim();
  o.addEventListener('click',ev=>{const b=ev.target.closest('[data-x]');if(!b)return;o.remove();res(b.dataset.x==='del'?'del':null)});
  F.onsubmit=ev=>{ev.preventDefault();if(!v('name'))return;Object.assign(c,{name:v('name'),biz:v('biz'),addr:v('addr'),email:v('email'),phone:v('phone'),w9:F.elements.w9.checked,w9At:v('w9At'),tinType:v('tinType'),tin4:v('tin4').replace(/\D/g,'').slice(-4)});o.remove();res(c)}})}
const bkSave=B=>{OFF.bk=B;saveOffSoon()};
/* Bookkeeping page (More > Bookkeeping and taxes) */
async function vBooks(){const ty=+today().slice(0,4),y=S.bkY||(+today().slice(5,7)<=4?ty-1:ty),from=y+'-01-01',to=y+'-12-31',all=await DB.view('jobs'),jobs=all.filter(isJob),B=bkOf(),ed=can('office');
  const ev=bkPayEvents(jobs,from,to),pays=ev.filter(x=>x.kind!=='refund'),refs=ev.filter(x=>x.kind==='refund'),inv=bkInvoices(jobs,from,to),voids=inv.filter(x=>x.st==='Void');
  const owed=jobs.filter(j=>j.status!=='cancelled'&&!j.hold&&!j.void&&j.date&&j.date<=today()&&jobDue(j)>0).sort((a,b)=>a.date.localeCompare(b.date));
  const age=[['Not due yet',j=>!pastDue(j)],['1 to 30 days late',j=>pastDue(j)&&daysLate(j)<=30],['31 to 60',j=>daysLate(j)>30&&daysLate(j)<=60],['61 to 90',j=>daysLate(j)>60&&daysLate(j)<=90],['Over 90',j=>daysLate(j)>90]];
  const N=await bk1099(y),min=nec1099Min(y),need=N.filter(g=>g.nec>=min),taxIn=r2(ev.reduce((s,x)=>s+x.tax,0)),pk=JSON.parse(localGet('bkpkg')||'{}');
  const recs=[...all.map(j=>j.date),...(await DB.view('expenses')).map(e=>e.date)].filter(Boolean).sort(),oldest=recs[0]?recs[0].slice(0,4):'';
  const kpi=(l,v,s='',cls='')=>`<div class="kpi ${cls}"><div class="l">${l}</div><div class="v">${v}</div>${s?`<div class="s">${s}</div>`:''}</div>`;
  const ro=ed?'':'disabled',oth=await incRows({},from,to),edx=can('expenses'),exC=await bkExpCard(y,from,to,all,edx),exAll=await expRows({},from,to,all),formC=bkFormCard(y,exAll,ed),payC=await bkPayrollCard(y,from,to,can('office'));
  return oTop('Bookkeeping and taxes')+`<main>
  ${await OLDP.card()}${exC}
  <div class="kpis">${kpi('Payments received',money(Math.round(pays.reduce((s,x)=>s+x.amt,0))),`${pays.length} payment${pays.length===1?'':'s'} in ${y}`)}${kpi('Refunds',money(Math.round(-refs.reduce((s,x)=>s+x.amt,0))),`${refs.length} refund${refs.length===1?'':'s'}${(x=>x>0?`, plus ${money(x)} above what was paid (in expenses)`:'')(r2(refs.reduce((s,x)=>s+(+x.extra||0),0)))}`)}
   ${kpi('Still owed',money(Math.round(owed.reduce((s,j)=>s+jobDue(j),0))),`${owed.length} job${owed.length===1?'':'s'}, all years`)}${kpi('Past due',money(Math.round(owed.filter(pastDue).reduce((s,j)=>s+jobDue(j),0))),`${owed.filter(pastDue).length} job${owed.filter(pastDue).length===1?'':'s'}`,owed.some(pastDue)?'neg':'')}${kpi('Income not from jobs',money(Math.round(oth.reduce((s,e)=>s+e.amt,0))),`${oth.length} item${oth.length===1?'':'s'} in ${y}`)}</div>
  <div class="card"><b>Unpaid and past due</b><div class="muted">Every job with money still owed, oldest first. A job is past due ${B.payDays?B.payDays+' days after':'the day after'} the inspection.</div>
   <table class="pltab"><tbody>${age.map(([l,f])=>{const L=owed.filter(f);return `<tr><td>${l}</td><td>${L.length}</td><td>${money(L.reduce((s,j)=>s+jobDue(j),0))}</td></tr>`}).join('')}</tbody></table>
   <div class="list" style="margin-top:6px">${owed.slice(0,40).map(j=>`<button class="li" data-a="o-job" data-id="${esc(j.id)}"><span class="grow"><b>${esc(rcptNo(j))}</b> · ${esc(fmtDate(j.date))} · ${esc(j.address||'')}<br><span class="muted">${esc((j.client||{}).name||'')}${pastDue(j)?` · ${daysLate(j)} day${daysLate(j)===1?'':'s'} late`:` · due ${esc(fmtDate(jDueDate(j)))}`}</span></span><b>${money(jobDue(j))}</b>${LK.paid(j)?'<span class="pill warn">Payment waiting</span>':pastDue(j)?'<span class="pill bad">Past due</span>':''}</button>`).join('')||'<div class="empty">Nothing owed. Nice.</div>'}</div>
   <label class="f">When is an invoice due?<select data-bk="payDays" ${ro}>${[[0,'On the day of the inspection'],[7,'7 days after'],[15,'15 days after'],[30,'30 days after']].map(([k,l])=>`<option value="${k}" ${+B.payDays===k?'selected':''}>${l}</option>`).join('')}</select></label></div>
  ${payC}
  ${bkIncomeCard(y,oth,edx)}
  ${await BM.card()}
  ${await BS.card()}
  ${await LK.card()}
  <h3 class="bkhd" style="margin:22px 4px 4px">End of year and setup</h3>
  <div class="card" style="border-left:5px solid var(--accent,#16324f)"><b>Year-end package for your accountant</b>
   <div class="muted">One .zip file with everything for ${y}: tax summary, every payment and refund, income by month and inspector, every invoice (voided ones too), unpaid invoices, expenses with their receipt photos, the mileage log, 1099 contractors${taxIn?' and sales tax':''}. The spreadsheets open in Excel and import into QuickBooks.</div>
   <button class="btn primary block" data-a="o-bkpkg" style="margin-top:8px">&#11015; Download ${y} package</button>
   <div class="muted">${pk[y]?'Last saved '+esc(new Date(pk[y]).toLocaleDateString())+' on this device.':'Not saved yet on this device.'} Save a copy on the office PC each year.</div></div>
  ${formC}
  <div class="card"><b>Contractors (1099-NEC)</b><div class="muted">People you pay for work who are not employees. When you add a Contract labor expense, pick the contractor. If you pay one $${min.toLocaleString()} or more in ${y} by check, cash or bank transfer, send them a 1099-NEC and file it by January 31. Card and PayPal payments don't count: the card company reports those.</div>
   <div class="list" style="margin-top:6px">${N.map(g=>`<button class="li" data-a="o-bkcont" data-id="${esc(g.c.id)}"><span class="grow"><b>${esc(g.c.name||'')}</b>${g.c.biz?' · '+esc(g.c.biz):''}<br><span class="muted">${g.n} payment${g.n===1?'':'s'} · ${money(g.all)} paid${g.all!==g.nec?` · ${money(g.nec)} counts`:''} · ${g.c.w9?'W-9 on file':'No W-9 yet'}</span></span>${g.nec>=min?'<span class="pill warn">Needs 1099</span>':''}${!g.c.w9&&g.nec>0?'<span class="pill bad">Get W-9</span>':''}</button>`).join('')||'<div class="empty">No contractors yet.</div>'}</div>
   ${ed?'<button class="btn" data-a="o-bkcont">+ Add a contractor</button>':''}${need.length?`<div class="anwarn">${need.length} contractor${need.length===1?' needs':'s need'} a 1099-NEC for ${y}.</div>`:''}</div>
  <div class="card"><b>Invoice numbers</b><div class="muted">Each new job gets its own number when it is saved, and keeps it for good. Numbers are never reused. Each person has their own letter, so phones booking without signal never hand out the same number. Jobs from before ${esc(fmtDate(ymd(new Date(bkStart()))))} keep their old R- numbers.</div>
   <label class="f">Start counting at<input type="number" inputmode="numeric" data-bk="invStart" value="${esc(B.invStart)}" ${ro}></label>
   ${people().map(p=>`<div class="svc"><span class="grow">${esc(p.name)}</span><input type="text" maxlength="3" data-bkpfx="${esc(p.id)}" value="${esc(pfxOf(p.id))}" style="width:70px;text-transform:uppercase" aria-label="Letter for ${esc(p.name)}" ${ro}><span class="muted">next ${esc(nextInvNo(all,pfxOf(p.id)))}</span></div>`).join('')||'<div class="muted">Add inspectors and office staff in Office settings.</div>'}
   <div class="muted" style="margin-top:6px">Removing a separate invoice or deleting a job that has a number voids it instead: it stays in your records marked VOID.</div>
   ${voids.length?`<details data-det="bkvoid" ${OPEN.has('bkvoid')?'open':''}><summary style="font-weight:600;cursor:pointer;margin-top:6px">Voided in ${y} (${voids.length})</summary>${voids.map(x=>`<div class="muted">${esc(x.no)} · ${esc(fmtDate(x.date))} · ${esc(x.to||addrOf(x.j))} · ${money(x.tot)}</div>`).join('')}</details>`:''}</div>
  <div class="card"><b>Sales tax</b><div class="muted">Off unless your state taxes your services. When it is on, new jobs add the tax to every invoice as its own line. Jobs already booked keep the rate they were booked with; you can change it on the job.</div>
   <label style="display:flex;gap:10px;align-items:center;margin:8px 0;font-weight:600"><input type="checkbox" data-bkt="on" ${B.tax.on?'checked':''} style="width:auto;flex:none" ${ro}><span>Charge sales tax on new jobs</span></label>
   ${B.tax.on?`<div class="grid2"><label class="f">Rate (%)<input type="number" inputmode="decimal" step="0.001" data-bkt="rate" value="${esc(B.tax.rate)}" placeholder="7" ${ro}></label><label class="f">Name on the invoice<input type="text" data-bkt="name" value="${esc(B.tax.name)}" ${ro}></label></div>`:''}
   <div class="muted">Collected in ${y}: <b>${money(taxIn)}</b>${taxIn?'. It is money you owe the state, so it is listed on its own in the package.':''}</div></div>
  <div class="card"><b>Keeping records</b><div class="muted">The IRS can ask for records for 3 years, and longer in some cases, so keep them for at least 7. This app never deletes jobs, payments or expenses by itself. Your records here go back to ${esc(oldest||String(ty))}.</div>
   <ul class="muted" style="margin:6px 0 0 18px;padding:0"><li>Each January, download last year's package above and save it on the office PC (and its backup).</li><li>Keep the paper W-9s, bank statements and any receipts not photographed.</li><li>Jobs with invoice numbers are voided, not deleted.</li></ul></div>
  <div class="card"><label class="f">Tax year<select data-bky>${[ty,ty-1,ty-2,ty-3,ty-4,ty-5,ty-6,ty-7].map(x=>`<option ${x===y?'selected':''}>${x}</option>`).join('')}</select></label></div>
  </main>`}
/* ---------- Statement import and other income (Jacob 2026-12-17) ----------
   Bank, credit card or Amazon order lists (CSV, or the OFX/QFX "Quicken" download) are read on the device and each line is
   sorted into a Schedule C expense, income that is not from a job, or skip. Nothing is ever linked to a bank.
   Records go in the 'expenses' store so they sync, back up and land in Recently deleted like expenses do:
   - an expense from a statement is a normal expense plus acct (which account) and imp {b: batch id, h: line fingerprint, t: kind};
   - other income is {kind:'inc', line:'1'|'6', amt, date, vendor (who paid), note, acct?, imp?}. expRows leaves it out.
   OFF.bk.imports lists each import (so one can be undone); OFF.bk.rules remembers the choice made for each payee. */
const INCLN={get '1'(){return `Work not booked as a job (${TF().short} line ${TF().gross})`},get '6'(){return `Other business income (line ${TF().oth})`}};
const INCSH={get '1'(){return 'Line '+TF().gross},get '6'(){return 'Line '+TF().oth}};
const isInc=e=>!!e&&e.kind==='inc';
/* Other income in the dates. Search, service, payment and inspector filters are about jobs, so they leave it out. */
async function incRows(A,from,to){if(A&&(A.insp||anFilt(A)))return [];
  return (await DB.view('expenses')).filter(e=>isInc(e)&&e.date&&e.date>=from&&e.date<=to).map(e=>({...e,amt:r2(e.amt),line:e.line==='6'?'6':'1'})).sort((a,b)=>b.date.localeCompare(a.date))}
/* Add or change other income */
function incDlg(e0){return new Promise(res=>{const e=e0?{...e0}:{id:'inc-'+uid(),kind:'inc',date:today(),amt:'',line:'1',vendor:'',note:''},o=document.createElement('div');o.className='overlay';
  o.innerHTML=`<form class="dialog" role="dialog" aria-modal="true" style="max-width:440px;text-align:left" autocomplete="off"><b>${e0?'Change income':'Add income not from a job'}</b>
   <div class="muted">Money the business earned outside your inspection jobs, like consulting, teaching a class, work for another inspector or a referral fee paid to you. Payments on jobs are already counted, so don't add them here.</div>
   <div class="grid2"><label class="f">Amount ($)<input type="number" inputmode="decimal" step="0.01" name="a" value="${has(e.amt)?esc(e.amt):''}" required></label><label class="f">Date received<input type="date" name="d" value="${esc(e.date)}" required></label></div>
   <label class="f">Who paid you<input type="text" name="v" value="${esc(e.vendor||'')}" placeholder="ABC Realty"></label>
   <label class="f">What for<input type="text" name="n" value="${esc(e.note||'')}" placeholder="Radon class for agents"></label>
   <label class="f">Kind of income<select name="l">${Object.entries(INCLN).map(([k,l])=>`<option value="${k}" ${e.line===k?'selected':''}>${esc(l)}</option>`).join('')}</select></label>
   <div class="muted">Line 1 is pay for work you did. Line 6 is anything else the business took in, like a rebate. Ask your tax preparer if you're not sure.</div>
   ${e.acct?`<div class="muted">From the statement: ${esc(e.acct)}</div>`:''}
   <div class="row">${e0?'<button type="button" class="btn danger" data-x="del">Delete</button>':''}<button type="button" class="btn grow" data-x="no">Cancel</button><button class="btn grow primary">Save</button></div></form>`;
  document.body.appendChild(o);const F=o.querySelector('form');if(!e0)setTimeout(()=>F.elements.a.focus(),50);
  o.addEventListener('click',async ev=>{const b=ev.target.closest('[data-x]');if(!b)return;o.remove();
    if(b.dataset.x==='del'){if(await ask('Delete this income?','Delete')){await delO('expenses',e.id);toast('Income deleted');res('del')}else res(null)}else res(null)});
  F.onsubmit=async ev=>{ev.preventDefault();if(!has(F.elements.a.value)||+F.elements.a.value===0)return;
    Object.assign(e,{amt:r2(F.elements.a.value),date:F.elements.d.value||today(),vendor:F.elements.v.value.trim(),note:F.elements.n.value.trim(),line:F.elements.l.value});
    if(!e0){e.by=WHO();e.createdAt=Date.now()}await putO('expenses',e);o.remove();toast(e0?'Income saved':'Income added');res(e)}})}
/* ----- Reading the files ----- */
function csvParse(t){t=String(t).replace(/^\uFEFF/,'');const rows=[];let row=[],f='',q=false;
  for(let i=0;i<t.length;i++){const c=t[i];
    if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
    else if(c==='"')q=true;else if(c===','){row.push(f);f=''}
    else if(c==='\n'||c==='\r'){if(c==='\r'&&t[i+1]==='\n')i++;row.push(f);rows.push(row);row=[];f=''}else f+=c}
  if(f!==''||row.length){row.push(f);rows.push(row)}
  return rows.filter(r=>r.some(x=>String(x).trim()!==''))}
const stYmd=(y,m,d)=>y>1990&&y<2100&&m>=1&&m<=12&&d>=1&&d<=31?`${y}-${pad2(m)}-${pad2(d)}`:'';
const STMON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
function stmDate(s){s=String(s||'').trim();let m;
  if((m=/^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s)))return stYmd(+m[1],+m[2],+m[3]);
  if((m=/^(\d{4})(\d{2})(\d{2})/.exec(s)))return stYmd(+m[1],+m[2],+m[3]);
  if((m=/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/.exec(s))){let y=+m[3];if(y<100)y+=2000;return stYmd(y,+m[1],+m[2])}
  if((m=/^([a-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})/i.exec(s)))return stYmd(+m[3],STMON[m[1].toLowerCase()],+m[2]);
  if((m=/^(\d{1,2})[\s-]([a-z]{3})[a-z]*[\s-](\d{4})/i.exec(s)))return stYmd(+m[3],STMON[m[2].toLowerCase()],+m[1]);
  return ''}
function stNum(s){s=String(s==null?'':s).trim();if(!s)return NaN;const neg=/\(.*\)/.test(s)||/-/.test(s.replace(/\s/g,''));const d=s.replace(/[^0-9.]/g,'');if(!d||isNaN(+d))return NaN;return neg?-+d:+d}
function ofxParse(t){const out=[];const re=/<STMTTRN>([\s\S]*?)(?=<\/STMTTRN>|<STMTTRN>|<\/BANKTRANLIST>|$)/gi;let m;
  while((m=re.exec(t))){const g=k=>{const x=new RegExp('<'+k+'>([^<\\r\\n]*)','i').exec(m[1]);return x?x[1].trim().replace(/&amp;/g,'&'):''};
    const nm=g('NAME')||g('PAYEE'),mo=g('MEMO');out.push({date:stmDate(g('DTPOSTED')),amt:stNum(g('TRNAMT')),desc:nm||mo,memo:nm&&mo&&mo!==nm?mo:'',bcat:'',fit:g('FITID')})}
  return out}
/* Which column is which, from the header names */
function stHead(rows){for(let i=0;i<Math.min(rows.length,25);i++){const r=rows[i].map(x=>String(x).trim().toLowerCase());
  if(r.some(x=>/date/.test(x))&&r.some(x=>/amount|debit|credit|withdraw|deposit|total|charge/.test(x)))return i}return -1}
function stMap(h){const H=h.map(x=>String(x).trim().toLowerCase()),f=(...res)=>{for(const re of res){const i=H.findIndex(x=>re.test(x));if(i>=0)return i}return -1};
  const amz=H.some(x=>/order id/.test(x))&&H.some(x=>/product name|^title$/.test(x));
  const M={amz,date:f(/^(transaction|trans\.?) ?date$/,/^order date$/,/^date$/,/^(posted|posting|post) date$|^date posted$/,/date/),
    desc:amz?f(/product name/,/^title$/):f(/^description$/,/^payee$|^merchant|^name$/,/description|payee/,/details|^memo$/),
    amt:amz?f(/total owed/,/item net total/,/item total/,/item subtotal/,/unit price/):f(/^amount$/,/^transaction amount$/,/amount/),
    out:amz?-1:f(/debit|withdraw|money out|^charges?$/),inn:amz?-1:f(/credit|deposit|money in/),
    memo:amz?-1:f(/^memo$/,/^details$/),cat:amz?-1:f(/^category$/),st:amz?f(/order status/):-1};
  if(M.memo===M.desc)M.memo=-1;if(M.amt>=0){M.out=-1;M.inn=-1}return M}
/* The lines of the file, money out negative */
function stLines(R){R.unread=[];if(R.ofx)return R.ofx.map((r,i)=>({...r,i})).filter(r=>{if(!r.date||isNaN(r.amt)){R.unread.push(r.desc||'(no description)');return false}return r.amt!==0});
  const no=r=>{const t=r.map(x=>String(x==null?'':x).trim()).filter(Boolean);if(t.length>1)R.unread.push(t.join(' · ').slice(0,90))};/* listed on the statement: a line the app can't read would make the balance wrong */
  const M=R.map,c=(r,k)=>M[k]>=0?String(r[M[k]]==null?'':r[M[k]]).trim():'',out=[];
  for(const [i,r] of R.data.entries()){const date=stmDate(c(r,'date'));if(!date){no(r);continue}let amt;
    if(M.amt>=0)amt=stNum(c(r,'amt'));else{const a=stNum(c(r,'inn')),b=stNum(c(r,'out'));if(isNaN(a)&&isNaN(b)){no(r);continue}amt=(isNaN(a)?0:Math.abs(a))-(isNaN(b)?0:Math.abs(b))}
    if(isNaN(amt)){no(r);continue}if(amt===0)continue;if(M.amz){if(/cancel/i.test(c(r,'st')))continue;amt=-Math.abs(amt)}
    out.push({i,date,amt:r2(amt),desc:c(r,'desc')||'(no description)',memo:c(r,'memo'),bcat:c(r,'cat')})}
  /* A card file with one Amount column: whichever sign most lines have is the purchases */
  if(!M.amz&&M.amt>=0&&R.t==='card'&&out.filter(x=>x.amt>0).length>out.filter(x=>x.amt<0).length)for(const x of out)x.amt=-x.amt;
  if(R.flip)for(const x of out)x.amt=-x.amt;
  return out}
/* ----- Guessing what each line is ----- */
const stKey=d=>String(d||'').toLowerCase().replace(/^((pos|debit card|debit|purchase|recurring|checkcard|check card|dbt crd|ach|web|ppd|card purchase)\s+|(sq|tst|pp|sp|py|paypal)\s?\*\s?)+/,'').replace(/[^a-z&' ]+/g,' ').replace(/\s+/g,' ').trim().split(' ').slice(0,3).join(' ');
const STXFER=/transfer|xfer|payment thank|autopay|auto pay|online payment|card payment|cardmember|crcardpmt|epayment|e-payment|pymt|bill pay to .*card|to savings|from savings|to checking|from checking/i;
const STTAX=/\birs\b|us treasury|treas tax|dept of revenue|department of revenue|state tax|estimated tax/i;
const STDEP=/square|\bsq\b|paypal|stripe|deposit|mobile dep|remote dep|\bcheck\b|zelle from|venmo/i;
const STKW=[[/home depot|lowe'?s|menards|ace hardware|harbor freight|tractor supply|true value|northern tool|hardware/i,'supplies'],
  [/shell|\bbp\b|speedway|marathon|exxon|mobil|chevron|casey|circle k|sunoco|kwik|thorntons|pilot|love'?s|valero|citgo|phillips 66|quiktrip|\bgas\b|fuel|car wash|jiffy|autozone|o'?reilly|advance auto|tire|oil change/i,'car'],
  [/verizon|at&t|\batt\b|t-mobile|tmobile|comcast|xfinity|spectrum|frontier|cricket|google fi|starlink|metronet/i,'util'],
  [/google ads|googleads|facebk|facebook|meta ads|yelp|homeadvisor|angi|thumbtack|nextdoor|vistaprint|godaddy|\bwix\b|squarespace/i,'adv'],
  [/fee\b|fees\b/i,'fees'],[/interest charge|finance charge/i,'int'],
  [/mcdonald|wendy|burger|subway|taco|chick-fil|starbucks|dunkin|panera|pizza|restaurant|grill|cafe|diner|bbq|steak|chipotle|arby|culver|bar &/i,'meals'],
  [/staples|office depot|officemax|usps|ups store|\bups\b|fedex|post office|stamps\.com/i,'office'],
  [/state farm|progressive|geico|allstate|insurance|nationwide|farmers ins|e&o/i,'ins'],
  [/license|bmv|secretary of state|permit/i,'tax'],[/hotel|marriott|hilton|hampton|holiday inn|airbnb|airlines|delta air|southwest|american air|united air/i,'travel'],
  [/cpa\b|accountant|accounting|attorney|law office|legal/i,'legal'],
  [/internachi|nachi|ashi|spectora|homegauge|\bisn\b|inspection support|palm-tech|microsoft|adobe|dropbox|google \*|workspace|quickbooks|intuit|zoom|icloud|apple\.com|radon|lab\b|labs\b|software/i,'other']];
const STBCAT=[[/gas|fuel|automotive/i,'car'],[/food|dining|restaurant/i,'meals'],[/travel|hotel|airline/i,'travel'],[/bills|utilit|phone/i,'util'],[/home improvement|hardware/i,'supplies']];
const catShort=k=>expCat(k)[3];
function stCtx(R,exp,jobs){const imported=new Map(),man=[],inc=[],amz=[];
  for(const e of exp){if(e.imp&&e.imp.h)imported.set(e.imp.h,e);if(isInc(e))inc.push({date:e.date,amt:r2(e.amt)});else if(!e.rep&&e.cat!=='mile'){man.push({date:e.date,amt:expAmt(e),v:e.vendor||''});if(e.imp&&e.imp.t==='amazon')amz.push(e.date)}}
  const pays=[];for(const j of jobs)if(isJob(j))for(const p of payEvents(j))if(p.amt>0)pays.push({date:p.date,amt:r2(p.amt)});
  return {imported,man,inc,amz,pays,rules:bkOf().rules||{}}}
const stNear=(a,b,n)=>Math.abs(parseYmd(a)-parseYmd(b))<=n*864e5;
function stGuess(r,R,X){const key=stKey(r.desc),d=r.desc+' '+(r.memo||''),rule=X.rules[(R.t==='amazon'?'amz:':'')+key],ruleWhy='Same as you picked last time';
  const out=(v,why,need=false)=>({v,why,need});
  const old=X.imported.get(r.h);if(old)return out('skip','Already imported'+(old.createdAt?' on '+fmtDate(ymd(new Date(old.createdAt))):''));
  if(R.t==='amazon')return rule?out(rule,ruleWhy):out('x:supplies','Amazon order: check the category',true);
  if(r.amt>0){
    if(R.t!=='card'&&/square|\bsq\b|paypal|stripe/i.test(d))return out('skip','Payout from Square, PayPal or Stripe: job payments, already counted');
    if(STXFER.test(d))return out('skip','Transfer or card payment');
    if(R.t==='card')return rule&&rule.startsWith('x:')?out(rule,'Refund from a store you picked before'):out('skip','Payment or refund on the card');
    const pj=X.pays.find(p=>Math.abs(p.amt-r.amt)<0.01&&stNear(p.date,r.date,7));if(pj)return out('skip','Matches a job payment on '+fmtDate(pj.date)+' (already counted)');
    const pi=X.inc.find(p=>Math.abs(p.amt-r.amt)<0.01&&stNear(p.date,r.date,3));if(pi)return out('skip','Looks already added as income on '+fmtDate(pi.date));
    if(rule)return out(rule,ruleWhy);
    if(STDEP.test(d))return out('skip','Probably job payments (already counted from your jobs)',true);
    return out('skip','Money in: if it is not from a job, pick an Income choice',true)}
  if(STTAX.test(d))return out('skip','Tax payment (income tax is not a business expense)');
  if(STXFER.test(d))return out('skip','Transfer or card payment');
  const dm=X.man.find(x=>Math.abs(x.amt+r.amt)<0.01&&stNear(x.date,r.date,3));if(dm)return out('skip',`Looks already added: ${dm.v||'expense'} on ${fmtDate(dm.date)}`);
  if(/amazon|amzn/i.test(d)&&X.amz.some(x=>stNear(x,r.date,10)))return out('skip','Amazon order list already imported for these dates');
  if(rule)return out(rule,ruleWhy);
  for(const [re,c] of STKW)if(re.test(d))return out('x:'+c,'Looks like '+catShort(c).toLowerCase(),c==='fees'||c==='other');
  if(r.bcat)for(const [re,c] of STBCAT)if(re.test(r.bcat))return out('x:'+c,'Bank calls it '+r.bcat,true);
  return out('skip','Pick a category, or leave it skipped if it was personal',true)}
function stBuild(R,X){const seen=new Map();let L0=stLines(R);if(R.st)L0=BM.only(R,L0);R.rows=L0.map(r=>{const k=r.date+'|'+r.amt+'|'+stKey(r.desc)+'|'+(R.t==='amazon'?r.desc.slice(0,40):R.acct.toLowerCase());const n=(seen.get(k)||0)+1;seen.set(k,n);
  const x={...r,h:k+'|'+n};const g=stGuess(x,R,X);if(R.st&&BM.payout(x)&&g.v!=='skip')Object.assign(g,{v:'skip',why:'Payout from Square, PayPal or Stripe: match it to the job payments in it'});return {...x,v:g.v,g:g.v,why:g.why,need:g.need}}).sort((a,b)=>a.date.localeCompare(b.date))}
/* ----- Step 1: what kind of file ----- */
const STHELP={bank:'On your bank\'s website, open the account, pick Download or Export, choose the dates, and pick CSV (also called Excel or spreadsheet) or Quicken (.QFX or .OFX).',
  card:'On the card\'s website, open Statements or Activity, pick Download, choose the dates, and pick CSV or Quicken (.QFX or .OFX).',
  amazon:'Amazon: Account and Lists, Your Account, Request your data, then Your Orders. Amazon emails a link; use the file named Retail.OrderHistory ... .csv. Amazon Business: Business Analytics, Orders report, download as CSV.'};
function stPick(){return new Promise(res=>{const o=document.createElement('div');o.className='overlay';const L=JSON.parse(localGet('stlast')||'{}');
  o.innerHTML=`<form class="dialog" role="dialog" aria-modal="true" style="max-width:460px;text-align:left" autocomplete="off"><b>Import a statement</b>
   <div class="muted">You'll see every line before anything is added, and you pick what each one is.</div>
   <label class="f">What is it?<select name="t">${[['bank','Bank account (checking or savings)'],['card','Credit card'],['amazon','Amazon order history']].map(([k,l])=>`<option value="${k}" ${L.t===k?'selected':''}>${l}</option>`).join('')}</select></label>
   ${BM.on()?'<div id="stbm"></div>':''}<label class="f" id="stacct">${BM.on()?'Name of the new account':'Account name (shows on each line)'}<input type="text" name="a" value="${BM.on()?'':esc(L.a||'')}" placeholder="Chase business card"></label>
   <div class="muted" id="sthelp"></div>
   <div class="muted">PDF statements can't be read reliably. Download a CSV or Quicken file instead; every bank and card offers one.</div>
   <div class="err" id="sterr" style="color:var(--bad)"></div>
   <div class="row"><button type="button" class="btn grow" data-x>Cancel</button><label class="btn grow primary" style="text-align:center">Choose the file<input type="file" accept=".csv,.ofx,.qfx,.qbo,.txt,text/csv" hidden></label></div></form>`;
  document.body.appendChild(o);const F=o.querySelector('form'),help=()=>{const t=F.elements.t.value;o.querySelector('#sthelp').textContent=STHELP[t];o.querySelector('#stacct').hidden=t==='amazon';if(BM.on())BM.pickAcct(o,t)};help();
  F.elements.t.onchange=help;o.querySelector('[data-x]').onclick=()=>{o.remove();res(null)};F.onsubmit=ev=>ev.preventDefault();
  o.querySelector('input[type=file]').onchange=async ev=>{const f=ev.target.files[0];if(!f)return;const t=F.elements.t.value,a=t==='amazon'?'Amazon':(F.elements.a.value.trim()||(t==='card'?'Credit card':'Bank'));
    if(/\.pdf$/i.test(f.name)){o.querySelector('#sterr').textContent='That is a PDF. Download the CSV or Quicken file from the website instead.';return}
    if(/\.xlsx?$/i.test(f.name)){o.querySelector('#sterr').textContent='That is an Excel file. Open it in Excel and use Save As, CSV, or download CSV from the website.';return}
    const text=await f.text();localSet('stlast',JSON.stringify({t,a:t==='amazon'||BM.on()?L.a||'':a}));
    const R={t,acct:a,file:f.name,flip:false};if(BM.on()&&t!=='amazon'){const er=BM.picked(o,R,text);if(er){o.querySelector('#sterr').textContent=er;ev.target.value='';return}}
    if(/<OFX>|OFXHEADER/i.test(text)){R.ofx=ofxParse(text);if(!R.ofx.length){o.querySelector('#sterr').textContent='No transactions found in that file.';return}}
    else{const rows=csvParse(text);let hi=stHead(rows);if(!rows.length){o.querySelector('#sterr').textContent='That file is empty.';return}
      if(hi<0){R.hdr=rows[0].map((_,i)=>'Column '+(i+1));R.data=rows;const c0=rows.slice(0,8),col=fn=>R.hdr.findIndex((_,i)=>c0.filter(r=>fn(r[i])).length>=Math.min(3,c0.length));
        R.map={amz:false,date:col(x=>!!stmDate(x)),desc:col(x=>x&&isNaN(stNum(x))&&!stmDate(x)),amt:col(x=>/\d\.\d\d/.test(x||'')&&!stmDate(x)),out:-1,inn:-1,memo:-1,cat:-1,st:-1}}
      else{R.hdr=rows[hi];R.data=rows.slice(hi+1);R.map=stMap(R.hdr)}
      if(R.map.amz){R.t='amazon';R.acct='Amazon'}
      if(R.t==='amazon'&&!R.map.amz){o.querySelector('#sterr').textContent='That does not look like an Amazon order file. Look for the file named Retail.OrderHistory.';return}}
    o.remove();res(R)}})}
/* ----- Step 2: look over every line ----- */
function stReview(R,X){return new Promise(res=>{stBuild(R,X);const o=document.createElement('div');o.className='overlay';o.style.alignItems='center';let show='all';
  const OPTS=`<option value="skip">Skip (personal, transfer or already counted)</option><optgroup label="Business expense">${EXPCAT.filter(c=>c[0]!=='mile'&&c[4]!=='auto').map(c=>`<option value="x:${c[0]}">${esc(c[1])}</option>`).join('')}</optgroup><optgroup label="Income not from a job">${Object.entries(INCLN).map(([k,l])=>`<option value="i:${k}">${esc(l)}</option>`).join('')}</optgroup>`;
  const colSel=(k,l)=>`<label class="f">${l}<select data-col="${k}"><option value="-1">(none)</option>${(R.hdr||[]).map((h,i)=>`<option value="${i}" ${R.map[k]===i?'selected':''}>${esc(h||'Column '+(i+1))}</option>`).join('')}</select></label>`;
  o.innerHTML=`<div class="dialog stdlg" role="dialog" aria-modal="true" style="max-width:760px;text-align:left;height:calc(94*var(--vh));padding:14px;gap:8px">
   <div><b>${esc(R.file)}</b> <span class="muted">· ${esc(R.acct)}</span><div class="muted" id="stsum"></div></div>
   <details><summary class="muted" style="cursor:pointer">Dates or amounts look wrong? Tap here</summary>${R.ofx?'':`<div class="grid2">${colSel('date','Date')}${colSel('desc','Description')}${colSel('amt','Amount')}${colSel('memo','Extra detail')}${R.map.amz?'':colSel('out','Money out (if separate)')+colSel('inn','Money in (if separate)')}</div>`}
   <label style="display:flex;gap:8px;align-items:center;font-size:14px;margin-top:6px"><input type="checkbox" data-flip style="width:auto;flex:none" ${R.flip?'checked':''}><span>Money in and out are backwards (flip them)</span></label></details>
   <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><label class="f">Show<select data-show>${[['all','Every line'],['need','Needs a look'],['add','Will be added'],['skip','Skipped']].map(([k,l])=>`<option value="${k}">${l}</option>`).join('')}</select></label>
    <label class="f">Set every line shown to<select data-bulk><option value="">Choose…</option>${OPTS}</select></label></div>
   <div class="list stlist" style="flex:1;min-height:120px;overflow:auto;margin:0"></div>
   <div class="row"><button type="button" class="btn grow" data-x="no">Cancel</button><button type="button" class="btn grow primary" data-x="ok">Add</button></div></div>`;
  document.body.appendChild(o);const L=o.querySelector('.stlist'),cnt=()=>{const a=R.rows.filter(r=>r.v!=='skip'),ex=a.filter(r=>r.v.startsWith('x:')),inc=a.filter(r=>r.v.startsWith('i:')),nd=R.rows.filter(r=>r.need&&r.v===r.g).length;
    const d=R.rows.length?`${fmtDate(R.rows[0].date)} to ${fmtDate(R.rows[R.rows.length-1].date)}`:'';
    o.querySelector('#stsum').innerHTML=`${R.rows.length} line${R.rows.length===1?'':'s'}${d?' · '+d:''}<br><b>${ex.length} expense${ex.length===1?'':'s'} ${money(-ex.reduce((s,r)=>s+r.amt,0))}</b> · <b>${inc.length} income ${money(inc.reduce((s,r)=>s+r.amt,0))}</b> · ${R.rows.length-a.length} skipped${nd?` · <span style="color:var(--warn)">${nd} need a look</span>`:''}`;
    const okb=o.querySelector('[data-x=ok]');okb.textContent=R.st?(a.length?`Add ${a.length} and save the statement`:'Save the statement'):a.length?`Add ${a.length} line${a.length===1?'':'s'}`:'Nothing to add';okb.disabled=R.st?!R.rows.length:!a.length};
  const vis=r=>show==='all'||(show==='need'?r.need&&r.v===r.g:show==='add'?r.v!=='skip':r.v==='skip');
  const draw=()=>{const S2=R.rows.map((r,i)=>[r,i]).filter(([r])=>vis(r));
    L.innerHTML=S2.map(([r,i])=>`<div class="li stl${r.v==='skip'?' stskip':''}" style="cursor:default;flex-wrap:wrap;gap:6px" data-i="${i}"><span class="grow" style="min-width:0"><b style="word-break:break-word">${esc(r.desc)}</b>${r.memo?`<br><span class="muted">${esc(r.memo)}</span>`:''}<br><span class="muted">${esc(fmtDate(r.date))} · </span><span class="muted stwhy" ${r.need&&r.v===r.g?'style="color:var(--warn);font-weight:600"':''}>${esc(r.v===r.g?r.why:'You picked this')}</span></span>
      <b class="${r.amt>0?'good':''}" style="white-space:nowrap">${r.amt>0?'+':'-'}${money(Math.abs(r.amt))}</b><select data-i="${i}" style="flex:1 1 100%" aria-label="What is this line">${OPTS}</select></div>`).join('')||'<div class="empty">No lines here.</div>';
    for(const s of L.querySelectorAll('select[data-i]'))s.value=R.rows[+s.dataset.i].v;cnt()};
  draw();
  o.addEventListener('change',ev=>{const t=ev.target;
    if(t.dataset.i!==undefined){const r=R.rows[+t.dataset.i];if(R.st&&t.value!=='skip'&&BM.payout(r)){t.value='skip';toast('A payout is job payments you already counted, so it can\'t be added again. Match it on the next screen.')}r.v=t.value;const li=t.closest('.stl'),w=li.querySelector('.stwhy');li.classList.toggle('stskip',r.v==='skip');if(w){w.textContent=r.v===r.g?r.why:'You picked this';w.style.cssText=r.need&&r.v===r.g?'color:var(--warn);font-weight:600':''}cnt();return}
    if(t.dataset.show!==undefined){show=t.value;draw();return}
    if(t.dataset.bulk!==undefined){if(!t.value)return;for(const r of R.rows)if(vis(r)&&!(R.st&&BM.payout(r)))r.v=t.value;t.value='';draw();return}
    if(t.dataset.flip!==undefined){R.flip=t.checked;stBuild(R,X);draw();return}
    if(t.dataset.col!==undefined){R.map[t.dataset.col]=+t.value;if(t.dataset.col==='amt'&&+t.value>=0){R.map.out=-1;R.map.inn=-1}stBuild(R,X);draw()}});
  o.addEventListener('click',ev=>{const b=ev.target.closest('[data-x]');if(!b)return;o.remove();res(b.dataset.x==='ok'?R:null)})})}
/* ----- Step 3: save ----- */
async function stSave(R){if(!R.st&&await LK.sync()){const L=R.rows.filter(r=>r.v!=='skip'&&LK.locked(r.date));if(L.length){const ms=[...new Set(L.map(r=>r.date.slice(0,7)))].sort();if(!await ask(`${L.length} line${L.length===1?' is':'s are'} dated in a locked month (${LK.names(ms)}) and can't be added. Add the others?`,'Leave them out',false))return;for(const r of L)r.v=r.g='skip'}}
  const b='imp-'+uid(),now=Date.now(),who=WHO(),B=bkOf(),rules={...(B.rules||{})};let nx=0,ni=0,tx=0,ti=0;const made=new Map();
  for(const r of R.rows){if(r.v!==r.g){const k=(R.t==='amazon'?'amz:':'')+stKey(r.desc);if(k&&k!=='amz:')rules[k]=r.v}
    if(r.v==='skip')continue;const nid=(r.v.startsWith('i:')?'inc-':'exp-')+uid();made.set(r.h,nid);const imp={b,h:r.h,t:R.t},vendor=R.t==='amazon'?'Amazon':r.desc.replace(/\s+/g,' ').slice(0,80),note=R.t==='amazon'?r.desc.slice(0,200):r.memo||'';
    if(r.v.startsWith('i:')){ni++;ti+=r.amt;await putO('expenses',{id:nid,kind:'inc',line:r.v.slice(2),date:r.date,amt:r2(r.amt),vendor,note,acct:R.acct,imp,by:who,createdAt:now})}
    else{nx++;tx+=-r.amt;await putO('expenses',{id:nid,date:r.date,cat:r.v.slice(2),amt:r2(-r.amt),miles:'',vendor,note,insp:'',rep:'',repUntil:'',rcpt:[],acct:R.acct,payM:R.t==='card'?'Card':'',imp,by:who,createdAt:now})}}
  const sid=R.st?await BM.save(R,b,made):'';
  const L=[{id:b,at:now,by:who,file:R.file,acct:R.acct,t:R.t,nx,ni,tx:r2(tx),ti:r2(ti),from:(R.rows[0]||{}).date||'',to:(R.rows[R.rows.length-1]||{}).date||''},...(B.imports||[])].slice(0,60);
  bkSave({...B,rules,imports:L});await saveOff();toast(`Added ${nx} expense${nx===1?'':'s'}${ni?` and ${ni} income`:''} from ${R.file}`);if(sid){S.stm=sid;S.stmF='need';if(S.view==='stmt')return;go('stmt')}}
async function stImport(){if(BM.on()&&!can('analytics')){toast('Statements are matched by people who can open Bookkeeping. Ask a manager.');return false}
  const R=await stPick();if(!R)return false;if(BM.on()&&R.t!=='amazon'&&!await BM.dates(R))return false;if(R.st&&await LK.sync()){const ms=LK.L.map(k=>k.m).filter(m=>R.st.from<=LK.end(m)&&R.st.to>=m+'-01');if(ms.length){await LK.tell(ms);return false}}const X=stCtx(R,await DB.all('expenses'),await DB.all('jobs'));
  if(!stLines(R).length){toast('No lines with a date and an amount were found. Open "Columns" to pick them.')}
  const ok=await stReview(R,X);if(!ok)return false;await stSave(R);return true}
async function stUndo(id){const B=bkOf(),x=(B.imports||[]).find(i=>i.id===id);if(!x)return false;
  const recs=(await DB.all('expenses')).filter(e=>e.imp&&e.imp.b===id);
  if(!await ask(`Take out the ${recs.length} line${recs.length===1?'':'s'} added from ${x.file}? They go to Recently deleted for 30 days.`,'Take out'))return false;
  if(!await LK.may([...recs.map(e=>['expenses',e,null]),...(await DB.all('bank')).filter(s=>s.kind==='stmt'&&s.imp===id).map(s=>['bank',s,null])]))return false;
  for(const e of recs)await delO('expenses',e.id);await BM.undone(id);bkSave({...B,imports:(B.imports||[]).filter(i=>i.id!==id)});await saveOff();toast(`Took out ${recs.length} line${recs.length===1?'':'s'}`);return true}
/* Cards on the Bookkeeping page */
function bkIncomeCard(y,oth,ed){const tot=r2(oth.reduce((s,e)=>s+e.amt,0));
  return `<div class="card"><div class="row" style="align-items:center"><b class="grow">Income not from a job</b><b>${money(tot)}</b></div>
   <div class="muted">Consulting, teaching, work for another inspector, a referral fee paid to you. It counts in Profit and loss and the tax summary. Job payments are already counted.</div>
   <div class="list" style="margin-top:6px">${oth.slice(0,30).map(e=>`<button class="li" data-a="o-ince" data-id="${esc(e.id)}"><span class="grow"><b>${esc(e.vendor||'Income')}</b><span class="muted"> · ${esc(fmtDate(e.date))}</span><br><span class="muted">${esc(e.note||'')}${e.note?' · ':''}${INCSH[e.line]}${e.acct?' · from '+esc(e.acct):''}</span></span><b class="${e.amt<0?'neg':''}">${money(e.amt)}</b></button>`).join('')||`<div class="empty">None in ${y}.</div>`}${oth.length>30?`<div class="muted">+ ${oth.length-30} more (all in the year-end package)</div>`:''}</div>
   ${ed?'<button class="btn" data-a="o-incadd">+ Add income</button>':''}</div>`}
/* Sits right under Expenses and receipts (Jacob 2027-01-01) */
function bkStmtCard(ed){const imps=(bkOf().imports||[]).slice(0,8);
  return `<div class="card" id="stimpcard"><b>Import a statement</b><div class="muted">Bring in a bank or credit card statement, or your Amazon order list. You pick what each line is: a business expense, income, or skip. Lines you already have, transfers and job payments are skipped for you, and the app remembers your picks for next time.</div>
   ${ed?'<button class="btn primary block" data-a="o-stimp" style="margin-top:8px">&#11014; Import bank, card or Amazon file</button>':''}
   ${imps.length?`<div class="list" style="margin-top:6px">${imps.map(x=>`<div class="li" style="cursor:default"><span class="grow"><b>${esc(x.acct)}</b><span class="muted"> · ${esc(fmtDate(ymd(new Date(x.at))))}</span><br><span class="muted">${esc(x.file)} · ${x.nx} expense${x.nx===1?'':'s'} ${money(x.tx)}${x.ni?` · ${x.ni} income ${money(x.ti)}`:''}</span></span>${ed?`<button class="btn small" data-a="o-stundo" data-id="${esc(x.id)}">Undo</button>`:''}</div>`).join('')}</div>`:''}</div>`}
/* Repeating expenses (Jacob 2026-12-11): e.rep monthly | quarterly | yearly from e.date (the effective date, can be in the past),
   until e.repUntil if set. Each time it comes due up to today counts as its own expense row; the record itself is saved once. */
const EXPREP=[['','Does not repeat'],['monthly','Every month'],['quarterly','Every 3 months (quarterly)'],['yearly','Every year']];
/* Out of pocket (Jacob 2026-12-11): e.oopBy = the inspector or office person who paid with their own money. It still counts as a
   business expense. Paying them back is e.reimb {at,method} (one-time) or e.reimbBy[dueDate] (repeating). */
const REIMBM=['Check','Cash','Direct deposit','Payroll','Other'];
const people=()=>[...OFF.inspectors.map(x=>({id:x.id,name:x.name||'(no name)'})),...(OFF.staff||[]).map(x=>({id:x.id,name:x.name||'Office staff'}))];
const personName=id=>{const x=people().find(p=>p.id===id);return x?x.name:'(removed)'};
const repLbl=r=>(EXPREP.find(x=>x[0]===r)||['',''])[1];
function expOcc(e,from,to){if(!e.rep)return e.date>=from&&e.date<=to?[e.date]:[];const st={monthly:1,quarterly:3,yearly:12}[e.rep]||1,s=parseYmd(e.date),day=s.getDate(),out=[];
  let end=today();if(to<end)end=to;if(e.repUntil&&e.repUntil<end)end=e.repUntil;
  for(let i=0;i<1200;i++){const m=new Date(s.getFullYear(),s.getMonth()+i*st,1),last=new Date(m.getFullYear(),m.getMonth()+1,0).getDate(),d=ymd(new Date(m.getFullYear(),m.getMonth(),Math.min(day,last)));
    if(d>end)break;if(d>=from)out.push(d)}return out}
const dayBefore=d=>{const x=parseYmd(d);x.setDate(x.getDate()-1);return ymd(x)};
async function rcptAddFiles(files){const out=[];for(const f of files){if(!/^image\//.test(f.type))continue;const b=await shrinkImage(f,1600,0.72);
  const d=await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.readAsDataURL(b)});out.push({id:'rc-'+uid(),d,at:Date.now()})}return out}
function rcptView(src){const o=document.createElement('div');o.className='overlay';o.innerHTML=`<div class="dialog" style="max-width:92%;padding:8px"><img src="${src}" alt="Receipt" style="max-width:100%;max-height:calc(80*var(--vh));display:block;margin:auto"><div class="row"><button class="btn grow" data-x>Close</button></div></div>`;
  o.addEventListener('click',ev=>{if(ev.target===o||ev.target.closest('[data-x]'))o.remove()});document.body.appendChild(o)}
/* Add or change an expense in a pop-up. kind 'mile' opens it as a miles entry. */
function expDlg(e0,kind,occ){return new Promise(async res=>{const e=e0?{...e0}:{id:'exp-'+uid(),date:today(),cat:kind==='mile'?'mile':(localGet('expcat')||'supplies'),amt:'',miles:'',vendor:'',note:'',insp:localGet('myinsp')||'',rep:'',repUntil:'',rcpt:[],oopBy:kind==='oop'?((mePerson()||{}).id||''):''};
  const rb0=e0?(e0.rep?(e0.reimbBy||{})[occ||e0.date]:e0.reimb)||null:null,allR=x=>[...(x.rcpt||[]),...Object.values(x.rcptBy||{}).flat()],k0=e0&&e0.rep?(occ||e0.date):'',have=[];for(const id of (e0&&e0.rep?(e.rcptBy||{})[k0]:e.rcpt)||[]){const r=await DB.get('receipts',id);if(r)have.push(r)}const added=[],dropped=new Set();
  const o=document.createElement('div');o.className='overlay';
  o.innerHTML=`<form class="dialog" role="dialog" aria-modal="true" style="max-width:440px;text-align:left" autocomplete="off"><b>${e0?'Change expense':kind==='mile'?'Log business miles':kind==='oop'?'Paid with your own money':kind==='snap'?'Add an expense from a receipt':'Add an expense'}</b>${kind==='oop'&&!e0?'<div class="muted">For something bought for the business with personal money. It shows as owed until the business pays it back.</div>':''}
   <label class="f">Category<select name="cat">${EXPCAT.filter(c=>catOK(c[0],e.cat)).map(c=>`<option value="${c[0]}" ${e.cat===c[0]?'selected':''}>${esc(c[1])}</option>`).join('')}</select></label>
   <div class="muted" id="xline"></div>
   <div id="xcont"><div class="grid2"><label class="f">Contractor (for the 1099)<select name="cont"><option value="">Not a contractor</option>${(bkOf().contractors||[]).map(c=>`<option value="${esc(c.id)}" ${e.cont===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label>
    <label class="f">How you paid them<select name="payM"><option value=""></option>${CONTPAY.map(x=>`<option ${e.payM===x?'selected':''}>${x}</option>`).join('')}</select></label></div>
    <div class="muted">${(bkOf().contractors||[]).length?'Card and PayPal payments don\'t count toward a 1099-NEC.':'Add contractors under More, Bookkeeping and taxes.'}</div></div>
   <label class="f" id="xamtf">Amount ($)<input type="number" inputmode="decimal" step="0.01" min="0" name="amt" value="${esc(e.amt)}" placeholder="e.g. 45.99"></label>
   <label class="f" id="xmif">Miles<input type="number" inputmode="decimal" step="0.1" min="0" name="miles" value="${esc(e.miles)}" placeholder="Round trip, e.g. 38"></label>
   <label class="f">Repeats<select name="rep">${EXPREP.map(([k,l])=>`<option value="${k}" ${(e.rep||'')===k?'selected':''}>${l}</option>`).join('')}</select></label>
   <label class="f"><span id="xdl">Date</span><input type="date" name="date" value="${esc(e.date)}" required></label>
   <div class="muted" id="xrepn"></div>
   <label class="f" id="xuntf">Ends (leave blank to keep going)<input type="date" name="repUntil" value="${esc(e.repUntil||'')}"></label>
   ${e0&&e0.rep?`<label class="f" id="xefff">Changes take effect<input type="date" name="eff" value="${esc(e0.date)}"></label><div class="muted" id="xeffn">Leave this on the start date to change every time it came due. Pick a later date to keep the earlier ones as they were.</div>`:''}
   <label class="f"><span id="xvl">Paid to</span><input type="text" name="vendor" value="${esc(e.vendor||'')}" placeholder="e.g. Home Depot"></label>
   <label class="f">What for<input type="text" name="note" value="${esc(e.note||'')}" placeholder="e.g. Moisture meter batteries"></label>
   <label class="f"><span id="xinl">Inspector</span><select name="insp"><option value="">Whole business</option>${OFF.inspectors.map(x=>`<option value="${x.id}" ${e.insp===x.id?'selected':''}>${esc(x.name||'(no name)')}</option>`).join('')}</select></label>
   <label class="f" id="xoopf">Paid with<select name="oop"><option value="">Business account or card</option>${people().map(x=>`<option value="${esc(x.id)}" ${e.oopBy===x.id?'selected':''}>Out of pocket: ${esc(x.name)}</option>`).join('')}${e.oopBy&&!people().some(x=>x.id===e.oopBy)?`<option value="${esc(e.oopBy)}" selected>Out of pocket: (removed)</option>`:''}</select></label>
   <div id="xoop" class="oopbox"><div class="muted">The business owes this person the money. It is a business expense, not theirs${isSCorp()?', and counts once it is paid back':''}. Tick Paid back once the business reimburses them.</div>
    <label style="display:flex;gap:10px;align-items:center;margin:6px 0;font-weight:600"><input type="checkbox" name="rbk" ${rb0?'checked':''} style="width:auto;flex:none"><span>Paid back${k0?` (for ${esc(fmtDate(k0))})`:''}</span></label>
    <div class="grid2" id="xrbf"><label class="f">On<input type="date" name="rbd" value="${esc((rb0&&rb0.at)||today())}"></label><label class="f">How<select name="rbm">${REIMBM.map(x=>`<option ${(rb0&&rb0.method)===x?'selected':''}>${x}</option>`).join('')}</select></label></div></div>
   <div class="f"><span style="font-weight:600">Receipt photos${k0?` for ${esc(fmtDate(k0))}`:''}</span>${k0?'<div class="muted">Each month keeps its own receipt. Open that month in the list to add its photo.</div>':''}<div class="rcthumbs" id="xrc"></div>
    <label class="btn" style="display:inline-flex;gap:6px;cursor:pointer">&#128247; Add receipt photo<input type="file" accept="image/*" multiple hidden id="xrcin"></label></div>
   <div id="xdup" class="xdup" role="status" hidden></div>
   <div class="muted" id="xerr" style="color:var(--bad)"></div>
   <div class="row">${e0?`<button type="button" class="btn danger" data-x="del">Delete</button>`:''}<button type="button" class="btn grow" data-x="no">Cancel</button><button class="btn grow primary">Save</button></div></form>`;
  document.body.appendChild(o);const F=o.querySelector('form'),v=n=>F.elements[n]?F.elements[n].value:'';
  if(kind==='oop'&&!e0){const c=F.querySelector('label.f');c.before(o.querySelector('#xoopf'),o.querySelector('#xoop'))}
  const thumbs=()=>{const L=[...have.filter(r=>!dropped.has(r.id)),...added];o.querySelector('#xrc').innerHTML=L.map(r=>`<span class="rcth"><img src="${r.d}" alt="Receipt" data-rv="${r.id}"><button type="button" class="mini" data-rdel="${r.id}" data-x2="this receipt photo" title="Tap twice to remove" aria-label="Remove receipt">&times;</button></span>`).join('')||'<span class="muted">None yet. Take a photo or pick one from the phone.</span>'};
  const draw=()=>{const m=v('cat')==='mile',c=expCat(v('cat')),rp=v('rep');o.querySelector('#xamtf').style.display=m?'none':'';o.querySelector('#xcont').style.display=v('cat')==='labor'?'':'none';o.querySelector('#xmif').style.display=m?'':'none';
    o.querySelector('#xvl').textContent=m?'Where to':'Paid to';o.querySelector('#xinl').textContent=m?'Whose miles':'Inspector';F.elements.insp.options[0].textContent=m?'Pick a person':'Whole business';F.elements.vendor.placeholder=m?'e.g. Supply store, client meeting':'e.g. Home Depot';
    o.querySelector('#xdl').textContent=rp?'Starts (effective date)':'Date';o.querySelector('#xoop').style.display=v('oop')?'':'none';o.querySelector('#xrbf').style.display=F.elements.rbk.checked?'':'none';o.querySelector('#xuntf').style.display=rp?'':'none';
    const n=rp?expOcc({date:v('date'),rep:rp,repUntil:v('repUntil')},'0000-01-01','9999-12-31').length:0;
    o.querySelector('#xrepn').textContent=rp?`Pick a past date and the earlier ${rp==='yearly'?'years':'months'} fill in. ${n} so far, through today.`:'';
    const rate=mileRate(v('date'));const ln=expLn(v('cat'));o.querySelector('#xline').textContent=(v('cat')==='dist'?'Not an expense: money the owners take out (Schedule K line 16d). Doesn\'t lower profit.':ln?`${TF().short} line ${ln}`:`Not a deduction on ${TF().short}`)+(m?` · ${has(v('miles'))?v('miles'):0} mi × $${rate} = ${money(r2((+v('miles')||0)*rate))}`:v('cat')==='meals'?' · half counts as a deduction':'')};
  const RX={o,isNew:!e0,v0:v('date')},DUP=e0?null:XDUP.bind({o,F,added,done:res});/* 08g */
  thumbs();draw();F.addEventListener('input',draw);F.addEventListener('change',draw);if(kind==='snap')o.querySelector('#xrcin').click();else setTimeout(()=>F.elements[kind==='oop'&&!e.oopBy?'oop':e.cat==='mile'?'miles':'amt'].focus(),50);
  o.querySelector('#xrcin').addEventListener('change',async ev=>{const fs=[...ev.target.files];ev.target.value='';if(!fs.length)return;o.querySelector('#xrc').insertAdjacentHTML('beforeend','<span class="muted">Adding…</span>');added.push(...await rcptAddFiles(fs));thumbs();if(DUP)DUP.look();RCPR.into(fs[0],RX)});
  o.addEventListener('click',async ev=>{const rv=ev.target.closest('[data-rv]');if(rv){rcptView(rv.src);return}
    const rd=ev.target.closest('[data-rdel]');if(rd){const id=rd.dataset.rdel,k=added.findIndex(r=>r.id===id);if(k>=0)added.splice(k,1);else dropped.add(id);thumbs();if(DUP)DUP.look();return}
    const b=ev.target.closest('[data-x]');if(!b)return;
    if(b.dataset.x==='no'){o.remove();res(null);return}
    if(b.dataset.x==='del'){o.remove();if(await ask(e.rep?'Delete this repeating expense? Every time it came due comes out. To stop it from now on instead, set an end date.':'Delete this expense?','Delete')){for(const id of allR(e))await delO('receipts',id);await delO('expenses',e.id);toast('Expense deleted');res('del')}else res(null)}});
  F.onsubmit=async ev=>{ev.preventDefault();const m=v('cat')==='mile',err=t=>{o.querySelector('#xerr').textContent=t};if(!v('date'))return err('Pick a date.');
    if(m?!(+v('miles')>0):!(+v('amt')>0))return err(m?'Type the miles.':'Type the amount.');if(m&&!v('insp')&&OFF.inspectors.length)return err('Pick whose miles these are. Each person has their own mileage log.');
    const rp=v('rep'),un=rp?v('repUntil'):'';if(un&&un<v('date'))return err('The end date is before the start.');
    if(DUP&&await DUP.stop())return;
    const vals={cont:v('cat')==='labor'?v('cont'):'',payM:v('cat')==='labor'?v('payM'):'',cat:v('cat'),amt:m?'':r2(v('amt')),miles:m?+v('miles'):'',vendor:v('vendor').trim(),note:v('note').trim(),insp:v('insp'),rep:rp,repUntil:un,oopBy:v('oop')};
    const rbNow=v('oop')&&F.elements.rbk.checked?{at:v('rbd')||today(),method:v('rbm')}:null,rbK=k0||v('date'),rbBy={...(e.reimbBy||{})};if(rp){if(rbNow)rbBy[rbK]=rbNow;else delete rbBy[rbK]}
    for(const r of added)await putO('receipts',r);for(const id of dropped)await delO('receipts',id);
    const keepIds=have.map(r=>r.id).filter(id=>!dropped.has(id)),eff=v('eff'),cur=[...keepIds,...added.map(r=>r.id)];
    /* Receipts: one-time expenses keep them in rcpt; a repeating one keeps each due date's photos in rcptBy[date] */
    const by={...(e.rcptBy||{})};if(rp){const k=k0||v('date');if(!e0||!e0.rep){if(cur.length)by[k]=cur}else{if(cur.length)by[k]=cur;else delete by[k]}}
    if(e0&&e0.rep&&eff&&eff>e0.date){/* Split: the old one stops the day before, a new one carries the changes from that date */
      const bo={},bn={};for(const [d,l] of Object.entries(by))(d<eff?bo:bn)[d]=l;const ro={},rn={};for(const [d,l] of Object.entries(rbBy))(d<eff?ro:rn)[d]=l;
      await putO('expenses',{...e0,rcptBy:bo,reimbBy:ro,repUntil:e0.repUntil&&e0.repUntil<dayBefore(eff)?e0.repUntil:dayBefore(eff)});
      const n={...e0,...vals,id:'exp-'+uid(),date:eff,rate:m?mileRate(eff):'',rcptBy:bn,reimbBy:rn,reimb:null,rcpt:[],by:WHO(),createdAt:Date.now()};await putO('expenses',n);
      o.remove();toast('Saved. The change starts '+fmtDate(eff));res(n);return}
    Object.assign(e,vals,{date:v('date'),rate:m?mileRate(v('date')):'',rcpt:rp?[]:(e0&&e0.rep?[...new Set([...allR(e0).filter(id=>!dropped.has(id)),...cur])]:cur),rcptBy:rp?by:{},reimbBy:rp&&vals.oopBy?rbBy:{},reimb:!rp&&vals.oopBy?rbNow:null,by:e.by||WHO(),createdAt:e.createdAt||Date.now()});
    if(!m)localSet('expcat',e.cat);await putO('expenses',e);o.remove();toast(e0?'Expense saved':'Expense added');res(e)}})}
const anFilt=A=>!!(A.svc||A.pay||(A.q||'').trim());
const RANGES_AN=()=>{const y=+today().slice(0,4);return [['month','This month'],['last','Last month'],['tq','This quarter'],['lq','Last quarter'],['q1',`Q1 ${y} (Jan to Mar)`],['q2',`Q2 ${y} (Apr to Jun)`],['q3',`Q3 ${y} (Jul to Sep)`],['q4',`Q4 ${y} (Oct to Dec)`],
  ['year',`This year (${y})`],['lastyear',`Last year (${y-1})`],['y'+(y-2),`${y-2}`],['12m','Last 12 months'],['all','All time'],['custom','Pick dates']]};
function anFilterCard(A,list,q,from,to,full){const svcs=[...new Map(OFF.services.map(x=>[(x.name||'').trim().toLowerCase(),x.name])).entries()].filter(x=>x[0]);
  if(A.svc&&!svcs.some(x=>x[0]===A.svc))svcs.push([A.svc,A.svc]);
  return `<div class="card">${full?`<input type="search" data-anq value="${esc(A.q||'')}" placeholder="Search client, agent, address, city, service, notes…" aria-label="Search jobs">`:''}
    <div class="grid2"><label class="f">Dates<select data-an="range">${RANGES_AN().map(([k,l])=>`<option value="${k}" ${A.range===k?'selected':''}>${l}</option>`).join('')}</select></label>
     <label class="f">Inspector<select data-an="insp"><option value="">Everyone</option>${OFF.inspectors.map(x=>`<option value="${x.id}" ${A.insp===x.id?'selected':''}>${esc(x.name||'(no name)')}</option>`).join('')}</select></label></div>
    ${A.range==='custom'?`<div class="grid2"><label class="f">From<input type="date" data-an="from" value="${esc(A.from||'')}"></label><label class="f">To<input type="date" data-an="to" value="${esc(A.to||'')}"></label></div>`:''}
    ${full?`<div class="grid2"><label class="f">Service<select data-an="svc"><option value="">All services</option>${svcs.map(([k,n])=>`<option value="${esc(k)}" ${A.svc===k?'selected':''}>${esc(n)}</option>`).join('')}</select></label>
     <label class="f">Payment<select data-an="pay">${[['','Paid or not'],['paid','Paid'],['partial','Part paid'],['unpaid','Unpaid']].map(([k,l])=>`<option value="${k}" ${(A.pay||'')===k?'selected':''}>${l}</option>`).join('')}</select></label></div>
     <label class="f">Count income<select data-an="basis"><option value="cash" ${(A.basis||'cash')==='cash'?'selected':''}>When paid (cash basis, what most small businesses file)</option><option value="accrual" ${A.basis==='accrual'?'selected':''}>When the job is booked (accrual)</option></select></label>
     <div class="muted" id="ancount">${list.length} job${list.length===1?'':'s'}${q?` matching “${esc(A.q.trim())}”`:''} · ${from==='0000-01-01'?'all dates':`${esc(fmtDate(from))} to ${esc(fmtDate(to))}`}</div>`:''}</div>`}
/* Spreadsheet of the jobs and payments on the Analytics page, for QuickBooks, Excel or Google Sheets */
async function exportCSV(){const {from,to,list}=await anList();if(!list.length){toast('No jobs to export. Change the dates or search.');return}
  const cell=v=>{v=v==null?'':String(v);if(/^[=+\-@]/.test(v)&&!/^-?\d/.test(v))v="'"+v;return /[",\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  const n2=v=>(Math.round((+v||0)*100)/100).toFixed(2);
  const H=['Invoice number','Date','Start','Status','Kind','Address','City, state, ZIP','Client','Client email','Client phone','Agent','Brokerage','Agent email','Inspectors','Services','Services $','Travel $','Home age $','Home size $','Discounts','Discounts $','Adjustment $','Total $','Payment status','Payment method','Amount paid $','Date paid','Balance due $','Payment note','Agreement signed','Separate invoices',...(LSRC.on()?['How they found you']:[])];
  const rows=[...list].reverse().map(j=>{const c=j.client||{},r=j.realtor||{},p=j.pay||{},cx=j.status==='cancelled',calc=jobCalc(j);
    return [rcptNo(j),j.date,t12(j.start),cx?'Cancelled':j.date<today()?'Done':'Upcoming',j.reOf?'Re-inspection':'Inspection',j.address,j.city,c.name,c.email,c.phone,r.name,r.company,r.email,(insOf(j)||{}).name||'',
      (j.services||[]).map(x=>`${x.name||'Item'} (${n2(lnSub(x))})`).join('; '),n2(jobSub(j)),n2(jobTravel(j)),n2(jobAgeFee(j)),n2(jobSizeFee(j)),(j.discounts||[]).map(d=>dscName(d)+' '+dscVal(d)).join('; '),n2(-jobDisc(j)),n2(has(j.priceManual)?+j.priceManual-calc:0),n2(jobTotal(j)),
      cx?'':p.status==='paid'?'Paid':p.status==='partial'?'Part paid':'Unpaid',p.method||'',n2(cx?0:jobPaid(j)),p.date||'',n2(cx?0:jobDue(j)),p.note||'',j.agree&&j.agree.at?'Yes':'No',billsOf(j).map(b=>`${billToLbl(b)}${(b.to||{}).name?' '+b.to.name:''}: ${billLines(j,b.id).map(l=>l.n).join(' + ')} ${n2(billTotal(j,b.id))} ${billIsReceipt(j,b.id)?'paid':'owed '+n2(billDue(j,b.id))}`).join('; '),...(LSRC.on()?[LSRC.lbl(j)]:[])].map(cell).join(',')});
  const name=`jobs ${from==='0000-01-01'?'all dates':from+' to '+to}.csv`;
  await saveBlob(name,new Blob(['\ufeff'+[H.map(cell).join(','),...rows].join('\r\n')],{type:'text/csv'}),'text/csv')}
async function vAdmin(){const {A,from,to,q,list,pool,all}=await anList(),tod=today(),cash=(A.basis||'cash')==='cash';
  const live=list.filter(j=>j.status!=='cancelled'),cx=list.length-live.length,rev=live.reduce((s,j)=>s+jobTotal(j),0),paid=live.reduce((s,j)=>s+jobPaid(j),0),due=live.reduce((s,j)=>s+jobDue(j),0);
  const done=live.filter(j=>j.date<tod),up=live.filter(j=>j.date>=tod),noAcc=up.filter(accWarn).length,noSign=up.filter(j=>!(j.agree&&j.agree.at)).length;
  const inc=incomeRows(A,from,to,pool),ex=await expRows(A,from,to,all),oth=await incRows(A,from,to),C=schedC(inc,ex,oth),exTot=C.tot,miles=r2(ex.filter(e=>e.cat==='mile').reduce((t,e)=>t+(+e.miles||0),0));
  const owedAll=await oopOwed(all),both=ex.some(e=>e.cat==='car')&&ex.some(e=>e.cat==='mile');
  const grp=(keyFn)=>{const m=new Map();for(const j of live)for(const [k,lbl,amt,col] of keyFn(j)){if(!k)continue;const g=m.get(k)||{k,lbl,n:0,amt:0,col};g.n++;g.amt+=amt;m.set(k,g)}return [...m.values()].sort((a,b)=>b.amt-a.amt||b.n-a.n)};
  const byIns=grp(j=>{const l=jIns(j);return l.length?l.map(id=>[id,(inspById(id)||{}).name||'(removed)',jobTotal(j)/l.length,inspColor(id)]):[['none','No inspector',jobTotal(j),'#5f6b77']]});
  const bySvc=grp(j=>(j.services||[]).map((x,i)=>[(x.name||'Other').trim().toLowerCase(),x.name||'Other',lnTot(j,i)]));
  const byAg=grp(j=>[[j.realtor&&j.realtor.name?(j.realtorId||j.realtor.name.toLowerCase()):'',j.realtor&&j.realtor.name?j.realtor.name+(j.realtor.company?' · '+j.realtor.company:''):'',jobTotal(j)]]);
  const byCity=grp(j=>[[(j.city||'').split(',')[0].trim().toLowerCase(),(j.city||'').split(',')[0].trim(),jobTotal(j)]]);
  const bySrc=grp(j=>LSRC.group(j,jobTotal(j)));
  const byCat=(()=>{const m=new Map();for(const e of ex){const c=expCat(e.cat),g=m.get(c[0])||{k:c[0],lbl:c[3],n:0,amt:0};g.n++;g.amt+=e.ded;m.set(c[0],g)}return [...m.values()].sort((a,b)=>b.amt-a.amt)})();
  /* Profit and loss by month, with a total for each quarter (estimated taxes are paid by quarter) */
  const PL=new Map(),pl=k=>PL.get(k)||(PL.set(k,{k,n:0,inc:0,ex:0}),PL.get(k));
  for(const j of live)pl(j.date.slice(0,7)).n++;for(const x of inc)pl(x.date.slice(0,7)).inc+=x.amt;for(const x of oth)pl(x.date.slice(0,7)).inc+=x.amt;for(const e of ex)pl(e.date.slice(0,7)).ex+=e.ded;
  const months=[...PL.values()].sort((a,b)=>a.k.localeCompare(b.k));
  const mName=k=>{const [y,m]=k.split('-').map(Number);return new Date(y,m-1,1).toLocaleDateString([],{month:'short',year:'numeric'})};
  const qOf=k=>k.slice(0,4)+' Q'+(Math.floor((+k.slice(5,7)-1)/3)+1);
  const plRow=(l,r,cls='')=>`<tr class="${cls}"><td>${l}</td><td>${r.n}</td><td>${money(Math.round(r.inc))}</td><td>${money(Math.round(r.ex))}</td><td class="${r.inc-r.ex<0?'neg':''}">${money(Math.round(r.inc-r.ex))}</td></tr>`;
  let plBody='';{let cur=null,acc=null,nq=0;const flush=()=>{if(acc&&nq>1)plBody+=plRow(cur+' total',acc,'qt');};
    for(const r of months){const qk=qOf(r.k);if(qk!==cur){flush();cur=qk;acc={n:0,inc:0,ex:0};nq=0}acc.n+=r.n;acc.inc+=r.inc;acc.ex+=r.ex;nq++;plBody+=plRow(mName(r.k),r)}flush()}
  const T={n:live.length,inc:C.gi,ex:exTot};
  const bars=(rows,lbl,max=8,unit='job')=>{if(!rows.length)return '<div class="muted">Nothing in this range.</div>';const top=Math.max(...rows.map(r=>r.amt),1);
    return rows.slice(0,max).map(r=>`<div class="brow" title="${esc(lbl(r))}: ${r.n} ${unit}${r.n===1?'':'s'}, ${money(r.amt)}"><span class="nm">${r.col?`<span class="dot" style="background:${r.col};display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:5px"></span>`:''}${esc(lbl(r))}</span><span class="bar"><i style="width:${Math.max(1.5,r.amt/top*100).toFixed(1)}%;${r.col?'background:'+r.col:''}"></i></span><span class="n"><b>${money(Math.round(r.amt))}</b> · ${r.n}</span></div>`).join('')+(rows.length>max?`<div class="muted">+ ${rows.length-max} more</div>`:'')};
  const kpi=(l,v,sub='',cls='')=>`<div class="kpi ${cls}"><div class="l">${l}</div><div class="v">${v}</div>${sub?`<div class="s">${sub}</div>`:''}</div>`;
  const dl=live.filter(j=>jobDisc(j)>0);
  return oTop('Analytics')+`<main>
   ${await GOAL.html()}
   ${anFilterCard(A,list,q,from,to,true)}
   <div id="anres"><h2 style="margin:6px 0 0">Money</h2><div class="kpis">${kpi(cash?'Income (paid)':'Income (booked)',money(Math.round(C.gi)),(cash?`${inc.length} payment${inc.length===1?'':'s'} received`:`${live.length} job${live.length===1?'':'s'}`)+(oth.length?` + ${money(Math.round(C.l1o+C.l6))} not from jobs`:''))}
    ${kpi('Expenses',money(Math.round(exTot)),`${ex.length} item${ex.length===1?'':'s'}${miles?` · ${miles.toLocaleString()} mi`:''}`)}${kpi('Net profit',money(Math.round(C.net)),C.gross?Math.round(C.net/(C.gi||1)*100)+'% of income':'',C.net<0?'neg':'good')}
    ${kpi('Inspections',String(live.length),`${done.length} done · ${up.length} upcoming`)}${kpi('Average ticket',live.length?money(Math.round(rev/live.length)):'–','per job, after discounts')}
    ${kpi('Booked',money(Math.round(rev)),'price of the jobs in these dates')}${kpi('Collected',money(Math.round(paid)),rev?Math.round(paid/rev*100)+'% of booked':'')}${kpi('Still owed',money(Math.round(due)),`${live.filter(j=>jobDue(j)>0).length} job${live.filter(j=>jobDue(j)>0).length===1?'':'s'}`)}
    ${(()=>{const t=owedAll.reduce((s,g)=>s+g.amt,0);return t?`<button class="kpi" data-a="o-exp" style="text-align:left;font:inherit;color:inherit;cursor:pointer"><div class="l">Owed back to your people</div><div class="v" style="color:var(--warn,#9c6500)">${money(t)}</div><div class="s">${owedAll.map(g=>esc(g.name)).join(', ')} · out of pocket</div></button>`:''})()}${dl.length?kpi('Discounts given',money(Math.round(dl.reduce((t,j)=>t+jobDisc(j),0))),`${dl.length} job${dl.length===1?'':'s'}`):''}</div>
   ${anFilt(A)?`<div class="muted">Service, payment and search filters change the income and jobs. Expenses follow only the dates and inspector.</div>`:''}
   <div class="card"><b>Profit and loss</b><div class="muted">${cash?'Income on the day it was paid.':'Income on the job date.'}${oth.length?' Income includes money not from jobs.':''} Each quarter gets a total, for estimated tax payments.</div>
    ${months.length?`<div style="overflow-x:auto"><table class="pltab"><thead><tr><th>Month</th><th>Jobs</th><th>Income</th><th>Expenses</th><th>Profit</th></tr></thead><tbody>${plBody}</tbody><tfoot>${plRow('Total',T,'tot')}</tfoot></table></div>`:'<div class="muted">Nothing in this range.</div>'}</div>
   <div class="card"><div class="row" style="align-items:center"><b class="grow">Expenses by category</b><button class="btn" data-a="o-exp" style="white-space:nowrap">See all &rsaquo;</button></div>
    ${bars(byCat,r=>r.lbl,20,'item')}
    ${both?`<div class="anwarn">You have both actual car costs and standard-rate miles. The IRS lets you use one method per vehicle each year. Check with your tax preparer.</div>`:''}
    <div class="row" style="flex-wrap:wrap"><button class="btn" data-a="o-expadd">+ Add expense</button><button class="btn" data-a="o-expmi">+ Log miles</button><button class="btn" data-a="o-stimp">&#11014; Import statement</button><button class="btn" data-a="o-incadd">+ Other income</button></div></div>
   <div class="card"><b>Tax summary (${C.T.short})</b><div class="muted">For you and your tax preparer. Not tax advice. ${C.T.sc?'Depreciation and the owners\' K-1 items are left to the accountant.':'Home office (line 30) and depreciation schedules aren\'t figured here.'}</div>
    <table class="pltab sc"><tbody><tr><td>${C.T.gross}</td><td>Gross receipts${cash?'':' (booked)'}${C.l1o?` <span class="muted">(${money(C.l1o)} not from jobs)</span>`:''}</td><td>${money(C.gross)}</td></tr>${C.l6?`<tr><td>${C.T.oth}</td><td>Other income</td><td>${money(C.l6)}</td></tr><tr><td>${C.T.gi}</td><td>${C.T.sc?'Total income':'Gross income'}</td><td>${money(C.gi)}</td></tr>`:''}
     ${C.lines.map(([k,n,v])=>`<tr><td>${k}</td><td>${esc(n)}</td><td>${money(v)}</td></tr>`).join('')}
     <tr class="tot"><td>${C.T.tot}</td><td>${C.T.sc?'Total deductions':'Total expenses'}</td><td>${money(C.tot)}</td></tr><tr class="tot"><td>${C.T.net}</td><td>${C.T.netName}</td><td class="${C.net<0?'neg':''}">${money(C.net)}</td></tr></tbody></table>
    <div class="row" style="flex-wrap:wrap"><button class="btn" data-a="o-taxcsv">&#11015; Tax summary</button><button class="btn" data-a="o-expcsv">&#11015; Expenses</button><button class="btn" data-a="o-milecsv">&#11015; Mileage log</button><button class="btn" data-a="o-csv">&#11015; Jobs and payments</button></div>
    <div class="muted">Spreadsheets for Excel, Google Sheets or QuickBooks, for the dates and inspector above.</div>
    <button class="btn block" data-a="o-books" style="margin-top:6px">&#128210; Year-end package for your accountant, unpaid invoices, 1099s &rsaquo;</button></div>
   <h2 style="margin:6px 0 0">Jobs</h2><div class="kpis">${kpi('Done / upcoming',`${done.length} / ${up.length}`,'')}${kpi('Cancelled',String(cx),list.length?Math.round(cx/list.length*100)+'% of jobs':'')}
    ${kpi('Access not confirmed',String(noAcc),'upcoming jobs')}${kpi('Agreement not signed',String(noSign),'upcoming jobs')}</div>
   <div class="card"><b>By inspector</b><div class="muted">A job with two inspectors counts for both; its revenue is split between them.</div>${bars(byIns,r=>r.lbl)}</div>
   <div class="card"><b>By service</b>${bars(bySvc,r=>r.lbl)}</div>
   <div class="card"><b>Top referring agents</b>${bars(byAg,r=>r.lbl)}</div>
   ${LSRC.on()?`<div class="card" id="ansrc"><b>How they found you</b>${bars(bySrc,r=>r.lbl)}</div>`:''}
   <div class="card"><b>By city</b>${bars(byCity,r=>r.lbl)}</div>
   <h2>Job list${list.length>60?' (newest 60)':''}</h2><div class="list">${list.slice(0,60).map(j=>jobLi(j,true)).join('')||'<div class="empty">No jobs match.</div>'}</div></div>
  </main>`}
/* All expenses in the dates, with the mileage settings */
async function oopOwed(all){const rows=(await expRows({},'0000-01-01',today(),all)).filter(e=>e.oopBy&&!e.reimb),m=new Map();
  for(const e of rows){const g=m.get(e.oopBy)||{id:e.oopBy,name:personName(e.oopBy),n:0,amt:0,rows:[]};g.n++;g.amt=r2(g.amt+e.amount);g.rows.push(e);m.set(e.oopBy,g)}return [...m.values()].sort((a,b)=>b.amt-a.amt)}
/* "Owed back to your people" card (Expenses and Bookkeeping pages): each person, what they're owed, each expense (tap to open) */
function oopCardHTML(owed,empty){if(!owed.length)return empty||'';
  return `<div class="card oopcard"><b>Owed back to your people</b><div class="muted">Bought for the business with their own money, all dates. Tap one to see its receipt or mark just that one paid back.${isSCorp()?' These count as business expenses once they are paid back.':''}</div>${owed.map(g=>`<div class="row" style="align-items:center;margin-top:8px"><span class="grow"><b>${esc(g.name)}</b><br><span class="muted">${g.n} expense${g.n===1?'':'s'}</span></span><b style="font-size:18px">${money(g.amt)}</b><button class="btn" data-a="o-reimb" data-p="${esc(g.id)}">Mark all paid back</button></div>
   <div class="list oopl">${g.rows.slice(0,12).map(e=>`<button class="li" data-a="o-expe" data-id="${esc(e.sid||e.id)}" data-occ="${e.rep?esc(e.occ):''}"><span class="grow">${esc(e.vendor||expCat(e.cat)[3])}${(e.rcpt||[]).length?' &#128206;':''}<span class="muted"> · ${esc(fmtDate(e.date))}${e.note?' · '+esc(e.note):''}</span></span><span>${money(e.amount)}</span></button>`).join('')}${g.rows.length>12?`<div class="muted">+ ${g.rows.length-12} more</div>`:''}</div>`).join('')}</div>`}
/* Expenses card on the Bookkeeping page (Jacob 2026-12-19): add one (camera first, or paid with own money), receipts missing, who is owed */
function bkFormCard(y,ex,ed){const T=TF(),S=scorpSums(ex);
  return `<div class="card"><b>Business tax form</b><label class="f">Your business files<select data-bkform ${ed?'':'disabled'}><option value="scorp" ${T.sc?'selected':''}>Form 1120-S (S corporation)</option><option value="schc" ${T.sc?'':'selected'}>Schedule C (sole owner)</option></select></label>
   ${T.sc?`<div class="muted">Expense categories, the tax summary and the year-end package follow Form 1120-S. Changing this only changes how things are grouped; nothing is lost.</div>
   <div class="kpis">${[['Officer pay',S.off,'owner salary through payroll'],['Owner distributions',S.dist,'not an expense'],['Owner health insurance',S.hl,'goes on the owner\'s W-2']].map(([l,v,x])=>`<div class="kpi"><div class="l">${l} ${y}</div><div class="v">${money(Math.round(v))}</div><div class="s">${x}</div></div>`).join('')}</div>
   ${S.dist>0&&S.off<=0?`<div class="anwarn">Distributions were taken in ${y} with no officer pay. The IRS expects an owner who works in an S corp to get a reasonable salary through payroll first. Ask your accountant.</div>`:''}
   <ul class="muted" style="margin:6px 0 0 18px;padding:0;line-height:1.5"><li><b>Paying people back</b> (accountable plan): keep the receipt, turn it in within about 60 days, pay back the exact amount. It is not income to them, and it counts as a business expense on the day it is paid back.</li>
    <li><b>Owner pay</b>: record payroll paid to an owner as Officer pay. Money an owner just takes out is an Owner distribution.</li>
    <li><b>Miles in a personal car</b>: pay them back at the IRS rate per mile, as an out-of-pocket expense.</li>
    <li><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-bkmile ${bkOf().mileReimb?'checked':''} ${ed?'':'disabled'} style="width:auto;flex:none"><span>The business pays us back for miles driven to jobs and work appointments. Until this is ticked, those miles are listed but not counted as a business expense${S.pend?' ('+money(S.pend)+' paid personally and not paid back is left out this year)':''}.</span></label></li>
    <li><b>Home office</b>: an S corp can pay an owner back for a home office under the same plan. Your accountant figures the amount.</li></ul>`
   :'<div class="muted">Expense categories and the tax summary follow Schedule C. Owner pay and distributions aren\'t expenses on Schedule C.</div>'}</div>`}
async function bkExpCard(y,from,to,all,ed){const ex=await expRows({},from,to,all),own=ex.filter(e=>!e.auto),tot=r2(ex.reduce((t,e)=>t+e.ded,0)),noR=own.filter(e=>!['mile','offpay','dist'].includes(e.cat)&&!(e.rcpt||[]).length);
  const back=own.filter(e=>e.oopBy&&e.reimb),owed=await oopOwed(all);
  return `<div class="card"><div class="row" style="align-items:center"><b class="grow">Expenses and receipts</b><b>${money(Math.round(tot))}</b></div>
   <div class="muted">${own.length} expense${own.length===1?'':'s'} typed in for ${y}${ex.length>own.length?`, plus driving to ${ex.length-own.length} job${ex.length-own.length===1?'':'s'}`:''}.${noR.length?` <b>${noR.length} ${noR.length===1?'has':'have'} no receipt photo.</b>`:''}${back.length?` ${back.length} paid back to your people (${money(r2(back.reduce((t,e)=>t+e.amount,0)))}).`:''}</div>
   ${ed?`<div class="bkxb"><button class="btn primary" data-a="o-expsnap">&#128247; Snap a receipt</button><button class="btn" data-a="o-expadd">+ Add expense</button><button class="btn" data-a="o-expoop">+ Paid with my own money</button></div>`:''}
   <button class="btn block" data-a="o-exp" style="margin-top:6px">See all expenses and miles &rsaquo;</button></div>
  ${bkStmtCard(ed)}
  ${oopCardHTML(owed)}`}
/* Mark everything owed to one person as paid back */
async function oopPayBack(pid){const g=(await oopOwed()).find(x=>x.id===pid);if(!g)return;
  const r=await new Promise(res=>{const o=document.createElement('div');o.className='overlay';
    o.innerHTML=`<form class="dialog" role="dialog" aria-modal="true" style="max-width:380px;text-align:left"><b>Pay back ${esc(g.name)}</b><div>${money(g.amt)} for ${g.n} expense${g.n===1?'':'s'} they paid for.</div>
     <div class="grid2"><label class="f">On<input type="date" name="d" value="${today()}"></label><label class="f">How<select name="m">${REIMBM.map(x=>`<option>${x}</option>`).join('')}</select></label></div>
     <div class="row"><button type="button" class="btn grow" data-x>Cancel</button><button class="btn grow primary">Mark paid back</button></div></form>`;
    document.body.appendChild(o);const F=o.querySelector('form');o.querySelector('[data-x]').onclick=()=>{o.remove();res(null)};F.onsubmit=ev=>{ev.preventDefault();o.remove();res({at:F.elements.d.value||today(),method:F.elements.m.value})}});
  if(!r)return;const recs=new Map();for(const e of g.rows){const x=recs.get(e.sid)||await DB.get('expenses',e.sid);if(!x)continue;if(x.rep)(x.reimbBy=x.reimbBy||{})[e.date]=r;else x.reimb=r;recs.set(e.sid,x)}
  for(const x of recs.values())await putO('expenses',x);toast(`${money(g.amt)} marked paid back to ${g.name}`)}
async function vExpenses(){const {A,from,to,list,q,all}=await anList(),ex0=await expRows(A,from,to,all),ex=ex0.filter(e=>!A.oop||(A.oop==='owed'?e.oopBy&&!e.reimb:A.oop==='back'?e.oopBy&&e.reimb:!!e.oopBy)),owed=await oopOwed(all),tot=r2(ex.reduce((t,e)=>t+e.ded,0)),y=+today().slice(0,4);
  const R=OFF.mileRates||{},years=[...new Set([...Object.keys(R),String(y)])].sort().reverse();
  const byMon=new Map();for(const e of ex){const k=e.date.slice(0,7);(byMon.get(k)||byMon.set(k,[]).get(k)).push(e)}
  const mName=k=>{const [yy,m]=k.split('-').map(Number);return new Date(yy,m-1,1).toLocaleDateString([],{month:'long',year:'numeric'})};
  const li=e=>{const c=expCat(e.cat);return `<button class="li exli" ${e.auto||e.refx?`data-a="${e.work?'o-work':'o-job'}" data-id="${esc(e.jobId)}"`:`data-a="o-expe" data-id="${esc(e.sid||e.id)}" data-occ="${e.rep?esc(e.occ):''}"`}><span class="grow"><b>${esc(e.vendor||c[1])}</b>${e.rep?` <span class="pill" title="${esc(repLbl(e.rep))}">&#128257; ${esc(repLbl(e.rep).replace(/ \(.*\)/,''))}</span>`:''}${(e.rcpt||[]).length?` <span title="Receipt photo">&#128206;</span>`:''}<span class="muted"> · ${esc(fmtDate(e.date))}</span>${e.oopBy?(e.reimb?` <span class="pill ok">Paid back to ${esc(personName(e.oopBy))} ${esc(fmtDate(e.reimb.at))}</span>${e.occ!==e.date?`<span class="muted"> · bought ${esc(fmtDate(e.occ))}</span>`:''}`:` <span class="pill warn">Owed to ${esc(personName(e.oopBy))}</span>`):''}<br><span class="muted">${esc(c[1])}${e.cat==='mile'?`${(inspById(e.insp)||{}).name?' · '+esc(inspById(e.insp).name):''} · ${e.miles} mi × $${e.rate}`:''}${e.note?' · '+esc(e.note):''}${e.work?' · work appointment':e.auto||e.refx?' · from the job':''}${e.pend?' · counts once paid back':e.cat==='dist'?' · not an expense':''}</span></span><span class="price">${money(e.ded)}${e.ded!==e.amount?`<br><span class="muted" style="font-weight:400">of ${money(e.amount)}</span>`:''}</span></button>`};
  return oTop('Expenses')+`<main>${anFilterCard(A,list,q,from,to,false)}
   <div class="row" style="flex-wrap:wrap"><button class="btn primary grow" data-a="o-expadd">+ Add expense</button><button class="btn grow" data-a="o-expmi">+ Log miles</button><button class="btn grow" data-a="o-stimp">&#11014; Import statement</button></div>
   ${oopCardHTML(owed)}
   <label class="f">Show<select data-an="oop">${[['','All expenses'],['any','Paid out of pocket'],['owed','Out of pocket, still owed'],['back','Out of pocket, paid back']].map(([k,l])=>`<option value="${k}" ${(A.oop||'')===k?'selected':''}>${l}</option>`).join('')}</select></label>
   <div class="kpis">${(()=>{const mi=ex.filter(e=>e.cat==='mile');return `<div class="kpi"><div class="l">Total deductible</div><div class="v">${money(Math.round(tot))}</div><div class="s">${ex.length} item${ex.length===1?'':'s'}</div></div><div class="kpi"><div class="l">Business miles</div><div class="v">${r2(mi.reduce((t,e)=>t+(+e.miles||0),0)).toLocaleString()}</div><div class="s">${money(Math.round(mi.reduce((t,e)=>t+e.amount,0)))}</div></div>`})()}</div>
   ${[...byMon.entries()].map(([k,l])=>`<h2>${esc(mName(k))} <span class="muted" style="font-weight:400">${money(r2(l.reduce((t,e)=>t+e.ded,0)))}</span></h2><div class="list">${l.filter(e=>!e.auto).map(li).join('')}${(()=>{const jl=l.filter(e=>e.auto);if(!jl.length)return '';const k2=jl.reduce((t,e)=>t+e.miles,0);
     return `<details class="exjobs" data-det="exj-${k}" ${OPEN.has('exj-'+k)?'open':''}><summary class="li"><span class="grow"><b>Driving to ${(()=>{const w=new Set(jl.filter(e=>e.work).map(e=>e.jobId)).size,n=new Set(jl.filter(e=>!e.work).map(e=>e.jobId)).size;return [n?`${n} job${n===1?'':'s'}`:'',w?`${w} work appointment${w===1?'':'s'}`:''].filter(Boolean).join(' and ')})()}</b><br><span class="muted">${r2(k2).toLocaleString()} mi round trip · tap to see each one</span></span><span class="price">${money(r2(jl.reduce((t,e)=>t+e.amount,0)))}</span></summary><div class="list">${jl.map(li).join('')}</div></details>`})()}</div>`).join('')||'<div class="empty">No expenses in these dates. Tap + Add expense.</div>'}
   ${(()=>{const L=all.filter(j=>workNoMi(j)&&j.date>=from&&j.date<=to&&j.date<=today()&&(!A.insp||jIns(j).includes(A.insp))).sort((a,b)=>b.date.localeCompare(a.date));return L.length?`<h2>Work appointments missing miles (${L.length})</h2><div class="list">${L.map(j=>jobLi(j,true)).join('')}</div>`:''})()}
   ${(()=>{const G=mileByPerson(ex);return G.length?`<div class="card" id="milelogs"><b>Mileage log for each person</b><div class="muted">For the dates picked above. A job or work appointment with two people goes in both logs. If they rode together, open it and untap the one who rode along.</div>${G.map(g=>`<div class="row" style="gap:8px;align-items:center;margin-top:8px"><div class="grow"><b>${esc(g.name)}</b><div class="muted">${g.mi.toLocaleString()} mi · ${g.rows.length} drive${g.rows.length===1?'':'s'} · ${money(g.amt)}</div></div><button class="btn" data-a="o-milecsv" data-id="${esc(g.id)}" aria-label="Download ${esc(g.name)}'s mileage log">&#11015; Log</button></div>`).join('')}</div>`:''})()}
   <div class="card"><b>Business miles</b>
    <label style="display:flex;gap:10px;align-items:flex-start;margin:8px 0;font-weight:600"><input type="checkbox" data-mjobs ${OFF.mileJobs!==false?'checked':''} style="width:auto;margin-top:3px;flex:none"><span>Count driving to each job (round trip from the office, for each inspector who drove)</span></label>
    <div class="muted">Drive somewhere else for work, like the supply store? Add a work appointment on the Schedule (+ Work) and its miles land here on that day, or use + Log miles. The IRS wants the date, where you went, why, and the miles: the mileage log download has all four.</div>
    <b style="display:block;margin-top:8px">IRS standard rate per mile</b>
    ${years.map(k=>`<div class="svc"><span class="muted" style="min-width:3em">${esc(k)}</span><span class="muted">$</span><input type="number" inputmode="decimal" step="0.005" data-mrate="${esc(k)}" value="${esc(has(R[k])?R[k]:'')}" style="width:90px" aria-label="Rate for ${esc(k)}"><span class="muted">per mile</span></div>`).join('')}
    <button class="btn" data-a="o-mryear" style="white-space:nowrap;margin:4px 0">+ Add a year</button><div class="muted">The IRS sets a new rate each year (72.5¢ for 2026). Miles you already logged keep the rate they were saved with.</div></div>
  </main>`}
/* Redraw only parts of the screen (search results), so the search box is never replaced while someone types in it */
let swapSeq=0;
async function swapParts(ids){const n=++swapSeq,v=S.view,h=await VIEWS[v]();if(n!==swapSeq||S.view!==v)return;const tmp=document.createElement('div');tmp.innerHTML=h;
  for(const id of ids){const a=document.getElementById(id),b=tmp.querySelector('#'+id);if(a&&b)a.replaceWith(b)}colorCards();roleHide();hoLock()}
