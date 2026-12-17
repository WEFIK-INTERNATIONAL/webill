// v1.10.90 - WEBILL by WEFIK: every name, address and line that says whose
// app this is, in one place. The app's build puts this file in its own chunk
// and obfuscates it (vite.config.js), and utils/brandCheck.js warns when a
// copy has been changed. The server (plain Node) imports it too, and the
// release ZIP ships it (build-release-zip.mjs). No imports, on purpose.

export const PRODUCT = 'WEBILL';
export const MAKER = 'WEFIK';
export const MAKER_LEGAL = 'WEFIK INTERNATIONAL';
export const MAKER_SITE = 'https://wefik.in';
export const PRODUCT_SITE = 'https://webill.wefik.in';
export const DOCS_URL = 'https://webill.wefik.in/docs/';
export const RELEASES_REPO = 'WEFIK-INTERNATIONAL/webill-releases';
export const RELEASES_URL = `https://github.com/${RELEASES_REPO}/releases`;

// Printed at the foot of every invoice and document. No setting hides it.
export const INVOICE_LINE = 'Made with WEBILL · webill.wefik.in';

// Empty until WEFIK gives one: where an email would go, MAKER_SITE is shown.
export const CONTACT_EMAIL = '';

// The About page's quiet support section. A link with no url is not shown.
export const SUPPORT = {
  upiId: 'genious@slc',
  upiName: 'WEFIK INTERNATIONAL',
  links: [
    { label: 'Buy Me a Coffee', url: '' },
    { label: 'Patreon', url: '' },
    { label: 'PayPal', url: '' },
  ],
};

// FNV-1a (32-bit) over the names that must not change; utils/brandCheck.js
// holds the value they give.
export function brandFingerprint() {
  let h = 0x811c9dc5;
  for (const ch of [PRODUCT, MAKER, MAKER_LEGAL, PRODUCT_SITE, INVOICE_LINE].join('|')) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}
