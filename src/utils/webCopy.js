// v1.10.90 - the app's side of the WEFIK team web copy (server: webLogin.js).
// On the desktop app /api/auth/status says { online: false } and none of this
// shows. The offline copy of the books (the 'api-cache' cache, vite.config.js)
// is dropped whenever this browser is signed out, so it cannot be read later.

const dropOfflineBooks = () => (typeof caches !== 'undefined' ? caches.delete('api-cache').catch(() => false) : Promise.resolve(false));

export async function loadWebCopy() {
  try {
    const res = await fetch('/api/auth/status', { cache: 'no-store' });
    if (!res.ok) return { online: false, signedIn: false };
    const s = await res.json();
    return { online: !!s?.online, signedIn: !!s?.signedIn };
  } catch {
    return { online: false, signedIn: false };
  }
}

export async function logOut() {
  try { await fetch('/api/auth/logout', { method: 'POST' }); } catch { /* signed out on the server anyway when it expires */ }
  await dropOfflineBooks();
  location.assign('/login');
}

// The session ended (12 hours after signing in, or the server restarted): sign in again
// and come back to the same page.
export function toLogin() {
  dropOfflineBooks().finally(() => location.assign(`/login?next=${encodeURIComponent(location.pathname + location.search)}`));
}
