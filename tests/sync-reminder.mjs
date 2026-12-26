// Night-before sync reminder: the Surface has not synced and there are inspections tomorrow. Banner on the other devices, alert on Google Calendar.
// Run: node build-beta.mjs && node tests/sync-reminder.mjs   (SHOTS=<folder> also saves phone, tablet and PC screenshots). Never touches real Google.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const LAT=20,ROOT=path.resolve('docs'),PORT=8823,SHOTS=process.env.SHOTS||'',R={errors:[]};
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.css':'text/css','.wasm':'application/wasm'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
/* ---------- Fake Google Drive (appDataFolder), kept in this process ---------- */
class Drive{constructor(){this.ev=new Map();this.dels=0;this.f=new Map();this.n=0;this.req={list:0,up:0,down:0,del:0,other:0};this.bytesUp=0;this.bytesDown=0}
  add(name,props,body,t){const id='f'+(++this.n);const b=body||Buffer.alloc(0);this.f.set(id,{id,name,props:props||{},body:b,sha:crypto.createHash('sha256').update(b).digest('hex'),t:t||Date.now()+SKEW});return id}
  async handle(route){const q=route.request(),u=new URL(q.url()),m=q.method(),p=u.pathname;if(LAT)await sleep(LAT);
    const json=(o,st=200)=>route.fulfill({status:st,contentType:'application/json',body:JSON.stringify(o)});
    try{
      if(p.startsWith('/upload/drive/v3/files')){this.req.up++;const buf=q.postDataBuffer()||Buffer.alloc(0);this.bytesUp+=buf.length;
        const B='--'+((q.headers()['content-type']||'').match(/boundary=([^;]+)/)||[])[1];
        const i1=buf.indexOf('\r\n\r\n')+4,i2=buf.indexOf('\r\n'+B,i1),meta=JSON.parse(buf.slice(i1,i2).toString());
        const i3=buf.indexOf('\r\n\r\n',i2+2)+4,i4=buf.lastIndexOf('\r\n'+B+'--'),body=buf.slice(i3,i4);
        const fid=p.split('/')[5];let id=fid;
        if(fid&&this.f.has(fid)){const x=this.f.get(fid);Object.assign(x,{props:meta.appProperties||x.props,body,sha:crypto.createHash('sha256').update(body).digest('hex'),t:Date.now()+SKEW})}
        else id=this.add(meta.name,meta.appProperties,body);
        return json({id,sha256Checksum:this.f.get(id).sha})}
      if(p==='/drive/v3/files'&&m==='GET'){this.req.list++;
        if(u.searchParams.get('spaces')!=='appDataFolder')return json({files:[]});
        const qq=u.searchParams.get('q')||'',mt=(qq.match(/modifiedTime > '([^']+)'/)||[])[1],since=mt?Date.parse(mt):0;
        const all=[...this.f.values()].filter(x=>x.t>since),st=+(u.searchParams.get('pageToken')||0),ps=+(u.searchParams.get('pageSize')||100);
        const page=all.slice(st,st+ps).map(x=>({id:x.id,name:x.name,appProperties:x.props,sha256Checksum:x.sha}));
        return json({files:page,...(st+ps<all.length?{nextPageToken:String(st+ps)}:{})})}
      if(p==='/drive/v3/files'&&m==='POST'){const d=q.postDataJSON();return json({id:this.add(d.name,d.appProperties)})}   // device markers
      const mm=p.match(/^\/drive\/v3\/files\/([^/]+)$/);
      if(mm){const x=this.f.get(mm[1]);
        if(m==='DELETE'){this.req.del++;this.f.delete(mm[1]);return route.fulfill({status:204,body:''})}
        if(!x)return json({error:{message:'File not found',errors:[{reason:'notFound'}]}},404);
        if(u.searchParams.get('alt')==='media'){this.req.down++;this.bytesDown+=x.body.length;return route.fulfill({status:200,contentType:'application/octet-stream',body:x.body})}
        if(m==='PATCH'){const d=q.postDataJSON();if(d&&d.appProperties)x.props={...x.props,...d.appProperties}}
        this.req.other++;return json({id:x.id,sha256Checksum:x.sha,appProperties:x.props})}
      this.req.other++;
      const cm=p.match(/^\/calendar\/v3\/calendars\/([^/]+)\/events(?:\/([^/]+))?$/);
      if(cm&&m!=='GET'){const k=cm[1]+'/'+(cm[2]||q.postDataJSON().id||'x'+(++this.n)),e=this.ev.get(k);
        if(m==='DELETE'){this.dels++;if(!e||e.status==='cancelled')return json({error:{message:'gone'}},e?410:404);e.status='cancelled';return route.fulfill({status:204,body:''})}
        if(m!=='POST'&&!e)return json({error:{message:'Not Found'}},404);if(m==='POST'&&e)return json({error:{message:'The requested identifier already exists.'}},409);
        const x={...(m==='PATCH'?e:{}),...q.postDataJSON()};x.id=k.split('/')[1];this.ev.set(k,x);return json(x)}
      if(p==='/calendar/v3/calendars'&&m==='POST')return json({id:'cal-'+q.postDataJSON().summary.split(' ')[0].toLowerCase()});
      if(p.startsWith('/calendar/'))return json(p.endsWith('/primary')?{id:'test@example.com'}:{items:[]});
      return json({})}catch(e){R.errors.push('fake Drive: '+e.message);return json({error:{message:e.message}},500)}}
  total(){return Object.values(this.req).reduce((a,b)=>a+b,0)}}


