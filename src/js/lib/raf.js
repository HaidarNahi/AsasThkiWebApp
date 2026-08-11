/**
 * One requestAnimationFrame loop for the whole site.
 *
 * Every animated module registers a tick callback here instead of starting its
 * own loop — one scheduler means one place to pause when the tab is hidden, and
 * a single consistent delta time for damping.
 */

const ticks = new Set();
let last = performance.now();
let running = false;

function frame(now) {
  if (!running) return;
  const dt = Math.min(now - last, 64); // clamp after tab switches
  last = now;
  for (const fn of ticks) fn(dt, now);
  requestAnimationFrame(frame);
}

function start() {
  if (running) return;
  running = true;
  last = performance.now();
  requestAnimationFrame(frame);
}

function stop() {
  running = false;
}

export function onTick(fn) {
  ticks.add(fn);
  start();
  return () => ticks.delete(fn);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) stop();
  else start();
});
