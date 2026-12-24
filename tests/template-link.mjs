// Test for the TEST VERSION (docs/beta): "Google for templates only" (Jacob 2026-12-21). Never touches real Google.
// Run: node build-beta.mjs && node tests/template-link.mjs
// A fake Google Drive holds the live app's files (templates, a picture, a client bundle, an inspection, deleted.json).
// Expected: the test version's old full Google connection is ended on start and can't be made again; connecting for templates
// syncs templates and their pictures both ways by itself and never reads or writes anything else.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8798,R={errors:[]},SHOTS=process.env.SHOTS||'';
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.css':'text/css','.wasm':'application/wasm'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ok=(c,m)=>{console.log((c?'  ✓ ':'  ✗ ')+m);if(!c)R.errors.push(m)};
/* Fake Drive app folder: understands "name contains 'x'" (prefix) and "name = 'a' or name = 'b'" */
class Drive{constructor(){this.f=new Map();this.n=0;this.read=[];this.wrote=[];this.other=[]}
  add(name,props,body){const id='f'+(++this.n);this.f.set(id,{id,name,props:props||{},body:Buffer.from(body||'')});return id}
  byName(n){return [...this.f.values()].find(x=>x.name===n)}
  async handle(route){const q=route.request(),u=new URL(q.url()),m=q.method(),p=u.pathname;
    const json=(o,st=200)=>route.fulfill({status:st,contentType:'application/json',body:JSON.stringify(o)});
    if(p.startsWith('/upload/drive/v3/files')){const buf=q.postDataBuffer()||Buffer.alloc(0),B='--'+((q.headers()['content-type']||'').match(/boundary=([^;]+)/)||[])[1];
      const i1=buf.indexOf('\r\n\r\n')+4,i2=buf.indexOf('\r\n'+B,i1),meta=JSON.parse(buf.slice(i1,i2).toString()),i3=buf.indexOf('\r\n\r\n',i2+2)+4,i4=buf.lastIndexOf('\r\n'+B+'--'),body=buf.slice(i3,i4);
      const fid=p.split('/')[5];let id=fid;if(fid&&this.f.has(fid)){const x=this.f.get(fid);x.props=meta.appProperties||x.props;x.body=body}else id=this.add(meta.name,meta.appProperties,body);
      this.wrote.push(this.f.get(id).name);return json({id})}
    if(p==='/drive/v3/files'&&m==='GET'){const qq=u.searchParams.get('q')||'';let all=[...this.f.values()];
      const c=qq.match(/name contains '([^']+)'/);if(c)all=all.filter(x=>x.name.startsWith(c[1]));
      const eq=[...qq.matchAll(/name = '([^']+)'/g)].map(x=>x[1]);if(eq.length)all=all.filter(x=>eq.includes(x.name));
      if(!c&&!eq.length)this.other.push('full list');
      return json({files:all.map(x=>({id:x.id,name:x.name,appProperties:x.props}))})}
    if(p==='/drive/v3/about')return json({user:{emailAddress:'company@example.com'}});
    const mm=p.match(/^\/drive\/v3\/files\/([^/]+)$/);
    if(mm){const x=this.f.get(mm[1]);if(m==='DELETE'){this.other.push('DELETE '+(x&&x.name));return route.fulfill({status:204,body:''})}
      if(!x)return json({error:{message:'File not found'}},404);this.read.push(x.name);return route.fulfill({status:200,contentType:'application/octet-stream',body:x.body})}
    this.other.push(m+' '+p);return json({})}}
