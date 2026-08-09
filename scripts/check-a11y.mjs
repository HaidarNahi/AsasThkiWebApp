/**
 * Checks the degraded paths that are easy to break and impossible to see in
 * normal browsing:
 *
 *   · prefers-reduced-motion — the scene must still render, statically
 *   · no WebGL — the CSS backdrop must take over and the page must still work
 *   · keyboard — skip link first, then the nav, with visible focus
 *   · document semantics — one h1, landmarks, labelled controls, alt text
 *
 *   node scripts/check-a11y.mjs [baseUrl]
 */
import { chromium } from 'playwright-core'

const BASE = process.argv[2] ?? 'http://127.0.0.1:4173/'
const EXEC =
  process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium-1194/chrome-linux/chrome'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const problems = []
const ok = (label) => console.log(`  ✓ ${label}`)
const bad = (label) => {
  problems.push(label)
  console.log(`  ✗ ${label}`)
}

const browser = await chromium.launch({
  executablePath: EXEC,
  args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox', '--disable-dev-shm-usage'],
})

async function enter(page) {
  const gate = page.locator('.intro__actions .btn--ghost')
  await gate.waitFor({ state: 'visible', timeout: 30000 })
  await gate.click()
  await sleep(1800)
}

// ---------------------------------------------------------------- reduced
{
  console.log('\n[prefers-reduced-motion: reduce]')
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    reducedMotion: 'reduce',
  })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(BASE, { waitUntil: 'networkidle' })
  await enter(page)

  const state = await page.evaluate(() => ({
    canvas: !!document.querySelector('.scene canvas'),
    cursor: !!document.querySelector('.cursor'),
    mainVisible: getComputedStyle(document.querySelector('.main')).opacity,
  }))

  state.canvas ? ok('scene still renders') : bad('scene missing under reduced motion')
  !state.cursor ? ok('custom cursor suppressed') : bad('custom cursor still active')
  state.mainVisible === '1' ? ok('content visible') : bad(`content opacity ${state.mainVisible}`)

  // Content must still be reachable by scrolling.
  await page.evaluate(() => {
    const el = document.querySelector('#manifesto')
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY)
  })
  await sleep(1200)
  const manifestoVisible = await page
    .locator('.manifesto__word-inner')
    .first()
    .evaluate((el) => getComputedStyle(el).opacity)
  Number(manifestoVisible) > 0.9
    ? ok('scroll reveals resolve without motion')
    : bad(`manifesto text stuck at opacity ${manifestoVisible}`)

  errors.length === 0 ? ok('no page errors') : bad(`page errors: ${errors[0]}`)
  await ctx.close()
}

// ----------------------------------------------------------------- no WebGL
{
  console.log('\n[WebGL unavailable]')
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  const page = await ctx.newPage()
  // Blind every context-creation path the detector tries.
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = function () {
      return null
    }
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(BASE, { waitUntil: 'networkidle' })
  await enter(page)

  const state = await page.evaluate(() => ({
    fallback: !!document.querySelector('.scene-fallback'),
    canvas: !!document.querySelector('.scene canvas'),
    heroText: document.querySelector('.hero__word-inner')?.textContent,
    contactEmail: document.querySelector('.contact__email')?.textContent,
  }))

  state.fallback ? ok('CSS backdrop takes over') : bad('no fallback backdrop')
  !state.canvas ? ok('no canvas mounted') : bad('canvas mounted without WebGL')
  state.heroText === 'ASAS' ? ok('hero copy intact') : bad('hero copy missing')
  state.contactEmail?.includes('@') ? ok('contact reachable') : bad('contact missing')
  errors.length === 0 ? ok('no page errors') : bad(`page errors: ${errors[0]}`)
  await ctx.close()
}

// ---------------------------------------------------------------- keyboard
{
  console.log('\n[keyboard + semantics]')
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  const page = await ctx.newPage()
  await page.goto(BASE, { waitUntil: 'networkidle' })

  await page.keyboard.press('Tab')
  const first = await page.evaluate(() => ({
    cls: document.activeElement?.className,
    text: document.activeElement?.textContent,
  }))
  first.cls?.includes('u-skip')
    ? ok('skip link is the first tab stop')
    : bad(`first tab stop is "${first.text}"`)

  await enter(page)

  const doc = await page.evaluate(() => {
    const imgs = [...document.querySelectorAll('img')]
    const svgs = [...document.querySelectorAll('svg[role="img"]')]
    const buttons = [...document.querySelectorAll('button')]
    // Controls inside an aria-hidden subtree are intentionally invisible to
    // assistive tech (the spam honeypot), so they are not part of this audit.
    const inputs = [
      ...document.querySelectorAll('input:not([type=hidden]), textarea'),
    ].filter((el) => !el.closest('[aria-hidden="true"]'))
    const named = (el) =>
      !!(
        el.getAttribute('aria-label') ||
        el.getAttribute('aria-labelledby') ||
        el.textContent?.trim() ||
        el.closest('label')
      )
    return {
      h1s: document.querySelectorAll('h1').length,
      h1Text: document.querySelector('h1')?.textContent?.trim().slice(0, 60),
      main: !!document.querySelector('main'),
      header: !!document.querySelector('header'),
      footer: !!document.querySelector('footer'),
      navs: document.querySelectorAll('nav[aria-label]').length,
      lang: document.documentElement.lang,
      imgsWithoutAlt: imgs.filter((i) => !i.hasAttribute('alt')).length,
      svgsWithoutTitle: svgs.filter((s) => !s.querySelector('title')).length,
      unnamedButtons: buttons.filter((b) => !named(b)).length,
      unlabelledInputs: inputs.filter((i) => !named(i)).length,
      canvasHidden: document.querySelector('.scene')?.getAttribute('aria-hidden') === 'true',
    }
  })

  doc.h1s === 1 ? ok(`single h1 ("${doc.h1Text}")`) : bad(`${doc.h1s} h1 elements`)
  doc.main && doc.header && doc.footer
    ? ok('main/header/footer landmarks present')
    : bad('missing landmark')
  doc.navs >= 2 ? ok(`${doc.navs} labelled nav regions`) : bad('nav regions unlabelled')
  doc.lang === 'en' ? ok('html lang set') : bad('html lang missing')
  doc.imgsWithoutAlt === 0 ? ok('all images have alt') : bad(`${doc.imgsWithoutAlt} images without alt`)
  doc.svgsWithoutTitle === 0 ? ok('all role=img svgs titled') : bad('untitled svg')
  doc.unnamedButtons === 0
    ? ok('all buttons have accessible names')
    : bad(`${doc.unnamedButtons} unnamed buttons`)
  doc.unlabelledInputs === 0
    ? ok('all form fields labelled')
    : bad(`${doc.unlabelledInputs} unlabelled fields`)
  doc.canvasHidden ? ok('canvas hidden from AT') : bad('canvas exposed to AT')

  await ctx.close()
}

await browser.close()

console.log(
  problems.length ? `\nFAILED — ${problems.length} problem(s)` : '\nAll checks passed',
)
process.exit(problems.length ? 1 : 0)
