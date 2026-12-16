// Unit tests for user accounts and sign-in (src/utils/userAccounts.js): password
// hashing and the rules, usernames, the last-admin guard, session expiry, the
// cookie, and the request gate (including the two things that would quietly
// undo the whole feature — a cookie honoured cross-origin, and a network
// request served because nobody has made an account yet).
//
// Run: `node scripts/user-accounts-test.mjs`
import {
  passwordHash, passwordMatches, passwordProblem, newSalt, MIN_PASSWORD,
  cleanUsername, usernameProblem, cleanName, makeUser, publicUser, findUser,
  userIsActive, isAdmin, adminCount, isLastAdmin, ROLES,
  makeSession, sessionExpired, sessionForToken, liveSessions,
  SESSION_TTL_MS, SESSION_IDLE_MS,
  newToken, hashToken, readCookie, sessionCookie, clearedCookie, cookieNameFor,
  SESSION_COOKIE, SESSION_COOKIE_LOCAL, sameOrigin, isAdminOnly, createAuthGate,
} from '../src/utils/userAccounts.js';

let passed = 0, failed = 0;
const ok = (cond, label, extra = '') => { if (cond) { passed++; } else { failed++; console.log(`  FAIL ${label} ${extra}`); } };

// ---- passwords ----
console.log('\n[Passwords] scrypt, salted, timing-safe');
const salt = newSalt();
ok(/^[0-9a-f]{32}$/.test(salt), 'a salt is 16 random bytes');
ok(newSalt() !== newSalt(), 'every salt is different');
ok(passwordHash('correct horse battery', salt) === passwordHash('correct horse battery', salt), 'same password and salt: same hash');
ok(passwordHash('correct horse battery', salt) !== passwordHash('correct horse battery', newSalt()), 'a different salt: a different hash');
ok(!passwordHash('hunter2hunter2', salt).includes('hunter'), 'the hash does not contain the password');

const u = makeUser({ username: 'Priya', password: 'correct horse battery', name: 'Priya S', role: 'admin' });
ok(passwordMatches('correct horse battery', u), 'the right password matches');
ok(!passwordMatches('correct horse batterx', u), 'a wrong password does not');
ok(!passwordMatches('', u), 'an empty password does not');
ok(!passwordMatches('anything at all', null), 'no such user: never a match');
ok(!passwordMatches('anything at all', { salt, hash: '' }), 'a user with no hash set: never a match');
ok(u.hash && u.salt && !('password' in u), 'the user record keeps a hash and salt, never the password');

console.log('\n[Password rules]');
ok(passwordProblem('tabla-rain') === '' && 'tabla-rain'.length === MIN_PASSWORD, `exactly ${MIN_PASSWORD} characters is allowed`);
ok(passwordProblem('tabla-rai') !== '', `${MIN_PASSWORD - 1} characters is refused`);
ok(passwordProblem('short') !== '', 'too short is refused');
ok(passwordProblem('a'.repeat(201)) !== '', 'absurdly long is refused (scrypt runs on the one server thread)');
ok(passwordProblem('password') !== '', 'a well-known password is refused');
ok(passwordProblem('PASSWORD1') !== '', 'the same in capitals is still refused');
ok(passwordProblem('aaaaaaaaaaaa') !== '', 'one character repeated is refused');
ok(passwordProblem('priyapriya', { username: 'priyapriya' }) !== '', 'the password cannot be the username');
ok(passwordProblem('rain-soaked-tabla') === '', 'an ordinary passphrase is allowed');

// ---- usernames and names ----
console.log('\n[Usernames]');
ok(cleanUsername('  Priya S  ') === 'priyas', 'trimmed, lowercased, spaces dropped');
ok(cleanUsername('a@b!c#d') === 'abcd', 'punctuation that is not . _ - is dropped');
ok(cleanUsername('x'.repeat(80)).length === 40, 'capped at 40');
ok(usernameProblem('a') !== '' && usernameProblem('ab') === '', 'at least two characters');
ok(cleanName('Priya\u0000<script>') === 'Priyascript', 'control characters and angle brackets are stripped from the display name');
ok(makeUser({ username: 'jo', password: 'rain-soaked-tabla' }).name === 'jo', 'no display name given: the username is used');
ok(makeUser({ username: 'jo', password: 'rain-soaked-tabla', role: 'wizard' }).role === 'member', 'an unknown role falls back to member');
ok(ROLES.includes('admin') && ROLES.includes('member'), 'there are exactly the two roles');

