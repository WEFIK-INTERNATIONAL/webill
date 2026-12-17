// v1.10.90 - the WEFIK team web copy with a real server: a copy of server.js
// in a throw-away folder, its books in another (FGSB_HOME), on a free port,
// called the way cloudflared calls it (127.0.0.1, Host = the public name).
// Run: `node --test scripts/web-login-server-test.mjs`
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { LOGIN_PAGE_CSP } from '../src/utils/webLogin.js';

const ROOT = path.resolve(fileURLToPath(import.meta.url), '..', '..');
const HOST = 'app.webill.test';
const ORIGIN = `https://${HOST}`;
const WEB_ENV = { WEBILL_LOGIN_ID: 'team', WEBILL_PASSWORD: 'correct-horse-battery', WEBILL_PUBLIC_HOST: HOST };
const NO_WEB = { WEBILL_LOGIN_ID: '', WEBILL_PASSWORD: '', WEBILL_PUBLIC_HOST: '' };

const TEMP = fs.mkdtempSync(path.join(os.tmpdir(), 'webill-web-login-'));
const APP = path.join(TEMP, 'app');
for (const f of ['server.js', 'package.json', 'src/utils.js', 'src/brand.js',
  ...fs.readdirSync(path.join(ROOT, 'src/utils')).filter((n) => n.endsWith('.js')).map((n) => `src/utils/${n}`)]) {
  fs.mkdirSync(path.dirname(path.join(APP, f)), { recursive: true });
  fs.copyFileSync(path.join(ROOT, f), path.join(APP, f));
}
fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(APP, 'node_modules'), 'junction');

const children = [];
const freePort = async () => {
  const probe = net.createServer();
  await new Promise((r) => probe.listen(0, '127.0.0.1', r));
  const { port } = probe.address();
  await new Promise((r) => probe.close(r));
  return port;
};
async function start(env, name) {
  const books = path.join(TEMP, name);
  const port = await freePort();
  fs.mkdirSync(path.join(books, 'data'), { recursive: true });
  fs.writeFileSync(path.join(books, 'data', 'port.txt'), String(port));
  const child = spawn(process.execPath, [path.join(APP, 'server.js')], {
    cwd: APP, env: { ...process.env, FGSB_HOME: books, FGSB_PHONE_ACCESS: '', FGSB_PIN: '', ...env }, stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.out = '';
  child.stdout.on('data', (d) => { child.out += d; });
  child.stderr.on('data', (d) => { child.out += d; });
  child.exited = new Promise((r) => child.on('exit', (code) => r(code)));
  children.push(child);
  return { child, port };
}

// http.request, not fetch: fetch will not send a Host header of our choosing.
function call(port, { method = 'GET', path: p = '/', host = HOST, headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const r = http.request({ host: '127.0.0.1', port, method, path: p, headers: { Host: host, ...headers } }, (res) => {
      let text = '';
      res.on('data', (d) => { text += d; });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text, json: () => JSON.parse(text) }));
    });
    r.on('error', reject);
    if (body !== undefined) r.write(body);
    r.end();
  });
}
async function ready(port, child, host) {
  for (let i = 0; i < 200; i++) {
    try { if ((await call(port, { path: '/api/auth/status', host })).status === 200) return; } catch { /* starting */ }
    if (child.exitCode !== null) break;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`server did not start:\n${child.out}`);
}
const login = (port, { loginId = 'team', password = 'correct-horse-battery', next = '/', ip }) => call(port, {
  method: 'POST', path: '/api/auth/login',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: ORIGIN, 'CF-Connecting-IP': ip },
  body: new URLSearchParams({ loginId, password, next }).toString(),
});
const cookieOf = (res) => String([].concat(res.headers['set-cookie'] || [])[0] || '').split(';')[0];

let web;
before(async () => {
  web = await start(WEB_ENV, 'web-books');
  await ready(web.port, web.child, HOST);
});
after(async () => {
  for (const c of children) if (c.exitCode === null) { c.kill(); await c.exited; }
  fs.rmSync(TEMP, { recursive: true, force: true });
});

test('signed out: API 401, page redirects to login with next', async () => {
  const api = await call(web.port, { path: '/api/bills' });
  assert.equal(api.status, 401);
  assert.equal(api.json().code, 'signed-out');
  const page = await call(web.port, { path: '/clients' });
  assert.equal(page.status, 302);
  assert.equal(page.headers.location, '/login?next=%2Fclients');
});

test('login page is served with its CSP', async () => {
  const res = await call(web.port, { path: '/login' });
  assert.equal(res.status, 200);
  assert.match(res.text, /Sign in to WEBILL/);
  assert.equal(res.headers['content-security-policy'], LOGIN_PAGE_CSP);
  assert.equal(res.headers['referrer-policy'], 'same-origin');
});

test('wrong login, then lockout after 5 from one address', async () => {
  const ip = '203.0.113.5';
  for (let i = 1; i <= 4; i++) {
    const res = await login(web.port, { password: 'wrong-password-123', ip });
    assert.equal(res.status, 303);
    assert.match(res.headers.location, /^\/login\?error=wrong/);
    assert.equal(res.headers['set-cookie'], undefined);
  }
  const fifth = await login(web.port, { password: 'wrong-password-123', ip });
  assert.match(fifth.headers.location, /^\/login\?error=wait&wait=\d+/);
  const right = await login(web.port, { ip });
  assert.match(right.headers.location, /^\/login\?error=wait/);
  assert.equal(right.headers['set-cookie'], undefined);
});

