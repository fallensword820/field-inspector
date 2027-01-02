// "+ Setting" button in Edit template: rarely used settings of a section and an item stay closed until tapped (Jacob 2026-12-31); the item one sits on the Share line (2027-01-02). Code: tset, tiSetBar in src/app/05-report-design-and-template-editor.js
// Run: node build-beta.mjs && node tests/tpl-setting.mjs   (SHOTS=<folder> also saves phone, tablet and PC screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
await Promise.all(['phone','tablet','pc'].map(async z=>{const p=await open(z);await p.waitForSelector('#calbody');const wait=()=>p.waitForTimeout(500);
  await p.T(`(async()=>{const T={id:'stt',name:'Setting test',sections:[
      {id:'ss1',name:'Bathroom',items:[{id:'st1',name:'Shower',matName:'Type',mats:['Tile','Fiberglass'],mrows:[{id:'ra',name:'Adequate Flow',opts:['Yes','No']},{id:'rb',name:'Pump Access',opts:['Yes','No']}],comments:[{t:'Grout was missing.',color:'',hl:'',uses:0}]},{id:'st2',name:'Fan',mats:[],comments:[]}]},
      {id:'ss2',name:'Kitchen',items:[{id:'st3',name:'Sink',mats:[],comments:[]}]}]};
     await DB.put('templates',T);S.tpl=await DB.get('templates','stt');S.openCmt='0:0';S.stack=[{view:'home',sec:0}];S.view='tpl';await render()})()`);await wait();
  const sec=p.locator('details.tset[data-det="tset_s_ss1"]'),item=p.locator('details.tset[data-det="tset_i_st1"]'),btn=d=>d===item?p.locator('[data-det-btn="tset_i_st1"]'):d.locator(':scope>summary'),isOpen=d=>d.evaluate(e=>e.open),st=()=>p.T('JSON.stringify(S.tpl.sections)'),before=await st();
  ok(await p.locator('details.tset').count()===3&&!await isOpen(sec)&&!await isOpen(item)&&await btn(sec).innerText()==='+ Setting'&&await btn(item).innerText()==='+ Setting',z+': one closed "+ Setting" button in each section and in the open item');
  ok(!await p.locator('.foldbox:visible,.foldopt:visible,[data-tpcfg]:visible').count(),z+': the settings are out of the way');
  ok(await p.locator('[data-tsloc="0"]').isVisible()&&await p.locator('[data-tiloc="0:0"]').isVisible()&&await p.locator('[data-a="tcadd"]:not([data-mg])').isVisible(),z+': the rest is still there');await p.shot('1-closed','.edsec');
  ok((await btn(sec).boundingBox()).height>=44&&(await btn(item).boundingBox()).height>=(z==='pc'?34:44),z+': big enough to tap');
  {const a=await btn(item).boundingBox(),b=await p.locator('.shbar [data-a="shlink"]').boundingBox();ok(Math.abs(a.y-b.y)<2&&a.height===b.height&&await p.locator('.tset summary:visible').count()===2,z+': the item button is on the same line as Share, and only there',JSON.stringify([a,b]))}
  await btn(sec).click();await wait();ok(await sec.locator('.foldopt:visible').count()===6&&!await isOpen(item),z+': one tap opens the six section settings only');await p.shot('2-section-open','.edsec');
  await sec.locator('[data-a="tfold"][data-v="1"]').click();await wait();ok(await p.T('S.tpl.sections[0].fold')===1&&await isOpen(sec),z+': a setting changes and the box stays open');
  await btn(item).click();await wait();ok(await item.locator('.foldopt:visible').count()===2&&await item.locator('.optbox').isVisible()&&await item.locator('[data-tpcfg="0:0:on"]').isVisible(),z+': the item button opens its settings');await p.shot('3-item-open','[data-tiw="0:0"]');
  {const a=await item.boundingBox(),b=await p.locator('.shbar').boundingBox(),c=await p.locator('[data-tmatn="0:0"]').boundingBox();ok(a.y>=b.y+b.height&&a.y+a.height<=c.y,z+': the settings open right under that line')}
  await item.locator('[data-a="tifold"][data-v="0"]').click();await wait();await item.locator('[data-a="tiopt"][data-p="ra"]').click();await wait();await item.locator('[data-tpcfg="0:0:on"]').click();await wait();
  ok(await p.T('(i=>i.fold===0&&!!i.mrows[0].opt&&!!(i.pcfg&&i.pcfg.on))(S.tpl.sections[0].items[0])')&&await isOpen(item),z+': all of them still work and the box stays open',await st());
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),z+': fits');
  await btn(item).click();await btn(sec).click();await wait();await p.T('rerender()');await wait();ok(!await isOpen(sec)&&!await isOpen(item),z+': a second tap closes them, also after a redraw');
  ok(await st()!==before&&await p.T('S.tpl.sections[0].fold')===1,z+': closing keeps what was set');
  await p.T(`(async()=>{S.tpl.locked=true;await render()})()`);await wait();ok(await p.locator('.shbar').count()===0&&await item.locator(':scope>summary').isVisible(),z+': on a locked master the button is still there');await item.locator(':scope>summary').click();await wait();ok(await isOpen(item),z+': and still opens');
}));
await done();
