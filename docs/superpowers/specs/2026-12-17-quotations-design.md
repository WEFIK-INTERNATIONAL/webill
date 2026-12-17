# Quotations: design

Date: 17 Dec 2026. Status: draft for approval. Branch: `webill-web-and-brand` (continues the WEBILL work).

## Why

Making quotations is the WEFIK team's main daily job in WEBILL. A quotation goes straight to a client, so it has to look like an official, premium document. It also needs a number that never changes and never repeats, and the team needs to find, reuse and download any past quotation quickly. The same app is free for other businesses, so they get the same quotations with their own name and logo.

## Goals

- Quotations get their own document design: clean, minimal, colourful, in the business's colour (WEFIK purple by default).
- The PDF is real text, not a picture. Every page has the table header (where the table continues), a footer with the quotation number and "Page X of Y", and the "Made with WEBILL" line. Tables never break badly across pages.
- Every route to a quotation PDF gives the same file: the editor, the new Quotations screen, the Dashboard, print, WhatsApp/email and merged downloads.
- Numbers come in a format each business sets (the WEFIK team: `WFK/QT/26-27/001`). A number is unique, sequential within its financial year, and fixed once the quotation is saved.
- A Quotations screen with search, date and status filters, validity tracking, download and reuse.
- A quotation has a valid-till date, a subject and its own terms.

## Non-goals

- No change to tax invoices, their designs or their PDF pipeline.
- No online acceptance page, e-signature, or sending email from the server.
- No approval workflow or per-person permissions.
- No new currency features. Quotations keep today's currency support and print the currency code next to the total.

## Anti-goals (a failure even if it works)

- Existing quotations lose data, or their numbers change.
- WEFIK's address, phone or terms are written into the code. All business details come from Settings.
- The reference quotation PDF, or anything copied from it (client names, terms text), ends up in the repository, the build, the app's files or any test fixture.
- The "Made with WEBILL" line can be missing from a page.

## What exists today

A quotation is a bill with `invoiceType: 'quotation'` (`src/utils.js:595`). It uses the invoice editor, `data/bills/` storage and the Dashboard list.

- There is no valid-till date, only "Due Date" (`InvoiceGenerator.jsx:5591`).
- `status` is the payment status, and the list shows "Open" or "Converted" (`Dashboard.jsx:2161`).
- The PDF is an html2canvas picture placed on pages by jsPDF (`InvoiceGenerator.jsx:3283`). Page 2 onwards has no table header, number or page number.
- The Dashboard's Download is a different pipeline (`billPdf.js`), and so is the merged download (`Dashboard.jsx:1357`).
- Wording on a quotation is invoice wording: "Total Due", a UPI "Payment for" QR code, "system-generated invoice", and the Tally layout's "Invoice No.".
- The number can be edited after saving, which renames the file (`InvoiceGenerator.jsx:5572`, `:2793`).
- The counter has no financial year in its key (`utils.js:2780`).
- Per-type prefixes are kept in each browser's print settings (`InvoiceGenerator.jsx:1321`). Two team members on two browsers can therefore number differently.
- An invoice made from a quotation does not record which quotation it came from.

Kept as they are: the server's atomic counter (`POST /api/meta/:key/increment`, `server.js:1363`), the 409 refusal of a duplicate file (`server.js:534`), the editor's retry on a 409, convert to invoice / sales order, and the "Quotations waiting" notice.

## Approaches considered (how the PDF is made)

1. **Draw the quotation as real text with pdf-lib.** A layout step works out every page. The same layout is painted twice: into the PDF, and on screen as the preview. *Chosen.* Text can be selected and searched, files are small (the font is subset into each file), every page break is under our control, and the preview is the file.
2. **Browser printing** (HTML with print CSS, "Save as PDF"). This gives real text from one renderer, but results vary by browser, it needs the print dialog, and there is no Download button. The user asked for "not a basic browser printout".
3. **Keep the html2canvas picture** and add headers, footers and page numbers on top. This is the least work, but it is still a blurry, unsearchable, larger image PDF.

I picked approach 1; the user described outcomes and left the method to me. pdf-lib and jsPDF are both already in the app. pdf-lib wins because it subsets fonts (with `@pdf-lib/fontkit`, a new small pure-JS dependency).

