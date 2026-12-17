// Real WEBILL screens for the homepage (site/public/screens/*.webp).
//
// The built app on demo books (tests/demo-app.mjs: the design check's books
// with a neutral demo business, clock frozen), each screen opened the way
// tests/design-screens.mjs does, saved as WebP at two widths for srcset.
//
// Run from the repo root: `node site/scripts/capture-screens.mjs`
import sharp from 'sharp';
import path from 'path';
import { fileURLToPath } from 'url';
import { startDemoApp } from '../../tests/demo-app.mjs';

const ROOT = path.resolve(fileURLToPath(import.meta.url), '..', '..', '..');
const OUT = path.join(ROOT, 'site', 'public', 'screens');
const WANT = ['dashboard', 'new-invoice', 'clients', 'products', 'gst-gstr1', 'reports', 'purchases'];
const WIDTHS = [1600, 960];

const demo = await startDemoApp();
try {
  for (const name of WANT) {
    const page = await demo.newPage({ width: 1440, height: 900, scale: 2 });
    await demo.go(page, name);
    const png = await page.screenshot({ type: 'png' });
    for (const w of WIDTHS) {
      await sharp(png).resize({ width: w }).webp({ quality: 80 }).toFile(path.join(OUT, `${name}-${w}.webp`));
    }
    console.log(`  ${name}`);
    await page.context().close();
  }
} finally {
  await demo.stop();
}
console.log(`capture-screens: ${WANT.length} screens -> ${path.relative(ROOT, OUT)}`);
