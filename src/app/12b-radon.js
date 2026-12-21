/* ---------- Radon test (Jacob 2026-12-21) ----------
   A radon inspection (template with design.radon) opens as the Radon screen, the way a WDI inspection opens as the NPMA-33 screen.
   1. Upload the continuous radon monitor's PDF (SunRADON OneRADON layout and similar). pdf.js (vendor/, works offline) reads it:
      the chart (the biggest picture on the chart page, cropped from a sharp render), EPA average, overall average, pass/fail,
      indoor temperature of the first and last hourly reading, serial number, and the test's start and stop.
   2. The rest of report page 2 (occupancy, foundation, test location, weather, closed building conditions, mitigation, notes) is tap buttons.
      The button lists are company-wide (REP.radon.opts) and sync to every device; "Change buttons" adds or removes them.
   3. Report: flow block 'radon' = page 2 (chart, EPA average, EPA risk scale, test conditions), then the radon information pages.
      Those pages are pictures (REP.radon.pages, ref photos so they sync) loaded once from a PDF, e.g. pages 3-12 of an old report;
      the old program's page header and footer are trimmed off so the app's own header and page numbers are used.
   insp.radon={pdf,pdfName,chart,epa,avg,result,start,stop,dur,unit,t0,t1,tmin,tmax,tavg,rows,occ,found,loc,w0,o0,w1,o1,cb0,cb1,mit,notes} */
