// Builds the TEST (beta) copy of the app into ./docs/beta from the parts in src/app/.
// It is a separate app at /field-inspector/beta/: its own data (database, settings), its own offline cache and its own home-screen icon,
// so testing it never touches the live app or its data. The live app (./docs) is only rebuilt by build.mjs, after approval.
import fs from 'fs';
import {readApp} from './appsrc.mjs';
import {execSync} from 'child_process';
let app=readApp().replace("/*SIGN_GS*/''",()=>JSON.stringify(fs.readFileSync('src/signing.gs','utf8')).replace(/<\//g,'<\\/')).replace("/*SIGN_HTML*/''",()=>JSON.stringify(fs.readFileSync('src/sign.html','utf8')).replace(/<\//g,'<\\/').replace(/<!/g,'<\\u0021')).replace("/*BOOK_HTML*/''",()=>JSON.stringify(fs.readFileSync('src/book.html','utf8')).replace(/<\//g,'<\\/').replace(/<!/g,'<\\u0021')).replace("/*REQ_GS*/''",()=>JSON.stringify(fs.readFileSync('src/requests.gs','utf8')).replace(/<\//g,'<\\/')).replace("/*AUTO_GS*/''",()=>JSON.stringify(fs.readFileSync('src/automations.gs','utf8')).replace(/<\//g,'<\\/')).replace("/*STAY_GS*/''",()=>JSON.stringify(fs.readFileSync('src/stay.gs','utf8')).replace(/<\//g,'<\\/')).replace("/*APP_BUILD*/{v:'dev',t:0}",()=>JSON.stringify({v:'1.'+execSync('git rev-list --count HEAD').toString().trim()+' test',t:Date.now()}));
const sub=(a,b)=>{if(!app.includes(a))throw new Error('beta build: not found: '+a);app=app.split(a).join(typeof b==='function'?b():b)};
sub("indexedDB.open('field-inspector',","indexedDB.open('field-inspector-beta',");
// The same for the way back in after a roll back, which opens the database without a version number. beta-seed.js, added further down, reads the live templates on purpose (read only).
sub("indexedDB.open('field-inspector')","indexedDB.open('field-inspector-beta')");
if(/indexedDB\.open\((?!'field-inspector-beta'[,)])/.test(app))throw new Error('beta build: a database is opened under another name than field-inspector-beta');
sub("localStorage.getItem('fi_'","localStorage.getItem('fib_'");sub("localStorage.setItem('fi_'","localStorage.setItem('fib_'");sub("localStorage.removeItem('fi_'","localStorage.removeItem('fib_'");
sub("<title>Field Inspector</title>","<title>Field Inspector TEST</title>");
// Fake data that always stays in the test version, plus a Reset test data button in More
sub("/* ---------- Boot ---------- */",()=>fs.readFileSync('src/beta-seed.js','utf8')+"\n/* ---------- Boot ---------- */");
sub("  await addBuiltinRefs();\n","  await addBuiltinRefs();\n  /* after Start fresh, the fake data stays away until Reset test data */\n  try{if(!localGet('freshdone'))await betaSeed(false)}catch(e){console.warn('test data',e)}\n  /* Google for templates only: end any full Google connection, then look for new live templates */\n  if(betaGoogleLock())setTimeout(()=>toast('The test version now connects to Google for templates only. Its full Google sync was turned off.'),2500);\n  setTimeout(()=>TS.auto(),4000);\n");
sub("return topbar('Templates')+`<main>","return topbar('Templates')+`<main>${await tsCard()}${await liveDiffCard()}");
/* More > Google and automations: the templates-only card instead of the full Google account card; also found by "Find a setting" */
sub("p[i+1];return o};","p[i+1];if(o.google!==undefined)o.google=tsHtml('st-google');if(o.sync)o.sync='';return o};");
sub("const slTip=st=>st?","const slTip=st=>!OG.on()&&!Sync.on()?TS.tip():st?");
sub("<!--BETA_MORE-->","<div class=\"card\" style=\"border-color:#b3261e\"><b>Test version</b><div class=\"muted\">Fake inspections, clients, agents and jobs are always kept here for trying things out. Google is used only to share templates with the live app (Google and automations, or the Templates screen); everything else stays on this device.</div><button class=\"btn\" data-demoreset>Reset test data</button><button class=\"btn\" data-demonew>Try the new device screen</button></div><div class=\"card\" style=\"border-color:#b3261e\"><b>Big fake data</b><div class=\"muted\">Loads a large amount of fake data (up to 2 years at your volume) to check how the app feels with a full archive. Same data as the stress test. Ids start with sim-.</div><div class=\"row\"><button class=\"btn grow\" data-simload>Load big fake data</button><button class=\"btn grow\" data-simclear>Remove big fake data</button></div></div><div class=\"card\" style=\"border-color:#b3261e\"><b>Copy templates from the live app</b><div class=\"muted\">Brings copies of your real templates from the live app on this device into the test version. The live app is only read, never changed.</div><button class=\"btn primary\" data-livecopy>Copy templates from live app</button></div>");
const V=Date.now().toString(36),stamp=new Date().toLocaleString('en-US',{timeZone:'America/New_York',dateStyle:'medium',timeStyle:'short'});
const banner=`<style>body .top{box-shadow:inset 0 -3px #ff5a4f}</style><div style="background:#b3261e;color:#fff;text-align:center;font:700 12px/1.4 system-ui,sans-serif;padding:4px 8px">TEST VERSION (built ${stamp}) · separate data · not the live app · Google: templates only</div>`;/* Not sticky: it covered the top bar (Undo, sync light, ⋮) once the page was scrolled. The red line under the top bar stays in view instead. */
const D='docs/beta';fs.mkdirSync(D+'/vendor',{recursive:true});fs.mkdirSync(D+'/refs',{recursive:true});
const head=`<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#b3261e">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon-192.png">
</head><body>${banner}`;
// Updates: look for a new version when the app is opened or comes back on screen (and every 30 min), then offer a one-tap update.
// "Update now" shows in the top bar (window.fiUpdBar, src/app/07f-check-updates.js). The floating box here is only a rescue for a version whose own script fails to start.
// The "Check for updates" button (src/app/07f-check-updates.js) uses fiUpdShow and fiCache from here.
const tail=`<script>window.fiCache='fib-${V}';if('serviceWorker' in navigator)addEventListener('load',()=>{const had=!!navigator.serviceWorker.controller;navigator.serviceWorker.register('sw.js',{scope:'./'}).then(r=>{const up=()=>r.update().catch(()=>{});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')up()});setInterval(up,30*60e3)}).catch(()=>{});const show=window.fiUpdShow=()=>{if(window.fiUpdBar)return window.fiUpdBar();if(document.getElementById('fiupd'))return;const d=document.createElement('div');d.id='fiupd';d.style.cssText='position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:10000;background:#16324f;color:#fff;border-radius:12px;padding:10px 12px 10px 16px;display:flex;gap:12px;align-items:center;font:15px/1.3 system-ui,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.3);max-width:calc(100% - 24px)';d.innerHTML='<span>A newer version of the app is ready.</span><button type=button style="font:600 15px system-ui,sans-serif;background:#fff;color:#16324f;border:0;border-radius:8px;padding:10px 14px;min-height:44px;cursor:pointer">Update now</button>';d.querySelector('button').onclick=()=>location.reload();document.body.appendChild(d)};navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had)show()})});</script></body></html>`;
fs.writeFileSync(D+'/index.html',head+app+tail);
fs.copyFileSync('vendor/docx.js',D+'/vendor/docx.js');for(const f of ['pdf.min.js','pdf.worker.min.js'])fs.copyFileSync('vendor/'+f,D+'/vendor/'+f);
fs.mkdirSync(D+'/vendor/spell',{recursive:true});for(const f of fs.readdirSync('vendor/spell'))fs.copyFileSync('vendor/spell/'+f,D+'/vendor/spell/'+f);
fs.mkdirSync(D+'/vendor/fonts',{recursive:true});for(const f of fs.readdirSync('vendor/fonts'))fs.copyFileSync('vendor/fonts/'+f,D+'/vendor/fonts/'+f);
fs.mkdirSync(D+'/vendor/ocr',{recursive:true});for(const f of fs.readdirSync('vendor/ocr'))fs.copyFileSync('vendor/ocr/'+f,D+'/vendor/ocr'+'/'+f);
for(const f of fs.readdirSync('src/refs'))fs.copyFileSync('src/refs/'+f,D+'/refs/'+f);
for(const f of ['icon-192.png','icon-512.png'])fs.copyFileSync('assets/'+f,D+'/'+f);
fs.writeFileSync(D+'/manifest.webmanifest',JSON.stringify({id:'./',name:'Field Inspector TEST',short_name:'Inspector TEST',start_url:'./',scope:'./',display:'standalone',background_color:'#eef1f4',theme_color:'#b3261e',
 icons:[{src:'icon-192.png',sizes:'192x192',type:'image/png'},{src:'icon-512.png',sizes:'512x512',type:'image/png'}]},null,1));
// Own cache prefix, and it only ever deletes its own old caches (never the live app's)
fs.writeFileSync(D+'/sw.js',`const C='fib-${V}';const FILES=${JSON.stringify(['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','vendor/docx.js','vendor/pdf.min.js','vendor/pdf.worker.min.js','vendor/spell/typo.js','vendor/spell/en_US.aff','vendor/spell/en_US.dic',...fs.readdirSync('src/refs').map(f=>'refs/'+f)])};
/* Font files (about 2 MB): their own cache too. Change the number when a font file changes; a new file is added by itself */
const FC='fonts-fib-1';const FNTS=${JSON.stringify(fs.readdirSync('vendor/fonts').filter(f=>f.endsWith('.ttf')).map(f=>'vendor/fonts/'+f))};
/* Data plate reader files (about 7 MB): their own cache, downloaded once and kept across app updates */
const OC='ocr-fib-7';const OCR=['vendor/ocr/tesseract.min.js','vendor/ocr/worker.min.js','vendor/ocr/tesseract-core-simd-lstm.wasm.js','vendor/ocr/eng.traineddata.gz'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>caches.open(FC).then(async c=>{for(const f of FNTS)if(!(await c.match(f)))await c.add(f)}).catch(()=>{})).then(()=>caches.open(OC).then(async c=>{for(const f of OCR)if(!(await c.match(f)))await c.add(f)}).catch(()=>{})).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('fib-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
 const own=/\\/vendor\\/(ocr|fonts)\\//.exec(new URL(e.request.url).pathname);if(own){e.respondWith(caches.open(own[1]==='ocr'?OC:FC).then(c=>c.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).then(res=>{if(res.ok)c.put(e.request,res.clone());return res}))));return}
 e.respondWith(caches.match(e.request,{ignoreSearch:true,cacheName:C}).then(r=>{
  const net=fetch(e.request).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(e.request,cp))}return res}).catch(()=>r);
  return r||net;}))});
`);
console.log('beta built',V);

// Signing page clients open from the agreement email (on the app's own address)
fs.mkdirSync('docs/beta/sign',{recursive:true});fs.copyFileSync('src/sign.html','docs/beta/sign/index.html');
// Online booking page
fs.mkdirSync('docs/beta/book',{recursive:true});fs.copyFileSync('src/book.html','docs/beta/book/index.html');
// Android: opens Zillow in the browser instead of the Zillow app
fs.mkdirSync('docs/beta/zillow',{recursive:true});fs.copyFileSync('src/zillow.html','docs/beta/zillow/index.html');
