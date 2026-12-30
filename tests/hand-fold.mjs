// Travel fee by hand and Total by hand are minimized behind a + like Discounts, on bookings and quotes (Jacob 2026-12-30).
// Run: node build-beta.mjs && node tests/hand-fold.mjs   (SHOTS=folder saves pictures)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async size=>{const p=await open(size),T=p.T;
  for(const kind of ['booking','quote']){const n=size+' '+kind+': ';
    await T(`(async()=>{S.stack=[{view:'home',sec:0}];S.job=${kind==='quote'?'await newQuote()':'newJob(today())'};S.job.miles=45;S.jobNew=true;S.jobDirty=false;S.view='${kind==='quote'?'quote':'job'}';await render()})()`);
    const btn=k=>p.locator(`#app [data-dscfold="${k}"]`),line=k=>p.locator('#app .dscfold',{has:p.locator(`[data-dscfold="${k}"]`)}),inp=k=>p.locator(`#app [data-j="${k}"]`),sum=()=>p.locator('#jsum').textContent();
    for(const [k,j,v,want] of [['travf','travelManual','60',460],['totf','priceManual','510',510]]){
      ok(!await inp(j).isVisible()&&/auto/.test(await line(k).textContent()),n+k+' starts minimized');
      const h=await btn(k).boundingBox();ok(h.width>=44&&h.height>=44,n+k+' + is big enough to tap',JSON.stringify(h));
      if(k==='travf')await p.shot(kind+'-1-minimized','.dscfold');
      await btn(k).click();ok(await inp(j).isVisible()&&await inp(j).evaluate(e=>e===document.activeElement),n+k+' + opens it, ready to type');
      await inp(j).pressSequentially(v);await p.waitForTimeout(100);
      ok(await T('jobTotal(S.job)')===want&&(await sum()).includes('$'+want),n+k+' amount counts at once',await sum());
      await T('rerender()');await p.waitForTimeout(100);ok(await inp(j).isVisible(),n+k+' stays open when the screen redraws');
      if(k==='travf')await p.shot(kind+'-2-open','.dscfold');
      await btn(k).click();ok(!await inp(j).isVisible()&&(await line(k).locator('.dscsum').textContent()).includes('$'+v),n+k+' closed line shows the amount typed');
    }
    await p.shot(kind+'-3-typed','.dscfold');
    await btn('totf').click();await inp('priceManual').fill('');await btn('totf').click();ok(await T('jobTotal(S.job)')===460&&/auto/.test(await line('totf').textContent()),n+'emptied goes back to auto');
    ok(await T('document.documentElement.scrollWidth<=innerWidth+1'),n+'nothing runs off the side');
    await T(`(async()=>{OFF.travelOff=true;S.job.travelManual='';S.job.noTravel=true;await rerender()})()`);ok(!await btn('travf').count()&&await btn('totf').count()===1,n+'travel line is gone when the travel fee is switched off');await T('OFF.travelOff=false');
  }}));
await done();
