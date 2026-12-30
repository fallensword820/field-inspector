/* Field Inspector: website inspection requests.
   Your website's "Request an inspection" form sends here. Each request is saved as a row in the
   "Requests" sheet of this spreadsheet. The Field Inspector app reads new requests with the key
   below, and marks them booked, quoted or closed. Only someone with the key can read them. */
const KEY = '__KEY__';
/* 2: online booking. Raise it with every change, and WREQV in the app (07q-online-booking.js) too */
const VERSION = 2;
/* Optional: put your email between the quotes to get an email for each new request, e.g. 'you@gmail.com' */
const NOTIFY = '';
/* Spam guard: at most this many requests are saved per day (extra ones are counted, not saved) */
const DAILY_LIMIT = 25;

/* Spam checks. Returns a reason, or '' for a real-looking request. */
function spam_(p) {
  if (p.website) return 'trap';                                   /* hidden box real people never fill */
  const t = Number(p.t || 0);
  if (t && Date.now() - t < 3000) return 'too fast';              /* filled in under 3 seconds = a robot */
  const all = [p.name, p.notes, p.address, p.agent].join(' ');
  if ((all.match(/https?:\/\/|www\./gi) || []).length >= 2) return 'links';
  if (/<[a-z]/i.test(all)) return 'code';
  return '';
}
function count_(kind) {
  const p = PropertiesService.getScriptProperties(), d = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const k = kind + '_' + d, n = Number(p.getProperty(k) || 0) + 1;
  p.setProperty(k, String(n));
  return n;
}
function today_(kind) {
  const d = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  return Number(PropertiesService.getScriptProperties().getProperty(kind + '_' + d) || 0);
}

const HEAD = ['id','received','status','name','phone','email','address','city','zip','date','time','services','role','agent','agent_phone','notes','job','handled','source','dur','insp','cal','ev','year','sqft'];

function sheet_() {
  let ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    const p = PropertiesService.getScriptProperties();
    const id = p.getProperty('SHEET_ID');
    if (id) ss = SpreadsheetApp.openById(id);
    else { ss = SpreadsheetApp.create('Field Inspector website requests'); p.setProperty('SHEET_ID', ss.getId()); }
  }
  let sh = ss.getSheetByName('Requests');
  if (!sh) {
    sh = ss.insertSheet('Requests');
    sh.getRange(1, 1, 1000, HEAD.length).setNumberFormat('@');
    sh.appendRow(HEAD);
    sh.setFrozenRows(1);
  }
  /* columns added later (source: how they heard about you) get their heading on a sheet made before */
  if (sh.getLastColumn() < HEAD.length) { sh.getRange(1, 1, 1000, HEAD.length).setNumberFormat('@'); sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]); }
  return sh;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function thanks_(ok) {
  return HtmlService.createHtmlOutput('<p style="font-family:sans-serif;font-size:18px;padding:24px">' +
    (ok ? 'Thank you. We got your request and will contact you soon to confirm a time.' : 'Please fill in your name, phone or email, and the property address.') + '</p>');
}

/* The website form posts here. The booking page and the app send JSON instead. */
function doPost(e) {
  const raw = (e && e.postData && e.postData.contents) || '';
  if (raw.charAt(0) === '{') {
    let b; try { b = JSON.parse(raw); } catch (err) { return json_({ error: 'bad request' }); }
    try {
      if (b.action === 'cfg') return json_(b.key === KEY ? setCfg_(b.cfg) : { error: 'wrong key' });
      if (b.action === 'slots') return json_(slots_(b));
      if (b.action === 'book') return json_(book_(b));
    } catch (err) { console.error(err); return json_({ error: 'busy' }); }
    return json_({ error: 'unknown action' });
  }
  const p = (e && e.parameter) || {};
  if (!p.name) p.name = [p.first, p.last].filter(Boolean).join(' ').trim();   /* the form has first and last name boxes */
  if (spam_(p)) { count_('blocked'); return thanks_(true); }
  if (!(p.name && (p.phone || p.email) && p.address)) return thanks_(false);
  const id = 'wr-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const row = HEAD.map(function (h) {
    if (h === 'id') return id;
    if (h === 'received') return new Date().toISOString();
    if (h === 'status') return 'new';
    return String(p[h] || '').slice(0, 2000);
  });
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (today_('saved') >= DAILY_LIMIT) { count_('overlimit'); return thanks_(true); }
    /* Same phone or email for the same address in the last 24 hours: already have it */
    const sh = sheet_(), v = sh.getDataRange().getValues(), h = v[0], day = Date.now() - 864e5;
    const norm = function (x) { return String(x || '').toLowerCase().replace(/[^a-z0-9@.]/g, ''); };
    for (let i = v.length - 1; i > 0; i--) {
      const r = v[i];
      if (Date.parse(r[h.indexOf('received')]) < day) break;
      if (norm(r[h.indexOf('address')]) === norm(p.address) && ((p.phone && norm(r[h.indexOf('phone')]) === norm(p.phone)) || (p.email && norm(r[h.indexOf('email')]) === norm(p.email)))) { count_('dupes'); return thanks_(true); }
    }
    sh.appendRow(row); count_('saved');
  } finally { lock.releaseLock(); }
  if (NOTIFY) {
    try {
      MailApp.sendEmail(NOTIFY, 'New inspection request: ' + (p.address || ''),
        ['Name: ' + p.name, 'Phone: ' + (p.phone || ''), 'Email: ' + (p.email || ''), 'Property: ' + p.address + ' ' + (p.city || '') + ' ' + (p.zip || ''),
         'Preferred: ' + (p.date || 'any day') + ' ' + (p.time || ''), 'Services: ' + (p.services || ''), 'Heard about us: ' + (p.source || ''), 'Agent: ' + (p.agent || '') + ' ' + (p.agent_phone || ''),
         'Notes: ' + (p.notes || ''), '', 'Open Field Inspector to book it.'].join('\n'));
    } catch (err) {}
  }
  return thanks_(true);
}

