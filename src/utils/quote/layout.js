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
// Content stops here; the closing line may use the 14 pt below (never a page of its own).
const BOTTOM = A4.h - MARGIN.footer - 14;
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

  // ---- Items table ----
  // A row never leaves its name alone at the foot of a page: the name and
  // two lines of its description move together. A longer description goes
  // on over the page, under the table head again and "<name> (continued)".
  const cols = [
    { key: 'n', label: '#', w: 22 },
    { key: 'name', label: 'Item & description', w: 0 },
    ...(view.columns.hsn ? [{ key: 'hsn', label: 'HSN/SAC', w: 48 }] : []),
    { key: 'qty', label: 'Qty', w: 46, right: true },
    { key: 'rate', label: 'Rate', w: 62, right: true },
    ...(view.columns.disc ? [{ key: 'discount', label: 'Disc.', w: 58, right: true }] : []),
    ...(view.columns.gst ? [{ key: 'gstRate', label: 'GST %', w: 40, right: true }] : []),
    { key: 'amount', label: 'Amount', w: 70, right: true },
  ];
  const CELL = 6;
  const HEAD_H = 20;
  const TITLE = { size: 9.5, lh: 13.5 };
  const DESC = { size: 9, lh: 12.6 };
  // Each number column as wide as its widest value (the widths above are the
  // least); the description takes the rest, at least 150 pt. Past that, the
  // columns share what is left and a value too wide for its cell is set smaller.
  const valuesOf = (col) => (col.key === 'n' ? view.items.map((_, i) => `${i + 1}.`) : view.items.map((it) => String(it[col.key] ?? '')));
  for (const col of cols) {
    if (col.key === 'name') continue;
    col.w = Math.max(col.w, width(col.label, 8.5, 'semibold') + 2 * CELL, ...valuesOf(col).map((v) => width(v, TITLE.size) + 2 * CELL));
  }
  const MIN_DESC = 150;
  const numbersW = cols.reduce((s, col) => s + (col.key === 'name' ? 0 : col.w), 0);
  if (CW - numbersW < MIN_DESC) for (const col of cols) if (col.key !== 'name') col.w *= (CW - MIN_DESC) / numbersW;
  cols[1].w = CW - cols.reduce((s, col) => s + (col.key === 'name' ? 0 : col.w), 0);
  let cx = LEFT;
  for (const col of cols) { col.x = cx; cx += col.w; }
  const fit = (t, size, room, weight = 'regular') => Math.min(size, (size * room) / Math.max(0.01, width(t, size, weight)));
  const descX = cols[1].x + CELL;
  const descW = cols[1].w - 2 * CELL;
  const ROW_PAD = 7;

  const tableHead = () => {
    page.ops.push({ t: 'rect', x: LEFT, y, w: CW, h: HEAD_H, fill: c.brand, r: 3, tag: 'table-head' });
    for (const col of cols) {
      const opts = { weight: 'semibold', color: WHITE, tag: 'table-head' };
      const size = col.key === 'name' ? 8.5 : fit(col.label, 8.5, col.w - 2 * CELL, 'semibold');
      if (col.right) textRight(col.x + col.w - CELL, y + 5.5, col.label, size, opts);
      else text(col.x + CELL, y + 5.5, col.label, size, opts);
    }
    y += HEAD_H;
  };
  const descLinesOf = (desc) => desc.flatMap((line) => {
    const indent = line.level === 0 ? 0 : line.level === 1 ? 11 : 24;
    const wrapped = wrapRuns(line.runs, descW - indent, DESC.size, fonts);
    return wrapped.map((runs, i) => ({ runs, indent, bullet: i === 0 && line.level ? (line.level === 1 ? '•' : '–') : '' }));
  });

  tableHead();
  view.items.forEach((item, idx) => {
    const n = idx + 1;
    const titleLines = wrap(item.name, descW, TITLE.size, 'semibold');
    const desc = descLinesOf(item.desc);
    const descGap = desc.length ? 3 : 0;
    const need = ROW_PAD + titleLines.length * TITLE.lh + descGap + Math.min(2, desc.length) * DESC.lh + ROW_PAD;
    if (y + need > BOTTOM) { newPage(); tableHead(); }
    let segTop = y;
    let segAt = page.ops.length;
    const closeSegment = () => {
      if (n % 2 === 0) page.ops.splice(segAt, 0, { t: 'rect', x: LEFT, y: segTop, w: CW, h: y - segTop, fill: c.tint, tag: 'row-bg', row: n });
      page.ops.push({ t: 'line', x1: LEFT, y1: y, x2: RIGHT, y2: y, color: c.rule, width: 0.6, tag: 'row-rule', row: n });
    };
    y += ROW_PAD;
    for (const col of cols) {
      if (col.key === 'name') continue;
      const v = col.key === 'n' ? `${n}.` : String(item[col.key] ?? '');
      if (!v) continue;
      const opts = { tag: col.key === 'n' ? 'row-no' : 'row-cell' };
      const size = fit(v, TITLE.size, col.w - 2 * CELL);
      if (col.right) textRight(col.x + col.w - CELL, y, v, size, opts);
      else text(col.x + CELL, y, v, size, opts);
      page.ops[page.ops.length - 1].row = n;
    }
    for (const t of titleLines) {
      text(descX, y, t, TITLE.size, { weight: 'semibold', tag: 'row-title' });
      page.ops[page.ops.length - 1].row = n;
      y += TITLE.lh;
    }
    y += descGap;
    for (const dl of desc) {
      if (y + DESC.lh + ROW_PAD > BOTTOM) {
        y += ROW_PAD;
        closeSegment();
        newPage();
        tableHead();
        segTop = y;
        segAt = page.ops.length;
        y += ROW_PAD;
        text(descX, y, `${item.name} (continued)`, DESC.size, { weight: 'semibold', color: c.muted, tag: 'row-continued' });
        page.ops[page.ops.length - 1].row = n;
        y += TITLE.lh;
      }
      if (dl.bullet) {
        text(descX + dl.indent - 9, y, dl.bullet, DESC.size, { color: c.brand, tag: 'row-bullet' });
        page.ops[page.ops.length - 1].row = n;
      }
      for (const r of dl.runs) {
        text(descX + dl.indent + r.x, y, r.text, DESC.size, { weight: r.bold ? 'semibold' : 'regular', tag: 'row-desc' });
        page.ops[page.ops.length - 1].row = n;
      }
      y += DESC.lh;
    }
    y += ROW_PAD;
    closeSegment();
  });
  y += 14;

  // ---- Totals, total in words, payment details, signature: kept together ----
  const RCOL = 222;
  const rx = RIGHT - RCOL;
  const leftW = CW - RCOL - 20;
  const ROW_H = 15;
  const GRAND_H = 28;
  const words = view.words ? wrap(view.words, leftW, 9) : [];
  const payH = view.payment ? 2 * PAD + 15 + view.payment.length * 12.5 : 0;
  const leftH = (words.length ? 13 + words.length * 12.6 + 12 : 0) + payH;
  const sig = view.signature.image ? (() => {
    const k = Math.min(130 / view.signature.image.w, 42 / view.signature.image.h);
    return { w: view.signature.image.w * k, h: view.signature.image.h * k };
  })() : null;
  const sigH = 14 + (sig ? sig.h + 6 : 32) + 12;
  const rightH = view.totals.length * ROW_H + 6 + GRAND_H + 16 + sigH;
  if (y + Math.max(leftH, rightH) > BOTTOM) newPage();
  const groupTop = y;
  if (words.length) {
    text(LEFT, y, 'Total in words', 8, { weight: 'semibold', color: c.muted, tag: 'words' });
    y += 13;
    for (const ln of words) { text(LEFT, y, ln, 9, { tag: 'words' }); y += 12.6; }
    y += 12;
  }
  if (view.payment) {
    page.ops.push({ t: 'rect', x: LEFT, y, w: leftW, h: payH, fill: c.tint, r: 6, tag: 'payment' });
    let py = y + PAD;
    text(LEFT + PAD, py, 'Payment details', 9, { weight: 'semibold', color: c.brand, tag: 'payment' });
    py += 15;
    for (const [label, value] of view.payment) {
      text(LEFT + PAD, py, label, 8.5, { color: c.muted, tag: 'payment' });
      text(LEFT + PAD + 62, py, value, 8.5, { tag: 'payment' });
      py += 12.5;
    }
  }
  let ry = groupTop;
  for (const row of view.totals) {
    text(rx, ry, row.label, 9, { color: c.muted, tag: 'totals' });
    textRight(RIGHT, ry, row.value, 9, { tag: 'totals' });
    ry += ROW_H;
  }
  ry += 6;
  page.ops.push({ t: 'rect', x: rx, y: ry, w: RCOL, h: GRAND_H, fill: c.brand, r: 4, tag: 'grand' });
  text(rx + 10, ry + 8, view.grand.label, 11, { weight: 'semibold', color: WHITE, tag: 'grand' });
  textRight(RIGHT - 10, ry + 6.5, view.grand.value, 14, { weight: 'bold', color: WHITE, tag: 'grand' });
  ry += GRAND_H + 16;
  if (view.signature.forName) textRight(RIGHT, ry, `For ${view.signature.forName}`, 9, { weight: 'semibold', tag: 'signature' });
  ry += 14;
  if (sig) {
    page.ops.push({ t: 'image', x: RIGHT - sig.w, y: ry, w: sig.w, h: sig.h, src: view.signature.image.src, tag: 'signature' });
    ry += sig.h + 6;
  } else ry += 32;
  page.ops.push({ t: 'line', x1: RIGHT - 130, y1: ry - 2, x2: RIGHT, y2: ry - 2, color: c.rule, width: 0.8, tag: 'signature' });
  textRight(RIGHT, ry, 'Authorised Signatory', 8.5, { color: c.muted, tag: 'signature' });
  y = groupTop + Math.max(leftH, rightH) + 18;

  // ---- Notes, then numbered terms (a term keeps two lines together) ----
  const flow = (heading, tag, blocks) => {
    if (!blocks.length) return;
    const first = blocks[0].lines;
    if (y + 19 + Math.min(2, first.length) * DESC.lh > BOTTOM) newPage();
    text(LEFT, y, heading, 12, { weight: 'semibold', color: c.brand, tag });
    y += 19;
    blocks.forEach((b, i) => {
      if (y + Math.min(2, b.lines.length) * DESC.lh > BOTTOM) newPage();
      if (b.num) {
        text(LEFT, y, b.num, 9, { color: c.muted, tag });
        Object.assign(page.ops[page.ops.length - 1], { term: i + 1, num: true });
      }
      for (const ln of b.lines) {
        if (y + DESC.lh > BOTTOM) newPage();
        text(LEFT + (b.num ? 20 : 0), y, ln, 9, { tag });
        if (b.num) page.ops[page.ops.length - 1].term = i + 1;
        y += DESC.lh;
      }
      y += 3;
    });
    y += 10;
  };
  flow('Notes', 'notes', view.notes.map((t) => ({ lines: wrap(t, CW, 9) })));
  flow('Terms and Conditions', 'terms', view.terms.map((t, i) => ({ num: `${i + 1}.`, lines: wrap(t, CW - 20, 9) })));

  // ---- The closing line: on the last page, in the space kept above the footer if need be ----
  if (view.closing) {
    const size = Math.min(9, (9 * CW) / Math.max(1, width(view.closing, 9)));
    const lw = width(view.closing, size);
    text(LEFT + (CW - lw) / 2, Math.min(y, BOTTOM + 1), view.closing, size, { color: c.muted, align: 'center', tag: 'closing' });
  }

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
