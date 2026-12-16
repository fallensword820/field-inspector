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
  if(!OFF.services.some(x=>x.id==='demo-svc-septic')){OFF.services.push({id:'demo-svc-septic',name:'Septic inspection',price:350,tpl:'tpl-septic',mods:false});ch=true}
  try{if(await DB.get('templates','demo-tpl-septic'))await DB.del('templates','demo-tpl-septic',true)}catch(e){}
  {const sv=OFF.services.find(x=>x.id==='demo-svc-septic');if(sv&&sv.tpl!=='tpl-septic'){sv.tpl='tpl-septic';await DB.put('settings',OFF,true)}}
  if(!OFF.address){OFF.address='100 N Meridian St, Indianapolis, IN 46204';ch=true}if(ch)await DB.put('settings',OFF,true);
  if(force||!REP.company){Object.assign(REP,{company:'Demo Home Inspections',phone:'317-555-0100',email:'office@example.com',website:'example.com'});await DB.put('settings',{...REP,id:'report'},true)}
  REP.agreements=REP.agreements||[];const sag={id:'demo-agr-septic',name:'Septic inspection agreement',svcs:['demo-svc-septic'],
    text:'SEPTIC INSPECTION AGREEMENT (sample)\n\nThis agreement is between {company} and {client} for a septic system inspection at {address} on {date}. The fee is {fee}.\n\nThe inspection covers the tank, baffles and distribution box that can be reached, and a visual check of the drain field. It does not include a hydraulic load test unless agreed in writing.'};
  {const k=REP.agreements.findIndex(x=>x.id===sag.id);if(k<0||force){if(k<0)REP.agreements.push(sag);else REP.agreements[k]=sag;await DB.put('settings',{...REP,id:'report'},true)}}
  if(!localGet('myinsp'))localSet('myinsp','demo-ins-1');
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
  await put('jobs',{id:'demo-hold-1',hold:true,date:dDay(10),start:'13:00',dur:180,insp:'demo-ins-1',address:'2209 Hazel Dell Pkwy',city:'Noblesville, IN 46062',client:{name:'',phone:'',email:''},realtor:{name:R[0].name,company:R[0].company,phone:R[0].phone,email:R[0].email},realtorId:R[0].id,services:[],miles:'',travelManual:'',priceManual:'',pay:{status:'unpaid',method:'',amount:'',date:'',note:''},access:{},notes:'Agent texted: hold this, details later (fake hold).',status:'booked',createdAt:Date.now(),demo:1});
  await put('jobs',{id:'demo-off-weekly',kind:'off',insp:'demo-ins-2',date:dDay(((2-new Date().getDay())+7)%7||7),endDate:'',allDay:true,start:'08:00',dur:240,note:'Kids\' soccer (fake repeating time off)',rep:'weekly',repUntil:'',status:'booked',createdAt:Date.now(),demo:1});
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
document.addEventListener('click',async e=>{const b=e.target.closest('[data-demoreset]');if(!b)return;e.stopPropagation();
  if(!(await ask('Put all the fake test data back as new? Fake inspections, clients, agents and jobs you changed go back to how they started. Anything you made yourself is left alone.','Reset test data',false)))return;
  await betaSeed(true);toast('Test data reset');S.view='home';S.stack=[];render()},true);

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
