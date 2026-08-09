# Asas Thaki — asasthaki.dev

An immersive, WebGL-driven marketing site for Asas Thaki, built from scratch.

The experience is structured as a cinematic descent: a real-time intro
sequence, then five acts, with a single procedurally-grown crystalline
monolith held in frame throughout. Scroll drives one clock — a smoothed scroll
value feeds the DOM animations, the camera spline and the shader uniforms
together, so the 3D layer and the page never drift apart.

```
npm install
npm run dev          # http://localhost:5173
npm run build        # → dist/
npm run preview      # serve the build locally
```

---

## What's here

| Path | What it is |
| --- | --- |
| `src/gl/` | The WebGL layer — scene, camera rig, monolith, environment, post chain |
| `src/gl/lattice.ts` | Procedural lattice growth (the branching structure inside the monolith) |
| `src/gl/shaders/` | GLSL, as typed template strings |
| `src/sections/` | One module per act |
| `src/components/` | Intro sequence, nav, chrome, type primitives, logo |
| `src/lib/brand.ts` | **Palette and identity — the rebrand entry point** |
| `src/data/content.ts` | **All copy** |
| `src/styles/tokens.css` | CSS custom properties mirroring `brand.ts` |
| `scripts/` | Asset generation and the browser-driven checks |
| `deploy/` | Server config samples |

### Scripts

| Command | Does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Production build to `dist/` |
| `npm run build:deploy` | Build, then pre-compress with gzip + brotli |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run check` | Typecheck + build |
| `npm run assets` | Regenerate favicon rasters and the OG card |
| `npm run shots` | Screenshot every act at desktop + mobile into `shots/` |
| `node scripts/check-a11y.mjs` | Reduced-motion, no-WebGL, keyboard and semantics checks |

`shots` and `check-a11y` need a server running (`npm run preview`) and drive a
headless Chromium. Point them at another origin with an argument, and override
the browser binary with `CHROMIUM_PATH`.

---

## Rebranding

Two files, and everything follows.

1. **`src/lib/brand.ts`** — name, tagline, domain, email, and the palette.
   The `glColors` block at the bottom is the same palette as 0–1 triplets for
   the shaders; keep it in step with the hex values above it.
2. **`src/styles/tokens.css`** — the CSS mirror of the same palette.

Then regenerate the raster assets so the favicon and OG card match:

```
npm run assets
```

### The logo

`src/components/Logo.tsx` currently renders a **designed placeholder** — a
hexagonal crystal whose inner facets read as an "A", drawn from the palette
tokens so it recolours automatically.

The brand logo referenced in the original brief never reached this repository,
so nothing here is derived from it. To drop the real one in:

1. Save it as `public/logo.svg` (wordmark) and `public/logo-mark.svg` (square).
2. Set `USE_FILE = true` at the top of `Logo.tsx`.
3. Replace `public/favicon.svg`, and update the SVG inside
   `scripts/gen-assets.mjs` so the generated PNGs match, then `npm run assets`.

Every surface — nav, intro, footer, favicon, OG card — renders through that one
component, so there is nowhere else to change.

---

## How it works

**One clock.** `src/lib/scroll.ts` runs Lenis off GSAP's ticker and publishes a
single `{ scroll, progress, velocity, direction }`. `src/lib/stage.ts` is a
plain mutable store the render loop samples every frame — deliberately not
React state, so pointer and scroll updates never trigger a re-render.

**The monolith** (`src/gl/Monolith.tsx`) is a lathed hexagonal crystal drawn in
two passes — back faces then front — so it reads as a volume of glass rather
than a hollow shell. Dispersion comes from sampling the environment cube along
three slightly different refraction vectors and taking one channel from each.

**The lattice** inside it is genuinely grown, not modelled: `lattice.ts` runs a
symmetry-biased random walk from a seed, rejecting candidates that leave the
containing ellipsoid or crowd an existing node. It is seeded deterministically,
so the silhouette is art-directable and identical on every load. Each instance
carries its growth depth, which drives both the reveal cascade and the pulses
that travel through the traces.

**Lighting** is a procedural cubemap (`useProceduralEnv.ts`) — a graded dome
plus four emissive panels arranged like a studio setup, baked once. No HDRI is
fetched or shipped.

**The camera** rides a Catmull-Rom spline. Crucially it is sampled against
*measured section positions*, not raw document progress — the pinned
capabilities rail is worth several screens, so uniform progress would put the
camera on station long before or after the viewer arrived. Horizontal framing
uses `setViewOffset` rather than panning the look-at target, because a view
offset moves the image by an exact fraction of the viewport at every station,
which is what makes the copy column safe to design against.

**Sound** is synthesised at runtime (`src/lib/audio.ts`) — a detuned drone
through a filter that opens as you descend, plus FM bell tones on act
boundaries. No audio files. It is armed by the Enter button, which is a real
user gesture, satisfying autoplay policy.

---

## Performance and fallbacks

- The entire WebGL layer is a lazy chunk. Initial load is ~135 kB gzip
  (HTML + CSS + React + GSAP/Lenis + app); three.js and the post chain arrive
  only after the device has been graded as capable.
- `src/lib/perf.ts` grades the device once at boot and scales pixel ratio,
  lattice density, orbiting shards, mote count and post-processing off the
  result. A watchdog drops the post chain if frame cost stays high.
- **No WebGL** → the canvas never mounts and a CSS backdrop takes over. All
  content and the contact route stay fully functional.
- **`prefers-reduced-motion`** → smooth scroll off, custom cursor off, ambient
  loops off, camera parallax off. The scene still renders; reveals resolve
  immediately rather than animating.
- **No JavaScript** → `index.html` carries a `<noscript>` block with the
  positioning statement and a direct mailto.

Verify all three with `node scripts/check-a11y.mjs`.

---

## Contact form

The form posts to `VITE_CONTACT_ENDPOINT` (see `.env.example`). Works with any
service that takes a multipart POST and returns JSON — Formspree, Basin,
Web3Forms, or your own route.

**With no endpoint configured it falls back to a pre-filled mailto**, so the
site is functional the moment it is uploaded and never silently drops an
enquiry. If you point it at an external origin, add that origin to `connect-src`
in the CSP — it appears in `public/_headers`, `vercel.json`,
`public/.htaccess` and `deploy/nginx.conf.example`.

Deployment is covered in [DEPLOY.md](./DEPLOY.md).
