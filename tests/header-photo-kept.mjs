// A photo in a header spot always prints: in a section laid out as a table, and when the template has its own picture in that spot.
// Checks the PDF, Proofread & edit and Word.   Run: node build-beta.mjs && node tests/header-photo-kept.mjs   (SHOTS=<folder> also saves screenshots)
import {start} from './_app.mjs';
const {open,ok,done}=await start();
for(const size of ['phone','tablet','pc']){const p=await open(size),T=p.T,N=size+': ';
  await T(`(async()=>{const c=document.createElement('canvas');c.width=1280;c.height=960;const g=c.getContext('2d');for(const n of [0,1,2,3,4,5,6,7]){g.fillStyle='hsl('+n*45+' 45% 45%)';g.fillRect(0,0,1280,960);g.fillStyle='#fff';g.font='bold 500px sans-serif';g.fillText(n||'T',460,660);await DB.put('photos',{id:n?'hk'+n:'ref-hk',blob:await new Promise(r=>c.toBlob(r,'image/jpeg',.8)),inspectionId:'demo-insp-2'})}
    window.__set=async(table,tplR,own)=>{const i=await DB.get('inspections','demo-insp-2'),t=(await DB.all('templates')).find(x=>x.name===i.templateName),s=i.sections[0],ts=t.sections.find(x=>x.name===baseName(s));
      i.sections=[s];s.refs=[];delete i.cover;s.items.forEach(it=>{it.photos=[]});s.photos=['hk2','hk3','hk4','hk5','hk6','hk7',...(own?[]:['hk1'])];delete s.hpL;delete s.hphoto;s.hpR='hk1';ts.table=table;if(tplR)ts.hpR='ref-hk';else delete ts.hpR;await DB.put('templates',t);await DB.put('inspections',i);S.insp=i;
      const D=await designOf(i),ids=()=>[...document.querySelectorAll('#pfsheet img')].map(m=>pidOfURL(m.getAttribute('src'))).filter(x=>/^hk/.test(x)).sort().join(),h=document.createElement('div');h.innerHTML=(await pdfHTML(i)).html;
      const pdf=[...h.querySelectorAll('img')].map(m=>pidOfURL(m.getAttribute('src'))).filter(x=>/^hk/.test(x)).sort().join();S.stack=[{view:'home',sec:0},{view:'insp',sec:0}];S.view='proof';await render();const proof=ids();
      const was=saveBlob;saveBlob=async()=>{};await loadDocx();const IR=docx.ImageRun;let n=0;try{docx.ImageRun=class extends IR{constructor(o){super(o);n++}};await exportWord(i)}catch(e){n='error '+e.message}finally{docx.ImageRun=IR;saveBlob=was}
      return {pdf,proof,word:n,tbl:isTbl(s,D)}}})()`);
  const all='hk1,hk2,hk3,hk4,hk5,hk6,hk7';
  for(const [name,a] of [['table section',[1,0,1]],['table section, a section photo moved to Top Right',[1,0,0]],['the template has its own picture there',[0,1,1]]]){
    const r=await T(`__set(${a.join()})`),i=JSON.stringify(r);ok(r.tbl===!!a[0]&&r.pdf===all,N+name+': the PDF has all 7 photos once',i);ok(r.proof===all,N+name+': Proofread & edit has them too',i);ok(r.word===7+a[1],N+name+': Word has them too',r.word);
    if(name==='table section'){await p.waitForFunction(()=>!document.getElementById('pfwait'));await p.shot('table-header-photo','#pfsheet [data-sid] .rband')}}
  await p.context().close()}
await done();
