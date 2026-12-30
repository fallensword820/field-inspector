/* ---------- "On my way" text (Jacob 2026-12-30) ----------
   A button on today's bookings and on the route. It opens the phone's own text app with the words filled in; the app never sends a text itself and keeps no record of it.
   OFF.omw {client,agent} = the wording; blank = the standard one. Words: {first} {inspector} {company} {address} {time} {minutes} */
const OMW={
  DEF:{client:'Hi {first}, this is {inspector} with {company}. I\'m on my way to {address} and should be there around {time}.',agent:'Hi {first}, this is {inspector} with {company}. I\'m on my way to {address} for the inspection and should be there around {time}.'},
  MIN:[10,15,20,30,45,60],
  words(k){const v=(OFF.omw||{})[k];return String(v||'').trim()?v:this.DEF[k]},
  who(j){const T=(L,k)=>L.filter(p=>String(p.phone||'').replace(/\D/g,'').length>=7).map(p=>({k,name:p.name||'',phone:String(p.phone).replace(/[^\d+]/g,'')}));return [...T(jClients(j),'client'),...T(jAgents(j),'agent')]},
  shows(j){return FEAT.on('omw')&&!!j&&(isJob(j)||isPick(j))&&!j.hold&&j.date===today()&&j.status!=='cancelled'&&this.who(j).length>0},
  btn(j,small){return this.shows(j)?`<button type="button" class="btn${small?' small':' block'}" data-omw="${esc(j.id)}">&#128663; On my way</button>`:''},
  /* arrival time, to the next 5 minutes */
  eta(min,now=new Date()){const d=new Date(Math.ceil((now.getTime()+min*6e4)/3e5)*3e5);return t12(pad2(d.getHours())+':'+pad2(d.getMinutes()))},
  fill(j,p,min){const me=mePerson(),ins=inspById(jIns(j)[0])||{},n=me&&jIns(j).includes(me.id)?me.name:ins.name||REP.inspectorName||'',v={first:String(p.name||'').trim().split(/[\s,&]+/)[0]||'there',inspector:n||'your inspector',company:REP.company||'',address:j.address||'the property',time:this.eta(min),minutes:String(min)};
    let s=this.words(p.k);if(!v.company)s=s.replace(/ (with|from) \{company\}/g,'');return s.replace(/\{(first|inspector|company|address|time|minutes)\}/g,(m,k)=>v[k])},
  /* iPhones want & before the words, everything else ? */
  url(phone,body){return `sms:${phone}${/iPhone|iPad|iPod/.test(navigator.userAgent)?'&':'?'}body=${encodeURIComponent(body)}`},
  open(j){const W=this.who(j);if(!W.length)return;const st={w:0,m:this.MIN.reduce((a,b)=>Math.abs(b-(+j.mins||20))<Math.abs(a-(+j.mins||20))?b:a)},o=document.createElement('div');o.className='overlay';
    o.innerHTML=`<div class="dialog" role="dialog" aria-modal="true" aria-label="On my way" style="max-width:460px;text-align:left"><b>On my way to ${esc(j.address||'the property')}</b><div class="f fld"><span>Text</span><div class="seg" id="omww"></div></div><div class="f fld"><span>Minutes away</span><div class="seg" id="omwm"></div></div><label class="f">Message<textarea id="omwt" rows="5"></textarea></label><div class="row" style="flex-wrap:wrap"><button type="button" class="btn grow" data-x>Cancel</button><button type="button" class="btn grow" data-copy>Copy</button><a class="btn primary grow" id="omwgo" style="text-decoration:none;text-align:center">Open text</a></div><div class="muted">Your text app opens with this filled in. You tap send.</div></div>`;
    const q=s=>o.querySelector(s),link=()=>{q('#omwgo').href=this.url(W[st.w].phone,q('#omwt').value)},draw=()=>{q('#omww').innerHTML=W.map((p,i)=>`<button type="button" class="${i===st.w?'on':''}" data-w="${i}">${esc(p.name||p.phone)}<small>${p.k==='agent'?'Agent':'Client'}</small></button>`).join('');q('#omwm').innerHTML=this.MIN.map(m=>`<button type="button" class="${m===st.m?'on':''}" data-m="${m}">${m}</button>`).join('');q('#omwt').value=this.fill(j,W[st.w],st.m);link()};
    o.addEventListener('input',link);o.addEventListener('click',async e=>{const t=e.target,w=t.closest('[data-w]'),m=t.closest('[data-m]');if(w){st.w=+w.dataset.w;draw()}else if(m){st.m=+m.dataset.m;draw()}
      else if(t.closest('[data-copy]')){try{await navigator.clipboard.writeText(q('#omwt').value);toast('Copied')}catch(err){q('#omwt').select();toast('Press Ctrl+C to copy')}}
      else if(t.closest('#omwgo'))setTimeout(()=>o.remove(),400);else if(t===o||t.closest('[data-x]'))o.remove()});
    document.body.appendChild(o);draw()},
  setHTML(){return `<div class="card" id="st-omw"><b>“On my way” text</b><div class="muted">Words in { } fill in by themselves: {first} {inspector} {company} {address} {time} {minutes}</div>${[['client','To the client'],['agent','To the agent']].map(([k,l])=>`<label class="f">${l}<textarea data-off="omw.${k}" rows="3">${esc(this.words(k))}</textarea></label>`).join('')}<div class="muted">Clear a box to go back to the standard wording.</div></div>`}};
$app.addEventListener('click',async e=>{const b=e.target.closest('[data-omw]');if(!b)return;const id=b.dataset.omw,j=S.view==='job'&&S.job&&S.job.id===id?S.job:await DB.get('jobs',id);if(j)OMW.open(j)});
