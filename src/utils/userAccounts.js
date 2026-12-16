// User accounts and sign-in for WEBILL.
//
// Until now the app had no authentication of its own: it bound to 127.0.0.1
// and trusted whoever was at the keyboard. The PIN lock (AppLock) covers the
// screen, not the API. That is safe for a desktop app and not safe for one
// answering at webill.wefik.in, so this module adds real accounts.
//
// When sign-in applies:
//   - ALWAYS for a request that did not come from this computer. A network
//     request with no session is refused, full stop.
//   - On this computer, once the first account exists. A desktop install with
//     no accounts behaves exactly as it always did, so updating does not lock
//     anyone out of their own books; creating the first account opts in.
//   - If the app is serving to a network and NO account exists yet, every
//     request is refused rather than served openly. An unconfigured public
//     deployment fails closed.
//
// What it reuses from the phone-pairing work (src/utils/phoneAccess.js), which
// already solved the same problems once: scrypt hashing, timing-safe compares,
// storing only a hash of a token, __Host- cookies, exponential-backoff rate
// limiting, and refusing a cross-origin change.
//
// Standalone on purpose (Node built-ins only): server.js imports it and the
// release ZIP ships it (build-release-zip.mjs). Unit tests:
// scripts/accounts-test.mjs.
import crypto from 'crypto';

// ---- cookies ----------------------------------------------------------------
// __Host- is the strongest prefix a browser offers: it is accepted only over
// HTTPS, only for this exact host, only at path /. It CANNOT be used on the
// plain-HTTP loopback listener, so that one gets an ordinary name. The two are
// different cookies on purpose: a session from the loopback listener is not
// replayable at the HTTPS one, or the other way round.
export const SESSION_COOKIE = '__Host-webill_session';
export const SESSION_COOKIE_LOCAL = 'webill_session';
export const cookieNameFor = (secure) => (secure ? SESSION_COOKIE : SESSION_COOKIE_LOCAL);

// A session lasts 30 days at most, and goes stale after 12 hours unused. The
// idle timeout is what protects a shared office machine someone walked away
// from; the absolute one bounds a stolen cookie.
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const SESSION_IDLE_MS = 12 * 60 * 60 * 1000;

export function sessionCookie(token, { secure = true, maxAgeMs = SESSION_TTL_MS } = {}) {
  const name = cookieNameFor(secure);
  const flags = ['Path=/', `Max-Age=${Math.floor(maxAgeMs / 1000)}`, 'HttpOnly', 'SameSite=Strict'];
  if (secure) flags.splice(2, 0, 'Secure');
  return `${name}=${token}; ${flags.join('; ')}`;
}

// Max-Age=0 tells the browser to drop it now. Same flags, or it is not matched.
export function clearedCookie({ secure = true } = {}) {
  const name = cookieNameFor(secure);
  const flags = ['Path=/', 'Max-Age=0', 'HttpOnly', 'SameSite=Strict'];
  if (secure) flags.splice(2, 0, 'Secure');
  return `${name}=; ${flags.join('; ')}`;
}

