# Asas Thaki — أساس ذكي

The website for Asas Thaki ("The Smart Foundation") — a bilingual (EN / AR), heavily
pointer-reactive marketing site built with [Vite](https://vitejs.dev) and no runtime
dependencies. Everything ships as static files.

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # → dist/
npm run preview   # sanity-check the built output
```

Production bundle: **~24 kB JS + ~9 kB CSS gzipped**, plus self-hosted fonts.

---

## What's in it

**Interaction is the design.** Every effect reads from one shared pointer state and runs
inside one `requestAnimationFrame` loop, so adding effects doesn't multiply the cost.

| Piece | Where |
| --- | --- |
| Custom cursor — trailing ring with velocity stretch, contextual states (`link` / `text` / `view` + label), particle lattice trail, click ripple | `src/js/modules/cursor.js` |
| Magnetic buttons, logo and links | `src/js/modules/magnetic.js` |
| 3D card tilt + pointer-tracked spotlight | `src/js/modules/tilt.js` |
| WebGL hero — a dot lattice that ripples out from the cursor, one draw call | `src/js/modules/hero-gl.js` |
| WebGL lab — six draggable point-cloud objects that morph into each other | `src/js/modules/lab-gl.js` |
| Work rows with a preview card that rides the cursor | `src/js/modules/work.js` |
| Footer wordmark whose letters lift toward the pointer | `src/js/modules/footer-word.js` |
| Scroll reveals, progress bar, process rail, counters, scroll-reactive marquee | `src/js/modules/scroll.js` |
| Header auto-hide, sliding nav "ink", mobile menu | `src/js/modules/nav.js` |
| EN ⇄ AR with full RTL | `src/js/modules/i18n.js` |

### The lab

The **Take the system apart** section renders six objects — a code window, a
neural network, stacked ERP modules, a cloud mesh, a database stack, and a
shield — one per capability, so the 3D is an index of the work rather than
decoration.

Each is sampled into exactly the same number of points
([`src/js/data/shapes.js`](src/js/data/shapes.js)), which is what makes
switching between them a lerp of two attribute buffers rather than a geometry
swap: the object dissolves and reassembles into the next one. Shapes are
declared as weighted emitters (`seg`, `poly`, `ring`, `arc`, `blob`) and the
sampler spreads the point budget across them, so adding a seventh object is a
short function, not a mesh file.

Rotation and projection happen in the vertex shader — no matrices on the CPU.
Drag orbits with inertia, hovering pushes points away in screen space, and the
whole thing is one `POINTS` draw call.

**All of it degrades.** On coarse pointers the custom cursor, tilt, magnetism and hover
previews are never registered (not just hidden). `prefers-reduced-motion` drops the
preloader animation, the cursor trail, tilt and magnetism, and freezes the hero to a
single static frame, the lab to a still object with instant switching. Without WebGL the
hero falls back to its CSS gradient and the lab shows a written notice; without JS the
content is still in the HTML.

## Content and translations

**All copy lives in [`src/js/data/content.js`](src/js/data/content.js)** — the `strings`
dictionary plus the `capabilities`, `process`, `stack` and `work` lists, each with `en`
and `ar` fields. Nothing user-facing is hard-coded anywhere else.

- Static markup translates via `data-i18n="key"` attributes in `index.html`.
- The list sections are generated in `src/js/modules/render.js` with the same
  `data-i18n` hooks, so both paths translate through one `t(key)` lookup.
- Language is chosen from `?lang=ar`, then `localStorage`, then the browser preference.

Two notes on Arabic specifically:

- The headline and footer wordmark are split for staggered animation. Arabic letters
  join, so splitting per character would shatter the words — `splitChars()` detects
  cursive scripts and switches to **per-word** units instead.
- Layout uses CSS logical properties throughout. `transform-origin` has no logical
  keywords, so the handful of directional origins are mirrored explicitly under
  `[dir='rtl']` at the bottom of `src/styles/sections.css`.

## Verify before publishing

The **Work** entries are seeded from two real featured builds (Enterprise ERP System,
AI Support Agent) plus two drawn from this repo's earlier content file. The **stats**
(40+ systems, 99.9% uptime, 100% in-house) came from the same place. Check both against
reality before this goes live — they're claims, and they're in
`src/js/data/content.js` under `work` and the `[data-count]` attributes in `index.html`.

## Contact form

Submissions go to **Netlify Forms** — no third-party service and no backend of our own.
The form carries `data-netlify="true"` plus a hidden `form-name` input, and `form.js`
POSTs it url-encoded to the site's own origin, which is how Netlify captures a
submission sent over `fetch` instead of a native form navigation. A honeypot field
(`bot-field`) catches the simplest bots.

**This needs one step in the Netlify UI:** open the deployed site, submit the form once,
then go to *Site configuration → Forms* and add a notification so submissions reach an
inbox. They're stored in the dashboard either way. The free tier allows 100 submissions
per month.

Delivery order, first configured route wins:

1. `data-endpoint="https://…"` on the form — POSTs JSON (`name`, `email`, `company`,
   `message`) to your own handler.
2. `data-netlify="true"` — Netlify Forms, as above.

If delivery fails the form shows an error with a mailto link. It deliberately does **not**
show the success state for a message nobody received.

## Structure

```
index.html                 markup + SEO/OG metadata + JSON-LD
src/styles/
  tokens.css               colours, type scale, fonts, motion, pointer channel
  base.css                 reset, utilities, ambient layers
  components.css           cursor, buttons, reveals, form controls
  sections.css             per-section styles + RTL corrections
  responsive.css           breakpoints, coarse-pointer and print rules
src/js/
  lib/       utils · raf (one shared loop) · pointer (one shared listener)
  modules/   one file per behaviour
  data/      content.js — all copy, EN + AR
             shapes.js  — point-cloud geometry for the lab
public/      fonts, favicons, og-image, robots, sitemap, manifest
```

## Deploying

`dist/` is fully static.

- **Netlify / Vercel / Cloudflare Pages** — build `npm run build`, publish `dist`.
- **Traditional host** — upload the *contents* of `dist/` into the web root.
