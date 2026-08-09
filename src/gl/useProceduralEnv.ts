import { useEffect, useMemo, useState } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { palette } from '../lib/brand'

/**
 * Procedural environment cubemap.
 *
 * The reference experience lights its ice with an HDRI. Fetching one is not
 * an option here — and shipping a multi-megabyte .hdr to every visitor would
 * cost more than it is worth — so the environment is built in code: a graded
 * sky dome plus three emissive panels arranged like a studio lighting setup,
 * baked once into a cube render target.
 *
 * The result is a genuine `samplerCube` (not a PMREM atlas), which is what
 * the monolith shader wants for its dispersion samples.
 */
export function useProceduralEnv(resolution = 256) {
  const gl = useThree((s) => s.gl)
  const [ready, setReady] = useState(false)

  const { target, envScene, camera } = useMemo(() => {
    const target = new THREE.WebGLCubeRenderTarget(resolution, {
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
      magFilter: THREE.LinearFilter,
      type: THREE.HalfFloatType,
    })

    const envScene = new THREE.Scene()

    // --- graded dome ---------------------------------------------------
    // Vertical gradient from the void at the nadir to a cool wash at the
    // zenith, with a warm band at the horizon so reflections have somewhere
    // interesting to land.
    const domeMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color(palette.secondaryDeep) },
        uHorizon: { value: new THREE.Color(palette.primaryDeep) },
        uBottom: { value: new THREE.Color(palette.base) },
      },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main(){
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uTop;
        uniform vec3 uHorizon;
        uniform vec3 uBottom;
        varying vec3 vDir;
        void main(){
          float h = vDir.y;
          vec3 c = mix(uBottom, uHorizon, smoothstep(-0.55, 0.02, h));
          c = mix(c, uTop, smoothstep(0.0, 0.75, h));
          // Keep the dome dim; the panels below do the actual lighting.
          gl_FragColor = vec4(c * 0.30, 1.0);
        }
      `,
    })
    const dome = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 24), domeMat)
    envScene.add(dome)

    // --- studio panels --------------------------------------------------
    // Key (bright, primary), fill (secondary, opposite side) and a warm kick
    // from below-behind so the slab picks up an amber edge.
    const panel = (
      colour: string,
      intensity: number,
      size: [number, number],
      position: [number, number, number],
    ) => {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(size[0], size[1]),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(colour).multiplyScalar(intensity),
          side: THREE.DoubleSide,
          toneMapped: false,
        }),
      )
      mesh.position.set(...position)
      mesh.lookAt(0, 0, 0)
      envScene.add(mesh)
      return mesh
    }

    panel('#ffffff', 3.4, [18, 26], [16, 10, 12]) // key
    panel(palette.primary, 2.1, [22, 22], [-18, 4, -10]) // fill
    panel(palette.secondary, 1.6, [26, 14], [0, 16, -20]) // top wash
    panel(palette.accent, 0.9, [12, 10], [-6, -10, 14]) // warm kick

    const camera = new THREE.CubeCamera(0.1, 200, target)

    return { target, envScene, camera }
  }, [resolution])

  // Bake once. The environment is static, so there is no reason to pay for
  // it again on subsequent frames.
  useEffect(() => {
    const prevBackground = envScene.background
    camera.update(gl, envScene)
    envScene.background = prevBackground
    setReady(true)
  }, [gl, envScene, camera])

  useEffect(() => {
    return () => {
      target.dispose()
      envScene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose()
          const m = o.material
          if (Array.isArray(m)) m.forEach((x) => x.dispose())
          else m.dispose()
        }
      })
    }
  }, [target, envScene])

  return { envMap: target.texture, ready }
}
