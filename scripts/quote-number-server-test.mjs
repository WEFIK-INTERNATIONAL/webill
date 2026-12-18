// v1.10.90 - quotation numbers and statuses against a real server: a copy of
// server.js in a throw-away folder, its books in another (FGSB_HOME), on test
// port 47482.
//   1. two quotations reserved at the same moment never share a number;
//   2. renaming a business (name -> GSTIN) carries its quotation format and
//      its per-year quotation counters with it.
//
// Run: `node scripts/quote-number-server-test.mjs`
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(fileURLToPath(import.meta.url), '..', '..');
const PORT = 47482;
const BASE = `http://127.0.0.1:${PORT}/api`;
let passed = 0, failed = 0;
const ok = (cond, label, extra = '') => { if (cond) { passed++; console.log(`  ok ${label}`); } else { failed++; console.log(`  FAIL ${label} ${extra}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const T = fs.mkdtempSync(path.join(os.tmpdir(), 'fgsb-quote-test-'));
const APP = path.join(T, 'app');
const BOOKS = path.join(T, 'books');
for (const f of ['server.js', 'package.json', 'src/utils.js', 'src/brand.js', ...fs.readdirSync(path.join(ROOT, 'src', 'utils')).filter((n) => n.endsWith('.js')).map((n) => `src/utils/${n}`)]) {
  fs.mkdirSync(path.dirname(path.join(APP, f)), { recursive: true });
  fs.copyFileSync(path.join(ROOT, f), path.join(APP, f));
}
fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(APP, 'node_modules'), 'junction');
fs.mkdirSync(path.join(BOOKS, 'data'), { recursive: true });
fs.writeFileSync(path.join(BOOKS, 'data', 'port.txt'), String(PORT));

const child = spawn(process.execPath, [path.join(APP, 'server.js')], {
  cwd: APP, env: { ...process.env, FGSB_HOME: BOOKS, FGSB_PHONE_ACCESS: '', FGSB_PIN: '' }, stdio: ['ignore', 'pipe', 'pipe'],
});
let out = '';
child.stdout.on('data', (d) => { out += d; });
child.stderr.on('data', (d) => { out += d; });
const exited = new Promise((r) => child.on('exit', r));

const call = async (method, url, body) => {
  const res = await fetch(BASE + url, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  let json = null;
  try { json = await res.json(); } catch { /* none */ }
  return { status: res.status, json };
};
const meta = () => JSON.parse(fs.readFileSync(path.join(BOOKS, 'data', 'meta.json'), 'utf8'));

const F = { prefix: 'WFK/QT', yearFormat: 'short', separator: '/', padding: 3 };
const KEY = 'counter_QUO#2026-27@NAME:wefik';

try {
  let up = false;
  for (const end = Date.now() + 20000; Date.now() < end && !up; await sleep(250)) {
    try { up = (await fetch(`${BASE}/version`)).ok; } catch { /* starting */ }
  }
  if (!up) throw new Error(`server did not start:\n${out}`);

  // 1. Two reservations at once.
  const [a, b] = await Promise.all([
    call('POST', `/meta/${encodeURIComponent(KEY)}/increment`, { start: 1 }),
    call('POST', `/meta/${encodeURIComponent(KEY)}/increment`, { start: 1 }),
  ]);
  ok(a.status === 200 && b.status === 200, 'both reservations answered');
  ok([a.json?.value, b.json?.value].sort().join(',') === '1,2', 'two quotations reserved together get 1 and 2', JSON.stringify([a.json, b.json]));

  // 2. Rename carries the format and the counter.
  ok((await call('POST', '/meta/invoiceNumberSeries', { value: { 'NAME:wefik': { quotation: F } } })).status === 200, 'save the business series with its quotation format');
  const moved = await call('POST', '/number-series/rename', { from: 'NAME:wefik', to: '29ABCDE1234F1ZW' });
  ok(moved.json?.moved === true, 'the series is renamed');
  const m = meta();
  ok(JSON.stringify(m.invoiceNumberSeries?.['29ABCDE1234F1ZW']?.quotation) === JSON.stringify(F), 'the quotation format moved with it', JSON.stringify(m.invoiceNumberSeries));
  ok(m['counter_QUO#2026-27@29ABCDE1234F1ZW'] === 2 && !(KEY in m), 'the 2026-27 quotation counter moved, value 2', JSON.stringify(m));

  // 3. The status changes in one call, and nothing else on the quotation does.
  const quote = {
    id: 'WFK/QT/26-27/001', invoiceNumber: 'WFK/QT/26-27/001', invoiceType: 'quotation', invoiceDate: '2026-12-10', clientName: 'Asha Studio',
    status: 'unpaid', totalAmount: 1180, quoteStatus: 'draft',
    data: { details: { invoiceNumber: 'WFK/QT/26-27/001', invoiceDate: '2026-12-10', validUntil: '2026-12-25', subject: 'Brochure design' }, items: [{ name: 'Brochure', quantity: 1, rate: 1000, taxPercent: 18 }] },
  };
  const file = path.join(BOOKS, 'data', 'bills', 'WFK_QT_26-27_001.json');
  const statusUrl = (id) => `/bills/${encodeURIComponent(id)}/quote-status`;
  ok((await call('POST', '/bills', quote)).status === 200, 'save a quotation');
  const savedFile = () => JSON.parse(fs.readFileSync(file, 'utf8'));
  const before = savedFile();
  const acc = await call('POST', statusUrl(quote.id), { quoteStatus: 'accepted' });
  ok(acc.status === 200 && acc.json?.quoteStatus === 'accepted', 'set it to accepted', JSON.stringify(acc));
  const afterAcc = savedFile();
  const { quoteStatus: s1, ...restAfter } = afterAcc;
  const { quoteStatus: s0, ...restBefore } = before;
  ok(s0 === 'draft' && s1 === 'accepted' && JSON.stringify(restAfter) === JSON.stringify(restBefore), 'only quoteStatus changed on disk');
  const sent = await call('POST', statusUrl(quote.id), { quoteStatus: 'sent' });
  const firstSentAt = savedFile().sentAt;
  ok(sent.status === 200 && typeof firstSentAt === 'string' && !Number.isNaN(Date.parse(firstSentAt)), 'sent records when', JSON.stringify(sent));
  await sleep(20);
  await call('POST', statusUrl(quote.id), { quoteStatus: 'sent' });
  ok(savedFile().sentAt === firstSentAt, 'sent again keeps the first time');
  ok((await call('POST', statusUrl(quote.id), { quoteStatus: 'bogus' })).status === 400, 'an unknown status is refused');
  ok((await call('POST', statusUrl('WFK/QT/26-27/999'), { quoteStatus: 'sent' })).status === 404, 'a missing quotation is 404');
  const inv = { ...quote, id: 'INV-0001', invoiceNumber: 'INV-0001', invoiceType: 'tax-invoice' };
  ok((await call('POST', '/bills', inv)).status === 200, 'save a tax invoice');
  const notQ = await call('POST', statusUrl('INV-0001'), { quoteStatus: 'sent' });
  ok(notQ.status === 400 && notQ.json?.code === 'not-a-quotation', 'a tax invoice has no quotation status', JSON.stringify(notQ));
  const conv = { ...quote, id: 'WFK/QT/26-27/002', invoiceNumber: 'WFK/QT/26-27/002', convertedTo: 'INV-0001' };
  ok((await call('POST', '/bills', conv)).status === 200, 'save a converted quotation');
  ok((await call('POST', statusUrl(conv.id), { quoteStatus: 'declined' })).status === 409, 'a converted quotation keeps its status');

  // 4. "Sent" after a download or share changes only a draft: a status set by
  // someone else (accepted, declined) stays.
  const onlyIfDraft = (id) => call('POST', statusUrl(id), { quoteStatus: 'sent', onlyIfDraft: true });
  ok((await call('POST', statusUrl(quote.id), { quoteStatus: 'accepted' })).status === 200, 'set accepted again');
  const kept = await onlyIfDraft(quote.id);
  ok(kept.status === 200 && kept.json?.quoteStatus === 'accepted' && savedFile().quoteStatus === 'accepted', 'an accepted quotation is not set back to sent', JSON.stringify(kept));
  const draft = { ...quote, id: 'WFK/QT/26-27/003', invoiceNumber: 'WFK/QT/26-27/003', quoteStatus: 'draft' };
  ok((await call('POST', '/bills', draft)).status === 200, 'save a draft');
  const nowSent = await onlyIfDraft(draft.id);
  ok(nowSent.json?.quoteStatus === 'sent', 'a draft becomes sent', JSON.stringify(nowSent));
} catch (e) {
  failed++;
  console.log(`  FAIL the test could not finish: ${e.message}`);
} finally {
  child.kill();
  await Promise.race([exited, sleep(3000)]);
  try { fs.rmSync(T, { recursive: true, force: true }); } catch { /* Windows may hold a file a moment */ }
}

console.log(`\nquote-number-server-test: ${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
