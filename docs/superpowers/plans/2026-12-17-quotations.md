# Quotations Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give WEBILL real quotations: their own premium document drawn as a real-text PDF, numbers like `WFK/QT/26-27/001` that never change, a valid-till date, statuses, and a Quotations screen to find, reuse and download them.

**Architecture:**
- A pure pipeline under `src/utils/quote/`: bill → `quoteView` (data) → `layoutQuotation` (pages of positioned draw ops, measured with the Inter font's own metrics). The layout is painted by `quotationPdf` (pdf-lib, fonts subset) and by `pageToSvg` (the on-screen preview). Every route that makes a quotation PDF calls `quotationPdf`.
- Numbering, status and settings are small pure helpers in `src/utils.js`, plus one server endpoint.

**Tech Stack:** React 19 + Vite, Express 5 (`server.js`), pdf-lib (installed), `@pdf-lib/fontkit` (new), Inter static TTF (OFL), Node `assert` scripts for unit tests, and Playwright on the demo books (`tests/demo-app.mjs`) for the browser check.

**Spec:** `docs/superpowers/specs/2026-12-17-quotations-design.md`

## Global Constraints

- **Branch:** work on a new branch `quotations` cut from `webill-web-and-brand`. Never commit to `main`.
- **The same app for everyone:** no WEFIK business details in code. Business data comes from the profile and Settings. Only `src/brand.js` constants (`INVOICE_LINE`) name WEBILL.
- **Not touched:** tax invoice PDFs, invoice designs and their pipeline stay exactly as they are (Non-goals).
- **Existing quotation files** are not rewritten on disk until saved again. Old quotations keep their numbers. `details.dueDate` is read as valid till when `details.validUntil` is missing.
- **Offline:** no outside requests. The fonts are bundled.
- **Fonts:**
  - Inter static TTF in three weights: `Inter-Regular.ttf` (400), `Inter-SemiBold.ttf` (600) and `Inter-Bold.ttf` (700), with `OFL.txt`, listed in `THIRD_PARTY_NOTICES.md`.
  - Getting them is a download: **ask the user first**.
- **Page:**
  - A4 = 595.28 × 841.89 pt.
  - Margins: sides 16 mm = 45.35 pt, top 14 mm = 39.69 pt.
  - Footer band: 16 mm = 45.35 pt.
- **Colours:**
  - brand: `business.quotation.colour`, default `#702BC5`
  - tint: brand mixed 8% on white
  - ink: `#1F1B2D`
  - muted: `#6B6680`
  - rule: `#E5DEF0`
- **Type sizes (pt):**
  - title 26 (semibold)
  - section heading 12 (semibold, brand)
  - body 9.5
  - description 9
  - label 8 (muted)
  - table header 9 (semibold, white)
  - grand total 14 (bold)
- **The Made-with line:** `INVOICE_LINE` (`'Made with WEBILL · webill.wefik.in'`) on **every** page of every quotation, in the PDF and the preview.
- **The 3-page demo quotation** without a logo is under 150 KB.
- **Counter keys for year-coded quotation formats:**
  - The key is `counter_QUO#<FY>@<businessKey>` for a business with its own series, or `counter_QUO#<FY>` for the shared series.
  - `<FY>` is the long label (`2026-27`) of the **quotation's date**.
  - Every other counter key is unchanged.
- **Wording, exact:**
  - Quotation, Quotation No, Quotation Date, Valid Till, Subject
  - Quotation From, Quotation For
  - Item & description, HSN/SAC, Qty, Rate, Disc., GST %, Amount
  - Subtotal, Total (INR) (the currency code changes with the currency)
  - Total in words, Payment details, Authorised Signatory, Terms and Conditions
  - `Page X of Y`, `(continued)`
- **Repo conventions:**
  - `// v1.10.90 - ` comments in plain language.
  - A CHANGELOG `Unreleased` entry.
  - Tests written first.
  - New unit test scripts appended to `test:unit` in `package.json`.
- **Privacy:** the user's reference quotation PDF is never copied into the repo, fixtures, build or public files. All test data is made up.

## Review Focus

1. **One item description longer than a whole page.** It must flow across pages with `(continued)` and lose no line (Task 4 test `giant description`).
2. **A business with only a name** (no address, email, phone, logo, bank or signature). There must be no empty labels, no Payment details box and no blank space in the cards (Task 3 test `minimal business`).
3. **Characters Inter does not have** (a client name in Devanagari, an emoji). The PDF and preview must still be made, with the rest of the text intact (Task 6 test `missing glyphs`).
   - `// ponytail:` Inter has no Devanagari, so those letters print as boxes. Adding Noto Sans Devanagari is the upgrade path.
4. **Text typed by users reaching the SVG preview** (`<`, `&`, `"`). It must be escaped, never markup (Task 7 test `escapes user text`).
5. **Numbers across the year boundary and two saves at once.** A quotation dated 31 March saved on 2 April numbers in 2026-27. Two quick saves never share a number (Task 8 tests).

## File Structure

**New, pure (Node-testable):**
- `src/utils/quote/text.js`: description markup, text width, wrapping.
- `src/utils/quote/model.js`: `quoteView(bill, business, opts)`, the bill turned into what the document shows.
- `src/utils/quote/layout.js`: `layoutQuotation(view, fonts)`, pages of draw ops.
- `src/utils/quote/pdf.js`: `quotationPdf(...)` and `quotationPdfName(bill)`.
- `src/utils/quote/svg.js`: `pageToSvg(page, size, opts)` and `escapeXml(s)`.

**New, browser only:**
- `src/utils/quote/fonts.js`: font URLs (Vite `?url`) and `loadQuoteFontBytes()`.
- `src/components/QuotationPages.jsx`: the preview, which loads fonts, lays out and paints SVG pages.
- `src/components/QuotationsView.jsx`: the Quotations screen.
- `src/components/QuotationSettings.jsx`: the Settings › Quotations panel.

**New assets:** `src/assets/fonts/Inter-Regular.ttf`, `Inter-SemiBold.ttf`, `Inter-Bold.ttf` and `OFL.txt`.

**Changed:**
- `src/utils.js`: numbering helpers, status helpers, quote settings, list filters, search.
- `src/store.js`: the `seriesOf` quotation branch, and `setQuoteStatus`.
- `server.js`: `PATCH /api/bills/:id/quote-status`.
- `src/components/InvoiceGenerator.jsx`: quotation fields and wording, number lock, preview, PDF routes, convert link.
- `src/App.jsx`: the `quotations` view.
- `src/utils/menuGroups.js`: Sales group.
- `src/components/SettingsView.jsx`: the Quotations panel.
- `src/utils/billPdf.js`, `src/components/Dashboard.jsx`, `src/utils/share.js`: the other PDF and share routes.
- `docs/WEB_COPY_SETUP.md`, `CHANGELOG.md`, `THIRD_PARTY_NOTICES.md`, `package.json`, `package-lock.json`.
- Help pages and `docs-site/scripts/capture-docs-screens.mjs`.

**New tests:**
- `scripts/quote-fonts-test.mjs`
- `scripts/quote-text-test.mjs`
- `scripts/quote-layout-test.mjs`
- `scripts/quote-pdf-test.mjs`
- `scripts/quote-svg-test.mjs`
- `scripts/quote-number-test.mjs`
- `scripts/quote-number-server-test.mjs`
- `scripts/quote-status-test.mjs`
- `scripts/quote-settings-test.mjs`
- `scripts/quote-list-test.mjs`
- `tests/quotation-check.mjs` (Playwright, after `npm run build`)

**Shared test fixture:** `scripts/lib/quote-fixture.mjs`. It exports `demoBusiness()`, `demoQuote(overrides)` and `longQuote()` (12 items with bulleted descriptions and 14 made-up terms), plus `readFontBytes()`, which reads the three TTFs with `fs`. All names and text in it are made up.

---

### Task 1: Inter fonts and the font loader

**Files:**
- Create: `src/assets/fonts/Inter-Regular.ttf`, `Inter-SemiBold.ttf`, `Inter-Bold.ttf`, `OFL.txt`
- Create: `src/utils/quote/fonts.js`
- Create: `scripts/lib/quote-fixture.mjs` (`readFontBytes` only for now)
- Create: `scripts/quote-fonts-test.mjs`
- Modify: `package.json`, `package-lock.json`, `THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Produces:
  - `QUOTE_FONT_URLS: { regular, semibold, bold }`
  - `loadQuoteFontBytes(): Promise<{ regular: Uint8Array, semibold: Uint8Array, bold: Uint8Array }>`, cached after the first call

- [ ] **Step 0: Ask the user** for the download. State: the three Inter static TTFs and their licence, from the official Inter release on GitHub (rsms/inter), about 900 KB together, SIL Open Font License. If they decline, stop and report.
- [ ] **Step 1: Install fontkit and add the font files.**
  - Run `npm install @pdf-lib/fontkit@^1.1.1`. Then run `git diff package-lock.json | grep '^-.*libc'`; if any `libc` lines were dropped, restore them in place. An earlier install did this.
  - Put the three TTFs and `OFL.txt` in `src/assets/fonts/`.
- [ ] **Step 2: Write the failing test** `scripts/quote-fonts-test.mjs`. For each weight, open `readFontBytes()[w]` with `fontkit.create` and assert:
  - `font.hasGlyphForCodePoint(0x20B9)` (₹)
  - `hasGlyphForCodePoint(0x2013)` (–)
  - `hasGlyphForCodePoint(0x2022)` (•)
  - `familyName === 'Inter'`
  - `font['OS/2'].usWeightClass` is 400, 600 and 700
- [ ] **Step 3: Run it.** `node scripts/quote-fonts-test.mjs`. Expected: FAIL before the files are in place, PASS after. A FAIL with the files present means a wrong file, so replace it.
- [ ] **Step 4: Write the browser loader.** Write `src/utils/quote/fonts.js`: Vite `?url` imports of the three files, and `loadQuoteFontBytes()`, which fetches all three once and caches the promise. Add the Inter/OFL entry to `THIRD_PARTY_NOTICES.md`, and append `node scripts/quote-fonts-test.mjs` to `test:unit`.
- [ ] **Step 5: Run the checks.** `npm run test:unit && npm run build`. Expected: all pass, and the build lists the three `.ttf` files in `dist/assets`.
- [ ] **Step 6: Commit.** `git add src/assets/fonts src/utils/quote/fonts.js scripts/lib/quote-fixture.mjs scripts/quote-fonts-test.mjs package.json package-lock.json THIRD_PARTY_NOTICES.md && git commit -m "Quotations: Inter fonts for real-text PDFs"`

### Task 2: Description markup and text measuring

**Files:** Create `src/utils/quote/text.js` and `scripts/quote-text-test.mjs`.

**Interfaces:**
- Consumes: the font bytes (Task 1).
- Produces:
  - `openQuoteFonts(bytes) → { regular, semibold, bold }`, fontkit `Font` objects
  - `parseDescription(text: string) → Array<{ level: 0|1|2, runs: Array<{ text: string, bold: boolean }> }>`
  - `textWidth(font, text: string, size: number) → number` (pt)
  - `wrapRuns(runs, maxWidth: number, size: number, fonts) → Array<Array<{ text, bold, x }>>`. Bold runs measure with `semibold`. Each inner array is one line, and `x` is the offset from the line start.

- [ ] **Step 1: Write the failing tests.**
  - `parseDescription('Intro\n- Home – overview\n-- **Bold** part\n\n- About')` deep-equals:
    ```
    [{level:0,runs:[{text:'Intro',bold:false}]},
     {level:1,runs:[{text:'Home – overview',bold:false}]},
     {level:2,runs:[{text:'Bold',bold:true},{text:' part',bold:false}]},
     {level:1,runs:[{text:'About',bold:false}]}]
    ```
    Blank lines are dropped.
  - `'**unclosed'` gives the plain text `**unclosed`.
  - `''` and `null` give `[]`.
  - `textWidth(f.regular,'₹1,000.00',10) > 0`, and the width of `'WW'` equals twice the width of `'W'` (to within 0.01).
  - `wrapRuns`:
    - Every line's width is no more than `maxWidth`.
    - A 300-character word is broken across lines.
    - Joining the lines' text gives back the words in order.
    - A bold run stays bold after wrapping.
- [ ] **Step 2: Run it.** `node scripts/quote-text-test.mjs`. Expected: FAIL, because the module is missing.
- [ ] **Step 3: Implement `text.js`.**
  - Width is `font.layout(text).advanceWidth * size / font.unitsPerEm`.
  - Wrapping is greedy on spaces, and breaks by character only when one word is wider than the line.
- [ ] **Step 4: Run it.** `node scripts/quote-text-test.mjs`. Expected: PASS. Append it to `test:unit`.
- [ ] **Step 5: Commit.** `git add src/utils/quote/text.js scripts/quote-text-test.mjs package.json && git commit -m "Quotations: description bullets and text wrapping"`

### Task 3: Quote view, page frame, top block, cards and footer

**Files:**
- Create: `src/utils/quote/model.js`, `src/utils/quote/layout.js`, `scripts/quote-layout-test.mjs`
- Modify: `scripts/lib/quote-fixture.mjs` (add `demoBusiness`, `demoQuote` and `longQuote`)

**Interfaces:**
- Consumes:
  - `computeInvoiceTotals`, the amount-in-words helper InvoicePreview already uses (find it by name in `src/utils.js`), and `INVOICE_LINE`
  - `parseDescription`, `wrapRuns` and `textWidth` (Task 2)
- Produces:
  - `quoteView(bill, business, { today }) → QuoteView`:
    - `number`, `date`, `validUntil` (from `details.validUntil || details.dueDate`), `subject`
    - `from: { name, lines[] }`, `to: { name, lines[] }`. Lines leave out empty values; GSTIN, email and phone are prefixed `GSTIN: `, `Email: `, `Phone: `.
    - `columns: { hsn, disc, gst }`
    - `items[]`, with `n`, `name`, `desc` (parsed), `hsn`, `qty`, `unit`, `rate`, `discount`, `gstRate`, `amount`
    - `totals[]` (`{ label, value }`), `grand: { label, value }`, `words`
    - `payment` (or null), `signature: { forName, image }`, `notes`, `terms[]`, `closing`
    - `colours: { brand, tint, ink, muted, rule }`, `currency`
  - `layoutQuotation(view, fonts) → { size: { w, h }, pages: Array<{ ops: Op[] }> }`, where `Op` is one of:
    - `{ t: 'text', x, y, size, weight: 'regular'|'semibold'|'bold', color, text, align?: 'left'|'right'|'center', tag? }`
    - `{ t: 'rect', x, y, w, h, fill?, stroke?, r?, tag? }`
    - `{ t: 'line', x1, y1, x2, y2, color, width, dash?, tag? }`
    - `{ t: 'image', x, y, w, h, src, tag? }`
    - `y` is measured from the top of the page, in pt; for text it is the baseline.
    - Tags used by later tasks and tests: `title`, `meta`, `card`, `logo`, `table-head`, `row-title`, `row-desc`, `row-continued`, `totals`, `grand`, `words`, `payment`, `signature`, `terms`, `closing`, `footer`, `page-no`, `made-with`.

- [ ] **Step 1: Write the failing tests** with the `demoQuote()` fixture:
  - **Page 1 top:**
    - Page 1 has a `title` text `Quotation`.
    - It has `meta` texts `Quotation No` / `Quotation Date` / `Valid Till` / `Subject` with the fixture's values. Valid till comes from `dueDate` when `validUntil` is missing.
    - It has `card` texts `Quotation From` and `Quotation For`.
  - **Every page:**
    - One `made-with` text equal to `INVOICE_LINE`.
    - One `page-no` text `Page i of n`.
    - `footer` texts with the number, date and client.
  - **Never on a quotation:** no op has the text `Due`, `Total Due`, `Bill To`, `UPI QR` or `Scan to pay`.
  - **Minimal business** (only `businessName`):
    - the From card has just the name
    - no `payment` tag
    - no `image` op
    - no text starting `GSTIN:`
  - **Logo:** a data-URL logo gives one `image` op tagged `logo` at the top right, at most 136 × 51 pt (48 × 18 mm). With no logo, the business name prints in the brand colour instead.
  - **Colour:** `quotation.colour '#0E7C66'` gives the title colour `#0E7C66`. The default is `#702BC5`.
- [ ] **Step 2: Run it.** `node scripts/quote-layout-test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement** `model.js`, and the frame, top block, cards and footer in `layout.js`.
  - The cards are equal height, which is the taller of the two.
  - The footer is drawn on every page after all pages are known, so that `n` is known.
- [ ] **Step 4: Run it.** Expected: PASS. Append it to `test:unit`.
- [ ] **Step 5: Commit.** `git add src/utils/quote/model.js src/utils/quote/layout.js scripts/quote-layout-test.mjs scripts/lib/quote-fixture.mjs package.json && git commit -m "Quotations: document layout, header, cards and footer"`

### Task 4: Items table and page breaks

**Files:** Modify `src/utils/quote/layout.js` and `scripts/quote-layout-test.mjs`.

**Interfaces:**
- Consumes: the Task 3 layout skeleton and `view.columns`.
- Produces: table ops tagged `table-head`, `row-title`, `row-desc` and `row-continued`, which Task 5 continues from.

- [ ] **Step 1: Write the failing tests.**
  - **Columns:** with GST on and an HSN on a line, the head texts are `#`, `Item & description`, `HSN/SAC`, `Qty`, `Rate`, `GST %`, `Amount`.
    - With GST off, the head has no `HSN/SAC` and no `GST %`.
    - `Disc.` appears only when a line has a discount.
  - **Amounts:** every row's amount text has two decimals and the currency symbol (`₹5,900.00`).
  - **`longQuote()`:**
    - It gives at least 2 pages.
    - Every page that has a `row-title` or `row-desc` has a `table-head` op above the first of them.
    - A page whose last table op is a `row-title` never happens unless that row has fewer than 2 description lines in total.
    - When a row's description goes on to the next page, that page's first row op is `row-continued` with the text `<name> (continued)`.
  - **Giant description:** a quotation with one item whose description has 120 bullet lines.
    - All 120 lines appear exactly once, in order, across the pages.
    - The page count is 3 or more.
  - **Shading:** rows alternate fill (white and tint `rect` ops behind rows).
- [ ] **Step 2: Run it.** Expected: FAIL on the new cases.
- [ ] **Step 3: Implement the table.**
  - Fixed column widths are computed from the visible columns. The description column takes the rest.
  - The page-break rule: if the remaining height is less than the title plus 2 description lines, start a new page. Otherwise fill the page line by line and continue with `(continued)`.
  - The head is repeated at the top of each continuation page.
- [ ] **Step 4: Run it.** Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -am "Quotations: items table with clean page breaks"`

### Task 5: Totals, payment details, signature, notes, terms and closing line

**Files:** Modify `src/utils/quote/layout.js` and `scripts/quote-layout-test.mjs`.

**Interfaces:**
- Consumes: `view.totals`, `grand`, `words`, `payment`, `signature`, `notes`, `terms` and `closing`.
- Produces: ops tagged `totals`, `grand`, `words`, `payment`, `signature`, `terms` and `closing`.

- [ ] **Step 1: Write the failing tests.**
  - **Totals:** `totals` texts include `Subtotal`, and show `CGST`/`SGST` or `IGST` only when not zero. A zero discount is not shown.
    - The `grand` text is `Total (INR)` and the amount. A USD quotation shows `Total (USD)`.
    - The `grand` rect is filled with the brand colour.
  - **Kept together:** the `words`, `payment`, `totals`, `grand` and `signature` ops all sit on the same page.
  - **Payment details:** `payment` shows only when the business has a bank account. It shows A/c name, Bank, A/c No., IFSC and UPI ID as text, and there is never an `image` op tagged `payment`.
  - **Signature:** `signature` texts are `For <business>` and `Authorised Signatory`. A signature image adds one `image` op.
  - **Terms:**
    - `longQuote()`'s 14 terms print numbered `1.` to `14.`, under a `Terms and Conditions` heading.
    - No page ends with exactly one line of a term that continues on the next page.
  - **Closing line:**
    - `closing` is on the last page.
    - The last page also has at least one op tagged other than `footer`, `page-no`, `made-with` or `closing`. In other words, a page is never started just for the closing line.
    - With no email and no phone there is no closing line.
- [ ] **Step 2: Run it.** Expected: FAIL on the new cases.
- [ ] **Step 3: Implement.**
  - The totals group is measured first, and goes to a new page if it doesn't fit.
  - Terms flow by lines, keeping at least 2 lines of a term together.
  - The closing line goes after the terms if it fits, otherwise in the space above the footer on the same page. It never opens a page.
- [ ] **Step 4: Run it.** Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -am "Quotations: totals, payment details, signature and terms"`

### Task 6: The PDF painter

**Files:** Create `src/utils/quote/pdf.js` and `scripts/quote-pdf-test.mjs`.

**Interfaces:**
- Consumes:
  - `quoteView` and `layoutQuotation` (Tasks 3 to 5), `openQuoteFonts` (Task 2)
  - pdf-lib and `@pdf-lib/fontkit`
- Produces:
  - `quotationPdf({ bill, business, fontBytes, today }) → Promise<Uint8Array>`
  - `quotationPdfName(bill) → string`, for example `Quotation WFK-QT-26-27-001 - Kavya Tech Solutions.pdf`. Path-unsafe characters (`/\:*?"<>|`) become `-` and runs of spaces collapse.

- [ ] **Step 1: Write the failing tests.**
  - `PDFDocument.load(bytes)` works, and its page count equals the layout's page count for `longQuote()`.
  - Each page is 595.28 × 841.89.
  - `longQuote()` as bytes is under `150 * 1024`.
  - **No images without a logo:** with no logo or signature, no page's resources hold an `/Image` XObject. With a PNG logo data URL, exactly one image is embedded, once, even across 3 pages.
  - **Real text:** the document's content streams contain text operators (`Tj` or `TJ`).
  - **Title:** the document title metadata is `Quotation <number>`.
  - **Missing glyphs:** a client named `शर्मा ट्रेडर्स 🙂` still resolves to a loadable PDF.
  - **File name:** `quotationPdfName({ invoiceNumber: 'WFK/QT/26-27/001', clientName: 'A/B: Co' })` is `'Quotation WFK-QT-26-27-001 - A-B- Co.pdf'`.
- [ ] **Step 2: Run it.** Expected: FAIL.
- [ ] **Step 3: Implement.**
  - Register fontkit and embed the 3 fonts with `{ subset: true }`.
  - Turn y from the top into pdf-lib's y from the bottom.
  - Embed each distinct image once (PNG or JPG from the data URL).
  - Draw dashed lines with `dashArray`.
  - Set the title, the author (the business name) and the producer `WEBILL`.
- [ ] **Step 4: Run it.** Expected: PASS. Append it to `test:unit`.
- [ ] **Step 5: Commit.** `git add src/utils/quote/pdf.js scripts/quote-pdf-test.mjs package.json && git commit -m "Quotations: real-text PDF with pdf-lib"`

### Task 7: The SVG preview

**Files:**
- Create: `src/utils/quote/svg.js`, `src/components/QuotationPages.jsx`, `scripts/quote-svg-test.mjs`

**Interfaces:**
- Consumes: `layoutQuotation`, `quoteView`, `loadQuoteFontBytes` and `openQuoteFonts`.
- Produces:
  - `escapeXml(s) → string`
  - `pageToSvg(page, size, { fontFamily }) → string` (one `<svg>` per page)
  - `<QuotationPages bill business />`:
    - It renders inside a wrapper with `id="invoice-preview"`, so `brandProblems()` checks it.
    - It shows a "Preparing preview…" line while the fonts load.
    - It registers `@font-face` rules for `WEBILL Quote` at weights 400, 600 and 700 from `QUOTE_FONT_URLS`.

- [ ] **Step 1: Write the failing tests.**
  - `pageToSvg` of a page with an item named `<script>alert(1)</script> & "co"` contains `&lt;script&gt;alert(1)&lt;/script&gt; &amp; &quot;co&quot;` and no `<script`.
  - The `made-with` op is drawn as a `<text … data-webill-line …>`, whose text is exactly `INVOICE_LINE`.
  - Every text op becomes one `<text>` with matching x, y (as the baseline), font size, font weight and fill.
  - Rect, line (dashed) and image ops map to `<rect>`, `<line stroke-dasharray>` and `<image href>`.
- [ ] **Step 2: Run it.** Expected: FAIL.
- [ ] **Step 3: Implement `svg.js`.** Then write `QuotationPages.jsx`, which lays out with `useMemo` once the fonts load and paints with `dangerouslySetInnerHTML` (safe, because every string goes through `escapeXml`).
- [ ] **Step 4: Run the checks.** `node scripts/quote-svg-test.mjs && npm run build`. Expected: PASS. Append it to `test:unit`.
- [ ] **Step 5: Commit.** `git add src/utils/quote/svg.js src/components/QuotationPages.jsx scripts/quote-svg-test.mjs package.json && git commit -m "Quotations: on-screen preview drawn from the same layout"`

### Task 8: Quotation number format and counters

**Files:**
- Modify: `src/utils.js` (next to `counterKeyFor`, around line 2780), `src/store.js` (`seriesOf`, around line 386)
- Create: `scripts/quote-number-test.mjs`, `scripts/quote-number-server-test.mjs` (pattern: `scripts/period-lock-server-test.mjs`)

**Interfaces:**
- Consumes: `numberSeriesFor`, `getFinancialYearLabel`, `parseLocalDate` and `nextCounterValue`.
- Produces:
  - `quotationFormatOf(series) → { prefix, yearFormat: 'none'|'long'|'short', separator, padding } | null`. Null when `series.quotation` is missing or has no prefix.
  - `formatQuoteNumber(fmt, fyLabel, n) → string`
  - `quoteCounterKey(series, businessKey, fyLabel, fmt) → string`
  - In `seriesOf`: when `invoiceType === 'quotation'` and a format is set, the key comes from `quoteCounterKey`, the format from `formatQuoteNumber`, and the start is 1. Otherwise it is unchanged.

- [ ] **Step 1: Write the failing pure tests.** With `F = {prefix:'WFK/QT', yearFormat:'short', separator:'/', padding:3}`:
  - **Formatting:**
    - `formatQuoteNumber(F,'2026-27',1) === 'WFK/QT/26-27/001'`
    - `formatQuoteNumber({...F, yearFormat:'long'},'2026-27',12) === 'WFK/QT/2026-27/012'`
    - `formatQuoteNumber({...F, yearFormat:'none'},'2026-27',7) === 'WFK/QT/007'`
    - padding 3 with 1234 gives `'WFK/QT/26-27/1234'`
  - **Counter keys:**
    - `quoteCounterKey({own:true},'NAME:wefik','2026-27',F) === 'counter_QUO#2026-27@NAME:wefik'`
    - `quoteCounterKey({own:false},'','2026-27',F) === 'counter_QUO#2026-27'`
    - with `yearFormat:'none'` it equals `counterKeyFor('QUO', series, businessKey)`
  - **Formats from settings:**
    - `quotationFormatOf(numberSeriesFor({quotation:F}, {}, ''))` deep-equals `F`
    - `quotationFormatOf(numberSeriesFor({}, {}, ''))` is `null`
    - a business's own `.quotation` wins over the shared one
  - **Year from the quotation's date:** `getFinancialYearLabel(parseLocalDate('2027-03-31')) === '2026-27'` and `'2027-04-01'` gives `'2027-28'`.
  - **Invoice keys unchanged:** `counterKeyFor('INV', {own:true}, 'X') === 'counter_INV@X'`.
- [ ] **Step 2: Write the server test** (copy `server.js`, `package.json`, `src/utils.js`, `src/brand.js` and `src/utils/*.js`, as the existing server tests do):
  - **Two saves at once:** two parallel `POST /api/meta/${encodeURIComponent('counter_QUO#2026-27@NAME:wefik')}/increment` calls return 1 and 2.
  - **Rename:** after `POST /api/meta/invoiceNumberSeries {value:{'NAME:wefik':{quotation:F}}}`, a `POST /api/number-series/rename {from:'NAME:wefik', to:'29ABCDE1234F1ZW'}`:
    - moves the series, `.quotation` included
    - moves `counter_QUO#2026-27@NAME:wefik` to `counter_QUO#2026-27@29ABCDE1234F1ZW` with value 2
- [ ] **Step 3: Run them.** `node scripts/quote-number-test.mjs; node scripts/quote-number-server-test.mjs`. Expected: the pure test FAILS (missing functions). The server test is a guard on existing behaviour and should PASS already, because rename and increment are generic. If it fails, fix the server code, not the test.
- [ ] **Step 4: Implement the helpers** and the `seriesOf` branch. Year for the key: `getFinancialYearLabel(invoiceDate ? parseLocalDate(invoiceDate) : new Date())`.
- [ ] **Step 5: Run them.** Expected: both PASS. Append both to `test:unit`, then run `npm run test:unit`. Expected: all green, which proves invoice numbering is untouched.
- [ ] **Step 6: Commit.** `git add src/utils.js src/store.js scripts/quote-number-test.mjs scripts/quote-number-server-test.mjs package.json && git commit -m "Quotations: own number format, counted per financial year"`

### Task 9: Quotation status

**Files:**
- Modify: `src/utils.js`, `src/store.js`, `server.js` (next to `POST /api/bills`, around line 534)
- Create: `scripts/quote-status-test.mjs`; extend `scripts/quote-number-server-test.mjs` (same server run)

**Interfaces:**
- Produces:
  - `QUOTE_STATUSES = ['draft','sent','accepted','declined']`
  - `quoteStatusOf(bill, todayISO) → 'draft'|'sent'|'accepted'|'declined'|'expired'|'converted'`
  - `setQuoteStatus(id, quoteStatus) → Promise<{ quoteStatus, sentAt? }>` in `store.js`
  - Server: `PATCH /api/bills/:id/quote-status` with body `{ quoteStatus }`

- [ ] **Step 1: Write the failing pure tests.**
  - `quoteStatusOf({invoiceType:'quotation'}, '2026-12-17') === 'sent'`, because an old quotation counts as Sent.
  - **Expired:**
    - `{quoteStatus:'draft', data:{details:{validUntil:'2026-12-01'}}}` gives `'expired'`.
    - The same quotation valid until `'2026-12-17'` (today) gives `'draft'`.
    - `'accepted'` past its date stays `'accepted'`.
    - A quotation with only `dueDate` in the past and no `quoteStatus` gives `'expired'`.
  - **Converted:** `convertedTo` set gives `'converted'`, whatever the status.
- [ ] **Step 2: Write the failing server tests.**
  - **Accepted:**
    - Save a quotation with `POST /api/bills`, then PATCH `accepted`. The answer is 200.
    - The file now has `quoteStatus:'accepted'`, and every other field deep-equals what was saved.
  - **Sent:** PATCH `sent` sets an ISO `sentAt`. A second `sent` keeps the first `sentAt`.
  - **Refusals:**
    - `bogus` gives 400.
    - A missing id gives 404.
    - A tax invoice gives 400 `not-a-quotation`.
    - A quotation with `convertedTo` gives 409.
  - **Locks:** whatever lock checks `POST /api/bills` applies to a quotation (find them in its handler), the PATCH applies the same, with one test per check that applies.
- [ ] **Step 3: Run them.** Expected: FAIL.
- [ ] **Step 4: Implement.**
  - The helpers.
  - The endpoint: one synchronous read and write, using the same id-to-file helper (`safeFileName`) and lock checks as `POST /api/bills`.
  - `setQuoteStatus` via `apiFetch` with `encodeURIComponent(id)`.
- [ ] **Step 5: Run them.** Expected: PASS. Append `scripts/quote-status-test.mjs` to `test:unit`.
- [ ] **Step 6: Commit.** `git add src/utils.js src/store.js server.js scripts/quote-status-test.mjs scripts/quote-number-server-test.mjs package.json && git commit -m "Quotations: status (draft, sent, accepted, declined), changed in one call"`

### Task 10: Settings › Quotations

**Files:**
- Modify: `src/utils.js`, `src/components/SettingsView.jsx` (a new panel `id="section-quotations"` in the Invoices tab, after `section-invnumber`), `src/utils/settingsIndex.js` (so it is searchable)
- Create: `src/components/QuotationSettings.jsx`, `scripts/quote-settings-test.mjs`

**Interfaces:**
- Produces:
  - `quoteSettingsOf(profile) → { validDays, terms, colour }`. Defaults are 15, `''` and `'#702BC5'`. `validDays` is clamped to 1–365. A colour that isn't `#RRGGBB` falls back to the default.
  - `validTillFor(dateISO, days) → ISO date`
  - The panel saves:
    - `profile.quotation`, through the existing profile save (`POST /api/profile` keeps unknown keys)
    - the number format into `invoiceNumberSettings.quotation`, or into `invoiceNumberSeries[businessKey].quotation` when the business has its own series (`saveNumberSeriesMap`)

- [ ] **Step 1: Write the failing tests.**
  - `quoteSettingsOf({})` deep-equals `{validDays:15, terms:'', colour:'#702BC5'}`.
  - `{quotation:{validDays:0, colour:'red'}}` gives 1 and `#702BC5`.
  - `{quotation:{validDays:400}}` gives 365.
  - `validTillFor('2026-12-17',15) === '2027-01-01'` and `validTillFor('2027-02-20',15) === '2027-03-07'`.
- [ ] **Step 2: Run it.** Expected: FAIL.
- [ ] **Step 3: Implement** the helpers and `QuotationSettings.jsx`. The panel has:
  - Prefix, Year (None / 2026-27 / 26-27), Separator and Digits fields, with a live line "Next quotation: WFK/QT/26-27/001". It peeks the counter, as `getNextInvoiceNumber({ peek: true })` does.
  - Valid for (days).
  - A colour input with a reset button.
  - Default terms (a textarea, one term per line).
  - A help button to `settings#quotations`.
- [ ] **Step 4: Run the checks.** `node scripts/quote-settings-test.mjs && npm run build`. Expected: PASS. Append it to `test:unit`.
- [ ] **Step 5: Commit.** `git add src/utils.js src/components/QuotationSettings.jsx src/components/SettingsView.jsx src/utils/settingsIndex.js scripts/quote-settings-test.mjs package.json && git commit -m "Quotations: settings for number format, validity, colour and terms"`

### Task 11: Editor: quotation fields, wording and number lock

**Files:** Modify `src/components/InvoiceGenerator.jsx`; create `tests/quotation-check.mjs`.

**Interfaces:**
- Consumes: `quoteSettingsOf`, `validTillFor`, `QUOTE_STATUSES` and `<QuotationPages>`.
- Produces, saved on a quotation bill:
  - `data.details.validUntil`
  - `data.details.subject`
  - `data.terms` (from the settings' default terms on a new quotation)
  - top-level `quoteStatus: 'draft'` on first save

- [ ] **Step 1: Write the failing browser checks.** Add `tests/quotation-check.mjs` (Playwright via `startDemoApp()` from `tests/demo-app.mjs`; run after `npm run build`). Each check is a numbered `check(label, fn)`, as in `tests/web-copy-check.mjs`. This task adds checks 1 to 5:
  1. **Wording:** with type Quotation, the editor shows `Quotation number`, `Quotation date`, `Valid till`, `Subject` and `Quotation for`, and no `Due Date`.
  2. **Valid till follows the date:** valid till equals the date + 15. Changing the date moves valid till while the user hasn't changed it, and doesn't move it after they have.
  3. **First save:**
     - After setting the WFK/QT format in Settings › Quotations, the first save gives `WFK/QT/<demo clock's FY>/001`.
     - The number input is then read-only.
     - The saved file has `quoteStatus:'draft'`.
  4. **Never renamed:** editing and saving again keeps the same id, and there is no Trash entry.
  5. **The preview:**
     - The preview pane shows `[data-webill-line]` with `INVOICE_LINE`.
     - It has no `.invoice-preview-container` invoice sheet.
     - It shows no `SCAN TO PAY` text.
- [ ] **Step 2: Run it.** `npm run build && node tests/quotation-check.mjs`. Expected: FAIL on checks 1 to 5.
- [ ] **Step 3: Implement**, by function name in `InvoiceGenerator.jsx`:
  - The labels near the "Invoice Details" block (the earlier code map put it around line 5560).
  - Valid till in place of Due Date for quotations, and a Subject input.
  - "Quotation for" on the client box.
  - The description hint under the item description field: "Start a line with - for a bullet, -- for a sub-point; **bold**".
  - Default terms from settings for a new quotation.
  - An optional Notes field for quotations (saved as `data.notes`), unless the editor already has a notes field that prints; reuse it if so.
  - The number field `readOnly` when editing a saved quotation that isn't a duplicate.
  - The rename branch (around line 2793) skipped for quotations.
  - The preview pane renders `<QuotationPages>` instead of `<InvoicePreview>` when the type is Quotation.
- [ ] **Step 4: Run the checks.** `npm run build && node tests/quotation-check.mjs && npm run test:unit`. Expected: checks 1 to 5 PASS and the unit tests stay green.
- [ ] **Step 5: Commit.** `git add src/components/InvoiceGenerator.jsx tests/quotation-check.mjs && git commit -m "Quotations: editor fields, wording and a fixed number"`

### Task 12: Editor: PDF download, print, convert and duplicate

**Files:** Modify `src/components/InvoiceGenerator.jsx` and `src/App.jsx` (duplicate/convert, around line 680), and extend `tests/quotation-check.mjs`.

**Interfaces:**
- Consumes: `quotationPdf`, `quotationPdfName`, `loadQuoteFontBytes`, `setQuoteStatus` and `quoteStatusOf`.
- Produces:
  - On an invoice or sales order made from a quotation: `data.fromQuotation: '<number>'`.
  - On the source: `convertedTo` (as today) plus `quoteStatus: 'accepted'`.

- [ ] **Step 1: Add the failing browser checks 6 to 9.**
  6. **Download:**
     - The editor's Download PDF gives the file `Quotation WFK-QT-…-001 - <client>.pdf`.
     - pdf-lib loads it, and it has text operators and no image without a logo.
     - The quotation is now Sent.
  7. **Print:** Print shows the same PDF. Assert the print frame's source is a `blob:` URL of a PDF with the same page count.
  8. **Convert:** the invoice has `data.fromQuotation` equal to the quotation's number, and the quotation shows Converted.
  9. **Duplicate:**
     - The copy gets the next number (`…/002`), today's date, and valid till = today + 15.
     - It is Draft, with no `convertedTo` or `sentAt`.
     - Changing the status with the editor's Status control to Declined calls the PATCH, and survives a reload.
- [ ] **Step 2: Run them.** Expected: FAIL on checks 6 to 9.
- [ ] **Step 3: Implement.**
  - In `generatePDF`, `executePrint` and the save-PDF copy, call `quotationPdf` for quotations, then `setQuoteStatus(id,'sent')` when the status is Draft.
  - In the convert and duplicate paths, set `fromQuotation`, the accepted status, and the duplicate's resets.
  - A Status control in the quotation details of a saved quotation, using `setQuoteStatus`. It is read-only when the quotation is Converted.
- [ ] **Step 4: Run the checks.** Expected: checks 1 to 9 PASS and `npm run test:unit` is green.
- [ ] **Step 5: Commit.** `git commit -am "Quotations: real-text PDF from the editor, convert and duplicate links"`

### Task 13: The Quotations screen

**Files:**
- Create: `src/components/QuotationsView.jsx`, `scripts/quote-list-test.mjs`
- Modify:
  - `src/utils.js`: the menu item list next to `recurring` (around line 2196), `billMatchesSearch` (around line 715), and the list helpers
  - `src/utils/menuGroups.js`: Sales gets `'quotations'` after `'new'`
  - `src/App.jsx`: the `valid` views list (around line 130), the module map (around line 722) and the render branch
  - `tests/quotation-check.mjs`

**Interfaces:**
- Produces:
  - Menu item `{ id: 'quotations', label: 'Quotations', module: 'quotations', section: 'main', help: 'Priced offers to clients: find, reuse and download them.' }`. The `quotations` module is on by default (check `isModuleEnabled`, `src/utils.js:2306`).
  - `filterQuotations(bills, { q, from, to, status }, todayISO) → bills`. Quotations only, newest first.
  - `quoteStatusCounts(bills, todayISO) → { all, draft, sent, accepted, declined, expired, converted }`
  - `billMatchesSearch` also matches `data.details.subject`, and the number with separators removed (`2627007` matches `WFK/QT/26-27/007`).

- [ ] **Step 1: Write the failing pure tests.**
  - `filterQuotations` drops non-quotations.
  - `q:'26-27/007'`, `q:'007'` and `q:'website'` (a subject) each find the right quotation.
  - `from`/`to` are inclusive on the quotation date.
  - `status:'expired'` uses `quoteStatusOf`.
  - The counts add up to `all`.
  - The existing `scripts/search-test.mjs` still passes.
- [ ] **Step 2: Add the failing browser checks 10 to 13.**
  10. **Menu:** the menu shows Quotations under Sales. Opening it lists the demo quotation with its date, number, client, subject, valid till, amount and status.
  11. **Search and filters:** the search box (`26-27/001`) and the status chips filter the list, and the chip counts are right.
  12. **Status dropdown:** changing a row's status to Accepted calls the PATCH, and the row shows Accepted after a reload.
  13. **Row download:** the row's Download PDF gives the same page count as the editor's.
- [ ] **Step 3: Run them.** Expected: FAIL.
- [ ] **Step 4: Implement the screen.**
  - A New quotation button, search, financial year and from/to dates, status chips with counts, and the table.
  - Valid till is red when past and amber within 3 days.
  - The status `<select>` is disabled when Converted or Expired. A converted row shows "Converted to <invoice no.>" from `convertedTo`.
  - Actions: Open (preview modal with `<QuotationPages>`), Edit, Download PDF. The ⋯ menu holds Duplicate, Convert to invoice, Make sales order, WhatsApp, Email and Delete, reusing the Dashboard's handlers.
  - On a phone (under 768 px), cards.
  - Then the menu, App and module wiring.
- [ ] **Step 5: Run the checks.** `node scripts/quote-list-test.mjs && npm run build && node tests/quotation-check.mjs && npm run test:unit`. Expected: all PASS. Append the list test to `test:unit`. If `scripts/menu-groups-test.mjs` lists the Sales items, update it only for the added id.
- [ ] **Step 6: Commit.** `git add src/components/QuotationsView.jsx src/utils.js src/utils/menuGroups.js src/App.jsx scripts/quote-list-test.mjs scripts/menu-groups-test.mjs tests/quotation-check.mjs package.json && git commit -m "Quotations: a screen to find, filter, reuse and download them"`

### Task 14: Every other PDF and share route

**Files:** Modify `src/utils/billPdf.js` (`billPdfBlob`, `billPdfName`), `src/components/Dashboard.jsx` (merged PDF around line 1357, email subject around line 1511) and `src/utils/share.js` (`invoiceShareMessage`); extend `scripts/share-test.mjs` and `tests/quotation-check.mjs`.

**Interfaces:**
- Consumes: `quotationPdf`, `quotationPdfName` and `loadQuoteFontBytes`.
- Produces: for quotations, the same PDF from the Dashboard, WhatsApp, Email and merged downloads.

- [ ] **Step 1: Write the failing tests.**
  - **`share-test`:** `invoiceShareMessage` of a quotation contains `Quotation WFK/QT/26-27/001`, `Valid till` with the date in the app's date format, and the total. It does not contain `Amount due`, `UNPAID` or `Invoice`.
  - **Browser check 14:** the Dashboard row's Download PDF for a quotation has the quotation file name and the same page count as the editor's. A merged download of one invoice and one quotation has the quotation's pages drawn by `quotationPdf` (its page count, and text operators on those pages).
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement.**
  - A quotation branch first in `billPdfBlob` and `billPdfName`.
  - In the merged PDF, quotations are copied in with pdf-lib `copyPages`.
  - Quotation wording in `invoiceShareMessage` and the email subject.
  - Sharing a Draft sets it to Sent.
- [ ] **Step 4: Run the checks.** Expected: PASS, and `npm run test:unit` is green.
- [ ] **Step 5: Commit.** `git commit -am "Quotations: the same PDF from the Dashboard, sharing and merged downloads"`

### Task 15: Existing quotations, help, setup guide and changelog

**Files:**
- Modify: `tests/quotation-check.mjs`, `docs/WEB_COPY_SETUP.md`, `CHANGELOG.md`, the help pages, and `docs-site/scripts/capture-docs-screens.mjs`
- Create: a help page `docs-site/pages/quotations.mjs` (pattern: the other pages, added to the page list in `docs-site/build.mjs`)

- [ ] **Step 1: Add browser check 15.**
  - A quotation saved the old way (posted through the API with `invoiceType:'quotation'`, a `QUO/26-27/0001` number, a `dueDate` and no `quoteStatus`) opens in the editor with its number unchanged and valid till equal to its old due date.
  - It downloads in the new design.
  - It is listed as Sent, or Expired once past that date.
  - Its file on disk is byte-identical until it is saved.
- [ ] **Step 2: Run it.** Expected: PASS if Tasks 3 to 13 handled `dueDate` as specified; otherwise FAIL, then fix it.
- [ ] **Step 3: Write the docs.**
  - **Help page "Quotations":**
    - making one: valid till, subject, bullets and bold in descriptions, terms
    - the number format and why it can't change
    - statuses
    - the Quotations screen
    - download and share
    - convert and duplicate
    - Every HelpButton anchor used in `src` (`settings#quotations` and the quotations page anchors) must exist, because `docs-site/build.mjs` checks them.
  - **`docs/WEB_COPY_SETUP.md`:** one step: in Settings › Quotations set Prefix `WFK/QT`, Year `26-27`, Separator `/`, Digits 3, and check "Next quotation: WFK/QT/26-27/001".
  - **CHANGELOG:** an `Unreleased` entry in plain words.
- [ ] **Step 4: Screenshots.**
  - Extend `capture-docs-screens.mjs`: `app-quotations.png` (the Quotations screen, with 3 demo quotations seeded via the API in 3 statuses) and `quotation-pdf.png` (the preview's first page).
  - Run `npm run build && node docs-site/scripts/capture-docs-screens.mjs`, then `node docs-site/build.mjs && npm run help:index`.
  - Expected: the build passes and the images show WEBILL, Kavya Tech Solutions and made-up items only.
- [ ] **Step 5: Run the full suite.** `npm run test:unit && npm run lint && node --test scripts/brand-docs-test.mjs && npm run build && node tests/quotation-check.mjs`. Expected: everything passes, with 0 lint errors (warnings no more than 106).
- [ ] **Step 6: Privacy check.**
  - `git diff --name-only main...HEAD | grep -iE '\.pdf$'` prints nothing.
  - `git status --short` shows nothing untracked outside the plan's files.
- [ ] **Step 7: Commit.** `git add docs docs-site CHANGELOG.md tests/quotation-check.mjs && git commit -m "Quotations: help, setup guide and changelog"`

## After the last task

- **Final review:** run the final whole-branch review as the executing skill says.
- **Scratch files:** delete the scratch renders of today's quotation (`/tmp/claude-1001/s/655136186670/scratchpad/quote/`, demo data only) and say so in the final report.
- **No push or merge to `main`** without the user asking.