console.log('\n[What the browser is told]');
const pub = publicUser(u);
ok(pub.username === 'priya' && pub.role === 'admin', 'the public shape keeps who they are');
ok(!('hash' in pub) && !('salt' in pub), 'the public shape NEVER carries the hash or salt');
ok(publicUser(null) === null, 'no user: null');

// ---- the last admin ----
console.log('\n[Last admin]');
const admin = makeUser({ username: 'amina', password: 'rain-soaked-tabla', role: 'admin' });
const member = makeUser({ username: 'ravi', password: 'rain-soaked-tabla', role: 'member' });
const admin2 = makeUser({ username: 'sunil', password: 'rain-soaked-tabla', role: 'admin' });
ok(adminCount([admin, member]) === 1 && adminCount([admin, admin2, member]) === 2, 'admins are counted');
ok(isLastAdmin([admin, member], admin), 'the only admin is the last admin');
ok(!isLastAdmin([admin, admin2], admin), 'one of two admins is not');
ok(!isLastAdmin([admin, member], member), 'a member is never the last admin');
ok(adminCount([{ ...admin, disabledAt: Date.now() }, member]) === 0, 'a disabled admin does not count');
ok(findUser([admin, member], 'RAVI') === member, 'a user is found whatever the case');
ok(findUser([admin], 'nobody') === null, 'no such user: null');
ok(userIsActive(admin) && !userIsActive({ ...admin, disabledAt: 1 }), 'disabled users are not active');
ok(isAdmin(admin) && !isAdmin(member), 'roles read correctly');

// ---- sessions ----
console.log('\n[Sessions] expiry and lookup');
const token = newToken();
ok(token.length >= 40 && newToken() !== newToken(), 'tokens are long and unique');
ok(/^[0-9a-f]{64}$/.test(hashToken(token)), 'a token is stored as a SHA-256 hash');
const t0 = 1_000_000_000_000;
const sess = makeSession({ userId: u.id, token, label: 'Priya PC', ip: '127.0.0.1', now: t0 });
ok(!('token' in sess) && sess.hash === hashToken(token), 'the session keeps the hash, never the token');
ok(sessionForToken([sess], token, t0) === sess, 'the cookie finds its session');
ok(sessionForToken([sess], newToken(), t0) === null, 'another token finds nothing');
ok(sessionForToken([sess], '', t0) === null, 'no cookie finds nothing');
ok(sessionForToken([sess], token, t0 + SESSION_IDLE_MS + 1) === null, 'an unused session goes stale');
ok(sessionForToken([{ ...sess, lastSeen: t0 + SESSION_TTL_MS }], token, t0 + SESSION_TTL_MS + 1) === null,
  'a session kept alive still dies at the absolute limit');
ok(!sessionExpired(sess, t0 + SESSION_IDLE_MS - 1) && sessionExpired(sess, t0 + SESSION_IDLE_MS + 1), 'idle timeout');
ok(liveSessions([sess, { ...sess, hash: 'nonsense' }], t0).length === 1, 'a damaged row is dropped');
ok(liveSessions(null, t0).length === 0, 'nothing stored is safe');

// ---- the cookie ----
console.log('\n[Cookie] flags');
const secureCookie = sessionCookie(token, { secure: true });
ok(secureCookie.startsWith(`${SESSION_COOKIE}=`), 'over HTTPS it uses the __Host- prefix');
for (const flag of ['HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/']) ok(secureCookie.includes(flag), `HTTPS cookie is ${flag}`);
const localCookie = sessionCookie(token, { secure: false });
ok(localCookie.startsWith(`${SESSION_COOKIE_LOCAL}=`), 'on plain loopback it cannot use __Host- (that needs Secure)');
ok(!localCookie.includes('Secure') && localCookie.includes('HttpOnly') && localCookie.includes('SameSite=Strict'),
  'the loopback cookie is still HttpOnly and SameSite=Strict');
