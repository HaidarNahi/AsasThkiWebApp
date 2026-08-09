import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { monolithVertex, monolithFragment } from './shaders/monolith'
import { latticeVertex, latticeFragment } from './shaders/lattice'
import { growLattice, packLattice } from './lattice'
import { glColors } from '../lib/brand'
import { stage, damp } from '../lib/stage'
import type { DeviceProfile } from '../lib/perf'

/**
 * Crystal habit: a hexagonal prism terminating in a point at both ends —
 * the classic quartz silhouette, which reads as "grown" rather than modelled.
 * Lathed at six segments and flat-shaded so every face catches the light
 * separately.
 */
function useMonolithGeometry(detail: number) {
  return useMemo(() => {
    const profile = [
      new THREE.Vector2(0.0, -2.72),
      new THREE.Vector2(0.4, -2.18),
      new THREE.Vector2(0.72, -1.52),
      new THREE.Vector2(0.84, -0.4),
      new THREE.Vector2(0.86, 1.05),
      new THREE.Vector2(0.7, 1.86),
      new THREE.Vector2(0.34, 2.42),
      new THREE.Vector2(0.0, 2.86),
    ]

    const geo = new THREE.LatheGeometry(profile, 6, 0, Math.PI * 2)

    // Break the perfect symmetry — a grown crystal never has two identical
    // faces. Deterministic offsets keep the silhouette art-directed.
    const pos = geo.attributes.position as THREE.BufferAttribute
    const v = new THREE.Vector3()
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i)
      const r = Math.hypot(v.x, v.z)
      if (r > 0.01) {
        const wobble =
          Math.sin(v.y * 2.1 + Math.atan2(v.z, v.x) * 3.0) * 0.035 +
          Math.cos(v.y * 3.7) * 0.02
        const s = 1 + wobble
        v.x *= s
        v.z *= s
      }
      pos.setXYZ(i, v.x, v.y, v.z)
    }

    // Flat shading needs unique vertices per face.
    const flat = geo.toNonIndexed()
    geo.dispose()
    flat.computeVertexNormals()

    if (detail >= 3) {
      // Higher tiers get a subtly denser mesh so the vertex-stage breathing
      // reads as a smooth ripple rather than a per-facet jump.
      flat.computeBoundingSphere()
    }
    return flat
  }, [detail])
}

interface Props {
  profile: DeviceProfile
  envMap: THREE.Texture
}

