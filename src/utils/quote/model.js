// v1.10.90 - what a quotation document shows, worked out from a saved bill:
// plain values, ready to lay out (layout.js). The business is the copy saved
// on the quotation, whole (details, logo, colour from Settings › Quotations),
// so every route makes the same file for the same quotation; `business` is
// used only for one with no saved copy.
import {
  computeInvoiceTotals, formatCurrency, numberToWords, getAccountById, quoteSettingsOf, quoteValidUntil, INVOICE_TYPES,
} from '../../utils.js';
import { parseDescription } from './text.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const quoteDate = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
  return m ? `${m[3]} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : '';
};

// Rich text (terms and notes are saved as HTML) to plain lines, without any
// numbering or bullet the user typed (the document numbers terms itself).
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
export const htmlToLines = (html) => String(html || '')
  .replace(/<\s*(br|\/p|\/li|\/div|\/h\d|\/tr)\s*\/?>/gi, '\n')
  .replace(/<[^>]*>/g, '')
  .replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi, (m, e) => (e[0] === '#'
    ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10))
    : (ENTITIES[e.toLowerCase()] ?? m)))
  .split('\n')
  .map((s) => s.replace(/\s+/g, ' ').trim().replace(/^(\d+[.)]|[•*-])\s+/, ''))
  .filter(Boolean);

// A PNG or JPEG data URL and its size in pixels; anything else is left out
// (a PDF can hold only those two), and the business name prints instead.
export const imageInfo = (src) => {
  const m = /^data:image\/(png|jpe?g);base64,(.+)$/i.exec(String(src || ''));
  if (!m) return null;
  let bin;
  try { bin = atob(m[2]); } catch { return null; }
  const at = (i) => bin.charCodeAt(i);
  const u16 = (i) => (at(i) << 8) | at(i + 1);
  const u32 = (i) => ((u16(i) << 16) >>> 0) + u16(i + 2);
  if (bin.slice(1, 4) === 'PNG') return { src, w: u32(16), h: u32(20) };
  if (at(0) === 0xff && at(1) === 0xd8) {
    for (let i = 2; i + 9 < bin.length;) {
      if (at(i) !== 0xff) { i++; continue; }
      const marker = at(i + 1);
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { src, w: u16(i + 7), h: u16(i + 5) };
      i += 2 + u16(i + 2);
    }
  }
  return null;
};

// The brand colour mixed with white (share = how much brand).
const mix = (hex, share) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (shift) => Math.round(((n >> shift) & 255) * share + 255 * (1 - share));
  return `#${[16, 8, 0].map((s) => ch(s).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
};

const placeLines = (who) => {
  const s = (k) => String(who?.[k] || '').trim();
  const country = s('country');
  const abroad = country && country.toLowerCase() !== 'india';
  return [
    ...s('address').split(/\r?\n/).map((l) => l.trim()),
    [s('city'), s('pin') || s('pincode')].filter(Boolean).join(' - '),
    [s('state'), abroad ? country : ''].filter(Boolean).join(', '),
  ].filter(Boolean);
};
const contactLines = (who) => [
  who?.gstin ? `GSTIN: ${String(who.gstin).trim()}` : '',
  who?.email ? `Email: ${String(who.email).trim()}` : '',
  who?.phone ? `Phone: ${String(who.phone).trim()}` : '',
].filter((l) => l && !/:\s*$/.test(l));

