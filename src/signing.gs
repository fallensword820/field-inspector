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
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function esc_(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function paras_(text) { return String(text || '').split('\n').filter(function (l) { return l.trim(); }).map(function (l) { return '<p>' + esc_(l) + '</p>'; }).join(''); }
function when_(iso) { return Utilities.formatDate(new Date(iso), Session.getScriptTimeZone(), "MMMM d, yyyy 'at' h:mm a"); }
function mail_(o, company) { if (company) o.name = company; for (var k in o) if (o[k] === undefined || o[k] === '') delete o[k]; MailApp.sendEmail(o); }

/* Calls from the Field Inspector app */
function doPost(e) {
  var b;
  try { b = JSON.parse(e.postData.contents); } catch (x) { return out_({ error: 'bad request' }); }
  if (b.secret !== SECRET) return out_({ error: 'wrong key' });
  if (b.action === 'ping') return out_({ ok: true, account: Session.getEffectiveUser().getEmail() });
  if (b.action === 'send') {
    var f = read_(b.token);
    if (!f && !/^[A-Za-z0-9]{20,64}$/.test(b.token || '')) return out_({ error: 'bad token' });
    if (f && f.data.signedAt) return out_({ error: 'This agreement is already signed.' });
    var d = { job: b.job, to: b.to, client: b.client, address: b.address, date: b.date, company: b.company, phone: b.phone || '', email: b.email || '', text: b.text, sentAt: new Date().toISOString() };
    save_(b.token, d, f);
    var url = ScriptApp.getService().getUrl() + '?t=' + b.token;
    var first = String(b.client || '').split(' ')[0];
    var html = '<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#1b2530">' +
      '<p>Hi ' + esc_(first) + ',</p><p>Please review and sign the pre-inspection agreement for <b>' + esc_(b.address) + '</b> before your inspection on ' + esc_(b.date) + '. It takes about a minute on your phone.</p>' +
      '<p><a href="' + url + '" style="display:inline-block;background:#1f5fa8;color:#fff;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:8px">Review and sign</a></p>' +
      '<p>Thank you,<br>' + esc_(b.company) + (b.phone ? '<br>' + esc_(b.phone) : '') + '</p></div>';
    mail_({ to: b.to, replyTo: b.email || undefined, subject: 'Please sign: inspection agreement for ' + b.address, htmlBody: html, body: 'Please review and sign your inspection agreement: ' + url }, b.company);
    return out_({ ok: true, url: url });
  }
  if (b.action === 'status') {
    var r = {};
    (b.tokens || []).slice(0, 200).forEach(function (t) {
      var f = read_(t);
      r[t] = f && f.data.signedAt ? { name: f.data.name, at: f.data.signedAt, sig: f.data.sig, text: f.data.text } : f ? { sent: true } : { missing: true };
    });
    return out_({ ok: true, status: r });
  }
  if (b.action === 'cancel') {
    var c = read_(b.token);
    if (c && !c.data.signedAt) c.file.setTrashed(true);
    return out_({ ok: true });
  }
  return out_({ error: 'unknown action' });
}

/* The page the client opens from the email */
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
    'google.script.run.withSuccessHandler(function(){document.querySelector("main").innerHTML="<div class=card><h1>Signed. Thank you!</h1><p>A copy of the signed agreement is on its way to your email.</p></div>"})' +
    '.withFailureHandler(function(e){b.disabled=false;b.textContent="Sign agreement";er.textContent=e.message||"Something went wrong. Please try again."}).sign(' + JSON.stringify(t) + ',n,o.toDataURL("image/png"))};</script>';
}

/* Called from the signing page */
function sign(t, name, sig) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var f = read_(t);
    if (!f) throw new Error('This signing link is not valid any more.');
    if (f.data.signedAt) return 'already';
    name = String(name || '').trim().slice(0, 120);
    if (!name || !/^data:image\/png;base64,/.test(sig || '') || sig.length > 600000) throw new Error('Please type your name and sign.');
    f.data.name = name; f.data.sig = sig; f.data.signedAt = new Date().toISOString(); f.data.consent = 'Ticked "I have read this agreement and agree to sign it electronically."';
    save_(t, f.data, f);
  } finally { lock.releaseLock(); }
  var d = f.data, img = Utilities.newBlob(Utilities.base64Decode(sig.split(',')[1]), 'image/png', 'signature.png');
  var html = '<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5;color:#1b2530"><p>Thank you. Here is your signed copy of the agreement.</p><hr>' + paras_(d.text) +
    '<p><img src="cid:sig" alt="Signature" style="height:80px"><br><b>' + esc_(d.name) + '</b>, Client<br>Signed electronically ' + esc_(when_(d.signedAt)) + '</p></div>';
  mail_({ to: d.to, bcc: Session.getEffectiveUser().getEmail(), subject: 'Signed: inspection agreement for ' + d.address, htmlBody: html, inlineImages: { sig: img } }, d.company);
  return 'ok';
}
