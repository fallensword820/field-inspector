/* Field Inspector: stay signed in to Google.
   Google only gives the app a 1-hour pass. This script keeps a long-lived key for the company account
   (a "refresh token") and hands each linked phone or computer a fresh 1-hour pass when it asks, so nobody
   has to sign in again. The key never leaves this script. Only devices that were linked by signing in to the
   company account can ask, and you can remove any device from the app (Office settings).

   ONE THING TO FILL IN: paste the Client secret between the quotes on the next line.
   Find it at console.cloud.google.com > APIs & Services > Credentials > the "Field Inspector" OAuth client
   (the one whose Client ID is below) > Client secrets. Keep it private: don't email it or post it. */
const CLIENT_SECRET = '';
const CLIENT_ID = '__CID__';

function doGet() { return out_({ ok: true, app: 'field-inspector-stay', ready: !!CLIENT_SECRET, linked: !!props_().getProperty('rt') }); }

function doPost(e) {
  let p = {};
  try { p = JSON.parse(e.postData.contents); } catch (x) { return out_({ error: 'bad request' }); }
  if (!CLIENT_SECRET) return out_({ error: 'no secret' });
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    if (p.a === 'link') return out_(link_(p));
    const devs = devs_(), id = hash_(p.key || '');
    if (!p.key || String(p.key).length < 32 || !devs[id]) { Utilities.sleep(1500); return out_({ error: 'unknown device' }); }
    devs[id].last = Date.now();
    saveDevs_(devs);
    if (p.a === 'token') return out_(token_(false));
    if (p.a === 'list') return out_({ devices: Object.keys(devs).map(k => ({ id: k.slice(0, 12), name: devs[k].name, added: devs[k].added, last: devs[k].last, me: k === id })) });
    if (p.a === 'remove') {
      Object.keys(devs).forEach(k => { if (k.slice(0, 12) === String(p.id || '') || (p.id === 'me' && k === id)) delete devs[k]; });
      saveDevs_(devs);
      return out_({ ok: true });
    }
    if (p.a === 'off') {   /* sign out everywhere: forget every device and cancel the long-lived key at Google */
      const rt = props_().getProperty('rt');
      if (rt) UrlFetchApp.fetch('https://oauth2.googleapis.com/revoke', { method: 'post', payload: { token: rt }, muteHttpExceptions: true });
      props_().deleteProperty('rt'); props_().deleteProperty('devs'); CacheService.getScriptCache().remove('at');
      return out_({ ok: true });
    }
    return out_({ error: 'bad request' });
  } finally { lock.releaseLock(); }
}

/* A device links itself: the app signs in to the company account (Google's own window) and sends the one-time code here. */
function link_(p) {
  if (!p.code || !p.key || String(p.key).length < 32) return { error: 'bad request' };
  const r = post_({ code: p.code, client_id: CLIENT_ID, client_secret: CLIENT_SECRET, redirect_uri: 'postmessage', grant_type: 'authorization_code' });
  if (r.error) return { error: r.error_description || r.error };
  const me = String(Session.getEffectiveUser().getEmail() || '').toLowerCase(), who = email_(r.access_token);
  if (!me || who !== me) {
    UrlFetchApp.fetch('https://oauth2.googleapis.com/revoke', { method: 'post', payload: { token: r.refresh_token || r.access_token }, muteHttpExceptions: true });
    return { error: 'wrong account', account: who, want: me };
  }
  if (r.refresh_token) props_().setProperty('rt', r.refresh_token);
  else if (!props_().getProperty('rt')) return { error: 'no refresh token' };
  const devs = devs_();
  devs[hash_(p.key)] = { name: String(p.name || 'Device').slice(0, 60), added: Date.now(), last: Date.now() };
  saveDevs_(devs);
  cache_(r);
  return { access_token: r.access_token, expires_in: r.expires_in, account: me };
}

/* A fresh 1-hour pass. Shared by all devices while it has more than 10 minutes left. */
function token_(force) {
  const c = CacheService.getScriptCache().get('at');
  if (c && !force) { const t = JSON.parse(c); if (t.exp - Date.now() > 10 * 60e3) return { access_token: t.t, expires_in: Math.floor((t.exp - Date.now()) / 1000) }; }
  const rt = props_().getProperty('rt');
  if (!rt) return { error: 'relink' };
  const r = post_({ refresh_token: rt, client_id: CLIENT_ID, client_secret: CLIENT_SECRET, grant_type: 'refresh_token' });
  if (r.error === 'invalid_grant') { props_().deleteProperty('rt'); return { error: 'relink' }; }   /* key ran out or was removed at Google */
  if (r.error) return { error: r.error_description || r.error };
  cache_(r);
  return { access_token: r.access_token, expires_in: r.expires_in };
}

function post_(payload) {
  const res = UrlFetchApp.fetch('https://oauth2.googleapis.com/token', { method: 'post', payload: payload, muteHttpExceptions: true });
  try { return JSON.parse(res.getContentText()); } catch (x) { return { error: 'Google did not answer' }; }
}
function email_(t) {
  const res = UrlFetchApp.fetch('https://www.googleapis.com/calendar/v3/calendars/primary?fields=id', { headers: { Authorization: 'Bearer ' + t }, muteHttpExceptions: true });
  try { return String(JSON.parse(res.getContentText()).id || '').toLowerCase(); } catch (x) { return ''; }
}
function cache_(r) { CacheService.getScriptCache().put('at', JSON.stringify({ t: r.access_token, exp: Date.now() + (Number(r.expires_in) || 3600) * 1000 }), 3000); }
function props_() { return PropertiesService.getScriptProperties(); }
function devs_() { try { return JSON.parse(props_().getProperty('devs') || '{}'); } catch (x) { return {}; } }
function saveDevs_(d) { props_().setProperty('devs', JSON.stringify(d)); }
function hash_(s) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s)).map(b => ('0' + (b & 255).toString(16)).slice(-2)).join(''); }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* Run this once from the editor (select "authorize" above and click Run) if Google did not ask for access when you deployed. */
function authorize() { UrlFetchApp.fetch('https://www.google.com'); CacheService.getScriptCache(); Logger.log(Session.getEffectiveUser().getEmail()); }
