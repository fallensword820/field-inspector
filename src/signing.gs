/* Field Inspector: email signing for the pre-inspection agreement.
   Paste this into a new Apps Script project (script.google.com) while signed in to the company Google account.
   Then Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone. Copy the Web app URL into the app.
   Agreements are kept as files in the "Field Inspector Agreements" folder in this account's Google Drive. */
/* Raise this, and SGVER in the app (src/app/10b-signature-proof.js), when this file changes: the app then says to copy the script again */
var VERSION = 3;
var SECRET = '__SECRET__';
var FOLDER = 'Field Inspector Agreements';

function folder_() {
  var it = DriveApp.getFoldersByName(FOLDER);
  return it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER);
}
function read_(t) {
  if (!/^[A-Za-z0-9]{20,64}$/.test(t || '')) return null;
  var it = folder_().getFilesByName(t + '.json');
  if (!it.hasNext()) return null;
  var file = it.next();
  return { file: file, data: JSON.parse(file.getBlob().getDataAsString()) };
}
function save_(t, data, f) {
  var s = JSON.stringify(data);
  if (f && f.file) f.file.setContent(s); else folder_().createFile(t + '.json', s, 'application/json');
}
/* One signature or cancel at a time. A plain message instead of Google's "lock timeout" when it is busy. */
function locked_(fn) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw new Error('Busy for a moment. Please wait a few seconds and try again.');
  try { return fn(); } finally { lock.releaseLock(); }
}
/* Only a real PNG picture is accepted as a signature: nothing that could add text or code to the signed PDF */
function sigOk_(sig) { return typeof sig === 'string' && sig.length <= 600000 && /^data:image\/png;base64,[A-Za-z0-9+\/]+={0,2}$/.test(sig); }
/* Copy-email state for the app: sent, failed, or still going out (a delivery that started over 3 minutes ago and never finished counts as failed) */
function mailState_(d) {
  if (d.emailedAt) return 'sent';
  if (d.mailErr) return 'failed';
  if (!d.deliverAt) return 'sent'; /* signed before this check existed */
  return Date.now() - Date.parse(d.deliverAt) < 180000 ? 'pending' : 'failed';
}
/* A link the office closed (client signed in person on the inspector's device, or the job was cancelled). Emailing the link again opens it. */
/* What the document is called. The app sends a title for anything that isn't the inspection agreement (a release before a refund). */
function title_(d) { return d.title || 'Inspection agreement'; }
function closedMsg_(d) {
  if (d.closed && d.closed.why === 'withdrawn') return 'There is nothing to sign here any more. Please contact your inspector with any questions.';
  return d.closed && d.closed.why === 'cancelled' ? 'This inspection was cancelled, so there is nothing to sign. Please contact your inspector with any questions.'
    : 'This agreement was already signed in person with your inspector. There is nothing more to do.';
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function esc_(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function paras_(text) { return String(text || '').split('\n').filter(function (l) { return l.trim(); }).map(function (l) { return '<p>' + esc_(l) + '</p>'; }).join(''); }
function when_(iso) { return Utilities.formatDate(new Date(iso), Session.getScriptTimeZone(), "MMMM d, yyyy 'at' h:mm a"); }
function mail_(o, company) { if (company) o.name = company; for (var k in o) if (o[k] === undefined || o[k] === '') delete o[k]; MailApp.sendEmail(o); }
/* Reply-To only when it differs from the sending account: a mismatched Reply-To on a plain message is a small spam signal */
function replyTo_(a) { a = String(a || '').trim(); return a && a.toLowerCase() !== String(Session.getEffectiveUser().getEmail()).toLowerCase() ? a : undefined; }

/* ---------- Proof of signing ----------
   Kept in the agreement's record: d.log (sent, opened, code emailed, signed, each with its time), and from the signing page
   d.dev / d.ua (device and browser), d.ip, d.tz; d.codeAt when a one-time code was entered; d.seal, the fingerprint.
   What the page reports about itself (device, IP address) is a helpful clue, not proof of who the person was. */
var CONSENT = 'I have read this agreement and agree to sign it electronically.';
function sha_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s == null ? '' : s), Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b < 0 ? b + 256 : b).toString(16)).slice(-2); }).join('');
}
/* The fingerprint covers the record ID, name, time, wording and signature. Change any of them and it comes out different.
   The app works it out the same way (SIGP.seal) to check a signed agreement. */
