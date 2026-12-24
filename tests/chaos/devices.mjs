// Four devices share one (fake) Google Drive with the big and weird fake data, and everything that can go wrong does: edits of the same
// job and inspection on several devices, deletes while someone else edits, no signal, cut connections, a clock that is wrong, the app
// closed in the middle of a sync. At the end every device must hold the same data and nothing typed may be missing.
// Usage: node tests/chaos/devices.mjs [rounds] [seed]
import {serve,Drive,device,sleep,rng} from './lib.mjs';import {bigData} from './data.mjs';
const srv=await serve(),N=+process.argv[2]||150,SEED=+process.argv[3]||5,drive=new Drive(0),bad=[];const ok=(n,c,i)=>{console.log((c?'  ✓ ':'  ✗ ')+n+(c||i===undefined?'':' '+JSON.stringify(i).slice(0,700)));if(!c)bad.push(n)},log=(...a)=>console.log(new Date().toISOString().slice(14,19),...a);
/* the first phone holds the big fake data; the others start empty and get it from Drive, like real new devices */
const ph=await bigData(srv,'phone',{drive}),M=3e5,HR=36e5;
const [tab,ph2,pc]=await Promise.all([['tablet',{size:'tablet',who:'demo-ins-1',skew:-20*M}],['phone2',{size:'phone',who:'demo-ins-2'}],['pc',{size:'pc',who:'demo-ins-1',ls:{allinsp:'1'},skew:3*HR}]].map(([l,o])=>device(srv,l,{...o,drive})));
const L=[ph,tab,ph2,pc];for(const d of L)await d.google();
const sync=async d=>{const e=await d.sync();if(e)d.last=e;return e};
let t=Date.now();let e=await sync(ph);log('phone sent everything',Date.now()-t,'ms',drive.f.size,'files',e);for(const d of [tab,ph2,pc]){t=Date.now();e=await sync(d);log(d.label,'got everything',Date.now()-t,'ms',e)}
const cnt=d=>d.T(`(async()=>{const o={};for(const s of ['jobs','clients','realtors','quotes','expenses','inspections'])o[s]=(await DB.all(s)).filter(x=>!x.example).length;return o})()`);
const c0=await cnt(ph);for(const d of [tab,ph2,pc]){const c=await cnt(d);ok(d.label+' has all office data',['jobs','clients','realtors','quotes','expenses'].every(s=>c[s]===c0[s]),[c0,c])}
/* ---- 1. one change at a time, with clocks that are wrong (tablet 100 min slow, PC 3 hours fast) ---- */
const I=`(await DB.all('inspections')).filter(x=>x.id.startsWith('sim-insp')&&x.owner==='demo-ins-1').map(x=>x.id).sort()`,iid=await ph.T(`(async()=>${I}[3])()`),jid='sim-job-2390';
const edI=(d,js,id=iid)=>d.T(`(async()=>{const i=await DB.get('inspections','${id}');if(!i)return 'gone';${js};i.updatedAt=Date.now();await DB.put('inspections',i)})()`),edJ=(d,js,id=jid)=>d.T(`(async()=>{const j=await DB.get('jobs','${id}');if(!j)return 'gone';${js};await putO('jobs',j)})()`);
const gI=(d,js,id=iid)=>d.T(`(async()=>{const i=await DB.get('inspections','${id}');return i&&(${js})})()`),all=async(n=2)=>{for(let k=0;k<n;k++)for(const d of L)await sync(d)};
await edI(pc,`i.sections[0].items[0].notes='pc first'`);await sync(pc);await sync(tab);await sync(ph);await edI(tab,`i.sections[1].items[0].notes='tablet later, slow clock'`);await sync(tab);await all();
for(const d of [ph,tab,pc])ok('inspection note typed on a device with a slow clock is kept on '+d.label,await gI(d,`i.sections[1].items[0].notes`)==='tablet later, slow clock',await gI(d,`[i.sections[1].items[0].notes,i._u,i._base]`));
await edJ(pc,`j.notes='pc'`);await all(2);await edJ(tab,`j.notes='tablet later'`);await all();for(const d of L)ok('job note typed later on the slow clock is kept on '+d.label,await d.T(`DB.get('jobs','${jid}').then(j=>j.notes)`)==='tablet later');
for(const [s,id] of [['jobs','sim-job-2391'],['clients','sim-cl-5'],['quotes','sim-q-9']]){await pc.T(`(async()=>{const r=await DB.get('${s}','${id}');r.note='x';await putO('${s}',r)})()`);await all(2);await tab.T(`delO('${s}','${id}')`);await all();for(const d of L)ok(`${s} deleted on the slow clock stays deleted on ${d.label}`,!(await d.T(`DB.get('${s}','${id}').then(x=>!!x)`)))}
const did=await ph.T(`(async()=>${I}[5])()`);await edI(pc,`i.notes='pc'`,did);await all(2);await tab.T(`DB.del('inspections','${did}')`);await all();for(const d of [ph,tab,pc])ok('inspection deleted on the slow clock stays deleted on '+d.label,!(await d.T(`DB.get('inspections','${did}').then(x=>!!x)`)));
await pc.T(`(async()=>{OFF.address='1 Pc St';await saveOff()})()`);await all(2);await tab.T(`(async()=>{OFF.address='2 Tablet St';await saveOff()})()`);await all();for(const d of L)ok('office setting changed later on the slow clock reaches '+d.label,await d.T('OFF.address')==='2 Tablet St',await d.T('OFF.address'));
await pc.T(`(async()=>{const t=await DB.get('templates','tpl-standard');t.sections[0].name='From PC';await DB.put('templates',t)})()`);await all(2);await tab.T(`(async()=>{const t=await DB.get('templates','tpl-standard');t.sections[0].name='From tablet';await DB.put('templates',t)})()`);await all();for(const d of L)ok('template changed later on the slow clock reaches '+d.label,await d.T(`DB.get('templates','tpl-standard').then(t=>t.sections[0].name)`)==='From tablet');
/* ---- 2. storm: random work on all devices, bad signal, app closed during a sync ---- */
const r=rng(SEED),jobs=Array.from({length:12},(_,k)=>'sim-job-'+(2400+k)),insps=(await ph.T(`(async()=>${I})()`)).filter(x=>x!==iid&&x!==did).slice(6,12),marks=[],gone=new Set();
/* deleted on the fast PC, put back from Recently deleted on the slow tablet */
await all(1);await pc.T(`delO('jobs','sim-job-2393')`);await all();await tab.T(`BIN.restore('jobs/sim-job-2393')`);await all();for(const d of L)ok('job put back from Recently deleted is back on '+d.label,await d.T(`DB.get('jobs','sim-job-2393').then(x=>!!x&&!('_un' in x))`));
log('storm',N,'rounds');for(let k=0;k<N;k++){const d=L[r(4)],m='m'+k+'-'+d.label,j=jobs[r(jobs.length)],i=insps[r(insps.length)];d.at='storm '+k;
  const sig=r(10);drive.down=sig===0?'cut':sig===1?1:0;let cut=r(8)===0?r(6)+1:0;drive.hook=cut?async()=>{if(cut&&!--cut){drive.down='cut'}}:null;
  try{const w=r(11);
    if(w<3){if(await edJ(d,`j.pay=j.pay||{};j.pay.more=[...(j.pay.more||[]),{id:'${m}',kind:'pay',amt:1,date:today()}]`,j)!=='gone')marks.push(['pay',j,m])}
    else if(w===3)await edJ(d,`j.date=dDay(${r(40)});j.start='${8+r(9)}:00'.padStart(5,'0');j.insp='demo-ins-${1+r(2)}'`,j);
    else if(w<7&&d!==ph2){const s=r(5),x=r(3);if(await edI(d,`const s=i.sections[${s}],it=s&&s.items[${x}];if(!it)return 'gone';(it.picked=it.picked||[]).push({id:'${m}',text:'${m}',color:'',hl:''})`,i)!=='gone')marks.push(['cmt',i,m])}
    else if(w===7&&d!==ph2){if(await edI(d,`if(!i.sections.length)return 'gone';const n=newSection(i.sections[0],'Room ${m}');i.sections.push(n)`,i)!=='gone')marks.push(['room',i,'Room '+m])}
    else if(w===8)await d.T(`(async()=>{const j=newJob(dDay(${r(20)}));Object.assign(j,{id:'new-${m}',address:'${m} New St'});await putO('jobs',j)})()`).then(()=>marks.push(['job','new-'+m]));
    else if(w===9&&r(3)===0){await d.T(`delO('jobs','${j}')`);gone.add(j)}
    else if(w===10)await d.T(`(async()=>{await putO('expenses',{id:'ex-${m}',date:today(),cat:'supplies',amt:${k}+.5,note:'${m}',createdAt:Date.now()})})()`).then(()=>marks.push(['exp','ex-'+m]));
    if(r(3)){if(r(9)===0){const s=sync(d).catch(()=>{});await sleep(r(250));d.at='closed during a sync, storm '+k;await d.boot(true);await d.google();await s}else await sync(d)}}catch(x){if(!/navigation|destroyed|closed/.test(x.message))bad.push('storm '+k+': '+x.message.split('\n')[0]),console.log('  ✗ storm',k,d.label,x.message.split('\n').slice(0,2).join(' '))}}