export const quoteView = (bill, business = {}, { today = '' } = {}) => {
  const d = bill?.data || {};
  const profile = d.profile?.businessName ? d.profile : (business || {});
  const pick = (k) => String(profile[k] || '').trim();
  const details = d.details || {};
  const client = d.client || {};
  const opts = d.invoiceOptions || {};
  const currency = bill?.currency || opts.currency || 'INR';
  const showGST = opts.showGST !== undefined ? !!opts.showGST : INVOICE_TYPES.quotation.showGST;
  const items = d.items || [];
  const totals = d.totals && Number.isFinite(Number(d.totals.total))
    ? d.totals
    : computeInvoiceTotals({ items, profile, client, details, showGST, invoiceOptions: opts, taxInclusive: !!d.taxInclusive });
  const money = (n) => formatCurrency(Number(n) || 0, currency);
  const settings = quoteSettingsOf(profile);

  const lines = totals.lines || [];
  const rows = items.map((it, i) => {
    const ln = lines[i] || {};
    const qty = Number(it.quantity) || 0;
    const disc = Number(ln.disc) || 0;
    const amount = ln.taxable ?? ln.afterDisc ?? qty * (Number(it.rate) || 0);
    return {
      n: i + 1,
      name: String(it.name || '').trim() || 'Item',
      desc: parseDescription(it.description),
      hsn: String(it.hsn || '').trim(),
      qty: it.unit === 'NA' ? '-' : `${qty}${it.unit ? ` ${it.unit}` : ''}`,
      rate: money(it.rate),
      discount: disc > 0 ? money(disc) : '',
      gstRate: `${Number(it.taxPercent) || 0}%`,
      amount: money(amount),
      value: Math.round(Number(amount) * 100) / 100,
    };
  });

  // The Subtotal is what the rows add up to (their amounts are after line
  // discounts and before GST), so the totals add up on a tax-inclusive or
  // discounted quotation too; line discounts show in the Disc. column.
  const sums = [['Subtotal', rows.reduce((s, r) => s + r.value, 0)]];
  for (const [label, key] of [['CGST', 'cgst'], ['SGST', 'sgst'], ['UTGST', 'utgst'], ['IGST', 'igst'], ['Cess', 'cess'], ['TCS', 'tcsAmount']]) {
    if (Number(totals[key]) > 0) sums.push([label, totals[key]]);
  }
  if (Number(totals.invoiceDiscountAmount) > 0) sums.push(['Discount', -totals.invoiceDiscountAmount]);
  if (Math.abs(Number(totals.roundOff) || 0) >= 0.005) sums.push(['Round off', totals.roundOff]);

  const account = opts.paymentAccountSnapshot || getAccountById(profile, opts.selectedAccountId);
  const payRows = account ? [
    ['A/c name', account.accountName], ['Bank', account.bankName], ['A/c No.', account.accountNumber],
    ['IFSC', account.ifsc], ['SWIFT', account.swift], ['UPI ID', account.upiId],
  ].filter(([, v]) => String(v || '').trim()).map(([k, v]) => [k, String(v).trim()]) : [];

  const email = pick('email');
  const phone = pick('phone');
  const closing = email && phone ? `For any questions about this quotation, write to ${email} or call ${phone}.`
    : email ? `For any questions about this quotation, write to ${email}.`
      : phone ? `For any questions about this quotation, call ${phone}.` : '';

  const until = quoteValidUntil(bill);
  return {
    number: String(bill?.invoiceNumber || details.invoiceNumber || bill?.id || ''),
    date: details.invoiceDate || bill?.invoiceDate || '',
    dateText: quoteDate(details.invoiceDate || bill?.invoiceDate),
    validUntil: until,
    validText: quoteDate(until),
    subject: String(details.subject || '').trim(),
    today,
    from: { name: pick('businessName'), lines: [...placeLines(profile), ...contactLines(profile)] },
    to: { name: String(client.name || bill?.clientName || '').trim(), lines: [...placeLines(client), ...contactLines(client)] },
    logo: imageInfo(pick('logo')),
    columns: { hsn: showGST && rows.some((r) => r.hsn), disc: rows.some((r) => r.discount), gst: showGST },
    items: rows,
    totals: sums.map(([label, value]) => ({ label, value: value < 0 ? `-${money(-value)}` : money(value) })),
    grand: { label: `Total (${currency})`, value: money(totals.total) },
    // ponytail: words only for rupees (numberToWords); other currencies print none until asked.
    words: currency === 'INR' ? numberToWords(Number(totals.total) || 0) : '',
    payment: payRows.length ? payRows : null,
    signature: { forName: pick('businessName'), image: imageInfo(pick('signature')) },
    notes: htmlToLines(d.customNotes),
    terms: htmlToLines(d.customTerms),
    closing,
    currency,
    colours: { brand: settings.colour, tint: mix(settings.colour, 0.08), ink: '#1F1B2D', muted: '#6B6680', rule: '#E5DEF0' },
  };
};
