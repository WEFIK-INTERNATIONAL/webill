// Real WEBILL screens for the homepage (site/public/screens/*.webp).
//
// Starts the built app (run `npm run build` in the repo root first) on
// throw-away demo books - the design check's books (tests/design-seed.mjs),
// with a neutral demo business instead of the sample name - opens each screen
// the way tests/design-screens.mjs does, with the clock frozen, and saves
// WebP images at two widths for srcset.
//
// Run from the repo root: `node site/scripts/capture-screens.mjs`
import { chromium } from 'playwright';
import sharp from 'sharp';
import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import net from 'net';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { setTimeout as sleep } from 'timers/promises';

const ROOT = path.resolve(fileURLToPath(import.meta.url), '..', '..', '..');
const OUT = path.join(ROOT, 'site', 'public', 'screens');
const DEMO_NAME = 'Kavya Tech Solutions';
const WANT = ['dashboard', 'new-invoice', 'clients', 'products', 'gst-gstr1', 'reports', 'purchases'];
const WIDTHS = [1600, 960];

if (!fs.existsSync(path.join(ROOT, 'dist', 'index.html'))) {
  console.error('capture-screens: build the app first (npm run build in the repo root).');
  process.exit(1);
}

// The design check's demo books, with the demo business renamed.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'webill-screens-'));
const seedSrc = fs.readFileSync(path.join(ROOT, 'tests', 'design-seed.mjs'), 'utf8')
  .replaceAll('DiceCodes', DEMO_NAME).replaceAll('dicecodes', 'kavyatech').replaceAll('`DC/26-27/', '`KT/26-27/');
// Next to the original: it imports the app's own files by relative path.
const seedFile = path.join(ROOT, 'tests', '.design-seed-screens.tmp.mjs');
fs.writeFileSync(seedFile, seedSrc);
let seedBooks, FROZEN_AT;
try { ({ seedBooks, FROZEN_AT } = await import(pathToFileURL(seedFile).href)); } finally { fs.rmSync(seedFile, { force: true }); }
const { SCREENS } = await import(pathToFileURL(path.join(ROOT, 'tests', 'design-screens.mjs')).href);

const books = path.join(tmp, 'books');
const probe = net.createServer();
await new Promise((r) => probe.listen(0, '127.0.0.1', r));
const port = probe.address().port;
await new Promise((r) => probe.close(r));
fs.mkdirSync(path.join(books, 'data'), { recursive: true });
fs.writeFileSync(path.join(books, 'data', 'port.txt'), String(port));
const APP = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, [path.join(ROOT, 'server.js')], {
  cwd: ROOT, env: { ...process.env, FGSB_HOME: books, FGSB_PHONE_ACCESS: '', FGSB_PIN: '', WEBILL_LOGIN_ID: '', WEBILL_PASSWORD: '', WEBILL_PUBLIC_HOST: '' }, stdio: 'ignore',
});
try {
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(`${APP}/api/profile`)).ok) break; } catch { /* starting */ }
    await sleep(100);
  }
  await seedBooks(APP);

  const browser = await chromium.launch();
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, serviceWorkers: 'block', reducedMotion: 'reduce', locale: 'en-IN', timezoneId: 'Asia/Kolkata',
  });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date(FROZEN_AT));
  await page.route('**/api/check-update*', (r) => r.fulfill({ json: { current: '0', latest: '0', updateAvailable: false } }));
  await page.route((url) => !url.href.startsWith(APP), (r) => r.abort());
  await page.goto(APP);
  await page.waitForSelector('.sidebar');
  await sleep(1500);
  fs.mkdirSync(OUT, { recursive: true });
  for (const name of WANT) {
    const screen = SCREENS.find((s) => s.name === name);
    await page.goto(APP);
    await page.waitForSelector('.sidebar');
    await sleep(800);
    await screen.go(page);
    await sleep(1200);
    const png = await page.screenshot({ type: 'png' });
    for (const w of WIDTHS) {
      await sharp(png).resize({ width: w }).webp({ quality: 80 }).toFile(path.join(OUT, `${name}-${w}.webp`));
    }
    console.log(`  ${name}`);
  }
  await browser.close();
} finally {
  server.kill();
  fs.rmSync(tmp, { recursive: true, force: true });
}
console.log(`capture-screens: ${WANT.length} screens -> ${path.relative(ROOT, OUT)}`);
