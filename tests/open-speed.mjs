// Reopening the app is fast (Jacob 2027-01-02: 2.5 s of white screen with an inspection open). Checks what is read before the first screen, not time:
// an opening screen shows at once, and no start reads every inspection, photo or settings record before the app is on screen.
// Also: records with missing parts are filled in when they are read (that used to be a check of every inspection at each start).
// Run: node build-beta.mjs && node tests/open-speed.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async size=>{const p=await open(size),t=(c,n,i)=>ok(c,size+': '+n,i),T=p.T;
  await p.addInitScript(()=>{window.__rd=[];window.__sh=null;const P=IDBObjectStore.prototype;
    for(const k of ['getAll','openCursor']){const f=P[k];P[k]=function(r,...a){if(!document.querySelector('#app main'))__rd.push([this.name,k,r&&typeof r==='object'?String(r.lower||'')+'..'+String(r.upper||''):r?String(r):'ALL']);return f.call(this,r,...a)}}
    new MutationObserver((m,o)=>{const e=document.querySelector('#app .opmid');if(e&&document.getElementById('optxt')){__sh={bar:!!document.querySelector('.opbar'),early:typeof window.__T==='undefined'};o.disconnect()}}).observe(document,{childList:true,subtree:true})});
  const sec=`(async()=>{S.insp=await DB.get('inspections','demo-insp-2');S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.sec=1;S.view='sec';await render();PLACE.save()})()`;
  await T(sec);await p.reload();await p.ready();
  t(await T(`S.view==='sec'&&S.insp.id==='demo-insp-2'&&S.sec===1`),'reopens in the section that was open',await T('S.view'));
  const sh=await p.evaluate(()=>__sh);t(!!sh&&sh.bar&&sh.early,'an opening screen is there before the app itself starts',JSON.stringify(sh));
  t(await p.locator('.opening').count()===0,'the opening screen is gone once the app is open');
  const bad=(await p.evaluate(()=>__rd)).filter(([s,,r])=>['inspections','photos','bin','thumbs'].includes(s)||(s==='settings'&&!/^_(shot|ih)-/.test(r)));
  t(!bad.length,'nothing big is read before the first screen',JSON.stringify(bad));
  /* damaged records */
  await T(`(async()=>{await DB.run('inspections','readwrite',o=>{o.put({id:'osp-1'});return o.put({id:'osp-2',info:{address:'1 Broken St'},sections:[{id:'s1',name:'Roof'}],createdAt:5})});await DB.run('templates','readwrite',o=>o.put({id:'osp-t',name:'Broken template'}))})()`);
  t(await T(`(async()=>{const a=await DB.get('inspections','osp-1'),b=(await DB.all('inspections')).find(x=>x.id==='osp-2'),c=await DB.get('templates','osp-t'),d=(await DB.view('templates')).find(x=>x.id==='osp-t');
    return Array.isArray(a.sections)&&Array.isArray(a.library)&&!!a.info&&a.updatedAt>0&&Array.isArray(b.sections[0].items)&&b.updatedAt===5&&Array.isArray(c.sections)&&Array.isArray(d.sections)})()`),'missing parts are filled in when a record is read');
  t(await T(`(async()=>{const i=await DB.get('inspections','demo-insp-2'),d=Object.getOwnPropertyDescriptor(i,'library');return !!d&&Array.isArray(i.library)&&i.library.length>0})()`),'a normal inspection keeps its template copy');
  for(const v of ['home','templates','sched'])await p.show(v);
  await T(`(async()=>{S.insp=await DB.get('inspections','osp-2');S.stack=[{view:'home',sec:0}];S.sec=0;S.view='sec';await render()})()`);t(await p.locator('#app main').count()===1,'a damaged inspection opens');
  if(process.env.SHOTS){/* hold the big script back: what he sees while the app opens */
    await T(sec);const q=await p.context().newPage();await q.route('**/beta/',async r=>{const res=await r.fetch(),h=await res.text();r.fulfill({response:res,body:h.slice(0,h.indexOf('</script>',h.indexOf('data-opening'))+9)})});
    await q.goto(p.url());await q.waitForTimeout(300);await q.screenshot({path:`${process.env.SHOTS}/opening-${size}.png`});await q.close();
    await p.reload();await p.ready();await p.shot('reopened')}
}));
await done();
