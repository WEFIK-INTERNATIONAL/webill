// v1.10.90 - WEBILL by WEFIK: the brand module, the tamper check, the licence,
// the line on printed documents, and no old names left where people see them.
// Run: `node --test scripts/brand-test.mjs`
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PRODUCT, MAKER_LEGAL, INVOICE_LINE, SUPPORT, CONTACT_EMAIL, RELEASES_REPO, brandFingerprint,
} from '../src/brand.js';
import { brandProblems, EXPECTED_FINGERPRINT } from '../src/utils/brandCheck.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(import.meta.url), '..', '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('brand constants are the owner\'s', () => {
  assert.equal(PRODUCT, 'WEBILL');
  assert.equal(MAKER_LEGAL, 'WEFIK INTERNATIONAL');
  assert.equal(INVOICE_LINE, 'Made with WEBILL · webill.wefik.in');
  assert.equal(SUPPORT.upiId, 'genious@slc');
  assert.equal(CONTACT_EMAIL, '');
  assert.equal(RELEASES_REPO, 'WEFIK-INTERNATIONAL/webill-releases');
});

test('fingerprint matches the expected value', () => {
  assert.equal(brandFingerprint(), EXPECTED_FINGERPRINT);
});

// Just enough of a page for brandProblems: the credit, and an invoice with or
// without its line.
const fakeDoc = ({ credit, invoice, line }) => {
  const el = (text) => ({ textContent: text });
  const lineEl = line === undefined ? null : el(line);
  const sheet = invoice ? { querySelector: (sel) => (sel === '[data-webill-line]' ? lineEl : null) } : null;
  return {
    querySelectorAll: (sel) => (sel === '[data-webill-credit]' && credit !== undefined ? [el(credit)] : []),
    querySelector: (sel) => (sel === '#invoice-preview' ? sheet : null),
  };
};

test('check passes on an intact page and on pages without an invoice', () => {
  assert.deepEqual(brandProblems(fakeDoc({ credit: 'by WEFIK' })), []);
  assert.deepEqual(brandProblems(fakeDoc({ credit: 'by WEFIK', invoice: true, line: INVOICE_LINE })), []);
});

test('check reports a removed credit and a removed invoice line', () => {
  assert.equal(brandProblems(fakeDoc({})).length, 1);
  assert.equal(brandProblems(fakeDoc({ credit: 'by someone else' })).length, 1);
  assert.equal(brandProblems(fakeDoc({ credit: 'by WEFIK', invoice: true })).length, 1);
  assert.equal(brandProblems(fakeDoc({ credit: 'by WEFIK', invoice: true, line: 'Made with X' })).length, 1);
});

// DiceCodes' licence as it came with the code (MIT): its notice must stay with
// every copy of WEBILL, word for word.
const DICECODES_MIT = "MIT License\n\nCopyright (c) 2026 DiceCodes (Contact@dicecodes.com)\n\nPermission is hereby granted, free of charge, to any person obtaining a copy\nof this software and associated documentation files (the \"Software\"), to deal\nin the Software without restriction, including without limitation the rights\nto use, copy, modify, merge, publish, distribute, sublicense, and/or sell\ncopies of the Software, and to permit persons to whom the Software is\nfurnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all\ncopies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED \"AS IS\", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\nIMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\nFITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE\nAUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER\nLIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,\nOUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE\nSOFTWARE.\n";

test('THIRD_PARTY_NOTICES.md contains DiceCodes\' MIT text verbatim', () => {
  assert.ok(read('THIRD_PARTY_NOTICES.md').includes(DICECODES_MIT));
});

test('LICENSE names WEFIK INTERNATIONAL and points to the notices', () => {
  const licence = read('LICENSE');
  assert.match(licence, /WEFIK INTERNATIONAL/);
  assert.match(licence, /THIRD_PARTY_NOTICES\.md/);
  assert.doesNotMatch(licence, /^MIT License/);
});

test('release ZIP ships both', () => {
  const zip = read('scripts/build-release-zip.mjs');
  assert.match(zip, /'LICENSE',/);
  assert.match(zip, /'THIRD_PARTY_NOTICES\.md',/);
});

