# WEBILL by WEFIK: Rebrand and Brand Protection Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the app into **WEBILL by WEFIK** everywhere a person sees it, keep DiceCodes' MIT notice where the licence requires it, and make the WEFIK credit hard to remove. That means:

- a "Made with WEBILL" line on every printed document;
- an obfuscated brand module;
- a non-blocking tamper warning;
- a WEFIK licence;
- updates from WEFIK's own releases repo;
- a quiet support page.

**Architecture:**

- **One standalone module, `src/brand.js`**, holds every brand string and URL. The server (plain Node) and the app (Vite) both import it, and the release ZIP ships it.
- **Printed documents** get the line in two ways:
  - `<MadeWithLine>` in `InvoicePreview` covers every invoice, whether printed or turned into a PDF from its canvas;
  - `stampMadeWith(doc)` covers every document drawn directly with jsPDF.
- **The build** puts `brand.js` and `brandCheck.js` in their own chunk, and only that chunk is obfuscated.
- **The rename itself** is a map applied to product-facing text and file names. Internal identifiers stay as they are.

**Tech Stack:** React 19 + Vite 7 (existing), Express 5 server, `node:test`, `javascript-obfuscator` (new devDependency, build-time only), `sharp` (existing, icons).

**Spec:** `docs/superpowers/specs/2026-12-17-webill-web-and-brand-design.md`, sections 2 and 3, plus "Owner's answers".

## Global Constraints

- **Names, copied from the spec and the owner's answers:**
  - product **WEBILL**;
  - maker **WEFIK** (short) or **WEFIK INTERNATIONAL** (legal);
  - maker site `https://wefik.in`;
  - product site `https://webill.wefik.in`;
  - docs `https://webill.wefik.in/docs/`;
  - releases repo `WEFIK-INTERNATIONAL/webill-releases`.
- **Invoice line, exact text:** `Made with WEBILL · webill.wefik.in`. It has no setting to hide it.
- **Support:**
  - UPI ID `genious@slc`, payee name `WEFIK INTERNATIONAL`.
  - Buy Me a Coffee, Patreon and PayPal links start empty and are not shown while empty.
  - Kept low-key: no dashboard card, no pop-up, no highlighted menu item.
- **Contact email:** an empty `CONTACT_EMAIL`. Wherever DiceCodes' email was shown, show the `https://wefik.in` link instead. Never invent an address.
- **Release asset names:** `WEBILL-Windows-Setup.exe`, `WEBILL-Mac.dmg`, `WEBILL-Linux-x86_64.AppImage`, `WEBILL.zip` (top folder `WEBILL`).
- **Internal identifiers are not renamed:**
  - `FGSB_*` environment variables, `freegstbill_*` and `gst_*` storage keys;
  - the `data/` layout, API routes and CSS classes;
  - test fixtures, where "DiceCodes" is just a sample product or seller name;
  - old CHANGELOG entries.
- **DiceCodes stays only where required:** in `THIRD_PARTY_NOTICES.md` (their MIT text, verbatim) and in code comments.
- **Comments:** `// v1.10.90 - ...`, in plain language.
- **Changelog:** entries go under the existing Unreleased (v1.10.90) heading.
- **Desktop behaviour is otherwise unchanged:** the books, numbering and stock are untouched.

## Review Focus

