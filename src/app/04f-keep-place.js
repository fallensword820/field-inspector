/* ---------- Keep my place (Jacob 2026-12-24: a quick swipe down on the tablet refreshed the page and put him on the Schedule) ----------
   The swipe itself is blocked in the page's CSS (overscroll-behavior on html and body). Whatever else restarts the app (Update now, Android closing it
   in the background, the phone's own camera), PLACE opens the inspection again at the same section and item, if it was on screen in the last 4 hours.
   SHOTS keeps photos taken in the app's camera before Done is tapped; DRAFT keeps a comment being typed in the Add comment box. All per device. */
const PLACE={on:false,HRS:4,TOP:['insp','sec','info','proof','report'],UNDER:['home','sched','job','reports'],
  jobId(p){return p.view==='job'?((p.job||S.job||{}).id||''):''},
  /* Runs after every redraw: remembers an open inspection, forgets it when he goes to another screen himself */
  note(){if(!this.on)return;const i=S.insp;
    const L=[...S.stack.map(p=>({v:p.view,s:p.sec,j:this.jobId(p)})),{v:S.view,s:S.sec}];while(L.length&&!this.TOP.includes(L[L.length-1].v))L.pop();
    if(!i||i.test||!L.length||!(this.TOP.includes(S.view)||S.stack.some(p=>p.view==='insp'))){this.cur=null;localSet('place','');return}
    const top=L.pop(),sec=i.sections[top.s];
    this.cur={i:i.id,w:localGet('pinwho')||'',v:top.v,s:top.s||0,sid:sec?sec.id:'',st:L.filter(p=>this.TOP.includes(p.v)||this.UNDER.includes(p.v)),same:top.v===S.view};this.save()},
  /* The first item on screen and where it sits, so the page comes back to the same spot. While the page is closing (still) its layout can already
     have moved, so the last spot is kept and only the time is new. */
  save(still){if(!this.on||!this.cur)return;const c=this.cur;if(!still&&c.same&&c.v===S.view){const h=(document.querySelector('#app .top')||{}).offsetHeight||56;c.y=Math.round(scrollY);
      const V=[...document.querySelectorAll('#app [id^="it_"]')].map(x=>[x,x.getBoundingClientRect()]),el=(V.find(([,r])=>r.top>=h-8&&r.top<innerHeight*.5)||V.find(([,r])=>r.bottom>h+8)||[])[0];c.a=el?[el.id,Math.round(el.getBoundingClientRect().top)]:null}
    localSet('place',JSON.stringify({...c,o:[...OPEN],f:S.foldFor||'',t:Date.now()}))},
  tick(){clearTimeout(this.tm);this.tm=setTimeout(()=>{this.save()},300)},
  /* At start-up, before the first redraw. True = the inspection is open again */
  async back(){let p;try{p=JSON.parse(localGet('place')||'null')}catch(e){}if(!p||!p.i||Date.now()-p.t>this.HRS*36e5||p.w!==(localGet('pinwho')||'')||!viewOK(p.v))return false;
    const i=await DB.get('inspections',p.i);if(!i)return false;
    let sec=i.sections.findIndex(s=>s.id===p.sid),v=p.v;if(sec<0){sec=0;if(v==='sec')v='insp'}
    const st=[];for(const x of p.st||[]){if(!viewOK(x.v)||(v==='insp'&&x.v==='insp'))continue;const e={view:x.v,sec:x.s||0};
      if(x.v==='job'){const j=x.j&&await DB.get('jobs',x.j);if(!j)continue;S.job=e.job=JSON.parse(JSON.stringify(j));S.jobNew=false;S.jobDirty=false}st.push(e)}
    if(!st.length)st.push({view:'home',sec:0});
    S.insp=i;S.sec=sec;S.view=v;S.stack=st;S.foldFor=p.f||null;if(v==='proof')S.pfY=null;OPEN.clear();for(const k of p.o||[])OPEN.add(k);
    if(!EMBEDDED)try{if(history.state&&history.state.d)history.replaceState({d:st.length},'');else for(let d=1;d<=st.length;d++)history.pushState({d},'')}catch(e){}
    this.was=p;return true},
  /* After the first redraw: same spot on the page, then the half-typed comment */
  land(){const p=this.was;if(!p)return;const go=()=>{const el=p.a&&document.getElementById(p.a[0]);if(el)scrollBy(0,el.getBoundingClientRect().top-p.a[1]);else scrollTo(0,p.y||0)};
    let moved=false;const mv=()=>{moved=true};for(const n of ['pointerdown','wheel','keydown'])addEventListener(n,mv,{once:true,capture:true});
    go();for(const ms of [150,600])setTimeout(()=>{if(!moved&&!document.querySelector('.overlay'))go()},ms);
    const d=DRAFT.get();if(d&&d.i===S.insp.id&&S.view==='sec'){const b=[...document.querySelectorAll('#app [data-a="addcmt"]')].find(x=>x.dataset.item===d.it&&(x.dataset.row||'')===d.row);
      if(b)setTimeout(async()=>{if(moved||document.querySelector('.overlay'))return;b.click();for(let n=0;n<20&&!document.getElementById('newcmt');n++)await wait(50);const ta=document.getElementById('newcmt');if(ta&&!ta.value){ta.value=d.t;DRAFT.set(d.it,d.row,d.t)}},700)}
    toast('Back where you left off')},
  /* Android's Back button (or swipe) with a box or the camera open closes that box and stays on the screen under it. True = handled */
  backBox(){const o=[...document.querySelectorAll('.overlay,.mk')].pop();if(!o)return false;
    try{history.pushState({d:S.stack.length},'')}catch(e){}if(o.classList.contains('pinlogin'))return true;
    const c=o.querySelector('[data-x=""],[data-x="0"],[data-cancel],[data-x="ok"]');if(c)c.click();else{o.click();if(o.isConnected&&o.classList.contains('overlay'))o.remove()}return true}};
