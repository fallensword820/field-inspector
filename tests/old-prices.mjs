// Old bookings keep their price when a new year starts (src/app/06f-old-prices.js): nothing changes before the list is seen and OK'd.
// Run: node build-beta.mjs && node tests/old-prices.mjs   (SHOTS=<folder> also saves screenshots)
// BY HAND: 25.00 from 30 years, 60.00 from 200 years. Built 1992, inspected in 2020 = 28 years: 400.00. Today it is over 30: 425.00.
import {start} from './_app.mjs';
const {open,ok,done}=await start(),eq=(w,g,x)=>ok(JSON.stringify(g)===JSON.stringify(x),w,`app ${JSON.stringify(g)}, by hand ${JSON.stringify(x)}`);
await Promise.all(['phone','pc'].map(async size=>{const p=await open(size),T=p.T,N=size+': ';
  await T(`(async()=>{for(const x of await DB.all('jobs'))await DB.del('jobs',x.id,true);OFF.ageOff=false;OFF.ageTiers=[{age:30,fee:25},{age:200,fee:60}];OFF.sqftTiers=[];OFF.discounts=[];OFF.services=[{id:'h',name:'Home inspection',price:400}];await saveOff();
    const J=(id,y,o)=>putO('jobs',{...newJob('2020-06-01'),id,address:id+' Sample St',client:{name:'Client '+id},services:[{id:'h',name:'Home inspection',price:400}],travelManual:'0',miles:'',sqft:'',yearBuilt:y,taxRate:'',noAuto:true,...o});
    await J('unpaid','1992');await J('paid','1992',{pay:{status:'paid',amount:400,date:'2020-06-01',method:'Check'}});await J('noamount','1992',{pay:{status:'paid',date:'2020-06-01',method:'Check'}});
    await J('old','1950');await J('none','1992',{noAge:true});await J('byhand','1992',{priceManual:390})})()`);
  const see=()=>T(`(async()=>{const o={};for(const j of (await DB.all('jobs')).sort((a,b)=>a.id<b.id?-1:1))o[j.id]=[jobTotal(j),jobDue(j),payEvents(j).reduce((t,x)=>t+x.amt,0)];return o})()`);
  const before={byhand:[390,390,0],noamount:[425,0,425],none:[400,400,0],old:[425,425,0],paid:[425,25,400],unpaid:[425,425,0]},after={...before,noamount:[400,0,400],paid:[400,0,400],unpaid:[400,400,0]};
  eq(N+'before: [price, owed, income]',await see(),before);
  await p.show('books');ok(/3 old prices have moved/.test(await p.locator('#oldpcard').innerText()),N+'Bookkeeping says three moved');eq(N+'looking changes nothing',await see(),before);
  await p.locator('[data-oldp="see"]').click();const t=await p.locator('.dialog').innerText();await p.shot('old-prices');
  ok(await p.locator('.oldpr').count()===3&&/\$425 becomes \$400/.test(t)&&/1 changes a payment/.test(t),N+'the list names them, what is owed, and the one that changes income',t);
  await p.locator('.dialog [data-x="no"]').click();eq(N+'"Not now" changes nothing',await see(),before);
  await p.locator('[data-oldp="see"]').click();await p.locator('.dialog [data-x="ok"]').click();await p.waitForTimeout(400);
  eq(N+'after OK: the price of the day of the inspection',await see(),after);ok(await p.locator('#oldpcard').count()===0,N+'the card is gone');
  ok(await T(`(()=>{const j=newJob(today());j.yearBuilt=String(new Date().getFullYear()-31);j.services=[{id:'h',name:'Home inspection',price:400}];return ageAdd(j)===25&&ageAdd({...j,date:(new Date().getFullYear()-5)+'-01-01'})===0})()`),N+'today\'s bookings still get the add-on');
  ok(await T('document.documentElement.scrollWidth<=innerWidth+1'),N+'nothing runs off the side')}));
await done();
