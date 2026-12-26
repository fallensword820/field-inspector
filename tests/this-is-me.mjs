// "This is me" on every device: a device nobody has picked yet asks who uses it, before the app can be used. With PINs, the person's own PIN answers it.
// Devices share a fake Google Drive; nothing touches real Google.
// Run: node build-beta.mjs && node tests/this-is-me.mjs   (SHOTS=<folder> also saves phone, tablet and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const LAT=20,ROOT=path.resolve('docs'),PORT=8824,SHOTS=process.env.SHOTS||'',R={errors:[]};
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
/* seed=false: a device without the test version's fake data, so it has no list of people, like a phone out of the box */
async function open(b,vp,touch,drive,label,{seed=true,pin=true}={}){const ctx=await b.newContext({viewport:vp,deviceScaleFactor:SHOTS?2:1,timezoneId:'America/Indiana/Indianapolis',...(touch?{hasTouch:true,isMobile:true}:{})});
  if(pin)await ctx.addInitScript(h=>{localStorage.setItem('fib_pinok',h)},PIN);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>{const h=new URL(r.request().url()).hostname;if(h!=='www.googleapis.com'||off[label])return r.abort();return drive.handle(r)});
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");if(!seed)t=t.replace("if(!localGet('freshdone'))await betaSeed(false)","0");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.setDefaultTimeout(10000);p.on('pageerror',e=>R.errors.push(label+' page error: '+e.message));p.T=s=>p.evaluate(s=>window.__T(s),s);p.up=()=>p.waitForFunction(()=>!!window.__T&&!!document.querySelector('main'),null,{timeout:120000});
  await p.goto(`http://localhost:${PORT}/beta/`);if(pin){await p.up();await sleep(2000)}else await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});return p}
const google=p=>p.T(`localSet('ogon','1');localSet('oacct','test@example.com');const tk=JSON.stringify({t:'fake-token',exp:Date.now()+864e5});localSet('otok',tk);localSet('gtok',tk);localSet('isync','1');localSet('net_photo','any');0`);
const ok=(c,m)=>{console.log((c?'  ✓ ':'  ✗ ')+m);if(!c)R.errors.push(m)};
const sync=p=>p.T(`(async()=>{const w=async()=>{for(let k=0;k<200&&OS.busy;k++)await new Promise(r=>setTimeout(r,50))};await w();clearTimeout(OS.timer);const x=await IDX.get('_oidx');if(x)x.t-=60000;await OS.run();await w();return OS.err||''})()`);
const shot=async(p,n)=>{if(!SHOTS)return;await sleep(400);await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.screenshot({path:`${SHOTS}/${n}.png`})};
const asks=p=>p.locator('.whome').count().then(n=>n>0),me=p=>p.T(`(mePerson()||{}).name||''`);
const drive=new Drive(),b=await chromium.launch(),PH={width:412,height:860};

/* ---- no PINs: tap your name, at phone, tablet and PC size ---- */
for(const [n,vp,touch] of [['phone',PH,true],['tablet',{width:912,height:1200},true],['pc',{width:1360,height:900},false]]){const p=await open(b,vp,touch,drive,n);
  ok(await asks(p),n+': a device nobody has picked asks who uses it');await shot(p,'1-who-'+n);
  ok(await p.evaluate(()=>{const d=document.querySelector('.whome .dialog').getBoundingClientRect();return d.left>=0&&d.right<=innerWidth&&d.top>=0&&d.bottom<=innerHeight&&[...document.querySelectorAll('.whome .li')].every(x=>x.getBoundingClientRect().height>=44)}),n+': the box fits and the names are easy to tap');
  ok(await p.evaluate(()=>document.querySelector('#app').inert),n+': the app behind it cannot be used');
  await p.keyboard.press('Escape');await p.evaluate(()=>{history.pushState({},'');history.back()});await sleep(400);ok(await asks(p),n+': Esc and Back do not close it');
  await p.reload();await p.up();await sleep(1500);ok(await asks(p),n+': closing and opening the app asks again');
  await p.click('.whome .li >> nth=1');await sleep(600);ok(!await asks(p)&&await me(p)==='Sam Rivera'&&await p.evaluate(()=>!document.querySelector('#app').inert),n+': tapping a name sets This is me and the app opens');
  await p.reload();await p.up();await sleep(1500);ok(!await asks(p)&&await me(p)==='Sam Rivera',n+': it asks only once');
  if(n==='phone'){await p.T(`localSet('myinsp','');rerender()`);await p.waitForSelector('.whome');await p.click('.whome .li:has-text("Mia")');await sleep(400);ok(await p.T(`WHO()`)==='Mia Example','office staff can pick their name too');
    await p.T(`(async()=>{localSet('mestaff','');S.view='agree';WHOME.look()})()`);await sleep(300);ok(!await asks(p),'it does not come up over the agreement a client is signing');
    await p.T(`S.view='offset';WHOME.look();0`);await sleep(1300);ok(!await asks(p),'nor while names are being typed in More');await p.T(`go('sched')`);await sleep(500);ok(await asks(p),'but it does as soon as you leave More')}
  await p.context().close()}

