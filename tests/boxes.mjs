// Pop-up boxes stay on the screen: at every "Size of text and buttons" setting tried here, on tablet, phone and PC, the box fits,
// everything in it can be scrolled to, and it stays above the on-screen keyboard.
// Run: node build-beta.mjs && node tests/boxes.mjs   (SHOTS=<folder> also saves screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8813,SHOTS=process.env.SHOTS||'',bad=[];
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.css':'text/css','.wasm':'application/wasm'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
const ok=(c,t)=>{if(!c||!/^\s/.test(t))console.log((c?'ok   ':'FAIL ')+t);if(!c)bad.push(t)};
/* name, how to open it (the promise is not waited for) */
const BOXES=[['shortcuts','showTplKeys()'],['move a comment','cmtMoveDlg(0,0,0)'],['move an item',`itemMoveDlg(0,0,'move')`],['move in a list',`moveDlg('Kitchen',Array.from({length:30},(_,i)=>'Room '+i),3)`],
  ['which house sections','askSecs(S.tpl)'],['work appointment','workDialog()'],['paste text','workPasteDlg({},true)'],['expense','expDlg()'],['miles',`expDlg(null,'mile')`],['payday','prDlg()'],['contractor','contDlg()'],['other income','incDlg()'],
  ['statement','stPick()'],['payment',`payDlg('pay',100,100)`],['fill in',`fillAsk('The {room} was [loose|damaged|missing]',S.tpl.sections[0])`],['missing labels','autoLabelDlg()'],['question',`ask('Delete this?','Yes')`],
  ['long message',`(()=>{const o=document.createElement('div');o.className='overlay';o.innerHTML='<div class="dialog"><b>Long</b><textarea rows="4"></textarea>'+'<div>A line of text</div>'.repeat(80)+'<button class="btn primary" data-x="">Close</button></div>';document.body.appendChild(o)})()`]];
const SIZES=[['tablet-wide',1205,690,true,[100,135,150]],['tablet-tall',800,1180,true,[135]],['phone',412,780,true,[100,150]],['small-phone',360,600,true,[135]],['pc',1440,900,false,[100,135]]];
const b=await chromium.launch();
for(const [name,width,height,touch,zooms] of SIZES){
  const ctx=await b.newContext({viewport:{width,height},deviceScaleFactor:SHOTS?2:1,timezoneId:'America/Indiana/Indianapolis',...(touch?{hasTouch:true,isMobile:true}:{})});
  await ctx.addInitScript(h=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1')},PIN);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>r.abort());
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>bad.push(name+' page error: '+e.message));
  await p.goto(`http://localhost:${PORT}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});
  const T=s=>p.evaluate(s=>window.__T(s),s),shot=async n=>{if(SHOTS){await p.waitForTimeout(300);await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.screenshot({path:`${SHOTS}/${n}.png`})}};
  for(let k=0;k<120;k++){if(await T(`(async()=>!!document.querySelector('#calbody')&&!!(await DB.get('inspections','demo-insp-2')))()`))break;/* #calbody: the app has drawn its opening screen, and won't draw it over the test's */await p.waitForTimeout(250)}
  await p.waitForSelector('#app .top');await p.waitForTimeout(1500);
  await T(`(async()=>{S.tpl={id:'boxtest',name:'Box test',sections:Array.from({length:14},(_,s)=>({id:'s'+s,name:'Room '+s,items:Array.from({length:4},(_,i)=>({id:'i'+s+i,name:'Item '+i,mats:[],mrows:[{id:'r'+s+i+'a',name:'Outlets',opts:[]},{id:'r'+s+i+'b',name:'Lights',opts:[]}],comments:Array.from({length:4},(_,c)=>({t:'The outlet was loose and needs repair, number '+c}))}))}))};S.openCmt='0:0';return go('tpl')})()`);
  await p.waitForSelector('.edsec');
  const look=()=>p.evaluate(()=>{const o=[...document.querySelectorAll('.overlay')].pop();if(!o)return {none:true};const d=o.querySelector('.dialog'),r=d.getBoundingClientRect(),v=visualViewport,lo=v.offsetTop,hi=v.offsetTop+v.height;
    const out=[];if(r.top<lo-1)out.push('top '+Math.round(r.top));if(r.bottom>hi+1)out.push('bottom '+Math.round(r.bottom)+' of '+hi);if(r.left<v.offsetLeft-1||r.right>v.offsetLeft+v.width+1)out.push('sides')
    /* the last button and first line can be brought into view, and nothing is squeezed flat or pushed out of the box */
    d.scrollTop=0;const f=d.firstElementChild.getBoundingClientRect();if(f.top<lo-1)out.push('first line hidden');
    const B=[...d.querySelectorAll('button')].filter(x=>x.offsetParent).pop();if(B){B.scrollIntoView({block:'nearest'});const q=B.getBoundingClientRect();if(q.bottom>hi+1||q.top<lo-1)out.push('last button out of reach')}
    for(const x of d.querySelectorAll('textarea,.tkbody,.mvlist,.mvbody,.splist,.allist'))if(x.offsetParent&&x.clientHeight<40)out.push('squeezed '+(x.className||x.tagName));
    if(d.scrollWidth>d.clientWidth+1)out.push('scrolls sideways');d.scrollTop=0;return {out}});
  for(const z of zooms){await T(`(()=>{localSet('uizoom','${z}');applyZoom()})()`);await p.waitForTimeout(100);let n=0;const was=bad.length;
    for(const [t,js] of BOXES){await T(`(()=>{${js};return 1})()`);await p.waitForSelector('.overlay',{timeout:3000}).catch(()=>{});await p.waitForTimeout(60);
      const r=await look();ok(!r.none&&!r.out.length,`  ${name} ${z}%: ${t} ${r.none?'did not open':r.out.join(', ')}`);n++;
      if(['shortcuts','move a comment','work appointment'].includes(t))await shot(`${t.replace(/ /g,'-')}-${name}-${z}`);
      /* the on-screen keyboard covers the bottom half */
      if(touch){await p.evaluate(()=>{const v=visualViewport;window.__vh=v.height;Object.defineProperty(v,'height',{configurable:true,get:()=>window.__vh*.55});v.dispatchEvent(new Event('resize'))});
        const k=await look();ok(k.none||!k.out.length,`  ${name} ${z}% with keyboard: ${t} ${(k.out||[]).join(', ')}`);
        await p.evaluate(()=>{delete visualViewport.height;visualViewport.dispatchEvent(new Event('resize'))})}
      await p.evaluate(()=>document.querySelectorAll('.overlay').forEach(o=>o.remove()))}
    ok(bad.length===was,`${name} ${width}x${height} at ${z}%: ${n} boxes stay on the screen`)}
  await ctx.close()}
await b.close();srv.close();
if(bad.length){console.log('\n'+bad.length+' failed:\n'+bad.join('\n'));process.exit(1)}console.log('\nAll good');
