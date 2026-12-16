# Third-party notices

WEBILL is proprietary software owned by WEFIK International (see `LICENSE`).
It incorporates third-party open-source components, which remain governed by
their own licences. This file reproduces the notices those licences require.

Keep this file with every copy of WEBILL that is distributed or deployed, and
keep it reachable from the app's **About & Support** screen. Several of the
licences below make that a condition of use.

---

## 1. Upstream codebase

WEBILL is derived from **Free GST Billing Software**, published by DiceCodes
under the MIT Licence. The MIT Licence permits this use, including
modification and proprietary redistribution, **on the condition that the
copyright notice and permission notice are retained**. They are reproduced
here in full, unaltered, for that purpose.

> MIT License
>
> Copyright (c) 2026 DiceCodes (Contact@dicecodes.com)
>
> Permission is hereby granted, free of charge, to any person obtaining a copy
> of this software and associated documentation files (the "Software"), to deal
> in the Software without restriction, including without limitation the rights
> to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
> copies of the Software, and to permit persons to whom the Software is
> furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all
> copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
> IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
> FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
> AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
> LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
> OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
> SOFTWARE.

Changes made by WEFIK — rebranding, the WEFIK design system, removal of the
donation and public-distribution features, the reverse-proxy deployment mode
and subsequent development — are WEFIK's own work and are covered by `LICENSE`.
The notice above applies to the upstream material it is derived from, and
removing it would end WEFIK's permission to use that material.

The upstream project's own release history is kept, unmodified, in
`docs/UPSTREAM-CHANGELOG.md`. It records the upstream authors' work, not
WEFIK's, and is retained as part of this attribution.

---

## 2. Runtime dependencies

| Component | Version | Licence |
|---|---|---|
| `@fontsource/inter` | 5.3.0 | SIL Open Font License 1.1 |
| `cors` | 2.8.6 | MIT |
| `dompurify` | 3.5.0 | MPL-2.0 OR Apache-2.0 |
| `express` | 5.3.0 | MIT |
| `fflate` | 0.8.3 | MIT |
| `html2canvas` | 1.4.1 | MIT |
| `jspdf` | 4.2.1 | MIT |
| `lucide-react` | 0.577.0 | ISC |
| `pdf-lib` | 1.17.1 | MIT |
| `qrcode` | 1.5.4 | MIT |
| `react` | 19.3.1 | MIT |
| `react-dom` | 19.3.1 | MIT |
| `tesseract.js` | 7.0.0 | Apache-2.0 |

The full licence text of each is in that package's directory under
`node_modules/`, and is included in distributed builds.

Points worth noting:

- **Inter** (`@fontsource/inter`) is under the SIL Open Font License. It may be
  embedded in and shipped with this software. It must not be sold on its own,
  and the font itself may not be renamed to "WEBILL" or "WEFIK".
- **DOMPurify** is dual-licensed; WEBILL uses it under Apache-2.0.
- **Apache-2.0** components (`tesseract.js`, DOMPurify as used) require this
  notice file to travel with the distribution.
- **Tesseract language data** (`eng.traineddata`), fetched at build time by
  `scripts/bundle-tesseract-assets.mjs`, is from the Tesseract OCR project and
  is under Apache-2.0.

---

## 3. Fonts and brand assets

The WEFIK name, the WEFIK mark reproduced in `public/favicon.svg` and
`src/components/BrandMark.jsx`, and the WEBILL name are WEFIK's own and are not
covered by any open-source licence here.

**PP Neue Montreal**, the typeface used on wefik.in, is a commercial font
licensed from Pangram Pangram. It is **not** included in this repository and
must not be added to it without a licence from Pangram Pangram that covers
application embedding. `--font-brand` in `src/index.css` names it first so that
a build with a properly licensed copy picks it up, and falls back to Inter
otherwise. See `docs/BRAND.md`.
