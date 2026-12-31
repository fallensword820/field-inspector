// Month view: every row is full. The blank spaces at the bottom show the first days of the next month, with their jobs.
// Run: node build-beta.mjs && node tests/month-days.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
for(const size of ['phone','tablet','pc']){const p=await open(size);
  await p.T(`(async()=>{const j=(await DB.all('jobs')).find(x=>isJob(x)&&!x.hold&&x.status!=='cancelled'&&x.id!=='tp-1');window.__id=j.id;j.date='2027-02-03';j.start='09:00';await putO('jobs',j)})()`);
  const month=async(d)=>{await p.T(`(async()=>{S.cal=null;const C=calInit();C.mode='month';C.day='${d}';S.stack=[{view:'home',sec:0}];S.view='sched';await render()})()`);
    return p.evaluate(()=>[...document.querySelectorAll('.mday')].map(x=>x.dataset.d+(x.classList.contains('out')?' out':'')))};
  let l=await month('2027-01-07');
  ok(l.length===42&&l[36]==='2027-02-01 out'&&l[41]==='2027-02-06 out',size+': January 2027 ends with February 1 to 6',l.slice(35).join());
  ok(await p.locator('.mday[data-d="2027-02-03"] .evb').count()===1,size+': a job on one of those days shows');
  await p.shot('january-'+size,'.mgrid');
  await p.locator('.mday[data-d="2027-02-03"]').click();await p.waitForTimeout(400);
  ok(await p.T('S.cal.day')==='2027-02-03'&&/February 2027/.test(await p.locator('#calhead').innerText()),size+': tapping one opens that day in its own month');
  if(size==='phone'){const wrong=[];for(let m=0;m<36;m++){const d=new Date(2026,m,1),k=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;l=await month(k+'-01');
      const inM=l.filter(x=>x.startsWith(k)).length,last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();
      if(l.length%7||inM!==last||new Set(l).size!==l.length||l.length===42&&l.slice(35).every(x=>x.endsWith('out')))wrong.push(k+':'+l.length)}
    ok(!wrong.length,'36 months: full rows, every day once, no extra sixth row',wrong.join())}
  await p.context().close()}
await done();
