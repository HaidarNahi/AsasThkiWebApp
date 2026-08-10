/**
 * 3D tilt + pointer spotlight for cards.
 *
 * `data-tilt`      — rotates the card toward the pointer with damping.
 * `data-spotlight` — writes --sx/--sy so CSS can paint a radial sheen that
 *                    tracks the pointer across the surface.
 *
 * Both are pointer-only affordances: on touch or reduced motion the cards keep
 * their static styling and nothing is registered.
 */

import { pointer } from '../lib/pointer.js';
import { onTick } from '../lib/raf.js';
import { $$, damp, finePointer, reducedMotion } from '../lib/utils.js';

const MAX_DEG = 7;

export function initTilt(root = document) {
  if (!finePointer()) return;

  const spotlights = $$('[data-spotlight]', root);
  for (const el of spotlights) {
    el.addEventListener('pointerenter', () => el.classList.add('is-hot'));
    el.addEventListener('pointerleave', () => el.classList.remove('is-hot'));
    el.addEventListener(
      'pointermove',
      (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--sx', `${((e.clientX - r.left) / r.width) * 100}%`);
        el.style.setProperty('--sy', `${((e.clientY - r.top) / r.height) * 100}%`);
      },
      { passive: true },
    );
  }

  if (reducedMotion()) return;

  const cards = $$('[data-tilt]', root).map((el) => ({
    el,
    rx: 0,
    ry: 0,
    trx: 0,
    try_: 0,
    hover: false,
  }));

  if (!cards.length) return;

  for (const card of cards) {
    card.el.addEventListener('pointerenter', () => {
      card.hover = true;
    });
    card.el.addEventListener('pointerleave', () => {
      card.hover = false;
      card.trx = 0;
      card.try_ = 0;
    });
  }

  onTick((dt) => {
    for (const card of cards) {
      if (card.hover) {
        const r = card.el.getBoundingClientRect();
        const px = (pointer.x - r.left) / r.width - 0.5;
        const py = (pointer.y - r.top) / r.height - 0.5;
        card.trx = -py * MAX_DEG * 2;
        card.try_ = px * MAX_DEG * 2;
      }

      card.rx = damp(card.rx, card.trx, 0.16, dt);
      card.ry = damp(card.ry, card.try_, 0.16, dt);

      if (Math.abs(card.rx) < 0.01 && Math.abs(card.ry) < 0.01 && !card.hover) {
        if (card.el.style.transform) card.el.style.transform = '';
        continue;
      }

      card.el.style.transform =
        `perspective(1100px) rotateX(${card.rx.toFixed(3)}deg) rotateY(${card.ry.toFixed(3)}deg)`;
    }
  });
}
