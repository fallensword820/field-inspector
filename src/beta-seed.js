/* ---------- TEST VERSION ONLY: fake data (added by build-beta.mjs, never in the live app) ----------
   Every fake record has an id starting with "demo-". On each start, any that are missing are added back, so the
   test version always has data to try things on. More > "Reset test data" puts every fake record back as new. */
const DEMO={
  ins:[{id:'demo-ins-1',name:'Alex Carter',color:'#1f5fa8',license:'HI01234567'},{id:'demo-ins-2',name:'Sam Rivera',color:'#2e7d4f',license:'HI07654321'}],
  clients:[['Dana Whitfield','317-555-0101','dana.whitfield@example.com'],['Marcus Lee','317-555-0102','marcus.lee@example.com'],['Priya Shah','317-555-0103','priya.shah@example.com'],
    ['Tom & Ellen Brooks','317-555-0104','brooks.family@example.com'],['Kevin O\'Neil','317-555-0105','koneil@example.com'],['Rosa Martinez','317-555-0106','rosa.m@example.com'],
    ['Jordan Hayes','317-555-0107','jhayes@example.com'],['Linda Park','317-555-0108','linda.park@example.com'],['Chris Novak','317-555-0109','cnovak@example.com'],['Aisha Grant','317-555-0110','aisha.grant@example.com']],
  realtors:[['Jane Doe','Hoosier Realty','317-555-0201','jane.doe@example.com'],['Mike Turner','Carmel Home Group','317-555-0202','mturner@example.com'],
    ['Beth Ramos','Prairie Lane Realty','317-555-0203','beth.ramos@example.com'],['Greg Olsen','Northside Realtors','317-555-0204','golsen@example.com'],
    ['Tasha Bell','Heartland Homes','317-555-0205','tbell@example.com'],['Owen Fisk','County Line Realty','317-555-0206','ofisk@example.com']],
  homes:[['88 Maple Ave','Carmel, IN 46032',1998,2450,'Basement'],['412 Maple Ridge Dr','Fishers, IN 46037',2006,2800,'Basement'],['5 Elm Ct','Noblesville, IN 46060',1975,1650,'Crawlspace'],
    ['1210 County Road 300 N','Sheridan, IN 46069',1952,1900,'Basement'],['77 Oak St','Westfield, IN 46074',2015,3100,'Slab'],['2301 Prairie View Ln','Zionsville, IN 46077',1989,2200,'Crawlspace'],
    ['9 Willow Bend','Lebanon, IN 46052',1964,1400,'Basement'],['640 W Main St','Cicero, IN 46034',1920,2050,'Basement'],['15 Sycamore Ct','Carmel, IN 46033',2002,2650,'Basement'],
    ['3380 E 236th St','Arcadia, IN 46030',1940,1750,'Crawlspace'],['18 Lakeview Dr','Fishers, IN 46038',2019,2900,'Slab'],['505 N Union St','Westfield, IN 46074',1938,1600,'Basement']]
};
const dDay=n=>{const d=new Date();d.setDate(d.getDate()+n);return ymd(d)};
async function demoPhoto(label,bg){try{const c=document.createElement('canvas');c.width=800;c.height=600;const x=c.getContext('2d');
  x.fillStyle=bg;x.fillRect(0,0,800,600);x.fillStyle='rgba(255,255,255,.85)';x.fillRect(0,250,800,100);x.fillStyle='#222';x.font='bold 40px sans-serif';x.textAlign='center';x.fillText(label,400,315);
  return await new Promise(r=>c.toBlob(r,'image/jpeg',.8))}catch(e){return null}}
