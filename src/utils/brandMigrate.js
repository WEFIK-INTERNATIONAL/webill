// One-time rename of this browser's saved preferences.
//
// Before WEBILL, the app stored its settings under two prefixes of the
// previous owner's making: `freegstbill_` and `fgsb_`. Both are now `webill_`.
// A rename alone would silently reset everyone who already had the app —
// dark mode, the dashboard layout, "setup finished", the dismissed notices —
// so this copies each old key to its new name once, the first time the new
// build runs, and then leaves the old copies alone.
//
// Why the old keys are kept rather than deleted: if someone opens an older
// build again (a rollback, or a second copy on the same machine), their
// settings are still there. They cost a few hundred bytes.
//
// `gst_` keys are NOT touched. That prefix is the tax the app is about, not
// the previous brand, and renaming it would be churn with nothing behind it.

const OLD_PREFIXES = ['freegstbill_', 'fgsb_'];
const NEW_PREFIX = 'webill_';
const DONE_KEY = 'webill_prefsMigrated';

/** Copy every old-prefixed preference to its webill_ name. Safe to call twice. */
export function migrateBrandPrefs(storage = globalThis.localStorage) {
  if (!storage) return 0;
  try {
    if (storage.getItem(DONE_KEY)) return 0;
  } catch { return 0; } // storage blocked: nothing to migrate into

  let moved = 0;
  try {
    const keys = [];
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (k) keys.push(k);
    }
    for (const oldKey of keys) {
      const prefix = OLD_PREFIXES.find((p) => oldKey.startsWith(p));
      if (!prefix) continue;
      const newKey = NEW_PREFIX + oldKey.slice(prefix.length);
      // Never overwrite a value the new build has already written.
      if (storage.getItem(newKey) !== null) continue;
      const value = storage.getItem(oldKey);
      if (value === null) continue;
      storage.setItem(newKey, value);
      moved++;
    }
    storage.setItem(DONE_KEY, '1');
  } catch { /* quota or blocked: the app still runs, with defaults */ }
  return moved;
}

export { OLD_PREFIXES, NEW_PREFIX, DONE_KEY };
