// Quick + beside each Comments button on the inspection screen: opens the add-comment box, and the comment lands under that row.
// Run: node build-beta.mjs && node tests/quick-comment.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8797,SHOTS=process.env.SHOTS||'',bad=[];
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)bad.push(t)};
const b=await chromium.launch();
for(const [name,vp,touch] of [['phone',{width:412,height:860},true],['pc',{width:1280,height:860},false]]){
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:SHOTS?2:1,...(touch?{hasTouch:true,isMobile:true}:{})});
  await ctx.addInitScript(h=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1')},PIN);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>r.abort());
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>bad.push(name+' page error: '+e.message));
  await p.goto(`http://localhost:${PORT}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});
  const T=s=>p.evaluate(s=>window.__T(s),s),shot=async n=>{if(SHOTS){await p.waitForTimeout(400);await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.screenshot({path:`${SHOTS}/${n}-${name}.png`})}};
  for(let k=0;k<120;k++){if(await T(`(async()=>!!document.querySelector('#calbody')&&!!(await DB.get('inspections','demo-insp-2')))()`))break;/* #calbody: the app has drawn its opening screen, and won't draw it over the test's */await p.waitForTimeout(250)}
  await T(`(async()=>{const i=S.insp=await DB.get('inspections','demo-insp-2'),s=i.sections[0];window.__n=s.items.length;
    s.items.unshift({id:'qa',name:'Roof Covering',matName:'Material',mats:['3 tab','Metal'],mat:['3 tab'],photos:[],picked:[],notes:'',mrows:[{id:'rc',name:'Condition',opts:[]}],
      comments:[{t:'3 Tab Asphalt Shingles (Average life expectancy is about 15-20 years)',uses:7,mg:'m|3 tab'},{t:'Metal roofs can last 40 years or more',mg:'m|Metal'},{t:'Shingles were curling',mg:'rc|*'},{t:'Moss was growing on the roof'}]},
      {id:'qb',name:'Gutters',photos:[],picked:[],notes:'',comments:[{t:'Gutters were full of leaves'},{t:'A downspout was loose'}]});
    S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.sec=0;S.view='sec';OPEN.clear();await render()})()`);
  const plus=(id,row)=>p.locator(`#it_${id} .cmtplus[data-row="${row}"]`),isOpen=d=>p.evaluate(d=>document.querySelector(`[data-det="${d}"]`).open,d);
  ok(await p.locator('#it_qa .cmtplus').count()===3&&await p.locator('#it_qb .cmtplus').count()===1,name+': every comments button has a +');
  await p.locator('#it_qa details[data-det="qa~m"] .cmtbtn').click();await p.waitForTimeout(200);
  const g=await p.evaluate(()=>{const d=document.querySelector('[data-det="qa~m"]'),r=s=>{const q=d.querySelector(s).getBoundingClientRect();return {l:q.left,r:q.right,t:q.top,b:q.bottom,w:q.width,h:q.height}};return {b:r('.cmtbtn'),p:r('.cmtplus'),s:r('.isrch'),W:innerWidth,o:document.documentElement.scrollWidth}});
  ok(g.p.l>=g.b.r&&(touch?g.s.t>=g.p.b:(g.s.l>=g.p.r||g.s.t>=g.p.b/* two columns: under them */))&&g.p.w>=44&&g.p.h>=44&&g.p.r<=g.W&&g.o<=g.W,name+': the + sits between the button and the search box '+JSON.stringify(g));
  await p.locator('#it_qa').scrollIntoViewIfNeeded();await p.evaluate(()=>{scrollTo(0,document.querySelector('#it_qa').getBoundingClientRect().top+scrollY-150)});await shot('1-plus-button');
  const add=async(id,row,txt,lib,s,lab)=>{await plus(id,row).click();await p.waitForSelector('#newcmt');await p.fill('#newcmt',txt);if(lib)await p.check('#savelib');if(lab)await p.locator('.overlay .lbl',{hasText:lab}).first().click();if(s)await shot(s);
    await p.click('.overlay .btn.primary');await p.waitForFunction(()=>!document.querySelector('.overlay'));await p.waitForTimeout(300)};
  await add('qa','m','Shingles were lifting at the ridge',false,'2-type-comment','Maintenance');
  ok(await isOpen('qa~m'),name+': tapping + leaves the open list open');
  await add('qa','rc','Nails were backing out',true,'','Safety');ok(!await isOpen('qa~rc'),name+': tapping + on a closed list does not open it');
  await add('qb','','Gutter was dented by the driveway',false);
  await add('qa','','Typed under other comments',false);
  const pk=JSON.parse(await T(`JSON.stringify([findItem('qa').picked,findItem('qb').picked,findItem('qa').comments])`));
  ok(pk[0].map(x=>x.mg||'').join()==='m|*,rc|*,'&&pk[1].length===1&&!pk[1][0].mg,name+': each comment lands under its own row');
  ok(pk[2].some(c=>c.t==='Nails were backing out'&&c.mg==='rc|*'),name+': a saved comment joins that row\'s list');
  ok(await p.evaluate(()=>['qa~m','qa~rc','qa','qb'].every(d=>{const x=document.querySelector(`[data-det="${d}"] .cgpk`);return x&&/1/.test(x.textContent)&&x.getBoundingClientRect().height<34})),name+': typed comments count on the button, badge on one line');
  const LB=JSON.parse(await T(`JSON.stringify(uniLabels())`)),mt=LB.find(l=>l.name==='Maintenance'),sf=LB.find(l=>l.name==='Safety'),tc=pk[2].find(c=>c.t==='Nails were backing out');
  ok(pk[0][0].label===mt.k&&pk[0][0].color===mt.color&&pk[0][1].label===sf.k&&pk[0][1].hl===sf.hl,name+': the picked label and its style are on the comment');
  ok(tc.label===sf.k&&tc.color===sf.color,name+': a comment saved to the list keeps its label');
  ok(!pk[0][2].label&&!pk[1][0].label,name+': no label is fine too');
  const rep=await T(`JSON.stringify(matBlocks(findItem('qa'),pkJoin(findItem('qa'))))`);
  ok(/"n":"Material".*at the ridge/.test(rep)&&/"head":"Condition","list":\[\{[^\]]*Nails/.test(rep),name+': the report prints them with their rows');
  await p.evaluate(()=>{scrollTo(0,document.querySelector('#it_qa').getBoundingClientRect().top+scrollY-150)});await shot('3-comment-added');
  if(touch){await p.evaluate(()=>{Object.defineProperty(visualViewport,'height',{configurable:true,get:()=>500})});await plus('qb','').click();await p.waitForSelector('#newcmt');
    await p.evaluate(()=>visualViewport.dispatchEvent(new Event('resize')));await shot('4-keyboard-open');ok(await p.evaluate(()=>['.dialog','.lbls','.btn.primary'].every(s=>{const q=document.querySelector('.overlay '+s).getBoundingClientRect();return q.top>=0&&q.bottom<=500})),name+': labels and Add stay above the keyboard');
    await p.locator('.overlay .lbl').first().click();await p.locator('.overlay .lbl').first().click();ok(await p.locator('.overlay .lbl.on').count()===0,name+': tapping a label again clears it');await p.click('.overlay [data-x]')}
  if(touch){await p.setViewportSize({width:360,height:740});await p.waitForTimeout(200);ok(await p.evaluate(()=>[...document.querySelectorAll('.cmtplus')].every(x=>{const q=x.getBoundingClientRect();return q.right<=innerWidth&&q.width>=44})),name+': fits a small phone')}
  await ctx.close()}
await b.close();srv.close();console.log(bad.length?'\nFAILED:\n'+bad.join('\n'):'\nall good');process.exit(bad.length?1:0);
