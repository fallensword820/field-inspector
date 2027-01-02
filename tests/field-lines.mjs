// Black lines between the Property & client fields, on that screen and on New inspection (Jacob 2027-01-02). CSS: .infol in src/app/00-page.html
// Run: node build-beta.mjs && node tests/field-lines.mjs   (SHOTS=<folder> also saves phone, tablet and PC screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async z=>{const p=await open(z);
  const info=()=>p.T(`(async()=>{S.insp=await DB.get('inspections','demo-insp-2');S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.view='info';await render()})()`);
  /* Every field below the first has a line in the gap above it that touches neither field, and side-by-side fields have one between them */
  const look=()=>p.evaluate(()=>{const F=[...document.querySelectorAll('.infol>.fld')],R=F.map(x=>x.getBoundingClientRect()),bad=[];let side=0,col='';
    const q=parseFloat(getComputedStyle(document.documentElement).zoom)||1;
    F.forEach((x,k)=>{const b=getComputedStyle(x,'::before'),a=getComputedStyle(x,'::after');
      if(!k){if(b.content!=='none')bad.push('line above the first');return}
      col=b.backgroundColor;const h=parseFloat(b.height),gapTop=-parseFloat(b.top);if(b.content==='none'||h<2||gapTop-h<8)bad.push('no clear line above '+k);
      const up=Math.max(...R.filter(r=>r.bottom<=R[k].top+1).map(r=>r.bottom));if(R[k].top-up<(gapTop+8)*q-1)bad.push('line too close to the field above '+k);
      if(R[k+1]&&Math.abs(R[k+1].top-R[k].top)<2){side++;if(a.content==='none'||R[k+1].left-R[k].right<20*q)bad.push('no line beside '+k)}});
    return {n:F.length,side,bad,col,fits:document.documentElement.scrollWidth<=innerWidth+1}});
  const good=(r,col='rgb(0, 0, 0)')=>r.n>15&&!r.bad.length&&r.col===col&&r.fits&&(z==='phone'?!r.side:r.side>5);
  await info();let r=await look();ok(good(r),z+': black line between every field',JSON.stringify(r));await p.shot('1-fields','#i_date');await p.shot('2-top','.infol');
  for(const q of [150,100]){await p.T(`(localSet('uizoom','${q}'),applyZoom())`);await p.waitForTimeout(200);r=await look();ok(good(r),`${z}: same at ${q}% text`,JSON.stringify(r))}
  await p.T(`(localSet('uimode','dark'),applyTheme())`);await p.waitForTimeout(150);r=await look();ok(good(r,'rgb(255, 255, 255)'),z+': white in dark colors',JSON.stringify(r));await p.shot('3-dark','#i_date');
  await p.T(`(localSet('uimode','outdoor'),applyTheme())`);await p.show('new');r=await look();ok(good(r),z+': on New inspection too',JSON.stringify(r));await p.shot('4-new')}));
await done();
