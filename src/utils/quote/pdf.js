// v1.10.90 - the quotation PDF: the layout (layout.js) painted with pdf-lib.
// Text stays text (selectable and searchable) in Inter, subset into the
// file so it stays small; each image is embedded once. Every route that
// makes a quotation PDF (editor, Quotations list, Dashboard, sharing,
// merged downloads) calls this, so they all give the same file.
import { PDFDocument, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { quoteView } from './model.js';
import { layoutQuotation } from './layout.js';
import { openQuoteFonts } from './text.js';

const colour = (hex) => {
  const n = parseInt(String(hex || '#000000').slice(1), 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};
const dataUrlBytes = (src) => {
  const bin = atob(String(src).split(',')[1] || '');
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};
// A rectangle with round corners, in SVG path terms (y down from its top left).
const roundRect = (w, h, r) => {
  const k = Math.min(r, w / 2, h / 2);
  return `M ${k} 0 H ${w - k} A ${k} ${k} 0 0 1 ${w} ${k} V ${h - k} A ${k} ${k} 0 0 1 ${w - k} ${h} H ${k} A ${k} ${k} 0 0 1 0 ${h - k} V ${k} A ${k} ${k} 0 0 1 ${k} 0 Z`;
};

export const quotationPdf = async ({ bill, business, fontBytes, today = '' }) => {
  const view = quoteView(bill, business, { today });
  const layout = layoutQuotation(view, openQuoteFonts(fontBytes));
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const fonts = {};
  for (const w of ['regular', 'semibold', 'bold']) fonts[w] = await doc.embedFont(fontBytes[w], { subset: true });
  doc.setTitle(`Quotation ${view.number}`);
  doc.setAuthor(view.from.name || '');
  doc.setProducer('WEBILL');
  doc.setCreator('WEBILL');
  const now = new Date();
  doc.setCreationDate(now);
  doc.setModificationDate(now);
  const images = new Map();
  const imageOf = async (src) => {
    if (!images.has(src)) images.set(src, /^data:image\/png/i.test(src) ? await doc.embedPng(dataUrlBytes(src)) : await doc.embedJpg(dataUrlBytes(src)));
    return images.get(src);
  };
  const H = layout.size.h;
  for (const p of layout.pages) {
    const page = doc.addPage([layout.size.w, H]);
    for (const o of p.ops) {
      if (o.t === 'text') {
        page.drawText(o.text, { x: o.x, y: H - o.y, size: o.size, font: fonts[o.weight] || fonts.regular, color: colour(o.color) });
      } else if (o.t === 'rect') {
        const style = { color: o.fill ? colour(o.fill) : undefined, borderColor: o.stroke ? colour(o.stroke) : undefined, borderWidth: o.stroke ? 0.8 : 0 };
        if (o.r) page.drawSvgPath(roundRect(o.w, o.h, o.r), { x: o.x, y: H - o.y, ...style });
        else page.drawRectangle({ x: o.x, y: H - o.y - o.h, width: o.w, height: o.h, ...style });
      } else if (o.t === 'line') {
        page.drawLine({ start: { x: o.x1, y: H - o.y1 }, end: { x: o.x2, y: H - o.y2 }, thickness: o.width, color: colour(o.color), ...(o.dash ? { dashArray: o.dash } : {}) });
      } else if (o.t === 'image') {
        page.drawImage(await imageOf(o.src), { x: o.x, y: H - o.y - o.h, width: o.w, height: o.h });
      }
    }
  }
  // updateMetadata off: pdf-lib would write itself in as the producer.
  return doc.save({ updateMetadata: false });
};

// "Quotation WFK-QT-26-27-001 - Asha Design Studio.pdf"
const safe = (s) => String(s || '').replace(/[/\\:*?"<>|]/g, '-').replace(/\s+/g, ' ').trim();
export const quotationPdfName = (bill) => {
  const number = safe(bill?.invoiceNumber || bill?.id);
  const client = safe(bill?.clientName || bill?.data?.client?.name);
  return `Quotation ${number}${client ? ` - ${client}` : ''}.pdf`;
};