/* The app reads and updates requests here (needs the key) */
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.key !== KEY) return json_({ error: 'wrong key' });
  const sh = sheet_();
  const v = sh.getDataRange().getValues();
  const head = v.shift();
  const col = function (name) { return head.indexOf(name); };
  if (p.action === 'mark') {
    for (let i = 0; i < v.length; i++) {
      if (String(v[i][col('id')]) === p.id) {
        sh.getRange(i + 2, col('status') + 1).setValue(p.status || 'closed');
        sh.getRange(i + 2, col('job') + 1).setValue(p.job || '');
        sh.getRange(i + 2, col('handled') + 1).setValue(new Date().toISOString());
        /* closed: the hold comes off Google Calendar (the app may have done it already) */
        if (p.status === 'closed' && col('ev') >= 0 && v[i][col('ev')]) try { CalendarApp.getCalendarById(String(v[i][col('cal')])).getEventById(v[i][col('ev')] + '@google.com').deleteEvent(); } catch (err) {}
        return json_({ ok: true });
      }
    }
    return json_({ error: 'not found' });
  }
  const since = Date.now() - 60 * 864e5;
  const tz = Session.getScriptTimeZone();
  const rows = v.map(function (r) {
    const o = {};
    head.forEach(function (k, i) { o[k] = r[i] instanceof Date ? (k === 'date' ? Utilities.formatDate(r[i], tz, 'yyyy-MM-dd') : r[i].toISOString()) : String(r[i]).replace(/^'(?=[=+@-])/, ''); });
    return o;
  }).filter(function (o) { return o.id && (o.status === 'new' || Date.parse(o.received) > since); });
  return json_({ ok: true, v: VERSION, rows: rows, blocked: today_('blocked'), overlimit: today_('overlimit'), dupes: today_('dupes'), limit: DAILY_LIMIT });
}

/* ---------- Online booking (Jacob 2026-12-30) ----------
   The booking page (book/ on the app's own address) asks for the open times and holds one. Nothing here books by itself: a hold goes on the
   inspector's Google Calendar and into the Requests sheet, the app turns it into a job on hold, and the company calls to confirm.
   The page only ever gets open times, never what is on the calendar. The rules (days, times, inspectors...) come from the app: setCfg_. */

/* Run this once in the editor (pick "allow" at the top, then Run) so Google asks for permission to read the calendars */
function allow() { CalendarApp.getAllCalendars(); MailApp.getRemainingDailyQuota(); SpreadsheetApp.getActiveSpreadsheet(); }

function cfg_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('BOOK') || '{}') || {}; } catch (e) { return {}; } }
/* A device with older office settings can't put back older rules */
function setCfg_(c) {
  if (!c || typeof c !== 'object') return { error: 'bad request' };
  if (Number(cfg_().rev || 0) > Number(c.rev || 0)) return { ok: true, stale: true, v: VERSION };
  PropertiesService.getScriptProperties().setProperty('BOOK', JSON.stringify(c));
  return { ok: true, v: VERSION };
}
function dmin_(c, ids) { let n = 0; (c.svcs || []).forEach(function (s) { if (ids.indexOf(s.id) >= 0) n += Number(s.m) || 0; }); return Math.max(60, n); }
function plus_(ymd, n) { const p = ymd.split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2] + n)).toISOString().slice(0, 10); }
function at_(c, ymd, hm) { return Utilities.parseDate(ymd + ' ' + hm, c.tz, 'yyyy-MM-dd HH:mm').getTime(); }