async function betaSeed(force){
  const put=async(s,r)=>{if(force||!(await DB.get(s,r.id)))await DB.put(s,r,true)};
  /* inspectors (added to office settings, never replacing ones you made) */
  let ch=false;for(const x of DEMO.ins){const i=OFF.inspectors.findIndex(y=>y.id===x.id);if(i<0){OFF.inspectors.push({...x});ch=true}else if(force){OFF.inspectors[i]={...x};ch=true}}
  OFF.staff=OFF.staff||[];if(!OFF.staff.length||(force&&!OFF.staff.some(x=>x.id==='demo-staff-1'))){OFF.staff.push({id:'demo-staff-1',name:'Mia Example',role:'Office'});ch=true}
  if(!OFF.services.some(x=>x.id==='demo-svc-septic')){OFF.services.push({id:'demo-svc-septic',name:'Septic inspection',price:350,tpl:'tpl-septic',mods:false});ch=true}
  try{if(await DB.get('templates','demo-tpl-septic'))await DB.del('templates','demo-tpl-septic',true)}catch(e){}
  {const sv=OFF.services.find(x=>x.id==='demo-svc-septic');if(sv&&sv.tpl!=='tpl-septic'){sv.tpl='tpl-septic';await DB.put('settings',OFF,true)}}
  if(!OFF.address){OFF.address='100 N Meridian St, Indianapolis, IN 46204';ch=true}if(ch)await DB.put('settings',OFF,true);
  if(force||!REP.company){Object.assign(REP,{company:'Demo Home Inspections',phone:'317-555-0100',email:'office@example.com',website:'example.com'});await DB.put('settings',{...REP,id:'report'},true)}
  REP.agreements=REP.agreements||[];const sag={id:'demo-agr-septic',name:'Septic inspection agreement',svcs:['demo-svc-septic'],
    text:'SEPTIC INSPECTION AGREEMENT (sample)\n\nThis agreement is between {company} and {client} for a septic system inspection at {address} on {date}. The fee is {fee}.\n\nThe inspection covers the tank, baffles and distribution box that can be reached, and a visual check of the drain field. It does not include a hydraulic load test unless agreed in writing.'};
  {const k=REP.agreements.findIndex(x=>x.id===sag.id);if(k<0||force){if(k<0)REP.agreements.push(sag);else REP.agreements[k]=sag;await DB.put('settings',{...REP,id:'report'},true)}}
  /* mold: a service, equipment with dates, counted supplies and a job today (More > Equipment > Mold) */
  if(!OFF.services.some(x=>x.id==='demo-svc-mold')){OFF.services.push({id:'demo-svc-mold',name:'Mold inspection',price:275,mods:false});await DB.put('settings',OFF,true)}
  if(force||!REP.mold||!Object.keys(REP.mold.gear||{}).length&&!Object.keys(REP.mold.log||{}).length){delete REP.mold;const M=EQ.cfg(),n=Date.now()-9*864e5;
    M.gear['demo-eq-1']={type:'Air sampling pump',serial:'ZB-20417',cal:dDay(-345),due:dDay(20),exp:'',c:n,at:n};M.gear['demo-eq-2']={type:'Moisture meter',serial:'MM-118',cal:dDay(-90),due:dDay(275),exp:'',c:n+1,at:n};
    M.log['demo-c1']={s:'cass',k:'count',n:24,exp:dDay(200),c:n,date:dDay(-9),who:'Alex Carter',at:n};M.log['demo-c2']={s:'swab',k:'count',n:8,exp:dDay(150),c:n+1,date:dDay(-9),who:'Alex Carter',at:n};
    await DB.put('settings',{...REP,id:'report'},true)}
  /* two other devices, for the night-before sync reminder: a Surface that hasn't synced for two days and an office PC */
  if(force||!DEV.cache().length)localSet('devcache',JSON.stringify([{fid:'demo-d2',id:'demo-dev-pc',n:'Home PC',w:'Alex Carter',i:'demo-ins-1',s:String(Date.now()-3*36e5),v:'1.900',q:'0'},{fid:'demo-d1',id:'demo-dev-surface',n:"Alex's Surface",w:'Alex Carter',i:'demo-ins-1',t:'1',s:String(new Date(dDay(-2)+'T16:10:00').getTime()),v:'1.900',q:'0'}]));
  const C=DEMO.clients.map(([name,phone,email],k)=>({id:'demo-cl-'+(k+1),name,phone,email,createdAt:Date.now()}));
  const R=DEMO.realtors.map(([name,company,phone,email],k)=>({id:'demo-ag-'+(k+1),name,company,phone,email,createdAt:Date.now()}));
  for(const x of C)await put('clients',x);for(const x of R)await put('realtors',x);
  /* jobs: 12 past (mostly paid), 8 upcoming (some radon, some access not confirmed), one cancelled */
  const svc=id=>{const s=OFF.services.find(y=>y.id===id)||OFF0.services.find(y=>y.id===id);return {id:s.id,name:s.name,price:s.price}};
  const plan=[[-60,'09:00',0,0,0,['svc-home'],'paid','Check'],[-45,'13:00',1,1,1,['svc-home','svc-radon'],'paid','Card'],[-38,'09:00',2,2,0,['svc-home'],'paid','Cash'],
    [-30,'10:00',3,3,1,['svc-home','svc-sewer'],'paid','Card'],[-24,'09:00',4,0,0,['svc-pd'],'paid','Check'],[-19,'14:00',5,4,1,['svc-home','svc-radon'],'paid','Card'],
    [-14,'09:00',6,5,0,['svc-home'],'unpaid',''],[-12,'09:00',1,1,1,['svc-home'],'paid','Card',1],[-9,'13:00',7,2,0,['svc-home','svc-radon'],'partial','Check'],
    [-6,'10:00',8,3,1,['svc-home'],'paid','Card'],[-3,'09:00',9,0,0,['svc-home','svc-sewer'],'unpaid',''],[-1,'09:00',10,4,1,['svc-pd'],'paid','Card'],
    [0,'09:00',11,5,0,['svc-home','svc-radon'],'unpaid',''],[0,'14:00',0,1,1,['svc-home'],'unpaid',''],[1,'09:00',2,2,0,['svc-home','svc-radon'],'unpaid',''],
    [2,'10:00',3,3,1,['svc-home'],'unpaid',''],[3,'13:00',4,4,0,['svc-home','svc-sewer'],'unpaid',''],[5,'09:00',5,5,1,['svc-pd'],'unpaid',''],
    [7,'09:00',6,0,0,['svc-home','svc-radon'],'unpaid',''],[9,'11:00',7,1,1,['svc-home'],'unpaid',''],[4,'09:00',8,2,0,['svc-home'],'unpaid','',0,1],[6,'10:00',9,6,1,['demo-svc-septic'],'unpaid',''],[8,'09:00',10,7,0,['svc-home','demo-svc-septic'],'unpaid','']];
  const jobs=plan.map(([d,start,hi,ci,ii,sv,pay,meth,same,cx],k)=>{const h=DEMO.homes[hi],c=C[ci],r=R[(ci+k)%R.length],services=sv.map(svc),tot=services.reduce((a,x)=>a+x.price,0);
    return {id:'demo-job-'+(k+1),date:dDay(d),start,dur:sv.includes('svc-pd')?120:180,insp:DEMO.ins[ii].id,address:h[0],city:h[1],yearBuilt:h[2],sqft:h[3],
      client:{name:c.name,phone:c.phone,email:c.email},clientId:c.id,realtor:{name:r.name,company:r.company,phone:r.phone,email:r.email},realtorId:r.id,services,miles:'',travelManual:'',priceManual:'',
      pay:pay==='paid'?{status:'paid',method:meth,amount:tot,date:dDay(d),note:''}:pay==='partial'?{status:'partial',method:meth,amount:100,date:dDay(d),note:''}:{status:'unpaid',method:'',amount:'',date:'',note:''},
      access:d<=0||k%3?{how:['supra','showing','code'][k%3],note:k%3===2?'Lockbox code 4821':''}:{},notes:same?'Second inspection of this house this month (different buyer).':'',status:cx?'cancelled':'booked',createdAt:Date.now(),demo:1}});
  for(const j of jobs)await put('jobs',j);
  for(const [k,d,start,hi,ci] of [[1,0,'18:00',6,3],[2,-1,'13:00',7,4]]){const h=DEMO.homes[hi],c=C[ci];
    await put('jobs',{id:'demo-mold-'+k,date:dDay(d),start,dur:90,insp:'demo-ins-1',address:h[0],city:h[1],yearBuilt:h[2],sqft:h[3],client:{name:c.name,phone:c.phone,email:c.email},clientId:c.id,realtor:{name:'',email:'',phone:'',company:''},services:[svc('demo-svc-mold')],miles:'',travelManual:'',priceManual:'',pay:{status:'unpaid',method:'',amount:'',date:'',note:''},access:{how:'supra',note:''},notes:'',status:'booked',createdAt:Date.now(),demo:1})}
  await put('jobs',{id:'demo-hold-1',hold:true,date:dDay(10),start:'13:00',dur:180,insp:'demo-ins-1',address:'2209 Hazel Dell Pkwy',city:'Noblesville, IN 46062',client:{name:'',phone:'',email:''},realtor:{name:R[0].name,company:R[0].company,phone:R[0].phone,email:R[0].email},realtorId:R[0].id,services:[],miles:'',travelManual:'',priceManual:'',pay:{status:'unpaid',method:'',amount:'',date:'',note:''},access:{},notes:'Agent texted: hold this, details later (fake hold).',status:'booked',createdAt:Date.now(),demo:1});
  await put('jobs',{id:'demo-off-weekly',kind:'off',insp:'demo-ins-2',date:dDay(((2-new Date().getDay())+7)%7||7),endDate:'',allDay:true,start:'08:00',dur:240,note:'Kids\' soccer (fake repeating time off)',rep:'weekly',repUntil:'',status:'booked',createdAt:Date.now(),demo:1});
  {const wk=(k,d,start,dur,ins,what,place,address,rtMiles)=>put('jobs',{id:'demo-work-'+k,kind:'work',insp:ins,date:dDay(d),start,dur,what,place,address,rtMiles,rtFor:'',notes:'',status:'booked',createdAt:Date.now(),demo:1});
    await wk(1,-3,'08:00',45,'demo-ins-1','Supply store','Home Depot (fake)','200 Example Blvd, Noblesville, IN',18.4);await wk(2,-1,'16:00',60,'demo-ins-2','Vehicle service','Main St Auto (fake)','12 Main St, Lebanon, IN','');
    await wk(3,2,'14:00',60,'demo-ins-1','Meet an agent','Hoosier Realty (fake)','75 Sample Pkwy, Carmel, IN',22)}
  /* quotes: a mix of booked, waiting, follow-up due, lost and expired, so Quote tracking has something to show */
  {const H=Date.now(),D=864e5,mk=(k,ago,ci,hi,ri,sv,st,o={})=>{const h=DEMO.homes[hi],c=C[ci],r=ri<0?null:R[ri];
      return {id:'demo-q-'+k,kind:'quote',no:'Q-'+(1000+k),address:h[0],city:h[1],yearBuilt:h[2],sqft:h[3],miles:'',travelManual:'',priceManual:'',client:{name:c.name,phone:c.phone,email:c.email},clientId:c.id,
        realtor:r?{name:r.name,company:r.company,phone:r.phone,email:r.email}:{name:'',email:'',phone:'',company:''},...(r?{realtorId:r.id}:{}),services:sv.map(svc),discounts:[],note:'',validDays:30,
        status:st,follows:[],sentAt:H-ago*D,createdAt:H-ago*D-36e5,updatedAt:H-ago*D,demo:1,...o}};
    const qs=[mk(1,150,0,2,0,['svc-home'],'booked',{bookedAt:H-148*D}),mk(2,120,1,3,1,['svc-home','svc-radon'],'booked',{bookedAt:H-117*D,follows:[H-116*D]}),mk(3,110,2,5,-1,['svc-home'],'lost',{lostWhy:'Price',lostAt:H-100*D}),
      mk(4,95,3,6,2,['svc-home','svc-sewer'],'booked',{bookedAt:H-94*D}),mk(5,80,4,7,3,['svc-home'],'open',{follows:[H-77*D,H-74*D]}),mk(6,70,5,8,0,['svc-pd'],'booked',{bookedAt:H-66*D,follows:[H-67*D]}),
      mk(7,60,6,9,4,['svc-home','svc-radon'],'lost',{lostWhy:'Went with another inspector',lostAt:H-55*D}),mk(8,45,7,10,1,['svc-home'],'booked',{bookedAt:H-44*D}),mk(9,38,8,11,5,['svc-home','svc-radon'],'booked',{bookedAt:H-33*D,follows:[H-35*D]}),
      mk(10,30,9,0,2,['svc-home','demo-svc-septic'],'lost',{lostWhy:'Deal fell through',lostAt:H-25*D}),mk(11,21,0,1,3,['svc-home'],'booked',{bookedAt:H-20*D}),mk(12,12,1,2,0,['svc-home','svc-sewer'],'open',{follows:[H-8*D]}),
      mk(13,6,2,4,-1,['svc-home','svc-radon'],'open'),mk(14,4,3,5,4,['svc-home'],'open'),mk(15,1,4,6,1,['svc-home','svc-radon'],'open'),mk(16,9,5,7,2,['svc-pd'],'lost',{lostWhy:'Price',lostAt:H-2*D})];
    qs.push({...mk(17,0,6,8,5,['svc-home'],'open'),sentAt:0,createdAt:H-2*36e5,updatedAt:H-2*36e5});
    qs.forEach((q,k)=>{q.loan=['Conventional','FHA','VA','Cash','Conventional','USDA'][k%6]});
    for(const q of qs){q.total=q.services.reduce((a,x)=>a+x.price,0);if(q.status==='booked')q.bookedTotal=q.total;await put('quotes',q)}}
  /* a filled-in septic inspection, to see the septic report */
  if(force||!(await DB.get('inspections','demo-insp-septic'))){const st=await DB.get('templates','tpl-septic');if(st){const secs=st.sections.map(x=>newSection(x));
    const pick={'Type of System':[0],'House':[0],'Bedrooms':[2],'Ground Cover':[0],'Visible riser':[1],'Time Water was Ran':[0],'Septic Tank Location':[0],'Location Ran':[0],'Rain':[0],'Leach Field':[0],'Septic Alarm':[0],'Electrical':[0],'Pump':[0],'Well':[0],'Items to Note':[0,1],'System Condition':[0,1,2]};
    for(const x of secs)for(const it of x.items){const cm=(it.comments||[]).map(c=>typeof c==='string'?{t:c}:c);it.picked=(pick[it.name]||[]).filter(k=>cm[k]).map(k=>({id:uid(),text:cm[k].t,color:cm[k].color||'',hl:cm[k].hl||'',b:!!cm[k].b,sz:cm[k].sz||''}))}
    await DB.put('inspections',{id:'demo-insp-septic',dev:devId(),owner:'demo-ins-1',templateName:st.name,info:{address:'2301 Prairie View Ln',city:'Zionsville, IN 46077',client:'Aisha Grant',date:dDay(-2),time:'9:00 AM',inspector:'Alex Carter',yearBuilt:'1975',weather:'Sunny',type:'Single family'},
      library:JSON.parse(JSON.stringify(st.sections)),sections:secs,notes:'',createdAt:Date.now(),updatedAt:Date.now(),demo:1},true)}}
  /* inspections for 6 of the past jobs, filled in the way a real one would be */
  const ph=[];for(const [l,bg] of [['Roof shingles','#7a8a99'],['Gutter','#8d6e63'],['Electrical panel','#607d8b'],['Water heater','#90a4ae'],['Foundation crack','#a1887f'],['Front of house','#6d9bc3']]){
    const id='demo-ph-'+ph.length;if(force||!(await DB.get('photos',id))){const b=await demoPhoto(l,bg);if(b)await DB.put('photos',{id,blob:b,ref:false},true)}ph.push(id)}
  const tpls=await DB.all('templates'),std=tpls.find(t=>t.id==='tpl-standard')||tpls[0],pd=tpls.find(t=>t.id==='tpl-predrywall')||std;
  const pick=[0,1,2,3,4,9];let seed=7;const rnd=()=>(seed=(seed*9301+49297)%233280)/233280;
  for(const [n,jk] of pick.entries()){const j=jobs[jk],t=j.services.some(x=>x.id==='svc-pd')?pd:std,id='demo-insp-'+(n+1);if(!force&&await DB.get('inspections',id))continue;
    const sections=t.sections.map(s=>newSection(s));let pi=0;
    for(const s of sections)for(const it of s.items){const cm=(it.comments||[]).map(x=>typeof x==='string'?{t:x}:x);const v=rnd();
      if(v<.12&&cm.length){it.rating='D';it.picked=[{id:uid(),text:cm[0].t,color:'red',hl:''}];if(pi<5)it.photos=[ph[pi++]]}
      else if(v<.25&&cm.length){it.rating='M';it.picked=[{id:uid(),text:cm[Math.min(1,cm.length-1)].t,color:'',hl:''}]}
      else if(v<.9){it.rating='S';const ok=cm.find(x=>/serviceable|functional|appeared|adequate|normal/i.test(x.t));if(ok)it.picked=[{id:uid(),text:ok.t,color:'',hl:''}]}
      if((it.mats||[]).length&&v<.9)it.mat=[it.mats[0]]}
    await DB.put('inspections',{id,dev:devId(),owner:j.insp,templateName:t.name,jobId:j.id,cover:ph[5],
      info:{address:j.address,city:j.city,client:j.client.name,phone:j.client.phone,email:j.client.email,date:j.date,time:'9:00 AM',inspector:DEMO.ins.find(x=>x.id===j.insp).name,
        yearBuilt:String(j.yearBuilt),sqft:String(j.sqft),type:'Single family',occupancy:n%2?'Vacant':'Occupied',weather:['Clear','Overcast','Light rain'][n%3],temp:["40's","50's","30's"][n%3],
        foundation:DEMO.homes[[0,1,2,3,4,9][n]][4],utilities:'All on',present:'Buyer'},
      library:JSON.parse(JSON.stringify(t.sections)),sections,notes:'Fake inspection for testing.',createdAt:Date.now(),updatedAt:Date.now()-n*864e5,demo:1},true)}
}
/* forget who this device is, so the "Who uses this device?" screen shows as on a new one */
document.addEventListener('click',e=>{if(!e.target.closest('[data-demonew]'))return;e.stopPropagation();for(const k of ['myinsp','mestaff','pinwho','pinok2'])localSet(k,'');location.reload()},true);
document.addEventListener('click',async e=>{const b=e.target.closest('[data-demoreset]');if(!b)return;e.stopPropagation();
  if(!(await askReset('Fake inspections, clients, agents and jobs you changed go back to how they started.','Anything you made yourself is left alone.')))return;
  localSet('freshdone','');localSet('freshdonec','');await betaSeed(true);toast('Test data reset');S.view='home';S.stack=[];render()},true);

