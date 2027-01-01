/* ---------- Fonts (Jacob 2027-01-01: "across all text editors give me more font options") ----------
   One list for every font picker. STD fonts come with Windows and Word. The others are files of the app (vendor/fonts, regular and bold, open licenses), so they
   look the same on every device and with no signal; the PDF gets them from the page and the Word file carries the ones it uses inside (word()).
   To add a font: put <file>-400.ttf and <file>-700.ttf in vendor/fonts and add a line to OWN. The build and the service worker pick the files up by themselves. */
const FNT={
  STD:['Calibri','Arial','Cambria','Georgia','Times New Roman','Verdana','Tahoma'],
  OWN:[['Clean and modern',['Inter','Montserrat','Nunito','Open Sans','Poppins','Roboto','Work Sans']],['Narrow',['Oswald','Roboto Condensed']],
    ['Classic',['Bitter','Cormorant Garamond','Crimson Pro','EB Garamond','Noto Serif','Roboto Slab']],['Typewriter and handwriting',['Caveat','Comic Neue','Courier Prime','Kalam']]],
  names(){return this._n||(this._n=this.OWN.flatMap(g=>g[1]))},
  url:(f,w)=>`vendor/fonts/${f.toLowerCase().replace(/ /g,'-')}-${w}.ttf`,
  css(){return this.names().flatMap(f=>[400,700].map(w=>`@font-face{font-family:'${f}';font-weight:${w};font-display:swap;src:url(${this.url(f,w)}) format('truetype')}`)).join('')},
  groups(){return [['Standard',this.STD],...this.OWN]},
  /* <option>s for a font list: top = the first line(s), skip = standard fonts left out */
  opts(top,cur='',skip=[]){return top+this.groups().map(([l,F])=>`<optgroup label="${esc(l)}">${F.filter(f=>!skip.includes(f)).map(f=>`<option value="${f}" style="font-family:'${f}'" ${f===cur?'selected':''}>${f}</option>`).join('')}</optgroup>`).join('')},
  /* Buttons, each in its own font (style box). The added fonts wait behind "More fonts" so the box stays short; they are open when one of them is in use. */
  btns(cur){const b=f=>`<button type="button" class="hlbtn" data-font="${f}" style="${f?`font-family:'${f}',sans-serif`:''}">${f||'Report default'}</button>`;
    return `<div class="muted">Font</div><div class="swrow">${['',...this.STD].map(b).join('')}</div><details class="morefonts" ${this.names().includes(cur)?'open':''}><summary>More fonts (${this.names().length})</summary>${this.OWN.map(([l,F])=>`<div class="muted" style="font-size:12.5px;margin:6px 0 4px">${l}</div><div class="swrow">${F.map(b).join('')}</div>`).join('')}</details>`},
  ok:new Set(),
  /* Loads the app's fonts that are named in a text (an inspection, a page), so measuring and printing don't start with a stand-in letter. Never waits longer than 5 seconds. */
  async need(txt){const L=this.names().filter(f=>!this.ok.has(f)&&txt.includes(f));if(!L.length||!document.fonts)return;let t;
    await Promise.race([Promise.all(L.map(f=>Promise.all([400,700].map(w=>document.fonts.load(`${w} 16px '${f}'`))).then(r=>{if(r.every(x=>x.length))this.ok.add(f)}).catch(()=>{}))),new Promise(r=>{t=setTimeout(r,5000)})]);clearTimeout(t)},
  /* Word: puts the fonts a document uses inside the file, so Word shows them on a PC that doesn't have them. The Word builder itself can only add regular letters, so the font list is written here. */
  async word(doc){const used=new Set(),seen=new Set(),N=this.names(),walk=x=>{if(typeof x==='string'){if(N.includes(x))used.add(x);return}if(!x||typeof x!=='object'||seen.has(x)||ArrayBuffer.isView(x)||x instanceof ArrayBuffer)return;seen.add(x);for(const v of Array.isArray(x)?x:Object.values(x))walk(v)};
    walk([doc.documentWrapper,doc.headers,doc.footers]);if(!used.size)return doc;
    const F=[],X=[];let miss=0;
    for(const f of [...used]){const e=[];for(const [w,tag] of [[400,'w:embedRegular'],[700,'w:embedBold']])try{const c=new AbortController(),t=setTimeout(()=>c.abort(),8000);let b;try{const r=await fetch(this.url(f,w),{signal:c.signal});if(!r.ok)throw 0;b=new Uint8Array(await r.arrayBuffer())}finally{clearTimeout(t)}
        F.push({name:f.replace(/ /g,'')+w,data:b});e.push([tag,F.length])}catch(x){miss++}
      X.push([f,e])}
    if(miss)toast('A font is not saved on this device yet, so Word may show another one. Open the app once on Wi-Fi.');
    if(!F.length)return doc;
    const W=doc.fontWrapper=new doc.fontWrapper.constructor(F),K=W.fontOptionsWithKey,v=(k,s)=>({[k]:{_attr:{'w:val':s}}});
    const xml={'w:fonts':[{_attr:{'xmlns:w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main','xmlns:r':'http://schemas.openxmlformats.org/officeDocument/2006/relationships'}},
      ...X.map(([f,e])=>({'w:font':[{_attr:{'w:name':f}},v('w:charset','00'),v('w:family','auto'),v('w:pitch','variable'),...e.map(([tag,n])=>({[tag]:{_attr:{'r:id':'rId'+n,'w:fontKey':`{${K[n-1].fontKey.toUpperCase()}}`}}}))]}))]};
    W.fontTable={prepForXml:()=>xml};
    /* Word keeps the fonts when Jacob saves the file again */
    const R=doc.settings.root,at=R.findIndex(x=>x&&x.rootKey==='w:displayBackgroundShape');R.splice(at<0?1:at+1,0,{'w:embedTrueTypeFonts':{}});
    return doc}
};
{const s=document.createElement('style');s.id='fntcss';s.textContent=FNT.css();document.head.append(s)}
