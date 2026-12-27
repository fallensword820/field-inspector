// City, state and ZIP in their own boxes: bookings, quotes, the inspection, city buttons, old records, one stored text.
// Run: node build-beta.mjs && node tests/city-boxes.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
/* the text is split and put back without losing anything */
{const p=await open('pc'),T=p.T;
 const P=async(v,w)=>{const r=await T(`(()=>{const p=CSZ.parse(${JSON.stringify(v)});return [p.city,p.st,p.zip].join('|')})()`);ok(r===w,`split "${v}"`,r)};
 for(const [v,w] of [['Columbus, IN 47201','Columbus|IN|47201'],['Columbus','Columbus||'],['Columbus, IN','Columbus|IN|'],['Columbus IN 47201-1234','Columbus|IN|47201-1234'],['columbus in 47201','columbus|IN|47201'],['North Vernon, Indiana 47265','North Vernon|IN|47265'],
  ['Fort Wayne Indiana','Fort Wayne|IN|'],['Columbus 47201','Columbus||47201'],['Anytown, IN, 46000','Anytown|IN|46000'],['Michigan City, IN','Michigan City|IN|'],['Kansas City, MO 64101','Kansas City|MO|64101'],['Port Washington 53074','Port Washington||53074'],['Nevada','Nevada||'],
  ['West Virginia','West Virginia||'],['Charleston, West Virginia 25301','Charleston|WV|25301'],['La Porte','La Porte||'],['LA','|LA|'],['LA, IN','LA|IN|'],['Unit 2, Columbus, IN 47201','Unit 2, Columbus|IN|47201'],['IN 47201','|IN|47201'],['Columbus, IN 472','Columbus|IN|472'],['Area 51','Area 51||'],['','||'],['Sample data, not saved','Sample data, not saved||']])await P(v,w);
 for(const [v,w] of [['Columbus','Columbus, IN'],['Columbus 47201','Columbus, IN 47201'],['Cincinnati, OH 45202','Cincinnati, OH 45202'],['',''],['St. Paul','St. Paul, IN'],['Sample data, not saved','Sample data, not saved'],['1st St, somewhere?','1st St, somewhere?']])
  {const r=await T(`CSZ.norm(${JSON.stringify(v)})`);ok(r===w,`Indiana is added only when it is missing: "${v}"`,r)}
 const all=await T(`(async()=>{let bad=[];for(const s of ['jobs','quotes'])for(const x of await DB.all(s)){const v=(x.city||'').trim(),p=CSZ.parse(v);if(v&&p.st&&p.zip&&CSZ.join(p)!==v)bad.push(v)}return bad.join('; ')})()`);ok(!all,'every fake booking and quote reads back the same',all);
 ok(await T(`(()=>{const x=wrFill({},{address:'1 A St',city:'Seymour',zip:'47274'});return x.city==='Seymour, IN 47274'})()`),'website request');
 ok(await T(`RNS.city({info:{city:'Columbus, IN'}})==='Columbus'&&RNS.zip({info:{city:'Columbus, IN 47201'}})==='47201'`),'radon log gets city and ZIP');
 await p.context().close()}
