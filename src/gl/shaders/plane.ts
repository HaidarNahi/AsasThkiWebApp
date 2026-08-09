import { NOISE, UTILS } from './common'

/**
 * The compute plane — the ground the monolith stands on.
 *
 * Where the reference experience has a frozen landscape, this is an infinite
 * dark grid with data pulses running along it and a soft terrain displacement,
 * so the horizon still reads as a landscape rather than a flat floor.
 */

export const planeVertex = /* glsl */ `
uniform float uTime;

varying vec2 vUv;
varying vec3 vWorldPos;
varying float vElevation;

${NOISE}

void main(){
  vUv = uv;

  vec3 pos = position;

  // Gentle dunes, larger toward the horizon. Displacement is on Z because the
  // plane is authored flat and rotated into place.
  float e = fbm(vec3(pos.xy * 0.055, uTime * 0.015)) * 1.15;
  e += snoise(vec3(pos.xy * 0.014, uTime * 0.008)) * 2.4;

  // Flatten the area directly under the monolith so it sits on solid ground.
  float centre = smoothstep(0.0, 14.0, length(pos.xy));
  e *= centre;

  pos.z += e;
  vElevation = e;

  vec4 worldPos = modelMatrix * vec4(pos, 1.0);
  vWorldPos = worldPos.xyz;

  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`

export const planeFragment = /* glsl */ `
uniform float uTime;
uniform vec3 uPrimary;
uniform vec3 uSecondary;
uniform vec3 uBase;
uniform float uProgress;

varying vec2 vUv;
varying vec3 vWorldPos;
varying float vElevation;

${NOISE}
${UTILS}

void main(){
  vec3 colour = uBase;

  // Two grid frequencies — a fine mesh and a heavier major grid.
  float minor = max(
    gridLine(vWorldPos.x, 2.0, 0.014),
    gridLine(vWorldPos.z, 2.0, 0.014)
  );
  float major = max(
    gridLine(vWorldPos.x, 10.0, 0.03),
    gridLine(vWorldPos.z, 10.0, 0.03)
  );

  float dist = length(vWorldPos.xz);

  // Distance fade keeps the grid from aliasing into noise at the horizon.
  float fade = 1.0 - smoothstep(12.0, 105.0, dist);
  float nearFade = smoothstep(1.5, 12.0, dist);

  colour += uSecondary * minor * 0.16 * fade * nearFade;
  colour += uPrimary * major * 0.3 * fade * nearFade;

  // Data pulses: concentric rings pushing out from under the monolith.
  float ring = fract(dist * 0.05 - uTime * 0.08);
  ring = smoothstep(0.0, 0.02, ring) * smoothstep(0.14, 0.02, ring);
  colour += uPrimary * ring * 0.22 * fade * nearFade;

  // Elevation catches a little rim light so the dunes are legible.
  colour += uSecondary * smoothstep(0.4, 2.6, vElevation) * 0.05 * fade;

  // Radial vignette into the void.
  float horizon = 1.0 - smoothstep(30.0, 120.0, dist);
  colour = mix(uBase, colour, horizon);

  gl_FragColor = vec4(colour, 1.0);

  #include <colorspace_fragment>
}
`

/**
 * Drifting data motes — the equivalent of snow in the reference scene.
 * Points advect on a slow curl-ish field and twinkle independently.
 */
export const motesVertex = /* glsl */ `
attribute float aSeed;
attribute float aSize;

uniform float uTime;
uniform float uProgress;
uniform float uSpread;
uniform float uPixelRatio;

varying float vSeed;
varying float vAlpha;

${NOISE}

void main(){
  vSeed = aSeed;

  vec3 pos = position;

  // Slow advection. Each mote gets its own phase from its seed so the field
  // never pulses in unison.
  float t = uTime * 0.06 + aSeed * 6.283;
  pos.x += snoise(vec3(pos.yz * 0.12, t)) * 1.4;
  pos.y += snoise(vec3(pos.xz * 0.11, t + 3.1)) * 1.1;
  pos.z += snoise(vec3(pos.xy * 0.13, t + 7.7)) * 1.4;

  // Continuous rise, wrapped into the field height.
  pos.y = mod(pos.y + uTime * 0.22 + aSeed * uSpread, uSpread) - uSpread * 0.5;

  vec4 worldPos = modelMatrix * vec4(pos, 1.0);
  vec4 viewPos = viewMatrix * worldPos;

  float dist = -viewPos.z;
  vAlpha = smoothstep(70.0, 12.0, dist) * smoothstep(0.6, 4.0, dist);
  vAlpha *= 0.35 + 0.65 * pow(abs(sin(uTime * 0.5 + aSeed * 12.0)), 3.0);

  gl_Position = projectionMatrix * viewPos;
  gl_PointSize = aSize * uPixelRatio * (26.0 / max(dist, 0.001));
}
`

export const motesFragment = /* glsl */ `
uniform vec3 uPrimary;
uniform vec3 uAccent;

varying float vSeed;
varying float vAlpha;

void main(){
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv);
  if (d > 0.5) discard;

  // Soft core with a tight centre, so motes read as points of light rather
  // than fuzzy blobs.
  float core = smoothstep(0.5, 0.0, d);
  float glow = pow(core, 3.5);

  vec3 colour = mix(uPrimary, uAccent, step(0.88, vSeed));

  gl_FragColor = vec4(colour * (glow * 2.2 + core * 0.25), vAlpha * core);

  #include <colorspace_fragment>
}
`
