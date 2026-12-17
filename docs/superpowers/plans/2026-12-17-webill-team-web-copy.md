# WEBILL Team Web Copy Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let the WEFIK team use the existing app from any browser at `app.webill.wefik.in`. The app runs on a free cloud VM behind Cloudflare Tunnel, with a server-checked login.

**Architecture:**

- **New module:** a pure module, `src/utils/webLogin.js`, holds:
  - reading the config;
  - checking credentials;
  - sessions;
  - the per-address wrong-try limiter;
  - the gate middleware;
  - the login page HTML.
- **Wiring:** `server.js` adds this module only when the three `WEBILL_*` environment variables are set. Otherwise the desktop app is byte-for-byte the same in behaviour.
- **Front end:** it asks `/api/auth/status`. In the web copy it shows Log out and hides the parts that act on the server's own computer.

**Tech Stack:** Node ≥ 18, Express 5, `node:crypto`, `node:test`, React 19 + Vite (existing). No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-17-webill-web-and-brand-design.md` (section 1, "Team web copy").

## Global Constraints

- **Turning it on:** online mode is on only when `WEBILL_LOGIN_ID`, `WEBILL_PASSWORD` and `WEBILL_PUBLIC_HOST` are all set.
  - None set: the desktop app behaves exactly as today.
  - Some set: the server refuses to start and names the missing ones.
- **Password length:** `WEBILL_PASSWORD` must be at least 12 characters, or the server refuses to start.
- **Host format:** `WEBILL_PUBLIC_HOST` is a bare host name: no scheme, no port, no path.
- **Where the server listens:** it keeps listening on `127.0.0.1` only. Cloudflare Tunnel on the same VM forwards to it.
- **Cookie:** `__Host-webill_session=<token>; Path=/; Max-Age=43200; HttpOnly; Secure; SameSite=Strict`.
  - The token is 32 random bytes in base64url. Only its SHA-256 is kept, in memory.
  - Each signed-in request pushes the expiry 12 hours from now and re-sends the cookie.
- **Wrong tries:** 5 wrong in a row from one address means waiting 15 minutes. The address is `CF-Connecting-IP`, or else the socket address.
- **Fixed copy:**
  - wrong credentials: "Wrong login ID or password"
  - refused feature: "Not available in the web copy" (403, `code: 'web-copy'`)
  - signed out: 401 with `code: 'signed-out'`, error "Your session ended. Sign in again."
- **Secrets:** they never appear in front-end code, `VITE_*` variables, the repo or any response.
- **Comments:** new and changed code carries a plain-language comment `// v1.10.90 - ...`, as the codebase does.
- **Changelog:** entries go under `## [Unreleased] - planned for Saturday 19 December 2026 (v1.10.90)` in `CHANGELOG.md`.

## Review Focus

1. **Desktop install with no `WEBILL_*` variables** behaves exactly as before: no login, localhost only. *Task 2, test `desktop mode is unchanged`.*
2. **A crafted `next` after sign-in** (`//evil.example`, `/\evil.example`, `https://evil.example`, `%2F%2Fevil.example`) lands on `/`. *Task 1 `safeNext` and Task 2 `next cannot leave the site`.*
3. **Logging out on a shared computer** leaves no business data readable in that browser. The logout response sends `Clear-Site-Data: "cache", "storage"`, and the app also deletes the `api-cache` cache (Safari). *Task 2 `logout ends the session and clears the browser`; Task 3 step.*
4. **An idle login expiring, or a server restart, while a page is open** sends the user to `/login?next=<that page>`, and back to it after signing in, not to a broken screen. *Task 1 `gate redirects with next`; Task 3 store step.*
5. **A mistyped or partial config** (a missing variable, a short password, a host written as `https://app.webill.wefik.in`) makes the server refuse to start with a sentence naming the problem. *Task 1 `readWebLoginConfig` tests; Task 2 `bad config refuses to start`.*

---

### Task 1: `src/utils/webLogin.js`, the login module

**Files:**
- Create: `src/utils/webLogin.js`
- Test: `scripts/web-login-test.mjs` (`node:test`)
- Modify: `package.json` (add `scripts/web-login-test.mjs` to the `node --test` list at the end of `test:unit`)

**Interfaces:**
- **Consumes:** from `src/utils/phoneAccess.js`:
  - `newToken(): string`
  - `hashToken(token): string`
  - `readCookie(header, name): string`
  - `createTryLimiter({ max, waitMs, maxWaitMs, now })` → `{ wait(): seconds, fail(): triesLeft, reset() }`
