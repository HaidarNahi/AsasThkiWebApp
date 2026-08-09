import { Suspense, useEffect, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Monolith } from './Monolith'
import { ComputePlane, Motes, Shards, Atmosphere } from './Environment3D'
import { Rig } from './Rig'
import { Effects } from './Effects'
import { useProceduralEnv } from './useProceduralEnv'
import { palette } from '../lib/brand'
import { stage, notifyStage } from '../lib/stage'
import { createPerfWatchdog, type DeviceProfile } from '../lib/perf'

/** Everything inside the Canvas that needs the procedural env map. */
function Contents({ profile }: { profile: DeviceProfile }) {
  const { envMap, ready } = useProceduralEnv(profile.tier === 'high' ? 256 : 128)
  const [post, setPost] = useState(profile.post)

  // Watchdog: if the device cannot hold frame rate, drop the post chain
  // first — it is the single most expensive thing on screen.
  const watchdog = useRef(
    createPerfWatchdog(() => {
      setPost(false)
      stage.degraded = true
      notifyStage()
    }),
  )

  useFrame(() => {
    watchdog.current(performance.now())
  })

  if (!ready) return null

  return (
    <>
      <Atmosphere />
      <ComputePlane />
      <Monolith profile={profile} envMap={envMap} />
      <Shards profile={profile} />
      <Motes
        count={profile.tier === 'high' ? 1400 : profile.tier === 'mid' ? 700 : 280}
        dpr={profile.dpr}
      />
      <Rig enabled={!profile.reducedMotion} />
      <Effects enabled={post && !profile.reducedMotion} />
    </>
  )
}

export function Scene({ profile }: { profile: DeviceProfile }) {
  // Pointer parallax feeds the stage store rather than React state so it
  // never triggers a re-render.
  useEffect(() => {
    if (profile.touch) return
    const onMove = (e: PointerEvent) => {
      stage.pointer.x = (e.clientX / window.innerWidth) * 2 - 1
      stage.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [profile.touch])

  return (
    <div className="scene" aria-hidden="true">
      <Canvas
        dpr={profile.dpr}
        gl={{
          antialias: profile.tier === 'high',
          alpha: false,
          powerPreference: 'high-performance',
          stencil: false,
          depth: true,
        }}
        camera={{ fov: 42, near: 0.1, far: 220, position: [0, 0.6, 8.4] }}
        onCreated={({ gl, scene }) => {
          gl.setClearColor(new THREE.Color(palette.base), 1)
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.05
          scene.background = new THREE.Color(palette.base)
        }}
        // The scene animates continuously; frameloop stays on but the
        // watchdog and tiering keep the cost bounded.
        frameloop="always"
      >
        <Suspense fallback={null}>
          <Contents profile={profile} />
        </Suspense>
      </Canvas>
    </div>
  )
}
