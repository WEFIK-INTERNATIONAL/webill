// v1.10.90 - quotation numbers in a format the business sets (the WEFIK team:
// WFK/QT/26-27/001), counted per financial year of the quotation's own date.
// Invoice numbering and its counter keys stay exactly as they were.
//
// Run: `node scripts/quote-number-test.mjs`
import assert from 'node:assert/strict';
import {
  quotationFormatOf, formatQuoteNumber, quoteCounterKey,
  numberSeriesFor, counterKeyFor, getFinancialYearLabel, parseLocalDate,
} from '../src/utils.js';

const F = { prefix: 'WFK/QT', yearFormat: 'short', separator: '/', padding: 3 };

// The number as printed.
assert.equal(formatQuoteNumber(F, '2026-27', 1), 'WFK/QT/26-27/001');
assert.equal(formatQuoteNumber({ ...F, yearFormat: 'long' }, '2026-27', 12), 'WFK/QT/2026-27/012');
assert.equal(formatQuoteNumber({ ...F, yearFormat: 'none' }, '2026-27', 7), 'WFK/QT/007');
assert.equal(formatQuoteNumber(F, '2026-27', 1234), 'WFK/QT/26-27/1234');

// The counter: one per financial year (long label, so 26-27 and 2026-27 share
// it), before @business so a business rename still finds it.
assert.equal(quoteCounterKey({ own: true }, 'NAME:wefik', '2026-27', F), 'counter_QUO#2026-27@NAME:wefik');
assert.equal(quoteCounterKey({ own: false }, '', '2026-27', F), 'counter_QUO#2026-27');
assert.equal(quoteCounterKey({ own: false }, '', '2026-27', { ...F, yearFormat: 'long' }), 'counter_QUO#2026-27');
const noYear = { ...F, yearFormat: 'none' };
assert.equal(quoteCounterKey({ own: true }, 'NAME:wefik', '2026-27', noYear), counterKeyFor('QUO', { own: true }, 'NAME:wefik'));
assert.equal(quoteCounterKey({ own: false }, '', '2026-27', noYear), counterKeyFor('QUO', { own: false }, ''));

// The format comes from the number settings: a business's own series first.
assert.deepEqual(quotationFormatOf(numberSeriesFor({ quotation: F }, {}, '')), F);
assert.equal(quotationFormatOf(numberSeriesFor({}, {}, '')), null);
assert.equal(quotationFormatOf(numberSeriesFor({ quotation: { ...F, prefix: '  ' } }, {}, '')), null);
const own = { ...F, prefix: 'OWN/QT' };
assert.deepEqual(quotationFormatOf(numberSeriesFor({ quotation: F }, { 'NAME:wefik': { quotation: own } }, 'NAME:wefik')), own);
// Missing parts fall back to sensible values.
assert.deepEqual(quotationFormatOf(numberSeriesFor({ quotation: { prefix: 'QT' } }, {}, '')),
  { prefix: 'QT', yearFormat: 'short', separator: '/', padding: 3 });

// The year is the quotation date's: 31 March is still the old year.
assert.equal(getFinancialYearLabel(parseLocalDate('2027-03-31')), '2026-27');
assert.equal(getFinancialYearLabel(parseLocalDate('2027-04-01')), '2027-28');

// Invoice counters are untouched.
assert.equal(counterKeyFor('INV', { own: true }, 'X'), 'counter_INV@X');
assert.equal(counterKeyFor('QUO', { own: false }, ''), 'counter_QUO');

console.log('quote-number-test: all passed');