/* ---------- TEST VERSION ONLY: copy templates from the live app ----------
   The live app and the test version share one web address (github.io), so the test version can READ the live app's database
   ("field-inspector") on the same device and browser. It only ever opens it read-only and never creates, changes or deletes
   anything there. Copied: templates, the pictures they use (section photos, reference photos), and optionally the shared comment library.
   A test template with the same id or name is replaced; other test templates are kept. Inspections, jobs and clients are never copied. */
function liveDBOpen(){return new Promise(res=>{let r;try{r=indexedDB.open('field-inspector')}catch(e){return res(null)}
  /* No live database on this device: cancel, so nothing is created */
  r.onupgradeneeded=()=>{try{r.transaction.abort()}catch(e){}};
  r.onsuccess=()=>res(r.result);r.onerror=()=>res(null);r.onblocked=()=>res(null)})}
function liveRead(db,store,fn){return new Promise((res,rej)=>{if(!db.objectStoreNames.contains(store))return res(undefined);
  const t=db.transaction(store,'readonly'),q=fn(t.objectStore(store));t.oncomplete=()=>res(q.result);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})}
/* Every photo id a template points to (any string in it that is a key in the live photos store) */
function tplPids(o,keys,out=new Set()){if(typeof o==='string'){if(keys.has(o))out.add(o)}else if(o&&typeof o==='object')for(const v of Object.values(o))tplPids(v,keys,out);return out}
/* Compare a live template with the test copy (same id, else same name), ignoring save stamps */
const lcBody=t=>{const x={...t};for(const k of ['id','_u','_base','updatedAt'])delete x[k];return JSON.stringify(x)};
async function liveTplState(tpls){const mine=(await DB.all('templates')).filter(t=>!String(t.id).startsWith('_'));const st={};
  for(const t of tpls){const m=mine.find(x=>x.id===t.id)||mine.find(x=>x.name===t.name);st[t.id]=!m?'new':lcBody(m)===lcBody(t)?'same':'diff'}return st}
const LC_SUB={new:'not in the test version yet',same:'already the same in the test version',diff:'<b>different from the live app</b> (labels, comments or layout changed)'};
function liveCopyAsk(tpls,lib,st={},extra=null){return new Promise(res=>{const o=document.createElement('div');o.className='overlay';
  const libN=lib&&Array.isArray(lib.groups)?lib.groups.length:0;
  o.innerHTML=`<div class="dialog" role="dialog" aria-modal="true" style="max-height:85vh;overflow:auto"><b>Copy templates from the live app</b>
   <div class="muted">Pick what to copy into the test version. The live app is only read, never changed. A test template with the same name is replaced by the live copy.</div>
   ${tpls.map(t=>`<label class="row" style="gap:10px;align-items:center;min-height:44px"><input type="checkbox" data-lc="${esc(t.id)}" ${st[t.id]==='same'?'':'checked'} style="width:22px;height:22px"><span class="grow">${esc(t.name||'(no name)')}<br><span class="muted">${(t.sections||[]).length} sections${st[t.id]?' · '+LC_SUB[st[t.id]]:''}</span></span></label>`).join('')}
   ${libN?`<label class="row" style="gap:10px;align-items:center;min-height:44px"><input type="checkbox" data-lclib checked style="width:22px;height:22px"><span class="grow">Shared comment library<br><span class="muted">${libN} groups</span></span></label>`:''}
   ${extra?`<label class="row" style="gap:10px;align-items:center;min-height:44px"><input type="checkbox" data-lcrep checked style="width:22px;height:22px"><span class="grow">Label summary choices and color swatches<br><span class="muted">Report settings: which labels start checked in the Summary. Plus your saved colors.</span></span></label>`:''}
   <div class="row"><button class="btn grow" data-x="0">Cancel</button><button class="btn grow primary" data-x="1">Copy</button></div></div>`;
  o.addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(!b&&e.target!==o)return;
    const pick=b&&b.dataset.x==='1'?{ids:[...o.querySelectorAll('[data-lc]:checked')].map(x=>x.dataset.lc),lib:!!o.querySelector('[data-lclib]:checked'),rep:!!o.querySelector('[data-lcrep]:checked')}:null;o.remove();res(pick)});
  document.body.appendChild(o)})}
