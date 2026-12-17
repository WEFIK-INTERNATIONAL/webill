# WEBILL: team web copy, WEFIK brand and homepage

Date: 17 December 2026. Status: approved by the owner in chat (approach and design); this document writes it down.

## Why

WEFIK wants this billing app in two forms:

1. **WEBILL, free download.** Anyone can install it and use it for free. It must read as a WEFIK product everywhere, and the WEFIK credit must be hard to remove.
2. **WEBILL for the WEFIK team.** A private copy the team uses from any browser for WEFIK's own billing, behind a login.

A public homepage at `webill.wefik.in` presents the product the way a serious SaaS company would. Everything runs on free plans. WEBILL is not sold.

## Facts the design rests on

- **Who owns what.** The code is DiceCodes' "Free GST Billing Software" under the MIT licence (`LICENSE`, `package.json`).
  - WEFIK may rename it, change it, give it away and put it under its own licence.
  - DiceCodes' copyright and MIT notice must stay in every copy. A licence or notices file is enough; it does not have to show on screen.
  - WEFIK owns the WEBILL name, the logo and its own changes. DiceCodes' original stays public, so the real protection is the licence plus a trademark on "WEBILL".
- **How the app stores data.** It keeps its books as JSON files in `data/` under `FGSB_HOME`, and about 100 routes in `server.js` read and write them directly. It also uses file locks, daily backups, a trash folder and edit history on disk. Serverless hosting (Vercel functions) cannot keep those files.
- **Free plans.**
  - Vercel's free (Hobby) plan is for non-commercial personal use only.
  - Cloudflare Pages, Cloudflare Tunnel and Cloudflare Access (up to 50 users) are free and allow business use.
  - Google Cloud's always-free `e2-micro` VM has 1 GB RAM and a 30 GB standard disk, in us-west1, us-central1 or us-east1 only. It needs a billing account (a card), but costs nothing within those limits.
- **How the server is reached today.**
  - It listens on `127.0.0.1` only.
  - It answers only `Host: localhost`: a middleware returns "This app only answers http://localhost".
  - It accepts only localhost `Origin`s.
  - It has no login. The PIN lock is screen-only.
- **Where updates come from.** Installed copies update from `api.github.com/repos/IamRamgarhia/Free-GST-Billing-Software/releases/latest` (`server.js` around lines 2282 and 2611). A rebranded install would turn back into DiceCodes' app at its first update.

## Approaches considered

| Approach | Trade-off | Verdict |
|---|---|---|
| **A. Existing server on a free cloud VM, put online with Cloudflare Tunnel; login inside the server** | Almost no change to billing code; data stays files on the VM's disk; one always-on VM to look after | **Picked** |
| B. Rewrite storage for Supabase and run the API on Vercel or Firebase | Rewrites the core of a 3,400-line server (stock commits, counters, period lock, history, backups); weeks of work with a real risk of breaking billing; Vercel free plan rules out business use | Rejected |
| C. Browser-only storage (static hosting, books in the browser) | Each browser has its own books, so the team cannot share one set | Rejected |

The owner chose a free cloud server for approach A (not an office PC).

## Goals

1. A team web copy at `app.webill.wefik.in` with:
   - a server-checked login;
   - the login ID and password taken from environment variables;
   - sessions;
   - every page and API locked until sign-in;
   - log out.
2. A full rebrand to **WEBILL by WEFIK** of everything a user sees: app, installers, help docs.
3. Updates from a WEFIK-controlled public releases repo.
4. Brand protection: a WEBILL licence, a fixed "Made with WEBILL" line on every printed document, a hidden brand module, and a tamper warning.
5. A premium homepage at `webill.wefik.in` (spec below).

## Non-goals

- Supabase, Firebase or any database.
- Separate user accounts or roles. There is one shared team login, as asked.
- Payments, a native mobile app, or a public sign-up.
- Running the real app or a demo login from the homepage.

## Anti-goals (failure even if it "works")

