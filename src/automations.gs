/* Field Inspector: automations.
   Runs in your company Google account every 30 minutes, even when the app is closed, and emails clients from your Gmail:
   - a reminder to sign the agreement before the inspection
   - the invoice after the inspection
   - a Google review request a few days later
   The app sends this script the jobs it needs and the settings you pick (Office settings > Automations).
   Turn each one on or off in the app. In practice mode nothing is emailed: each email is only written to the "Sent" sheet. */
const KEY = '__KEY__';

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function props_() { return PropertiesService.getScriptProperties(); }
function cfg_() { try { return JSON.parse(props_().getProperty('CFG') || '{}'); } catch (e) { return {}; } }

const JOBHEAD = ['id', 'json', 'updated', 'contract', 'invoice', 'review'];
const LOGHEAD = ['time', 'job', 'what', 'to', 'subject', 'mode'];
function book_() {
  let ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    const id = props_().getProperty('SHEET_ID');
    if (id) ss = SpreadsheetApp.openById(id);
    else { ss = SpreadsheetApp.create('Field Inspector automations'); props_().setProperty('SHEET_ID', ss.getId()); }
  }
  return ss;
}
function tab_(name, head) {
  const ss = book_();
  let sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.getRange(1, 1, 1000, head.length).setNumberFormat('@'); sh.appendRow(head); sh.setFrozenRows(1); }
  return sh;
}

function ensureTrigger_() {
  if (!ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'run'; }))
    ScriptApp.newTrigger('run').timeBased().everyMinutes(30).create();
}

/* The app talks to the script here */
function doPost(e) {
  let b;
  try { b = JSON.parse(e.postData.contents); } catch (x) { return out_({ error: 'bad request' }); }
  if (b.key !== KEY) return out_({ error: 'wrong key' });
  if (b.action === 'ping') return out_({ ok: true, account: Session.getEffectiveUser().getEmail() });
  if (b.action === 'config') { props_().setProperty('CFG', JSON.stringify(b.config || {})); ensureTrigger_(); return out_({ ok: true }); }
  if (b.action === 'jobs') {
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      const sh = tab_('Jobs', JOBHEAD), v = sh.getDataRange().getValues(), at = {};
      for (let i = 1; i < v.length; i++) at[v[i][0]] = i + 1;
      (b.jobs || []).forEach(function (j) {
        const s = JSON.stringify(j);
        if (at[j.id]) sh.getRange(at[j.id], 2, 1, 2).setValues([[s, new Date().toISOString()]]);
        else { sh.appendRow([j.id, s, new Date().toISOString(), '', '', '']); at[j.id] = sh.getLastRow(); }
      });
      (b.remove || []).forEach(function (id) { if (at[id]) sh.getRange(at[id], 2).setValue(JSON.stringify({ id: id, status: 'cancelled' })); });
    } finally { lock.releaseLock(); }
    return out_({ ok: true });
  }
  if (b.action === 'log') {
    const v = tab_('Sent', LOGHEAD).getDataRange().getValues(); v.shift();
    return out_({ ok: true, rows: v.slice(-300).reverse().map(function (r) { return { time: String(r[0]), job: String(r[1]), what: String(r[2]), to: String(r[3]), subject: String(r[4]), mode: String(r[5]) }; }) });
  }
  if (b.action === 'run') { run(); return out_({ ok: true }); }
  return out_({ error: 'unknown action' });
}