test('right login sets the session cookie and goes to next', async () => {
  const res = await login(web.port, { next: '/clients', ip: '203.0.113.6' });
  assert.equal(res.status, 303);
  assert.equal(res.headers.location, '/clients');
  assert.match(String(res.headers['set-cookie']), /^__Host-webill_session=[\w-]{43}; Path=\/; HttpOnly; Secure; SameSite=Strict; Max-Age=43200$/);
});

test('next cannot leave the site', async () => {
  const res = await login(web.port, { next: '//evil.example', ip: '203.0.113.7' });
  assert.equal(res.headers.location, '/');
});

test('signed in: data works, server-computer actions refused', async () => {
  const cookie = cookieOf(await login(web.port, { ip: '203.0.113.8' }));
  assert.equal((await call(web.port, { path: '/api/bills', headers: { Cookie: cookie } })).status, 200);
  const update = await call(web.port, { path: '/api/check-update', headers: { Cookie: cookie } });
  assert.equal(update.status, 403);
  assert.equal(update.json().code, 'web-copy');
  const restart = await call(web.port, { method: 'POST', path: '/api/control-panel/restart', headers: { Cookie: cookie, Origin: ORIGIN } });
  assert.equal(restart.status, 403);
  assert.equal(restart.json().code, 'web-copy');
  const signedInLogin = await call(web.port, { path: '/login?next=%2Fclients', headers: { Cookie: cookie } });
  assert.equal(signedInLogin.status, 302);
  assert.equal(signedInLogin.headers.location, '/clients');
});

test('other hosts and origins refused even when signed in', async () => {
  const cookie = cookieOf(await login(web.port, { ip: '203.0.113.9' }));
  assert.equal((await call(web.port, { path: '/api/bills', host: 'evil.example', headers: { Cookie: cookie } })).status, 403);
  const json = { 'Content-Type': 'application/json', Cookie: cookie };
  const evil = await call(web.port, { method: 'POST', path: '/api/meta/web-test', headers: { ...json, Origin: 'https://evil.example' }, body: '{"value":1}' });
  assert.equal(evil.status, 403);
  const own = await call(web.port, { method: 'POST', path: '/api/meta/web-test', headers: { ...json, Origin: ORIGIN }, body: '{"value":1}' });
  assert.notEqual(own.status, 403);
  assert.notEqual(own.status, 401);
});

test('logout ends the session and clears the browser', async () => {
  const cookie = cookieOf(await login(web.port, { ip: '203.0.113.10' }));
  const out = await call(web.port, { method: 'POST', path: '/api/auth/logout', headers: { Cookie: cookie, Origin: ORIGIN } });
  assert.equal(out.status, 200);
  assert.equal(out.headers['clear-site-data'], '"cache", "storage"');
  assert.match(String(out.headers['set-cookie']), /^__Host-webill_session=; .*Max-Age=0$/);
  assert.equal((await call(web.port, { path: '/api/bills', headers: { Cookie: cookie } })).status, 401);
});

test('log out works even when the session already ended (restart, 12 hours)', async () => {
  const stale = '__Host-webill_session=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
  const out = await call(web.port, { method: 'POST', path: '/api/auth/logout', headers: { Cookie: stale, Origin: ORIGIN } });
  assert.equal(out.status, 200);
  assert.equal(out.headers['clear-site-data'], '"cache", "storage"');
});

test('the public sign-in calls do not read big JSON bodies', async () => {
  // Anyone on the internet reaches these two: the app's 5 MB JSON reader is not for them.
  const res = await call(web.port, { method: 'POST', path: '/api/auth/login', headers: { 'Content-Type': 'application/json', Origin: ORIGIN, 'CF-Connecting-IP': '203.0.113.11' }, body: '{"broken' });
  assert.equal(res.status, 303);
  assert.match(res.headers.location, /^\/login\?error=wrong/);
});

test('signed-in API answers are marked not for the offline copy', async () => {
  const cookie = cookieOf(await login(web.port, { ip: '203.0.113.12' }));
  const res = await call(web.port, { path: '/api/bills', headers: { Cookie: cookie } });
  assert.equal(res.status, 200);
  assert.equal(res.headers['x-webill-offline'], 'no');
});

test('bad config refuses to start', async () => {
  const partial = await start({ ...NO_WEB, WEBILL_LOGIN_ID: 'team' }, 'partial-books');
  assert.equal(await partial.child.exited, 1);
  assert.match(partial.child.out, /WEBILL_PASSWORD and WEBILL_PUBLIC_HOST/);
  const short = await start({ ...WEB_ENV, WEBILL_PASSWORD: 'short' }, 'short-books');
  assert.equal(await short.child.exited, 1);
  assert.match(short.child.out, /12 characters/);
});

test('desktop mode is unchanged', async () => {
  const desk = await start(NO_WEB, 'desk-books');
  const host = `127.0.0.1:${desk.port}`;
  await ready(desk.port, desk.child, host);
  assert.equal((await call(desk.port, { path: '/api/bills', host })).status, 200);
  assert.deepEqual((await call(desk.port, { path: '/api/auth/status', host })).json(), { online: false, signedIn: false });
  assert.equal((await call(desk.port, { path: '/api/bills', host: HOST })).status, 403);
});