drive.down=0;drive.hook=null;log('storm over, everything syncs');for(const d of L)await d.T(`SGUARD.resume&&SGUARD.resume();localSet('greq','');0`);await all(4);for(const d of L){const e=await sync(d);ok(d.label+' syncs without a problem',!e,e)}
const lost=[];for(const [w,id,m] of marks)for(const d of L){if((w==='cmt'||w==='room')&&d===ph2)continue;
  const v=await d.T(w==='pay'?`DB.get('jobs','${id}').then(j=>j?((j.pay||{}).more||[]).some(x=>x.id==='${m}'):'deleted')`:w==='cmt'?`DB.get('inspections','${id}').then(i=>!!i&&i.sections.some(s=>s.items.some(x=>(x.picked||[]).some(p=>p.id==='${m}'))))`:w==='room'?`DB.get('inspections','${id}').then(i=>!!i&&i.sections.some(s=>s.name==='${m}'))`:`DB.get('${w==='job'?'jobs':'expenses'}','${id}').then(x=>!!x)`);
  if(v!==true&&!(v==='deleted'&&gone.has(id)))lost.push([d.label,w,id,m,v])}
ok(`all ${marks.length} payments, comments, rooms, jobs and expenses are on every device`,!lost.length,lost);
for(const s of ['jobs','clients','realtors','quotes','expenses','templates','inspections']){const h=[];for(const d of L){if(s==='inspections'&&d===ph2)continue;h.push([d.label,await d.T(`(async()=>{const o={};for(const x of await DB.all('${s}'))if(!x.example&&x._u!==1&&${s==='inspections'?`x.owner==='demo-ins-1'&&x.id.startsWith('sim')`:'!String(x.id).startsWith("_")'}){const c=OM.core(x);for(const k of ['_base','_by','updatedAt','calDirty','ev','_ev','cal'])delete c[k];o[x.id]=LIB.fp(stab(c))}return o})()`)])}
  const dif=[];for(const [l,o] of h.slice(1))for(const id of new Set([...Object.keys(o),...Object.keys(h[0][1])]))if(o[id]!==h[0][1][id])dif.push([l,id,o[id]?h[0][1][id]?'different':'not on phone':'missing']);ok(`${s}: the same on every device (${Object.keys(h[0][1]).length})`,!dif.length,[dif.length,dif.slice(0,8)])}
ok('no doubled files in Drive',new Set([...drive.f.values()].map(x=>x.name)).size===drive.f.size,drive.f.size);
const q0=drive.reqs;await all(1);log('one more sync with nothing new:',drive.reqs-q0,'requests for 4 devices');
for(const d of L)for(const x of new Set(d.errs.map(e=>e.at+': '+e.m+' '+(e.st||''))))ok('no errors on '+d.label,false,x);for(const x of new Set(drive.errs))ok('fake Drive',false,x);
for(const d of L)await d.close().catch(()=>{});srv.close();console.log(bad.length?bad.length+' problem(s)':'all passed');process.exit(bad.length?1:0);
