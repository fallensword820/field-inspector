/* Field Inspector: automations.
   Runs in your company Google account every 30 minutes, even when the app is closed, and emails clients from your Gmail:
   - booking confirmation, agreement reminder, inspection reminder with the fee, a note to the agent, new time, cancelled
   - after the inspection: invoice, payment reminders, "how did it go" with a Google review link, one-year check-in
   The app sends this script the jobs it needs and the settings you pick (More > Google and automations).
   Turn each one on or off in the app. In practice mode nothing is emailed: each email is only written to the "Sent" sheet. */
const KEY = '__KEY__';
/* The app compares this to know when the script needs to be copied over again */
const VERSION = 2;

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function props_() { return PropertiesService.getScriptProperties(); }
/* The settings hold all the email texts. Google allows 9 KB per saved value, so they are kept in pieces. */
function cfg_() {
  const p = props_().getProperties(); let s = '';
  for (let i = 0; i < +(p.CFGN || 0); i++) s += p['CFG' + i] || '';
  try { return JSON.parse(s || p.CFG || '{}'); } catch (e) { return {}; }
}
function saveCfg_(c) {
  const s = JSON.stringify(c), o = {}; let n = 0;
  for (let i = 0; i < s.length; i += 2500) o['CFG' + n++] = s.slice(i, i + 2500);
  o.CFGN = String(n); props_().setProperties(o);
}