## The design

### 1. Quotations screen

- **Where it lives:** a "Quotations" item in the menu under Sales, with a feature tick box in Settings › Features like the other screens. A **New quotation** button opens the editor with the type already set.
- **Search:** quotation number (with or without separators, so `26-27/007` and `007` both work), client name, client GSTIN or phone, and subject.
- **Filters:** financial year, from and to dates, and status chips with counts: All, Draft, Sent, Accepted, Declined, Expired, Converted.
- **Columns:** Date, Number, Client, Subject, Valid till, Amount, Status.
  - Valid till is red once past and amber within 3 days.
  - Status is a small dropdown, so it can be changed in the row.
- **Row actions:** Open (preview), Edit, Download PDF. A ⋯ menu adds Duplicate, Convert to invoice, Make sales order, WhatsApp, Email and Delete.
- **On a phone:** one card per quotation.
- **Dashboard:** quotations stay in the Dashboard list under All Types, unchanged.

### 2. Quotation editor

It is the same editor, with quotation wording whenever the type is Quotation.

- **Header fields:**
  - "Quotation details": Quotation number, Quotation date.
  - **Valid till:** replaces Due Date. It defaults to the date plus N days; N is set in Settings › Quotations, default 15.
  - **Subject:** one optional line.
- **The client** box is headed "Quotation for".
- **Items:**
  - Each item has its name and a description.
  - In a description, a line starting with `- ` prints as a bullet and `-- ` as an indented sub-point, and `**text**` prints in semibold. A one-line hint under the field says so.
  - Delivery and other charges keep working as today, as their own lines (`deliveryChargeLine`, `utils.js:1954`).
- **Not on quotations:** the UPI QR code and anything about receiving payment.
- **Terms:**
  - Each business has default quotation terms (Settings › Quotations), separate from invoice terms, filled into every new quotation and editable on it.
  - The default terms, valid-till days and quotation colour are business details. They are stored on the business profile as `quotation: { validDays, terms, colour }`, so they travel with profile export and import (my call, after the review).
  - Terms are stored on the quotation as plain lines and numbered when printed.
- **Notes:** an optional notes field prints above the terms.
- **Preview pane:** shows the new quotation layout (section 5). The invoice design picker does not apply to quotations. Only the colour, logo and signature from Settings do.

### 3. Numbering

- **Who sets the format:** each business, in Settings › Quotations, stored **on the server** with the business. It is no longer kept in browser print settings for quotations, so every team member's browser numbers the same way.
- **Format fields:**
  - prefix (text, may contain `/`)
  - financial-year part (none / `2026-27` / `26-27`)
  - separator
  - padding (digits)
  - a live preview of the next number
- **The WEFIK team** sets the prefix `WFK/QT`, the year part `26-27`, separator `/` and 3 digits, which gives `WFK/QT/26-27/001`. `docs/WEB_COPY_SETUP.md` says to do this once.
- **Everyone else:** a business that has never set a format keeps producing exactly the numbers it does today.
- **The counter:**
  - It lives on the server and is reserved atomically on first save (existing endpoint).
  - Its key includes the business and the financial year of the quotation date, so a year-coded format starts again at 001 each April.
  - A format without a year part counts on forever.
  - If a number's file already exists (say one typed by hand earlier), the existing 409-and-retry moves to the next free number.
- **Where it is stored** (my call, after the review): in `meta.json`, next to the invoice format.
  - For a business with its own series: `invoiceNumberSeries[<business>].quotation = { prefix, yearFormat, separator, padding }`.
  - Otherwise: `invoiceNumberSettings.quotation`.
  - Keeping it inside the series entry means `/api/number-series/rename` (`server.js:2076`) carries it, with its counters, when a business's key changes.
