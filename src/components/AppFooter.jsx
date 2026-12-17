// v1.10.75 - a small line at the end of the Dashboard only (on other screens
// it took working space; floating, it covered the table - #83): the app's
// name and version, who makes it, and the Support page. Only the user sees
// it; it is never printed on an invoice. v1.10.90: WEBILL by WEFIK, and About. The version comes from the local
// server, so it works offline.
import { useEffect, useState } from 'react';
import { MAKER_SITE } from '../brand';

export default function AppFooter({ onOpenSupport }) {
  const [version, setVersion] = useState('');
  useEffect(() => {
    let live = true;
    fetch('/api/version').then((r) => r.json()).then((d) => { if (live && d?.current) setVersion(d.current); }).catch(() => {});
    return () => { live = false; };
  }, []);
  const link = { color: 'inherit', textDecoration: 'none', fontWeight: 600 };
  return (
    <footer style={{
      // v1.10.76 (#83) - below the invoice table, not floating over it.
      marginTop: 'auto', paddingTop: '1.5rem',
      textAlign: 'center', fontSize: '0.72rem', color: 'var(--text-muted)',
    }}>
      <span style={{
        display: 'inline-flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap', justifyContent: 'center',
        padding: '0.3rem 0.85rem', borderRadius: 999, background: 'var(--card-bg)', border: '1px solid var(--border)',
        backdropFilter: 'blur(12px)',
      }}>
        <span>WEBILL{version ? ` v${version}` : ''}</span>
        <span aria-hidden="true">·</span>
        {/* v1.10.90 - the maker's credit; utils/brandCheck.js looks for it. */}
        <a href={MAKER_SITE} target="_blank" rel="noopener noreferrer" style={link} data-webill-credit="" translate="no">by WEFIK</a>
        <span aria-hidden="true">·</span>
        <button type="button" onClick={onOpenSupport} title="Open the About page"
          style={{ ...link, background: 'none', border: 0, padding: 0, font: 'inherit', fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
          About
        </button>
      </span>
    </footer>
  );
}