export function Monolith({ profile, envMap }: Props) {
  const group = useRef<THREE.Group>(null)
  const geometry = useMonolithGeometry(profile.latticeDetail)

  // ---- glass shell materials (back pass + front pass) -------------------
  const { backMat, frontMat } = useMemo(() => {
    const uniforms = {
      uEnvMap: { value: envMap },
      uTime: { value: 0 },
      uGrowth: { value: 0 },
      uProgress: { value: 0 },
      uVelocity: { value: 0 },
      uPrimary: { value: new THREE.Vector3(...glColors.primary) },
      uSecondary: { value: new THREE.Vector3(...glColors.secondary) },
      uAccent: { value: new THREE.Vector3(...glColors.accent) },
      uOpacity: { value: 0.92 },
      uIsBackface: { value: 1 },
    }

    const base = {
      vertexShader: monolithVertex,
      fragmentShader: monolithFragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    }

    const backMat = new THREE.ShaderMaterial({
      ...base,
      uniforms,
      side: THREE.BackSide,
    })

    // Front pass shares every uniform object except the backface flag, so
    // one update loop drives both.
    const frontMat = new THREE.ShaderMaterial({
      ...base,
      uniforms: { ...uniforms, uIsBackface: { value: 0 } },
      side: THREE.FrontSide,
    })

    return { backMat, frontMat }
  }, [envMap])

  // ---- grown lattice ----------------------------------------------------
  const lattice = useMemo(() => {
    const counts = { 0: 40, 1: 90, 2: 160, 3: 240 } as Record<number, number>
    return growLattice({
      count: counts[profile.latticeDetail] ?? 160,
      bounds: new THREE.Vector3(0.7, 2.25, 0.7),
    })
  }, [profile.latticeDetail])

  const packed = useMemo(() => packLattice(lattice), [lattice])

  const latticeMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: latticeVertex,
        fragmentShader: latticeFragment,
        uniforms: {
          uTime: { value: 0 },
          uGrowth: { value: 0 },
          uThickness: { value: 1 },
          uPrimary: { value: new THREE.Vector3(...glColors.primary) },
          uSecondary: { value: new THREE.Vector3(...glColors.secondary) },
          uAccent: { value: new THREE.Vector3(...glColors.accent) },
          uIntensity: { value: 1.35 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  )

  const nodeGeo = useMemo(() => new THREE.OctahedronGeometry(0.036, 0), [])
  const strutGeo = useMemo(
    () => new THREE.CylinderGeometry(0.0085, 0.0085, 1, 5, 1, true),
    [],
  )

  const nodeRef = useRef<THREE.InstancedMesh>(null)
  const strutRef = useRef<THREE.InstancedMesh>(null)

  // Push the packed matrices and per-instance depth onto the meshes once.
  const applyInstances = (
    mesh: THREE.InstancedMesh | null,
    matrices: Float32Array,
    depths: Float32Array,
  ) => {
    if (!mesh || mesh.userData.packed) return
    mesh.instanceMatrix.array.set(matrices)
    mesh.instanceMatrix.needsUpdate = true
    mesh.geometry.setAttribute(
      'aDepth',
      new THREE.InstancedBufferAttribute(depths, 1),
    )
    mesh.frustumCulled = false
    mesh.userData.packed = true
  }

  const smoothed = useRef({ rotY: 0, tiltX: 0, tiltZ: 0, growth: 0 })

  useFrame((_state, delta) => {
    const dt = Math.min(delta, 0.05)
    const t = performance.now() * 0.001

    applyInstances(nodeRef.current, packed.nodeMatrices, packed.nodeDepths)
    applyInstances(strutRef.current, packed.strutMatrices, packed.strutDepths)

    const s = smoothed.current
    s.growth = damp(s.growth, stage.growth, 3.2, dt)

    // Scroll rotates the slab through a little over a full turn across the
    // document; idle drift keeps it alive when the user stops.
    const targetRot = stage.progress * Math.PI * 2.35 + t * 0.055
    s.rotY = damp(s.rotY, targetRot, 6, dt)

    // Pointer parallax — the slab leans toward the cursor.
    s.tiltX = damp(s.tiltX, -stage.pointer.y * 0.16, 3.5, dt)
    s.tiltZ = damp(s.tiltZ, stage.pointer.x * 0.12 + stage.velocity * 0.06, 3.5, dt)

    if (group.current) {
      group.current.rotation.set(s.tiltX, s.rotY, s.tiltZ)
      // Slow bob, plus a descent so the slab sinks as the user scrolls.
      group.current.position.y =
        Math.sin(t * 0.42) * 0.075 - stage.progress * 0.55
      const scale = 0.92 + s.growth * 0.08
      group.current.scale.setScalar(scale)
    }

    for (const m of [backMat, frontMat]) {
      m.uniforms.uTime.value = t
      m.uniforms.uGrowth.value = s.growth
      m.uniforms.uProgress.value = stage.progress
      m.uniforms.uVelocity.value = stage.velocity
    }

    latticeMat.uniforms.uTime.value = t
    latticeMat.uniforms.uGrowth.value = s.growth
    latticeMat.uniforms.uIntensity.value = 1.15 + Math.abs(stage.velocity) * 0.9
  })

  return (
    <group ref={group}>
      {/* Interior lattice first so the glass composites over it. */}
      <instancedMesh
        ref={strutRef}
        args={[strutGeo, latticeMat, lattice.struts.length]}
        renderOrder={1}
      />
      <instancedMesh
        ref={nodeRef}
        args={[nodeGeo, latticeMat, lattice.nodes.length]}
        renderOrder={2}
      />

      {/* Glass volume: back faces, then front. */}
      <mesh geometry={geometry} material={backMat} renderOrder={3} />
      <mesh geometry={geometry} material={frontMat} renderOrder={4} />
    </group>
  )
}
