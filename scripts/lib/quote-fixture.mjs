// v1.10.90 - shared test data for the quotation tests. Every name and text
// here is made up.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(fileURLToPath(import.meta.url), '..', '..', '..');
const FONT_DIR = path.join(ROOT, 'src', 'assets', 'fonts');

// The three Inter weights the quotation PDF uses, as bytes.
export const readFontBytes = () => ({
  regular: new Uint8Array(fs.readFileSync(path.join(FONT_DIR, 'Inter-Regular.ttf'))),
  semibold: new Uint8Array(fs.readFileSync(path.join(FONT_DIR, 'Inter-SemiBold.ttf'))),
  bold: new Uint8Array(fs.readFileSync(path.join(FONT_DIR, 'Inter-Bold.ttf'))),
});
