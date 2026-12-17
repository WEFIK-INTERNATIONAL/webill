// The built app on throw-away demo books, for screenshots: the homepage's
// site/scripts/capture-screens.mjs and the help site's
// docs-site/scripts/capture-docs-screens.mjs.
//
// The books are the design check's (tests/design-seed.mjs), with the sample
// business renamed to a neutral demo one, so no screenshot carries another
// company's name. The browser clock is frozen at the seed's date, nothing
// from the internet is fetched, and the service worker is off.
// Needs `npm run build` first.
import { chromium } from 'playwright';
import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import net from 'net';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { setTimeout as sleep } from 'timers/promises';

const ROOT = path.resolve(fileURLToPath(import.meta.url), '..', '..');
export const DEMO_NAME = 'Kavya Tech Solutions';
const THEME_KEY = 'freegstbill_theme'; // src/utils/appLook.js

export async function startDemoApp() {
  if (!fs.existsSync(path.join(ROOT, 'dist', 'index.html'))) throw new Error('Build the app first: npm run build');

  // The seed, with the demo business renamed. Written next to the original:
  // it imports the app's own files by relative path.
  const seedSrc = fs.readFileSync(path.join(ROOT, 'tests', 'design-seed.mjs'), 'utf8')
    .replaceAll('DiceCodes', DEMO_NAME).replaceAll('dicecodes', 'kavyatech').replaceAll('`DC/26-27/', '`KT/26-27/');
  const seedFile = path.join(ROOT, 'tests', '.design-seed-demo.tmp.mjs');
  fs.writeFileSync(seedFile, seedSrc);
  let seed;
  try { seed = await import(pathToFileURL(seedFile).href); } finally { fs.rmSync(seedFile, { force: true }); }
  const { SCREENS } = await import(pathToFileURL(path.join(ROOT, 'tests', 'design-screens.mjs')).href);

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'webill-demo-'));
  const books = path.join(tmp, 'books');
  const probe = net.createServer();
  await new Promise((r) => probe.listen(0, '127.0.0.1', r));
  const port = probe.address().port;
  await new Promise((r) => probe.close(r));
  fs.mkdirSync(path.join(books, 'data'), { recursive: true });
  fs.writeFileSync(path.join(books, 'data', 'port.txt'), String(port));
  const APP = `http://127.0.0.1:${port}`;
  const server = spawn(process.execPath, [path.join(ROOT, 'server.js')], {
    cwd: ROOT, stdio: 'ignore',
    env: { ...process.env, FGSB_HOME: books, FGSB_PHONE_ACCESS: '', FGSB_PIN: '', WEBILL_LOGIN_ID: '', WEBILL_PASSWORD: '', WEBILL_PUBLIC_HOST: '' },
  });
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(`${APP}/api/profile`)).ok) break; } catch { /* starting */ }
    await sleep(100);
  }
  await seed.seedBooks(APP);
  const browser = await chromium.launch();

  // A page on the demo books. dark: the app's dark mode.
  async function newPage({ width = 1366, height = 800, scale = 1.5, dark = false } = {}) {
    const ctx = await browser.newContext({
      viewport: { width, height }, deviceScaleFactor: scale, serviceWorkers: 'block', reducedMotion: 'reduce',
      locale: 'en-IN', timezoneId: 'Asia/Kolkata', ...(width < 768 ? { isMobile: true, hasTouch: true } : {}),
    });
    const page = await ctx.newPage();
    await page.clock.setFixedTime(new Date(seed.FROZEN_AT));
    await page.addInitScript(([key, theme]) => { try { localStorage.setItem(key, theme); } catch { /* none */ } }, [THEME_KEY, dark ? 'dark' : 'light']);
    await page.route('**/api/check-update*', (r) => r.fulfill({ json: { current: '0', latest: '0', updateAvailable: false } }));
    await page.route((url) => !url.href.startsWith(APP), (r) => r.abort());
    await page.goto(APP);
    await page.waitForSelector('.sidebar');
    await sleep(1200);
    return page;
  }

  // Runs design-screens recipes by name, in order (some expect the one before).
  async function go(page, ...names) {
    for (const name of names) {
      const screen = SCREENS.find((s) => s.name === name);
      if (!screen) throw new Error(`no screen "${name}" in tests/design-screens.mjs`);
      await screen.go(page);
    }
    await sleep(1000);
  }

  async function stop() {
    await browser.close();
    server.kill();
    fs.rmSync(tmp, { recursive: true, force: true });
  }

  return { APP, newPage, go, stop };
}
