// Makes src/app/04j-zip-list.js, the ZIP codes of every Indiana post office city, for the ZIP buttons on bookings.
// Run: node scripts/make-zip-list.cjs <US.txt> <zip_state_county.json>
//   US.txt: GeoNames postal codes (npm package zipcodes-us, data/US.txt). CC BY 4.0, so keep the credit line in the output.
//   zip_state_county.json: Census ZIP areas (npm package us-zcta-counties). A ZIP with no Census area is a PO box or a single business.
// PO box ZIPs (47202) are left out, except where a town has nothing else.
const fs=require('fs'),[,,geo,census]=process.argv,area=new Set((fs.readFileSync(census,'utf8').match(/"\d{5}"/g)||[]).map(x=>x.slice(1,6))),by={};
for(const l of fs.readFileSync(geo,'utf8').split('\n')){const [,zip,city,,st]=l.split('\t');if(st==='IN'&&/^\d{5}$/.test(zip))(by[city]=by[city]||new Set()).add(zip)}
const list=Object.keys(by).sort().map(c=>{const all=[...by[c]].sort(),home=all.filter(z=>area.has(z));return c+' '+(home.length?home:all).join(' ')}).join('|');
fs.writeFileSync('src/app/04j-zip-list.js',`/* Indiana ZIP codes by post office city. Made by scripts/make-zip-list.cjs, don't edit by hand.
   Data: GeoNames postal codes (geonames.org, CC BY 4.0), PO box ZIPs removed with the US Census ZIP areas. */
const ZIPLIST=${JSON.stringify(list)};
`);
console.log(Object.keys(by).length+' cities');
