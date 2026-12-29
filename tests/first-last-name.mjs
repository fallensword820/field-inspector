// First and last name in their own boxes for clients: bookings, quotes, client card, inspection, paste, signing. One stored text.
// Run: node build-beta.mjs && node tests/first-last-name.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
{const p=await open('pc'),T=p.T;
 for(const [v,w] of [['Pat Example','Pat|Example'],['Mary Ann Example','Mary Ann|Example'],['Pat','Pat|'],['',"|"],['John & Mary Smith','John & Mary|Smith'],['John and Mary','John and Mary|'],['John & Mary','John & Mary|'],['John Smith and Mary Jones','John|Smith / Mary|Jones'],['Ann Fox, Bo Fox and Cy Hill','Ann|Fox / Bo|Fox / Cy|Hill'],
  ['Rob and Kim Green and Al Fox','Rob and Kim|Green / Al|Fox'],['Dick Van Dyke','Dick|Van Dyke'],['John Smith Jr.','John|Smith Jr.'],['John Smith, Jr.','John|Smith, Jr.'],['Smith, John','John|Smith'],['Dr. Smith','Dr.|Smith'],['Example Homes LLC','|Example Homes LLC'],['Smith & Sons LLC','|Smith & Sons LLC'],
  ['John Smith and ABC Homes LLC','John|Smith / |ABC Homes LLC'],['The Smith Family Trust','|The Smith Family Trust'],['John Q. Smith','John Q.|Smith'],['John Smith (buyer)','John|Smith (buyer)'],['constructor','constructor|']]){
  const r=await T(`FLN.people(${JSON.stringify(v)}).rows.map(r=>r.join('|')).join(' / ')`);ok(r===w,`split "${v}"`,r)}
 const lost=await T(`(async()=>{const bad=[];for(const s of ['jobs','quotes','clients','inspections'])for(const x of await DB.all(s))for(const v of [s==='clients'?x.name:s==='inspections'?(x.info||{}).client:(x.client||{}).name]){const t=String(v||'').trim().replace(/\\s+/g,' '),P=FLN.people(t);if(FLN.join(P.rows,P.seps)!==t)bad.push(t)}return bad.join('; ')})()`);ok(!lost,'every fake client reads back the same',lost);
 for(const v of ['John Smith & Mary Jones','Ann Fox, Bo Fox and Cy Hill','A/B Test','&','John &',', ,','Smith and'])ok(await T(`(()=>{const P=FLN.people(${JSON.stringify(v)});return FLN.join(P.rows,P.seps)})()`)!==undefined,'odd text does not break it: '+v);
 ok(await T(`(()=>{const h=wrFormHTML();return h.includes('name="first"')&&h.includes('name="last"')&&/type="hidden" name="name"/.test(h)})()`),'website form has both');
 await p.context().close()}
