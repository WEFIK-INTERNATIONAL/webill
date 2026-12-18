# WEBILL team web copy: setup on a free cloud server

This puts WEFIK's own copy of WEBILL on the internet at **https://app.webill.wefik.in**, behind a login. The team can then use it from any browser. It runs on a free Google Cloud server and is reached only through a free Cloudflare Tunnel.

What you get:

- **One set of books for the whole team.** They are kept on the server's disk.
- **A sign-in page.** Its login ID and password are set on the server only (step 3) and never reach the browser.
- **Optionally, a second lock in front (step 5):** only the team's email addresses can even reach the sign-in page.
- **A sign-in lasts 12 hours.** After that, or after an update, the open page goes to the sign-in page and back to where you were. Log out (bottom of the menu) wipes the app's data from that browser. The books are never kept in the browser for offline use.
- **Some things the desktop app can do are not available in the web copy:** phone pairing, self-update, restart, and opening folders. They would act on the server, not on your computer.

You need:

- a Google account with billing turned on (a card; the server itself costs nothing within the free limits);
- a free Cloudflare account;
- access to the **wefik.in** domain's settings at its registrar;
- admin access to the WEFIK-INTERNATIONAL/webill repository on GitHub.

About 45 minutes.

---

## 1. Create the free server (Google Cloud)

1. Open **console.cloud.google.com**, then **Compute Engine** and **VM instances**, then **Create instance**.
2. Set these. Anything else costs money:
   - **Region:** `us-central1` (Iowa), `us-west1` or `us-east1`. Only these three are free.
   - **Machine type:** series **E2**, then **e2-micro**.
   - **Boot disk:** **Debian 12**, **30 GB**, type **Standard persistent disk**. *Balanced* is not free.
   - **Firewall:** leave *Allow HTTP* and *Allow HTTPS* **unticked**. The tunnel needs no open ports.
3. Click **Create**.
4. **Set a budget alert now.** Go to **Billing**, then **Budgets & alerts**, then **Create budget**. Set the amount to **1 USD** with an email alert. Some users report a charge of about USD 3.65 a month for the server's internet (IPv4) address, while Google's free-tier page says it is free. The alert tells you within days if your account is charged. If it is, the free *Oracle Cloud Always Free* server is the alternative: the steps below are the same on it.

Good to know:

- **Data allowance:** the free server includes 1 GB a month of data out to the internet. Each new browser downloads the app once (about 4 MB, then kept by the browser), and daily use is small, so a small team stays well inside it.
- **Speed:** the server is in the US, so pages take a moment longer than on your own PC.

## 2. Install WEBILL on the server

Click **SSH** next to the server in the list. A terminal opens in your browser. Paste these blocks one at a time.

Memory for the build (the server has only 1 GB):

```bash
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile && echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

Node.js 26 (the version WEBILL's releases ship) and git:

```bash
curl -fsSL https://deb.nodesource.com/setup_26.x | sudo -E bash - && sudo apt-get install -y nodejs git
```

A user for the app with no login of its own, the program folder, and the books folder:

```bash
sudo useradd --system --create-home --home-dir /var/lib/webill --shell /usr/sbin/nologin webill
sudo mkdir -p /opt/webill /var/lib/webill/books/data && sudo chown -R webill:webill /opt/webill /var/lib/webill
echo 47371 | sudo -u webill tee /var/lib/webill/books/data/port.txt
```

A read-only key so the server can download the private code from GitHub:

```bash
sudo -u webill mkdir -p -m 700 /var/lib/webill/.ssh
sudo -u webill ssh-keygen -t ed25519 -N '' -f /var/lib/webill/.ssh/id_ed25519 -C webill-server
sudo -u webill sh -c 'ssh-keyscan github.com >> /var/lib/webill/.ssh/known_hosts'
sudo cat /var/lib/webill/.ssh/id_ed25519.pub
```

Copy the line it prints. On GitHub, open the repository and go to **Settings**, then **Deploy keys**, then **Add deploy key**. Paste the line, name it `webill-server`, and leave **Allow write access** off.

Then download and build the app:

```bash
sudo -u webill git clone git@github.com:WEFIK-INTERNATIONAL/webill.git /opt/webill
cd /opt/webill && sudo -u webill npm ci && sudo -u webill npm run build
```

## 3. Set the login and start it

```bash
sudo cp /opt/webill/packaging/web/webill.env.example /etc/webill.env && sudo chmod 600 /etc/webill.env
openssl rand -base64 18
sudo nano /etc/webill.env
```

In the editor:

- set `WEBILL_LOGIN_ID`;
- paste the random line from `openssl` as `WEBILL_PASSWORD`. It must be at least 12 characters; keep it in your password manager;
- keep `WEBILL_PUBLIC_HOST=app.webill.wefik.in`.

Save with Ctrl+O, Enter, Ctrl+X.

Start it, and have it start by itself after every reboot:

```bash
sudo cp /opt/webill/packaging/web/webill.service /etc/systemd/system/ && sudo systemctl daemon-reload && sudo systemctl enable --now webill
sudo journalctl -u webill -n 20 --no-pager
```

The log should say `WEBILL team web copy: https://app.webill.wefik.in (sign-in required)`. If it says a setting is missing or the password is too short, fix `/etc/webill.env` and run `sudo systemctl restart webill`.

