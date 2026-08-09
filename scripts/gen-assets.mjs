/**
 * Generates the raster brand assets that the HTML head references.
 *
 * There is no image toolchain in this project and no need for one — the
 * assets are drawn as HTML/SVG and rasterised with the same headless browser
 * used for the visual smoke test. Re-run after any palette or logo change:
 *
 *   node scripts/gen-assets.mjs
 */
import { chromium } from 'playwright-core'
import { mkdir, readFile } from 'node:fs/promises'

// Inline the display face as a data URI. The generator runs offline and
// setContent pages have no origin, so a normal font request would never
// resolve — and the OG card must not fall back to a system sans.
const FONT_URL = await readFile(
  'node_modules/@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2',
)
  .then((b) => `data:font/woff2;base64,${b.toString('base64')}`)
  .catch(() => '')

const EXEC =
  process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium-1194/chrome-linux/chrome'

const BASE = '#05070a'
const PRIMARY = '#4de8ff'
const SECONDARY = '#1e6bff'
const ACCENT = '#ffb65c'

const MARK = `
<svg viewBox="0 0 40 44" width="100%" height="100%" fill="none">
  <defs>
    <linearGradient id="e" x1="20" y1="0" x2="20" y2="44" gradientUnits="userSpaceOnUse">
      <stop stop-color="${PRIMARY}"/>
      <stop offset=".55" stop-color="${PRIMARY}" stop-opacity=".75"/>
      <stop offset="1" stop-color="${SECONDARY}"/>
    </linearGradient>
    <linearGradient id="f" x1="6" y1="4" x2="34" y2="40" gradientUnits="userSpaceOnUse">
      <stop stop-color="${PRIMARY}" stop-opacity=".24"/>
      <stop offset="1" stop-color="${SECONDARY}" stop-opacity=".06"/>
    </linearGradient>
  </defs>
  <path d="M20 1.5 34.5 11v22L20 42.5 5.5 33V11L20 1.5Z" fill="url(#f)" stroke="url(#e)" stroke-width="1.5" stroke-linejoin="round"/>
  <path d="M13 31 20 12.5 27 31" stroke="${PRIMARY}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M16 24.5h8" stroke="${ACCENT}" stroke-width="2" stroke-linecap="round"/>
  <circle cx="20" cy="12.5" r="2.1" fill="${PRIMARY}"/>
</svg>`

/** Faint lattice backdrop, so the OG card is not a flat rectangle. */
const LATTICE = `
<svg class="lattice" viewBox="0 0 1200 630" preserveAspectRatio="none">
  <g stroke="${PRIMARY}" stroke-opacity=".18" fill="none" stroke-width="1">
    ${Array.from({ length: 26 }, (_, i) => {
      const x = 620 + Math.sin(i * 1.7) * 240
      const y = 60 + i * 22
      const x2 = 620 + Math.sin(i * 2.3 + 1) * 300
      const y2 = 90 + i * 21
      return `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`
    }).join('')}
  </g>
  <g fill="${PRIMARY}" fill-opacity=".5">
    ${Array.from({ length: 26 }, (_, i) => {
      const x = 620 + Math.sin(i * 1.7) * 240
      const y = 60 + i * 22
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.2"/>`
    }).join('')}
  </g>
</svg>`

const FONT_STACK = `'Space Grotesk Variable','Space Grotesk',system-ui,-apple-system,'Segoe UI',sans-serif`

const icon = (size) => `<!doctype html><html><head><meta charset="utf-8"><style>
  html,body{margin:0;width:${size}px;height:${size}px;background:${BASE}}
  .wrap{width:100%;height:100%;display:grid;place-items:center;
    background:radial-gradient(70% 70% at 50% 35%, #0d1622, ${BASE})}
  .mark{width:${Math.round(size * 0.62)}px;height:${Math.round(size * 0.68)}px}
</style></head><body>
  <div class="wrap"><div class="mark">${MARK}</div></div>
</body></html>`

const og = `<!doctype html><html><head><meta charset="utf-8">
<style>
  @font-face{font-family:'Space Grotesk Variable';src:url('${FONT_URL}') format('woff2-variations');font-weight:300 700;font-display:block}
  *{box-sizing:border-box}
  html,body{margin:0;width:1200px;height:630px;background:${BASE};
    font-family:${FONT_STACK};color:#eaf4ff;overflow:hidden}
  .card{position:relative;width:1200px;height:630px;padding:72px 80px;
    display:flex;flex-direction:column;justify-content:space-between;
    background:
      radial-gradient(60% 80% at 78% 40%, rgba(30,107,255,.30), transparent 70%),
      radial-gradient(50% 60% at 20% 90%, rgba(77,232,255,.16), transparent 70%),
      ${BASE}}
  .lattice{position:absolute;inset:0;width:100%;height:100%}
  .grid{position:absolute;inset:0;
    background-image:linear-gradient(rgba(234,244,255,.055) 1px,transparent 1px),
      linear-gradient(90deg,rgba(234,244,255,.055) 1px,transparent 1px);
    background-size:60px 60px;
    -webkit-mask-image:radial-gradient(80% 70% at 50% 50%,#000,transparent 80%)}
  .row{position:relative;display:flex;align-items:center;gap:18px}
  .mark{width:52px;height:57px}
  .name{font-size:27px;font-weight:600;letter-spacing:.16em;text-transform:uppercase}
  .name em{font-style:normal;font-weight:200;color:${PRIMARY};margin-left:.4em}
  h1{position:relative;margin:0;font-size:82px;line-height:.98;font-weight:300;
    letter-spacing:-.035em;max-width:15ch}
  h1 b{font-weight:400;color:${PRIMARY}}
  .foot{position:relative;display:flex;align-items:flex-end;justify-content:space-between;gap:32px}
  .desc{font-size:23px;line-height:1.45;color:#8ea3bd;max-width:34ch;font-weight:300}
  .url{font-size:19px;letter-spacing:.2em;text-transform:uppercase;color:${PRIMARY};white-space:nowrap}
  .rule{position:absolute;left:80px;right:80px;bottom:214px;height:1px;
    background:linear-gradient(90deg,${PRIMARY},transparent)}
</style></head><body>
  <div class="card">
    ${LATTICE}
    <div class="grid"></div>
    <div class="row">
      <div class="mark">${MARK}</div>
      <div class="name">Asas <em>Thaki</em></div>
    </div>
    <h1>The <b>Intelligent</b><br/>Foundation.</h1>
    <div class="rule"></div>
    <div class="foot">
      <p class="desc">Cloud architecture, custom software and applied intelligence — engineered to hold the weight.</p>
      <span class="url">asasthaki.dev</span>
    </div>
  </div>
</body></html>`

await mkdir('public', { recursive: true })

const browser = await chromium.launch({
  executablePath: EXEC,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--force-color-profile=srgb'],
})

const shoot = async (html, width, height, path, scale = 1) => {
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: scale,
  })
  await page.setContent(html, { waitUntil: 'load' })
  // Let the webfont (if resolvable) and layout settle.
  await page.waitForTimeout(400)
  await page.screenshot({ path, type: 'png' })
  await page.close()
  console.log(`wrote ${path} (${width * scale}x${height * scale})`)
}

await shoot(icon(180), 180, 180, 'public/apple-touch-icon.png')
await shoot(icon(192), 192, 192, 'public/icon-192.png')
await shoot(icon(512), 512, 512, 'public/icon-512.png')
await shoot(og, 1200, 630, 'public/og.png')

await browser.close()