const RN={
  F:[{k:'occ',l:'Occupancy',o:'occ'},{k:'found',l:'Foundation',o:'found'},{k:'loc',l:'Test location',o:'loc'},
     {k:'unit',l:'Unit #',num:1,from:'serial number in the PDF'},
     {k:'t0',l:'Indoor temp at drop off',num:1,from:'first reading in the PDF',o:'itemp',noPdf:1},{k:'t1',l:'Indoor temp at pick up',num:1,from:'last reading in the PDF',o:'itemp',noPdf:1},
     {k:'w0',l:'Weather at drop off',o:'w'},{k:'o0',l:'Outdoor temp at drop off',num:1,o:'otemp'},
     {k:'w1',l:'Weather at pick up',o:'w'},{k:'o1',l:'Outdoor temp at pick up',num:1,o:'otemp'},
     {k:'cb0',l:'Closed building conditions at drop off',o:'cb'},{k:'cb1',l:'Closed building conditions at pick up',o:'cb'},
     {k:'mit',l:'Mitigation system',o:'mit',big:1},{k:'notes',l:'Notes',o:'notes',big:1}],
  OPTS0:{occ:['Vacant','Occupied'],found:['Basement','Crawlspace','Slab','Concrete Block','Poured Concrete','Basement & Crawlspace'],loc:['Basement','First Floor','Lower Level','Crawlspace'],
    itemp:['60','62','64','65','66','67','68','69','70','72','74'],w:['Sunny','Partly Cloudy','Cloudy','Rain','Snow','Windy'],otemp:[],cb:['Yes','No'],
    mit:['There was not a mitigation system installed in the home.','There was a mitigation system installed in the home. The fan was operating at the time of the test.','There was a mitigation system installed in the home. The fan was not operating at the time of the test.'],
    notes:['The radon monitor was moved during the test.','The home was occupied during the test.']},
  names:new Set(),
  cfg(){REP.radon=REP.radon||{};const c=REP.radon;c.opts=c.opts||{};for(const k in RN.OPTS0)if(!Array.isArray(c.opts[k]))c.opts[k]=[...RN.OPTS0[k]];c.pages=c.pages||[];return c},
  async refresh(){try{RN.names=new Set((await DB.all('templates')).filter(t=>t.design&&t.design.radon).map(t=>t.name))}catch(e){}},
  is:i=>!!i&&!i.kind&&(!!i.radon||RN.names.has(i.templateName)),
  r(i){return i.radon=i.radon||{}},
  /* Text of every page as items {s,x,y} (y from the top) and lines {y,t} */
  async pages(pdf){const out=[];for(let n=1;n<=pdf.numPages;n++){const pg=await pdf.getPage(n),vp=pg.getViewport({scale:1}),tc=await pg.getTextContent();
      const items=tc.items.filter(x=>x.str&&x.str.trim()).map(x=>({s:x.str.trim(),x:x.transform[4],y:vp.height-x.transform[5],h:Math.abs(x.transform[3])||x.height||8}));
      const lines=[];for(const it of [...items].sort((a,b)=>a.y-b.y||a.x-b.x)){let l=lines.find(l=>Math.abs(l.y-it.y)<3);if(!l)lines.push(l={y:it.y,a:[]});l.a.push(it)}
      for(const l of lines){l.a.sort((a,b)=>a.x-b.x);l.t=l.a.map(x=>x.s).join(' ').replace(/\s+/g,' ')}
      out.push({n,pg,vp,items,lines})}return out},
  /* The value printed under a label (EPA Average: / 2.3 pCi/l) or right after it on the same line */
  under(P,lab,re){for(const p of P){const L=p.items.find(x=>lab.test(x.s));if(!L)continue;
      const same=L.s.replace(lab,'').trim();if(re.test(same))return same;
      const c=p.items.filter(x=>x!==L&&re.test(x.s)&&((x.y>L.y+2&&x.y<L.y+70)||(Math.abs(x.y-L.y)<3&&x.x>L.x))).sort((a,b)=>(Math.abs(a.x-L.x)+Math.abs(a.y-L.y)*2)-(Math.abs(b.x-L.x)+Math.abs(b.y-L.y)*2))[0];if(c)return c.s}
    return ''},
  /* Box of the biggest picture on a page (PDF units), from the page's drawing steps */
  async bigImage(p){const L=PDFJS,O=L.OPS,ops=await p.pg.getOperatorList();let m=[1,0,0,1,0,0],best=null;const st=[];
    const mul=(a,b)=>[a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];
    const IMG=new Set([O.paintImageXObject,O.paintJpegXObject,O.paintInlineImageXObject,O.paintImageXObjectRepeat].filter(x=>x!=null));
    for(let k=0;k<ops.fnArray.length;k++){const f=ops.fnArray[k],a=ops.argsArray[k];
      if(f===O.save)st.push(m);else if(f===O.restore)m=st.pop()||[1,0,0,1,0,0];else if(f===O.transform)m=mul(m,a);
      else if(f===O.paintFormXObjectBegin&&a&&a[0]){st.push(m);m=mul(m,a[0])}else if(f===O.paintFormXObjectEnd)m=st.pop()||m;
      else if(IMG.has(f)){const xs=[m[4],m[4]+m[0],m[4]+m[2],m[4]+m[0]+m[2]],ys=[m[5],m[5]+m[1],m[5]+m[3],m[5]+m[1]+m[3]];
        const b={x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.min(...ys),y1:Math.max(...ys)};b.area=(b.x1-b.x0)*(b.y1-b.y0);if(!best||b.area>best.area)best=b}}
    return best&&best.area>20000?best:null},
  async renderCrop(p,box,scale=3){const v=p.pg.getViewport({scale}),c=document.createElement('canvas');c.width=Math.round(v.width);c.height=Math.round(v.height);
    const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);await p.pg.render({canvasContext:x,viewport:v}).promise;
    let [ax,ay,bx,by]=v.convertToViewportRectangle([box.x0,box.y0,box.x1,box.y1]);const X=Math.max(0,Math.floor(Math.min(ax,bx))),Y=Math.max(0,Math.floor(Math.min(ay,by))),W=Math.min(c.width-X,Math.ceil(Math.abs(bx-ax))),H=Math.min(c.height-Y,Math.ceil(Math.abs(by-ay)));
    const o=document.createElement('canvas');o.width=W;o.height=H;o.getContext('2d').drawImage(c,X,Y,W,H,0,0,W,H);return new Promise(r=>o.toBlob(r,'image/jpeg',.9))},
  /* No picture found: draw the chart from the hourly readings */
  async drawChart(rows){const W=1600,H=900,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);
    const L=110,R=40,T=40,B=110,max=Math.max(5,Math.ceil(Math.max(...rows.map(r=>r.rn))+.5)),px=i=>L+(W-L-R)*i/Math.max(1,rows.length-1),py=v=>T+(H-T-B)*(1-v/max);
    x.strokeStyle='#ddd';x.fillStyle='#555';x.font='26px sans-serif';x.lineWidth=1;for(let v=0;v<=max;v++){x.beginPath();x.moveTo(L,py(v));x.lineTo(W-R,py(v));x.stroke();x.fillText(v.toFixed(1),30,py(v)+9)}
    x.strokeStyle='#d32f2f';x.lineWidth=4;x.beginPath();x.moveTo(L,py(4));x.lineTo(W-R,py(4));x.stroke();
    x.strokeStyle='#1b6e2c';x.lineWidth=4;x.beginPath();rows.forEach((r,i)=>i?x.lineTo(px(i),py(r.rn)):x.moveTo(px(i),py(r.rn)));x.stroke();
    x.fillStyle='#555';const step=Math.max(1,Math.round(rows.length/6));rows.forEach((r,i)=>{if(i%step)return;x.fillText(r.time,px(i)-50,H-B+40)});
    x.fillStyle='#1b6e2c';x.fillRect(L,H-40,28,8);x.fillStyle='#333';x.fillText('Radon (pCi/L)',L+38,H-28);x.fillStyle='#d32f2f';x.fillRect(L+260,H-40,28,8);x.fillStyle='#333';x.fillText('Action level 4.0',L+298,H-28);
    return new Promise(r=>c.toBlob(r,'image/jpeg',.9))},
  /* Everything the app can take from the monitor's PDF */
  async read(blob){const Lib=await loadPdfJs(),pdf=await Lib.getDocument({data:await blob.arrayBuffer()}).promise,P=await RN.pages(pdf),all=P.flatMap(p=>p.lines.map(l=>l.t)).join('\n'),o={};
    const num=s=>{const m=String(s||'').match(/-?\d+(\.\d+)?/);return m?m[0]:''};
    o.epa=num(RN.under(P,/^EPA Average:?/i,/^-?\d+(\.\d+)?\s*pCi/i)||(all.match(/EPA Average:?\s*(-?\d+(\.\d+)?)/i)||[])[1]);
    o.avg=num(RN.under(P,/^Overall Average:?/i,/^-?\d+(\.\d+)?\s*pCi/i)||(all.match(/Overall Average:?\s*(-?\d+(\.\d+)?)/i)||[])[1]);
    o.result=((all.match(/Test Result:\s*(Pass|Fail)/i)||[])[1]||'');
    o.unit=RN.under(P,/^Serial (Number|No\.?|#):?/i,/^[A-Z0-9-]{4,}$/i);o.model=RN.under(P,/^Model (Number|No\.?|#):?/i,/^[A-Z0-9-]{2,}$/i);
    const ymd=s=>{const m=String(s||'').match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);if(!m)return '';const y=m[3].length===2?'20'+m[3]:m[3];return `${y}-${m[1].padStart(2,'0')}-${m[2].padStart(2,'0')}`};
    o.cal=ymd(RN.under(P,/^Last Calibration:?/i,/^\d{1,2}\/\d{1,2}\/\d{2,4}$/));o.calDue=ymd(RN.under(P,/^Next Calibration:?/i,/^\d{1,2}\/\d{1,2}\/\d{2,4}$/));
    /* Test summary: start and stop date and time, duration */
    const p1=P[0],ds=p1?p1.items.filter(x=>/^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(x.s)&&!/Calibration/i.test(x.s)):[];
    const sum=p1&&p1.items.find(x=>/^(Test Summary|CRM Location):?/i.test(x.s));
    if(sum){const near=p1.items.filter(x=>x.y>sum.y-2&&x.y<sum.y+50),d=near.filter(x=>/^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(x.s)).sort((a,b)=>a.x-b.x),t=near.filter(x=>/^\d{1,2}:\d{2}\s*[AP]M$/i.test(x.s)).sort((a,b)=>a.x-b.x),du=near.filter(x=>/^\d+(\.\d+)?\s*(hr|hours?)\b/i.test(x.s)).sort((a,b)=>b.x-a.x)[0];
      if(d[0])o.start=d[0].s+(t[0]?' '+t[0].s:'');if(d[1])o.stop=d[1].s+(t[1]?' '+t[1].s:'');if(du)o.dur=du.s}
    else if(ds.length>=2){o.start=ds[0].s;o.stop=ds[1].s}
    /* Hourly readings: date, time, then the columns named in the table's header (Radon, Temp, Pres, Humidity…). Some monitors record no temperature
       (Jacob 2026-12-21): then the temperatures stay blank and the Radon screen shows tap buttons for them. */
    const hdr=P.flatMap(p=>p.lines).find(l=>/date/i.test(l.t)&&/radon/i.test(l.t)),cols=hdr?hdr.a.map(x=>x.s).filter(x=>!/date|time|flag/i.test(x)):[];
    const ri=Math.max(0,cols.findIndex(x=>/radon/i.test(x))),ti=hdr?cols.findIndex(x=>/temp/i.test(x)):1,tc=ti>=0&&/\(\s*C\s*\)|°\s*C/i.test(cols[ti]||''),rows=[];
    for(const p of P)for(const l of p.lines){const m=l.t.match(/^(\d{1,2}\/\d{1,2}\/\d{2,4})\s+(\d{1,2}:\d{2}\s*[AP]M)\s+(.*)$/i);if(!m)continue;
      const n=(m[3].match(/-?\d+(?:\.\d+)?/g)||[]).map(Number);if(!n.length||n[ri]==null)continue;let t=ti>=0&&n[ti]!=null?n[ti]:null;if(t!=null&&tc)t=t*9/5+32;rows.push({date:m[1],time:m[2],rn:n[ri],t})}
    o.rows=rows.length;const tr=rows.filter(r=>r.t!=null);
    if(tr.length){o.t0=String(Math.round(tr[0].t));o.t1=String(Math.round(tr[tr.length-1].t));const ts=tr.map(r=>r.t);o.tmin=Math.min(...ts).toFixed(1);o.tmax=Math.max(...ts).toFixed(1);o.tavg=(ts.reduce((a,b)=>a+b,0)/ts.length).toFixed(1)}
    /* Chart: the biggest picture on the page titled "...Chart", else on any page; else drawn from the readings */
    let chart=null;const cp=[...P.filter(p=>p.lines.some(l=>/chart/i.test(l.t))),...P];
    for(const p of cp){const b=await RN.bigImage(p);if(b){chart=await RN.renderCrop(p,b);o.chartFrom='pdf';break}}
    if(!chart&&rows.length>2){chart=await RN.drawChart(rows);o.chartFrom='drawn'}
    return {o,chart}},
  async load(file){const i=S.insp;if(!i)return;const R=RN.r(i);toast('Reading the radon report…');
    let res;try{res=await RN.read(file)}catch(e){console.error(e);toast(/offline/.test(e.message)?'The PDF reader is not on this device yet. Open the app once with signal.':'Could not read that PDF: '+e.message);return}
    const {o,chart}=res;
    for(const pid of [R.pdf,R.chart])if(pid)await DB.del('photos',pid).catch(()=>{});
    const pdfId=uid();await DB.put('photos',{id:pdfId,blob:new Blob([await file.arrayBuffer()],{type:'application/pdf'}),inspectionId:i.id});R.pdf=pdfId;R.pdfName=file.name||'radon.pdf';
    R.chart=null;if(chart){const cid=uid();await DB.put('photos',{id:cid,blob:chart,inspectionId:i.id});R.chart=cid}
    for(const k of ['epa','avg','result','start','stop','dur','tmin','tmax','tavg','chartFrom','model','cal','calDue'])R[k]=o[k]||'';
    {const d=RNS.bySerial(o.unit);if(d)R.dev=d.id}if(!R.zip)R.zip=RNS.zip(i);
    if(!o.t0&&R.tPdf){R.t0='';R.t1=''}for(const k of ['unit','t0','t1'])if(o[k])R[k]=o[k];R.tPdf=!!o.t0;
    R.rows=o.rows||0;R.readAt=Date.now();await saveInsp();await rerender();
    const miss=[!o.epa&&'EPA average',!chart&&'chart',!o.t0&&'temperatures'].filter(Boolean);
    toast(miss.length?'Read the PDF, but could not find: '+miss.join(', ')+'. Type it in below.':'Chart, EPA average and temperatures filled in')},
  /* Radon information pages (after page 2): pictures of chosen pages of a PDF, the old program's header and footer trimmed off */
  async pagesFrom(file,from,to){const Lib=await loadPdfJs(),pdf=await Lib.getDocument({data:await file.arrayBuffer()}).promise;from=Math.max(1,from|0);to=Math.min(pdf.numPages,to|0||pdf.numPages);
    const C=RN.cfg(),ids=[],HF=/page\s*\d+\s*of\s*\d+|version\s*\d|©|www\.|\(\d{3}\)\s*\d{3}/i;
    for(let n=from;n<=to;n++){toast(`Adding page ${n-from+1} of ${to-from+1}…`);const pg=await pdf.getPage(n),v1=pg.getViewport({scale:1}),tc=await pg.getTextContent();
      const it=tc.items.filter(x=>x.str&&x.str.trim()).map(x=>({s:x.str,y:v1.height-x.transform[5],h:Math.abs(x.transform[3])||10})),H0=v1.height;
      const lines=[];for(const x of [...it].sort((a,b)=>a.y-b.y)){let l=lines.find(l=>Math.abs(l.y-x.y)<3);if(!l)lines.push(l={y:x.y,h:x.h,a:[]});l.a.push(x.s);l.h=Math.max(l.h,x.h)}
      for(const l of lines)l.t=l.a.join(' ');
      const top=lines.filter(l=>l.y<H0*.1&&(HF.test(l.t)||l.y<H0*.05)),bot=lines.filter(l=>l.y>H0*.88&&(HF.test(l.t)||l.y>H0*.95)),body=lines.filter(l=>!top.includes(l)&&!bot.includes(l));
      let y0=top.length?Math.max(...top.map(x=>x.y))+5:H0*.04,y1=bot.length?Math.min(...bot.map(x=>x.y-x.h))-12:H0*.96;
      if(body.length){if(!top.length)y0=Math.min(y0,Math.min(...body.map(x=>x.y-x.h))-4);if(!bot.length)y1=Math.max(y1,Math.max(...body.map(x=>x.y))+6)}
      const sc=Math.min(3,1700/v1.width),v=pg.getViewport({scale:sc}),c=document.createElement('canvas');c.width=Math.round(v.width);c.height=Math.round(v.height);
      const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);await pg.render({canvasContext:x,viewport:v}).promise;
      const mx=Math.round(v1.width*.05*sc),Y=Math.max(0,Math.round(y0*sc)),H=Math.min(c.height,Math.round(y1*sc))-Y,W=c.width-2*mx;
      const o=document.createElement('canvas');o.width=W;o.height=H;o.getContext('2d').drawImage(c,mx,Y,W,H,0,0,W,H);
      const id='ref-rn-'+uid();await DB.put('photos',{id,blob:await new Promise(r=>o.toBlob(r,'image/jpeg',.85)),ref:true});ids.push(id)}
    for(const pid of C.pages)await DB.del('photos',pid).catch(()=>{});
    C.pages=ids;C.pagesName=`${file.name||'PDF'}, page${from===to?'':'s'} ${from}${from===to?'':'–'+to}`;C.pagesAt=Date.now();saveRepSoon();return ids.length},
  /* Page 2 details in report order: [label, value, full width?] */
  rows(i){const R=i.radon||{},v=k=>String(R[k]==null?'':R[k]).trim(),deg=k=>v(k)?v(k)+'°F':'';
    return [['Occupancy',v('occ')],['Foundation',v('found')],['Test location',v('loc')],['Unit #',v('unit')],...(()=>{const d=RNS.dev(R.dev)||RNS.bySerial(R.unit);return d&&d.cal?[['Monitor',[d.type,'calibrated '+fmtDate(d.cal)].filter(Boolean).join(', ')]]:[]})(),
      ['Indoor temp at drop off',deg('t0')],['Indoor temp at pick up',deg('t1')],['Weather at drop off',[v('w0'),deg('o0')].filter(Boolean).join(', ')],['Weather at pick up',[v('w1'),deg('o1')].filter(Boolean).join(', ')],
      ['Closed building conditions at drop off',v('cb0')],['Closed building conditions at pick up',v('cb1')],
      ...(v('start')?[['Test started',v('start')],['Test ended',v('stop')+(v('dur')?` (${v('dur')})`:'')]]:[]),
      ['Mitigation system',v('mit'),1],['Notes',v('notes'),1]].filter(x=>x[1])},
  SCALE:[['1','2','3','4'],['5','6','7','8'],['9','10','11','12'],['13','14','15','16'],['17','18','19','20']],SCOL:['22A845','FFE600','FFB000','F01A1A','B40D0D'],
  LEG:['4.0 pCi/L: EPA recommended action guideline','1.3 pCi/L: average indoor radon level','0.4 pCi/L: average outdoor radon level'],
  INTRO:'Use the chart below to compare your radon test results with the EPA guideline. The higher a home\u2019s radon level, the greater the health risk to you and your family.'};
