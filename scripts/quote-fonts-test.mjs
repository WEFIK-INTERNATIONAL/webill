// v1.10.90 - the Inter fonts the quotation PDF is drawn with: the right
// family and weights, and the characters a quotation needs (₹, –, •).
//
// Run: `node scripts/quote-fonts-test.mjs`
import assert from 'node:assert/strict';
import fontkit from '@pdf-lib/fontkit';
import { readFontBytes } from './lib/quote-fixture.mjs';

const bytes = readFontBytes();
const want = { regular: 400, semibold: 600, bold: 700 };
for (const [weight, cls] of Object.entries(want)) {
  const font = fontkit.create(bytes[weight]);
  // A weight outside regular/bold names its family with the weight (Inter SemiBold).
  assert.match(font.familyName, /^Inter( |$)/, weight);
  assert.equal(font['OS/2'].usWeightClass, cls, weight);
  for (const cp of [0x20B9, 0x2013, 0x2022, 0x41, 0x30]) assert.ok(font.hasGlyphForCodePoint(cp), `${weight} has U+${cp.toString(16)}`);
}

console.log('quote-fonts-test: all passed');
