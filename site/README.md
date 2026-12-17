# webill.wefik.in

The WEBILL homepage: a static site (Vite, GSAP ScrollTrigger, Lenis), hosted free on Cloudflare Pages. Design rules: [DESIGN.md](DESIGN.md).

## Work on it

```bash
cd site
npm ci
npm run dev
```

## Build

From the repo root (this also builds the help docs into `/docs/`):

```bash
npm ci && npm run build:docs && npm --prefix site ci && npm --prefix site run build
```

The output is `site/dist`. It holds the homepage, `/docs/` (the help pages), `/licence.txt` and `/notices.txt`.

## Cloudflare Pages (free)

1. Go to **Workers & Pages**, then **Create**, then **Pages**, then **Connect to Git**, and pick `WEFIK-INTERNATIONAL/webill`.
2. Set:
   - **Framework preset:** None
   - **Root directory:** (leave empty)
   - **Build command:** the line above
   - **Build output directory:** `site/dist`
3. Under **Custom domains**, add `webill.wefik.in`.

If a build ever fails on Pages, build on a computer and run `npx wrangler pages deploy site/dist`.

## New screenshots

The product images in `public/screens/` are real screens of the app with demo books. After a change to the app's look, run from the repo root:

```bash
npm run build && node site/scripts/capture-screens.mjs
```
