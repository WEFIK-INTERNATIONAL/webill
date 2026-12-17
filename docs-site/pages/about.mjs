// About - the docs-site twin of the app's About page. The file and the page
// address keep the name "support" so old links and the app's ? buttons still land here.
import QRCode from 'qrcode';
import { SITE } from '../site.mjs';

const ui = (s) => `<span class="ui">${s}</span>`;
const UPI_ID = 'genious@slc';
const upi = () => `upi://pay?pa=${encodeURIComponent(UPI_ID)}&pn=${encodeURIComponent('WEFIK INTERNATIONAL')}&cu=INR`;
// Drawn at build time: the page needs no script, and the QR works offline once saved.
const qrSvg = await QRCode.toString(upi(), { type: 'svg', margin: 1, errorCorrectionLevel: 'M' });

export default [
{
  slug: 'support',
  title: 'About',
  nav: 'About',
  lead: 'Who makes WEBILL, how it is licensed, and a quiet way to support it if you want to.',
  body: `
<section id="about">
<h2>Free, and it stays free</h2>
<p>WEBILL is made by <a href="${SITE.publisher.url}">WEFIK INTERNATIONAL</a> in India. It is free to use. There are no ads, no account, no locked features, and your books stay on your own computer: your invoices never leave it.</p>
<p>WEBILL is covered by the WEBILL licence, in the <code>LICENSE</code> file that comes with the app. Some parts are built on earlier work released under the MIT licence; that notice is kept in <code>THIRD_PARTY_NOTICES.md</code>, next to <code>LICENSE</code>.</p>
<p>After the support section, <b>Safe and private</b> lists what happens to your data: it stays on this computer, no account, works offline, no tracking, other computers cannot open it, a safe install, daily backups, the PIN lock, problem reports, security fixes, and your part. Each point opens its part of <a href="security.html">Is it safe? Security and privacy</a>.</p>
</section>

<section id="upi">
<h2>Support WEBILL</h2>
<p>Paying is optional and nothing is locked either way. If WEBILL saves you time and you would like to help, you can send any amount by UPI. Scan with GPay, PhonePe, Paytm or any UPI app.</p>
<div class="upi-box">
  <div class="upi-qr" role="img" aria-label="UPI QR code to pay WEFIK INTERNATIONAL">${qrSvg}</div>
  <div class="upi-text">
    <p class="upi-label">UPI ID</p>
    <p class="upi-id"><code>${UPI_ID}</code></p>
    <p class="upi-amounts">The payee is <b>WEFIK INTERNATIONAL</b>. On a phone, <a href="${upi()}">open your UPI app</a>.</p>
  </div>
</div>
<p>The QR code is drawn inside the app, so it works even without internet. If the QR does not scan, make the screen brighter and hold the phone 15 to 20 cm away, or type the UPI ID into your UPI app as "Pay to UPI ID".</p>
<p>In the app, open <b>About</b>, near the bottom of the sidebar.</p>
</section>

<section id="weekly">
<h2>New features every month, bug fixes every week</h2>
<p>New features come in one update a month, on the first Saturday. Bug fixes come every week, and anything urgent, such as the app not opening, is fixed straight away. The app tells you when an update is ready: click <b>Update</b> in the sidebar, and your invoices and settings are kept.</p>
<p>To report a problem or ask for a feature, go to <a href="${SITE.contact}">wefik.in</a>; say which version, which computer, and what you did. What each update changed is in the app under <b>About → What's new</b> and on the <a href="${SITE.repo}/releases">releases page</a>.</p>
<p>To install an update, see <a href="update.html#in-app">Updating the app</a>.</p>
</section>

<section id="whats-new">
<h2>What's new</h2>
<p>The <b>What's new</b> card in the app lists the last six updates, read from the changelog that comes with your copy of the app. The newest is open; click any version number to open or close it. Each shows its date and only the main titles of what changed, under headings such as <i>Added</i> and <i>Fixed</i> (at most eight under each; the rest are counted). <b>Read the full notes</b> opens that version's complete notes on the releases page.</p>
<p><b>After an update</b>, the first time the app opens it shows a small window with the main news of the new version in three or four slides: what is new first, then what was fixed. Use ${ui('Next')} and ${ui('Back')} (or the arrow keys), or the dots to jump; ${ui('Skip')} or <kbd>Esc</kbd> closes it. The last slide has ${ui('Read the full notes')}, which opens the notes on the releases page, and ${ui('Done')}. It is shown once per update, never on a new install (the welcome screens are shown there), and not while the app is locked. ${ui("See what's new")} next to the What's new title shows the slides again.</p>
<p><b>New on this screen.</b> After an update, the first time you open a screen that changed (New Invoice, Purchases, Reports...), a small window lists in two to five lines what is new there. ${ui('Got it')}, ✕ or <kbd>Esc</kbd> closes it, and that screen does not show it again for this update; ${ui('See all changes')} opens the slides. It never shows on the first day you use the app, over another window, the slides, the update window or the PIN screen (it waits until they close), or on the screen where the slides just showed. To stop it, untick <b>Show what's new on each screen after an update</b> in <a href="settings.html#appearance">Settings → Appearance</a>.</p>
<p>The card shows what <b>your</b> copy contains. If it stops at an older version, you have not updated yet: see <a href="update.html#in-app">Updating the app</a>. The <a href="${SITE.repo}/releases">releases page</a> has every version and the downloads. If the card is missing, the changelog file could not be read.</p>
</section>

<section id="in-the-app">
<h2>In the app</h2>
<p>The same page is in the app: <b>About</b>, near the bottom of the sidebar. It has these cards, each with a small ? that opens its part of this page:</p>
<ul>
  <li><a href="#about">Free, and it stays free</a></li>
  <li><a href="#upi">Support WEBILL</a></li>
  <li><a href="#weekly">New features every month, bug fixes every week</a> and <a href="#whats-new">What's new</a></li>
  <li><a href="troubleshooting.html#problem-log">Problem log</a></li>
</ul>
<p>For a problem with the app, see <a href="troubleshooting.html#report-problem">Reporting a problem</a>.</p>
</section>
`,
},
];