await Promise.all(['phone','tablet','pc'].map(async size=>{const p=await open(size),T=p.T,touch=size!=='pc',n=t=>size+': '+t;
 const box=(attr,i)=>p.locator(`.fln:has([${attr}]) [data-flk]`).nth(i),vals=a=>p.locator(`.fln:has([${a}]) [data-flk]`).evaluateAll(l=>l.map(x=>x.value).join('|'));
 await p.waitForSelector('#calbody',{state:'attached'});
 await T(`(async()=>{window.__asks=[];ask=async m=>{__asks.push(m);return true};OFF.mapsKey='';await putO('clients',{id:'cl-t',name:'Terry Tester',phone:'812-555-0177',email:'terry@example.com'});await putO('jobs',{...newJob(dDay(6)),id:'fl-old',insp:'demo-ins-1',address:'12 Elm St',city:'Columbus, IN',client:{name:'John & Mary Smith',phone:'',email:''}})})()`);
 const job=id=>T(`(async()=>{S.stack=[{view:'home',sec:0}];S.view='sched';S.job=${id?`JSON.parse(JSON.stringify(await DB.get('jobs','${id}')))`:`newJob(dDay(5))`};S.jobNew=${!id};S.jobDirty=false;ckOpen&&(ckOpen().client=1);return go('job')})()`).then(()=>p.waitForSelector('.fln',{state:'attached'})).then(()=>p.waitForTimeout(250));
 const J='data-j="client.name"';
 await job('fl-old');ok(await vals(J)==='John & Mary|Smith'&&!await T('!!S.jobDirty'),n('an old booking is split and not changed'),await vals(J));
 await job('');await box(J,0).fill('Maria');await box(J,1).fill('Garcia Lopez');ok(await T('S.job.client.name')==='Maria Garcia Lopez',n('booking keeps the whole name'),await T('S.job.client.name'));
 await T('rerender()');ok(await vals(J)==='Maria|Garcia Lopez',n('a two-word last name stays in its box'),await vals(J));
 ok(await p.evaluate(()=>{const c=document.querySelector('.card[data-ck="client"]').getBoundingClientRect(),b=[...document.querySelectorAll('.card[data-ck="client"] [data-flk]')].map(x=>x.getBoundingClientRect());return document.documentElement.scrollWidth<=innerWidth&&b.every(x=>x.right<=c.right&&x.width>=120&&x.height>=44)&&Math.abs(b[0].top-b[1].top)<2}),n('boxes fit side by side'));
 await p.locator('[data-a="o-xadd"][data-k="clients2"]').click();await p.waitForTimeout(300);ok(await p.evaluate(()=>document.activeElement.dataset.flk==='0'&&!!document.activeElement.closest('.fln').querySelector('[data-j="clients2.0.name"]')),n('another client: cursor in First name'));
 await p.keyboard.type('Sue');await box('data-j="clients2.0.name"',1).fill('Sample');ok(await T('cNames(S.job)')==='Maria Garcia Lopez and Sue Sample',n('second client'),await T('cNames(S.job)'));
 await p.locator('[data-j="address"]').fill('7 Test Ln');await p.shot('1-booking','.card[data-ck="client"]');
 await T('saveJob()');await p.waitForTimeout(400);
 ok(await T(`(async()=>{FLN.tmp.clear();const o=await DB.get('settings',OFF.id);return o.lnames['maria garcia lopez']==='Garcia Lopez'&&FLN.people('Maria Garcia Lopez').rows[0][1]==='Garcia Lopez'&&!('sue sample' in o.lnames)})()`),n('the last name is saved with the office settings, only when needed'));
 ok(await T(`NSORT.last('Maria Garcia Lopez')`)==='Garcia Lopez',n('and sorts by it'));
 /* suggestions and the return client question */
 await job('');await box(J,0).click();await p.keyboard.type('Terry');await p.keyboard.press('Tab');await p.waitForTimeout(150);ok(await T('__asks.length')===0,n('no question between the two boxes'));
 await p.keyboard.type('Tester');await p.waitForTimeout(200);ok((await p.locator('#csugg').innerText()).includes('Terry Tester'),n('saved clients are suggested'));
 await box(J,1).blur();await p.waitForTimeout(500);ok(await T(`__asks.filter(m=>/Return client/.test(m)).length`)===1&&await T('S.job.clientId')==='cl-t',n('return client asked once, after the last name'),String(await T('JSON.stringify(__asks)')));
 /* undo is per box */
 await job('');await box(J,0).fill('Lee');await p.waitForTimeout(800);await box(J,1).fill('Example');await p.waitForTimeout(800);await T('DHIST.go(true)');await p.waitForTimeout(400);ok(await vals(J)==='Lee|',n('undo takes back the last name only'),await vals(J));
 /* paste dialog, and a whole name pasted in First name */
 await T(`pasteDlg()`);await p.fill('#pbtext','My name is Rita Mock, 812-555-0166, 9 Oak St, Columbus');await p.waitForTimeout(400);ok(await p.locator('.pastedlg [data-flk]').evaluateAll(l=>l.map(x=>x.value).join('|'))==='Rita|Mock',n('pasted text'));await p.shot('5-paste');
 await p.locator('.pastedlg [data-flk="1"]').fill('Mockton');await p.locator('.pastedlg [data-x="1"]').click();await p.waitForTimeout(400);ok(await T('S.job.client.name')==='Rita Mockton',n('fixed last name is used'),await T('S.job.client.name'));
 await job('');await box(J,0).evaluate(e=>{e.focus();const d=new DataTransfer();d.setData('text','Vera Whole');e.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}))});ok(await vals(J)==='Vera|Whole'&&await T('S.job.client.name')==='Vera Whole',n('a whole name pasted in First name is split'),await vals(J));
 /* quote, client card */
 await T(`(async()=>{S.stack=[{view:'home',sec:0}];S.view='home';S.job=await newQuote();return go('quote')})()`);await p.waitForTimeout(300);await box(J,0).fill('Quinn');await box(J,1).fill('Example');await p.waitForTimeout(900);ok(await T(`(async()=>(await DB.get('quotes',S.job.id)).client.name)()`)==='Quinn Example',n('quote saved'));await p.shot('4-quote','.card[data-ck="client"]');
 await T(`(async()=>{S.contact={k:'clients',r:{...(await DB.get('clients','cl-t'))}};S.contactNew=false;return go('contact')})()`);await p.waitForTimeout(300);const C='data-ct="name"';ok(await vals(C)==='Terry|Tester',n('client card'));await p.shot('3-client');await box(C,1).fill('Testerson');await p.locator('[data-a="o-csave"]').click();await p.waitForTimeout(500);ok(await T(`(async()=>(await DB.get('clients','cl-t')).name)()`)==='Terry Testerson',n('client card saved'));
 await T(`(async()=>{S.contact={k:'realtors',r:{id:'ag-t',name:'Al Agent'}};S.contactNew=true;return go('contact')})()`);await p.waitForTimeout(200);ok(await p.locator('.fln').count()===0,n('agents keep one box'));
 /* inspection */
 await T(`(async()=>{S.insp=await DB.get('inspections','demo-insp-2');S.insp.info.client='Jon Example and Sue Sample';S.stack=[{view:'home',sec:0}];S.view='insp';return go('info')})()`);await p.waitForTimeout(400);const I='data-info="client"';
 ok(await vals(I)==='Jon|Example|Sue|Sample',n('two clients get a line each'),await vals(I));await box(I,3).fill('Samples');ok(await T('S.insp.info.client')==='Jon Example and Sue Samples',n('fixing one keeps the other'));
 await p.locator('[data-fladd]').click();await p.keyboard.type('Bo');await box(I,5).fill('Third');ok(await T('S.insp.info.client')==='Jon Example, Sue Samples and Bo Third',n('+ Add another client'),await T('S.insp.info.client'));
 await box(I,4).fill('');await box(I,5).fill('');ok(await T('S.insp.info.client')==='Jon Example and Sue Samples',n('emptied boxes drop that client'));
 await T('rerender()');await p.shot('2-inspection','.fln');for(let i=0;i<4;i++)await box(I,i).fill('');ok(await T('S.insp.info.client')===''&&await p.locator('.fln [data-flk].blank').count()===4,n('empty is marked'));
 await box(I,0).fill('Terry');await p.waitForTimeout(500);await p.locator('#clsugg [data-a="iclsel"]').first().click();await p.waitForTimeout(300);ok((await vals(I)).startsWith('Terry|Tester'),n('a saved client fills the boxes'),await vals(I));
 /* new inspection */
 await T(`(async()=>{S.insp=null;S.stack=[{view:'home',sec:0}];S.view='home';return go('new')})()`);await p.waitForTimeout(400);await box(I,0).fill('Nia');await box(I,1).fill('New');ok(await p.inputValue('#i_client')==='Nia New',n('new inspection'));
 /* signing in person */
 await T(`(async()=>{S.insp=await DB.get('inspections','demo-insp-2');localSet('bkup','');S.insp.info.client='Pat';S.insp.agreement={};S.stack=[{view:'home',sec:0}];S.view='insp';return go('agree')})()`);await p.waitForSelector('#agsig');const G='data-agname';
 await p.locator('#agsig').scrollIntoViewIfNeeded();const c2=await p.locator('#agsig').boundingBox();await p.mouse.move(c2.x+30,c2.y+40);await p.mouse.down();await p.mouse.move(c2.x+120,c2.y+80,{steps:6});await p.mouse.up();await p.locator('#ag_ok').check();
 await p.locator('[data-a="agsign"]').click();await p.waitForTimeout(300);ok(!await T('!!S.insp.agreement.sig'),n('no signature without a last name'));await box(G,1).fill('Example');await p.shot('6-sign','.fln');
 await p.locator('[data-a="agsign"]').click();await p.waitForFunction(()=>window.__T('!!(S.insp.agreement||{}).sig'));ok(await T('S.insp.agreement.name')==='Pat Example',n('signed with the whole name'));
 await p.context().close()}));
