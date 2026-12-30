// Edit template: "Find repeated comments" (Jacob 2026-12-30). Fake data only. Run: node build-beta.mjs && node tests/repeated-comments.mjs
import {start} from './_app.mjs';
const {open,ok,done}=await start();
for(const size of ['phone','pc']){const p=await open(size),wait=ms=>p.waitForTimeout(ms);
  const load=async()=>{await p.T(`(async()=>{await refreshMLbl();const c=(t,o={})=>({t,color:'',hl:'',uses:0,...o});
    const L=()=>[c('The outlet was loose. Have it repaired.',{sc:'a',uses:1}),c('the outlet was loose, have it repaired',{sc:'b',uses:4}),c('The switch did not work.',{sc:'x'})];
    const t={id:'tpl-rep',name:'Repeat test',sections:[
      {id:'s1',name:'Bedroom',items:[{id:'i1',name:'Electric',share:'g1',comments:L()}]},{id:'s2',name:'Office',items:[{id:'i2',name:'Electric',share:'g1',comments:L()}]},
      {id:'s3',name:'Roof',items:[{id:'i3',name:'Covering',mats:['Metal','Shingles'],comments:[c('No damage was seen.',{mg:'m|Metal'}),c('No damage was seen.',{mg:'m|Shingles'}),
        c('The shingles on the north side were worn and need to be replaced soon.'),c('The shingles on the south side were worn and need to be replaced soon.'),c('Missing flashing.',{uses:9}),c('Missing flashing.',{def:true}),c('Missing  flashing')]}]}]};
    await DB.put('templates',t);S.stack=[{view:'home',sec:0}];S.tpl=await DB.get('templates','tpl-rep');S.openCmt=null;S.view='tpl';await render()})()`);await wait(700)};
  const list=k=>p.T(`DUPC.F.${k}.map(g=>[g.s.name,g.it.name,g.n,g.L.map(x=>x.c.t)])`),cnt=()=>p.T(`S.tpl.sections.map(s=>s.items.map(i=>i.comments.length).join()).join()`);
  await load();await p.click('[data-a="dupc"]');
  let F=await list('same');ok(F.length===2&&F[0][2]===2&&F[0][3].length===2&&F[1][3].length===3,size+': same words, linked rooms listed once',JSON.stringify(F));
  F=await list('near');ok(F.length===1&&/north/.test(F[0][3][0]),size+': almost the same',JSON.stringify(F));
  F=await list('other');ok(F.length===1&&F[0][3].length===2,size+': same words under another option is listed apart',JSON.stringify(F));
  await p.click('[data-dtab="near"]');ok((await p.locator('.dupbody mark').allTextContents()).join()==='north,south',size+': the words that differ are marked');await p.shot('near');
  await p.click('[data-dtab="same"]');await p.shot('same');
  ok(await p.locator('[data-dundo]').isHidden(),size+': no Undo before a change');
  /* one × tap does nothing, two delete */
  const x=p.locator('[data-ddel="0:0"]');await x.click();await wait(100);ok(await cnt()==='3,3,7',size+': one tap on × deletes nothing');await x.click();await wait(300);
  ok(await cnt()==='2,2,7',size+': two taps delete it in both linked rooms',await cnt());
  ok(await p.T(`S.tpl.sections[0].items[0].comments[0].uses`)===5,size+': its use count goes to the one that stays');
  await p.click('[data-dundo]');await wait(700);ok(await cnt()==='3,3,7',size+': Undo brings it back',await cnt());
  await p.click('[data-dkeep="1"]');await wait(300);
  const k=await p.T(`S.tpl.sections[2].items[0].comments.filter(c=>/flashing/.test(c.t)).map(c=>[c.t,!!c.def,c.uses])`);ok(JSON.stringify(k)==='[["Missing flashing.",true,9]]',size+': Keep one keeps the default',JSON.stringify(k));
  await p.click('[data-dundo]');await wait(700);
  await p.click('[data-dall]');await p.locator('.overlay').last().getByText('Delete them').click();await wait(400);
  ok(await cnt()==='2,2,5'&&!(await list('same')).length,size+': Keep one of each',await cnt());ok(/^4 deleted, counting linked/.test(await p.locator('.dupsay').textContent()),size+': says how many',await p.locator('.dupsay').textContent());
  await p.click('[data-ddone]');await wait(500);ok(!(await p.locator('.dupdlg').count())&&(await p.T(`DB.get('templates','tpl-rep').then(t=>t.sections[2].items[0].comments.length)`))===7,size+': nothing is stored before Save template');
  await p.T(`tplSave()`);ok(await p.T(`DB.get('templates','tpl-rep').then(t=>t.sections.map(s=>s.items[0].comments.length).join())`)==='2,2,5',size+': Save template stores it');
  /* Show goes to the comment */
  await p.click('[data-a="dupc"]');await p.click('[data-dtab="near"]');await p.click('[data-dgo="0:1"]');await wait(700);
  ok(await p.evaluate(()=>{const t=[...document.querySelectorAll('.tcbox textarea')].find(t=>/south/.test(t.value));if(!t)return false;const r=t.getBoundingClientRect();return !document.querySelector('.dupdlg')&&r.top>0&&r.bottom<innerHeight}),size+': Show opens the template at that comment');
  ok(!(await p.T(`(async()=>{S.tpl.locked=1;await render();const n=document.querySelectorAll('[data-a="dupc"]').length;delete S.tpl.locked;return n})()`)),size+': not on a locked master');
  await p.close()}
await done();
