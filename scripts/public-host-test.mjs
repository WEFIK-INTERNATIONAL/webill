// WEBILL behind a reverse proxy: which Host and Origin the server answers.
//
// WEBILL has no login of its own, so the Host / Origin checks in server.js are
// the whole of its access control. This test pins that contract down:
//   1. WEBILL_PUBLIC_HOST alone does nothing — without the operator confirming
//      that an authenticating proxy is in front, the app stays PC-only;
//   2. with WEBILL_TRUST_PROXY_AUTH=1 it answers exactly its own host, and
//      still refuses a look-alike such as webill.wefik.in.evil.example;
//   3. cross-origin stays refused either way, and localhost never changes.
//
// Run: `node scripts/public-host-test.mjs`
import fs from 'fs';
import os from 'os';
import path from 'path';
import http from 'http';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(fileURLToPath(import.meta.url), '..', '..');
const PORT = 47474;
const HOST = 'webill.wefik.in';
let passed = 0, failed = 0;
const ok = (cond, label, extra = '') => {
  if (cond) { passed++; console.log(`  ok ${label}`); }
  else { failed++; console.log(`  FAIL ${label} ${extra}`); }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ask = (headers) => new Promise((resolve) => {
  const req = http.request({ host: '127.0.0.1', port: PORT, path: '/api/bills', method: 'GET', headers },
    (res) => { res.resume(); resolve(res.statusCode); });
  req.on('error', () => resolve(0));
  req.end();
});

async function withServer(env, run) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'webill-host-'));
  fs.mkdirSync(path.join(home, 'data'), { recursive: true });
  fs.writeFileSync(path.join(home, 'data', 'port.txt'), String(PORT));
  const child = spawn(process.execPath, [path.join(ROOT, 'server.js')], {
    env: { ...process.env, WEBILL_HOME: home, WEBILL_NO_BROWSER: '1', ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let log = '';
  child.stdout.on('data', (d) => { log += d; });
  child.stderr.on('data', (d) => { log += d; });
  for (let i = 0; i < 60 && !(await ask({})); i++) await sleep(250);
  try { await run(() => log); } finally {
    child.kill();
    await sleep(300);
    fs.rmSync(home, { recursive: true, force: true });
  }
}

console.log('\n[1] WEBILL_PUBLIC_HOST without the proxy-auth acknowledgement');
await withServer({ WEBILL_PUBLIC_HOST: HOST }, async (log) => {
  ok(await ask({ Host: HOST }) === 403, 'its own public host is still refused');
  ok(/was ignored/.test(log()), 'and the log says why');
  ok(await ask({}) === 200, 'this computer still works');
});

console.log('\n[2] With WEBILL_TRUST_PROXY_AUTH=1');
await withServer({ WEBILL_PUBLIC_HOST: HOST, WEBILL_TRUST_PROXY_AUTH: '1' }, async () => {
  ok(await ask({ Host: HOST }) === 200, 'its own host is answered');
  ok(await ask({ Host: `${HOST}:8443` }) === 200, '...with a port, as a proxy may forward it');
  ok(await ask({ Host: `${HOST}.evil.example` }) === 403, 'a look-alike host is refused');
  ok(await ask({ Host: 'evil.example' }) === 403, 'another host is refused');
  ok(await ask({ Host: HOST, Origin: `https://${HOST}` }) === 200, 'its own origin is allowed');
  ok(await ask({ Host: HOST, Origin: 'https://evil.example' }) === 403, 'another origin is refused');
  ok(await ask({ Host: HOST, Origin: `http://${HOST}` }) === 403, 'its own origin over http is refused');
  ok(await ask({}) === 200, 'this computer still works');
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
