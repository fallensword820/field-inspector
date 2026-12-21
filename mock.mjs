// Builds the "mock view": the app with fake test data in its own separate database.
// node mock.mjs [out.html]  (default: mock/out/index.html, not committed)
import fs from 'fs';
import { readApp } from './appsrc.mjs';
const out = process.argv[2] || 'mock/out/index.html';
let h = readApp();
const swap = (a, b) => { if (!h.includes(a)) throw new Error('mock build: not found: ' + a); h = h.split(a).join(b); };
swap("indexedDB.open('field-inspector',", "indexedDB.open('field-inspector-mock',");
swap("'fi_", "'fim_");
const i = h.indexOf('<script>'); if (i < 0) throw new Error('no app script');
h = h.slice(0, i) + '<script type="text/plain" id="appsrc">' + h.slice(i + 8);
const bar = `<div id="mockbar" style="background:#6a3fa0;color:#fff;font:600 13px/1.3 system-ui,sans-serif;padding:7px 12px;display:flex;gap:10px;align-items:center;justify-content:space-between">
<span>Mock view: fake information for testing. Your real app is not touched.</span>
<button type="button" onclick="location.hash='#reset';location.reload()" style="font:inherit;background:#fff;color:#6a3fa0;border:0;border-radius:6px;padding:6px 10px;min-height:32px;cursor:pointer">Start over</button></div>`;
swap('<div id="app">', bar + '<div id="app">');
h = '<!DOCTYPE html>\n<meta charset="utf-8">\n' + h + '\n<script>\n' + fs.readFileSync('mock/seed.js', 'utf8') + '\n</script>\n';
fs.mkdirSync(out.replace(/[^/]+$/, ''), { recursive: true });
fs.writeFileSync(out, h);
console.log('mock view written to', out, Math.round(h.length / 1024) + ' KB');
