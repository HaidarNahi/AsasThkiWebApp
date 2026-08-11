/**
 * Preloader.
 *
 * Runs a short progress animation that always finishes — it tracks real work
 * (fonts, window load) but is capped so a slow font never holds the page
 * hostage. Resolves once the curtain is on its way out, which is the cue for
 * the hero's letter-by-letter entrance.
 */

import { $, reducedMotion } from '../lib/utils.js';

const MAX_WAIT = 2600;

export function runPreloader() {
  const loader = $('#loader');
  const bar = $('#loaderBar');
  const pct = $('#loaderPct');

  if (!loader) return Promise.resolve();

  if (reducedMotion()) {
    loader.classList.add('is-done');
    setTimeout(() => loader.remove(), 700);
    return Promise.resolve();
  }

  const ready = Promise.race([
    Promise.all([
      document.fonts ? document.fonts.ready : Promise.resolve(),
      new Promise((res) => {
        if (document.readyState === 'complete') res();
        else window.addEventListener('load', res, { once: true });
      }),
    ]),
    new Promise((res) => setTimeout(res, MAX_WAIT)),
  ]);

  return new Promise((resolve) => {
    let value = 0;
    let done = false;
    let finished = false;
    let last = performance.now();

    ready.then(() => {
      done = true;
    });

    function finish() {
      if (finished) return;
      finished = true;
      if (bar) bar.style.transform = 'scaleX(1)';
      if (pct) pct.textContent = '100%';
      loader.classList.add('is-done');
      resolve();
      setTimeout(() => loader.remove(), 800);
    }

    const step = (now = performance.now()) => {
      if (finished) return;

      const dt = Math.min(now - last, 400);
      last = now;

      // Creep toward 90% while loading, then run home once everything is ready.
      const ceiling = done ? 100 : 90;
      value = Math.min(ceiling, value + (dt / 1000) * (done ? 140 : 55));

      if (bar) bar.style.transform = `scaleX(${value / 100})`;
      if (pct) pct.textContent = `${Math.round(value)}%`;

      if (value >= 99.5) {
        setTimeout(finish, 200);
        return;
      }

      // rAF is frozen in a background tab; setTimeout still ticks, so a page
      // opened in the background is never stuck behind the curtain.
      if (document.hidden) setTimeout(() => step(), 120);
      else requestAnimationFrame(step);
    };

    step();

    // Absolute backstop — the curtain always comes up.
    setTimeout(finish, MAX_WAIT + 2000);
  });
}
