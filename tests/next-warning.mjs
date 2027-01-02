// Next on an unfinished section warns once, the second tap goes on (Jacob 2027-01-02).
// Run: node build-beta.mjs && node tests/next-warning.mjs   (SHOTS=<folder> also saves phone, tablet and PC screenshots)
import {start} from './_app.mjs';
const SHOTS=process.env.SHOTS||'',{open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async z=>{const p=await open(z);await p.waitForSelector('#calbody');
  await p.T(`(async()=>{const i=S.insp=await DB.get('inspections','demo-insp-2'),I=(id,name,x)=>({id,name,photos:[],picked:[],notes:'',mats:[],comments:[],...x}),F={notes:'Fine'};
    const sec=(id,name,ph,items)=>({id,name,base:name,photos:ph,items});
    i.sections=[sec('s0','Garage',['x1'],[I('g1','Door',F)]),
      sec('s1','Kitchen',[],[I('k1','Walls',F),I('k2','Range'),I('k3','Floor',{matName:'',mats:['Tile','Vinyl Sheet'],notes:'Fine'}),...['Sink','Cabinets','Counters','Windows','Doors'].map((n,k)=>I('kx'+k,n,F))]),
      sec('s2','Bathroom',['x1'],[I('b1','Tub'),I('b2','Sink'),I('b3','Toilet')])];
    i.templateName='Next test';i.library=null;window.__go=async(v,n)=>{S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.sec=n;S.view=v;S.foldFor=null;await render()};await __go('sec',0)})()`);
  const at=()=>p.T('S.view+S.sec'),warn=()=>p.locator('.toast.twarn').allInnerTexts().then(x=>x.join('|')),tap=async a=>{await p.locator(`.stickybar [data-a="${a}"]`).click();await p.waitForTimeout(350)};
  await tap('next');ok(await at()==='sec1'&&!await warn(),z+': a finished section goes on at the first tap',await at());
  await p.evaluate(()=>scrollTo(0,200));const y=await p.evaluate(()=>scrollY);await tap('next');let w=await warn();
  ok(await at()==='sec1'&&await p.evaluate(()=>scrollY)===y,z+': an unfinished section stays, at the same place');
  ok(/nothing filled in for Range/.test(w)&&/Floor \(type\)/.test(w)&&/no photos/.test(w)&&/Tap Next again to go on/.test(w),z+': the message says what is missing',w);
  const r=await p.evaluate(()=>{const t=document.querySelector('.toast.twarn').getBoundingClientRect(),b=document.querySelector('.stickybar').getBoundingClientRect();return t.left>=0&&t.right<=innerWidth&&t.bottom<=b.top});ok(r,z+': it fits and does not cover the Next button');
  if(SHOTS)await p.screenshot({path:`${SHOTS}/next-warning-${z}.png`});
  await tap('next');ok(await at()==='sec2'&&!await warn(),z+': the second tap goes on and the message is gone',await at());
  await tap('secdone');w=await warn();ok(await at()==='sec2'&&/3 items with nothing filled in\. Tap Done again/.test(w),z+': Done on the last section warns too',w);
  await tap('secdone');ok(/^insp/.test(await at())&&!await warn(),z+': the second Done goes to the sections',await at());
  await p.T(`__go('sec',1)`);await tap('next');ok(await at()==='sec1'&&!!await warn(),z+': coming back later warns again');
  await p.waitForFunction(()=>!document.querySelector('.toast.twarn'),null,{timeout:9500});await tap('next');ok(await at()==='sec2',z+': the second tap also counts after the message has gone');
  await tap('prev');ok(await at()==='sec1'&&!await warn(),z+': Prev never warns');
  if(z==='pc'){await p.keyboard.press('Alt+ArrowRight');await p.waitForTimeout(350);ok(await at()==='sec1'&&!!await warn(),z+': Alt + right arrow warns too');await p.locator('.secnavb').nth(0).click();await p.waitForTimeout(350);ok(await at()==='sec0'&&!await warn(),z+': the section list goes straight there')}
  await p.T(`(async()=>{await __go('sec',1);S.insp.sections[1].photos=['x1'];S.insp.sections[1].items[1].notes='Fine';S.insp.sections[1].items[2].mat=['Tile']})()`);await tap('next');ok(await at()==='sec2'&&!await warn(),z+': once it is finished, one tap is enough')}));
await done();
