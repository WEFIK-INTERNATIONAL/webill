// v1.10.90 - the WEFIK team web copy in a real browser (Chromium): what the
// server tests cannot see, because it happens in the app's page and its
// service worker.
//   1. signed in, the offline copy (the service worker's 'api-cache') keeps no
//      business data, so none is left behind on a shared computer;
//   2. the server restarts (every update does): an open page goes to the
//      sign-in page and comes back, instead of "Needs a Quick Start";
//   3. the desktop app (no WEBILL_ settings) still keeps its offline copy.
// Needs a build first: `npm run build && node tests/web-copy-check.mjs`
import { chromium } from 'playwright';
import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import net from 'net';
import path from 'path';
import { fileURLToPath } from 'url';
import { setTimeout as sleep } from 'timers/promises';

const ROOT = path.resolve(fileURLToPath(import.meta.url), '..', '..');
if (!fs.existsSync(path.join(ROOT, 'dist', 'index.html'))) {
  console.error('web-copy-check: build the app first (npm run build).');
  process.exit(1);
}
const ENV = { WEBILL_LOGIN_ID: 'team', WEBILL_PASSWORD: 'correct-horse-battery', WEBILL_PUBLIC_HOST: 'localhost' };
let passed = 0, failed = 0;
const ok = (cond, label, extra = '') => { if (cond) { passed++; console.log(`  ok ${label}`); } else { failed++; console.log(`  FAIL ${label} ${extra}`); } };

const books = fs.mkdtempSync(path.join(os.tmpdir(), 'webill-web-copy-check-'));
const probe = net.createServer();
await new Promise((r) => probe.listen(0, '127.0.0.1', r));
const port = probe.address().port;
await new Promise((r) => probe.close(r));
fs.mkdirSync(path.join(books, 'data'), { recursive: true });
fs.writeFileSync(path.join(books, 'data', 'port.txt'), String(port));
const base = `http://localhost:${port}`;

let server = null;
async function startServer(env = ENV) {
  server = spawn(process.execPath, [path.join(ROOT, 'server.js')], {
    cwd: ROOT, env: { ...process.env, FGSB_HOME: books, FGSB_PHONE_ACCESS: '', FGSB_PIN: '', ...env }, stdio: ['ignore', 'pipe', 'pipe'],
  });
  server.out = '';
  server.stdout.on('data', (d) => { server.out += d; });
  server.stderr.on('data', (d) => { server.out += d; });
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(`${base}/api/auth/status`)).ok) return; } catch { /* starting */ }
    await sleep(100);
  }
  throw new Error(`server did not start:\n${server.out}`);
}
async function stopServer() {
  if (!server || server.exitCode !== null) return;
  const gone = new Promise((r) => server.once('exit', r));
  server.kill();
  await gone;
}

const browser = await chromium.launch();
try {
  await startServer();
  const page = await (await browser.newContext()).newPage();
  await page.goto(`${base}/`);
  ok(page.url().startsWith(`${base}/login`), 'signed out: the app opens on the sign-in page', page.url());
  await page.fill('#loginId', ENV.WEBILL_LOGIN_ID);
  await page.fill('#password', ENV.WEBILL_PASSWORD);
  await Promise.all([page.waitForURL(`${base}/`), page.click('button[type=submit]')]);
  // Empty books open on the first-run welcome: skip it.
  const skip = page.locator('button', { hasText: 'Skip Setup' });
  await skip.waitFor({ timeout: 15000 });
  await skip.click();
  await page.waitForSelector('.sidebar', { timeout: 15000 });
  ok(true, 'signed in: the app opens');

  // The service worker takes over the page after a reload; then fetch data through it.
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForSelector('.sidebar', { timeout: 15000 });
  const controlled = await page.evaluate(() => !!navigator.serviceWorker.controller);
  ok(controlled, 'the service worker controls the page');
  await page.evaluate(async () => { await fetch('/api/bills'); await fetch('/api/clients'); await fetch('/api/profile'); });
  await sleep(500);
  const cached = await page.evaluate(async () => {
    if (!(await caches.has('api-cache'))) return [];
    return (await (await caches.open('api-cache')).keys()).map((r) => new URL(r.url).pathname);
  });
  ok(cached.length === 0, 'no business data kept in the offline copy', JSON.stringify(cached));

  // Every update restarts the server, which signs everyone out.
  await stopServer();
  await startServer();
  try {
    await page.waitForURL((u) => u.pathname === '/login', { timeout: 20000 });
    ok(new URL(page.url()).searchParams.get('next') === '/', 'after a restart the open page goes to sign-in, coming back to /', page.url());
  } catch {
    const stuck = await page.evaluate(() => document.body.innerText.slice(0, 120));
    ok(false, 'after a restart the open page goes to sign-in, coming back to /', `still on ${page.url()}: ${JSON.stringify(stuck)}`);
  }

  // The same books as the desktop app: its offline copy is unchanged.
  await stopServer();
  await startServer({ WEBILL_LOGIN_ID: '', WEBILL_PASSWORD: '', WEBILL_PUBLIC_HOST: '' });
  const desk = await (await browser.newContext()).newPage();
  await desk.goto(`${base}/`);
  await desk.waitForSelector('.sidebar', { timeout: 15000 });
  await desk.evaluate(() => navigator.serviceWorker.ready);
  await desk.reload();
  await desk.waitForSelector('.sidebar', { timeout: 15000 });
  await desk.evaluate(async () => { await fetch('/api/bills'); });
  await sleep(500);
  const deskCached = await desk.evaluate(async () => (await (await caches.open('api-cache')).keys()).map((r) => new URL(r.url).pathname));
  ok(deskCached.includes('/api/bills'), 'desktop app: the offline copy still keeps its data', JSON.stringify(deskCached));
} finally {
  await browser.close();
  await stopServer();
  fs.rmSync(books, { recursive: true, force: true });
}
console.log(`\nweb-copy-check: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
