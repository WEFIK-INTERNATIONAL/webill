# WEBILL homepage design system

The rules for `webill.wefik.in` (this `site/` folder). The billing app itself keeps its own design.

**Where the direction comes from:**
- WEFIK's colours: royal purple, white, soft lavender and deep charcoal.
- The app's real screens.
- The product: free GST billing for Indian businesses.

It was not compared with other websites, because no reference library was connected.

**The feeling:** calm, trustworthy and exact, like good accounting software, with one confident colour. There is no dark mode.

## Colour

| Token | Value | Role |
|---|---|---|
| `--bg` | `#F8F7FB` | Page background |
| `--surface` | `#FFFFFF` | Cards, app frames, nav |
| `--tint` | `#F3EBFC` | Soft lavender: highlighted bands, chips, icon wells |
| `--line` | `#E7E1F0` | Borders, dividers |
| `--line-strong` | `#CFC6DC` | Input borders, frame edges |
| `--ink` | `#21152E` | Headings, dark band background (white text 17:1) |
| `--text` | `#30263A` | Body text (13:1 on `--bg`) |
| `--muted` | `#766C80` | Secondary text (4.7:1 on `--bg`; never smaller than 14 px) |
| `--primary` | `#702BC5` | The one action colour: buttons, links, focus (white on it 7.4:1) |
| `--primary-hover` | `#6022AD` | Hover |
| `--primary-active` | `#501B91` | Pressed |
| `--secondary` | `#9670D5` | Decoration and large figures only (3.8:1, so not for body text) |
| `--on-dark-muted` | `#C9B8E6` | Muted text on `--ink` (9.5:1) |
| `--success` | `#1F8A5B` | "Paid", totals that add up, in the demos |
| `--warning` | `#B26A00` | "Due soon" in the demos |

Rules:
- One gradient at most: a very soft lavender wash behind the hero frame.
- No glassmorphism, and no gradient text.

## Typography

- **One family:** Inter (variable, self-hosted), the app's own font, so the site and the product read as one.
  - Headings: weights 700 and 800, tracking −0.025em on large sizes and −0.01em on small headings.
  - Body and UI: weights 400, 500 and 600.
  - Plus Jakarta Sans was tried for headings and dropped: its heavy full stop sits far from the word, and its narrow spaces ran small headings together.
- Figures in tables and demos use `font-variant-numeric: tabular-nums`.

| Token | Size / line height | Use |
|---|---|---|
| `--fs-xs` | 13 / 18 | Captions, legal |
| `--fs-sm` | 14 / 20 | Labels, small print, nav |
| `--fs-base` | 16 / 26 | Body |
| `--fs-lg` | 18 / 28 | Lead paragraphs |
| `--fs-xl` | 22 / 30 | Card titles |
| `--fs-2xl` | 30 / 38 | Section headings (mobile: 26) |
| `--fs-3xl` | 44 / 50 | Section headings, desktop |
| `--fs-hero` | clamp(40px, 6vw, 68px) / 1.05 | Hero heading |

Body lines are 60 to 72 characters (`max-width: 68ch`).

## Spacing and layout

- **Spacing scale:** 4, 8, 12, 16, 24, 32, 48, 64, 96, 128 (`--s-1` to `--s-10`).
- **Section padding:** 128 px top and bottom on desktop, 96 px on tablet, 64 px on phone.
- **Content width:** 1200 px with 24 px side padding. Text columns are 68ch.
- **Layout:**
  - Sections alternate between left-aligned text with a product visual and full-width bands.
  - Only the hero and the final call to action are centred.
- **Breakpoints:** 640, 900 and 1200 px.

## Shape and depth

- **Radius:** 8 px (inputs, chips), 12 px (buttons), 16 px (cards), 20 px (app frames).
- **Shadow:** one only, for app frames and the open demo invoice: `0 1px 2px rgb(33 21 46 / .06), 0 12px 32px rgb(33 21 46 / .08)`. Cards use a 1 px `--line` border, not a shadow.

## Components

- **Buttons** (min height 48 px, radius 12, padding 0 22 px, Inter 600 16 px):
  - *primary*: `--primary` background, white text;
  - *secondary*: white background, `--line-strong` border, `--ink` text;
  - *quiet*: text only, in `--primary`.
  - Hover and pressed use `--primary-hover` and `--primary-active`, or a `--tint` background for secondary.
  - Focus: a 3 px `--primary` outline, offset 3 px.
- **Links:** `--primary`, underlined on hover and focus.
- **Navigation:**
  - A white bar with a 1 px bottom line once the page is scrolled, and 72 px tall.
  - Left to right: the wordmark, then the links in `--text`, then **Login** as a primary button.
  - On phones the links fold into a menu button. Login stays visible.
- **App frame:**
  - A real WEBILL screenshot in a light window frame: a 36 px top bar with three `--line` dots and an address pill reading `webill.wefik.in`.
  - Radius 20 and the one shadow.
  - It always has explicit width and height, so nothing jumps.
- **Feature row:** the heading, 1 to 2 sentences and 3 short checks (inline check icon), beside one app frame or animated demo. The side alternates from row to row.
- **Footer:**
  - On the `--ink` band: the wordmark, then link columns, then "© 2026 WEFIK INTERNATIONAL", the licence and the notices.

## Imagery and icons

- **Product images:** real screenshots of the rebranded app with a demo business, as WebP. No stock photos and no illustrations of people.
- **Animated demos:** built in HTML/CSS (for example an invoice filling in line by line), not videos.
- **Icons:** Lucide line icons, inline SVG, 1.75 stroke, 20 or 24 px. They are the same set the app uses. No emoji.
- **Logo:** the purple W mark (`public/favicon.svg` in the app) plus the word "WEBILL" in Inter 800.

## Motion

- **Tools:** Lenis smooth scroll; GSAP ScrollTrigger for reveals and the pinned product tour.
- **What moves:** only `transform` and `opacity`. The one exception: in the pinned tour, the active step's text eases open (max-height, 300 ms) so all five steps fit on one screen.
- **Durations:**
  - Reveals: 0.6 to 0.8 s, `power2.out`, 16 to 24 px of travel, staggered 0.08 s.
  - Hover: 150 ms.
- **`prefers-reduced-motion: reduce`:**
  - no Lenis and no pinning;
  - every element shown in its final state;
  - demos show their finished frame.
- **Without JavaScript:** every section is readable.
