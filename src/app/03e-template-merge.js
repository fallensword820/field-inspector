/* ---------- A template changed on two devices (Jacob 2026-12-29) ----------
   Templates used to be replaced whole by the newest save, so ten changes on the tablet were gone when the phone starred one comment.
   Now the two copies are combined with merge3, like inspections. The copy both devices last agreed on is kept on each device as settings
   _tb-<id> {u: its stamp, d: the template}.
   - Changes to different comments, rows, items or sections are all kept. The same thing changed on both: the later save wins, and the
     other whole copy goes to Recently deleted as "<name> (older copy)".
   - No agreed copy known (first sync after this update, or a template that can't be combined): the newest wins as before, and the older one is kept there too.
   - A template that never came from Google on this device (a new device's built-in ones) gives way to the one in Google.
   - An open editor that saves an older copy is combined with what sync stored meanwhile (fresh). Test: tests/template-sync.mjs */
const TPM={old:new Map(),K:['comments','refs','links'],
  core(t){const x={...t};for(const k of ['_u','_base','_by','updatedAt'])delete x[k];return x},
  agreed:(B,r)=>B?B.u:r._base,
  async setBase(id,u,d){const x={...d};delete x._base;await DB.put('settings',{id:'_tb-'+id,u,d:x},true)},
  /* A comment reworded or moved to another row on one side keeps its identity: without this it counted as one comment deleted and another added,
     so the same comment reworded on two devices came out twice, in every linked room (stress test 2026-12-30). Pairs a comment that is gone from
     this side's item with a new one there: same shared id (sc), same words in another row, or mostly the same words between the same neighbors. */
  words:t=>new Set(String(t||'').toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]),
  like(a,b){const A=this.words(a),B=this.words(b);if(!A.size||!B.size)return 0;let n=0;for(const w of A)if(B.has(w))n++;return n/Math.max(A.size,B.size)},
  pairs(b,s){const bi=new Map(b.map((x,i)=>[x.id,i])),si=new Set(s.map(x=>x.id)),gone=b.filter(x=>!si.has(x.id)),came=s.filter(x=>!bi.has(x.id));if(!gone.length||!came.length)return [];
    const out=[],take=(f)=>{for(const y of [...came]){let best=null,v=0;for(const x of gone){const k=f(x,y);if(k>v){v=k;best=x}}if(best){out.push([y.id,best.id]);came.splice(came.indexOf(y),1);gone.splice(gone.indexOf(best),1)}}};
    take((x,y)=>x.v.sc&&x.v.sc===y.v.sc?1:0);take((x,y)=>x.v.t===y.v.t?1:0);
    if(gone.length&&came.length){const spot=(l,o)=>{const m=new Map();let p='';for(const x of l){if(o(x.id)){p=x.id;continue}m.set(x.id,p)}return m},A=spot(b,id=>si.has(id)),B=spot(s,id=>bi.has(id));
      take((x,y)=>{const k=this.like(x.v.t,y.v.t);return (x.v.mg||'')===(y.v.mg||'')&&k>=(A.get(x.id)===B.get(y.id)?.4:.7)?k:0})}
    return out},
  same(b,s,U){const at=new Map();for(const x of b.sections||[])for(const it of x.items||[])at.set(it.id,it);
    for(const x of s.sections||[])for(const it of x.items||[]){const o=at.get(it.id);if(!o||!Array.isArray(o.comments)||!Array.isArray(it.comments))continue;const P=new Map(this.pairs(o.comments,it.comments));if(!P.size)continue;
      for(const c of it.comments){const id=P.get(c.id);if(id===undefined)continue;const u=U.get(it.id+c.id);if(u!==undefined)U.set(it.id+id,Math.max(U.get(it.id+id)||0,u));c.id=id}}
    return s},
  /* missing or repeated ids can't be matched piece by piece */
  whole(t){const seen=new Set();for(const s of t.sections||[])for(const x of [s,...(s.items||[])]){if(!x||x.id==null||seen.has(x.id))return true;seen.add(x.id)}return false},
  /* comments, always-in-report entries and links have no id: they are matched by their words (and the row they are filed under). Use counts don't count as a change. */
  tag(t,U){const wrap=(o,at)=>{for(const k of this.K)if(Array.isArray(o[k])){const n=new Map();o[k]=o[k].map(c=>{let v=c,w;if(k==='comments'){v={...cm(c)};w=(v.mg||'')+'\u0001'+v.t}else w=k==='refs'?(c.pid||'')+'\u0001'+(c.caption||''):stab(c);
        n.set(w,(n.get(w)||0)+1);const id=w+'\u0001'+n.get(w);if(k==='comments'&&v.uses!==undefined){const q=at+id;U.set(q,Math.max(U.get(q)||0,+v.uses||0));delete v.uses}return {id,v}})}};
    t=JSON.parse(JSON.stringify(this.core(t)));for(const s of t.sections||[]){wrap(s,s.id);for(const it of s.items||[])wrap(it,it.id)}return t},
  untag(t,U,late){const un=(o,at)=>{for(const k of this.K)if(Array.isArray(o[k]))o[k]=o[k].map(x=>k==='comments'&&U.has(at+x.id)?{...x.v,uses:U.get(at+x.id)}:x.v)};
    const L=new Map((late.sections||[]).flatMap(s=>(s.items||[]).map(i=>[i.id,i]))),seen=new Set();
    for(const s of t.sections||[]){un(s,s.id);for(const it of s.items||[]){un(it,it.id);
      /* one star per option: the later save's */
      const by=new Map();for(const c of it.comments||[])if(c.def)by.set(c.mg||'',[...(by.get(c.mg||'')||[]),c]);
      const was=new Set(((L.get(it.id)||{}).comments||[]).map(cm).filter(c=>c.def).map(c=>(c.mg||'')+'\u0001'+c.t));
      for(const l of by.values())if(l.length>1){const w=l.filter(c=>was.has((c.mg||'')+'\u0001'+c.t));if(w.length&&w.length<l.length)for(const c of l)if(!w.includes(c))delete c.def}
      /* moved to another section on one side and changed on the other: both are kept, the second under its own id */
      if(seen.has(it.id))it.id=uid();seen.add(it.id)}}return t},
  /* {t, flags} or null when they can't be combined. later: mine was saved last */
  merge(b,mine,theirs,later){if([b,mine,theirs].some(t=>!t||!Array.isArray(t.sections)||this.whole(t)))return null;const U=new Map();
    const B=this.tag(b,new Map()),{res,flags}=merge3(B,this.same(B,this.tag(mine,U),U),this.same(B,this.tag(theirs,U),U),later),L=later?mine:theirs;
    const t=this.untag(res,U,L);t.updatedAt=Math.max(+mine.updatedAt||0,+theirs.updatedAt||0);if(L._by)t._by={...L._by,t:byAt(L)};return {t,flags}},
  /* the copy that lost goes to Recently deleted under a name and id of its own, so bringing it back replaces nothing. The newest 3 per template. */
  async keep(t){if(!DB.db)return;const id=t.id+'-v'+(t._u||1),rec={...t,id,name:(t.name||'Template')+' (older copy)'};delete rec._base;delete rec._u;
    await DB.run('bin','readwrite',o=>o.put({id:'templates/'+id,s:'templates',rid:id,t:Date.now(),by:'merge',rec}));
    const l=(await BIN.all()).filter(r=>r.by==='merge'&&r.id.startsWith('templates/'+t.id+'-v')).sort((x,y)=>y.t-x.t);for(const r of l.slice(3))await BIN.drop(r.id)},
  /* How often a comment was picked is kept on this device and goes to Google with the next real change (USES), so the higher count of the two stays */
  keepUses(cur,rec){if(!cur||!Array.isArray(rec.sections))return rec;const M=new Map();for(const s of cur.sections||[])for(const it of s.items||[])for(const c of it.comments||[])if(c&&c.uses)M.set(it.id+'\u0001'+(c.mg||'')+'\u0001'+c.t,c.uses);
    if(M.size)for(const s of rec.sections)for(const it of s.items||[])if(Array.isArray(it.comments))it.comments=it.comments.map(c=>{if(!c||typeof c!=='object')return c;const u=M.get(it.id+'\u0001'+(c.mg||'')+'\u0001'+c.t);return u>(c.uses||0)?{...c,uses:u}:c});return rec},
  remember(t){this.old.set(t.id+'/'+t._u,t);while(this.old.size>12)this.old.delete(this.old.keys().next().value)},
  /* A copy from Google, read and written in one step so a save can't slip in between. Returns true when this device now has something to send. */
  async pull(id,rec,ru){const B=await DB.get('settings','_tb-'+id);let lost=null,send=false,took=false,mix=false;rec={...rec,_u:ru};delete rec._base;
    await OM.tx('templates',id,cur=>{const take=()=>{took=true;return {...this.keepUses(cur,rec),_base:ru}};if(!cur)return take();
      const cu=Sync.stamp(cur),a=this.agreed(B,cur);if(cu===ru)return cur;if(ru===a){send=true;return cur}
      this.remember(cur);if(cu===a)return take();
      if(a===undefined){lost=cur;return take()}
      const m=B&&this.merge(B.d,cur,rec,cu>ru);
      if(!m){if(cu>ru){lost=rec;send=true;return {...cur,_base:ru}}lost=cur;return take()}
      if(m.flags.length)lost=cu>ru?rec:cur;if(meq(this.core(m.t),this.core(rec)))return take();
      send=took=mix=true;return {...m.t,_u:Math.max(Date.now(),cu+1,ru+1),_base:ru}});
    if(lost)await this.keep(lost);if(mix&&lost)Sync.tplLost=(Sync.tplLost||0)+1;await this.setBase(id,ru,rec);if(mix)Sync.tplMix=(Sync.tplMix||0)+1;if(took)Sync.changed.add('templates');return send},
  /* The open editor holds an older copy than what is stored: bring the other device's changes in before saving. Returns true when it did. */
  async fresh(t){const now=await DB.get('templates',t.id);if(!now||!t._u||now._u===t._u)return false;const b=this.old.get(t.id+'/'+t._u);if(!b)return false;
    const m=this.merge(b,t,now,true);if(!m||m.flags.length)await this.keep(now);if(!m)return false;
    OM.into(t,{...m.t,_u:now._u,_base:now._base});return true},
  /* said when a template is saved while the Google sign-in has run out: nothing is sent until it is renewed */
  held:()=>!EMBEDDED&&OG.on()&&Sync.on()&&navigator.onLine&&!OG.token()&&!STAY.ready()
};

