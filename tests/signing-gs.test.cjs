// Checks src/signing.gs with a stand-in for Google's services. Run: node tests/signing-gs.test.cjs
const fs=require('fs'),{env,src,crypto}=require('./_signing-env.cjs');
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
// proof of signing: log, device, IP address, fingerprint
const sha=x=>crypto.createHash('sha256').update(x,'utf8').digest('hex'),rec=(E,t)=>JSON.parse(Object.values(E.files).find(f=>f.name===t+'.json').content);
const P1='Prf1xxxxxxxxxxxxxxxxxxxx',W='Terms “quoted” é\nline 2';post(E,{action:'send',token:P1,to:'jo@x.com',client:'Jo',text:W});
ok(!post(E,{action:'status',tokens:[P1]}).status[P1].opened,'not opened yet');post(E,{action:'view',token:P1});ok(!post(E,{action:'status',tokens:[P1]}).status[P1].opened,'loading the page alone (an email scanner) is not "opened"');
post(E,{action:'opened',token:P1,info:{dev:'Android phone <b>x</b>, Chrome 143'}});ok(post(E,{action:'status',tokens:[P1]}).status[P1].opened.n===1,'opened is noted');
for(let i=0;i<30;i++)post(E,{action:'opened',token:P1,info:{dev:'x'}});ok(rec(E,P1).log.length===11,'at most 10 openings are kept');
post(E,{action:'send',token:P1,to:'jo@x.com',client:'Jo',text:W});ok(rec(E,P1).log.length===12&&!post(E,{action:'status',tokens:[P1]}).status[P1].opened,'emailing again keeps the earlier log');
ok(post(E,{action:'sign',token:P1,name:'Jo',sig:SIG,consent:true,info:{dev:'Android phone, Chrome 143',ip:'203.0.113.9',ua:'UA',tz:'America/Chicago',openFor:60000}}).result==='ok','signs with proof');
{const s=post(E,{action:'status',tokens:[P1]}).status[P1],p=s.proof,L=p.log;ok(p.ip==='203.0.113.9'&&p.dev==='Android phone, Chrome 143','device and IP address kept');
ok(L[L.length-1].e==='signed'&&L[L.length-2].e==='opened','an "opened" note lost on the way is filled in when signing');
ok(p.seal===sha(['FI1',P1,'Jo',s.at,sha(W),sha(SIG.split(',')[1])].join('\n')),'fingerprint covers record, name, time, wording and signature');
const m=E.sent[E.sent.length-1];ok(m.body.includes(p.seal)&&m.htmlBody.includes(p.seal),'the client gets the fingerprint in the signed copy email');
const h=E.pdfs[E.pdfs.length-1];ok(/IP address<\/td><td>203\.0\.113\.9/.test(h)&&h.includes(p.seal)&&/Link emailed again/.test(h)&&/Last opened/.test(h)&&!h.includes('<b>x'),'the PDF has the whole record')}
{const t='Prf2xxxxxxxxxxxxxxxxxxxx';post(E,{action:'send',token:t,to:'c@x.com',text:'T'});post(E,{action:'sign',token:t,name:'B',sig:SIG,consent:true,info:{ip:'<script>'}});ok(rec(E,t).ip===''&&/IP address<\/td><td>Not available/.test(E.pdfs[E.pdfs.length-1]),'no IP address (or a bad one): still signs, and says so')}
{const n=E.pdfs.length;post(E,{action:'resend',token:T4});ok(!E.pdfs[n].includes('Fingerprint')&&/Link emailed/.test(E.pdfs[n]),'an agreement signed before this has a shorter record')}
// one-time code
{const t='Cod1xxxxxxxxxxxxxxxxxxxx';let now=Date.now();const real=Date.now;Date.now=()=>now;
post(E,{action:'send',token:t,to:'jo@x.com',text:'T',code:true});const v=post(E,{action:'view',token:t}),S=c=>post(E,{action:'sign',token:t,name:'Jo',sig:SIG,consent:true,info:{code:c}});
ok(v.needCode&&v.toMask==='j\u2022\u2022\u2022@x.com','page asks for a code, address partly hidden');ok(/Email me a code/.test(S('123456').error),'cannot sign without a code');
const get=()=>{const r=post(E,{action:'code',token:t});return r.ok?/code is (\d{6})/.exec(E.sent[E.sent.length-1].body)[1]:r.error};
let c=get();ok(/^\d{6}$/.test(c)&&E.sent[E.sent.length-1].to==='jo@x.com','code emailed');ok(!Object.values(E.files).find(f=>f.name===t+'.json').content.includes(c),'the code itself is not stored');ok(/half a minute/.test(get()),'not twice in a row');
const bad=c==='111111'?'222222':'111111';for(let i=0;i<5;i++)S(bad);ok(/Too many tries/.test(S(c).error),'5 wrong tries lock that code');
now+=40000;c=get();now+=16*60000;ok(/too old/.test(S(c).error),'a code runs out');c=get();ok(S(c).result==='ok','right code signs');
ok(/Emailed code<\/td>/.test(E.pdfs[E.pdfs.length-1])&&post(E,{action:'status',tokens:[t]}).status[t].proof.codeAt,'the code is on the record');
const u='Cod2xxxxxxxxxxxxxxxxxxxx';post(E,{action:'send',token:u,to:'jo@x.com',text:'T',code:true});for(let i=0;i<5;i++){post(E,{action:'code',token:u});now+=31000}ok(/Too many codes/.test(post(E,{action:'code',token:u}).error),'at most 5 codes an hour');Date.now=real;
ok(/No code/.test(post(E,{action:'code',token:P1}).error),'no code emails when not asked for')}
// the signing page on the app's own address has the same helper as the script's page
{const fn=/function pageHelp_\(\) \{[\s\S]*?\n\}/.exec(src)[0];ok(fs.readFileSync(require('path').join(__dirname,'../src/sign.html'),'utf8').includes(fn),'both signing pages use the same device and IP code')}