- **The year in the counter key** (my call, after the review):
  - Only for quotations with a year part. The key is `counter_<TYPE>#<FY>@<business>`, or `counter_<TYPE>#<FY>` without a business, for example `counter_QUO#2026-27@<business>`. The key always uses the long year label, so switching the printed year between `26-27` and `2026-27` keeps the same count (my call, while planning).
  - The year goes before `@<business>` so that the rename endpoint's `endsWith('@<business>')` test still finds it.
  - The year is worked out from the quotation's date, never from today: a quotation dated 31 March and saved on 2 April counts in 2025-26.
  - Invoice and other counter keys (`counterKeyFor`, `utils.js:2780`) do not change.
- **Fixed once saved:**
  - Once a quotation is saved, its number field is read-only and the editor never renames a quotation.
  - Duplicate and Convert always take a new number from the target type's series.
- **Link to the invoice:** an invoice or sales order made from a quotation stores `fromQuotation: "<number>"`. The quotation's row and preview show "Converted to <invoice no.>", as `convertedTo` already allows.

### 4. Status

- **The new field:** `quoteStatus` on the bill: `draft`, `sent`, `accepted` or `declined`. Two states are worked out, never stored:
  - **Converted:** when `convertedTo` is set.
  - **Expired:** when the status is draft or sent and the valid-till date is before today.
- **Draft to Sent:**
  - A new quotation is **Draft**.
  - Downloading, printing or sharing a Draft makes it **Sent**.
  - The team can also set Sent, Accepted or Declined from the list or the editor.
- **Converting:** allowed from Draft, Sent or Accepted, and it also sets Accepted.
- **Existing quotations** have no `quoteStatus` and count as Sent.
- **Unchanged:** the payment `status` field stays as it is, so nothing else in the app changes.
- **Changing a status without opening the quotation** (my call, after the review):
  - The list dropdown and the Draft-to-Sent step call `PATCH /api/bills/:id/quote-status` with `{ quoteStatus }`.
  - The server reads the saved file and changes only that field, plus `sentAt` the first time it becomes Sent.
  - It refuses a bill that is not a quotation, a converted quotation, and any value outside the four.
  - The list therefore never re-saves a whole bill, and never loads full bills to show its rows.

### 5. The quotation document

A4 portrait. Inter 400, 600 and 700, the same font on screen and in the PDF.

- **Margins:** 16 mm at the sides, 14 mm at the top, and a 16 mm footer band at the bottom.
- **Colours:**
  - **Brand:** the business's quotation colour (Settings › Quotations), default `#702BC5`. Used for the title, card headings, the table header fill and the total band.
  - **Tint:** the brand colour at about 8% on white. Used for the cards and alternating table rows.
  - **Ink:** `#1F1B2D` for text.
  - **Muted:** `#6B6680` for labels.
  - **Rules:** `#E5DEF0` for lines.
- **Type sizes:**
  - title 26 pt (600)
  - section headings 12 pt (600, brand colour)
  - body 9.5 pt
  - labels 8 pt (muted)
  - table header 9 pt (600, white)
  - grand total 14 pt (700)

**Page 1, top.**
- Left: "Quotation". Under it, label and value rows: Quotation No, Quotation Date, Valid Till, Subject (if given).
- Right: the business logo, at most 48 × 18 mm. With no logo, the business name prints in the brand colour.

**Two cards, side by side, the same height.**
- "Quotation From": business name, address, GSTIN (if any), email, phone.
- "Quotation For": client name, address, GSTIN (if any), email, phone.

**Items table.**
- Columns:
  - #
  - Item & description
  - HSN/SAC (only if GST is on and any line has one)
  - Qty with unit
  - Rate
  - Disc. (only if any line has a discount)
  - GST % (only if GST is on)
  - Amount
- The header is filled with the brand colour and has white text. Rows alternate white and tint.
- Each row prints the item name in 600, then its description in 9 pt with bullets and sub-points.
- Numbers are right-aligned, and amounts always have two decimals.

**After the table.**
- Left:
  - "Total in words".
  - A "Payment details" box, only if the business has a bank account: A/c name, bank, A/c no., IFSC, UPI ID, all as text. There is no QR code.
- Right:
  - The totals: Subtotal, Discount, CGST/SGST or IGST, and cess, each only when not zero, then Round off.
  - A brand-filled band reading **Total (INR)** and the amount.
  - Under the totals: "For <business>", the signature image if there is one, and "Authorised Signatory".

