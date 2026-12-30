// One template changed on two devices: nothing is lost (Jacob 2026-12-29, tablet changes missing on the phone).
// Test version with a fake Google Drive; never touches real Google. Run: node build-beta.mjs && node tests/template-sync.mjs
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const LAT=5,ROOT=path.resolve('docs'),PORT=8798,R={errors:[]};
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



async function open(b,vp,touch,drive,label){const ctx=await b.newContext({viewport:vp,timezoneId:'America/Indiana/Indianapolis',...(touch?{hasTouch:true,isMobile:true}:{})});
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
const b=await chromium.launch();
/* two pairs of devices, each with its own fake Google Drive, tested at the same time */
const pair=async fn=>{const drive=new Drive(),[pc,ph]=await Promise.all([open(b,{width:912,height:1368},true,drive,'tablet'),open(b,{width:412,height:860},true,drive,'phone')]);
const sy=async p=>{const e=await p.T(`(async()=>{for(let k=0;k<100&&Sync.running;k++)await new Promise(r=>setTimeout(r,100));(await IDX.get('_gidx')).t=1;await Sync.run();return Sync.state==='error'?Sync.msg:''})()`);if(e)R.errors.push('sync: '+e)};
const all=async()=>{for(const p of [pc,ph,pc,ph])await sy(p)};
/* A and B: the comments of two items in different sections */
const ed=(p,js)=>p.T(`(async()=>{const t=await DB.get('templates','tpl-master'),X=t.sections[0].items[0],Y=t.sections[1].items[0];for(const i of [X,Y])i.comments=(i.comments||[]).map(cm);let A=X.comments,B=Y.comments;${js};X.comments=A;Y.comments=B;t.updatedAt=Date.now();await DB.put('templates',t)})()`);
const txt=(p,n)=>p.T(`(async()=>(await DB.get('templates','tpl-master')).sections[${n}].items[0].comments.map(c=>cm(c).t).filter(x=>/^ZZ/.test(x)).join())()`);
const core=p=>p.T(`(async()=>stab(TPM.core(await DB.get('templates','tpl-master'))))()`);
const bin=p=>p.T(`(async()=>(await BIN.all()).filter(r=>r.by==='merge').length)()`);
const both=async(n,a,z)=>{for(const [k,p] of [['tablet',pc],['phone',ph]]){const v=[await txt(p,0),await txt(p,1)];ok(`${n}: ${k}`,v[0]===a&&v[1]===z,v)}ok(n+': both devices the same',await core(pc)===await core(ph))};
await fn({drive,pc,ph,sy,all,ed,txt,core,bin,both})};
await Promise.all([pair(async({drive,pc,ph,sy,all,ed,txt,core,bin,both})=>{
await all();const n1=await bin(pc)+await bin(ph);/* the phone's built-in copy from before its first sync */
await ed(pc,`A.push({t:'ZZ1'})`);await all();await both('one device changed','ZZ1','');
await ed(pc,`A.push({t:'ZZ tablet'})`);await sleep(20);await ed(ph,`B.push({t:'ZZ phone'})`);await sy(ph);await all();
await both('tablet not sent yet, phone changed the same template later','ZZ1,ZZ tablet','ZZ phone');
await ed(ph,`A.push({t:'ZZ p2'})`);await sleep(20);await ed(pc,`A=A.filter(c=>c.t!=='ZZ1');B[B.length-1].color='red'`);await sy(ph);await all();
{const v=[await txt(pc,0),await txt(ph,0)];ok('added on one, another deleted on the other, same list',v[0]===v[1]&&v[0].split(',').sort().join()==='ZZ p2,ZZ tablet',v)}
ok('no older copies kept when nothing was lost',await bin(pc)+await bin(ph)===n1,[await bin(pc),await bin(ph)]);
for(const p of [pc,ph])await p.T(`(()=>{const t0=toast;toast=m=>{window.__toasts=(window.__toasts||'')+m;return t0(m)};return 0})()`);
await ed(pc,`A.find(c=>c.t==='ZZ p2').t='ZZ p2 tablet words'`);await sleep(20);await ed(ph,`A.find(c=>c.t==='ZZ p2').t='ZZ p2 phone words'`);await all();
{const v=await txt(pc,0);ok('one comment reworded on both: the later wording, once',!/tablet words/.test(v)&&/p2 phone words/.test(v)&&!/p2(,|$)/.test(v)&&v===await txt(ph,0),v)}
ok('and he is told, with the other copy in Recently deleted',await bin(pc)+await bin(ph)>n1&&((await Promise.all([pc,ph].map(p=>p.evaluate(()=>window.__toasts||'')))).join().includes('changed on two devices')),[await bin(pc),await bin(ph)]);
await ed(pc,`X.name='Tablet name'`);await sleep(20);await ed(ph,`X.name='Phone name'`);await all();
ok('one name changed on both: the later one counts, on both devices',await core(pc)===await core(ph)&&/Phone name/.test(await core(pc)));ok('and the other copy is in Recently deleted',await bin(pc)+await bin(ph)>n1);
/* a star set on both */
await ed(pc,`for(const c of A)delete c.def;A.find(c=>c.t==='ZZ tablet').def=true`);await all();await ed(pc,`for(const c of A)delete c.def;A[0].def=true`);await sleep(20);await ed(ph,`for(const c of A)delete c.def;A.find(c=>/phone words/.test(c.t)).def=true`);await all();
ok('a different star on each: one default is left',await ph.T(`(async()=>{const l=(await DB.get('templates','tpl-master')).sections[0].items[0].comments.filter(c=>c.def&&!c.mg);return l.length===1&&/phone words/.test(l[0].t)})()`));
/* the editor is open while the other device's change comes in */
await ph.T(`(async()=>{S.tpl=await DB.get('templates','tpl-master');S.view='tpl';S.openCmt=null;await render();S.tpl.sections[0].items[0].comments.push({t:'ZZ typed in editor'})})()`);
await ed(pc,`B.push({t:'ZZ while open'})`);await sy(pc);await sy(ph);await ph.T(`tplSave()`);ok('open editor: still the same editor',await ph.T(`S.view==='tpl'&&/ZZ while open/.test(JSON.stringify(S.tpl))`));await all();
ok('saved from an open editor: both kept',/typed in editor/.test(await txt(pc,0))&&/while open/.test(await txt(pc,1))&&await core(pc)===await core(ph),[await txt(pc,0),await txt(pc,1)]);
/* the sign-in ran out while editing (the tablet on 2026-12-29) */
await pc.T(`(async()=>{localSet('otok',JSON.stringify({t:'x',exp:1}));S.tpl=await DB.get('templates','tpl-master');S.view='tpl';await render();S.tpl.sections[0].items[0].comments.push({t:'ZZ signed out'});await tplSave()})()`);
ok('sign-in ran out: saving says it is not sent yet',/this device only/.test(await pc.evaluate(()=>[...document.querySelectorAll('.toast')].map(x=>x.textContent).join())));
await sy(pc);await sy(ph);ok('it stays on this device, waiting',!/signed out/.test(await txt(ph,0))&&/signed out/.test(await txt(pc,0))&&await pc.T(`Sync.waiting`)>=1);
await pc.T(`localSet('otok',JSON.stringify({t:'fake-token',exp:Date.now()+864e5}));S.view='home'`);await ph.T(`S.view='home'`);await all();ok('and arrives once signed in again',/signed out/.test(await txt(ph,0)));
/* Google gets a newer copy between reading the list and sending */
await ed(pc,`A.push({t:'ZZ race a'})`);await ed(ph,`B.push({t:'ZZ race b'})`);let once=true;drive.hook=async(m,p,n)=>{if(once&&n==='templates/tpl-master'&&m==='GET'){once=false;await sy(ph)}};await sy(pc);drive.hook=null;await all();
ok('sent at the same moment: both kept',!once&&/race a/.test(await txt(ph,0))&&/race b/.test(await txt(pc,1)),[once,await txt(ph,0),await txt(pc,1)]);
}),pair(async({drive,pc,ph,sy,all,ed,txt,core,bin})=>{
/* the first sync after this update: no agreed copy is known yet */
const n0=await bin(pc)+await bin(ph);await all();await pc.T(`DB.del('settings','_tb-tpl-master',true)`);await ph.T(`DB.del('settings','_tb-tpl-master',true)`);
await ed(pc,`A.push({t:'ZZ old tablet'})`);await sleep(20);await ed(ph,`B.push({t:'ZZ new phone'})`);await sy(ph);await sy(pc);
ok('no agreed copy: the newest wins and the older one is kept',await core(pc)===await core(ph)&&await pc.T(`(async()=>(await BIN.all()).some(r=>r.by==='merge'&&/ZZ old tablet/.test(JSON.stringify(r.rec))&&/older copy/.test(r.rec.name)))()`),n0);
/* bringing it back makes a separate template */
ok('an older copy comes back as its own template',await pc.T(`(async()=>{const r=(await BIN.all()).find(r=>r.by==='merge'&&/ZZ old tablet/.test(JSON.stringify(r.rec)));await BIN.restore(r.id);const t=await DB.get('templates',r.rid);return !!t&&t.id!=='tpl-master'&&/older copy/.test(t.name)})()`));await all();
/* a new device: its built-in templates never replace the real ones */
{const was=await core(pc),nw=await open(b,{width:900,height:1200},true,drive,'new device');await sy(nw);await sy(pc);ok('a new device takes the templates from Google',await core(nw)===was);ok('and does not replace them',await core(pc)===was);await nw.context().close()}
/* random edits on both, syncing now and then */
let seed=11;const rnd=n=>{seed=(seed*1103515245+12345)%2147483648;return (seed>>8)%n},want=new Set();
for(let k=0;k<20;k++){const p=rnd(2)?pc:ph;want.add('ZZr'+k);await ed(p,`${rnd(2)?'A':'B'}.splice(${rnd(3)},0,{t:'ZZr${k}'})`);if(!rnd(3))await sy(rnd(2)?pc:ph)}await all();
{const g=(await txt(pc,0)+','+await txt(pc,1)).split(',').filter(x=>/^ZZr/.test(x));ok('20 random additions: all there once',g.length===20&&new Set(g).size===20,g.length);ok('both devices end up the same',await core(pc)===await core(ph))}
{const n=drive.req.up;await all();ok('nothing is sent when nothing changed',drive.req.up===n,drive.req.up-n)}
})]);
await b.close();srv.close();
console.log(R.errors.length?R.errors.length+' problem(s)\n'+R.errors.join('\n'):'all passed');process.exit(R.errors.length?1:0);
