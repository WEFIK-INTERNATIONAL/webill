// v1.10.90 - the Quotations screen's list: only quotations, newest first;
// search by number (with or without its separators), client or subject;
// dates (inclusive) and status filters; and the counts on the status chips.
//
// Run: `node scripts/quote-list-test.mjs`
import assert from 'node:assert/strict';
import { filterQuotations, quoteStatusCounts, billMatchesSearch } from '../src/utils.js';

const TODAY = '2026-12-17';
const q = (n, date, over = {}, details = {}) => ({
  id: `WFK/QT/26-27/${n}`, invoiceNumber: `WFK/QT/26-27/${n}`, invoiceType: 'quotation', invoiceDate: date, clientName: over.clientName || 'Asha Design Studio',
  quoteStatus: 'sent', ...over,
  data: { client: { name: over.clientName || 'Asha Design Studio', phone: '+91 98300 11111' }, details: { invoiceDate: date, validUntil: '2027-01-31', ...details } },
});
const bills = [
  q('001', '2026-11-02', {}, { subject: 'Website design and build' }),
  q('002', '2026-12-01', { clientName: 'Ravi Traders', quoteStatus: 'draft' }, { subject: 'Shop signboard', validUntil: '2026-12-10' }),
  q('003', '2026-12-15', { quoteStatus: 'accepted' }),
  q('007', '2026-12-16', { convertedTo: 'INV/0042' }),
  q('008', '2026-12-16', { quoteStatus: 'declined' }),
  { id: 'INV/0042', invoiceNumber: 'INV/0042', invoiceType: 'tax-invoice', invoiceDate: '2026-12-16', clientName: 'Asha Design Studio' },
];
const ids = (list) => list.map((b) => b.invoiceNumber.slice(-3));

// Only quotations, newest first.
assert.deepEqual(ids(filterQuotations(bills, {}, TODAY)), ['008', '007', '003', '002', '001']);
// Search: the number with or without separators, the client, the subject.
assert.deepEqual(ids(filterQuotations(bills, { q: '26-27/007' }, TODAY)), ['007']);
assert.deepEqual(ids(filterQuotations(bills, { q: '007' }, TODAY)), ['007']);
assert.deepEqual(ids(filterQuotations(bills, { q: 'wfkqt2627007' }, TODAY)), ['007']);
assert.deepEqual(ids(filterQuotations(bills, { q: 'website' }, TODAY)), ['001']);
assert.deepEqual(ids(filterQuotations(bills, { q: 'ravi' }, TODAY)), ['002']);
// Dates: inclusive at both ends.
assert.deepEqual(ids(filterQuotations(bills, { from: '2026-12-01', to: '2026-12-15' }, TODAY)), ['003', '002']);
// Status, as quoteStatusOf works it out (002 is a draft past its date).
assert.deepEqual(ids(filterQuotations(bills, { status: 'expired' }, TODAY)), ['002']);
assert.deepEqual(ids(filterQuotations(bills, { status: 'converted' }, TODAY)), ['007']);
assert.deepEqual(ids(filterQuotations(bills, { status: 'sent' }, TODAY)), ['001']);
assert.deepEqual(ids(filterQuotations(bills, { status: 'all' }, TODAY)).length, 5);

// Chip counts add up.
const counts = quoteStatusCounts(bills, TODAY);
assert.deepEqual(counts, { all: 5, draft: 0, sent: 1, accepted: 1, declined: 1, expired: 1, converted: 1 });

// The shared search still works as before, and now finds a subject.
assert.ok(billMatchesSearch(bills[0], 'website design'));
assert.ok(billMatchesSearch(bills[3], '2627007'));
assert.ok(!billMatchesSearch(bills[0], 'signboard'));

console.log('quote-list-test: all passed');
