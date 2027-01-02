// Report editor: picked comments below or to the right of the row they belong to, or all at the bottom of the item (per device).
// Run: node build-beta.mjs && node tests/picked-place.mjs   (SHOTS=<folder> also saves phone, tablet and PC screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8847,SHOTS=process.env.SHOTS||'',bad=[];
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)bad.push(t)};
const b=await chromium.launch();
await Promise.all([['phone',{width:412,height:900},true],['tablet',{width:800,height:1200},true],['pc',{width:1360,height:900},false]].map(async([name,vp,touch])=>{
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:SHOTS?2:1,...(touch?{hasTouch:true,isMobile:true}:{})});
  await ctx.addInitScript(h=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1')},PIN);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>r.abort());
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>bad.push(name+' page error: '+e.message));
  await p.goto(`http://localhost:${PORT}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});
  const T=s=>p.evaluate(s=>window.__T(s),s),shot=async n=>{if(SHOTS){await p.waitForTimeout(400);await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.screenshot({path:`${SHOTS}/${n}-${name}.png`})}};
  for(let k=0;k<120;k++){if(await T(`(async()=>!!document.querySelector('#calbody')&&!!(await DB.get('inspections','demo-insp-2')))()`))break;/* #calbody: the app has drawn its opening screen, and won't draw it over the test's */await p.waitForTimeout(250)}
  await T(`(async()=>{const i=S.insp=await DB.get('inspections','demo-insp-2'),C=(t,mg,x)=>({t,color:'blue',hl:'',uses:0,...(mg?{mg}:{}),...x});
    const el={id:'pa',name:'Electric',rating:'',notes:'',photos:[],mat:['3-prong'],mats:['3-prong','GFCI'],matName:'Outlets',mrows:[{id:'rl',name:'Lights',opts:[]},{id:'rf',name:'Ceiling Fan',opts:[]}],msel:{},
      comments:[C('Operated Normally - All GFCI outlets need to be tested on a regular basis and replaced, if necessary, for proper safety.','m|*'),C('An outlet had reversed polarity.','m|*'),C('A cover plate was missing.','m|*'),C('Operated Normally','rl|*'),C('A light did not work.','rl|*'),C('Not Present.','rf|*'),C('The fan wobbled.','rf|*'),C('Old wiring was seen.')],picked:[]};
    const P=k=>({...autoPk(cm(el.comments[k])),id:'pp'+k,auto:undefined});el.picked=[P(5),P(3),P(0),P(7)];delete el.picked[1].mg; /* an older pick doesn't say its row */
    const pl={id:'pb',name:'Walls',rating:'',notes:'',photos:[],mats:['Drywall'],mat:[],picked:[{id:'pw',text:'Typical cracks.'}],comments:[C('Typical cracks.'),C('Water stains.')]};
    i.library=null;i.sections=[{id:'ps',name:'Living Room',base:'Living Room',items:[el,pl]}];await DB.put('inspections',i);
    S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.sec=0;S.view='sec';S.foldFor=null;await render()})()`);
  if(SHOTS)await T(`(localSet('rbr','1'),applyTheme())`); /* row colors on, as on Jacob's devices */
  const mode=async v=>{await T(`(async()=>{localSet('pkplace','${v}');await render()})()`);await p.waitForTimeout(150)};
  const up=()=>p.locator('#it_pa').evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-110));
  /* where each picked box sits against its row's Comments button, top to bottom */
  const at=()=>p.evaluate(()=>['0','3','5','7'].map((k,n)=>{const b=document.getElementById('pk_pp'+k).closest('.pk'),d=document.querySelector(`[data-det="${['pa~m','pa~rl','pa~rf','pa'][n]}"]`),q=b.getBoundingClientRect(),r=d.getBoundingClientRect(),nx=document.querySelector(`[data-det="${['pa~rl','pa~rf','pa','pb'][n]}"]`).getBoundingClientRect();
    return {num:b.querySelector('.pknum').textContent.trim(),under:q.top>=r.bottom-2&&q.bottom<=nx.top+16,beside:q.left>=r.right-1&&q.bottom<=nx.top+16}}));
  const fits=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&[...document.querySelectorAll('#it_pa .pk,#it_pa .cmthead,#it_pa .pkbar>*')].filter(x=>x.offsetWidth).every(x=>{const a=x.getBoundingClientRect(),c=x.closest('.card').getBoundingClientRect();return a.right<=c.right+1&&a.left>=c.left-1}));
  const docOrder=()=>T(`S.insp.sections[0].items[0].picked.map(p=>p.id).join()`),o0=await docOrder();
  ok(await T('pkPlace()')==='right'&&await p.locator('#it_pa .picked').count()===4,name+': comments start right of their row');
  await mode('below');let a=await at();ok(a.every(x=>x.under),name+': below, each comment is under its own row '+JSON.stringify(a.map(x=>x.under)));ok(a.every(x=>x.num==='1 of 1'),name+': a row with one comment says 1 of 1');ok(await fits(),name+': below, everything fits');await up();await shot('B-below');
  await mode('right');a=await at();const wide=name!=='phone';ok(a.every(x=>wide?x.beside:x.under),name+': right, each comment is '+(wide?'beside':'under (too narrow)')+' its row');ok(await fits(),name+': right, everything fits');ok(await p.evaluate(()=>{const b=document.querySelector('#it_pa .pkbar'),t=[...b.querySelectorAll('button')].filter(x=>x.offsetWidth).map(x=>{const r=x.getBoundingClientRect();return r.top+r.height/2});return Math.max(...t)-Math.min(...t)<4}),name+': the buttons under a comment stay on one line');await up();await shot('A-right');
  /* the first comment of a row starts level with the top of the row's Comments button, open or minimized */
  if(wide){const level=()=>p.evaluate(()=>['pa~m','pa~rl','pa~rf','pa'].map(d=>{const e=document.querySelector(`[data-det="${d}"]`);return Math.round((e.closest('.pkgrid').querySelector('.pk').getBoundingClientRect().top-e.querySelector('.cmtbtn').getBoundingClientRect().top)*10)/10}));
    const under=()=>p.evaluate(()=>[...document.querySelectorAll('#it_pa .pkgrid')].every(g=>{const c=g.querySelector('.qchips'),n=g.querySelector('.pknum');return !c||!c.offsetHeight||!n||c.getBoundingClientRect().bottom<=n.getBoundingClientRect().top}));
    let l=await level();ok(l.every(x=>Math.abs(x)<=1),name+': comments start level with their blue bar '+l);ok(await under(),name+': the number stays clear of the choices above');
    await p.locator('[data-a="pkfoldall"]').click();await p.waitForTimeout(300);l=await level();ok(l.every(x=>Math.abs(x)<=1),name+': minimized comments too '+l);await up();await shot('G-level-minimized');await p.locator('[data-a="pkfoldall"]').click();await p.waitForTimeout(300)}
  for(const v of ['right','below']){await mode(v);
    const pk=()=>p.locator('#it_pa .pk').count(),chip=p.locator('[data-det="pa~rl"] .chip',{hasText:'A light did not work'}),n0=await pk();
    await p.locator('[data-det="pa~rl"] .cmtbtn').click();await p.waitForTimeout(250);const w=(await chip.boundingBox()).width;await chip.click();await p.waitForTimeout(400);
    ok(await pk()===n0+1&&await p.evaluate(()=>{const g=document.querySelector('[data-det="pa~rl"]').closest('.pkgrid,.rwg');return g.querySelectorAll('.pk').length===2}),name+': '+v+', a new pick shows with its row');
    if(wide)ok(Math.abs((await chip.boundingBox()).width-w)<2,name+': '+v+', the list keeps its width when a comment is picked');ok(await fits()&&await p.evaluate(()=>{const g=document.querySelector('[data-det="pa~rl"]'),a=g.querySelector('.isrch').getBoundingClientRect(),b=g.getBoundingClientRect();return a.width>150&&a.right<=b.right+1}),name+': '+v+', fits with a list open');await up();await shot((v==='right'?'A-right':'B-below')+'-list-open');
    await chip.click();await p.waitForTimeout(300);ok(await pk()===n0,name+': '+v+', unpicking removes it');await p.locator('[data-det="pa~rl"] .cmtbtn').click();await p.waitForTimeout(200);
    await p.fill('#pk_pp5','Not Present here.');await p.waitForTimeout(700);ok(await T(`S.insp.sections[0].items[0].picked.find(x=>x.id==='pp5').text`)==='Not Present here.',name+': '+v+', the words can be edited');
    for(const z of [150,100]){await T(`(localSet('uizoom','${z}'),applyZoom())`);await p.waitForTimeout(200);ok(await fits(),name+': '+v+', fits at '+z+'% text')}
    await p.locator('#it_pb [data-det="pb"] .cmtplus').click();await p.fill('#newcmt','My own words');await p.click('.overlay .btn.primary');await p.waitForTimeout(500);
    ok(await p.evaluate(()=>[...document.querySelectorAll('#it_pb .pk textarea')].some(t=>t.value==='My own words')),name+': '+v+', a typed comment shows on an item with one Comments button');
    await T(`(async()=>{const x=S.insp.sections[0].items[1];x.picked=x.picked.slice(0,1);await render()})()`)}
  /* a lead-in keeps its bullets, and nothing gets lost when a row is gone */
  await T(`(async()=>{const x=S.insp.sections[0].items[0];x.picked=[{id:'pp3',text:'They were:',lead:true,mg:'rl|*'},{id:'b1',text:'one',under:'pp3',mg:'m|*'},{id:'b2',text:'two',under:'pp3'},{id:'zz',text:'gone row',mg:'nope|*'},{id:'pp0',text:'typed under outlets',mg:'m|*'}];await render()})()`);
  ok(await p.evaluate(()=>[...document.querySelectorAll('#it_pa .pk')].map(x=>x.querySelector('.pknum').textContent.replace('•','').trim()+' '+x.querySelector('textarea').id).join())==='1 of 1 pk_pp0,1 of 1 pk_pp3,1.1 pk_b1,1.2 pk_b2,1 of 1 pk_zz',name+': a lead-in keeps its bullets, a comment whose row is gone still shows');
  /* minimizing */
  await T(`(async()=>{const x=S.insp.sections[0].items[0],P=k=>({...autoPk(cm(x.comments[k])),id:'pp'+k,auto:undefined});x.picked=[P(0),P(1),P(3),P(5),P(7)];await render()})()`);await mode('right');
  const nums=()=>p.evaluate(()=>[...document.querySelectorAll('#it_pa .pk')].map(x=>x.querySelector('.pknum').textContent.trim()).join());
  ok(await nums()==='1 of 2,2 of 2,1 of 1,1 of 1,1 of 1',name+': numbers start over at 1 in each row '+await nums());await up();await shot('H-numbers');
  await mode('bottom');ok(await nums()==='1 of 5,2 of 5,3 of 5,4 of 5,5 of 5',name+': all at the bottom, they count as one list');await mode('right');
  const shut=()=>p.locator('#it_pa .pk.pkf').count(),line=k=>p.locator('.pk:has(#pk_pp'+k+') .pkline'),all=p.locator('[data-a="pkfoldall"]');
  ok(await shut()===0&&/Minimize comments/.test(await all.innerText()),name+': comments start open');
  await p.fill('#pk_pp0','Changed words that are long enough to run past the end of one line on any screen, even the widest one we have in the office');await p.locator('.pk:has(#pk_pp0) .pkfold').click();
  ok(await shut()===1&&/^Changed words/.test(await line(0).innerText())&&!await p.locator('#pk_pp0').isVisible(),name+': one comment minimizes to a line with its latest words');
  await p.waitForTimeout(600);ok(await p.evaluate(()=>{const e=document.querySelector('.pk.pkf').getBoundingClientRect();return e.height>=44&&e.height<60})&&await fits(),name+': the line is one row high, big enough to tap, and fits');
  await up();await shot('C-one-minimized');await T('rerender()');await p.waitForTimeout(200);ok(await shut()===1,name+': it stays minimized while working');
  await line(0).click();ok(await shut()===0&&await p.locator('#pk_pp0').isVisible(),name+': tapping the line opens it');
  await all.click();await p.waitForTimeout(300);ok(await shut()===5&&/Open comments/.test(await all.innerText()),name+': the button minimizes every comment');ok(await fits()&&await p.evaluate(()=>[...document.querySelectorAll('.foldrow>*')].every(x=>{const r=x.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&x.scrollWidth<=x.clientWidth+1})),name+': minimized, and the buttons at the top, fit');
  await up();await shot('D-all-minimized');await p.evaluate(()=>scrollTo(0,0));await shot('E-top');
  await line(3).click();ok(await shut()===4,name+': one opens by itself');await T(`(async()=>{S.foldFor=null;await render()})()`);ok(await shut()===5,name+': the next inspection starts minimized too');
  await all.click();await p.waitForTimeout(300);ok(await shut()===0&&await docOrder()==='pp0,pp1,pp3,pp5,pp7',name+': and opens them all, nothing lost');
  /* the × needs two taps, with the app's guard against accidental double taps on (it is off in automated tests) */
  await T('TAP2.on=true');const X=p.locator('.pk:has(#pk_pp3) [data-a="pkdel"]'),n=()=>p.locator('#it_pa .pk').count(),undo=()=>p.locator('.undobar').count(),press=async()=>{const r=await X.boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;await (touch?p.touchscreen.tap(x,y):p.mouse.click(x,y))};
  await X.evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-300));await p.waitForTimeout(400);
  await press();await p.waitForTimeout(350);ok(await n()===5&&await p.locator('.mini.arm').count()===1&&!await undo(),name+': one tap on the × removes nothing and turns it red');if(name!=='phone')await up();await shot('F-x-armed');
  await X.evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-300));await p.waitForTimeout(3000);ok(await p.locator('.mini.arm').count()===0,name+': it goes back to normal by itself');
  await press();await p.waitForTimeout(400);ok(await n()===5,name+': a tap much later counts as a first tap again');await p.waitForTimeout(900);await press();await p.waitForTimeout(500);ok(await n()===4&&await undo()===1,name+': a slow second tap removes it, with Undo');
  await p.locator('.undobar button').click();await p.waitForTimeout(600);ok(await n()===5&&await docOrder()==='pp0,pp1,pp3,pp5,pp7',name+': Undo brings it back');
  await X.evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-300));await p.waitForTimeout(400);await press();await p.waitForTimeout(90);await press();await p.waitForTimeout(600);ok(await n()===4,name+': a quick double tap removes only that comment');
  await p.locator('.undobar button').click();await p.waitForTimeout(500);await T('TAP2.on=false');
  /* nothing runs off the narrowest phone at the biggest text, also with a wider font */
  if(touch&&name==='phone'){await p.setViewportSize({width:320,height:860});await p.addStyleTag({content:'*{letter-spacing:.03em!important}'});await T(`(async()=>{localSet('uizoom','150');applyZoom();OPEN.add('pa~rl');OPEN.add('pa~m');await render();CBOX.save(130);dispatchEvent(new Event('resize'))})()`);await p.waitForTimeout(300);
    ok(await p.locator('.cbbig').filter({visible:true}).count()>0,name+': the Bigger bar shows for the next check');
    const off=await p.evaluate(()=>[...document.querySelectorAll('.secv *,.top *')].filter(x=>x.offsetWidth&&x.getBoundingClientRect().right>innerWidth+1&&!x.closest('.pkline')).slice(0,6).map(x=>x.tagName+'.'+x.className+':'+Math.round(x.getBoundingClientRect().right)));ok(!off.length&&await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+': 320 wide at 150% fits '+off);await T(`(async()=>{CBOX.save(0);OPEN.clear();await render()})()`);await p.setViewportSize(vp);await T(`(localSet('uizoom','100'),applyZoom())`)}
  await mode('bottom');ok(await p.locator('#it_pa .picked').count()===1&&await p.locator('#it_pa .pk').count()===5,name+': back to the bottom');
  await ctx.close()}));
await b.close();srv.close();console.log(bad.length?'\nFAILED:\n'+bad.join('\n'):'\nAll good');process.exit(bad.length?1:0);
