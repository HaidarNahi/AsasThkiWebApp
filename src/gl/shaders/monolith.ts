import { NOISE, UTILS } from './common'

/**
 * The monolith shell — the crystalline slab the whole experience orbits.
 *
 * Rendered as two passes of the same geometry (back faces, then front) so the
 * slab reads as a solid volume of glass rather than a hollow surface. The
 * fragment shader combines:
 *
 *   · a dispersive environment reflection (three env samples at slightly
 *     different refraction vectors, recombined per channel) for the prismatic
 *     edge colour,
 *   · a fresnel rim that carries the brand primary,
 *   · procedurally etched circuit traces on the surface, which advance and
 *     pulse so the slab reads as an active machine rather than an ornament,
 *   · a vertical "scan" that sweeps as the user descends.
 */

export const monolithVertex = /* glsl */ `
uniform float uTime;
uniform float uGrowth;
uniform float uVelocity;

varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vObjectPos;
varying vec2 vUv;

${NOISE}

void main(){
  vUv = uv;
  vObjectPos = position;

  vec3 pos = position;

  // Faceted breathing: low-frequency noise displaces along the normal so the
  // silhouette shifts slightly, the way a grown crystal is never perfectly
  // regular. Scroll velocity adds a subtle shear on top.
  float n = fbm(position * 1.15 + vec3(0.0, uTime * 0.06, 0.0));
  pos += normal * n * 0.045 * uGrowth;
  pos.x += uVelocity * position.y * 0.035;

  // Growth: the slab scales up from its seed as the intro resolves.
  pos *= mix(0.72, 1.0, uGrowth);

  vec4 worldPos = modelMatrix * vec4(pos, 1.0);
  vWorldPos = worldPos.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);

  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`

export const monolithFragment = /* glsl */ `
uniform samplerCube uEnvMap;
uniform float uTime;
uniform float uGrowth;
uniform float uProgress;
uniform float uVelocity;
uniform vec3 uPrimary;
uniform vec3 uSecondary;
uniform vec3 uAccent;
uniform float uOpacity;
uniform float uIsBackface;

varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vObjectPos;
varying vec2 vUv;

${NOISE}
${UTILS}

void main(){
  vec3 normal = normalize(vWorldNormal);
  if (uIsBackface > 0.5) normal = -normal;

  vec3 viewDir = normalize(cameraPosition - vWorldPos);

  // ---- dispersive reflection -------------------------------------------
  // Sampling the env cube along three slightly different refraction vectors
  // and taking one channel from each is a cheap, convincing dispersion.
  vec3 refl = reflect(-viewDir, normal);
  float iorBase = 1.42;
  vec3 rR = refract(-viewDir, normal, 1.0 / (iorBase - 0.022));
  vec3 rG = refract(-viewDir, normal, 1.0 / iorBase);
  vec3 rB = refract(-viewDir, normal, 1.0 / (iorBase + 0.022));

  vec3 dispersed = vec3(
    textureCube(uEnvMap, rR).r,
    textureCube(uEnvMap, rG).g,
    textureCube(uEnvMap, rB).b
  );
  vec3 reflected = textureCube(uEnvMap, refl).rgb;

  float f = fresnel(viewDir, normal, 2.6);

  vec3 colour = mix(dispersed * 0.85, reflected, f * 0.8);

  // ---- etched circuit traces -------------------------------------------
  // Object-space so the etching stays locked to the slab as it rotates.
  vec3 etchP = vObjectPos * vec3(3.4, 1.5, 3.4);
  float warp = fbm(etchP * 0.5 + vec3(0.0, uTime * 0.04, 0.0)) * 0.55;

  float traceV = gridLine(vObjectPos.y * 3.2 + warp, 1.0, 0.045);
  float traceH = gridLine(vObjectPos.x * 4.6 + warp * 0.8, 1.0, 0.03);
  float traces = max(traceV, traceH * 0.6);

  // Energy pulses travel up the traces.
  float pulse = fract(vObjectPos.y * 0.28 - uTime * 0.14);
  pulse = smoothstep(0.0, 0.06, pulse) * smoothstep(0.34, 0.08, pulse);

  vec3 traceColour = mix(uPrimary, uAccent, pulse * 0.55);
  colour += traces * traceColour * (0.16 + pulse * 0.9) * uGrowth;

  // ---- rim + depth tint -------------------------------------------------
  colour += uPrimary * f * 1.15;
  colour += uSecondary * pow(f, 4.0) * 0.7;

  // Interior absorption — deeper parts of the slab go darker and bluer,
  // which is what sells it as thick glass instead of a thin shell.
  float depthFade = smoothstep(-2.4, 1.8, vObjectPos.y);
  colour = mix(colour * 0.42 + uSecondary * 0.06, colour, depthFade * 0.6 + 0.4);

  // ---- descent scan ------------------------------------------------------
  float scanY = mix(2.6, -2.6, uProgress);
  float scan = 1.0 - smoothstep(0.0, 0.42, abs(vObjectPos.y - scanY));
  colour += uPrimary * scan * 0.5;

  // Velocity smears a little extra chroma into the rim.
  colour += uAccent * abs(uVelocity) * f * 0.35;

  colour = acesTonemap(colour);

  // Backfaces contribute the internal volume; keep them quieter so the
  // front surface still reads as the primary highlight.
  float alpha = uOpacity * uGrowth * mix(1.0, 0.55, uIsBackface);
  alpha *= 0.28 + f * 0.85 + traces * 0.35;

  gl_FragColor = vec4(colour, clamp(alpha, 0.0, 1.0));

  #include <colorspace_fragment>
}
`
