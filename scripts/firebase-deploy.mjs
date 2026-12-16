// Uploads the docs folder (live app + /beta/ test version) to Firebase Hosting through its REST API.
// Run by .github/workflows/firebase-hosting.yml with a short-lived Google access token in GOOGLE_TOKEN.
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import crypto from 'crypto';

const SITE = process.env.FIREBASE_SITE || 'fieldinspector-daa5b';
const ROOT = 'docs';
const TOKEN = process.env.GOOGLE_TOKEN;
if (!TOKEN) throw new Error('GOOGLE_TOKEN is missing');
const API = 'https://firebasehosting.googleapis.com/v1beta1/';

async function call(url, opt = {}) {
  const r = await fetch(url, { ...opt, headers: { Authorization: 'Bearer ' + TOKEN, ...(opt.json ? { 'Content-Type': 'application/json' } : {}), ...(opt.headers || {}) }, body: opt.json ? JSON.stringify(opt.json) : opt.body });
  const t = await r.text();
  if (!r.ok) throw new Error(`${opt.method || 'GET'} ${url} -> ${r.status} ${t}`);
  return t ? JSON.parse(t) : {};
}

const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => {
  const p = path.join(d, e.name);
  if (e.name.startsWith('.')) return [];
  return e.isDirectory() ? walk(p) : [p];
});

const files = {}, blobs = {};
for (const f of walk(ROOT)) {
  const gz = zlib.gzipSync(fs.readFileSync(f), { level: 9 });
  const h = crypto.createHash('sha256').update(gz).digest('hex');
  files['/' + path.relative(ROOT, f).split(path.sep).join('/')] = h;
  blobs[h] = gz;
}
console.log(Object.keys(files).length, 'files');

const noCache = { 'Cache-Control': 'no-cache' };
const version = await call(`${API}sites/${SITE}/versions`, {
  method: 'POST',
  json: { config: { headers: [{ glob: '**/sw.js', headers: noCache }, { glob: '**/*.html', headers: noCache }, { glob: '**/*.webmanifest', headers: noCache }, { glob: '/', headers: noCache }, { glob: '/beta/', headers: noCache }] } },
});
console.log('version', version.name);

const pop = await call(`${API}${version.name}:populateFiles`, { method: 'POST', json: { files } });
const need = pop.uploadRequiredHashes || [];
console.log('uploading', need.length, 'changed files');
for (const h of need) {
  for (let tries = 1; ; tries++) {
    try { await call(`${pop.uploadUrl}/${h}`, { method: 'POST', body: blobs[h], headers: { 'Content-Type': 'application/octet-stream' } }); break; }
    catch (e) { if (tries >= 4) throw e; await new Promise(r => setTimeout(r, 2000 * tries)); }
  }
}

await call(`${API}${version.name}?update_mask=status`, { method: 'PATCH', json: { status: 'FINALIZED' } });
const rel = await call(`${API}sites/${SITE}/releases?versionName=${encodeURIComponent(version.name)}`, { method: 'POST', json: { message: process.env.GITHUB_SHA || '' } });
console.log('released', rel.name, `https://${SITE}.web.app`);
