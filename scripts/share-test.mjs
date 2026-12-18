// v1.10.84 (#156) - one WhatsApp / email message for an invoice on every
// screen: business, client, number and dates, total, paid and balance due,
// status, and the UPI ID while money is still due on a rupee invoice.
//
// Run: `node scripts/share-test.mjs`

import { invoiceShareMessage } from '../src/utils/share.js';

let passed = 0, failed = 0;
function ok(cond, label, got) {
  if (cond) { passed++; console.log(`  ok ${label}`); }
  else { failed++; console.log(`  FAIL ${label}\n${got}`); }
}

const profile = { businessName: 'DiceCodes', upiId: 'dicecodes@upi' };
const bill = {
  invoiceNumber: 'DC/2026-27/0007', invoiceDate: '2026-11-05', clientName: 'Demo Traders',
  totalAmount: 1180, status: 'unpaid', data: { details: { dueDate: '2026-11-20' }, invoiceOptions: {} },
};

const unpaid = invoiceShareMessage(bill, profile);
ok(unpaid.startsWith('*DiceCodes*'), 'business name first', unpaid);
ok(unpaid.includes('Client: Demo Traders'), 'client name', unpaid);
ok(unpaid.includes('Invoice: *DC/2026-27/0007*'), 'invoice number', unpaid);
ok(unpaid.includes('05 Nov 2026') && unpaid.includes('Due: 20 Nov 2026'), 'date and due date (local, not shifted a day)', unpaid);
ok(/Amount due: .*1,180/.test(unpaid), 'amount due', unpaid);
ok(unpaid.includes('Status: UNPAID'), 'status', unpaid);
ok(unpaid.includes('Pay by UPI: dicecodes@upi'), 'UPI ID while money is due', unpaid);

const part = invoiceShareMessage({ ...bill, status: 'partial', payments: [{ amount: 500 }] }, profile);
ok(/Paid: .*500/.test(part) && /Balance due: .*680/.test(part), 'part paid: paid and balance', part);

const paid = invoiceShareMessage({ ...bill, status: 'paid', payments: [{ amount: 1180 }] }, profile);
ok(paid.includes('FULLY PAID') && !paid.includes('UPI'), 'fully paid: no UPI line', paid);

const usd = invoiceShareMessage({ ...bill, currency: 'USD' }, profile);
ok(!usd.includes('UPI'), 'foreign-currency invoice: no UPI line', usd);

const acct = invoiceShareMessage({ ...bill, data: { ...bill.data, invoiceOptions: { paymentAccountSnapshot: { upiId: 'shop2@upi' } } } }, profile);
ok(acct.includes('Pay by UPI: shop2@upi'), "the invoice's own bank account UPI wins", acct);

const noStatus = invoiceShareMessage({ ...bill, status: '' }, { businessName: '' });
ok(noStatus.includes('Status: UNPAID') && !noStatus.startsWith('**'), 'unsaved invoice: status worked out, no empty business line', noStatus);

// v1.10.87 (#226) - other invoices still unpaid: the total due.
const withEarlier = invoiceShareMessage(bill, profile, 2500);
ok(/\*Total due from you: .*3,680\.00\*  \(this invoice .*1,180\.00 \+ earlier .*2,500\.00\)/.test(withEarlier), 'total due = this invoice + earlier', withEarlier);
ok(!invoiceShareMessage(bill, profile).includes('Total due'), 'no earlier dues: no total line', unpaid);
const paidEarlier = invoiceShareMessage({ ...bill, status: 'paid', payments: [{ amount: 1180 }] }, profile, 400);
ok(/Total due from you: .*400\.00/.test(paidEarlier) && paidEarlier.includes('Pay by UPI'), 'this one paid, earlier ones not: total and UPI still shown', paidEarlier);

// v1.10.90 - a quotation: its number, subject, valid till and total; never
// an amount due, a payment status or a UPI ID (nothing is owed yet).
{
  const quote = {
    invoiceNumber: 'WFK/QT/26-27/001', invoiceType: 'quotation', invoiceDate: '2026-12-10', clientName: 'Asha Design Studio',
    totalAmount: 69030, status: 'unpaid', quoteStatus: 'sent',
    data: { details: { validUntil: '2027-01-01', subject: 'Website design and build' }, invoiceOptions: {} },
  };
  const msg = invoiceShareMessage(quote, profile);
  ok(msg.includes('Quotation: *WFK/QT/26-27/001*'), 'quotation: its number', msg);
  ok(msg.includes('Subject: Website design and build'), 'quotation: its subject', msg);
  ok(/Valid till: 01 Jan 2027/.test(msg), 'quotation: valid till', msg);
  ok(msg.includes('Total: ₹69,030.00'), 'quotation: total', msg);
  ok(!/Invoice|Amount due|UNPAID|Status:|UPI|Due:/.test(msg), 'quotation: no invoice or payment wording', msg);
  // An old quotation: its due date is its valid till.
  const old = { ...quote, data: { details: { dueDate: '2026-12-20' }, invoiceOptions: {} } };
  ok(/Valid till: 20 Dec 2026/.test(invoiceShareMessage(old, profile)), 'old quotation: due date as valid till', invoiceShareMessage(old, profile));
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
