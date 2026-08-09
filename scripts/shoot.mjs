/**
 * Visual smoke test.
 *
 * Drives the built site in headless Chromium, walks it through the intro
 * gate and down the page, and writes a screenshot per stop. Also collects
 * console errors and failed requests, which is the fastest way to catch a
 * shader compile failure — those fail silently in the UI but scream in the
 * console.
 *
 *   node scripts/shoot.mjs [baseUrl] [outDir]
 */
import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'

const BASE = process.argv[2] ?? 'http://127.0.0.1:4173/'
const OUT = process.argv[3] ?? 'shots'
const EXEC =
  process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium-1194/chrome-linux/chrome'

/**
 * Stops are anchored to elements rather than viewport multiples — the
 * document height changes with every layout tweak, and fixed multiples
 * silently drift onto the wrong section.
 */
const STOPS = [
  { name: '01-intro', wait: 900, beforeEnter: true },
  { name: '02-intro-gate', wait: 6000, beforeEnter: true },
  { name: '03-hero', sel: '#top', wait: 2600 },
  { name: '04-foundation', sel: '#foundation', wait: 2400 },
  { name: '05-stats', sel: '.stats', wait: 2000 },
  { name: '06-capabilities', sel: '#capabilities', wait: 2400 },
  { name: '07-capabilities-rail', sel: '#capabilities', nudge: 2.2, wait: 2400 },
  { name: '08-method', sel: '#method', wait: 2400 },
  { name: '09-manifesto', sel: '#manifesto', wait: 2400 },
  { name: '10-contact', sel: '#contact', wait: 2400 },
  { name: '11-footer', sel: '.footer__logotype', wait: 2400 },
]

const VIEWPORTS = [
  { id: 'desktop', width: 1440, height: 900 },
  { id: 'mobile', width: 390, height: 844, isMobile: true, hasTouch: true },
]

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const browser = await chromium.launch({
  executablePath: EXEC,
  args: [
    // SwiftShader gives deterministic WebGL in a container with no GPU.
    '--use-gl=swiftshader',
    '--enable-unsafe-swiftshader',
    '--no-sandbox',
    '--disable-dev-shm-usage',
  ],
})

let failures = 0

for (const vp of VIEWPORTS) {
  const dir = `${OUT}/${vp.id}`
  await mkdir(dir, { recursive: true })

  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    deviceScaleFactor: 1,
    isMobile: vp.isMobile ?? false,
    hasTouch: vp.hasTouch ?? false,
  })
  const page = await context.newPage()

  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`)
  })
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
  page.on('requestfailed', (r) =>
    errors.push(`requestfailed: ${r.url()} ${r.failure()?.errorText ?? ''}`),
  )

  await page.goto(BASE, { waitUntil: 'networkidle' })

  let entered = false
  for (const stop of STOPS) {
    if (!stop.beforeEnter && !entered) {
      // Click through the intro gate.
      const gate = page.locator('.intro__actions .btn--ghost')
      await gate.waitFor({ state: 'visible', timeout: 25000 })
      await gate.click()
      entered = true
      await sleep(2000)
    }

    if (stop.sel) {
      await page.evaluate(
        ({ sel, nudge }) => {
          const el = document.querySelector(sel)
          if (!el) return
          const top = el.getBoundingClientRect().top + window.scrollY
          window.scrollTo(0, top + window.innerHeight * (nudge ?? 0))
        },
        { sel: stop.sel, nudge: stop.nudge },
      )
    }
    await sleep(stop.wait)
    await page.screenshot({ path: `${dir}/${stop.name}.png` })
  }

  // Full-page capture for layout review.
  await page.evaluate(() => window.scrollTo(0, 0))
  await sleep(1200)

  const metrics = await page.evaluate(() => ({
    docHeight: document.documentElement.scrollHeight,
    hasCanvas: !!document.querySelector('.scene canvas'),
    canvasSize: (() => {
      const c = document.querySelector('.scene canvas')
      return c ? `${c.width}x${c.height}` : null
    })(),
    sections: [...document.querySelectorAll('section[id]')].map((s) => s.id),
    // Anything wider than the viewport means a horizontal-overflow bug.
    overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
  }))

  console.log(`\n=== ${vp.id} (${vp.width}x${vp.height})`)
  console.log(JSON.stringify(metrics, null, 2))
  if (errors.length) {
    failures += errors.length
    console.log('--- errors:')
    for (const e of [...new Set(errors)].slice(0, 20)) console.log('  ' + e)
  } else {
    console.log('--- no console errors')
  }

  await context.close()
}

await browser.close()
console.log(failures ? `\nFAILURES: ${failures}` : '\nclean')