- Any change that breaks existing billing, stock, numbering or saved data.
- Locking a user out of their own books because a tamper check fired.
- A password, session secret or other secret anywhere in front-end code, `VITE_*` variables, the repo or an API response.
- A homepage that looks like a generic template, or one that is slow on a mid-range phone.

## Design

### 1. Team web copy (online mode in `server.js`)

**Turning it on.** Online mode starts only when `WEBILL_LOGIN_ID`, `WEBILL_PASSWORD` and `WEBILL_PUBLIC_HOST` are all set. With none of them set, the desktop app behaves exactly as today. If only some are set, the server refuses to start and names the missing ones.

**Host and origin checks.** The Host check also accepts `WEBILL_PUBLIC_HOST`. The Origin check also accepts `https://<WEBILL_PUBLIC_HOST>`. The server keeps listening on `127.0.0.1`, and `cloudflared` on the same VM forwards to it.

**Login page.** `GET /login` serves a self-contained page: inline CSS in the WEFIK palette, no outside requests, and a strict CSP. It has an ID field, a password field and a Sign in button, with a WEBILL wordmark.

**Signing in.** `POST /api/auth/login` works as follows:

1. Hash the given ID and password and the configured ones with SHA-256, then compare them with `crypto.timingSafeEqual`.
2. On any failure, return the same message: "Wrong login ID or password".
3. Rate-limit by client IP, taken from `CF-Connecting-IP` because the only way in is the tunnel. After 5 failures in 15 minutes, return 429 with the wait time.
4. On success, create a random 32-byte session token in an in-memory map with a 12-hour expiry.
5. Set the cookie `webill_session` with `HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=43200`.

**Gate.** It runs first in online mode. Only `/login`, `/api/auth/login`, `/api/auth/status` and the favicon are allowed through without a session. Other `/api/*` requests get 401 JSON. Every other path redirects to `/login?next=<path>`, and `next` is accepted only as a same-site path starting with `/`.

**Logging out.** `POST /api/auth/logout` deletes the session, clears the cookie and returns OK. The app then goes to `/login`.

**Status.** `GET /api/auth/status` returns `{ online: bool, signedIn: bool }`. The app uses it to show a **Log out** button in the sidebar footer, in online mode only.

**Features turned off in online mode.** These act on the VM rather than the user's computer, so they return 403 with "Not available in the web copy":

- phone access (the listener does not start);
- control-panel actions (stop, update, open folder);
- the self-update check;
- PDF clipboard.

**Restarts.** Sessions live in memory, so a restart signs everyone out. That is accepted.

**Hosting (setup guide, written as `docs/WEB_COPY_SETUP.md`):**

1. Set up the VM:
   - a GCP `e2-micro` running Debian 12 with a 30 GB standard disk and 2 GB swap (so `vite build` fits in 1 GB RAM);
   - Node 20;
   - the private repo cloned with a read-only deploy key;
   - `npm ci && npm run build`.
2. Run the app as a `systemd` service `webill`. Its environment comes from `/etc/webill.env` (mode 600, root): the three `WEBILL_*` variables and `FGSB_HOME=/var/lib/webill`.
3. Install `cloudflared` as a service and create a tunnel `webill` that sends `app.webill.wefik.in` to `http://localhost:<port>`. The app's port comes from `data/port.txt`, so pin it.
4. Move `wefik.in` DNS to Cloudflare (free plan). Cloudflare imports the existing records; check the main site and email records before switching nameservers.
5. As a recommended extra, create a Cloudflare Access application on `app.webill.wefik.in` that allows the team's emails with a one-time PIN.
6. Backups:
   - The app's daily backup lands on the VM disk.
   - Also set up the in-app Google Drive backup from the web copy. No code change: as on the desktop, the business enters its own Google client ID in Settings, and `https://app.webill.wefik.in` is added to that client's allowed origins.
   - If that cannot work, use a daily `rclone` copy of the backup folder to Google Drive.
7. Updating the team copy is `git pull && npm ci && npm run build && systemctl restart webill`.

