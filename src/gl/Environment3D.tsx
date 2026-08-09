import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import {
  planeVertex,
  planeFragment,
  motesVertex,
  motesFragment,
} from './shaders/plane'
import { latticeVertex, latticeFragment } from './shaders/lattice'
import { glColors, palette } from '../lib/brand'
import { stage, damp } from '../lib/stage'
import type { DeviceProfile } from '../lib/perf'

/** The ground: an infinite dark grid with slow terrain and data pulses. */
export function ComputePlane() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: planeVertex,
        fragmentShader: planeFragment,
        uniforms: {
          uTime: { value: 0 },
          uProgress: { value: 0 },
          uPrimary: { value: new THREE.Vector3(...glColors.primary) },
          uSecondary: { value: new THREE.Vector3(...glColors.secondary) },
          uBase: { value: new THREE.Vector3(...glColors.base) },
        },
      }),
    [],
  )

  const geo = useMemo(() => new THREE.PlaneGeometry(320, 320, 190, 190), [])

  useFrame(() => {
    mat.uniforms.uTime.value = performance.now() * 0.001
    mat.uniforms.uProgress.value = stage.progress
  })

  return (
    <mesh
      geometry={geo}
      material={mat}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, -3.15, 0]}
    />
  )
}

/** Drifting data motes — the reference scene's snow, rebuilt as telemetry. */
export function Motes({ count, dpr }: { count: number; dpr: number }) {
  const { geometry, material } = useMemo(() => {
    const positions = new Float32Array(count * 3)
    const seeds = new Float32Array(count)
    const sizes = new Float32Array(count)

    const spread = 46
    for (let i = 0; i < count; i++) {
      // Distribute in a cylinder around the monolith rather than a cube, so
      // density stays even from every camera angle.
      const a = Math.random() * Math.PI * 2
      const r = 3 + Math.pow(Math.random(), 0.6) * 24
      positions[i * 3] = Math.cos(a) * r
      positions[i * 3 + 1] = (Math.random() - 0.5) * spread
      positions[i * 3 + 2] = Math.sin(a) * r
      seeds[i] = Math.random()
      sizes[i] = 0.8 + Math.random() * 2.4
    }

    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1))
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1))
    geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 60)

    const material = new THREE.ShaderMaterial({
      vertexShader: motesVertex,
      fragmentShader: motesFragment,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uSpread: { value: spread },
        uPixelRatio: { value: dpr },
        uPrimary: { value: new THREE.Vector3(...glColors.primary) },
        uAccent: { value: new THREE.Vector3(...glColors.accent) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })

    return { geometry, material }
  }, [count, dpr])

  useFrame(() => {
    material.uniforms.uTime.value = performance.now() * 0.001
    material.uniforms.uProgress.value = stage.progress
  })

  return <points geometry={geometry} material={material} frustumCulled={false} />
}

/**
 * Satellite shards orbiting the monolith — the "many ventures inside one
 * shard" idea from the reference, made literal. Each is a miniature of the
 * main crystal, drifting on its own orbit and spin.
 */
export function Shards({ profile }: { profile: DeviceProfile }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const count = profile.shards

  const geo = useMemo(() => {
    const g = new THREE.OctahedronGeometry(0.14, 0)
    g.scale(0.55, 1.7, 0.55)
    return g
  }, [])

  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: latticeVertex,
        fragmentShader: latticeFragment,
        uniforms: {
          uTime: { value: 0 },
          uGrowth: { value: 1 },
          uThickness: { value: 1 },
          uPrimary: { value: new THREE.Vector3(...glColors.primary) },
          uSecondary: { value: new THREE.Vector3(...glColors.secondary) },
          uAccent: { value: new THREE.Vector3(...glColors.accent) },
          uIntensity: { value: 0.6 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  )

  const orbits = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        radius: 2.4 + (i % 5) * 0.85 + Math.random() * 0.5,
        height: (Math.random() - 0.5) * 5.2,
        speed: (0.05 + Math.random() * 0.09) * (Math.random() > 0.5 ? 1 : -1),
        phase: Math.random() * Math.PI * 2,
        spin: 0.2 + Math.random() * 0.5,
        scale: 0.5 + Math.random() * 0.9,
      })),
    [count],
  )

  const dummy = useMemo(() => new THREE.Object3D(), [])

  useFrame(() => {
    const mesh = ref.current
    if (!mesh) return
    const t = performance.now() * 0.001

    mat.uniforms.uTime.value = t

    // Depth attribute drives the colour ramp; assign once.
    if (!mesh.userData.packed) {
      const depths = new Float32Array(count)
      for (let i = 0; i < count; i++) depths[i] = orbits[i].scale
      mesh.geometry.setAttribute(
        'aDepth',
        new THREE.InstancedBufferAttribute(depths, 1),
      )
      mesh.frustumCulled = false
      mesh.userData.packed = true
    }

    for (let i = 0; i < count; i++) {
      const o = orbits[i]
      const a = o.phase + t * o.speed
      dummy.position.set(
        Math.cos(a) * o.radius,
        o.height + Math.sin(t * 0.3 + o.phase) * 0.35 - stage.progress * 0.8,
        Math.sin(a) * o.radius,
      )
      dummy.rotation.set(t * o.spin, t * o.spin * 0.7, a)
      dummy.scale.setScalar(o.scale * stage.growth)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  })

  if (count === 0) return null
  return <instancedMesh ref={ref} args={[geo, mat, count]} />
}

/**
 * Atmosphere: exponential fog plus two coloured point lights that give the
 * additive geometry somewhere to bloom from.
 */
export function Atmosphere() {
  const key = useRef<THREE.PointLight>(null)
  const fill = useRef<THREE.PointLight>(null)

  useFrame((_s, delta) => {
    const dt = Math.min(delta, 0.05)
    const t = performance.now() * 0.001
    if (key.current) {
      key.current.intensity = damp(
        key.current.intensity,
        12 + Math.sin(t * 0.7) * 2.5 + stage.growth * 8,
        2.5,
        dt,
      )
    }
    if (fill.current) {
      fill.current.position.x = Math.sin(t * 0.22) * 6
      fill.current.position.z = Math.cos(t * 0.22) * 6
    }
  })

  return (
    <>
      <fogExp2 attach="fog" args={[palette.base, 0.021]} />
      <ambientLight intensity={0.35} color={palette.secondary} />
      <pointLight
        ref={key}
        position={[4, 5, 4]}
        intensity={14}
        distance={40}
        color={palette.primary}
      />
      <pointLight
        ref={fill}
        position={[-5, -1, 5]}
        intensity={8}
        distance={30}
        color={palette.secondary}
      />
      <pointLight
        position={[0, -3, -6]}
        intensity={5}
        distance={26}
        color={palette.accent}
      />
    </>
  )
}
