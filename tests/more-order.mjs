// More: "Reports, Templates, & Agreements" sits right below "Company and people" (Jacob 2027-01-02). Code: MG in src/app/06-more-office-roles-google.js
// Run: node build-beta.mjs && node tests/more-order.mjs   (SHOTS=<folder> also saves phone, tablet and PC screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async z=>{const p=await open(z);
  await p.T(`(async()=>{S.stack=[{view:'home',sec:0}];S.view='menu';await render()})()`);await p.waitForTimeout(450);
  const k=await p.locator('.mgg').evaluateAll(b=>b.map(x=>x.dataset.g));
  ok(k[0]==='business'&&k[1]==='company'&&k[2]==='reports',z+': templates are right below Company and people',k.join(' '));
  ok(k.length===10&&new Set(k).size===10,z+': all ten groups are listed once',k.length);
  await p.evaluate(()=>{const l=document.querySelector('.mglist');l.style.scrollMarginTop='80px';l.scrollIntoView({block:'start'})});await p.waitForTimeout(200);await p.shot('more');
  await p.locator('.mgg[data-g=reports]').click();await p.waitForTimeout(450);ok(await p.locator('#mg-tpls').count()===1,z+': it opens the templates page');
}));
await done();
