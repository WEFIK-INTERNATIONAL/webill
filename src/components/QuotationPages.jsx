// v1.10.90 - a quotation on screen: the pages laid out exactly as the PDF
// (utils/quote/layout.js), drawn as SVG in the same Inter face. What the
// user sees here is the file they download.
import { useEffect, useMemo, useState } from 'react';
import { loadQuoteFontBytes, QUOTE_FONT_URLS } from '../utils/quote/fonts';
import { openQuoteFonts } from '../utils/quote/text';
import { quoteView } from '../utils/quote/model';
import { layoutQuotation } from '../utils/quote/layout';
import { pageToSvg } from '../utils/quote/svg';
import { toLocalIsoDate } from '../utils';

const FAMILY = 'WEBILL Quote';
const FACES = [['regular', 400], ['semibold', 600], ['bold', 700]]
  .map(([k, w]) => `@font-face{font-family:'${FAMILY}';src:url(${QUOTE_FONT_URLS[k]}) format('truetype');font-weight:${w};font-display:block}`)
  .join('');

export default function QuotationPages({ bill, business }) {
  const [fonts, setFonts] = useState(null);
  const [problem, setProblem] = useState('');
  useEffect(() => {
    let live = true;
    loadQuoteFontBytes()
      .then((bytes) => { if (live) setFonts(openQuoteFonts(bytes)); })
      .catch((err) => { if (live) setProblem(err.message || 'The preview could not be drawn.'); });
    return () => { live = false; };
  }, []);
  const pages = useMemo(() => {
    if (!fonts || !bill) return null;
    const layout = layoutQuotation(quoteView(bill, business, { today: toLocalIsoDate(new Date()) }), fonts);
    return layout.pages.map((p) => pageToSvg(p, layout.size, { fontFamily: FAMILY }));
  }, [fonts, bill, business]);

  if (problem) return <p role="alert" className="field-hint">{problem}</p>;
  if (!pages) return <p className="field-hint" style={{ padding: '1rem' }}>Preparing preview…</p>;
  // The id only once the pages are drawn: the brand check reads the
  // Made-with line inside #invoice-preview.
  return (
    <div id="invoice-preview" className="quote-pages" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <style>{FACES}</style>
      {pages.map((svg, i) => (
        <div key={i} className="quote-page" aria-label={`Page ${i + 1} of ${pages.length}`}
          style={{ background: '#fff', boxShadow: '0 1px 6px rgba(31,27,45,0.14)', borderRadius: 4, overflow: 'hidden' }}
          // Safe: pageToSvg escapes every piece of text (utils/quote/svg.js).
          dangerouslySetInnerHTML={{ __html: svg }} />
      ))}
    </div>
  );
}
