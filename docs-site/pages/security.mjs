// "Is my data safe in this app?" (asked by users; the maintainer
// wanted it answered in the first run and in the docs). Every sentence here was
// checked against the code. When the app starts contacting a new address, or
// stops, update #what-it-connects-to: it is the list people rely on.
import { SITE } from '../site.mjs';

const ui = (s) => `<span class="ui">${s}</span>`;

export default [
{
  slug: 'security',
  title: 'Is it safe? Security and privacy',
  nav: 'Is it safe?',
  lead: 'Plain answers for anyone wondering whether it is safe to keep their business books in it: where your data is, what the app connects to, and how to check that for yourself.',
  body: `
<div class="note tip"><strong>The short answer</strong>
<p>Your invoices, clients and settings are saved as files on your own computer. There is no cloud server of ours, no account with us to create, no ads and no tracking, and none of your business data is sent to us. On one computer used by one person, WEBILL asks for nothing at all; share it with colleagues and it asks everyone to <a href="#sign-in">sign in</a> with their own username and password.</p>
<p><b>Don't take our word for it:</b> switch off your internet and use the app (it all works), or turn on <a href="#offline-mode">Offline mode</a> so it never goes online by itself. See <a href="#check-yourself">Check it yourself</a>.</p></div>

<section id="your-data-stays">
<h2>Your data stays on your computer</h2>
<ul>
  <li><strong>Saved as files on your PC.</strong> Every invoice, client, product, payment and setting is a file in the <code>_system\\data</code> folder inside the app's folder. Saved invoice PDFs go in the <b>Saved Invoices</b> folder next to it.</li>
  <li><strong>No signup, no account with us.</strong> There is nothing to register for and no email address to give. WEBILL&rsquo;s own <a href="#sign-in">sign-in</a>, when you switch it on, lives entirely in your own data folder: the accounts are yours, on your machine, and we never see them.</li>
  <li><strong>No cloud server.</strong> We do not run a server that holds your books. There is nothing of yours on our side to leak or to lose.</li>
  <li><strong>Google Drive only if you set it up.</strong> If you choose to connect your own Google Drive (Settings → Data &amp; Backups → Google Drive), copies of your invoice PDFs and backups go to <i>your</i> Drive. Nothing goes there until you do. See <a href="settings.html#google-drive">Google Drive</a>.</li>
</ul>
<p>One honest limit: the data files are not encrypted. Anyone who can sign in to your Windows or Mac account can open that folder, the same as your other documents. Protect the computer with its own password, and see <a href="#what-you-should-do">What you should do</a>.</p>
</section>

<section id="sign-in">
<h2>Sign-in and people</h2>
<p>On a fresh books folder WEBILL asks for nothing: open it and start working. That is right for one person on one computer, and it stays the default. The moment you want more than that &mdash; a shared desk, colleagues, or the app reachable over the network &mdash; make the first account and sign-in turns on for everyone.</p>
<p>Open ${ui('Settings')} &rarr; <b>Privacy &amp; Security</b> &rarr; <b>People and sign-in</b> to see who can sign in. The first account can only be made on the computer running WEBILL, never over the network, so nobody who stumbles on a new installation can claim your books.</p>
<h3>What it actually checks</h3>
<ul>
  <li><strong>The server checks, not the screen.</strong> Every request for an invoice, a client or a report is refused unless it carries a live session. Knowing the web address is not enough, and neither is reloading the page.</li>
  <li><strong>Passwords are never stored.</strong> Only a slow, salted hash of each password is kept (scrypt). Someone who copied the accounts file still could not read the passwords out of it, and that file is written so that only your own operating-system account can open it.</li>
  <li><strong>Wrong tries are slowed down.</strong> After five wrong passwords that username waits 30 seconds, then a minute, then longer, up to a quarter of an hour. Guessing a password by trying millions of them is not practical.</li>
  <li><strong>The answer gives nothing away.</strong> A wrong username and a wrong password produce exactly the same message, and take exactly the same time, so the sign-in screen cannot be used to find out who works here.</li>
  <li><strong>Sessions end.</strong> A session that is idle for twelve hours, or thirty days old, stops working. Signing out ends it on the server, so a stolen session cookie dies with it rather than lasting until it expires.</li>
  <li><strong>Other websites are refused.</strong> A page you visit elsewhere cannot make your signed-in browser do anything in WEBILL: requests that change something are refused unless they come from WEBILL itself.</li>
</ul>
<h3>Administrators and members</h3>
<p>Everyone can do the billing work: invoices, quotations, payments, purchases, stock, reports. <b>Administrators</b> can also add people, remove them, change their role, switch them off and set a new password for someone who has forgotten theirs. WEBILL will not let the last administrator be removed, demoted or switched off, so a books folder can never end up with nobody able to manage it.</p>
<p>Switching someone off is the reversible version of removing them: they cannot sign in, their open sessions end at once, and nothing they made is touched. Removing someone does not change or delete a single invoice either.</p>
<h3>Sign-in and the PIN are different things</h3>
<p>The <a href="settings.html#lock">PIN lock</a> is a screen lock for stepping away from your desk: it hides the app in your browser and asks for a PIN to bring it back. Sign-in is who you are, and it is checked on the server. They work together, and the PIN sits inside your signed-in session. If you share the app with anyone, sign-in is the one that matters.</p>
<h3>Forgotten passwords</h3>
<p>Ask an administrator to set you a new one in ${ui('Settings')} &rarr; <b>People and sign-in</b>; your old sessions end when they do. If the only administrator&rsquo;s password is lost, the accounts can be reset from the computer running WEBILL, by moving <code>accounts.json</code> out of the <code>data</code> folder while the app is closed &mdash; your invoices and clients are not in that file and are not affected.</p>
</section>

<section id="no-internet-needed">
<h2>It works without internet</h2>
<p>Everything you do day to day works offline: making and printing invoices, PDFs, payments, stock, purchases, expenses, reports, GSTR-1 and GSTR-3B files, backups, and reading a supplier's bill from a photo (OCR). The app runs on your computer and opens in your browser, but it is not a website.</p>
<p>Internet is needed only to install the app, to update it, and for the optional things listed below. When you are offline the app simply skips them; your work is not affected. Everything the app needs to run, even its font, is inside the app folder.</p>
</section>

<section id="offline-mode">
<h2>Offline mode: never go online by itself</h2>
<p>Click the gear at the top right of any screen, then ${ui('Offline mode: off')} and ${ui('Turn Offline mode on')}, or tick <b>Offline mode</b> in ${ui('Settings')} → <b>Privacy &amp; internet</b>. While it is on, the row in the gear menu says ${ui('Offline mode: on')}, in orange, with a line through the Wi-Fi sign. From then on the app makes no internet connection by itself:</p>
<ul>
  <li>no automatic check for a new version;</li>
  <li>no automatic copy of each invoice PDF to Google Drive.</li>
</ul>
<p>Things you click still work when you click them: ${ui('Check for Updates')} and ${ui('Update')}, the ${ui('?')} help pages, ${ui('Report')}, WhatsApp and other links, and ${ui('Save to Drive')}. The setting is kept in the app's data folder, so the app's own server obeys it too. The same card lists everything that uses the internet, and when.</p>
</section>

<section id="what-it-connects-to">
<h2>Every address the app connects to</h2>
<p>This is the complete list. Apart from these, the app talks only to itself on your own computer.</p>
<h3>By itself, while the app is open</h3>
<div class="table-wrap"><table>
  <tr><th>Address</th><th>When</th><th>Why, and what is sent</th></tr>
  <tr><td><code>webill.wefik.in</code> (${SITE.publisher.name})</td><td>About 5 seconds after the app opens, every 6 hours while it stays open, and when you click ${ui('Check for Updates')} in Settings</td><td>Asks which version is the newest, so the app can tell you an update is ready. Nothing about you or your business is sent.</td></tr>
</table></div>
<p><a href="#offline-mode">Offline mode</a> stops this.</p>
<h3>Only when you do something</h3>
<div class="table-wrap"><table>
  <tr><th>Address</th><th>When</th><th>Why</th></tr>
  <tr><td><code>webill.wefik.in</code> (${SITE.publisher.name})</td><td>When you install, or click ${ui('Update')}</td><td>Downloads the app itself (the release ZIP). The app will download an update from this address and no other.</td></tr>
  <tr><td><code>nodejs.org</code></td><td>During install or update, only if your computer has no recent Node.js</td><td>Downloads Node.js, the engine the app runs on, into the app's own folder. On Windows, if that fails, the installer asks before using Windows' own installer (winget).</td></tr>
  <tr><td><code>registry.npmjs.org</code></td><td>Only if the app's packages are missing or damaged and the launcher repairs them</td><td>Downloads the app's packages again. The release ZIP already contains them, so this normally never happens.</td></tr>
  <tr><td><code>accounts.google.com</code>, <code>www.googleapis.com</code> (Google)</td><td>Only after you set up Google Drive with your own Google key and sign in</td><td>Signs in to your Google account and saves invoice PDFs and backups to your Drive. The app can see only the files it put there itself. Offline mode stops the automatic copy of each PDF.</td></tr>
  <tr><td><code>wefik.in</code> (these help pages)</td><td>When you click a ${ui('?')} button or the User Guide</td><td>Opens this guide in your browser.</td></tr>
  <tr><td>Your email program</td><td>When you click ${ui('Report')} or Report a problem</td><td>Opens an email to ${SITE.supportEmail} with the problem details filled in. See <a href="#problem-reports">Problem reports</a>.</td></tr>
  <tr><td>WhatsApp, the GST portal, NSDL and other links</td><td>When you click them</td><td>Ordinary links that open in your browser, such as sharing an invoice on WhatsApp or opening the GST portal.</td></tr>
</table></div>
<p>There is nothing else: no analytics service, no advertising network, no error-tracking service, and no server of ours that receives your data.</p>
<p>For IT people: the app's Content Security Policy limits what the page may load or contact to the addresses above. The update check is made by the app's own server, not by the page, and the only host it will download an update from is <code>webill.wefik.in</code> over HTTPS. Google Drive is called from the page.</p>
</section>

<section id="no-tracking">
<h2>No tracking, no ads, nothing sent to us</h2>
<ul>
  <li><strong>No analytics.</strong> The app does not count your clicks, screens or invoices, and does not report how you use it.</li>
  <li><strong>No ads</strong>, and no paid version that unlocks features.</li>
  <li><strong>No data sent to us.</strong> We never see your invoices, clients, amounts, GSTIN or bank details. We do not even know how many people use the app.</li>
</ul>
</section>

<section id="why-free">
<h2>Who sees your data?</h2>
<p>Nobody outside this computer, unless you send it somewhere yourself.</p>
<ul>
  <li><strong>There is no WEBILL cloud.</strong> The app runs on your own computer and writes your books to your own data folder. ${SITE.publisher.name} runs no server that holds them, so there is nothing for us to look at, lose or be asked to hand over.</li>
  <li><strong>No tracking, no analytics, no ads.</strong> Nothing about how you use the app is collected or sent anywhere.</li>
  <li><strong>Built and owned by ${SITE.publisher.name}.</strong> WEBILL is ${SITE.publisher.legal}'s own software, not a service rented from another company. No outside vendor can change the terms, start charging, or decide what the app may do with your books. See <a href="support.html#ownership">Ownership and licence</a>.</li>
  <li><strong>It goes online for very little.</strong> Exactly which addresses the app may contact, and why, is in <a href="#what-it-connects-to">the list above</a>. Offline mode stops even those.</li>
</ul>
</section>

<section id="network">
<h2>Other computers cannot open it</h2>
<p>The app has a small built-in server that your browser talks to. It listens only on this computer's own internal address, <code>127.0.0.1</code>, so other computers on your Wi-Fi or office network cannot open the app or read your data.</p>
<p><b>Unless you turn on phone access.</b> With ${ui('Use on phone or tablet')} on (Settings → Privacy &amp; Security), the app also answers your own Wi-Fi, over an encrypted connection, and only devices you paired with a QR code and your PIN get in. It is off until you turn it on, and turning it off cuts every phone off at once. See <a href="phone.html">Use on a phone or tablet</a> and <a href="phone.html#how-safe">how it is kept safe</a>.</p>
<p>It also refuses requests from other websites: a web page you visit cannot quietly read your books from the app in the background.</p>
<p><b>A computer shared by several people with their own Windows, Mac or Linux logins:</b> the address <code>127.0.0.1</code> belongs to the whole computer, so someone signed in with another login on the same computer at the same time could also reach the app while it is running. Turn on WEBILL&rsquo;s own <a href="#sign-in">sign-in</a>, which its server checks on every request, and the <a href="settings.html#lock">PIN lock</a> on top of it for stepping away from the desk.</p>
<p>This is also why several people cannot use it from different computers at the same time. See <a href="limitations.html#multi-user">Several people, or several computers</a>.</p>
</section>

<section id="host-online">
<h2>Can I put it online, on Railway, Render or a server?</h2>
<p><strong>Yes, with care, and only once you have set up sign-in.</strong> WEBILL is still made to run on one computer and keep your books in its own folder &mdash; that is the safe default, and most people should stay there. But it no longer refuses outright, because it now has a login of its own.</p>
<p>What changed, and what it means:</p>
<ul>
  <li><strong>WEBILL now has a real sign-in.</strong> Its own server checks who you are on every single request, not just the screen in your browser. See <a href="#sign-in">Sign-in and people</a> below.</li>
  <li><strong>It still listens on your own computer only</strong> (<code>127.0.0.1</code>, see <a href="#network">above</a>). To reach it from elsewhere you put a reverse proxy in front of it &mdash; something that terminates HTTPS and forwards to the app &mdash; and switch on the proxy mode described in <code>docs/DEPLOY_ONLINE.md</code> in the app&rsquo;s own folder. Both of those are deliberate, separate steps, so nothing is exposed by accident.</li>
  <li><strong>It still has no database.</strong> Your books are files in the <code>data</code> folder. On a hosting plan whose disk is wiped on restart, they would be lost: the server needs real, persistent, backed-up storage. This rules out most free plans.</li>
  <li><strong>One server, one books folder.</strong> Several people can use that one server at the same time, each with their own sign-in. What you cannot do is run two copies of the server on the same folder; WEBILL refuses that, to protect the files.</li>
</ul>
<p>Hosting it online does mean your books sit on a machine you have to look after: HTTPS, backups, updates and the sign-in accounts are all yours to keep in order. If that is not something you want to take on, keep the app on one computer and take a <a href="backup.html">backup</a> often. To move to a new computer, see <a href="backup.html#move-pc">moving to a new computer</a>. Using the app from a phone or tablet on the <b>same Wi-Fi</b> needs no hosting at all: see <a href="phone.html">Use on a phone or tablet</a>.</p>
</section>

<section id="check-yourself">
<h2>Check it yourself</h2>
<p>You don't have to trust what we write. Any of these takes a few minutes and needs no technical skill except the last two.</p>
<ol>
  <li><strong>Switch the internet off.</strong> Turn off Wi-Fi (or unplug the cable), close the app and open it again. Make an invoice, download its PDF, print it, record a payment and open Reports. Everything works. That is because nothing the app does with your books needs the internet.</li>
  <li><strong>Turn on Offline mode</strong> (above) and leave it on. The app then goes online only when you click something that needs it.</li>
  <li><strong>Watch its connections.</strong> On Windows, open <b>Resource Monitor</b> (press Windows key + R, type <code>resmon</code>, press Enter), open the <b>Network</b> tab and look at <b>node.exe</b>, the program the app runs on. With Offline mode on, it has no connections outside your computer. On a Mac, use Activity Monitor's <b>Network</b> tab. Your browser is listed separately: the app's page uses it only for the things in <a href="#what-it-connects-to">the list above</a>.</li>
  <li><strong>Block it in the firewall.</strong> In Windows Defender Firewall's <b>Advanced settings</b>, add an <b>Outbound rule</b> that blocks the app's <code>node.exe</code> (in the app folder's <code>_system\\node</code> folder, or <code>C:\\Program Files\\nodejs</code>). The app keeps working; only the update check stops. Remove the rule to update.</li>
</ol>
</section>

<section id="code-and-trust">
<h2>You cannot read the code — what you can still check</h2>
<p>WEBILL is ${SITE.publisher.legal}'s own software and its code is not published, so "read it yourself" is not on offer here. What the app does with your data is still something you can watch from the outside, without taking anyone's word for it.</p>
<ul>
  <li><strong>Watch its connections.</strong> With Offline mode on, the app makes no connection outside your computer at all. <a href="#check-yourself">Check it yourself</a> above shows how to see that in Resource Monitor or Activity Monitor.</li>
  <li><strong>Block it in the firewall.</strong> Block the app's <code>node.exe</code> outbound and keep using it. Everything but the update check carries on working, which shows nothing else needed the internet.</li>
  <li><strong>Look at your own files.</strong> Your books are plain files in your data folder, not a sealed database. Open the <code>data</code> folder and you can see every invoice the app has saved, and copy the lot onto a USB disk whenever you like.</li>
  <li><strong>Use it with the internet off.</strong> Pull the cable out and make an invoice, print it, take the PDF and open Reports. All of it works.</li>
</ul>
<p>Inside ${SITE.publisher.name}, the code and who may change it are ${SITE.publisher.name}'s own responsibility, which is the point of owning the product rather than renting it: a problem gets fixed by us, on our own schedule, without asking a vendor.</p>
</section>

<section id="install-safety">
<h2>Is the install safe?</h2>
<ul>
  <li><strong>No administrator rights.</strong> The install line puts the app in your own user folder (Windows: <code>%LOCALAPPDATA%\\Programs\\Free GST Billing</code>; Mac: <code>Applications</code> in your home folder). It does not change Windows system files, add a Windows service or ask for an admin password.</li>
  <li><strong>From the official place only.</strong> The install line downloads the script and the app from <code>webill.wefik.in</code>, over a secure (HTTPS) connection, and the app will not take an update from any other address.</li>
  <li><strong>Your data is never touched.</strong> Installing over an existing copy backs up your data to <code>Documents\\FreeGSTBill Backups</code> first and replaces only the app's own files.</li>
</ul>
<h3>Why Windows or the Mac may show a warning for the ZIP</h3>
<p>The app is <b>not code-signed</b>. So when you open the downloaded ZIP's launcher, Windows may show <b>"Windows protected your PC"</b> and a Mac may say it <b>cannot check the app</b>. That message means "this program is not signed by a paid certificate". It does not mean a virus was found. See <a href="install.html#windows-protected">"Windows protected your PC"</a>.</p>
<p>The one-line install shows no such warning because Windows and macOS put that check only on files marked as downloaded from the internet. Browsers add that mark; PowerShell and Terminal, which the install line uses, do not. It is not because the app was approved or certified by Microsoft or Apple; it was not.</p>
</section>

<section id="backups-and-lock">
<h2>Backups and the PIN lock</h2>
<ul>
  <li><strong>Daily automatic backups.</strong> Every day the app copies all your data into a dated backup and keeps the last 30 days. See <a href="backup.html#automatic-backups">Daily backups</a>.</li>
  <li><strong>A copy on another drive.</strong> Choose a second folder (another drive, a USB disk, a synced folder) and every daily backup is copied there too, so a failed hard disk does not take your books with it. See <a href="backup.html#backup-copy">Keeping a copy somewhere else</a>.</li>
  <li><strong>Before every update</strong>, the installer and the updater back up your data first.</li>
  <li><strong>PIN lock (optional).</strong> On a computer others use, turn on a 6 or 8 digit PIN in Settings → Privacy &amp; Security → App lock. The PIN is stored only as a scrambled check value (a salted hash), never as the digits, and after five wrong tries in a row it makes you wait 30 seconds. It locks the app's screens; it does not encrypt the files. See <a href="settings.html#lock">App lock</a>.</li>
</ul>
</section>

<section id="problem-reports">
<h2>Problem reports</h2>
<p>When something goes wrong, the app notes it in the <a href="troubleshooting.html#problem-log">Problem log</a> on your computer. Nothing is sent anywhere by itself.</p>
<p>Only when <i>you</i> click ${ui('Report')} does it open an email to ${SITE.supportEmail}, filled in with the error and your app, browser and computer type. Before that, private details are removed: GSTIN, PAN, phone numbers, email addresses, UPI IDs, IFSC codes, long numbers such as bank account numbers, and your Windows user name. You see the whole message before anything leaves, and it is sent only if you send it.</p>
</section>

<section id="updates-and-security-fixes">
<h2>Updates and security fixes</h2>
<ul>
  <li><strong>Regular updates.</strong> New features come once a month and bug fixes every week, with urgent fixes sooner. The app tells you when one is ready; see <a href="update.html">Updating</a>.</li>
  <li><strong>Watched for known problems.</strong> The code libraries the app uses are watched for published vulnerabilities, and a known security problem in one of them is fixed in an update.</li>
  <li><strong>Only what the app needs.</strong> The download contains the built app and only the packages its server needs to run. Developer tools are left out.</li>
</ul>
</section>

<section id="what-you-should-do">
<h2>What you should do</h2>
<ul>
  <li><strong>Download only from the official place</strong>: <a href="${SITE.site}">${new URL(SITE.site).host}</a>, or the install line on these pages. A copy from anywhere else — another website, a YouTube link, forwarded on WhatsApp — is not ours and may have been changed.</li>
  <li><strong>Keep Windows or macOS up to date</strong>, and keep its built-in antivirus on.</li>
  <li><strong>Put a password on your computer account</strong>, and turn on the app's PIN lock if others use the same PC.</li>
  <li><strong>Keep a backup copy on another drive</strong> or a USB disk (see <a href="backup.html#backup-copy">Keeping a copy somewhere else</a>).</li>
  <li><strong>Keep the app updated</strong>: click ${ui('Update')} when it tells you a new version is ready.</li>
</ul>
</section>

<section id="report-a-security-issue">
<h2>Found a security problem?</h2>
<p>Please report it privately, not in a public issue, so it can be fixed before anyone misuses it:</p>
<ul>
  <li><strong>Email</strong>: <a href="mailto:${SITE.supportEmail}">${SITE.supportEmail}</a> with <code>SECURITY</code> in the subject. Please do not post it in a group chat or anywhere public.</li>
</ul>
<p>Use made-up data when you describe it, never real invoices or GSTINs. The full policy is in <b>SECURITY.md</b>, which ships with the app.</p>
</section>
`,
},
// v1.10.85 - Use on a phone or tablet. Matches src/components/PhoneAccessSettings.jsx
// and the pairing page (src/utils/pairPage.js); change them together.
{
  slug: 'phone',
  title: 'Use on a phone or tablet',
  nav: 'Phone or tablet',
  lead: 'Open the app on your phone or tablet while your books stay on your PC: on the same Wi-Fi only, over an encrypted connection, with each device paired once using a QR code and the app\'s PIN.',
  body: `
<div class="note tip"><strong>In short</strong>
<p>Set a PIN, tick ${ui('Use on phone or tablet')} in ${ui('Settings')} → ${ui('Privacy &amp; Security')}, click ${ui('Pair a phone or tablet')} (in the card, or in the gear menu at the top right of any screen) and scan the QR code with the phone. The phone first shows a page that says where to tap; then its browser warns once that the connection is "not private"; continue, compare the security code, type the PIN. Done: the phone opens the app. The PC must be on, with the app running, and both on the same Wi-Fi.</p></div>

<section id="turn-on">
<h2>Turn it on (on the PC)</h2>
<ol class="steps">
  <li><strong>Set a PIN</strong>A phone must type the app's PIN to pair, so it needs one: ${ui('Settings')} → ${ui('Privacy &amp; Security')} → <a href="settings.html#lock">App lock</a> → ${ui('Turn on PIN lock')}. The phone card has a ${ui('Set a PIN')} button that takes you there.</li>
  <li><strong>Tick the switch</strong>In the same tab, the <b>Use on phone or tablet</b> card: tick ${ui('Use on phone or tablet')}.</li>
  <li><strong>Windows asks about the firewall</strong>The first time, Windows Security may ask whether to allow <b>Node.js JavaScript Runtime</b> (the engine the app runs on) on networks. Tick <b>Private networks</b> (your home or shop Wi-Fi), leave <b>Public networks</b> unticked, and click ${ui('Allow')}. Windows may ask for an administrator password. Clicked Cancel? See <a href="#cannot-connect">Phones cannot connect</a>.</li>
</ol>
<p>It is <b>off</b> until you turn it on. Off, nothing on your network can reach the app, exactly as before.</p>
</section>

<section id="pair">
<h2>Pair a phone or tablet</h2>
<ol class="steps">
  <li><strong>Show the QR code</strong>On the PC click ${ui('Pair a phone or tablet')} in the card, or in the gear menu at the top right of any screen. A QR code appears with the address in words, a pairing code, and this PC's <b>security code</b> (eight pairs of letters and digits). If phone access is off or there is no PIN yet, the gear menu's button says so and ${ui('Open phone settings')} takes you to the card.</li>
  <li><strong>Scan it</strong>Connect the phone to <b>the same Wi-Fi</b> as the PC (not mobile data), open its camera and point it at the QR code, then tap the link. No camera app that reads QR codes? Type the address shown on the PC (it starts with <code>http://</code> and ends with <code>:47444</code>) in the phone's browser; the pairing page then asks for the pairing code too.</li>
  <li><strong>Read the first page</strong>The phone shows <b>Connect this phone to your PC</b>: it says the browser will warn next, with a drawing of where to tap, and this PC's security code. Tap ${ui('Continue')}. That page does not open? Type the second address shown on the PC (it starts with <code>https://</code>) instead.</li>
  <li><strong>The warning, once</strong>The browser says <i>Your connection is not private</i> (Chrome) or <i>This Connection Is Not Private</i> (Safari). This is expected; <a href="#certificate-warning">here is why</a>. Tap <b>Advanced</b> → <b>Proceed to ...</b> (Chrome), or <b>Show Details</b> → <b>visit this website</b> → <b>Visit Website</b> (Safari).</li>
  <li><strong>Compare the security code</strong>The phone's <b>Pair this device</b> page shows a security code. It must be <b>exactly</b> the one on the PC. If it is different, stop and close the page. The sure check is the browser's own: see <a href="#certificate-warning">how to check it fully</a>.</li>
  <li><strong>Type the PIN</strong>The app's PIN, and a name for the device if you like (it is shown on the PC). Tap ${ui('Pair this device')}. The app opens on the phone straight away: the PIN is not asked a second time. Later, when the app is opened again in a new tab, or after the phone's browser forgets the session, it asks for the PIN, as on the PC.</li>
  <li><strong>Check on the PC</strong>The PC shows <b>Paired: ...</b> as soon as a device pairs, and adds it to <b>Paired devices</b>. Check that the list shows only your own devices. If the phone said the code was not valid any more after you typed the PIN, someone else may have used it: ${ui('Remove')} any device you do not know and change the PIN.</li>
</ol>
<p><b>Why a first page in plain <code>http://</code>?</b> It only explains the warning: it has nothing of yours, cannot open the app or your data, and is there only while phone access is on. The pairing code in the QR code is after a <code>#</code>, the part of an address a browser never sends, so it does not travel over plain <code>http://</code>. Everything after ${ui('Continue')} is encrypted.</p>
<p>Each QR code works <b>once</b>, for <b>10 minutes</b>, so a photo of an old one is useless. ${ui('Show a new QR code')} makes a fresh one (the old one stops working). Five wrong PINs in a row: wait 30 seconds, and show a new QR code.</p>
<p><b>Tip:</b> in the phone's browser menu choose <b>Add to Home screen</b> to open the app like any other.</p>
</section>

<section id="certificate-warning">
<h2>Why the browser says "Your connection is not private"</h2>
<p>Everything between the phone and the PC is encrypted (HTTPS), so nobody else on the Wi-Fi can read your invoices on the way. For that, the PC uses its own <b>certificate</b>, made by the app on your PC the first time you turn phone access on. Websites buy their certificates from companies the browsers know; yours is the PC's own, so the browser cannot check who made it and warns you. That is all the warning means here.</p>
<p>What protects you is the <b>security code</b>: it is the start of the certificate's fingerprint, and it is different on every PC. The same code on the PC and on the phone means the phone is talking to your PC.</p>
<p><b>The sure check</b> is in the browser, not on the page: someone who took over your Wi-Fi could show a fake pairing page that copies the PC's code. On the phone, tap the warning sign or <b>Not secure</b> next to the address, open the certificate's details, and compare the start of its <b>SHA-256 fingerprint</b> with the security code on the PC. Do this at least on a Wi-Fi other people also use.</p>
<p>The warning comes back only if the certificate changes: after about two years (the app makes a new one by itself), or if the books' <code>data\phone-access</code> folder was deleted.</p>
</section>

<section id="devices">
<h2>See and remove paired devices</h2>
<p>The card lists every paired device with when it was paired and last used. ${ui('Remove')} cuts that device off <b>at once</b>; to use it again, pair it again. Remove a phone that is lost, sold or given away.</p>
<p>Unticking ${ui('Use on phone or tablet')} cuts every phone off at once and closes the network connection; the devices stay in the list and work again when you tick it. Turning the PIN off turns phone access off too.</p>
</section>

<section id="on-the-phone">
<h2>What works on the phone</h2>
<p>The whole app: invoices, quotes, clients, products and stock, payments, reports, GST returns. The PIN lock asks for the PIN when the app opens on the phone too. Not on a phone: <a href="settings.html#updates">App &amp; updates</a> (update, restart, remove the app) and the <a href="backup.html#backup-zip">backup ZIPs</a> (backup, restore, open folders), choosing a backup folder, and phone access itself. Those act on the PC, so they are done on the PC.</p>
<p>The phone shows the books that are on the PC: the PC must be on, with the app running, and the phone on the same Wi-Fi. Away from that Wi-Fi the app does not open on the phone; that is on purpose.</p>
</section>

<section id="cannot-connect">
<h2>Phones cannot connect</h2>
<ul>
  <li><b>Same Wi-Fi?</b> The phone must be on the PC's Wi-Fi, not mobile data. A <b>guest</b> Wi-Fi often keeps devices apart: use the main one.</li>
  <li><b>Clicked Cancel on the firewall question?</b> Open <b>Windows Security</b> → <b>Firewall &amp; network protection</b> → <b>Allow an app through firewall</b> → ${ui('Change settings')}. Find <b>Node.js JavaScript Runtime</b> (there may be two lines), tick <b>Private</b> on each, and click ${ui('OK')}. This needs an administrator. Windows allows the program, so this covers both of the app's phone ports (47443 and the first page's 47444).</li>
  <li><b>The QR code's first page does not open, but the <code>https://</code> address does</b>: another program uses port 47444. Pair with the <code>https://</code> address shown under the QR code; everything else works the same.</li>
  <li><b>Windows calls your Wi-Fi "Public"?</b> Then the firewall blocks it. <b>Settings</b> → <b>Network &amp; internet</b> → <b>Wi-Fi</b> → your network → <b>Private network</b> (only for your own home or shop Wi-Fi).</li>
  <li><b>The PC's address changed</b> (the router gave it a new one after a restart): the old link or home-screen icon stops working. Click ${ui('Pair a phone or tablet')} again and scan the new QR code. To keep the address the same, ask whoever set up your router to give the PC a fixed address.</li>
  <li><b>"Port 47443 is used by another program"</b> on the card: another program uses that port. Close it, then untick and tick the switch.</li>
  <li><b>"This pairing link is not valid any more"</b>: the code was used, ran out (10 minutes), or a newer QR code was shown. Show a new QR code and scan it.</li>
  <li><b>The phone shows the pairing page again</b>: the device was removed on the PC, or the browser's data was cleared. Pair it again.</li>
</ul>
</section>

<section id="how-safe">
<h2>How it is kept safe</h2>
<ul>
  <li><strong>Off by default.</strong> Until you tick the switch, the app listens on the PC itself only (<code>127.0.0.1</code>), as it always did.</li>
  <li><strong>Your own network only.</strong> The app answers only addresses of a home or office network (<code>192.168.x.x</code>, <code>10.x.x.x</code>, <code>172.16-31.x.x</code>) and refuses anything from the internet. Never forward its port (47443) on your router.</li>
  <li><strong>The first page has nothing to take.</strong> The page the QR code opens (port 47444, plain <code>http://</code>) is one fixed page of help text: no app, no data, no cookies, under the same "own network, own address" checks, and only while phone access is on. The pairing code never goes over it.</li>
  <li><strong>Encrypted.</strong> HTTPS with the PC's own certificate. Its private key stays in the books' <code>data\phone-access</code> folder, is never sent anywhere, and is never put in a backup.</li>
  <li><strong>Paired devices only.</strong> A device without a pairing gets only the pairing page; the app and your data answer nobody else. Pairing needs a one-time code from the PC's screen (10 minutes, once) <b>and</b> the PIN, which the PC checks: five wrong tries and it waits 30 seconds, and the code is thrown away.</li>
  <li><strong>A long random key per device</strong>, kept by the phone's browser where web pages cannot read it (an HttpOnly, Secure, SameSite=Strict cookie). The PC keeps only a fingerprint of it (a hash), so even its own files cannot be used to get in.</li>
  <li><strong>Other websites cannot use it.</strong> Changes are accepted only from the app's own page, and only under the PC's own address or name (this stops "DNS rebinding" tricks by websites).</li>
  <li><strong>You stay in charge.</strong> Remove a device, or untick the switch, and it is cut off at once. Changing or removing the PIN, App &amp; updates, the backup ZIPs and phone access itself work only on the PC.</li>
  <li><strong>On a NAS</strong>, Docker hides the real address of each device, so there the pairing alone keeps others out: never forward the port on your router. Other web pages served by the same NAS address (its own admin pages, for example) count as the same site for the browser; use only ones you trust.</li>
</ul>
<p>On a NAS with Docker, the same pairing is the only way in: see <a href="install-linux.html#nas-docker">Install on a NAS</a>.</p>
</section>
`,
},
];
