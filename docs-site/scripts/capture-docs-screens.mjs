// The help site's screenshots of the app (docs-site/assets/img/*.png), taken
// from the built app on demo books (tests/demo-app.mjs), at 1.5x like the
// others. Each keeps its file name, so no page changes; the docs build reads
// the new sizes itself. Not made here: the Windows launcher windows
// (launcher-*.png), and close-ups that show no app name.
//
// Run from the repo root: `npm run build && node docs-site/scripts/capture-docs-screens.mjs`
import path from 'path';
import { fileURLToPath } from 'url';
import { setTimeout as sleep } from 'timers/promises';
import { startDemoApp } from '../../tests/demo-app.mjs';
import { computeInvoiceTotals } from '../../src/utils.js';

const OUT = path.resolve(fileURLToPath(import.meta.url), '..', '..', 'assets', 'img');
const shot = async (page, name, target) => {
  const file = path.join(OUT, `${name}.png`);
  if (target) await target.screenshot({ path: file }); else await page.screenshot({ path: file });
  console.log(`  ${name}.png`);
};
// A settings tab from the top of the page (the search box and the tabs stay
// on top while scrolling), as wide as the section `el` and `ratio` as high.
const top = async (page, name, el, ratio = 0.85) => {
  await page.evaluate(() => window.scrollTo(0, 0));
  await sleep(400);
  const b = await el.boundingBox();
  const width = b.width + 32;
  await page.screenshot({ path: path.join(OUT, `${name}.png`), clip: { x: b.x - 16, y: 0, width, height: width * ratio } });
  console.log(`  ${name}.png`);
};
const tab = async (page, label) => { await page.locator('button, [role=tab], a').filter({ hasText: label }).first().click(); await sleep(900); };

