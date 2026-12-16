# Documentation

Internal reference for **WEBILL**, WEFIK's billing and quotation system. The
project [README](../README.md) is the overview; the published user-facing guide
is built from [`docs-site/`](../docs-site/) and served at
<https://webill.wefik.in/docs/>. Everything here is the deep-dive material.

## For operators and users

| Document | What's in it |
|---|---|
| **[USER_GUIDE.md](./USER_GUIDE.md)** | Plain-language handbook. Quick start, daily-use walkthroughs, region preference, modules, PDF customisation, Terms presets, TDS/TCS, GST returns, e-way bill, backup and restore, moving to a new computer, FAQ, troubleshooting. |
| **[DEPLOY_ONLINE.md](./DEPLOY_ONLINE.md)** | **Read before exposing WEBILL on any network.** What the app does and does not protect, why an authenticating reverse proxy is required for `webill.wefik.in`, and the two environment variables that gate it. |

## For whoever is maintaining it

| Document | What's in it |
|---|---|
| **[KNOWN_ERRORS.md](./KNOWN_ERRORS.md)** | Every bug that has been diagnosed, with its cause and the guard that keeps it fixed. Check here first when something breaks. |
| **[RELEASE_CHECKLIST.md](./RELEASE_CHECKLIST.md)** / **[PRE_RELEASE_CHECKS.md](./PRE_RELEASE_CHECKS.md)** | The steps and the automated gate for cutting a release. |
| **[WINDOWS_SETUP.md](./WINDOWS_SETUP.md)** | How the Windows Setup is built and how the in-app updater verifies what it downloads. |
| **[WEEKLY_RELEASES.md](./WEEKLY_RELEASES.md)** | The release rhythm. |
| **[COMPETITOR_GAPS.md](./COMPETITOR_GAPS.md)** | Feature comparison against other Indian GST tools, and the resulting roadmap. Background research, not a plan of record. |
| **[TAX_HELPER_PLAN.md](./TAX_HELPER_PLAN.md)** | Proposal for the Income Tax Helper feature, and what the IT Department portal does and does not allow. |
| **[UPSTREAM-CHANGELOG.md](./UPSTREAM-CHANGELOG.md)** | The release history of the MIT-licensed upstream project WEBILL was forked from. Kept verbatim as part of the attribution that licence requires (see [THIRD-PARTY-NOTICES.md](../THIRD-PARTY-NOTICES.md)) — it is not WEFIK's own history, and it is not edited. |

> Licence terms: [LICENSE](../LICENSE) and
> [THIRD-PARTY-NOTICES.md](../THIRD-PARTY-NOTICES.md) at the project root.
> Installation: [the user guide](./USER_GUIDE.md#quick-start).

Something stale in here? Fix it in the same change that made it stale, or mail
<support@wefik.in>. Docs drift faster than code.
