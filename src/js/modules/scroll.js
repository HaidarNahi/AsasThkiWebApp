/**
 * Scroll-linked behaviour: reveals, the top progress bar, the process rail,
 * and the stat counters.
 *
 * All scroll reads happen once per frame in the shared rAF tick rather than in
 * the scroll event itself, so layout is never queried mid-scroll.
 */

import { onTick } from '../lib/raf.js';
import { $, $$, clamp } from '../lib/utils.js';

/* ---------- reveals ---------- */

export function initReveals(root = document) {
  const items = $$('.reveal', root).filter((el) => !el.classList.contains('is-in'));
  if (!items.length) return;

  const show = (el) => el.classList.add('is-in');

  if (!('IntersectionObserver' in window)) {
    items.forEach(show);
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        show(entry.target);
        io.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -12% 0px', threshold: 0.08 },
  );

  const pending = new Set();
  const onScreen = (el) => {
    const r = el.getBoundingClientRect();
    return r.top < window.innerHeight * 0.92 && r.bottom > 0;
  };

  for (const el of items) {
    // Anything already on screen is revealed directly. The observer's first
    // callback is asynchronous and does not run at all in a background tab —
    // content must never depend on it to become visible.
    if (onScreen(el)) {
      show(el);
    } else {
      pending.add(el);
      io.observe(el);
    }
  }

  if (!pending.size) return;

  // Backstop for the same reason: scroll events fire even when the observer's
  // callbacks are being withheld, so nothing can stay stuck at opacity 0.
  const sweep = () => {
    for (const el of pending) {
      if (!onScreen(el)) continue;
      show(el);
      io.unobserve(el);
      pending.delete(el);
    }
    if (!pending.size) window.removeEventListener('scroll', sweep);
  };
  window.addEventListener('scroll', sweep, { passive: true });
}

/* ---------- counters ---------- */

const easeOutExpo = (t) => (t === 1 ? 1 : 1 - Math.pow(2, -9 * t));

export function initCounters() {
  const nums = $$('[data-count]');
  if (!nums.length) return;

  const run = (el) => {
    const target = Number(el.dataset.count);
    const decimals = Number(el.dataset.decimals || 0);
    const suffix = el.dataset.suffix || '';
    const DURATION = 1500;
    let start = null;

    const stop = onTick((_dt, now) => {
      if (start === null) start = now;
      const t = clamp((now - start) / DURATION, 0, 1);
      el.textContent = (target * easeOutExpo(t)).toFixed(decimals) + suffix;
      if (t === 1) stop();
    });
  };

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        run(entry.target);
        io.unobserve(entry.target);
      }
    },
    { threshold: 0.6 },
  );

  for (const el of nums) io.observe(el);
}

/* ---------- progress bar + process rail ---------- */

export function initScrollDriven() {
  const bar = $('#scrollBar');
  const steps = $('#steps');
  const fill = () => steps?.querySelector('.steps__rail b');
  const railFill = fill();
  const stepEls = $$('.step', steps || document);

  const root = document.documentElement;
  let lastScroll = -1;

  onTick(() => {
    const y = window.scrollY;
    if (y === lastScroll) return;
    lastScroll = y;

    const max = document.documentElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? clamp(y / max, 0, 1) : 0;
    root.style.setProperty('--scroll', p.toFixed(4));
    if (bar) bar.style.transform = `scaleX(${p})`;

    if (steps && railFill) {
      const r = steps.getBoundingClientRect();
      const span = r.height + window.innerHeight * 0.35;
      const travelled = clamp((window.innerHeight * 0.72 - r.top) / span, 0, 1);
      railFill.style.setProperty('--p', travelled.toFixed(4));

      stepEls.forEach((el, i) => {
        const threshold = i / Math.max(stepEls.length, 1);
        el.classList.toggle('is-live', travelled >= threshold + 0.02);
      });
    }
  });
}

/* ---------- ticker ---------- */

/**
 * The marquee runs at a constant base speed and is nudged by scroll velocity —
 * scrolling down pushes it forward, scrolling up drags it back.
 */
export function initTicker(row) {
  if (!row) return;

  let x = 0;
  let velocity = 0;
  let lastY = window.scrollY;
  const dir = () => (document.documentElement.dir === 'rtl' ? -1 : 1);

  onTick((dt) => {
    const y = window.scrollY;
    velocity += (y - lastY) * 0.35;
    lastY = y;
    velocity *= 0.92;

    const width = row.scrollWidth / 4 || 1; // four identical chunks
    x -= (dt * 0.035 + velocity * 0.02) * dir();

    // Wrap in both directions so reversing never exposes a gap.
    if (x <= -width) x += width;
    if (x > 0) x -= width;

    row.style.transform = `translate3d(${x}px, 0, 0)`;
  });
}
