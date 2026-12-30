// Two inspectors on one inspection (SHR in src/app/03d-shared-inspection.js, Jacob 2026-12-26). A phone and a tablet share a fake Google Drive;
// nothing touches real Google. With signal, at the same moment, with no signal by file (both ways, twice), and then back online.
// Run: node build-beta.mjs && node tests/shared-inspection.mjs   (SHOTS=<folder> also saves phone, tablet and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const LAT=5,SHOTS=process.env.SHOTS||'',ROOT=path.resolve('docs'),PORT=8821,R={errors:[]};
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.css':'text/css','.wasm':'application/wasm'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
/* ---------- Fake Google Drive (appDataFolder), kept in this process ---------- */
class Drive{constructor(){this.f=new Map();this.n=0;this.req={list:0,up:0,down:0,del:0,other:0};this.bytesUp=0;this.bytesDown=0}
  add(name,props,body,t){const id='f'+(++this.n);const b=body||Buffer.alloc(0);this.f.set(id,{id,name,props:props||{},body:b,sha:crypto.createHash('sha256').update(b).digest('hex'),t:t||Date.now()});return id}
  async handle(route){const q=route.request(),u=new URL(q.url()),m=q.method(),p=u.pathname;if(LAT)await sleep(LAT);
    if(this.hook)await this.hook(m,p,(this.f.get(p.split('/').pop())||{}).name||'');
    const json=(o,st=200)=>route.fulfill({status:st,contentType:'application/json',body:JSON.stringify(o)});
    try{
      if(p.startsWith('/upload/drive/v3/files')){this.req.up++;const buf=q.postDataBuffer()||Buffer.alloc(0);this.bytesUp+=buf.length;
        const B='--'+((q.headers()['content-type']||'').match(/boundary=([^;]+)/)||[])[1];
        const i1=buf.indexOf('\r\n\r\n')+4,i2=buf.indexOf('\r\n'+B,i1),meta=JSON.parse(buf.slice(i1,i2).toString());
        const i3=buf.indexOf('\r\n\r\n',i2+2)+4,i4=buf.lastIndexOf('\r\n'+B+'--'),body=buf.slice(i3,i4);
        const fid=p.split('/')[5];let id=fid;
        if(fid&&this.f.has(fid)){const x=this.f.get(fid);Object.assign(x,{props:meta.appProperties||x.props,body,sha:crypto.createHash('sha256').update(body).digest('hex'),t:Date.now()})}
        else id=this.add(meta.name,meta.appProperties,body);
        return json({id,sha256Checksum:this.f.get(id).sha})}
      if(p==='/drive/v3/files'&&m==='GET'){this.req.list++;
        if(u.searchParams.get('spaces')!=='appDataFolder')return json({files:[]});
        const qq=u.searchParams.get('q')||'',mt=(qq.match(/modifiedTime > '([^']+)'/)||[])[1],since=mt?Date.parse(mt):0;
        const all=[...this.f.values()].filter(x=>x.t>since),st=+(u.searchParams.get('pageToken')||0),ps=+(u.searchParams.get('pageSize')||100);
        const page=all.slice(st,st+ps).map(x=>({id:x.id,name:x.name,appProperties:x.props,sha256Checksum:x.sha}));
        return json({files:page,...(st+ps<all.length?{nextPageToken:String(st+ps)}:{})})}
      const mm=p.match(/^\/drive\/v3\/files\/([^/]+)$/);
      if(mm){const x=this.f.get(mm[1]);
        if(m==='DELETE'){this.req.del++;this.f.delete(mm[1]);return route.fulfill({status:204,body:''})}
        if(!x)return json({error:{message:'File not found',errors:[{reason:'notFound'}]}},404);
        if(u.searchParams.get('alt')==='media'){this.req.down++;this.bytesDown+=x.body.length;return route.fulfill({status:200,contentType:'application/octet-stream',body:x.body})}
        this.req.other++;return json({id:x.id,sha256Checksum:x.sha,appProperties:x.props})}
      this.req.other++;
      if(p.startsWith('/calendar/')&&m==='POST')return json({id:'c'+(++this.n)});
      if(p.startsWith('/calendar/'))return json(p.endsWith('/primary')?{id:'test@example.com'}:{items:[]});
      return json({})}catch(e){R.errors.push('fake Drive: '+e.message);return json({error:{message:e.message}},500)}}
  total(){return Object.values(this.req).reduce((a,b)=>a+b,0)}}



