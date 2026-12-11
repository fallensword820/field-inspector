/* Field Inspector: website inspection requests.
   Your website's "Request an inspection" form sends here. Each request is saved as a row in the
   "Requests" sheet of this spreadsheet. The Field Inspector app reads new requests with the key
   below, and marks them booked, quoted or closed. Only someone with the key can read them. */
const KEY = '__KEY__';
/* Optional: put your email between the quotes to get an email for each new request, e.g. 'you@gmail.com' */
const NOTIFY = '';

const HEAD = ['id','received','status','name','phone','email','address','city','zip','date','time','services','role','agent','agent_phone','notes','job','handled'];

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
  if (p.website) return thanks_(true);                    /* spam trap: real people never fill this hidden box */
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
  try { sheet_().appendRow(row); } finally { lock.releaseLock(); }
  if (NOTIFY) {
    try {
      MailApp.sendEmail(NOTIFY, 'New inspection request: ' + (p.address || ''),
        ['Name: ' + p.name, 'Phone: ' + (p.phone || ''), 'Email: ' + (p.email || ''), 'Property: ' + p.address + ' ' + (p.city || '') + ' ' + (p.zip || ''),
         'Preferred: ' + (p.date || 'any day') + ' ' + (p.time || ''), 'Services: ' + (p.services || ''), 'Agent: ' + (p.agent || '') + ' ' + (p.agent_phone || ''),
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
  return json_({ ok: true, rows: rows });
}
