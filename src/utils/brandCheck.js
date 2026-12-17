// v1.10.90 - is this copy of WEBILL as WEFIK made it? Three things are
// checked, on the page as it is shown: the brand names (their fingerprint),
// the "by WEFIK" credit (data-webill-credit, in the menu and the footer), and
// the line at the foot of an invoice on screen (data-webill-line). A changed
// copy gets a warning only (components/BrandWarning.jsx): it never stops
// anyone using their books.
import { MAKER, INVOICE_LINE, brandFingerprint } from '../brand.js';

export const EXPECTED_FINGERPRINT = '8c5608d6';

export function brandProblems(doc = globalThis.document) {
  const problems = [];
  if (brandFingerprint() !== EXPECTED_FINGERPRINT) problems.push('brand');
  const credits = [...doc.querySelectorAll('[data-webill-credit]')];
  if (!credits.some((el) => String(el.textContent || '').includes(MAKER))) problems.push('credit');
  const sheet = doc.querySelector('#invoice-preview');
  if (sheet) {
    const line = sheet.querySelector('[data-webill-line]');
    if (!line || String(line.textContent || '').trim() !== INVOICE_LINE) problems.push('invoice-line');
  }
  return problems;
}
