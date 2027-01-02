// Back and Sections after the phone closed the app and brought it back (Jacob 2027-01-02: the page kept refreshing into the same section).
// The steps below in the browser's history then belong to the page from before; this makes that situation with real page loads.
// Run: node build-beta.mjs && node tests/reopen-back.mjs
import {start} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async size=>{const p=await open(size),t=(c,n,i)=>ok(c,size+': '+n,i),T=p.T,W=ms=>p.waitForTimeout(ms);let loads=0;
  const home=p.url(),view=()=>T('S.view'),tap=async s=>{await p.locator(s).first().evaluate(e=>e.click());await W(900)};
  const section=async()=>{await T(`(async()=>{S.stack=[];S.view='home';await render();S.insp=await DB.get('inspections','demo-insp-2');await go('insp');await go('sec',{sec:3})})()`);await W(300)};
  /* another page on top, whose own step number is the saved one, over the steps of the old page */
  const reopen=async()=>{const st=await p.evaluate(()=>JSON.stringify(history.state));await T('PLACE.save()');
    await p.goto(home+'icon-192.png');await p.evaluate(([s,u])=>history.replaceState(JSON.parse(s),'',u),[st,home]);await p.reload();await p.ready();await W(500);loads=0};
  p.on('load',()=>loads++);
  await section();await reopen();t(await view()==='sec'&&await T('S.sec')===3,'reopens in the same section');
  await tap('.stickybar [data-a="back"]');t(await view()==='insp'&&!loads,'Sections shows the list, without loading the app again',`${await view()} loads ${loads}`);
  await tap('#app .top [data-a="back"]');t(await view()==='home'&&!loads,'Back goes on to Home',`${await view()} loads ${loads}`);
  await section();await reopen();await T(`S.sec=4;render()`);await W(300);await tap('#app .top [data-a="back"]');t(await view()==='insp'&&!loads,'Back works after Next too',`${await view()} loads ${loads}`);
  await tap('#app [data-a="sec"] >> nth=1');t(await view()==='sec'&&await T('S.sec')===1,'another section opens');
  /* Android's own Back */
  await p.evaluate(()=>history.back());await W(600);t(await view()==='insp'&&!loads,"Android's Back: section list");
  await p.evaluate(()=>history.back());await W(600);t(await view()==='home'&&!loads,"Android's Back: Home");
  /* a normal reload still works, more than once */
  await section();for(let k=0;k<2;k++){await p.reload();await p.ready();await W(400)}loads=0;
  await tap('.stickybar [data-a="back"]');const a=await view();await tap('#app .top [data-a="back"]');t(a==='insp'&&await view()==='home'&&!loads,'after a plain refresh: Sections, then Home',a+' '+await view());
  /* started on the Schedule while old steps are left */
  await section();await T(`localSet('place','');PLACE.on=false`);const s=await p.evaluate(()=>JSON.stringify(history.state));await p.goto(home+'icon-192.png');await p.evaluate(([s,u])=>history.replaceState(JSON.parse(s),'',u),[s,home]);await p.reload();await p.ready();await W(500);loads=0;
  const v=await view();await tap('#app .top [data-a="back"]');t(v==='sched'&&await view()==='home'&&!loads,'started on the Schedule: Back goes Home',`${v} ${await view()} loads ${loads}`);
}));
await done();
