// v1.10.90 - the WEFIK team web copy: the app on a server, reached through
// Cloudflare Tunnel at WEBILL_PUBLIC_HOST, behind a login.
//
// Off unless WEBILL_LOGIN_ID, WEBILL_PASSWORD and WEBILL_PUBLIC_HOST are all
// set; then every request needs a signed-in session, except the login page and
// its two calls. The login ID and password live only in the server's
// environment: nothing here sends them to the browser. A session is a random
// token in an HttpOnly cookie; only its hash is kept, in memory, so a restart
// signs everyone out. It lasts 12 hours from signing in: an open tab checks the
// server every few seconds, so "12 hours unused" would never come.
//
// Standalone on purpose (Node built-ins and phoneAccess.js only): server.js
// imports it and the release ZIP ships it (build-release-zip.mjs). Unit tests:
// scripts/web-login-test.mjs; with a real server: web-login-server-test.mjs.
import crypto from 'crypto';
import { newToken, hashToken, readCookie, createTryLimiter, normalizeIp } from './phoneAccess.js';

// __Host-: the browser keeps it only over HTTPS, for this exact address, path /.
export const SESSION_COOKIE = '__Host-webill_session';
export const SESSION_MS = 12 * 60 * 60 * 1000;
const COOKIE_ATTRS = 'Path=/; HttpOnly; Secure; SameSite=Strict';
const VARS = ['WEBILL_LOGIN_ID', 'WEBILL_PASSWORD', 'WEBILL_PUBLIC_HOST'];
const HOST_RE = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*$/;

// null = the desktop app (none set). A partial or unsafe setting stops the
// server with a sentence saying what to fix, before it opens the books.
export function readWebLoginConfig(env = process.env) {
  const value = (name) => (String(env[name] ?? '').trim() ? String(env[name]) : '');
  const missing = VARS.filter((name) => !value(name));
  if (missing.length === VARS.length) return null;
  if (missing.length) {
    throw new Error(`The WEBILL web copy needs all three of ${VARS.join(', ')}. Set ${missing.join(' and ')} too, or none of them for the desktop app.`);
  }
  const password = value('WEBILL_PASSWORD');
  if (password.length < 12) throw new Error('WEBILL_PASSWORD must be at least 12 characters long.');
  const publicHost = value('WEBILL_PUBLIC_HOST').trim().toLowerCase();
  if (!HOST_RE.test(publicHost)) {
    throw new Error('WEBILL_PUBLIC_HOST must be the host name only, like app.webill.wefik.in (no https://, port or path).');
  }
  return { loginId: value('WEBILL_LOGIN_ID').trim(), password, publicHost };
}

// Both compared in full, in constant time, so the answer's timing says nothing
// about which part was wrong or how much of it matched.
const digest = (v) => crypto.createHash('sha256').update(String(v ?? '')).digest();
export function credentialsMatch(cfg, loginId, password) {
  const idOk = crypto.timingSafeEqual(digest(loginId), digest(cfg.loginId));
  const passwordOk = crypto.timingSafeEqual(digest(password), digest(cfg.password));
  return idOk && passwordOk;
}

export function createSessions({ ttlMs = SESSION_MS, now = Date.now } = {}) {
  const live = new Map(); // token hash -> expires at
  return {
    create() {
      const t = now();
      for (const [h, until] of live) if (until < t) live.delete(h);
      const token = newToken();
      live.set(hashToken(token), t + ttlMs);
      return token;
    },
    // Signed in, and less than ttlMs ago. Using it does not make it last longer.
    valid(token) {
      if (!token) return false;
      const h = hashToken(token);
      const until = live.get(h);
      if (!until || now() > until) { live.delete(h); return false; }
      return true;
    },
    drop(token) { if (token) live.delete(hashToken(token)); },
  };
}

// Who is counted as one sender: an IPv4 address, or an IPv6 /64 (one
// connection gets a whole /64, so its single addresses would be endless).
export function senderKey(raw) {
  const ip = normalizeIp(raw);
  if (!ip.includes(':')) return ip;
  const [head, tail = ''] = ip.split('::');
  const left = head ? head.split(':') : [];
  const right = tail ? tail.split(':') : [];
  const groups = ip.includes('::') ? [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right] : left;
  return `${groups.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, '')).join(':')}::/64`;
}

// Five wrong in a row from one sender -> that sender waits 15 minutes.
export function createLoginLimiter({ now = Date.now } = {}) {
  const bySender = new Map();
  return {
    wait: (ip) => bySender.get(senderKey(ip))?.wait() ?? 0,
    fail(ip) {
      const key = senderKey(ip);
      // ponytail: forgets every sender past 10,000 (a flood resets the
      // counters); Cloudflare Access in front is the real wall against floods.
      if (!bySender.has(key) && bySender.size >= 10000) bySender.clear();
      if (!bySender.has(key)) bySender.set(key, createTryLimiter({ max: 5, waitMs: 15 * 60 * 1000, maxWaitMs: 15 * 60 * 1000, now }));
      return bySender.get(key).fail();
    },
    reset: (ip) => { bySender.delete(senderKey(ip)); },
  };
}

// The server listens on 127.0.0.1 only, so every request comes from
// cloudflared on the same machine, which sets the visitor's address here.
export const clientIp = (req) => String(req.headers?.['cf-connecting-ip'] || req.socket?.remoteAddress || '').trim();

// Where to go after signing in: a path on this site, never another site
// (//evil.example, /\evil.example, or a tab or space a browser would drop).
export function safeNext(next) {
  const s = typeof next === 'string' ? next : '';
  // eslint-disable-next-line no-control-regex -- refusing control characters is the point
  if (!s.startsWith('/') || s.startsWith('//') || s.startsWith('/\\') || s.length > 500 || /[\x00-\x20\x7f\\]/.test(s)) return '/';
  return s;
}