function seal_(d) { return sha_(['FI1', d.token, d.name, d.signedAt, sha_(d.text), sha_(String(d.sig).split(',')[1])].join('\n')); }
/* The record from before this log existed still knows when it was sent */
function log_(d) { return d.log || (d.log = d.sentAt ? [{ e: 'sent', at: d.sentAt, to: d.to }] : []); }
function opens_(d) { var L = log_(d), k = 0; L.forEach(function (x, i) { if (x.e === 'sent') k = i; }); return L.slice(k).filter(function (x) { return x.e === 'opened'; }); }
function clean_(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u001f<>]+/g, ' ').trim().slice(0, n); }
function info_(i) {
  i = i && typeof i === 'object' ? i : {};
  return { dev: clean_(i.dev, 100), ua: clean_(i.ua, 300), tz: clean_(i.tz, 60), ip: /^[0-9a-fA-F:.]{3,45}$/.test(i.ip || '') ? i.ip : '' };
}
/* The signature record as [label, text] lines, for the PDF here and in the app. d.onsite: signed in person on the inspector's device. */
function rec_(d) {
  var R = [], L = d.log || [], add = function (k, v) { if (v) R.push([k, v]); }, op = L.filter(function (x) { return x.e === 'opened'; }), how = function (x) { return when_(x.at) + (x.dev ? ' (' + x.dev + ')' : ''); };
  if (d.onsite) {
    add('How', 'In person, on the inspector\'s device');
    add('Inspector present', d.by);
    add('Agreement shown', d.shownAt && when_(d.shownAt));
  } else {
    var S = L.filter(function (x) { return x.e === 'sent'; });
    if (!S.length) S = [{ at: d.sentAt, to: d.to }];
    S.forEach(function (x, i) { add(i ? 'Link emailed again' : 'Link emailed', 'to ' + (x.to || 'the client') + (x.at ? ' on ' + when_(x.at) : '')); });
    if (op.length) add(op.length > 1 ? 'First opened' : 'Opened', how(op[0]));
    if (op.length > 1) add('Last opened', how(op[op.length - 1]));
    add('Emailed code', d.codeAt && 'A one-time code sent to ' + d.to + ' was entered on ' + when_(d.codeAt));
  }
  add('Signed', 'by ' + d.name + ' on ' + when_(d.signedAt));
  add('Agreed', 'Ticked "' + CONSENT + '"');
  add('Device', d.dev);
  if (d.onsite) add('Location', d.loc ? d.loc.lat + ', ' + d.loc.lng + ' (within about ' + d.loc.ft + ' feet)' : d.locWhy);
  else if (d.seal) add('IP address', d.ip || 'Not available');
  add('Time zone', d.seal && Session.getScriptTimeZone());
  add('Record ID', d.token);
  add('Fingerprint', d.seal);
  return R;
}
/* Runs in the client's browser, not here: page_() puts this function's own text in the page. src/sign.html has the same copy (a test compares them). */
function pageHelp_() {
  var ipP = null;
  return {
    tz: function () { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } },
    /* "Android phone (SM-S928U), Chrome 143" */
    dev: function () {
      var u = navigator.userAgent, h = navigator.userAgentData, m,
        k = /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1) ? 'iPad' : /Android/.test(u) ? (/Mobile/.test(u) ? 'Android phone' : 'Android tablet') : /Windows/.test(u) ? 'Windows computer' : /Macintosh/.test(u) ? 'Mac computer' : /CrOS/.test(u) ? 'Chromebook' : 'Computer',
        b = (m = /Edg\w*\/(\d+)/.exec(u)) ? 'Edge ' + m[1] : (m = /SamsungBrowser\/(\d+)/.exec(u)) ? 'Samsung Internet ' + m[1] : (m = /(?:Firefox|FxiOS)\/(\d+)/.exec(u)) ? 'Firefox ' + m[1] : (m = /(?:Chrome|CriOS)\/(\d+)/.exec(u)) ? 'Chrome ' + m[1] : (m = /Version\/(\d+).*Safari/.exec(u)) ? 'Safari ' + m[1] : 'web browser';
      return new Promise(function (ok) {
        var end = function (x) { ok(k + (x ? ' (' + x + ')' : '') + ', ' + b); };
        setTimeout(end, 1500);
        if (h && h.getHighEntropyValues) h.getHighEntropyValues(['model']).then(function (v) { end(v.model); }, function () { end(); }); else end();
      });
    },
    /* The internet (IP) address, from ipify.org, asked once. Gives '' when it can't be had in 4 seconds, so signing never waits longer. */
    ip: function () {
      return ipP || (ipP = new Promise(function (ok) {
        setTimeout(function () { ok(''); }, 4000);
        try { fetch('https://api.ipify.org?format=json', { credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) { ok(String(j.ip || '')); }, function () { ok(''); }); } catch (e) { ok(''); }
      }));
    },
    /* Runs fn once the page is really on a screen (an email scanner often loads pages without showing them) */
    seen: function (fn) {
      if (document.visibilityState === 'visible') return fn();
      document.addEventListener('visibilitychange', function f() { if (document.visibilityState === 'visible') { document.removeEventListener('visibilitychange', f); fn(); } });
    }
  };
}