ok(cookieNameFor(true) !== cookieNameFor(false), 'the two listeners use different cookie names, so neither replays at the other');
ok(clearedCookie({ secure: true }).includes('Max-Age=0'), 'signing out expires the cookie');
ok(readCookie(`a=1; ${SESSION_COOKIE}=${token}; b=2`, SESSION_COOKIE) === token, 'the cookie is read out of a header');
ok(readCookie('', SESSION_COOKIE) === '', 'no header: empty');

// ---- origin ----
console.log('\n[Origin] a change must come from the app itself');
ok(sameOrigin('https://webill.wefik.in', 'webill.wefik.in', true), 'the app own origin over HTTPS');
ok(sameOrigin('http://127.0.0.1:47371', '127.0.0.1:47371', false), 'the app own origin on loopback');
ok(!sameOrigin('https://evil.example', 'webill.wefik.in', true), 'another site is refused');
ok(!sameOrigin('http://webill.wefik.in', 'webill.wefik.in', true), 'the same name over plain http is refused on the HTTPS listener');
ok(!sameOrigin('', 'webill.wefik.in', true), 'no Origin at all is refused');

// ---- admin-only routes ----
console.log('\n[Admin-only]');
ok(isAdminOnly({ path: '/api/auth/users', method: 'POST' }), 'adding a person is admin-only');
ok(!isAdminOnly({ path: '/api/auth/users', method: 'GET' }), 'seeing who exists is not');
ok(isAdminOnly({ path: '/api/auth/users/abc123', method: 'DELETE' }), 'removing a person is admin-only');
ok(isAdminOnly({ path: '/API/Auth/Users/abc/', method: 'DELETE' }), 'case and a trailing slash do not get around it');
ok(!isAdminOnly({ path: '/api/bills', method: 'POST' }), 'ordinary billing work is not admin-only');

// ---- the gate ----
console.log('\n[Gate] who is asking');
const run = (gate, req) => {
  let nexted = false;
  const res = {
    statusCode: 200, headers: {}, body: '',
    setHeader(k, v) { this.headers[k.toLowerCase()] = v; },
    end(b) { this.body = b || ''; },
  };
  gate(req, res, () => { nexted = true; });
  return { nexted, status: res.statusCode, body: res.body, code: (() => { try { return JSON.parse(res.body).code; } catch { return ''; } })() };
};
const req = (over = {}) => ({
  path: '/api/bills', method: 'GET', headers: {}, socket: {}, fromPc: true, ...over,
});

// No accounts yet.
const empty = createAuthGate({ accounts: () => ({ users: [], sessions: [] }) });
ok(run(empty, req()).nexted, 'no accounts, on this computer: unchanged, the app just works');
const fromNetwork = run(empty, req({ fromPc: false, socket: { encrypted: true } }));
ok(!fromNetwork.nexted && fromNetwork.status === 503 && fromNetwork.code === 'no-accounts',
  'no accounts, over a network: REFUSED, never served openly');

// With accounts.
const live = makeSession({ userId: admin.id, token, now: t0 });
const gate = createAuthGate({
  accounts: () => ({ users: [admin, member, { ...admin2, disabledAt: t0 }], sessions: [live] }),
  now: () => t0,
});
const cookieHeader = `${SESSION_COOKIE_LOCAL}=${token}`;
ok(run(gate, req({ headers: { cookie: cookieHeader } })).nexted, 'a signed-in request passes');
const out = run(gate, req());
ok(!out.nexted && out.status === 401 && out.code === 'signed-out', 'no cookie: 401');
ok(run(gate, req({ headers: { cookie: `${SESSION_COOKIE_LOCAL}=${newToken()}` } })).status === 401, 'an unknown token: 401');

// Once accounts exist, this computer is not trusted either.
ok(run(gate, req({ fromPc: true })).status === 401, 'once accounts exist, even this computer must sign in');

