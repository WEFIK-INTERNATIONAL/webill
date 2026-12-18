// v1.10.90 - the Quotations screen: every quotation, newest first, with
// search (number, client, subject), dates and status chips, its status
// changed in the row, and Open, Edit, Download PDF, Duplicate and Convert.
// A status change touches only the status (store.setQuoteStatus).
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Search, Eye, Pencil, Download, FileText, Copy, ClipboardList, MessageCircle } from 'lucide-react';
import { getAllBills, setQuoteStatus } from '../store';
import {
  filterQuotations, quoteStatusCounts, quoteStatusOf, quoteValidUntil, formatCurrency, toLocalIsoDate,
  QUOTE_STATUSES, getFYOptions, isModuleEnabled, validTillFor, quotationsOf,
} from '../utils';
import { getEnabledModules } from '../store';
import { quoteDate } from '../utils/quote/model';
import { quotationPdfBlob, quotationPdfName } from '../utils/quote/file';
import { downloadBlob, sendPdfOnWhatsApp, invoiceShareMessage } from '../utils/share';
import ActionsMenu from './ActionsMenu';
import PrintPreviewModal from './PrintPreviewModal';
import HelpButton from './HelpButton';
import { toast } from './Toast';

const CHIPS = [['all', 'All'], ['draft', 'Draft'], ['sent', 'Sent'], ['accepted', 'Accepted'], ['declined', 'Declined'], ['expired', 'Expired'], ['converted', 'Converted']];
const label = (s) => s[0].toUpperCase() + s.slice(1);
const STATUS_TONE = {
  draft: 'var(--text-muted)', sent: 'var(--accent)', accepted: 'var(--success, #15803d)', declined: 'var(--danger)', expired: 'var(--warning, #b45309)', converted: 'var(--success, #15803d)',
};

