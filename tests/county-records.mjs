// Year built and square feet from Indiana's property records on bookings and quotes, and the On/Off switch. The record files are made up here, through the real scripts/make-house-records.mjs.
// Run: node build-beta.mjs && node tests/county-records.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {execFileSync} from 'node:child_process';
/* fixed-width state files (50 IAC 26-20-4): [parcel, address, city, zip, [instance, year, floors, attic, basement]...] */
const D=fs.mkdtempSync(path.join(os.tmpdir(),'rec-')),line=(n,f)=>{const a=Array(n).fill(' ');for(const [at,v] of f)[...String(v)].forEach((c,i)=>a[at-1+i]=c);return a.join('')};
const H=[['03A','3226 KENSINGTON CT','COLUMBUS','47203',['001',1978,1500,350,600]],['03B','4510 E 300 N','COLUMBUS','47203-1234',['001',1902,2100,0,0]],['03C','4510 W 300 N','COLUMBUS','47201',['001',1966,1200,0,0]],
 ['36A','812 N MAIN ST','SEYMOUR','47274',['001',1955,1100,0,0]],['36B','812 S MAIN ST','SEYMOUR','47274',['001',1940,980,0,0]],['03D','55 OAK ST UNIT 2','COLUMBUS','47201',['001',2001,900,0,0]],['03E','55 OAK ST UNIT 3','COLUMBUS','47201',['001',2002,950,0,0]],
 ['03F','77 ELM DR','COLUMBUS','47201',['001',1990,800,0,0],['002',1980,2400,0,0]],['03G','0 EMPTY RD','COLUMBUS','47201'],['49A','812 N MAIN ST','INDIANAPOLIS','46204',['001',1920,3000,0,0]]];
