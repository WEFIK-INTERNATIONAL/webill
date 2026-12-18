// v1.10.90 - the quotation document's layout: what each page holds and where,
// before it is painted into a PDF or on screen.
//
// Run: `node scripts/quote-layout-test.mjs`
import assert from 'node:assert/strict';
import { openQuoteFonts, textWidth } from '../src/utils/quote/text.js';
import { quoteView } from '../src/utils/quote/model.js';
import { layoutQuotation, A4, MARGIN } from '../src/utils/quote/layout.js';
import { INVOICE_LINE } from '../src/brand.js';
import { readFontBytes, demoBusiness, demoQuote, longQuote, pngDataUrl } from './lib/quote-fixture.mjs';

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
  // (the colour saved with the quotation: see "One business for every route" below)
  const title = (biz) => lay(demoQuote({ data: { profile: biz } }), biz).pages[0].ops.find((o) => o.tag === 'title').color;
  assert.equal(title(demoBusiness()), '#702BC5');
  assert.equal(title(demoBusiness({ quotation: { colour: '#0E7C66' } })), '#0E7C66');
}

// ---- Task 4: the items table and its page breaks ----
const head = (page) => texts(page, 'table-head');
const rowOps = (page) => page.ops.filter((o) => ['row-title', 'row-desc', 'row-continued'].includes(o.tag));
{
  // Columns follow what the quotation has.
  assert.deepEqual(head(lay(demoQuote()).pages[0]), ['#', 'Item & description', 'HSN/SAC', 'Qty', 'Rate', 'GST %', 'Amount']);
  assert.deepEqual(head(lay(demoQuote({ data: { invoiceOptions: { showGST: false } } })).pages[0]), ['#', 'Item & description', 'Qty', 'Rate', 'Amount']);
  const withDisc = demoQuote();
  withDisc.data.items[1] = { ...withDisc.data.items[1], discount: 10 };
  assert.deepEqual(head(lay(withDisc).pages[0]), ['#', 'Item & description', 'HSN/SAC', 'Qty', 'Rate', 'Disc.', 'GST %', 'Amount']);
  // Amounts with the rupee sign and two decimals; quantities with their unit.
  const cells = texts(lay(demoQuote()).pages[0], 'row-cell');
  for (const t of ['₹45,000.00', '₹7,500.00', '₹6,000.00', '5 Pages', '18%', '998314']) assert.ok(cells.includes(t), `cell ${t}: ${JSON.stringify(cells)}`);
  // Item names, and the description's bullets and bold.
  const p1 = lay(demoQuote()).pages[0];
  assert.deepEqual(texts(p1, 'row-title'), ['Website design and build', 'Content writing', 'One year of hosting']);
  const desc = p1.ops.filter((o) => o.tag === 'row-desc');
  assert.ok(desc.some((o) => o.text === 'Two rounds' && o.weight === 'semibold'), 'bold words print semibold');
  assert.ok(desc.some((o) => o.text.startsWith('Home, about')), 'bullet text');
  assert.equal(p1.ops.filter((o) => o.tag === 'row-bullet' && o.row === 1).length, 2, 'two bullets on the first item');
  // Every second row is shaded.
  assert.deepEqual([...new Set(p1.ops.filter((o) => o.tag === 'row-bg').map((o) => o.row))], [2]);
}
{
  const L = lay(longQuote());
  assert.ok(L.pages.length >= 2, `long quotation: ${L.pages.length} pages`);
  const descCount = {};
  for (const o of L.pages.flatMap((p) => p.ops)) if (o.tag === 'row-desc') descCount[o.row] = (descCount[o.row] || 0) + 1;
  L.pages.forEach((p, i) => {
    const ops = rowOps(p);
    if (!ops.length) return;
    const headOp = p.ops.find((o) => o.tag === 'table-head' && o.t === 'rect');
    assert.ok(headOp && headOp.y < Math.min(...ops.map((o) => o.y)), `page ${i + 1}: the table head is above its rows`);
    const last = ops[ops.length - 1];
    assert.ok(last.tag !== 'row-title' || (descCount[last.row] || 0) < 2, `page ${i + 1} does not end on a lone item name`);
  });
  // A description that goes on to the next page says so.
  for (let i = 1; i < L.pages.length; i++) {
    const prev = rowOps(L.pages[i - 1]);
    const cur = rowOps(L.pages[i]);
    if (!prev.length || !cur.length) continue;
    const carried = prev[prev.length - 1].row === cur[0].row;
    if (carried) assert.equal(cur[0].tag, 'row-continued', `page ${i + 1} starts with (continued)`);
    if (carried) assert.ok(cur[0].text.endsWith(' (continued)'));
  }
}
{
  // One description longer than a page: every line once, in order.
  const giant = demoQuote({ data: { items: [{ name: 'Large job', description: Array.from({ length: 120 }, (_, i) => `- Line ${i + 1}`).join('\n'), quantity: 1, rate: 1000, taxPercent: 18, hsn: '998314' }] } });
  const L = lay(giant);
  assert.ok(L.pages.length >= 3, `giant description: ${L.pages.length} pages`);
  const lines = L.pages.flatMap((p) => p.ops).filter((o) => o.tag === 'row-desc').map((o) => o.text);
  assert.deepEqual(lines, Array.from({ length: 120 }, (_, i) => `Line ${i + 1}`));
  for (const p of L.pages.slice(1)) assert.equal(rowOps(p)[0].tag, 'row-continued');
  // Nothing runs into the footer.
  for (const p of L.pages) for (const o of p.ops) if (o.t === 'text' && !['footer', 'page-no', 'made-with', 'closing'].includes(o.tag)) assert.ok(o.y < A4.h - MARGIN.footer, `${o.text} above the footer`);
}