/* Page 2 for the PDF report (print screen) */
async function rnPageHTML(insp,D){const R=insp.radon||{},A='#'+D.accent,C=RN.cfg();
  const cells=RN.SCALE.flatMap((g,gi)=>g.map(n=>`<td style="background:#${RN.SCOL[gi]};${+n===Math.max(1,Math.ceil(+R.epa||0))&&R.epa!==''?'outline:3px solid #000;outline-offset:-3px;':''}">${n}</td>`)).join('');
  const det=RN.rows(insp);let rows='',half=[];const flush=()=>{if(!half.length)return;rows+=`<tr>${half.map(([k,v])=>`<th>${esc(k)}</th><td>${esc(v)}</td>`).join('')}${half.length<2?'<th></th><td></td>':''}</tr>`;half=[]};
  for(const r of det){if(r[2]){flush();rows+=`<tr><th>${esc(r[0])}</th><td colspan="3">${esc(r[1])}</td></tr>`}else{half.push(r);if(half.length===2)flush()}}flush();
  let h=`<section class="pbreak rnp">${bandHTML(D.rnTitle||'Radon Test Results',D)}
   ${R.chart?`<div style="text-align:center;font-weight:700;margin:2px 0 4px">Radon Inspection Chart</div><img src="${await photoURL(R.chart)}" alt="Radon chart" style="display:block;width:100%;max-height:3.9in;object-fit:contain;margin:0 auto">`:''}
   ${R.epa!==undefined&&R.epa!==''?`<div style="font-size:20pt;margin:8px 0 2px">EPA Average: <b style="color:#1a56db">${esc(R.epa)} pCi/L</b>${R.result?` <span style="font-size:11pt;color:#5f6b77">(test result: ${esc(R.result)})</span>`:''}</div>`:''}
   <h3 class="ph2" style="color:${A};margin-top:6px">EPA Radon Risk Information</h3><div style="font-size:10pt">${esc(RN.INTRO)}</div>
   <table class="rnscale"><tr>${cells}</tr></table><div class="rnleg">${RN.LEG.map(x=>`<div>&#9650; ${esc(x)}</div>`).join('')}</div>
   <table class="pkv pkv4 rnkv">${rows}</table></section>`;
  for(const pid of C.pages)h+=`<section class="pbreak"><img src="${await photoURL(pid)}" alt="Radon information" style="display:block;width:100%;max-height:9.3in;object-fit:contain;margin:0 auto"></section>`;
  return h}
/* ---------- The Radon screen ---------- */
function rnChips(i,F){const C=RN.cfg(),L=C.opts[F.o]||[],ed=S.rnEdit,cur=String((i.radon||{})[F.k]||'');
  if(!F.o)return '';if(F.noPdf&&(i.radon||{}).tPdf&&!ed)return '';
  return `<div class="qchips" role="group" aria-label="${esc(F.l)}">${L.map((o,k)=>`<button type="button" class="qchip${!ed&&cur===o?' on':''}" data-rna="${ed?'odel':'pick'}" data-k="${F.k}" data-ix="${k}" aria-pressed="${!ed&&cur===o}">${esc(o)}${ed?' &times;':''}</button>`).join('')}
    ${ed?`<button type="button" class="qchip add" data-rna="oadd" data-k="${F.k}" aria-label="Add a button to ${esc(F.l)}">+ Add</button>`:''}</div>
    ${S.rnAdd===F.k?`<div class="row" style="gap:6px"><input type="text" id="rnnew" class="grow" placeholder="New button" aria-label="New button for ${esc(F.l)}"><button type="button" class="btn small primary" data-rna="osave" data-k="${F.k}">Add</button><button type="button" class="btn small" data-rna="ocancel">Cancel</button></div>`:''}`}
async function vRadon(){const i=S.insp,R=RN.r(i),C=RN.cfg();
  const chart=R.chart?await photoURL(R.chart):'';
  const field=F=>`<label class="f">${esc(F.l)}${F.noPdf&&R.pdf&&!R.tPdf?' <span class="pill warn">Not in this PDF: tap or type</span>':''}${F.big?`<textarea data-rnv="${F.k}" rows="2" placeholder="Blank">${esc(R[F.k]||'')}</textarea>`:`<input type="text" data-rnv="${F.k}" value="${esc(R[F.k]||'')}" ${F.num?'inputmode="decimal"':''} placeholder="${F.noPdf&&R.pdf&&!R.tPdf?'Tap a button or type':F.from?'From the '+esc(F.from):'Blank'}">`}</label>${rnChips(i,F)}`;
  const pick=`<input type="file" id="rnfile" data-rnfile accept=".pdf,application/pdf" hidden>`;
  return topbar('Radon test',[i.info.address,i.info.client].filter(Boolean).join(' · '))+`<main class="rnmain">
   <button class="li" data-a="info"><div class="grow"><div class="t">Property, client &amp; cover photo</div><div class="muted">${esc([i.info.client,fmtDate(i.info.date),i.cover?'Cover photo set':'No cover photo yet'].filter(Boolean).join(' · '))}</div></div>${i.cover?'<span class="pill ok">Photo</span>':'<span class="pill warn">No photo</span>'}</button>
   <div class="card"><b>1. Radon monitor report (PDF)</b>
    ${R.pdf?`<div class="row" style="gap:8px;align-items:center"><span class="grow" style="min-width:0;overflow-wrap:anywhere">&#128196; ${esc(R.pdfName||'radon.pdf')}<br><span class="muted">${R.rows?R.rows+' hourly readings':''}${R.start?` · ${esc(R.start)} to ${esc(R.stop)}`:''}</span></span><button type="button" class="btn small" data-rna="open">Open</button></div>
      ${chart?`<img src="${chart}" alt="Radon chart from the PDF" style="width:100%;border:1px solid var(--line);border-radius:8px;background:#fff">${R.chartFrom==='drawn'?'<div class="muted">No chart picture in this PDF, so the app drew one from the hourly readings.</div>':''}`:'<div class="banner">No chart found in this PDF.</div>'}
      <div class="rnstats"><div><span class="muted">EPA average</span><b>${esc(R.epa||'?')}</b><span class="muted">pCi/L</span></div><div><span class="muted">Result</span><b style="color:${/fail/i.test(R.result)?'var(--bad)':'var(--ok,#2e7d4f)'}">${esc(R.result||'?')}</b></div><div><span class="muted">Indoor temp</span><b>${esc(R.t0||'?')}&deg; &rarr; ${esc(R.t1||'?')}&deg;</b><span class="muted">${R.tmin?`low ${esc(R.tmin)}, high ${esc(R.tmax)}`:''}</span></div></div>
      <label class="btn" for="rnfile" style="text-align:center">Replace with another PDF</label>`
    :`<div class="muted">Pick the PDF the radon monitor's software made (like 202612121440.pdf). The app takes the chart, EPA average, serial number and the indoor temperature at the start and end. Works without signal.</div>
      <label class="btn primary" for="rnfile" style="text-align:center">&#128196; Choose the monitor's PDF</label>`}${pick}
    <label class="f">EPA average (pCi/L)<input type="text" data-rnv="epa" inputmode="decimal" value="${esc(R.epa||'')}" placeholder="From the PDF"></label></div>
   ${rnDevCard(i,R)}
   <div class="card"><div class="row" style="align-items:center;gap:8px"><b class="grow">2. Test conditions</b><button type="button" class="btn small${S.rnEdit?' primary':''}" data-rna="edit">${S.rnEdit?'Done changing buttons':'Change buttons'}</button></div>
    <div class="muted">${S.rnEdit?'Tap &times; to remove a button, + Add to add one. The buttons are the same for every radon test and every device.':'Tap a button or type. Temperatures and unit # come from the PDF; change them if needed.'}</div>
    ${RN.F.map(field).join('')}</div>
   ${rnStateCard(i,R)}
   <div class="card"><b>4. Radon information pages (after page 2)</b>
    <div class="muted">${C.pages.length?`${C.pages.length} page${C.pages.length>1?'s':''} from ${esc(C.pagesName||'a PDF')}. Every radon report uses them.`:'The EPA information that follows page 2. Load it once from a PDF, like pages 3 to 12 of an old radon report; every radon report and device then uses it. The old page header and footer are trimmed off.'}</div>
    <label class="btn" for="rnpages" style="text-align:center">${C.pages.length?'Replace these pages':'Load pages from a PDF'}</label><input type="file" id="rnpages" data-rnpages accept=".pdf,application/pdf" hidden>
    ${C.pages.length?'<button type="button" class="btn small danger" data-rna="pgdel" style="align-self:flex-start">Remove these pages</button>':''}</div>
   <div class="row"><button class="btn primary grow" data-a="word">Word report</button>${EMBEDDED?'':'<button class="btn primary grow" data-a="pdf">PDF report</button>'}</div>
   <button class="btn block" data-a="agree">Pre-inspection agreement${i.agreement&&i.agreement.signedAt?' (signed)':''}</button>
   <button class="btn block" data-rna="full">Show the full inspection screen</button>
   <button class="btn danger" data-a="delinsp">Delete inspection</button></main>`}
$app.addEventListener('click',async e=>{const b=e.target.closest('[data-rna]');if(!b)return;const a=b.dataset.rna,i=S.insp;
  if(a==='devset'){S.mg='reports';go('menu');setTimeout(()=>{const q=document.getElementById('mgq');if(q){q.value='radon';q.dispatchEvent(new Event('input',{bubbles:true}))}},250);return}
  if(a==='devdis'){const X=RNS.dis();for(const d of RNS.devs()){const st=RNS.st(d);if(st.k>0){X[d.id]=st.k;X[d.id+':due']=d.due}}localSet('rndis',JSON.stringify(X));await rerender();toast('Reminder hidden on this device');return}
  if(a==='devmail'){const d=RNS.dev(b.dataset.id);if(!d)return;d.mailed=today();saveRepSoon();await rerender();toast(`${RNS.label(d)} mailed off. Out of service until it's back.`);return}
  if(a==='devback'){const d=RNS.dev(b.dataset.id);if(!d)return;delete d.mailed;const x=new Date();d.cal=today();x.setFullYear(x.getFullYear()+1);d.due=ymd(x);S.rnDevEd=d.id;saveRepSoon();await rerender();toast('Back in service. Check the new calibration dates (from its certificate).');return}
  if(a==='deved'){S.rnDevEd=b.dataset.id;await rerender();return}
  if(a==='devadd'){const id='rd-'+uid();S.rnDevEd=id;RNS.devs().push({id,type:'',serial:'',cal:'',due:''});saveRepSoon();await rerender();return}
  if(a==='devdel'){const d=RNS.devs()[+b.dataset.ix];if(!(await ask(`Delete ${RNS.label(d)} from your radon monitors?`,'Delete')))return;RNS.devs().splice(+b.dataset.ix,1);saveRepSoon();await rerender();return}
  if(a==='annual'){await RNS.annual(+(document.getElementById('rnyear')||{}).value||new Date().getFullYear());return}
  if(!i)return;const C=RN.cfg(),F=RN.F.find(x=>x.k===b.dataset.k);
  if(a==='pick'){const R=RN.r(i),v=C.opts[F.o][+b.dataset.ix];R[F.k]=R[F.k]===v?'':v;await saveInsp();rerender();return}
  if(a==='edit'){S.rnEdit=!S.rnEdit;S.rnAdd='';rerender();return}
  if(a==='odel'){const v=C.opts[F.o][+b.dataset.ix];if(!(await ask(`Remove the button "${v}"?`,'Remove')))return;C.opts[F.o].splice(+b.dataset.ix,1);saveRepSoon();rerender();return}
  if(a==='oadd'){S.rnAdd=F.k;await rerender();document.getElementById('rnnew')?.focus();return}
  if(a==='ocancel'){S.rnAdd='';rerender();return}
  if(a==='osave'){const v=(document.getElementById('rnnew')?.value||'').trim();if(v&&!C.opts[F.o].includes(v)){C.opts[F.o].push(v);saveRepSoon()}S.rnAdd='';rerender();return}
  if(a==='open'){const ph=i.radon&&await DB.get('photos',i.radon.pdf);if(!ph){toast('The PDF is not on this device');return}window.open(URL.createObjectURL(ph.blob),'_blank');return}
  if(a==='pgdel'){if(!(await ask('Remove the radon information pages from every radon report?','Remove')))return;for(const pid of C.pages)await DB.del('photos',pid).catch(()=>{});C.pages=[];C.pagesName='';saveRepSoon();rerender();return}
  if(a==='dev'){const R=RN.r(i),d=RNS.devs()[+b.dataset.ix];if(R.dev===d.id){R.dev=''}else{R.dev=d.id;if(d.serial)R.unit=d.serial}await saveInsp();rerender();return}
  if(a==='devfrompdf'){const R=RN.r(i),d={id:'rd-'+uid(),type:R.model?'Model '+R.model:'',serial:R.unit||'',cal:R.cal||'',due:R.calDue||''};RNS.devs().push(d);R.dev=d.id;saveRepSoon();await saveInsp();rerender();toast('Monitor added to your equipment');return}
  if(a==='st'){const R=RN.r(i),k=b.dataset.k,v=b.dataset.v;R[k]=R[k]===v?'':v;if(k==='county'&&R[k]){const C=RN.cfg();C.counties=C.counties||[];if(!C.counties.includes(v))C.counties.push(v)}await saveInsp();rerender();return}
  if(a==='full'){S.rnFull=i.id;scrollTo(0,0);render();return}
  if(a==='nofull'){S.rnFull='';scrollTo(0,0);render();return}});
