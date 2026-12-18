// v1.10.90 - a laid-out quotation page (layout.js) as SVG, for the preview on
// screen: the same places, sizes and colours as the PDF, in the same Inter
// face with kerning off (the PDF places letters without it). Everything typed
// by users is escaped: these pages go into the page as markup.
export const escapeXml = (s) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const WEIGHT = { regular: 400, semibold: 600, bold: 700 };
const n = (v) => String(+Number(v).toFixed(2));

const opToSvg = (o) => {
  if (o.t === 'text') {
    // The Made-with line carries the mark the brand check reads (utils/brandCheck.js).
    const mark = o.tag === 'made-with' ? ' data-webill-line="" translate="no"' : '';
    return `<text x="${n(o.x)}" y="${n(o.y)}" font-size="${n(o.size)}" font-weight="${WEIGHT[o.weight] || 400}" fill="${escapeXml(o.color)}" xml:space="preserve"${mark}>${escapeXml(o.text)}</text>`;
  }
  if (o.t === 'rect') {
    return `<rect x="${n(o.x)}" y="${n(o.y)}" width="${n(o.w)}" height="${n(o.h)}"${o.r ? ` rx="${n(o.r)}"` : ''} fill="${o.fill ? escapeXml(o.fill) : 'none'}"${o.stroke ? ` stroke="${escapeXml(o.stroke)}" stroke-width="0.8"` : ''}/>`;
  }
  if (o.t === 'line') {
    return `<line x1="${n(o.x1)}" y1="${n(o.y1)}" x2="${n(o.x2)}" y2="${n(o.y2)}" stroke="${escapeXml(o.color)}" stroke-width="${n(o.width)}"${o.dash ? ` stroke-dasharray="${o.dash.map(n).join(' ')}"` : ''}/>`;
  }
  if (o.t === 'image') {
    return `<image href="${escapeXml(o.src)}" x="${n(o.x)}" y="${n(o.y)}" width="${n(o.w)}" height="${n(o.h)}" preserveAspectRatio="none"/>`;
  }
  return '';
};

export const pageToSvg = (page, size, { fontFamily = 'WEBILL Quote' } = {}) => [
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size.w} ${size.h}" width="100%" font-family="${escapeXml(fontFamily)}" style="display:block;font-kerning:none;background:#fff">`,
  ...page.ops.map(opToSvg),
  '</svg>',
].join('');
