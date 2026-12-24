// Opens every screen, every weird record and every section with the big and the weird fake data, at each size. See README.md here.
import {serve,device,BAD,sleep} from './lib.mjs';import {bigData} from './data.mjs';
const srv=await serve(),F=new Map(),add=(d,at,m)=>{const k=d+'|'+at.replace(/[0-9]+/g,'#')+'|'+m;if(!F.has(k)){F.set(k,1);console.log('  ✗',d,'·',at,'·',m)}};
const VIEWS=['sched','home','new','crm','quotes','qtrack','books','aulog','wreq','expenses','chlog','route','rcptset','admin','offset','pricing','repset','agrset','agprev','cimp','templates','cmtlib','menu','bin','reports','errlog','devices','sync'];
const run=async label=>{const D=await bigData(srv,label),slow=[];
  const see=async(at,code)=>{D.at=at;const n=D.errs.length,t=Date.now();try{await D.T(code)}catch(e){add(label,at,'THREW '+e.message.split('\n').slice(0,3).join(' '))}const ms=Date.now()-t;if(ms>2500)slow.push([at,ms]);await sleep(60);
    for(const m of await D.p.evaluate(BAD))add(label,at,m);for(const e of D.errs.slice(n))add(label,at,e.m+' '+(e.st||''));if(await D.p.evaluate(()=>window.__xss)){add(label,at,'CODE IN A NAME RAN');await D.p.evaluate(()=>{window.__xss=0})}await D.T(`document.querySelectorAll('.overlay:not([data-lock])').forEach(x=>x.remove());0`)};
  await D.T(`ask=async()=>true;0`);const R=c=>`(async()=>{S.stack=[{view:'home',sec:0}];${c};await render()})()`;
  for(const v of VIEWS)await see(v,R(`S.view='${v}'`));
  for(const v of ['today','day3','week','month','list'])for(const o of [0,2,10,400])await see('schedule '+v+' +'+o,R(`S.view='sched';{const C=calInit();C.mode='${v}';C.day=dDay(${o})}`));
  for(const g of await D.T(`mgVis().map(g=>g.k)`))await see('more '+g,R(`S.mg='${g}';S.view='mgrp'`));
  const ids=(s,p='sim-weird')=>D.T(`(async()=>(await DB.all('${s}')).map(x=>x.id).filter(x=>x.startsWith('${p}')))()`);
  for(const id of await ids('jobs')){if(/busy-(?!0$)|off|work/.test(id))continue;const open=`S.job=JSON.parse(JSON.stringify(await DB.get('jobs','${id}')));S.jobNew=false;S.jobDirty=false`;await see('job '+id,R(open+`;S.view='job'`));await see('receipt '+id,R(open+`;S.rcptBill='main';S.view='receipt'`))}
  for(const id of await ids('quotes'))await see('quote '+id,R(`S.quote=JSON.parse(JSON.stringify(await DB.get('quotes','${id}')));S.view='quote'`));
  for(const s of ['clients','realtors'])for(const id of await ids(s))await see(s+' '+id,R(`S.contact={k:'${s}',r:{...(await DB.get('${s}','${id}'))}};S.contactNew=false;S.view='contact'`));
  for(const id of [...await ids('inspections'),'sim-insp-2399','sim-insp-2398']){if(!(await D.T(`DB.get('inspections','${id}').then(x=>!!x)`)))continue;await see('inspection '+id,R(`S.insp=await DB.get('inspections','${id}');S.view='insp'`));
    const n=await D.T(`S.insp.sections.length`);for(let k=0;k<n;k++)await see(id+' section '+k,R(`S.sec=${k};S.view='sec'`));for(const v of ['info','report','proof','ihist','docs','agree'])await see(id+' '+v,R(`S.view='${v}';`)+(v==='proof'?`.then(()=>S.pfP)`:''));
    await see(id+' Word report',`(async()=>{saveBlob=async(n,b)=>{if(!b.size)throw new Error('empty file')};await exportWord(S.insp)})()`);await see(id+' PDF pages',`(async()=>{const r=await pdfHTML(S.insp);if(/undefined|\\bNaN\\b|<script>window/.test(r.html))throw new Error('bad text in PDF: '+r.html.match(/.{60}(undefined|\\bNaN\\b|<script>window).{40}/s)[0])})()`)}
  for(const id of await D.T(`(async()=>(await DB.all('templates')).map(x=>x.id))()`))await see('template '+id,R(`S.tpl=JSON.parse(JSON.stringify(await DB.get('templates','${id}')));S.view='tpl'`));
  const L=(await D.T(`ERRLOG.get().map(e=>e.w+': '+e.m.slice(0,300))`));for(const m of new Set(L))add(label,'error log',m);
  console.log(label,'done. Slow screens:',slow.map(x=>x.join(' ')+' ms').join(', ')||'none');await D.close()};
await Promise.all((process.argv[2]||'phone,tablet,pc').split(',').map(run));srv.close();console.log(F.size?F.size+' finding(s)':'nothing found');process.exit(F.size?1:0);
