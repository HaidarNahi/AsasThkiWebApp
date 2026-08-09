/**
 * Cross-boundary stage state.
 *
 * The DOM layer and the WebGL layer both need to know how far the intro has
 * resolved and which act the viewer is in. React context would force the
 * canvas to re-render on every change, so this is a plain mutable store that
 * the render loop samples and React only subscribes to for coarse changes.
 */

export interface Stage {
  /** 0..1 — intro growth. Drives the monolith assembling itself. */
  growth: number
  /** 0..1 — document scroll progress. */
  progress: number
  /** Smoothed scroll velocity, -1..1. */
  velocity: number
  /** Index of the act currently in view. */
  act: number
  /** Pointer in normalised device coords, smoothed. */
  pointer: { x: number; y: number }
  /** True once the viewer has passed the intro gate. */
  entered: boolean
  /** Set when the perf watchdog asks the scene to shed load. */
  degraded: boolean
}

export const stage: Stage = {
  growth: 0,
  progress: 0,
  velocity: 0,
  act: 0,
  pointer: { x: 0, y: 0 },
  entered: false,
  degraded: false,
}

type Listener = () => void
const listeners = new Set<Listener>()

/** Notify coarse subscribers (act changes, entered, degraded). */
export function notifyStage() {
  for (const fn of listeners) fn()
}

export function subscribeStage(fn: Listener): () => void {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

/** Frame-rate independent exponential smoothing. */
export function damp(current: number, target: number, lambda: number, dt: number) {
  return current + (target - current) * (1 - Math.exp(-lambda * dt))
}
