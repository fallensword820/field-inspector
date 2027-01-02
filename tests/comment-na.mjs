// X left of a Comments button: comments not needed on this inspection (Jacob 2026-12-27). Code: src/app/11e-comment-not-needed.js
// Run: node build-beta.mjs && node tests/comment-na.mjs   (SHOTS=<folder> also saves phone, tablet and PC screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async z=>{const p=await open(z);await p.waitForSelector('#calbody');
  /* until the screen has not been redrawn for 400 ms: on a busy computer a redraw can come late */
  const wait=()=>p.evaluate(()=>new Promise(res=>{const el=document.querySelector('#app');let t=setTimeout(end,700);const o=new MutationObserver(()=>{clearTimeout(t);t=setTimeout(end,400)});o.observe(el,{childList:true,subtree:true});function end(){o.disconnect();res()}}));
  await p.T(`(async()=>{localSet('rbr','1');applyTheme();const i=S.insp=await DB.get('inspections','demo-insp-2'),C=(t,mg,x)=>({t,color:'blue',hl:'',uses:0,...(mg?{mg}:{}),...x});
    const T={id:'natpl',name:'N/A test',sections:[{id:'td',name:'Deck',items:[
      {id:'tl',name:'Ledger Board',mats:['Present','N/A'],comments:[C('Not bolted to the house.'),C('Rot was seen.'),C('Could not be seen.')]},
      {id:'tf',name:'Flashing',mats:['Aluminum','Copper','N/A'],comments:[C('Flashing looked good',null,{def:true}),C('Missing flashing.')]},
      {id:'ts',name:'Stairs',matName:'Material',mats:['Wood','Concrete'],mrows:[{id:'rh',name:'Handrail',opts:['Wood','None']}],comments:[C('Loose tread.','m|*'),C('Wood rail looked good.','rh|Wood',{def:true}),C('Rail was loose.','rh|*'),C('No light at the stairs.')]}]}]};
    await DB.put('templates',T);i.templateName=T.name;i.library=JSON.parse(JSON.stringify(T.sections));const s=newSection(T.sections[0]);s.id='ds';s.photos=['x1'];['il','if','is'].forEach((x,k)=>s.items[k].id=x);
    i.sections=[s];await DB.put('inspections',i);S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.sec=0;S.view='sec';S.foldFor=null;await render()})()`);
  const A=s=>p.T(`(()=>{const [L,F,St]=S.insp.sections[0].items;return ${s}})()`),X=(i,r='')=>p.locator(`[data-a="cmtna"][data-item="${i}"][data-row="${r}"]`),tap=async(i,r)=>{await X(i,r).click();await X(i,r).click();await wait()};
  const left=()=>A(`leftTxt(secStats(S.insp.sections[0])).replace(/<[^>]+>/g,'')`),n=()=>A(`secCount(secStats(S.insp.sections[0]))`),pdf=()=>p.T(`(async()=>{const h=await pdfHTML(S.insp);return (typeof h==='string'?h:JSON.stringify(h)).replace(/<style[\\s\\S]*?<\\/style>/g,'').replace(/<[^>]+>/g,' ').replace(/\\s+/g,' ')})()`);
  const fits=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&[...document.querySelectorAll('.cmthead>*')].filter(x=>x.offsetWidth).every(x=>{const a=x.getBoundingClientRect(),c=x.closest('.card').getBoundingClientRect(),k=x.querySelector&&x.querySelector('.car');return a.right<=c.right+1&&a.left>=c.left-1&&(!k||k.getBoundingClientRect().right<=a.right)}));
  ok(await p.locator('.cmtna').count()===5&&await p.evaluate(()=>[...document.querySelectorAll('.cmtna')].every(e=>{const r=e.getBoundingClientRect(),b=e.parentNode.querySelector('.cmtbtn').getBoundingClientRect();return r.width>=44&&r.height>=44&&r.right<=b.left})),z+': an X left of every Comments button, big enough to tap');
  /* his case: N/A picked, then X */
  await p.locator('#it_il [data-v="N/A"]').click();await wait();ok(/Ledger Board \(comments\)/.test(await left()),z+': N/A alone still asks for a comment',await left());await p.shot('1-before','#it_il');
  const rep=await pdf();ok(/Ledger Board/.test(rep)&&/N\/A/.test(rep),z+': Ledger Board: N/A is in the report');
  /* one tap only warns (Jacob 2026-12-28: double tap) */
  await X('il').click();await p.waitForTimeout(200);ok(await A(`!naOn(L,'')`)&&/Tap the X again: comments not needed/.test(await p.locator('.toast').innerText())&&await X('il').evaluate(e=>e.classList.contains('arm')&&getComputedStyle(e).color==='rgb(255, 255, 255)')&&await p.locator('.cmts.cg[open]').count()===0,z+': one tap turns the X red and changes nothing');
  if(process.env.SHOTS){await p.locator('#it_il').evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-90));await p.waitForTimeout(150);await p.screenshot({path:`${process.env.SHOTS}/first-tap-${z}.png`})}
  await p.waitForTimeout(3200);ok(!await X('il').evaluate(e=>e.classList.contains('arm')),z+': after 3 seconds the X is normal again');
  await tap('il');ok(await A(`naOn(L,'')`)&&!/Ledger/.test(await left())&&await p.locator('#it_il .qmk:visible').count()===0&&/N\/A/.test(await p.locator('#it_il .cmtbtn').innerText())&&await p.locator('.cmts.cg[open]').count()===0,z+': X clears the ? and the item is done',await left());
  ok(await p.evaluate(()=>+getComputedStyle(document.querySelector('#it_il .cmtbtn')).opacity)<.6&&await X('il').getAttribute('aria-pressed')==='true',z+': the Comments button is faded');
  ok(await pdf()===rep,z+': the report is exactly the same as before the X');
  ok(await p.T(`(async()=>JSON.stringify((await DB.get('inspections','demo-insp-2')).sections[0].items[0].cna)==='[""]'&&!JSON.stringify(await DB.get('templates','natpl')).includes('cna'))()`),z+': saved in the inspection, not in the template');
  await X('il').click();await wait();ok(await A(`naOn(L,'')`),z+': one tap does not take the X off either');await p.waitForTimeout(3000);
  /* a ★ default goes without asking and comes back */
  await tap('if');ok(await p.locator('.overlay').count()===0&&await A(`F.picked.length===0&&naOn(F,'')`),z+': the ★ default goes without a question');
  await p.locator('#it_if [data-v="N/A"]').click();await wait();ok(await A(`F.picked.length===0&&naOn(F,'')`)&&await n()==='2/3 done',z+': picking an option leaves the X on',await n());await p.shot('2-not-needed','#it_il');
  ok(!/Flashing looked good/.test(await pdf()),z+': and it does not print');
  await tap('if');ok(await A(`F.picked.length===1&&F.picked[0].text==='Flashing looked good'&&!naOn(F,'')`),z+': X again brings the ★ default back');
  await p.T('HIST.go(true)');await wait();ok(await A(`naOn(F,'')&&!F.picked.length`)&&/comments needed again|not needed|comment/.test(await A(`HIST.name(HIST.next[HIST.next.length-1])`)),z+': Undo works');await p.T('HIST.go(false)');await wait();
  /* the faded button still works */
  await p.locator('#it_il .cmtbtn').click();await p.waitForTimeout(200);await p.locator('#it_il .chip',{hasText:'Rot was seen'}).click();await wait();
  ok(await A(`L.picked.length===1&&!naOn(L,'')&&!L.cna.length`)&&/✓ 1/.test(await p.locator('#it_il .cmtbtn').innerText())&&/Rot was seen/.test(await pdf()),z+': picking a comment from the faded button takes the X off, and it prints');
  /* he picked something: ask first */
  await tap('il');ok(/1 comment is picked here/.test(await p.locator('.overlay').innerText()),z+': a comment he picked is asked about first');await p.shot('3-ask');
  await p.locator('.overlay button',{hasText:'Cancel'}).click();await wait();ok(await A(`L.picked.length===1&&!naOn(L,'')`),z+': Cancel changes nothing');
  await tap('il');await p.locator('.overlay button',{hasText:'Take out'}).click();await wait();ok(await A(`!L.picked.length&&naOn(L,'')`),z+': Take out marks it');
  await p.T('HIST.go(true)');await wait();ok(await A(`L.picked.length===1&&L.picked[0].text==='Rot was seen.'&&!naOn(L,'')`),z+': Undo brings his comment back');
  /* an item with its own button per row: only that row */
  await tap('is','rh');ok(await A(`naOn(St,'rh')&&!naOn(St,'m')&&!naOn(St,'')`)&&await p.locator('#it_is .cmthead.na').count()===1,z+': rows are marked one by one');
  await p.locator('#it_is [data-a="msel"][data-v="Wood"]').click();await wait();ok(await A(`naOn(St,'rh')&&!St.picked.length`),z+": the option's ★ stays out while the row is marked");
  await tap('is','m');await tap('is','');ok(/Stairs \(Material\)/.test(await left()),z+': the type is still asked for',await left());await p.locator('#it_is [data-a="mat"][data-v="Wood"]').click();await wait();ok(await n()==='3/3 done',z+': done with all three marked',await n());
  ok(await A(`RCHK.list(S.insp).then(L=>!L.some(x=>/Still needed|Nothing filled/.test(x.L.join())))`),z+': the check before a report has nothing to say');await p.shot('4-rows','#it_is');
  await tap('is','rh');ok(await A(`St.picked.length===1&&St.picked[0].text==='Wood rail looked good.'`),z+": taking the X off picks that option's ★");
  await tap('is','rh');await p.locator('#it_is .cmtplus[data-row="rh"]').click();await p.fill('#newcmt','Typed by hand');await p.locator('.overlay .btn.primary').click();await wait();ok(await A(`St.picked.length===1&&!naOn(St,'rh')&&naOn(St,'m')`),z+': typing with + takes the X off that row only');
  for(const q of [150,100]){await p.T(`(localSet('uizoom','${q}'),applyZoom())`);await p.waitForTimeout(250);ok(await fits(),`${z}: fits at ${q}% text`,await p.evaluate(()=>document.documentElement.scrollWidth+'/'+innerWidth+' '+JSON.stringify([...document.querySelectorAll('.cmthead>*')].filter(x=>x.offsetWidth).map(x=>{const a=x.getBoundingClientRect(),c=x.closest('.card').getBoundingClientRect(),k=x.querySelector('.car');return [x.innerText.slice(0,14),a.left-c.left,c.right-a.right,k?a.right-k.getBoundingClientRect().right:''].map(v=>typeof v==='number'?Math.round(v):v)}))));if(q===150)await p.shot('5-big-text','#it_is')}
  /* two devices */
  ok(await p.T(`(()=>{const J=x=>JSON.parse(JSON.stringify(x)),b=J(S.insp);b.sections[0].items[0].picked=[];b.sections[0].items[0].cna=[];b.sections[0].items[2].cna=[];b.sections[0].items[2].picked=[];const m=J(b),t=J(b),c=x=>x.sections[0].items;
    c(m)[0].cna=[''];c(m)[2].cna=['m'];c(t)[2].cna=['rh'];c(t)[0].picked=[{id:'q1',text:'From the tablet'}];const R=merge3(b,m,t,true),x=c(R.res);return !R.flags.length&&x[2].cna.length===2&&x[0].picked.length===1&&!naOn(x[0],'')&&naOn(x[2],'rh')})()`),z+': two devices combine; a comment from the other one wins over the X');
}));
await done();
