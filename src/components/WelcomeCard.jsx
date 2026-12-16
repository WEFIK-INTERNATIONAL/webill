// A short welcome at the top of the Dashboard for a new set of books: what to
// do first, and where the documentation is. On the page, not a popup; shown
// until closed, and only until the books have a handful of invoices in them.
//
// This replaced the previous owner's "thank you / support us" card: WEBILL is
// WEFIK's own software, so there is nobody to thank and nothing to ask for.
// What a new user actually needs here is the first step.
import { useState } from 'react';
import { ArrowRight, BookOpen, X } from 'lucide-react';
import { SETTLED_IN_INVOICES } from '../utils/firstUse';
import { APP_NAME, COMPANY, DOCS_URL } from '../brand';
import HelpButton from './HelpButton';

const KEY = 'webill_welcomeCard';

const isClosed = () => { try { return localStorage.getItem(KEY) === 'closed'; } catch { return false; } };

export default function WelcomeCard({ invoiceCount, onNew }) {
  const [closed, setClosed] = useState(isClosed);
  if (closed || invoiceCount >= SETTLED_IN_INVOICES) return null;
  const close = () => {
    try { localStorage.setItem(KEY, 'closed'); } catch { /* private mode */ }
    setClosed(true);
  };
  return (
    <section className="welcome-card" aria-labelledby="welcome-card-title">
      <button type="button" className="welcome-card-close" onClick={close} aria-label="Close the welcome note" title="Close the welcome note">
        <X size={18} />
      </button>
      <h2 id="welcome-card-title">Welcome to {APP_NAME} <HelpButton title="The welcome note" doc="dashboard#welcome-card" size={16} /></h2>
      <p className="welcome-card-lead">
        {COMPANY}&apos;s billing and quotation system. Set your business details once,
        then raise invoices, quotations and GST returns from here.
      </p>
      <ul className="welcome-card-points">
        <li><strong>Start with Settings → Business.</strong> Your name, GSTIN, address and logo go on every document.</li>
        <li><strong>Then raise your first invoice.</strong> Clients and products are saved as you go, so the next one is quicker.</li>
        <li><strong>Your books stay on this computer.</strong> Keep backups on from Settings → Backup.</li>
      </ul>
      <div className="welcome-card-actions">
        <button type="button" className="welcome-card-btn welcome-card-btn-primary" onClick={() => { close(); onNew?.(); }} title="Start a new invoice">
          <ArrowRight size={16} /> Create your first invoice
        </button>
        <a className="welcome-card-btn" href={DOCS_URL} target="_blank" rel="noopener noreferrer" title="Open the documentation">
          <BookOpen size={16} /> Read the guide
        </a>
        <button type="button" className="welcome-card-btn welcome-card-btn-quiet" onClick={close} title="Close this note">Dismiss</button>
      </div>
    </section>
  );
}
