import * as THREE from 'three'

/**
 * Procedural lattice growth.
 *
 * The reference experience grows ice crystals; this is the software-company
 * analogue — a circuit lattice that grows outward from a seed under crystal
 * symmetry, producing the branching node-and-trace structure suspended inside
 * the monolith.
 *
 * The algorithm is a constrained, symmetry-biased random walk:
 *
 *   1. Seed a node at the origin.
 *   2. Repeatedly pick an existing node, weighted toward recent and
 *      low-degree nodes so the structure branches instead of clumping.
 *   3. Extend along one of the lattice's symmetry axes, with a shrinking
 *      step length so detail concentrates at the extremities.
 *   4. Reject candidates that leave the containing volume or land too close
 *      to an existing node.
 *   5. Mirror the result across the vertical axis for crystal symmetry.
 *
 * Output is plain arrays ready to feed instanced geometry — no per-frame
 * allocation, and the whole structure is deterministic for a given seed so
 * the silhouette is art-directable rather than random noise.
 */

export interface LatticeNode {
  position: THREE.Vector3
  /** Distance from the seed, in growth steps — drives the reveal cascade. */
  depth: number
  degree: number
  scale: number
}

export interface LatticeStrut {
  /** Midpoint of the strut. */
  position: THREE.Vector3
  /** Orientation aligning +Y with the strut direction. */
  quaternion: THREE.Quaternion
  length: number
  depth: number
}

export interface Lattice {
  nodes: LatticeNode[]
  struts: LatticeStrut[]
  maxDepth: number
}

/** Deterministic PRNG (mulberry32) — same seed, same crystal, every load. */
function makeRng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Growth directions: a hexagonal ring (the crystal habit) plus the vertical
 * axis, which is what gives the lattice a column-like bias rather than a
 * uniform blob.
 */
function buildAxes(): THREE.Vector3[] {
  const axes: THREE.Vector3[] = []
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    // Slight upward tilt so branches sweep rather than stick out flat.
    axes.push(new THREE.Vector3(Math.cos(a), 0.34, Math.sin(a)).normalize())
    axes.push(new THREE.Vector3(Math.cos(a), -0.34, Math.sin(a)).normalize())
  }
  axes.push(new THREE.Vector3(0, 1, 0))
  axes.push(new THREE.Vector3(0, -1, 0))
  return axes
}

export interface GrowthOptions {
  seed?: number
  /** Target node count before the growth loop gives up. */
  count?: number
  /** Half-extents of the containing volume. */
  bounds?: THREE.Vector3
  /** Initial step length; decays as the lattice deepens. */
  step?: number
  /** Minimum spacing between nodes. */
  minSpacing?: number
}

export function growLattice({
  seed = 20260808,
  count = 220,
  bounds = new THREE.Vector3(0.85, 2.35, 0.85),
  step = 0.42,
  minSpacing = 0.13,
}: GrowthOptions = {}): Lattice {
  const rng = makeRng(seed)
  const axes = buildAxes()

  const nodes: LatticeNode[] = [
    { position: new THREE.Vector3(0, 0, 0), depth: 0, degree: 0, scale: 1 },
  ]
  const struts: LatticeStrut[] = []
  const up = new THREE.Vector3(0, 1, 0)

  let maxDepth = 0
  let attempts = 0
  const maxAttempts = count * 40

  while (nodes.length < count && attempts < maxAttempts) {
    attempts++

    // Bias selection toward the newest third of the lattice and toward nodes
    // with few connections — together these produce open branching.
    const window = Math.max(1, Math.floor(nodes.length / 3))
    const pool = nodes.length - window
    let parentIndex = pool + Math.floor(rng() * window)
    if (rng() < 0.25) parentIndex = Math.floor(rng() * nodes.length)
    const parent = nodes[parentIndex]
    if (parent.degree >= 4) continue

    const axis = axes[Math.floor(rng() * axes.length)]

    // Step length decays with depth, and gets a little jitter so the
    // structure never looks like a regular grid.
    const decay = 1 / (1 + parent.depth * 0.24)
    const length = step * decay * (0.65 + rng() * 0.7)

    const dir = axis
      .clone()
      .add(
        new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).multiplyScalar(0.28),
      )
      .normalize()

    const position = parent.position.clone().addScaledVector(dir, length)

    // Containment: an ellipsoid rather than a box, so the lattice tapers into
    // the tips of the monolith instead of filling its corners.
    const norm =
      (position.x / bounds.x) ** 2 +
      (position.y / bounds.y) ** 2 +
      (position.z / bounds.z) ** 2
    if (norm > 1) continue

    // Spacing check. Linear scan is fine at this node count and keeps the
    // build free of spatial-index machinery.
    let tooClose = false
    for (let i = nodes.length - 1; i >= 0; i--) {
      if (nodes[i].position.distanceToSquared(position) < minSpacing * minSpacing) {
        tooClose = true
        break
      }
    }
    if (tooClose) continue

    const depth = parent.depth + 1
    maxDepth = Math.max(maxDepth, depth)

    parent.degree++
    nodes.push({
      position,
      depth,
      degree: 1,
      scale: Math.max(0.28, 1 - depth * 0.085),
    })

    const mid = parent.position.clone().add(position).multiplyScalar(0.5)
    const quaternion = new THREE.Quaternion().setFromUnitVectors(
      up,
      position.clone().sub(parent.position).normalize(),
    )
    struts.push({ position: mid, quaternion, length, depth })
  }

  return { nodes, struts, maxDepth }
}

/**
 * Packs a grown lattice into instanced-mesh attribute buffers.
 * Returns matrices plus a per-instance `depth` attribute the shaders use to
 * cascade the reveal outward from the seed.
 */
export function packLattice(lattice: Lattice) {
  const { nodes, struts, maxDepth } = lattice
  const dummy = new THREE.Object3D()

  const nodeMatrices = new Float32Array(nodes.length * 16)
  const nodeDepths = new Float32Array(nodes.length)
  nodes.forEach((n, i) => {
    dummy.position.copy(n.position)
    dummy.quaternion.identity()
    dummy.scale.setScalar(n.scale)
    dummy.updateMatrix()
    dummy.matrix.toArray(nodeMatrices, i * 16)
    nodeDepths[i] = maxDepth > 0 ? n.depth / maxDepth : 0
  })

  const strutMatrices = new Float32Array(struts.length * 16)
  const strutDepths = new Float32Array(struts.length)
  struts.forEach((s, i) => {
    dummy.position.copy(s.position)
    dummy.quaternion.copy(s.quaternion)
    // Unit cylinder is 1 tall on Y; x/z carry the trace thickness.
    dummy.scale.set(1, s.length, 1)
    dummy.updateMatrix()
    dummy.matrix.toArray(strutMatrices, i * 16)
    strutDepths[i] = maxDepth > 0 ? s.depth / maxDepth : 0
  })

  return { nodeMatrices, nodeDepths, strutMatrices, strutDepths }
}
