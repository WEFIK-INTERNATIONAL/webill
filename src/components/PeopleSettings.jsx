// Settings → Privacy & Security → "People and sign-in".
//
// Everyone sees the top half: who they are signed in as, a way to change their
// own password, and sign out. Administrators also get the list of people, with
// add, rename, change role, switch off and remove (server.js refuses the
// admin-only calls whatever this file renders, so the UI only decides what is
// worth showing).
import { useCallback, useEffect, useState } from 'react';
import { Users, KeyRound, LogOut, UserPlus, Trash2, ShieldCheck, User } from 'lucide-react';
import HelpButton from './HelpButton';
import { toast } from './Toast';
import { useSignedInUser, FirstAdminForm } from './SignIn';
import {
  listUsers, addUser, updateUser, removeUser,
  changeMyPassword, signOut, signOutEverywhere,
} from '../store';
import { APP_NAME } from '../brand';

const MIN_PASSWORD = 10;
const say = (err, fallback) => err?.body?.error || fallback;
// Signing out drops the cookie, so the simplest correct next step is a reload:
// SignInGate asks the server again and puts the sign-in screen up.
const reload = () => { if (typeof location !== 'undefined') location.reload(); };

const ROLE_NOTE = {
  admin: 'Can do everything, including managing people here.',
  member: 'Can do all the billing work, but cannot add or remove people.',
};

function MyAccount({ me }) {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [busy, setBusy] = useState(false);
  const mismatch = again.length > 0 && next !== again;

  const save = async (e) => {
    e.preventDefault();
    if (busy || mismatch || next.length < MIN_PASSWORD) return;
    setBusy(true);
    try {
      await changeMyPassword(current, next);
      // The server ends this person's other sessions on a password change,
      // but keeps the one that made the change: no reload needed.
      toast('Password changed. Your other devices have been signed out.', 'success');
      setOpen(false); setCurrent(''); setNext(''); setAgain('');
    } catch (err) {
      toast(say(err, err?.status === 401 ? 'That is not your current password.' : 'Could not change the password.'), 'error');
    } finally { setBusy(false); }
  };

  const out = async (everywhere) => {
    try {
      await (everywhere ? signOutEverywhere() : signOut());
    } catch { /* the cookie may already be gone; reload lands on sign-in either way */ }
    reload();
  };

  return (
    <div className="people-me">
      <div className="people-me-who">
        <span className="people-avatar" aria-hidden="true">{(me.name || me.username).trim().charAt(0).toUpperCase()}</span>
        <span>
          <strong>{me.name || me.username}</strong>
          <span className="text-muted people-me-sub">
            {me.username}{me.role === 'admin' ? ' · Administrator' : ''}
          </span>
        </span>
      </div>
      <div className="people-me-actions">
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setOpen((v) => !v)}
          title="Change the password you sign in with">
          <KeyRound size={14} aria-hidden="true" /> Change my password
        </button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => out(false)}
          title={`Sign out of ${APP_NAME} on this device`}>
          <LogOut size={14} aria-hidden="true" /> Sign out
        </button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => out(true)}
          title="Sign out on every device, in case one was lost">
          Sign out everywhere
        </button>
      </div>
      {open && (
        <form className="people-form" onSubmit={save}>
          <label className="form-label" htmlFor="pw-current">Current password</label>
          <input id="pw-current" className="form-input" type="password" autoComplete="current-password"
            value={current} onChange={(e) => setCurrent(e.target.value)} disabled={busy} />
          <label className="form-label" htmlFor="pw-next">New password</label>
          <input id="pw-next" className="form-input" type="password" autoComplete="new-password"
            value={next} onChange={(e) => setNext(e.target.value)} disabled={busy} />
          <p className="people-hint">At least {MIN_PASSWORD} characters. Three unrelated words work well.</p>
          <label className="form-label" htmlFor="pw-again">New password again</label>
          <input id="pw-again" className="form-input" type="password" autoComplete="new-password"
            value={again} onChange={(e) => setAgain(e.target.value)} disabled={busy} />
          {mismatch && <p className="app-lock-error" role="alert">The two passwords are different.</p>}
          <div className="people-form-actions">
            <button type="submit" className="btn btn-primary btn-sm" disabled={busy || mismatch || next.length < MIN_PASSWORD || !current}>
              {busy ? 'Saving…' : 'Save new password'}
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setOpen(false)} disabled={busy}>Cancel</button>
          </div>
        </form>
      )}
    </div>
  );
}

