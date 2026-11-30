// Public storefront only. Views pages; never submits a form or adds an order.
import { chromium } from '@playwright/test';
const out = '../assets-src/shots';
const b = await chromium.launch({ channel: 'chrome' });
for (const lang of ['ar', 'en'])
  for (const theme of ['light', 'dark']) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
    await c.addInitScript((t) => { try { localStorage.setItem('narjes.theme', t); } catch {} }, theme);
    const p = await c.newPage();
    await p.goto(`https://narjes.store/${lang}`, { waitUntil: 'networkidle' });
    await p.waitForTimeout(1500);
    await p.screenshot({ path: `${out}/narjes-home-${lang}-${theme}.png` });
    if (theme === 'light') {
      const m = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
      const q = await m.newPage();
      await q.goto(`https://narjes.store/${lang}/custom-design`, { waitUntil: 'networkidle' });
      await q.waitForTimeout(1200);
      await q.screenshot({ path: `${out}/narjes-custom-${lang}.png` });
      await m.close();
    }
    await c.close();
  }
await b.close();
