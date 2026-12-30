/* Field Inspector: website inspection requests.
   Your website's "Request an inspection" form sends here. Each request is saved as a row in the
   "Requests" sheet of this spreadsheet. The Field Inspector app reads new requests with the key
   below, and marks them booked, quoted or closed. Only someone with the key can read them. */
const KEY = '__KEY__';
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

const HEAD = ['id','received','status','name','phone','email','address','city','zip','date','time','services','role','agent','agent_phone','notes','job','handled','source'];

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
  if (sh.getLastColumn() < HEAD.length) sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]);
  return sh;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function thanks_(ok) {
  return HtmlService.createHtmlOutput('<p style="font-family:sans-serif;font-size:18px;padding:24px">' +
    (ok ? 'Thank you. We got your request and will contact you soon to confirm a time.' : 'Please fill in your name, phone or email, and the property address.') + '</p>');
}

/* The website form posts here */
function doPost(e) {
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
        return json_({ ok: true });
      }
    }
    return json_({ error: 'not found' });
  }
  const since = Date.now() - 60 * 864e5;
  const tz = Session.getScriptTimeZone();
  const rows = v.map(function (r) {
    const o = {};
    head.forEach(function (k, i) { o[k] = r[i] instanceof Date ? (k === 'date' ? Utilities.formatDate(r[i], tz, 'yyyy-MM-dd') : r[i].toISOString()) : String(r[i]); });
    return o;
  }).filter(function (o) { return o.id && (o.status === 'new' || Date.parse(o.received) > since); });
  return json_({ ok: true, rows: rows, blocked: today_('blocked'), overlimit: today_('overlimit'), dupes: today_('dupes'), limit: DAILY_LIMIT });
}