export function readCookie(header, name) {
  for (const part of String(header || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return '';
}

// ---- tokens -----------------------------------------------------------------
// 256 random bits, so a plain SHA-256 is enough: only the hash is stored, and
// it cannot be turned back into a working cookie. (A password is different —
// it is low-entropy and human-chosen, so it gets scrypt below.)
export const newToken = () => crypto.randomBytes(32).toString('base64url');
export const hashToken = (token) => crypto.createHash('sha256').update(String(token)).digest('hex');
export const newId = () => crypto.randomBytes(8).toString('hex');

// ---- passwords ---------------------------------------------------------------
// scrypt with a per-user salt, the same choice the PIN lock already makes.
export const newSalt = () => crypto.randomBytes(16).toString('hex');
export const passwordHash = (password, salt) =>
  crypto.scryptSync(String(password), String(salt), 32).toString('hex');

// Both sides are run through SHA-256 so the comparison is between two equal
// 32-byte digests from crypto itself. timingSafeEqual throws on a length
// mismatch, and this module is shared with the browser bundle, where naming
// Buffer would not resolve.
const digestOf = (hex) => crypto.createHash('sha256').update(String(hex)).digest();

// Timing-safe, and it still costs a full scrypt when the user does not exist:
// answering "no such user" faster than "wrong password" would hand out a list
// of who works here.
const DUMMY_SALT = 'wefik-webill-dummy-salt-not-a-user';
export function passwordMatches(password, user) {
  const salt = user?.salt || DUMMY_SALT;
  const want = user?.hash || passwordHash('not-a-real-password', DUMMY_SALT);
  const got = passwordHash(password, salt);
  return crypto.timingSafeEqual(digestOf(got), digestOf(want)) && !!user?.hash;
}

export const MIN_PASSWORD = 10;
const WEAK = new Set([
  'password', 'password1', 'passw0rd', '1234567890', '12345678901',
  'qwertyuiop', 'letmein123', 'welcome123', 'admin12345', 'changeme123',
  'webill1234', 'wefik12345', 'iloveyou12', 'adminadmin',
]);

// '' when the password is fine, else a sentence to show the person. These books
// hold real money, so the bar is a little above the usual eight characters.
export function passwordProblem(password, { username = '' } = {}) {
  const p = String(password ?? '');
  if (p.length < MIN_PASSWORD) return `Use at least ${MIN_PASSWORD} characters.`;
  // scrypt runs over whatever is sent; a megabyte of it would be a free way to
  // tie up the one server thread.
  if (p.length > 200) return 'That is too long: use at most 200 characters.';
  if (WEAK.has(p.toLowerCase())) return 'That password is too easy to guess. Pick another.';
  if (username && p.toLowerCase() === String(username).toLowerCase()) return 'The password cannot be the username.';
  if (/^(.)\1*$/.test(p)) return 'That is the same character repeated. Pick another.';
  return '';
}

// ---- users --------------------------------------------------------------------
export const ROLES = ['admin', 'member'];
export const isAdmin = (user) => user?.role === 'admin';

// Lowercase, no spaces: it is typed at sign-in, so it should be unambiguous.
export const cleanUsername = (name) =>
  String(name || '').trim().toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 40);

export function usernameProblem(username) {
  const u = cleanUsername(username);
  if (u.length < 2) return 'Pick a username of at least 2 letters or digits.';
  return '';
}

// eslint-disable-next-line no-control-regex -- stripping control characters is the point
export const cleanName = (name) => String(name || '').replace(/[\x00-\x1f\x7f<>]/g, '').trim().slice(0, 60);

export function makeUser({ username, password, name = '', role = 'member', now = Date.now() }) {
  const salt = newSalt();
  return {
    id: newId(),
    username: cleanUsername(username),
    name: cleanName(name) || cleanUsername(username),
    role: ROLES.includes(role) ? role : 'member',
    salt,
    hash: passwordHash(password, salt),
    createdAt: now,
    passwordAt: now,
    disabledAt: 0,
  };
}

export const userIsActive = (user) => !!user && !user.disabledAt;
export const findUser = (users, username) => {
  const u = cleanUsername(username);
  return (Array.isArray(users) ? users : []).find((x) => x && x.username === u) || null;
};

// What the browser is allowed to know about a user: never the salt or hash.
export const publicUser = (user) => (user ? {
  id: user.id,
  username: user.username,
  name: user.name,
  role: user.role,
  createdAt: user.createdAt || 0,
  disabledAt: user.disabledAt || 0,
} : null);

// Refusing to remove or demote the last admin: a books folder nobody can
// administer is a support call that ends in editing JSON by hand.
export const adminCount = (users) =>
  (Array.isArray(users) ? users : []).filter((u) => isAdmin(u) && userIsActive(u)).length;
export const isLastAdmin = (users, user) => isAdmin(user) && userIsActive(user) && adminCount(users) <= 1;

// ---- sessions -------------------------------------------------------------------
export function makeSession({ userId, token, label = '', ip = '', now = Date.now() }) {
  return {
    id: newId(),
    userId,
    hash: hashToken(token),
    label: cleanName(label),
    ip: String(ip || '').slice(0, 45),
    createdAt: now,
    lastSeen: now,
  };
}

export const sessionExpired = (s, now = Date.now()) =>
  !s || now - (s.createdAt || 0) > SESSION_TTL_MS || now - (s.lastSeen || 0) > SESSION_IDLE_MS;

export const liveSessions = (sessions, now = Date.now()) =>
  (Array.isArray(sessions) ? sessions : []).filter((s) => s && /^[0-9a-f]{64}$/.test(s.hash) && !sessionExpired(s, now));

// The session a cookie names, or null. Expiry is checked here so a stale row
// can never authenticate, whether or not the sweep has run.
export function sessionForToken(sessions, token, now = Date.now()) {
  if (!token) return null;
  const hash = hashToken(token);
  const s = (Array.isArray(sessions) ? sessions : []).find((x) => x && x.hash === hash);
  return s && !sessionExpired(s, now) ? s : null;
}

// ---- what a member may not do ------------------------------------------------
// Managing people is the admin's. Everything else about the books is everyone's:
// WEBILL is WEFIK's own tool, not a multi-tenant service, and inventing a
// permission matrix nobody asked for would only get in the way of the work.
export function isAdminOnly(req) {
  let p;
  try { p = decodeURIComponent(String(req.path || '')); } catch { return true; }
  p = p.toLowerCase().replace(/\/+/g, '/').replace(/(.)\/$/, '$1');
  if (p === '/api/auth/users') return req.method !== 'GET';
  if (/^\/api\/auth\/users\/[^/]+$/.test(p)) return true;
  return false;
}

// Reachable with no session: signing in, asking whether sign-in is needed, and
// signing out (which is harmless and should always work).
export const PUBLIC_PATHS = new Set([
  '/api/auth/state', '/api/auth/login', '/api/auth/logout', '/api/auth/setup',
]);
const SAFE_METHODS = new Set(['GET', 'HEAD']);

// The page shell and its assets load before anyone has signed in — they have to,
// or there is nothing to show the sign-in form in. No books are in them: every
// figure comes from /api, and that is what the gate protects.
const isApiPath = (p) => String(p || '').toLowerCase().startsWith('/api/');

const refuse = (res, status, code, error) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify({ error, code }));
};

