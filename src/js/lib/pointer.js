/**
 * Shared pointer state.
 *
 * A single listener feeds every cursor-driven effect on the page (custom
 * cursor, magnetic buttons, card spotlights, tilt, WebGL hero). Modules read
 * `pointer` inside their own rAF tick rather than binding their own handlers,
 * so pointer cost stays flat no matter how many effects are on screen.
 */

export const pointer = {
  x: window.innerWidth / 2,
  y: window.innerHeight / 2,
  /** Normalised 0..1 across the viewport. */
  nx: 0.5,
  ny: 0.5,
  /** Pixels moved since the previous event. */
  vx: 0,
  vy: 0,
  speed: 0,
  down: false,
  /** False until the user actually moves a pointer, and while it is off-window. */
  active: false,
  inside: false,
};

let lastX = pointer.x;
let lastY = pointer.y;
const subs = new Set();

function emit(type, e) {
  for (const fn of subs) fn(type, e);
}

function update(e) {
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  pointer.nx = e.clientX / window.innerWidth;
  pointer.ny = e.clientY / window.innerHeight;
  pointer.vx = e.clientX - lastX;
  pointer.vy = e.clientY - lastY;
  pointer.speed = Math.hypot(pointer.vx, pointer.vy);
  lastX = e.clientX;
  lastY = e.clientY;

  if (!pointer.active) {
    pointer.active = true;
    document.documentElement.classList.add('pointer-live');
  }
  pointer.inside = true;
}

window.addEventListener(
  'pointermove',
  (e) => {
    update(e);
    emit('move', e);
  },
  { passive: true },
);

window.addEventListener('pointerdown', (e) => {
  pointer.down = true;
  update(e);
  emit('down', e);
});

window.addEventListener('pointerup', (e) => {
  pointer.down = false;
  emit('up', e);
});

document.addEventListener('pointerleave', () => {
  pointer.inside = false;
  emit('leave');
});

document.addEventListener('pointerenter', () => {
  pointer.inside = true;
  emit('enter');
});

window.addEventListener('blur', () => {
  pointer.inside = false;
  pointer.down = false;
  emit('leave');
});

/** Subscribe to raw pointer events: fn(type, event). Returns an unsubscribe. */
export function onPointerEvent(fn) {
  subs.add(fn);
  return () => subs.delete(fn);
}
