/**
 * The oversized footer wordmark.
 *
 * Each letter is its own element so the pointer can push them around: letters
 * near the cursor lift and light up, the rest settle back. It is the last thing
 * on the page and the most purely playful — a small reward for scrolling.
 */

import { pointer } from '../lib/pointer.js';
import { onTick } from '../lib/raf.js';
import { $, damp, finePointer, isCursive, reducedMotion } from '../lib/utils.js';

export function initFooterWord(i18n) {
  const wrap = $('#footerWord');
  if (!wrap) return { rebuild() {} };

  let letters = [];

  function build() {
    const text = i18n.t('footer.word');
    const host = wrap.querySelector('span') || wrap.appendChild(document.createElement('span'));
    host.innerHTML = '';

    // Per letter in Latin; per word in Arabic, where prising letters apart
    // would break the joins that make the word readable at all.
    const units = isCursive(text) ? text.split(/(\s+)/) : Array.from(text);

    for (const unit of units) {
      if (!unit) continue;
      const b = document.createElement('b');
      b.textContent = unit.trim() ? unit : ' ';
      host.appendChild(b);
    }

    letters = Array.from(host.querySelectorAll('b')).map((el) => ({ el, y: 0, ty: 0, near: false }));
  }

  build();

  if (!finePointer() || reducedMotion()) return { rebuild: build };

  let rects = [];
  let stale = true;
  const invalidate = () => {
    stale = true;
  };
  window.addEventListener('resize', invalidate);
  window.addEventListener('scroll', invalidate, { passive: true });

  onTick((dt) => {
    const box = wrap.getBoundingClientRect();
    // Nothing to do while the footer is off screen.
    if (box.bottom < 0 || box.top > window.innerHeight) return;

    if (stale) {
      rects = letters.map((l) => l.el.getBoundingClientRect());
      stale = false;
    }

    for (let i = 0; i < letters.length; i += 1) {
      const l = letters[i];
      const r = rects[i];
      if (!r) continue;

      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const dist = Math.hypot(pointer.x - cx, pointer.y - cy);
      const radius = 180;
      const near = dist < radius && pointer.inside;

      l.ty = near ? -(1 - dist / radius) * 26 : 0;
      l.y = damp(l.y, l.ty, 0.14, dt);

      if (near !== l.near) {
        l.near = near;
        l.el.classList.toggle('is-near', near);
      }

      if (Math.abs(l.y) < 0.05) {
        if (l.el.style.transform) l.el.style.transform = '';
      } else {
        l.el.style.transform = `translate3d(0, ${l.y.toFixed(2)}px, 0)`;
      }
    }
  });

  return {
    rebuild() {
      build();
      stale = true;
    },
  };
}
