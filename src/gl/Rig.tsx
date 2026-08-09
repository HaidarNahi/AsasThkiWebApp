import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { stage, damp } from '../lib/stage'

/**
 * Scroll-driven camera.
 *
 * Rather than snapping between sections, the camera rides a Catmull-Rom
 * spline sampled by scroll progress, with a second spline for the look-at
 * target. That is what produces the continuous drift between scenes in the
 * reference experience — the viewer never sees a cut, only a move.
 *
 * Pointer parallax and scroll velocity are layered on top of the spline
 * position, and everything is exponentially damped so a flicked scroll
 * arrives smoothly instead of snapping.
 */

/**
 * Camera stations, one per act.
 *
 * Z grows after the hero: the copy needs room, so the slab is pushed further
 * away and reads smaller through the middle of the page.
 */
const PATH: [number, number, number][] = [
  [0, 0.6, 8.4], // 0 · hero — full slab, straight on
  [3.4, 0.1, 10.5], // 1 · foundation — swing right, start descending
  [-3.8, -1.1, 11.0], // 2 · capabilities — cross to the other side
  [2.6, -2.2, 10.2], // 3 · method — low, still wide
  [-1.4, -3.0, 9.4], // 4 · manifesto — closer, under the slab
  [0, -2.4, 12.0], // 5 · contact — pull back out to the wide
]

/**
 * Where the camera is pointed at each station.
 *
 * The X values are a framing device, not a subject: panning the look-at
 * target left pushes the monolith toward the right of frame, which is what
 * keeps it out from under the copy. The hero is the only act that keeps the
 * slab centred, because there the wordmark is deliberately split around it.
 */
const TARGETS: [number, number, number][] = [
  [0, 0.1, 0],
  [0, -0.2, 0],
  [0, -0.4, 0],
  [0, -0.8, 0],
  [0, -1.1, 0],
  [0, -0.6, 0],
]

/**
 * Horizontal framing per act, as a fraction of viewport width.
 *
 * This is applied with `setViewOffset` rather than by panning the look-at
 * target: panning rotates the camera, so the amount the subject actually
 * moves on screen depends on the camera's own position along the spline and
 * is different at every station. A view offset is pure 2D framing — 0.2 moves
 * the rendered image right by exactly 20% of the viewport, at every station,
 * which is what makes the copy column safe to design against.
 */
const FRAMING = [0, 0.34, 0.32, 0.3, 0.24, 0.1]

/** DOM anchors, one per station, in the same order as PATH. */
const ANCHORS = ['#top', '#foundation', '#capabilities', '#method', '#manifesto', '#contact']

/**
 * Measures where each act actually sits in the document, as scroll progress.
 *
 * Without this the rig samples its spline against raw document progress,
 * which assumes every act occupies an equal share of the page. They do not —
 * the pinned capabilities rail alone is worth several screens — so the camera
 * arrived at each station either long before or long after the viewer reached
 * the matching section. Re-measured on resize, because section heights are
 * fluid.
 */
function measureStations(): number[] {
  const doc = document.documentElement
  const scrollable = doc.scrollHeight - window.innerHeight
  if (scrollable <= 0) return ANCHORS.map((_, i) => i / (ANCHORS.length - 1))

  let previous = -1
  return ANCHORS.map((sel, i) => {
    const el = document.querySelector(sel)
    let value = i / (ANCHORS.length - 1)
    if (el) {
      const rect = el.getBoundingClientRect()
      const top = rect.top + window.scrollY
      // Aim at the point where the section is centred in the viewport.
      const centred = top + rect.height * 0.4 - window.innerHeight * 0.5
      value = Math.min(1, Math.max(0, centred / scrollable))
    }
    // Stations must be strictly increasing for the piecewise map below.
    if (value <= previous) value = previous + 0.0001
    previous = value
    return value
  })
}

/** Maps document progress onto a fractional station index. */
function toStation(p: number, stations: number[]): number {
  if (p <= stations[0]) return 0
  const last = stations.length - 1
  if (p >= stations[last]) return last
  for (let i = 0; i < last; i++) {
    const a = stations[i]
    const b = stations[i + 1]
    if (p <= b) return i + (p - a) / (b - a)
  }
  return last
}

