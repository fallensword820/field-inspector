// Force log out: an owner or manager sends a person back to the PIN screen on that person's devices (More > Company and people > PIN login).
// Two devices share a fake Google Drive; nothing touches real Google.
// Run: node build-beta.mjs && node tests/force-logout.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const LAT=20,ROOT=path.resolve('docs'),PORT=8814,SHOTS=process.env.SHOTS||'',R={errors:[]};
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
      if(p==='/drive/v3/files'&&m==='POST'){const d=q.postDataJSON();return json({id:this.add(d.name,d.appProperties)})}   // device markers
      const mm=p.match(/^\/drive\/v3\/files\/([^/]+)$/);
      if(mm){const x=this.f.get(mm[1]);
        if(m==='DELETE'){this.req.del++;this.f.delete(mm[1]);return route.fulfill({status:204,body:''})}
        if(!x)return json({error:{message:'File not found',errors:[{reason:'notFound'}]}},404);
        if(u.searchParams.get('alt')==='media'){this.req.down++;this.bytesDown+=x.body.length;return route.fulfill({status:200,contentType:'application/octet-stream',body:x.body})}
        if(m==='PATCH'){const d=q.postDataJSON();if(d&&d.appProperties)x.props={...x.props,...d.appProperties}}
        this.req.other++;return json({id:x.id,sha256Checksum:x.sha,appProperties:x.props})}
      this.req.other++;
      if(p.startsWith('/calendar/'))return json(p.endsWith('/primary')?{id:'test@example.com'}:{items:[]});
      return json({})}catch(e){R.errors.push('fake Drive: '+e.message);return json({error:{message:e.message}},500)}}
  total(){return Object.values(this.req).reduce((a,b)=>a+b,0)}}


