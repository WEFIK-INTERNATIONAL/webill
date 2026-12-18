// v1.10.90 - quotations in a real browser, on throw-away demo books
// (tests/demo-app.mjs, clock frozen on 20 Oct 2026): the WFK/QT number
// format, quotation wording, valid till, a number fixed once saved, and the
// preview drawn from the quotation layout.
//
// Run: `npm run build && node tests/quotation-check.mjs`
import fs from 'fs';
import zlib from 'zlib';
import { setTimeout as sleep } from 'timers/promises';
import { PDFDocument, PDFName, PDFArray } from 'pdf-lib';
import { startDemoApp } from './demo-app.mjs';
import { INVOICE_LINE } from '../src/brand.js';

let passed = 0, failed = 0;
const check = async (label, fn) => {
  try { await fn(); passed++; console.log(`  ok ${label}`); } catch (e) { failed++; console.log(`  FAIL ${label}: ${e.message.split('\n')[0]}`); }
};
const must = (cond, msg) => { if (!cond) throw new Error(msg); };

const demo = await startDemoApp();
const api = async (url) => (await fetch(demo.APP + url)).json();
const quotations = async () => (await api('/api/bills')).filter((b) => b.invoiceType === 'quotation');
// A downloaded PDF: its pages, and whether its pages hold text (not a picture).
const pdfFacts = async (download) => {
  const bytes = fs.readFileSync(await download.path());
  const pdf = await PDFDocument.load(bytes, { updateMetadata: false });
  const textPages = pdf.getPages().filter((page) => {
    const c = page.node.get(PDFName.of('Contents'));
    return (c instanceof PDFArray ? c.asArray() : [c]).some((r) => {
      const st = pdf.context.lookup(r);
      const raw = Buffer.from(st.contents);
      const body = st.dict.get(PDFName.of('Filter')) === PDFName.of('FlateDecode') ? zlib.inflateSync(raw) : raw;
      return /\b(Tj|TJ)\b/.test(body.toString('latin1'));
    });
  }).length;
  return { pages: pdf.getPageCount(), textPages, text: textPages === pdf.getPageCount(), title: pdf.getTitle(), name: download.suggestedFilename() };
};
const toolbar = (page, label) => page.locator('.generator-toolbar button', { hasText: label }).first();
const tab = async (page, label) => { await page.locator('button, [role=tab], a').filter({ hasText: label }).first().click(); await sleep(700); };