/* What each inspector has on the calendar, for the dates that can be booked */
function busy_(c) {
  const now = Date.now(), from = new Date(now - 864e5), to = new Date(now + (Number(c.ahead || 30) + 2) * 864e5), tz = Session.getScriptTimeZone();
  return (c.ins || []).map(function (x) {
    const cal = x.cal && CalendarApp.getCalendarById(x.cal);
    if (!cal) return null;
    const b = { id: x.id, name: x.name, cal: x.cal, off: {}, ev: [], n: {} };
    cal.getEvents(from, to).forEach(function (ev) {
      if (ev.isAllDayEvent()) {
        const e = Utilities.formatDate(ev.getAllDayEndDate(), tz, 'yyyy-MM-dd');
        for (let d = Utilities.formatDate(ev.getAllDayStartDate(), tz, 'yyyy-MM-dd'), k = 0; d < e && k < 400; d = plus_(d, 1), k++) b.off[d] = 1;
        return;
      }
      const s = ev.getStartTime(), d = Utilities.formatDate(s, c.tz, 'yyyy-MM-dd');
      b.ev.push([s.getTime(), ev.getEndTime().getTime()]);
      if (/Inspection: |Property visit: |HOLD/.test(ev.getTitle())) b.n[d] = (b.n[d] || 0) + 1;
    });
    return b;
  }).filter(Boolean);
}
/* Who can take this time: nothing on the calendar within the gap before and after, not off, and not at the most a day */
function who_(c, B, ymd, hm, min) {
  const a = at_(c, ymd, hm), z = a + min * 6e4, gap = Number(c.gap || 0) * 6e4;
  if (a < Date.now() + Number(c.notice || 0) * 36e5) return [];
  return B.filter(function (b) {
    return !b.off[ymd] && (b.n[ymd] || 0) < Number(c.max || 99) && !b.ev.some(function (x) { return x[0] < z + gap && x[1] > a - gap; });
  }).sort(function (x, y) { return (x.n[ymd] || 0) - (y.n[ymd] || 0); });
}
function allowed_(c, ymd, hm) {
  if (!/^\d{4}-\d\d-\d\d$/.test(ymd) || (c.times || []).indexOf(hm) < 0) return false;
  const t = Utilities.formatDate(new Date(), c.tz, 'yyyy-MM-dd'), wd = new Date(ymd + 'T12:00:00Z').getUTCDay();
  return (c.days || []).indexOf(wd) >= 0 && ymd >= t && ymd <= plus_(t, Number(c.ahead || 30));
}
function slots_(p) {
  const c = cfg_();
  if (!c.on) return { ok: true, on: false, co: c.co || '', phone: c.phone || '' };
  const o = { ok: true, on: true, co: c.co, phone: c.phone, note: c.note || '', src: c.src || [], svcs: (c.svcs || []).map(function (s) { return { id: s.id, n: s.n, p: c.price ? s.p : '' }; }), days: [] };
  if (!p.svcs || !p.svcs.length) return o;
  const min = dmin_(c, p.svcs), B = busy_(c), t = Utilities.formatDate(new Date(), c.tz, 'yyyy-MM-dd');
  for (let k = 0; k <= Number(c.ahead || 30); k++) {
    const d = plus_(t, k), L = (c.times || []).filter(function (hm) { return allowed_(c, d, hm) && who_(c, B, d, hm, min).length; });
    if (L.length) o.days.push({ d: d, t: L });
  }
  return o;
}
function book_(b) {
  const c = cfg_(), f = {}, S = function (k, n) { return String(b[k] == null ? '' : b[k]).replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, n); };
  if (!c.on) return { error: 'off' };
  ['first', 'last', 'phone', 'email', 'address', 'city', 'zip', 'date', 'time', 'role', 'agent', 'agent_phone', 'source', 'year', 'sqft'].forEach(function (k) { f[k] = S(k, 120); });
  f.name = (f.first + ' ' + f.last).trim(); f.notes = S('notes', 1000);
  if (spam_({ website: b.website, t: b.t, name: f.name, notes: f.notes, address: f.address, agent: f.agent })) { count_('blocked'); return { error: 'check' }; }
  if (!f.name || f.phone.replace(/\D/g, '').length < 10 || !f.address || !f.city) return { error: 'missing' };
  if (f.email && !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(f.email)) return { error: 'missing' };
  const zips = c.zips || [];
  if (zips.length && zips.indexOf(f.zip.slice(0, 5)) < 0) return { error: 'area', phone: c.phone };
  const sv = (c.svcs || []).filter(function (s) { return (b.svcs || []).indexOf(s.id) >= 0; });
  if (!sv.length || !allowed_(c, f.date, f.time)) return { error: 'taken' };
  const min = dmin_(c, sv.map(function (s) { return s.id; })), lock = LockService.getScriptLock();
  lock.waitLock(20000);
  let row;
  try {
    if (today_('saved') >= DAILY_LIMIT) { count_('overlimit'); return { error: 'limit', phone: c.phone }; }
    const sh = sheet_(), v = sh.getDataRange().getValues(), h = v.shift(), g = function (r, k) { const x = r[h.indexOf(k)]; return x instanceof Date ? Utilities.formatDate(x, Session.getScriptTimeZone(), 'yyyy-MM-dd') : String(x || ''); };
    const norm = function (x) { return String(x || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }, ph = f.phone.replace(/\D/g, '').slice(-10), t = Utilities.formatDate(new Date(), c.tz, 'yyyy-MM-dd');
    const open = v.filter(function (r) { return g(r, 'ev') && g(r, 'date') >= t && g(r, 'status') !== 'closed'; });
    if (open.some(function (r) { return norm(g(r, 'address')) === norm(f.address) && g(r, 'phone').replace(/\D/g, '').slice(-10) === ph; })) { count_('dupes'); return { error: 'dupe', phone: c.phone }; }
    if (open.filter(function (r) { return g(r, 'phone').replace(/\D/g, '').slice(-10) === ph && g(r, 'status') !== 'booked'; }).length >= 3) return { error: 'limit', phone: c.phone };
    /* looked up again now, so two people can't hold the same time */
    const w = who_(c, busy_(c), f.date, f.time, min)[0];
    if (!w) return { error: 'taken' };
    const a = at_(c, f.date, f.time), names = sv.map(function (s) { return s.n; }).join(', ');
    const ev = CalendarApp.getCalendarById(w.cal).createEvent('HOLD \u00b7 Online booking: ' + f.address + ' (' + f.name + ')', new Date(a), new Date(a + min * 6e4), {
      location: [f.address, f.city, f.zip].filter(Boolean).join(', '),
      description: ['CALL TO CONFIRM: ' + f.name + ', ' + f.phone, f.email, names, f.role, f.agent && 'Agent: ' + f.agent + ' ' + f.agent_phone, f.notes && 'Notes: ' + f.notes, 'Booked on the website'].filter(Boolean).join('\n') });
    const o = { id: 'wr-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), received: new Date().toISOString(), status: 'new', services: names, dur: min, insp: w.id, cal: w.cal, ev: ev.getId().replace(/@google\.com$/, '') };
    row = HEAD.map(function (k) { const x = o[k] !== undefined ? o[k] : f[k] || ''; return /^[=+@-]/.test(String(x)) ? "'" + x : String(x); });
    try { sh.appendRow(row); } catch (err) { ev.deleteEvent(); throw err; }
    count_('saved');
  } finally { lock.releaseLock(); }
  const when = Utilities.formatDate(new Date(at_(c, f.date, f.time)), c.tz, "EEEE, MMMM d 'at' h:mm a");
  const to = NOTIFY || c.notify;
  if (to) try { MailApp.sendEmail(to, 'Call to confirm: ' + f.address + ', ' + when, ['A time is on hold from the booking page. Call to confirm it.', '', f.name, f.phone, f.email, '', f.address + ', ' + f.city + ' ' + f.zip, when, sv.map(function (s) { return s.n; }).join(', '), f.role, f.agent && 'Agent: ' + f.agent + ' ' + f.agent_phone, f.notes && 'Notes: ' + f.notes].join('\n')); } catch (err) {}
  if (c.mail && f.email) try { MailApp.sendEmail({ to: f.email, name: c.co || undefined, replyTo: c.notify || undefined, subject: 'We are holding a time for your inspection', body: 'We are holding ' + when + ' for the inspection you asked for.\n\nIt is not booked yet. We will call you to confirm.\n\n' + [c.co, c.phone].filter(Boolean).join('\n') }); } catch (err) {}
  return { ok: true, when: when, co: c.co, phone: c.phone };
}
