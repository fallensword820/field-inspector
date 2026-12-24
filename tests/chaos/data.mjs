// The big fake data for the simulated devices. Made once per device by simGen() + simWeird() (src/beta-seed.js) and kept in FI_CHAOS_DIR
// (default: <temp>/fi-chaos), so the next run starts with it at once. Each test works on a copy. Delete the folder to make it again.
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {device} from './lib.mjs';
export const BASE=process.env.FI_CHAOS_DIR||path.join(os.tmpdir(),'fi-chaos');
export const DEVICES={phone:{size:'phone',who:'demo-ins-1',gen:{days:30}},tablet:{size:'tablet',who:'demo-ins-1',gen:{days:30}},phone2:{size:'phone',who:'demo-ins-2',gen:{days:30}},pc:{size:'pc',who:'demo-ins-1',ls:{allinsp:'1'},gen:{}}};
export async function bigData(srv,label,opt={}){const c=DEVICES[label],home=path.join(BASE,label),work=path.join(BASE,'run',label+'-'+process.pid);
  if(!fs.existsSync(path.join(home,'.ready'))){fs.rmSync(home,{recursive:true,force:true});fs.mkdirSync(home,{recursive:true});const d=await device(srv,label,{...c,dir:home}),o={months:+process.env.MONTHS||24,perMonth:100,photos:60,fullDays:2,...c.gen,...(c.gen.days?{only:c.who}:{})};
    const r=await d.T(`(async()=>{const r=await simGen(${JSON.stringify(o)});await simWeird();return r})()`);console.log(`${label}: made ${r.inspectionsOnDevice} inspections, ${r.photosOnDevice} photos, ${r.counts.jobs} jobs, ${r.clients} clients`);await d.close();fs.writeFileSync(path.join(home,'.ready'),'')}
  /* the web server's port is part of the address the data belongs to, so every run uses the same one (see serve) */
  fs.rmSync(work,{recursive:true,force:true});fs.cpSync(home,work,{recursive:true});const D=await device(srv,label,{...c,...opt,dir:work});const cl=D.close;D.close=async()=>{await cl();fs.rmSync(work,{recursive:true,force:true})};return D}
