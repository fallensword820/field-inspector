// Quote emails go to the client only, never the agent. The agent still carries over to the booking.
// Run: node build-beta.mjs && node tests/quote-email.mjs   (SHOTS=<folder> also saves screenshots)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {readApp} from '../appsrc.mjs';
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch(e){({chromium}=await import('playwright'))}
const ROOT=path.resolve('docs'),PORT=8957,SHOTS=process.env.SHOTS||'',bad=[];
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.css':'text/css','.wasm':'application/wasm'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(PORT,r));
const PIN=(readApp().match(/const PIN_HASH='([0-9a-f]+)'/)||[])[1]||'';
const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)bad.push(t)};
const b=await chromium.launch();
await Promise.all([['phone',{width:412,height:860},true],['pc',{width:1540,height:950},false],['tablet',{width:820,height:1180},true]].map(async([name,vp,touch])=>{
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:SHOTS?2:1,timezoneId:'America/Indiana/Indianapolis',...(touch?{hasTouch:true,isMobile:true}:{})});
  await ctx.addInitScript(h=>{localStorage.setItem('fib_pinok',h);localStorage.getItem('fib_myinsp')??localStorage.setItem('fib_myinsp','demo-ins-1')},PIN);
  await ctx.route(u=>!/^http:\/\/localhost/.test(u.href),r=>r.abort());
  await ctx.route('**/beta/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("(async()=>{\n  await pinGate();","window.__T=s=>eval(s);(async()=>{\n  await pinGate();");r.fulfill({response:res,body:t})});
  const p=await ctx.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>bad.push(name+' page error: '+e.message));
  await p.goto(`http://localhost:${PORT}/beta/`);await p.waitForFunction(()=>!!window.__T,null,{timeout:120000});
  const T=s=>p.evaluate(s=>window.__T(s),s),shot=async n=>{if(SHOTS){await p.waitForTimeout(400);await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));await p.screenshot({path:`${SHOTS}/${n}-${name}.png`})}};
  await p.waitForSelector('#calbody');
  /* catch the email instead of opening a mail app */
  await T(`(()=>{const o=qMailURL;window.__mail=[];qMailURL=(...a)=>{window.__mail.push(o(...a));return 'javascript:void 0'}})()`);
  await T(`(async()=>{const q=await newQuote();Object.assign(q,{address:'123 Test Rd',city:'Columbus, IN 47201',client:{name:'Pat Client',phone:'',email:'pat@client.test'},clients2:[{name:'Sam Client',phone:'',email:'sam@client.test'}],
    realtor:{name:'Alex Agent',email:'alex@agent.test',phone:'',company:'Test Realty'},realtors2:[{name:'Bo Agent',email:'bo@agent.test',phone:'',company:''}]});S.job=q;S.jobNew=true;S.jobDirty=true;go('quote')})()`);
  const tap=async s=>{const l=p.locator(s).first();await l.scrollIntoViewIfNeeded();await(touch?l.tap():l.click());await p.waitForTimeout(700)};
  await p.waitForSelector('[data-a="q-email"]');const txt=await p.evaluate(()=>document.body.innerText);
  ok(!/gets a copy|copy to the agent/i.test(txt)&&/agent is not sent the quote/i.test(txt),name+': the screen says the agent is not sent the quote');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+': it fits the screen');
  await p.evaluate(()=>{const e=document.querySelector('[data-j="realtor.name"]').closest('.card');scrollTo(0,e.getBoundingClientRect().top+scrollY-150)});await shot('agent-card');
  const good=(m,w)=>ok(!!m&&decodeURIComponent(m).startsWith('mailto:pat@client.test,sam@client.test?subject=')&&!/[?&]b?cc=/i.test(m)&&!/agent\.test/i.test(decodeURIComponent(m)),name+': '+w+' goes to the clients only');
  await tap('[data-a="q-email"]');await tap('[data-a="q-email"]');let m=await p.evaluate(()=>window.__mail);
  ok(m.length===2,name+': the button was pressed twice');good(m[0],'the quote');good(m[1],'sending it again');
  await T(`(async()=>{S.job.sentAt=Date.now()-6*864e5;await qSave(S.job);await rerender()})()`);
  await tap('[data-a="q-follow"]');m=await p.evaluate(()=>window.__mail);ok(m.length===3,name+': follow-up opened an email');good(m[2],'the follow-up');
  await tap('[data-a="q-book"]');const j=await T(`JSON.stringify([S.view,S.job.realtor,S.job.realtors2])`);
  ok(/^\["job"/.test(j)&&/alex@agent\.test/.test(j)&&/bo@agent\.test/.test(j),name+': Book it still brings both agents to the booking');
  await ctx.close()}));
await b.close();srv.close();console.log(bad.length?'\nFAILED: '+bad.join('\n'):'\nall ok');process.exit(bad.length?1:0);
