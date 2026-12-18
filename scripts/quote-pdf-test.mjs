// v1.10.90 - the quotation PDF: real text (selectable, searchable) in the
// Inter font subset into the file, every page A4, small files, each image
// embedded once, and a file name that is safe on every computer.
//
// Run: `node scripts/quote-pdf-test.mjs`
import assert from 'node:assert/strict';
import zlib from 'zlib';
import { PDFDocument, PDFName, PDFRawStream, PDFArray } from 'pdf-lib';
import { quotationPdf, quotationPdfName } from '../src/utils/quote/pdf.js';
import { quoteView } from '../src/utils/quote/model.js';
import { layoutQuotation } from '../src/utils/quote/layout.js';
import { openQuoteFonts } from '../src/utils/quote/text.js';
import { readFontBytes, demoBusiness, demoQuote, longQuote, pngDataUrl } from './lib/quote-fixture.mjs';

const fontBytes = readFontBytes();
const TODAY = '2026-12-17';
const make = (bill, business = demoBusiness()) => quotationPdf({ bill, business, fontBytes, today: TODAY });
const images = (pdf) => pdf.context.enumerateIndirectObjects()
  .filter(([, obj]) => obj instanceof PDFRawStream && obj.dict.get(PDFName.of('Subtype')) === PDFName.of('Image')).length;
const contentOf = (pdf, page) => {
  const c = page.node.get(PDFName.of('Contents'));
  const refs = c instanceof PDFArray ? c.asArray() : [c];
  return refs.map((r) => {
    const s = pdf.context.lookup(r);
    const raw = Buffer.from(s.contents);
    return s.dict.get(PDFName.of('Filter')) === PDFName.of('FlateDecode') ? zlib.inflateSync(raw).toString('latin1') : raw.toString('latin1');
  }).join('\n');
};

// A long quotation: the same pages as the layout, A4, small, real text.
{
  const bill = longQuote();
  const bytes = await make(bill);
  const pdf = await PDFDocument.load(bytes, { updateMetadata: false });
  const layout = layoutQuotation(quoteView(bill, demoBusiness(), { today: TODAY }), openQuoteFonts(fontBytes));
  assert.equal(pdf.getPageCount(), layout.pages.length);
  assert.ok(pdf.getPageCount() >= 2);
  for (const page of pdf.getPages()) {
    const { width, height } = page.getSize();
    assert.ok(Math.abs(width - 595.28) < 0.01 && Math.abs(height - 841.89) < 0.01);
    assert.match(contentOf(pdf, page), /\b(Tj|TJ)\b/, 'text is drawn as text');
  }
  assert.ok(bytes.length < 150 * 1024, `a ${pdf.getPageCount()}-page quotation is ${Math.round(bytes.length / 1024)} KB`);
  assert.equal(images(pdf), 0, 'no logo, no images');
  assert.equal(pdf.getTitle(), 'Quotation WFK/QT/26-27/001');
  assert.equal(pdf.getAuthor(), 'Kavya Tech Solutions');
  assert.equal(pdf.getProducer(), 'WEBILL');
}

// A logo is embedded once, however many pages show it.
{
  const biz = demoBusiness({ logo: pngDataUrl(200, 100) });
  const bill = longQuote();
  bill.data.profile = biz;
  const pdf = await PDFDocument.load(await make(bill, biz), { updateMetadata: false });
  assert.equal(images(pdf), 1);
}

// Letters the font does not have (Devanagari, an emoji) still make a PDF.
{
  const bill = demoQuote({ clientName: 'शर्मा ट्रेडर्स 🙂', data: { client: { name: 'शर्मा ट्रेडर्स 🙂' } } });
  const pdf = await PDFDocument.load(await make(bill), { updateMetadata: false });
  assert.equal(pdf.getPageCount(), 1);
}

// File names.
assert.equal(quotationPdfName({ invoiceNumber: 'WFK/QT/26-27/001', clientName: 'A/B: Co' }), 'Quotation WFK-QT-26-27-001 - A-B- Co.pdf');
assert.equal(quotationPdfName({ invoiceNumber: 'WFK/QT/26-27/001', clientName: '  Asha   Design  ' }), 'Quotation WFK-QT-26-27-001 - Asha Design.pdf');
assert.equal(quotationPdfName({ invoiceNumber: 'QUO/0007' }), 'Quotation QUO-0007.pdf');

console.log('quote-pdf-test: all passed');