async function liveCopyTemplates(){
  const db=await liveDBOpen();
  if(!db){toast('No live app data found in this browser');await ask('The live app has no data in this browser on this device.\n\nOpen the test version in the same browser where you use the live app (on your phone, the same Chrome; on the PC, the same Chrome or Edge), then tap this button again.','OK',false);return}
  try{
    const tpls=((await liveRead(db,'templates',s=>s.getAll()))||[]).filter(t=>t&&t.id&&!String(t.id).startsWith('_')&&!t.deleted).sort((a,b)=>String(a.name).localeCompare(String(b.name)));
    const lib=await liveRead(db,'settings',s=>s.get('cmtlib'));
    if(!tpls.length){await ask('The live app in this browser has no templates to copy.','OK',false);return}
    const lrep=await liveRead(db,'settings',s=>s.get('report')),lpal=await liveRead(db,'settings',s=>s.get('palette'));
    const pick=await liveCopyAsk(tpls,lib,await liveTplState(tpls),lrep||lpal?1:null);if(!pick||(!pick.ids.length&&!pick.lib&&!pick.rep))return;
    const chosen=tpls.filter(t=>pick.ids.includes(t.id));
    const keys=new Set(((await liveRead(db,'photos',s=>s.getAllKeys()))||[]).map(String));
    const pids=new Set();for(const t of chosen)tplPids(t,keys,pids);
    const mine=await DB.all('templates');let n=0,ph=0;
    for(const t of chosen){for(const x of mine)if(x.id!==t.id&&x.name===t.name)await DB.del('templates',x.id,true);
      await DB.put('templates',JSON.parse(JSON.stringify(t)),true);n++}
    for(const id of pids){const p=await liveRead(db,'photos',s=>s.get(id));if(p){await DB.put('photos',p,true);ph++}}
    if(pick.lib&&lib)await DB.put('settings',JSON.parse(JSON.stringify(lib)),true);
    /* Label summary choices (Report settings) and the saved color swatches; the rest of the test version's report settings stay as they are */
    if(pick.rep){if(lrep){if(lrep.sumLbl)REP.sumLbl=JSON.parse(JSON.stringify(lrep.sumLbl));else delete REP.sumLbl;await DB.put('settings',{...REP,id:'report'},true)}
      if(lpal){await DB.put('settings',JSON.parse(JSON.stringify(lpal)),true);for(const k of ['text','hl','bg'])if(Array.isArray(lpal[k]))PAL[k]=lpal[k]}}
    toast(`Copied ${n} template${n===1?'':'s'}${ph?` and ${ph} picture${ph===1?'':'s'}`:''}${pick.lib&&lib?' and the comment library':''}${pick.rep?' and label settings':''}`);
  }catch(e){console.warn('copy from live',e);await ask('The copy did not finish: '+(e&&e.message||e)+'\n\nNothing in the live app was changed.','OK',false)}
  finally{try{db.close()}catch(e){}}
  go('templates')}
document.addEventListener('click',e=>{const b=e.target.closest('[data-livecopy]');if(!b)return;e.stopPropagation();liveCopyTemplates()},true);

/* Templates screen (test version only): says whether the test templates still match the live app on this device */
async function liveDiffCard(){let db;try{db=await liveDBOpen();if(!db)return '';
  const tpls=((await liveRead(db,'templates',s=>s.getAll()))||[]).filter(t=>t&&t.id&&!String(t.id).startsWith('_')&&!t.deleted);if(!tpls.length)return '';
  const st=await liveTplState(tpls),d=tpls.filter(t=>st[t.id]!=='same');
  return d.length?`<div class="card" style="border-color:#b3261e"><b>${d.length} template${d.length===1?' is':'s are'} different from the live app</b><div class="muted">${d.map(t=>esc(t.name)).join(', ')}. Usually because labels, comments or layout were changed in the live app after you copied. Tap to bring the live versions in (the live app is only read).</div><button class="btn primary" data-livecopy>Update from live app</button></div>`
   :`<div class="muted">&#10003; Your templates match the live app on this device.</div>`}catch(e){return ''}finally{try{db&&db.close()}catch(e){}}}


/* ---------- TEST VERSION ONLY: big fake data (the stress test's data) ----------
   More > "Load big fake data" makes the same data the stress test uses: 2 years at about 100 inspections a month for two inspectors,
   with jobs, clients, agents, quotes and expenses. Dates are counted back from today, so it always looks current. Every record's id
   starts with "sim-"; "Remove big fake data" takes all of them out again. tests/stress.mjs calls simGen() too, so both stay the same.
   o: months, perMonth, photos (per inspection), days (only inspections this recent kept on the device; the rest listed as in Google Drive),
      only (inspector id whose inspections stay on the device), fullDays (photos this recent are full size), synced (mark as already synced) */
