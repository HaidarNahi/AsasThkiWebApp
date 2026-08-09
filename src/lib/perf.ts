/**
 * Device capability tiering.
 *
 * The scene is expensive: refraction, dispersion, procedural growth and a
 * post chain. Rather than shipping the same load to every device we grade
 * once at boot and let the scene scale geometry counts, pixel ratio and
 * post-processing off the result.
 */

export type Tier = 'high' | 'mid' | 'low' | 'none'

export interface DeviceProfile {
  tier: Tier
  /** Renderer pixel ratio ceiling. */
  dpr: number
  /** Whether the post chain (bloom, aberration, grain) should run. */
  post: boolean
  /** Subdivision budget for the monolith lattice. */
  latticeDetail: number
  /** Number of orbiting shard instances. */
  shards: number
  reducedMotion: boolean
  touch: boolean
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

/** Probe for a usable WebGL2 context without keeping it around. */
function hasWebGL(): boolean {
  if (typeof document === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    const gl =
      canvas.getContext('webgl2') ??
      canvas.getContext('webgl') ??
      canvas.getContext('experimental-webgl')
    if (!gl) return false
    // Release immediately — some drivers cap simultaneous contexts.
    const lose = (gl as WebGLRenderingContext).getExtension('WEBGL_lose_context')
    lose?.loseContext()
    return true
  } catch {
    return false
  }
}

export function detectDevice(): DeviceProfile {
  const reducedMotion = prefersReducedMotion()
  const touch =
    typeof window !== 'undefined' &&
    window.matchMedia('(hover: none) and (pointer: coarse)').matches

  if (!hasWebGL()) {
    return {
      tier: 'none',
      dpr: 1,
      post: false,
      latticeDetail: 0,
      shards: 0,
      reducedMotion,
      touch,
    }
  }

  const nav = navigator as Navigator & { deviceMemory?: number }
  const cores = nav.hardwareConcurrency ?? 4
  const memory = nav.deviceMemory ?? 4
  const width = window.innerWidth

  // Coarse but reliable: small viewport + few cores => mobile-class GPU.
  let tier: Tier = 'high'
  if (touch || width < 900) tier = cores >= 8 && memory >= 6 ? 'mid' : 'low'
  else if (cores <= 4 || memory <= 4) tier = 'mid'

  // Reduced-motion users still get the scene, but a still, cheap one.
  if (reducedMotion && tier === 'high') tier = 'mid'

  const profiles: Record<Exclude<Tier, 'none'>, Omit<DeviceProfile, 'tier' | 'reducedMotion' | 'touch'>> = {
    high: { dpr: Math.min(window.devicePixelRatio, 2), post: true, latticeDetail: 3, shards: 26 },
    mid: { dpr: Math.min(window.devicePixelRatio, 1.5), post: true, latticeDetail: 2, shards: 14 },
    low: { dpr: Math.min(window.devicePixelRatio, 1.25), post: false, latticeDetail: 1, shards: 7 },
  }

  return { tier, ...profiles[tier], reducedMotion, touch }
}

/**
 * Watches frame cost and reports sustained slowness so the scene can shed
 * load. Deliberately conservative — it only fires after a full second of
 * bad frames so a single GC pause never downgrades the experience.
 */
export function createPerfWatchdog(onDegrade: () => void) {
  let frames = 0
  let slow = 0
  let last = performance.now()
  let fired = false

  return function sample(now: number) {
    const delta = now - last
    last = now
    frames++
    if (delta > 28) slow++
    if (frames >= 60) {
      if (!fired && slow > 45) {
        fired = true
        onDegrade()
      }
      frames = 0
      slow = 0
    }
  }
}
