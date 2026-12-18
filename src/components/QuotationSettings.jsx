// v1.10.90 - Settings › Quotations: the quotation number format (kept with
// the number settings on the server, in the series this business numbers
// with), how many days a new quotation is valid, its colour and its default
// terms (kept with the business). Its own Save button. Each save takes the
// latest settings from the server and changes only its own part.
import { useEffect, useState } from 'react';
import { FileText, Save, RotateCcw } from 'lucide-react';
import {
  getInvoiceNumberSettings, saveInvoiceNumberSettings, getNumberSeriesMap, saveNumberSeriesMap,
  getMeta, getProfile, saveProfile,
} from '../store';
import {
  quotationFormatOf, formatQuoteNumber, quoteCounterKey, keepQuotationFormat, numberSeriesFor,
  quoteSettingsOf, QUOTE_DEFAULT_COLOUR, getFinancialYearLabel, nextCounterValue,
} from '../utils';
import { toast } from './Toast';
import HelpButton from './HelpButton';

const YEAR_CHOICES = [['none', 'None'], ['long', getFinancialYearLabel()], ['short', getFinancialYearLabel().replace(/^\d\d(?=\d\d-)/, '')]];

export default function QuotationSettings({ businessKey, onSaved }) {
  const [own, setOwn] = useState(false); // this business numbers on its own
  const [series, setSeries] = useState(null);
  const [fmt, setFmt] = useState({ prefix: '', yearFormat: 'short', separator: '/', padding: 3 });
  const [opts, setOpts] = useState(quoteSettingsOf({}));
  const [counter, setCounter] = useState(0);
  const [saving, setSaving] = useState(false);
  // Save only once the saved settings are here: saving the empty form
  // would write its defaults over them.
  const [loaded, setLoaded] = useState(false);
  const [loadProblem, setLoadProblem] = useState(false);

  useEffect(() => {
    let live = true;
    (async () => {
      const [shared, map, profile] = await Promise.all([getInvoiceNumberSettings(), getNumberSeriesMap().catch(() => ({})), getProfile()]);
      if (!live) return;
      const s = numberSeriesFor(shared, map, businessKey);
      setOwn(!!(businessKey && map[businessKey]));
      setSeries(s);
      const f = quotationFormatOf(s);
      if (f) setFmt(f);
      setOpts(quoteSettingsOf(profile));
      setLoaded(true);
    })().catch(() => { if (live) setLoadProblem(true); });
    return () => { live = false; };
  }, [businessKey]);

  const current = fmt.prefix.trim() ? quotationFormatOf({ quotation: fmt }) : null;
  const fy = getFinancialYearLabel();
  const counterKey = series && current ? quoteCounterKey(series, businessKey, fy, current) : '';
  useEffect(() => {
    if (!counterKey) return;
    getMeta(counterKey).then((v) => setCounter(Number(v) || 0)).catch(() => {});
  }, [counterKey]);
  const next = current ? formatQuoteNumber(current, fy, nextCounterValue(counter, 1)) : '';

  const setF = (field, value) => setFmt((prev) => ({ ...prev, [field]: value }));
  const setO = (field, value) => setOpts((prev) => ({ ...prev, [field]: value }));

  const save = async () => {
    setSaving(true);
    try {
      if (own) {
        const map = await getNumberSeriesMap();
        await saveNumberSeriesMap({ ...map, [businessKey]: keepQuotationFormat(map[businessKey], current) });
      } else {
        await saveInvoiceNumberSettings(keepQuotationFormat(await getInvoiceNumberSettings(), current));
      }
      const quotation = quoteSettingsOf({ quotation: opts });
      await saveProfile({ ...(await getProfile()), quotation });
      setOpts(quotation);
      onSaved?.(quotation);
      toast('Quotation settings saved', 'success');
    } catch {
      toast('Could not save the quotation settings', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="flex justify-between items-center mb-4" style={{ gap: '0.75rem', flexWrap: 'wrap' }}>
        <div>
          <h3 className="section-title" style={{ margin: 0 }}><FileText size={18} style={{ verticalAlign: '-3px', marginRight: 6 }} />Quotations <HelpButton title="Quotations" doc="settings#quotations" size={16} style={{ marginLeft: 6 }} /></h3>
          <p className="save-note">Its own Save button.</p>
        </div>
        <button title={loaded ? 'Save the quotation settings' : 'Loading the saved settings…'} type="button" className="btn btn-primary" onClick={save} disabled={saving || !loaded}>
          <Save size={16} /> {saving ? 'Saving…' : 'Save quotation settings'}
        </button>
      </div>

      {loadProblem && <p role="alert" className="field-hint" style={{ color: 'var(--danger)' }}>The saved quotation settings could not be loaded. Reload the page before changing them.</p>}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, padding: '1rem 1.25rem', marginBottom: '1rem' }}>
        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: '0 0 0.5rem' }}>Next quotation:</p>
        {current
          ? <p data-testid="quote-number-preview" style={{ fontSize: '1.1rem', fontWeight: 700, fontFamily: 'monospace', color: 'var(--accent)', margin: 0 }}>{next}</p>
          : <p data-testid="quote-number-preview" style={{ fontSize: '0.85rem', margin: 0 }}>Quotations keep the numbering they have now. Fill in a prefix to give them their own, such as WFK/QT.</p>}
        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '0.4rem 0 0' }}>
          Each quotation gets its number when it is first saved, and keeps it. With a year in the number, numbering starts again at 1 every April.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="form-group">
          <label className="form-label" htmlFor="quote-prefix">Prefix</label>
          <input id="quote-prefix" className="form-input" value={fmt.prefix} placeholder="WFK/QT" maxLength={20}
            onChange={(e) => setF('prefix', e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">Year in the number</label>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {YEAR_CHOICES.map(([value, label]) => (
              <button key={value} title={`Year in the number: ${label}`} type="button" className={`type-chip ${fmt.yearFormat === value ? 'type-chip-active' : ''}`}
                onClick={() => setF('yearFormat', value)}>{label}</button>
            ))}
          </div>
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="quote-separator">Separator</label>
          <input id="quote-separator" className="form-input" value={fmt.separator} maxLength={2}
            onChange={(e) => setF('separator', e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="quote-padding">Digits</label>
          <input id="quote-padding" className="form-input" type="number" min={1} max={9} value={fmt.padding}
            onChange={(e) => setF('padding', e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="quote-days">Valid for (days)</label>
          <input id="quote-days" className="form-input" type="number" min={1} max={365} value={opts.validDays}
            onChange={(e) => setO('validDays', e.target.value)} />
          <p className="field-hint">A new quotation is valid this many days from its date. You can change it on each quotation.</p>
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="quote-colour">Colour</label>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <input id="quote-colour" type="color" value={opts.colour} onChange={(e) => setO('colour', e.target.value)}
              style={{ width: 48, height: 36, padding: 2, border: '1px solid var(--border)', borderRadius: 6, background: 'transparent' }} />
            <code>{String(opts.colour).toUpperCase()}</code>
            {String(opts.colour).toUpperCase() !== QUOTE_DEFAULT_COLOUR && (
              <button title="Use the WEBILL purple again" type="button" className="btn btn-secondary" style={{ padding: '0.3rem 0.6rem' }}
                onClick={() => setO('colour', QUOTE_DEFAULT_COLOUR)}><RotateCcw size={14} /> Reset</button>
            )}
          </div>
          <p className="field-hint">For the title, the table header and the total on your quotations.</p>
        </div>
        <div className="form-group full-width">
          <label className="form-label" htmlFor="quote-terms">Default terms</label>
          <textarea id="quote-terms" className="form-input" rows={6} value={opts.terms}
            placeholder={'One term per line, for example:\nPrices are valid until the date above.\nA 50% advance confirms the order.'}
            onChange={(e) => setO('terms', e.target.value)} />
          <p className="field-hint">Filled into every new quotation, where you can change them. They print numbered.</p>
        </div>
      </div>
    </>
  );
}
