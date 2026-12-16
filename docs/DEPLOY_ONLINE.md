# Running WEBILL at https://webill.wefik.in

WEBILL is WEFIK's own billing system, and the books it holds — invoices,
clients, bank details, GST returns — are the business's whole financial record.
Read this page before putting it on a domain.

## The one thing to understand first

**WEBILL authenticates itself.** Its server checks a session on every request,
including every `/api` route, against accounts kept in `data/accounts.json`
(`src/utils/userAccounts.js`, `server.js` `/api/auth/*`). Passwords are stored only
as salted scrypt hashes, sessions live in an HttpOnly, Secure, SameSite=Strict
cookie, and signing out ends the session server-side.

Two things follow, and both matter:

- **Sign-in is off until the first account exists.** A fresh books folder on one
  PC asks for nothing — that is deliberate, and right for one person at one
  machine. **Make the first admin account before the host goes public.** Until
  one exists the server refuses network requests outright (`503 no-accounts`)
  rather than serving the books to anyone, but do not rely on that as the plan.
- **The PIN lock is not this.** It locks the *screen* in the browser. It is a
  convenience for stepping away from a shared desk and it stops nobody who can
  call the API directly. Sign-in is the one that protects the books.

## The shape

```
browser → https://webill.wefik.in → [ reverse proxy: TLS ] → 127.0.0.1:47371 → WEBILL
```

The proxy's job here is TLS and routing, not authentication — WEBILL does that
itself. The proxy must:

1. **Terminate TLS** and forward `Host: webill.wefik.in`. WEBILL refuses any
   other host and refuses `http://` for its own host.
2. **Forward cookies untouched.** The session cookie uses the `__Host-` prefix,
   so it is only ever sent over HTTPS to this exact host, with no path or
   domain games available to anyone.
3. **Be the only route in.** The container's port must not be published to the
   internet; the proxy reaches it on loopback or a private network.

An identity-aware proxy in front as well (Cloudflare Access, an SSO gateway, a
VPN-only ingress) is belt *and* braces, not a replacement, and is worth it for
an internet-facing deployment. It is no longer required for the app to be safe
to reach.

## Configuring WEBILL for it

| Variable | Value | What it does |
|---|---|---|
| `WEBILL_PUBLIC_HOST` | `webill.wefik.in` | The host the proxy forwards as. Only this exact host is accepted. |
| `WEBILL_BIND` | `127.0.0.1` | Where to listen. Leave it on loopback unless the proxy is in another container, and then bind only to the private network it shares. |
| `WEBILL_TRUST_PROXY_AUTH` | `1` | **Optional.** Only needed to serve network requests *before* any account exists — i.e. if something else in front is already authenticating. Leave it unset and make the first account on the machine instead. |

What stays enforced however it is deployed:

- only that exact host is answered — `webill.wefik.in.example.com` is refused;
- cross-origin requests are refused; only `https://webill.wefik.in` is allowed
  as an Origin, never a wildcard;
- unsafe methods from another origin are refused even with a valid session;
- `http://` for the app's own host is refused;
- behind a proxy the TCP connection comes *from* loopback, so "is this local?"
  also requires the Host header not to be the public host. Without that check
  the whole internet would read as the computer itself.

`scripts/public-host-test.mjs` and `scripts/user-accounts-test.mjs` hold these as
tests. Run both after any change to the host checks or the auth gate.

## Going live: the order to do it in

1. Put `data/` on a persistent, backed-up volume.
2. Start WEBILL on the machine, reach it on `127.0.0.1:47371`, and create the
   first admin account when it asks.
3. Add the colleagues who need it (Settings → Privacy & Security → People and
   sign-in). Give each person their own account; a shared login throws away the
   edit history's only meaning.
4. Set `WEBILL_PUBLIC_HOST`, restart, and point the proxy at it.
5. Check from outside that `/api/bills` with no cookie answers `401`.

## What is still not solved

- **One writer at a time.** The books are JSON files guarded by a single-writer
  lock (`src/utils/serverLock.js`). That lock guards one *server process* per
  books folder, not concurrent people — several people on the one server is
  fine — but two people editing the same invoice at the same moment is still
  last-write-wins.
- **Roles are coarse.** Administrator or member; members can do all the billing
  work. There is no per-screen permission, and no approval workflow.
- **The data lives on a disk.** `data/` must be a persistent volume with
  backups. A container filesystem is wiped on redeploy, and the books with it.

## Alternatives that need no domain

- **Keep it on one PC.** What the app was designed for. Nothing to configure.
- **Phone or tablet on the same Wi-Fi.** Built in and already authenticated:
  HTTPS, device pairing and a PIN the *server* checks. Settings → Phone access.
  This is the right answer for "I want it on my phone", and it is not the same
  thing as putting it on the internet.
