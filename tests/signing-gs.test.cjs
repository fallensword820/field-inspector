// Checks src/signing.gs with a stand-in for Google's services. Run: node tests/signing-gs.test.cjs
const fs=require('fs');const src=fs.readFileSync(require('path').join(__dirname,'../src/signing.gs'),'utf8');
function env(secret){
  const files={};let mailFail=false,pdfFail=false,lockFree=true;const sent=[];
  const mk=(name,content)=>{const f={id:'id'+Object.keys(files).length,name,content,trashed:false,getBlob:()=>({getDataAsString:()=>f.content,setName(){return this}}),setContent:c=>{f.content=c},setTrashed:v=>{f.trashed=v},getId:()=>f.id};files[f.id]=f;return f};
  const folder={getFilesByName:n=>{const L=Object.values(files).filter(f=>f.name===n&&!f.trashed);return{hasNext:()=>L.length>0,next:()=>L.shift()}},createFile:(a,b)=>typeof a==='string'?mk(a,b):mk('pdf','PDF')};
  const g={
    DriveApp:{getFoldersByName:()=>({hasNext:()=>true,next:()=>folder}),getFileById:id=>files[id]},
    LockService:{getScriptLock:()=>({tryLock:()=>lockFree,waitLock(){},releaseLock(){}})},
    Utilities:{base64Decode:s=>{if(!/^[A-Za-z0-9+/=]+$/.test(s))throw new Error('bad b64');return[1]},newBlob:(c)=>({getAs:()=>{if(pdfFail)throw new Error('PDF conversion failed');return{setName(){return this}}},setName(){return this}}),formatDate:d=>d.toISOString()},
    Session:{getScriptTimeZone:()=>'UTC',getEffectiveUser:()=>({getEmail:()=>'co@x.com'})},
    MailApp:{sendEmail:o=>{if(mailFail)throw new Error('Service invoked too many times for one day: email.');sent.push(o)}},
    ContentService:{createTextOutput:s=>({setMimeType(){return JSON.parse(s)}}),MimeType:{JSON:1}},
    ScriptApp:{getService:()=>({getUrl:()=>'https://script.google.com/macros/s/ABC/exec'})},
    HtmlService:{}};
  const api=new Function(...Object.keys(g),src.replace('__SECRET__',secret)+';return{doPost,sign,files:null}')(...Object.values(g));
  return {api,files,sent,set:(k,v)=>{if(k==='mail')mailFail=v;if(k==='pdf')pdfFail=v;if(k==='lock')lockFree=!v}};
}
const SEC='abcdefghijkmnopqrstuvwx';const T='Tok12345678901234567890';const SIG='data:image/png;base64,iVBORw0KGgo=';
const post=(E,b)=>E.api.doPost({postData:{contents:JSON.stringify({secret:SEC,...b})}});
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
let E=env(SEC);
ok(post(E,{action:'send',token:T,to:'c@x.com',client:'Ann',address:'1 Main',text:'Terms'}).ok,'send');
ok(/tick/.test(post(E,{action:'sign',token:T,name:'Ann',sig:SIG}).error),'no consent refused');
ok(/name and sign/.test(post(E,{action:'sign',token:T,name:'Ann',sig:SIG+'"><h1>X',consent:true}).error),'bad sig refused');
E.set('mail',true);
ok(post(E,{action:'sign',token:T,name:'Ann',sig:SIG,consent:true}).result==='nomail','mail fail -> nomail');
let st=post(E,{action:'status',tokens:[T]}).status[T];ok(st.mail==='failed'&&/too many/.test(st.mailErr)&&st.pdf,'status shows failed + pdf ok');
E.set('mail',false);
ok(post(E,{action:'sign',token:T,name:'Ann',sig:SIG,consent:true}).result==='ok','tap again -> email retried ok');
ok(E.sent.length===2,'one copy email (plus the please-sign email)');
ok(post(E,{action:'sign',token:T,name:'Ann',sig:SIG,consent:true}).result==='already','then already');
ok(post(E,{action:'status',tokens:[T]}).status[T].mail==='sent','status sent');
// pdf fail
const T2='Tok2xxxxxxxxxxxxxxxxxxxx';post(E,{action:'send',token:T2,to:'c@x.com',text:'T'});E.set('pdf',true);
ok(post(E,{action:'sign',token:T2,name:'Bo',sig:SIG,consent:true}).result==='ok','pdf fail still signs + emails');
st=post(E,{action:'status',tokens:[T2]}).status[T2];ok(!st.pdf&&/PDF conversion/.test(st.pdfErr),'pdfErr reported');
E.set('pdf',false);let r=post(E,{action:'resend',token:T2});ok(r.ok&&r.status.pdf&&!r.status.pdfErr&&r.status.mail==='sent','resend makes pdf + emails');
// lock
E.set('lock',true);ok(/Busy for a moment/.test(post(E,{action:'sign',token:T2,name:'Bo',sig:SIG,consent:true}).error),'lock busy message');
ok(/Busy/.test(post(E,{action:'cancel',token:T2}).error),'cancel waits for lock');E.set('lock',false);
const T3='Tok3xxxxxxxxxxxxxxxxxxxx';post(E,{action:'send',token:T3,to:'c@x.com',text:'T'});post(E,{action:'cancel',token:T3});ok(post(E,{action:'status',tokens:[T3]}).status[T3].missing,'cancel unsigned trashes');
post(E,{action:'cancel',token:T});ok(post(E,{action:'status',tokens:[T]}).status[T].at,'cancel signed keeps');
ok(post(E,{action:'resend',token:T3}).error,'resend unsigned refused');
// placeholder
const E2=env('__SECRET__');ok(E2.api.doPost({postData:{contents:JSON.stringify({secret:'__SECRET__',action:'ping'})}}).error==='wrong key','unfilled script refuses');
// legacy record (signed before update)
const T4='Tok4xxxxxxxxxxxxxxxxxxxx';post(E,{action:'send',token:T4,to:'c',text:'T'});const f4=Object.values(E.files).find(f=>f.name===T4+'.json');const d4=JSON.parse(f4.content);d4.signedAt=new Date().toISOString();d4.name='Old';d4.sig=SIG;f4.content=JSON.stringify(d4);
ok(post(E,{action:'status',tokens:[T4]}).status[T4].mail==='sent','legacy record counts as sent');
// close the link (signed in person / cancelled)
const T5='Tok5xxxxxxxxxxxxxxxxxxxx';post(E,{action:'send',token:T5,to:'c@x.com',text:'T',company:'Co'});
ok(post(E,{action:'close',token:T5,why:'onsite'}).ok,'close ok');
ok(/in person/.test(post(E,{action:'view',token:T5}).closed),'view says signed in person');
ok(/in person/.test(post(E,{action:'sign',token:T5,name:'Z',sig:SIG,consent:true}).error),'closed link cannot be signed');
ok(post(E,{action:'status',tokens:[T5]}).status[T5].closed==='onsite','status shows closed');
post(E,{action:'send',token:T5,to:'c@x.com',text:'T'});ok(post(E,{action:'sign',token:T5,name:'Z',sig:SIG,consent:true}).result==='ok','emailing again reopens');
ok(post(E,{action:'close',token:T5,why:'cancelled'}).signed,'close after signing keeps the signature');
const T6='Tok6xxxxxxxxxxxxxxxxxxxx';post(E,{action:'send',token:T6,to:'c',text:'T'});post(E,{action:'close',token:T6,why:'cancelled'});ok(/cancelled/.test(post(E,{action:'view',token:T6}).closed),'cancelled message');
ok(post(E,{action:'close',token:'Nope1234567890123456789'}).ok,'close unknown token is fine');