/* One-time code (off unless the office turned it on): emailed to the address the link went to, good for 15 minutes and 5 tries */
function mask_(a) { return String(a || '').replace(/^(.)[^@]*(?=@)/, '$1\u2022\u2022\u2022'); }
function sendCode(t) {
  return locked_(function () {
    var f = read_(t);
    if (!f) throw new Error('This signing link is not valid any more.');
    var d = f.data, now = Date.now();
    if (d.signedAt || !d.needCode) throw new Error('No code is needed.');
    if (d.closed) throw new Error(closedMsg_(d));
    var S = (d.codeSends || []).filter(function (x) { return now - x < 3600000; });
    if (S.length && now - S[S.length - 1] < 30000) throw new Error('A code was just emailed. Please wait half a minute before asking for another.');
    if (S.length >= 5) throw new Error('Too many codes were asked for. Please try again in an hour, or contact your inspector.');
    var c = ('00000' + parseInt(Utilities.getUuid().replace(/-/g, '').slice(0, 8), 16) % 1000000).slice(-6), who = d.company || 'your inspector';
    try {
      mail_({ to: d.to, replyTo: replyTo_(d.email), subject: 'Your code to sign the ' + (d.title || 'inspection agreement'), body: 'Your code is ' + c + '\n\nType it on the signing page for ' + (d.address || 'your inspection') + '. It works for 15 minutes.\n\nIf you did not ask for this code, you can ignore this email.\n\n' + who,
        htmlBody: '<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#1b2530"><p>Your code is</p><p style="font-size:28px;font-weight:bold;letter-spacing:4px;margin:0 0 14px">' + c + '</p><p>Type it on the signing page for ' + esc_(d.address || 'your inspection') + '. It works for 15 minutes.</p><p>If you did not ask for this code, you can ignore this email.</p><p>' + esc_(who) + '</p></div>' }, d.company);
    } catch (x) { throw new Error('The code could not be emailed. Please try again, or contact your inspector.'); }
    S.push(now); d.codeSends = S; d.code = { h: sha_(t + ':' + c), till: now + 900000, n: 0 };
    log_(d).push({ e: 'code', at: new Date(now).toISOString(), to: d.to });
    save_(t, d, f);
    return mask_(d.to);
  });
}
function checkCode_(t, f, code) {
  var d = f.data, c = d.code;
  if (!c) throw new Error('Please tap "Email me a code" first.');
  if (Date.now() > c.till) throw new Error('That code is too old. Please ask for a new one.');
  if (c.n >= 5) throw new Error('Too many tries. Please ask for a new code.');
  if (sha_(t + ':' + String(code || '').replace(/\D/g, '')) !== c.h) { c.n++; save_(t, d, f); throw new Error('That code is not right. Please check the email and try again.'); }
  delete d.code; d.codeAt = new Date().toISOString();
}
/* The signing page says it is on the client's screen. At most 10 are noted for each time the link is emailed. */
function opened(t, info) {
  return locked_(function () {
    var f = read_(t);
    if (!f || f.data.signedAt || f.data.closed || opens_(f.data).length >= 10) return false;
    f.data.log.push({ e: 'opened', at: new Date().toISOString(), dev: info_(info).dev });
    save_(t, f.data, f);
    return true;
  });
}

/* The "please sign" email. The app sends the subject and message (Office settings > Email signing > Email to clients); the fill-ins are done here.
   A line left empty by a blank fill-in (no phone number, say) is dropped.
   The plain-text part and the HTML part say the same words (a short or different plain part looks like spam).
   The link is a button, with the full address under it, so nothing is hidden behind the button. */