export function Rig({ enabled }: { enabled: boolean }) {
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)

  const { curve, lookCurve } = useMemo(
    () => ({
      curve: new THREE.CatmullRomCurve3(
        PATH.map((p) => new THREE.Vector3(...p)),
        false,
        'catmullrom',
        0.4,
      ),
      lookCurve: new THREE.CatmullRomCurve3(
        TARGETS.map((p) => new THREE.Vector3(...p)),
        false,
        'catmullrom',
        0.5,
      ),
    }),
    [],
  )

  const pos = useRef(new THREE.Vector3(...PATH[0]))
  const look = useRef(new THREE.Vector3(...TARGETS[0]))
  const sampled = useRef(new THREE.Vector3())
  const sampledLook = useRef(new THREE.Vector3())
  const progress = useRef(0)
  const framing = useRef(0)
  const lastShift = useRef(Number.NaN)
  const lastWidth = useRef(0)
  const stations = useRef<number[]>(ANCHORS.map((_, i) => i / (ANCHORS.length - 1)))

  // Measure once the layout has settled, then again whenever it can change.
  useEffect(() => {
    const remeasure = () => {
      stations.current = measureStations()
    }
    const id = window.setTimeout(remeasure, 200)
    window.addEventListener('resize', remeasure)
    document.fonts?.ready.then(remeasure).catch(() => {})
    return () => {
      window.clearTimeout(id)
      window.removeEventListener('resize', remeasure)
    }
  }, [])

  // The view offset lives on the camera, not on this component — leaving it
  // set would skew anything that renders after the rig unmounts.
  useEffect(() => {
    return () => {
      if (camera instanceof THREE.PerspectiveCamera) camera.clearViewOffset()
    }
  }, [camera])

  useFrame((_state, delta) => {
    const dt = Math.min(delta, 0.05)
    const t = performance.now() * 0.001

    // Damp progress itself as well as the resulting position — two stages of
    // smoothing is what gives the camera its weight.
    progress.current = damp(progress.current, stage.progress, 4.5, dt)
    const rawProgress = THREE.MathUtils.clamp(progress.current, 0, 1)

    // Remap document progress onto the spline via the measured act positions,
    // so station N is reached exactly when act N fills the viewport.
    const station = toStation(rawProgress, stations.current)
    const p = station / (PATH.length - 1)

    curve.getPointAt(THREE.MathUtils.clamp(p, 0, 1), sampled.current)
    lookCurve.getPointAt(THREE.MathUtils.clamp(p, 0, 1), sampledLook.current)

    const perspective = camera instanceof THREE.PerspectiveCamera ? camera : null
    const aspect = perspective?.aspect ?? 1.6
    // The framing offset only makes sense when there is width to spare. On
    // portrait viewports the copy is full-bleed, so shifting the slab sideways
    // would just push it off-screen — there the scrim does the readability work.
    const wide = THREE.MathUtils.clamp((aspect - 0.85) / 0.75, 0, 1)

    // A vertical slab fills a portrait frame edge to edge at the desktop
    // distance, leaving the copy nowhere to sit. Pull back as the viewport
    // narrows so the monolith reads as an object in a space, not a wall.
    sampled.current.z *= THREE.MathUtils.lerp(1.42, 1, wide)

    // Idle breathing so the frame is never completely static.
    sampled.current.x += Math.sin(t * 0.31) * 0.16
    sampled.current.y += Math.cos(t * 0.27) * 0.11

    if (enabled) {
      // Pointer parallax, strongest at the top of the page where the viewer
      // is most likely to be exploring rather than reading.
      const parallax = 1 - p * 0.55
      sampled.current.x += stage.pointer.x * 0.85 * parallax
      sampled.current.y += stage.pointer.y * 0.5 * parallax

      // Fast scrolling pushes the camera back a touch, widening the frame.
      sampled.current.z += Math.abs(stage.velocity) * 0.6
    }

    pos.current.copy(
      new THREE.Vector3(
        damp(pos.current.x, sampled.current.x, 3.2, dt),
        damp(pos.current.y, sampled.current.y, 3.2, dt),
        damp(pos.current.z, sampled.current.z, 3.2, dt),
      ),
    )
    look.current.set(
      damp(look.current.x, sampledLook.current.x, 4, dt),
      damp(look.current.y, sampledLook.current.y, 4, dt),
      damp(look.current.z, sampledLook.current.z, 4, dt),
    )

    camera.position.copy(pos.current)
    camera.lookAt(look.current)

    // Slight roll into the direction of travel.
    camera.rotation.z += stage.velocity * 0.035

    // ---- 2D framing -----------------------------------------------------
    if (perspective) {
      const i = Math.min(FRAMING.length - 2, Math.floor(station))
      const target =
        THREE.MathUtils.lerp(FRAMING[i], FRAMING[i + 1], station - i) * wide
      framing.current = damp(framing.current, target, 4, dt)

      const w = size.width
      const h = size.height
      const shift = framing.current * w

      // setViewOffset rebuilds the projection matrix, so only touch it when
      // the offset has actually moved a visible amount.
      if (Math.abs(shift - lastShift.current) > 0.5 || lastWidth.current !== w) {
        lastShift.current = shift
        lastWidth.current = w
        if (Math.abs(shift) < 0.5) perspective.clearViewOffset()
        else perspective.setViewOffset(w, h, -shift, 0, w, h)
      }
    }
  })

  return null
}