function AddPerson({ onAdded }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', username: '', password: '', role: 'member' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    if (busy || !form.username.trim() || form.password.length < MIN_PASSWORD) return;
    setBusy(true);
    try {
      await addUser(form);
      toast(`${form.name || form.username} can now sign in. Give them the password you just set and ask them to change it.`, 'success');
      setForm({ name: '', username: '', password: '', role: 'member' });
      setOpen(false);
      onAdded();
    } catch (err) {
      toast(say(err, 'Could not add this person.'), 'error');
    } finally { setBusy(false); }
  };

  if (!open) {
    return (
      <button type="button" className="btn btn-secondary btn-sm people-add" onClick={() => setOpen(true)}
        title="Give someone else their own sign-in">
        <UserPlus size={14} aria-hidden="true" /> Add a person
      </button>
    );
  }
  return (
    <form className="people-form" onSubmit={save}>
      <label className="form-label" htmlFor="new-name">Name <span className="text-muted">(optional)</span></label>
      <input id="new-name" className="form-input" type="text" value={form.name} onChange={set('name')} disabled={busy} />
      <label className="form-label" htmlFor="new-user">Username</label>
      <input id="new-user" className="form-input" type="text" autoCapitalize="none" autoCorrect="off" spellCheck="false"
        value={form.username} onChange={set('username')} disabled={busy} />
      <label className="form-label" htmlFor="new-pass">First password</label>
      <input id="new-pass" className="form-input" type="password" autoComplete="new-password"
        value={form.password} onChange={set('password')} disabled={busy} />
      <p className="people-hint">At least {MIN_PASSWORD} characters. They can change it themselves once they are in.</p>
      <label className="form-label" htmlFor="new-role">Role</label>
      <select id="new-role" className="form-input" value={form.role} onChange={set('role')} disabled={busy}>
        <option value="member">Member</option>
        <option value="admin">Administrator</option>
      </select>
      <p className="people-hint">{ROLE_NOTE[form.role]}</p>
      <div className="people-form-actions">
        <button type="submit" className="btn btn-primary btn-sm" disabled={busy || !form.username.trim() || form.password.length < MIN_PASSWORD}>
          {busy ? 'Adding…' : 'Add person'}
        </button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setOpen(false)} disabled={busy}>Cancel</button>
      </div>
    </form>
  );
}

function PersonRow({ person, isMe, lastAdmin, onChanged }) {
  const [busy, setBusy] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [pass, setPass] = useState('');
  const off = !!person.disabledAt;
  // WEBILL refuses to leave a books folder with nobody able to manage it, so
  // these are not offered rather than offered and then refused.
  const why = lastAdmin ? 'The only administrator. Make someone else an administrator first.' : '';

  const change = async (changes, done) => {
    setBusy(true);
    try {
      await updateUser(person.id, changes);
      if (done) toast(done, 'success');
      onChanged();
    } catch (err) {
      toast(say(err, 'Could not save that change.'), 'error');
    } finally { setBusy(false); }
  };

  const drop = async () => {
    const who = person.name || person.username;
    if (!window.confirm(`Remove ${who}? They will not be able to sign in. Invoices they made stay exactly as they are.`)) return;
    setBusy(true);
    try {
      await removeUser(person.id);
      toast(`${who} has been removed.`, 'success');
      onChanged();
    } catch (err) {
      toast(say(err, 'Could not remove this person.'), 'error');
    } finally { setBusy(false); }
  };

  const saveReset = async (e) => {
    e.preventDefault();
    if (pass.length < MIN_PASSWORD) return;
    await change({ password: pass }, `New password set. ${person.name || person.username} has been signed out everywhere.`);
    setPass(''); setResetting(false);
  };

  return (
    <li className={`people-row${off ? ' people-row-off' : ''}`}>
      <span className="people-avatar" aria-hidden="true">{(person.name || person.username).trim().charAt(0).toUpperCase()}</span>
      <span className="people-row-who">
        <strong>{person.name || person.username}{isMe ? ' (you)' : ''}</strong>
        <span className="text-muted people-row-sub">
          {person.username}
          {person.role === 'admin' && <> · <ShieldCheck size={12} aria-hidden="true" /> Administrator</>}
          {off && ' · Switched off'}
        </span>
      </span>
      <span className="people-row-actions">
        <select className="form-input people-role" value={person.role} disabled={busy || lastAdmin}
          aria-label={`Role for ${person.username}`} title={why || undefined}
          onChange={(e) => change({ role: e.target.value }, 'Role changed.')}>
          <option value="member">Member</option>
          <option value="admin">Administrator</option>
        </select>
        <button type="button" className="btn btn-secondary btn-sm" disabled={busy}
          onClick={() => setResetting((v) => !v)} title="Set a new password for this person">
          <KeyRound size={14} aria-hidden="true" /> Reset password
        </button>
        <button type="button" className="btn btn-secondary btn-sm" disabled={busy || lastAdmin}
          onClick={() => change({ disabled: !off }, off ? 'Signed back on.' : 'Switched off. Their open sessions have ended.')}
          title={why || (off ? 'Let this person sign in again' : 'Stop this person signing in, without removing anything')}>
          {off ? 'Switch on' : 'Switch off'}
        </button>
        {!isMe && (
          <button type="button" className="btn btn-secondary btn-sm people-remove" disabled={busy || lastAdmin} onClick={drop}
            title={why || "Remove this person's sign-in for good"}>
            <Trash2 size={14} aria-hidden="true" /> Remove
          </button>
        )}
      </span>
      {resetting && (
        <form className="people-form people-reset" onSubmit={saveReset}>
          <label className="form-label" htmlFor={`reset-${person.id}`}>New password for {person.name || person.username}</label>
          <input id={`reset-${person.id}`} className="form-input" type="text" autoComplete="off"
            value={pass} onChange={(e) => setPass(e.target.value)} disabled={busy} />
          <p className="people-hint">At least {MIN_PASSWORD} characters. Shown as you type so you can pass it on, then ask them to change it.</p>
          <div className="people-form-actions">
            <button type="submit" className="btn btn-primary btn-sm" disabled={busy || pass.length < MIN_PASSWORD}>Set password</button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setResetting(false); setPass(''); }} disabled={busy}>Cancel</button>
          </div>
        </form>
      )}
    </li>
  );
}