const off={};   // off[device]=true: no signal there
async function open(b,vp,touch,drive,label){const ctx=await b.newContext({viewport:vp,deviceScaleFactor:SHOTS?2:1,timezoneId:'America/Indiana/Indianapolis',...(touch?{hasTouch:true,isMobile:true}:{})});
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

const drive=new Drive(),b=await chromium.launch();
const sync=p=>p.T(`(async()=>{for(let k=0;k<200&&OS.busy;k++)await new Promise(r=>setTimeout(r,50));clearTimeout(OS.timer);const x=await IDX.get('_oidx');if(x)x.t-=60000;await OS.run();for(let k=0;k<200&&OS.busy;k++)await new Promise(r=>setTimeout(r,50));return OS.err})()`);
const locked=p=>p.locator('.pinlogin').count().then(n=>n>0);
const type=async(p,v)=>{await p.fill('#pin_in',v);await p.click('.pinlogin button');await sleep(500)};
const shot=async(p,n)=>{if(!SHOTS)return;await sleep(400);await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.screenshot({path:`${SHOTS}/${n}.png`})};
const pc=await open(b,{width:1280,height:800},false,drive,'pc');
await pc.T(`(async()=>{OFF.inspectors.forEach((x,k)=>{x.name=['Jacob','Tony'][k]||x.name});OFF.inspectors[0].access='manager';OFF.inspectors[1].access='owner';OFF.staff=[{id:'stf-m',name:'Mary',role:'Receptionist'}];
  for(const [x,p] of [[OFF.inspectors[0],'1111'],[OFF.inspectors[1],'2222'],[OFF.staff[0],'3333']])x.pinH=await personPinHash(x.id,p);await saveOff();pinLoginAs(people2()[0]);localSet('devname','Office PC')})()`);
ok(!await sync(pc),'office PC synced');
const phone=await open(b,{width:412,height:860},true,drive,'phone');
await sync(phone);await phone.T(`pinLoginAs(people2().find(x=>x.name==='Mary'));DEV.beat(true)`);await sleep(300);await sync(phone);ok(!await locked(phone),'phone is logged in as Mary');
/* the button */
const card=async p=>{await p.T(`S.stack=[{view:'home',sec:0}];S.view='offset';rerender()`);await p.waitForSelector('#pincard');await p.locator('#pincard').evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-120))};
await card(phone);ok(!await phone.locator('[data-a="o-flog"]').count(),'Mary (receptionist) has no Log out buttons for others');
await phone.T(`forceLogout(people2()[0].id)`);ok(!await phone.locator('.overlay').count(),'and is refused if she tries');
await card(pc);ok(await pc.locator('[data-a="o-flog"]').count()===2,'the manager sees Log out for the other two people, not for himself');await shot(pc,'1-list-pc');
/* Mary has an unsaved contact open */
await phone.T(`(async()=>{const c=(await DB.all('clients'))[0];S.stack=[{view:'home',sec:0},{view:'crm',sec:0}];S.contact={s:'clients',r:JSON.parse(JSON.stringify(c))};S.view='contact';await render();})()`);await sleep(300);
await phone.T(`takeSnap();S.contact.r.notes='half typed';0`);ok(await phone.T(`isDirty()`),'phone has an unsaved change');
await pc.click('[data-a="o-flog"][data-id="stf-m"]');await pc.waitForSelector('.dialog [data-x="out"]');ok(/Last used by Mary/.test(await pc.locator('.dialog').innerText()),'the box lists the device Mary uses');await shot(pc,'2-ask-pc');
off.phone=true;await pc.click('.dialog [data-x="out"]');await sleep(300);await sync(pc);
await sync(phone);ok(!await locked(phone),'no signal: the phone stays logged in');
/* an older copy of the office settings, saved later on the phone, must not undo it */
await phone.T(`(async()=>{OFF.buffer=20;await saveOff()})()`);off.phone=false;await phone.T(`SGUARD.resume();0`);
await sync(phone);ok(await locked(phone),'signal back: the phone goes to the PIN screen, even with newer office settings of its own');
ok(/logged you out/.test(await phone.locator('.pinnote').innerText())&&/Log in again as Mary/.test(await phone.locator('.pinnote').innerText()),'it says why, and that a change is not saved');await shot(phone,'3-locked-phone');
ok(await phone.evaluate(()=>[...document.body.children].filter(x=>!x.matches('.pinlogin,script,style')).every(x=>x.inert)||[...document.body.children].filter(x=>!x.matches('.pinlogin,script,style')).filter(x=>!x.inert).map(x=>x.className||x.id).join()),'the app behind it cannot be used');
await type(phone,'9999');ok(await locked(phone),'a wrong PIN stays out');
await type(phone,'3333');ok(!await locked(phone)&&await phone.T(`S.view==='contact'&&S.contact.r.notes==='half typed'`),'Mary logs in again and her unsaved change is still there');
await sync(phone);ok(!await locked(phone),'and she stays logged in');ok(!await locked(pc),'the manager\'s own device stays logged in');
/* log out and change PIN, from a phone-size manager device; the new PIN arrives on the locked phone */
await phone.T(`S.view='sched';S.contact=null;render()`);
await pc.setViewportSize({width:412,height:860});await card(pc);await shot(pc,'1-list-phone');await pc.click('[data-a="o-flog"][data-id="stf-m"]');await pc.waitForSelector('.dialog [data-x="pin"]');await shot(pc,'2-ask-phone');
ok(await pc.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'the PIN list fits a phone');
await pc.click('.dialog [data-x="pin"]');
for(const v of ['1111','4444','4444']){await pc.waitForSelector('.overlay input');await pc.fill('.overlay input',v);await pc.keyboard.press('Enter');await sleep(700)}
await sync(pc);await sync(phone);ok(await locked(phone),'log out and change PIN: the phone goes to the PIN screen');
await type(phone,'3333');ok(await locked(phone),'the old PIN no longer works');
/* someone else logs in on it: the app restarts as them */
await phone.fill('#pin_in','2222');await Promise.all([phone.waitForNavigation(),phone.click('.pinlogin button')]);await phone.waitForFunction(()=>!!window.__T);await sleep(1500);
ok(!await locked(phone)&&await phone.T(`mePerson().name`)==='Tony','another person logs in and the app opens as them');
/* a logged out device that is closed and opened again still asks, with the reason */
await phone.T(`(async()=>{await FLOG.send(people2().find(x=>x.name==='Tony').id)})()`);await phone.reload();await phone.waitForSelector('.pinlogin');ok(/logged you out/.test(await phone.locator('.pinnote').innerText()),'closing and opening the app does not get around it');
await b.close();srv.close();
console.log(R.errors.length?R.errors.length+' problem(s): '+R.errors.join('; '):'all passed');process.exit(R.errors.length?1:0);
