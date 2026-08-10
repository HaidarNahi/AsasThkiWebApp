/**
 * Asas Thaki — entry point.
 *
 * Order matters here: the data-driven sections are built first so that the
 * translator, the reveal observer and every pointer effect see the complete
 * DOM exactly once.
 */

import { $, $$, splitChars } from './lib/utils.js';
import { createI18n } from './modules/i18n.js';
import {
  renderCapabilities,
  renderProcess,
  renderStack,
  renderWork,
  renderTicker,
  renderLabPicker,
} from './modules/render.js';
import { SHAPES, POINTS as POINT_COUNT } from './data/shapes.js';
import { runPreloader } from './modules/preloader.js';
import { initCursor } from './modules/cursor.js';
import { initMagnetic } from './modules/magnetic.js';
import { initTilt } from './modules/tilt.js';
import { initNav } from './modules/nav.js';
import { initReveals, initCounters, initScrollDriven, initTicker } from './modules/scroll.js';
import { initWork } from './modules/work.js';
import { initForm } from './modules/form.js';
import { initFooterWord } from './modules/footer-word.js';
import { initHeroGL } from './modules/hero-gl.js';
import { initLabGL } from './modules/lab-gl.js';

const i18n = createI18n();

/* ---------- 1. build data-driven sections ---------- */

renderCapabilities($('#capsGrid'));
renderProcess($('#steps'));
renderStack($('#stackGrid'));
renderWork($('#workList'));
renderLabPicker($('#labPicker'), SHAPES.map((s) => s.id));
const rebuildTicker = renderTicker($('#tickerRow'), i18n);

/* ---------- 2. language ---------- */

i18n.applyDocument();

/* ---------- 3. hero typography ---------- */

function splitHero() {
  for (const el of $$('[data-split]')) splitChars(el);
}
splitHero();

/* ---------- 4. interaction modules ---------- */

const cursor = initCursor(i18n);
const nav = initNav();
const footerWord = initFooterWord(i18n);

initMagnetic();
initTilt();
initScrollDriven();
initCounters();
initTicker($('#tickerRow'));
initWork();
initForm(i18n);
initHeroGL($('#heroGL'));

/* ---------- 4b. interactive lab ---------- */

const labDesc = $('#labDesc');
const labReadout = $('#labReadout');
const labPicker = $('#labPicker');

const lab = initLabGL($('#labGL'), {
  onChange(id, i) {
    for (const btn of $$('.labpick', labPicker || document)) {
      const active = Number(btn.dataset.index) === i;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    }
    if (labDesc) {
      // Point the translator at this object's capability copy and let it fill in.
      labDesc.dataset.i18n = `cap.${id}.desc`;
      labDesc.textContent = i18n.t(`cap.${id}.desc`);
    }
    if (labReadout) {
      labReadout.textContent =
        `${String(i + 1).padStart(2, '0')} / ${String(SHAPES.length).padStart(2, '0')} · ` +
        `${POINT_COUNT.toLocaleString()} ${i18n.t('lab.points')}`;
    }
  },
});

labPicker?.addEventListener('click', (e) => {
  const btn = e.target.closest('.labpick');
  if (btn) lab?.show(Number(btn.dataset.index));
});

/* ---------- 5. language toggle ---------- */

$('#langToggle')?.addEventListener('click', () => i18n.toggle());

i18n.onChange(() => {
  // Re-running the translator replaces text nodes, so anything built out of
  // per-character or per-letter elements has to be rebuilt from the new string.
  splitHero();
  for (const line of $$('.hero__title .line')) line.classList.add('is-in');

  rebuildTicker();
  footerWord.rebuild();
  if (lab) lab.refreshLabels();
  nav?.syncHeight();
  nav?.syncInk();
  cursor?.refreshLabels();
});

/* ---------- 6. curtain up ---------- */

runPreloader().then(() => {
  document.body.classList.add('is-loaded');
  initReveals();
});

/* Reveal anything that scrolled into view before the loader finished. */
window.addEventListener('load', () => {
  setTimeout(initReveals, 1200);
});
