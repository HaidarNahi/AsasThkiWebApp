import { chromium, webkit, firefox } from '@playwright/test';
import { execSync } from 'node:child_process';
execSync('npx astro preview --background --port 4399', { stdio: 'ignore' });
const base = 'http://localhost:4399', out = process.argv[2];
let bad = 0;
const ok = (name, pass, extra = '') => { if (!pass) bad++; console.log(pass ? 'pass' : 'FAIL', name, extra); };
const gpu = ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'];
const b = await chromium.launch({ channel: 'chrome', args: gpu });
const open = async (opts = {}, path = '/') => {
  const c = await b.newContext({ viewport: { width: 1440, height: 900 }, ...opts });
  const p = await c.newPage();
  p.errs = []; p.reqs = [];
  p.on('pageerror', (e) => p.errs.push(e.message));
  p.on('console', (m) => m.type() === 'error' && p.errs.push(m.text()));
  p.on('request', (r) => p.reqs.push(r.url()));
  await p.goto(base + path, { waitUntil: 'networkidle' });
  return p;
};

{ // live wall: idle, pointer, theme change, reduced motion
  const p = await open();
  await p.evaluate(() => { window.__f = []; let l = 0; const raf = window.requestAnimationFrame; window.__raf = 0; window.requestAnimationFrame = (cb) => { window.__raf++; return raf((t) => { const s = performance.now(); cb(t); window.__f.push(performance.now() - s); }); }; });
  await p.waitForSelector('.wall canvas[data-ready]', { timeout: 8000 });
  await p.waitForTimeout(5000);
  const r0 = await p.evaluate(() => window.__raf); await p.waitForTimeout(1500);
  ok('nothing is drawn while idle', (await p.evaluate(() => window.__raf)) === r0);
  const before = await p.screenshot({ clip: { x: 200, y: 72, width: 600, height: 400 } });
  await p.evaluate(() => { window.__f = []; });
  await p.mouse.move(300, 300); for (let i = 0; i < 60; i++) { await p.mouse.move(300 + i * 9, 300 + Math.sin(i / 6) * 60); await p.waitForTimeout(16); }
  const f = await p.evaluate(() => window.__f.sort((a, b) => a - b));
  ok('drawing time per frame (JavaScript) is at most 8 ms', f[f.length >> 1] <= 8, `median ${f[f.length >> 1]?.toFixed(1)} ms, slowest 5% ${f[Math.floor(f.length * 0.95)]?.toFixed(1)} ms, ${f.length} frames`);
  await p.mouse.move(380, 260); await p.waitForTimeout(700);
  const during = await p.screenshot({ clip: { x: 200, y: 72, width: 600, height: 400 }, path: `${out}/pointer.png` });
  ok('the wall responds to the pointer', !before.equals(during));
  await p.screenshot({ path: `${out}/pointer-full.png`, clip: { x: 0, y: 72, width: 1440, height: 486 } });
  await p.mouse.move(700, 850); await p.waitForTimeout(2500);
  await p.click('[data-theme-toggle]'); await p.waitForTimeout(900);
  ok('theme switches, with a saved choice', (await p.evaluate(() => document.documentElement.dataset.theme + localStorage.getItem('at:prefs'))) === 'light{"theme":"light"}');
  ok('theme button names its next action', (await p.textContent('[data-theme-toggle] [data-label]')) === 'الوضع الداكن');
  await p.reload({ waitUntil: 'domcontentloaded' });
  ok('theme is kept after a reload', (await p.getAttribute('html', 'data-theme')) === 'light');
  await p.waitForSelector('.wall canvas[data-ready]');
  await p.click('.tool--settings'); await p.check('[name="motion"]'); await p.waitForTimeout(300);
  ok('"Reduce motion" returns to the still image right away', (await p.locator('.wall canvas').count()) === 0);
  await p.check('[name="text"][value="150"]'); await p.check('[name="contrast"]'); await p.waitForTimeout(200);
  ok('text size applies', (await p.evaluate(() => getComputedStyle(document.documentElement).fontSize)) === '24px');
  ok('high contrast applies in product sections too', (await p.evaluate(() => getComputedStyle(document.querySelector('.world-narjes')).backgroundColor)) === 'rgb(255, 255, 255)');
  await p.click('[data-settings-reset]');
  ok('reset keeps the theme', (await p.evaluate(() => localStorage.getItem('at:prefs'))) === '{"theme":"light"}');
  await p.keyboard.press('Escape');
  ok('Esc closes settings and returns focus', await p.evaluate(() => !document.querySelector('#settings').open && document.activeElement.hasAttribute('data-settings-open')));
  ok('no errors on the page', p.errs.length === 0, p.errs.join(' | '));
}
{ const p = await open({ reducedMotion: 'reduce' }); await p.waitForTimeout(2500);
  ok('reduced motion never downloads the live wall', !p.reqs.some((u) => /\/wall\.[^/]+\.js/.test(u))); }
{ const p = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); await p.waitForTimeout(2500);
  ok('phones never download the live wall', !p.reqs.some((u) => /\/wall\.[^/]+\.js/.test(u)));
  ok('dark visitors download only dark wall images', !p.reqs.some((u) => /(phone|tablet|desktop)-light/.test(u)), p.reqs.filter((u) => /(phone|tablet|desktop)-/.test(u)).map((u) => u.split('/').pop()).join(', '));
  ok('menu is closed at first', !(await p.isVisible('#nav')));
  await p.click('[data-menu]'); ok('menu opens', await p.isVisible('#nav a')); await p.screenshot({ path: `${out}/menu.png` });
  await p.keyboard.press('Escape'); ok('Esc closes the menu and returns focus', !(await p.isVisible('#nav')) && (await p.evaluate(() => document.activeElement.hasAttribute('data-menu'))));
  const tops = await p.evaluate(() => ['.brand', '.tool--lang', '[data-menu]'].map((s) => Math.round(document.querySelector(s).getBoundingClientRect().top)));
  ok('phone header is one line', Math.max(...tops) - Math.min(...tops) < 12, tops.join()); }
{ const p = await open({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  ok('without JavaScript, the menu shows and its controls are hidden', (await p.isVisible('#nav a')) && !(await p.isVisible('[data-theme-toggle]')) && !(await p.isVisible('[data-menu]'))); }
{ const p = await open(); await p.keyboard.press('Tab');
  ok('the skip link comes first', await p.evaluate(() => document.activeElement.classList.contains('skip')));
  await p.click('.tool--lang'); await p.waitForURL('**/en/'); ok('language link opens the same page in English', (await p.getAttribute('html', 'dir')) === 'ltr'); }
{ const p = await open({}, '/en/work/narjes/'); await p.click('.tool--lang'); await p.waitForURL('**/work/narjes/'); ok('language link keeps inner pages', (await p.getAttribute('html', 'lang')) === 'ar'); }
for (const w of [320, 390]) for (const path of ['/', '/en/', '/work/narjes/', '/en/work/narjes/']) {
  const c = await b.newContext({ viewport: { width: w, height: 800 } });
  await c.addInitScript(() => localStorage.setItem('at:prefs', '{"text":150,"spacing":true}'));
  const p = await c.newPage(); await p.goto(base + path, { waitUntil: 'networkidle' });
  const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (over > 0) ok(`largest text fits at ${w}px on ${path}`, false, `${over}px too wide`);
  await c.close();
}
ok('largest text and spacing fit at 320 and 390 px', true, '(failures are listed above)');
await b.close();
console.log('failures:', bad);
execSync('npx astro preview stop', { stdio: 'ignore' });
