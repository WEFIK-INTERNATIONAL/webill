// v1.10.88 - this browser's first day with the app: "New on this screen"
// (components/ScreenNews.jsx) never shows on day one.
// v1.10.90 - WEBILL: the weekly "star or support" window that used to share
// this state is gone (support stays quiet, on the About page only). The file
// keeps its name and storage key, so the first day seen is not lost.
// state (localStorage, mirrored by utils/prefsMirror.js): { firstDay, ... }
export const ASK_KEY = 'freegstbill_weeklyAsk';
const OLD_STAR_KEY = 'freegstbill_starBanner'; // the StarBanner's state, before v1.10.88
export const ASK_EVENT = 'fgsb:weekly-ask';

export const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const readJson = (key) => {
  try {
    const v = JSON.parse(localStorage.getItem(key) || '{}');
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  } catch { return {}; }
};

// The saved state; the first call in a new browser stores today as the first
// day. Someone who had the old StarBanner keeps their first day.
export const readAsk = (now = new Date()) => {
  const s = readJson(ASK_KEY);
  if (s.firstDay) return s;
  const old = readJson(OLD_STAR_KEY);
  const firstDay = Number(old.firstSeen) > 0 ? localDay(new Date(Number(old.firstSeen))) : localDay(now);
  const next = { ...s, firstDay };
  writeAsk(next);
  return next;
};
export const writeAsk = (v) => { try { localStorage.setItem(ASK_KEY, JSON.stringify(v)); } catch { /* private mode */ } };
