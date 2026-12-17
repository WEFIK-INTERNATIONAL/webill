// v1.10.81 - a welcome for new users at the top of the Dashboard: on the page,
// not a popup; shown until closed and only while the business has fewer than
// 10 invoices.
// v1.10.90 - WEBILL by WEFIK: a plain welcome. No support button and no share
// link here (support stays quiet, on the About page only).
import { useState } from 'react';
import { X } from 'lucide-react';
import HelpButton from './HelpButton';
import { MAKER_LEGAL } from '../brand';

const KEY = 'freegstbill_welcomeCard';
const WELCOME_UNTIL_INVOICES = 10;

const isClosed = () => { try { return localStorage.getItem(KEY) === 'closed'; } catch { return false; } };

export default function WelcomeCard({ invoiceCount }) {
  const [closed, setClosed] = useState(isClosed);
  if (closed || invoiceCount >= WELCOME_UNTIL_INVOICES) return null;
  const close = () => {
    try { localStorage.setItem(KEY, 'closed'); } catch { /* private mode */ }
    setClosed(true);
  };
  return (
    <section className="welcome-card" aria-labelledby="welcome-card-title">
      <button type="button" className="welcome-card-close" onClick={close} aria-label="Close the welcome note" title="Close the welcome note">
        <X size={18} />
      </button>
      <h2 id="welcome-card-title">Welcome to WEBILL <HelpButton title="The welcome note" doc="dashboard#welcome-card" size={16} /></h2>
      <p className="welcome-card-lead">GST invoices, quotations, stock and returns, on your own computer.</p>
      <ul className="welcome-card-points">
        <li><strong>Free to use.</strong> No subscription, no ads, no locked features.</li>
        <li><strong>Your data stays yours.</strong> Everything is saved on this computer and works offline.</li>
        <li><strong>Made by {MAKER_LEGAL}.</strong> The app tells you when a new version is ready.</li>
      </ul>
      <div className="welcome-card-actions">
        <button type="button" className="welcome-card-btn welcome-card-btn-primary" onClick={close} title="Close this note and start billing">Start billing</button>
      </div>
    </section>
  );
}
