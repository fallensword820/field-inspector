/* ---------- Smaller files in Google Drive (stress test 2026-12-30) ----------
   An inspection holds its whole template twice (its own rooms and the copy it was started from), so every sync sent about 4 MB, also on
   mobile data. Now inspections are sent packed: each comment list is written once, then everything is gzipped (about 20 times smaller).
   - Reading knows both kinds by the first two bytes, so files from before this stay readable and are replaced the next time they change.
   - App versions before this one can't read a packed file: they skip or stop on it and never write over it. After a roll back to such a version,
     inspections changed since then don't come down until the app is updated again. To send plain files again: ON:false.
   - Templates are read both ways but still sent plain: the test version writes them to the same Google Drive the live app reads, and they are only
     sent when something in them really changed (USES, 03e).
   - Backup files, restore points and files sent by cable are not packed. Test: tests/packed-files.mjs */
const PACK={ON:true,
  can:()=>typeof CompressionStream!=='undefined'&&typeof DecompressionStream!=='undefined',
  /* comment lists out of a record. Use counts differ between the two copies, so they stay in place: {$c: list number, u: {comment number: count}} */
  tie(r){const L=[],at=new Map(),secs=a=>!Array.isArray(a)?a:a.map(s=>!s||!Array.isArray(s.items)?s:{...s,items:s.items.map(it=>{if(!it||!Array.isArray(it.comments)||it.comments.length<2)return it;
      const u={},l=it.comments.map((c,i)=>{if(!c||typeof c!=='object'||!('uses' in c))return c;u[i]=c.uses;return {...c,uses:0}}),k=JSON.stringify(l);let n=at.get(k);if(n===undefined){at.set(k,n=L.length);L.push(l)}
      return {...it,comments:{$c:n,u}}})});
    const o={...r};if(r.sections)o.sections=secs(r.sections);if(r.library)o.library=secs(r.library);o._pk={v:1,L};return o},
  untie(o){const P=o._pk;if(!P)return o;if(P.v!==1)throw new Error('This file needs a newer version of the app.');delete o._pk;
    for(const k of ['sections','library'])for(const s of Array.isArray(o[k])?o[k]:[])for(const it of s&&s.items||[]){const c=it&&it.comments;if(c&&!Array.isArray(c)&&c.$c!==undefined)it.comments=P.L[c.$c].map((x,i)=>x&&typeof x==='object'?{...x,...(i in c.u?{uses:c.u[i]}:{})}:x)}
    return o},
  async blob(r){const J=x=>new Blob([JSON.stringify(x)],{type:'application/json'});if(!this.ON||!this.can())return J(r);
    const b=await new Response(J(this.tie(r)).stream().pipeThrough(new CompressionStream('gzip'))).blob();return new Blob([b],{type:'application/gzip'})},
  /* the text of a record's file, plain or packed. A cut off file throws, like damaged text does. */
  async text(b){const h=new Uint8Array(await b.slice(0,2).arrayBuffer());if(h[0]!==0x1f||h[1]!==0x8b)return b.text();
    if(!this.can())throw new Error('This browser is too old to read this file. Update the browser.');
    return JSON.stringify(this.untie(JSON.parse(await new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).text())))}};