// A change carrying a cookie must come from the app's own page. Without this,
// any website open in the same browser could POST to the loopback server and
// the browser would attach the session itself. SameSite=Strict already stops
// that in current browsers; this is the belt to its braces, and it is what
// makes the cookie safe to honour on plain HTTP at all.
export function sameOrigin(origin, hostHeader, secure) {
  if (!origin || !hostHeader) return false;
  const want = `${secure ? 'https' : 'http'}://${String(hostHeader).toLowerCase()}`;
  return String(origin).toLowerCase() === want;
}

// The gate. Runs after the phone gate, which has already decided the request may
// be here at all; this one decides WHO is asking.
//
//   accounts()   -> { users, sessions }
//   touch(s)     -> record that this session was used just now
//   isLocal(req) -> did this come from the computer running WEBILL?
//                   CAREFUL: behind a reverse proxy the connection itself is
//                   from loopback, so this must mean "loopback AND not naming
//                   the public host", or the whole internet reads as local.
//   proxyAuth()  -> the operator has asserted an authenticating proxy is in
//                   front (WEBILL_TRUST_PROXY_AUTH=1), which is the other way
//                   to be sure who is asking.
export function createAuthGate({
  accounts, touch = () => {}, isLocal = (req) => !!req.fromPc,
  proxyAuth = () => false, now = () => Date.now(),
}) {
  return function authGate(req, res, next) {
    const { users = [], sessions = [] } = accounts() || {};
    const anyAccount = users.some(userIsActive);
    const local = isLocal(req);

    // No accounts yet. On this computer that is the old local-first behaviour,
    // deliberately unchanged. From anywhere else it is an unconfigured
    // deployment, and serving the books openly is the one thing it must not do
    // — unless the operator has said a proxy is doing the authenticating.
    if (!anyAccount) {
      if (local || proxyAuth()) return next();
      return refuse(res, 503, 'no-accounts',
        'WEBILL has no accounts yet. Create the first one on the computer running it before using it over a network.');
    }

    if (!isApiPath(req.path)) return next();
    res.setHeader('Cache-Control', 'no-store');

    const secure = !!(req.socket && req.socket.encrypted);
    if (!SAFE_METHODS.has(req.method) && !PUBLIC_PATHS.has(req.path)
      && !sameOrigin(req.headers.origin, req.headers.host, secure)) {
      return refuse(res, 403, 'cross-origin', 'Cross-origin request refused');
    }

    // Who is asking is worked out BEFORE the public-path check, not after:
    // /api/auth/state is public precisely so a signed-out browser can ask, but
    // it still has to report correctly for a signed-IN one. Resolve first,
    // enforce second.
    const token = readCookie(req.headers.cookie, cookieNameFor(secure));
    const session = sessionForToken(sessions, token, now());
    const user = session ? users.find((u) => u.id === session.userId) : null;
    const signedIn = !!session && userIsActive(user);
    if (signedIn) {
      req.user = user;
      req.session = session;
      touch(session);
    }

    if (PUBLIC_PATHS.has(req.path)) return next();
    if (!signedIn) return refuse(res, 401, 'signed-out', 'Sign in to use WEBILL.');

    if (isAdminOnly(req) && !isAdmin(user)) {
      return refuse(res, 403, 'admin-only', 'Only an administrator can manage people.');
    }
    return next();
  };
}