/* the page the client opens from the email (the script's answer is simulated) */
await Promise.all(['phone','pc'].map(async size=>{const p=await open(size),n=t=>size+': '+t,url=p.url().replace(/\/beta\/.*/,'/beta/sign/');let sent=null,client='Pat Example';
 await p.context().route('https://script.google.com/**',r=>{const b=JSON.parse(r.request().postData());if(b.action==='sign')sent=b;r.fulfill({contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify(b.action==='view'?{client,address:'12 Elm St, Columbus, IN',date:'Friday',company:'Example Inspections',text:'Agreement text.'}:{ok:true,result:'ok'})})});
 const go=async c=>{client=c;await p.goto(url+'?'+Math.random()+'#t='+'a'.repeat(30)+'&s='+'b'.repeat(40));await p.waitForSelector('#fn');return (await p.inputValue('#fn'))+'|'+(await p.inputValue('#ln'))};
 for(const [c,w] of [['Maria Van Dyke','Maria|Van Dyke'],['Jon Example and Sue Sample','|'],['Example Homes LLC','|'],['John & Mary Smith','John & Mary|Smith'],['Pat Example','Pat|Example']]){const r=await go(c);ok(r===w,n('signing page starts with '+w+' for '+c),r)}
 await p.shot('7-client-page');await p.locator('#pad').scrollIntoViewIfNeeded();const c=await p.locator('#pad').boundingBox();await p.mouse.move(c.x+30,c.y+40);await p.mouse.down();await p.mouse.move(c.x+120,c.y+80,{steps:6});await p.mouse.up();await p.check('#ok');
 await p.fill('#ln','');await p.click('#go');ok(/first and last/.test(await p.innerText('#err'))&&!sent,n('asks for both names'));await p.fill('#ln','Example');await p.click('#go');await p.waitForFunction(()=>/Thank you/.test(document.body.innerText));ok(sent&&sent.name==='Pat Example',n('sends one whole name'));
 await p.context().close()}));
await done();