// Turning sign-in on for a books folder that has none: a deliberate step, not
// something sprung on someone who only wanted to open their invoices.
function TurnOnSignIn({ minLength }) {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <button type="button" className="btn btn-primary btn-sm people-add" onClick={() => setOpen(true)}
        title="Require a username and password to open WEBILL">
        <ShieldCheck size={14} aria-hidden="true" /> Turn sign-in on
      </button>
    );
  }
  return <FirstAdminForm inSettings minLength={minLength} onDone={reload} />;
}

export default function PeopleSettings() {
  const { user, required, canSetup, minPasswordLength } = useSignedInUser();
  const [people, setPeople] = useState(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    listUsers()
      .then((r) => { setPeople(r.users || []); setFailed(false); })
      .catch(() => setFailed(true));
  }, []);

  useEffect(() => { if (required && user) load(); }, [required, user, load]);

  // A single-user install on one PC: no accounts, nothing to manage. Say how
  // to turn sign-in on rather than showing an empty card.
  if (!required || !user) {
    return (
      <>
        <h3 className="section-title people-title"><Users size={18} aria-hidden="true" /> People and sign-in
          <HelpButton title="People and sign-in" doc="security#sign-in" size={16} /></h3>
        <p className="text-muted people-hint people-hint-block">
          Nobody has to sign in to this copy of {APP_NAME}: it is open to whoever is at
          this computer. That is right for one person on one PC, and it stays that way
          until you say otherwise. Turn sign-in on before sharing this computer, or
          before putting {APP_NAME} on the network, and everyone gets their own
          username and password — checked by {APP_NAME}&rsquo;s own server, on every request.
        </p>
        {canSetup
          ? <TurnOnSignIn minLength={minPasswordLength} />
          : <p className="people-hint">The first account can only be made on the computer running {APP_NAME}, not over the network.</p>}
      </>
    );
  }

  const admin = user.role === 'admin';
  const admins = (people || []).filter((p) => p.role === 'admin' && !p.disabledAt).length;
  return (
    <>
      <h3 className="section-title people-title"><Users size={18} aria-hidden="true" /> People and sign-in
        <HelpButton title="People and sign-in" doc="security#sign-in" size={16} /></h3>
      <MyAccount me={user} />

      {admin && (
        <div className="people-list-wrap">
          <h4 className="people-subtitle"><User size={15} aria-hidden="true" /> Everyone who can sign in</h4>
          {failed && <p className="app-lock-error" role="alert">Could not load the list of people.</p>}
          {people && (
            <ul className="people-list">
              {people.map((p) => (
                <PersonRow key={p.id} person={p} isMe={p.id === user.id} onChanged={load}
                  lastAdmin={p.role === 'admin' && !p.disabledAt && admins === 1} />
              ))}
            </ul>
          )}
          <AddPerson onAdded={load} />
          <p className="people-hint">
            Removing someone does not touch their invoices. Switching someone off is the
            reversible version: they cannot sign in, and their open sessions end at once.
          </p>
        </div>
      )}
    </>
  );
}