async function simGen(o){const t0=performance.now(),D=864e5,NOW=Date.now();let seed=11;const rnd=()=>(seed=(seed*9301+49297)%233280)/233280,pk=a=>a[Math.floor(rnd()*a.length)];
  const tpls=await DB.all('templates'),std=tpls.find(t=>t.id==='tpl-standard')||tpls[0],pd=tpls.find(t=>t.id==='tpl-predrywall')||std;
  const INS=[['demo-ins-1','Alex Carter'],['demo-ins-2','Sam Rivera']];
  const FIRST=['Dana','Marcus','Priya','Tom','Kevin','Rosa','Jordan','Linda','Chris','Aisha','Ben','Carla','Derek','Emma','Frank','Grace','Hank','Iris','Jake','Kara','Luis','Mona','Nate','Olga','Pete','Quinn','Rita','Seth','Tina','Victor'];
  const LAST=['Whitfield','Lee','Shah','Brooks','ONeil','Martinez','Hayes','Park','Novak','Grant','Adams','Baker','Clark','Davis','Evans','Fox','Gray','Hill','Irwin','Jones','King','Lopez','Moore','Nash','Owens','Price','Reed','Scott','Turner','Young'];
  const STREETS=['Maple Ave','Oak St','Elm Ct','Prairie View Ln','Willow Bend','Main St','Sycamore Ct','Lakeview Dr','Union St','County Road 300 N','Hazel Dell Pkwy','Cherry Tree Rd','Pine Hill Dr','River Rd','Meadow Ln'];
  const CITIES=['Carmel, IN 46032','Fishers, IN 46037','Noblesville, IN 46060','Sheridan, IN 46069','Westfield, IN 46074','Zionsville, IN 46077','Lebanon, IN 46052','Cicero, IN 46034','Arcadia, IN 46030'];
  const SV=id=>{const s=OFF.services.find(y=>y.id===id)||OFF0.services.find(y=>y.id===id);return s?{id:s.id,name:s.name,price:s.price}:{id,name:id,price:100}};
  const stamp=t=>o.synced?{_u:t,_base:t}:{_u:t};
  /* photo blobs: full-size (1280x960, noisy like a real photo) for recent inspections, small placeholders for the archive */
  const mkBlob=async(w,h,i,q)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle=`hsl(${i*47%360},30%,50%)`;x.fillRect(0,0,w,h);
    if(w>400){const id=x.getImageData(0,0,w,h),d=id.data;for(let k=0;k<d.length;k+=4){const n=(Math.random()*90)|0;d[k]+=n;d[k+1]+=n;d[k+2]+=n}x.putImageData(id,0,0)}
    x.fillStyle='#fff';x.font=`bold ${w/16}px sans-serif`;x.fillText('Fake photo '+i,w/10,h/2);return new Promise(r=>c.toBlob(r,'image/jpeg',q))};
  const FULL=[],SMALL=[];for(let i=0;i<6;i++)FULL.push(await mkBlob(1280,960,i,.75));for(let i=0;i<6;i++)SMALL.push(await mkBlob(160,120,i,.6));
  /* batched writes straight to IndexedDB (photo stamps written with the photo, like the app does) */
  let buf={},cnt=0;const C={};
  const add=(s,r)=>{(buf[s]=buf[s]||[]).push(r);if(s==='photos')(buf.settings=buf.settings||[]).push(PHM.rec(r));if(s==='inspections')(buf.settings=buf.settings||[]).push(IH.rec(r));C[s]=(C[s]||0)+1;if(++cnt>=(s==='photos'?200:400))return flush()};
  const flush=()=>{const st=Object.keys(buf);if(!st.length)return;const b=buf;buf={};cnt=0;return new Promise((res,rej)=>{const t=DB.db.transaction(st,'readwrite');for(const s of st)for(const r of b[s])t.objectStore(s).put(r);t.oncomplete=res;t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})};
  /* people */
  const agents=[];for(let k=0;k<120;k++){const n=pk(FIRST)+' '+pk(LAST);agents.push({id:'sim-ag-'+k,name:n,company:pk(['Hoosier','Carmel','Prairie','Northside','Heartland','County Line'])+' Realty',phone:'317-555-'+String(2000+k),email:`agent${k}@example.com`,createdAt:NOW-800*D,...stamp(NOW-800*D)});await add('realtors',agents[k])}
  const clients=[];const newClient=t=>{const k=clients.length,n=pk(FIRST)+' '+pk(LAST),c={id:'sim-cl-'+k,name:n,phone:'317-555-'+String(3000+k%7000).padStart(4,'0'),email:`client${k}@example.com`,createdAt:t,...stamp(t)};clients.push(c);return c};
  /* jobs + inspections: PER_MONTH per month for MONTHS, weekdays, split between the two inspectors; plus 2 months booked ahead */
  const total=o.months*o.perMonth,span=o.months*30.4*D,ahead=Math.round(o.perMonth*1.5),arch={};let nIns=0,nPh=0,inspBytes=0,maxIns=0,biggest='',recent='';
  for(let k=0;k<total+ahead;k++){const past=k<total,t=past?NOW-span+(k+.5)*span/total:NOW+(k-total+1)*60*D/ahead,dt=new Date(t);if(dt.getDay()===0)dt.setDate(dt.getDate()+1);if(dt.getDay()===6)dt.setDate(dt.getDate()+2);
    const date=ymd(dt),ii=k%2,cl=rnd()<.3&&clients.length?pk(clients):newClient(t-5*D);if(cl.id==='sim-cl-'+(clients.length-1))await add('clients',cl);
    const ag=pk(agents),svIds=rnd()<.08?['svc-pd']:['svc-home',...(rnd()<.4?['svc-radon']:[]),...(rnd()<.15?['svc-sewer']:[])],services=svIds.map(SV),tot=services.reduce((a,x)=>a+x.price,0);
    const pay=!past?{status:'unpaid',method:'',amount:'',date:'',note:''}:rnd()<.93?{status:'paid',method:pk(['Card','Check','Cash']),amount:tot,date,note:''}:{status:'unpaid',method:'',amount:'',date:'',note:''};
    const job={id:'sim-job-'+k,date,start:pk(['09:00','10:00','13:00','14:00']),dur:svIds.includes('svc-pd')?120:180,insp:INS[ii][0],address:(100+k*7%9000)+' '+pk(STREETS),city:pk(CITIES),yearBuilt:1900+Math.floor(rnd()*124),sqft:1000+Math.floor(rnd()*3000),
      client:{name:cl.name,phone:cl.phone,email:cl.email},clientId:cl.id,realtor:{name:ag.name,company:ag.company,phone:ag.phone,email:ag.email},realtorId:ag.id,services,miles:String(5+Math.floor(rnd()*40)),travelManual:'',priceManual:'',pay,
      access:{how:pk(['supra','showing','code']),note:''},notes:rnd()<.2?'Buyer will attend. Gate code at the side door.':'',status:rnd()<.03?'cancelled':'booked',createdAt:t-7*D,...stamp(t-6*D)};
    await add('jobs',job);if(!past||job.status==='cancelled')continue;
    const age=(NOW-t)/D,mine=o.only?INS[ii][0]===o.only:true,onDev=mine&&(!o.days||age<=o.days);
    const id='sim-insp-'+k,info={address:job.address,city:job.city,client:cl.name,phone:cl.phone,email:cl.email,date,time:'9:00 AM',inspector:INS[ii][1],yearBuilt:String(job.yearBuilt),sqft:String(job.sqft),type:'Single family',occupancy:pk(['Vacant','Occupied']),weather:pk(['Clear','Overcast','Light rain']),temp:"50's",foundation:pk(['Basement','Crawlspace','Slab']),utilities:'All on',present:'Buyer'};
    if(!onDev){if(o.only)arch[id]={address:info.address,city:info.city,client:info.client,date,who:info.inspector,n:o.photos,...(mine?{}:{o:1})};continue}
    const t2=svIds.includes('svc-pd')?pd:std,sections=t2.sections.map(s=>newSection(s)),items=[];
    for(const s of sections)for(const it of s.items){items.push(it);const cm=(it.comments||[]).map(x=>typeof x==='string'?{t:x}:x),v=rnd();
      if(v<.12&&cm.length){it.rating='D';it.picked=[{id:uid(),text:cm[0].t,color:'red',hl:''}]}else if(v<.25&&cm.length){it.rating='M';it.picked=[{id:uid(),text:cm[Math.min(1,cm.length-1)].t,color:'',hl:''}]}
      else if(v<.9){it.rating='S';const ok=cm.find(x=>/serviceable|functional|appeared|adequate|normal/i.test(x.t));if(ok)it.picked=[{id:uid(),text:ok.t,color:'',hl:''}]}
      if((it.mats||[]).length&&v<.9)it.mat=[it.mats[0]]}
    const full=age<=o.fullDays,pids=[];
    for(let q=0;q<o.photos;q++){const pid='sim-ph-'+k+'-'+q,blob=full?FULL[q%6]:SMALL[q%6];pids.push(pid);await add('photos',{id:pid,blob,inspectionId:id,...stamp(t+q)});nPh++;
      const bad=items.filter(x=>x.rating==='D'||x.rating==='M'),it=bad.length&&q<bad.length*2?bad[q%bad.length]:items[Math.floor(rnd()*items.length)];(it.photos=it.photos||[]).push(pid)}
    const insp={id,dev:devId(),owner:INS[ii][0],templateName:t2.name,jobId:job.id,cover:pids[0],info,library:JSON.parse(JSON.stringify(t2.sections)),sections,notes:'Fake inspection for the stress test.',createdAt:t,updatedAt:t+3600e3,...stamp(t+3600e3)};
    const sz=JSON.stringify(insp).length;inspBytes+=sz;if(sz>maxIns){maxIns=sz;biggest=id}if(full||(!recent&&age<60))recent=id;nIns++;await add('inspections',await LIB.strip(insp))}
  /* quotes (about 60% of the month's volume, half booked), expenses (25 a month) */
  for(let k=0;k<Math.round(total*.6);k++){const t=NOW-span+k*span/(total*.6),cl=pk(clients),ag=pk(agents),services=[SV('svc-home'),...(rnd()<.4?[SV('svc-radon')]:[])],st=rnd()<.5?'booked':rnd()<.6?'lost':'open';
    await add('quotes',{id:'sim-q-'+k,kind:'quote',no:'Q-'+(5000+k),address:(200+k)+' '+pk(STREETS),city:pk(CITIES),yearBuilt:1980,sqft:2000,miles:'',travelManual:'',priceManual:'',client:{name:cl.name,phone:cl.phone,email:cl.email},clientId:cl.id,
      realtor:{name:ag.name,company:ag.company,phone:ag.phone,email:ag.email},realtorId:ag.id,services,discounts:[],note:'',validDays:30,status:st,follows:[],sentAt:t,createdAt:t-36e5,updatedAt:t,total:services.reduce((a,x)=>a+x.price,0),
      ...(st==='booked'?{bookedAt:t+D,bookedTotal:services.reduce((a,x)=>a+x.price,0)}:st==='lost'?{lostWhy:pk(['Price','Went with another inspector','Deal fell through']),lostAt:t+3*D}:{}),loan:pk(['Conventional','FHA','VA','Cash']),...stamp(t)})}
  for(let k=0;k<o.months*25;k++){const t=NOW-span+k*span/(o.months*25),cat=pk(['supplies','fees','adv','office','car','util','equip','meals']);
    await add('expenses',{id:'sim-exp-'+k,date:ymd(new Date(t)),cat,amt:Math.round(rnd()*30000)/100,note:'Fake expense',insp:pk(INS)[0],createdAt:t,...stamp(t)})}
  await flush();if(o.only)await ARCH.save(arch);
  return {seconds:Math.round((performance.now()-t0)/1000),counts:C,inspectionsOnDevice:nIns,photosOnDevice:nPh,archivedListed:Object.keys(arch).length,avgInspectionKB:nIns?Math.round(inspBytes/nIns/1024):0,maxInspectionKB:Math.round(maxIns/1024),biggest,recent,clients:clients.length}}
/* ---------- TEST VERSION ONLY: weird fake data (Jacob 2026-12-24) ----------
   Records a busy office really could end up with, chosen to trip the app: names with quotes, code and emoji, very long words, empty fields,
   deleted people, leap day and clock-change days, overpaid, $0 and huge jobs, 24 visits on one day. Used by tests/chaos/ and loaded together with the big fake data. */
const WEIRD={
  names:[`O'Brien "Bud" <b>Smith</b>`,'José Ñuñez-Østergård','👨‍👩‍👧 The Whitfield Family 🏠','Wolfeschlegelsteinhausenbergerdorff','محمد علي','Smith & Sons, LLC; DROP TABLE jobs','   ','Null','{client} {address} [a|b]','A'],
  addrs:[`12 "Quoted" O'Neil Ln <script>window.__xss=1<\/script><img src=x onerror="window.__xss=1">`,'1','Unit #4/5\\B, 100% Main St?x=1&y=2','Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch Rd '.repeat(3),'','123 Émile Zola Blvd ½','LOT 7 (NO ADDRESS YET)']};