// ---- the line on printed documents ------------------------------------------
import { stampMadeWith } from '../src/utils/madeWith.js';

test('stampMadeWith writes the line once on every page', () => {
  const calls = []; let page = 0; let size = 10; let colour = '#000000';
  const doc = {
    getNumberOfPages: () => 3,
    setPage: (n) => { page = n; },
    internal: { pageSize: { getWidth: () => 210, getHeight: () => 297 } },
    getFontSize: () => size, setFontSize: (s) => { size = s; },
    getTextColor: () => colour, setTextColor: (c) => { colour = c; },
    text: (str, x, y, opts) => calls.push({ page, str, x, y, align: opts?.align }),
  };
  stampMadeWith(doc);
  assert.deepEqual(calls.map((c) => c.page), [1, 2, 3]);
  for (const c of calls) {
    assert.equal(c.str, INVOICE_LINE);
    assert.equal(c.x, 105);
    assert.equal(c.y, 293);
    assert.equal(c.align, 'center');
  }
  assert.equal(size, 10); // font size and colour put back
  assert.equal(colour, '#000000');
});

// Documents drawn straight onto a PDF must call stampMadeWith; these four make
// their PDF from the invoice on screen, which already carries the line.
const CANVAS_PDFS = new Set(['src/components/InvoiceGenerator.jsx', 'src/utils/billPdf.js', 'src/components/PrintSettings.jsx', 'src/components/Dashboard.jsx']);
const srcFiles = (dir) => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((e) => (
  e.isDirectory() ? srcFiles(`${dir}/${e.name}`) : /\.(jsx?|mjs)$/.test(e.name) ? [`${dir}/${e.name}`] : []));

const codeLines = (f) => read(f).split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(l)).join('\n');

test('every jsPDF document is stamped', () => {
  const missing = srcFiles('src').filter((f) => !CANVAS_PDFS.has(f) && codeLines(f).includes('new jsPDF(') && !codeLines(f).includes('stampMadeWith('));
  assert.deepEqual(missing, []);
});

// v1.10.90 - quotations are drawn from their own layout (src/utils/quote):
// the line is on every page, in the PDF's draw list and on screen, where it
// carries the mark the brand check reads.
test('every quotation page carries the line', async () => {
  const { INVOICE_LINE } = await import('../src/brand.js');
  const { openQuoteFonts } = await import('../src/utils/quote/text.js');
  const { quoteView } = await import('../src/utils/quote/model.js');
  const { layoutQuotation } = await import('../src/utils/quote/layout.js');
  const { pageToSvg } = await import('../src/utils/quote/svg.js');
  const { readFontBytes, longQuote, demoBusiness } = await import('./lib/quote-fixture.mjs');
  const layout = layoutQuotation(quoteView(longQuote(), demoBusiness(), {}), openQuoteFonts(readFontBytes()));
  assert.ok(layout.pages.length >= 2);
  for (const page of layout.pages) {
    assert.deepEqual(page.ops.filter((o) => o.tag === 'made-with').map((o) => o.text), [INVOICE_LINE]);
    assert.match(pageToSvg(page, layout.size), /<text [^>]*data-webill-line[^>]*>Made with WEBILL/);
  }
});

test('invoice preview carries the line in both layouts', () => {
  assert.equal(read('src/components/InvoicePreview.jsx').split('<MadeWithLine />').length - 1, 2);
});

test('receipt print carries the line', () => {
  assert.match(read('src/components/ReceiptVoucher.jsx'), /madeWithHtml\(\)/);
});

// ---- support is quiet ---------------------------------------------------------
// The owner: "dont highlight it, it shouldnt take eye catch". No dashboard
// card, no weekly window, no highlighted menu item; one plain section on About.
test('support is quiet', () => {
  const importers = srcFiles('src').filter((f) => /from '[^']*(SupportNudge|WeeklyAsk|supporters|SupportersList|useSupporters)'/.test(read(f)));
  assert.deepEqual(importers, []);
  assert.doesNotMatch(read('src/App.jsx'), /nav-btn-support/);
  const about = read('src/components/SupportView.jsx');
  assert.match(about, /SUPPORT\.upiId/);
  assert.doesNotMatch(about, /princeramgarhiaa|DiceCodes|dicecodes/);
});

