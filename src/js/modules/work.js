/**
 * Work list: expandable rows plus a preview card that rides the cursor.
 *
 * The preview is deliberately pointer-only — on touch the rows simply expand,
 * which is the same information without a hover state that can never fire.
 */

import { pointer } from '../lib/pointer.js';
import { onTick } from '../lib/raf.js';
import { $, $$, damp, finePointer } from '../lib/utils.js';
import { workArt } from './render.js';

export function initWork() {
  const list = $('#workList');
  const peek = $('#workPeek');
  if (!list) return;

  /* ---- expand / collapse ---- */

  list.addEventListener('click', (e) => {
    const btn = e.target.closest('.workrow__btn');
    if (!btn) return;
    const row = btn.closest('.workrow');
    const isOpen = row.classList.contains('is-open');

    for (const other of $$('.workrow.is-open', list)) {
      other.classList.remove('is-open');
      other.querySelector('.workrow__btn')?.setAttribute('aria-expanded', 'false');
    }

    if (!isOpen) {
      row.classList.add('is-open');
      btn.setAttribute('aria-expanded', 'true');
      hide();
    }
  });

  /* ---- cursor-tracked preview ---- */

  if (!peek || !finePointer()) return;

  let live = false;
  let current = null;
  let x = pointer.x;
  let y = pointer.y;

  function show(row) {
    const art = row.dataset.art;
    if (current !== art) {
      current = art;
      peek.innerHTML = `<div class="workpeek__in">${workArt(art)}</div>`;
    }
    // Jump straight to the pointer the first time, then damp from there.
    if (!live) {
      x = pointer.x;
      y = pointer.y;
    }
    live = true;
    peek.classList.add('is-live');
  }

  function hide() {
    live = false;
    peek.classList.remove('is-live');
  }

  for (const row of $$('.workrow', list)) {
    row.addEventListener('pointerenter', () => {
      if (!row.classList.contains('is-open')) show(row);
    });
    row.addEventListener('pointerleave', hide);
  }

  list.addEventListener('pointerleave', hide);
  window.addEventListener('scroll', hide, { passive: true });

  onTick((dt) => {
    if (!live) return;
    x = damp(x, pointer.x, 0.16, dt);
    y = damp(y, pointer.y, 0.16, dt);
    // Tilt into the direction of travel — the card feels physically dragged.
    const tilt = Math.max(-9, Math.min(9, (pointer.x - x) * 0.12));
    peek.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${tilt}deg)`;
  });
}
