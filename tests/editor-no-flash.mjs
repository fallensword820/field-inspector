// Google's window must not pop up (the screen "flashes black") while a template or design editor is open (Jacob 2026-12-29).
// Run: node build-beta.mjs && node tests/editor-no-flash.mjs
// Google is faked: every request for a sign-in is counted. The clock is moved forward instead of waiting.
import {start} from './_app.mjs';
const {open,ok,done}=await start();
const GIS=`window.__pops=0;window.__fail=true;window.google={accounts:{oauth2:{initTokenClient:o=>({requestAccessToken:()=>{window.__pops++;setTimeout(()=>window.__fail?o.error_callback({type:'popup_closed'}):o.callback({access_token:'tok',expires_in:3600}),20)}}),revoke(){},hasGrantedAllScopes:()=>true}}};
  const now=Date.now.bind(Date);window.__ahead=0;Date.now=()=>now()+window.__ahead*60e3;`;
for(const size of ['phone','tablet','pc']){console.log(size);const p=await open(size);await p.evaluate(GIS);
  const pops=()=>p.evaluate(()=>window.__pops),ahead=m=>p.evaluate(m=>{window.__ahead+=m},m);
  /* a plain tap on the screen that does nothing by itself */
  const tap=async()=>{await p.evaluate(()=>document.querySelector('#app main').dispatchEvent(new MouseEvent('click',{bubbles:true})));await p.waitForTimeout(80)};
  const edit=()=>p.T(`(async()=>{S.tpl=JSON.parse(JSON.stringify((await DB.all('templates'))[0]));S.stack=[{view:'templates'}];S.view='tpl';await render()})()`);
  const pass=min=>`localSet('otok',JSON.stringify({t:'x',exp:Date.now()+${min}*60e3}))`;
  /* the live app's full Google connection, faked in the test version */
  await p.T(`Sync.loadGIS=()=>Promise.resolve();OS.run=Sync.run=async()=>{};OG.whoIs=async()=>'office@example.com';localSet('gcid','x.apps.googleusercontent.com');localSet('ogon','1');localSet('oacct','office@example.com');localSet('orenew','');RENEW.fail=0;${pass(5)}`);
  ok(await p.T(`OG.on()&&RENEW.need()`),'sign-in is about to run out');
  await edit();ok(await p.T(`S.view==='tpl'`),'Edit template is open');
  for(let k=0;k<20;k++){await tap();await ahead(2)}
  ok(await pops()===0,'40 minutes of taps in Edit template: no Google window',`${await pops()} windows`);
  for(const v of ['design','repset','agrset','rcptset']){await p.T(`S.view='${v}'`);await ahead(2);await tap()}
  ok(await pops()===0,'nor in the other editors',`${await pops()} windows`);
  await p.T(`S.view='tpl'`);ok(await p.locator('[data-slight].warn').count()>0,'sync light is yellow meanwhile');
  ok(/leave this screen/i.test(await p.T(`slTip(slState())`)),'the light says when it renews',await p.T(`slTip(slState())`));
  await p.evaluate(()=>window.__fail=false);
  await p.locator('[data-slight]').first().click();await p.waitForTimeout(300);
  ok(await pops()===1&&await p.T(`!!OG.token()`),'tapping the sync light renews at once, also in the editor',`${await pops()} windows`);
  /* outside the editor */
  await p.show('home');await ahead(60);await p.evaluate(()=>window.__pops=0);await tap();await p.waitForTimeout(200);
  ok(await pops()===1&&await p.T(`!!OG.token()`),'after leaving the editor the next tap renews');
  await p.evaluate(()=>{window.__fail=true;window.__pops=0});await ahead(60);
  for(let k=0;k<10;k++){await tap();await ahead(2)}
  ok(await pops()===1,'a renewal that failed is not tried again on every tap (20 minutes)',`${await pops()} windows`);
  await ahead(15);await tap();ok(await pops()===2,'it is tried once more after half an hour',`${await pops()} windows`);
  /* the test version's own templates-only sign-in */
  await p.T(`localSet('ogon','');localSet('tson','1');localSet('tsacct','office@example.com');localSet('tstok',JSON.stringify({t:'x',exp:1}));TS.qf=0;TS.rn=0`);
  await p.evaluate(()=>{window.__fail=true;window.__pops=0});await edit();for(let k=0;k<5;k++){await tap();await ahead(2)}
  ok(await pops()===0,'test version: no Google window in Edit template either',`${await pops()} windows`);
  await p.T(`TS.auto=async()=>{}`);await p.evaluate(()=>window.__fail=false);await p.show('home');await tap();await p.waitForTimeout(200);ok(await pops()===1&&await p.T(`!!TS.token()`),'test version: renews after leaving it');
  await p.context().close()}
await done();
