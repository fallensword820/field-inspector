/* ---------- Clients & agents sorted by last name (Jacob 2026-12-27) ----------
   Names are kept as one text, typed any way (04m-first-last-name.js shows it in two boxes): this only works out which word to sort by. Nothing on the record changes.
   "John & Mary Smith", "Smith, John", "Dr. John Smith Jr." and "John Smith & Mary Jones" all sort under Smith. "Dick Van Dyke" sorts under Van Dyke.
   Companies, trusts and estates sort by their first word ("The" doesn't count). */
const NSORT={
  co:/^(llc|llp|lp|inc|corp|corporation|co|company|ltd|pllc|realty|realtors|realtor|homes|properties|property|group|trust|estate|builders|construction|investments|investors|rentals|management|holdings|partners|associates|enterprises|services|ministries|foundation|association|hoa|sons|team|family)$/,
  tail:/^(jr|sr|ii|iii|iv|md|phd|dds|esq|cpa|gri|abr|crs)$/,
  title:/^(mr|mrs|ms|miss|dr|rev|pastor)$/,
  pre:/^(van|von|de|del|della|der|den|di|da|la|le|du|dos|st|ter|ten)$/,
  k:w=>w.toLowerCase().replace(/[^\p{L}\p{N}]/gu,''),
  /* the word (or words) to sort by */
  last(name,raw){const h=raw?'':FLN.hint(name);if(h)return h;/* the last name typed in its own box */
    const s=String(name||'').replace(/\([^)]*\)/g,' ').replace(/\s+/g,' ').trim(),all=s.split(' ').filter(w=>this.k(w));if(!all.length)return '';
    if(/^\d/.test(s)||all.some((w,i)=>i&&this.co.test(this.k(w))&&!(this.k(w)==='realtor'&&/,/.test(all[i-1]))))return all.slice(all.length>1&&this.k(all[0])==='the'?1:0).join(' ');
    /* one person's words, without Mr/Dr in front and Jr/III behind */
    const clean=t=>{const w=t.trim().split(' ').filter(x=>this.k(x));while(w.length>1&&this.title.test(this.k(w[0])))w.shift();if(w.length===1&&this.title.test(this.k(w[0])))return [];while(w.length>1&&this.tail.test(this.k(w[w.length-1])))w.pop();return w};
    const ppl=s.split(/\s*(?:&|\+|\/|;|\sand\s)\s*/i).filter(x=>x.trim());
    for(const [i,p] of ppl.entries()){
      const [a,...rest]=p.split(','),w=clean(a),after=clean(rest.join(' '));if(!w.length)continue;
      /* "Smith, John": the last name is typed first */
      if(after.length&&!this.tail.test(this.k(after[0]))&&this.k(after[0])!=='realtor'&&(w.length===1||this.pre.test(this.k(w[0]))))return w.join(' ');
      /* only a first name (or first name and initial): the last name comes with the next person */
      if((w.length===1||this.k(w[w.length-1]).length===1)&&i<ppl.length-1)continue;
      let n=w.length-1;while(n>1&&this.pre.test(this.k(w[n-1])))n--;
      return w.slice(n).join(' ')}
    return clean(s.replace(/,/g,' ')).pop()||s},
  cmp:new Intl.Collator('en',{sensitivity:'base',numeric:true,ignorePunctuation:true}).compare,
  /* sorts a list of clients or agents: by last name, then by the whole name; people with no name go last */
  by(list,how){const m=new Map(list.map(x=>[x,{l:how==='last'?this.last(x.name):'',n:String(x.name||'').trim()}]));
    return list.sort((a,b)=>{const A=m.get(a),B=m.get(b);return !A.n-!B.n||this.cmp(A.l,B.l)||this.cmp(A.n,B.n)})},
  /* Clients: last name unless this device was switched to first name */
  get(){try{return localStorage.getItem('fi_clisort')==='name'?'name':'last'}catch(e){return 'last'}},
  set(v){try{localStorage.setItem('fi_clisort',v)}catch(e){}}
};