const JOBHEAD = ['id', 'json', 'updated', 'contract', 'invoice', 'review', 'more'];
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
  else if (sh.getLastColumn() < head.length) sh.getRange(1, 1, 1, head.length).setValues([head]);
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
  if (b.action === 'ping') return out_({ ok: true, v: VERSION, account: Session.getEffectiveUser().getEmail() });
  if (b.action === 'config') {
    const lk = LockService.getScriptLock(); lk.waitLock(20000);
    try { saveCfg_(b.config || {}); } finally { lk.releaseLock(); }
    ensureTrigger_(); return out_({ ok: true, v: VERSION });
  }
  if (b.action === 'jobs') {
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      const sh = tab_('Jobs', JOBHEAD), v = sh.getDataRange().getValues(), at = {};
      for (let i = 1; i < v.length; i++) at[v[i][0]] = i + 1;
      (b.jobs || []).forEach(function (j) {
        const s = JSON.stringify(j), row = at[j.id], was = row && v[row - 1], M = was ? parse_(was[6]) : {};
        note_(M, was ? parse_(was[1]) : null, j);
        if (row) { sh.getRange(row, 2, 1, 2).setValues([[s, new Date().toISOString()]]); sh.getRange(row, 7).setValue(JSON.stringify(M)); }
        else { sh.appendRow([j.id, s, new Date().toISOString(), '', '', '', JSON.stringify(M)]); at[j.id] = sh.getLastRow(); v[at[j.id] - 1] = [j.id, s, '', '', '', '', JSON.stringify(M)]; }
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

function parse_(s) { try { return JSON.parse(s || '{}') || {}; } catch (e) { return {}; } }
/* What the script remembers about a job (the "more" column):
   told = the start time the client was last told, booked = when a hold or cancelled job was booked, cx = when it was cancelled,
   confirm / cancelSent / year = sent, remind / agent = the start time that reminder was for, odN + odAt = payment reminders, fail = failed tries */
function note_(M, old, j) {
  const now = Date.now();
  if (!old || !old.startMs || old.hold || j.hold || M.told === undefined) M.told = old && old.startMs && !old.hold && !j.hold ? old.startMs : j.startMs;
  if (old && old.hold && !j.hold) { M.booked = now; delete M.confirm; }
  if (j.cx) { if (old && !old.cx && old.status === 'booked' && !old.hold) M.cx = now; }
  else {
    delete M.cx;
    if (M.cancelSent) { delete M.cancelSent; delete M.confirm; M.booked = now; M.told = 0; }
  }
  /* Automations were just turned back on: what changed meanwhile is old news */
  if (j.base) { M.told = j.startMs; delete M.cx; if (!j.hold) M.confirm = 1; }
}

function esc_(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function money_(n) { n = Math.round((+n || 0) * 100) / 100; return '$' + n.toFixed(n % 1 ? 2 : 0).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

/* Fill {first} {client} {address} {when} {inspector} {company} {phone} {email} {invoice} {fee} {total} {paid} {due} {link} {lines} {pay}.
   A line whose {fee}, {lines}, {pay} or {inspector} is empty is left out, so there is never a "Your inspector: " with no name. Agents never see prices. */
function fill_(t, j, c, link) {
  const lines = j.isAgent ? '' : (j.lines || []).map(function (l) { return l[0] + ': ' + money_(l[1]); }).join('\n') + '\nTotal: ' + money_(j.total) +
    (j.paid ? '\nPaid: ' + money_(j.paid) : '') + '\n' + (j.due > 0 ? 'Balance due: ' + money_(j.due) : 'Paid in full. Thank you!');
  const amt = function (n) { return j.isAgent ? '' : money_(n); };
  const map = { first: String(j.name || '').trim().split(' ')[0] || 'there', client: (j.isAgent ? j.clientName : j.name) || '', address: j.address || '', when: j.when || '', company: c.company || '',
    phone: c.phone || '', email: c.email || '', invoice: j.invoice || '', total: amt(j.total), paid: amt(j.paid), due: amt(j.due), link: link || '', lines: lines,
    fee: !j.isAgent && j.total > 0 ? 'Inspection fee:\n' + lines : '', inspector: j.inspector || '', pay: !j.isAgent && j.due > 0 ? c.pay || (c.invoice && c.invoice.pay) || '' : '' };
  return String(t || '').split('\n').filter(function (l) { return !['fee', 'lines', 'pay', 'inspector'].some(function (k) { return l.indexOf('{' + k + '}') >= 0 && !map[k]; }); }).join('\n')
    .replace(/\n{3,}/g, '\n\n').replace(/\{(\w+)\}/g, function (m, k) { return k in map ? map[k] : m; });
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
  if (!c.practice) try { GmailApp.sendEmail(to, sub, txt, opt); } catch (e) {
    const why = String(e && e.message || e);
    /* Google's daily limit: stop and try again next time. A bad address: 3 tries, then give up, so it never holds up the other clients. */
    if (/too many times|quota|limit/i.test(why)) { const q = new Error(why); q.quota = true; throw q; }
    tab_('Sent', LOGHEAD).appendRow([new Date().toISOString(), j.id, what, to, sub, 'failed: ' + why.slice(0, 200)]);
    return false;
  }
  tab_('Sent', LOGHEAD).appendRow([new Date().toISOString(), j.id, what, to, sub, c.practice ? 'practice' : 'sent']);
  return true;
}

function signed_(c, token) {
  if (!c.signUrl || !c.signSecret || !token) return false;
  try {
    const r = UrlFetchApp.fetch(c.signUrl, { method: 'post', contentType: 'text/plain', payload: JSON.stringify({ action: 'status', secret: c.signSecret, tokens: [token] }), muteHttpExceptions: true });
    const s = (JSON.parse(r.getContentText()).status || {})[token];
    return !!(s && s.at);
  } catch (e) { return false; }
}

const MAIL_ = /^\S+@\S+\.\S+$/;
/* Every 30 minutes */
function run() {
  const lock = LockService.getScriptLock(); if (!lock.tryLock(1000)) return;
  try {
    const c = cfg_();
    if (!c.on) return;
    const sh = tab_('Jobs', JOBHEAD), v = sh.getDataRange().getValues();
    for (let i = 1; i < v.length; i++) {
      const j = parse_(v[i][1]);
      if (!j.id || j.hold || j.noAuto || !j.startMs) continue;
      try { job_(c, sh, i + 1, v[i], j); }
      catch (e) { if (e && e.quota) { tab_('Sent', LOGHEAD).appendRow([new Date().toISOString(), j.id, 'Stopped', '', 'Google daily email limit reached. The rest go out later.', 'failed: ' + e.message]); return; } console.error(j.id, e); }
    }
  } finally { lock.releaseLock(); }
}

/* One job: send whatever is due, and write down each one right after it is sent */
function job_(c, sh, row, r, j) {
  const now = Date.now(), H = 36e5, D = 864e5, M = parse_(r[6]), was = JSON.stringify(M);
  const keep = function () { sh.getRange(row, 7).setValue(JSON.stringify(M)); }, mark = function (col) { sh.getRange(row, col).setValue(new Date().toISOString()); };
  const hasMail = MAIL_.test(j.email || ''), agent = Object.assign({}, j, { isAgent: true, clientName: j.name, name: j.agentName || '', email: j.agentEmail || '' }), hasAgent = MAIL_.test(agent.email);
  const on = function (k) { return c[k] && c[k].on ? c[k] : null; };
  /* Sent (or given up after 3 failed tries)? */
  const tell = function (k, who, what, x, link, btn) {
    if (send_(c, who, what, x.subj, x.body, link || '', btn || '')) { if (M.fail) delete M.fail[k]; return true; }
    M.fail = M.fail || {}; M.fail[k] = (M.fail[k] || 0) + 1; keep(); return M.fail[k] >= 3;
  };
  /* To the client, and a copy to the agent when ticked */
  const both = function (k, what, x) {
    if (hasMail && !tell(k, j, what, x)) return false;
    if (x.agent && hasAgent) try { send_(c, agent, what + ' (agent)', x.subj, x.body, '', ''); } catch (e) { if (!e.quota) throw e; }
    return true;
  };
  /* Someone may still be typing in the booking: wait until it has been left alone for 10 minutes */
  const settled = now - new Date(r[2]).getTime() >= 6e5, ahead = j.startMs > now, soon = function (x) { return ahead && j.startMs - now <= (+x.hours || 24) * H; };
  const rm = on('remind'), ag = on('agent');

  if (j.status === 'cancelled') {
    const cn = on('cancel');
    if (cn && j.cx && M.cx >= (cn.since || 0) && !M.cancelSent && ahead && settled && both('cancel', 'Cancelled', cn)) { M.cancelSent = 1; keep(); }
    return;
  }

  /* Booked: once, for jobs booked after this was turned on */
  const cf = on('confirm'), waiting = cf && hasMail && !M.confirm && ahead && (M.booked || j.createdMs || 0) >= (cf.since || now);
  if (waiting && settled && tell('confirm', j, 'Booking confirmation', cf)) { M.confirm = 1; M.told = j.startMs; if (rm && soon(rm)) M.remind = j.startMs; keep(); }
  const pending = waiting && !M.confirm;

  /* New day or time */
  if (!pending && M.told !== j.startMs) {
    const mv = on('moved');
    if (!mv || M.told === undefined || !ahead) M.told = j.startMs;
    else if (settled && both('moved', 'New time', mv)) { M.told = j.startMs; if (rm && soon(rm)) M.remind = j.startMs; if (ag && mv.agent && soon(ag)) M.agent = j.startMs; keep(); }
  }
  const told = !pending && M.told === j.startMs;

  /* Agreement reminder: not signed yet, inspection coming up within the set hours */
  const k = on('contract');
  if (k && hasMail && !r[3] && j.esignUrl && !j.signed && ahead && j.startMs - now <= (+k.hours || 48) * H) {
    if (signed_(c, j.esignToken) || tell('contract', j, 'Agreement reminder', k, j.esignUrl, 'Review and sign')) mark(4);
  }
  /* Inspection reminder with the fee, and one for the agent. A new time gets a new reminder. */
  if (rm && hasMail && told && M.remind !== j.startMs && soon(rm) && tell('remind', j, 'Inspection reminder', rm)) { M.remind = j.startMs; keep(); }
  if (ag && hasAgent && told && M.agent !== j.startMs && soon(ag) && tell('agent', agent, 'Agent reminder', ag)) { M.agent = j.startMs; keep(); }

  if (hasMail) {
    /* Invoice: the set hours after the inspection ends; only jobs that end after this was turned on */
    const inv = on('invoice');
    if (inv && !r[4] && j.endMs >= (inv.since || now) && now >= j.endMs + (+inv.hours || 0) * H && (!inv.unpaidOnly || j.due > 0) && tell('invoice', j, 'Invoice', inv)) mark(5);
    /* Payment reminder: still owed after the set days, then again every few days, up to the set number of times */
    const od = on('overdue');
    if (od && j.due > 0 && settled && j.endMs >= (od.since || now) && now >= j.endMs + (+od.days || 7) * D && (M.odN || 0) < (+od.times || 3) && now - (M.odAt || 0) >= (+od.every || 7) * D && tell('overdue', j, 'Payment reminder', od)) {
      M.odN = (M.odN || 0) + 1; M.odAt = now; keep();
    }
    /* How did it go + Google review: the set days after the inspection; never more than 30 days late */
    const rv = on('review');
    if (rv && rv.url && !r[5] && !j.noReview && j.endMs >= (rv.since || now) && now >= j.endMs + (+rv.days || 2) * D && now - j.endMs < 30 * D && tell('review', j, 'Review request', rv, rv.url, 'Leave a Google review')) mark(6);
    /* One-year check-in: the set months after the inspection; never more than 30 days late */
    const yr = on('yearly'), at = yr ? j.endMs + (+yr.months || 11) * 30.44 * D : 0;
    if (yr && !M.year && j.endMs >= (yr.since || now) && now >= at && now - at < 30 * D && tell('yearly', j, 'One-year check-in', yr)) { M.year = 1; keep(); }
  }
  if (JSON.stringify(M) !== was) keep();
}
