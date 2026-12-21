// The app's source is split into parts by area in src/app/ (Jacob 2026-12-21).
// readApp() glues them back together, in file-name order, into the same single page the app has always been.
// The parts are pieces of ONE page, not standalone files: the app's main script opens in 00-page.html,
// one wrapper (()=>{ 'use strict'; ... })() starts in 01-helpers.js and closes in 14-boot.js.
// To add a part, give it a number that puts it in the right place (for example 08b-....js).
import fs from 'fs';
export const APP_DIR = 'src/app';
export function appParts() {
  if (fs.existsSync('src/app.html')) throw new Error('src/app.html is back, but the app now lives in src/app/ (split by area). Move the change into the matching file in src/app/ and delete src/app.html.');
  return fs.readdirSync(APP_DIR).filter(f => /\.(html|js|css)$/.test(f)).sort().map(f => APP_DIR + '/' + f);
}
export function readApp() {
  return appParts().map(f => fs.readFileSync(f, 'utf8')).join('');
}
