# Running the app online

**The WEFIK team web copy is set up as described in [WEB_COPY_SETUP.md](WEB_COPY_SETUP.md).** Follow that page, not general "deploy a Node app" guides.

What makes it safe to put online (v1.10.90), and what each guide elsewhere misses:

- **A login on the server.** The app runs in its web-copy mode only when `WEBILL_LOGIN_ID`, `WEBILL_PASSWORD` and `WEBILL_PUBLIC_HOST` are set. Every page and every data request then needs a signed-in session. Without those settings it is the desktop app, with no login, and must not be put online.
- **It still listens only on the computer it runs on** (`127.0.0.1`). Cloudflare Tunnel, running on the same server, is the only way in. No port is opened.
- **The books are files on that server's disk** (in `FGSB_HOME`). That is why it runs on a small always-on server, not on Vercel or Supabase: those keep no files, so the books would be lost.

Hosting on Railway, Render, Fly.io, Vercel, Supabase, or a server reached by its own open port is **not** supported.
