/**
 * Magnetic elements.
 *
 * Anything marked `data-magnetic` leans toward the pointer once it enters a
 * radius around the element, and springs back when the pointer leaves. The
 * inner label (if any) moves slightly further than the shell, which reads as
 * depth rather than a flat slide.
 */

import { pointer } from '../lib/pointer.js';
import { onTick } from '../lib/raf.js';
import { $$, clamp, damp, finePointer, reducedMotion } from '../lib/utils.js';

export function initMagnetic() {
  if (!finePointer() || reducedMotion()) return;

  const items = $$('[data-magnetic]').map((el) => ({
    el,
    inner: el.querySelector('span:not(.mono)') || null,
    strength: Number(el.dataset.magnetic) || 0.34,
    x: 0,
    y: 0,
    tx: 0,
    ty: 0,
    rect: null,
    near: false,
  }));

  if (!items.length) return;

  let needsMeasure = true;
  const invalidate = () => {
    needsMeasure = true;
  };
  window.addEventListener('resize', invalidate);
  window.addEventListener('scroll', invalidate, { passive: true });

  function measure() {
    for (const it of items) it.rect = it.el.getBoundingClientRect();
    needsMeasure = false;
  }

  onTick((dt) => {
    if (needsMeasure) measure();

    for (const it of items) {
      const r = it.rect;
      if (!r || r.width === 0) continue;

      // Off-screen elements can't be hovered — skip the math entirely.
      if (r.bottom < -200 || r.top > window.innerHeight + 200) {
        it.tx = 0;
        it.ty = 0;
      } else {
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const dx = pointer.x - cx;
        const dy = pointer.y - cy;
        const radius = Math.max(r.width, r.height) * 0.75 + 42;
        const dist = Math.hypot(dx, dy);

        if (dist < radius && pointer.inside) {
          const pull = 1 - dist / radius;
          it.tx = dx * it.strength * pull;
          it.ty = dy * it.strength * pull;
          if (!it.near) {
            it.near = true;
            it.el.classList.add('is-magnetized');
          }
        } else {
          it.tx = 0;
          it.ty = 0;
          if (it.near) {
            it.near = false;
            it.el.classList.remove('is-magnetized');
          }
        }
      }

      it.x = damp(it.x, it.tx, 0.16, dt);
      it.y = damp(it.y, it.ty, 0.16, dt);

      if (Math.abs(it.x) < 0.05 && Math.abs(it.y) < 0.05 && it.tx === 0 && it.ty === 0) {
        if (it.el.style.transform) it.el.style.transform = '';
        if (it.inner && it.inner.style.transform) it.inner.style.transform = '';
        continue;
      }

      it.el.style.transform = `translate3d(${it.x}px, ${it.y}px, 0)`;
      if (it.inner) {
        it.inner.style.transform = `translate3d(${it.x * 0.28}px, ${it.y * 0.28}px, 0)`;
      }

      // Feed the ghost-button radial highlight.
      if (r.width) {
        const px = clamp(((pointer.x - r.left) / r.width) * 100, -20, 120);
        const py = clamp(((pointer.y - r.top) / r.height) * 100, -20, 120);
        it.el.style.setProperty('--bx', `${px}%`);
        it.el.style.setProperty('--by', `${py}%`);
      }
    }
  });
}
