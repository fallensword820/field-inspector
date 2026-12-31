// Report settings live in each template: labels, Summary start choices and overviews for inspection types. Changing one template leaves the others alone.
// Run: node build-beta.mjs && node tests/template-report-settings.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
for(const size of process.env.SIZE?[process.env.SIZE]:['phone','tablet','pc']){const p=await open(size),T=p.T,N=size+': ',J=async s=>JSON.parse(await T(`(async()=>JSON.stringify(${s}))()`));
  /* what an older version left behind: shared settings, and a stale t.labels in both templates */
  await T(`(async()=>{localSet('colorhint','1');REP.labels=[{k:'maint',name:'Maintenance/Recommendation',color:'orange',hl:'',b:false,u:false},{k:'safety',name:'Safety',color:'red',hl:'yellow',b:true,u:false}];REP.sumLbl={maint:false};
    const [s1,s2]=OFF.services;const i=await DB.get('inspections','demo-insp-2'),a=(await DB.all('templates')).find(x=>x.name===i.templateName);a.locked=false;a.labels=[{k:'old',name:'STALE',color:'red'}];a.design={...DESIGN0,...(a.design||{}),summary:true,ovOn:true,ovIntro:true};
    const b=JSON.parse(JSON.stringify(a));b.id='tB';b.name='Other template';await DB.put('templates',a);await DB.put('templates',b);
    s1.tpl='';s2.tpl='tB';REP.ovTypes=[{id:'ov-1',name:'Pre-listing',svcs:[s1.id],title:'Pre-Listing Overview',intro:'Pre text',walkthrough:''},{id:'ov-2',name:'Only for B',svcs:[s2.id],title:'B Overview',intro:'B text',walkthrough:''}];
    i.sections[0].items[0].picked=[{id:'pk1',text:'Loose handrail',color:'red',label:'maint'}];i.sections[0].items[0].rating='';delete i.jobId;await DB.put('inspections',i);await DB.put('inspections',{...JSON.parse(JSON.stringify(i)),id:'inB',templateName:b.name});
    await DB.put('settings',{...REP,id:'report'});window.__a=a.id;window.__rep=JSON.stringify([REP.labels,REP.sumLbl,REP.ovTypes]);window.__job=(await DB.all('jobs'))[0]})()`);
  const inSumm=async id=>T(`(async()=>{const i=await DB.get('inspections','${id}'),D=await designOf(i);return sumPicked(i.sections[0].items[0],D).length})()`);
  const rep=()=>T(`JSON.stringify([REP.labels,REP.sumLbl,REP.ovTypes])===__rep`);
  /* the button is gone, and so is the page */
  await T(`(async()=>{S.stack=[{view:'home',sec:0}];S.view='menu';await render();mgOpen('reports',null,1)})()`);await p.locator('[data-a="templates"]').first().waitFor();
  ok(await p.locator('main [data-a="repset"]:not([data-st])').count()===0&&!/Report settings/.test(await p.locator('main').last().innerText()),N+'no Report settings button');await p.shot('reports-page');
  ok(await T(`!VIEWS.repset`),N+'no Report settings page');
  ok((await J(`(await mgIndex()).filter(x=>/summary/.test(x.w)).map(x=>x.t)`)).some(x=>/Edit templates/.test(x)),N+'Find a setting: "summary" finds Edit templates');
  /* nothing changed by itself */
  ok(await inSumm('demo-insp-2')===0&&await inSumm('inB')===0,N+'before any change: the shared choice still counts in both');
  ok((await J(`labelsOf(await DB.get('templates',__a)).map(l=>l.k)`)).join()==='maint,safety',N+'starts with the shared labels, not the stale list');
  ok((await J(`TRS.types(await DB.get('templates',__a)).map(x=>x.id)`)).join()==='ov-1'&&(await J(`TRS.types(await DB.get('templates','tB')).map(x=>x.id)`)).join()==='ov-1,ov-2',N+'overviews of services tied to another template are not listed');
  /* from the report preview straight to this template's Summary choices */
  await T(`(async()=>{S.insp=await DB.get('inspections','demo-insp-2');S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.view='report';await render()})()`);
  ok(!await p.locator('[data-sumon]').first().isChecked(),N+'preview: Maintenance starts unchecked');
  await p.locator('[data-a="tplset"]').click();await p.locator('[data-det="tsum"][open]').waitFor();ok(await T(`S.tpl.id===__a`),N+'opens the inspection\'s own template');await p.waitForTimeout(400);
  await p.shot('summary','[data-det="tsum"]');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),N+'nothing runs off the side');
  await p.locator('[data-a="sumlbl"][data-k="maint"][data-v="1"]').click();ok(await p.locator('[data-a="sumlbl"][data-k="maint"][data-v="1"].on').count()===1,N+'Checked lights up');
  /* labels */
  if(!await p.locator('[data-det="tlbl"][open]').count())await p.locator('[data-det="tlbl"] > summary').click();
  await p.locator('#tl_1').fill('Safety issue');ok(await p.locator('[data-sumn="safety"]').innerText()==='Safety issue',N+'renamed label shows in the Summary list');
  await p.shot('labels','[data-det="tlbl"]');
  ok(await T(`(async()=>!(await DB.get('templates',__a)).lbls)()`),N+'nothing stored before Save template');
  await p.waitForTimeout(700);await T(`THIST.note()`);await p.locator('[data-a="tldel"][data-li="0"]').dblclick();await p.locator('.overlay button',{hasText:'Remove'}).click();await p.waitForFunction(()=>window.__T('S.tpl.lbls.length')===1);
  await T(`(async()=>{THIST.note();await THIST.go(true)})()`);ok(await T(`S.tpl.lbls.length`)===2,N+'Undo brings a deleted label back',await T(`JSON.stringify(S.tpl.lbls)`));
  /* overviews for inspection types */
  await T(`(async()=>{OPEN.add('tov');await rerender()})()`);await p.locator('#ovtbox').waitFor();ok(await p.locator('[data-ovf="name"]').count()===1,N+'its overview for an inspection type is listed');
  await p.shot('overview-types','#ovtbox');
  await p.locator('[data-ovt="0"][data-ovf="title"]').fill('Listing Report');await p.locator('[data-laltitle="c"][data-ix="0"]').click();ok(await p.locator('[data-laltitle="c"][data-ix="0"].on').count()===1,N+'title side is lit');
  await p.locator('[data-a="ovtadd"]').click();ok(await p.locator('[data-ovf="name"]').count()===2,N+'adds one');
  const sid=await T(`OFF.services[0].id`);await p.locator(`[data-a="ovtsvc"][data-ix="1"][data-sid="${sid}"]`).click();ok((await J(`S.tpl.ovTypes.map(x=>x.svcs.length)`)).join()==='0,1',N+'a service belongs to one overview');
  await p.locator(`[data-a="ovtsvc"][data-ix="0"][data-sid="${sid}"]`).click();
  await p.locator('[data-a="ovtdel"][data-ix="1"]').click();await p.locator('.overlay button',{hasText:'Delete'}).click();await p.waitForFunction(()=>document.querySelectorAll('[data-ovf="name"]').length===1);
  await p.locator('[data-a="tplsave"]').first().click();await p.waitForTimeout(700);
  /* this template changed, the other one and the shared leftovers did not */
  const a=await J(`await DB.get('templates',__a)`),b=await J(`await DB.get('templates','tB')`);
  ok(a.lbls.map(l=>l.name).join()==='Maintenance/Recommendation,Safety issue'&&!('maint' in a.sumLbl)&&a.ovTypes.length===1&&a.ovTypes[0].title==='Listing Report',N+'saved in the template',JSON.stringify([a.lbls,a.sumLbl,a.ovTypes]));
  ok(!b.lbls&&!b.sumLbl&&!b.ovTypes&&await rep(),N+'the other template and the shared settings are untouched');
  ok(await inSumm('demo-insp-2')===1&&await inSumm('inB')===0,N+'Summary: only this template\'s reports changed');
  ok(await T(`(async()=>{const h=async id=>{const i=await DB.get('inspections',id);i.jobId=__job.id;return pdfHTML(i)};const j=await DB.get('jobs',__job.id);j.services=[{id:OFF.services[0].id}];await DB.put('jobs',j);return (await h('demo-insp-2')).html.includes('Listing Report')&&(await h('inB')).html.includes('Pre-Listing Overview')})()`),N+'PDF: each template prints its own overview');
  /* the label buttons during an inspection come from its template */
  const btns=async id=>{await T(`(async()=>{S.insp=await DB.get('inspections','${id}');S.sec=0;S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.view='sec';await render()})()`);return (await J(`S.lbls.map(l=>l.name)`)).join()};
  ok(await btns('demo-insp-2')==='Maintenance/Recommendation,Safety issue'&&await btns('inB')==='Maintenance/Recommendation,Safety',N+'inspection: label buttons of its own template');
  /* two devices: a label added on each is kept */
  ok(await T(`(()=>{const b=JSON.parse(JSON.stringify(S.plT));lblOwn(b);const x=JSON.parse(JSON.stringify(b)),y=JSON.parse(JSON.stringify(b));x.lbls.push({k:'n1',id:'n1',name:'One'});y.lbls.push({k:'n2',id:'n2',name:'Two'});const m=TPM.merge(b,x,y,true);return !!m&&m.t.lbls.length===4&&!m.flags.length})()`),N+'labels added on two devices are combined');
  await p.context().close()}
await done();
