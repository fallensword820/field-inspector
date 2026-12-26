/* ---------- Night-before sync reminder (Jacob 2026-12-24): "the Surface hasn't synced and you have inspections tomorrow" ----------
   A tablet that stays off until a rural job without signal has no newer bookings. Each device leaves a marker in Google Drive when it
   syncs (DEV); this looks at the markers of the devices that go along on inspections. From the set hour the evening before, until the
   last inspection of the day starts, the inspector's other devices show a banner on Schedule and Home. An entry with an alert also goes
   on the inspector's Google Calendar, so the phone buzzes with the app closed; it is put there days ahead and taken off once the device has synced.
   In sync = synced since the start of the evening-before day, and after the last change to that day's inspections.
   OFF.srem {off, hour, noCal, dev:{<device id>: true/false}}. Without a choice, tablets and touch-screen Windows PCs are checked. */
const SREM={AHEAD:3,OLD:45*864e5,busy:false,sig:null,show:false,
  cfg(){const c=OFF.srem||{};return {off:!!c.off,hour:+c.hour||18,noCal:!!c.noCal,dev:c.dev||{}}},
  async set(o){OFF.srem={...(OFF.srem||{}),...o};await saveOff()},
  auto:x=>(x.t==='1'||/surface|tablet|ipad/i.test(x.n||''))&&Date.now()-(+x.s||0)<SREM.OLD,
  on(x){const v=SREM.cfg().dev[x.id];return v===undefined?SREM.auto(x):!!v},
  insp:x=>OFF.inspectors.find(i=>x.i?i.id===x.i:!!i.name&&i.name.slice(0,60)===x.w),
  /* the devices to check, newest marker first; an older marker with the same person and name is the same device set up again */
  devs(){const seen=new Set();return DEV.cache().filter(x=>SREM.insp(x)&&SREM.on(x)).filter(x=>{const k=[SREM.insp(x).id,x.n].join('|');return !seen.has(k)&&seen.add(k)})},
  name:x=>!x.n||x.n==='Surface / tablet'?'the Surface':/^(phone|tablet|iPad|Windows PC|computer|Mac)$/.test(x.n)?'the '+x.n:x.n,
  at:x=>+x.o||+x.s||0,
  plus(day,n){const d=parseYmd(day);d.setDate(d.getDate()+n);return ymd(d)},
  hourOn(day,h){const d=parseYmd(day);d.setHours(h,0,0,0);return d.getTime()},
  jobs:(all,id,day)=>all.filter(j=>j.date===day&&isJob(j)&&j.status!=='cancelled'&&!j.hold&&jIns(j).includes(id)).sort((a,b)=>(a.start||'').localeCompare(b.start||'')),
  chgT(j){const l=(j.log||[])[(j.log||[]).length-1];return (l&&l.t)||j.createdAt||0},
  chg:L=>Math.max(0,...L.map(SREM.chgT)),
  synced(x,L,day){const t=SREM.at(x);return t>=SREM.hourOn(SREM.plus(day,-1),0)&&t>=SREM.chg(L)+60e3},
  /* what to say now on this device: [{x, L, day}] */
  due(all,now=Date.now(),force){const c=SREM.cfg(),out=[];if(c.off&&!force)return out;const me=localGet('mestaff')&&(OFF.staff||[]).some(s=>s.id===localGet('mestaff'))?'-':localGet('myinsp')||'',t=ymd(new Date(now)),no=SREM.skip();
    for(const x of SREM.devs()){const i=SREM.insp(x);if(x.id===devId()||(me&&me!==i.id))continue;
      for(const day of force?Array.from({length:30},(_,k)=>SREM.plus(t,k+1)):[t,SREM.plus(t,1)]){const L=SREM.jobs(all,i.id,day);if(!L.length)continue;
        if(!force&&(now<SREM.hourOn(SREM.plus(day,-1),c.hour)||now>=jobStart(L[L.length-1]).getTime()||SREM.synced(x,L,day)||no[x.id]===day))continue;
        out.push({x,L,day});break}}
    return out},
  skip(){try{return JSON.parse(localGet('sremno')||'{}')||{}}catch(e){return {}}},
  text({x,L,day},now=Date.now()){const n=L.length,t=ymd(new Date(now)),wd=day===t?'today':day===SREM.plus(t,1)?'tomorrow':'on '+shortDay(day),nm=SREM.name(x),s=SREM.at(x),nw=L.filter(j=>SREM.chgT(j)+60e3>s).length,Nm=nm[0].toUpperCase()+nm.slice(1);
    return {h:`Sync ${nm} ${day===t?'before you leave':'tonight'}`,
      b:`You have ${n} inspection${n===1?'':'s'} ${wd}, ${n===1?'at':'the first at'} ${t12(L[0].start)}. ${Nm} last synced ${s?whenText(s).replace(/^(Today|Yesterday)/,w=>w.toLowerCase()):'never'}${s&&nw?`, and ${nw===1?'1 booking was':nw+' bookings were'} added or changed since`:''}.`}},
  async banner(all){all=all||await DB.view('jobs');const D=SREM.due(all);SREM.sig=SREM.key(D);let L=D,pv=false;
    if(SREM.show){SREM.show=false;if(!L.length){L=SREM.due(all,Date.now(),true).slice(0,1);pv=true}}
    const ck=+localGet('devcacheT')||0;
    return L.map(d=>{const t=SREM.text(d);return `<div class="banner srem"><b>&#128242; ${esc(t.h)}</b>${pv?' <span class="pill na">Example</span>':''}<div>${esc(t.b)}</div><div>Turn it on where there is Wi-Fi, open the app and wait for the green light.</div>
      ${!pv&&ck&&Date.now()-ck>30*60e3?`<div class="muted">This device last checked ${esc(agoText(ck))}. It checks again when it has signal.</div>`:''}
      <div class="row" style="gap:8px;margin-top:6px"><button type="button" class="btn small primary" data-srem="chk">Check again</button><button type="button" class="btn small" data-srem="${pv?'hide':'no'}" data-id="${esc(d.x.id)}" data-d="${esc(d.day)}">Not taking it</button></div></div>`}).join('')},
  key:D=>D.map(d=>[d.x.id,d.day,SREM.at(d.x),d.L.map(j=>j.id+j.start).join()].join('|')).join(';'),
  /* redraw Schedule or Home only when what the banner says has changed */
  async look(){if(SREM.sig===null||!['sched','home'].includes(S.view)||calPickOn())return;if(SREM.key(SREM.due(await DB.view('jobs')))!==SREM.sig)OS.redraw()},
  /* after an office sync: read the other devices' markers (at most every 5 minutes), keep the calendar alerts right */
  async tick(force){if(SREM.busy||!OG.on()||!DEV.ok()||(!force&&SREM.cfg().off&&!localGet('sremcal')))return;SREM.busy=true;
    try{if(force||Date.now()-(+localGet('devcacheT')||0)>5*60e3)await DEV.list();await SREM.cal();await SREM.look()}catch(e){console.warn('sync reminder',e)}finally{SREM.busy=false}},
  /* When this device is one that gets checked, its marker is refreshed on every office sync, not every 10 minutes */
  beat(){const me={id:devId(),...DEV.props()};return !!SREM.insp(me)&&SREM.on(me)&&Date.now()-DEV.last>90e3},
  /* Calendar entry ids are made from the inspector and the day, so two devices never add the same alert twice (letters a-v and digits only) */
  evId:(i,day)=>'firem'+[...i.id].map(c=>c.charCodeAt(0).toString(16)).join('')+'d'+day.replace(/-/g,''),
  /* {at, n, x} when an alert belongs on the calendar for this inspector and day, else null */
  plan(i,day,all,now){const c=SREM.cfg(),eve=SREM.plus(day,-1),t=ymd(new Date(now));if(c.off||c.noCal||eve<t)return null;
    const L=SREM.jobs(all,i.id,day);if(!L.length)return null;const X=SREM.devs().filter(x=>SREM.insp(x)===i&&!SREM.synced(x,L,day));if(!X.length)return null;
    /* a booking made that evening, after the alert: 15 minutes later, but not after 10 PM */
    let at=SREM.hourOn(eve,c.hour);const ch=SREM.chg(L);if(ch>at)at=Math.ceil((ch+15*60e3)/3e5)*3e5;if(at>SREM.hourOn(eve,22))return null;
    return {at,n:L.length,x:X.map(SREM.name).join(' and '),s:eve===t?Math.max(...X.map(SREM.at)):0}},
  async cal(){let K={};try{K=JSON.parse(localGet('sremcal')||'{}')||{}}catch(e){}const now=Date.now(),t=ymd(new Date(now)),all=await DB.view('jobs'),keep={};
    try{for(const i of OFF.inspectors){if(!i.calId)continue;
      for(let d=-1;d<=SREM.AHEAD;d++){const day=SREM.plus(t,d),id=SREM.evId(i,day),p=SREM.plan(i,day,all,now),sig=p?JSON.stringify(p):'-';
        /* the evening is over: the entry goes away the day after. Nothing was ever there for a day without inspections */
        if(!p&&d===0&&K[id]&&K[id]!=='-'){keep[id]=K[id];continue}
        if(K[id]===sig||(!p&&!K[id]&&!SREM.jobs(all,i.id,day).length)){if(K[id])keep[id]=sig;continue}
        if(!p)await OG.api(CAL.evURL(i.calId,id),{method:'DELETE',soft:1});
        else{const b={summary:`Sync ${p.x} tonight: ${p.n} inspection${p.n===1?'':'s'} ${shortDay(day)}`,description:`Turn on ${p.x} where there is Wi-Fi, open Field Inspector and wait for the green light, so it has every booking if there is no signal at the house.\n\nThis entry goes away by itself after it syncs. Change it in Field Inspector: More > Data and safety > Night-before sync reminder.`,
            start:{dateTime:localISO(new Date(p.at)),timeZone:CAL.tz()},end:{dateTime:localISO(new Date(p.at+15*60e3)),timeZone:CAL.tz()},transparency:'transparent',status:'confirmed',reminders:{useDefault:false,overrides:[{method:'popup',minutes:0}]},extendedProperties:{private:{fiRem:day}}};
          const r=await OG.api(CAL.evURL(i.calId,id),{method:'PUT',soft:1,body:JSON.stringify(b)});if(!r.ok)await OG.api(CAL.evURL(i.calId),{method:'POST',body:JSON.stringify({id,...b})})}
        keep[id]=sig}}
      K={};
    }finally{const M={...K,...keep};localSet('sremcal',Object.values(M).some(v=>v!=='-')?JSON.stringify(M):'')}}};