/* ---- a phone out of the box ---- */
const office=await open(b,{width:1280,height:800},false,drive,'office');await office.click('.whome .li >> nth=0');await google(office);ok(!await sync(office),'office PC synced');
const fresh=await open(b,PH,true,drive,'fresh',{seed:false});
ok(!await asks(fresh)&&await fresh.locator('main').count()===1,'new phone, not connected yet: the app opens, nothing to get stuck on');
ok(/Once connected, this device asks who you are/.test(await fresh.T(`oBannerLive()`)),'the Schedule says it will ask');
await google(fresh);off.fresh=true;await sync(fresh);ok(!await asks(fresh),'no signal: still not stuck');off.fresh=false;await fresh.T(`SGUARD.resume();S.view='offset';rerender()`);
ok(!await sync(fresh),'signal: first sync');await fresh.waitForSelector('.whome').catch(()=>{});ok(await asks(fresh),'it asks as soon as the list of people arrives, on the More screen too');
await office.T(`(async()=>{OFF.staff.push({id:'stf-new',name:'Nora New'});await saveOff()})()`);await sync(office);await fresh.T(`(async()=>{const x=await IDX.get('_oidx');if(x)x.t-=60000})()`);await fresh.click('.whome .btn');
await fresh.waitForSelector('.whome .li:has-text("Nora New")').catch(()=>{});ok(await fresh.locator('.whome .li:has-text("Nora New")').count()===1,'someone added on another device shows up with Check again');
await fresh.click('.whome .li >> nth=0');await sleep(2500);const FID=await fresh.T(`devId()`);ok([...drive.f.values()].some(f=>f.props.fiDev&&f.props.i==='demo-ins-1'&&f.props.id===FID),'the other devices are told whose phone it is');

/* ---- with PINs: the person's own PIN sets it ---- */
await office.T(`(async()=>{OFF.inspectors[0].access='manager';for(const [x,p] of [[OFF.inspectors[0],'1111'],[OFF.inspectors[1],'2222']])x.pinH=await personPinHash(x.id,p);await saveOff();pinLoginAs(people2()[0])})()`);await sync(office);
const n2=await open(b,PH,true,drive,'n2',{seed:false,pin:false});await n2.waitForSelector('.pinlogin');ok(/New device\? Use the office PIN first/.test(await n2.locator('.pinlogin').innerText()),'new phone: says to use the office PIN first');await shot(n2,'2-new-phone');
await n2.T(`localSet('pinok',PIN_HASH);0`);await n2.reload();await n2.up();await sleep(1500);await google(n2);await sync(n2);await n2.waitForSelector('.pinlogin').catch(()=>{});
ok(await n2.locator('.pinlogin').count()===1&&!await asks(n2),'after the first sync it asks for your own PIN, not a name');await shot(n2,'3-own-pin-phone');
await n2.keyboard.press('Escape');await n2.evaluate(()=>{history.pushState({},'');history.back()});await sleep(300);ok(await n2.locator('.pinlogin').count()===1,'Esc and Back do not close it');
await n2.fill('#pin_in','9999');await n2.click('.pinlogin button');await sleep(400);ok(await n2.locator('.pinlogin').count()===1&&!await me(n2),'a wrong PIN sets nobody');
await n2.fill('#pin_in','2222');await n2.click('.pinlogin button');await sleep(600);ok(await me(n2)==='Sam Rivera'&&await n2.T(`localGet('myinsp')`)==='demo-ins-2'&&!await asks(n2),"Sam's PIN makes the phone Sam's");
await n2.reload();await n2.up();await sleep(1500);ok(await me(n2)==='Sam Rivera'&&!await n2.locator('.pinlogin').count(),'and it stays so');
/* the same PIN twice */
await n2.T(`(async()=>{OFF.inspectors[0].pinH=await personPinHash(OFF.inspectors[0].id,'2222');await DB.put('settings',OFF,true);localSet('pinwho','');localSet('myinsp','')})()`);await n2.reload();await n2.waitForSelector('#pin_in');await n2.fill('#pin_in','2222');await n2.click('.pinlogin button');await n2.waitForSelector('[data-two]');
ok(await n2.locator('[data-two]').count()===2,'two people with the same PIN: it asks which one');await n2.click('[data-two="demo-ins-1"]');await sleep(1500);ok(await me(n2)==='Alex Carter','and uses the one tapped');
await b.close();srv.close();
console.log(R.errors.length?R.errors.length+' problem(s): '+R.errors.join('; '):'all passed');process.exit(R.errors.length?1:0);
