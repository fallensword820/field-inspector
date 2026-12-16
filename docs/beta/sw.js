<<<<<<< Updated upstream
const C='fib-mxqf63du';const FILES=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png","vendor/docx.js","vendor/pdf.min.js","vendor/pdf.worker.min.js","refs/grading.jpg","refs/master-cmts.json","refs/master-tidy.json","refs/vegetation.jpg"];
=======
const C='fib-mxqftb5k';const FILES=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png","vendor/docx.js","vendor/pdf.min.js","vendor/pdf.worker.min.js","refs/grading.jpg","refs/master-cmts.json","refs/master-tidy.json","refs/vegetation.jpg"];
>>>>>>> Stashed changes
/* Data plate reader files (about 7 MB): their own cache, downloaded once and kept across app updates */
const OC='ocr-fib-7';const OCR=['vendor/ocr/tesseract.min.js','vendor/ocr/worker.min.js','vendor/ocr/tesseract-core-simd-lstm.wasm.js','vendor/ocr/eng.traineddata.gz'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>caches.open(OC).then(async c=>{for(const f of OCR)if(!(await c.match(f)))await c.add(f)}).catch(()=>{})).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('fib-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
 if(new URL(e.request.url).pathname.includes('/vendor/ocr/')){e.respondWith(caches.open(OC).then(c=>c.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).then(res=>{if(res.ok)c.put(e.request,res.clone());return res}))));return}
 e.respondWith(caches.match(e.request,{ignoreSearch:true,cacheName:C}).then(r=>{
  const net=fetch(e.request).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(e.request,cp))}return res}).catch(()=>r);
  return r||net;}))});
