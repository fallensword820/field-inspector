// Checks src/automations.gs with a stand-in for Google's services and a clock that can be moved. Run: node tests/automations-gs.test.cjs
const fs=require('fs');const src=fs.readFileSync(require('path').join(__dirname,'../src/automations.gs'),'utf8');
const H=36e5,D=864e5,T0=Date.parse('2026-12-24T15:00:00Z');
function env(){let now=T0,fail='';const sent=[],props={},tabs={};
  const sheet=()=>{const rows=[];return {rows,appendRow:r=>{rows.push([...r])},setFrozenRows(){},getLastRow:()=>rows.length,getLastColumn:()=>Math.max(...rows.map(r=>r.length)),
    getDataRange:()=>({getValues:()=>{const w=Math.max(...rows.map(r=>r.length));return rows.map(r=>Array.from({length:w},(_,i)=>r[i]??''))}}),
    getRange:(r,c)=>({setNumberFormat(){},setValue:v=>{rows[r-1][c-1]=v},setValues:V=>V.forEach((x,i)=>x.forEach((v,k)=>{rows[r-1+i][c-1+k]=v}))})}};
  const FD=class extends Date{constructor(...a){a.length?super(...a):super(now)}static now(){return now}};
  const g={Date:FD,console:{error:(...a)=>{throw a[1]}},
    PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]??null,setProperty:(k,v)=>{props[k]=v},getProperties:()=>({...props}),setProperties:o=>{for(const k in o){if(Buffer.byteLength(o[k])>9000)throw new Error('Argument too large');props[k]=o[k]}}})},
    SpreadsheetApp:{getActiveSpreadsheet:()=>({getSheetByName:n=>tabs[n]||null,insertSheet:n=>tabs[n]=sheet()})},
    ContentService:{createTextOutput:s=>({setMimeType:()=>JSON.parse(s)}),MimeType:{JSON:1}},
    LockService:{getScriptLock:()=>({tryLock:()=>true,waitLock(){},releaseLock(){}})},
    ScriptApp:{getProjectTriggers:()=>[{getHandlerFunction:()=>'run'}]},Session:{getEffectiveUser:()=>({getEmail:()=>'co@x.com'})},
    UrlFetchApp:{fetch:()=>({getContentText:()=>'{}'})},
    GmailApp:{sendEmail:(to,sub,txt,o)=>{if(fail&&(fail==='all'||to===fail))throw new Error(fail==='all'?'Service invoked too many times for one day: gmail.':'Invalid email: '+to);sent.push({to,sub,txt,html:o.htmlBody})}}};
  const api=new Function(...Object.keys(g),src+';return{doPost,run}')(...Object.values(g));
  const post=b=>api.doPost({postData:{contents:JSON.stringify({key:'__KEY__',...b})}});
  return {props,tabs,sent,post,run:api.run,fail:v=>{fail=v},go:ms=>{now+=ms},at:()=>now,take:()=>sent.splice(0).map(x=>x.sub+' > '+x.to),raw:()=>sent.splice(0)}}
const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x)));if(!c)process.exitCode=1};
const K=['confirm','contract','remind','agent','moved','cancel','invoice','overdue','review','yearly'];
const conf=(on,more={})=>{const c={on:true,practice:false,company:'Acme',phone:'555',pay:'Pay by check.'};for(const k of K)c[k]={on:on.includes(k),since:T0-1,subj:k,body:'Hi {first} {when}\nInspector: {inspector}\n{fee}\n{pay}',...(more[k]||{})};if(c.review)c.review.url='https://g.page/x';return c};
const job=(E,o={})=>({id:'j1',status:'booked',startMs:T0+72*H,endMs:T0+75*H,when:'Sunday',name:'Ann Lee',email:'ann@x.com',address:'1 Main',lines:[['Home',400],['Termite',75]],total:475,paid:0,due:475,inspector:'Jacob',agentName:'Al Agent',agentEmail:'al@x.com',createdMs:T0,...o});
const same=(E,want,m)=>{const g=E.take();ok(JSON.stringify(g)===JSON.stringify(want),m,g)};
const start=(on,more)=>{const E=env();const r=E.post({action:'config',config:conf(on,more)});ok(r.ok&&r.v===2,'settings saved ('+on.join(', ')+')');return E};

