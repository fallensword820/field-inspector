// Each item's + Add comment, notes, camera, gallery, photos and Next item not done sit behind a "++" button on the inspection screen; what is tucked away shows in one line.
// Run: node build-beta.mjs && node tests/item-extras.mjs   (SHOTS=<folder> also saves phone and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8811,SHOTS=process.env.SHOTS||'',bad=[];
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
  await T(`(async()=>{const cv=document.createElement('canvas');cv.width=cv.height=200;const g=cv.getContext('2d');for(let n=1;n<5;n++){g.fillStyle=['','#8a5a3a','#5b7f95','#6b8f5a','#777'][n];g.fillRect(0,0,200,200);g.fillStyle='#fff8';g.fillRect(20*n,40,70,120);
      await DB.put('photos',{id:'xp'+n,blob:await new Promise(r=>cv.toBlob(r,'image/jpeg',.8)),inspectionId:'demo-insp-2'})}
    const i=S.insp=await DB.get('inspections','demo-insp-2'),s=i.sections[0],I=(id,name,x)=>({id,name,photos:[],picked:[],notes:'',comments:[{t:'Repair as needed'}],...x});
    s.items.unshift(I('qa','Gutters'),I('qb','Flashing',{notes:'Seller said the chimney flashing was replaced in 2023 by a roofer, no paperwork',photos:['xp1','xp2','xp3','xp4']}),I('qc','Skylights',{notes:'Two skylights'}),I('qd','Vents',{photos:['xp1']}));
    S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.sec=0;S.view='sec';OPEN.clear();await render()})()`);
  const cnt=s=>p.locator(s).count(),top=async id=>{await p.evaluate(id=>scrollTo(0,document.querySelector('#it_'+id).getBoundingClientRect().top+scrollY-150),id)},tog=async id=>{await p.locator(`#it_${id} .xtbtn`).click();await p.waitForTimeout(250)};
  ok(await cnt('.item .xtbtn')===await cnt('.card.item')&&await cnt('.item [data-note]')===0&&await cnt('.item [data-a="multicam"]')===0&&await cnt('.item .photos')===0&&await cnt('.item [data-a="nextun"]')===0&&await cnt('.item [data-a="addcmt"]:not(.cmtplus)')===0,name+': every item starts with add comment, notes, camera, gallery and next item behind ++');
  ok(await cnt('.secph [data-a="multicam"]')===1&&await cnt('.secph label[for^="gal_"]')===1,name+': the section photos card keeps its Camera and Gallery');
  ok(await cnt('#it_qa .xtline')===0,name+': an item with nothing in it has no extra line');
  ok(/Seller said/.test(await p.locator('#it_qb .xtline').innerText())&&/4 photos/.test(await p.locator('#it_qb .xtline').innerText())&&await cnt('#it_qb .xtline img')===2,name+': tucked-away notes and photos show in one line');
  ok(/1 photo$/.test((await p.locator('#it_qd .xtline').innerText()).trim())&&await cnt('#it_qc .xtline img')===0,name+': photos only, or notes only, show too');
  const fits=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('.xtbtn,.xtline')].every(x=>{const q=x.getBoundingClientRect(),c=x.closest('.card').getBoundingClientRect();return q.right<=c.right&&q.height>=44}));
  ok(await fits(),name+': the button and line fit, 44px tall');
  await top('qa');await shot('1-tucked-away');await p.evaluate(()=>scrollTo(0,document.querySelector('#it_qb .xtline').getBoundingClientRect().top+scrollY-420));await shot('1b-tucked-with-notes-and-photos');await top('qa');
  const y0=await p.evaluate(()=>scrollY);await tog('qa');
  ok(await p.locator('#it_qa [data-note]').isVisible()&&await p.locator('#it_qa [data-a="multicam"]').isVisible()&&await p.locator('#it_qa label[for="gal_qa"]').isVisible()&&await cnt('.item [data-note]')===1,name+': ++ opens only that item');
  ok(await p.locator('#it_qa [data-a="addcmt"]:not(.cmtplus)').isVisible()&&await p.locator('#it_qa [data-a="nextun"]').isVisible(),name+': + Add comment and Next item not done are in there');
  ok(Math.abs(await p.evaluate(()=>scrollY)-y0)<2,name+': the screen does not jump');
  await shot('2-opened');
  await p.fill('#nt_qa','Downspout ends at the foundation');
  const img=Buffer.from(await p.evaluate(async()=>{const c=document.createElement('canvas');c.width=c.height=60;c.getContext('2d').fillRect(0,0,60,60);return c.toDataURL('image/jpeg').split(',')[1]}),'base64');
  await p.setInputFiles('#gal_qa',{name:'a.jpg',mimeType:'image/jpeg',buffer:img});await p.waitForSelector('#it_qa .photos .ph');
  ok(await p.inputValue('#nt_qa')==='Downspout ends at the foundation',name+': adding a photo keeps it open and keeps the note');
  await tog('qa');ok(/Downspout ends/.test(await p.locator('#it_qa .xtline').innerText())&&/1 photo/.test(await p.locator('#it_qa .xtline').innerText()),name+': closing shows the new note and photo in the line');
  await p.waitForTimeout(1200);ok(await T(`(async()=>{const it=(await DB.get('inspections','demo-insp-2')).sections[0].items.find(x=>x.id==='qa');return it.notes+it.photos.length})()`)==='Downspout ends at the foundation1',name+': note and photo are saved');
  await p.locator('#it_qb .xtline').click();await p.waitForTimeout(250);ok(await cnt('#it_qb .photos .ph')===4&&/2023/.test(await p.inputValue('#nt_qb')),name+': tapping the line opens the notes and photos');
  await top('qb');await shot('3-opened-with-photos');
  await p.locator('.secph').evaluate(d=>{d.open=true;d.scrollIntoView({block:'center'})});await shot('4-section-photos-unchanged');
  await T(`(async()=>{OPEN.clear();await render()})()`);await tog('qa');await p.locator('#it_qa [data-a="addcmt"]:not(.cmtplus)').click();await p.fill('#newcmt','Typed from the ++ menu');await p.click('.overlay .btn.primary');await p.waitForFunction(()=>!document.querySelector('.overlay'));await p.waitForTimeout(300);
  ok(await T(`findItem('qa').picked.some(x=>x.text==='Typed from the ++ menu')`)&&await p.locator('#it_qa [data-a="nextun"]').isVisible(),name+': + Add comment works and the menu stays open');
  await p.locator('#it_qa [data-a="nextun"]').click();await p.waitForTimeout(800);ok(await cnt('.item [data-note]')===0&&await p.evaluate(()=>{const r=document.querySelector('.card.item.flash').getBoundingClientRect();return document.querySelector('.card.item.flash').id!=='it_qa'&&r.top>=0&&r.top<innerHeight*.6}),name+': Next item not done goes to the next item and closes the one you left');
  if(touch){await p.setViewportSize({width:360,height:740});await p.waitForTimeout(200);ok(await fits(),name+': fits a small phone')}
  await ctx.close()}
await b.close();srv.close();console.log(bad.length?'\nFAILED:\n'+bad.join('\n'):'\nall good');process.exit(bad.length?1:0);
