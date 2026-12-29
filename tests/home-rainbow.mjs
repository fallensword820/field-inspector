// Home and More rainbow colors: on by default, one switch turns them off, and calendar colors, warnings and the Schedule never change.
// Run: node build-beta.mjs && node tests/home-rainbow.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
const GROUPS=['business','company','booking','reports','equip','google','device','data'];
await Promise.all(['phone','tablet','pc'].map(async size=>{
  const p=await open(size),n=t=>size+': '+t;
  const group=async g=>{await p.T(`(async()=>{S.stack=[{view:'home',sec:0}];S.view='menu';await render();await mgOpen('${g}')})()`);await p.waitForTimeout(250)};
  const cols=(sel,prop='borderLeftColor')=>p.evaluate(([s,k])=>[...document.querySelectorAll(s)].filter(e=>e.offsetHeight).map(e=>getComputedStyle(e)[k]),[sel,prop]);
  const apart=a=>a.length>1&&a.every((x,k)=>!k||x!==a[k-1]);
  const cal=()=>cols('.jobli').then(a=>a.join('|')),warn=()=>p.evaluate(()=>[...document.querySelectorAll('.banner,.banner .btn,.hbang,.pill')].map(e=>{const c=getComputedStyle(e);return [c.color,c.backgroundColor,c.borderLeftColor,c.borderLeftWidth].join()}).join('|'));
  const sched=async()=>{await p.show('sched');return p.evaluate(()=>[...document.querySelectorAll('#calbody *,.callegend *')].map(e=>{const c=getComputedStyle(e);return [c.color,c.backgroundColor,c.borderLeftColor].join()}).join('|'))};
  const fits=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
  const white=()=>p.evaluate(()=>{const cv=document.createElement('canvas').getContext('2d',{willReadFrequently:true}),L=c=>{cv.fillStyle='#000';cv.fillStyle=c;cv.fillRect(0,0,1,1);const f=[...cv.getImageData(0,0,1,1).data].slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*f[0]+.7152*f[1]+.0722*f[2]};
    return [...document.querySelectorAll('.cbarh,.mgh,.rbbtn,.hgrp>h2')].filter(e=>e.offsetHeight).map(e=>{const c=getComputedStyle(e),a=L(c.color),b=L(c.backgroundColor);return [(Math.max(a,b)+.05)/(Math.min(a,b)+.05),e.textContent.slice(0,30)]}).filter(x=>x[0]<4.5).map(x=>x[1]+' '+x[0].toFixed(1))});
  await p.show('home');
  ok(await p.evaluate(()=>document.documentElement.hasAttribute('data-rbh')),n('on without touching a setting'));
  ok(apart(await cols('.hgrp>h2','backgroundColor')),n('Home headings differ'));ok(apart(await cols('.li[data-a="open"]')),n('inspections next to each other differ'));
  ok(await p.locator('.jobli').count()>0&&!await p.locator('.jobli.rbrow').count(),n('job rows are left alone'));
  const c1=await cal(),w1=await warn();ok(await fits(),n('Home fits the screen'));let low=await white();ok(!low.length,n('Home words are readable'),low.join('; '));await p.shot('home','.rbbtn');
  await p.show('menu');ok(apart(await cols('.mgg')),n('More groups differ'));await p.shot('more','.mgfind');
  if(size==='phone'){await p.fill('#mgq','logo');await p.waitForSelector('.mgr');ok((await cols('.mgr')).length>0,n('Find a setting still works'))}
  for(const g of GROUPS){await group(g);const s=(size==='pc'?'.mgpane ':'')+':is(.rbcard,.rbbtn)',a=await cols(s);ok(a.length<2||apart(a),n(g+' cards differ'),a.join());low=await white();ok(!low.length&&await fits(),n(g+' is readable and fits'),low.join('; '));await p.shot('more-'+g,size==='pc'?'.mgpane':null)}
  const s1=await sched();
  await group('device');await p.locator('[data-a="rbset"][data-k="rbh"][data-v=""]').click();await p.waitForTimeout(400);
  ok(!await p.evaluate(()=>document.documentElement.hasAttribute('data-rbh')||!!document.querySelector('.rbcard,.rbbtn')),n('Plain takes it off right away'));
  ok(await sched()===s1,n('the Schedule looks the same on and off'));
  await p.show('home');ok(await cal()===c1,n('calendar colors on Home are the same on and off'));const w2=await warn();ok(w2===w1,n('warnings are the same on and off'),w1.split('|').length+' '+w2.split('|').length+' '+w1.split('|').map((x,i)=>x===w2.split('|')[i]?'':i+':'+x+' > '+w2.split('|')[i]).filter(Boolean).slice(0,3).join(' ; '));ok(!await p.locator('.rbrow,.rbbtn').count(),n('Home is plain again'));
  await p.reload();await p.ready();await p.show('home');ok(!await p.locator('.rbrow').count(),n('the choice is remembered'));
  await group('device');await p.locator('[data-a="rbset"][data-k="rbh"][data-v="1"]').click();await p.waitForTimeout(400);ok(await p.locator('.rbcard').count()>0,n('Rainbow turns it on again'));
  await p.T(`localSet('uimode','dark'),applyTheme()`);await p.show('home');low=await white();ok(!low.length,n('dark: words are readable'),low.join('; '));await p.shot('dark-home');await group('booking');low=await white();ok(!low.length,n('dark: settings are readable'),low.join('; '));await p.shot('dark-booking');
  await p.context().close()}));
await done();
