# Security Policy

WEBILL holds WEFIK's own invoices, GSTINs and client records. Reports are
taken seriously.

WEBILL is proprietary software owned by WEFIK International and is not
published. If you are reading this outside WEFIK, you have a copy that was not
meant to leave it: please tell us at support@wefik.in rather than passing it on.

## Supported versions

WEBILL ships as a downloadable package from <https://webill.wefik.in>. Only
the **latest release** receives security fixes — there are no maintained
back-branches, and fixes are not backported.

| Version | Supported |
| ------- | --------- |
| Latest release ([downloads](https://webill.wefik.in/download/latest)) | ✅ |
| Anything older | ❌ — please update first |

If you are reporting against an older build, please confirm it still
happens on the latest release. Updating is the launcher's **Update**
button, or a manual download.

## Reporting a vulnerability

**Do not discuss a security problem in a group chat, a ticket other people
can read, or anywhere public.**

Email **support@wefik.in** with `SECURITY` in the subject.

Please include:

- Version (shown in the app's Settings → App & updates / launcher)
- Operating system and browser — **the browser matters**; several real
  bugs here have reproduced only in Firefox and not Chrome
- Steps to reproduce, and what an attacker gains
- A screenshot or the browser console output if relevant

**Never include real invoice data, client details or GSTINs in a report.**
Reproduce with dummy data.

### What to expect

| Stage | Target |
| ----- | ------ |
| Acknowledgement | within 7 days |
| Initial assessment (valid / not / severity) | within 14 days |
| Fix released for a confirmed high or critical issue | as soon as practical, typically the next release |

These are honest targets, not a commercial SLA. If you have not heard back in
14 days, please chase; it means the message was missed, not ignored.

If a report is declined you will get a reason, not silence.

## Scope

This app is **offline-first and runs entirely on the user's own machine**.
The bundled server binds to `127.0.0.1` and data lives in a local
`_system/data/` folder. The server authenticates: once the first account
exists, every `/api` request needs a live session cookie
(`src/utils/userAccounts.js`, `server.js` `/api/auth/*`). Optional, off by default
(v1.10.85): *Use on phone
or tablet* adds an HTTPS listener on the local network (port 47443, the
PC's own self-signed certificate) that answers only private-network
addresses and only devices paired with a one-time code and the app's PIN
(`src/utils/phoneAccess.js`). There is no hosted backend and no multi-tenant
service, so the threat model is not a typical web app's.

**In scope**

- Code execution or file access beyond the app's own folder
- Anything reachable from another machine on the network without a
  paired device (the plain HTTP server is meant to be loopback-only; the
  phone listener must refuse everything but pairing until a device is
  paired)
- Any way to read or change the books without a valid session once accounts
  exist: a bypass of the auth gate, session fixation or replay, privilege
  escalation from member to administrator, password or session-token
  disclosure, or user enumeration through the sign-in screen
- XSS or HTML injection via invoice fields, client names, rich-text Terms,
  imported JSON/CSV, or OCR'd content
- Content Security Policy weaknesses or bypasses
- Tampering with or exfiltrating local invoice data
- Supply-chain issues in shipped dependencies
- Flaws in backup, restore or the in-app updater — including anything
  letting an update pull code from an unintended source

**Out of scope**

- Anything requiring the attacker to already have the user's Windows
  account or physical machine access
- Missing hardening headers with no demonstrated impact
- Vulnerabilities only in `devDependencies`, which are not shipped to
  users (`npm run release:zip` ships runtime dependencies only)
- Automated scanner output with no working proof of concept
- Social engineering, or reports about a modified build

## Disclosure

Coordinated disclosure. Please give a reasonable window to ship a fix
before publishing — users have to download and install an update by hand,
so a fix in `main` is not yet a fix on anyone's computer.

Reporters are credited in the release notes unless they would rather not be.

## For users

- Download **only** from <https://webill.wefik.in/download>. The app itself
  will download an update from that host and no other
  (`src/utils/setupDownload.js`). A copy hosted anywhere else was not published
  by us and has not been checked.
- Keep automatic backups on — the updater writes one to
  `Documents\WEBILL Backups\` before applying any update.
- Your data never leaves your machine unless you explicitly export it or
  turn on Google Drive backup.
