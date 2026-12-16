# WEBILL

**WEFIK's billing and quotation system.** GST tax invoices, quotations,
purchases, stock, payments and reports, running on the operator's own computer
with the books in a local data folder.

> **Internal and proprietary.** WEBILL is owned by WEFIK International and is
> licensed for use inside WEFIK. Do not publish this repository, its contents or
> a build of it outside WEFIK. See [`LICENSE`](LICENSE) and
> [`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md).

- Product site and downloads: <https://webill.wefik.in>
- Documentation: <https://webill.wefik.in/docs/>
- Support: <support@wefik.in>

---

## What it does

- **Documents:** tax invoice, quotation, sales order, proforma/estimate, bill of
  supply, composition bill, credit note, debit note and delivery challan.
  CGST+SGST, IGST or UTGST worked out automatically, with HSN/SAC, units,
  discounts, UPI QR, logo, signature and stamp.
- **GST returns:** GSTR-1 and GSTR-3B JSON for the portal, GSTR-2B matching
  against purchases, e-way bill and e-invoice JSON. It does **not** file returns
  and does **not** generate e-invoice IRNs.
- **Payments:** payment recorded while raising the invoice, part payments,
  receipts, a cash book, and bank-statement matching.
- **Stock and purchases:** products with stock, a second unit (Box = 12 Pcs),
  categories, brands, barcodes, serial numbers; purchase bills, purchase orders
  and supplier returns.
- **Reports:** profit and loss, outstanding and ageing, client statements, stock
  value, product performance, TDS/TCS, income tax.
- **Presentation:** 5 invoice layouts, 8 colour schemes, document labels in
  English, Hindi, Tamil, Marathi or Bengali, thermal receipts (58/80 mm), dark
  mode, several businesses with separate books, 23 countries, 20 currencies.

## How it is built

React 19 + Vite 7 for the screens, Express 5 on Node.js 18+ for the local
server, jsPDF + html2canvas for PDFs, tesseract.js for reading bill photos,
qrcode and DOMPurify. **There is no database:** every record is a JSON file
under the app's `data/` folder.

```
server.js           the local server (default port 47371)
src/                the app: App.jsx, brand.js, components/, utils/, store.js
tests/              the browser test suite (smoke.mjs)
scripts/            builds and the unit suite
docs-site/          the documentation site that is published to /docs/
installer/          the Windows Setup (Inno Setup + the C# host)
packaging/          the Linux packages and the Docker image
release-templates/  the release ZIP's launchers and scripts
data/               the books, when run from source (never committed)
```

`src/brand.js` is the single source of truth for every name, URL and storage
prefix. Change identity there, not in components.

## Running it

```bash
npm ci
```

```bash
npm run dev
```

```bash
npm run build && npm start
```

`npm run dev` serves the UI with hot reload against the local server;
`npm start` serves the built app the way a release does. The server listens on
`127.0.0.1:47371` and will scan upwards if that port is taken; the port it
settled on is written to `data/port.txt`.

## Checks before a change ships

```bash
npm run lint
```

```bash
npm run test:unit
```

```bash
npm run build
```

`npm run test:unit` is the full suite (around a hundred scripts). It must come
back with no failures; `npm run lint` must come back with no errors.
`scripts/release-check.mjs` (`npm run release:check`) runs the release gate.

## Deployment

WEBILL is local-first: the server binds to loopback, the books are files in
`data/`, and there is no hosted backend. It does authenticate — its server
checks a session cookie on every `/api` request against accounts in
`data/accounts.json` (`src/utils/userAccounts.js`, `server.js` `/api/auth/*`;
scrypt-hashed passwords, server-side sign-out, per-username rate limiting,
same-origin enforcement on unsafe methods). Sign-in is off until the first
account exists, so a one-person install on one PC is unchanged; until one
exists the server refuses network requests rather than serving the books.

Serving it at `https://webill.wefik.in/` needs a reverse proxy for TLS, the
first admin account created on the machine, and `WEBILL_PUBLIC_HOST` set. Read
[`docs/DEPLOY_ONLINE.md`](docs/DEPLOY_ONLINE.md) before exposing it anywhere —
it gives the order to do it in and what is still not solved.

## Security

Report a suspected vulnerability privately to <support@wefik.in> with
`SECURITY` in the subject. See [`SECURITY.md`](SECURITY.md). Do not open a
public discussion of it anywhere.

## Provenance

WEBILL began as a fork of the MIT-licensed *Free GST Billing Software* by
DiceCodes, and has since been rebranded, redesigned and reworked as WEFIK's own
product. The upstream copyright and permission notice is retained in
[`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md) as that licence requires, and
the upstream release history is kept verbatim in
[`docs/UPSTREAM-CHANGELOG.md`](docs/UPSTREAM-CHANGELOG.md). Neither file is
decoration: removing them would end WEFIK's permission to use that code.

---

© 2026 WEFIK International. All rights reserved.
