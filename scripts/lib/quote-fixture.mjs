// v1.10.90 - shared test data for the quotation tests. Every name and text
// here is made up.
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';

// A real PNG of w x h purple pixels, as a data URL (a logo or signature).
export const pngDataUrl = (w, h) => {
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(body));
    return Buffer.concat([len, body, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2; // 8-bit RGB
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(w * 3, Buffer.from([0x70, 0x2b, 0xc5]))]);
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(Buffer.concat(Array(h).fill(row)))), chunk('IEND', Buffer.alloc(0)),
  ]);
  return `data:image/png;base64,${png.toString('base64')}`;
};

const ROOT = path.resolve(fileURLToPath(import.meta.url), '..', '..', '..');
const FONT_DIR = path.join(ROOT, 'src', 'assets', 'fonts');

export const demoBusiness = (over = {}) => ({
  businessName: 'Kavya Tech Solutions', address: '12 MG Road, Indiranagar', city: 'Bengaluru', pin: '560038', state: 'Karnataka', country: 'India',
  gstin: '29ABCDE1234F1ZW', email: 'hello@kavyatech.example', phone: '+91 98450 00000',
  paymentAccounts: [{ id: 'acc1', isDefault: true, accountName: 'Kavya Tech Solutions', bankName: 'Demo Bank', accountNumber: '000111222333', ifsc: 'DEMO0000123', upiId: 'kavyatech@upi' }],
  quotation: { validDays: 15, terms: '', colour: '#702BC5' },
  ...over,
});

const ITEMS = [
  { name: 'Website design and build', description: 'Five pages, built to work on phones and computers.\n- Home, about, services, work and contact\n- **Two rounds** of changes included', hsn: '998314', quantity: 1, unit: 'Nos', rate: 45000, taxPercent: 18, discount: 0 },
  { name: 'Content writing', description: 'Text for every page, in English.', hsn: '998314', quantity: 5, unit: 'Pages', rate: 1500, taxPercent: 18, discount: 0 },
  { name: 'One year of hosting', description: '', hsn: '998315', quantity: 1, unit: 'Nos', rate: 6000, taxPercent: 18, discount: 0 },
];

// A quotation as the app saves it (`over` merges into the top level, into
// data, and into data.details / data.client).
export const demoQuote = (over = {}) => {
  const base = {
    id: 'WFK/QT/26-27/001', invoiceNumber: 'WFK/QT/26-27/001', invoiceType: 'quotation', invoiceDate: '2026-12-10',
    clientName: 'Asha Design Studio', currency: 'INR', quoteStatus: 'draft', status: 'unpaid',
    data: {
      profile: demoBusiness(),
      client: { name: 'Asha Design Studio', address: '45 Park Street', city: 'Kolkata', pin: '700016', state: 'West Bengal', country: 'India', gstin: '19AAACA1234A1Z5', email: 'asha@studio.example', phone: '+91 98300 11111' },
      details: { invoiceNumber: 'WFK/QT/26-27/001', invoiceDate: '2026-12-10', validUntil: '2026-12-25', subject: 'Website design and build', placeOfSupply: 'West Bengal' },
      items: ITEMS.map((i) => ({ ...i })),
      invoiceType: 'quotation',
      customTerms: '<ol><li>Prices are valid until the date above.</li><li>Half the amount is paid in advance; the rest on delivery.</li></ol>',
      customNotes: '',
      invoiceOptions: {},
    },
  };
  const d = over.data || {};
  return {
    ...base, ...over,
    data: { ...base.data, ...d, details: { ...base.data.details, ...(d.details || {}) }, client: { ...base.data.client, ...(d.client || {}) } },
  };
};

// 12 items with bulleted descriptions and 14 terms: three pages or so.
const LONG_TERMS = [
  'Prices are valid until the date shown at the top of this quotation.',
  'Half of the total is paid in advance; work starts once it is received.',
  'The rest is paid on delivery, within seven days of the final files.',
  'The work covers only what is listed above. Anything more is quoted separately.',
  'Two rounds of changes are included for each item. Further changes are charged by the hour.',
  'The client sends text, photos and logos in time; delays move the delivery date.',
  'We send a short progress note every week until delivery.',
  'Hosting and domain renewals after the first year are billed each year.',
  'Files are handed over once everything is paid.',
  'Either side may end the work with written notice; work done until then is paid.',
  'We may show the finished work in our portfolio unless the client says no in writing.',
  'Third-party costs, such as paid plugins or stock photos, are billed at cost.',
  'Support after delivery covers fixing faults for thirty days.',
  'This quotation, once accepted in writing, is the agreement between us.',
];
export const longQuote = () => demoQuote({
  data: {
    items: Array.from({ length: 12 }, (_, i) => ({
      name: `Service ${i + 1}: ${['Design', 'Build', 'Content', 'Photos', 'Search set-up', 'Training'][i % 6]}`,
      description: [
        `What is included in service ${i + 1}, in plain words, so the client knows exactly what they get.`,
        '- A first draft to agree the direction',
        '-- Shared as a link the client can comment on',
        '- **Two rounds** of changes',
        '- Final files in the formats the client needs',
        i % 3 === 0 ? '-- With a short guide to using them' : '',
      ].filter(Boolean).join('\n'),
      hsn: '998314', quantity: 1 + (i % 3), unit: 'Nos', rate: 2500 + i * 500, taxPercent: 18, discount: 0,
    })),
    customTerms: `<ol>${LONG_TERMS.map((t) => `<li>${t}</li>`).join('')}</ol>`,
  },
});

// The three Inter weights the quotation PDF uses, as bytes.
export const readFontBytes = () => ({
  regular: new Uint8Array(fs.readFileSync(path.join(FONT_DIR, 'Inter-Regular.ttf'))),
  semibold: new Uint8Array(fs.readFileSync(path.join(FONT_DIR, 'Inter-SemiBold.ttf'))),
  bold: new Uint8Array(fs.readFileSync(path.join(FONT_DIR, 'Inter-Bold.ttf'))),
});