/* More > Data and safety */
function sremCard(){const c=SREM.cfg(),L=DEV.cache().filter(x=>SREM.insp(x)&&!/^phone$/.test(x.n||'')),h=k=>t12(pad2(k)+':00');
  return `<div class="card" id="st-srem"><b>&#128242; Night-before sync reminder</b><div class="muted">If you have an inspection the next day and your tablet hasn't synced, your phone reminds you while you still have Wi-Fi. It goes away by itself once the tablet has synced.</div>
   <label style="display:flex;gap:10px;align-items:center;margin:6px 0;min-height:44px"><input type="checkbox" data-srems="on" ${c.off?'':'checked'} style="width:auto;flex:none"><span>Remind me the evening before</span></label>
   ${c.off?'':`<label class="f">Remind me at<select data-srems="hour">${[15,16,17,18,19,20,21].map(k=>`<option value="${k}" ${k===c.hour?'selected':''}>${h(k)}</option>`).join('')}</select></label>
   <label style="display:flex;gap:10px;align-items:flex-start;margin:6px 0;min-height:44px"><input type="checkbox" data-srems="cal" ${c.noCal?'':'checked'} style="width:auto;flex:none;margin-top:3px"><span>Alert from Google Calendar too<span class="muted" style="display:block">Works with this app closed. The phone's Google Calendar app must show your inspections calendar, with notifications on.</span></span></label>
   <b>Devices to check</b>${L.length?L.map(x=>`<label style="display:flex;gap:10px;align-items:center;min-height:44px"><input type="checkbox" data-srems="dev" data-id="${esc(x.id)}" ${SREM.on(x)?'checked':''} style="width:auto;flex:none"><span class="grow">${esc([x.n,x.w].filter(Boolean).join(' · '))}<span class="muted" style="display:block">Last synced ${esc(SREM.at(x)?whenText(SREM.at(x)):'never')}</span></span></label>`).join(''):'<div class="muted">No tablet or PC has synced as an inspector yet. Open the app on it once with signal and it shows up here.</div>'}
   <button type="button" class="btn" data-srem="show" style="margin-top:6px">Show me what it looks like</button>`}</div>`}
