/* Field Inspector: email signing for the pre-inspection agreement.
   Paste this into a new Apps Script project (script.google.com) while signed in to the company Google account.
   Then Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone. Copy the Web app URL into the app.
   Agreements are kept as files in the "Field Inspector Agreements" folder in this account's Google Drive. */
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
function closedMsg_(d) {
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
    return out_({ ok: true, company: vd.company || '', address: vd.address || '', date: vd.date || '', client: vd.client || '', phone: vd.phone || '', text: vd.text || '',
      signed: vd.signedAt ? { name: vd.name, at: when_(vd.signedAt) } : null, closed: !vd.signedAt && vd.closed ? closedMsg_(vd) : '' });
  }
  if (b.action === 'sign') {
    try { return out_({ ok: true, result: sign(b.token, b.name, b.sig, b.consent) }); } catch (x) { return out_({ error: x.message || 'Something went wrong. Please try again.' }); }
  }
  /* SECRET is filled in by the app's Copy script button; an unfilled script refuses everything below */
  if (SECRET.length < 20 || b.secret !== SECRET) return out_({ error: 'wrong key' });
  if (b.action === 'ping') return out_({ ok: true, account: Session.getEffectiveUser().getEmail() });
  if (b.action === 'send') {
    var f = read_(b.token);
    if (!f && !/^[A-Za-z0-9]{20,64}$/.test(b.token || '')) return out_({ error: 'bad token' });
    if (f && f.data.signedAt) return out_({ error: 'This agreement is already signed.' });
    var d = { job: b.job, to: b.to, client: b.client, address: b.address, date: b.date, company: b.company, phone: b.phone || '', email: b.email || '', text: b.text, sentAt: new Date().toISOString() };
    save_(b.token, d, f);
    var url = signLink_(b.page, b.token);
    var m = letter_(b, url);
    mail_({ to: b.to, replyTo: replyTo_(b.email), subject: m.subject, body: m.text, htmlBody: m.html }, b.company);
    return out_({ ok: true, url: url });
  }
  if (b.action === 'status') {
    var r = {};
    (b.tokens || []).slice(0, 200).forEach(function (t) {
      var f = read_(t);
      r[t] = f && f.data.signedAt ? done_(f.data) : f ? (f.data.closed ? { sent: true, closed: f.data.closed.why } : { sent: true }) : { missing: true };
    });
    return out_({ ok: true, status: r });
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
        c.data.closed = { why: b.why === 'cancelled' ? 'cancelled' : 'onsite', at: new Date().toISOString() };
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

/* The page the client opens from the email */
function done_(d) {
  return { name: d.name, at: d.signedAt, sig: d.sig, text: d.text, pdf: d.pdfId ? 'https://drive.google.com/file/d/' + d.pdfId + '/view' : '',
    pdfErr: d.pdfId ? '' : (d.pdfErr || ''), mail: mailState_(d), mailErr: d.mailErr || '' };
}
function doGet(e) {
  var t = (e.parameter || {}).t, f = read_(t);
  return HtmlService.createHtmlOutput(page_(f, t)).setTitle('Inspection agreement').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}
function page_(f, t) {
  var css = '<style>body{font:16px/1.5 Arial,sans-serif;color:#1b2530;background:#eef1f4;margin:0}main{max-width:680px;margin:0 auto;padding:16px}' +
    '.card{background:#fff;border:1px solid #d5dbe2;border-radius:12px;padding:16px;margin-bottom:14px}h1{font-size:20px;margin:0 0 4px}.muted{color:#55626f;font-size:14px}' +
    'input[type=text]{font:inherit;width:100%;box-sizing:border-box;padding:10px;border:1px solid #d5dbe2;border-radius:9px}canvas{width:100%;height:170px;border:2px dashed #b8c2cc;border-radius:10px;background:#fff;touch-action:none;display:block}' +
    'button{font:inherit;font-weight:bold;border-radius:10px;padding:12px 16px;border:1px solid #d5dbe2;background:#f6f8fa;cursor:pointer;min-height:46px}.primary{background:#1f5fa8;border-color:#1f5fa8;color:#fff}' +
    '.row{display:flex;gap:8px}.row button{flex:1}label{display:block;margin:10px 0 4px;font-weight:bold;font-size:14px}.err{color:#b3261e;font-weight:bold}</style>';
  if (!f) return css + '<main><div class="card"><h1>Link not found</h1><p>This signing link is not valid any more. Please contact your inspector.</p></div></main>';
  var d = f.data;
  if (!d.signedAt && d.closed) return css + '<main><div class="card"><h1>' + esc_(d.company || 'Inspection agreement') + '</h1><p>' + esc_(closedMsg_(d)) + '</p></div></main>';
  if (d.signedAt) return css + '<main><div class="card"><h1>Signed. Thank you!</h1><p>' + esc_(d.name) + ' signed the agreement for ' + esc_(d.address) + ' on ' + esc_(when_(d.signedAt)) + '. A copy was emailed to ' + esc_(d.to) + '.</p></div></main>';
  return css + '<main><div class="card"><h1>' + esc_(d.company || 'Inspection agreement') + '</h1><div class="muted">' + esc_(d.address) + ' &middot; ' + esc_(d.date) + '</div></div>' +
    '<div class="card">' + paras_(d.text) + '</div>' +
    '<div class="card"><label for="nm">Your full name</label><input type="text" id="nm" value="' + esc_(d.client) + '" autocomplete="name">' +
    '<label>Sign with your finger or mouse</label><canvas id="pad"></canvas>' +
    '<p><label style="display:flex;gap:8px;font-weight:normal"><input type="checkbox" id="ok" style="width:22px;height:22px;flex:none"> I have read this agreement and agree to sign it electronically.</label></p>' +
    '<div class="err" id="err"></div><div class="row"><button type="button" id="clr">Clear</button><button type="button" class="primary" id="go">Sign agreement</button></div></div></main>' +
    '<script>var cv=document.getElementById("pad"),x,ink=false,last=null;' +
    'function fit(){var r=cv.getBoundingClientRect(),p=window.devicePixelRatio||1;cv.width=r.width*p;cv.height=r.height*p;x=cv.getContext("2d");x.scale(p,p);x.lineWidth=2.4;x.lineCap="round";x.lineJoin="round";x.strokeStyle="#0b1d30";ink=false}fit();' +
    'function pt(e){var b=cv.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]}' +
    'cv.addEventListener("pointerdown",function(e){e.preventDefault();cv.setPointerCapture(e.pointerId);last=pt(e);x.beginPath();x.arc(last[0],last[1],1.1,0,7);x.fillStyle="#0b1d30";x.fill();ink=true});' +
    'cv.addEventListener("pointermove",function(e){if(!last)return;var q=pt(e);x.beginPath();x.moveTo(last[0],last[1]);x.lineTo(q[0],q[1]);x.stroke();last=q});' +
    'cv.addEventListener("pointerup",function(){last=null});cv.addEventListener("pointercancel",function(){last=null});' +
    'document.getElementById("clr").onclick=fit;' +
    'document.getElementById("go").onclick=function(){var n=document.getElementById("nm").value.trim(),er=document.getElementById("err");' +
    'if(!n){er.textContent="Please type your name.";return}if(!ink){er.textContent="Please sign in the box.";return}if(!document.getElementById("ok").checked){er.textContent="Please tick the box to agree.";return}' +
    'var o=document.createElement("canvas");o.width=cv.width;o.height=cv.height;var ox=o.getContext("2d");ox.fillStyle="#fff";ox.fillRect(0,0,o.width,o.height);ox.drawImage(cv,0,0);' +
    'var b=this;b.disabled=true;b.textContent="Saving...";er.textContent="";' +
    'google.script.run.withSuccessHandler(function(r){document.querySelector("main").innerHTML="<div class=card><h1>Signed. Thank you!</h1><p>"+(r==="nomail"?"Your signature is saved. We could not email your copy just now; your inspector will send it to you.":"A copy of the signed agreement is on its way to your email.")+"</p></div>"})' +
    '.withFailureHandler(function(e){b.disabled=false;b.textContent="Sign agreement";er.textContent=e.message||"Something went wrong. Please try again."}).sign(' + JSON.stringify(t) + ',n,o.toDataURL("image/png"),document.getElementById("ok").checked)};</script>';
}

/* The signed agreement as a printable page, turned into a PDF by Google */
function pdfHtml_(d) {
  return '<html><head><meta charset="utf-8"><style>@page{size:letter;margin:0.7in}body{font-family:Arial,sans-serif;font-size:10.5pt;line-height:1.45;color:#1b2530}' +
    'h1{font-size:15pt;margin:0 0 2px}.co{text-align:center;font-weight:bold;font-size:12pt;letter-spacing:1px;margin-bottom:10px}.meta{color:#55626f;font-size:9.5pt;margin-bottom:12px;border-bottom:1px solid #c9d1d9;padding-bottom:8px}' +
    'p{margin:0 0 7px}.sig{margin-top:18px;page-break-inside:avoid}.sig img{height:70px;display:block;border-bottom:1px solid #1b2530;margin-bottom:4px}' +
    '.rec{margin-top:16px;border:1px solid #c9d1d9;border-radius:6px;padding:8px 10px;font-size:8.5pt;color:#3d4a57;page-break-inside:avoid}.rec b{color:#1b2530}</style></head><body>' +
    '<div class="co">' + esc_(String(d.company || '').toUpperCase()) + '</div><h1>Pre-Inspection Agreement</h1>' +
    '<div class="meta">Property: <b>' + esc_(d.address) + '</b><br>Inspection: ' + esc_(d.date) + '<br>Client: ' + esc_(d.name) + '</div>' + paras_(d.text) +
    '<div class="sig"><img src="' + (sigOk_(d.sig) ? d.sig : '') + '" alt="Signature"><b>' + esc_(d.name) + '</b>, Client<br>Signed electronically ' + esc_(when_(d.signedAt)) + '</div>' +
    '<div class="rec"><b>Electronic signature record</b><br>Signing link emailed to ' + esc_(d.to) + ' on ' + esc_(when_(d.sentAt)) + '.<br>Signed by ' + esc_(d.name) + ' on ' + esc_(when_(d.signedAt)) +
    ', who ticked: "I have read this agreement and agree to sign it electronically."<br>Record ID: ' + esc_(d.token || '') + '</div></body></html>';
}
function pdfName_(d) { return ('Signed agreement ' + String(d.address || '') + ' ' + String(d.signedAt || '').slice(0, 10)).replace(/[^\w ,.#-]+/g, '').trim() + '.pdf'; }

/* Called from the signing page. consent must be true: the page sends the "I have read this agreement" tick box.
   Returns 'ok', 'nomail' (signed, but the copy could not be emailed yet) or 'already'.
   Tapping Sign again after a failed email tries the email again instead of saying "already signed". */
function sign(t, name, sig, consent) {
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
    d.name = name; d.sig = sig; d.signedAt = now; d.deliverAt = now; d.consent = 'Ticked "I have read this agreement and agree to sign it electronically."';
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
    var html = '<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5;color:#1b2530"><p>Thank you. Here is your signed copy of the agreement.' + (pdf ? ' The signed PDF is attached.' : '') + '</p><hr>' + paras_(d.text) +
      '<p>' + (img ? '<img src="cid:sig" alt="Signature" style="height:80px"><br>' : '') + '<b>' + esc_(d.name) + '</b>, Client<br>Signed electronically ' + esc_(when_(d.signedAt)) + '</p></div>';
    var txt = 'Thank you. Here is your signed copy of the inspection agreement for ' + d.address + '.' + (pdf ? ' The signed PDF is attached.' : '') + '\n\n' + String(d.text || '') +
      '\n\nSigned electronically by ' + d.name + ', ' + when_(d.signedAt) + '\n\n' + (d.company || '') + (d.phone ? '\n' + d.phone : '');
    html = html.replace('</div>', '<p>' + esc_(d.company || '') + (d.phone ? '<br>' + esc_(d.phone) : '') + '</p></div>');
    mail_({ to: d.to, bcc: Session.getEffectiveUser().getEmail(), replyTo: replyTo_(d.email), subject: 'Your signed inspection agreement for ' + d.address, body: txt, htmlBody: html, inlineImages: img ? { sig: img } : undefined, attachments: pdf ? [pdf] : undefined }, d.company);
    d.emailedAt = new Date().toISOString(); delete d.mailErr;
  } catch (err) { d.mailErr = String(err && err.message || err).slice(0, 300); }
  save_(t, d, f);
  return !!d.emailedAt;
}
