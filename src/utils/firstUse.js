// The day this browser first opened WEBILL, and today's date in local time.
//
// Extracted when the donation / "weekly ask" machinery was removed: those
// screens are gone, but two things that depended on them are still wanted —
// "New on this screen" must not interrupt someone on their very first day
// (components/ScreenNews.jsx), and the Welcome card should step aside once
// the books are genuinely in use (components/WelcomeCard.jsx).
//
// State (localStorage, mirrored by utils/prefsMirror.js): { firstDay }

export const FIRST_USE_KEY = 'webill_firstUse';

/** Today as YYYY-MM-DD in the user's own timezone (not UTC). */
export const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Whole days from a to b; NaN if either is unparseable. */
export const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

/** How many invoices before the Welcome card stops taking up room. */
export const SETTLED_IN_INVOICES = 10;

function readState() {
  try {
    const v = JSON.parse(localStorage.getItem(FIRST_USE_KEY) || '{}');
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  } catch { return {}; }
}

/** The stored state, recording today as the first day if nothing is stored. */
export function readFirstUse(now = new Date()) {
  const state = readState();
  if (!state.firstDay) {
    state.firstDay = localDay(now);
    try { localStorage.setItem(FIRST_USE_KEY, JSON.stringify(state)); }
    catch { /* storage blocked: treated as first day until it works */ }
  }
  return state;
}

/** True on the browser's very first day with the app. */
export const isFirstDay = (now = new Date()) => {
  const { firstDay } = readFirstUse(now);
  return !firstDay || firstDay >= localDay(now);
};
