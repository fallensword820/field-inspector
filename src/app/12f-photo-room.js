/* ---------- Room for photos on the section's page (Jacob 2026-12-27) ----------
   The Section photos card says how many photos fit under the section's text. When some or all of them need a photo page, he picks 4 or 6 photos per page there.
   The pick is section.phPack ('4' / '6') on this inspection's section; without it the template's Report design decides (design.phPack).
   Header photos never count. The answer comes from the report itself: pdfHTML(insp,{only}) lays out this section and the ones it shares a page with,
   topped up with blank 4:3 photos (ids starting with ~room) to see what would still fit. */
const ROOM={last:new Map(),t:0,busy:false,
  BLANK:'data:image/svg+xml;utf8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="960"><rect width="1280" height="960" fill="#ccc"/></svg>'),
  /* {n: photos now (without header photos), stay: how many of them, or of the pack when there are fewer, fit on the section's page} */
  async measure(insp,s){const D=await designOf(insp);if(D.phPage===false)return null;const c=hpStrip(s,D),n=(c.photos||[]).length+s.items.reduce((a,it)=>a+((c.items.find(x=>x.id===it.id)||it).photos||[]).length,0),
      pad=Math.max(0,PHL.sec(D)[0]-n),s2={...s,photos:[...(s.photos||[]),...Array.from({length:pad},(_,k)=>'~room'+k)]},
      r=await pdfHTML({...insp,sections:insp.sections.map(x=>x.id===s.id?s2:x)},{only:s.id});
    return {n,stay:n+pad-PHL.split(hpStrip(s2,D),D).rest.length-(r.fit.moved[s.id]||[]).length,max:PHL.max(D)}},
  html(s,m){if(!m)return '';const {n,stay}=m,page=Math.max(0,n-stay),ph=k=>k+' photo'+(k===1?'':'s'),
      msg=!n?(stay?`Room for ${ph(stay)} on the section's page. Any more go on a photo page.`:`No room for photos on the section's page. They go on a photo page.`)
        :!page?(n===1?`The photo fits on the section's page.`:`${n===2?'Both':'All '+n} photos fit on the section's page.`)+(stay>n?` Room for ${stay-n} more.`:'')
        :stay?`${ph(stay)} fit${stay===1?'s':''} on the section's page. The other ${page===1?'one goes':page+' go'} on a photo page.`
        :`No room on the section's page. ${n===1?'The photo goes':`${n===2?'Both':'All '+n} photos go`} on a photo page.`;
    return `<div class="roommsg${stay?' yes':''}">${stay?'&#10003; ':''}${msg}</div>`+(page||!stay?`<div class="roompk"><b>Photo page:</b><div class="seg" role="group" aria-label="Photos on the photo page">${['4','6'].map(v=>`<button type="button" data-a="phpack" data-v="${v}" class="${s.phPack===v?'on':''}" aria-pressed="${s.phPack===v}">${v} photos</button>`).join('')}</div></div>
      <div class="muted">${s.phPack?`Up to ${s.phPack} photos on a page, all the same size. Tap ${s.phPack} again to go back to the template's setting.`:`Nothing picked: the template's setting is used, up to ${m.max} on a page.`}</div>`:'')},
  /* In the card: the last answer right away, a new one shortly after */
  slot(s){this.later();return `<div class="secroom" data-room="${s.id}" aria-live="polite">${this.last.get(S.insp.id+s.id)?.html||''}</div>`},
  later(){clearTimeout(this.t);this.t=setTimeout(()=>this.check(),900)},
  async check(){const i=S.insp,s=S.view==='sec'&&i&&i.sections[S.sec],el=()=>document.querySelector('.secph[open] [data-room="'+(s&&s.id)+'"]');if(!s||!el())return;if(this.busy)return this.later();
    const key=JSON.stringify([i.id,i.sections.slice(0,i.sections.indexOf(s)+1),i.phsz,i.info,await designOf(i)]),id=i.id+s.id,was=this.last.get(id);if(was&&was.key===key){const e=el();if(e&&!e.innerHTML)e.innerHTML=was.html;return}
    this.busy=true;try{const html=this.html(s,await this.measure(JSON.parse(JSON.stringify(i)),JSON.parse(JSON.stringify(s))));this.last.set(id,{key,html});if(this.last.size>60)this.last.delete(this.last.keys().next().value);const e=el();if(e&&S.insp===i)e.innerHTML=html}
    catch(e){console.warn('photo room',e)}finally{this.busy=false}},
  async pick(s,v){if(s.phPack===v)delete s.phPack;else s.phPack=v;await saveInsp();await rerender()}};
addEventListener('toggle',e=>{if(e.target.classList&&e.target.classList.contains('secph')&&e.target.open)ROOM.later()},true);
