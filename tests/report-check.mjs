// Proofread & edit, Word and PDF first say what is missing from the report, or that nothing is (Jacob 2027-01-02).
// Run: node build-beta.mjs && node tests/report-check.mjs   (SHOTS=<folder> also saves phone, tablet and PC screenshots)
import {start} from './_app.mjs';
const SHOTS=process.env.SHOTS||'',{open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async z=>{const p=await open(z);await p.waitForSelector('#calbody');
  await p.T(`(async()=>{const i=S.insp=await DB.get('inspections','demo-insp-2'),I=(id,name,x)=>({id,name,photos:[],picked:[],notes:'',mats:[],comments:[],...x}),F={notes:'Fine'};
    const sec=(id,name,ph,items)=>({id,name,base:name,photos:ph,items});
    i.sections=[sec('s0','Garage',['x1'],[I('g1','Door',F)]),
      sec('s1','Kitchen',[],[I('k1','Walls',F),I('k2','Range'),I('k3','Floor',{mats:['Tile','Vinyl Sheet'],notes:'Fine'}),I('k4','Skylight',{off:1})]),
      sec('s2','Bathroom',['x1'],['Tub','Sink','Toilet','Fan','Walls'].map((n,k)=>I('b'+k,n)))];
    i.templateName='Check test';i.library=null;i.cover='';delete i.agreement;i.info.client='';
    window.__n={w:0,p:0};wordWithProgress=async()=>{__n.w++};exportPDF=async()=>{__n.p++};
    window.__home=async()=>{S.stack=[{view:'home',sec:0}];S.view='insp';await render()};await __home()})()`);
  const box=p.locator('.rchk'),at=()=>p.T('S.view'),n=()=>p.evaluate(()=>JSON.stringify(window.__n)),tap=a=>p.locator(`main [data-a="${a}"]`).click();
  await tap('proof');await box.waitFor();const L=await box.locator('.rchkb').allInnerTexts(),t=L.join(' | ').replace(/\n/g,' ');
  ok(/Property and client Missing: .*Client name/.test(t)&&/No cover photo/.test(t)&&/Pre-inspection agreement Not signed/.test(t),z+': names the missing details, cover photo and agreement',t);
  ok(/Kitchen Nothing filled in: Range Still needed: Floor \(type\) No photos/.test(t),z+': names what is missing in a section',t);
  ok(/Bathroom Nothing filled in: Tub, Sink, Toilet, Fan and 1 more/.test(t)&&!/Garage|Skylight/.test(t)&&L.length===5,z+': finished sections and left out items are not in it',t);
  const fit=await p.evaluate(()=>{const d=document.querySelector('.rchk').getBoundingClientRect(),b=document.querySelector('.rchk [data-x="1"]').getBoundingClientRect();return d.top>=0&&d.left>=0&&d.right<=innerWidth&&b.bottom<=innerHeight});ok(fit,z+': the box fits on the screen');
  if(SHOTS)await p.screenshot({path:`${SHOTS}/missing-${z}.png`});
  await box.locator('[data-x="0"]').click();ok(await at()==='insp'&&!await box.count(),z+': Go back stays here');
  await tap('proof');await box.locator('[data-j]',{hasText:'Kitchen'}).click();await p.waitForFunction(()=>window.__T(`S.view==='sec'&&S.sec===1`));await p.waitForTimeout(400);
  ok(await p.evaluate(()=>/solid/.test(document.getElementById('it_k2').style.outline)),z+': a tap on a line goes to that item');
  await p.evaluate(()=>__home());await tap('word');await box.waitFor();ok(/Make Word anyway/.test(await box.innerText())&&await n()==='{"w":0,"p":0}',z+': Word asks first');await box.locator('[data-x="1"]').click();await p.waitForTimeout(300);ok(await n()==='{"w":1,"p":0}',z+': Make Word anyway makes it');
  await tap('pdf');await box.locator('[data-x="1"]').click();await p.waitForTimeout(300);ok(await n()==='{"w":1,"p":1}',z+': Make PDF anyway makes it');
  await tap('proof');await box.locator('[data-x="1"]').click();await p.waitForFunction(()=>window.__T(`S.view==='proof'`));ok(true,z+': Proofread anyway opens it');
  /* everything filled in */
  await p.T(`(async()=>{const i=S.insp;for(const f of FIELDS)i.info[f.k]=i.info[f.k]||'x';i.info.city='Columbus, IN 47201';i.info.client='Pat Doe';i.cover='demo-ph-1';i.agreement={signedAt:1,name:'Pat Doe',text:''};i.sections[1].photos=['x1'];for(const s of i.sections)for(const it of s.items)it.notes='Fine';i.sections[1].items[2].mat=['Tile'];await __home()})()`);
  await tap('word');await p.locator('.rchkok').waitFor();ok(/Nothing is missing/.test(await p.locator('.rchkok').innerText()),z+': Word says nothing is missing');if(SHOTS)await p.screenshot({path:`${SHOTS}/complete-${z}.png`});
  await p.waitForFunction(()=>__n.w===2);ok(!await p.locator('[data-rchk]').count(),z+': and goes on by itself');
  await tap('pdf');await p.locator('.rchkok').click();await p.waitForTimeout(200);ok(await n()==='{"w":2,"p":2}',z+': PDF too, a tap goes on at once');
  await tap('proof');await p.locator('.toast.tok',{hasText:'Nothing is missing'}).waitFor();ok(await at()==='proof'&&!await box.count(),z+': Proofread opens and says nothing is missing');
  if(SHOTS){await p.waitForTimeout(500);await p.screenshot({path:`${SHOTS}/complete-proof-${z}.png`})}
  /* a cover photo counts only when the template prints one */
  const c=await p.T(`(async()=>{const i=S.insp,d=designOf;i.cover='';const a=(await RCHK.list(i)).length;designOf=async x=>({...await d(x),coverOn:false});const b=(await RCHK.list(i)).length;designOf=d;return [a,b]})()`);ok(c+''==='1,0',z+': no cover page in the template, no cover photo asked',c+'')}));
await done();