async function simWeird(){const T=Date.now(),W=WEIRD,put=(s,r)=>DB.put(s,r,true);let n=0;const pay0={status:'unpaid',method:'',amount:'',date:'',note:''},H={id:'svc-home',name:'Home inspection',price:400};
  for(const [k,x] of W.names.entries()){await put('clients',{id:'sim-weird-cl-'+k,name:x,phone:['','(317) 555-0199 ext. 12','+1.317.555.0100','call wife'][k%4],email:['','not an email','UPPER@EXAMPLE.COM','christopher.montgomery-fitzgerald@countylinerealty.example.com'][k%4],createdAt:T});
    await put('realtors',{id:'sim-weird-ag-'+k,name:x,company:W.names[(k+3)%W.names.length],phone:'',email:'',createdAt:T});n+=2}
  const y=new Date().getFullYear(),leap=y+(4-y%4)%4,days=[dDay(0),dDay(1),leap+'-02-29',(y+1)+'-03-14',(y+1)+'-11-07',y+'-12-31',(y+1)+'-01-01','1999-12-31','2099-06-15'];
  const J=(id,o)=>put('jobs',{id:'sim-weird-'+id,date:dDay(0),start:'09:00',dur:180,insp:'demo-ins-1',address:'1 Weird St',city:'',client:{name:'Weird Client',phone:'',email:''},realtor:{name:'',company:'',phone:'',email:''},services:[H],miles:'',travelManual:'',priceManual:'',pay:{...pay0},notes:'',status:'booked',createdAt:T,...o});
  for(const [k,a] of W.addrs.entries())await J('addr-'+k,{address:a,date:dDay(k%4),client:{name:W.names[k],phone:'',email:''},clientId:'sim-weird-cl-'+k,notes:W.names.join('\n')});
  for(const [k,d] of days.entries())await J('day-'+k,{date:d,start:['00:00','23:45','02:30','12:00'][k%4],dur:[180,60,720,15][k%4],address:(10+k)+' Odd Day Rd'});
  for(let k=0;k<24;k++)await J('busy-'+k,{date:dDay(10),start:pad2(k)+':00',dur:600,address:k+' Same Day Ct',insp:k%2?'demo-ins-1':'demo-ins-2',insps:k%5?undefined:['demo-ins-1','demo-ins-2']});
  const odd={zero:{services:[]},free:{services:[{...H,price:0}]},huge:{services:[{...H,price:98765432.1}]},cents:{services:[{...H,price:0.1},{id:'x',name:'Extra',price:0.2}],pay:{...pay0,status:'paid',method:'Cash',amount:0.3,date:dDay(0)}},
    overpaid:{pay:{...pay0,status:'paid',method:'Check',amount:900,date:dDay(-2)}},textprice:{priceManual:'four hundred',miles:'about 12',sqft:'2,400',yearBuilt:'c. 1890'},future:{yearBuilt:'2199',sqft:'-5',miles:'-10'},
    gone:{insp:'deleted-inspector',clientId:'deleted-client',realtorId:'deleted-agent',services:[{id:'svc-deleted',name:'Old service',price:75}]},nobody:{insp:''},bare:{client:undefined,realtor:undefined,services:undefined,pay:undefined,address:undefined,city:undefined},
    manyppl:{clients2:W.names.map(name=>({name,phone:'',email:''})),realtors2:W.names.map(name=>({name,company:name,phone:'',email:''}))},longnote:{notes:'word '.repeat(4000)}};
  for(const [k,o] of Object.entries(odd))await J(k,{date:dDay(2),address:'2 '+k+' St',...o});
  await J('off',{kind:'off',date:dDay(3),endDate:dDay(1),allDay:true,note:W.names[0]});await J('offlong',{kind:'off',date:dDay(-400),endDate:dDay(400),allDay:true,note:'',insp:'demo-staff-1'});
  await J('monthly31',{kind:'off',date:y+'-01-31',rep:'monthly',allDay:true,insp:'demo-ins-2',note:'31st'});await J('work',{kind:'work',what:W.names[0],place:W.names[3],rtMiles:'-4',date:dDay(1)});await J('pick',{kind:'pickup',parentId:'deleted-job',date:dDay(1),dur:30});
  for(const [k,o] of [{total:0,services:[]},{validDays:0},{sentAt:0,status:'open'},{services:[{...H,price:'abc'}],discounts:[{id:'d',kind:'pct',value:250,on:'job'}]}].entries())
    await put('quotes',{id:'sim-weird-q-'+k,kind:'quote',no:'',address:W.addrs[k],city:'',yearBuilt:'',sqft:'',miles:'',travelManual:'',priceManual:'',client:{name:W.names[k],phone:'',email:''},realtor:{name:'',company:'',phone:'',email:''},services:[H],discounts:[],note:W.names[0],validDays:30,status:'open',follows:[],sentAt:T-40*864e5,createdAt:T,updatedAt:T,total:400,...o});
  for(const [k,o] of [{amt:-50},{amt:'12.345'},{amt:1e7,cat:'deleted-category'},{amt:'',date:''},{amt:5,note:W.names[0],insp:'deleted-inspector'}].entries())await put('expenses',{id:'sim-weird-exp-'+k,date:dDay(-k),cat:'supplies',amt:10,note:'',insp:'demo-ins-1',createdAt:T,...o});
  /* inspections: blank, photos that are gone, odd names in every field, no owner */
  const std=(await DB.all('templates')).find(t=>t.id==='tpl-standard'),mk=async(id,o,f)=>{const i={id:'sim-weird-insp-'+id,dev:devId(),owner:localGet('myinsp')||'demo-ins-1',templateName:std.name,info:{address:'3 '+id+' Way',date:dDay(0)},library:JSON.parse(JSON.stringify(std.sections)),sections:std.sections.map(s=>newSection(s)),notes:'',createdAt:T,updatedAt:T,...o};if(f)f(i);await put('inspections',i);n++};
  await mk('blank',{info:{}});await mk('nosections',{sections:[],library:[]});await mk('lostphotos',{cover:'gone-1'},i=>{for(const s of i.sections.slice(0,4))for(const it of s.items.slice(0,2))it.photos=['gone-2','gone-3']});
  await mk('names',{info:{address:W.addrs[0],city:W.addrs[3],client:W.names[0],date:dDay(0),inspector:W.names[2],yearBuilt:'c. 1890',sqft:'lots'}},i=>{for(const [k,it] of i.sections[0].items.entries()){it.notes=W.names[k%W.names.length];it.picked=[{id:uid(),text:W.names.join(' '),color:'red',hl:''}]}});
  await mk('oldjob',{jobId:'deleted-job',templateName:'A template that was deleted',owner:'deleted-inspector'});
  await mk('rooms',{},i=>{const b=std.sections.find(s=>/bath/i.test(s.name))||std.sections[0];for(let k=2;k<42;k++)i.sections.push(newSection(b,b.name+' '+k))});
  return n}
async function simClear(){const R=IDBKeyRange.bound('sim-','sim-\uffff');let n=0;
  for(const s of ['inspections','photos','jobs','clients','realtors','quotes','expenses','receipts']){n+=await DB.run(s,'readonly',o=>o.count(R));await DB.run(s,'readwrite',o=>o.delete(R))}
  for(const p of ['_ih-sim-','_pm-sim-','_ib-sim-'])await DB.run('settings','readwrite',o=>o.delete(IDBKeyRange.bound(p,p+'\uffff')));
  const m=await ARCH.map();for(const k of Object.keys(m))if(k.startsWith('sim-'))delete m[k];await ARCH.save(m);IH.mem=null;return n}
const SIM_SIZES=[['phone','Like a phone: 2 years of office data, my own inspections of the last 30 days (about 50, 60 photos each)','primary'],
  ['small','Small: 1 month of everything (about 100 inspections, 60 photos each)',''],
  ['pc','Like the office PC: 2 years of everything (about 2,400 inspections, 140,000 small photos, close to 1 GB). PC only.',''],['','Cancel','']];
document.addEventListener('click',async e=>{const b=e.target.closest('[data-simload],[data-simclear]');if(!b)return;e.stopPropagation();
  if(b.dataset.simclear!==undefined){if(!(await ask('Remove all the big fake data (every record whose id starts with sim-)? The small test data and anything you made stay.','Remove',false)))return;
    const n=await BUSY.wrap('Removing big fake data…',()=>simClear());toast(`Removed ${n} fake records`);render();return}
  const c=await pick('Load big fake data','Makes a large amount of fake data for testing, plus about 80 deliberately weird records (odd names, empty bookings, 24 visits in one day). The same data the stress test and bug check use. Loading again first removes the old big fake data.',SIM_SIZES);if(!c)return;
  const me=localGet('myinsp')||'demo-ins-1',o=c==='phone'?{months:24,perMonth:100,photos:60,days:30,fullDays:7,only:me}:c==='small'?{months:1,perMonth:100,photos:60,fullDays:7}:{months:24,perMonth:100,photos:60,fullDays:7};
  try{const r=await BUSY.wrap('Making big fake data… (up to a few minutes)',async()=>{await simClear();const r=await simGen(o);await simWeird();return r});
    toast(`Made ${r.inspectionsOnDevice} inspections, ${r.photosOnDevice} photos, ${r.counts.jobs} jobs, ${r.clients} clients in ${r.seconds} s`)}
  catch(err){await ask('The fake data did not finish: '+(isFull(err)?'this device ran out of storage space.':(err&&err.message||err)),'OK',false)}
  S.view='home';S.stack=[];render()},true);

/* ---------- TEST VERSION ONLY: Google for templates only (Jacob 2026-12-21) ----------
   "I want the test version connected to Google only so it can merge templates. No client info on the live version."
   - The test version's full Google sync (office sync, inspections, calendar, Drive backups and report PDFs) is switched off:
     its Connect buttons explain why, and a connection made before this change is ended on start.
   - TS signs in to the company Google account with drive.appdata only and touches just two kinds of file in the app folder the
     live app uses: templates/<id> and the photos/<id> those templates show (header and reference pictures).
     It never reads or writes clients, jobs, inspections, settings, deleted.json (so deletes and Start fresh never reach live).
   - Both ways, automatic (Jacob chose this): see TS.sync for the rules. The live app picks up sent templates on its next sync.
   Sync bases (stamp last got or sent, per template id) are kept in settings/_tsb on this device. */
