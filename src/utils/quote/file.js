// v1.10.90 - a saved quotation's PDF as a file, in the browser: the same PDF
// the editor makes (pdf.js), for the Quotations list, the Dashboard, sharing
// and merged downloads.
import { quotationPdf, quotationPdfName } from './pdf.js';
import { loadQuoteFontBytes } from './fonts.js';
import { toLocalIsoDate } from '../../utils.js';

export const quotationPdfBlob = async (bill, business) => {
  const bytes = await quotationPdf({ bill, business, fontBytes: await loadQuoteFontBytes(), today: toLocalIsoDate(new Date()) });
  return new Blob([bytes], { type: 'application/pdf' });
};
export { quotationPdfName };