// Large numbers never run into the next column: cells on a row do not overlap.
{
  const big = demoQuote({ data: { items: [
    { name: 'Turnkey office fit-out', description: '- Design and build', quantity: 12345, unit: 'Pages', rate: 9999999, taxPercent: 28, hsn: '99831412', discount: 0 },
    { name: 'Site visit', description: '', quantity: 1, unit: 'Nos', rate: 1000000, taxPercent: 18, hsn: '998314', discount: 0 },
  ] } });
  const L = lay(big);
  const wOf = (o) => (o.t === 'text' ? textWidth(fonts[o.weight] || fonts.regular, o.text, o.size) : 0);
  for (const p of L.pages) {
    const byRow = {};
    for (const o of p.ops) if (['row-no', 'row-cell', 'row-title'].includes(o.tag)) (byRow[`${o.row}:${o.y}`] ||= []).push(o);
    for (const ops of Object.values(byRow)) {
      ops.sort((a, b) => a.x - b.x);
      for (let i = 1; i < ops.length; i++) assert.ok(ops[i - 1].x + wOf(ops[i - 1]) <= ops[i].x - 2, `"${ops[i - 1].text}" runs into "${ops[i].text}"`);
      for (const o of ops) assert.ok(o.x + wOf(o) <= A4.w - MARGIN.side + 0.01, `"${o.text}" stays inside the page`);
    }
  }
}

// ---- Task 5: totals, payment details, signature, notes, terms, closing ----
const pageOfTag = (L, tag) => L.pages.findIndex((p) => p.ops.some((o) => o.tag === tag));
{
  // West Bengal client of a Karnataka business: IGST only.
  const L = lay(demoQuote());
  const p = L.pages[pageOfTag(L, 'totals')];
  const tot = texts(p, 'totals');
  for (const t of ['Subtotal', '₹58,500.00', 'IGST', '₹10,530.00']) assert.ok(tot.includes(t), `totals have ${t}: ${JSON.stringify(tot)}`);
  assert.ok(!tot.includes('CGST') && !tot.includes('Discount'), 'no CGST, no zero discount');
  assert.deepEqual(texts(p, 'grand'), ['Total (INR)', '₹69,030.00']);
  assert.equal(p.ops.find((o) => o.tag === 'grand' && o.t === 'rect').fill, '#702BC5');
  assert.deepEqual(texts(p, 'words'), ['Total in words', 'Sixty Nine Thousand and Thirty Rupees Only']);
  // Kept together on one page.
  for (const tag of ['words', 'payment', 'totals', 'grand', 'signature']) assert.equal(pageOfTag(L, tag), pageOfTag(L, 'totals'), `${tag} with the totals`);
  // Payment details as text, never a QR code.
  const pay = texts(p, 'payment');
  for (const t of ['Payment details', 'A/c No.', '000111222333', 'IFSC', 'DEMO0000123', 'UPI ID', 'kavyatech@upi']) assert.ok(pay.includes(t), `payment has ${t}`);
  assert.ok(!L.pages.some((pg) => pg.ops.some((o) => o.t === 'image' && o.tag === 'payment')));
  assert.deepEqual(texts(p, 'signature'), ['For Kavya Tech Solutions', 'Authorised Signatory']);
}
{
  // A Karnataka client: CGST and SGST. A US dollar quotation says so.
  const local = lay(demoQuote({ data: { client: { state: 'Karnataka' }, details: { placeOfSupply: 'Karnataka' } } }));
  const tot = local.pages.flatMap((p) => texts(p, 'totals'));
  assert.ok(tot.includes('CGST') && tot.includes('SGST') && !tot.includes('IGST'), JSON.stringify(tot));
  assert.equal(lay(demoQuote({ currency: 'USD' })).pages.flatMap((p) => texts(p, 'grand'))[0], 'Total (USD)');
  // A signature image.
  const biz = demoBusiness({ signature: pngDataUrl(120, 40) });
  const signed = lay(demoQuote({ data: { profile: biz } }), biz);
  assert.equal(signed.pages.flatMap((p) => p.ops).filter((o) => o.t === 'image' && o.tag === 'signature').length, 1);
}
{
  // Notes, then numbered terms; a term never leaves one line alone at a page end.
  const L = lay(longQuote());
  const all = L.pages.flatMap((p, i) => p.ops.map((o) => ({ ...o, page: i })));
  const termTexts = all.filter((o) => o.tag === 'terms' && o.t === 'text').map((o) => o.text);
  assert.ok(termTexts.includes('Terms and Conditions'));
  for (let i = 1; i <= 14; i++) assert.ok(termTexts.includes(`${i}.`), `term ${i} numbered`);
  for (let i = 0; i < L.pages.length - 1; i++) {
    const here = all.filter((o) => o.page === i && o.tag === 'terms' && o.term && !o.num);
    if (!here.length) continue;
    const k = here[here.length - 1].term;
    const continues = all.some((o) => o.page === i + 1 && o.term === k && !o.num);
    if (continues) assert.ok(here.filter((o) => o.term === k).length >= 2, `term ${k} leaves at least two lines on page ${i + 1}`);
  }
  const noted = lay(demoQuote({ data: { customNotes: '<p>Prices exclude travel outside the city.</p>' } }));
  const n = noted.pages.flatMap((p) => texts(p, 'notes'));
  assert.deepEqual(n, ['Notes', 'Prices exclude travel outside the city.']);
  const plain = lay(demoQuote({ data: { customTerms: 'First term\nSecond term' } })).pages.flatMap((p) => texts(p, 'terms'));
  assert.deepEqual(plain, ['Terms and Conditions', '1.', 'First term', '2.', 'Second term']);
}
{
  // The closing line: on the last page, never a page of its own.
  for (const bill of [demoQuote(), longQuote()]) {
    const L = lay(bill);
    const last = L.pages[L.pages.length - 1];
    assert.deepEqual(texts(last, 'closing'), ['For any questions about this quotation, write to hello@kavyatech.example or call +91 98450 00000.']);
    assert.ok(last.ops.some((o) => !['footer', 'page-no', 'made-with', 'closing'].includes(o.tag)), 'the last page has more than the closing line');
    assert.equal(L.pages.slice(0, -1).flatMap((p) => texts(p, 'closing')).length, 0);
  }
  const quiet = demoBusiness({ email: '', phone: '' });
  assert.equal(lay(demoQuote({ data: { profile: quiet } }), quiet).pages.flatMap((p) => texts(p, 'closing')).length, 0);
}

