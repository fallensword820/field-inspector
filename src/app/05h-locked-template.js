/* ---------- A locked master template in the editor (Jacob 2026-12-31: "the back button won't let me leave, keeps saying it's not saved") ----------
   Lock and Unlock save the template themselves, so the editor then counts as saved (setLock takes a new snapshot for isDirty).
   While it is locked every box and button that would change it is off, because Save refuses a locked master: a change made there could not be kept.
   Looking, searching, copying and the colors of this device still work (OK). The editor is redrawn in pieces (tiPatch, TLITE), so an observer
   switches each new piece off. A new button in the editor that only looks at things goes in OK. Test: tests/template-lock.mjs */
const TLOCK={OK:new Set(['tplcopy','tplunlock','exword','expdf','tsttpl','tplkeys','edshut','edshutall','ticmt','tsgo','tscopy','tc2lib','tpldup','tpldel','edcol','rbset']),
  on:()=>S.view==='tpl'&&!!S.tpl&&!!S.tpl.locked,
  look(){if(!this.on())return;const m=document.getElementById('tplmain');if(!m)return;m.classList.add('tpllk');
    for(const x of m.querySelectorAll('input:enabled,textarea:enabled,select:enabled,button:enabled'))if(x.type!=='search'&&!(x.dataset.a&&this.OK.has(x.dataset.a)))x.disabled=true;
    for(const x of m.querySelectorAll('[contenteditable="true"]'))x.contentEditable='false'},
  async set(on){const t=S.tpl;shFlush();await TPM.fresh(t);/* another device's changes came in while this was open */
    if(on)for(const s of t.sections){s.items=s.items.filter(i=>i.name.trim());for(const i of s.items)i.comments=(i.comments||[]).map(cm).map(c=>({...c,t:c.t.trim()})).filter(c=>c.t)}
    t.locked=on;t.updatedAt=Date.now();await DB.put('templates',t);if(S.view!=='tpl'||S.tpl!==t)return;
    LSNAP.tpl={obj:t,json:GUARD.tpl.str(t)};await rerender();toast(on?'Saved and locked as a master':'Unlocked')}};
new MutationObserver(()=>TLOCK.look()).observe($app,{childList:true,subtree:true});
