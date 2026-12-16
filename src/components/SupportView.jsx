// About & Support. WEBILL is an internal WEFIK product, so this screen is not
// a donation page: it says what the product is, which version is running, who
// owns it, where the documentation lives and how to reach WEFIK when something
// is wrong. What's new and the Problem log stay here because this is where
// people already look when they want to know what changed or what broke.
import { Globe, Mail, BookOpen, ShieldCheck, Info } from 'lucide-react';
import WhatsNew from './WhatsNew';
import ProblemLog from './ProblemLog';
import PageHeader from './PageHeader';
import { SafePrivateSection } from './SafePrivateNote';
import { APP_VERSION } from '../utils/problemLog';
import {
  APP_NAME, APP_TITLE, COMPANY, COMPANY_LEGAL, COMPANY_URL,
  DOCS_URL, SUPPORT_EMAIL, COPYRIGHT,
} from '../brand';

const VERSION = APP_VERSION === 'unknown' ? '' : APP_VERSION;

const LINKS = [
  { icon: BookOpen, title: 'Documentation', text: 'How to use every screen, step by step.', href: DOCS_URL },
  { icon: Mail, title: 'Contact support', text: `Email the ${COMPANY} team about a problem or a change.`, href: `mailto:${SUPPORT_EMAIL}` },
  { icon: Globe, title: `${COMPANY} online`, text: 'What else we build.', href: COMPANY_URL },
];

const card = { padding: '1.25rem 1.5rem' };
const rowStyle = {
  display: 'flex', gap: '0.85rem', alignItems: 'flex-start',
  padding: '0.85rem 0', borderTop: '1px solid var(--border-color)',
  color: 'inherit', textDecoration: 'none',
};

export default function SupportView() {
  return (
    <div className="dashboard-container">
      <PageHeader
        title="About & Support"
        help={{ title: 'About & Support', doc: 'support' }}
        subtitle={`${APP_NAME} — what it is, which version you are running, and how to get help`}
      />

      <div className="glass-panel" style={{ ...card, marginBottom: '1.25rem', display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
        <Info size={28} style={{ color: 'var(--primary)', flexShrink: 0, marginTop: 2 }} />
        <div>
          <h3 style={{ margin: '0 0 0.4rem', fontSize: '1.05rem' }}>{APP_TITLE}</h3>
          <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: 1.6, maxWidth: '70ch' }}>
            {APP_NAME} is {COMPANY}&apos;s own billing and quotation system: tax invoices, quotations,
            GST returns, purchases, stock and reports. It runs on this computer and your
            books stay in your own data folder.
          </p>
          {VERSION && (
            <p style={{ margin: '0.75rem 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              Version <b>{VERSION}</b>
            </p>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.25rem', marginBottom: '1.25rem' }}>
        <div className="glass-panel" style={card}>
          <h3 style={{ margin: '0 0 0.25rem', fontSize: '1rem' }}>Help and contact</h3>
          <p style={{ margin: '0 0 0.5rem', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            Start with the documentation; email us if it does not cover it.
          </p>
          {LINKS.map((w) => (
            <a key={w.title} href={w.href} target="_blank" rel="noopener noreferrer" style={rowStyle}>
              <w.icon size={20} style={{ color: 'var(--primary)', flexShrink: 0, marginTop: 2 }} />
              <span>
                <b style={{ display: 'block' }}>{w.title}</b>
                <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{w.text}</span>
              </span>
            </a>
          ))}
        </div>

        <div className="glass-panel" style={card}>
          <h3 style={{ margin: '0 0 0.25rem', fontSize: '1rem' }}>Ownership and licence</h3>
          <div style={{ display: 'flex', gap: '0.85rem', alignItems: 'flex-start', paddingTop: '0.75rem' }}>
            <ShieldCheck size={20} style={{ color: 'var(--primary)', flexShrink: 0, marginTop: 2 }} />
            <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.65 }}>
              <p style={{ margin: '0 0 0.5rem' }}>
                {APP_NAME} is proprietary software owned by {COMPANY_LEGAL}. It is licensed for
                use inside {COMPANY} and is not to be copied or distributed outside it.
              </p>
              <p style={{ margin: '0 0 0.5rem' }}>{COPYRIGHT}</p>
              <p style={{ margin: 0 }}>
                {APP_NAME} includes third-party open-source components. Their licences and
                required notices are listed in THIRD-PARTY-NOTICES.md, which ships with the app.
              </p>
            </div>
          </div>
        </div>
      </div>

      <SafePrivateSection>
        <WhatsNew />
        <ProblemLog />
      </SafePrivateSection>
    </div>
  );
}
