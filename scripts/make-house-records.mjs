// Makes records/ (year built and square feet by address) from Indiana's yearly real property files.
// 1. Get the PARCEL, IMPROVE and DWELLING files for each county. gateway.ifionline.org/public/download.aspx has only PARCEL (checked 2026-12-30); ask the state for the other two.
// 2. node scripts/make-house-records.mjs <folder with the unzipped files> "2025 pay 2026"
// 3. Build and test as usual. The app is On/Off in More > Booking and prices > County records.
// The files are fixed width (50 IAC 26-20-4). Read: PARCEL (address, city, ZIP), IMPROVE (year constructed), DWELLING (finished area). Owner names are never read or written.
import fs from 'node:fs';import path from 'node:path';import readline from 'node:readline';
const [dir,year]=process.argv.slice(2);if(!dir||!year){console.log('node scripts/make-house-records.mjs <folder> "<year>"');process.exit(1)}
/* the app's own address reader, so both sides always agree */
const src=fs.readFileSync('src/app/07k-county-records.js','utf8').match(/\/\*HOUSE-KEY:[\s\S]*?\*\/([\s\S]*?)\/\*HOUSE-KEY-END\*\//)[1],HKEY=new Function(src+';return HKEY')();
const NAMES='Adams,Allen,Bartholomew,Benton,Blackford,Boone,Brown,Carroll,Cass,Clark,Clay,Clinton,Crawford,Daviess,Dearborn,Decatur,DeKalb,Delaware,Dubois,Elkhart,Fayette,Floyd,Fountain,Franklin,Fulton,Gibson,Grant,Greene,Hamilton,Hancock,Harrison,Hendricks,Henry,Howard,Huntington,Jackson,Jasper,Jay,Jefferson,Jennings,Johnson,Knox,Kosciusko,LaGrange,Lake,LaPorte,Lawrence,Madison,Marion,Marshall,Martin,Miami,Monroe,Montgomery,Morgan,Newton,Noble,Ohio,Orange,Owen,Parke,Perry,Pike,Porter,Posey,Pulaski,Putnam,Randolph,Ripley,Rush,St. Joseph,Scott,Shelby,Spencer,Starke,Steuben,Sullivan,Switzerland,Tippecanoe,Tipton,Union,Vanderburgh,Vermillion,Vigo,Wabash,Warren,Warrick,Washington,Wayne,Wells,White,Whitley'.split(',');
const all=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?all(path.join(d,e.name)):e.isFile()?[path.join(d,e.name)]:[]);
const files=all(dir),kind=k=>files.filter(f=>path.basename(f).toUpperCase().includes(k));
const lines=async(k,min,fn)=>{let n=0;for(const f of kind(k))for await(const l of readline.createInterface({input:fs.createReadStream(f,'latin1'),crlfDelay:Infinity}))if(l.length>=min&&/^\d\d/.test(l)){n++;fn(l)}console.log(k,kind(k).length,'files',n,'records');if(!n)throw new Error('No '+k+' records found')};
const cut=(l,a,b)=>l.slice(a-1,b).trim(),num=(l,a,b)=>+cut(l,a,b)||0;
const house=new Map(),yr=new Map();
await lines('DWELLING',86,l=>{const p=cut(l,1,25),i=cut(l,26,28),s=num(l,81,86)+num(l,49,54),b=num(l,62,67),h=house.get(p);if(!h)house.set(p,{i,s,b,n:1});else{h.n++;if(s>h.s)Object.assign(h,{i,s,b})}});
await lines('IMPROVE',64,l=>{const p=cut(l,1,25),h=house.get(p);if(h&&h.i===cut(l,26,28)){const y=num(l,61,64);if(y>=1700&&y<=new Date().getFullYear()+1)h.y=y}});
const out=new Map(),counties=new Map();let homes=0,noAddr=0;
await lines('PARCEL',193,l=>{const p=cut(l,1,25),h=house.get(p);if(!h)return;const a=cut(l,94,153).toUpperCase().replace(/[|#\s]+/g,m=>m.includes('#')?' UNIT ':' ').trim(),k=HKEY.parse(a);
  if(!k||!k.core||(!h.y&&!h.s)){noAddr++;return}const c=NAMES[+p.slice(0,2)-1];counties.set(c,(counties.get(c)||0)+1);
  const f=HKEY.file(k),city=cut(l,154,183).toUpperCase().replace(/[^A-Z .'-]/g,''),z=(cut(l,184,193).match(/^\d{5}/)||[''])[0],g='#'+city+'|'+(z==='00000'?'':z);
  if(!out.has(f))out.set(f,new Map());const G=out.get(f);if(!G.has(g))G.set(g,new Set());const n=G.get(g).size;G.get(g).add([a,h.y||'',h.s||'',h.b||'',h.n>1?1:''].join('|').replace(/\|+$/,''));homes+=G.get(g).size-n});
fs.rmSync('records',{recursive:true,force:true});fs.mkdirSync('records');let size=0;
for(let i=0;i<1024;i++){const f=i.toString(16).padStart(3,'0'),t=[...(out.get(f)||new Map())].sort((a,b)=>a[0]<b[0]?-1:1).map(([g,s])=>g+'\n'+[...s].sort().join('\n')+'\n').join('');size+=t.length;fs.writeFileSync('records/'+f+'.txt',t)}
const L=[...counties].sort((a,b)=>a[0]<b[0]?-1:1);fs.writeFileSync('records/info.json',JSON.stringify({year,homes,counties:L.map(x=>x[0])}));
console.log(L.map(x=>x.join(' ')).join('\n'));console.log(homes,'homes,',noAddr,'left out (no usable address, or no year and size),',(size/1e6).toFixed(1),'MB');