### 2. Rebrand to WEBILL by WEFIK

**What changes.** Every user-facing "Free GST Billing Software", "Free GST Billing" and "by DiceCodes" becomes WEBILL or WEFIK. That covers:

- the app UI;
- `index.html` and the manifest;
- the README;
- installers (`install.sh`, `install.ps1`, `installer/`, `release-templates/`);
- `packaging/` (Linux, Mac, Docker, winget) and the workflows;
- the help docs site (`docs-site/`).

**What stays.** Internal identifiers (`FGSB_*` env vars, localStorage keys, the data folder layout) are not renamed, so nothing that stores data moves. Product-facing file and shortcut names change.

**Help docs.** `DOCS_URL` and `TROUBLESHOOTING_URL` move to `https://webill.wefik.in/docs/`. The `docs-site` build is rebranded and published there with the homepage.

**DiceCodes material.** The support page stays, but quiet: no dashboard card, no highlighted button, only a plain "Support WEBILL" link among the other low-key links.

- It shows WEFIK's UPI ID `genious@slc`, with its QR code.
- WEFIK will give the Buy Me a Coffee, Patreon, PayPal and other UPI links later. They live in one list in the brand module, and an empty entry is not shown.
- `SupportNudge` (the dashboard card) and `supporters.json` (DiceCodes' supporter list) are removed.
- The "Work with DiceCodes" section becomes a short "Work with WEFIK" line linking to `https://wefik.in`.
- The brand placeholder "e.g. DiceCodes" becomes neutral.

**Updates.** Update checks, installers and packaging read releases from a public repo, `WEFIK-INTERNATIONAL/webill-releases`. It holds installers only; the source repo stays private. The repo name lives in one constant.

**Release asset names (builder's call, fixed here so code and releases match).** The names are `WEBILL-Windows-Setup.exe` and `WEBILL-Mac.dmg`. They replace `SETUP_NAME` (`src/utils/setupDownload.js`, including the allowed download-URL prefix in `setupAssetFrom()`) and `MAC_DMG_NAME` (`src/utils/installKind.js`). The release checklist names them too.

### 3. Brand protection

- **Licence.**
  - `LICENSE` becomes the WEBILL licence: free to use for any business; no removing or hiding WEBILL or WEFIK branding; no selling; no redistributing changed copies; WEFIK owns WEBILL.
  - DiceCodes' MIT text moves, verbatim, to `THIRD_PARTY_NOTICES.md`, which the licence refers to.
  - Both files ship in every installer and package.
  - The terms bind people WEFIK licenses WEBILL to, not WEFIK itself, so WEFIK's own team copy and changes are outside them (builder's call).
- **Invoice line.** Every invoice and document layout, printed or as PDF, ends with a small grey line: "Made with WEBILL · webill.wefik.in". It has no setting to turn it off. The team copy shows it too.
- **Brand module.** All brand strings (name, maker, URLs, the invoice line) live in one module. Only that chunk is run through `javascript-obfuscator` at build time, so the strings cannot be found with a text search. The rest of the bundle stays normally minified, to avoid a speed and size cost.
- **Tamper warning.** After the app renders, the brand module checks:
  - that its own strings hash to the expected value;
  - that the sidebar credit and the invoice line are in the DOM.

  If either fails, it shows a non-blocking banner: "This copy of WEBILL has been modified. Get the genuine app free at webill.wefik.in." It never blocks use of the books.
- **What the owner should know.** None of this stops a determined person. The licence and a registered "WEBILL" trademark are the enforceable parts.

### 4. Homepage at `webill.wefik.in`

**Where it lives.** A separate static site in `site/` with its own `package.json`: Vite, Lenis and GSAP ScrollTrigger.

It is deployed to Cloudflare Pages (free), connected to the private GitHub repo:

- **Root:** the repo root.
- **Build command:** `npm ci && npm run build:docs && npm --prefix site ci && npm --prefix site run build`, where `build:docs` runs `docs-site/build.mjs`.
- **Output:** `site/dist`.

The `site` build copies the rebranded `docs-site/out/<folder>/` into `site/dist/docs/`. Nothing built is committed. `docs-site` uses `sharp`, which installs prebuilt Linux binaries on Pages. If a Pages build ever fails on it, the fallback is deploying from a computer with `wrangler pages deploy site/dist` (builder's call).

**Sections, in order:**

1. **Nav:** WEBILL logo; Features, How it works, Download, Docs; a prominent **Login** button linking to `https://app.webill.wefik.in/login`.
2. **Hero:** headline, one-line value statement, primary **Download free** button, secondary "See how it works", and a large app screenshot.
3. **Product showcase:** pinned on scroll. Real screens from WEBILL change as you scroll: dashboard, invoice, clients, products, reports.
4. **Feature sections:**
   - billing and GST invoices;
   - quotations and proforma;
   - customers;
   - products and inventory;
   - purchases and expenses;
   - GST returns (GSTR-1/3B, 2B reconciliation);
   - reports.

   Each has a short animated demo, for example an invoice building line by line with totals and GST adding up.
5. **How it works:** three steps (install, add your business, send your first invoice).
6. **Benefits:** works offline, your data stays on your computer, free.
7. **Download:** Windows, Mac and Linux buttons pointing at the releases repo, plus system requirements.
8. **Footer:** © WEFIK, WEBILL licence, notices, docs, contact.

**Screenshots.** They are real, taken from the rebranded app with the existing design seed (`tests/design-seed.mjs`) renamed to a neutral demo business. They are exported as optimised WebP/AVIF with explicit sizes.

**Design tokens.** These start from the owner's palette and are refined for contrast (AA for text):

- Primary `#702BC5`, hover `#6022AD`, active `#501B91`, light `#F3EBFC`;
- Secondary `#9670D5`;
- Background `#F8F7FB`, surface `#FFFFFF`;
- Heading `#21152E`, text `#30263A`, muted `#766C80`.

Other rules:

- One self-hosted variable font (via `@fontsource`), no outside font requests.
- Few shadows, no glassmorphism, at most one subtle gradient.
- An 8 px spacing scale.
- Visible focus rings, and tap targets of at least 44 px.

**Motion.**

- Lenis runs smooth scrolling; GSAP ScrollTrigger runs the reveals and the pinned showcase.
- With `prefers-reduced-motion: reduce`, Lenis is off, scroll animations become plain static content, and pinning is off.
- Animate only transforms and opacity.

**Performance target.** Lighthouse mobile ≥ 90 for performance and ≥ 95 for accessibility. The hero is visible without JavaScript.

## Order of work

1. **Team web copy (part 1).** It is the owner's daily need and changes only `server.js` plus a Log out button.
2. **Rebrand, licence, update channel and brand protection (parts 2 and 3).**
3. **Homepage (part 4).** It needs the rebranded screenshots.

## Checks

- Unit tests (`npm run test:unit`), the build, lint (no new errors), the design check and the smoke suite, as on the last change.
- New tests for online mode:
  - the gate (401 / redirect);
  - wrong and right login;
  - the rate limit;
  - logout;
  - the Host and Origin checks with `WEBILL_PUBLIC_HOST`;
  - desktop mode unchanged when the variables are unset.
- The homepage at 390 px and 1366 px, with reduced motion on, and in Lighthouse.

## Left to the builder

- Exact copy, layout details and animation timings on the homepage, within the rules above.
- How each layout gets the invoice line.
- The obfuscator settings.
- Which files are product-facing for the rebrand.

## Owner's answers

- **Name:** **WEFIK INTERNATIONAL**, website `https://wefik.in`. The contact email is a clearly marked placeholder until the owner gives one.
- **Logo:** a WEBILL wordmark in the primary purple is made as one SVG, plus PNG icon sizes. A designed logo can replace it later by swapping that file.
- **Support page:** WEFIK's own donation links, kept low-key (see "DiceCodes material" above). The UPI ID for now is `genious@slc`.