var SUBJ0 = 'Your inspection agreement for {address}';
var BODY0 = 'Hi {first},\n\nThank you for scheduling your home inspection with {company}. Your inspection at {address} is on {when}.\n\nBefore then, please read and sign the inspection agreement. It takes about a minute on your phone:\n{link}\n\nIf you have any questions, reply to this email or call {phone}.\n\nThank you,\n{company}\n{phone}';
function letter_(b, url) {
  var map = { first: String(b.client || '').split(' ')[0] || 'there', client: b.client || '', address: b.address || '', when: b.date || '', company: b.company || '', inspector: b.inspector || '', phone: b.phone || '', email: b.email || '' };
  var fill = function (t) { return String(t || '').replace(/\{(\w+)\}/g, function (m, k) { return k in map ? map[k] : m; }); };
  var subject = fill(b.subject || SUBJ0).replace(/\{link\}/g, '').replace(/\s+/g, ' ').trim();
  var body = String(b.body || BODY0).replace(/\r/g, '').split('\n').map(fill).filter(function (l, i, a) { return l.trim() || !/\{\w+\}/.test(String(b.body || BODY0).replace(/\r/g, '').split('\n')[i]); }).join('\n').replace(/[ \t]+(?:or[ \t]+)?(?:call|at)[ \t]*([.,])/g, '$1').replace(/\n{3,}/g, '\n\n').trim();
  if (body.indexOf('{link}') < 0) body += '\n\nReview and sign:\n{link}';
  var text = body.split('{link}').join(url);
  var btn = '<a href="' + esc_(url) + '" style="display:inline-block;background:#1f5fa8;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:8px;margin:4px 0">Review and sign</a>' +
    '<br><span style="font-size:12px;color:#55626f;word-break:break-all">Or open this link: ' + esc_(url) + '</span>';
  var html = body.split('\n\n').map(function (para) {
    return '<p style="margin:0 0 14px">' + para.split('\n').map(function (l) { return esc_(l).split('{link}').join(btn); }).join('<br>') + '</p>';
  }).join('');
  return { subject: subject, text: text, html: '<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#1b2530;max-width:560px">' + html + '</div>' };
}

/* The link in the email. With "Signing page on the app's own address" on, the app sends its page (https://.../sign/) and the
   client opens that instead of this script's script.google.com page. Both work for the same agreement. */
