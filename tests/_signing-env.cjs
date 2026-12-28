// Runs src/signing.gs with a stand-in for Google's services. Used by signing-gs.test.cjs and signature-proof.mjs.
const fs=require('fs'),crypto=require('crypto');const src=fs.readFileSync(require('path').join(__dirname,'../src/signing.gs'),'utf8');
function env(secret){
  const files={};let mailFail=false,pdfFail=false,lockFree=true;const sent=[],pdfs=[];
  const mk=(name,content)=>{const f={id:'id'+Object.keys(files).length,name,content,trashed:false,getBlob:()=>({getDataAsString:()=>f.content,setName(){return this}}),setContent:c=>{f.content=c},setTrashed:v=>{f.trashed=v},getId:()=>f.id};files[f.id]=f;return f};
  const folder={getFilesByName:n=>{const L=Object.values(files).filter(f=>f.name===n&&!f.trashed);return{hasNext:()=>L.length>0,next:()=>L.shift()}},createFile:(a,b)=>typeof a==='string'?mk(a,b):mk('pdf','PDF')};
  const g={
    DriveApp:{getFoldersByName:()=>({hasNext:()=>true,next:()=>folder}),getFileById:id=>files[id]},
    LockService:{getScriptLock:()=>({tryLock:()=>lockFree,waitLock(){},releaseLock(){}})},
    Utilities:{DigestAlgorithm:{SHA_256:1},Charset:{UTF_8:1},computeDigest:(a,t)=>[...new Int8Array(crypto.createHash('sha256').update(t,'utf8').digest())],getUuid:()=>crypto.randomUUID(),base64Decode:s=>{if(!/^[A-Za-z0-9+/=]+$/.test(s))throw new Error('bad b64');return[1]},newBlob:(c)=>({getAs:()=>{pdfs.push(c);if(pdfFail)throw new Error('PDF conversion failed');return{setName(){return this}}},setName(){return this}}),formatDate:d=>d.toISOString()},
    Session:{getScriptTimeZone:()=>'UTC',getEffectiveUser:()=>({getEmail:()=>'co@x.com'})},
    MailApp:{sendEmail:o=>{if(mailFail)throw new Error('Service invoked too many times for one day: email.');sent.push(o)}},
    ContentService:{createTextOutput:s=>({setMimeType(){return JSON.parse(s)}}),MimeType:{JSON:1}},
    ScriptApp:{getService:()=>({getUrl:()=>'https://script.google.com/macros/s/ABC/exec'})},
    HtmlService:{}};
  const api=new Function(...Object.keys(g),src.replace('__SECRET__',secret)+';return{doPost,sign,opened,sendCode,page:t=>page_(read_(t),t)}')(...Object.values(g));
  return {api,files,sent,pdfs,set:(k,v)=>{if(k==='mail')mailFail=v;if(k==='pdf')pdfFail=v;if(k==='lock')lockFree=!v}};
}
module.exports={env,src,crypto};
