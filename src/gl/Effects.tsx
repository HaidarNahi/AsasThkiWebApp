import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  EffectComposer,
  Bloom,
  ChromaticAberration,
  Noise,
  Vignette,
  BrightnessContrast,
} from '@react-three/postprocessing'
import { BlendFunction } from 'postprocessing'
import * as THREE from 'three'
import { stage } from '../lib/stage'

/**
 * Post chain.
 *
 * Bloom carries the additive lattice, chromatic aberration is driven by
 * scroll velocity — it only smears when the viewer is actually moving, which
 * is what makes the effect feel like momentum rather than a filter — and a
 * light grain plus vignette sit on top to bind everything into one image.
 *
 * Note on the aberration offset: `ChromaticAberrationEffect` stores the
 * Vector2 it is given directly in its shader uniform, so mutating that same
 * instance every frame updates the shader with no re-render and no ref. A ref
 * cannot be used here — @react-three/postprocessing memoises effect props
 * with `JSON.stringify`, and under React 19 `ref` arrives as an ordinary
 * enumerable prop, so a populated ref makes that call throw on a circular
 * structure and takes the whole scene down.
 */
export function Effects({ enabled }: { enabled: boolean }) {
  const offset = useMemo(() => new THREE.Vector2(0.0006, 0.00042), [])

  useFrame(() => {
    const v = Math.abs(stage.velocity)
    // Quadratic response keeps slow scrolling clean and only blooms the
    // aberration on genuinely fast moves.
    const amount = 0.0006 + v * v * 0.016
    offset.set(amount, amount * 0.7)
  })

  if (!enabled) return null

  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <Bloom
        intensity={1.15}
        luminanceThreshold={0.22}
        luminanceSmoothing={0.5}
        mipmapBlur
        radius={0.72}
      />
      <ChromaticAberration
        offset={offset}
        radialModulation
        modulationOffset={0.35}
        blendFunction={BlendFunction.NORMAL}
      />
      <BrightnessContrast brightness={0.01} contrast={0.09} />
      <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.32} />
      <Vignette eskil={false} offset={0.22} darkness={0.82} />
    </EffectComposer>
  )
}