const w=(k,l)=>fs.writeFileSync(path.join(D,`${k}_test.txt`),['HEADER',...l].join('\r\n'));
w('PARCEL',H.map(h=>line(1143,[[1,h[0]],[94,h[1]],[154,h[2]],[184,h[3]],[224,'SECRET OWNER']])));
w('IMPROVE',H.flatMap(h=>h.slice(4).map(x=>line(122,[[1,h[0]],[26,x[0]],[61,x[1]],[69,1999]]))));
w('DWELLING',H.flatMap(h=>h.slice(4).map(x=>line(234,[[1,h[0]],[26,x[0]],[49,String(x[3]).padStart(6,'0')],[62,String(x[4]).padStart(6,'0')],[81,String(x[2]).padStart(6,'0')]]))));
const W=path.join(D,'work');fs.mkdirSync(W+'/src/app',{recursive:true});fs.copyFileSync('src/app/07k-county-records.js',W+'/src/app/07k-county-records.js');
execFileSync('node',[path.resolve('scripts/make-house-records.mjs'),D,'2025 pay 2026'],{cwd:W});const R=f=>path.join(W,'records',f);
const {open,ok,done}=await start();
const every=fs.readdirSync(W+'/records').map(f=>fs.readFileSync(R(f),'utf8')).join('');ok(!/SECRET/.test(every),'no owner names in the files');ok(JSON.parse(fs.readFileSync(R('info.json'))).counties.join()==='Bartholomew,Jackson,Marion','counties listed',fs.readFileSync(R('info.json'),'utf8'));
await Promise.all(['phone','tablet','pc'].map(async size=>{const p=await open(size),T=p.T,touch=size!=='pc',n=t=>size+': '+t;let asked=[],down=false;
 await p.route('**/beta/records/*',r=>{const f=r.request().url().split('/').pop();asked.push(f);return down?r.abort():r.fulfill({body:fs.readFileSync(R(f),'utf8')})});
 const job=()=>T(`(async()=>{ask=async()=>true;S.stack=[{view:'home',sec:0}];S.view='sched';S.job=newJob(dDay(5));S.jobNew=true;S.jobDirty=false;ckOpen&&(ckOpen().prop=1);return go('job')})()`).then(()=>p.waitForSelector('#recbox',{state:'attached'})).then(()=>p.waitForTimeout(300));
 const adr=p.locator('[data-j="address"]'),yb=p.locator('[data-j="yearBuilt"]'),sf=p.locator('[data-j="sqft"]'),box=()=>p.locator('#recbox').innerText(),vals=async()=>await yb.inputValue()+'|'+await sf.inputValue()+'|'+await T('(S.job.yearBuilt||"")+"|"+(S.job.sqft||"")');
 const put=async(a,c)=>{if(c!=null)await T(`(()=>{const h=document.getElementById('i_city');h.value=${JSON.stringify(c)};CSZ.paint();h.dispatchEvent(new Event('input',{bubbles:true}))})()`);if(a!=null){await adr.fill(a);await adr.blur()}await p.waitForTimeout(1500)},tap=async t=>{const l=p.locator('#recbox button',{hasText:t}).first();await(touch?l.tap():l.click());await p.waitForTimeout(500)};
 await p.waitForSelector('#calbody',{state:'attached'});
 await T(`OFF.sqftTiers=[{sqft:1000,fee:0},{sqft:2000,fee:50},{sqft:3000,fee:90}];OFF.ageTiers=[{age:30,fee:25}];0`);
 await job();ok(!(await box()).trim(),n('nothing shows without an address'));const t0=await T('jobTotal(S.job)');
 await put('3226 Kensington Court','Columbus, IN 47203');ok(await vals()==='1978|1850|1978|1850',n('fills year and size'),await vals());
 ok(/From county records: built 1978, 1,850 sq ft/.test(await box())&&/600 sq ft of finished basement/.test(await box()),n('says where they came from'),await box());ok(await T('jobTotal(S.job)')===t0+75,n('price follows'),await T('jobTotal(S.job)'));
 ok(asked.length===1&&/^[0-3][0-9a-f]{2}\.txt$/.test(asked[0]),n('one small file, no address sent'),asked.join());await p.shot('1-filled','.card[data-ck="prop"]');
 ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),n('fits the screen'));
 await tap('Count the basement');ok(await sf.inputValue()==='2450'&&/Includes 600/.test(await box()),n('basement counted on a tap'));await tap('Leave the basement');ok(await sf.inputValue()==='1850',n('and taken out again'));
 await put('4510 East County Road 300 North');ok(await vals()==='1902|2100|1902|2100',n('address changed: new numbers, county road wording'),await vals());
 await put('9999 Nowhere Ln');ok(await vals()==='|||'&&/not in the county records/.test(await box()),n('unknown address: old numbers go, says so'),await vals()+await box());
 await job();await yb.fill('1960');await put('3226 Kensington Ct','Columbus, IN 47203');ok(await vals()==='1960|1850|1960|1850',n('a typed number is kept'),await vals());
 await put('77 Elm Dr','Columbus, IN 47201');ok((await vals()).startsWith('1960|2400'),n('typed one stays when the address changes'),await vals());ok(/more than one house/.test(await box()),n('says there are two houses'));
 await job();await put('812 Main St','Seymour, IN 47274');ok(await vals()==='|||'&&await p.locator('.recb').count()===3,n('two close houses: asks'),await box());await p.shot('2-choose','.card[data-ck="prop"]');
 ok(await p.locator('.recb').evaluateAll(l=>l.every(b=>b.getBoundingClientRect().height>=44)),n('buttons big enough'));await tap('812 S Main');ok(await vals()==='1940|980|1940|980',n('tap picks one'),await vals());
 await T('DHIST.note();DHIST.go(true)');await p.waitForTimeout(1200);ok(await vals()==='|||',n('one undo takes both back, and they stay out'),await vals());
 await job();await put('812 N Main St');ok(await vals()==='|||'&&/Add the city or ZIP/.test(await box()),n('no city yet: waits'),await box());await put(null,'Indianapolis, IN');ok((await vals()).startsWith('1920|3000'),n('city typed: fills'),await vals());
 await job();await put('55 Oak St','Columbus, IN 47201');ok(await vals()==='|||'&&await p.locator('.recb').count()===2,n('units: asks which'));await put('55 Oak St Apt 3');ok((await vals()).startsWith('2002|950'),n('unit typed'),await vals());
 await job();down=true;await T('CREC.files.clear()');await put('3226 Kensington Ct','Columbus, IN 47203');ok(await vals()==='|||'&&/Try again/.test(await box()),n('no answer: says so, typing still works'));down=false;await tap('Try again');ok((await vals()).startsWith('1978|1850'),n('try again works'));
 /* saved booking without numbers: not changed on its own */
 await T(`(async()=>{const j=newJob(dDay(6));j.address='3226 Kensington Ct';j.city='Columbus, IN 47203';await putO('jobs',j);S.stack=[{view:'home',sec:0}];S.job=JSON.parse(JSON.stringify(j));S.jobNew=false;S.jobDirty=false;ckOpen&&(ckOpen().prop=1);return go('job')})()`);await p.waitForTimeout(1300);ok(!await T('S.jobDirty||!!S.job.yearBuilt'),n('an older booking is left alone'));
 await tap('Look up in county');ok((await vals()).startsWith('1978|1850'),n('until the button is tapped'),await vals());
 await T(`(async()=>{S.stack=[{view:'home',sec:0}];S.view='home';S.job=await newQuote();return go('quote')})()`);await p.waitForSelector('#recbox',{state:'attached'});await p.waitForTimeout(300);await put('3226 Kensington Ct','Columbus, IN 47203');ok((await vals()).startsWith('1978|1850'),n('quote'),await vals());
 const set=()=>T(`(async()=>{S.stack=[{view:'home',sec:0}];S.view='menu';await render();mgOpen('booking',null,1)})()`).then(()=>p.waitForTimeout(700)),card=p.locator('#st-rec');
 await set();ok(/Bartholomew, Jackson, Marion/.test(await card.innerText()),n('setting lists the counties'),await card.innerText());await p.shot('3-setting','#st-rec');
 const off=card.locator('[data-recon=""]');await(touch?off.tap():off.click());await p.waitForTimeout(500);ok(await T('OFF.recOff')===true&&/typed by hand/.test(await card.innerText()),n('turned off'));
 asked=[];await job();await put('3226 Kensington Ct','Columbus, IN 47203');ok(!asked.length&&await vals()==='|||'&&!(await box()).trim(),n('off: nothing is looked up or shown'),await vals());
 await set();const on=card.locator('[data-recon="1"]');await(touch?on.tap():on.click());await p.waitForTimeout(500);ok(!await T('OFF.recOff'),n('back on'));
 await p.context().close()}));
fs.rmSync(D,{recursive:true,force:true});await done();
