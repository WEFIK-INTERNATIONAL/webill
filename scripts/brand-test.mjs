// v1.10.90 - WEBILL by WEFIK: the brand module, the tamper check, the licence,
// the line on printed documents, and no old names left where people see them.
// Run: `node --test scripts/brand-test.mjs`
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PRODUCT, MAKER_LEGAL, INVOICE_LINE, SUPPORT, CONTACT_EMAIL, RELEASES_REPO, brandFingerprint,
} from '../src/brand.js';
import { brandProblems, EXPECTED_FINGERPRINT } from '../src/utils/brandCheck.js';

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
