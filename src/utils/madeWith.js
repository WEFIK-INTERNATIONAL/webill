// v1.10.90 - "Made with WEBILL · webill.wefik.in" at the foot of every
// printed document (brand.js INVOICE_LINE). Invoices carry it on screen
// (components/MadeWithLine.jsx); documents drawn straight onto a PDF call
// stampMadeWith just before saving; HTML print windows add madeWithHtml().
// There is no setting to hide it (scripts/brand-test.mjs checks every PDF).
import { INVOICE_LINE } from '../brand.js';

const GREY = '#94a3b8';

// Once on every page, centred, 4 mm above the bottom edge (inside the bottom
// margin every document here leaves). The font size and colour are put back.
export function stampMadeWith(doc, { fontSize = 7 } = {}) {
  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();
  const size = doc.getFontSize();
  const colour = doc.getTextColor();
  doc.setFontSize(fontSize);
  doc.setTextColor(GREY);
  for (let page = 1; page <= doc.getNumberOfPages(); page++) {
    doc.setPage(page);
    doc.text(INVOICE_LINE, width / 2, height - 4, { align: 'center' });
  }
  doc.setFontSize(size);
  doc.setTextColor(colour);
}

export const madeWithHtml = () =>
  `<div data-webill-line style="margin-top:24px;text-align:center;font-size:10px;color:${GREY}">${INVOICE_LINE.replace('·', '&middot;')}</div>`;