// A disabled user's live session stops working at once.
const disabledSess = makeSession({ userId: admin2.id, token: 'tok-disabled', now: t0 });
const gateDisabled = createAuthGate({
  accounts: () => ({ users: [admin, { ...admin2, disabledAt: t0 }], sessions: [disabledSess] }),
  now: () => t0,
});
ok(run(gateDisabled, req({ headers: { cookie: `${SESSION_COOKIE_LOCAL}=tok-disabled` } })).status === 401,
  'disabling someone kills their open session immediately');

// The page shell loads signed out, or there is nowhere to show the form.
ok(run(gate, req({ path: '/index.html' })).nexted, 'the page shell loads without a session');
ok(run(gate, req({ path: '/assets/app.js' })).nexted, 'its assets load too');
ok(run(gate, req({ path: '/api/auth/login', method: 'POST', headers: { host: 'x', origin: 'http://x' } })).nexted, 'signing in is reachable signed out');
ok(run(gate, req({ path: '/api/auth/state' })).nexted, 'asking whether sign-in is needed is reachable');

// Cross-origin changes.
const csrf = run(gate, req({
  path: '/api/bills', method: 'POST',
  headers: { cookie: cookieHeader, host: '127.0.0.1:47371', origin: 'https://evil.example' },
}));
ok(!csrf.nexted && csrf.status === 403 && csrf.code === 'cross-origin',
  'another site cannot POST with the browser attached cookie');
ok(run(gate, req({
  path: '/api/bills', method: 'POST',
  headers: { cookie: cookieHeader, host: '127.0.0.1:47371', origin: 'http://127.0.0.1:47371' },
})).nexted, 'the app own page can POST');
ok(run(gate, req({
  path: '/api/bills', method: 'POST', headers: { cookie: cookieHeader, host: '127.0.0.1:47371' },
})).status === 403, 'a change with no Origin header at all is refused');

// Roles.
const memberToken = 'tok-member';
const gateMember = createAuthGate({
  accounts: () => ({ users: [admin, member], sessions: [makeSession({ userId: member.id, token: memberToken, now: t0 })] }),
  now: () => t0,
});
const memberCookie = `${SESSION_COOKIE_LOCAL}=${memberToken}`;
const denied = run(gateMember, req({
  path: '/api/auth/users', method: 'POST',
  headers: { cookie: memberCookie, host: 'x', origin: 'http://x' },
}));
ok(!denied.nexted && denied.status === 403 && denied.code === 'admin-only', 'a member cannot add people');
ok(run(gateMember, req({ path: '/api/auth/users', headers: { cookie: memberCookie } })).nexted, 'a member can see who exists');
ok(run(gateMember, req({
  path: '/api/bills', method: 'POST', headers: { cookie: memberCookie, host: 'x', origin: 'http://x' },
})).nexted, 'a member does the ordinary billing work');

// API answers are never cached.
ok(run(gate, req({ headers: { cookie: cookieHeader } })).nexted, 'sanity: signed in');
let seen = '';
gate(req({ headers: { cookie: cookieHeader } }), {
  statusCode: 200, setHeader(k, v) { if (k.toLowerCase() === 'cache-control') seen = v; }, end() {},
}, () => {});
ok(seen === 'no-store', 'API answers carry Cache-Control: no-store');

// lastSeen is refreshed so an active session does not go stale under them.
let touched = null;
const gateTouch = createAuthGate({
  accounts: () => ({ users: [admin], sessions: [live] }), touch: (s) => { touched = s; }, now: () => t0,
});
run(gateTouch, req({ headers: { cookie: cookieHeader } }));
ok(touched === live, 'using the app keeps the session alive');

// A public path still has to know who is asking, or the page can never tell a
// signed-in browser from a signed-out one.
const gateState = createAuthGate({
  accounts: () => ({ users: [admin], sessions: [live] }), now: () => t0,
});
const stateReq = req({ path: '/api/auth/state', headers: { cookie: cookieHeader } });
gateState(stateReq, { statusCode: 200, setHeader() {}, end() {} }, () => {});
ok(stateReq.user === admin, 'a public path still resolves who is signed in');
const stateOut = req({ path: '/api/auth/state' });
gateState(stateOut, { statusCode: 200, setHeader() {}, end() {} }, () => {});
ok(!stateOut.user, 'and reports nobody when signed out');

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