$app.addEventListener('input',e=>{const t=e.target;
  if(t.dataset.rndv!==undefined){const [k,f]=t.dataset.rndv.split(':'),d=RNS.devs()[+k];if(!d)return;d[f]=t.value;if(f==='cal'&&t.value&&!d.due){const x=new Date(t.value+'T12:00:00');x.setFullYear(x.getFullYear()+1);d.due=ymd(x)}saveRepSoon();return}
  if(t.dataset.rnlic!==undefined){const C=RN.cfg();C.lic=C.lic||{};C.lic[t.dataset.rnlic]=t.value.trim().toUpperCase();saveRepSoon();return}
  if(t.dataset.rnv===undefined||!S.insp)return;RN.r(S.insp)[t.dataset.rnv]=t.value;saveInspSoon()});
$app.addEventListener('change',async e=>{const t=e.target;
  if(t.dataset.rndv!==undefined&&/:(cal|due)$/.test(t.dataset.rndv)){await rerender();return}
  if(t.dataset.rnv==='county'&&t.value.trim()&&S.insp){const C=RN.cfg(),v=t.value.trim();C.counties=C.counties||[];if(!C.counties.some(x=>x.toLowerCase()===v.toLowerCase())){C.counties.push(v);saveRepSoon()}return}
  if(t.dataset.rnfile!==undefined&&t.files&&t.files[0]){const f=t.files[0];t.value='';await RN.load(f);return}
  if(t.dataset.rnpages!==undefined&&t.files&&t.files[0]){const f=t.files[0];t.value='';let n=0;try{n=(await (await loadPdfJs()).getDocument({data:await f.arrayBuffer()}).promise).numPages}catch(err){toast('Could not read that PDF');return}
    const o=document.createElement('div');o.className='overlay';
    o.innerHTML=`<div class="dialog" role="dialog" aria-modal="true"><b>Which pages go after page 2?</b><div class="muted">${esc(f.name)} has ${n} page${n>1?'s':''}. For an old radon report, that is usually page 3 to the last page.</div>
      <div class="row" style="gap:8px"><label class="f grow">From page<input type="number" id="rnpf" min="1" max="${n}" value="${Math.min(3,n)}" inputmode="numeric"></label><label class="f grow">To page<input type="number" id="rnpt" min="1" max="${n}" value="${n}" inputmode="numeric"></label></div>
      <button type="button" class="btn primary" data-ok>Add these pages</button><button type="button" class="btn" data-x>Cancel</button></div>`;
    document.body.appendChild(o);o.querySelector('[data-x]').onclick=()=>o.remove();
    o.querySelector('[data-ok]').onclick=async()=>{const a=+o.querySelector('#rnpf').value,b=+o.querySelector('#rnpt').value;o.remove();
      try{const k=await RN.pagesFrom(f,Math.min(a,b),Math.max(a,b));toast(`${k} page${k>1?'s':''} added to every radon report`)}catch(err){console.error(err);toast('Could not add the pages: '+err.message)}rerender()}}});
