// Sign out, in the top bar next to the PIN's Lock button. Shown only when
// sign-in is on, so a single-user install on one PC never sees it.
import { LogOut } from 'lucide-react';
import { BarButton } from './PageHeader';
import { useSignedInUser } from './SignIn';
import { signOut } from '../store';

export default function SignOutButton() {
  const { user, required } = useSignedInUser();
  if (!required || !user) return null;
  const out = async () => {
    try { await signOut(); } catch { /* the session may already be gone */ }
    // The cookie is cleared server-side; a reload lands on the sign-in screen.
    if (typeof location !== 'undefined') location.reload();
  };
  return (
    <BarButton icon={LogOut} label="Sign out" onClick={out}
      title={`Signed in as ${user.name || user.username} — sign out`} />
  );
}