/* every page and the fake Drive run on one clock, moved by SKEW */
let SKEW=0;const off={};   // off[device]=true: no signal there
async function open(b,vp,touch,drive,label){const ctx=await b.newContext({viewport:vp,deviceScaleFactor:SHOTS?2:1,timezoneId:'America/Indiana/Indianapolis',...(touch?{hasTouch:true,isMobile:true}:{})});
  await ctx.clock.install({time:new Date(Date.now()+SKEW)});
  await ctx.addInitScript(h=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1')},PIN);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>{const h=new URL(r.request().url()).hostname;if(h!=='www.googleapis.com')return r.abort();
    if(off[label])return r.abort();return drive.handle(r)});
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.on('pageerror',e=>R.errors.push(label+' page error: '+e.message));
  await p.goto(`http://localhost:${PORT}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});p.T=s=>p.evaluate(s=>window.__T(s),s);
  for(let k=0;k<120;k++){if(await p.T(`(async()=>!!(await DB.get('inspections','demo-insp-2'))&&!!document.querySelector('main'))()`))break;await sleep(500)}await sleep(1500);   // the test version ends any old Google connection once its fake data is in
    await p.T(`localSet('ogon','1');localSet('oacct','test@example.com');const tk=JSON.stringify({t:'fake-token',exp:Date.now()+864e5});localSet('otok',tk);localSet('gtok',tk);localSet('isync','1');localSet('net_photo','any');0`);
  return p}
const ok=(c,m)=>{console.log((c?'  ✓ ':'  ✗ ')+m);if(!c)R.errors.push(m)};
/* 6:30 PM today in Indiana */
const IN='America/Indiana/Indianapolis',wall=t=>new Date(new Date(t).toLocaleString('en-US',{timeZone:IN}));
{const w=wall(Date.now()),e=new Date(w);e.setHours(18,30,0,0);SKEW=e-w}
const shot=async(p,n)=>{if(!SHOTS)return;await sleep(400);await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.screenshot({path:`${SHOTS}/${n}.png`})};
const drive=new Drive(),b=await chromium.launch();
const sync=p=>p.T(`(async()=>{const w=async()=>{for(let k=0;k<200&&(OS.busy||SREM.busy);k++)await new Promise(r=>setTimeout(r,50))};await w();clearTimeout(OS.timer);const x=await IDX.get('_oidx');if(x)x.t-=60000;DEV.last=0;localSet('devcacheT','');await OS.run();await w();return OS.err||''})()`);
const sched=async p=>{await p.T(`(async()=>{S.stack=[{view:'home',sec:0}];S.view='sched';await render();scrollTo(0,0)})()`);await sleep(300);return p.locator('.srem').count()};
const live=()=>[...drive.ev.values()].filter(e=>e.status!=='cancelled'&&((e.extendedProperties||{}).private||{}).fiRem).sort((a,b)=>a.start.dateTime.localeCompare(b.start.dateTime));
const pass=async(...ps)=>{const m=5*60e3;SKEW+=m;for(const p of ps)await p.clock.fastForward(m)};

/* ---- the test version on its own (fake devices, no Google) ---- */
const demo=await open(b,{width:412,height:860},true,drive,'demo');await demo.T(`localSet('ogon','');0`);
ok(await sched(demo)===1,'test version: the banner shows for the fake Surface');
const txt=await demo.locator('.srem').innerText();console.log('   '+txt.replace(/\n+/g,' / '));
ok(/Sync Alex's Surface tonight/.test(txt)&&/1 inspection tomorrow/.test(txt)&&/4:10 PM/.test(txt),'it says which device, how many inspections and when it last synced');
ok(!/Home PC/.test(txt),'a desktop PC is not checked unless picked');await shot(demo,'1-banner-phone');
await demo.click('[data-srem="no"]');await sleep(300);ok(!await demo.locator('.srem').count(),'Not taking it hides it');
ok(await sched(demo)===0,'and it stays hidden');await demo.T(`localSet('sremno','');0`);
await demo.T(`localSet('mestaff',OFF.staff[0].id);0`);ok(await sched(demo)===0,'office staff do not see it');
await demo.T(`localSet('mestaff','');localSet('myinsp','demo-ins-2');0`);ok(await sched(demo)===0,'another inspector does not see it');await demo.T(`localSet('myinsp','demo-ins-1');0`);
const at=(h,d=0)=>demo.T(`(async()=>{const D=parseYmd(dDay(${d}));D.setHours(${h},0,0,0);return SREM.due(await DB.all('jobs'),D.getTime()).filter(x=>x.day===dDay(1)).length})()`);
ok(await at(17)===0&&await at(18)===1,'nothing before 6 PM, shown from 6 PM');ok(await at(7,1)===1&&await at(10,1)===0,'still there next morning, gone once the last inspection has started');
await demo.T(`mgOpen('data','srem')`);await demo.waitForSelector('#st-srem');await sleep(700);await shot(demo,'2-settings-phone');
ok(await demo.locator('[data-srems="dev"]:checked').count()===1,'settings: the Surface is picked, the desktop is not');
await demo.click('[data-srems="on"]');await sleep(400);ok(await sched(demo)===0,'turned off: no banner');await demo.T(`SREM.set({off:false})`);
await demo.T(`SREM.set({hour:21})`);await demo.T(`mgOpen('data','srem')`);await demo.waitForSelector('[data-srem="show"]');await demo.click('[data-srem="show"]');await sleep(600);
ok(/Example/.test(await demo.locator('.srem').innerText()),'Show me what it looks like shows an example any time of day');await demo.context().close();
if(SHOTS)for(const [n,vp,touch] of [['tablet',{width:912,height:1200},true],['pc',{width:1360,height:900},false]]){const p=await open(b,vp,touch,drive,n);await p.T(`localSet('ogon','');0`);await sched(p);await shot(p,'1-banner-'+n);await p.T(`mgOpen('data','srem')`);await p.waitForSelector('#st-srem');await sleep(700);await shot(p,'2-settings-'+n);await p.context().close()}

/* ---- three devices sharing a fake Google ---- */
const setup=(p,n,t)=>p.T(`(async()=>{localSet('devcache','');localSet('devname',${JSON.stringify(n)});localSet('myinsp','demo-ins-1');const f=DEV.props.bind(DEV);DEV.props=()=>({...f(),t:'${t}'});return 0})()`);
const surf=await open(b,{width:912,height:1200},true,drive,'surface');await setup(surf,"Jacob's Surface",'1');ok(!await sync(surf),'Surface synced this evening');
const phone=await open(b,{width:412,height:860},true,drive,'phone');await setup(phone,'Jacob phone','');ok(!await sync(phone),'phone synced');
await pass(surf,phone);await sync(surf);await sync(phone);
ok(await sched(phone)===0,'phone: no banner, the Surface is up to date');
const eve=()=>live().filter(e=>e.start.dateTime.slice(0,10)===TODAY),TODAY=await phone.T(`today()`);
console.log('   alerts:',live().map(e=>e.start.dateTime+' '+e.summary).join(' | '));
ok(!eve().length,'no calendar alert tonight');ok(live().length>0&&live().every(e=>e.start.dateTime.endsWith('T18:00:00')&&e.reminders.overrides[0].minutes===0),'alerts wait on the calendar at 6 PM before the next inspection days');
ok(await phone.T(`(async()=>(await DB.all('jobs')).filter(j=>/^Sync/.test(j.address||'')).length)()`)===0,'alerts do not turn into jobs');
/* the Surface is off; a booking for tomorrow comes in */
off.surface=true;await surf.context().setOffline(true);await pass(surf,phone);
await phone.T(`(async()=>{const j=JSON.parse(JSON.stringify((await DB.all('jobs')).find(x=>x.id==='demo-job-15')));Object.assign(j,{id:'srem-1',start:'14:00',address:'9 Late Booking Rd',log:[],createdAt:Date.now(),ev:null});delete j._u;await putO('jobs',j)})()`);await sync(phone);
ok(await sched(phone)===1&&/1 booking was added or changed since/.test(await phone.locator('.srem').innerText()),'a booking made after the Surface synced brings the banner back');
ok(eve().length===1&&eve()[0].start.dateTime>TODAY+'T18:40'&&/2 inspections/.test(eve()[0].summary),'and a calendar alert about 15 minutes later: '+(eve()[0]||{}).summary);
await phone.click('[data-srem="chk"]');await sleep(1200);ok(await phone.locator('.srem').count()===1,'Check again while the Surface is off: the banner stays');
/* the Surface is turned on and syncs: it clears the alert itself */
off.surface=false;await surf.context().setOffline(false);await pass(surf,phone);ok(!await sync(surf),'Surface turned on and synced');
ok(!!await surf.T(`DB.get('jobs','srem-1')`),'it has the new booking');ok(!eve().length,'the calendar alert is gone, without the phone');
await sync(phone);await sleep(500);ok(await phone.locator('.srem').count()===0,'the banner on the phone goes away by itself');
/* same alert comes back after another change (Google keeps the deleted entry's id) */
await pass(surf,phone);await phone.T(`(async()=>{const j=await DB.get('jobs','srem-1');j.start='15:00';await putO('jobs',j)})()`);await sync(phone);ok(eve().length===1,'moved booking: the alert comes back');
/* turned off: every waiting alert comes off the calendar */
await phone.T(`SREM.set({off:true})`);await sync(phone);await phone.T(`SREM.tick(true)`);ok(!live().length,'turned off: all alerts come off the calendar');
const d0=drive.dels;await sync(phone);await sync(phone);ok(drive.dels===d0,'no repeated calendar requests afterwards');
await b.close();srv.close();
console.log(R.errors.length?R.errors.length+' problem(s): '+R.errors.join('; '):'all passed');process.exit(R.errors.length?1:0);