test('the app links only to help sections that still exist', () => {
  // docs-site/build.mjs refuses to build when a Help button points at a removed section.
  const gone = ['dashboard#support-card', 'support#free-ways', 'support#supporters-card', 'support#services'];
  const hits = srcFiles('src').filter((f) => gone.some((a) => read(f).includes(`"${a}"`) || read(f).includes(`'${a}'`)));
  assert.deepEqual(hits, []);
});

// ---- no old names where people see them ---------------------------------------
const OLD_NAMES = /Free GST Billing|Free-GST-Billing|DiceCodes|dicecodes\.com|IamRamgarhia|free-gst-software-documentation/i;
const isComment = (l) => /^\s*(\/\/|\*|\/\*|\{\/\*|<!--)/.test(l);
const oldNameHits = (files) => files.flatMap((f) => read(f).split('\n')
  .map((l, i) => (!isComment(l) && OLD_NAMES.test(l) ? `${f}:${i + 1}: ${l.trim().slice(0, 120)}` : null)).filter(Boolean));

test('no product-facing DiceCodes or Free GST Billing left in the app and server', () => {
  const files = [...srcFiles('src').filter((f) => !f.endsWith('.json')), 'server.js', 'index.html', 'src/index.html', 'vite.config.js',
    ...fs.readdirSync(path.join(ROOT, 'public')).filter((n) => n.endsWith('.js')).map((n) => `public/${n}`)];
  assert.deepEqual(oldNameHits(files), []);
});

test('no internal identifier renamed (existing books and settings still load)', () => {
  assert.match(read('src/App.jsx'), /freegstbill_onboarded/);
  assert.match(read('src/utils/appHome.js'), /FGSB_HOME/);
  assert.match(read('vite.config.js'), /'api-cache'/);
  assert.match(read('src/utils/weeklyAsk.js'), /freegstbill_weeklyAsk/);
});

test('backups go to WEBILL\'s own folder, never the DiceCodes app\'s', () => {
  // Both apps on one PC: WEBILL's "remove all backups" must not touch DiceCodes' folder.
  const files = ['server.js', ...srcFiles('src'), ...srcFiles('scripts').filter((f) => !f.endsWith('brand-test.mjs')),
    ...fs.readdirSync(path.join(ROOT, 'release-templates/_system-scripts')).map((n) => `release-templates/_system-scripts/${n}`),
    ...fs.readdirSync(path.join(ROOT, 'installer')).filter((n) => /\.(iss|mjs|ps1)$/.test(n)).map((n) => `installer/${n}`)]
    .filter((f) => !/\.(ico|png|json)$/.test(f));
  assert.deepEqual(files.filter((f) => read(f).includes('FreeGSTBill Backups')), []);
});

// ---- v1.10.90 review fixes ------------------------------------------------------
test('every print window and printed page carries the line', () => {
  assert.match(read('src/components/Dashboard.jsx'), /<MadeWithLine \/>/, 'payment receipt');
  assert.match(read('src/components/TableExport.jsx'), /madeWithHtml\(\)/, 'printed reports');
  assert.match(read('src/components/ReportsOverview.jsx'), /<MadeWithLine \/>/, 'reports overview print');
});

test('the line and the credit are never machine-translated (no false tamper notice)', () => {
  assert.match(read('src/components/MadeWithLine.jsx'), /translate="no"/);
  assert.match(read('src/App.jsx'), /data-webill-credit="" translate="no"/);
  assert.match(read('src/components/AppFooter.jsx'), /data-webill-credit="" translate="no"/);
});

test('a purchase bill PDF leaves room for the line', () => {
  assert.match(read('src/components/PurchaseBills.jsx'), /if \(y > 270\) \{ doc\.addPage\(\); y = 20; \}/);
});

test('no "blue B" icon left in the instructions', () => {
  assert.doesNotMatch(read('src/App.jsx'), /blue <strong>B/);
});
