// Gray text beside buttons must not be squeezed to one word per line on a phone (Jacob 2027-01-01, Edit template: "Example report with sample data...").
// Run: node build-beta.mjs && node tests/squeezed-text.mjs   (SHOTS=<folder> also saves phone, tablet and PC screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async z=>{const p=await open(z),vp=p.viewportSize();
  /* texts beside buttons that are narrow and tall, or that lie under a button of their row */
  const scan=()=>p.evaluate(()=>{const out=[];for(const e of document.querySelectorAll('#app .row>.muted.grow')){if(!e.offsetParent||!e.innerText.trim())continue;const r=document.createRange();r.selectNodeContents(e);
    const t=r.getBoundingClientRect(),lines=t.height/parseFloat(getComputedStyle(e).fontSize)/1.5;
    if(lines>3.5&&t.width<165)out.push('squeezed: '+e.innerText.slice(0,40));
    for(const b of e.parentElement.querySelectorAll('button')){const q=b.getBoundingClientRect();if(q.width&&q.left<t.right-1&&q.right>t.left+1&&q.top<t.bottom-1&&q.bottom>t.top+1)out.push('covered: '+e.innerText.slice(0,40))}}
    return out});
  for(const [view,name] of [['tpl','Edit template'],['design','Report design']]){
    await p.T(`(async()=>{S.tpl=JSON.parse(JSON.stringify((await DB.all('templates')).find(t=>t.sections&&t.sections.length>3)));S.stack=[{view:'home',sec:0}];S.view='${view}';await render()})()`);
    await p.waitForSelector('[data-a="expdf"]');await p.shot(view);
    for(const w of z==='phone'?[412,384,360,320]:[vp.width]){await p.setViewportSize({width:w,height:vp.height});await p.waitForTimeout(250);
      const bad=await scan();ok(!bad.length,`${z} ${w}: ${name}, no squeezed or covered text`,bad.join(' | '));
      ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${z} ${w}: ${name} fits the screen`);
      if(z==='phone')ok(await p.evaluate(()=>{const b=document.querySelector('[data-a="exword"]'),t=b.closest('.row:has(>.wtxt)').querySelector('.wtxt');return b.getBoundingClientRect().top>=t.getBoundingClientRect().bottom}),`${z} ${w}: ${name}, buttons sit below the sentence`);
      if(z!=='phone'&&view==='tpl')ok(await p.evaluate(()=>{const b=document.querySelector('[data-a="exword"]'),t=b.closest('.row:has(>.wtxt)').querySelector('.wtxt');const y=[...b.parentElement.children].map(x=>x.getBoundingClientRect().top);return (b.getBoundingClientRect().left>=t.getBoundingClientRect().right||innerWidth<1100)&&Math.max(...y)-Math.min(...y)<2}),`${z}: ${name}, the buttons stay together on one line`)}
    await p.setViewportSize(vp)}
}));
await done();
