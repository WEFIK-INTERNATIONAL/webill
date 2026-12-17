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
test('sessions: create, touch extends, expire, drop', () => {
  let t = 0; const s = createSessions({ ttlMs: 1000, now: () => t });
  const tok = s.create();
  t = 900; assert.equal(s.touch(tok), true); // now valid until 1900
  t = 1800; assert.equal(s.touch(tok), true);
  t = 2801; assert.equal(s.touch(tok), false); // idle longer than ttl
  const tok2 = s.create(); s.drop(tok2); assert.equal(s.touch(tok2), false);
  assert.equal(s.touch(''), false);
});
test('login limiter: 5 wrong from one address waits 15 minutes, others unaffected', () => {
  let t = 0; const l = createLoginLimiter({ now: () => t });
  for (let i = 0; i < 5; i++) l.fail('1.1.1.1');
  assert.equal(l.wait('1.1.1.1'), 900);
  assert.equal(l.wait('2.2.2.2'), 0);
  t = 900_000; assert.equal(l.wait('1.1.1.1'), 0);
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
  for (const [m, p] of [['GET', '/login'], ['POST', '/api/auth/login'], ['GET', '/api/auth/status'], ['GET', '/favicon.svg']]) {
    const { res, passed } = run(gate, fakeReq(m, p));
    assert.equal(passed, true, `${m} ${p}`); SECURITY(res);
  }
});
test('gate: live session passes, refreshes cookie, refuses web-copy-off routes with 403 web-copy', () => {
  const sessions = createSessions();
  const gate = createWebLoginGate({ sessions });
  const cookie = `other=1; ${SESSION_COOKIE}=${sessions.create()}`;
  let { res, passed } = run(gate, fakeReq('GET', '/api/bills', cookie));
  assert.equal(passed, true);
  assert.match(String(res.headers['set-cookie']), new RegExp(`^${SESSION_COOKIE}=`));
  assert.equal(res.headers['cache-control'], 'no-store'); SECURITY(res);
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