export const sessionCookie = (token) => `${SESSION_COOKIE}=${token}; ${COOKIE_ATTRS}; Max-Age=${SESSION_MS / 1000}`;
export const clearedSessionCookie = () => `${SESSION_COOKIE}=; ${COOKIE_ATTRS}; Max-Age=0`;

// Things that act on the server's own computer (updates, restart, its
// folders, phone pairing): they make no sense from a browser elsewhere.
export function isOffInWebCopy(req) {
  let p;
  try { p = decodeURIComponent(String(req.path || '')); } catch { return true; }
  p = p.toLowerCase().replace(/\/+/g, '/').replace(/(.)\/$/, '$1');
  if (p === '/api/check-update' || p.startsWith('/api/control-panel/')) return true;
  if (p === '/api/phone-access' || p.startsWith('/api/phone-access/')) return true;
  if (p === '/pair' || p === '/api/pair' || p.startsWith('/api/pair/')) return true;
  if (p === '/api/backup-folder' && req.method !== 'GET') return true;
  return false;
}

// Log out too: a session that already ended must still be able to wipe the
// browser (dropping an unknown token does nothing; the Origin check still runs).
export const PUBLIC_PATHS = new Set(['/login', '/api/auth/login', '/api/auth/logout', '/api/auth/status', '/favicon.svg']);
const SAFE_METHODS = new Set(['GET', 'HEAD']);

const refuse = (res, status, code, error) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify({ error, code }));
};

// The first middleware of the app in the web copy.
export function createWebLoginGate({ sessions }) {
  return function webLoginGate(req, res, next) {
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    // same-origin: other sites never see where the visitor was, and the login
    // form's post still carries Origin (no-referrer would make it 'null').
    res.setHeader('Referrer-Policy', 'same-origin');
    const isApi = String(req.path).startsWith('/api/');
    // The service worker reads this one (vite.config.js): no offline copy of
    // the books in the browser, so none is left behind on a shared computer.
    if (isApi) res.setHeader('X-Webill-Offline', 'no');
    if (PUBLIC_PATHS.has(req.path)) return next();
    const token = readCookie(req.headers.cookie, SESSION_COOKIE);
    if (!sessions.valid(token)) {
      if (isApi || !SAFE_METHODS.has(req.method)) return refuse(res, 401, 'signed-out', 'Your session ended. Sign in again.');
      res.statusCode = 302;
      res.setHeader('Location', `/login?next=${encodeURIComponent(req.originalUrl || req.path)}`);
      res.setHeader('Cache-Control', 'no-store');
      return res.end();
    }
    if (isOffInWebCopy(req)) return refuse(res, 403, 'web-copy', 'Not available in the web copy');
    if (isApi) res.setHeader('Cache-Control', 'no-store');
    return next();
  };
}

// No script at all on the login page: a plain form the server answers.
export const LOGIN_PAGE_CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src data:; form-action 'self'; frame-ancestors 'none'; base-uri 'none'";

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function loginPageHtml({ error = '', wait = 0, next = '/' } = {}) {
  const minutes = Math.max(1, Math.ceil(Number(wait) / 60) || 1);
  const message = error === 'wrong' ? 'Wrong login ID or password.'
    : error === 'wait' ? `Too many wrong tries. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`
      : '';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Sign in · WEBILL</title>
<style>
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:#F8F7FB;color:#30263A;font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{width:100%;max-width:400px;background:#fff;border:1px solid #E7E1F0;border-radius:16px;padding:40px 32px}
.mark{display:flex;align-items:baseline;gap:8px;margin:0 0 32px}
.mark b{font-size:26px;letter-spacing:.08em;color:#702BC5;font-weight:800}
.mark span{font-size:13px;color:#766C80}
h1{margin:0 0 8px;font-size:22px;line-height:1.3;color:#21152E}
p.sub{margin:0 0 24px;color:#766C80;font-size:15px}
label{display:block;margin:0 0 6px;font-weight:600;font-size:14px;color:#21152E}
input{display:block;width:100%;min-height:48px;margin:0 0 20px;padding:10px 14px;border:1px solid #CFC6DC;border-radius:10px;font:inherit;color:#21152E;background:#fff}
input:focus{outline:3px solid #B794E6;outline-offset:1px;border-color:#702BC5}
button{width:100%;min-height:48px;border:0;border-radius:10px;background:#702BC5;color:#fff;font:inherit;font-weight:700;cursor:pointer}
button:hover{background:#6022AD}
button:active{background:#501B91}
button:focus-visible{outline:3px solid #B794E6;outline-offset:2px}
.error{margin:0 0 20px;padding:12px 14px;border-radius:10px;background:#FDECEC;color:#8A1C1C;font-size:14px}
footer{margin-top:24px;text-align:center;font-size:13px;color:#766C80}
</style>
</head>
<body>
<main>
  <div class="mark"><b>WEBILL</b><span>by WEFIK</span></div>
  <h1>Sign in to WEBILL</h1>
  <p class="sub">WEFIK team only.</p>
  ${message ? `<p class="error" role="alert">${esc(message)}</p>` : ''}
  <form method="post" action="/api/auth/login">
    <input type="hidden" name="next" value="${esc(next)}">
    <label for="loginId">Login ID</label>
    <input id="loginId" name="loginId" autocomplete="username" autocapitalize="none" spellcheck="false" required autofocus>
    <label for="password">Password</label>
    <input id="password" name="password" type="password" autocomplete="current-password" required>
    <button type="submit">Sign in</button>
  </form>
  <footer>WEBILL · a WEFIK INTERNATIONAL product</footer>
</main>
</body>
</html>`;
}