$app.addEventListener('change',async e=>{const t=e.target,k=t.dataset.srems;if(!k)return;
  if(k==='on')await SREM.set({off:!t.checked});else if(k==='hour')await SREM.set({hour:+t.value});else if(k==='cal')await SREM.set({noCal:!t.checked});
  else await SREM.set({dev:{...SREM.cfg().dev,[t.dataset.id]:t.checked}});await rerender();SREM.tick(true)});
$app.addEventListener('click',async e=>{const b=e.target.closest('[data-srem]');if(!b)return;const a=b.dataset.srem;
  if(a==='show'){if(!SREM.due(await DB.all('jobs'),Date.now(),true).length){toast('Nothing to show yet: it needs a checked device, other than this one, and a booked inspection in the next 30 days.');return}SREM.show=true;await go('sched');return}
  if(a==='no'){const old=SREM.skip(),N={...old,[b.dataset.id]:b.dataset.d};localSet('sremno',JSON.stringify(N));await rerender();UNDO.show('Reminder hidden on this device',async()=>{localSet('sremno',JSON.stringify(old));if(['sched','home'].includes(S.view))await rerender()});return}
  if(a==='chk'){if(!DEV.ok()){toast(navigator.onLine?'Not connected to Google on this device.':'No signal. It checks again by itself.');return}b.disabled=true;await SREM.tick(true);const n=SREM.due(await DB.all('jobs')).length;toast(n?'Not synced yet. It can take a minute after the green light.':'Synced. You are ready.')}
  await rerender()});
setInterval(()=>{SREM.look().catch(()=>{})},60e3);
