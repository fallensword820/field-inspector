// Forgot PIN? : the company Google account sets a new login PIN for an owner or manager, or a new delete PIN, also on a device that was closed while logged out.
// Devices share a fake Google Drive and a fake Google sign-in (window.google); nothing touches real Google.
// Run: node build-beta.mjs && node tests/forgot-pin.mjs   (SHOTS=<folder> also saves phone, tablet and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const LAT=20,ROOT=path.resolve('docs'),PORT=8831,SHOTS=process.env.SHOTS||'',R={errors:[]};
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



const off={},CO='office@example.com',BAD='someone@example.com';
/* one Drive per Google account; the token names the account */
const drives={[CO]:new Drive(),[BAD]:new Drive()};
const PH=[{width:412,height:860},true],TB=[{width:912,height:1368},true],PC=[{width:1280,height:860},false];
async function open(b,[vp,touch],label,{seed=true,pin=true,pretend=false}={}){const ctx=await b.newContext({viewport:vp,deviceScaleFactor:SHOTS?2:1,serviceWorkers:'block',timezoneId:'America/Indiana/Indianapolis',...(touch?{hasTouch:true,isMobile:true}:{})});
  await ctx.addInitScript(([h,pin])=>{if(pin&&!localStorage.getItem('fib_t1')){localStorage.setItem('fib_t1','1');localStorage.setItem('fib_pinok',h);localStorage.setItem('fib_myinsp','demo-ins-1')}
    window.google={accounts:{oauth2:{hasGrantedAllScopes:()=>true,revoke:t=>{(window.__rev=window.__rev||[]).push(t)},initTokenClient:o=>({requestAccessToken:()=>setTimeout(()=>window.__acct?o.callback({access_token:'tok '+window.__acct,expires_in:3600}):o.error_callback({type:'popup_closed'}),30)})}}}},[PIN,pin]);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>{const h=new URL(r.request().url()).hostname;if(h!=='www.googleapis.com'||off[label])return r.abort();
    const em=(r.request().headers().authorization||'').split(' ')[2]||CO;if(/calendars\/primary/.test(r.request().url()))return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({id:em})});return drives[em].handle(r)});
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();",(pretend?'':"PRST.check=PRST.real;PRST.prep=PRST.realPrep;PRST.pretend=false;")+"window.__T=s=>eval(s);(async()=>{\n  await pinGate();");if(!seed)t=t.replace("if(!localGet('freshdone'))await betaSeed(false)","0");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.setDefaultTimeout(12000);p.on('pageerror',e=>{console.log('    '+label+' page error: '+e.message);R.errors.push(label+' page error: '+e.message)});p.T=s=>p.evaluate(s=>window.__T(s),s);
  p.up=async()=>{await p.waitForFunction(()=>!!window.__T,null,{timeout:20000});for(let k=0;k<200&&!await p.T(`PLACE.on&&!!document.querySelector('#app main')`);k++)await sleep(200);await sleep(1200)};
  p.again=async()=>{await p.reload();await p.waitForFunction(()=>!!window.__T);await p.waitForSelector('.pinlogin')};
  await p.goto(`http://localhost:${PORT}/beta/`);if(pin)await p.up();else await p.waitForFunction(()=>!!window.__T,null,{timeout:20000});return p}
const google=p=>p.T(`localSet('ogon','1');localSet('oacct','${CO}');const tk=JSON.stringify({t:'tok ${CO}',exp:Date.now()+864e5});localSet('otok',tk);localSet('gtok',tk);localSet('isync','1');0`);
const ok=(c,m)=>{console.log((c?'  ✓ ':'  ✗ ')+m);if(!c)R.errors.push(m)};
const sync=p=>p.T(`(async()=>{const w=async()=>{for(let k=0;k<200&&OS.busy;k++)await new Promise(r=>setTimeout(r,50))};await w();clearTimeout(OS.timer);const x=await IDX.get('_oidx');if(x)x.t-=60000;await OS.run();await w();return OS.err||''})()`);
const shot=async(p,n)=>{if(!SHOTS)return;await sleep(300);await p.screenshot({path:`${SHOTS}/${n}.png`})};
const as=(p,em)=>p.evaluate(e=>{window.__acct=e},em);
const err=p=>p.locator('.prsterr').innerText();
const signIn=async(p,em)=>{await as(p,em);await p.click('.pinreset [data-go]:not([disabled])')};
const set=async(p,a,b=a)=>{await p.fill('[data-n1]',a);await p.fill('[data-n2]',b);await p.click('.pinreset .btn.primary')};
const shows=(p,t)=>p.waitForFunction(t=>{const e=document.querySelector('.prsterr');return e&&e.textContent.includes(t)},t).then(()=>true,()=>false);
const locked=p=>p.locator('.pinlogin').count().then(n=>n>0);
const type=async(p,v)=>{await p.fill('#pin_in',v);await p.click('.pinlogin .btn.primary');await sleep(500)};
const names=p=>p.locator('.pinreset [data-who] b').allInnerTexts();
const fits=p=>p.evaluate(()=>{const d=document.querySelector('.overlay:last-of-type .dialog');const r=d.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1&&[...d.querySelectorAll('button')].every(b=>b.offsetHeight>=44)});
const who=n=>`people2().find(x=>x.name==='${n}')`;
const login=n=>`pinLoginAs(${who(n)});0`;

const b=await chromium.launch(),pc=await open(b,PC,'pc');await google(pc);
await pc.T(`(async()=>{OFF.inspectors.forEach((x,k)=>{x.name=['Jacob','Tony'][k]||x.name});OFF.inspectors[0].access='manager';OFF.inspectors[1].access='owner';OFF.staff=[{id:'stf-m',name:'Mary',role:'Receptionist'}];
  VAULT.raw=crypto.getRandomValues(new Uint8Array(32));VAULT.key=await crypto.subtle.importKey('raw',VAULT.raw,'AES-GCM',false,['encrypt','decrypt']);OFF.pinVault={wraps:{}};
  for(const [n,p] of [['Jacob','1111'],['Tony','2222'],['Mary','3333']]){const x=VAULT.rec(people2().find(y=>y.name===n).id);x.pinH=await personPinHash(x.id,p);await VAULT.setPin(x,p)}
  await VAULT.refresh();VAULT.lock();pinLoginAs(people2().find(x=>x.name==='Tony'));localSet('devname','Office PC')})()`);
ok(!await sync(pc),'office PC synced, Tony logged in');

console.log('Closed and logged out, with work that is not synced');
const ph=await open(b,PH,'phone');await google(ph);await sync(ph);await ph.T(login('Jacob'));
await ph.T(`(async()=>{localSet('devname','Jacob phone');const c={id:'cli-unsynced',name:'Not Synced Yet'};await DB.put('clients',c);localSet('pinwho','');localSet('pinok2','')})()`);
await pc.T(`(async()=>{OFF.address='100 New Office St';await saveOff()})()`);await sync(pc);   // newer office settings the phone has not seen
await ph.again();ok(await ph.locator('.pinlogin [data-forgot]').isVisible(),'the PIN screen has Forgot PIN?');await shot(ph,'1-pin-screen-phone');
await ph.click('[data-forgot]');await ph.waitForSelector('[data-go]:not([disabled])');ok((await ph.locator('.pinreset').innerText()).includes(CO),'it names the company account');ok(await fits(ph),'fits the phone');await shot(ph,'2-sign-in-phone');
await ph.context().setOffline(true);await ph.click('[data-back]');await ph.click('[data-forgot]');ok(await ph.locator('[data-go]').innerText()==='No signal','no signal: it says so');
await ph.context().setOffline(false);await ph.waitForSelector('[data-go]:not([disabled])');ok(true,'and is ready again by itself when signal is back');
await signIn(ph,'');ok(await shows(ph,'closed before finishing'),'Google window closed: nothing happens');
await signIn(ph,BAD);ok(await shows(ph,'not this company'),'another Google account is refused');ok(await ph.T(`localGet('oacct')==='${CO}'&&!!OG.token()&&OG.token()==='tok ${CO}'`),'and the connection stays the company\'s');await shot(ph,'3-wrong-account-phone');
await signIn(ph,CO);await ph.waitForSelector('.pinreset [data-who]');ok((await names(ph)).join()==='Jacob,Tony','only the manager and the owner are listed, not Mary');ok(await ph.T(`OFF.address`)==='100 New Office St','the newest office settings came in first');ok(await fits(ph),'fits the phone');await shot(ph,'4-who-phone');ok(await ph.evaluate(()=>{const c=e=>getComputedStyle(document.querySelector(e)).color;return c('.pinreset [data-who] b')===c('.pinreset h2')}),'the names are as dark as the title');
await ph.click('[data-who]');await set(ph,'12');ok(await shows(ph,'4 to 12'),'too short is refused');await set(ph,'5555','5556');ok(await shows(ph,'not the same'),'two different PINs are refused');await set(ph,'2222');ok(await shows(ph,'already has that PIN'),'someone else\'s PIN is refused');
ok(await locked(ph),'still locked until a PIN is saved');await shot(ph,'5-new-pin-phone');await set(ph,'5555');await ph.up();
ok(!await locked(ph)&&await ph.T(`mePerson().name`)==='Jacob','the new PIN is saved and the app opens as Jacob');ok(await ph.T(`(async()=>!!(await DB.get('clients','cli-unsynced')))()`),'the work that was not synced is still there');
await google(ph);ok(!await sync(ph),'phone synced');await sync(pc);
ok(await pc.T(`(async()=>{const x=${who('Jacob')};return await personPinHash(x.id,'5555')===x.pinH})()`)&&await pc.T(`(async()=>!!(await DB.get('clients','cli-unsynced')))()`),'the new PIN and the unsynced work reach the office PC');ok(!await locked(pc),'Tony stays logged in');

console.log('The PIN list');
ok(/other owner or manager/.test(await ph.T(`VAULT.unlock(${who('Jacob')},'5555')`)),'Jacob is told Tony has to open the list once');
ok(await pc.T(`(async()=>{const e=await VAULT.unlock(${who('Tony')},'2222');return e+'|'+VAULT.plain['stf-m']+'|'+VAULT.plain[${who('Jacob')}.id]})()`)==='|3333|undefined','Tony still reads the list; Jacob\'s old PIN is gone from it');
await sync(pc);await sync(ph);ok(await ph.T(`(async()=>{const e=await VAULT.unlock(${who('Jacob')},'5555');return e+'|'+VAULT.plain['stf-m']+'|'+VAULT.plain[${who('Jacob')}.id]})()`)==='|3333|5555','after that Jacob reads the list with the new PIN');
await sync(ph);await pc.T(`VAULT.lock()`);await sync(pc);ok(await pc.T(`(async()=>{await VAULT.unlock(${who('Tony')},'2222');return VAULT.plain[${who('Jacob')}.id]})()`)==='5555','and Tony sees Jacob\'s new PIN');await pc.T(`VAULT.lock()`);await ph.T(`VAULT.lock()`);await sync(pc);await sync(ph);

console.log('Forgot it while logged in');
const card=async(p,id)=>{await p.T(`S.stack=[{view:'home',sec:0}];S.view='menu';render().then(()=>mgOpen('company',null,1));0`);await p.waitForSelector('#'+id);await p.locator('#'+id).evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-90))};
await card(pc,'pincard');ok(/Jacob's PIN was reset with Google on Jacob phone/.test(await pc.locator('#pincard').innerText()),'PIN login says who was reset, where and when');await shot(pc,'6-pin-login-pc');
await pc.click('[data-a="o-pinforgot"]');await signIn(pc,CO);await pc.click(`.pinreset [data-who]:has-text("Tony")`);await shot(pc,'5-new-pin-pc');await set(pc,'7777');await pc.waitForSelector('.pinreset',{state:'detached'});
ok(await pc.T(`!!pinSession()&&mePerson().name`)==='Tony','Tony sets a new PIN from PIN login and stays logged in');await sleep(700);
/* Tony waits for the list, but can still change PINs */
await pc.click('[data-a="o-ppin"][data-id="stf-m"]');for(const v of ['7777','8888','8888']){await pc.waitForSelector('.overlay input');await pc.fill('.overlay input',v);await pc.keyboard.press('Enter');await sleep(700)}
ok(await pc.T(`(async()=>await personPinHash('stf-m','8888')===${who('Mary')}.pinH)()`),'he can change Mary\'s PIN before the list is open to him again');await sync(pc);
await card(pc,'st-delpin');await pc.T(`(async()=>{REP.delPin=await delHash('9999');await saveRepNow();await rerender()})()`);await card(pc,'st-delpin');await shot(pc,'7-delete-pin-pc');
await pc.click('[data-a="delpinforgot"]');await signIn(pc,BAD);ok(await shows(pc,'not this company'),'delete PIN: another account is refused');await signIn(pc,CO);await pc.waitForSelector('[data-n1]');await set(pc,'4321');await pc.waitForSelector('.pinreset',{state:'detached'});
ok(await pc.T(`(async()=>REP.delPin===await delHash('4321'))()`),'delete PIN: a new one is saved');
await pc.T(`delPinCheck();0`);await pc.waitForSelector('.overlay [data-forgot]');ok(true,'the box that asks for the delete PIN has Forgot PIN? too');await pc.click('.overlay [data-x]');
await sync(ph);await ph.T(login('Mary'));await ph.T(`PRST.app('del')`);ok(!await ph.locator('.pinreset').count(),'Mary cannot reset the delete PIN');

console.log('Mary: only the newest PINs');
await ph.T(`localSet('pinwho','');localSet('pinok2','')`);await ph.again();
await pc.T(`(async()=>{const x=VAULT.rec('stf-m');x.pinH=await personPinHash(x.id,'6666');await saveOff()})()`);await sync(pc);
await type(ph,'6666');ok(await locked(ph),'her new PIN has not reached the closed phone');
await ph.click('[data-forgot]');await signIn(ph,CO);await ph.waitForFunction(()=>/another device/.test(document.querySelector('.pinreset').textContent));ok(!await ph.locator('[data-who]').count(),'on her phone the owner\'s and manager\'s PINs can\'t be reset');await shot(ph,'8-mary-phone');
await ph.click('[data-back]');await type(ph,'6666');await ph.up();ok(await ph.T(`mePerson().name`)==='Mary','but the newest PINs came in, and hers works');

console.log('A new device');
const nw=await open(b,TB,'new',{seed:false,pin:false});await nw.waitForSelector('.pinlogin');await nw.click('[data-forgot]');await signIn(nw,BAD);ok(await shows(nw,'not this company'),'an account without this company\'s data is refused');ok(await nw.T(`!localGet('ogon')&&!localGet('otok')`),'and is not connected');await shot(nw,'2-sign-in-tablet');
await signIn(nw,CO);await nw.waitForSelector('.pinreset [data-who]');await shot(nw,'4-who-tablet');await nw.click('[data-back]');ok(/Enter your PIN/.test(await nw.locator('.pinlogin').innerText()),'"I know my PIN" goes to the personal PIN screen');
await nw.click('[data-forgot]');await signIn(nw,CO);await nw.click(`.pinreset [data-who]:has-text("Jacob")`);await set(nw,'121212');await nw.up();ok(!await locked(nw)&&await nw.T(`mePerson().name`)==='Jacob','a new PIN opens the app as Jacob');

console.log('A device that is not connected to Google');
const nc=await open(b,PC,'nc');await nc.T(`(async()=>{OFF.inspectors.forEach((x,k)=>{x.name=['Jacob','Tony'][k]||x.name});OFF.inspectors[0].access='manager';for(const x of OFF.inspectors)x.pinH=await personPinHash(x.id,'9'+x.id.replace(/\D/g,'')+'000');await saveOff()})()`);
drives[BAD].add('o/settings/office',{u:'5'},Buffer.from(JSON.stringify({id:'office',inspectors:[{id:'other',name:'X',access:'owner'}]})));
await nc.again();await nc.click('[data-forgot]');await signIn(nc,BAD);ok(await shows(nc,'not this company'),'another company\'s Field Inspector account is refused');
await signIn(nc,CO);await nc.waitForSelector('[data-who]');ok((await names(nc)).join()==='Jacob','the company account is accepted');await nc.click('[data-who]');ok(/only here/.test(await nc.locator('.pinreset').innerText()),'it says the new PIN works only here');await set(nc,'5151');await nc.up();ok(await nc.T(`!localGet('ogon')&&mePerson().name`)==='Jacob','it works and the device stays not connected');

console.log('Nobody has a PIN yet (shared office PIN)');
const op=await open(b,PH,'op');await google(op);const D2=drives[CO];drives[CO]=new Drive();await op.T(`localSet('pinok','');0`);await op.again();await op.click('[data-forgot]');await signIn(op,CO);await op.up();ok(!await locked(op),'the company account opens the app');drives[CO]=D2;




console.log('What the test version itself shows (Google is pretended)');
const pt=await open(b,PC,'test',{pretend:true});await pt.T(`(async()=>{OFF.inspectors.forEach((x,k)=>{x.name=['Jacob','Tony'][k]||x.name;x.access=['manager','owner'][k]});for(const x of OFF.inspectors)x.pinH=await personPinHash(x.id,'44'+people2().findIndex(p=>p.id===x.id)+'1');await saveOff()})()`);
await pt.again();await pt.click('[data-forgot]');await pt.waitForSelector('[data-go]:not([disabled])');await shot(pt,'2-sign-in-pc');await pt.click('[data-go]');await shot(pt,'9-pretend-pc');await pt.click('[data-g=""]');ok(await shows(pt,'not this company'),'some other account is refused');
await pt.click('[data-go]:not([disabled])');await pt.click('[data-g="1"]');await pt.waitForSelector('[data-who]');await shot(pt,'4-who-pc');await pt.click('[data-who]');await set(pt,'5151');await pt.up();ok(await pt.T(`!localGet('ogon')&&mePerson().name`)==='Jacob','the new PIN opens the test version, still not connected to Google');
await b.close();srv.close();
console.log(R.errors.length?R.errors.length+' problem(s): '+R.errors.join('; '):'all passed');process.exit(R.errors.length?1:0);
