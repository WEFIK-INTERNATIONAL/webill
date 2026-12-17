// v1.10.75 - the app's About page (menu: About; the view keeps its old id,
// 'support', so saved menus and links still open it).
// v1.10.90 - WEBILL by WEFIK: who makes the app, what's new, the problem log,
// and, last and plain, how to support it. The owner: "dont highlight it, it
// shouldnt take eye catch" - no amounts, no supporter list, no asks elsewhere.
// UPI only for now (brand.js SUPPORT); other links show once they are set.
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Copy, Check, Globe } from 'lucide-react';
import { toast } from './Toast';
import WhatsNew from './WhatsNew';
import ProblemLog from './ProblemLog';
import HelpButton from './HelpButton';
import PageHeader from './PageHeader';
import { SafePrivateSection } from './SafePrivateNote';
import { PRODUCT, MAKER_LEGAL, MAKER_SITE, SUPPORT } from '../brand';

const upiLink = `upi://pay?pa=${encodeURIComponent(SUPPORT.upiId)}&pn=${encodeURIComponent(SUPPORT.upiName)}&cu=INR`;
const card = { padding: '1.25rem 1.5rem' };
const muted = { margin: 0, color: 'var(--text-secondary)', lineHeight: 1.6, maxWidth: '70ch' };

export default function SupportView() {
  const [qr, setQr] = useState('');
  const [copied, setCopied] = useState(false);
  const links = SUPPORT.links.filter((l) => l.url);

  useEffect(() => {
    let live = true;
    QRCode.toDataURL(upiLink, { width: 160, margin: 1, errorCorrectionLevel: 'M' })
      .then((url) => { if (live) setQr(url); })
      .catch(() => { if (live) setQr(''); });
    return () => { live = false; };
  }, []);

  const copyUpi = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT.upiId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { toast(`UPI ID: ${SUPPORT.upiId}`, 'info', 6000); }
  };

  return (
    <div className="dashboard-container">
      <PageHeader title="About" help={{ title: 'About', doc: 'support' }} subtitle={`Who makes ${PRODUCT}`} />

      <div className="glass-panel" style={{ ...card, marginBottom: '1.25rem' }}>
        <h3 style={{ margin: '0 0 0.4rem', fontSize: '1.05rem' }}>{PRODUCT} <HelpButton title="About WEBILL" doc="support#about" size={16} /></h3>
        <p style={muted}>
          {PRODUCT} is made by <b data-webill-credit="" translate="no">{MAKER_LEGAL}</b>. Free to use, no ads, no account, and your books
          stay on your own computer.
        </p>
        <p style={{ ...muted, marginTop: '0.75rem' }}>
          <a className="btn btn-secondary" href={MAKER_SITE} target="_blank" rel="noopener noreferrer" title="Open the WEFIK website">
            <Globe size={16} /> wefik.in
          </a>
        </p>
      </div>

      <SafePrivateSection style={{ marginBottom: '1.25rem' }} />

      <WhatsNew />

      <ProblemLog />

      <div className="glass-panel" style={card}>
        <h3 style={{ margin: '0 0 0.25rem', fontSize: '1rem' }}>Support {PRODUCT} <HelpButton title="Support WEBILL" doc="support#upi" size={16} /></h3>
        <p style={{ ...muted, fontSize: '0.9rem' }}>{PRODUCT} is free. If it helps your business, you can support it by UPI.</p>
        <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'center', flexWrap: 'wrap', marginTop: '0.75rem' }}>
          {qr && <img src={qr} alt={`UPI QR code for ${SUPPORT.upiId}`} width={120} height={120} style={{ borderRadius: 6, border: '1px solid var(--border-color)' }} />}
          <div style={{ fontSize: '0.9rem' }}>
            <div style={{ color: 'var(--text-secondary)' }}>UPI ID</div>
            <div style={{ fontWeight: 600, margin: '0.15rem 0 0.5rem' }}>{SUPPORT.upiId}</div>
            <button type="button" className="btn btn-secondary" onClick={copyUpi} style={{ fontSize: '0.82rem' }} title="Copy the UPI ID to paste in your UPI app">
              {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Copied' : 'Copy UPI ID'}
            </button>
            {links.length > 0 && (
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '0.6rem' }}>
                {links.map((l) => <a key={l.label} href={l.url} target="_blank" rel="noopener noreferrer">{l.label}</a>)}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