## 4. Put it on the internet (Cloudflare Tunnel)

**First, wefik.in must use Cloudflare's free DNS:**

1. In Cloudflare, click **Add a domain**, enter `wefik.in` and choose the **Free** plan.
2. Cloudflare copies your existing DNS records. **Compare them with the records at your current DNS provider before going on**: the website's A/CNAME records, and the MX and TXT records for email. A missing record would take your website or email down.
3. At your domain registrar, replace the nameservers with the two Cloudflare gives you. It can take a few hours to switch over.

**Then the tunnel:**

1. In Cloudflare, open **Zero Trust**. If it asks, choose the **Free** plan.
2. Go to **Networks**, then **Tunnels**, then **Create a tunnel**, and choose **Cloudflared**. Name it `webill`.
3. Choose **Debian** and **64-bit**. Cloudflare shows install commands. Paste them into the server's SSH window: they install `cloudflared` and start it as a service.
4. Under **Public hostname**, set:
   - **Subdomain:** `app.webill`
   - **Domain:** `wefik.in`
   - **Service type:** `HTTP`
   - **URL:** `localhost:47371`

   Then click **Save**.
5. In the main Cloudflare dashboard for wefik.in, go to **SSL/TLS**, then **Edge Certificates**, and turn **Always Use HTTPS** on. The login only works over https.

Open **https://app.webill.wefik.in** and the sign-in page appears.

## 5. Recommended: only the team can reach the sign-in page (Cloudflare Access)

This is free for up to 50 people. With it, a stranger never sees the WEBILL sign-in page at all.

1. In **Zero Trust**, go to **Access**, then **Applications**, then **Add an application**, and choose **Self-hosted**.
2. Set **Application domain** to `app.webill.wefik.in`.
3. Add a policy named `WEFIK team` with **Action** set to **Allow** and **Include** set to **Emails**: the team's email addresses.
4. Under **Login methods**, use **One-time PIN**.

Opening the address now first asks for an email and sends a 6-digit code. Then comes WEBILL's own sign-in.

## 6. Quotation numbers (once)

Sign in, then open **Settings**, the **Invoices** tab, and the **Quotations** box:

1. **Prefix:** `WFK/QT`
2. **Year in the number:** the short year (`26-27`)
3. **Separator:** `/` and **Digits:** `3`
4. Click **Save quotation settings**. **Next quotation** now reads `WFK/QT/26-27/001`.

The setting is kept on the server with the books, so every team member's quotations follow the same series. Each quotation keeps its number once saved, and numbering starts again at 001 every April.

## 7. Backups

- **On the server:** the app keeps a daily backup of the books on the server's disk, as the desktop app does.
- **Off the server (do one of these):**
  - **In the app:** Settings, then Backups, then the Google Drive backup. If you use your own Google client ID for it, add `https://app.webill.wefik.in` to that client's **Authorized JavaScript origins** in Google Cloud, under **APIs & Services** and then **Credentials**.
  - **Or, once a month:** Settings, then Backups, then export everything, and keep the file on a WEFIK computer.

## 8. Updating, changing the password, problems

**Update to the latest code.** This signs everyone out, so save open work first:

```bash
cd /opt/webill && sudo -u webill git pull && sudo -u webill npm ci && sudo -u webill npm run build && sudo systemctl restart webill
```

**Change the login or password:** edit `/etc/webill.env` (step 3), then run `sudo systemctl restart webill`.

**It is not working:**

- `sudo systemctl status webill` and `sudo journalctl -u webill -n 50 --no-pager` show the app's last messages.
- `sudo systemctl status cloudflared` shows the tunnel.
- *Too many wrong tries* on the sign-in page: five wrong passwords in a row from one address mean waiting 15 minutes.