const drive=new Drive();
async function open(b,vp,touch,label){const ctx=await b.newContext({viewport:vp,deviceScaleFactor:SHOTS?2:1,timezoneId:'America/Indiana/Indianapolis',...(touch?{hasTouch:true,isMobile:true}:{})});
  /* an old full Google connection on the test version, and Google's sign-in script faked */
  await ctx.addInitScript(h=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1');if(!localStorage.getItem('fib_seen')){localStorage.setItem('fib_seen','1');localStorage.setItem('fib_ogon','1');localStorage.setItem('fib_otok',JSON.stringify({t:'old',exp:Date.now()+864e5}))}
    window.google={accounts:{oauth2:{initTokenClient:o=>({requestAccessToken:()=>setTimeout(()=>o.callback({access_token:'tok',expires_in:3600}),10)}),revoke(){},hasGrantedAllScopes:()=>true}}}},PIN);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>{const h=new URL(r.request().url()).hostname;if(h!=='www.googleapis.com')return r.abort();return drive.handle(r)});
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.on('pageerror',e=>R.errors.push(label+' page error: '+e.message));
  await p.goto(`http://localhost:${PORT}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});p.T=s=>p.evaluate(s=>window.__T(s),s);
  for(let k=0;k<120;k++){if(await p.T(`!!document.querySelector('main')`))break;await sleep(500)}
  await sleep(1500);return p}
const b=await chromium.launch();
const pc=await open(b,{width:1280,height:800},false,'pc');
ok(await pc.T(`localGet('ogon')!=='1'&&!localGet('otok')`),'old full Google connection on the test version was ended on start');
ok(/templates/.test(await pc.T(`OG.connect().then(()=>'',e=>e.message)`)),'full Google connect is refused with a clear message');
/* the live app's files in Drive */
const tpls=JSON.parse(await pc.T(`(async()=>JSON.stringify(await DB.all('templates')))()`));const std=tpls.find(t=>t.id==='tpl-standard')||tpls[0];
const U0=Date.now()-1e6;
const liveStd={...JSON.parse(JSON.stringify(std)),_u:U0,name:std.name};liveStd.sections[0].name='Exterior (live wording)';
const garage={...JSON.parse(JSON.stringify(std)),id:'live-garage',name:'Detached Garage (live)',_u:U0};garage.sections=[{...garage.sections[0],hphoto:'ph-live1'}];
drive.add('templates/tpl-standard',{u:String(U0)},JSON.stringify(liveStd));
drive.add('templates/live-garage',{u:String(U0)},JSON.stringify(garage));
drive.add('photos/ph-live1',{u:String(U0),insp:'',ref:'1'},fs.readFileSync('assets/icon-192.png'));
drive.add('o/b/clients/0',{u:'1'},JSON.stringify([{id:'real-client',name:'Real Client'}]));
drive.add('inspections/real-1',{u:'1',own:'x'},JSON.stringify({id:'real-1',info:{client:'Real Client'}}));
drive.add('deleted.json',{u:'1'},'{}');
await pc.T(`go('templates')`);await sleep(800);
if(SHOTS){await pc.screenshot({path:SHOTS+'/pc-1-connect.png'});}
await pc.T(`ask=async()=>true;document.querySelector('[data-ts=connect]').click()`);
for(let k=0;k<40&&!(await pc.T(`TS.last>0`));k++)await sleep(250);await sleep(500);
const r1=JSON.parse(await pc.T(`(async()=>JSON.stringify({g:!!(await DB.get('templates','live-garage')),ph:!!(await DB.get('photos','ph-live1')),std:(await DB.get('templates','tpl-standard')).sections[0].name,acct:TS.acct(),cl:!!(await DB.get('clients','real-client')),ins:!!(await DB.get('inspections','real-1'))}))()`));
console.log('after connect',JSON.stringify(r1),'wrote',drive.wrote.join(','));
ok(r1.g&&r1.ph,'new live template and its picture came into the test version');
ok(r1.std==='Exterior (live wording)','first connect: the live copy wins over a stale test copy');
ok(!r1.cl&&!r1.ins,'no live client or inspection came into the test version');
ok(!drive.wrote.some(n=>/^templates\/tpl-/.test(n)),'built-in templates the live app lacks were not sent');
/* a template made in test goes to live by itself */
await pc.T(`(async()=>{const t=JSON.parse(JSON.stringify(await DB.get('templates','tpl-standard')));t.id='test-new';t.name='Made in test';await DB.put('templates',t)})()`);
for(let k=0;k<40&&!drive.byName('templates/test-new');k++)await sleep(250);
ok(!!drive.byName('templates/test-new'),'a new template made in test reached the live app by itself (a few seconds after saving)');
/* edit in test: goes to live by itself */
await pc.T(`(async()=>{const t=await DB.get('templates','tpl-standard');t.sections[0].name='Exterior (test edit)';await DB.put('templates',t)})()`);
for(let k=0;k<40&&!/test edit/.test(drive.byName('templates/tpl-standard').body.toString());k++)await sleep(250);
ok(/"Exterior \(test edit\)"/.test(drive.byName('templates/tpl-standard').body.toString()),'a test edit reached the live app by itself');
/* live edit: comes in by itself */
const g=drive.byName('templates/live-garage');const gb=JSON.parse(g.body);gb.sections[0].name='Garage v2';gb._u=Date.now();g.body=Buffer.from(JSON.stringify(gb));g.props={u:String(gb._u)};
await pc.T(`TS.sync()`);ok((await pc.T(`(async()=>(await DB.get('templates','live-garage')).sections[0].name)()`))==='Garage v2','a live edit came into the test version');
/* both changed: the later one wins */
await pc.T(`(async()=>{const t=await DB.get('templates','live-garage');t.notes='test';await DB.put('templates',t,true);t._u=Date.now();await DB.put('templates',t,true)})()`);await sleep(30);
const gb2=JSON.parse(g.body);gb2.name='Garage LATER IN LIVE';gb2._u=Date.now()+5;g.body=Buffer.from(JSON.stringify(gb2));g.props={u:String(gb2._u)};
await pc.T(`TS.sync()`);ok((await pc.T(`(async()=>(await DB.get('templates','live-garage')).name)()`))==='Garage LATER IN LIVE','changed in both: the later change wins');
/* delete in test: not passed on */
await pc.T(`DB.del('templates','test-new')`);await pc.T(`TS.sync()`);ok(!!drive.byName('templates/test-new')&&!(await pc.T(`(async()=>!!(await DB.get('templates','test-new')))()`)),'a delete in test is not passed to the live app, and the template does not come back');
ok(drive.wrote.every(n=>/^(templates|photos)\//.test(n)),'only template and picture files were written ('+[...new Set(drive.wrote)].join(', ')+')');
ok(!drive.read.some(n=>!/^(templates|photos)\//.test(n)),'never read any other live file ('+[...new Set(drive.read)].join(', ')+')');
ok(!drive.other.length,'no full listing, deletes or calendar calls ('+drive.other.join(', ')+')');
if(SHOTS){await pc.T(`render()`);await sleep(500);await pc.evaluate(()=>scrollTo(0,0));await pc.screenshot({path:SHOTS+'/pc-2-connected.png'});
  const ph=await open(b,{width:412,height:860},true,'phone');await ph.T(`go('templates')`);await sleep(700);await ph.screenshot({path:SHOTS+'/phone-1-connect.png'});
  await ph.T(`ask=async()=>true;document.querySelector('[data-ts=connect]').click()`);for(let k=0;k<40&&!(await ph.T(`TS.last>0`));k++)await sleep(250);await sleep(2500);
  await ph.T(`render()`);await sleep(600);await ph.screenshot({path:SHOTS+'/phone-2-connected.png'});
  await ph.T(`go('menu')`);await sleep(600);await ph.evaluate(()=>{const e=[...document.querySelectorAll('.card')].find(x=>/^Test version/.test(x.textContent.trim()));if(e)e.scrollIntoView({block:'start'})});await sleep(300);await ph.screenshot({path:SHOTS+'/phone-3-more.png'})}
await b.close();srv.close();
console.log(R.errors.length?R.errors.length+' problem(s): '+R.errors.join(' | '):'all passed');process.exit(R.errors.length?1:0);
