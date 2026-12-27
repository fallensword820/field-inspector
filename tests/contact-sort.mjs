// Clients & agents sorted by last name, from the single name box.
// Run: node build-beta.mjs && node tests/contact-sort.mjs   (SHOTS=<folder> also saves screenshots)
import {start,SIZES} from './_app.mjs';
const {open,ok,done}=await start();
const LAST={'John Smith':'Smith','John & Mary Smith':'Smith','John and Mary Smith':'Smith','John Smith & Mary Jones':'Smith','Smith, John':'Smith','Smith, John & Mary':'Smith','John Smith Jr.':'Smith','John Smith, Jr.':'Smith','Dr. John Q. Smith III':'Smith',
  'Mr. & Mrs. John Smith':'Smith','Mr. and Mrs. Smith':'Smith','John A. & Mary Smith':'Smith','John Smith (buyer)':'Smith','Beth Hale, Realtor':'Hale','Dick Van Dyke':'Van Dyke','Maria de la Cruz':'de la Cruz','de la Cruz, Maria':'de la Cruz','Van Nguyen':'Nguyen',
  "Pat O'Brien":"O'Brien",'Ann Smith-Jones':'Smith-Jones','José Núñez':'Núñez','Andy Sanders':'Sanders','Cher':'Cher','ABC Homes LLC':'ABC Homes LLC','The Miller Group':'Miller Group','Smith & Sons':'Smith Sons','  john   smith ':'smith','1st Choice Rentals':'1st Choice Rentals','&':'','':''};
const NAMES=['John Smith','Zoe Adams','Bob & Ann Miller','Núñez, José','Dick Van Dyke','Carl Brown Jr.','ABC Homes LLC','Amy Smith','','anna nolan'];
const BY_LAST=['ABC Homes LLC','Zoe Adams','Carl Brown Jr.','Bob & Ann Miller','anna nolan','Núñez, José','Amy Smith','John Smith','Dick Van Dyke','(no name)'];
await Promise.all(Object.keys(SIZES).map(async size=>{
  const p=await open(size),touch=size!=='pc',hit=l=>touch?l.tap():l.click();
  if(size==='phone'){const got=await p.T(`(${JSON.stringify(Object.keys(LAST))}).map(n=>NSORT.last(n))`);Object.entries(LAST).forEach(([n,w],i)=>ok(got[i]===w,`"${n}" sorts under "${w}"`,got[i]))}
  /* own people only (ids start with t-): the test version's demo people come back whenever it is reopened */
  await p.T(`(async()=>{for(const k of ['clients','realtors']){let i=0;for(const n of ${JSON.stringify(NAMES)})await DB.put(k,{id:'t-'+k+'-'+i++,name:n,phone:'317-555-01'+String(i).padStart(2,'0'),email:'',createdAt:Date.now()})}S.crmTab='clients';S.crmQ='';S.crmAll=false})()`);
  const names=()=>p.locator('#crmres .li[data-id^="t-"] .t').allTextContents(),seg=k=>p.locator(`[aria-label="Sort ${k}"]`);
  const same=async(want,t)=>{const g=await names();ok(JSON.stringify(g)===JSON.stringify(want),size+': '+t,g.join(' | '))};
  await p.show('crm');await same(BY_LAST,'clients open sorted by last name');await p.shot('clients-last');
  const fits=async l=>{const o=await l.evaluate(e=>({h:Math.min(...[...e.querySelectorAll('button')].map(b=>b.getBoundingClientRect().height)),w:document.documentElement.scrollWidth<=innerWidth}));ok(o.h>=(touch?44:40)&&o.w,size+': buttons are big enough and fit the screen',JSON.stringify(o))};await fits(seg('clients'));
  await hit(seg('clients').getByText('First name'));await p.waitForTimeout(300);let g=await names();ok(g[0]==='ABC Homes LLC'&&g[1]==='Amy Smith'&&g.at(-1)==='(no name)',size+': First name sorts by first name',g.join(' | '));
  await p.reload();await p.ready();/* the app picks its first screen at the end of starting up */await p.waitForFunction(()=>window.__T('PLACE.on===true'));await p.waitForTimeout(800);await p.show('crm');g=await names();ok(g[1]==='Amy Smith',size+': the choice is remembered after closing the app');
  await hit(seg('clients').getByText('Last name'));await p.waitForTimeout(300);await same(BY_LAST,'and back to last name');
  await p.locator('[data-crmq]').fill('smith');await p.waitForTimeout(500);await same(['Amy Smith','John Smith'],'search results keep the order');
  await hit(p.locator('[data-a="o-crmtab"][data-v="realtors"]'));await p.waitForTimeout(300);
  await hit(seg('agents').getByText('Last name'));await p.waitForTimeout(300);await same(BY_LAST,'agents sort by last name');await fits(seg('agents'));await p.shot('agents-last');
  ok(await p.T(`(async()=>(await DB.get('clients','t-clients-3')).name)()`)==='Núñez, José',size+': the saved name is untouched');
  await p.context().close()}));
await done();