const demo = await startDemoApp();
try {
  // The demo invoice to the client in Sweden, as an export under LUT: place
  // of supply outside India (the demo books give it 'Other Territory', a state
  // code, which bills IGST), the LUT ticked, and its totals worked out again.
  const bills = await (await fetch(`${demo.APP}/api/bills`)).json();
  const nordic = bills.find((b) => b.invoiceNumber === 'KT/26-27/010');
  if (!nordic?.data) throw new Error('demo bill KT/26-27/010 not found');
  const invoiceOptions = { ...nordic.data.invoiceOptions, isLUT: true, lutManual: true, lutArn: 'AD290426123456X', lutFy: '2026-27' };
  const details = { ...nordic.data.details, placeOfSupply: '' };
  const totals = computeInvoiceTotals({ ...nordic.data, details, invoiceOptions, showGST: true });
  if (!totals.lutZeroRated) throw new Error('the demo export invoice is not zero-rated under LUT');
  const saved = await fetch(`${demo.APP}/api/bills?overwrite=1`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: demo.APP },
    body: JSON.stringify({ ...nordic, totalAmount: totals.total, totalTaxAmount: 0, data: { ...nordic.data, details, invoiceOptions, totals } }),
  });
  if (!saved.ok) throw new Error(`saving the LUT invoice failed: ${saved.status}`);

  // Whole screens, 1366 x 800.
  const full = [
    ['app-dashboard', ['dashboard']], ['app-clients', ['clients', 'client-account']], ['app-products', ['products']],
    ['app-recurring', ['recurring']], ['app-reports', ['reports']], ['app-gstr1', ['gst-gstr1']],
    ['app-gstr3b', ['gst-gstr1', 'gst-gstr3b']], ['app-income-tax', ['income-tax']], ['app-invoice-editor', ['new-invoice']],
    ['app-customize', ['new-invoice', 'new-invoice-customize']], ['settings-business-type', ['settings-company']],
  ];
  for (const [name, steps] of full) {
    const page = await demo.newPage();
    await demo.go(page, ...steps);
    await shot(page, name);
    await page.context().close();
  }

  let page = await demo.newPage({ height: 1000 });
  await demo.go(page, 'reports');
  await tab(page, /^\s*Stock\s*$/);
  await shot(page, 'app-stock-report');
  await page.context().close();

  // The command palette (Ctrl+K), searching for a client.
  page = await demo.newPage();
  await page.keyboard.press('Control+k');
  await sleep(600);
  await page.keyboard.type('sharma');
  await sleep(900);
  await shot(page, 'app-palette');
  await page.context().close();

  // Dark mode, and a phone.
  page = await demo.newPage({ dark: true });
  await demo.go(page, 'dashboard');
  await shot(page, 'dashboard-dark');
  await demo.go(page, 'new-invoice');
  await shot(page, 'invoice-editor-dark');
  await page.context().close();
  page = await demo.newPage({ width: 390, height: 844, scale: 2 });
  await shot(page, 'dashboard-phone');
  await page.context().close();

  // Settings close-ups.
  page = await demo.newPage({ height: 1000 });
  await demo.go(page, 'settings-company');
  await tab(page, 'Print & PDF');
  await top(page, 'app-print-settings', page.locator('#section-print'));
  await tab(page, /^\s*Features\s*$/);
  await top(page, 'settings-features', page.locator('#section-modules'), 0.9);
  await tab(page, /^\s*Business\s*$/);
  // The payment accounts, from their heading down to Branding. The demo books
  // hold bank details the old way, so import them as the first account.
  const importOld = page.getByRole('button', { name: /Import & continue/ });
  if (await importOld.isVisible()) { await importOld.click(); await sleep(900); }
  const heading = page.locator('h3', { hasText: 'Payment Accounts' }).first();
  await heading.scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, -40));
  await sleep(300);
  const form = await page.locator('#section-company').boundingBox();
  const h = await heading.boundingBox();
  const end = await page.locator('h3', { hasText: 'Branding' }).first().boundingBox();
  await page.screenshot({ path: path.join(OUT, 'app-settings-accounts.png'), clip: { x: form.x, y: h.y - 24, width: form.width, height: end.y - h.y + 8 } });
  console.log('  app-settings-accounts.png');
  await page.context().close();

  // The export invoice under LUT, from its print preview: the top of the sheet.
  page = await demo.newPage({ height: 1000 });
  await page.getByRole('button', { name: 'View KT/26-27/010' }).click();
  const sheet = page.locator('.invoice-preview-container').first();
  await sheet.waitFor();
  await sleep(1200);
  // Down to the LUT declaration with its ARN, under the total.
  const decl = await sheet.getByText('LUT ARN AD290426123456X').first().boundingBox();
  const box = await sheet.boundingBox();
  await page.screenshot({ path: path.join(OUT, 'invoice-lut-export.png'), clip: { x: box.x, y: box.y, width: box.width, height: decl.y + decl.height + 16 - box.y } });
  console.log('  invoice-lut-export.png');
  await page.context().close();

  // v1.10.90 - quotations: the Quotations list (three made-up quotations in
  // three statuses) and the first page of one, as its PDF draws it.
  {
    const all = await (await fetch(`${demo.APP}/api/bills`)).json();
    const byNo = (n) => all.find((b) => b.invoiceNumber === n);
    const stand = { name: 'Laptop stand', description: 'Adjustable aluminium stand for every desk.\n- Fits 11 to 17 inch laptops\n- Folds flat for storage\n-- Carry pouch included\n- **Two year** warranty', hsn: '8473', quantity: 10, unit: 'Pcs', rate: 1800, taxPercent: 18, discount: 0 };
    const cable = { name: 'USB-C cable', description: '- 1 metre, braided\n- Charges and carries data', hsn: '8544', quantity: 10, unit: 'Pcs', rate: 450, taxPercent: 18, discount: 0 };
    const quotes = [
      { n: 'KT/QT/26-27/001', from: 'KT/26-27/012', date: '2026-10-05', until: '2026-10-20', status: 'accepted', subject: 'Billing counter set-up' },
      { n: 'KT/QT/26-27/002', from: 'KT/26-27/011', date: '2026-10-14', until: '2026-10-29', status: 'sent', subject: 'Office laptop stands and cables', items: [stand, cable] },
      { n: 'KT/QT/26-27/003', from: 'KT/26-27/008', date: '2026-10-19', until: '2026-11-03', status: 'draft', subject: 'Second office: stands and cabling', items: [{ ...stand, quantity: 4 }, { ...cable, quantity: 4 }] },
    ];
    for (const q of quotes) {
      const src = byNo(q.from);
      if (!src?.data) throw new Error(`demo bill ${q.from} not found`);
      const items = q.items || src.data.items;
      const details = { ...src.data.details, invoiceNumber: q.n, invoiceDate: q.date, validUntil: q.until, subject: q.subject, dueDate: undefined };
      const totals = computeInvoiceTotals({ ...src.data, items, details, showGST: true });
      const terms = '<ol><li>Prices are valid until the date above.</li><li>Half the amount is paid with the order, the rest on delivery.</li><li>Delivery within ten working days of the order.</li></ol>';
      const bill = {
        ...src, id: q.n, invoiceNumber: q.n, invoiceType: 'quotation', invoiceDate: q.date, quoteStatus: q.status, status: 'unpaid', payments: [], paidAmount: 0,
        totalAmount: totals.total, data: { ...src.data, invoiceType: 'quotation', items, details, totals, customTerms: terms },
      };
      delete bill.cancelledAt;
      const res = await fetch(`${demo.APP}/api/bills`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: demo.APP }, body: JSON.stringify(bill) });
      if (!res.ok) throw new Error(`saving ${q.n} failed: ${res.status}`);
    }
    page = await demo.newPage({ height: 1600 });
    await page.locator('.sidebar, nav').getByText('Quotations', { exact: true }).first().click();
    await page.waitForSelector('[data-testid="quotations-view"] tr[data-quote]');
    await sleep(900);
    await page.setViewportSize({ width: 1366, height: 800 });
    await sleep(400);
    await shot(page, 'app-quotations');
    await page.setViewportSize({ width: 1366, height: 1600 });
    await page.getByRole('button', { name: 'Open KT/QT/26-27/002' }).click();
    const first = page.locator('.quote-page').first();
    await first.waitFor();
    await sleep(1200);
    await first.screenshot({ path: path.join(OUT, 'quotation-pdf.png') });
    console.log('  quotation-pdf.png');
    await page.context().close();
  }
} finally {
  await demo.stop();
}