{const E=start([]);E.post({action:'jobs',jobs:[job(E)]});for(let i=0;i<20;i++){E.go(D);E.run()}same(E,[],'everything off: nothing is ever sent')}
{const E=start(['confirm','remind','agent'],{remind:{hours:24},agent:{hours:24}});E.post({action:'jobs',jobs:[job(E)]});E.run();same(E,[],'waits while the booking may still be edited');
  E.go(20*6e4);E.run();E.run();const m=E.raw();ok(m.length===1&&m[0].to==='ann@x.com'&&m[0].txt==='Hi Ann Sunday\nInspector: Jacob\nInspection fee:\nHome: $400\nTermite: $75\nTotal: $475\nBalance due: $475\nPay by check.','one confirmation, with the invoice lines and total',m);
  E.go(24*H);E.run();same(E,[],'no reminder too early');E.go(24*H);E.run();E.run();const r=E.raw();ok(r.length===2&&/Total: \$475/.test(r[0].txt)&&r[1].to==='al@x.com'&&!/\$|fee|Pay/i.test(r[1].txt),'one reminder each; the agent never sees the fee',r)}
{const E=start(['remind']);E.post({action:'jobs',jobs:[job(E,{startMs:T0+20*H,endMs:T0+23*H,paid:475,due:0})]});E.run();const m=E.raw();ok(/Paid: \$475\nPaid in full/.test(m[0].txt)&&!/Pay by check/.test(m[0].txt),'a paid job says paid and leaves out how to pay');
  E.post({action:'jobs',jobs:[job(E,{startMs:T0+100*H,endMs:T0+103*H})]});E.run();same(E,[],'moved away: nothing yet');E.go(80*H);E.run();same(E,['remind > ann@x.com'],'a new time gets its own reminder')}
{const E=start(['confirm','remind']);E.post({action:'jobs',jobs:[job(E,{startMs:T0+20*H,endMs:T0+23*H})]});E.go(H);E.run();E.run();same(E,['confirm > ann@x.com'],'booked the day before: the confirmation covers the reminder')}
{const E=start(['confirm']);E.post({action:'jobs',jobs:[job(E,{hold:true,createdMs:T0-9*D})]});E.go(H);E.run();same(E,[],'a held time sends nothing');E.post({action:'jobs',jobs:[job(E,{createdMs:T0-9*D})]});E.go(H);E.run();same(E,['confirm > ann@x.com'],'a hold that becomes a booking is confirmed')}
{const E=start(['confirm']);E.post({action:'jobs',jobs:[job(E,{createdMs:T0-9*D})]});E.go(H);E.run();same(E,[],'booked before it was turned on: no confirmation')}
{const E=start(['moved','cancel'],{moved:{agent:true}});E.post({action:'jobs',jobs:[job(E)]});E.go(H);E.run();same(E,[],'no change, no email');
  E.post({action:'jobs',jobs:[job(E,{startMs:T0+90*H,endMs:T0+93*H})]});E.run();same(E,[],'new time waits 10 minutes');E.post({action:'jobs',jobs:[job(E)]});E.go(H);E.run();same(E,[],'moved and put right back: nothing');
  E.post({action:'jobs',jobs:[job(E,{startMs:T0+90*H,endMs:T0+93*H})]});E.go(H);E.run();E.run();same(E,['moved > ann@x.com','moved > al@x.com'],'new time goes to the client and the agent once');
  const x={startMs:T0+90*H,endMs:T0+93*H,status:'cancelled',cx:true};E.post({action:'jobs',jobs:[job(E,x)]});E.go(H);E.run();E.run();same(E,['cancel > ann@x.com'],'cancelled once');
  E.post({action:'jobs',jobs:[job(E,{startMs:T0+95*H,endMs:T0+98*H})]});E.go(H);E.run();same(E,['moved > ann@x.com','moved > al@x.com'],'booked again after cancelling: they hear about it')}
{const E=start(['cancel']);E.post({action:'jobs',jobs:[job(E,{status:'cancelled',cx:true})]});E.go(H);E.run();same(E,[],'already cancelled before the script knew it: nothing');
  E.post({action:'jobs',jobs:[job(E,{id:'j2'})]});E.post({action:'jobs',remove:['j2']});E.go(H);E.run();same(E,[],'a deleted job sends nothing')}
{const E=start(['moved','cancel','confirm']);E.post({action:'jobs',jobs:[job(E),job(E,{id:'j2'})]});E.go(H);E.run();E.take();E.post({action:'jobs',jobs:[job(E,{startMs:T0+99*H,base:true}),job(E,{id:'j2',status:'cancelled',cx:true,base:true}),job(E,{id:'j3',base:true})]});E.go(H);E.run();same(E,[],'turned back on after a pause: no late news')}
{const E=start(['invoice','overdue','review','yearly'],{invoice:{hours:2},overdue:{days:7,every:7,times:2},review:{days:2},yearly:{months:11}});const j=job(E,{startMs:T0+H,endMs:T0+4*H});E.post({action:'jobs',jobs:[j]});const got=[];
  for(let d=0;d<400;d++){E.go(D);E.run();for(const s of E.take())got.push((d+1)+':'+s.split(' ')[0])}
  ok(got.join(' ')==='1:invoice 3:review 8:overdue 15:overdue 336:yearly','after the inspection: each at its time, payment reminder stops at the limit',got)}
{const E=start(['overdue']);E.post({action:'jobs',jobs:[job(E,{startMs:T0+H,endMs:T0+4*H})]});E.go(8*D);E.run();same(E,['overdue > ann@x.com'],'owed: reminder');E.post({action:'jobs',jobs:[job(E,{startMs:T0+H,endMs:T0+4*H,paid:475,due:0})]});E.go(30*D);E.run();same(E,[],'paid: no more reminders')}
{const E=start(K);E.post({action:'jobs',jobs:[job(E,{noAuto:true})]});for(let d=0;d<60;d++){E.go(D);E.run()}same(E,[],'"No automatic emails" job gets nothing')}
{const E=start(['remind']);E.fail('bad@x.com');const s={startMs:T0+20*H,endMs:T0+23*H};E.post({action:'jobs',jobs:[job(E,{...s,id:'a',email:'bad@x.com'}),job(E,{...s,id:'b'})]});for(let i=0;i<6;i++)E.run();same(E,['remind > ann@x.com'],'a refused address does not hold up the others');
  const L=E.post({action:'log'}).rows;ok(L.filter(r=>/^failed: Invalid/.test(r.mode)).length===3,'and is given up after 3 tries, shown in the log')}
{const E=start(['remind']);E.fail('all');E.post({action:'jobs',jobs:[job(E,{startMs:T0+20*H,endMs:T0+23*H})]});for(let i=0;i<5;i++)E.run();same(E,[],'Google daily limit reached');E.fail('');E.run();same(E,['remind > ann@x.com'],'goes out once the limit is over')}
{const E=start(['remind']);E.post({action:'config',config:{...conf(['remind']),practice:true}});E.post({action:'jobs',jobs:[job(E,{startMs:T0+20*H})]});E.run();same(E,[],'practice mode emails nothing');ok(E.post({action:'log'}).rows[0].mode==='practice','practice mode writes the log')}
{const E=start(['remind']);E.post({action:'config',config:{...conf(['remind']),on:false}});E.post({action:'jobs',jobs:[job(E,{startMs:T0+20*H})]});E.run();same(E,[],'main switch off: nothing')}
{const E=env();const big=conf(K);for(const k of K)big[k].body='é'.repeat(3000);E.post({action:'config',config:big});E.post({action:'jobs',jobs:[job(E,{startMs:T0+20*H})]});E.go(H);E.run();ok(E.raw().some(m=>m.txt.length===3000),'long email texts fit in Google\'s storage')}
{const E=start(['invoice','remind']);E.tabs.Jobs=null;delete E.tabs.Jobs;E.post({action:'jobs',jobs:[]});const S=E.tabs.Jobs.rows;S[0]=S[0].slice(0,6);S.push(['j1',JSON.stringify(job(E,{startMs:T0-9*H,endMs:T0-6*H})),new Date(T0).toISOString(),'',new Date(T0).toISOString(),'']);E.run();same(E,[],'a sheet from the old script keeps what was already sent')}