async function open(b,vp,touch,drive,label){const ctx=await b.newContext({viewport:vp,acceptDownloads:true,deviceScaleFactor:SHOTS?2:1,timezoneId:'America/Indiana/Indianapolis',...(touch?{hasTouch:true,isMobile:true}:{})});
  await ctx.addInitScript(h=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1')},PIN);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>new URL(r.request().url()).hostname==='www.googleapis.com'?drive.handle(r):r.abort());
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.on('pageerror',e=>R.errors.push(label+' page error: '+e.message));
  await p.goto(`http://localhost:${PORT}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});p.T=s=>p.evaluate(s=>window.__T(s),s);
  for(let k=0;k<120;k++){if(await p.T(`(async()=>!!(await DB.get('inspections','demo-insp-2'))&&!!document.querySelector('main'))()`))break;await sleep(250)}await sleep(1500);
  /* syncs run only when the test says so */
  await p.T(`ask=async()=>true;localSet('ogon','1');localSet('oacct','test@example.com');{const tk=JSON.stringify({t:'fake-token',exp:Date.now()+864e5});localSet('otok',tk);localSet('gtok',tk)}localSet('isync','1');localSet('net_photo','any');clearTimeout(OS.timer);clearTimeout(Sync.timer);OS.soon=()=>{};Sync.soon=()=>{};0`);
  return p}
const ok=(n,c,i)=>{console.log((c?'  ✓ ':'  ✗ ')+n+(c||i===undefined?'':' '+JSON.stringify(i)));if(!c)R.errors.push(n)};

const drive=new Drive(),b=await chromium.launch();
const [tb,ph]=await Promise.all([open(b,{width:912,height:1368},true,drive,'tablet'),open(b,{width:412,height:860},true,drive,'phone')]);
for(const p of [ph,tb])await p.T(`OS.qwait=async()=>{};0`);   // no 2-second wait for the office sync before each inspection sync
await ph.T(`localSet('devname','phone')`);await tb.T(`localSet('devname','Surface');localSet('myinsp','demo-ins-2')`);
/* the app checks by itself every 30 seconds: wait for that one first, or Sync.run() returns at once and only queues another */
const sy=async p=>{const e=await p.T(`(async()=>{for(let k=0;k<100&&Sync.running;k++)await new Promise(r=>setTimeout(r,100));(await IDX.get('_gidx')).t=1;await Sync.run();return Sync.state==='error'?Sync.msg:''})()`);if(e)R.errors.push('sync: '+e)};
const go=p=>p.T(`(async()=>{(await IDX.get('_oidx')).t=1;await OS.run();return OS.err})()`);
const mk=(p,id,x='')=>p.T(`(async()=>{const t=(await DB.all('templates')).find(x=>x.id==='tpl-standard');await DB.put('inspections',{id:'${id}',owner:OWN.me(),templateName:t.name,library:t.sections,notes:'',info:{address:'9 Elm',date:today(),inspector:'Alex Carter'},sections:t.sections.slice(0,4).map(s=>newSection(s)),createdAt:Date.now(),updatedAt:Date.now()${x}})})()`);
const ed=(p,id,js)=>p.T(`(async()=>{const sc=S.insp&&S.insp.id==='${id}',i=sc?S.insp:await DB.get('inspections','${id}'),n=(s,k,v)=>{i.sections[s].items[k].notes=v};${js};if(sc)return saveInsp();i.updatedAt=Date.now();await DB.put('inspections',i)})()`);
const g=(p,id,js)=>p.T(`(async()=>{const i=await DB.get('inspections','${id}');if(!i)return null;const n=(s,k)=>i.sections[s].items[k].notes||'';return ${js}})()`);
const pic=(p,pid,id)=>p.T(`(async()=>{const c=document.createElement('canvas');c.width=c.height=50;await DB.put('photos',{id:'${pid}',inspectionId:'${id}',blob:await new Promise(r=>c.toBlob(r,'image/jpeg'))})})()`);
const has=(p,pid)=>p.T(`(async()=>!!((await DB.get('photos','${pid}'))||{}).blob)()`);
const eq=(a,z)=>JSON.stringify(a)===JSON.stringify(z);
const openI=(p,id)=>p.T(`(async()=>{document.querySelectorAll('.overlay').forEach(x=>x.remove());S.insp=await DB.get('inspections','${id}');S.stack=[{view:'home',sec:0}];S.view='insp';await render()})()`);
const both=async(id,js,want,name)=>{for(const [n,p] of [['phone',ph],['tablet',tb]]){const v=await g(p,id,js);ok(name+' ('+n+')',eq(v,want),v)}};
const shot=async(p,n)=>{if(!SHOTS)return;await p.waitForTimeout(400);await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.screenshot({path:SHOTS+'/'+n+'.png'})};
/* one device's file, carried to the other */
const file=async p=>{const [d]=await Promise.all([p.waitForEvent('download'),p.locator('[data-shr=send]').click()]);const f=path.join('/tmp','shr-'+Date.now()+'-'+d.suggestedFilename());await d.saveAs(f);return f};
const give=async(from,to,id,btn='ok')=>{await openI(from,id);const f=await file(from);await openI(to,id);await to.setInputFiles('#shrFile',f);await to.locator('.overlay .dialog').waitFor();const t=await to.locator('.overlay .dialog').innerText();if(btn)await to.locator(`.overlay [data-x=${btn}]`).click();return {f,t}};

console.log('Who gets it');
await ph.T(`(async()=>{const j=newJob(today());Object.assign(j,{id:'sj1',address:'9 Elm',client:{name:'Ann'},insp:'demo-ins-1',insps:['demo-ins-1','demo-ins-2'],inspectionId:'s1',services:[],createdAt:Date.now()});await putO('jobs',j)})()`);
await mk(ph,'s1',",jobId:'sj1'");await mk(ph,'solo');await sy(ph);await go(ph);await sy(tb);ok('not on the tablet before the job is known',await g(tb,'s1','1')===null);
await go(tb);await sy(tb);ok('second inspector on the job: comes down by itself',await g(tb,'s1','1')===1);ok('the other inspector\'s own one stays in Google Drive',await g(tb,'solo','1')===null);
await mk(ph,'s2',",team:['demo-ins-1','demo-ins-2']");await sy(ph);await sy(tb);ok('no job, second inspector on the inspection: comes down too',await g(tb,'s2','1')===1);

console.log('Same moment');
for(const [k,later] of ['phone','tablet'].entries()){await sy(ph);await sy(tb);const A=()=>ed(ph,'s1',`n(0,${k},'phone ${k}')`),Z=()=>ed(tb,'s1',`n(3,${k},'tablet ${k}')`);
  if(later==='phone'){await Z();await sleep(15);await A()}else{await A();await sleep(15);await Z()}
  /* the phone sends everything after the tablet read the list */
  let once=true;drive.hook=async(m,p,n)=>{if(once&&n==='inspections/s1'){once=false;await sy(ph)}};await sy(tb);drive.hook=null;await sy(ph);await sy(tb);
  await both('s1',`[n(0,${k}),n(3,${k})]`,['phone '+k,'tablet '+k],'sent while the other was about to send, '+later+' changed last')}
for(const [k,later] of ['phone','tablet'].entries()){await sy(ph);await sy(tb);const A=()=>ed(ph,'s1',`n(1,${k},'phone u${k}')`),Z=()=>ed(tb,'s1',`n(2,${k},'tablet u${k}')`);
  if(later==='phone'){await Z();await sleep(15);await A()}else{await A();await sleep(15);await Z()}
  /* the phone sends after the tablet's last look, so the tablet overwrites it */
  let once=true;drive.hook=async(m,p,n)=>{if(once&&m==='PATCH'&&n==='inspections/s1'){once=false;await sy(ph)}};await sy(tb);drive.hook=null;ok('  overwritten in Drive',!once);
  await sy(ph);await sy(tb);await sy(ph);
  await both('s1',`[n(1,${k}),n(2,${k}),(i.mergeFlags||[]).length]`,['phone u'+k,'tablet u'+k,0],'overwritten upload is brought back, '+later+' changed last')}

console.log('Coming from the version before this');
await sy(ph);await sy(tb);await sy(ph);{const x=[...drive.f.values()].find(f=>f.name==='inspections/s1'),z=x.body[0]===0x1f,j=JSON.parse(z?await ph.evaluate(async b=>window.__T(`PACK.text(new Blob([new Uint8Array(${JSON.stringify(b)})]))`),[...x.body]):x.body);delete j._anc;delete j._ancU;x.body=Buffer.from(JSON.stringify(j));x.sha=crypto.createHash('sha256').update(x.body).digest('hex')}
for(const p of [ph,tb])await p.T(`(async()=>{const o=await DB.get('settings','_ib-s1');await DB.put('settings',{id:o.id,d:o.d},true)})()`);
await ed(ph,'s1',`n(3,2,'old1')`);await sy(ph);await sy(tb);await ed(tb,'s1',`n(3,3,'old2')`);await sy(tb);await sy(ph);await ed(ph,'s1',`n(3,2,'old3')`);await ed(tb,'s1',`n(2,4,'old4')`);await sy(ph);await sy(tb);await sy(ph);
await both('s1',`[n(3,2),n(3,3),n(2,4),(i.mergeFlags||[]).length]`,['old3','old2','old4',0],'first syncs after the update');

console.log('While it is open');
await openI(tb,'s1');await ed(ph,'s1',`n(0,3,'live')`);await sy(ph);/* the app's own 30-second check may be running just then */
for(let k=0;k<5&&await tb.T(`S.insp.sections[0].items[3].notes`)!=='live';k++){await tb.T(`(async()=>{(await IDX.get('_gidx')).t=1;await SHR.tick()})()`);await sleep(300)}ok('the open copy picks up a change by itself',await tb.T(`S.insp.sections[0].items[3].notes`)==='live');
ok('a shared inspection is marked live',await tb.T(`SHR.live()`)===true);

console.log('No signal, by file');
await sy(ph);await sy(tb);const sent=()=>[...drive.f.values()].find(x=>x.name==='inspections/s1').props.u,up0=sent();
await pic(ph,'fA','s1');await pic(tb,'fB','s1');
await ed(ph,'s1',`n(0,4,'J1');n(1,2,'J1b');i.sections[2].items[0].photos=['fA']`);await ed(tb,'s1',`n(3,4,'T1');n(1,3,'T1b');i.sections[2].items[0].photos=['fB']`);
let r=await give(ph,tb,'s1','');await shot(tb,'tablet-combined');ok('message says what came in',/Added/.test(r.t)&&/1 new photo/.test(r.t),r.t);await tb.locator('.overlay [data-x=ok]').click();
const V=`[n(0,4),n(1,2),n(1,3),n(3,4),[...i.sections[2].items[0].photos].sort(),(i.mergeFlags||[]).length]`,W=['J1','J1b','T1b','T1',['fA','fB'],0];
ok('tablet has both people\'s work',eq(await g(tb,'s1',V),W),await g(tb,'s1',V));ok('and the phone\'s photo',await has(tb,'fA'));
/* the phone keeps working, then the tablet's file comes back */
await ed(ph,'s1',`n(0,5,'J2')`);await ed(tb,'s1',`n(0,4,'J1 fixed on tablet');i.sections[2].items[0].photos=['fB']`);
await give(tb,ph,'s1');ok('sent back: phone has both, plus what it did since',eq(await g(ph,'s1',`[n(0,4),n(0,5),n(3,4),i.sections[2].items[0].photos]`),['J1 fixed on tablet','J2','T1',['fB']]),await g(ph,'s1',`[n(0,4),n(0,5),n(3,4),i.sections[2].items[0].photos]`));
/* a second trip the same way: a correction and a deleted photo must not come back */
await give(ph,tb,'s1');await ed(tb,'s1',`n(0,5,'J2 fixed')`);await ed(ph,'s1',`n(1,4,'J3')`);r=await give(ph,tb,'s1');
ok('second trip: nothing old comes back',eq(await g(tb,'s1',`[n(0,4),n(0,5),n(1,4),i.sections[2].items[0].photos,(i.mergeFlags||[]).length]`),['J1 fixed on tablet','J2 fixed','J3',['fB'],0]),await g(tb,'s1',`[n(0,4),n(0,5),n(1,4),i.sections[2].items[0].photos,(i.mergeFlags||[]).length]`));
await openI(tb,'s1');await tb.setInputFiles('#shrFile',r.f);await sleep(700);ok('the same file twice changes nothing',await tb.locator('.overlay').count()===0);
/* files that cross, and the same box changed on both */
await openI(ph,'s1');await openI(tb,'s1');await ed(ph,'s1',`n(2,1,'cross J');n(2,2,'same J')`);await sleep(15);await ed(tb,'s1',`n(2,3,'cross T');n(2,2,'same T')`);await openI(ph,'s1');await openI(tb,'s1');
const fp=await file(ph),ft=await file(tb);for(const [p,f] of [[ph,ft],[tb,fp]]){await p.setInputFiles('#shrFile',f);await p.locator('.overlay [data-x=ok]').click()}
for(const [n,p] of [['phone',ph],['tablet',tb]]){const v=await g(p,'s1',`[n(2,1),n(2,3),/^same/.test(n(2,2)),(i.mergeFlags||[]).length]`);ok('files that crossed: both kept, one spot to check ('+n+')',eq(v,['cross J','cross T',true,1]),v)}
await shot(tb,'tablet-check');
ok('nothing was sent to Google meanwhile',sent()===up0);

console.log('Back online');
await sy(ph);await sy(tb);await sy(ph);await both('s1',`[n(0,4),n(0,5),n(1,4),n(2,1),n(2,3),n(3,4),i.sections[2].items[0].photos]`,['J1 fixed on tablet','J2 fixed','J3','cross J','cross T','T1',['fB']],'after sync');
ok('both devices are the same',await g(ph,'s1','stab(SHR.strip({...i,mergeFlags:0,mergeFrom:0,cab:0,_by:0}))')===await g(tb,'s1','stab(SHR.strip({...i,mergeFlags:0,mergeFrom:0,cab:0,_by:0}))'));
{const v=await ph.T(`(async()=>(await IH.all()).filter(x=>/^s\\d/.test(x.conflictOf||'')).map(x=>x.id))()`);ok('no second version was made',!v.length,v)}

console.log('Started with no signal, never synced');
await mk(ph,'s3',",team:['demo-ins-1','demo-ins-2']");await ed(ph,'s3',`n(0,0,'J')`);await openI(ph,'s3');const f3=await file(ph);
await tb.T(`(async()=>{S.insp=null;S.stack=[];S.view='home';await render()})()`);await tb.setInputFiles('#importFile',f3);await tb.locator('.overlay [data-x=ok]').click();ok('opened from Home on the other device',await g(tb,'s3','n(0,0)')==='J');
await ed(tb,'s3',`n(1,0,'T')`);await ed(ph,'s3',`n(0,1,'J later')`);await sy(tb);await sy(ph);await sy(tb);await both('s3',`[n(0,0),n(0,1),n(1,0),(i.mergeFlags||[]).length]`,['J','J later','T',0],'both online later: combined');

console.log('40 random edits, synced and carried in random order');
let seed=11;const rnd=n=>{seed=(seed*1103515245+12345)%2147483648;return (seed>>8)%n};const last={};
for(let k=0;k<40;k++){const w=rnd(2),p=w?ph:tb,q=w?tb:ph,s=w?rnd(2):2+rnd(2),x=rnd(5);last[s+'.'+x]='r'+k;await ed(p,'s3',`n(${s},${x},'r${k}')`);const d=rnd(6);if(d<2)await sy(p);else if(d===2)await give(p,q,'s3')}
for(const p of [ph,tb,ph,tb])await sy(p);
const keys=Object.keys(last);await both('s3',`[${keys.map(k=>`n(${k.replace('.',',')})`).join(',')}]`,keys.map(k=>last[k]),'every last edit is there');

console.log('Screens');
for(const [p,n,w] of [[ph,'phone',412],[tb,'tablet',912]]){await openI(p,'s1');await p.evaluate(()=>{document.querySelector('#shrcard details').open=true;scrollTo(0,document.querySelector('#shrcard').getBoundingClientRect().top+scrollY-90)});await shot(p,n+'-card');
  ok(n+': fits the screen',await p.evaluate(w=>document.documentElement.scrollWidth<=w+1,w));ok(n+': names the other person',(await p.locator('[data-shr=send]').innerText())===(n==='phone'?'Send to Sam':'Send to Alex'))}
await openI(ph,'solo');
/* one person on two devices: phone for the exterior, computer for the interior */
await tb.T(`localSet('myinsp','demo-ins-1')`);await mk(ph,'one');await ed(ph,'one',`n(0,0,'ext')`);await pic(ph,'oA','one');await ed(ph,'one',`i.sections[0].items[0].photos=['oA']`);await openI(ph,'one');
ok('no hand-off button that locks the copy',await ph.locator('[data-a=ho-out]').count()===0&&await ph.locator('#solocard').count()===1);
await ph.evaluate(()=>{document.querySelector('#solocard details').open=true;scrollTo(0,document.querySelector('#solocard').getBoundingClientRect().top+scrollY-90)});await shot(ph,'phone-switch');
{const f=await file(ph);ok('the file is named after the device',/from phone/.test(f),f);await tb.T(`(async()=>{S.insp=null;S.stack=[];S.view='home';await render()})()`);await tb.setInputFiles('#importFile',f);await tb.locator('.overlay .dialog').waitFor();const t=await tb.locator('.overlay .dialog').innerText();ok('says it came from your phone',/from your phone, with 1 photo/.test(t),t);await shot(tb,'tablet-switch');await tb.locator('.overlay [data-x=ok]').click()}
await ed(tb,'one',`n(1,0,'int')`);await openI(ph,'one');await ed(ph,'one',`n(0,1,'late ext')`);{const r=await give(ph,tb,'one');ok('a late exterior note is combined',eq(await g(tb,'one',`[n(0,0),n(0,1),n(1,0)]`),['ext','late ext','int']));ok('talks about devices, not people',/both devices/.test(r.t),r.t)}
await openI(ph,'one');await sy(tb);await sy(ph);await ed(tb,'one',`n(1,1,'int2')`);await sy(tb);for(let k=0;k<5&&await ph.T(`S.insp.sections[1].items[1].notes`)!=='int2';k++){await ph.T(`(async()=>{(await IDX.get('_gidx')).t=1;await SHR.tick()})()`);await sleep(300)}ok('with signal: the open copy updates by itself for one person too',await ph.T(`S.insp.sections[1].items[1].notes`)==='int2');
await tb.T(`localSet('myinsp','demo-ins-2')`);await openI(ph,'solo');
ok('not shared: one button to add a second inspector',await ph.locator('#shrcard').count()===0&&await ph.locator('[data-shr=who]').count()===1);
await ph.locator('[data-shr=who]').click();await shot(ph,'phone-pick');await ph.locator('.overlay [data-x=demo-ins-2]').click();await ph.locator('#shrcard').waitFor();ok('picked: it is shared, both names are on it',await g(ph,'solo','i.info.inspector')==='Alex Carter, Sam Rivera');
/* the same job started twice */
await ph.T(`(async()=>{const j=newJob(today());Object.assign(j,{id:'sj2',address:'2 Oak',client:{name:'Bo'},insp:'demo-ins-1',insps:['demo-ins-1','demo-ins-2'],services:[],createdAt:Date.now()});await putO('jobs',j)})()`);await go(ph);await go(tb);
await mk(ph,'s4',",jobId:'sj2'");await ph.T(`(async()=>{const j=await DB.get('jobs','sj2');j.inspectionId='s4';await putO('jobs',j)})()`);await sy(ph);await go(ph);
await tb.T(`(async()=>{(await IDX.get('_oidx')).t=1;(await IDX.get('_gidx')).t=1;S.job=await DB.get('jobs','sj2');S.jobNew=false;S.jobDirty=false;S.view='job';await render()})()`);await tb.locator('[data-a=o-startinsp]').evaluate(e=>e.click());
await tb.waitForFunction(()=>window.__T("S.insp&&S.insp.id==='s4'&&S.view==='insp'"),null,{timeout:20000}).catch(()=>{});ok('Start on the second device opens the one already started',await tb.T(`!!S.insp&&S.insp.id==='s4'`));
await ph.T(`(async()=>{const j=await DB.get('jobs','sj2');delete j.inspectionId;S.job=j;S.jobNew=false;S.jobDirty=false;S.insp=null;localSet('ogon','');S.view='job';await render()})()`);await ph.locator('[data-a=o-startinsp]').evaluate(e=>e.click());await ph.locator('.overlay .dialog').waitFor();await shot(ph,'phone-start');
ok('with no way to check, it asks first',/Has Sam already started/.test(await ph.locator('.overlay').innerText()));
await b.close();srv.close();
console.log(R.errors.length?R.errors.length+' problem(s)\n'+R.errors.join('\n'):'all passed');process.exit(R.errors.length?1:0);