function esc_(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function money_(n) { n = Math.round((+n || 0) * 100) / 100; return '$' + n.toFixed(n % 1 ? 2 : 0).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

/* Fill {first} {client} {address} {when} {company} {phone} {email} {invoice} {total} {paid} {due} {link} {lines} {pay} */
function fill_(t, j, c, link) {
  const lines = (j.lines || []).map(function (l) { return l[0] + ': ' + money_(l[1]); }).join('\n') + '\nTotal: ' + money_(j.total) +
    (j.paid ? '\nPaid: ' + money_(j.paid) : '') + '\n' + (j.due > 0 ? 'Balance due: ' + money_(j.due) : 'Paid in full. Thank you!');
  const map = { first: String(j.name || '').split(' ')[0] || 'there', client: j.name || '', address: j.address || '', when: j.when || '', company: c.company || '',
    phone: c.phone || '', email: c.email || '', invoice: j.invoice || '', total: money_(j.total), paid: money_(j.paid), due: money_(j.due), link: link || '', lines: lines, pay: j.due > 0 ? (c.invoice && c.invoice.pay) || '' : '' };
  return String(t || '').replace(/\{(\w+)\}/g, function (m, k) { return k in map ? map[k] : m; });
}
function html_(text, link, j) {
  let h = esc_(text).replace(/\n/g, '<br>');
  /* The link becomes a button, with the full address under it, so nothing is hidden (link-only buttons look like phishing) */
  if (link) h = h.split(esc_(link)).join('<a href="' + esc_(link) + '" style="display:inline-block;background:#1f5fa8;color:#fff;text-decoration:none;font-weight:bold;padding:11px 20px;border-radius:8px;margin:6px 0">' + (j._btn || 'Open') + '</a>' +
    '<br><span style="font-size:12px;color:#55626f;word-break:break-all">Or open this link: ' + esc_(link) + '</span>');
  return '<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#1b2530;max-width:560px">' + h + '</div>';
}

function send_(c, j, what, subject, body, link, btn) {
  const to = j.email;
  j._btn = btn;
  const sub = fill_(subject, j, c, link), txt = fill_(body, j, c, link);
  /* Plain and formatted parts say the same words. Reply-To only when it differs from the sending Gmail. */
  const me = String(Session.getEffectiveUser().getEmail() || '').toLowerCase(), rt = String(c.email || '').trim();
  const opt = { htmlBody: html_(txt, link, j) };
  if (c.company) opt.name = c.company;
  if (rt && rt.toLowerCase() !== me) opt.replyTo = rt;
  if (!c.practice) GmailApp.sendEmail(to, sub, txt, opt);
  tab_('Sent', LOGHEAD).appendRow([new Date().toISOString(), j.id, what, to, sub, c.practice ? 'practice' : 'sent']);
}

function signed_(c, token) {
  if (!c.signUrl || !c.signSecret || !token) return false;
  try {
    const r = UrlFetchApp.fetch(c.signUrl, { method: 'post', contentType: 'text/plain', payload: JSON.stringify({ action: 'status', secret: c.signSecret, tokens: [token] }), muteHttpExceptions: true });
    const s = (JSON.parse(r.getContentText()).status || {})[token];
    return !!(s && s.at);
  } catch (e) { return false; }
}

/* Every 30 minutes */
function run() {
  const c = cfg_();
  if (!c.on) return;
  const lock = LockService.getScriptLock(); if (!lock.tryLock(1000)) return;
  try {
    const sh = tab_('Jobs', JOBHEAD), v = sh.getDataRange().getValues(), now = Date.now(), H = 36e5, D = 864e5;
    for (let i = 1; i < v.length; i++) {
      let j; try { j = JSON.parse(v[i][1]); } catch (e) { continue; }
      if (!j || j.status === 'cancelled' || j.hold || !/\S+@\S+\.\S+/.test(j.email || '')) continue;
      const row = i + 1, done = { contract: v[i][3], invoice: v[i][4], review: v[i][5] }, mark = function (col) { sh.getRange(row, col).setValue(new Date().toISOString()); };
      const k = c.contract || {}, inv = c.invoice || {}, rv = c.review || {};
      /* Agreement reminder: not signed yet, inspection coming up within the set hours */
      if (k.on && !done.contract && j.esignUrl && !j.signed && j.startMs > now && j.startMs - now <= (+k.hours || 48) * H && (k.since || 0) <= now) {
        if (signed_(c, j.esignToken)) mark(4);
        else { send_(c, j, 'Agreement reminder', k.subj, k.body, j.esignUrl, 'Review and sign'); mark(4); }
      }
      /* Invoice: the set hours after the inspection ends; only jobs that end after this was turned on */
      if (inv.on && !done.invoice && j.endMs >= (inv.since || now) && now >= j.endMs + (+inv.hours || 0) * H && (!inv.unpaidOnly || j.due > 0)) {
        send_(c, j, 'Invoice', inv.subj, inv.body, '', ''); mark(5);
      }
      /* Google review: the set days after the inspection; never more than 30 days late */
      if (rv.on && rv.url && !done.review && !j.noReview && j.endMs >= (rv.since || now) && now >= j.endMs + (+rv.days || 2) * D && now - j.endMs < 30 * D) {
        send_(c, j, 'Review request', rv.subj, rv.body, rv.url, 'Leave a Google review'); mark(6);
      }
    }
  } finally { lock.releaseLock(); }
}