/* ---------- How often each comment is picked ("Most used first") ----------
   A pick used to save the whole template (2 MB) and send it to Google, only for this number. Now the open inspection counts at once, and the
   template gets the counts a little later, all together, without counting as a change to send. They go along with the next real change. */
const USES={q:new Map(),t:null,
  add(it,c){c.uses=(c.uses||0)+1;if(!S.insp||S.insp.test)return;const n=S.insp.templateName,s=secOfItem(it),k=[n,it.from||s.name,it.name,c.t].join('\u0001'),o=this.q.get(k);
    if(o)o.n++;else this.q.set(k,{n:1,name:n,sec:it.from?[it.from,it.from]:[s.name,baseName(s)],item:it.from?[itemBase(it),it.name]:[it.name,itemBase(it)],t:c.t,mg:c.mg||'',it});clearTimeout(this.t);this.t=setTimeout(()=>this.flush(),20000)},
  async flush(){clearTimeout(this.t);if(!this.q.size)return;const L=[...this.q.values()];this.q.clear();
    try{const T=await DB.view('templates');for(const name of new Set(L.map(x=>x.name))){const v=T.find(x=>x.name===name);if(!v||v.locked)continue;
      const put=t=>{for(const x of L.filter(x=>x.name===name)){const at=(L,N)=>(L||[]).find(y=>y.name===N[0])||(L||[]).find(y=>y.name===N[1]),s=at(t.sections,x.sec),ti=s&&at(s.items,x.item);if(!ti)continue;
          const y=ti,tw=(y.comments||[]).map((c,i)=>[cm(c),i]).filter(([c])=>c.t===x.t),mg=tw.length>1?rowMg(x.it,y,x.mg):'',h=tw.length>1?tw.find(([c])=>(c.mg||'')===mg)||tw.find(([c])=>c.mg&&mg&&mgVal0(c.mg)===mgVal0(mg)):tw[0];if(h)y.comments[h[1]]={...h[0],uses:(h[0].uses||0)+x.n}}return t};
      if(DB.db)await OM.tx('templates',v.id,cur=>cur?{...put(cur)}:cur);else await DB.put('templates',put(await DB.get('templates',v.id)),true)}}catch(e){console.warn('use counts',e)}}};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')USES.flush()});
