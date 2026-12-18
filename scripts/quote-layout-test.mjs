// v1.10.90 - the quotation document's layout: what each page holds and where,
// before it is painted into a PDF or on screen.
//
// Run: `node scripts/quote-layout-test.mjs`
import assert from 'node:assert/strict';
import { openQuoteFonts } from '../src/utils/quote/text.js';
import { quoteView } from '../src/utils/quote/model.js';
import { layoutQuotation, A4, MARGIN } from '../src/utils/quote/layout.js';
import { INVOICE_LINE } from '../src/brand.js';
import { readFontBytes, demoBusiness, demoQuote, pngDataUrl } from './lib/quote-fixture.mjs';

const fonts = openQuoteFonts(readFontBytes());
const TODAY = '2026-12-17';
const lay = (bill, business = demoBusiness()) => layoutQuotation(quoteView(bill, business, { today: TODAY }), fonts);
const texts = (page, tag) => page.ops.filter((o) => o.t === 'text' && (!tag || o.tag === tag)).map((o) => o.text);
const allTexts = (layout) => layout.pages.flatMap((p) => texts(p));

// ---- Task 3: frame, top block, cards, footer ----
{
  const L = lay(demoQuote());
  assert.deepEqual(L.size, A4);
  assert.equal(L.pages.length, 1);
  const p1 = L.pages[0];
  assert.deepEqual(texts(p1, 'title'), ['Quotation']);
  const meta = texts(p1, 'meta');
  for (const t of ['Quotation No', 'WFK/QT/26-27/001', 'Quotation Date', '10 Dec 2026', 'Valid Till', '25 Dec 2026', 'Subject', 'Website design and build']) assert.ok(meta.includes(t), `meta has ${t}: ${JSON.stringify(meta)}`);
  const cards = texts(p1, 'card');
  for (const t of ['Quotation From', 'Quotation For', 'Kavya Tech Solutions', 'Asha Design Studio', 'GSTIN: 29ABCDE1234F1ZW', 'Email: asha@studio.example', 'Phone: +91 98300 11111']) assert.ok(cards.includes(t), `cards have ${t}: ${JSON.stringify(cards)}`);
  // Everything stays inside the page's side margins.
  for (const o of p1.ops) if (o.t === 'text' && o.align !== 'right' && o.align !== 'center') assert.ok(o.x >= MARGIN.side - 0.01 && o.x < A4.w - MARGIN.side, `text inside the margins: ${o.text}`);
  // Never invoice wording, never a payment QR.
  for (const t of allTexts(L)) assert.ok(!/^(due|due date|total due|bill to)$/i.test(t) && !/scan to pay|upi qr/i.test(t), `no invoice wording: ${t}`);
}

// An old quotation: its due date is its valid-till date.
{
  const L = lay(demoQuote({ data: { details: { validUntil: '', dueDate: '2026-12-20' } } }));
  assert.ok(texts(L.pages[0], 'meta').includes('20 Dec 2026'));
  // No subject, no Subject row.
  const noSubject = lay(demoQuote({ data: { details: { subject: '' } } }));
  assert.ok(!texts(noSubject.pages[0], 'meta').includes('Subject'));
}

// Every page: the footer with the number, date and client, "Page i of n", and the Made-with line.
{
  const L = lay(demoQuote());
  L.pages.forEach((p, i) => {
    assert.deepEqual(texts(p, 'made-with'), [INVOICE_LINE], `page ${i + 1} made-with`);
    assert.deepEqual(texts(p, 'page-no'), [`Page ${i + 1} of ${L.pages.length}`]);
    const foot = texts(p, 'footer');
    for (const t of ['Quotation No', 'WFK/QT/26-27/001', 'Quotation Date', '10 Dec 2026', 'Quotation For', 'Asha Design Studio']) assert.ok(foot.includes(t), `footer has ${t}`);
    for (const o of p.ops.filter((x) => x.tag === 'made-with' || x.tag === 'page-no')) assert.ok(o.y < A4.h && o.y > A4.h - MARGIN.footer);
  });
}

// A business with only a name, a client with only a name: no empty labels, no payment box, no images.
{
  const solo = { businessName: 'Solo Studio' };
  const bill = demoQuote({ data: { profile: solo, client: { name: 'Ravi', address: '', city: '', pin: '', state: '', country: '', gstin: '', email: '', phone: '' } } });
  const L = lay(bill, solo);
  assert.deepEqual(texts(L.pages[0], 'card'), ['Quotation From', 'Solo Studio', 'Quotation For', 'Ravi']);
  assert.ok(L.pages.every((p) => !p.ops.some((o) => o.tag === 'payment')), 'no payment details');
  assert.ok(L.pages.every((p) => !p.ops.some((o) => o.t === 'image')), 'no images');
  assert.ok(!allTexts(L).some((t) => /^(GSTIN|Email|Phone):/.test(t)), 'no empty labels');
  // No logo: the business name in the brand colour at the top right.
  const name = L.pages[0].ops.find((o) => o.tag === 'logo');
  assert.ok(name && name.t === 'text' && name.text === 'Solo Studio' && name.color === '#702BC5' && name.align === 'right');
}

// A logo: one image at the top right, at most 48 x 18 mm, its shape kept.
{
  const biz = demoBusiness({ logo: pngDataUrl(200, 100) });
  const L = lay(demoQuote({ data: { profile: biz } }), biz);
  const logos = L.pages[0].ops.filter((o) => o.tag === 'logo');
  assert.equal(logos.length, 1);
  const [logo] = logos;
  assert.equal(logo.t, 'image');
  assert.ok(logo.w <= 136.07 && logo.h <= 51.03, `logo ${logo.w} x ${logo.h}`);
  assert.ok(Math.abs(logo.w / logo.h - 2) < 0.01, 'its shape is kept');
  assert.ok(Math.abs(logo.x + logo.w - (A4.w - MARGIN.side)) < 0.01 && Math.abs(logo.y - MARGIN.top) < 0.01, 'top right');
  assert.equal(L.pages.slice(1).flatMap((p) => p.ops).filter((o) => o.t === 'image').length, 0);
}

// The quotation colour from Settings.
{
  const title = (biz) => lay(demoQuote(), biz).pages[0].ops.find((o) => o.tag === 'title').color;
  assert.equal(title(demoBusiness()), '#702BC5');
  assert.equal(title(demoBusiness({ quotation: { colour: '#0E7C66' } })), '#0E7C66');
}

console.log('quote-layout-test: all passed');
