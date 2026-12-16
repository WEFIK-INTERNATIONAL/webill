// WEBILL — brand and product identity. Single source of truth.
//
// Owned and operated by WEFIK. Every user-facing name, URL, address and
// description in the app, the server, the installers and the docs comes from
// here. Nothing else should hard-code the product name or the domain: change a
// value in this file and the whole product follows.
//
// This module is imported by browser code (src/**), by the Express server
// (server.js) and by the build and packaging scripts (scripts/**, vite.config.js),
// so it must stay dependency-free, side-effect-free and valid ESM.

/** Product name, as written in prose and headings. */
export const APP_NAME = 'WEBILL';

/** Short form for tight spaces (PWA short_name, window titles, menus). */
export const APP_SHORT_NAME = 'WEBILL';

/** Legal owner of the product. */
export const COMPANY = 'WEFIK';

/** Full legal entity, for copyright lines and licence headers. */
export const COMPANY_LEGAL = 'WEFIK International';

/** Product name with owner, for first mentions and About screens. */
export const APP_TITLE = `${APP_NAME} by ${COMPANY}`;

/** One line, used in the PWA manifest and meta description. */
export const APP_TAGLINE = 'GST billing and quotation management by WEFIK';

/** Longer description for metadata and package manifests. */
export const APP_DESCRIPTION =
  'WEBILL — GST billing, invoicing and quotation management by WEFIK. '
  + 'Tax invoices, quotations, proforma, credit notes, delivery challans, '
  + 'GSTR-1 / GSTR-3B / GSTR-2B, TDS / TCS, purchases, stock and reports.';

// ---------------------------------------------------------------------------
// Domain and addresses
// ---------------------------------------------------------------------------

/** The company's main site. */
export const COMPANY_URL = 'https://wefik.in';

/** The product's own host, without scheme. Used for cookies and host checks. */
export const APP_HOST = 'webill.wefik.in';

/** The product's canonical origin. */
export const APP_ORIGIN = `https://${APP_HOST}`;

/** Where the app is reachable. Kept separate from APP_ORIGIN so a self-hosted
 *  or on-premises copy can point somewhere else without touching the brand. */
export const APP_URL = APP_ORIGIN;

/** Documentation and help. */
export const DOCS_URL = `${APP_ORIGIN}/docs/`;

/** Support contact shown in the app and in error messages. */
export const SUPPORT_EMAIL = 'support@wefik.in';

/** Where the app points people who hit a problem. */
export const SUPPORT_URL = `${APP_ORIGIN}/docs/help.html`;

/** Deep link helper for a documentation page, e.g. docsPage('security', 'host-online'). */
export const docsPage = (page, hash = '') =>
  `${DOCS_URL}${page}.html${hash ? `#${hash}` : ''}`;

// ---------------------------------------------------------------------------
// Storage keys
// ---------------------------------------------------------------------------

/** Prefix for this app's localStorage keys and environment variables.
 *  Preferences saved under the previous owner's prefix are migrated once by
 *  src/utils/brandMigrate.js, so an existing install keeps its settings. */
export const STORAGE_PREFIX = 'webill_';

/** Prefix for environment variables the server reads (WEBILL_PHONE_ACCESS …). */
export const ENV_PREFIX = 'WEBILL_';

/** Folder name used for the app's books under the user's home directory. */
export const DATA_FOLDER_NAME = 'WEBILL';

// ---------------------------------------------------------------------------
// Copyright
// ---------------------------------------------------------------------------

export const COPYRIGHT_YEAR = '2026';
export const COPYRIGHT = `© ${COPYRIGHT_YEAR} ${COMPANY_LEGAL}. All rights reserved.`;

export default {
  APP_NAME, APP_SHORT_NAME, APP_TITLE, APP_TAGLINE, APP_DESCRIPTION,
  COMPANY, COMPANY_LEGAL, COMPANY_URL,
  APP_HOST, APP_ORIGIN, APP_URL, DOCS_URL, SUPPORT_EMAIL, SUPPORT_URL, docsPage,
  STORAGE_PREFIX, ENV_PREFIX, DATA_FOLDER_NAME,
  COPYRIGHT_YEAR, COPYRIGHT,
};