1. **A printed or PDF document of any kind shows the line exactly once per page and never covers content:** tax invoice (A4/A5/thermal), quotation, receipt voucher, purchase order, debit note, statements, income-tax summary. *Task 3: `stampMadeWith` puts it on every page in the bottom margin; static guard `every jsPDF document is stamped`; browser check.*
2. **A user with existing books (the DiceCodes app's data folder, or a restored backup) opens WEBILL and everything is there.** No storage key, folder or data file name changed. *Task 4 test `no internal identifier renamed`.*
3. **The tamper check never blocks or breaks the app:** offline, with no invoice open, with a business logo as the sidebar brand. *Task 1 test `check passes on an intact page and on pages without an invoice`.*
4. **An installed copy looks for updates only at WEFIK's releases repo and accepts only its asset names.** A DiceCodes download URL is refused. *Task 4 test `updates come from WEFIK only`.*
5. **Every package (ZIP, Windows Setup, Linux, Mac, Docker) ships `LICENSE` and `THIRD_PARTY_NOTICES.md`.** *Task 2 test `release ZIP ships both`; Task 6 step 5.*

---

### Task 1: `src/brand.js`, the tamper check, and the obfuscated chunk

**Files:**
- Create: `src/brand.js`, `src/utils/brandCheck.js`, `scripts/brand-test.mjs` (`node:test`)
- Modify:
  - `vite.config.js` (`manualChunks`: `src/brand.js` and `src/utils/brandCheck.js` go to chunk `brand`; add a plugin that runs `javascript-obfuscator` on that chunk in `generateBundle`);
  - `package.json` (devDependency `javascript-obfuscator`; test added to `test:unit`);
  - `scripts/build-release-zip.mjs` (copy `src/brand.js` to `_system/src/brand.js`);
  - `src/App.jsx` (mount `BrandWarning`).

**Interfaces:**
- **Produces, from `src/brand.js`** (plain constants, no imports):
  - `PRODUCT = 'WEBILL'`, `MAKER = 'WEFIK'`, `MAKER_LEGAL = 'WEFIK INTERNATIONAL'`
  - `MAKER_SITE = 'https://wefik.in'`, `PRODUCT_SITE = 'https://webill.wefik.in'`, `DOCS_URL = 'https://webill.wefik.in/docs/'`
  - `RELEASES_REPO = 'WEFIK-INTERNATIONAL/webill-releases'`, `RELEASES_URL = 'https://github.com/WEFIK-INTERNATIONAL/webill-releases/releases'`
  - `INVOICE_LINE = 'Made with WEBILL · webill.wefik.in'`
  - `CONTACT_EMAIL = ''`
  - `SUPPORT = { upiId: 'genious@slc', upiName: 'WEFIK INTERNATIONAL', links: [{ label: 'Buy Me a Coffee', url: '' }, { label: 'Patreon', url: '' }, { label: 'PayPal', url: '' }] }`
  - `brandFingerprint(): string`: an FNV-1a 32-bit hex of `[PRODUCT, MAKER, MAKER_LEGAL, PRODUCT_SITE, INVOICE_LINE].join('|')`.
- **Produces, from `src/utils/brandCheck.js`:**
  - `EXPECTED_FINGERPRINT`, a hard-coded hex equal to `brandFingerprint()` today;
  - `brandProblems(doc = document): string[]`, which is empty when intact. A problem is:
    - a fingerprint mismatch;
    - no `[data-webill-credit]` element whose text includes `WEFIK`;
    - an `#invoice-preview` with no `[data-webill-line]` inside it whose text equals `INVOICE_LINE`.
  - `BrandWarning()`, a React component (in `src/components/BrandWarning.jsx`, importing `brandProblems`). It runs `brandProblems` 2 s after mount and then every 60 s. When the list is non-empty it shows a fixed, dismissible banner (`role="status"`): "This copy of WEBILL has been changed. Get the genuine app free at webill.wefik.in." Dismissing hides it until the next reload. It never blocks input.

- [ ] **Step 1: Write the failing tests in `scripts/brand-test.mjs`**

```js
test('brand constants are the owner\'s', () => {
  assert.equal(PRODUCT, 'WEBILL'); assert.equal(MAKER_LEGAL, 'WEFIK INTERNATIONAL');
  assert.equal(INVOICE_LINE, 'Made with WEBILL · webill.wefik.in');
  assert.equal(SUPPORT.upiId, 'genious@slc'); assert.equal(CONTACT_EMAIL, '');
  assert.equal(RELEASES_REPO, 'WEFIK-INTERNATIONAL/webill-releases');
});
test('fingerprint matches the expected value', () => { assert.equal(brandFingerprint(), EXPECTED_FINGERPRINT); });
test('check passes on an intact page and on pages without an invoice', () => {
  // tiny fake document: querySelector / querySelectorAll over a list of { sel, text, inside }
  assert.deepEqual(brandProblems(fakeDoc({ credit: 'by WEFIK' })), []);
  assert.deepEqual(brandProblems(fakeDoc({ credit: 'by WEFIK', invoice: true, line: INVOICE_LINE })), []);
});
test('check reports a removed credit and a removed invoice line', () => {
  assert.equal(brandProblems(fakeDoc({})).length, 1);
  assert.equal(brandProblems(fakeDoc({ credit: 'by WEFIK', invoice: true })).length, 1);
  assert.equal(brandProblems(fakeDoc({ credit: 'by WEFIK', invoice: true, line: 'Made with X' })).length, 1);
});
```

- [ ] **Step 2: Run them to see them fail**

Run: `node --test scripts/brand-test.mjs`
Expected: FAIL, module not found.

- [ ] **Step 3: Implement `src/brand.js` and `src/utils/brandCheck.js`.** `brandProblems` uses only `querySelector`/`querySelectorAll`/`textContent`, so the fake document works.

- [ ] **Step 4: Run them to see them pass**

Run: `node --test scripts/brand-test.mjs`
Expected: all pass.

- [ ] **Step 5: Obfuscated chunk**

1. Run `npm i -D javascript-obfuscator`.
2. In `vite.config.js`, add the `manualChunks` entry and a plugin `{ name: 'webill-brand-obfuscate', apply: 'build', generateBundle(_, bundle) { … } }`. For chunks whose `name === 'brand'`, it replaces `code` with `JavaScriptObfuscator.obfuscate(code, { stringArray: true, stringArrayEncoding: ['base64'], stringArrayThreshold: 1, compact: true }).getObfuscatedCode()`.
3. Mount `<BrandWarning />` in `App.jsx` next to `<WeeklyAsk>` (which Task 5 removes).

- [ ] **Step 6: Check the build**

Run: `npm run build && ls dist/assets | grep '^brand-' && ! grep -rl "Made with WEBILL" dist/assets`
Expected:
- the build succeeds;
- a `brand-*.js` file exists;
- the plain invoice line appears in **no** built file (it is only in the obfuscated string array).

- [ ] **Step 7: Commit**

```bash
git add src/brand.js src/utils/brandCheck.js src/components/BrandWarning.jsx scripts/brand-test.mjs vite.config.js package.json package-lock.json scripts/build-release-zip.mjs src/App.jsx
git commit -m "Brand: WEBILL brand module, tamper warning, obfuscated brand chunk"
```

### Task 2: Licence, notices, package details

**Files:**
- Create: `THIRD_PARTY_NOTICES.md`. It says what WEBILL is based on, then gives DiceCodes' `LICENSE` text **verbatim**, copied from the current `LICENSE`.
- Modify:
  - `LICENSE`: the WEBILL licence, below;
  - `package.json`: `name` → `webill`, `description`, `author` → `WEFIK INTERNATIONAL`, `license` → `SEE LICENSE IN LICENSE`, `repository` → `https://github.com/WEFIK-INTERNATIONAL/webill-releases`, keywords without `diceCodes`;
  - `scripts/build-release-zip.mjs`: add `'THIRD_PARTY_NOTICES.md'` to the root files list, next to `'LICENSE'`;
  - `scripts/brand-test.mjs`.

**`LICENSE` must say, in plain words:**

- WEBILL is the property of WEFIK INTERNATIONAL, and "WEBILL" and the WEFIK name are WEFIK's.
- Anyone may download, install and use WEBILL free of charge, for any business.
- You may not:
  - remove, hide or change the WEBILL or WEFIK names, logos, credits or the line printed on documents;
  - sell WEBILL or charge for it;
  - redistribute changed copies, or publish it under another name.
- These terms bind the people WEFIK licenses WEBILL to, not WEFIK.
- WEBILL includes software by DiceCodes under the MIT licence; its notice is in `THIRD_PARTY_NOTICES.md`, which must be kept with every copy.
- It comes with no warranty (as-is wording).

- [ ] **Step 1: Write the failing tests** (add to `scripts/brand-test.mjs`):
  - `THIRD_PARTY_NOTICES.md contains DiceCodes' MIT text verbatim`: the original text is stored in the test as a fixed string, copied from the current `LICENSE` before it is edited.
  - `LICENSE names WEFIK INTERNATIONAL and points to the notices`.
  - `release ZIP ships both`: read `build-release-zip.mjs` and assert that its root list contains both file names.
- [ ] **Step 2: Run them; FAIL.**
- [ ] **Step 3: Write the two files and the `package.json` and `build-release-zip.mjs` changes.**
- [ ] **Step 4: Run them; PASS.**
- [ ] **Step 5: Commit** with the message "Brand: WEBILL licence, DiceCodes MIT notice kept in THIRD_PARTY_NOTICES".

### Task 3: "Made with WEBILL" on every printed document

**Files:**
- Create: `src/utils/madeWith.js`, which exports:
  - `stampMadeWith(doc, { fontSize = 7 } = {}): void`. For each page (`doc.getNumberOfPages()`; `doc.setPage(i)`), it writes `INVOICE_LINE` centred, grey `#94a3b8`, 4 mm above the bottom edge (`doc.internal.pageSize.getHeight() - 4`). It saves and restores the font size and colour.
  - `madeWithHtml(): string`: `<div data-webill-line style="…">Made with WEBILL · webill.wefik.in</div>` for HTML print windows.
- Create: `src/components/MadeWithLine.jsx`, a small grey centred line with `data-webill-line`. Its text comes from `INVOICE_LINE`.
- Modify:
  - `src/components/InvoicePreview.jsx`: `<MadeWithLine />` as the last child of **both** root containers (thermal, near line 824; page layout, near line 1328);
  - each direct jsPDF document, calling `stampMadeWith(doc)` just before `doc.save(...)` / `doc.output(...)`:
    - `src/components/PurchaseOrders.jsx`;
    - `src/components/DebitNotes.jsx`;
    - `src/components/SupplierStatement.jsx`;
    - `src/components/ClientsView.jsx` (both documents);
    - `src/components/IncomeTax.jsx`;
    - `src/components/Dashboard.jsx`;
    - `src/components/PurchaseBills.jsx`;
  - `src/components/ReceiptVoucher.jsx`: `madeWithHtml()` before `<script>window.print()`.
  - **Not stamped twice:** `InvoiceGenerator.jsx`, `utils/billPdf.js` and `PrintSettings.jsx` make PDFs from the `InvoicePreview` canvas, which already carries the line.
- Test: `scripts/brand-test.mjs`

- [ ] **Step 1: Write the failing tests:**
  - `stampMadeWith writes the line once on every page`: a fake jsPDF with 3 pages recording `text()` calls. Assert 3 calls with `INVOICE_LINE`, each with y = height − 4.
  - `every jsPDF document is stamped`: for every file under `src/` containing `new jsPDF(`, except the three canvas makers, assert the file also contains `stampMadeWith(`.
  - `invoice preview carries the line in both layouts`: `InvoicePreview.jsx` contains `<MadeWithLine />` exactly twice.
  - `receipt print carries the line`: `ReceiptVoucher.jsx` contains `madeWithHtml()`.
- [ ] **Step 2: Run them; FAIL.**
- [ ] **Step 3: Implement as listed.**
- [ ] **Step 4: Run them; PASS. Then the browser check:**
  1. `npm run build`.
  2. Open the app with demo books.
  3. Print-preview a tax invoice (A4), a thermal bill and a purchase order PDF.
  4. Expected: the line appears once, at the bottom, overlapping nothing.
- [ ] **Step 5: Commit** with the message "Brand: Made with WEBILL on every printed document".

### Task 4: App, server and update channel rebrand

**Files:**
- Modify, for product-facing strings only:
  - `src/App.jsx` (loading screen, "Needs a Quick Start", sidebar title `WEBILL` and subtitle `by WEFIK` with `data-webill-credit`, mobile top bar, window name fallback, release links → `RELEASES_URL`);
  - `src/index.html` and the root `index.html` (title, meta, og, JSON-LD: author WEFIK INTERNATIONAL, url `PRODUCT_SITE`);
  - `vite.config.js` (manifest `name: 'WEBILL'`, `short_name: 'WEBILL'`, description);
  - `public/favicon.svg`: the purple W mark. Square `#702BC5`, rx 14, white bold "W". Then `npm run icons`;
  - `src/utils.js` (`DOCS_URL` from brand) and `src/utils/errorReport.js` (`TROUBLESHOOTING_URL` = `${DOCS_URL}troubleshooting.html`);
  - `src/components/AppFooter.jsx` ("WEBILL vX · by WEFIK · About", link `MAKER_SITE`, `data-webill-credit`);
  - `WelcomeGuide.jsx`, `AppLock.jsx`, `UpdateOverlay.jsx`, `SettingsView.jsx` (backup message), `store.js` (2 messages), `SafePrivateNote.jsx` ("Download only from webill.wefik.in"), `StockFields.jsx` (placeholder "e.g. Cello"), `WhatsNew.jsx` (`REPO` → `RELEASES_URL`), `WhatsNewSlides.jsx`, `WelcomeCard.jsx`, `pairPage.js` titles, `selfSignedCert.js` (certificate O/CN text only), `prefsMirror.js`, `updateNotice.js`, `public/boot-guard.js`, `public/sw-reload.js`;
  - `server.js`: log lines, error texts, the two update checks → `https://api.github.com/repos/${RELEASES_REPO}/releases/latest`;
  - `src/utils/setupDownload.js`: `SETUP_NAME = 'WEBILL-Windows-Setup.exe'`, allowed prefix `https://github.com/${RELEASES_REPO}/releases/download/`;
  - `src/utils/installKind.js`: `MAC_DMG_NAME = 'WEBILL-Mac.dmg'`, and the URL from `RELEASES_REPO`.
- Tests: the existing tests that assert these strings (find them with `grep -rl "Free GST Billing\|Free-GST-Billing\|IamRamgarhia" scripts`). Update only the assertions on product-facing strings and names, never fixture data.

**Interfaces:**
- **Consumes:** `src/brand.js` (Task 1).

- [ ] **Step 1: Write the failing tests** (add to `scripts/brand-test.mjs`):
  - `no product-facing DiceCodes or Free GST Billing left`: grep `src/**/*.{js,jsx,html}`, `server.js`, `index.html`, `public/*.js` and `vite.config.js` for `/Free GST Billing|Free-GST-Billing|DiceCodes|dicecodes\.com|IamRamgarhia/`. Ignore comment lines (`//`, `*`, `{/*`) and `src/utils/helpIndex.json` (generated from the docs in Task 7). Expect zero hits.
  - `no internal identifier renamed`: these strings are still present: `freegstbill_onboarded` in `src/App.jsx`, `FGSB_HOME` in `src/utils/appHome.js`, `'api-cache'` in `vite.config.js`.
  - `updates come from WEFIK only`:
    - `allowedDownloadUrl('https://github.com/WEFIK-INTERNATIONAL/webill-releases/releases/download/v1.10.90/WEBILL-Windows-Setup.exe')` is true;
    - the same with `IamRamgarhia/Free-GST-Billing-Software` is false;
    - `SETUP_NAME === 'WEBILL-Windows-Setup.exe'`;
    - `MAC_DMG_NAME === 'WEBILL-Mac.dmg'`.
- [ ] **Step 2: Run them; FAIL** (lists the hits).
- [ ] **Step 3: Make the changes. Then run `npm run test:unit` and fix the assertions it shows on renamed strings.**
- [ ] **Step 4: Check:**
  - `node --test scripts/brand-test.mjs && npm run test:unit && npm run lint && npm run build`
  - Expected: all pass, and lint has 0 errors.
- [ ] **Step 5: Commit** with the message "Brand: WEBILL by WEFIK in the app and server; updates from WEFIK's releases".

### Task 5: A quiet About page instead of the DiceCodes support asks

**Files:**
- Modify:
  - `src/components/SupportView.jsx`: rewrite as **About WEBILL**:
    - an About card ("WEBILL is made by WEFIK INTERNATIONAL. Free to use, no ads, no account; your books stay on your computer.", link `MAKER_SITE`);
    - the existing `WhatsNew`, `ProblemLog` and `SafePrivateSection`;
    - last, a plain **Support WEBILL** section: UPI ID with copy, a 160 px QR from `upi://pay?pa=genious@slc&pn=WEFIK%20INTERNATIONAL&cu=INR`, and a link for each non-empty `SUPPORT.links` entry;
    - no amounts, no supporter list, no services list, no GitHub star.
  - `src/App.jsx`: menu item `support` → label "About", `Info` icon, class `nav-btn` (not `nav-btn-support`). Remove `<WeeklyAsk>`.
  - `src/components/Dashboard.jsx` and `src/components/WelcomeCard.jsx`: remove `SupportNudge`.
  - `WhatsNewSlides.jsx` and `ScreenNews.jsx`: drop support/star asks.
  - `src/utils/listPrefs.js` and `src/utils/prefsMirror.js`: drop the support card entry.
  - `src/utils/howTo.js`: "How do I report a problem?" stays and points to the About page.
- Delete:
  - `src/components/SupportNudge.jsx`, `WeeklyAsk.jsx`, `SupportersList.jsx`, `useSupporters.js`;
  - `src/utils/weeklyAsk.js`, `src/utils/supporters.js`;
  - `supporters.json`, `scripts/add-supporter.mjs`.
  - Then fix the tests that imported them (`scripts/happy-moments-test.mjs`, `scripts/tax-test.mjs`, `scripts/upgrade-check.mjs`): drop only the support-specific cases.

- [ ] **Step 1: Write the failing tests** (`scripts/brand-test.mjs`):
  - `support is quiet`:
    - no file under `src/` imports `SupportNudge`, `WeeklyAsk` or `supporters`;
    - `App.jsx` has no `nav-btn-support`;
    - `SupportView.jsx` contains `SUPPORT.upiId` and no `princeramgarhiaa`.
- [ ] **Step 2: FAIL. Step 3: implement. Step 4: run the unit suite, lint and build; PASS.**
- [ ] **Step 5: Check in the browser:** the About page shows the WEFIK text and a small Support section; no card on the Dashboard; nothing pops up.
- [ ] **Step 6: Commit** with the message "Brand: quiet About page with WEFIK's support details; DiceCodes asks removed".

### Task 6: Installers, packaging, release templates, install scripts

**Files:** `installer/` (rename `free-gst-billing.iss` → `webill.iss`; AppName `WEBILL`, AppPublisher `WEFIK INTERNATIONAL`, a **new AppId GUID**, OutputBaseFilename `WEBILL-Windows-Setup`, default books folder `{userdocs}\WEBILL`), `release-templates/` (rename the 3 launchers to `WEBILL - WINDOWS.hta`, `WEBILL - MAC.command`, `WEBILL - LINUX.sh`; texts in `READ ME FIRST.txt` and `_system-scripts/*`; shortcut name `WEBILL.lnk`), `packaging/linux` (`free-gst-billing` → `webill`, `.desktop` Name=WEBILL), `packaging/mac` (`WEBILL.app`), `packaging/docker` (image `ghcr.io/wefik-international/webill`, labels), `packaging/winget` (id `WEFIK.WEBILL`, publisher WEFIK INTERNATIONAL, URLs to the releases repo), `install.sh`, `install.ps1` (download URLs → `RELEASES_REPO`, names), `scripts/build-*.mjs`, `scripts/build-mac-app.sh`, `scripts/winget-manifest.mjs`, `scripts/release-check.mjs`, `.github/workflows/*.yml`, and the packaging tests that assert these names.

**Name map** (apply to product-facing names; keep internal ones per Global Constraints):

| Old | New |
|---|---|
| `Free GST Billing Software`, `Free GST Billing` | `WEBILL` |
| `Free-GST-Billing-Software` (repo) | `webill-releases` (owner `WEFIK-INTERNATIONAL`) |
| `Free-GST-Billing` (folder / zip / asset prefix) | `WEBILL` |
| `free-gst-billing` (package / binary / desktop id) | `webill` |
| `DiceCodes` (publisher) | `WEFIK INTERNATIONAL` |
| `dicecodes.com/free-gst-software-documentation/` | `webill.wefik.in/docs/` |
| `Contact@dicecodes.com` | link to `https://wefik.in` |

- [ ] **Step 1: Write the failing test** (`scripts/brand-test.mjs`) `packaging uses WEBILL names`: zero hits of the old-name regex from Task 4 under `installer/`, `release-templates/`, `packaging/`, `install.sh`, `install.ps1`, `scripts/build-*.mjs`, `scripts/winget-manifest.mjs` and `.github/workflows/`, ignoring comment lines and `old-installs.mjs`. `old-installs.mjs` may keep old names only to find and clean up an earlier install.
- [ ] **Step 2: FAIL. Step 3: rename** (`git mv` for files) **and edit.**
- [ ] **Step 4: Run** `npm run test:unit` (it includes `installer-test`, `linux-packaging-test` and `mac-app-test`; update their name assertions) **and** `npm run lint`. **PASS.**
- [ ] **Step 5: Run** `node scripts/build-release-zip.mjs --no-zip` **and check** that the staged folder is named `WEBILL` and contains `LICENSE`, `THIRD_PARTY_NOTICES.md`, `_system/src/brand.js` and `_system/src/utils/webLogin.js`.
- [ ] **Step 6: Commit** with the message "Brand: WEBILL names for installers, packages and release files".

### Task 7: Docs site, README, SECURITY, changelog

**Files:**
- Modify:
  - `docs-site/site.mjs`: name `WEBILL`, folder `docs`, url `https://webill.wefik.in/docs/`, publisher WEFIK INTERNATIONAL;
  - `docs-site/pages/*.mjs` and `docs-site/sections.mjs`: product-facing text by the Task 6 map; the about/support pages describe WEFIK and the quiet support;
  - `scripts/build-help-index.mjs`, then regenerate `src/utils/helpIndex.json` with `npm run help:index`;
  - `README.md` and `SECURITY.md`: WEBILL by WEFIK, downloads from the releases repo, licence section → `LICENSE` + `THIRD_PARTY_NOTICES.md`;
  - `CHANGELOG.md`: one `### Changed` entry under Unreleased that summarises the rebrand, licence, printed line, About page and update source.

- [ ] **Step 1: Write the failing test** `docs use WEBILL names`: the old-name regex over `docs-site/` and `README.md`, plus `helpIndex.json`. Expect zero hits.
- [ ] **Step 2: FAIL. Step 3: edit, then run `npm run help:index` and `node docs-site/build.mjs`.**
- [ ] **Step 4: Run** `node --test scripts/brand-test.mjs && npm run test:unit && npm run lint && npm run build`. **PASS**, and `docs-site/out/docs/index.html` exists.
- [ ] **Step 5: Commit** with the message "Brand: WEBILL docs, README and changelog".
