// Which version counts as an update.
//
// WEBILL restarted its version line at 1.0.0 when it became a WEFIK product
// (CHANGELOG.md). A copy still on the inherited 1.10.x numbering is OLDER
// than any WEFIK release even though its number is higher, so comparing the
// numbers alone would tell it there is nothing to update to, for ever.
//
// This is the one-off bridge across that restart. It can go once no copy on
// the old line is left. WEBILL's own numbering would only reach 1.10.0 after
// ten minor releases, and the upper bound keeps even that from being mistaken
// for the old line.
//
// Pure: no I/O, no Node-only APIs, so both server.js and the browser can use
// it (tested in scripts/update-line-test.mjs).

const LEGACY_LINE_LOW = '1.10.0';
const LEGACY_LINE_HIGH = '1.11.0';

/** -1, 0 or 1, comparing the first three numeric parts. */
export function compareSemver(a, b) {
  const pa = String(a || '0').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b || '0').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) > (pb[i] || 0)) return 1;
    if ((pa[i] || 0) < (pb[i] || 0)) return -1;
  }
  return 0;
}

/** Is this version from the numbering WEBILL inherited, before 1.0.0? */
export function onLegacyVersionLine(v) {
  return compareSemver(v, LEGACY_LINE_LOW) >= 0 && compareSemver(v, LEGACY_LINE_HIGH) < 0;
}

/** Is `latest` worth offering to a copy running `current`? */
export function isUpdate(latest, current) {
  if (onLegacyVersionLine(current) && !onLegacyVersionLine(latest)) return true;
  return compareSemver(latest, current) > 0;
}
