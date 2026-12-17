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
