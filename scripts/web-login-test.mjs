// v1.10.90 - the WEFIK team web copy's login (src/utils/webLogin.js): config,
// credentials, sessions, wrong tries, the gate and the login page.
// Run: `node --test scripts/web-login-test.mjs`
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  readWebLoginConfig, credentialsMatch, createSessions, createLoginLimiter, safeNext,
  isOffInWebCopy, createWebLoginGate, loginPageHtml, LOGIN_PAGE_CSP, SESSION_COOKIE,
} from '../src/utils/webLogin.js';

const FULL = { WEBILL_LOGIN_ID: 'team', WEBILL_PASSWORD: 'long-enough-pass', WEBILL_PUBLIC_HOST: 'app.webill.wefik.in' };

test('readWebLoginConfig: none set is desktop mode', () => {
  assert.equal(readWebLoginConfig({}), null);
  assert.equal(readWebLoginConfig({ WEBILL_LOGIN_ID: '', WEBILL_PASSWORD: ' ', WEBILL_PUBLIC_HOST: '' }), null);
});
test('readWebLoginConfig: a partial config names what is missing', () => {
  assert.throws(() => readWebLoginConfig({ WEBILL_LOGIN_ID: 'team' }), /WEBILL_PASSWORD.*WEBILL_PUBLIC_HOST/);
});
test('readWebLoginConfig: short password refused', () => {
  assert.throws(() => readWebLoginConfig({ ...FULL, WEBILL_PASSWORD: 'short' }), /12 characters/);
});
test('readWebLoginConfig: host with scheme, port or path refused', () => {
  for (const h of ['https://app.webill.wefik.in', 'app.webill.wefik.in:443', 'app.webill.wefik.in/x']) {
    assert.throws(() => readWebLoginConfig({ ...FULL, WEBILL_PUBLIC_HOST: h }), /WEBILL_PUBLIC_HOST/, h);
  }
});
test('readWebLoginConfig: full config, host lower-cased', () => {
  assert.deepEqual(readWebLoginConfig({ ...FULL, WEBILL_PUBLIC_HOST: 'App.Webill.Wefik.in' }),
    { loginId: 'team', password: 'long-enough-pass', publicHost: 'app.webill.wefik.in' });
});
test('credentialsMatch: exact ID and password only', () => {
  const cfg = { loginId: 'team', password: 'long-enough-pass' };
  assert.equal(credentialsMatch(cfg, 'team', 'long-enough-pass'), true);
  assert.equal(credentialsMatch(cfg, 'team', 'long-enough-pas'), false);
  assert.equal(credentialsMatch(cfg, 'Team', 'long-enough-pass'), false);
  assert.equal(credentialsMatch(cfg, undefined, undefined), false);
});
test('sessions: 12 hours from sign-in, use does not extend, drop', () => {
  // An open tab checks the server every 5 seconds and every 10 minutes, so a
  // session renewed on use would never end: it lasts ttl from sign-in.
  let t = 0; const s = createSessions({ ttlMs: 1000, now: () => t });
  const tok = s.create();
  t = 900; assert.equal(s.valid(tok), true);
  t = 1000; assert.equal(s.valid(tok), true);
  t = 1001; assert.equal(s.valid(tok), false);
  const tok2 = s.create(); s.drop(tok2); assert.equal(s.valid(tok2), false);
  assert.equal(s.valid(''), false);
});
test('login limiter: 5 wrong from one address waits 15 minutes, others unaffected', () => {
  let t = 0; const l = createLoginLimiter({ now: () => t });
  for (let i = 0; i < 5; i++) l.fail('1.1.1.1');
  assert.equal(l.wait('1.1.1.1'), 900);
  assert.equal(l.wait('2.2.2.2'), 0);
  t = 900_000; assert.equal(l.wait('1.1.1.1'), 0);
});
test('login limiter: one IPv6 /64 counts as one address', () => {
  // IPv6 hands every connection a whole /64, so counting single addresses
  // would give 5 tries to each of its 2^64 addresses.
  const l = createLoginLimiter();
  ['2001:db8:1:2::1', '2001:db8:1:2::2', '2001:0db8:0001:0002:ffff::9', '2001:db8:1:2:a:b:c:d', '2001:DB8:1:2::5'].forEach((ip) => l.fail(ip));
  assert.ok(l.wait('2001:db8:1:2::77') > 0);
  assert.equal(l.wait('2001:db8:1:3::1'), 0);
  for (let i = 0; i < 5; i++) l.fail('::ffff:198.51.100.4');
  assert.ok(l.wait('198.51.100.4') > 0);
  assert.equal(l.wait('198.51.100.5'), 0);
});
test('safeNext keeps same-site paths only', () => {
  assert.equal(safeNext('/settings?tab=x'), '/settings?tab=x');
  for (const bad of ['//evil.example', '/\\evil.example', 'https://evil.example', '', undefined, 'x', '/' + 'a'.repeat(600)]) {
    assert.equal(safeNext(bad), '/', String(bad).slice(0, 30));
  }
});
test('isOffInWebCopy: server-computer actions only', () => {
  const r = (method, path) => ({ method, path });
  for (const [m, p] of [['GET', '/api/check-update'], ['POST', '/api/control-panel/restart'], ['GET', '/api/control-panel/status'],
    ['GET', '/api/phone-access'], ['POST', '/api/pair'], ['POST', '/api/backup-folder'], ['POST', '/API/Control-Panel/restart/']]) {
    assert.equal(isOffInWebCopy(r(m, p)), true, `${m} ${p}`);
  }
  for (const [m, p] of [['GET', '/api/bills'], ['POST', '/api/bills'], ['GET', '/api/export'], ['POST', '/api/import'], ['GET', '/api/backup-folder']]) {
    assert.equal(isOffInWebCopy(r(m, p)), false, `${m} ${p}`);
  }
});

