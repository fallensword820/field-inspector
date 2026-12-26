// Test for the TEST VERSION (docs/beta): every Google button starts the templates-only sign-in (Jacob 2026-12-26).
// Run: node build-beta.mjs && node tests/test-google-buttons.mjs   (SHOTS=folder saves pictures)
// The browser's pop-up blocker is ON here, like on a phone, and Google's script is faked and can be slow (weak signal).
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8811,SHOTS=process.env.SHOTS||'',bad=[],T={'.html':'text/html','.js':'text/javascript','.wasm':'application/wasm'};
const srv=http.createServer((q,r)=>{let p=q.url.split('?')[0];if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(PORT);
const PIN=(fs.readFileSync(ROOT+'/beta/index.html','utf8').match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1];
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),ok=(c,m)=>{console.log((c?'  ✓ ':'  ✗ ')+m);if(!c)bad.push(m)};
/* requestAccessToken opens a real window, so a blocked one fails as it would on the phone */
const GIS=`window.google={accounts:{oauth2:{initTokenClient:o=>({requestAccessToken:()=>{const w=window.open('about:blank','g','width=300,height=300');window.__pop=(window.__pop||[]).concat(w?'open':'blocked');window.__scope=o.scope;
  if(!w)return setTimeout(()=>o.error_callback({type:'popup_failed_to_open'}),5);setTimeout(()=>{w.close();window.__fail?o.error_callback({type:'popup_closed'}):o.callback({access_token:'tok',expires_in:3600})},50)}}),revoke(){},hasGrantedAllScopes:()=>true}}}`;
const b=await chromium.launch({ignoreDefaultArgs:['--disable-popup-blocking']});
async function open(vp,{delay=100,expired=false,touch=true,mail='company@example.com'}={}){
  const c=await b.newContext({viewport:vp,hasTouch:touch,isMobile:touch,serviceWorkers:'block',deviceScaleFactor:SHOTS?2:1}),calls=[];
  await c.addInitScript(([h,x])=>{localStorage.setItem('fib_pinok',h);localStorage.setItem('fib_myinsp','demo-ins-1');if(x&&!localStorage.getItem('fib_tson')){localStorage.setItem('fib_tson','1');localStorage.setItem('fib_tsacct','company@example.com');localStorage.setItem('fib_tstok',JSON.stringify({t:'x',exp:1}))}},[PIN,expired]);
  await c.route(u=>!/^http:\/\/localhost/.test(u.href)&&u.protocol!=='about:',async r=>{const u=r.request().url();if(u.includes('gsi/client')){await sleep(delay);return r.fulfill({contentType:'text/javascript',body:GIS}).catch(()=>{})}
    if(u.includes('googleapis.com'))calls.push(decodeURIComponent(u));if(u.includes('/about'))return r.fulfill({json:{user:{emailAddress:mail}}});if(u.includes('drive/v3'))return r.fulfill({json:{files:[],id:'n1'}});r.abort()});
  await c.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await c.newPage();p.on('pageerror',e=>bad.push('page error: '+e.message));await p.goto(`http://localhost:${PORT}/beta/`);await p.waitForSelector('main',{timeout:120000});await sleep(1500);
  p.T=s=>p.evaluate(s=>window.__T(s),s);p.calls=calls;p.press=async s=>{const l=p.locator(s).last();await l.scrollIntoViewIfNeeded();touch?await l.tap():await l.click()};
  p.dlg=async re=>{const l=p.locator('.overlay button',{hasText:re}).last();await l.waitFor({timeout:12000});touch?await l.tap():await l.click()};
  p.wait=async s=>{for(let k=0;k<50;k++){if(await p.T(s))return true;await sleep(200)}return false};
  p.shot=async n=>{if(SHOTS){await sleep(400);await p.screenshot({path:`${SHOTS}/${n}.png`})}};return p}
const S={phone:{width:412,height:860},tablet:{width:912,height:1368},pc:{width:1280,height:800}};
for(const [n,vp] of Object.entries(S)){console.log(n);const touch=n!=='pc',p=await open(vp,{touch});
  await p.shot(n+'-schedule');
  await p.T(`go('sync')`);await sleep(500);ok(await p.locator('[data-ts=connect]').isVisible()&&!(await p.locator('[data-a=syncon]').count()),'Sync phone and PC shows "Connect for templates only"');await p.shot(n+'-sync');
  await p.press('[data-ts=connect]');await p.dlg(/Yes, connect/);ok(await p.wait(`TS.last>0`),'tapping it opens Google and connects');
  ok((await p.evaluate(()=>window.__scope))==='https://www.googleapis.com/auth/drive.appdata','asks Google for the app folder only');
  await sleep(500);ok(/Connected as company/.test(await p.locator('main').first().textContent()),'the screen shows it is connected');ok(await p.locator('[data-slight].ok').count()>0,'the sync light is green');await sleep(2500);await p.shot(n+'-sync-connected');
  ok(!p.calls.some(u=>/calendar|name contains '(?!templates)|deleted\.json/.test(u)),'no calendar or full sync calls');
  ok(await p.T(`!OG.on()&&!Sync.on()&&!DBK.on()`),'full sync stays off');
  await p.T(`TS.off();S.mg='google';mgWide()?go('menu'):(S.mg='google',go('mgrp'))`);await sleep(600);ok(await p.locator('#st-google [data-ts=connect]').isVisible(),'More > Google and automations shows Live templates (Google)');await p.shot(n+'-google');
  await p.T(`go('templates')`);await sleep(500);ok(await p.locator('[data-ts=connect]').isVisible(),'Templates screen shows it too');
  await p.press('[data-slight]');await p.dlg(/Connect for templates only/);await p.dlg(/Yes, connect/);ok(await p.wait(`TS.on()&&TS.last>0`),'tapping the gray light offers to connect, and connects');
  if(n==='phone'){await p.T(`TS.off();go('menu')`);await sleep(500);await p.fill('#mgq','live templates');await sleep(900);ok(/Google and automations|Live templates/i.test(await p.locator('#mgres').textContent()),'"Find a setting" finds it')}
  await p.context().close()}
console.log('weak signal');
{const p=await open(S.phone,{delay:6500});await p.T(`go('sync')`);await sleep(200);await p.press('[data-ts=connect]');await p.dlg(/Open Google sign-in/);await p.dlg(/Yes, connect/);ok(await p.wait(`TS.last>0`)&&!(await p.evaluate(()=>window.__pop.includes('blocked'))),'Google loads slowly: asks for one more tap, window is not blocked');await p.context().close()}
console.log('app reopened after the hour ran out');
{const p=await open(S.phone,{expired:true});ok(await p.locator('[data-slight].warn').count()>0,'light is yellow');await p.press('main .muted, main');ok(await p.wait(`!!TS.token()&&TS.last>0`),'next tap renews by itself');await p.context().close()}
{const p=await open(S.phone,{expired:true});await p.evaluate(()=>window.__fail=1);await p.T(`go('sync')`);await sleep(300);await p.press('main .muted');ok(await p.wait(`!!TS.err`),'a renewal that fails says so');ok(await p.locator('[data-slight].bad').count()>0,'light is red');
  await p.evaluate(()=>window.__fail=0);await p.press('[data-ts=check]');ok(await p.wait(`!!TS.token()&&!TS.err&&TS.last>0`),'Sync now then signs in');await p.context().close()}
{const p=await open(S.phone,{expired:true,mail:'someone.else@example.com'});await p.T(`TS.qf=1;go('sync')`);await sleep(300);await p.press('[data-ts=check]');await sleep(1500);ok(!(await p.T(`TS.token()`))&&!p.calls.some(u=>/files/.test(u)),'a different Google account is turned away before anything is shared');await p.context().close()}
await b.close();srv.close();console.log(bad.length?bad.length+' problem(s): '+bad.join(' | '):'all passed');process.exit(bad.length?1:0);