export default function QuotationsView({ profile, onNew, onEdit, onDuplicate, onConvert }) {
  const [bills, setBills] = useState(null);
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [status, setStatus] = useState('all');
  const [viewing, setViewing] = useState(null);
  const today = toLocalIsoDate(new Date());

  // The open business's quotations only, as the Dashboard shows its invoices.
  const load = useCallback(() => getAllBills().then((all) => setBills(quotationsOf(all, profile))).catch(() => setBills([])), [profile]);
  useEffect(() => { load(); }, [load]);

  const list = useMemo(() => filterQuotations(bills || [], { q, from, to, status }, today), [bills, q, from, to, status, today]);
  const counts = useMemo(() => quoteStatusCounts(bills || [], today), [bills, today]);
  const fyOptions = useMemo(() => getFYOptions(5), []);
  const soOn = isModuleEnabled('salesOrders', getEnabledModules());

  const changeStatus = async (bill, next) => {
    try {
      await setQuoteStatus(bill.id, next);
      setBills((prev) => prev.map((b) => (b.id === bill.id ? { ...b, quoteStatus: next } : b)));
    } catch { toast('Could not change the status. Try again.', 'error'); }
  };
  // Downloaded or shared: a draft is sent now.
  const markSent = (bill) => {
    if (quoteStatusOf(bill, today) !== 'draft') return;
    setQuoteStatus(bill.id, 'sent', { onlyIfDraft: true })
      .then((r) => setBills((prev) => prev.map((b) => (b.id === bill.id ? { ...b, quoteStatus: r?.quoteStatus || b.quoteStatus } : b))))
      .catch(() => {});
  };
  const download = async (bill) => {
    try {
      downloadBlob(await quotationPdfBlob(bill, profile), quotationPdfName(bill));
      markSent(bill);
    } catch (err) {
      console.error(err);
      toast('The PDF could not be made. Try again.', 'error');
    }
  };
  const whatsApp = (bill) => sendPdfOnWhatsApp({
    phone: bill.data?.client?.phone, toast,
    prepare: async () => {
      const blob = await quotationPdfBlob(bill, profile);
      markSent(bill);
      return { blob, fileName: quotationPdfName(bill), message: invoiceShareMessage(bill, profile) };
    },
  });

  const validStyle = (bill, s) => {
    const until = quoteValidUntil(bill);
    if (!until || !['draft', 'sent', 'expired'].includes(s)) return {};
    if (until < today) return { color: 'var(--danger)', fontWeight: 600 };
    const soon = validTillFor(today, 3);
    return until <= soon ? { color: 'var(--warning, #b45309)', fontWeight: 600 } : {};
  };
  const money = (b) => formatCurrency(b.totalAmount ?? b.data?.totals?.total ?? 0, b.currency || 'INR');
  const actions = (bill, s) => [
    { label: 'Duplicate', icon: Copy, onClick: () => onDuplicate(bill) },
    { label: 'Convert to Tax Invoice', icon: FileText, onClick: () => onConvert(bill), hidden: s === 'converted' },
    { label: 'Make sales order', icon: ClipboardList, onClick: () => onConvert(bill, 'sales-order'), hidden: !soOn || s === 'converted' },
    { label: 'WhatsApp', icon: MessageCircle, tone: 'green', onClick: () => whatsApp(bill) },
  ];
  const statusSelect = (bill, s) => (
    <select className="form-input" style={{ padding: '0.2rem 0.3rem', fontSize: '0.8rem', width: 'auto', minWidth: 0, color: STATUS_TONE[s] }}
      aria-label={`Status of ${bill.invoiceNumber}`} value={QUOTE_STATUSES.includes(bill.quoteStatus) ? bill.quoteStatus : 'sent'}
      disabled={s === 'converted'} title={s === 'converted' ? `Converted to ${bill.convertedTo}` : 'Change the status'}
      onChange={(e) => changeStatus(bill, e.target.value)}>
      {QUOTE_STATUSES.map((st) => <option key={st} value={st}>{label(st)}</option>)}
    </select>
  );
  const note = (bill, s) => (s === 'converted' ? `Converted to ${bill.convertedTo}` : s === 'expired' ? 'Expired' : '');

  return (
    <div className="page-container" data-testid="quotations-view">
      <style>{`
        .quote-cards { display: none; }
        @media (max-width: 768px) { .quote-table-wrap { display: none; } .quote-cards { display: flex; flex-direction: column; gap: 0.75rem; } }
      `}</style>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        <div>
          <h1 className="page-title" style={{ margin: 0 }}>Quotations <HelpButton title="Quotations" doc="quotations#list" size={18} /></h1>
          <p className="page-subtitle" style={{ margin: '0.2rem 0 0' }}>Priced offers to your clients. Each keeps its number for good.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={onNew} title="Make a new quotation">
          <Plus size={16} /> New quotation
        </button>
      </div>

      <div className="glass-panel p-6 mb-6" style={{ padding: '1rem' }}>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '0.75rem' }}>
          <div style={{ position: 'relative', flex: '1 1 260px' }}>
            <Search size={16} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input id="quote-search" className="form-input" style={{ paddingLeft: 32 }} value={q} onChange={(e) => setQ(e.target.value)}
              placeholder="Search by number, client or subject" aria-label="Search quotations" />
          </div>
          <select className="form-input" style={{ width: 'auto' }} aria-label="Financial year"
            value={fyOptions.find((o) => o.from === from && o.to === to)?.value || ''}
            onChange={(e) => { const o = fyOptions.find((x) => x.value === e.target.value); setFrom(o?.from || ''); setTo(o?.to || ''); }}>
            <option value="">All years</option>
            {fyOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <input type="date" className="form-input" style={{ width: 'auto' }} value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" title="From date" />
          <input type="date" className="form-input" style={{ width: 'auto' }} value={to} onChange={(e) => setTo(e.target.value)} aria-label="To date" title="To date" />
        </div>
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }} role="group" aria-label="Status">
          {CHIPS.map(([key, text]) => (
            <button key={key} type="button" data-status={key} className={`type-chip ${status === key ? 'type-chip-active' : ''}`}
              onClick={() => setStatus(key)} title={`Show ${text.toLowerCase()} quotations`}>{text} ({counts[key]})</button>
          ))}
        </div>
      </div>

      {bills === null ? <p className="field-hint">Loading…</p> : !list.length ? (
        <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center' }}>
          <p style={{ margin: 0 }}>{bills.length ? 'No quotation matches.' : 'No quotations yet.'}</p>
          {!bills.length && <button type="button" className="btn btn-primary" style={{ marginTop: '0.75rem' }} onClick={onNew}><Plus size={16} /> Make your first quotation</button>}
        </div>
      ) : (<>
        <div className="glass-panel quote-table-wrap" style={{ padding: 0, overflowX: 'auto' }}>
          <table className="data-table" style={{ width: '100%' }}>
            <thead>
              <tr><th>Date</th><th>Number</th><th>Client</th><th>Subject</th><th>Valid till</th><th style={{ textAlign: 'right' }}>Amount</th><th>Status</th><th style={{ textAlign: 'right' }}>Actions</th></tr>
            </thead>
            <tbody>
              {list.map((bill) => {
                const s = quoteStatusOf(bill, today);
                return (
                  <tr key={bill.id} data-quote={bill.invoiceNumber}>
                    <td>{quoteDate(bill.invoiceDate)}</td>
                    <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{bill.invoiceNumber}</td>
                    <td>{bill.clientName}</td>
                    <td style={{ maxWidth: 200, minWidth: 120, whiteSpace: 'normal' }}>{bill.data?.details?.subject || ''}</td>
                    <td style={{ whiteSpace: 'nowrap', ...validStyle(bill, s) }}>{quoteDate(quoteValidUntil(bill))}</td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>{money(bill)}</td>
                    <td>{statusSelect(bill, s)}{note(bill, s) && <div className="field-hint" style={{ margin: '0.2rem 0 0', color: STATUS_TONE[s] }}>{note(bill, s)}</div>}</td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', gap: 2, alignItems: 'center' }}>
                      <button type="button" className="icon-btn" onClick={() => setViewing(bill)} title="Open" aria-label={`Open ${bill.invoiceNumber}`}><Eye size={15} /></button>
                      <button type="button" className="icon-btn" onClick={() => onEdit(bill)} title="Edit" aria-label={`Edit ${bill.invoiceNumber}`}><Pencil size={15} /></button>
                      <button type="button" className="icon-btn" onClick={() => download(bill)} title="Download PDF" aria-label={`Download PDF of ${bill.invoiceNumber}`}><Download size={15} /></button>
                      <ActionsMenu label={`More actions for ${bill.invoiceNumber}`} items={actions(bill, s)} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="quote-cards">
          {list.map((bill) => {
            const s = quoteStatusOf(bill, today);
            return (
              <div key={bill.id} className="glass-panel" style={{ padding: '0.9rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                  <strong>{bill.invoiceNumber}</strong><span style={{ whiteSpace: 'nowrap' }}>{money(bill)}</span>
                </div>
                <div>{bill.clientName}</div>
                {bill.data?.details?.subject && <div className="field-hint" style={{ margin: 0 }}>{bill.data.details.subject}</div>}
                <div className="field-hint" style={{ margin: '0.3rem 0' }}>
                  {quoteDate(bill.invoiceDate)} · valid till <span style={validStyle(bill, s)}>{quoteDate(quoteValidUntil(bill)) || '-'}</span>{note(bill, s) && ` · ${note(bill, s)}`}
                </div>
                <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  {statusSelect(bill, s)}
                  <button type="button" className="icon-btn" onClick={() => setViewing(bill)} title="Open"><Eye size={15} /></button>
                  <button type="button" className="icon-btn" onClick={() => onEdit(bill)} title="Edit"><Pencil size={15} /></button>
                  <button type="button" className="icon-btn" onClick={() => download(bill)} title="Download PDF"><Download size={15} /></button>
                  <ActionsMenu label={`More actions for ${bill.invoiceNumber}`} items={actions(bill, s)} />
                </div>
              </div>
            );
          })}
        </div>
      </>)}

      {viewing && (
        <PrintPreviewModal isOpen title={`Quotation ${viewing.invoiceNumber}`} onClose={() => setViewing(null)}
          onDownloadPdf={() => download(viewing)} quote={viewing} business={profile} profile={profile}
          client={viewing.data?.client || {}} details={viewing.data?.details || {}} items={viewing.data?.items || []} totals={viewing.data?.totals || {}}
          invoiceType="quotation" invoiceOptions={viewing.data?.invoiceOptions || {}} />
      )}
    </div>
  );
}
