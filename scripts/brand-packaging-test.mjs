// v1.10.90 - installers, packages and release files must say WEBILL, and the
// update checks must trust only WEFIK's releases repo. Plain node:test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { allowedDownloadUrl, SETUP_NAME } from '../src/utils/setupDownload.js';
import { MAC_DMG_NAME } from '../src/utils/installKind.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const OLD = /Free GST Billing|Free-GST-Billing|free-gst-billing|DiceCodes|dicecodes\.com|IamRamgarhia/i;
const COMMENT = /^(\/\/|#|\*|\/\*|;|REM\b|<!--)/i;
// Test files may keep "DiceCodes" as plain sample business data.
const SAMPLE = /(companyName|businessName|name:|"name"|client|Saved Invoices|inVol|kept|demo|Demo)/;

const SCOPE = ['installer', 'release-templates', 'packaging', 'install.sh', 'install.ps1', '.github',
  'scripts/build-installer.mjs', 'scripts/build-linux.mjs', 'scripts/build-docs-zip.mjs', 'scripts/build-release-zip.mjs',
  'scripts/build-mac-app.sh', 'scripts/winget-manifest.mjs', 'scripts/release-check.mjs', 'scripts/verify-release.mjs',
  'scripts/check-zip-paths.mjs', 'scripts/test-windows-setup.mjs', 'scripts/test-linux-packages.mjs', 'scripts/test-mac-app.sh',
  'scripts/test-update-unix.mjs', 'scripts/test-uninstall-unix.sh', 'scripts/test-fresh-linux.mjs',
  'scripts/installer-test.mjs', 'scripts/linux-packaging-test.mjs', 'scripts/mac-app-test.mjs',
  'src/utils/setupDownload.js', 'src/utils/installKind.js'];

test('packaging uses WEBILL names', () => {
  const files = execFileSync('git', ['ls-files', '-z', '--', ...SCOPE], { cwd: ROOT, encoding: 'utf8' }).split('\0').filter(Boolean)
    .filter((f) => !/\.(ico|png|dll|exe)$/i.test(f));
  const hits = [];
  for (const f of files) {
    const isTest = /(^|\/)(test-[^/]*|[^/]*-test\.mjs)$/.test(f);
    readFileSync(join(ROOT, f), 'utf8').split(/\r?\n/).forEach((line, i) => {
      if (COMMENT.test(line.trim()) || !OLD.test(line)) return;
      if (isTest && !/dicecodes\.com|IamRamgarhia|Free.GST/i.test(line) && SAMPLE.test(line)) return;
      hits.push(`${f}:${i + 1}: ${line.trim().slice(0, 160)}`);
    });
  }
  assert.equal(hits.length, 0, `old names left:\n${hits.join('\n')}`);
});

test('updates come from WEFIK only', () => {
  const at = (repo) => `https://github.com/${repo}/releases/download/v1.10.90/WEBILL-Windows-Setup.exe`;
  assert.equal(allowedDownloadUrl(at('WEFIK-INTERNATIONAL/webill-releases')), true);
  assert.equal(allowedDownloadUrl(at('IamRamgarhia/Free-GST-Billing-Software')), false);
  assert.equal(SETUP_NAME, 'WEBILL-Windows-Setup.exe');
  assert.equal(MAC_DMG_NAME, 'WEBILL-Mac.dmg');
});

// ---- v1.10.90 review fixes -------------------------------------------------
const rd = (f) => readFileSync(join(ROOT, f), 'utf8');

test('packages never call WEBILL open source or MIT-licensed', () => {
  // The WEBILL licence is the enforceable part; a shipped "MIT" line would undercut it.
  const CLAIM = /(?<!not )open[- ]source|MIT licen[cs]e|^\s*License:\s*MIT/im;
  const files = ['release-templates/READ ME FIRST.txt', 'release-templates/WEBILL - LINUX.sh', 'release-templates/WEBILL - MAC.command',
    'release-templates/WEBILL - WINDOWS.hta', 'scripts/build-mac-app.sh', 'scripts/winget-manifest.mjs', 'packaging/linux/build-in-container.sh'];
  assert.deepEqual(files.filter((f) => CLAIM.test(rd(f))), []);
});

test('Windows Setup finds earlier WEBILL copies, and keeps new books apart from them', () => {
  const iss = rd('installer/webill.iss');
  assert.doesNotMatch(iss, /\+ 'WEBILL', Text\)/, 'OpensCopy compares a lower-cased text: the name must be lower case');
  assert.match(iss, /Lowercase\(AddBackslash\(Root\)\) \+ 'webill', Text\)/);
  assert.match(iss, /Pos\('webill', Lowercase\(F\.Name\)\)/, 'shortcuts named WEBILL are candidates');
  assert.match(iss, /'\*WEBILL\*'/, 'WEBILL folders are scanned');
  assert.match(iss, /\{%USERPROFILE\}\\WEBILL Books/, 'books folder is not the ZIP folder name');
});

test('release checklist publishes WEBILL files to the releases repo', () => {
  const list = rd('docs/RELEASE_CHECKLIST.md');
  assert.doesNotMatch(list, /Free GST Billing|Free-GST-Billing|IamRamgarhia|dicecodes/i);
  const publishing = list.split('\n').filter((l) => /gh release (create|upload|edit)/.test(l));
  assert.ok(publishing.length > 0);
  for (const l of publishing) assert.match(l, /--repo WEFIK-INTERNATIONAL\/webill-releases/, l);
  assert.match(rd('.github/workflows/docker-image.yml'), /WEFIK-INTERNATIONAL\/webill-releases/);
});

test('small texts name the right files', () => {
  assert.doesNotMatch(rd('release-templates/_system-scripts/start-windows.ps1'), /WEBILL-Setup\.exe/);
  assert.doesNotMatch(rd('packaging/linux/build-in-container.sh'), /WEBILL and invoicing/);
});