// ---- Final review fixes ----
// One business for every route: the copy saved on the quotation wins whole
// (colour included), and no field comes from another business.
{
  const snap = demoBusiness({ quotation: { colour: '#0E7C66' }, gstin: '' });
  const live = demoBusiness({ businessName: 'Other Business', gstin: '29LIVEG1234A1Z5', quotation: { colour: '#B91C1C' } });
  const v = quoteView(demoQuote({ data: { profile: snap } }), live, { today: TODAY });
  assert.equal(v.colours.brand, '#0E7C66', 'the saved colour');
  assert.equal(v.from.name, 'Kavya Tech Solutions');
  assert.ok(!v.from.lines.some((l) => l.startsWith('GSTIN')), 'no GSTIN borrowed from another business');
  const fresh = quoteView(demoQuote({ data: { profile: undefined } }), live, { today: TODAY });
  assert.equal(fresh.from.name, 'Other Business', 'no saved copy: the business given');
  assert.equal(fresh.colours.brand, '#B91C1C');
}
// The totals add up, and the Subtotal is the sum of the row amounts.
{
  const num = (t) => (String(t).trim().startsWith('-') ? -1 : 1) * Number(String(t).replace(/[^0-9.]/g, ''));
  const cases = {
    plain: demoQuote(),
    'line discount': (() => { const b = demoQuote(); b.data.items[1] = { ...b.data.items[1], discount: 10, discountType: 'percent' }; return b; })(),
    'tax inclusive': demoQuote({ data: { taxInclusive: true } }),
    'discount after tax': demoQuote({ data: { invoiceOptions: { invoiceDiscountValue: 500, invoiceDiscountType: 'fixed' } } }),
  };
  for (const [name, bill] of Object.entries(cases)) {
    const v = quoteView(bill, demoBusiness(), { today: TODAY });
    const sum = v.totals.reduce((s, r) => s + num(r.value), 0);
    assert.ok(Math.abs(sum - num(v.grand.value)) < 0.011, `${name}: ${JSON.stringify(v.totals)} = ${v.grand.value}`);
    const rows = v.items.reduce((s, it) => s + num(it.amount), 0);
    assert.ok(Math.abs(rows - num(v.totals[0].value)) < 0.011, `${name}: subtotal ${v.totals[0].value} is the rows' ${rows}`);
  }
}
// Laying out a long quotation shapes each piece of text once, not thousands of times.
{
  const counted = openQuoteFonts(readFontBytes());
  let calls = 0;
  for (const w of ['regular', 'semibold', 'bold']) {
    const font = counted[w];
    const orig = font.layout.bind(font);
    font.layout = (...a) => { calls++; return orig(...a); };
  }
  layoutQuotation(quoteView(longQuote(), demoBusiness(), { today: TODAY }), counted);
  assert.ok(calls < 800, `font shaping calls: ${calls}`);
}

console.log('quote-layout-test: all passed');