const BETA_GMSG='The test version connects to Google only to share templates with the live app. Use "Live templates (Google)" in More, Google and automations.';
try{OG.connect=async()=>{throw new Error(BETA_GMSG)};Sync.connect=async()=>{throw new Error(BETA_GMSG)};DBK.connect=async()=>{throw new Error(BETA_GMSG)}}catch(e){console.warn('test google lock',e)}
function betaGoogleLock(){let n=0;try{if(localGet('ogon')==='1'){OG.off();n++}if(localGet('gsync')==='1'||localGet('isync')){Sync.off();localSet('isync','');n++}if(localGet('gbk')==='1'){DBK.off();n++}}catch(e){console.warn('test google lock',e)}return n}
/* Forgot PIN? on the test version: nothing goes to Google, a box asks which account you would have picked. PRST.real is the live code (used by tests/forgot-pin.mjs). */
PRST.real=PRST.check;PRST.realPrep=PRST.prep;PRST.pretend=true;PRST.prep=async()=>{};
PRST.check=()=>new Promise((res,rej)=>{const o=document.createElement('div');o.className='overlay pinreset pinscr';o.dataset.lock='1';
  o.innerHTML=`<div class="dialog" role="dialog" aria-modal="true" style="border:3px solid #b3261e"><h2>Test version: pretend Google</h2><div>The live app opens Google's own sign-in here. The test version is not connected to it, so pick what you want to try.</div><button type="button" class="btn primary block" data-g="1">Company account</button><button type="button" class="btn block" data-g="">Some other Google account</button></div>`;
  o.onclick=e=>{const b=e.target.closest('[data-g]');if(!b)return;o.remove();b.dataset.g?res():rej(new Error(PRST.not('someone.else@gmail.com')))};document.body.appendChild(o)});
const TS_AT=['templates','sync','mgrp','menu'];/* screens that show the card */
const TS={err:'',busy:null,last:0,lastRes:null,live:0,
  SCOPE:'https://www.googleapis.com/auth/drive.appdata',
  on:()=>localGet('tson')==='1',
  acct:()=>localGet('tsacct')||'',
  token(){try{const t=JSON.parse(localGet('tstok')||'null');return t&&t.exp>Date.now()+60000?t.t:null}catch(e){return null}},
  /* From a tap: Google's window. quiet=true renews without the account chooser (still needs a tap) */
  async signIn(quiet,loud){if(!Sync.cid())throw new Error('No Google Client ID in this app.');const t0=Date.now();await Sync.loadGIS();const want=this.acct();
    /* Weak signal: Google's script took so long that the phone would now block its window. Ask for a fresh tap. */
    if(Date.now()-t0>3500){if(quiet&&!loud)return null;if(!(await ask('Google is ready now.','Open Google sign-in',false)))throw new Error('Not signed in to Google.')}
    const r=await new Promise((res,rej)=>{const tc=google.accounts.oauth2.initTokenClient({client_id:Sync.cid(),scope:this.SCOPE,...(want?{login_hint:want}:{}),
      callback:x=>x&&x.access_token?res(x):rej(new Error((x&&(x.error_description||x.error))||'Google sign-in failed')),
      error_callback:e=>rej(new Error(e&&e.type==='popup_closed'?'The Google window was closed before finishing.':'Google sign-in did not open. Allow pop-ups for this site and try again.'))});
      tc.requestAccessToken({prompt:quiet&&want?'':want?'select_account':'select_account consent'})});
    localSet('tstok',JSON.stringify({t:r.access_token,exp:Date.now()+(+r.expires_in||3600)*1000}));return r.access_token},
  async connect(){const t=await this.signIn(false);let em='';
    try{em=String(((await (await this.api('drive/v3/about?fields=user(emailAddress)')).json()).user||{}).emailAddress||'').toLowerCase()}catch(e){}
    if(this.acct()&&em&&em!==this.acct()){localSet('tstok','');throw new Error(`That was ${em}. The test version uses ${this.acct()}. Tap again and pick that one.`)}
    if(!this.acct()){if(!(await ask(`You signed in as ${em||'this Google account'}. Is this the company account the live app uses?\n\nOnly templates and their pictures are shared. Clients, jobs and inspections in the test version stay here.`,'Yes, connect',false))){this.off();return false}
      localSet('tsacct',em)}
    localSet('tson','1');this.err='';this.qf=0;return true},
  /* From a tap: a pass that works. Google's account chooser only when the quiet renewal has just failed. */
  async ready(){if(this.token())return true;if(this.qf)return this.connect();
    try{await this.signIn(true,true);this.err='';return true}catch(e){this.qf=1;this.err='Google sign-in needed. Tap Sync now.';throw e}},
  /* Sync light on the test version: templates only */
  light(){if(!this.on())return '';if(this.busy)return 'busy';if(!navigator.onLine||this.err)return 'bad';return this.token()?(this.last?'ok':'busy'):'warn'},
  tip(){const st=this.light();return !st?'Test version: Google is off on this device':st==='busy'?'Checking templates now':st==='ok'?'Templates in step with the live app':st==='warn'?(EDIT_VIEWS.includes(S.view)?'Google sign-in renews when you leave this screen · tap the light to do it now':'Google sign-in renews on your next tap'):!navigator.onLine?'Offline · templates sync when signal returns':this.err},
  off(){try{const t=this.token();if(t&&window.google&&google.accounts)google.accounts.oauth2.revoke(t,()=>{})}catch(e){}localSet('tstok','');localSet('tson','');localSet('tsacct','');this.last=0;this.lastRes=null},
  async api(path,o={}){const t=this.token();if(!t)throw Object.assign(new Error('Google sign-in needed. Tap Check now.'),{auth:1});
    const r=await gFetch('https://www.googleapis.com/'+path,{...o,headers:{Authorization:'Bearer '+t,...(o.headers||{})}});
    if(r.status===401){localSet('tstok','');throw Object.assign(new Error('Google sign-in needed. Tap Check now.'),{auth:1})}
    if(!r.ok){let m='',why='';try{const er=(await r.json()).error||{};m=er.message||'';why=((er.errors||[])[0]||{}).reason||''}catch(e){}throw new Error(gPlain(r.status,m,why))}
    return r},
  async list(q){const out=[];let pt='';
    do{const j=await (await this.api('drive/v3/files?spaces=appDataFolder&pageSize=1000&fields=nextPageToken,files(id,name,appProperties)&q='+encodeURIComponent(q+' and trashed = false')+(pt?'&pageToken='+encodeURIComponent(pt):''))).json();
      out.push(...(j.files||[]));pt=j.nextPageToken}while(pt);return out},
  /* Live templates in Drive: name -> newest file */
  async remote(){const m=new Map();for(const f of await this.list("name contains 'templates'")){if(!String(f.name).startsWith('templates/'))continue;const id=f.name.slice(10),u=+((f.appProperties||{}).u)||0,o=m.get(id);if(!o||u>o.u)m.set(id,{fid:f.id,u})}return m},
  /* Which of these photo ids are in Drive: id -> {fid,u} (20 names per question) */
  async photos(ids){const m=new Map();ids=[...ids];
    for(let i=0;i<ids.length;i+=20){const q='('+ids.slice(i,i+20).map(x=>`name = 'photos/${String(x).replace(/'/g,"\\'")}'`).join(' or ')+')';
      for(const f of await this.list(q))m.set(f.name.slice(7),{fid:f.id,u:+((f.appProperties||{}).u)||0})}return m},
  async down(fid){return (await this.api('drive/v3/files/'+fid+'?alt=media')).blob()},
  async up(name,blob,props,fid){const B='ts'+uid(),meta=fid?{appProperties:props}:{name,parents:['appDataFolder'],appProperties:props};
    const body=new Blob([`--${B}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${B}\r\nContent-Type: ${blob.type||'application/octet-stream'}\r\n\r\n`,blob,`\r\n--${B}--`]);
    const j=await (await this.api('upload/drive/v3/files'+(fid?'/'+fid:'')+'?uploadType=multipart&fields=id',{method:fid?'PATCH':'POST',headers:{'Content-Type':'multipart/related; boundary='+B},body})).json();return j.id},
  async bases(){return ((await DB.get('settings','_tsb'))||{}).map||{}},
  async setBases(m){await DB.put('settings',{id:'_tsb',map:m},true)},
  /* Picture ids a template uses: header spots and anything under pid / photos */
  pids(o,out=new Set(),k=''){if(typeof o==='string'){if((['hphoto','hpL','hpR','pid','cover','logo'].includes(k))&&o.length<80)out.add(o)}
    else if(Array.isArray(o)){for(const v of o)this.pids(v,out,k==='photos'?'pid':k)}else if(o&&typeof o==='object')for(const [kk,v] of Object.entries(o))this.pids(v,out,kk);return out},
  mine:async()=>(await DB.all('templates')).filter(t=>t&&t.id&&!String(t.id).startsWith('_')&&!t.deleted),
  /* Bring one live template (and its pictures) into the test version */
  async getOne(id,r,B){const rec=JSON.parse(await (await this.down(r.fid)).text());if(!rec||!Array.isArray(rec.sections))throw new Error('A live template could not be read.');
    rec.id=id;rec._u=r.u;delete rec._base;
    const want=[...this.pids(rec)].filter(Boolean),have=new Set(((await DB.run('photos','readonly',o=>o.getAllKeys()))||[]).map(String)),need=want.filter(p=>!have.has(p));
    if(need.length){const P=await this.photos(need);for(const [pid,f] of P){const b=await this.down(f.fid);if(b&&b.size)await DB.put('photos',{id:pid,blob:b.type&&b.type.startsWith('image/')?b:new Blob([b],{type:'image/jpeg'}),ref:true,_u:f.u},true)}}
    await DB.put('templates',rec,true);B[id]=r.u},
  /* Send one test template (and pictures the live app doesn't have yet) */
  async putOne(t,r,B,have){const pids=[...this.pids(t)].filter(p=>have.has(p));let ph=0;
    if(pids.length){const P=await this.photos(pids);for(const pid of pids){if(P.has(pid))continue;const p=await DB.get('photos',pid);if(!p||!p.blob)continue;await this.up('photos/'+pid,p.blob,{u:String(p._u||Date.now()),insp:'',ref:'1'});ph++}}
    const u=t._u&&t._u>(r?r.u:0)?t._u:Date.now();if(t._u!==u){t._u=u;await DB.put('templates',t,true)}
    await this.up('templates/'+t.id,new Blob([JSON.stringify({...t,_u:u,_base:undefined})],{type:'application/json'}),{u:String(u)},r&&r.fid);B[t.id]=u;return ph},
  /* Both ways, automatic (Jacob 2026-12-21: "fully automatic both ways").
     - changed only in live: comes in. Changed only in test: goes to live. Changed in both: the later change wins.
     - First time a template is seen on both sides (no sync base yet): the live copy wins, so stale test copies never overwrite real ones.
     - Only in test: sent, except built-in templates (ids tpl-...) the live app doesn't have yet; those reach live with the app itself on "go live".
     - Deletes are never passed either way. */
  async sync(){if(this.busy)return this.busy;
    this.busy=(async()=>{const res={got:0,sent:0,ph:0};try{if(!this.on()||!this.token()||!navigator.onLine)return res;
      const R=await this.remote(),B=await this.bases(),mine=await this.mine(),have=new Set(((await DB.run('photos','readonly',o=>o.getAllKeys()))||[]).map(String));
      for(const [id,r] of R){const t=mine.find(x=>x.id===id),b=B[id];
        if(!t){if(b===undefined){await this.getOne(id,r,B);res.got++}continue}   /* deleted in test after a sync: left alone */
        const lu=t._u||1;if(lu===r.u){B[id]=r.u;continue}
        if(b===undefined){await this.getOne(id,r,B);res.got++;continue}
        const here=lu!==b,there=r.u!==b;
        if(here&&(!there||lu>r.u)){res.ph+=await this.putOne(t,r,B,have);res.sent++}
        else if(there){await this.getOne(id,r,B);res.got++}}
      for(const t of mine){if(R.has(t.id)||B[t.id]!==undefined||/^tpl-/.test(t.id))continue;res.ph+=await this.putOne(t,null,B,have);res.sent++}
      await this.setBases(B);this.live=R.size+mine.filter(t=>!R.has(t.id)&&B[t.id]!==undefined).length;this.last=Date.now();this.err='';
      if(res.got||res.sent)this.lastRes={...res,t:Date.now()};return res}
      catch(e){this.err=e.message||String(e);return res}finally{this.busy=null;slRefresh()}})();const run=this.busy;slRefresh();return run},
  /* Runs by itself every minute and a few seconds after a template is saved, while signed in */
  async auto(){if(!this.on()||!this.token())return;const r=await this.sync();
    if(r.got){toast(`${r.got} template${r.got===1?'':'s'} updated from the live app`)}if((r.got||r.sent)&&TS_AT.includes(S.view)&&!document.querySelector('.overlay'))render()},
  soon(){clearTimeout(this.tm);this.tm=setTimeout(()=>this.auto(),5000)}
};
setInterval(()=>TS.auto(),60e3);
/* A template saved in test goes to live a few seconds later */
try{const _put=DB.put.bind(DB);DB.put=async function(s,v,keep,...a){const r=await _put(s,v,keep,...a);if(s==='templates'&&!keep&&TS.on())TS.soon();return r}}catch(e){}
/* The 1-hour Google pass ran out: the next tap renews it quietly (at most every 90 s), but not while an editor is open (see RENEW) */
const tsGIS=()=>{if(!EMBEDDED&&navigator.onLine)Sync.loadGIS().catch(()=>{})};/* early, so a tap can open Google's window at once (phones block a late one) */
document.addEventListener('click',e=>{if(!TS.on()||TS.token()||TS.qf||EDIT_VIEWS.includes(S.view)||!navigator.onLine||EMBEDDED||e.target.closest('[data-ts],[data-a="slightoff"]'))return;
  if(!(window.google&&google.accounts&&google.accounts.oauth2)){tsGIS();return}
  if(Date.now()-(TS.rn||0)<90e3)return;TS.rn=Date.now();
  TS.signIn(true).then(t=>t&&TS.auto()).catch(err=>{TS.qf=1;TS.err='Google sign-in needed. Tap Sync now.';slRefresh()})},true);
