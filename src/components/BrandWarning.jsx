// v1.10.90 - a slim notice when this copy of WEBILL has been changed (its
// names, the "by WEFIK" credit or the line on invoices: utils/brandCheck.js).
// Looked at 2 seconds after the app opens and then once a minute. It never
// covers the work or stops anything; Close hides it until the next start.
import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { brandProblems } from '../utils/brandCheck';
import { PRODUCT_SITE } from '../brand';

export default function BrandWarning() {
  const [changed, setChanged] = useState(false);
  const [closed, setClosed] = useState(false);
  useEffect(() => {
    const look = () => { try { setChanged(brandProblems().length > 0); } catch { /* never in the way */ } };
    const first = setTimeout(look, 2000);
    const every = setInterval(look, 60 * 1000);
    return () => { clearTimeout(first); clearInterval(every); };
  }, []);
  if (!changed || closed) return null;
  return (
    <div role="status" style={{
      position: 'fixed', left: '50%', bottom: 16, transform: 'translateX(-50%)', zIndex: 900,
      display: 'flex', alignItems: 'center', gap: '0.75rem', maxWidth: 'calc(100vw - 32px)',
      padding: '0.6rem 0.75rem 0.6rem 1rem', borderRadius: 10, fontSize: '0.85rem',
      background: '#21152E', color: '#fff', boxShadow: '0 4px 16px rgba(0,0,0,0.2)',
    }}>
      <span>
        This copy of WEBILL has been changed. Get the genuine app free at{' '}
        <a href={PRODUCT_SITE} target="_blank" rel="noopener noreferrer" style={{ color: '#D9C4F5', fontWeight: 600 }}>webill.wefik.in</a>.
      </span>
      <button type="button" onClick={() => setClosed(true)} aria-label="Close this notice" title="Close"
        style={{ background: 'none', border: 0, color: 'inherit', cursor: 'pointer', padding: 4, display: 'inline-flex' }}>
        <X size={16} />
      </button>
    </div>
  );
}
