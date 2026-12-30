// "Paste from Zillow" on bookings and quotes: year built and square feet from copied text.
// Run: node build-beta.mjs && node tests/paste-zillow.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
const TOP='3226 Kensington Ct, Columbus, IN 47203\n3\nbeds\n2\nbaths\n1,850\nsqft\nSingle Family Residence\nBuilt in 1978\n6,534 Square Feet Lot\n$289,900 Zestimate®\n$157/sqft\n$-- HOA';
const FACTS='Interior\nBedrooms & bathrooms\nBedrooms: 3\nBasement: Finished 600 sqft\nInterior area\nTotal structure area: 2,450\nTotal interior livable area: 1,850 sqft\nProperty\nParking\nGarage: 480 sqft\nLot\nSize: 6,534 sqft\nConstruction\nYear built: 1978\nYear renovated: 2015\nPrice per square foot: $157/sqft';
const NEAR='\nNearby homes\n3 bds2 ba1,500 sqft\n99 Oak St, Columbus, IN 47201\nBuilt in 1955';
const CASES=[['top of the page',TOP,1978,1850],['facts and features',FACTS,1978,1850],['whole page with similar homes',TOP+'\n'+FACTS+NEAR,1978,1850],['one line','3 bd | 2 ba | 1,850 sqft | Built in 1978',1978,1850],['run together','3bd2ba1,850sqft',undefined,1850],
 ['year only','Built in 1902',1902,undefined],['lot only','6,534 Square Feet Lot\nLot size: 7,000 sqft\n$157/sqft\nPrice per square foot: $157/sqft',undefined,undefined],['big house','5 beds 6 baths 10,250 sqft Built in 2024',2024,10250],['Zillow words around numbers','2,100 sqft\n1966\nYear built',1966,2100],['nothing','See you at 3 on 1200 Main',undefined,undefined]];
await Promise.all(['phone','tablet','pc'].map(async size=>{const p=await open(size),T=p.T,touch=size!=='pc',n=t=>size+': '+t;
 if(size==='pc')for(const [t,x,y,s] of CASES){const r=await T(`ZP.read(${JSON.stringify(x)})`);ok(r.year===y&&r.sqft===s,'reads '+t,JSON.stringify(r))}
 await p.evaluate(()=>{window.__clip='';Object.defineProperty(navigator,'clipboard',{configurable:true,value:{readText:async()=>{if(window.__clip===null)throw new Error('no');return window.__clip}}});window.open=(u,t,f)=>{window.__win=[u,f];return {}}});
 const clip=t=>p.evaluate(t=>{window.__clip=t},t),job=()=>T(`(async()=>{S.stack=[{view:'home',sec:0}];S.view='sched';S.job=newJob(dDay(5));S.job.address='3226 Kensington Ct';S.job.city='Columbus, IN 47203';S.jobNew=true;S.jobDirty=false;ckOpen&&(ckOpen().prop=1);return go('job')})()`).then(()=>p.waitForSelector('[data-zp]')).then(()=>p.waitForTimeout(400));
 const hit=async s=>{const l=typeof s==='string'?p.locator(s):s;await(touch?l.tap():l.click());await p.waitForTimeout(500)},vals=async()=>await p.locator('[data-j="yearBuilt"]').inputValue()+'|'+await p.locator('[data-j="sqft"]').inputValue()+'|'+await T('(S.job.yearBuilt||"")+"|"+(S.job.sqft||"")');
 await p.waitForSelector('#calbody',{state:'attached'});await T(`OFF.sqftTiers=[{sqft:1000,fee:0},{sqft:2000,fee:50},{sqft:3000,fee:90}];OFF.ageTiers=[{age:30,fee:25}];0`);
 await job();const t0=await T('jobTotal(S.job)');await clip(TOP);await hit('[data-zp]');ok(await vals()==='1978|1850|1978|1850',n('one tap fills both boxes'),await vals());ok(await T('jobTotal(S.job)')===t0+75,n('price follows'));
 await p.shot('1-filled','.card[data-ck="prop"]');ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('.zprow .btn')].every(b=>{const r=b.getBoundingClientRect();return r.height>=44&&b.scrollWidth<=b.clientWidth+1})),n('buttons fit'));
 await T('DHIST.note();DHIST.go(true)');await p.waitForTimeout(900);ok(await vals()==='|||',n('one undo takes both back'),await vals());
 await T(`window.__ask=ask;ask=async m=>{window.__asked=m;return false};0`);await clip(TOP.replace('3226 Kensington Ct','99 Oak St'));await hit('[data-zp]');ok(await vals()==='|||'&&/99 Oak St/.test(await p.evaluate(()=>window.__asked||'')),n('another house: asks first'),await vals());
 await T('ask=window.__ask;0');await clip(null);await hit('[data-zp]');ok(await p.locator('#zptext').isVisible(),n('no access to copied text: a box to paste in'));await p.locator('#zptext').fill(TOP);await p.waitForTimeout(200);ok(/built 1978, 1,850 sq ft/.test(await p.locator('#zpout').innerText()),n('box says what it found'));await p.shot('2-box');
 await hit(p.locator('.pastedlg [data-x="1"]'));ok(await vals()==='1978|1850|1978|1850',n('box fills both'),await vals());
 await clip('hello');await hit('[data-zp]');ok(/No year built/.test(await p.locator('.pastedlg').innerText()),n('nothing useful copied: says so'));await hit(p.locator('.pastedlg [data-x="0"]'));ok(await vals()==='1978|1850|1978|1850',n('Cancel changes nothing'));
 await hit('[data-a="o-zillow"]');const w=await p.evaluate(()=>window.__win);ok(/zillow\.com\/homes\/3226-Kensington-Ct-Columbus-IN-47203_rb/.test(w[0])&&(touch?!w[1]:/^popup,width=\d+/.test(w[1])),n('Zillow opens'+(touch?' in a tab':' in its own window')),JSON.stringify(w));
 await T(`(async()=>{S.stack=[{view:'home',sec:0}];S.view='home';S.job=await newQuote();return go('quote')})()`);await p.waitForSelector('[data-zp]');await p.waitForTimeout(400);await clip(FACTS);await hit('[data-zp]');ok(await vals()==='1978|1850|1978|1850',n('quote'),await vals());
 await p.context().close()}));
await done();
