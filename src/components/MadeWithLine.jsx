// v1.10.90 - the last line of every invoice and document sheet: "Made with
// WEBILL · webill.wefik.in" (brand.js INVOICE_LINE). In the normal flow, so it
// never covers anything; utils/brandCheck.js looks for it (data-webill-line).
import { INVOICE_LINE } from '../brand';

export default function MadeWithLine() {
  return (
    <div data-webill-line="" style={{
      textAlign: 'center', fontSize: '7.5pt', lineHeight: 1.3, padding: '6px 0 4px',
      color: '#94a3b8', fontWeight: 400, letterSpacing: 0, textShadow: 'none', textTransform: 'none',
    }}>{INVOICE_LINE}</div>
  );
}