// A request and a response, just enough for the gate.
const fakeReq = (method, url, cookie = '') => {
  const [p] = url.split('?');
  return { method, path: p, originalUrl: url, headers: cookie ? { cookie } : {}, socket: {} };
};
const fakeRes = () => {
  const res = { statusCode: 200, headers: {}, body: '' };
  res.setHeader = (k, v) => { res.headers[k.toLowerCase()] = v; };
  res.getHeader = (k) => res.headers[k.toLowerCase()];
  res.end = (b = '') => { res.body = String(b); res.ended = true; };
  return res;
};
const run = (gate, req) => {
  const res = fakeRes(); let passed = false;
  gate(req, res, () => { passed = true; });
  return { res, passed };
};
const SECURITY = (res) => {
  assert.equal(res.headers['x-frame-options'], 'DENY');
  assert.equal(res.headers['x-content-type-options'], 'nosniff');
  // same-origin, not no-referrer: with no-referrer a browser sends Origin: null
  // on the login form's post, and the server's Origin check refuses it.
  assert.equal(res.headers['referrer-policy'], 'same-origin');
};

test('gate: no session -> 401 for API and non-GET, redirect with next for pages', () => {
  const gate = createWebLoginGate({ sessions: createSessions() });
  let { res, passed } = run(gate, fakeReq('GET', '/api/bills'));
  assert.equal(passed, false); assert.equal(res.statusCode, 401);
  assert.equal(JSON.parse(res.body).code, 'signed-out'); SECURITY(res);
  ({ res, passed } = run(gate, fakeReq('POST', '/x')));
  assert.equal(passed, false); assert.equal(res.statusCode, 401);
  ({ res, passed } = run(gate, fakeReq('GET', '/settings?a=1')));
  assert.equal(passed, false); assert.equal(res.statusCode, 302);
  assert.equal(res.headers.location, '/login?next=%2Fsettings%3Fa%3D1'); SECURITY(res);
});
test('gate: public paths pass without a session', () => {
  const gate = createWebLoginGate({ sessions: createSessions() });
  // Log out too: a session already ended must still be able to wipe the browser.
  for (const [m, p] of [['GET', '/login'], ['POST', '/api/auth/login'], ['POST', '/api/auth/logout'], ['GET', '/api/auth/status'], ['GET', '/favicon.svg']]) {
    const { res, passed } = run(gate, fakeReq(m, p));
    assert.equal(passed, true, `${m} ${p}`); SECURITY(res);
  }
});
test('gate: live session passes, marks API answers not for offline, refuses web-copy-off routes with 403 web-copy', () => {
  const sessions = createSessions();
  const gate = createWebLoginGate({ sessions });
  const cookie = `other=1; ${SESSION_COOKIE}=${sessions.create()}`;
  let { res, passed } = run(gate, fakeReq('GET', '/api/bills', cookie));
  assert.equal(passed, true);
  assert.equal(res.headers['set-cookie'], undefined); // 12 hours from sign-in, not renewed
  assert.equal(res.headers['cache-control'], 'no-store'); SECURITY(res);
  // The service worker keeps no offline copy of these (vite.config.js).
  assert.equal(res.headers['x-webill-offline'], 'no');
  ({ res, passed } = run(gate, fakeReq('GET', '/api/check-update', cookie)));
  assert.equal(passed, false); assert.equal(res.statusCode, 403);
  assert.deepEqual(JSON.parse(res.body), { error: 'Not available in the web copy', code: 'web-copy' });
  ({ res, passed } = run(gate, fakeReq('GET', '/api/bills', `${SESSION_COOKIE}=forged`)));
  assert.equal(passed, false); assert.equal(res.statusCode, 401);
});
test('loginPageHtml escapes next and shows the right message', () => {
  const html = loginPageHtml({ error: 'wait', wait: 120, next: '/"><script>' });
  assert.match(html, /Too many wrong tries/);
  assert.match(html, /2 minutes/);
  assert.doesNotMatch(html, /<script>/);
  assert.match(loginPageHtml({ error: 'wrong' }), /Wrong login ID or password/);
  assert.match(loginPageHtml({}), /Sign in to WEBILL/);
  assert.doesNotMatch(loginPageHtml({}), /Wrong login ID/);
  assert.match(LOGIN_PAGE_CSP, /default-src 'none'/);
  assert.match(LOGIN_PAGE_CSP, /form-action 'self'/);
});
