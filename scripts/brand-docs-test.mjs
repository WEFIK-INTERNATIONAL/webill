// v1.10.90 - the help docs, README and SECURITY say WEBILL, never the old name.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const OLD = /Free GST Billing|Free-GST-Billing|free-gst-billing|DiceCodes|dicecodes\.com|IamRamgarhia|free-gst-software-documentation/i;
const files = [];
const walk = (d) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (e.name !== 'out' && e.name !== 'node_modules') walk(p); }
    else if (/\.(mjs|js|css|html)$/.test(e.name)) files.push(p);
  }
};
walk('docs-site');
files.push('README.md', 'SECURITY.md', 'docs/USER_GUIDE.md', 'docs/WINDOWS_SETUP.md', 'docs/KNOWN_ERRORS.md', 'docs/README.md',
  'scripts/build-help-index.mjs', 'src/utils/helpIndex.json');

test('docs use WEBILL names', () => {
  const hits = [];
  for (const f of files) {
    if (!fs.existsSync(f)) continue;
    fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
      if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
      if (OLD.test(line)) hits.push(`${f}:${i + 1}: ${line.trim().slice(0, 160)}`);
    });
  }
  assert.equal(hits.length, 0, `\n${hits.join('\n')}`);
});
