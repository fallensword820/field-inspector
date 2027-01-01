// Builds the installable offline app into ./docs (served by GitHub Pages) from the parts in src/app/
import fs from 'fs';
import {readApp} from './appsrc.mjs';
import {execSync} from 'child_process';
const app=readApp().replace("/*SIGN_GS*/''",()=>JSON.stringify(fs.readFileSync('src/signing.gs','utf8')).replace(/<\//g,'<\\/')).replace("/*SIGN_HTML*/''",()=>JSON.stringify(fs.readFileSync('src/sign.html','utf8')).replace(/<\//g,'<\\/').replace(/<!/g,'<\\u0021')).replace("/*BOOK_HTML*/''",()=>JSON.stringify(fs.readFileSync('src/book.html','utf8')).replace(/<\//g,'<\\/').replace(/<!/g,'<\\u0021')).replace("/*REQ_GS*/''",()=>JSON.stringify(fs.readFileSync('src/requests.gs','utf8')).replace(/<\//g,'<\\/')).replace("/*AUTO_GS*/''",()=>JSON.stringify(fs.readFileSync('src/automations.gs','utf8')).replace(/<\//g,'<\\/')).replace("/*STAY_GS*/''",()=>JSON.stringify(fs.readFileSync('src/stay.gs','utf8')).replace(/<\//g,'<\\/')).replace("/*APP_BUILD*/{v:'dev',t:0}",()=>JSON.stringify({v:'1.'+execSync('git rev-list --count HEAD').toString().trim()+'',t:Date.now()}));
const V=Date.now().toString(36);
fs.mkdirSync('docs/vendor',{recursive:true});
const head=`<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#16324f">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon-192.png">
<link rel="apple-touch-icon" href="icon-192.png">
</head><body>`;
// Updates: look for a new version when the app is opened or comes back on screen (and every 30 min), then offer a one-tap update.
// "Update now" shows in the top bar (window.fiUpdBar, src/app/07f-check-updates.js). The floating box here is only a rescue for a version whose own script fails to start.
// The "Check for updates" button (src/app/07f-check-updates.js) uses fiUpdShow and fiCache from here.
const tail=`<script>window.fiCache='fi-${V}';if('serviceWorker' in navigator)addEventListener('load',()=>{const had=!!navigator.serviceWorker.controller;navigator.serviceWorker.register('sw.js').then(r=>{const up=()=>r.update().catch(()=>{});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')up()});setInterval(up,30*60e3)}).catch(()=>{});const show=window.fiUpdShow=()=>{if(window.fiUpdBar)return window.fiUpdBar();if(document.getElementById('fiupd'))return;const d=document.createElement('div');d.id='fiupd';d.style.cssText='position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:10000;background:#16324f;color:#fff;border-radius:12px;padding:10px 12px 10px 16px;display:flex;gap:12px;align-items:center;font:15px/1.3 system-ui,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.3);max-width:calc(100% - 24px)';d.innerHTML='<span>A newer version of the app is ready.</span><button type=button style="font:600 15px system-ui,sans-serif;background:#fff;color:#16324f;border:0;border-radius:8px;padding:10px 14px;min-height:44px;cursor:pointer">Update now</button>';d.querySelector('button').onclick=()=>location.reload();document.body.appendChild(d)};navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had)show()})});</script></body></html>`;
fs.writeFileSync('docs/index.html',head+app+tail);
fs.copyFileSync('vendor/docx.js','docs/vendor/docx.js');for(const f of ['pdf.min.js','pdf.worker.min.js'])fs.copyFileSync('vendor/'+f,'docs/vendor/'+f);
fs.mkdirSync('docs/vendor/spell',{recursive:true});for(const f of fs.readdirSync('vendor/spell'))fs.copyFileSync('vendor/spell/'+f,'docs/vendor/spell/'+f);
fs.mkdirSync('docs/vendor/fonts',{recursive:true});for(const f of fs.readdirSync('vendor/fonts'))fs.copyFileSync('vendor/fonts/'+f,'docs/vendor/fonts/'+f);
fs.mkdirSync('docs/vendor/ocr',{recursive:true});for(const f of fs.readdirSync('vendor/ocr'))fs.copyFileSync('vendor/ocr/'+f,'docs/vendor/ocr'+'/'+f);
fs.mkdirSync('docs/refs',{recursive:true});for(const f of fs.readdirSync('src/refs'))fs.copyFileSync('src/refs/'+f,'docs/refs/'+f);
fs.writeFileSync('docs/manifest.webmanifest',JSON.stringify({name:'Field Inspector',short_name:'Inspector',start_url:'./',scope:'./',display:'standalone',background_color:'#eef1f4',theme_color:'#16324f',
 icons:[{src:'icon-192.png',sizes:'192x192',type:'image/png'},{src:'icon-512.png',sizes:'512x512',type:'image/png'},{src:'icon-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'}]},null,1));
fs.writeFileSync('docs/sw.js',`const C='fi-${V}';const FILES=${JSON.stringify(['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','vendor/docx.js','vendor/pdf.min.js','vendor/pdf.worker.min.js','vendor/spell/typo.js','vendor/spell/en_US.aff','vendor/spell/en_US.dic',...fs.readdirSync('src/refs').map(f=>'refs/'+f)])};
/* Font files (about 2 MB): their own cache too. Change the number when a font file changes; a new file is added by itself */
const FC='fonts-fi-1';const FNTS=${JSON.stringify(fs.readdirSync('vendor/fonts').filter(f=>f.endsWith('.ttf')).map(f=>'vendor/fonts/'+f))};
/* Data plate reader files (about 7 MB): their own cache, downloaded once and kept across app updates */
const OC='ocr-fi-7';const OCR=['vendor/ocr/tesseract.min.js','vendor/ocr/worker.min.js','vendor/ocr/tesseract-core-simd-lstm.wasm.js','vendor/ocr/eng.traineddata.gz'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>caches.open(FC).then(async c=>{for(const f of FNTS)if(!(await c.match(f)))await c.add(f)}).catch(()=>{})).then(()=>caches.open(OC).then(async c=>{for(const f of OCR)if(!(await c.match(f)))await c.add(f)}).catch(()=>{})).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('fi-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
 const own=/\\/vendor\\/(ocr|fonts)\\//.exec(new URL(e.request.url).pathname);if(own){e.respondWith(caches.open(own[1]==='ocr'?OC:FC).then(c=>c.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).then(res=>{if(res.ok)c.put(e.request,res.clone());return res}))));return}
 e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>{
  const net=fetch(e.request).then(res=>{if(res.ok&&new URL(e.request.url).origin===location.origin){const cp=res.clone();caches.open(C).then(c=>c.put(e.request,cp))}return res}).catch(()=>r);
  return r||net;}))});
`);
console.log('built',V);
for(const f of ['icon-192.png','icon-512.png'])fs.copyFileSync('assets/'+f,'docs/'+f);
fs.writeFileSync('docs/.nojekyll','');

// Signing page clients open from the agreement email (on the app's own address)
fs.mkdirSync('docs/sign',{recursive:true});fs.copyFileSync('src/sign.html','docs/sign/index.html');
// Online booking page
fs.mkdirSync('docs/book',{recursive:true});fs.copyFileSync('src/book.html','docs/book/index.html');
// Android: opens Zillow in the browser instead of the Zillow app
fs.mkdirSync('docs/zillow',{recursive:true});fs.copyFileSync('src/zillow.html','docs/zillow/index.html');
