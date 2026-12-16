// Sign-in gate. WEBILL asks who you are before the app loads anything.
//
// This is the identity check, not the PIN lock. The two are different things
// and both are kept:
//   - Sign-in (here)  : who you are. Checked by the server on every request,
//                       so nothing is readable without it (server.js,
//                       /api/auth/*, src/utils/userAccounts.js).
//   - PIN (AppLock)   : a screen lock for stepping away from a shared desk.
//                       Opt-in, and it sits inside the signed-in session.
// Sign-in therefore wraps the PIN gate in main.jsx, never the other way round.
//
// The session travels in an HttpOnly cookie: this file never sees, stores or
// forwards a token. Signing out is a server call, so a stolen cookie dies with
// the session rather than living until it expires.
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { LogIn, ShieldCheck } from 'lucide-react';
import BrandMark from './BrandMark';
import { StartingNote } from './AppLock';
import { APP_NAME, COMPANY, COMPANY_LEGAL, SUPPORT_EMAIL } from '../brand';
import { getAuthState, signIn, createFirstAdmin, SIGNED_OUT_EVENT } from '../store';

// The signed-in person, for the sign-out button and the Users card in
// Settings. null when sign-in is off (a single-user install on one PC).
const SignedInUser = createContext({ user: null, required: false, canSetup: false, refresh: () => {} });
export const useSignedInUser = () => useContext(SignedInUser);

const errorText = (err, fallback) => {
  if (err?.status === 429) return err.body?.error || 'Too many tries. Wait a minute and try again.';
  if (err?.status === 401) return 'Wrong username or password.';
  if (err?.status === 403) return 'The first account can only be made on the computer running WEBILL.';
  if (err?.body?.error) return err.body.error;
  if (err?.status) return fallback;
  return 'Could not reach WEBILL. Is the app still running?';
};