- **Produces:**
  - `SESSION_COOKIE = '__Host-webill_session'`
  - `SESSION_MS = 12 * 60 * 60 * 1000`
  - `readWebLoginConfig(env = process.env)` → `null | { loginId, password, publicHost }`. Throws `Error` with a user-facing message for a partial or invalid config.
  - `credentialsMatch(cfg, loginId, password): boolean`
  - `createSessions({ ttlMs = SESSION_MS, now = Date.now } = {})` → `{ create(): token, touch(token): boolean, drop(token): void }`
    - `touch` returns false for an unknown or expired token. For a live one it extends the expiry by `ttlMs` from now and returns true.
  - `createLoginLimiter({ now = Date.now } = {})` → `{ wait(ip): seconds, fail(ip): triesLeft, reset(ip) }`. This is a per-address `createTryLimiter({ max: 5, waitMs: 15 * 60 * 1000, maxWaitMs: 15 * 60 * 1000, now })`. The map is cleared when it passes 10,000 addresses (`// ponytail:` comment).
  - `clientIp(req): string`: `cf-connecting-ip` header, or else `req.socket.remoteAddress`.
  - `safeNext(next): string`: the path when it starts with a single `/`, not `//` and not `/\`, and is at most 500 characters; otherwise `'/'`.
  - `sessionCookie(token): string` and `clearedSessionCookie(): string` (the same attributes with `Max-Age=0`).
  - `isOffInWebCopy(req): boolean`
  - `createWebLoginGate({ sessions }): (req, res, next) => void`
  - `loginPageHtml({ error = '', wait = 0, next = '/' }): string` and `LOGIN_PAGE_CSP: string`

- [ ] **Step 1: Write the failing tests in `scripts/web-login-test.mjs`**

```js
test('readWebLoginConfig: none set is desktop mode', () => {
  assert.equal(readWebLoginConfig({}), null);
});
test('readWebLoginConfig: a partial config names what is missing', () => {
  assert.throws(() => readWebLoginConfig({ WEBILL_LOGIN_ID: 'team' }), /WEBILL_PASSWORD.*WEBILL_PUBLIC_HOST/);
});
test('readWebLoginConfig: short password refused', () => {
  assert.throws(() => readWebLoginConfig({ WEBILL_LOGIN_ID: 'team', WEBILL_PASSWORD: 'short', WEBILL_PUBLIC_HOST: 'app.webill.wefik.in' }), /12 characters/);
});
test('readWebLoginConfig: host with scheme, port or path refused', () => {
  for (const h of ['https://app.webill.wefik.in', 'app.webill.wefik.in:443', 'app.webill.wefik.in/x']) {
    assert.throws(() => readWebLoginConfig({ WEBILL_LOGIN_ID: 'team', WEBILL_PASSWORD: 'long-enough-pass', WEBILL_PUBLIC_HOST: h }), /WEBILL_PUBLIC_HOST/);
  }
});
test('readWebLoginConfig: full config, host lower-cased', () => {
  assert.deepEqual(readWebLoginConfig({ WEBILL_LOGIN_ID: 'team', WEBILL_PASSWORD: 'long-enough-pass', WEBILL_PUBLIC_HOST: 'App.Webill.Wefik.in' }),
    { loginId: 'team', password: 'long-enough-pass', publicHost: 'app.webill.wefik.in' });
});
test('credentialsMatch: exact ID and password only', () => {
  const cfg = { loginId: 'team', password: 'long-enough-pass' };
  assert.equal(credentialsMatch(cfg, 'team', 'long-enough-pass'), true);
  assert.equal(credentialsMatch(cfg, 'team', 'long-enough-pas'), false);
  assert.equal(credentialsMatch(cfg, 'Team', 'long-enough-pass'), false);
  assert.equal(credentialsMatch(cfg, undefined, undefined), false);
});
test('sessions: create, touch extends, expire, drop', () => {
  let t = 0; const s = createSessions({ ttlMs: 1000, now: () => t });
  const tok = s.create();
  t = 900; assert.equal(s.touch(tok), true);   // now valid until 1900
  t = 1800; assert.equal(s.touch(tok), true);
  t = 2801; assert.equal(s.touch(tok), false); // idle > ttl
  const tok2 = s.create(); s.drop(tok2); assert.equal(s.touch(tok2), false);
  assert.equal(s.touch(''), false);
});
test('login limiter: 5 wrong from one address waits 15 minutes, others unaffected', () => {
  let t = 0; const l = createLoginLimiter({ now: () => t });
  for (let i = 0; i < 5; i++) l.fail('1.1.1.1');
  assert.equal(l.wait('1.1.1.1'), 900);
  assert.equal(l.wait('2.2.2.2'), 0);
  t = 900_000; assert.equal(l.wait('1.1.1.1'), 0);
});
test('safeNext keeps same-site paths only', () => {
  assert.equal(safeNext('/settings?tab=x'), '/settings?tab=x');
  for (const bad of ['//evil.example', '/\\evil.example', 'https://evil.example', '', undefined, 'x', '/' + 'a'.repeat(600)]) assert.equal(safeNext(bad), '/');
});
test('isOffInWebCopy: server-computer actions only', () => {
  const r = (method, path) => ({ method, path });
  for (const [m, p] of [['GET', '/api/check-update'], ['POST', '/api/control-panel/restart'], ['GET', '/api/control-panel/status'],
    ['GET', '/api/phone-access'], ['POST', '/api/pair'], ['POST', '/api/backup-folder'], ['POST', '/API/Control-Panel/restart/']]) {
    assert.equal(isOffInWebCopy(r(m, p)), true, `${m} ${p}`);
  }
  for (const [m, p] of [['GET', '/api/bills'], ['POST', '/api/bills'], ['GET', '/api/export'], ['POST', '/api/import'], ['GET', '/api/backup-folder']]) {
    assert.equal(isOffInWebCopy(r(m, p)), false, `${m} ${p}`);
  }
});
test('gate: no session -> 401 for API and non-GET, redirect with next for pages', () => { /* fake req/res; see Step 3 */ });
test('gate: public paths pass without a session', () => { /* /login, /api/auth/login, /api/auth/status, /favicon.svg */ });
test('gate: live session passes, refreshes cookie, refuses web-copy-off routes with 403 web-copy', () => {});
test('loginPageHtml escapes next and shows the right message', () => {
  const html = loginPageHtml({ error: 'wait', wait: 120, next: '/"><script>' });
  assert.match(html, /Too many wrong tries/);
  assert.match(html, /2 minutes/);
  assert.doesNotMatch(html, /<script>/);
  assert.match(loginPageHtml({ error: 'wrong' }), /Wrong login ID or password/);
  assert.match(LOGIN_PAGE_CSP, /default-src 'none'/);
  assert.match(LOGIN_PAGE_CSP, /form-action 'self'/);
});
```

The three gate tests use a fake `req` (`{ method, path, originalUrl, headers: { cookie }, socket: {} }`) and a fake `res` recording `statusCode`, the headers and the body. They assert:

- `GET /api/bills` with no cookie gives 401 with body code `signed-out`.
- `POST /x` with no cookie gives 401.
- `GET /settings?a=1` with no cookie gives 302 with `Location: /login?next=%2Fsettings%3Fa%3D1`.
- With a cookie from `sessions.create()`, `next` is called and a `Set-Cookie` starting `__Host-webill_session=` is set.
- `GET /api/check-update` with that cookie gives 403 with code `web-copy`.
- Every response carries `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff` and `Referrer-Policy: no-referrer`.

- [ ] **Step 2: Run them to see them fail**

Run: `node --test scripts/web-login-test.mjs`
Expected: FAIL, "Cannot find module ... webLogin.js".

- [ ] **Step 3: Implement `src/utils/webLogin.js`**

Write the exports from the Interfaces block:

- **`credentialsMatch`:** hash both given values and both configured values with SHA-256, compare each pair with `crypto.timingSafeEqual`, and AND the results. Missing values count as `''`.
- **The gate**, in order:
  1. Set the three security headers.
  2. Let the public paths `/login`, `/api/auth/login`, `/api/auth/status` and `/favicon.svg` through.
  3. Otherwise `touch` the session from the cookie.
  4. Without a session, refuse: 401 JSON for `/api/*` or a non-GET/HEAD request; 302 to `/login?next=<encodeURIComponent(originalUrl)>` for pages.
  5. With a session, re-send `sessionCookie(token)`.
  6. Return 403 `web-copy` when `isOffInWebCopy`.
  7. Set `Cache-Control: no-store` on `/api/*`.
  8. Call `next()`.
- **`isOffInWebCopy`:** normalise the path as `isPcOnly` does in `phoneAccess.js` (decode, lower-case, collapse slashes, drop the trailing slash). It is true for:
  - `/api/check-update`;
  - anything under `/api/control-panel/`;
  - `/api/phone-access` and below;
  - `/api/pair` and below;
  - non-GET `/api/backup-folder`.
- **`loginPageHtml`:** a self-contained page with inline `<style>` and no script. It has:
  - the WEBILL wordmark;
  - "Sign in to WEBILL";
  - a form `method="post" action="/api/auth/login"` with `loginId` (`autocomplete="username"`), `password` (`autocomplete="current-password"`) and a hidden `next` field;
  - a "Sign in" button;
  - a line "WEFIK team only".

  Messages: `wrong` gives "Wrong login ID or password"; `wait` gives "Too many wrong tries. Try again in N minutes" (rounded up). Escape every value it prints.

  Styling:
  - background `#F8F7FB`, card `#FFFFFF`, heading `#21152E`, text `#30263A`;
  - button `#702BC5`, with hover `#6022AD`;
  - a visible 3 px focus ring;
  - inputs at least 44 px tall;
  - a centred card no wider than 400 px.
- **`LOGIN_PAGE_CSP`:** `default-src 'none'; style-src 'unsafe-inline'; img-src data:; form-action 'self'; frame-ancestors 'none'; base-uri 'none'`.

- [ ] **Step 4: Run the tests to see them pass**

Run: `node --test scripts/web-login-test.mjs`
Expected: all pass.

- [ ] **Step 5: Add the test to `test:unit` and commit**

```bash
git add src/utils/webLogin.js scripts/web-login-test.mjs package.json
git commit -m "Web copy: login module (config, sessions, limiter, gate, page)"
```

### Task 2: Wire online mode into `server.js`

**Files:**
- Modify: `server.js`:
  - just after `resolveAppHome`, read the config;
  - at `const app = express()`, add the gate;
  - the Host check near line 147;
  - the Origin check near line 154;
  - the auth routes go next to `/api/lock`;
  - the phone listener start near line 3395;
  - the startup log near line 3388.
- Test: `scripts/web-login-server-test.mjs` (`node:test`, following `scripts/product-update-server-test.mjs`: copy the server to a temporary folder, books in another, free port, `http.request` so the `Host` header can be set)
- Modify: `package.json` (add the server test to the `node --test` list)

**Interfaces:**
- **Consumes:** everything Task 1 produces.
- **Produces:** these HTTP routes, which the front end uses (Task 3):
  - `GET /api/auth/status` → `{ online: boolean, signedIn: boolean }`, always registered.
  - `GET /login` (online only). Already signed in → 302 to `safeNext(query.next)`.
  - `POST /api/auth/login` (online only; body `application/x-www-form-urlencoded`, parsed by `express.urlencoded({ extended: false, limit: '2kb' })` on this route). Returns 303:
    - success: `Set-Cookie: sessionCookie`, `Location: safeNext(next)`;
    - wrong: `Location: /login?error=wrong&next=…`;
    - locked: `Location: /login?error=wait&wait=<s>&next=…`.
  - `POST /api/auth/logout` (online only) → 200 `{ ok: true }`, with `Set-Cookie: clearedSessionCookie()` and `Clear-Site-Data: "cache", "storage"`.

- [ ] **Step 1: Write the failing server tests**

Start the server with `WEBILL_LOGIN_ID=team`, `WEBILL_PASSWORD=correct-horse-battery`, `WEBILL_PUBLIC_HOST=app.webill.test`. Every request sends `Host: app.webill.test`, unless a test says otherwise.

```js
test('signed out: API 401, page redirects to login with next', ...);   // GET /api/bills -> 401 code signed-out; GET /clients -> 302 /login?next=%2Fclients
test('login page is served with its CSP', ...);                         // GET /login -> 200, text has 'Sign in to WEBILL', header content-security-policy === LOGIN_PAGE_CSP
test('wrong login, then lockout after 5 from one address', ...);        // CF-Connecting-IP 203.0.113.5; 5x wrong -> Location has error=wrong then error=wait; 6th with right password -> still error=wait
test('right login sets the session cookie and goes to next', ...);      // fresh IP; next=/clients -> 303 Location /clients; set-cookie matches /^__Host-webill_session=[\w-]{43}; Path=\/; Max-Age=43200; HttpOnly; Secure; SameSite=Strict$/
test('next cannot leave the site', ...);                                // next=//evil.example -> Location '/'
test('signed in: data works, server-computer actions refused', ...);    // GET /api/bills 200; GET /api/check-update 403 code web-copy; POST /api/control-panel/restart 403 web-copy
test('other hosts and origins refused even when signed in', ...);       // Host evil.example -> 403; POST /api/bills with Origin https://evil.example -> 403; with Origin https://app.webill.test -> not 403
test('logout ends the session and clears the browser', ...);            // POST /api/auth/logout (Origin https://app.webill.test) -> 200, clear-site-data '"cache", "storage"', set-cookie Max-Age=0; then GET /api/bills with old cookie -> 401
test('bad config refuses to start', ...);                               // only WEBILL_LOGIN_ID -> exit code 1, output names WEBILL_PASSWORD and WEBILL_PUBLIC_HOST; short password -> exit 1, output has '12 characters'
test('desktop mode is unchanged', ...);                                 // no WEBILL_* (set to ''), Host 127.0.0.1:<port>: GET /api/bills 200 without cookie; GET /api/auth/status -> {online:false, signedIn:false}; Host app.webill.test -> 403
```

- [ ] **Step 2: Run them to see them fail**

Run: `node --test scripts/web-login-server-test.mjs`
Expected: FAIL (signed-out requests return 200 or 403 "This app only answers http://localhost").

- [ ] **Step 3: Wire it in**

1. **Read the config:** `let WEB = null; try { WEB = readWebLoginConfig(); } catch (err) { console.error(\`\n  ${err.message}\n\`); process.exit(1); }`. This goes before the books lock is taken, so a bad config never takes the lock.
2. **The gate:** `const webSessions = WEB && createSessions(); const webTries = WEB && createLoginLimiter();`. Then `if (WEB) app.use(createWebLoginGate({ sessions: webSessions }));` as the first `app.use`, before `createPhoneGate`.
3. **Host check:** pass when `WEB && String(req.headers.host || '').toLowerCase() === WEB.publicHost`.
4. **Origin check:** also allow `WEB && origin === \`https://${WEB.publicHost}\``.
5. **The routes:** add them as in Interfaces. `/login` sets `Content-Security-Policy: LOGIN_PAGE_CSP` and `Cache-Control: no-store`. Login failures go to `webTries.fail(clientIp(req))`, a success to `reset`.
6. **Phone listener:** start it only when `!WEB`. Online mode logs `WEBILL team web copy: https://${WEB.publicHost} (sign-in required)` instead of the localhost line.

- [ ] **Step 4: Run the server tests and the whole unit suite**

Run: `node --test scripts/web-login-server-test.mjs && npm run test:unit`
Expected: all pass; `test:unit` exits 0.

- [ ] **Step 5: Commit**

```bash
git add server.js scripts/web-login-server-test.mjs package.json
git commit -m "Web copy: online mode in the server (login, gate, host and origin)"
```

### Task 3: Front end for the web copy

**Files:**
- Create: `src/utils/webCopy.js`
- Modify:
  - `src/store.js` (`apiFetch`, next to the existing `not-paired` line 47);
  - `src/App.jsx` (load the status; Log out in the sidebar bottom list near line 1203; hide the `phone` top-bar item near line 836);
  - `src/components/SettingsView.jsx` (skip `section-phone`, `<BackupFiles>` and `<AppAndUpdates>` in the web copy; one short panel in their place);
  - `src/components/AppSettings.jsx` (`useAppStatus` takes `{ skip }` and does not fetch `/api/control-panel/status` when `skip`).

**Interfaces:**
- **Consumes:** `GET /api/auth/status`, `POST /api/auth/logout` and the 401 `signed-out` code from Task 2.
- **Produces:**
  - `loadWebCopy(): Promise<{ online: boolean, signedIn: boolean }>` (resolves `{ online: false, signedIn: false }` on any error);
  - `logOut(): Promise<void>` (POST logout, then `await caches.delete('api-cache')` when `caches` exists, then `location.assign('/login')`);
  - `toLogin(): void` (`caches.delete('api-cache')`, then `location.assign('/login?next=' + encodeURIComponent(location.pathname + location.search))`).

- [ ] **Step 1: Implement `src/utils/webCopy.js` with the three functions above**

- [ ] **Step 2: In `apiFetch`, a 401 with `body?.code === 'signed-out'` calls `toLogin()`.** This mirrors the `not-paired` line.

- [ ] **Step 3: In `App.jsx`, keep `webCopy` state from `loadWebCopy()` on mount.**
  - When `webCopy.online`, add a **Log out** button (`LogOut` icon from `lucide-react`, class `nav-btn`, title "Sign out of the WEFIK team web copy") after the bottom menu items. It calls `logOut()`.
  - Leave out the `phone` top-bar item.
  - Pass `webCopy` to `SettingsView`.

- [ ] **Step 4: In `SettingsView.jsx`, when `webCopy?.online`:**
  - skip `section-phone`, `<BackupFiles>` and `<AppAndUpdates>`;
  - call `useAppStatus({ skip: true })`;
  - render one `glass-panel` with the heading "WEFIK team web copy" and the line: "This copy runs on WEFIK's server. Updates, restarts and backup ZIPs are done on the server; use Export in Backup & Restore to download your data."

- [ ] **Step 5: Check it in a real browser**

Run, with a throw-away books folder:

```bash
npm run build && FGSB_HOME=$(mktemp -d) WEBILL_LOGIN_ID=team WEBILL_PASSWORD=correct-horse-battery WEBILL_PUBLIC_HOST=localhost node server.js
```

Expected:

- `http://localhost:<port>/` redirects to the login page.
- A wrong password shows "Wrong login ID or password".
- The right one opens the dashboard.
- Log out is in the menu.
- Settings has no phone or update sections.
- Log out returns to `/login`, and the browser's Cache Storage has no `api-cache`.
- Then run `npm run lint` (no new errors) and `npm run build` (succeeds).

- [ ] **Step 6: Commit**

```bash
git add src/utils/webCopy.js src/store.js src/App.jsx src/components/SettingsView.jsx src/components/AppSettings.jsx
git commit -m "Web copy: log out, sign-in redirect, hide server-computer settings"
```

### Task 4: Setup guide, service files, changelog

**Files:**
- Create:
  - `docs/WEB_COPY_SETUP.md`;
  - `packaging/web/webill.service` (systemd unit, `User=webill`, `EnvironmentFile=/etc/webill.env`, `ExecStart=/usr/bin/node /opt/webill/server.js`, `Restart=on-failure`);
  - `packaging/web/webill.env.example` (the three `WEBILL_*` variables with placeholder values and `FGSB_HOME=/var/lib/webill`).
- Modify:
  - `docs/DEPLOY_ONLINE.md`: replace the "not yet" page with a short pointer to `WEB_COPY_SETUP.md` and what changed;
  - `CHANGELOG.md`: add `### Added` under Unreleased.

- [ ] **Step 1: Write `docs/WEB_COPY_SETUP.md`**

It follows the spec's seven hosting steps, in plain words, with exact commands:

1. Create the GCP `e2-micro` VM (Debian 12, us-central1, 30 GB standard disk), with a 2 GB swap file, Node 20 from NodeSource, a `webill` user, `/opt/webill` and `/var/lib/webill/data/port.txt` = `47371`.
2. Copy the service and env files and `systemctl enable --now webill`.
3. Install `cloudflared` and run `cloudflared tunnel login`, then `tunnel create webill`, then `tunnel route dns webill app.webill.wefik.in`. The config sends the tunnel to `http://localhost:47371`. Run `cloudflared service install`.
4. Move `wefik.in` to Cloudflare DNS, checking the existing records first.
5. Set up Cloudflare Access with an email one-time PIN for the team's addresses.
6. Backups: in-app Google Drive (add the origin to your client ID) or `rclone`.
7. Updating: `git pull`, `npm ci`, `npm run build`, `systemctl restart webill`. Note that this signs everyone out.

- [ ] **Step 2: Write the service and env files, the `DEPLOY_ONLINE.md` pointer and the CHANGELOG entry**

- [ ] **Step 3: Run the full checks**

Run: `npm run test:unit && npm run lint && npm run build`
Expected: unit tests exit 0; lint shows 0 errors; the build succeeds.

- [ ] **Step 4: Commit**

```bash
git add docs/WEB_COPY_SETUP.md docs/DEPLOY_ONLINE.md packaging/web CHANGELOG.md
git commit -m "Web copy: setup guide for the free cloud server and Cloudflare"
```
