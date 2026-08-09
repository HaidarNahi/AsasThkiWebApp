/**
 * Scroll spine.
 *
 * Lenis drives a single smoothed scroll value; GSAP's ticker drives Lenis so
 * DOM tweens, ScrollTrigger and the WebGL camera all advance on one clock.
 * Anything that needs scroll reads it from here rather than from `window`,
 * which keeps the 3D camera perfectly in phase with the DOM.
 */

import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export interface ScrollState {
  /** Pixels scrolled. */
  scroll: number
  /** 0..1 across the whole document. */
  progress: number
  /** Signed, normalised scroll velocity — drives aberration and skew. */
  velocity: number
  direction: 1 | -1
}

const state: ScrollState = { scroll: 0, progress: 0, velocity: 0, direction: 1 }

let lenis: Lenis | null = null
const listeners = new Set<(s: ScrollState) => void>()

export function initScroll(reducedMotion: boolean) {
  if (lenis) return lenis

  lenis = new Lenis({
    // A long, heavy ease is what gives the reference site its weight.
    duration: reducedMotion ? 0.1 : 1.25,
    easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    orientation: 'vertical',
    gestureOrientation: 'vertical',
    smoothWheel: !reducedMotion,
    wheelMultiplier: 1,
    touchMultiplier: 1.6,
    infinite: false,
  })

  // Lenis passes the instance itself to 'scroll' listeners.
  lenis.on('scroll', (instance) => {
    state.scroll = instance.scroll
    state.progress = instance.progress
    // Normalise into roughly -1..1 so shaders get a predictable range.
    state.velocity = gsap.utils.clamp(-1, 1, instance.velocity / 45)
    state.direction = instance.direction === -1 ? -1 : 1
    for (const fn of listeners) fn(state)
  })

  // One clock for everything.
  gsap.ticker.add(rafLenis)
  gsap.ticker.lagSmoothing(0)

  // Let ScrollTrigger measure against Lenis rather than native scroll.
  lenis.on('scroll', ScrollTrigger.update)
  ScrollTrigger.defaults({ markers: false })

  return lenis
}

function rafLenis(time: number) {
  // GSAP ticker reports seconds; Lenis wants milliseconds.
  lenis?.raf(time * 1000)
}

export function getScrollState(): Readonly<ScrollState> {
  return state
}

export function onScroll(fn: (s: ScrollState) => void): () => void {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

export function scrollTo(target: string | number, offset = 0) {
  lenis?.scrollTo(target, { offset, duration: 1.6 })
}

export function stopScroll() {
  lenis?.stop()
}

export function startScroll() {
  lenis?.start()
}

export function destroyScroll() {
  gsap.ticker.remove(rafLenis)
  lenis?.destroy()
  lenis = null
  listeners.clear()
}

export { gsap, ScrollTrigger }