addEventListener('scroll',()=>PLACE.tick(),{passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden)PLACE.save(true)});addEventListener('pagehide',()=>PLACE.save(true));
/* Photos taken in the app's camera, kept until Done or Cancel (one local record each: settings '_shot-<id>') */
const SHOTS={q:Promise.resolve(),
  keep(sh,it){const i=S.insp;if(!i||i.test)return;const r={id:'_shot-'+sh.id,i:i.id,it:it.id,blob:sh.blob,t:Date.now()};this.q=this.q.then(()=>DB.put('settings',r,true)).catch(()=>{})},
  drop(L){const ids=L.map(x=>'_shot-'+x.id);return this.q=this.q.then(async()=>{for(const id of ids)await DB.del('settings',id,true)}).catch(()=>{})},
  async back(){let n=0;for(const r of (await DB.all('settings')).filter(x=>String(x.id).startsWith('_shot-')).sort((a,b)=>a.t-b.t)){const id=r.id.slice(6),i=await DB.get('inspections',r.i);
      if(i&&!i.archived&&r.blob){const it=i.sections.find(s=>'sp-'+s.id===r.it)||i.sections.flatMap(s=>s.items).find(x=>x.id===r.it);
        if(it&&!(it.photos||[]).includes(id)){await DB.put('photos',{id,blob:r.blob,inspectionId:i.id});(it.photos=it.photos||[]).push(id);i.updatedAt=Date.now();await DB.put('inspections',i);n++}}
      await DB.del('settings',r.id,true)}return n}};
/* The comment being typed in the Add comment box */
const DRAFT={get(){try{return JSON.parse(localGet('draftc')||'null')}catch(e){return null}},
  set(it,row,t){localSet('draftc',t.trim()&&S.insp?JSON.stringify({i:S.insp.id,it,row,t}):'')},clear(){localSet('draftc','')}};
