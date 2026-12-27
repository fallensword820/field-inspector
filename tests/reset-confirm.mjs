// Every button that goes back to a default asks "Are you sure?" first: Cancel changes nothing, Yes resets (owner's rule, 2026-12-27).
// Run: node build-beta.mjs && node tests/reset-confirm.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';import {readApp} from '../appsrc.mjs';
const {open,ok,done}=await start();
/* 1. The code: a click action with "reset" in its name (new ones too) has to ask. These do not go back to a default: */
const OTHER={agreset:'removes a signature, asks by itself',resettings:'opens the re-inspection settings',shsreset:'an × with a double tap'};
const src=readApp(),acts=[...src.matchAll(/case '([a-z-]*reset[a-z]*|o-roledef)':([\s\S]*?)(?=\n  case '|\n  default)/g)];
ok(acts.length>=8,'found the reset actions in the code',acts.length);
for(const [,n,code] of acts)if(!OTHER[n])ok(code.includes('await askReset('),`code: "${n}" asks first`);
/* 2. Each button. [name, screen, button, value that must stay or change] */
const tpl=`S.tpl=JSON.parse(JSON.stringify(await DB.get('templates','tpl-standard')));S.tpl.locked=false;S.openCmt=null;`;
const menu=(g,sel)=>`S.view='menu';await render();mgOpen('${g}',null,1);document.querySelectorAll('details').forEach(d=>{if(d.querySelector('${sel}'))d.open=true})`;
const design=tpl+`S.tpl.design={...designFrom(S.tpl),accent:'AA0000',text:'L',hf:{head:{l:'MY HEADER'}}};S.view='design';await render()`;
const B=[
  ['report design',design,'[data-a=dzreset]','JSON.stringify(S.tpl.design)'],
  ['header and footer',design,'[data-a=hfreset]','JSON.stringify(S.tpl.design.hf||0)'],
  ['colors',`PAL.bg=['123456'];`+design+`;document.querySelectorAll('.palrow[data-pal=bg]').forEach(r=>r.classList.add('editing'))`,'.palrow[data-pal=bg] [data-palreset]','JSON.stringify(PAL.bg)'],
  ['overview text',tpl+`S.tpl.overview={...(S.tpl.overview||{}),intro:'My own text'};OPEN.add('tov');S.view='tpl';await render()`,'[data-a=tovreset]','S.tpl.overview.intro||""'],
  ['reset to the master',tpl+`await DB.put('templates',{...JSON.parse(JSON.stringify(S.tpl)),id:'rcmaster',name:'My master',locked:true});S.tpl.id='rccopy';S.tpl.masterId='rcmaster';S.tpl.sections=S.tpl.sections.slice(0,1);S.view='tpl';await render()`,'[data-a=tplreset]','S.tpl.sections.length'],
  ['receipt design',`REP.rcpt={...(REP.rcpt||{}),title:'My receipt'};S.view='rcptset';await render()`,'[data-a=o-rcreset]','JSON.stringify(REP.rcpt||0)'],
  ['agreement email',`OFF.esMail={subj:'Mine',body:'Mine'};`+menu('google','[data-a=o-esreset]'),'[data-a=o-esreset]','JSON.stringify(OFF.esMail||0)'],
  ['automatic email',`OFF.auto={...(OFF.auto||{}),on:true,practice:true};for(const k of Object.keys(AUFILL))OFF.auto[k]={...(OFF.auto[k]||{}),on:true,subj:'Mine',body:'Mine'};`+menu('google','[data-a=o-aureset]'),'[data-a=o-aureset]',`Object.values(OFF.auto).filter(x=>x&&x.body==='Mine').length`],
  ['roles',`OFF.roles={office:{analytics:true}};`+menu('company','[data-a=o-roledef]'),'[data-a=o-roledef]','JSON.stringify(OFF.roles||0)'],
];
await Promise.all(['phone','tablet','pc'].map(async size=>{const p=await open(size),T=p.T,box=p.locator('[data-askreset]');
  for(const [n,scr,sel,val] of B){const set=async()=>{await T(`(async()=>{document.querySelectorAll('.overlay').forEach(e=>e.remove());S.stack=[{view:'home',sec:0}];${scr}})()`);await p.waitForTimeout(400)};
    await set();const l=p.locator(sel).first();
    if(!await l.count()){ok(false,`${size}: ${n}: the button is on the screen`);continue}
    await l.evaluate(e=>{for(let d=e.closest('details');d;d=d.parentElement.closest('details'))d.open=true;e.scrollIntoView({block:'center'})});await p.waitForTimeout(200);
    const was=await T(val),tap=async()=>{await l.click();await box.waitFor()};
    await tap();const fit=await box.evaluate(e=>{const r=e.getBoundingClientRect(),bs=[...e.querySelectorAll('button')].map(b=>b.getBoundingClientRect());return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&bs.every(b=>b.right<=r.right&&b.height>=36)});
    ok(await T(val)===was&&/^Are you sure\?/.test((await box.innerText()).trim())&&fit,`${size}: ${n}: asks first, nothing changed yet, fits the screen`);
    if(process.env.SHOTS){await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.waitForTimeout(200);await p.screenshot({path:`${process.env.SHOTS}/${n.replace(/ /g,'-')}-${size}.png`})}
    await box.locator('[data-x="0"]').click();await p.waitForTimeout(150);ok(await T(val)===was&&!await box.count(),`${size}: ${n}: Cancel changes nothing`);
    await tap();await p.keyboard.press('Enter');await p.waitForTimeout(150);ok(await T(val)===was&&!await box.count(),`${size}: ${n}: Enter alone does not reset`);
    await tap();await box.locator('[data-x="1"]').click();await p.waitForTimeout(500);ok(await T(val)!==was&&!await box.count(),`${size}: ${n}: Yes resets it`)}
  /* Reset colors inside the comment style box: the question opens on top of it, and the box stays open */
  await T(`(async()=>{document.querySelectorAll('.overlay').forEach(e=>e.remove());PAL.text=['red'];styleDialog({},{title:'Style'})})()`);
  const row=p.locator('.overlay .palrow[data-pal=text]').first();await row.locator('[data-paledit]').click();await row.locator('[data-palreset]').click();await box.waitFor();
  const n1=await T('PAL.text.length');await p.keyboard.press('Escape');await p.waitForTimeout(150);ok(n1===1&&await T('PAL.text.length')===1&&!await box.count()&&await row.count()===1,`${size}: colors in the style box: Esc closes only the question`);
  await row.locator('[data-palreset]').click();await box.locator('[data-x="1"]').click();await p.waitForTimeout(300);ok(await T('PAL.text.length')>1&&await row.locator('.palx').count()>1,`${size}: colors in the style box: Yes brings the colors back`);
  await p.context().close()}));
await done();
