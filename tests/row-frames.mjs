// Each row of an item (Material, Approx Age, Condition) in its own frame on the inspection screen (Jacob 2027-01-02). CSS: .rwon in src/app/00-page.html
// Run: node build-beta.mjs && node tests/row-frames.mjs   (SHOTS=<folder> also saves phone, tablet and PC screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async z=>{const p=await open(z);await p.waitForSelector('#calbody');
  await p.T(`(async()=>{const i=S.insp=await DB.get('inspections','demo-insp-2'),C=(t,mg,x)=>({t,color:'blue',hl:'',uses:0,...(mg?{mg}:{}),...x});
    const rf={id:'ta',name:'Roof Covering',mats:[],matName:'',mrows:[{id:'rm',name:'Material',opts:[]},{id:'ra',name:'Approx Age',opts:[]},{id:'rc',name:'Condition',opts:[]}],
      comments:[C('Architectural Asphalt Shingles (Average life expectancy is about 25 years)','rm|*',{def:true}),C('The roof appears to be at least 15 or more years old','ra|*',{def:true,hl:'yellow'}),C('The shingles were worn.','rc|*',{def:true}),C('Moss was seen.','rc|*')]};
    const gt={id:'tg',name:'Gutters',mats:['Aluminum','Vinyl'],matName:'Material',mrows:[{id:'rd',name:'Downspouts',opts:['Aluminum','Vinyl']}],comments:[]};
    const one={id:'to',name:'Flashing',mats:['Metal','Rubber'],mrows:[],comments:[C('Typical wear.','')]};
    i.library=null;const s=newSection({id:'tr',name:'Roof',items:[rf,gt,one]});s.photos=['x1'];s.items.forEach((x,k)=>x.id=['ia','ig','io'][k]);i.sections=[s];await DB.put('inspections',i);
    S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.sec=0;S.view='sec';S.foldFor=null;await render()})()`);
  const look=id=>p.evaluate(id=>{const card=document.getElementById('it_'+id),c=card.getBoundingClientRect();return [...card.querySelectorAll('.rwon')].filter(x=>x.getClientRects().length).map(x=>{const r=x.getBoundingClientRect(),s=getComputedStyle(x);return {t:r.top,b:r.bottom,in:r.left>=c.left&&r.right<=c.right,w:parseFloat(s.borderTopWidth),line:s.borderTopColor,bg:s.backgroundColor,card:getComputedStyle(card).backgroundColor}})},id);
  const framed=L=>L.every(x=>x.w>=2&&x.in&&x.bg!==x.card)&&L.every((x,k)=>!k||x.t-L[k-1].b>=8);
  /* a black line between two rows, clear of both frames; none above the first */
  const line=(id,col='rgb(0, 0, 0)')=>p.evaluate(([id,col])=>{const L=[...document.getElementById('it_'+id).querySelectorAll('.rwon')];return L.every((x,k)=>{const c=getComputedStyle(x,'::before');if(!k)return c.content==='none';
    const r=x.getBoundingClientRect(),t=r.top+parseFloat(getComputedStyle(x).borderTopWidth)+parseFloat(c.top),h=parseFloat(c.height);return c.backgroundColor===col&&h>=3&&parseFloat(c.width)>r.width*.9&&t-L[k-1].getBoundingClientRect().bottom>=4&&r.top-t-h>=4})},[id,col]);
  const fits=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&[...document.querySelectorAll('.item .pk,.item .cmthead,.item .qchips')].filter(x=>x.offsetWidth).every(x=>{const a=x.getBoundingClientRect(),f=x.closest('.rwon'),c=(f&&f.getClientRects().length?f:x.closest('.card')).getBoundingClientRect();return a.right<=c.right+1&&a.left>=c.left-1}));
  let L=await look('ia');ok(L.length===3&&framed(L),z+': three rows, each in its own frame with a gap between',JSON.stringify(L));
  L=await look('ig');ok(L.length===2&&framed(L),z+': rows with only choices too',JSON.stringify(L));
  ok(await line('ia')&&await line('ig'),z+': a black line between the rows');
  ok((await look('io')).length===0,z+': an item with one row gets no frame');
  ok(await fits(),z+': everything fits inside its frame');await p.shot('1-rows','#it_ia');await p.shot('2-choices','#it_ig');
  await p.locator('[data-det="ia~rc"] .cmtbtn').click();await p.waitForTimeout(250);ok(await fits(),z+': fits with a comment list open');await p.shot('3-list-open','#it_ia');await p.locator('[data-det="ia~rc"] .cmtbtn').click();
  for(const q of [150,100]){await p.T(`(localSet('uizoom','${q}'),applyZoom())`);await p.waitForTimeout(200);ok(await fits(),`${z}: fits at ${q}% text`)}
  await p.T(`(localSet('uimode','dark'),applyTheme())`);await p.waitForTimeout(150);L=await look('ia');ok(framed(L),z+': framed in dark too');ok(await line('ia','rgb(255, 255, 255)'),z+': the line is white in dark');await p.shot('4-dark','#it_ia');
  await p.T(`(localSet('uimode','outdoor'),localSet('rbr','1'),applyTheme())`);await p.waitForTimeout(150);L=await look('ia');ok(L.length===3&&new Set(L.map(x=>x.line)).size===3,z+': with Row colors on, the colored boxes are used instead');ok(await line('ia'),z+': the line with Row colors too');await p.shot('5-row-colors','#it_ia');
  await p.T(`(localSet('rbr',''),applyTheme())`);await p.locator('#it_ia .ihead').click();await p.waitForTimeout(250);ok((await look('ia')).length===0,z+': a minimized item shows no frames')}));
await done();