async function tsCard(){return tsHtml()}
function tsHtml(id=''){tsGIS();const C=s=>`<div class="card"${id?` id="${id}"`:''} style="border-color:#b3261e"><b>Live templates (Google)</b>${s}</div>`;
  if(!TS.on())return C(`<div class="muted">Connect the test version to the company Google account for templates only. Template changes then go both ways by themselves: what you change here reaches the live app, and live changes come here. Clients, jobs, inspections, the calendar and deletes are never shared: those stay on this device in the test version.</div><button class="btn primary block" data-ts="connect">Connect for templates only</button>`);
  if(Date.now()-TS.last>60e3)setTimeout(()=>TS.auto(),300);const tm=t=>new Date(t).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}),L=TS.lastRes;
  return C(`<div class="muted">Connected${TS.acct()?' as '+esc(TS.acct()):''} · templates and their pictures only, both ways, automatic.</div>
   ${TS.err?`<div style="color:#b3261e">${esc(TS.err)}</div>`:TS.last?`<div>&#10003; Templates in step with the live app · checked ${tm(TS.last)}</div>`:`<div class="muted">Not checked yet.</div>`}
   ${L?`<div class="muted">Last change ${tm(L.t)}: ${[L.sent?`${L.sent} sent to live`:'',L.got?`${L.got} came from live`:''].filter(Boolean).join(', ')}.</div>`:''}
   <div class="row"><button class="btn grow primary" data-ts="check">Sync now</button><button class="btn grow" data-ts="off">Disconnect</button></div>`)}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-ts]');if(!b)return;e.stopPropagation();const a=b.dataset.ts;
  const say=r=>TS.err||([r.sent?`${r.sent} sent to the live app`:'',r.got?`${r.got} came from the live app`:''].filter(Boolean).join(', ')||'Templates already match the live app');
  try{if(a==='connect'){if(!(await TS.connect()))return;const r=await BUSY.wrap('Syncing templates with the live app…',()=>TS.sync());toast('Connected. '+say(r))}
    else if(a==='check'){if(!(await TS.ready()))return;const r=await BUSY.wrap('Syncing templates…',()=>TS.sync());toast(say(r))}
    else if(a==='off'){if(!(await ask('Disconnect the test version from Google? Templates already here stay.','Disconnect',false)))return;TS.off();toast('Disconnected')}}
  catch(err){toast(err.message||String(err))}
  slRefresh();if(TS_AT.includes(S.view))rerender()},true);
/* Every other Google button in the test version (Jacob 2026-12-26: "it doesn't actually try to do a Google login"):
   it says what the test version shares and its button starts that sign-in. The sync light checks the templates, or offers to connect. */
document.addEventListener('click',async e=>{const b=e.target.closest('[data-a="syncon"],[data-a="o-gconnect"],[data-a="gbconnect"],[data-a="slightoff"]');if(!b||EMBEDDED)return;e.preventDefault();e.stopPropagation();tsGIS();
  try{if(TS.on()&&b.dataset.a!=='slightoff'){toast('Google is already connected for templates. Everything else in the test version stays on this device.');return}
    if(!TS.on()){if(!(await ask('The test version uses Google for one thing: sharing templates with the live app. Jobs, clients, inspections and backups in the test version stay on this device.','Connect for templates only',false))||!(await TS.connect()))return}
    else if(!(await TS.ready()))return;
    const r=await BUSY.wrap('Syncing templates with the live app…',()=>TS.sync());toast(TS.err||([r.sent?`${r.sent} sent to the live app`:'',r.got?`${r.got} came from the live app`:''].filter(Boolean).join(', ')||'Templates match the live app'))}
  catch(err){toast(err.message||String(err))}
  slRefresh();if(TS_AT.includes(S.view))rerender()},true);
/* "Sync phone and PC" on the test version: only what it really does */
VIEWS.sync=()=>topbar('Sync phone and PC')+`<main>${tsHtml()}<div class="card"><b>How it works in the test version</b><div class="muted">Full sync between phone and PC is only in the live app, so fake jobs never mix with real ones.<br><br>Here, Google shares templates and their pictures only. They are checked every minute while the app is open, and a few seconds after you save a template.<br><br>Google's sign-in lasts an hour. It renews on your next tap (a Google window may flash for a second).</div></div></main>`;
/* The live wording stays in place while a test script fakes a full connection (OG.on), so the checks still cover the live app. */
const slStateLive=slState,oBannerLive=oBanner,ogLabelLive=OG.label.bind(OG);
slState=()=>OG.on()||Sync.on()?slStateLive():EMBEDDED?'':TS.light();
OG.label=()=>OG.on()?ogLabelLive():'Test version · saved on this device';
oBanner=async()=>OG.on()?oBannerLive():'<div class="banner">Test version: jobs here stay on this device and never go on Google Calendar.</div>';
if(TS.on())tsGIS();
addEventListener('online',()=>{if(TS.on()){tsGIS();TS.soon()}slRefresh()});addEventListener('offline',()=>slRefresh());