/* ---------- Radon monitors (equipment) and the state's annual report (Jacob 2026-12-21) ----------
   REP.radon.devs=[{id,type,serial,cal,due}] (dates YYYY-MM-DD), company-wide, synced. Reminders at 30 days, 7 days and out of calibration
   (banner on Schedule and Home, and on the Radon screen). Each radon test picks its monitor (R.dev); the PDF's serial number picks it by itself.
   REP.radon.lic={inspector name lower case: 'RTP00712'}: Indiana radon license per inspector for the annual report.
   The annual report is an Excel file with the columns of the Indiana radon annual report template (sheet "Template"), one row per radon test. */
const RNS={
  RESULT:'Measurement Result ',DUR:['A-Short Term','B-Long Term','D-Other/Unknown'],
  PURPOSE:['F-Real Estate Transaction','G-Initial Test, No Prior Test Record','C-Test On Existing System','E-Testing/Mitigation Status Unknown'],
  LOC:['B-Basement','F-First Floor ','2-Second Floor ','O-Other/Unknown '],
  PTYPE:['Single Family Dwelling ','Multi-Family Dwelling ','School ','Daycare ','Commercial Building ','Industrial Building ','Other/Unknown'],
  HEAD:['Result Type (Required)','Year Performed (Required)','Indiana License Number (Ex:RTP12345, RTS12345,RTM12345,RL123456) (Required)','Licensed Professional Last Name\n(Required)','Licensed Professional First Name\n(Required)','Company Name (Required)','Street Address of Property Tested/Mitigated\n(Required)','City\n(Required)','County\n(Required)','Zip\n(Required)','Test Duration\n(Required for Measurement Result or Laboratory Testing)','Test Purpose (Required for Measurement Result or Laboratory Testing)','Test Location (Required for Measurement Result)  ','Property Type (Required on Measurement Result or Mitigation Performed) ','Test Result (pCi/L) (Required for Measurement Result or Laboratory Testing)',"Calibration Date (Required for 'RTP' License Number) ",'Testing Device Serial Number (Required for Measurement Result)','Type of Mitigation Performed- Option 1 (Required for Mitigation Performed) ','Type of Mitigation Performed- Option 2 (optional) ','Type of Mitigation Performed- Option 3 (optional) ','Type of Mitigation Performed- Option 4 (optional) '],
  devs(){const C=RN.cfg();C.devs=C.devs||[];return C.devs},
  dev:id=>RNS.devs().find(d=>d.id===id),
  bySerial:s=>{s=String(s||'').trim();return s?RNS.devs().find(d=>String(d.serial||'').trim()===s):null},
  days(d,from){if(!d||!d.due)return null;const a=new Date((from||today())+'T12:00:00'),b=new Date(d.due+'T12:00:00');return Math.round((b-a)/864e5)},
  /* {cls,txt} for a monitor: out of calibration, 7 days, 30 days, ok */
  st(d,from){if(d.mailed&&!from)return {k:-1,cls:'',txt:`Mailed off for calibration ${fmtDate(d.mailed)}`};const n=RNS.days(d,from);if(n===null)return {k:0,cls:'warn',txt:'No calibration due date'};
    if(n<0)return {k:3,cls:'bad',txt:`Out of calibration since ${fmtDate(d.due)}`};if(n<=7)return {k:2,cls:'bad',txt:n?`Calibration due in ${n} day${n>1?'s':''} (${fmtDate(d.due)})`:'Calibration due today'};
    if(n<=30)return {k:1,cls:'warn',txt:`Calibration due in ${n} days (${fmtDate(d.due)})`};return {k:0,cls:'ok',txt:`Calibrated ${d.cal?fmtDate(d.cal):'?'} · due ${fmtDate(d.due)}`}},
  label:d=>[d.type,d.serial&&'#'+d.serial].filter(Boolean).join(' ')||'Monitor',
  /* Banner for Schedule and Home: monitors within 30 days or out of calibration */
  dis(){try{return JSON.parse(localGet('rndis')||'{}')}catch(e){return {}}},
  banner(){if(!REP.radon)return '';const X=RNS.dis(),L=RNS.devs().map(d=>({d,s:RNS.st(d)})).filter(x=>x.s.k>0&&!(X[x.d.id]>=x.s.k&&X[x.d.id+':due']===x.d.due)).sort((a,b)=>b.s.k-a.s.k);if(!L.length)return '';
    const bad=L.some(x=>x.s.k>=2);return `<div class="banner" style="${bad?'border-color:var(--bad);background:color-mix(in srgb,var(--bad) 10%,var(--surface))':''}"><b>&#9762; Radon monitor calibration</b>${L.map(x=>`<div>${esc(RNS.label(x.d))}: ${esc(x.s.txt)}</div>`).join('')}<div class="row" style="gap:8px;margin-top:6px"><button type="button" class="btn small" data-rna="devdis">Dismiss</button><button type="button" class="btn small" data-rna="devset">Radon monitors</button></div><div class="muted" style="font-size:13px">Dismiss hides this on this device until a monitor gets closer to due or goes out of calibration.</div></div>`},
  lic:name=>(RN.cfg().lic||{})[String(name||'').trim().toLowerCase()]||'',
  zip:i=>((String(i.info.city||'')+' '+String(i.info.address||'')).match(/\b(\d{5})(?:-\d{4})?\b(?!.*\b\d{5}\b)/)||[])[1]||'',
  city:i=>String(i.info.city||'').replace(/,?\s*[A-Z]{2}\s*\d{5}(-\d{4})?\s*$/,'').replace(/,?\s*\d{5}\s*$/,'').replace(/,\s*$/,'').trim(),
  locCode(R){const v=String(R.locCode||R.loc||'');if(R.locCode)return R.locCode;return /basement|lower/i.test(v)?RNS.LOC[0]:/first|main|1st|ground/i.test(v)?RNS.LOC[1]:/second|2nd|upper/i.test(v)?RNS.LOC[2]:RNS.LOC[3]},
  durCode(R){const h=parseFloat(R.dur)||48;return h>90*24?RNS.DUR[1]:RNS.DUR[0]},
  mdY:d=>{const m=String(d||'').match(/^(\d{4})-(\d\d)-(\d\d)$/);return m?`${m[2]}/${m[3]}/${m[1]}`:String(d||'')},
  /* The yearly radon log (Jacob 2026-12-21: "after every radon inspection start building that yearly database"). Every save of a radon test
     with a result writes its row to REP.radon.log[inspection id], so the year's list survives after inspections leave the device.
     Rows keep named fields (not the state's column order) so the export can follow whatever template the state uses that year.
     Deleted tests leave {del:true}. Sync joins both devices' rows (Sync.pull > RNS.joinLog). */
  entry(i){const R=i.radon||{},d=RNS.dev(R.dev)||RNS.bySerial(R.unit);
    return {date:i.info.date||'',year:String(i.info.date||'').slice(0,4),inspector:String(i.info.inspector||'').trim(),address:String(i.info.address||'').trim(),city:RNS.city(i),
      county:String(R.county||'').trim(),zip:String(R.zip||RNS.zip(i)).trim(),dur:RNS.durCode(R),purpose:R.purpose||RNS.PURPOSE[0],loc:RNS.locCode(R),ptype:R.ptype||RNS.PTYPE[0],
      result:R.epa!==undefined&&R.epa!==''?String(R.epa):'',pass:R.result||'',serial:String((d&&d.serial)||R.unit||'').trim(),cal:(d&&d.cal)||R.cal||'',device:d?RNS.label(d):''}},
  log(i){if(!i||i.test||i.example||i.conflictOf||!RN.is(i)||!(i.radon&&String(i.radon.epa||'').trim()))return;const C=RN.cfg();C.log=C.log||{};
    const e=RNS.entry(i),old=C.log[i.id],same=old&&!old.del&&JSON.stringify({...old,at:0})===JSON.stringify({...e,at:0});if(same)return;C.log[i.id]={...e,at:Date.now()};saveRepSoon()},
  unlog(id){const C=RN.cfg();if(C.log&&C.log[id]){C.log[id]={del:true,at:Date.now()};saveRepSoon()}},
  /* Sync: keep the newest row of each test from both copies of Report settings */
  joinLog(cur,rec){const a=cur&&cur.radon&&cur.radon.log;if(!a)return false;rec.radon=rec.radon||{};const b=rec.radon.log=rec.radon.log||{};let more=false;
    for(const k in a)if(!b[k]||(a[k].at||0)>(b[k].at||0)){b[k]=a[k];more=true}return more},
  row(e){const nm=String(e.inspector||'').split(/\s+/).filter(Boolean);
    return [RNS.RESULT,+e.year||'',RNS.lic(e.inspector),nm.length>1?nm[nm.length-1]:'',nm.length>1?nm.slice(0,-1).join(' '):nm[0]||'',REP.company||'',e.address||'',e.city||'',String(e.county||'').toUpperCase(),
      +e.zip||'',e.dur||RNS.DUR[0],e.purpose||RNS.PURPOSE[0],e.loc||RNS.LOC[3],e.ptype||RNS.PTYPE[0],e.result!==''&&e.result!=null?+e.result:'',e.cal?RNS.mdY(e.cal):'',e.serial||'']},
  async tests(year){for(const i of await DB.all('inspections'))RNS.log(i);const L=RN.cfg().log||{};
    return Object.entries(L).filter(([k,e])=>!e.del&&String(e.year)===String(year)).map(([k,e])=>({id:k,...e})).sort((a,b)=>(a.date||'').localeCompare(b.date||''))},
  missing(r){const need=[[2,'radon license'],[8,'county'],[9,'zip'],[14,'test result'],[15,'calibration date'],[16,'monitor serial']];return need.filter(([k])=>r[k]===''||r[k]==null).map(x=>x[1])},
  xlsx(rows){const X=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    const col=n=>{let s='';n++;while(n){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26)}return s};
    const cell=(v,c,r)=>v===''||v==null?'':typeof v==='number'?`<c r="${col(c)}${r}"><v>${v}</v></c>`:`<c r="${col(c)}${r}" t="inlineStr"${r===1?' s="1"':''}><is><t xml:space="preserve">${X(v)}</t></is></c>`;
    const sheet=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="21" width="22" customWidth="1"/></cols><sheetData>${rows.map((r,k)=>`<row r="${k+1}">${r.map((v,c)=>cell(v,c,k+1)).join('')}</row>`).join('')}</sheetData></worksheet>`;
    const files=[
     {name:'[Content_Types].xml',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'},
     {name:'_rels/.rels',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'},
     {name:'xl/workbook.xml',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Template" sheetId="1" r:id="rId1"/></sheets></workbook>'},
     {name:'xl/_rels/workbook.xml.rels',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'},
     {name:'xl/styles.xml',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf/><xf fontId="1" applyFont="1"><alignment wrapText="1" vertical="top"/></xf></cellXfs></styleSheet>'},
     {name:'xl/worksheets/sheet1.xml',data:sheet}];
    return makeZip(files)},
  async annual(year){const L=await RNS.tests(year);if(!L.length){toast(`No radon tests in the ${year} log yet`);return}
    const rows=L.map(RNS.row),miss=L.map((e,k)=>({e,m:RNS.missing(rows[k])})).filter(x=>x.m.length);
    const go=async()=>{const b=RNS.xlsx([RNS.HEAD,...rows]);await saveBlob(`Radon Annual Report for ${year}.xlsx`,new Blob([b],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');toast(`${rows.length} radon test${rows.length>1?'s':''} in the annual report`)};
    if(!miss.length)return go();
    const o=document.createElement('div');o.className='overlay';
    o.innerHTML=`<div class="dialog" role="dialog" aria-modal="true"><b>${miss.length} of ${rows.length} tests are missing something</b><div class="muted">The state needs these. Fill them in on each radon test (or the radon license under More &gt; Reports and templates &gt; Radon monitors), or make the file now and fix it in Excel.</div>
      <ul style="margin:4px 0 4px 18px;padding:0;line-height:1.45;max-height:40vh;overflow:auto">${miss.map(x=>`<li>${esc(fmtDate(x.e.date))} ${esc(x.e.address||'(no address)')}: ${esc(x.m.join(', '))}</li>`).join('')}</ul>
      <div class="row"><button class="btn grow" data-x>Go back</button><button class="btn primary grow" data-ok>Make it anyway</button></div></div>`;
    document.body.appendChild(o);o.querySelector('[data-x]').onclick=()=>o.remove();o.querySelector('[data-ok]').onclick=async()=>{o.remove();await go()}}};
/* More > Reports and templates > Radon monitors and annual report */
function rnSetCard(){const C=RN.cfg(),D=RNS.devs(),y=new Date().getFullYear(),types=[...new Set(D.map(d=>d.type).filter(Boolean))];
  const ins=[...new Set([...(typeof OFF!=='undefined'?(OFF.inspectors||[]):[]).map(x=>(x.name||'').trim()).filter(Boolean)])];
  return `<div class="card" id="st-radon"><b>&#9762; Radon monitors and annual report</b><div class="muted">Your radon monitors and their calibration. You get a reminder 30 days and 7 days before calibration is due, and when a monitor is out of calibration. Each radon test picks the monitor it used. Tap Mailed off when a monitor goes out for calibration: it is out of service (no reminders, not offered on radon tests) until you tap Back from calibration.</div>
   ${D.map((d,k)=>{const s=RNS.st(d),pill=`<span class="pill ${s.cls}"${s.k===-1?' style="background:var(--surface-2);border:1px solid var(--line)"':''}>${s.k===-1?'Mailed off':s.k===3?'Out of calibration':s.k===2?'Due in 7 days':s.k===1?'Due in 30 days':s.cls==='ok'?'OK':'No date'}</span>`,mail=d.mailed?`<button type="button" class="btn small primary" data-rna="devback" data-id="${esc(d.id)}">Back from calibration</button>`:`<button type="button" class="btn small" data-rna="devmail" data-id="${esc(d.id)}">Mailed off</button>`;
     if(S.rnDevEd!==d.id)return `<div class="row" style="gap:8px;align-items:center;border-top:1px solid var(--line);padding:6px 0 0;${d.mailed?'opacity:.75':''}"><span class="grow" style="min-width:0"><b>${esc(RNS.label(d))}</b><br><span class="muted" style="font-size:13px">${esc(s.txt)}</span></span>${pill}</div><div class="row" style="gap:8px;justify-content:flex-end;margin:-2px 0 4px">${mail}<button type="button" class="btn small" data-rna="deved" data-id="${esc(d.id)}">Edit</button></div>`;
     return `<div class="card" style="background:var(--surface-2)"><div class="row" style="gap:8px;align-items:center"><b class="grow">${esc(RNS.label(d))}</b>${pill}</div>
     <div class="grid2"><label class="f">Type<input type="text" data-rndv="${k}:type" value="${esc(d.type||'')}" placeholder="SunRADON 1030" list="rntypes"></label><label class="f">Serial number<input type="text" data-rndv="${k}:serial" value="${esc(d.serial||'')}" inputmode="numeric"></label>
     <label class="f">Calibration date<input type="date" data-rndv="${k}:cal" value="${esc(d.cal||'')}"></label><label class="f">Calibration due<input type="date" data-rndv="${k}:due" value="${esc(d.due||'')}"></label></div>
     <div class="muted">${esc(s.txt)}</div><div class="row" style="gap:8px;flex-wrap:wrap"><button type="button" class="btn small primary" data-rna="deved" data-id="">Done</button>${mail}<button type="button" class="btn small danger" data-rna="devdel" data-ix="${k}">Delete this monitor</button></div></div>`}).join('')}
   <datalist id="rntypes">${types.map(t=>`<option value="${esc(t)}">`).join('')}</datalist>
   <button type="button" class="btn" data-rna="devadd">+ Add a radon monitor</button>
   <div style="font-weight:700;margin-top:8px;padding-top:10px;border-top:1px solid var(--line)">Indiana radon license</div><div class="muted" style="margin-top:-4px">For the annual report (RTP, RTS or RTM number).</div>
   ${ins.length?ins.map(n=>`<label class="f">${esc(n)}<input type="text" data-rnlic="${esc(n.toLowerCase())}" value="${esc(RNS.lic(n))}" placeholder="RTP00000" autocapitalize="characters"></label>`).join(''):'<div class="muted">Add inspectors under Company and people first.</div>'}
   <div style="font-weight:700;margin-top:8px;padding-top:10px;border-top:1px solid var(--line)">Annual report for the state</div><div class="muted" style="margin-top:-4px">An Excel file with the state's columns, one row per radon test: address, county, zip, result, monitor serial and calibration date, license and name.</div>
   ${(()=>{const L=Object.values(C.log||{}).filter(e=>!e.del&&String(e.year)===String(y)).sort((a,b)=>(a.date||'').localeCompare(b.date||''));
     return `<details class="card" style="background:var(--surface-2)"${OPEN.has('rnlog')?' open':''} data-det="rnlog"><summary><b>${y} radon log: ${L.length} test${L.length===1?'':'s'}</b></summary><div class="muted">Each radon test is added here when its result is filled in, and kept even after the inspection leaves the device.</div>
       ${L.length?`<div style="overflow-x:auto"><table class="pkv" style="font-size:13px;min-width:460px"><tr><th>Date</th><th>Address</th><th>County</th><th>pCi/L</th><th>Monitor</th></tr>${L.map(e=>`<tr><td>${esc(fmtDate(e.date))}</td><td>${esc([e.address,e.city].filter(Boolean).join(', '))}</td><td>${esc(e.county||'?')}</td><td>${esc(e.result)}</td><td>${esc(e.serial||'?')}</td></tr>`).join('')}</table></div>`:''}</details>`})()}
   <div class="row" style="gap:8px;align-items:center"><select id="rnyear" aria-label="Year" style="width:auto">${[y,y-1,y-2].map(v=>`<option value="${v}">${v}</option>`).join('')}</select><button type="button" class="btn primary grow" data-rna="annual">Make the annual report (Excel)</button></div></div>`}
/* Radon screen: which monitor did this test use */
function rnDevCard(i,R){const D=RNS.devs(),d=RNS.dev(R.dev),testDay=(String(R.stop||'').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/)||[]),day=testDay.length?`${testDay[3]}-${testDay[1].padStart(2,'0')}-${testDay[2].padStart(2,'0')}`:(i.info.date||today());
  const s=d?RNS.st(d,day):null,known=RNS.bySerial(R.unit);
  return `<div class="card"><b>Radon monitor used</b>
   ${D.length?`<div class="qchips" role="group" aria-label="Radon monitor">${D.map((x,k)=>{if(x.mailed&&R.dev!==x.id)return '';const xs=RNS.st(x,day);return `<button type="button" class="qchip${R.dev===x.id?' on':''}" data-rna="dev" data-ix="${k}" aria-pressed="${R.dev===x.id}">${esc(RNS.label(x))}${xs.k>=2?' &#9888;':''}</button>`}).join('')}</div>`:'<div class="muted">No radon monitors yet. Add them under More &gt; Reports and templates &gt; Radon monitors.</div>'}
   ${d&&d.mailed?`<div class="banner">This monitor is marked as mailed off for calibration since ${esc(fmtDate(d.mailed))}.</div>`:''}${s?`<div class="${s.k===3?'banner':'muted'}">${s.k===3?'<b>This monitor was out of calibration on the test date.</b> ':''}${esc(s.txt)}</div>`:''}
   ${R.unit&&!known?`<div class="banner">Monitor #${esc(R.unit)} from the PDF is not in your radon monitors.${R.cal?` The PDF says it was calibrated ${esc(fmtDate(R.cal))}${R.calDue?`, next due ${esc(fmtDate(R.calDue))}`:''}.`:''} <button type="button" class="btn small primary" data-rna="devfrompdf">Add it to my monitors</button></div>`:''}
   <button type="button" class="linkbtn" data-rna="devset" style="align-self:flex-start">Radon monitors and calibration</button></div>`}
/* Radon screen: what the state's annual report needs that the rest of the screen doesn't have */
function rnStateCard(i,R){const C=RN.cfg(),cs=C.counties||[],chips=(k,L,cur)=>`<div class="qchips">${L.map(v=>`<button type="button" class="qchip${cur===v?' on':''}" data-rna="st" data-k="${k}" data-v="${esc(v)}">${esc(v.trim().replace(/^[A-Z0-9]-/,''))}</button>`).join('')}</div>`;
  return `<div class="card"><b>3. For the state's annual report</b><div class="muted">Not printed on the report. Location ${esc(RNS.locCode(R).trim())} and ${esc(RNS.durCode(R))} are set from the test.</div>
   <div class="grid2"><label class="f">County<input type="text" data-rnv="county" value="${esc(R.county||'')}" placeholder="Bartholomew" autocapitalize="words"></label><label class="f">Zip<input type="text" data-rnv="zip" value="${esc(R.zip||RNS.zip(i))}" inputmode="numeric" placeholder="47201"></label></div>
   ${cs.length?chips('county',cs,R.county||''):''}
   <div class="muted">Test purpose</div>${chips('purpose',RNS.PURPOSE,R.purpose||RNS.PURPOSE[0])}
   <div class="muted">Property type</div>${chips('ptype',RNS.PTYPE,R.ptype||RNS.PTYPE[0])}</div>`}
