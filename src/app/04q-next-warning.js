/* ---------- Next on an unfinished section (Jacob 2027-01-02) ----------
   The first tap on Next (or Done on the last section) stays and says in a short message what is missing. The next tap goes on, whatever is still open.
   Once per visit to a section: leaving it, any way, starts over. Unfinished = yellow in the section list (secTodo), so the two always agree. */
const NXW={id:'',
  text(q,btn){const L=[],n=q.left.length,p=q.part.length;
    if(n)L.push(n<3?'nothing filled in for '+q.left.join(' and '):`${n} items with nothing filled in`);
    if(p)L.push(p<3?'still needed: '+q.part.map(x=>`${x.name} (${x.miss[0]}${x.miss.length>1?` +${x.miss.length-1}`:''})`).join(', '):`${p} items still have a ?`);
    if(q.noph)L.push('no photos');
    return `Not done yet: ${L.join('; ')}. Tap ${btn} again to go on.`},
  /* true: stay here this time */
  stop(btn){const i=S.insp,s=i&&i.sections[S.sec];if(S.view!=='sec'||!s||hoOut(i)||this.id===s.id)return false;const q=secStats(s);if(!secTodo(q))return false;
    this.id=s.id;toast(this.text(q,btn));const t=document.querySelector('.toast:not(.undobar)');if(t)t.classList.add('twarn');return true},
  /* after every drawing of the screen */
  look(){if(!this.id)return;const s=S.view==='sec'&&S.insp&&S.insp.sections[S.sec];if(s&&s.id===this.id)return;this.id='';document.querySelectorAll('.toast.twarn').forEach(t=>t.remove())}};
