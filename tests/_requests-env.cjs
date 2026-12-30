// Runs src/requests.gs with a stand-in for Google's services (sheet, calendars, mail) and a clock that can be moved. Used by requests-gs.test.cjs and online-booking.mjs.
const fs=require('fs');const src=fs.readFileSync(require('path').join(__dirname,'../src/requests.gs'),'utf8');
/* the wall clock of an instant in a time zone, and back */
const wall=(t,tz)=>{const p={};for(const x of new Intl.DateTimeFormat('en-US',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(t))p[x.type]=x.value;return {d:`${p.year}-${p.month}-${p.day}`,t:`${p.hour}:${p.minute}`}};
const inst=(d,t,tz)=>{let u=Date.parse(`${d}T${t}:00Z`);const want=u;for(let k=0;k<3;k++){const w=wall(new Date(u),tz);u+=want-Date.parse(`${w.d}T${w.t}:00Z`)}return new Date(u)};
function env({key='k1',now=()=>Date.now(),cals=[],oldSheet=null,scriptTz='America/Indiana/Indianapolis'}={}){
  const props={},sent=[],book={};let seq=0;for(const c of cals)book[c]=[];
  const ev=(id,cal,title,s,e,all,o={})=>({id,title,s,e,all,o,isAllDayEvent:()=>all,getAllDayStartDate:()=>s,getAllDayEndDate:()=>e,getStartTime:()=>s,getEndTime:()=>e,getTitle(){return this.title},getId:()=>id+'@google.com',deleteEvent(){book[cal]=book[cal].filter(x=>x.id!==id)}});
  const cal=c=>book[c]?{getEvents:(a,b)=>book[c].filter(x=>x.s<b&&x.e>a),createEvent:(t,s,e,o)=>{const x=ev('ev'+(++seq),c,t,s,e,false,o);book[c].push(x);return x},getEventById:id=>book[c].find(x=>x.id+'@google.com'===id)||null}:null;
  const sheet={rows:oldSheet?oldSheet.map(r=>[...r]):[[]],getLastColumn(){return this.rows[0].length},getDataRange(){return {getValues:()=>{const n=Math.max(...this.rows.map(r=>r.length));return this.rows.map(r=>Array.from({length:n},(_,i)=>r[i]??''))}}},appendRow(r){if(!this.rows[0].length)this.rows[0]=r.map(String);else this.rows.push(r.map(String))},setFrozenRows(){},
    getRange(r,c){const T=this;return {setNumberFormat(){},setValue(v){T.rows[r-1][c-1]=v},setValues(V){V.forEach((row,i)=>row.forEach((v,k)=>{T.rows[r-1+i][c-1+k]=v}))}}}};
  let have=!!oldSheet;const D=class extends Date{constructor(...a){a.length?super(...a):super(now())}static now(){return now()}};
  const g={Date:D,PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]??null,setProperty:(k,v)=>{props[k]=v}})},
    Utilities:{formatDate:(t,tz,f)=>{const w=wall(t,tz);if(f==='yyyy-MM-dd')return w.d;return new Intl.DateTimeFormat('en-US',{timeZone:tz,weekday:'long',month:'long',day:'numeric'}).format(t)+' at '+new Intl.DateTimeFormat('en-US',{timeZone:tz,hour:'numeric',minute:'2-digit'}).format(t)},parseDate:(s,tz)=>inst(s.slice(0,10),s.slice(11),tz)},
    Session:{getScriptTimeZone:()=>scriptTz},LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},SpreadsheetApp:{getActiveSpreadsheet:()=>({getSheetByName:()=>have?sheet:null,insertSheet:()=>{have=true;return sheet}})},
    ContentService:{createTextOutput:s=>({setMimeType:()=>JSON.parse(s)}),MimeType:{}},HtmlService:{createHtmlOutput:h=>({html:h})},MailApp:{sendEmail:(...a)=>{sent.push(a.length>1?{to:a[0],subject:a[1],body:a[2]}:a[0])},getRemainingDailyQuota:()=>9},CalendarApp:{getCalendarById:cal,getAllCalendars:()=>[]},console:{error(){}}};
  const api=new Function(...Object.keys(g),src.replace('__KEY__',key)+';return {doPost,doGet,HEAD,VERSION}')(...Object.values(g));
  return {api,sheet,sent,book,props,wall,inst,post:b=>api.doPost({postData:{contents:JSON.stringify(b)}}),form:p=>api.doPost({parameter:p,postData:{contents:'name=x'}}),get:p=>api.doGet({parameter:p}),
    add:(c,title,d,t,min,tz=scriptTz)=>{const s=inst(d,t,tz);book[c].push(ev('x'+(++seq),c,title,s,new Date(+s+min*6e4),false))},off:(c,d,d2)=>book[c].push(ev('x'+(++seq),c,'Time off',inst(d,'00:00',scriptTz),inst(d2,'00:00',scriptTz),true))}}
module.exports={env,src};
