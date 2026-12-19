/* Mock view: fills a separate test database with fake people, jobs and prices.
   Runs before the app starts. Add #reset to the page address to start over with fresh fake data. */
(async () => {
  const DBN = 'field-inspector-mock', VER = 3, STORES = ['templates', 'inspections', 'photos', 'settings', 'clients', 'realtors', 'jobs', 'quotes', 'expenses', 'receipts', 'bin'];
  const reset = location.hash === '#reset';
  let mark = null; try { mark = localStorage.getItem('fim_mockseed'); } catch (e) {}
  if (reset) {
    await new Promise(r => { const q = indexedDB.deleteDatabase(DBN); q.onsuccess = q.onerror = q.onblocked = r; });
    try { for (const k of Object.keys(localStorage)) if (k.startsWith('fim_')) localStorage.removeItem(k); } catch (e) {}
    mark = null; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  }
  if (!mark) {
    const db = await new Promise((res, rej) => {
      const q = indexedDB.open(DBN, VER);
      q.onupgradeneeded = () => { for (const s of STORES) if (!q.result.objectStoreNames.contains(s)) q.result.createObjectStore(s, { keyPath: 'id' }); };
      q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error);
    });
    const tx = db.transaction(['settings', 'clients', 'realtors', 'jobs', 'expenses'], 'readwrite');
    const put = (s, v) => tx.objectStore(s).put(v);
    const pad = n => String(n).padStart(2, '0');
    const day = k => { const d = new Date(); d.setDate(d.getDate() + k); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
    const now = Date.now();
    const SV = { home: { id: 'svc-home', name: 'Home inspection', price: 400 }, radon: { id: 'svc-radon', name: 'Radon test', price: 150 },
      sewer: { id: 'svc-sewer', name: 'Sewer scope', price: 200 }, pd: { id: 'svc-pd', name: 'Pre-drywall inspection', price: 300 }, wdi: { id: 'svc-wdi', name: 'Termite (WDI)', price: 75 }, re: { id: 'svc-re', name: 'Re-inspection', price: 150 } };
    put('settings', { id: 'office', address: '100 Main St, Goshen, IN 46526', mapsKey: '', dur: 180, start: '09:00',
      inspectors: [{ id: 'ins-a', name: 'Mike Daniels', color: '#1f5fa8' }, { id: 'ins-b', name: 'Sam Ortiz', color: '#2e7d4f' }],
      services: [SV.home, { ...SV.radon, mods: false }, { ...SV.sewer, mods: false }, SV.pd, { ...SV.wdi, mods: false }, { ...SV.re, mods: false }], buffer: 15,
      tiers: [{ miles: 25, fee: 0 }, { miles: 40, fee: 35 }, { miles: 60, fee: 75 }], stepMiles: 10, stepFee: 25,
      ageTiers: [{ age: 30, fee: 25 }, { age: 50, fee: 50 }, { age: 80, fee: 75 }],
      sqftTiers: [{ sqft: 2000, fee: 0 }, { sqft: 3000, fee: 50 }, { sqft: 4000, fee: 100 }], sqftStepSize: 500, sqftStepFee: 25 });
    put('settings', { id: 'report', company: 'Sample Home Inspections (fake)', inspectorName: 'Mike Daniels', license: 'HI-000000', phone: '(555) 010-2000', email: 'office@example.com', website: 'example.com',
      rcpt: { addr: '100 Main St\nGoshen, IN 46526', extra: 'Tax ID 00-0000000 (fake)', payTo: 'Pay with the Square link in your email, or mail a check to Sample Home Inspections, 100 Main St, Goshen, IN 46526.', notes: 'Re-inspections within 30 days are $150.' } });
    const C = [['cl-1', 'Sarah Buyer', '(555) 010-0101'], ['cl-2', 'Tom Client', '(555) 010-0102'], ['cl-3', 'Maria Lopez', '(555) 010-0103'], ['cl-4', 'Ben Carter', '(555) 010-0104'],
      ['cl-5', 'Amy Chen', '(555) 010-0105'], ['cl-6', 'Chris Hall', '(555) 010-0106'], ['cl-7', 'Pat Green', '(555) 010-0107'], ['cl-8', 'Kim Ortiz', '(555) 010-0108'],
      ['cl-9', 'Lee Ward', '(555) 010-0109'], ['cl-10', 'Joe Smith', '(555) 010-0110']];
    for (const [id, name, phone] of C) put('clients', { id, name, phone, email: name.split(' ')[0].toLowerCase() + '@example.com', createdAt: now });
    const R = [['ag-1', 'Lisa Agent', 'Example Realty'], ['ag-2', 'Dan Realtor', 'Sample Homes Group'], ['ag-3', 'Rita Brooks', 'Demo Real Estate']];
    for (const [id, name, company] of R) put('realtors', { id, name, company, email: name.split(' ')[0].toLowerCase() + '@example.com', phone: '(555) 010-03' + id.slice(3).padStart(2, '0'), createdAt: now });
    const cl = id => { const c = C.find(x => x[0] === id); return { name: c[1], phone: c[2], email: c[1].split(' ')[0].toLowerCase() + '@example.com' }; };
    const ag = id => { const r = R.find(x => x[0] === id); return { name: r[1], email: r[1].split(' ')[0].toLowerCase() + '@example.com', phone: '', company: r[2] }; };
    let n = 0; const JOBS = [];
    const J = (d, start, insp, address, city, c, a, svcs, miles, yb, sq, o = {}) => { const r = { id: 'job-m' + (++n), date: day(d), start, dur: o.dur || 180, insp, address, city,
      clientId: c, client: cl(c), ...(a ? { realtorId: a, realtor: ag(a) } : { realtor: { name: '', email: '', phone: '', company: '' } }),
      services: svcs.map(x => ({ id: x.id, name: x.name, price: x.price })), miles, yearBuilt: yb, sqft: sq, travelManual: '', priceManual: o.price || '',
      pay: o.pay || { status: 'unpaid', method: '', amount: '', date: '', note: '' }, notes: o.notes || '', status: o.status || 'booked',
      ...(o.signed ? { agree: { name: cl(c).name, at: new Date(now - 86400000).toISOString() } } : {}),
      ...(o.access ? { access: { how: o.access[0], note: o.access[1] || '', at: now } } : {}), ...(o.insps ? { insps: o.insps } : {}), ...(o.reOf ? { reOf: o.reOf } : {}), ...(o.bills ? { bills: o.bills } : {}), createdAt: now };
      put('jobs', r); JOBS.push(r); return r; };
    const paid = (m, d) => ({ status: 'paid', method: m, amount: '', date: day(d), note: '' });
    J(-6, '09:00', 'ins-a', '55 Oak Lane', 'Elkhart, IN 46514', 'cl-1', 'ag-1', [SV.home, SV.radon], 18, '1962', '1650', { pay: paid('Square', -6), signed: true });
    J(-5, '13:00', 'ins-b', '9 Pine Ct', 'Goshen, IN 46526', 'cl-2', null, [SV.pd], 6, '2026', '2400', { pay: paid('PayPal', -5), signed: true });
    J(-3, '10:00', 'ins-a', '210 Cedar St', 'Middlebury, IN 46540', 'cl-6', 'ag-2', [SV.home], 12, '1998', '2100', { pay: { status: 'partial', method: 'Check', amount: 200, date: day(-3), note: 'Rest due at closing' }, signed: true });
    J(-1, '09:00', 'ins-b', '18 Willow Rd', 'Bristol, IN 46507', 'cl-7', null, [SV.home, SV.sewer], 21, '1975', '1800', { status: 'cancelled', notes: 'Buyer backed out' });
    J(0, '09:00', 'ins-a', '1450 County Road 12', 'Millersburg, IN 46543', 'cl-3', 'ag-1', [SV.home, SV.sewer], 32, '1950', '2600', { signed: true, notes: 'Dog in the back yard.', access: ['supra', 'Supra on the side door. Listing agent okayed 9 to 1.'] });
    J(0, '13:30', 'ins-b', '77 Elm St', 'Nappanee, IN 46550', 'cl-4', 'ag-2', [SV.home, SV.wdi], 44, '1988', '3400', { bills: [{ id: 'b-seller1', to: { kind: 'seller', name: 'Robert Seller', phone: '(555) 010-0201', email: 'robert@example.com', addr: '77 Elm St\nNappanee, IN 46550' }, items: ['s:svc-wdi'], pay: { status: 'unpaid', method: '', amount: '', date: '', note: '' }, inReport: false }] });
    J(1, '09:00', 'ins-a', '12 Birch Way', 'Goshen, IN 46526', 'cl-10', null, [SV.home], 8, '2005', '1900', { signed: true, access: ['showing', 'Confirmed in ShowingTime, 9:00 to 12:00'] });
    J(1, '10:30', 'ins-b', '4 Ash St', 'Goshen, IN 46526', 'cl-9', 'ag-3', [SV.radon], 3, '', '', { dur: 60 });
    J(2, '09:00', 'ins-b', '42 Maple Ave', 'Middlebury, IN 46540', 'cl-6', 'ag-1', [SV.home, SV.radon], 12, '1940', '4600', { insps: ['ins-b', 'ins-a'], notes: 'Big house, both inspectors', access: ['code', 'Door code 4417#. Alarm code 2580.'] });
    J(3, '10:00', 'ins-a', '310 Lake Dr', 'Syracuse, IN 46567', 'cl-5', 'ag-3', [SV.home, SV.radon], 29, '1972', '2250');
    J(4, '14:00', 'ins-a', '8 River Rd', 'Bristol, IN 46507', 'cl-7', null, [SV.sewer], 21, '', '', { dur: 90 });
    J(6, '09:00', 'ins-b', '600 Wood St', 'Warsaw, IN 46580', 'cl-8', 'ag-2', [SV.home, SV.radon, SV.sewer], 52, '1925', '3100', { notes: 'Old house, allow extra time' });
    J(8, '09:00', 'ins-a', '23 Hill St', 'Goshen, IN 46526', 'cl-9', null, [SV.home], 5, '2015', '1500', { price: 350, notes: 'Repeat client discount' });
    J(10, '13:00', 'ins-b', '91 Orchard Ln', 'Ligonier, IN 46767', 'cl-1', 'ag-1', [SV.pd], 38, '2026', '2800');
    J(14, '09:00', 'ins-a', '5 Prairie Ct', 'Elkhart, IN 46516', 'cl-2', 'ag-3', [SV.home, SV.wdi], 16, '1958', '1400');
    J(5, '13:00', 'ins-a', '210 Cedar St', 'Middlebury, IN 46540', 'cl-6', 'ag-2', [SV.re], 12, '1998', '2100', { dur: 90, reOf: 'job-m3', notes: 'Re-inspection of the roof and the GFCI outlets after repairs.' });
    /* Radon pickups, 48 hours after each radon test (one moved by hand so it is tight after Mike's 310 Lake Dr job) */
    const P = (parent, d, start, insp, o = {}) => put('jobs', { id: 'pk-' + parent.id, kind: 'pickup', parentId: parent.id, date: day(d), start, dur: 30, auto: o.auto !== false, insp,
      address: parent.address, city: parent.city, client: { ...parent.client }, notes: o.notes || '', status: 'booked', createdAt: now, ...(o.access ? { access: { how: o.access[0], note: o.access[1] || '', at: now } } : {}) });
    const byId = id => JOBS.find(x => x.id === id);
    P(byId('job-m1'), -4, '09:00', 'ins-a', { access: ['supra', 'Same lockbox'] });
    P(byId('job-m8'), 3, '13:30', 'ins-a', { auto: false, notes: 'Monitor is in the basement by the furnace.' });
    P(byId('job-m9'), 4, '09:00', 'ins-a', { access: ['code', 'Door code 4417#. Alarm code 2580.'] });
    P(byId('job-m10'), 5, '10:00', 'ins-a');
    P(byId('job-m12'), 8, '09:00', 'ins-b');
    put('jobs', { id: 'off-m1', kind: 'off', insp: 'ins-b', date: day(3), endDate: day(5), allDay: true, start: '08:00', dur: 240, note: 'Vacation', status: 'booked', createdAt: now });
    put('jobs', { id: 'off-m2', kind: 'off', insp: 'ins-a', date: day(2), allDay: false, start: '13:00', dur: 180, note: 'Doctor', status: 'booked', createdAt: now });
    /* Expenses: a few typed in, two paid out of pocket by inspectors (one still owed, one paid back) */
    const X = (id, d, cat, amt, vendor, note, o = {}) => put('expenses', { id: 'exp-m' + id, date: day(d), cat, amt, miles: '', vendor, note, insp: o.insp || '', rep: '', repUntil: '', rcpt: [], oopBy: o.oop || '', reimb: o.reimb || null, by: 'Mock', createdAt: now });
    X(1, -12, 'ins', 189, 'InspectorPro Insurance', 'E&O monthly');
    X(2, -8, 'supplies', 42.17, 'Home Depot', 'Shoe covers and batteries', { insp: 'ins-a', oop: 'ins-a' });
    X(3, -4, 'equip', 129.99, 'Amazon', 'Moisture meter', { insp: 'ins-b', oop: 'ins-b' });
    X(5, -10, 'offpay', 2500, 'Payroll', 'Owner salary, December');
    X(6, -9, 'dist', 1500, 'Owner', 'Owner distribution');
    X(4, -20, 'supplies', 18.5, 'Lowe\'s', 'Outlet tester', { insp: 'ins-b', oop: 'ins-b', reimb: { at: day(-15), method: 'Check' } });
    await new Promise((r, j) => { tx.oncomplete = r; tx.onerror = () => j(tx.error); });
    db.close();
    try { localStorage.setItem('fim_mockseed', String(now)); localStorage.setItem('fim_myinsp', 'ins-a');
      const k = (a, b) => (a + '|' + b).toLowerCase().replace(/\s+/g, ' ').trim();
      localStorage.setItem('fim_dtime', JSON.stringify({ [k('310 Lake Dr, Syracuse, IN 46567', '4 Ash St, Goshen, IN 46526')]: { mins: 35, miles: 22, at: now } })); } catch (e) {}
  }
})().catch(e => console.error('Mock data failed', e)).finally(() => {
  const s = document.createElement('script'); s.textContent = document.getElementById('appsrc').textContent; document.body.appendChild(s);
});
