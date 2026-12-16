# Running WEBILL at https://webill.wefik.in

WEBILL is WEFIK's own billing system, and the books it holds — invoices,
clients, bank details, GST returns — are the business's whole financial record.
Read this page before putting it on a domain.

## The one thing to understand first

**WEBILL has no login of its own.** There is no user table, no password, no
session. Every `/api` route answers whoever reaches it. That is deliberate: the
app was built to run on one computer, listening on `127.0.0.1`, where "whoever
reaches it" means the person already sitting at that machine. The PIN on the
lock screen locks the *screen*, in the browser — it is not a server check and
it stops nobody who can call the API directly.

So the domain cannot be switched on by pointing DNS at the server. Something in
**front** of WEBILL has to decide who gets through.

## The supported way: an authenticating proxy

Put an identity-aware proxy in front and let it do the authentication. For
WEFIK's internal use the shortest path is **Cloudflare Access** (Cloudflare
already fronts `wefik.in`), which authenticates against the team's existing
accounts before a single request reaches the app. An SSO gateway or a
VPN-only ingress works the same way.

The shape:

```
browser → https://webill.wefik.in → [ proxy: authenticates ] → 127.0.0.1:47371 → WEBILL
```

The proxy must:

1. **Authenticate every request**, including `/api/*`. A proxy that protects
   only the HTML and lets `/api/bills` past has protected nothing.
2. **Terminate TLS** and forward `Host: webill.wefik.in`.
3. **Be the only route in.** The container's port must not be published to the
   internet; the proxy reaches it on loopback or a private network.

## Configuring WEBILL for it

Three environment variables, and the app refuses to co-operate unless the
second one is set — it will not accept a public host while believing it is
alone:

| Variable | Value | What it does |
|---|---|---|
| `WEBILL_PUBLIC_HOST` | `webill.wefik.in` | The host the proxy forwards as. Only this exact host is accepted. |
| `WEBILL_TRUST_PROXY_AUTH` | `1` | The operator confirming an authenticating proxy is in front. Without it the host above is ignored and the app stays PC-only, saying so in the log. |
| `WEBILL_BIND` | `127.0.0.1` | Where to listen. Leave it on loopback unless the proxy is in another container, and then bind only to the private network it shares. |

What stays enforced either way:

- only that exact host is answered — `webill.wefik.in.example.com` is refused;
- cross-origin requests are refused; only `https://webill.wefik.in` is allowed
  as an Origin, never a wildcard;
- `http://` for the app's own host is refused.

`scripts/public-host-test.mjs` holds these as tests. Run it after any change to
the host checks in `server.js`.

## What is still not solved

Be clear-eyed about what the proxy does and does not buy:

- **No per-user identity inside the app.** Everyone the proxy lets in is the
  same user to WEBILL. There is no "who changed this invoice" beyond the app's
  own edit history, and no per-user permissions. If WEFIK needs that, it is a
  feature to build, not a setting.
- **One writer at a time.** The books are JSON files guarded by a single-writer
  lock (`src/utils/serverLock.js`). Two people editing at once is not a
  supported mode; a second server refuses to start on the same books.
- **The data lives on a disk.** `data/` must be a persistent volume with
  backups. A container filesystem is wiped on redeploy, and the books with it.

## Alternatives that need no proxy

- **Keep it on one PC.** What the app was designed for. Nothing to configure.
- **Phone or tablet on the same Wi-Fi.** Built in and already authenticated:
  HTTPS, device pairing and a PIN the *server* checks. Settings → Phone access.
  This is the right answer for "I want it on my phone", and it is not the same
  thing as putting it on the internet.