try {
  const page = await demo.newPage({ height: 1000 });

  // Set the team's format once, as the setup guide says.
  await demo.go(page, 'settings-company');
  await tab(page, /^\s*Invoices\s*$/);
  await page.fill('#quote-prefix', 'WFK/QT');
  await page.fill('#quote-padding', '3');
  await page.fill('#quote-terms', 'Prices hold until the valid till date.');
  await page.getByRole('button', { name: /Save quotation settings/ }).click();
  await sleep(800);
  // New invoices due in 30 days: a quotation must not take that as its valid till.
  await page.selectOption('#start-due', '30');
  await sleep(500);

  await check('0. saving the invoice number format keeps the quotation format', async () => {
    await page.fill('#inv-start-number', '2');
    await page.getByRole('button', { name: /Save all changes/ }).first().click();
    await sleep(500);
    const yes = page.getByRole('button', { name: /Yes, start from 2/ });
    if (await yes.isVisible().catch(() => false)) await yes.click();
    await sleep(900);
    const { value } = await api('/api/meta/invoiceNumberSettings');
    must(Number(value?.startNumber) === 2, `invoice start saved: ${JSON.stringify(value)}`);
    must(value?.quotation?.prefix === 'WFK/QT', `quotation format kept: ${JSON.stringify(value?.quotation)}`);
  });

  await check('0b. a later save of the business details keeps the quotation settings', async () => {
    await tab(page, /^\s*Business\s*$/);
    // Saving the Quotations box must not leave the business details looking
    // unsaved: Discard would then bring back a copy without its settings.
    const discard = page.getByRole('button', { name: /^\s*Discard/ }).first();
    must(!(await discard.isVisible().catch(() => false)), 'nothing unsaved after saving the Quotations box');
    await page.fill('input[name="phone"]', '+91 98450 00001');
    await page.getByRole('button', { name: /Save all changes/ }).first().click();
    await sleep(1200);
    const prof = await api('/api/profile');
    must(prof.phone === '+91 98450 00001', `phone saved: ${prof.phone}`);
    must(String(prof.quotation?.terms || '').includes('Prices hold until the valid till date.'), `quotation terms kept: ${JSON.stringify(prof.quotation)}`);
  });

  await demo.go(page, 'new-invoice');
  await page.selectOption('#invoice-type', 'quotation');
  await sleep(900);

  await check('1b. a new quotation starts with the default terms saved a moment ago', async () => {
    await page.waitForSelector('#invoice-preview [data-webill-line]', { timeout: 10000 });
    must((await page.locator('#invoice-preview').innerText()).includes('Prices hold until the valid till date.'), 'default terms on the quotation');
  });

  await check('1. the editor says quotation, not invoice', async () => {
    const labels = await page.locator('.form-label').allTextContents();
    const has = (t) => labels.some((l) => l.trim().startsWith(t));
    for (const t of ['Quotation number', 'Quotation date', 'Valid till', 'Subject']) must(has(t), `label ${t}: ${JSON.stringify(labels.slice(0, 30))}`);
    must(!has('Due Date') && !has('Invoice Number') && !has('Invoice Date'), 'no invoice labels');
    must(await page.getByText('Quotation for', { exact: false }).first().isVisible(), 'Quotation for');
  });

  await check('2. valid till follows the date until set by hand', async () => {
    must(await page.inputValue('#quote-valid-till') === '2026-11-04', `default valid till is the date + 15 days, not the 30-day invoice due date: ${await page.inputValue('#quote-valid-till')}`);
    await page.fill('[data-testid="invoice-date"]', '2026-10-25');
    await sleep(300);
    must(await page.inputValue('#quote-valid-till') === '2026-11-09', `moves with the date: ${await page.inputValue('#quote-valid-till')}`);
    await page.fill('#quote-valid-till', '2026-11-30');
    await page.fill('[data-testid="invoice-date"]', '2026-10-20');
    await sleep(300);
    must(await page.inputValue('#quote-valid-till') === '2026-11-30', 'kept once set by hand');
    await page.fill('#quote-subject', 'Office laptop stands');
  });

  await check('3. the first save numbers it WFK/QT/26-27/001, then the number is fixed', async () => {
    await page.locator('.generator-toolbar button', { hasText: /^\s*Save\s*$/ }).first().click();
    await sleep(1500);
    must(await page.inputValue('[data-testid="invoice-number"]') === 'WFK/QT/26-27/001', `number: ${await page.inputValue('[data-testid="invoice-number"]')}`);
    must(await page.locator('[data-testid="invoice-number"]').evaluate((el) => el.readOnly), 'read-only once saved');
    must(await page.locator('#invoice-type').isDisabled(), 'the type is fixed once saved');
    const [q] = await quotations();
    must(q?.id === 'WFK/QT/26-27/001' && q.quoteStatus === 'draft', `saved draft: ${JSON.stringify({ id: q?.id, s: q?.quoteStatus })}`);
    must(q.data.details.validUntil === '2026-11-30' && q.data.details.subject === 'Office laptop stands', 'valid till and subject saved');
  });

  await check('4. saving again never renames it', async () => {
    await page.fill('#quote-subject', 'Office laptop stands, 2 units');
    await page.locator('.generator-toolbar button', { hasText: /^\s*Save\s*$/ }).first().click();
    await sleep(1500);
    const qs = await quotations();
    must(qs.length === 1 && qs[0].id === 'WFK/QT/26-27/001', `one quotation, same number: ${qs.map((q) => q.id)}`);
    must(qs[0].data.details.subject === 'Office laptop stands, 2 units', 'the change is saved');
  });

  await check('5. the preview is the quotation layout, with the Made-with line', async () => {
    await page.waitForSelector('#invoice-preview [data-webill-line]', { timeout: 10000 });
    must((await page.locator('#invoice-preview [data-webill-line]').first().textContent()).trim() === INVOICE_LINE, 'made-with line');
    must(await page.locator('.quote-page').count() >= 1, 'quotation pages');
    must(await page.locator('.invoice-preview-container').count() === 0, 'no invoice sheet');
    must(!(await page.locator('body').innerText()).includes('SCAN TO PAY'), 'no scan-to-pay');
  });

  let editorPages = 0;
  await check('6. Save PDF gives a real-text quotation PDF and marks it sent', async () => {
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), toolbar(page, /Save PDF/).click()]);
    const f = await pdfFacts(dl);
    must(f.name === 'Quotation WFK-QT-26-27-001 - Sharma Electronics.pdf', `file name: ${f.name}`);
    must(f.pages >= 1 && f.text, `pages ${f.pages}, text ${f.text}`);
    must(f.title === 'Quotation WFK/QT/26-27/001', `title ${f.title}`);
    editorPages = f.pages;
    await sleep(600);
    const [q] = await quotations();
    must(q.quoteStatus === 'sent' && q.sentAt, `sent: ${q.quoteStatus}`);
  });

  await check('7. Print prints that same PDF', async () => {
    await toolbar(page, /^\s*Print\s*$/).click();
    await page.waitForFunction(() => [...document.querySelectorAll('iframe')].some((f) => String(f.src).startsWith('blob:')), null, { timeout: 15000 });
  });

  await check('8. the status can be changed in the editor', async () => {
    await page.selectOption('#quote-status', 'accepted');
    await sleep(800);
    const [q] = await quotations();
    must(q.quoteStatus === 'accepted', `status: ${q.quoteStatus}`);
  });

  await check('9. converting it: the invoice says which quotation it came from', async () => {
    await demo.go(page, 'dashboard');
    const row = page.locator('tr', { hasText: 'WFK/QT/26-27/001' }).first();
    await row.getByTitle('Convert to Tax Invoice').click();
    await sleep(1500);
    await toolbar(page, /^\s*Save\s*$/).click();
    await sleep(2000);
    const bills = await api('/api/bills');
    const inv = bills.find((b) => b.data?.fromQuotation === 'WFK/QT/26-27/001');
    must(inv && inv.invoiceType === 'tax-invoice', 'an invoice from the quotation');
    const q = bills.find((b) => b.id === 'WFK/QT/26-27/001');
    must(q.convertedTo === inv.id && q.quoteStatus === 'accepted', `quotation: ${q.convertedTo} ${q.quoteStatus}`);
  });

  await check('10. duplicating it: a new number, a fresh date and validity, a draft', async () => {
    await demo.go(page, 'dashboard');
    await page.getByRole('button', { name: 'More actions for WFK/QT/26-27/001' }).click();
    await page.getByText('Duplicate', { exact: true }).first().click();
    await sleep(1500);
    await toolbar(page, /^\s*Save\s*$/).click();
    await sleep(2000);
    const q = (await quotations()).find((b) => b.id === 'WFK/QT/26-27/002');
    must(q, `the copy: ${(await quotations()).map((b) => b.id)}`);
    must(q.data.details.invoiceDate === '2026-10-20' && q.data.details.validUntil === '2026-11-04', `dates: ${q.data.details.invoiceDate} ${q.data.details.validUntil}`);
    must(q.quoteStatus === 'draft' && !q.convertedTo && !q.sentAt, `fresh: ${q.quoteStatus} ${q.convertedTo} ${q.sentAt}`);
    must(editorPages >= 1, 'the editor PDF was made');
  });

  const openQuotations = async () => {
    await page.locator('.sidebar, nav').getByText('Quotations', { exact: true }).first().click();
    await page.waitForSelector('[data-testid="quotations-view"]', { timeout: 10000 });
    await sleep(800);
  };
  await check('11. Quotations is in the menu, and lists them', async () => {
    await openQuotations();
    const rows = page.locator('[data-testid="quotations-view"] tr[data-quote]');
    must(await rows.count() === 2, `two quotations: ${await rows.count()}`);
    const row2 = await page.locator('tr[data-quote="WFK/QT/26-27/002"]').innerText();
    for (const t of ['WFK/QT/26-27/002', 'Sharma Electronics', 'Office laptop stands', '04 Nov 2026', '₹']) must(row2.includes(t), `row has ${t}: ${row2}`);
  });

  await check('12. search and status chips', async () => {
    must((await page.locator('button[data-status="all"]').innerText()).includes('2'), 'All (2)');
    must((await page.locator('button[data-status="converted"]').innerText()).includes('1'), 'Converted (1)');
    await page.fill('#quote-search', '26-27/001');
    await sleep(400);
    must(await page.locator('tr[data-quote]').count() === 1 && await page.locator('tr[data-quote="WFK/QT/26-27/001"]').count() === 1, 'search finds 001 only');
    await page.fill('#quote-search', '');
    await page.locator('button[data-status="draft"]').click();
    await sleep(300);
    must(await page.locator('tr[data-quote]').count() === 1 && await page.locator('tr[data-quote="WFK/QT/26-27/002"]').count() === 1, 'draft chip');
    await page.locator('button[data-status="all"]').click();
  });

  await check('13. the status changes in the list and stays', async () => {
    await page.selectOption('tr[data-quote="WFK/QT/26-27/002"] select', 'accepted');
    await sleep(800);
    must((await quotations()).find((b) => b.id === 'WFK/QT/26-27/002').quoteStatus === 'accepted', 'saved');
    await demo.go(page, 'dashboard');
    await openQuotations();
    must(await page.inputValue('tr[data-quote="WFK/QT/26-27/002"] select') === 'accepted', 'still accepted');
    must(await page.locator('tr[data-quote="WFK/QT/26-27/001"] select').isDisabled(), 'a converted quotation keeps its status');
  });

  await check('14. Download PDF from the list gives the same quotation PDF', async () => {
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), page.locator('tr[data-quote="WFK/QT/26-27/002"] button[aria-label="Download PDF of WFK/QT/26-27/002"]').click()]);
    const f = await pdfFacts(dl);
    must(f.name === 'Quotation WFK-QT-26-27-002 - Sharma Electronics.pdf' && f.text && f.pages === editorPages, `${f.name} ${f.pages}/${editorPages} ${f.text}`);
  });

  await check('15. New quotation opens the editor as a quotation', async () => {
    await page.getByRole('button', { name: /New quotation/ }).first().click();
    await sleep(1500);
    must(await page.inputValue('#invoice-type') === 'quotation', `type: ${await page.inputValue('#invoice-type')}`);
    must((await page.inputValue('[data-testid="invoice-number"]')).startsWith('WFK/QT/26-27/'), 'numbered as a quotation');
  });

  await check('15b. New invoice, last used as a quotation, keeps the quotation terms', async () => {
    await demo.go(page, 'dashboard');
    await page.locator('.sidebar, nav').getByText('New Invoice', { exact: true }).first().click();
    await sleep(2500);
    must(await page.inputValue('#invoice-type') === 'quotation', `type: ${await page.inputValue('#invoice-type')}`);
    await page.waitForSelector('#invoice-preview [data-webill-line]', { timeout: 10000 });
    must((await page.locator('#invoice-preview').innerText()).includes('Prices hold until the valid till date.'), 'quotation terms, not the invoice ones');
  });

  await check('15c. the WhatsApp message gives the same valid till as the PDF', async () => {
    await page.locator('input[placeholder="Type client name to search or add new"]').fill('Sharma Electronics');
    await sleep(400);
    await page.keyboard.press('Escape');
    const row = page.locator('.line-item-row').first();
    await row.locator('textarea.line-item-name').first().fill('Laptop stand');
    await page.keyboard.press('Escape');
    const nums = row.locator('input[type="number"]');
    await nums.nth(0).fill('2');
    await nums.nth(1).fill('1800');
    await page.evaluate(() => {
      window.__waUrls = [];
      window.open = () => {
        const tab = { opener: null, document: { title: '', body: {} }, close() {}, location: {} };
        Object.defineProperty(tab.location, 'href', { set(v) { window.__waUrls.push(v); }, get() { return ''; } });
        return tab;
      };
    });
    await toolbar(page, /WhatsApp/).click();
    await page.waitForFunction(() => window.__waUrls.length > 0, null, { timeout: 30000 });
    const url = await page.evaluate(() => window.__waUrls[0]);
    const text = decodeURIComponent(String(url).split('text=')[1] || '');
    must(/Valid till: 04 Nov 2026/.test(text), `message: ${text}`);
  });

  await check('16. the Dashboard downloads the same quotation PDF', async () => {
    await demo.go(page, 'dashboard');
    await page.getByRole('button', { name: 'More actions for WFK/QT/26-27/002' }).click();
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), page.getByText('Download PDF', { exact: true }).last().click()]);
    const f = await pdfFacts(dl);
    must(f.name === 'Quotation WFK-QT-26-27-002 - Sharma Electronics.pdf' && f.text && f.pages === editorPages, `${f.name} ${f.pages}/${editorPages} ${f.text}`);
  });

  await check('17. one merged PDF keeps a quotation as real text', async () => {
    const inv = (await api('/api/bills')).find((b) => b.data?.fromQuotation === 'WFK/QT/26-27/001');
    await demo.go(page, 'dashboard');
    for (const n of ['WFK/QT/26-27/002', inv.invoiceNumber]) await page.locator('tr', { hasText: n }).first().locator('input[type="checkbox"]').check();
    // (Headless Chrome has no PDF viewer: the print frame from check 7 may
    // offer its PDF as a download again; wait for the merged file itself.)
    const [dl] = await Promise.all([
      page.waitForEvent('download', { timeout: 60000, predicate: (d) => d.suggestedFilename().startsWith('webill-') }),
      page.getByRole('button', { name: /One merged PDF/ }).click(),
    ]);
    const f = await pdfFacts(dl);
    must(/^webill-invoices-2-/.test(f.name), `file name ${f.name}`);
    must(f.pages > editorPages && f.textPages >= editorPages, `pages ${f.pages}, text pages ${f.textPages}, quotation pages ${editorPages}`);
  });

  await check('18. a quotation saved the old way opens, lists and downloads unchanged', async () => {
    const bills = await api('/api/bills');
    const base = bills.find((b) => b.invoiceType === 'tax-invoice' && b.data?.items?.length && !b.data?.fromQuotation);
    const old = {
      ...base, id: 'QUO/26-27/0001', invoiceNumber: 'QUO/26-27/0001', invoiceType: 'quotation', status: 'unpaid', payments: [], paidAmount: 0,
      data: { ...base.data, invoiceType: 'quotation', details: { ...base.data.details, invoiceNumber: 'QUO/26-27/0001', dueDate: '2026-11-30', validUntil: undefined } },
    };
    delete old.quoteStatus; delete old.convertedTo; delete old.sentAt;
    const res = await fetch(`${demo.APP}/api/bills`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: demo.APP }, body: JSON.stringify(old) });
    must(res.ok, `seeded ${res.status}`);
    const before = JSON.stringify((await api('/api/bills')).find((b) => b.id === 'QUO/26-27/0001'));
    await openQuotations();
    const row = await page.locator('tr[data-quote="QUO/26-27/0001"]').innerText();
    must(row.includes('30 Nov 2026'), `valid till from its due date: ${row}`);
    must(await page.inputValue('tr[data-quote="QUO/26-27/0001"] select') === 'sent', 'counts as sent');
    await page.getByRole('button', { name: 'Edit QUO/26-27/0001' }).click();
    await sleep(1500);
    must(await page.inputValue('[data-testid="invoice-number"]') === 'QUO/26-27/0001', 'its number is kept');
    must(await page.inputValue('#quote-valid-till') === '2026-11-30', 'valid till is its old due date');
    await page.waitForSelector('#invoice-preview [data-webill-line]', { timeout: 10000 });
    must(JSON.stringify((await api('/api/bills')).find((b) => b.id === 'QUO/26-27/0001')) === before, 'its file is unchanged until saved');
    await toolbar(page, /^\s*Save\s*$/).click();
    await sleep(1500);
    const saved = (await api('/api/bills')).find((b) => b.id === 'QUO/26-27/0001');
    must(saved.quoteStatus === 'sent', `saved again, it stays sent: ${saved.quoteStatus}`);
  });

  await check('19. Print from the Dashboard prints a quotation', async () => {
    await demo.go(page, 'dashboard');
    const before = await page.evaluate(() => document.getElementById('fgsb-print-frame')?.src || '');
    await page.getByRole('button', { name: 'More actions for WFK/QT/26-27/002' }).click();
    await page.getByText('Print', { exact: true }).last().click();
    await page.waitForFunction((b) => { const f = document.getElementById('fgsb-print-frame'); return f && f.src.startsWith('blob:') && f.src !== b; }, before, { timeout: 20000 });
  });

  await check('20. the quotation settings cannot be saved before they have loaded', async () => {
    const slow = await demo.newPage({ height: 1000 });
    await slow.route('**/api/meta/invoiceNumberSettings', async (r) => { await sleep(4000); await r.continue(); });
    await demo.go(slow, 'settings-company');
    await tab(slow, /^\s*Invoices\s*$/);
    const save = slow.getByRole('button', { name: /Save quotation settings/ });
    must(await save.isDisabled(), 'disabled while loading');
    await sleep(4500);
    must(!(await save.isDisabled()), 'enabled once loaded');
    must(await slow.inputValue('#quote-prefix') === 'WFK/QT', 'and shows the saved format');
    await slow.context().close();
  });
} catch (e) {
  failed++;
  console.log(`  FAIL the check could not finish: ${e.message}`);
} finally {
  await demo.stop();
}

console.log(`\nquotation-check: ${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
