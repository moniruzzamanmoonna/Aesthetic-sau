/*
 * Sends new SAU Strangers reports to Telegram. Run every few minutes by
 * .github/workflows/stranger-reports.yml. No dependencies.
 *
 * Secrets (GitHub → Settings → Secrets and variables → Actions), never in the code:
 *   FIREBASE_SERVICE_ACCOUNT, TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID
 *
 * Only the reason, time and room id are sent, never the chat text (read that in stranger-admin.html).
 * Sent reports are remembered in stranger-mod/notified/<reportId>. Logs of a public repo are public,
 * so nothing about a report is printed.
 */
import crypto from 'node:crypto';

const DB = process.env.DB_URL || 'https://aesthetic-sau-default-rtdb.firebaseio.com';
const TG = process.env.TG_URL || 'https://api.telegram.org';
const TOKEN_URL = process.env.TOKEN_URL || 'https://oauth2.googleapis.com/token';
const ADMIN_PAGE = 'https://aesthetic-sau.web.app/stranger-admin.html';
const WINDOW = 48 * 3600 * 1000;      // older reports are never sent (so the first run doesn't resend history)
const MAX_LINES = 10;
const REASON = { abuse: 'গালাগালি / হয়রানি', sexual: 'অশ্লীল / যৌন', spam: 'স্প্যাম', other: 'অন্য কিছু' };

const { FIREBASE_SERVICE_ACCOUNT, TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID } = process.env;
if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
  console.log('TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID are not set yet, nothing to do.');
  process.exit(0);
}

async function accessToken() {
  const sa = JSON.parse(FIREBASE_SERVICE_ACCOUNT);
  const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const iat = Math.floor(Date.now() / 1000);
  const body = b64({ alg: 'RS256', typ: 'JWT' }) + '.' + b64({
    iss: sa.client_email, aud: 'https://oauth2.googleapis.com/token', iat, exp: iat + 600,
    scope: 'https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email'
  });
  const jwt = body + '.' + crypto.sign('RSA-SHA256', Buffer.from(body), sa.private_key).toString('base64url');
  const r = await fetch(TOKEN_URL, { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }) });
  if (!r.ok) throw new Error('Google sign-in failed: HTTP ' + r.status);
  return (await r.json()).access_token;
}
const token = await accessToken();
async function db(path, query = '', opt = {}) {
  const r = await fetch(DB + '/' + path + '.json' + query, { ...opt, headers: { Authorization: 'Bearer ' + token } });
  if (!r.ok) throw new Error('Database ' + path + ': HTTP ' + r.status);
  return r.json();
}

const [reports, handled, notified] = await Promise.all([
  db('stranger-reports', '?orderBy=' + encodeURIComponent('"$key"') + '&limitToLast=200'),
  db('stranger-mod/handled'), db('stranger-mod/notified')
]).then(a => a.map(x => x || {}));

const now = Date.now();
const fresh = Object.entries(reports)
  .filter(([id, r]) => r && r.t > now - WINDOW && !handled[id] && !notified[id])
  .sort((a, b) => a[1].t - b[1].t);

if (fresh.length) {
  const time = t => new Date(t).toLocaleString('bn-BD', { timeZone: 'Asia/Dhaka', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const lines = fresh.slice(0, MAX_LINES).map(([, r]) => '• ' + (REASON[r.r] || REASON.other) + '\n  ' + time(r.t) + ' | রুম ' + r.rid);
  if (fresh.length > MAX_LINES) lines.push('… আরও ' + (fresh.length - MAX_LINES).toLocaleString('bn-BD') + 'টা');
  const text = '🚨 SAU Strangers: ' + fresh.length.toLocaleString('bn-BD') + 'টা নতুন রিপোর্ট\n\n' + lines.join('\n') + '\n\nদেখো: ' + ADMIN_PAGE;
  const r = await fetch(TG + '/bot' + TELEGRAM_BOT_TOKEN + '/sendMessage', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: TELEGRAM_CHAT_ID, text, disable_web_page_preview: true })
  });
  if (!r.ok) throw new Error('Telegram: HTTP ' + r.status + ' ' + ((await r.json().catch(() => ({}))).description || ''));
}
/* remember what was sent, forget entries that are too old to be sent again */
const mark = {};
fresh.forEach(([id]) => { mark[id] = now; });
Object.entries(notified).forEach(([id, t]) => { if (t < now - 2 * WINDOW) mark[id] = null; });
if (Object.keys(mark).length) await db('stranger-mod/notified', '', { method: 'PATCH', body: JSON.stringify(mark) });
console.log('Done. New reports sent: ' + fresh.length);
