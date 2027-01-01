// Bank statements on two devices: answers given on both while apart are all kept, and never half of each (src/app/08d-statement-match.js).
// Run: node build-beta.mjs && PORT=8795 node tests/statement-sync.mjs
import {Drive,open,chromium,go,ok,done} from './_drive.mjs';
const drive=new Drive(),b=await chromium.launch();
const [pc,ph]=await Promise.all([open(b,{width:1280,height:800},false,drive,'pc'),open(b,{width:412,height:860},true,drive,'phone')]);
await pc.T(`(async()=>{await FEAT.set('bmatch',true);await putO('bank',{id:'ba-t',kind:'acct',name:'Sample checking',type:'bank'});await putO('bank',{id:'bs-t',kind:'stmt',acct:'ba-t',from:'2025-01-01',to:'2025-01-31',open:100,close:70,lines:[1,2,3].map(n=>({id:'l'+n,d:'2025-01-0'+n,a:-10,n:'LINE '+n,k:'k'+n}))})})()`);
await go(pc);await go(ph);const get=p=>p.T(`(async()=>{const s=await DB.get('bank','bs-t');return s&&[s.close,...s.lines.map(l=>l.ans?l.ans.why||l.ans.ref.join():'')]})()`);
ok('the statement and the switch reached the phone',(await get(ph))?.length===4&&await ph.T('BM.on()'),await get(ph));
await ph.T(`BM.answer('bs-t',[['l1',{why:'pers'}],['l3',{ref:['exp:x'],fee:{amt:1}}]])`);await pc.T(`(async()=>{await BM.answer('bs-t',[['l2',{why:'draw'}],['l3',{why:'tax'}]]);const s=await DB.get('bank','bs-t');s.close=71;await putO('bank',s)})()`);
for(const p of [ph,pc,ph,pc])await go(p);const A=await get(pc),B=await get(ph);
ok('answers from both devices are kept, and both devices agree',JSON.stringify(A)===JSON.stringify(B)&&A[0]===71&&A[1]==='pers'&&A[2]==='draw',[A,B]);
const l3=await pc.T(`(async()=>(await DB.get('bank','bs-t')).lines[2].ans)()`);ok('the same line answered on both: one whole answer, not half of each',!!l3.why!==!!l3.ref&&!(l3.why&&l3.fee),l3);
await ph.T(`delO('bank','bs-t')`);for(const p of [ph,pc])await go(p);ok('a statement deleted on the phone is gone on the PC',!(await pc.T(`DB.get('bank','bs-t')`)));
await done(b);