**After that.**
- Notes, if any.
- "Terms and Conditions" (brand heading, numbered).
- One closing line: "For any questions about this quotation, write to <email> or call <phone>." It prints on the last page with content and never gets a page of its own.

**Footer on every page.**
- A thin dashed rule.
- Small labelled columns: Quotation No, Quotation Date, Quotation For.
- "Page X of Y" on the right.
- "Made with WEBILL · webill.wefik.in" centred under them.

**Pages 2 onwards** have no big header. The table, if it continues, starts with its header row repeated.

**Page-break rules.**
- A row's name line never sits alone at the bottom of a page. At least the name and 2 description lines stay together.
- A long description may continue on the next page, where the row repeats its name in muted text with "(continued)".
- The totals, total in words, payment details and signature stay together.
- A term is never split so that one line is left alone.
- A page is never started just for the closing line, the signature or the footer.

### 6. One PDF for every route

- **The functions:**
  - `layoutQuotation(bill, business)` returns pages of positioned text, boxes, lines and images.
  - `quotationPdf(bill, business)` paints that layout with pdf-lib and returns the file.
  - A React component paints the same layout as SVG for the preview.
- **The font files:** loaded only when needed, and measured with the font's own metrics in both painters, so the preview and the file match.
- **Every route uses it:** editor Download, Quotations Download, Dashboard Download, Print (the PDF sent to the printer), WhatsApp and email sharing, merged downloads, and the copy kept in Saved Invoices (`/api/save-pdf`).
- **File name:** `Quotation WFK-QT-26-27-001 - <Client>.pdf`.

### 7. Existing quotations

- They open, preview and download in the new design. Nothing on disk is rewritten until they are saved again.
- An old quotation's `details.dueDate` is read as its valid-till date.
- Its number stays, even if it does not match the new format.

### 8. Privacy of the reference PDF

The user supplied a reference quotation only for its look. This design describes it only in general terms. It is never copied into the project, a test fixture, the build or any public file. The demo and test data use made-up businesses. Screenshots of the new design for the help site use the demo books.

## Constraints

- **Works offline.** It works in the desktop app with no internet and in the team web copy. No outside service is contacted.
- **Fonts:**
  - Inter static TTF (400, 600, 700) from the official Inter release, under the SIL Open Font License, listed in `THIRD_PARTY_NOTICES.md`.
  - Getting the files is a download, which needs the user's OK at build time.
- **File size:** a 3-page quotation without a logo stays under 150 KB.
- **Brand protection:** the "Made with WEBILL" line on every page is covered by the brand tests, checked on the layout's draw list for every page.
- **Repo conventions:**
  - `// v1.10.90 - ` comments in plain language.
  - A CHANGELOG entry under Unreleased.
  - Tests written first and added to `npm run test:unit`.
  - The help pages and their screenshots updated, using `docs-site/scripts/capture-docs-screens.mjs`.

## Left to the builder

- File and module layout, and how the layout engine measures and breaks text.
- How Print sends the PDF to the printer (for example a hidden frame).
- The phone card design for the Quotations screen.
- Where Settings › Quotations sits among the existing tabs.
- Whether the invoice prints "Against quotation <no.>", and where. At minimum the link is stored and shown in the app.

## How we'll know it works

- **A 3-page demo quotation** (12 items, long bulleted descriptions, 14 terms) downloads as a PDF whose text can be selected and searched. Every page has the footer with number and "Page X of Y" and the Made-with line. The table header repeats where the table continues. No row's name sits alone at a page end, and no page is near-empty.
- **The same quotation** downloaded from the editor, the Quotations screen and the Dashboard gives the same layout.
- **Numbering:**
  - Two quotations saved at the same moment get different numbers.
  - A saved quotation's number cannot be changed.
  - Duplicate and convert get new numbers.
  - With the WFK/QT format, the first quotation dated in April 2027 is `WFK/QT/27-28/001`.
- **Search, filters and status:**
  - Search finds a quotation by `26-27/007`, by client and by subject.
  - The status and date filters work.
  - A quotation past its valid-till date shows as Expired.
- **Existing quotations** keep their numbers and data, and open and download in the new design.
