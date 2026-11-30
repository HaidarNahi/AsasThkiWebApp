// Compares the live wall at rest with the Blender still at the same points.
import { chromium } from '@playwright/test';
import { execSync } from 'node:child_process';
import sharp from 'sharp';
execSync('npx astro preview --background --port 4399', { stdio: 'ignore' });
const out = process.argv[2];
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const pts = { letterLeft: [306, 400], letterMid: [720, 300], letterAlef: [1124, 250], wallLeft: [200, 250], wallMid: [560, 170], wallRight: [1220, 420], wallLow: [760, 500], star: [1306, 231] };
const hex = (a) => '#' + a.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
for (const theme of ['dark', 'light']) {
  const shots = {};
  for (const mode of ['still', 'live']) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: mode === 'still' ? 'reduce' : 'no-preference' });
    await c.addInitScript((t) => { localStorage.setItem('at:prefs', JSON.stringify({ theme: t })); sessionStorage.setItem('at:wall', '1'); }, theme);
    const p = await c.newPage();
    await p.goto('http://localhost:4399/', { waitUntil: 'networkidle' });
    await p.waitForTimeout(mode === 'live' ? 3000 : 500);
    shots[mode] = await p.screenshot({ clip: { x: 0, y: 0, width: 1440, height: 560 } });
    await c.close();
  }
  for (const [n, [x, y]] of Object.entries(pts)) {
    const r = [];
    for (const m of ['still', 'live']) r.push(hex([...(await sharp(shots[m]).extract({ left: x, top: y, width: 8, height: 8 }).resize(1, 1).removeAlpha().raw().toBuffer())]));
    console.log(theme.padEnd(6), n.padEnd(11), 'still', r[0], 'live', r[1]);
  }
  await sharp({ create: { width: 1440, height: 1120, channels: 3, background: '#000' } }).composite([{ input: shots.still, top: 0, left: 0 }, { input: shots.live, top: 560, left: 0 }]).png().toFile(`${out}/match-${theme}.png`);
}
await b.close();
execSync('npx astro preview stop', { stdio: 'ignore' });