function signLink_(page, token) {
  var own = ScriptApp.getService().getUrl(), id = (String(own).match(/\/s\/([A-Za-z0-9_-]+)\/(?:exec|dev)/) || [])[1];
  if (id && /^https:\/\/[^\s#?]+\/$/.test(page || '')) return page + '#t=' + token + '&s=' + id;
  return own + '?t=' + token;
}

/* Calls from the Field Inspector app */
function doPost(e) {
  var b;
  try { b = JSON.parse(e.postData.contents); } catch (x) { return out_({ error: 'bad request' }); }
  /* From the signing page on the app's own address (src/sign.html). The agreement's long random token is the key here. */
  if (b.action === 'view') {
    var v = read_(b.token);
    if (!v) return out_({ error: 'not found' });
    var vd = v.data;
    return out_({ ok: true, company: vd.company || '', address: vd.address || '', date: vd.date || '', client: vd.client || '', phone: vd.phone || '', title: vd.title || '', text: vd.text || '', needCode: !vd.signedAt && !!vd.needCode, toMask: vd.needCode ? mask_(vd.to) : '',
      signed: vd.signedAt ? { name: vd.name, at: when_(vd.signedAt) } : null, closed: !vd.signedAt && vd.closed ? closedMsg_(vd) : '' });
  }
  if (b.action === 'sign') {
    try { return out_({ ok: true, result: sign(b.token, b.name, b.sig, b.consent, b.info) }); } catch (x) { return out_({ error: x.message || 'Something went wrong. Please try again.' }); }
  }
  if (b.action === 'opened') { try { opened(b.token, b.info); } catch (x) {} return out_({ ok: true }); }
  if (b.action === 'code') { try { return out_({ ok: true, to: sendCode(b.token) }); } catch (x) { return out_({ error: x.message }); } }
  /* SECRET is filled in by the app's Copy script button; an unfilled script refuses everything below */
  if (SECRET.length < 20 || b.secret !== SECRET) return out_({ error: 'wrong key' });
  if (b.action === 'ping') return out_({ ok: true, v: VERSION, account: Session.getEffectiveUser().getEmail() });
  if (b.action === 'send') {
    if (!/^[A-Za-z0-9]{20,64}$/.test(b.token || '')) return out_({ error: 'bad token' });
    var d = { job: b.job, to: b.to, client: b.client, address: b.address, date: b.date, company: b.company, phone: b.phone || '', email: b.email || '', text: b.text, sentAt: new Date().toISOString() };
    if (b.title) d.title = clean_(b.title, 120);
    if (b.code) d.needCode = true;
    /* Emailed again: the earlier log stays, so the record shows every time it went out. One at a time, so a client signing right now isn't lost. */
    try {
      locked_(function () {
        var f = read_(b.token);
        if (f && f.data.signedAt) throw new Error('This agreement is already signed.');
        d.log = f ? log_(f.data).slice(-60) : [];
        d.log.push({ e: 'sent', at: d.sentAt, to: d.to });
        if (f && f.data.codeSends) d.codeSends = f.data.codeSends;
        save_(b.token, d, f);
      });
    } catch (x) { return out_({ error: x.message }); }
    var url = signLink_(b.page, b.token);
    var m = letter_(b, url);
    mail_({ to: b.to, replyTo: replyTo_(b.email), subject: m.subject, body: m.text, htmlBody: m.html }, b.company);
    return out_({ ok: true, v: VERSION, url: url });
  }
  if (b.action === 'status') {
    var r = {};
    (b.tokens || []).slice(0, 200).forEach(function (t) {
      var f = read_(t);
      r[t] = f && f.data.signedAt ? done_(f.data) : f ? (f.data.closed ? { sent: true, closed: f.data.closed.why } : { sent: true, opened: openSum_(f.data) }) : { missing: true };
    });
    return out_({ ok: true, v: VERSION, status: r });
  }
  /* Office: make the PDF again if it is missing and email the signed copy again */
  if (b.action === 'resend') {
    var g;
    try { g = locked_(function () {
      var x = read_(b.token);
      if (!x || !x.data.signedAt) return null;
      x.data.deliverAt = new Date().toISOString(); delete x.data.emailedAt; delete x.data.mailErr; save_(b.token, x.data, x);
      return x;
    }); } catch (x) { return out_({ error: x.message }); }
    if (!g) return out_({ error: 'This agreement is not signed yet.' });
    deliver_(b.token, g);
    return out_({ ok: true, status: done_(g.data) });
  }
  /* Office: close the link without deleting the record. why: 'onsite' or 'cancelled'. */
  if (b.action === 'close') {
    var res;
    try {
      res = locked_(function () {
        var c = read_(b.token);
        if (!c) return { ok: true, missing: true };
        if (c.data.signedAt) return { ok: true, signed: true };
        c.data.closed = { why: b.why === 'cancelled' || b.why === 'withdrawn' ? b.why : 'onsite', at: new Date().toISOString() };
        save_(b.token, c.data, c);
        return { ok: true };
      });
    } catch (x) { return out_({ error: x.message }); }
    return out_(res);
  }
  if (b.action === 'cancel') {
    try {
      locked_(function () {
        var c = read_(b.token);
        if (c && !c.data.signedAt) c.file.setTrashed(true);
      });
    } catch (x) { return out_({ error: x.message }); }
    return out_({ ok: true });
  }
  return out_({ error: 'unknown action' });
}

function openSum_(d) { var o = opens_(d); return o.length ? { first: o[0].at, last: o[o.length - 1].at, n: o.length } : null; }
function done_(d) {
  return { name: d.name, at: d.signedAt, sig: d.sig, text: d.text, pdf: d.pdfId ? 'https://drive.google.com/file/d/' + d.pdfId + '/view' : '',
    pdfErr: d.pdfId ? '' : (d.pdfErr || ''), mail: mailState_(d), mailErr: d.mailErr || '',
    proof: d.seal ? { token: d.token, log: d.log, dev: d.dev, ua: d.ua, ip: d.ip, tz: d.tz, codeAt: d.codeAt || '', seal: d.seal } : null };
}
/* The page the client opens from the email */
function doGet(e) {
  var t = (e.parameter || {}).t, f = read_(t);
  return HtmlService.createHtmlOutput(page_(f, t)).setTitle(f ? title_(f.data) : 'Inspection agreement').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}
function page_(f, t) {
  var css = '<style>body{font:16px/1.5 Arial,sans-serif;color:#1b2530;background:#eef1f4;margin:0}main{max-width:680px;margin:0 auto;padding:16px}' +
    '.card{background:#fff;border:1px solid #d5dbe2;border-radius:12px;padding:16px;margin-bottom:14px}h1{font-size:20px;margin:0 0 4px}.muted{color:#55626f;font-size:14px}' +
    'input[type=text]{font:inherit;width:100%;box-sizing:border-box;padding:10px;border:1px solid #d5dbe2;border-radius:9px}canvas{width:100%;height:170px;border:2px dashed #b8c2cc;border-radius:10px;background:#fff;touch-action:none;display:block}' +
    'button{font:inherit;font-weight:bold;border-radius:10px;padding:12px 16px;border:1px solid #d5dbe2;background:#f6f8fa;cursor:pointer;min-height:46px}.primary{background:#1f5fa8;border-color:#1f5fa8;color:#fff}' +
    '.row{display:flex;gap:8px}.row button{flex:1}label{display:block;margin:10px 0 4px;font-weight:bold;font-size:14px}.err{color:#b3261e;font-weight:bold}</style>';
  if (!f) return css + '<main><div class="card"><h1>Link not found</h1><p>This signing link is not valid any more. Please contact your inspector.</p></div></main>';
  var d = f.data;
  if (!d.signedAt && d.closed) return css + '<main><div class="card"><h1>' + esc_(d.company || title_(d)) + '</h1><p>' + esc_(closedMsg_(d)) + '</p></div></main>';
  if (d.signedAt) return css + '<main><div class="card"><h1>Signed. Thank you!</h1><p>' + esc_(d.name) + ' signed the ' + esc_(d.title || 'agreement') + ' for ' + esc_(d.address) + ' on ' + esc_(when_(d.signedAt)) + '. A copy was emailed to ' + esc_(d.to) + '.</p></div></main>';
  return css + '<main><div class="card"><h1>' + esc_(d.company || title_(d)) + '</h1><div class="muted">' + (d.title ? '<b>' + esc_(d.title) + '</b><br>' : '') + esc_(d.address) + ' &middot; ' + esc_(d.date) + '</div></div>' +
    '<div class="card">' + paras_(d.text) + '</div>' +
    '<div class="card"><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div><label for="fn">First name</label><input type="text" id="fn" value="' + esc_(split_(d.client)[0]) + '" autocomplete="given-name"></div><div><label for="ln">Last name</label><input type="text" id="ln" value="' + esc_(split_(d.client)[1]) + '" autocomplete="family-name"></div></div>' +
    '<label>Sign with your finger or mouse</label><canvas id="pad"></canvas>' +
    '<p><label style="display:flex;gap:8px;font-weight:normal"><input type="checkbox" id="ok" style="width:22px;height:22px;flex:none"> I have read this agreement and agree to sign it electronically.</label></p>' +
    (d.needCode ? '<label for="code">Code from your email</label><div class="muted" id="codem">For your safety, we email a 6-digit code to ' + esc_(mask_(d.to)) + '.</div><div class="row" style="margin:6px 0 10px"><button type="button" id="getc">Email me a code</button><input type="text" id="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="6 digits" style="flex:1;min-width:0"></div>' : '') +
    '<p class="muted">The date and time, your device and your internet (IP) address are saved with your signature.</p>' +
    '<div class="err" id="err"></div><div class="row"><button type="button" id="clr">Clear</button><button type="button" class="primary" id="go">Sign agreement</button></div></div></main>' +
    '<script>var H=(' + pageHelp_.toString() + ')(),PV=' + (t === 'preview') + ',T0=Date.now(),NC=' + !!d.needCode + ';function el(i){return document.getElementById(i)}' +
    'if(!PV)H.seen(function(){H.dev().then(function(v){google.script.run.opened(' + JSON.stringify(t) + ',{dev:v})})});' +
    'if(!PV){el("pad").addEventListener("pointerdown",H.ip);el("ok").addEventListener("change",H.ip)}' +
    'if(NC)el("getc").onclick=function(){var g=this;g.disabled=true;el("err").textContent="";google.script.run.withSuccessHandler(function(a){el("codem").textContent="Code sent to "+a+". It can take a minute. Check spam too.";g.textContent="Email a new code";setTimeout(function(){g.disabled=false},30000);el("code").focus()}).withFailureHandler(function(e){g.disabled=false;el("err").textContent=e.message}).sendCode(' + JSON.stringify(t) + ')};' +
    'var cv=document.getElementById("pad"),x,ink=false,last=null;' +
    'function fit(){var r=cv.getBoundingClientRect(),p=window.devicePixelRatio||1;cv.width=r.width*p;cv.height=r.height*p;x=cv.getContext("2d");x.scale(p,p);x.lineWidth=2.4;x.lineCap="round";x.lineJoin="round";x.strokeStyle="#0b1d30";ink=false}fit();' +
    'function pt(e){var b=cv.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]}' +
    'cv.addEventListener("pointerdown",function(e){e.preventDefault();cv.setPointerCapture(e.pointerId);last=pt(e);x.beginPath();x.arc(last[0],last[1],1.1,0,7);x.fillStyle="#0b1d30";x.fill();ink=true});' +
    'cv.addEventListener("pointermove",function(e){if(!last)return;var q=pt(e);x.beginPath();x.moveTo(last[0],last[1]);x.lineTo(q[0],q[1]);x.stroke();last=q});' +
    'cv.addEventListener("pointerup",function(){last=null});cv.addEventListener("pointercancel",function(){last=null});' +
    'document.getElementById("clr").onclick=fit;' +
    'document.getElementById("go").onclick=function(){var fn=document.getElementById("fn").value.trim(),ln=document.getElementById("ln").value.trim(),n=fn+" "+ln,er=document.getElementById("err");' +
    'if(!fn||!ln){er.textContent="Please type your first and last name.";return}if(!ink){er.textContent="Please sign in the box.";return}if(!document.getElementById("ok").checked){er.textContent="Please tick the box to agree.";return}var cd=NC?el("code").value.replace(/\\D/g,""):"";if(NC&&cd.length!==6){er.textContent="Please type the 6-digit code from your email.";return}' +
    'var o=document.createElement("canvas");o.width=cv.width;o.height=cv.height;var ox=o.getContext("2d");ox.fillStyle="#fff";ox.fillRect(0,0,o.width,o.height);ox.drawImage(cv,0,0);' +
    'var b=this;b.disabled=true;b.textContent="Saving...";er.textContent="";' +
    'Promise.all([H.dev(),PV?"":H.ip()]).then(function(v){google.script.run.withSuccessHandler(function(r){document.querySelector("main").innerHTML="<div class=card><h1>Signed. Thank you!</h1><p>"+(r==="nomail"?"Your signature is saved. We could not email your copy just now; your inspector will send it to you.":"A copy of the signed agreement is on its way to your email.")+"</p></div>"})' +
    '.withFailureHandler(function(e){b.disabled=false;b.textContent="Sign agreement";er.textContent=e.message||"Something went wrong. Please try again."}).sign(' + JSON.stringify(t) + ',n,o.toDataURL("image/png"),document.getElementById("ok").checked,{dev:v[0],ip:v[1],ua:navigator.userAgent,tz:H.tz(),openFor:Date.now()-T0,code:cd})})};</script>';
}

/* The signed agreement as a printable page, turned into a PDF by Google */
function pdfHtml_(d) {
  return '<html><head><meta charset="utf-8"><style>@page{size:letter;margin:0.7in}body{font-family:Arial,sans-serif;font-size:10.5pt;line-height:1.45;color:#1b2530}' +
    'h1{font-size:15pt;margin:0 0 2px}.co{text-align:center;font-weight:bold;font-size:12pt;letter-spacing:1px;margin-bottom:10px}.meta{color:#55626f;font-size:9.5pt;margin-bottom:12px;border-bottom:1px solid #c9d1d9;padding-bottom:8px}' +
    'p{margin:0 0 7px}.sig{margin-top:18px;page-break-inside:avoid}.sig img{height:70px;display:block;border-bottom:1px solid #1b2530;margin-bottom:4px}' +
    '.rec{margin-top:16px;border:1px solid #c9d1d9;border-radius:6px;padding:8px 10px;font-size:8.5pt;color:#3d4a57;page-break-inside:avoid}.rec b{color:#1b2530}.rec td{vertical-align:top;padding:1px 8px 1px 0;overflow-wrap:anywhere;word-break:break-word}.rec td:first-child{white-space:nowrap}</style></head><body>' +
    '<div class="co">' + esc_(String(d.company || '').toUpperCase()) + '</div><h1>' + esc_(d.title || 'Pre-Inspection Agreement') + '</h1>' +
    '<div class="meta">Property: <b>' + esc_(d.address) + '</b><br>Inspection: ' + esc_(d.date) + '<br>Client: ' + esc_(d.name) + '</div>' + paras_(d.text) +
    '<div class="sig"><img src="' + (sigOk_(d.sig) ? d.sig : '') + '" alt="Signature"><b>' + esc_(d.name) + '</b>, Client<br>Signed electronically ' + esc_(when_(d.signedAt)) + '</div>' +
    '<div class="rec"><b>Electronic signature record</b><table>' + rec_(d).map(function (r) { return '<tr><td>' + esc_(r[0]) + '</td><td>' + esc_(r[1]) + '</td></tr>'; }).join('') + '</table></div></body></html>';
}
function pdfName_(d) { return ('Signed ' + (d.title || 'agreement') + ' ' + String(d.address || '') + ' ' + String(d.signedAt || '').slice(0, 10)).replace(/[^\w ,.#-]+/g, '').trim() + '.pdf'; }

/* The name on the booking to first and last. A company or two people are left empty: whoever signs types their own name. */
function split_(v){v=String(v||'').replace(/\s+/g,' ').trim();var c=v.match(/^(\S+ (?:&|and) \S+) (\S+)$/i);if(c)return[c[1],c[2]];
  if(!v||/[,&+\/;]| and |\b(llc|llp|inc|corp|company|co|trust|estate|properties|homes|group|realty|builders|rentals|investments|church|family)\b/i.test(v))return['',''];
  var w=v.split(' '),i=w.length-1;if(i>1&&/^(jr|sr|ii|iii|iv)\.?$/i.test(w[i]))i--;while(i>1&&/^(van|von|de|del|della|der|den|di|da|la|le|du|dos|st\.?)$/i.test(w[i-1]))i--;return i?[w.slice(0,i).join(' '),w.slice(i).join(' ')]:[v,'']}

/* Called from the signing page. consent must be true: the page sends the "I have read this agreement" tick box.
   Returns 'ok', 'nomail' (signed, but the copy could not be emailed yet) or 'already'.
   Tapping Sign again after a failed email tries the email again instead of saying "already signed". */
function sign(t, name, sig, consent, info) {
  var f = locked_(function () {
    var f = read_(t);
    if (!f) throw new Error('This signing link is not valid any more.');
    var d = f.data, now = new Date().toISOString();
    if (d.signedAt) {
      if (mailState_(d) !== 'failed') return null;
      d.deliverAt = now; save_(t, d, f); return f;
    }
    if (d.closed) throw new Error(closedMsg_(d));
    if (consent !== true) throw new Error('Please tick the box to agree.');
    name = String(name || '').trim().slice(0, 120);
    if (!name || !sigOk_(sig)) throw new Error('Please type your name and sign.');
    if (d.needCode) checkCode_(t, f, info && info.code);
    var i = info_(info), ago = Number(info && info.openFor);
    /* The "opened" note can get lost on a weak signal; the page also says how long it was open */
    if (!opens_(d).length && ago > 0 && ago < 86400000) d.log.push({ e: 'opened', at: new Date(Math.max(Date.parse(now) - ago, Date.parse(d.sentAt) || 0)).toISOString(), dev: i.dev });
    d.name = name; d.sig = sig; d.signedAt = now; d.deliverAt = now; d.consent = 'Ticked "' + CONSENT + '"';
    d.dev = i.dev; d.ua = i.ua; d.ip = i.ip; d.tz = i.tz; d.token = t;
    log_(d).push({ e: 'signed', at: now, dev: i.dev });
    d.seal = seal_(d);
    save_(t, d, f);
    return f;
  });
  if (!f) return 'already';
  return deliver_(t, f) ? 'ok' : 'nomail';
}

/* Makes the signed PDF (if not made yet) and emails the signed copy to the client, with a copy to the company account.
   The signature is already saved. A PDF or email failure is written down (pdfErr / mailErr) so the app can show it and resend. */
function deliver_(t, f) {
  var d = f.data, pdf = null, img = null;
  d.token = t;
  try { img = Utilities.newBlob(Utilities.base64Decode(d.sig.split(',')[1]), 'image/png', 'signature.png'); } catch (err) { img = null; }
  /* Signed PDF: kept next to the record in the Drive folder and attached to both emails. Signing still counts if this fails. */
  try {
    if (d.pdfId) pdf = DriveApp.getFileById(d.pdfId).getBlob().setName(pdfName_(d));
    else {
      pdf = Utilities.newBlob(pdfHtml_(d), 'text/html', 'agreement.html').getAs('application/pdf').setName(pdfName_(d));
      d.pdfId = folder_().createFile(pdf).getId();
    }
    delete d.pdfErr;
  } catch (err) { pdf = null; d.pdfErr = String(err && err.message || err).slice(0, 300); }
  save_(t, d, f);
  try {
    var html = '<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5;color:#1b2530"><p>Thank you. Here is your signed copy of the ' + esc_(d.title || 'agreement') + '.' + (pdf ? ' The signed PDF is attached.' : '') + '</p><hr>' + paras_(d.text) +
      '<p>' + (img ? '<img src="cid:sig" alt="Signature" style="height:80px"><br>' : '') + '<b>' + esc_(d.name) + '</b>, Client<br>Signed electronically ' + esc_(when_(d.signedAt)) + '</p>' + (d.seal ? '<p style="font-size:12px;color:#55626f;word-break:break-all">Record ID: ' + esc_(t) + '<br>Fingerprint of what you signed: ' + esc_(d.seal) + '</p>' : '') + '</div>';
    var txt = 'Thank you. Here is your signed copy of the ' + (d.title || 'inspection agreement') + ' for ' + d.address + '.' + (pdf ? ' The signed PDF is attached.' : '') + '\n\n' + String(d.text || '') +
      '\n\nSigned electronically by ' + d.name + ', ' + when_(d.signedAt) + (d.seal ? '\nRecord ID: ' + t + '\nFingerprint of what you signed: ' + d.seal : '') + '\n\n' + (d.company || '') + (d.phone ? '\n' + d.phone : '');
    html = html.replace('</div>', '<p>' + esc_(d.company || '') + (d.phone ? '<br>' + esc_(d.phone) : '') + '</p></div>');
    mail_({ to: d.to, bcc: Session.getEffectiveUser().getEmail(), replyTo: replyTo_(d.email), subject: 'Your signed ' + (d.title || 'inspection agreement') + ' for ' + d.address, body: txt, htmlBody: html, inlineImages: img ? { sig: img } : undefined, attachments: pdf ? [pdf] : undefined }, d.company);
    d.emailedAt = new Date().toISOString(); delete d.mailErr;
  } catch (err) { d.mailErr = String(err && err.message || err).slice(0, 300); }
  save_(t, d, f);
  return !!d.emailedAt;
}
