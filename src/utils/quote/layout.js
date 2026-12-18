// v1.10.90 - the quotation document laid out on A4 pages: positioned text,
// boxes, lines and images (y in points from the top of the page; a text's y
// is its baseline and its x its left edge). Painted by pdf.js into the PDF
// and by svg.js on screen, so the two always match. Widths come from the
// Inter font itself (text.js).
import { textWidth, wrapRuns } from './text.js';
import { INVOICE_LINE } from '../../brand.js';

export const A4 = { w: 595.28, h: 841.89 };
const MM = 72 / 25.4;
export const MARGIN = { side: 16 * MM, top: 14 * MM, footer: 16 * MM };
const LEFT = MARGIN.side;
const RIGHT = A4.w - MARGIN.side;
const CW = RIGHT - LEFT;
const ASC = 0.93; // where the baseline sits below the top of a line, per point of size
const WHITE = '#FFFFFF';

export const layoutQuotation = (view, fonts) => {
  const c = view.colours;
  const fontOf = (weight) => fonts[weight] || fonts.regular;
  const width = (t, size, weight = 'regular') => textWidth(fontOf(weight), t, size);
  const wrap = (t, maxW, size, weight = 'regular') => wrapRuns([{ text: t, bold: weight !== 'regular' }], maxW, size, fonts).map((ln) => ln.map((r) => r.text).join(''));

  const pages = [];
  let page;
  let y;
  const newPage = () => { page = { ops: [] }; pages.push(page); y = MARGIN.top; };
  const text = (x, top, t, size, { weight = 'regular', color = c.ink, align, tag } = {}) => {
    page.ops.push({ t: 'text', x, y: top + size * ASC, size, weight, color, text: t, ...(align ? { align } : {}), ...(tag ? { tag } : {}) });
  };
  const textRight = (right, top, t, size, opts = {}) => text(right - width(t, size, opts.weight), top, t, size, { ...opts, align: 'right' });

  // ---- Page 1: title, details, logo ----
  newPage();
  text(LEFT, y, 'Quotation', 26, { weight: 'semibold', color: c.brand, tag: 'title' });
  let logoBottom = MARGIN.top;
  if (view.logo) {
    const box = { w: 48 * MM, h: 18 * MM };
    const k = Math.min(box.w / view.logo.w, box.h / view.logo.h);
    const w = view.logo.w * k;
    const h = view.logo.h * k;
    page.ops.push({ t: 'image', x: RIGHT - w, y: MARGIN.top, w, h, src: view.logo.src, tag: 'logo' });
    logoBottom = MARGIN.top + h;
  } else if (view.from.name) {
    const size = Math.min(14, (14 * (CW - 170)) / Math.max(1, width(view.from.name, 14, 'semibold')));
    textRight(RIGHT, y + 6, view.from.name, size, { weight: 'semibold', color: c.brand, tag: 'logo' });
    logoBottom = MARGIN.top + 6 + size * 1.3;
  }
  y = MARGIN.top + 26 * 1.25 + 8;
  const LABEL_W = 82;
  const meta = [['Quotation No', view.number], ['Quotation Date', view.dateText], ['Valid Till', view.validText], ['Subject', view.subject]].filter(([, v]) => v);
  for (const [label, value] of meta) {
    const lines = wrap(value, CW - LABEL_W - 160, 9.5);
    text(LEFT, y + 0.8, label, 8.5, { color: c.muted, tag: 'meta' });
    lines.forEach((ln, i) => text(LEFT + LABEL_W, y + i * 13, ln, 9.5, { weight: label === 'Quotation No' ? 'semibold' : 'regular', tag: 'meta' }));
    y += Math.max(1, lines.length) * 13 + 3;
  }
  y = Math.max(y, logoBottom) + 14;

  // ---- From and For cards, side by side, the same height ----
  const GAP = 12;
  const PAD = 10;
  const cardW = (CW - GAP) / 2;
  const cardLines = (title, who) => [
    { t: title, size: 12, weight: 'semibold', color: c.brand, lh: 17 },
    ...(who.name ? wrap(who.name, cardW - 2 * PAD, 10, 'semibold').map((t) => ({ t, size: 10, weight: 'semibold', color: c.ink, lh: 14 })) : []),
    ...who.lines.flatMap((l) => wrap(l, cardW - 2 * PAD, 9).map((t) => ({ t, size: 9, weight: 'regular', color: c.ink, lh: 12.5 }))),
  ];
  const cards = [cardLines('Quotation From', view.from), cardLines('Quotation For', view.to)];
  const cardH = 2 * PAD + Math.max(...cards.map((ls) => ls.reduce((s, l) => s + l.lh, 0)));
  cards.forEach((ls, i) => {
    const x = LEFT + i * (cardW + GAP);
    page.ops.push({ t: 'rect', x, y, w: cardW, h: cardH, fill: c.tint, r: 6, tag: 'card' });
    let ty = y + PAD;
    for (const l of ls) { text(x + PAD, ty, l.t, l.size, { weight: l.weight, color: l.color, tag: 'card' }); ty += l.lh; }
  });
  y += cardH + 16;

  // ---- Footer on every page ----
  const n = pages.length;
  const top = A4.h - MARGIN.footer;
  const clip = (t, maxW, size) => {
    if (width(t, size) <= maxW) return t;
    let s = t;
    while (s && width(`${s}…`, size) > maxW) s = s.slice(0, -1);
    return `${s.trimEnd()}…`;
  };
  pages.forEach((p, i) => {
    page = p;
    page.ops.push({ t: 'line', x1: LEFT, y1: top + 6, x2: RIGHT, y2: top + 6, color: c.rule, width: 0.8, dash: [2.5, 2], tag: 'footer' });
    const cols = [['Quotation No', view.number, 0, 110], ['Quotation Date', view.dateText, 110, 100], ['Quotation For', view.to.name, 210, CW - 210 - 80]];
    for (const [label, value, dx, maxW] of cols) {
      if (!value) continue;
      text(LEFT + dx, top + 11, label, 6.5, { color: c.muted, tag: 'footer' });
      text(LEFT + dx, top + 19.5, clip(value, maxW, 8), 8, { tag: 'footer' });
    }
    textRight(RIGHT, top + 17, `Page ${i + 1} of ${n}`, 8, { color: c.muted, tag: 'page-no' });
    const lw = width(INVOICE_LINE, 6.5);
    text(LEFT + (CW - lw) / 2, top + 31, INVOICE_LINE, 6.5, { color: c.muted, align: 'center', tag: 'made-with' });
  });

  return { size: A4, pages };
};
