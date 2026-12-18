// v1.10.90 - quotation text: an item description's simple markup (a line
// starting "- " is a bullet, "-- " a sub-point, **text** is semibold), text
// widths from the Inter font itself, and wrapping to fit a column. The PDF
// (pdf-lib) places letters at their plain widths, without kerning, so widths
// here are the sum of the glyphs' widths too; the on-screen preview turns
// kerning off to match.
import fontkit from '@pdf-lib/fontkit';

export const openQuoteFonts = (bytes) => ({
  regular: fontkit.create(bytes.regular),
  semibold: fontkit.create(bytes.semibold),
  bold: fontkit.create(bytes.bold),
});

const boldRuns = (s) => {
  const runs = [];
  let last = 0;
  for (const m of s.matchAll(/\*\*(.+?)\*\*/g)) {
    if (m.index > last) runs.push({ text: s.slice(last, m.index), bold: false });
    runs.push({ text: m[1], bold: true });
    last = m.index + m[0].length;
  }
  if (last < s.length) runs.push({ text: s.slice(last), bold: false });
  return runs;
};

// One entry per non-blank line: { level: 0 | 1 | 2, runs: [{ text, bold }] }.
export const parseDescription = (text) => {
  if (!text) return [];
  return String(text).split(/\r?\n/).map((raw) => {
    const line = raw.trim();
    if (!line) return null;
    const m = /^(--?)\s+(.*)$/.exec(line);
    return m ? { level: m[1].length, runs: boldRuns(m[2].trim()) } : { level: 0, runs: boldRuns(line) };
  }).filter(Boolean);
};

// Width in points of `text` at `size`. Each font remembers the widths it has
// worked out (in font units, which scale with size): wrapping measures the
// same words over and over, and shaping is the slow part.
const widthCache = new WeakMap();
export const textWidth = (font, text, size) => {
  if (!text) return 0;
  const key = String(text);
  let cache = widthCache.get(font);
  if (!cache) { cache = new Map(); widthCache.set(font, cache); }
  let units = cache.get(key);
  if (units === undefined) {
    units = 0;
    for (const g of font.layout(key).glyphs) units += g.advanceWidth;
    if (cache.size > 20000) cache.clear(); // ponytail: a crude cap; an LRU if long sessions ever need one
    cache.set(key, units);
  }
  return (units * size) / font.unitsPerEm;
};

// Wrap runs into lines no wider than maxWidth: words move whole to the next
// line; a word wider than the line is broken by letters. Spaces collapse to
// one and never start or end a line. Each line: [{ text, bold, x }].
export const wrapRuns = (runs, maxWidth, size, fonts) => {
  const width = (bold, t) => textWidth(bold ? fonts.semibold : fonts.regular, t, size);
  const tokens = [];
  for (const r of runs || []) {
    for (const part of String(r.text ?? '').split(/(\s+)/)) {
      if (part) tokens.push({ text: part, bold: !!r.bold, space: /^\s+$/.test(part) });
    }
  }
  const lines = [];
  let line = [];
  let x = 0;
  const push = (text, bold) => {
    const last = line[line.length - 1];
    if (last && last.bold === bold) last.text += text;
    else line.push({ text, bold, x });
    x += width(bold, text);
  };
  const endLine = () => {
    while (line.length && !line[line.length - 1].text.trim()) line.pop();
    if (line.length) line[line.length - 1].text = line[line.length - 1].text.replace(/\s+$/, '');
    if (line.length) lines.push(line);
    line = [];
    x = 0;
  };
  for (const t of tokens) {
    if (t.space) { if (line.length) push(' ', t.bold); continue; }
    const w = width(t.bold, t.text);
    if (x + w <= maxWidth) { push(t.text, t.bold); continue; }
    if (line.length) endLine();
    if (w <= maxWidth) { push(t.text, t.bold); continue; }
    let chunk = '';
    for (const ch of t.text) {
      if (chunk && width(t.bold, chunk + ch) > maxWidth) { push(chunk, t.bold); endLine(); chunk = ''; }
      chunk += ch;
    }
    if (chunk) push(chunk, t.bold);
  }
  endLine();
  return lines;
};
