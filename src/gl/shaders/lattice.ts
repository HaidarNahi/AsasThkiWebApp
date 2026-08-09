import { UTILS } from './common'

/**
 * Material for the grown lattice suspended inside the monolith.
 *
 * Both nodes and struts share this program. Each instance carries a
 * normalised `aDepth` (0 at the seed, 1 at the outermost tip) which drives:
 *
 *   · the growth reveal — instances pop in as a wavefront travelling out
 *     from the seed, matching the way the lattice was generated,
 *   · a travelling energy pulse, so data appears to move through the traces,
 *   · a colour ramp from the deep secondary at the core to the bright
 *     primary at the tips.
 */

export const latticeVertex = /* glsl */ `
attribute float aDepth;

uniform float uTime;
uniform float uGrowth;
uniform float uThickness;

varying float vDepth;
varying float vFade;
varying vec3 vNormal;
varying vec3 vViewDir;

void main(){
  vDepth = aDepth;

  // Reveal wavefront: an instance is fully present once growth passes its
  // depth, with a soft leading edge.
  float wave = smoothstep(aDepth - 0.22, aDepth + 0.05, uGrowth * 1.25);
  vFade = wave;

  vec3 pos = position;
  pos.xz *= uThickness;

  // Instances scale in as the wavefront reaches them.
  pos *= wave;

  vec4 instanced = instanceMatrix * vec4(pos, 1.0);
  vec4 worldPos = modelMatrix * instanced;
  vec4 viewPos = viewMatrix * worldPos;

  vNormal = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
  vViewDir = normalize(cameraPosition - worldPos.xyz);

  gl_Position = projectionMatrix * viewPos;
}
`

export const latticeFragment = /* glsl */ `
uniform float uTime;
uniform vec3 uPrimary;
uniform vec3 uSecondary;
uniform vec3 uAccent;
uniform float uIntensity;

varying float vDepth;
varying float vFade;
varying vec3 vNormal;
varying vec3 vViewDir;

${UTILS}

void main(){
  if (vFade <= 0.001) discard;

  // Core-to-tip colour ramp.
  vec3 colour = mix(uSecondary, uPrimary, smoothstep(0.0, 0.85, vDepth));

  // Data pulse travelling outward through the lattice.
  float pulse = fract(vDepth * 2.4 - uTime * 0.35);
  pulse = smoothstep(0.0, 0.05, pulse) * smoothstep(0.3, 0.05, pulse);
  colour = mix(colour, uAccent, pulse * 0.7);

  // A second, slower pulse running the other way keeps it from looking like
  // a single looping animation.
  float back = fract(-vDepth * 1.7 - uTime * 0.19);
  back = smoothstep(0.0, 0.04, back) * smoothstep(0.22, 0.04, back);
  colour += uPrimary * back * 0.5;

  float rim = fresnel(vViewDir, normalize(vNormal), 1.8);
  float energy = uIntensity * (0.55 + pulse * 1.9 + back * 1.1 + rim * 0.8);

  gl_FragColor = vec4(colour * energy, vFade);

  #include <colorspace_fragment>
}
`
