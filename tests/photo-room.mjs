// Section photos card: says if there is room for photos on the section's page (header photos not counted) and offers a 4 or 6 photo page when there isn't.
// Every answer is compared with the real report. Run: node build-beta.mjs && node tests/photo-room.mjs   (SHOTS=<folder> also saves screenshots, SIZE=phone|tablet|pc for one size)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all((process.env.SIZE?[process.env.SIZE]:['phone','tablet','pc']).map(async size=>{const p=await open(size),T=p.T,N=size+': ';
  await T(`(async()=>{localSet('colorhint','1');window.__ph=[];for(let n=1;n<=9;n++){const c=document.createElement('canvas');c.width=1280;c.height=960;const g=c.getContext('2d');g.fillStyle='hsl('+n*67%360+' 35% 70%)';g.fillRect(0,0,1280,960);g.fillStyle='#24384d';g.font='bold 260px sans-serif';g.fillText('#'+n,440,570);
      const id='rm'+n;await DB.put('photos',{id,blob:await new Promise(r=>c.toBlob(r,'image/jpeg',.8)),inspectionId:'demo-insp-2'});__ph.push(id)}
    /* own: the section starts a page; lines: text in it; n: photos; hdr: a photo in a header spot */
    window.__go=async(own,lines,n,hdr)=>{const i=await DB.get('inspections','demo-insp-2'),items=k0=>{const L=[];for(let j=0,k=k0;k>0;j++,k-=4)L.push({id:'q'+k0+'_'+j,name:'Item '+(j+1),rating:'S',picked:[],notes:Array(Math.min(4,k)).fill('Inspection note line.').join('\\n'),photos:[],comments:[]});return L};
      i.phsz={};i.sections=[{id:'rmA',name:'Plumbing',base:'Plumbing',np:true,items:items(10),photos:[]},{id:'rmB',name:'Electrical Service',base:'Electrical Service',np:own,items:items(lines),photos:__ph.slice(0,n),...(hdr?{hpR:__ph[8]}:{})}];
      await DB.put('inspections',i);S.insp=i;S.sec=1;S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.view='sec';ROOM.last.clear();await render()};
    window.__rep=async()=>{const r=await pdfHTML(await DB.get('inspections','demo-insp-2')),d=document.createElement('div');d.innerHTML=r.html;const s=d.querySelector('[data-sid="rmB"]'),pg=[...s.querySelectorAll('.phpage')];return {rest:pg.map(x=>x.querySelectorAll('img').length),text:s.querySelectorAll('.phgrid img').length,w:pg.flatMap(x=>[...x.querySelectorAll('figure')].map(f=>f.style.width))}}})()`);
  const msg=async()=>{await p.waitForFunction(()=>document.querySelector('.secroom .roommsg'));return (await p.locator('.roommsg').innerText()).replace('✓ ','')},packs=()=>p.locator('[data-a="phpack"]').count(),
    /* a check of the screen before may still be running: wait it out */
    go=async(...a)=>{await T(`(async()=>{clearTimeout(ROOM.t);while(ROOM.busy)await new Promise(r=>setTimeout(r,20));await __go(${a.join()})})()`);return msg()},rep=()=>T('__rep()');
  let m=await go(true,8,0);ok(/^Room for 6 photos on the section's page/.test(m)&&!await packs(),N+'no photos yet, short text: room for 6',m);await p.shot('room-1-yes','.secph');
  m=await go(true,8,1);ok(m==="The photo fits on the section's page. Room for 5 more.",N+'one photo added',m);
  m=await go(true,8,2);let r=await rep();ok(m==="Both photos fit on the section's page. Room for 4 more."&&r.text===2&&!r.rest.length,N+'2 photos fit',m);
  m=await go(true,8,2,true);r=await rep();ok(/^Both photos fit on the section's page/.test(m)&&r.text===2,N+'a photo in a header spot is not counted',m);
  m=await go(true,20,8);r=await rep();ok(m==="2 photos fit on the section's page. The other 6 go on a photo page."&&r.rest.join()==='6'&&await packs()===2,N+'8 photos and little room: 2 with the text, 6 on a photo page',m+JSON.stringify(r));
  await p.locator('[data-a="phpack"][data-v="4"]').click();await p.locator('[data-a="phpack"][data-v="4"].on').waitFor();await p.waitForTimeout(300);r=await rep();ok(r.rest.join()==='4,2'&&r.w.every(w=>w===r.w[0]),N+'4 picked: 4 on a page, all the same size',JSON.stringify(r));
  m=await go(true,24,0);ok(/^No room for photos/.test(m)&&await packs()===2,N+'no photos yet, full page: no room, and the choice of 4 or 6',m);
  m=await go(true,24,4);r=await rep();ok(m==="No room on the section's page. All 4 photos go on a photo page."&&!r.text&&r.rest.join()==='4',N+'4 photos and no room: all on one photo page',m+JSON.stringify(r));await p.shot('room-2-no','.secph');
  const h=await p.locator('[data-a="phpack"]').first().evaluate(e=>e.offsetHeight);ok(h>=44,N+'the buttons are big enough to tap',h);ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),N+'fits the screen');
  await p.locator('[data-a="phpack"][data-v="6"]').click();await p.locator('[data-a="phpack"][data-v="6"].on').waitFor();ok(await T(`(async()=>(await DB.get('inspections','demo-insp-2')).sections[1].phPack)()`)==='6',N+'the pick is saved');await p.shot('room-3-picked','.secph');
  await p.locator('[data-a="phpack"][data-v="6"]').click();await p.waitForTimeout(400);ok(await T(`(async()=>(await DB.get('inspections','demo-insp-2')).sections[1].phPack==null)()`),N+'tapping it again goes back to the template');
  /* Sections that run together: 2 photos without room get a photo page once one is picked, at the size of that page */
  m=await go(false,13,2);ok(/^No room/.test(m),N+'runs together, no room',m);await p.locator('[data-a="phpack"][data-v="4"]').click();await p.locator('[data-a="phpack"][data-v="4"].on').waitFor();r=await rep();ok(!r.text&&r.rest.join()==='2'&&r.w.every(w=>parseFloat(w)<50),N+'2 photos on a picked page of 4 stay small, side by side',JSON.stringify(r));
  /* The message follows the text without leaving the section */
  await T(`__go(true,24,4)`);await msg();await T(`(async()=>{S.insp.sections[1].items=S.insp.sections[1].items.slice(0,2);await saveInsp()})()`);await p.waitForFunction(()=>/^✓ All 4 photos fit/.test(document.querySelector('.roommsg').innerText));ok(true,N+'the message updates when text is taken out');
  /* The card and the report agree at every length of text */
  if(size==='pc'){const bad=[];for(const own of [true,false])for(let l=1;l<=61;l+=4){m=await go(own,l,4);r=await rep();const say=/^All 4/.test(m)?4:/^3 photos fit/.test(m)?3:/^1 photo fits/.test(m)?1:/^2 photos fit/.test(m)?2:/^No room/.test(m)?0:-1;if(say!==r.text)bad.push([own,l,m,JSON.stringify(r)].join());m=await go(own,l,0);const cap=+(/^Room for (\d)/.exec(m)||[0,0])[1];if(Math.min(4,cap)!==r.text)bad.push([own,l,'no photos',m].join())}ok(!bad.length,N+'the card and the report agree at every length of text',bad.join(' | '))}
  await p.context().close()}));
await done();