await Promise.all(['phone','tablet','pc'].map(async size=>{const p=await open(size),T=p.T,touch=size!=='pc',n=t=>size+': '+t;
 const tap=async s=>{const l=p.locator(s).first();await l.scrollIntoViewIfNeeded();await(touch?l.tap():l.click());await p.waitForTimeout(200)};
 const boxes=()=>p.evaluate(()=>['city','st','zip'].map(k=>document.querySelector(`[data-cp="${k}"]`).value).join('|')),kept=()=>T(`S.job.city`),chip=c=>`#fo_city [data-a="fopt"][data-v="${c}"]`;
 await p.waitForSelector('#calbody',{state:'attached'});/* the opening screen is drawn, and won't be drawn over the test's */
 await T(`(async()=>{ask=async()=>true;OFF.mapsKey='';for(const [id,city] of [['c-old','Columbus'],['c-full','Cincinnati, OH 45202'],['c-odd','Columbus, Bartholomew County']])await putO('jobs',{...newJob(dDay(6)),id,insp:'demo-ins-1',address:'12 Elm St',city,miles:9,milesFor:'12 Elm St, '+city,client:{name:'Pat Example',phone:'',email:''}})})()`);
 const job=id=>T(`(async()=>{S.stack=[{view:'home',sec:0}];S.view='sched';S.job=${id?`JSON.parse(JSON.stringify(await DB.get('jobs','${id}')))`:`newJob(dDay(5))`};S.jobNew=${!id};S.jobDirty=false;ckOpen&&(ckOpen().prop=1);return go('job')})()`).then(()=>p.waitForSelector('.cszb',{state:'attached'})).then(()=>p.waitForTimeout(250));
 await job('');
 ok(await boxes()==='|IN|'&&await kept()==='',n('a new booking starts with Indiana and nothing else'),await boxes());
 ok((await p.locator('#fo_city [data-a="fopt"]').allInnerTexts()).join('|')==='Columbus|Seymour|North Vernon',n('three city buttons'));
 await p.locator('[data-j="address"]').fill('123 Middle Rd');await tap(chip('Columbus'));
 ok(await boxes()==='Columbus|IN|'&&await kept()==='Columbus, IN'&&await p.locator(chip('Columbus')+'.on').count()===1,n('a button fills the city'),await kept());
 await p.locator('[data-cp="zip"]').pressSequentially('47201');ok(await kept()==='Columbus, IN 47201',n('ZIP typed'),await kept());
 await p.locator('[data-cp="zip"]').blur();await p.waitForTimeout(150);
 ok(await p.evaluate(()=>{const r=s=>document.querySelector(s).getBoundingClientRect(),w=r('.cszb');return document.documentElement.scrollWidth<=innerWidth&&['city','st','zip'].every(k=>{const b=r(`[data-cp="${k}"]`);return b.right<=w.right+1&&b.width>=90})&&r('#fo_city').top>=r('[data-cp="city"]').bottom}),n('boxes fit, buttons are under City'));
 if(touch)ok(await p.evaluate(()=>[...document.querySelectorAll('#fo_city button,[data-cp]')].every(x=>x.getBoundingClientRect().height>=40)),n('big enough to tap'));
 await p.shot('1-booking','.card[data-ck="prop"]');
 await tap(chip('Seymour'));ok(await kept()==='Seymour, IN',n('another city drops the old ZIP'),await kept());
 await tap(chip('Seymour'));ok(await kept()===''&&await boxes()==='|IN|',n('second tap clears it'),await kept());
 await p.locator('[data-cp="st"]').selectOption('OH');await p.locator('[data-cp="city"]').fill('Cincinnati');await p.locator('[data-cp="zip"]').fill('45202');await p.locator('[data-cp="zip"]').blur();
 ok(await kept()==='Cincinnati, OH 45202',n('another state'),await kept());await T('rerender()');ok(await boxes()==='Cincinnati|OH|45202',n('and it stays after a redraw'));await p.shot('2-other-state','.card[data-ck="prop"]');
 await p.locator('[data-cp="city"]').fill('Columbus, IN 47203');await p.locator('[data-cp="city"]').blur();await p.waitForTimeout(100);ok(await boxes()==='Columbus|IN|47203'&&await kept()==='Columbus, IN 47203',n('a whole line in the City box spreads out'),await boxes());
 /* undo: typing in a box is one step */
 await p.waitForTimeout(600);await p.locator('[data-cp="zip"]').fill('');await p.locator('[data-cp="zip"]').pressSequentially('47201',{delay:30});await p.waitForTimeout(700);
 await T(`UR.main?DHIST.go(true):0`);await p.waitForTimeout(500);ok(await boxes()==='Columbus|IN|47203',n('undo takes back the typed ZIP in one step'),await boxes());
 /* the city list */
 await tap('#fo_city [data-a="foptadd"]');await p.fill('#newopt','Madison');await p.locator('.overlay button.primary').click();await p.waitForTimeout(300);ok(await p.locator(chip('Madison')).count()===1,n('+ adds a city'));
 await tap('#fo_city [data-a="foptedit"]');await p.shot('3-edit-list','.card[data-ck="prop"]');const x='#fo_city [data-a="foptdel"][data-v="Madison"]';await tap(x);ok(await p.locator(x).count()===1,n('one tap on × does not remove it'));await tap(x);await p.waitForTimeout(300);ok(await p.locator(x).count()===0,n('a double tap does'));await tap('#fo_city [data-a="foptedit"]');
 ok(await T(`(async()=>(await DB.get('settings','fieldopts')).map.city.join())()`)==='Columbus,Seymour,North Vernon',n('the list is saved with the settings that sync'));
 /* older records */
 await job('c-old');ok(await boxes()==='Columbus|IN|'&&!await T('!!S.jobDirty'),n('an old booking opens unchanged'));await T('saveJob()');
 {const j=JSON.parse(await T(`(async()=>JSON.stringify(await DB.get('jobs','c-old')))()`));ok(j.city==='Columbus, IN'&&j.miles===9&&j.milesFor==='12 Elm St, Columbus, IN',n('saving adds Indiana and keeps the miles'),j.city+' '+j.miles)}
 await job('c-full');ok(await boxes()==='Cincinnati|OH|45202',n('old booking in Ohio'));await T('saveJob()');ok(await T(`(async()=>(await DB.get('jobs','c-full')).city)()`)==='Cincinnati, OH 45202',n('unchanged by saving'));
 await job('c-odd');ok(await boxes()==='Columbus, Bartholomew County||',n('text it cannot split stays whole'),await boxes());await T('saveJob()');ok(await T(`(async()=>(await DB.get('jobs','c-odd')).city)()`)==='Columbus, Bartholomew County',n('and is not changed'));
 /* quote */
 await T(`(async()=>{S.stack=[{view:'home',sec:0}];S.view='home';S.job=await newQuote();return go('quote')})()`);await p.waitForSelector('.cszb');await p.waitForTimeout(300);
 await p.locator('[data-j="address"]').fill('5 Oak St');await tap(chip('North Vernon'));await p.locator('[data-cp="zip"]').fill('47265');await p.waitForTimeout(900);
 ok(await T(`(async()=>((await DB.get('quotes',S.job.id))||{}).city)()`)==='North Vernon, IN 47265',n('quote saved'));await p.shot('4-quote','.card:has(.cszb)');
 /* inspection */
 await T(`(async()=>{S.insp=await DB.get('inspections','demo-insp-2');S.insp.info.city='Columbus';S.stack=[{view:'home',sec:0}];S.view='insp';return go('info')})()`);await p.waitForSelector('.cszb');await p.waitForTimeout(300);
 await p.shot('5-inspection','.cszb');ok(await boxes()==='Columbus|IN|',n('inspection shows Indiana'),await boxes()+' '+await T('S.view+S.insp.info.city'));
 await tap('main [data-a="back"]');await p.waitForTimeout(700);ok(await T(`S.insp.info.city`)==='Columbus, IN',n('and the report gets it after Done'),await T(`S.insp.info.city`));
 await T(`go('info')`);await p.waitForSelector('.cszb');await tap(chip('Seymour'));await p.locator('[data-cp="zip"]').fill('47274');await p.waitForTimeout(800);
 ok(await T(`(async()=>(await DB.get('inspections','demo-insp-2')).info.city)()`)==='Seymour, IN 47274',n('inspection saved'));
 ok(await T(`infoKV(S.insp.info)[0][1].endsWith(', Seymour, IN 47274')`),n('report address line'));
 await T(`(async()=>{S.stack=[{view:'home',sec:0}];S.view='home';return go('new')})()`);await p.waitForSelector('.cszb');await p.locator('#i_address').fill('7 Pine St');await tap(chip('Columbus'));
 ok(await p.inputValue('#i_city')==='Columbus, IN',n('New inspection form'),await p.inputValue('#i_city')+' '+await boxes());
 await p.context().close()}));
await done();
