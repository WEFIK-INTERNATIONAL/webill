// v1.10.90 - the on-screen quotation: each laid-out page as an SVG, the same
// positions as the PDF. Text typed by users is always escaped (the pages are
// put in the page as markup), and the Made-with line carries the mark the
// brand check looks for.
//
// Run: `node scripts/quote-svg-test.mjs`
import assert from 'node:assert/strict';
import { openQuoteFonts } from '../src/utils/quote/text.js';
import { quoteView } from '../src/utils/quote/model.js';
import { layoutQuotation } from '../src/utils/quote/layout.js';
import { pageToSvg, escapeXml } from '../src/utils/quote/svg.js';
import { INVOICE_LINE } from '../src/brand.js';
import { readFontBytes, demoBusiness, demoQuote, pngDataUrl } from './lib/quote-fixture.mjs';

const fonts = openQuoteFonts(readFontBytes());
const layoutOf = (bill, biz = demoBusiness()) => layoutQuotation(quoteView(bill, biz, { today: '2026-12-17' }), fonts);
const num = (n) => String(+Number(n).toFixed(2));

assert.equal(escapeXml(`<a href="x">Tom & 'Jerry'</a>`), '&lt;a href=&quot;x&quot;&gt;Tom &amp; &#39;Jerry&#39;&lt;/a&gt;');

// User text is escaped, never markup.
{
  const bill = demoQuote();
  bill.data.items[0] = { ...bill.data.items[0], name: '<script>alert(1)</script> & "co"', description: '- <img src=x onerror=alert(1)>' };
  const L = layoutOf(bill);
  const svg = pageToSvg(L.pages[0], L.size, { fontFamily: 'WEBILL Quote' });
  assert.ok(svg.includes('&lt;script&gt;alert(1)&lt;/script&gt; &amp; &quot;co&quot;'));
  assert.ok(!svg.includes('<script') && !svg.includes('<img'), 'no markup from user text');
}

// Every text op is one <text>, at the same place, size, weight and colour.
{
  const biz = demoBusiness({ logo: pngDataUrl(200, 100), signature: pngDataUrl(120, 40) });
  const L = layoutOf(demoQuote({ data: { profile: biz } }), biz);
  const page = L.pages[0];
  const svg = pageToSvg(page, L.size, { fontFamily: 'WEBILL Quote' });
  assert.ok(svg.startsWith('<svg') && svg.includes(`viewBox="0 0 ${L.size.w} ${L.size.h}"`));
  assert.ok(svg.includes('font-family="WEBILL Quote"') && /font-kerning:\s*none/.test(svg), 'the Inter face, without kerning, as the PDF');
  const textOps = page.ops.filter((o) => o.t === 'text');
  assert.equal((svg.match(/<text /g) || []).length, textOps.length);
  const title = page.ops.find((o) => o.tag === 'title');
  assert.ok(svg.includes(`<text x="${num(title.x)}" y="${num(title.y)}" font-size="26" font-weight="600" fill="#702BC5" xml:space="preserve">Quotation</text>`));
  // The Made-with line, marked for the brand check, exactly.
  const m = /<text [^>]*data-webill-line[^>]*>([^<]*)<\/text>/.exec(svg);
  assert.ok(m && m[1] === escapeXml(INVOICE_LINE), 'the Made-with line is marked');
  assert.ok(/<text [^>]*data-webill-line[^>]*translate="no"/.test(svg), 'and never translated');
  // Boxes, lines and pictures.
  assert.ok(/<rect [^>]*rx="6"[^>]*fill="#F4EEFA"/.test(svg), 'rounded tinted cards');
  assert.ok(/<line [^>]*stroke-dasharray="2.5 2"/.test(svg), 'the dashed footer rule');
  assert.equal((svg.match(/<image /g) || []).length, page.ops.filter((o) => o.t === 'image').length);
  assert.ok(svg.includes('href="data:image/png;base64,'));
}

console.log('quote-svg-test: all passed');
