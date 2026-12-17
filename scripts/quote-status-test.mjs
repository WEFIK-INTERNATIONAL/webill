// v1.10.90 - a quotation's status: draft, sent, accepted or declined, as
// saved; expired (past its valid-till date while draft or sent) and converted
// (made into an invoice or order) are worked out, never saved.
//
// Run: `node scripts/quote-status-test.mjs`
import assert from 'node:assert/strict';
import { QUOTE_STATUSES, quoteStatusOf } from '../src/utils.js';

const TODAY = '2026-12-17';
const q = (over = {}, details = {}) => ({ invoiceType: 'quotation', ...over, data: { details } });

assert.deepEqual(QUOTE_STATUSES, ['draft', 'sent', 'accepted', 'declined']);

// A quotation saved before statuses existed was sent to someone.
assert.equal(quoteStatusOf({ invoiceType: 'quotation' }, TODAY), 'sent');
assert.equal(quoteStatusOf(q({}, { validUntil: '2027-01-01' }), TODAY), 'sent');

// Saved statuses.
for (const s of QUOTE_STATUSES) assert.equal(quoteStatusOf(q({ quoteStatus: s }, { validUntil: '2027-01-01' }), TODAY), s);
// An unknown saved value reads as sent, never as itself.
assert.equal(quoteStatusOf(q({ quoteStatus: 'bogus' }), TODAY), 'sent');

// Expired: draft or sent past the valid-till date; the last day is still valid.
assert.equal(quoteStatusOf(q({ quoteStatus: 'draft' }, { validUntil: '2026-12-01' }), TODAY), 'expired');
assert.equal(quoteStatusOf(q({ quoteStatus: 'sent' }, { validUntil: '2026-12-16' }), TODAY), 'expired');
assert.equal(quoteStatusOf(q({ quoteStatus: 'draft' }, { validUntil: '2026-12-17' }), TODAY), 'draft');
assert.equal(quoteStatusOf(q({ quoteStatus: 'accepted' }, { validUntil: '2026-12-01' }), TODAY), 'accepted');
assert.equal(quoteStatusOf(q({ quoteStatus: 'declined' }, { validUntil: '2026-12-01' }), TODAY), 'declined');
// An old quotation's due date is its valid-till date.
assert.equal(quoteStatusOf(q({}, { dueDate: '2026-11-30' }), TODAY), 'expired');
// No date at all never expires.
assert.equal(quoteStatusOf(q({ quoteStatus: 'sent' }), TODAY), 'sent');

// Converted wins over everything.
assert.equal(quoteStatusOf(q({ quoteStatus: 'declined', convertedTo: 'INV/0001' }, { validUntil: '2026-01-01' }), TODAY), 'converted');

console.log('quote-status-test: all passed');
