// About & Support - the docs-site twin of the app's About & Support page
// (src/components/SupportView.jsx). Keep the two saying the same things.
// WEBILL is an internal WEFIK product, so this page is about what the product
// is, who owns it and how to get help - not a donation or marketing page.
import { SITE } from '../site.mjs';

const ui = (s) => `<span class="ui">${s}</span>`;

const SERVICES = [
  ['Custom software &amp; web apps', 'Websites, web apps and business tools built for how you work.'],
  ['Setup &amp; data migration', 'Installation, moving data from Tally or Excel, and training.'],
  ['AI integration', 'Assistants, document reading and smart search inside your product.'],
  ['AI automation', 'Automating the repetitive work in the software you already use.'],
  ['Mobile apps', 'Android and iPhone apps for your business or your customers.'],
];

export default [
{
  slug: 'support',
  title: 'About & Support',
  nav: 'About & Support',
  lead: 'What WEBILL is, who owns it, which version you are running, and how to get help.',
  body: `
<section id="about">
<h2>What WEBILL is</h2>
<p>WEBILL is <a href="${SITE.publisher.url}">${SITE.publisher.name}</a>&rsquo;s own billing and quotation system: tax invoices, quotations, GST returns, purchases, stock and reports. It runs on your own computer and your books stay in your own data folder. There is no account with anyone else to create, nothing is uploaded, and the app keeps working with the internet switched off.</p>
<p><b>Safe and private</b> on the app&rsquo;s About &amp; Support screen lists what happens to your data: it stays on this computer, works offline, no tracking, other computers cannot open it, a safe install, daily backups, the PIN lock, problem reports and security fixes. Each point opens its part of <a href="security.html">Is it safe? Security and privacy</a>.</p>
<p>The version you are running is shown at the top of that screen. Quote it whenever you report a problem.</p>
</section>

<section id="ownership">
<h2>Ownership and licence</h2>
<p>WEBILL is proprietary software owned by ${SITE.publisher.legal}. It is licensed for use inside ${SITE.publisher.name} and is not to be copied, published or distributed outside it. ${SITE.copyright}</p>
<p>WEBILL includes third-party open-source components. Their licences and the notices those licences require are listed in <b>THIRD-PARTY-NOTICES.md</b>, which ships with the app. Keep that file with any copy of WEBILL you install or pass on: several of those licences make it a condition of use.</p>
<p>The app shows the same in <b>About &amp; Support &rarr; Ownership and licence</b>.</p>
</section>

<section id="help">
<h2>Getting help</h2>
<p>Start with this documentation; it covers every screen step by step. If it does not answer the question, or something is broken, email ${SITE.publisher.name}.</p>
<div class="table-wrap"><table>
  <tr><th>On the About &amp; Support screen</th><th>What it does</th></tr>
  <tr><td>${ui('Documentation')}</td><td>Opens this guide in your browser.</td></tr>
  <tr><td>${ui('Contact support')}</td><td>Opens your email program with a message to <a href="mailto:${SITE.supportEmail}">${SITE.supportEmail}</a> already addressed.</td></tr>
  <tr><td>${ui(SITE.publisher.name + ' online')}</td><td>Opens <a href="${SITE.publisher.url}">${new URL(SITE.publisher.url).host}</a>.</td></tr>
</table></div>
<div class="note tip"><strong>Before you email</strong>
<p>Say which version you are running (top of About &amp; Support), which computer, and exactly what you did. For a problem the app logged itself, ${ui('Report')} in the <a href="troubleshooting.html#problem-log">Problem log</a> fills those details in for you.</p>
</div>
</section>

<section id="updates">
<h2>Updates</h2>
<p>The app tells you when an update is ready: click <b>Update</b> in the sidebar. Your invoices and settings are kept. To install one by hand, see <a href="update.html#in-app">Updating the app</a>.</p>
<p>What each update changed is in the app under <b>About &amp; Support &rarr; What&rsquo;s new</b>.</p>
</section>

<section id="whats-new">
<h2>What&rsquo;s new</h2>
<p>The <b>What&rsquo;s new</b> card in the app lists the last six updates, read from the changelog that comes with your copy of the app. The newest is open; click any version number to open or close it. Each shows its date and only the main titles of what changed, under headings such as <i>Added</i> and <i>Fixed</i> (at most eight under each; the rest are counted).</p>
<p><b>After an update</b>, the first time the app opens it shows a small window with the main news of the new version in three or four slides: what is new first, then what was fixed. Use ${ui('Next')} and ${ui('Back')} (or the arrow keys), or the dots to jump; ${ui('Skip')} or <kbd>Esc</kbd> closes it, and the last slide has ${ui('Done')}. It is shown once per update, never on a new install (the welcome screens are shown there), and not while the app is locked. ${ui("See what's new")} next to the What&rsquo;s new title shows the slides again.</p>
<p><b>New on this screen.</b> After an update, the first time you open a screen that changed (New Invoice, Purchases, Reports...), a small window lists in two to five lines what is new there. ${ui('Got it')}, &#10005; or <kbd>Esc</kbd> closes it, and that screen does not show it again for this update; ${ui('See all changes')} opens the slides. It never shows on the first day you use the app, over another window, the slides, the update window or the PIN screen (it waits until they close), or on the screen where the slides just showed. To stop it, untick <b>Show what&rsquo;s new on each screen after an update</b> in <a href="settings.html#appearance">Settings &rarr; Appearance</a>.</p>
<p>The card shows what <b>your</b> copy contains. If it stops at an older version, you have not updated yet: see <a href="update.html#in-app">Updating the app</a>.</p>
</section>

<section id="services">
<h2>What else WEFIK builds</h2>
<p>${SITE.publisher.name} builds software for businesses as well as running its own.</p>
<div class="service-grid">
${SERVICES.map(([t, d]) => `  <div class="service"><strong>${t}</strong><span>${d}</span></div>`).join('\n')}
</div>
<p>Email <a href="mailto:${SITE.supportEmail}">${SITE.supportEmail}</a> or visit <a href="${SITE.publisher.url}">${new URL(SITE.publisher.url).host}</a>.</p>
</section>

<section id="in-the-app">
<h2>In the app</h2>
<p>The same page is in the app: <b>About &amp; Support</b>, near the bottom of the sidebar. From top to bottom it has these cards, each with a small ? that opens its part of this page:</p>
<ul>
  <li><a href="#about">What WEBILL is</a>, with the version you are running</li>
  <li><a href="#help">Help and contact</a> and <a href="#ownership">Ownership and licence</a>, side by side</li>
  <li><a href="#whats-new">What&rsquo;s new</a></li>
  <li><a href="troubleshooting.html#problem-log">Problem log</a></li>
</ul>
</section>
`,
},
];
