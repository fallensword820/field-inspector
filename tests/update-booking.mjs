// Address or client changed in the inspection: asks to update the booking, the client's card and the other reports.
// Run: node build-beta.mjs && node tests/update-booking.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
/* first and last name have their own boxes: this fills the kept text the way a saved client does */
const name=(p,v)=>p.evaluate(v=>{const h=document.getElementById('i_client');h.value=v;h.dispatchEvent(new Event('input',{bubbles:true}))},v);
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async size=>{const p=await open(size),T=p.T,touch=size!=='pc',n=t=>size+': '+t;
 const tap=async s=>{const l=p.locator(s).first();await l.scrollIntoViewIfNeeded();await(touch?l.tap():l.click());await p.waitForTimeout(250)};
 const rec=async(s,id)=>JSON.parse(await T(`(async()=>JSON.stringify(await DB.get('${s}','${id}')||null))()`));
 const D='.overlay .bkup',asked=async()=>{try{await p.locator(D).waitFor({timeout:2500});return true}catch(e){return false}};
 const quiet=async()=>{await p.waitForTimeout(600);return await p.locator('.overlay').count()===0};
 await p.waitForSelector('#calbody',{state:'attached'});
 await T(`(async()=>{OFF.mapsKey='';window.__c=JSON.stringify})()`);
 /* k = a fresh booking with an inspection */
 const make=async(k,o={})=>{await T(`(async()=>{const c={id:'cl-${k}',name:'Jon Exampel',phone:'812-555-0101',email:'jon@example.com'};await putO('clients',c);
   await putO('jobs',{...newJob(dDay(-9)),id:'old-${k}',insp:'demo-ins-1',address:'9 Past St',city:'Seymour, IN 47274',clientId:c.id,client:{name:c.name,phone:c.phone,email:c.email}});
   const j={...newJob(dDay(0)),id:'j-${k}',start:'09:00',insp:'demo-ins-1',address:'123 Midle Rd',city:'Columbus, IN 47201',miles:9,milesFor:'123 Midle Rd, Columbus, IN 47201',clientId:c.id,client:{name:c.name,phone:c.phone,email:c.email},inspectionId:'i-${k}',...${JSON.stringify(o)}};await putO('jobs',j);
   const b=JSON.parse(JSON.stringify(await DB.get('inspections','demo-insp-2')));for(const x of ['_u','_base','agreement'])delete b[x];
   for(const id of ['i-${k}',...(j.moreInsp||[])])await DB.put('inspections',{...b,id,jobId:j.id,info:{...b.info,address:j.address,city:j.city,client:cNames(j),phone:pPhones(jClients(j)),email:c.email}})})()`)};
 const info=async(k,under='sched')=>{await T(`(async()=>{S.stack=[{view:'home',sec:0}];S.view='${under}';S.job=JSON.parse(JSON.stringify(await DB.get('jobs','j-${k}')));S.jobNew=false;S.jobDirty=false;S.insp=await DB.get('inspections','i-${k}');await go('insp');await go('info')})()`);await p.waitForSelector('.cszb',{state:'attached'});await p.waitForTimeout(250)};
 const leave=()=>tap('main [data-a="back"]');

 await make('a',{moreInsp:['i-a2']});await info('a');await leave();ok(await quiet(),n('nothing changed: no question'));
 await T(`go('info')`);await p.waitForSelector('.cszb');await p.fill('#i_weather','Sunny');await leave();ok(await quiet(),n('other fields: no question'));
 await T(`go('info')`);await p.waitForSelector('.cszb');await p.fill('#i_address','123 Middle Rd');await name(p,'John Example');await leave();
 ok(await asked(),n('address and client changed: asks'));await p.shot('1-asks');
 const tx=await p.locator(D).innerText();ok(/123 Midle Rd/.test(tx)&&/123 Middle Rd/.test(tx)&&/Jon Exampel/.test(tx)&&/John Example/.test(tx)&&/other report/.test(tx),n('shows old and new'),tx);
 ok(await p.locator(D+' [data-w="same"].on').count()===1,n('a small fix counts as the same client'));
 ok(await p.evaluate(()=>{const d=document.querySelector('.overlay .bkup'),r=d.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight+1&&document.documentElement.scrollWidth<=innerWidth&&[...d.querySelectorAll('button')].every(b=>b.getBoundingClientRect().height>=40)}),n('the box fits'));
 ok((await rec('jobs','j-a')).address==='123 Midle Rd',n('nothing is changed before the answer'));
 await tap(D+' [data-x="yes"]');await p.waitForTimeout(700);
 {const j=await rec('jobs','j-a'),c=await rec('clients','cl-a'),o=await rec('jobs','old-a'),x=await rec('inspections','i-a2');
  ok(j.address==='123 Middle Rd'&&j.client.name==='John Example'&&j.clientId==='cl-a'&&j.calDirty===true,n('booking updated, goes to Google Calendar'),JSON.stringify(j.client)+j.address);
  ok(j.start==='09:00'&&j.client.phone==='812-555-0101'&&j.miles===9,n('the rest of the booking stays'));
  ok(c.name==='John Example'&&c.phone==='812-555-0101',n('client card renamed'),JSON.stringify(c));ok(o.client.name==='John Example'&&o.address==='9 Past St',n('their other booking has the name, and its own address'),JSON.stringify(o.client));
  ok(x.info.address==='123 Middle Rd'&&x.info.client==='John Example',n('the other report for the booking is fixed too'));
  ok(await T('S.job.address')==='123 Middle Rd',n('the open booking is not stale'))}
 await T(`(async()=>{S.stack=[{view:'home',sec:0}];S.view='sched';S.cal=null;await render()})()`);await p.waitForTimeout(300);ok((await p.locator('#app').innerText()).includes('John Example')||(await p.locator('#app').innerText()).includes('123 Middle Rd'),n('the Schedule shows it'));await p.shot('3-schedule');
 await T(`(async()=>{S.insp=await DB.get('inspections','i-a');S.stack=[{view:'home',sec:0}];S.view='insp';await go('info')})()`);await leave();ok(await quiet(),n('not asked again'));

 await make('b');await info('b');await p.fill('#i_address','500 Other Ln');await leave();ok(await asked(),n('address only'));ok(await p.locator(D+' [data-w]').count()===0,n('no client question for an address'));
 await tap(D+' [data-x=""]');await p.waitForTimeout(400);ok((await rec('jobs','j-b')).address==='123 Midle Rd'&&(await rec('inspections','i-b')).info.address==='500 Other Ln',n('No changes only the report'));
 await T(`go('info')`);await p.waitForSelector('.cszb');await leave();ok(await quiet(),n('No is remembered'));
 await T(`go('info')`);await p.waitForSelector('.cszb');await p.fill('#i_address','');await name(p,'');await leave();ok(await quiet(),n('an emptied field never empties the booking'));

 await make('c');await info('c');await name(p,'Maria Sample');await leave();await asked();ok(await p.locator(D+' [data-w="new"].on').count()===1,n('a whole other name counts as another client'));await p.shot('2-other-client');
 await tap(D+' [data-x="yes"]');await p.waitForTimeout(700);{const j=await rec('jobs','j-c'),c=await rec('clients','cl-c'),o=await rec('jobs','old-c');
  ok(j.client.name==='Maria Sample'&&j.clientId&&j.clientId!=='cl-c'&&(await rec('clients',j.clientId)).name==='Maria Sample',n('booking has the new client'),JSON.stringify(j.client)+j.clientId);ok(c.name==='Jon Exampel'&&o.client.name==='Jon Exampel',n('the old client and their bookings stay'))}

 await make('d',{clients2:[{name:'Sue Exampel',phone:'812-555-0102',email:'',id:'cl-d2'}]});await T(`putO('clients',{id:'cl-d2',name:'Sue Exampel',phone:'812-555-0102'})`);await info('d');
 ok(await p.inputValue('#i_client')==='Jon Exampel and Sue Exampel',n('two clients'));await name(p,'Jon Exampel and Susan Exampel');await leave();await asked();await tap(D+' [data-x="yes"]');await p.waitForTimeout(700);
 {const j=await rec('jobs','j-d');ok(j.client.name==='Jon Exampel'&&j.clients2[0].name==='Susan Exampel'&&(await rec('clients','cl-d2')).name==='Susan Exampel',n('only the second client is changed'),JSON.stringify([j.client,j.clients2]))}
 await T(`go('info')`);await p.waitForSelector('.cszb');await name(p,'The Exampel family');await leave();await asked();ok(await p.locator(D+' [data-x="open"]').count()===1&&await p.locator(D+' [data-x="yes"]').count()===0,n('names that do not line up: opens the booking instead'));await tap(D+' [data-x="open"]');await p.waitForTimeout(500);ok(await T(`S.view+S.job.id`)==='jobj-d',n('booking opened'));

 /* a booking with a change not saved yet, under the inspection */
 await make('e');await info('e','job');await T(`(S.job.notes='half typed',S.jobDirty=true)`);await p.fill('#i_phone','812-555-0999');await leave();await asked();await tap(D+' [data-x="yes"]');await p.waitForTimeout(600);
 ok(await T(`S.job.notes+S.job.client.phone+S.jobDirty`)==='half typed812-555-0999true'&&(await rec('jobs','j-e')).client.phone==='812-555-0999'&&(await rec('jobs','j-e')).notes!=='half typed',n('unsaved booking changes are kept, not saved for him'));
 await T('S.jobDirty=false');

 /* the app is closed before the answer */
 await make('f');await info('f');await p.fill('#i_address','77 Restart Way');await p.waitForTimeout(700);await p.reload();await p.ready();await p.waitForTimeout(800);
 if(await T('S.view')==='info')await leave();else await T(`(async()=>{S.insp=await DB.get('inspections','i-f');S.stack=[{view:'home',sec:0}];S.view='home';await go('insp')})()`);
 ok(await asked(),n('still asks after a restart'));if(touch){await p.goBack().catch(()=>{});await p.waitForTimeout(400);ok(await p.locator(D).count()===1,n('Back does not answer it'))}
 await tap(D+' [data-x=""]');

 /* no booking: only the client's card */
 await T(`(async()=>{await putO('clients',{id:'cl-g',name:'Greta Onlyone',phone:'1'});const b=JSON.parse(JSON.stringify(await DB.get('inspections','demo-insp-2')));for(const x of ['_u','_base','jobId'])delete b[x];await DB.put('inspections',{...b,id:'i-g',info:{...b.info,client:'Greta Onlyone',phone:'1'}});S.insp=await DB.get('inspections','i-g');S.stack=[{view:'home',sec:0}];S.view='insp';await go('info')})()`);
 await p.waitForSelector('.cszb');await name(p,'Greta Onlywon');await leave();ok(await asked(),n('no booking: asks for the client'));await tap(D+' [data-x="yes"]');await p.waitForTimeout(400);ok((await rec('clients','cl-g')).name==='Greta Onlywon',n('client card updated'));
 await p.context().close()}));
await done();
