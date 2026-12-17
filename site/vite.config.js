// webill.wefik.in, built as a static site for Cloudflare Pages (README.md).
// After the build, the help docs (docs-site/out/docs, built by the repo's
// `npm run build:docs`) go to /docs/, and the licence and notices to
// /licence.txt and /notices.txt.
import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..');

const copyAlongside = {
  name: 'webill-copy-docs-and-licence',
  apply: 'build',
  closeBundle() {
    const out = path.join(HERE, 'dist');
    const docs = path.join(REPO, 'docs-site', 'out', 'docs');
    if (fs.existsSync(docs)) fs.cpSync(docs, path.join(out, 'docs'), { recursive: true });
    else console.warn('  docs-site/out/docs not found: /docs/ is not in this build (run `npm run build:docs` in the repo root).');
    fs.copyFileSync(path.join(REPO, 'LICENSE'), path.join(out, 'licence.txt'));
    fs.copyFileSync(path.join(REPO, 'THIRD_PARTY_NOTICES.md'), path.join(out, 'notices.txt'));
  },
};

export default defineConfig({
  plugins: [copyAlongside],
  build: { target: 'es2020', assetsInlineLimit: 0 },
});
