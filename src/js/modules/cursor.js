/**
 * Custom cursor.
 *
 * Three layers that all read the same shared pointer state:
 *   · dot   — snaps almost instantly to the pointer, so precision never suffers
 *   · ring  — trails with damping and stretches along the direction of travel,
 *             which is what makes the cursor feel like it has weight
 *   · trail — a canvas of short-lived particles that link up into a lattice,
 *             echoing the "foundation" idea in the hero
 *
 * The ring also switches size/shape per context (link, text field, work row)
 * and can carry a label. Everything here is opt-out on coarse pointers and
 * heavily reduced when the user prefers reduced motion.
 */

import { pointer, onPointerEvent } from '../lib/pointer.js';
import { onTick } from '../lib/raf.js';
import { $, clamp, damp, finePointer, reducedMotion } from '../lib/utils.js';

const STATE_FOR_TAG = {
  A: 'link',
  BUTTON: 'link',
  INPUT: 'text',
  TEXTAREA: 'text',
  SELECT: 'link',
  LABEL: 'link',
};

export function initCursor(i18n) {
  const root = $('#cursor');
  if (!root || !finePointer()) return null;

  const dot = $('#cursorDot');
  const ring = $('#cursorRing');
  const label = $('#cursorLabel');
  const canvas = $('#cursorTrail');
  const ctx = canvas.getContext('2d', { alpha: true });

  document.body.classList.add('has-custom-cursor');

  /* ---------------- trail ---------------- */

  const particles = [];
  const MAX = reducedMotion() ? 0 : 26;
  let dpr = 1;

  function sizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  sizeCanvas();
  window.addEventListener('resize', sizeCanvas);

  function spawn() {
    if (particles.length >= MAX) particles.shift();
    particles.push({
      x: pointer.x + (Math.random() - 0.5) * 10,
      y: pointer.y + (Math.random() - 0.5) * 10,
      vx: pointer.vx * 0.06 + (Math.random() - 0.5) * 0.5,
      vy: pointer.vy * 0.06 + (Math.random() - 0.5) * 0.5,
      life: 1,
      r: 0.8 + Math.random() * 1.8,
    });
  }

  function drawTrail(dt) {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    if (!particles.length) return;

    const decay = dt / 620;
    ctx.globalCompositeOperation = 'lighter';

    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life -= decay;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.96;
      p.vy *= 0.96;

      ctx.beginPath();
      ctx.fillStyle = `rgba(0, 174, 255, ${p.life * 0.5})`;
      ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2);
      ctx.fill();
    }

    // Link nearby particles — the lattice read.
    ctx.lineWidth = 0.6;
    for (let i = 0; i < particles.length; i += 1) {
      for (let j = i + 1; j < particles.length; j += 1) {
        const a = particles[i];
        const b = particles[j];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d > 78) continue;
        ctx.beginPath();
        ctx.strokeStyle = `rgba(103, 211, 255, ${(1 - d / 78) * a.life * b.life * 0.28})`;
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  /* ---------------- state ---------------- */

  let state = 'default';

  function labelFor(el, kind) {
    const explicit = el?.getAttribute('data-cursor-label');
    if (explicit) return explicit;
    if (kind === 'view') return i18n.t('work.view');
    return '';
  }

  function setState(next, el) {
    if (next === state) return;
    state = next;
    root.dataset.state = next;
    const text = labelFor(el, next);
    if (text) label.textContent = text;
  }

  function resolve(target) {
    if (!(target instanceof Element)) return ['default', null];
    const el = target.closest('[data-cursor], a, button, input, textarea, select, label');
    if (!el) return ['default', null];
    const explicit = el.getAttribute('data-cursor');
    if (explicit) return [explicit, el];
    return [STATE_FOR_TAG[el.tagName] || 'default', el];
  }

  document.addEventListener('pointerover', (e) => {
    const [next, el] = resolve(e.target);
    setState(next, el);
  });

  document.addEventListener('pointerout', (e) => {
    if (e.relatedTarget) return;
    setState('default', null);
  });

  /* ---------------- ripple ---------------- */

  onPointerEvent((type, e) => {
    if (type === 'down') {
      root.classList.add('is-down');
      if (!reducedMotion()) {
        const r = document.createElement('span');
        r.className = 'ripple';
        r.style.left = `${e.clientX}px`;
        r.style.top = `${e.clientY}px`;
        document.body.appendChild(r);
        setTimeout(() => r.remove(), 700);
      }
    }
    if (type === 'up') root.classList.remove('is-down');
    if (type === 'leave') root.classList.add('is-out');
    if (type === 'enter' || type === 'move') root.classList.remove('is-out');
  });

  /* ---------------- loop ---------------- */

  let rx = pointer.x;
  let ry = pointer.y;
  let dx = pointer.x;
  let dy = pointer.y;
  let ax = pointer.x; // aura, slowest layer
  let ay = pointer.y;
  let stretch = 0;
  let angle = 0;
  let press = 1;
  let ready = false;
  let spawnAcc = 0;

  const style = document.documentElement.style;

  onTick((dt) => {
    if (!ready && pointer.active) {
      ready = true;
      rx = dx = ax = pointer.x;
      ry = dy = ay = pointer.y;
      root.classList.add('is-ready');
    }
    if (!ready) return;

    dx = damp(dx, pointer.x, 0.75, dt);
    dy = damp(dy, pointer.y, 0.75, dt);
    rx = damp(rx, pointer.x, 0.22, dt);
    ry = damp(ry, pointer.y, 0.22, dt);
    ax = damp(ax, pointer.x, 0.08, dt);
    ay = damp(ay, pointer.y, 0.08, dt);

    style.setProperty('--mx', `${ax}px`);
    style.setProperty('--my', `${ay}px`);
    style.setProperty('--mxn', pointer.nx.toFixed(4));
    style.setProperty('--myn', pointer.ny.toFixed(4));

    // Stretch the ring along travel direction, proportional to lag distance.
    const lagX = pointer.x - rx;
    const lagY = pointer.y - ry;
    const lag = Math.hypot(lagX, lagY);
    if (lag > 0.4) angle = Math.atan2(lagY, lagX);
    const targetStretch = state === 'text' ? 0 : clamp(lag / 160, 0, 0.42);
    stretch = damp(stretch, targetStretch, 0.2, dt);
    press = damp(press, pointer.down ? 0.82 : 1, 0.25, dt);

    dot.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
    ring.style.transform =
      `translate3d(${rx}px, ${ry}px, 0) rotate(${angle}rad) ` +
      `scale(${(1 + stretch) * press}, ${(1 - stretch * 0.62) * press})`;
    // Keep the label upright while the ring is rotated.
    label.style.transform = `rotate(${-angle}rad) scale(${state === 'view' ? 1 : 0.6})`;

    if (MAX) {
      spawnAcc += dt;
      if (pointer.speed > 2 && spawnAcc > 16) {
        spawn();
        spawnAcc = 0;
      }
      drawTrail(dt);
    }
  });

  return {
    refreshLabels() {
      if (state === 'view') label.textContent = i18n.t('work.view');
    },
  };
}
