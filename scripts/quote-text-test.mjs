// v1.10.90 - quotation item descriptions: "- " bullets, "-- " sub-points and
// **bold**, measured with Inter's own widths and wrapped to fit a column.
//
// Run: `node scripts/quote-text-test.mjs`
import assert from 'node:assert/strict';
import { openQuoteFonts, parseDescription, textWidth, wrapRuns } from '../src/utils/quote/text.js';
import { readFontBytes } from './lib/quote-fixture.mjs';

// Markup.
assert.deepEqual(parseDescription('Intro\n- Home – overview\n-- **Bold** part\n\n- About'), [
  { level: 0, runs: [{ text: 'Intro', bold: false }] },
  { level: 1, runs: [{ text: 'Home – overview', bold: false }] },
  { level: 2, runs: [{ text: 'Bold', bold: true }, { text: ' part', bold: false }] },
  { level: 1, runs: [{ text: 'About', bold: false }] },
]);
assert.deepEqual(parseDescription('**unclosed'), [{ level: 0, runs: [{ text: '**unclosed', bold: false }] }]);
assert.deepEqual(parseDescription('a **b** c **d**'), [{ level: 0, runs: [{ text: 'a ', bold: false }, { text: 'b', bold: true }, { text: ' c ', bold: false }, { text: 'd', bold: true }] }]);
assert.deepEqual(parseDescription('  -  spaced  '), [{ level: 1, runs: [{ text: 'spaced', bold: false }] }]);
assert.deepEqual(parseDescription('\r\n- windows\r\n'), [{ level: 1, runs: [{ text: 'windows', bold: false }] }]);
assert.deepEqual(parseDescription('-not a bullet'), [{ level: 0, runs: [{ text: '-not a bullet', bold: false }] }]);
assert.deepEqual(parseDescription(''), []);
assert.deepEqual(parseDescription(null), []);

// Measuring.
const f = openQuoteFonts(readFontBytes());
assert.ok(textWidth(f.regular, '₹1,000.00', 10) > 0);
assert.ok(Math.abs(textWidth(f.regular, 'WW', 10) - 2 * textWidth(f.regular, 'W', 10)) < 0.01);
assert.ok(textWidth(f.semibold, 'Total', 10) > textWidth(f.regular, 'Total', 10) - 0.5);
assert.equal(textWidth(f.regular, '', 10), 0);

// Wrapping.
const lineWidth = (line) => line.reduce((w, r) => Math.max(w, r.x + textWidth(r.bold ? f.semibold : f.regular, r.text, 9)), 0);
const runs = [{ text: 'Dark-themed, modern and responsive design for desktop and phone, with ', bold: false }, { text: 'five main pages', bold: true }, { text: ' and a contact form linked to email.', bold: false }];
const lines = wrapRuns(runs, 160, 9, f);
assert.ok(lines.length >= 3, `wrapped into ${lines.length} lines`);
for (const line of lines) assert.ok(lineWidth(line) <= 160 + 0.01, `a line is ${lineWidth(line)} wide`);
const joined = lines.map((l) => l.map((r) => r.text).join('')).join(' ').replace(/\s+/g, ' ').trim();
assert.equal(joined, runs.map((r) => r.text).join('').replace(/\s+/g, ' ').trim());
assert.ok(lines.flat().some((r) => r.bold && r.text.includes('five')), 'bold stays bold');
assert.ok(lines.flat().filter((r) => r.bold).every((r) => 'five main pages'.includes(r.text.trim())), 'only the bold words are bold');
// A word longer than the line is broken by characters.
const long = 'x'.repeat(300);
const broken = wrapRuns([{ text: long, bold: false }], 100, 9, f);
assert.ok(broken.length > 1);
for (const line of broken) assert.ok(lineWidth(line) <= 100 + 0.01);
assert.equal(broken.map((l) => l.map((r) => r.text).join('')).join(''), long);
// Nothing in, nothing out.
assert.deepEqual(wrapRuns([], 100, 9, f), []);

console.log('quote-text-test: all passed');
