# Changelog

All notable changes to **WEBILL** are documented here.

WEBILL is WEFIK's own billing and quotation system. It began as a fork of the
MIT-licensed *Free GST Billing Software* by DiceCodes; that project's history
is kept verbatim in [`docs/UPSTREAM-CHANGELOG.md`](docs/UPSTREAM-CHANGELOG.md)
and its licence in [`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md). WEBILL's
own version line starts at 1.0.0 with the first release under WEFIK.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.0.0] - 2026-12-17

The first release of WEBILL as a WEFIK product.

### How to update

**Current version:** 1.10.89  →  **New version:** 1.0.0

> **Note on the version number.** WEBILL restarts its version line at 1.0.0.
> A copy still on the inherited 1.10.x numbering is *older* than this release
> even though the number is lower, and the in-app updater knows that: it
> offers 1.0.0 to any install on the old line. After this release, versions
> count upwards from 1.0.0 as normal.

#### If the in-app Update button works for you
1. Open the WEBILL launcher.
2. Click **Update**.
3. Wait for "Update complete", then click **Stop Server**, then **Open App**.

That is all — your data is not touched.

#### If the Update button does not work (or you are unsure)
1. Download `WEBILL-v1.0.0.zip` from the Assets section below.
2. Close the app completely (click **Stop Server** first if it is running).
3. Extract the ZIP over your existing WEBILL folder, replacing files when
   Windows asks.
4. Double-click the launcher again.

#### Is my data safe?
Yes. Invoices, clients, products and settings live in `_system/data/`, which
an update never touches. The updater also takes an automatic backup to
`Documents\WEBILL Backups\` before it changes anything. A copy updating from
an older install keeps reading its existing `FreeGSTBill Backups` folder, so
nothing already backed up is lost.

#### Installed the Linux .deb, the AppImage or Docker?
The Update button does not apply to those. Download the new file and install
it like the first time (.deb: double-click it, or
`sudo apt install ./webill_1.0.0_amd64.deb`; AppImage: use the new file
instead of the old one). Your books in `~/.local/share/webill-data` are kept.

#### Something went wrong?
Write to support@wefik.in with a screenshot of the error, or see
https://webill.wefik.in/docs/help.html

### Added

- **WEBILL asks who you are.** Its own server checks a session on every
  request. Passwords are scrypt-hashed with a per-user salt; sessions live in
  an `HttpOnly; Secure; SameSite=Strict` cookie under the `__Host-` prefix,
  expire after 12 hours idle or 30 days, and end server-side on sign-out.
  Five wrong tries slow a username down; a wrong password and a username that
  does not exist are indistinguishable, in both message and timing.
- **People and sign-in** (Settings → Privacy & Security): turn sign-in on,
  change your own password, sign out, sign out everywhere, and — for
  administrators — add people, set roles, switch someone off, reset a
  password and remove an account. The last administrator cannot be removed,
  demoted or switched off.
- **Two roles.** Administrators manage people; members do all the billing
  work. Several people can use one WEBILL server at the same time.
- **Running at a domain.** `WEBILL_PUBLIC_HOST` serves WEBILL behind a reverse
  proxy that terminates TLS, with strict host and origin checks and
  cross-origin writes refused. See `docs/DEPLOY_ONLINE.md`.

### Changed

- **WEFIK ownership throughout.** Name, logo, icons, favicon, colours,
  typography, page titles, metadata, settings, documentation and installers.
  The WEFIK design system is applied across the app, including a
  contrast-aware accent so the brand lime is never used as an unreadable
  background for text.
- **The PIN lock is described for what it is** — a screen lock for stepping
  away from your desk — now that sign-in decides who may open WEBILL at all.
  Both are kept; the PIN sits inside the signed-in session.
- **Backups** are written to `WEBILL Backups`, and an existing
  `FreeGSTBill Backups` folder is still read so nothing already saved is lost.
- **Problem reports** go to support@wefik.in instead of a public issue
  tracker. WEBILL is closed source.

### Removed

- The donation and supporters features, including the previous author's
  personal payment details.

---
