// v1.10.90 - Settings › Quotations: how long a quotation is valid, its
// default terms and colour (kept with the business), and the quotation number
// format kept safe when the invoice number format is saved.
//
// Run: `node scripts/quote-settings-test.mjs`
import assert from 'node:assert/strict';
import { quoteSettingsOf, validTillFor, keepQuotationFormat } from '../src/utils.js';

// Defaults, and values out of range brought back in.
assert.deepEqual(quoteSettingsOf({}), { validDays: 15, terms: '', colour: '#702BC5' });
assert.deepEqual(quoteSettingsOf(null), { validDays: 15, terms: '', colour: '#702BC5' });
assert.deepEqual(quoteSettingsOf({ quotation: { validDays: 0, colour: 'red' } }), { validDays: 1, terms: '', colour: '#702BC5' });
assert.equal(quoteSettingsOf({ quotation: { validDays: 400 } }).validDays, 365);
assert.equal(quoteSettingsOf({ quotation: { validDays: '30' } }).validDays, 30);
assert.equal(quoteSettingsOf({ quotation: { validDays: 'x' } }).validDays, 15);
assert.equal(quoteSettingsOf({ quotation: { colour: '#0e7c66' } }).colour, '#0E7C66');
assert.equal(quoteSettingsOf({ quotation: { terms: 'Prices are in rupees.\nValid for 15 days.' } }).terms, 'Prices are in rupees.\nValid for 15 days.');

// Valid till: the date plus the days, across month and year ends.
assert.equal(validTillFor('2026-12-17', 15), '2027-01-01');
assert.equal(validTillFor('2027-02-20', 15), '2027-03-07');
assert.equal(validTillFor('2028-02-20', 15), '2028-03-06'); // a leap year
assert.equal(validTillFor('', 15), '');

// Saving the invoice number format keeps the quotation format saved since
// (the latest one from the server), and never brings back a removed one.
const F = { prefix: 'WFK/QT', yearFormat: 'short', separator: '/', padding: 3 };
assert.deepEqual(keepQuotationFormat({ brandPrefix: 'WFK', quotation: { prefix: 'OLD' } }, F), { brandPrefix: 'WFK', quotation: F });
assert.deepEqual(keepQuotationFormat({ brandPrefix: 'WFK', quotation: { prefix: 'OLD' } }, null), { brandPrefix: 'WFK' });
assert.deepEqual(keepQuotationFormat({ brandPrefix: 'WFK' }, F), { brandPrefix: 'WFK', quotation: F });

console.log('quote-settings-test: all passed');
