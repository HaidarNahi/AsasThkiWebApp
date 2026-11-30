// Screenshots, console errors, overflow and axe for every built page. Usage: node tests/look.mjs <outdir>
import { chromium } from '@playwright/test';
import Axe from '@axe-core/playwright';
import { execSync } from 'node:child_process';
const out = process.argv[2];
execSync('npx astro preview --background --port 4399', { stdio: 'ignore' });
const base = 'http://localhost:4399';
for (let i = 0; i < 60; i++) { try { await fetch(base); break; } catch { await new Promise((r) => setTimeout(r, 250)); } }
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const AxeBuilder = Axe.default ?? Axe;
let problems = 0;
const pages = [['home', '/', '/en/'], ['narjes', '/work/narjes/', '/en/work/narjes/'], ['404', '/404.html', '/en/404/']];
const sizes = [[1440, 900], [834, 1194], [390, 844], [320, 640]];
for (const [name, ar, en] of pages)
  for (const [lang, url] of [['ar', ar], ['en', en]])
    for (const theme of ['dark', 'light'])
      for (const [w, h] of sizes) {
        const touch = w < 1024;
        const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: touch, hasTouch: touch, bypassCSP: false });
        await c.addInitScript((t) => localStorage.setItem('at:prefs', JSON.stringify({ theme: t })), theme);
        const p = await c.newPage();
        const errs = [];
        p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errs.push(m.text().slice(0, 220)); });
        p.on('pageerror', (e) => errs.push('PAGE ' + e.message));
        p.on('requestfailed', (r) => errs.push('FAILED ' + r.url()));
        await p.goto(base + url, { waitUntil: 'networkidle' });
        await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } scrollTo(0, 0); await document.fonts.ready; });
        await p.waitForTimeout(w === 1440 && name === 'home' ? 2600 : 250);
        const info = await p.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, live: !!document.querySelector('.wall canvas[data-ready]'), h1: document.querySelector('h1')?.getBoundingClientRect().bottom | 0 }));
        if (info.over > 0) { problems++; console.log('OVERFLOW', name, lang, theme, w, info.over); }
        if (errs.length) { problems++; console.log('CONSOLE', name, lang, theme, w, [...new Set(errs)]); }
        if (name === 'home' && w === 1440) console.log('home', lang, theme, 'live wall:', info.live, '| headline ends at', info.h1, 'of', h);
        if (name === 'home' && w < 1024 && info.live) { problems++; console.log('LIVE WALL ON TOUCH', w); }
        if (w === 1440 || w === 390) {
          const r = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
          for (const v of r.violations) { problems++; console.log('AXE', name, lang, theme, w, v.id, v.nodes.slice(0, 3).map((n) => n.target.join(' ') + ' :: ' + (n.any[0]?.message ?? '')).join(' | ').slice(0, 300)); }
        }
        await p.screenshot({ path: `${out}/${name}-${lang}-${theme}-${w}.png`, fullPage: true });
        await c.close();
      }
console.log('problems:', problems);
await b.close();
execSync('npx astro preview stop', { stdio: 'ignore' });