// The form shown once at least one account exists.
function LoginForm({ onDone }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (busy || !username.trim() || !password) return;
    setBusy(true);
    setError('');
    try {
      const res = await signIn(username, password);
      onDone(res.user);
    } catch (err) {
      setError(errorText(err, 'Could not sign in. Try again.'));
      setPassword('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="glass-panel sign-in-card" onSubmit={submit}>
      <div className="sign-in-mark"><BrandMark size={40} tone="accent" title={COMPANY} /></div>
      <h1>Sign in to {APP_NAME}</h1>
      <p className="text-muted sign-in-sub">Billing and quotations for {COMPANY}.</p>

      <label className="form-label sign-in-label" htmlFor="sign-in-user">Username</label>
      <input id="sign-in-user" className="form-input" type="text" autoComplete="username"
        autoFocus autoCapitalize="none" autoCorrect="off" spellCheck="false"
        value={username} onChange={(e) => { setUsername(e.target.value); setError(''); }} disabled={busy} />

      <label className="form-label sign-in-label" htmlFor="sign-in-pass">Password</label>
      <input id="sign-in-pass" className="form-input" type="password" autoComplete="current-password"
        value={password} onChange={(e) => { setPassword(e.target.value); setError(''); }} disabled={busy} />

      <p className="app-lock-error sign-in-error" role="alert">{error}</p>
      <button type="submit" className="btn btn-primary sign-in-go" disabled={busy || !username.trim() || !password}>
        <LogIn size={16} aria-hidden="true" /> {busy ? 'Signing in…' : 'Sign in'}
      </button>
      <p className="sign-in-foot">Forgotten your password? Ask a {APP_NAME} admin to set a new one for you, or write to <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.</p>
    </form>
  );
}

// The form shown on a fresh install, on the computer running WEBILL. The
// server refuses this over the network, so nobody who finds a new deployment
// can claim the books.
export function FirstAdminForm({ minLength = 10, onDone, inSettings = false }) {
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const mismatch = again.length > 0 && password !== again;

  const submit = async (e) => {
    e.preventDefault();
    if (busy || mismatch || password.length < minLength || !username.trim()) return;
    setBusy(true);
    setError('');
    try {
      const res = await createFirstAdmin(username, password, name);
      onDone(res.user);
    } catch (err) {
      setError(errorText(err, 'Could not make the account. Try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className={inSettings ? 'people-form' : 'glass-panel sign-in-card sign-in-card-wide'} onSubmit={submit}>
      {!inSettings && <div className="sign-in-mark"><BrandMark size={40} tone="accent" title={COMPANY} /></div>}
      {!inSettings && <h1>Set up {APP_NAME}</h1>}
      <p className="text-muted sign-in-sub">
        {inSettings
          ? 'This becomes your own account, as an administrator. From the moment you make it, everyone has to sign in — including you, on this computer.'
          : `Make the first account. It is an admin, so it can add everyone else later in Settings → People and sign-in.`}
      </p>

      <label className="form-label sign-in-label" htmlFor="setup-name">Your name <span className="text-muted">(optional)</span></label>
      <input id="setup-name" className="form-input" type="text" autoComplete="name" placeholder="Shown on screen, e.g. Priya"
        value={name} onChange={(e) => setName(e.target.value)} disabled={busy} />

      <label className="form-label sign-in-label" htmlFor="setup-user">Username</label>
      <input id="setup-user" className="form-input" type="text" autoComplete="username" autoFocus
        autoCapitalize="none" autoCorrect="off" spellCheck="false" placeholder="Letters and numbers, e.g. priya"
        value={username} onChange={(e) => { setUsername(e.target.value); setError(''); }} disabled={busy} />

      <label className="form-label sign-in-label" htmlFor="setup-pass">Password</label>
      <input id="setup-pass" className="form-input" type="password" autoComplete="new-password"
        value={password} onChange={(e) => { setPassword(e.target.value); setError(''); }} disabled={busy} />
      <p className="sign-in-hint">At least {minLength} characters. Three unrelated words make a password that is both strong and easy to remember.</p>

      <label className="form-label sign-in-label" htmlFor="setup-again">Password again</label>
      <input id="setup-again" className="form-input" type="password" autoComplete="new-password"
        value={again} onChange={(e) => setAgain(e.target.value)} disabled={busy} />

      <p className="app-lock-error sign-in-error" role="alert">{mismatch ? 'The two passwords are different.' : error}</p>
      <button type="submit" className="btn btn-primary sign-in-go" disabled={busy || mismatch || password.length < minLength || !username.trim()}>
        <ShieldCheck size={16} aria-hidden="true" /> {busy ? 'Making the account…' : 'Create account and open WEBILL'}
      </button>
      {!inSettings && <p className="sign-in-foot">{COMPANY_LEGAL} — this copy of {APP_NAME} and everything in it stays on the computer you are setting up.</p>}
    </form>
  );
}

// Shown when sign-in is required but the first account has to be made on the
// PC: whoever reaches a fresh deployment over the network sees this, not a form.
function NeedsSetupOnPc() {
  return (
    <div className="glass-panel sign-in-card">
      <div className="sign-in-mark"><BrandMark size={40} tone="accent" title={COMPANY} /></div>
      <h1>{APP_NAME} is not set up yet</h1>
      <p className="text-muted sign-in-sub">
        The first account has to be made on the computer running {APP_NAME}. Open it
        there, create the admin account, and then sign in from here.
      </p>
    </div>
  );
}

/**
 * Shows the app only to someone signed in.
 *
 * When no account exists and WEBILL is running on this computer, sign-in is
 * off and the app opens as it always did: a single-user install on one PC
 * should not be made to invent a password. The moment the first account is
 * made, every request needs it — enforced by the server, not by this file.
 */
export default function SignInGate({ children }) {
  const [state, setState] = useState(null);
  const [failed, setFailed] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const s = await getAuthState();
      setState(s);
      setFailed(false);
      return s;
    } catch {
      // The server is unreachable or too old to know about accounts: let the
      // app through to show its own "cannot reach WEBILL" screens rather than
      // trapping everyone behind a sign-in form that cannot work.
      setFailed(true);
      return null;
    }
  }, []);

  useEffect(() => {
    refresh();
    // A session that ran out, or was ended from Settings on another machine:
    // put the sign-in screen back up instead of letting every screen fail.
    const onSignedOut = () => setState((s) => (s ? { ...s, signedIn: false, user: null } : s));
    window.addEventListener(SIGNED_OUT_EVENT, onSignedOut);
    return () => window.removeEventListener(SIGNED_OUT_EVENT, onSignedOut);
  }, [refresh]);

  if (!state && !failed) return <StartingNote />;

  const signedIn = !!state?.signedIn;
  const required = !!state?.required;
  const onDone = (user) => setState((s) => ({ ...(s || {}), anyAccount: true, required: true, signedIn: true, user }));

  if (failed || !required || signedIn) {
    return (
      <SignedInUser.Provider value={{
        user: state?.user || null, required, refresh,
        canSetup: !!state?.canSetup, minPasswordLength: state?.minPasswordLength || 10,
      }}>
        {children}
      </SignedInUser.Provider>
    );
  }

  return (
    <div className="app-lock-screen sign-in-screen">
      {state.canSetup
        ? <FirstAdminForm minLength={state.minPasswordLength || 10} onDone={onDone} />
        : state.anyAccount ? <LoginForm onDone={onDone} /> : <NeedsSetupOnPc />}
    </div>
  );
}
