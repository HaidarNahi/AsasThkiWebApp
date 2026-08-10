/**
 * Hero background — an interactive lattice of light.
 *
 * A single full-screen quad drawn by one fragment shader: a dot matrix whose
 * cells brighten and swell in response to the pointer, with a ripple that
 * propagates outward from wherever the cursor is. One draw call per frame, so
 * it stays cheap even on integrated GPUs.
 *
 * Degrades quietly: no WebGL → the CSS gradient underneath is the design;
 * reduced motion → a single static frame, still drawn, just not animated.
 */

import { pointer } from '../lib/pointer.js';
import { onTick } from '../lib/raf.js';
import { clamp, damp, reducedMotion } from '../lib/utils.js';

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAG = `
precision highp float;

uniform vec2  uRes;
uniform vec2  uMouse;   // pixels, y already flipped to GL space
uniform float uTime;
uniform float uSpeed;   // 0..1 pointer energy
uniform float uFade;    // 1 at top of hero -> 0 when scrolled away
uniform float uDensity;

const vec3 BG    = vec3(0.0196, 0.0314, 0.0588);  // --bg
const vec3 DEEP  = vec3(0.1176, 0.2275, 0.5412);  // #1E3A8A
const vec3 CYAN  = vec3(0.0000, 0.6824, 1.0000);  // #00AEFF

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(41.31, 289.17))) * 43758.5453);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  vec2 m  = (uMouse - 0.5 * uRes) / uRes.y;

  // Whole field drifts very slightly against the pointer: parallax depth.
  uv += m * 0.018;

  vec2 g  = uv * uDensity;
  vec2 id = floor(g);
  vec2 f  = fract(g) - 0.5;

  vec2 cell = (id + 0.5) / uDensity;
  float d   = length(cell - m);

  // Standing swell across the field.
  float wave = sin(cell.x * 2.6 + uTime * 0.55) * 0.5
             + cos(cell.y * 2.1 - uTime * 0.42) * 0.5;

  // Ripple radiating from the pointer, damped with distance.
  float ripple = sin(d * 11.0 - uTime * 2.4) * exp(-d * 2.4);

  // Per-cell jitter so the grid never reads as perfectly mechanical.
  float jitter = hash(id) * 0.35;

  float energy = 0.20 + wave * 0.10 + ripple * 0.55
               + uSpeed * 0.35 * exp(-d * 3.2)
               + jitter * 0.12;
  energy = clamp(energy, 0.0, 1.35);

  float radius = 0.055 + energy * 0.20;
  float dotMask = smoothstep(radius, radius - 0.055, length(f));

  vec3 col = mix(DEEP, CYAN, clamp(energy * 1.15, 0.0, 1.0));
  col *= dotMask * (0.35 + energy * 1.15);

  // Soft halo directly under the cursor.
  col += CYAN * 0.075 * exp(-d * 2.0) * (0.6 + uSpeed * 0.8);

  // Depth: fade the lattice toward the frame edges.
  float vig = smoothstep(1.35, 0.12, length(uv * vec2(0.78, 1.0)));
  col *= vig;

  gl_FragColor = vec4(BG + col * uFade, 1.0);
}
`;

function compile(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    console.warn('[hero] shader failed:', gl.getShaderInfoLog(sh));
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

export function initHeroGL(canvas) {
  if (!canvas) return;

  const gl =
    canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }) ||
    canvas.getContext('experimental-webgl');
  if (!gl) return;

  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return;

  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn('[hero] link failed:', gl.getProgramInfoLog(prog));
    return;
  }
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const u = {
    res: gl.getUniformLocation(prog, 'uRes'),
    mouse: gl.getUniformLocation(prog, 'uMouse'),
    time: gl.getUniformLocation(prog, 'uTime'),
    speed: gl.getUniformLocation(prog, 'uSpeed'),
    fade: gl.getUniformLocation(prog, 'uFade'),
    density: gl.getUniformLocation(prog, 'uDensity'),
  };

  let w = 0;
  let h = 0;

  function resize(rect = canvas.getBoundingClientRect()) {
    // Half-resolution on dense displays: the field is soft, nobody can tell.
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const nw = Math.max(1, Math.floor(rect.width * dpr));
    const nh = Math.max(1, Math.floor(rect.height * dpr));
    if (nw === w && nh === h) return;
    w = nw;
    h = nh;
    canvas.width = w;
    canvas.height = h;
    gl.viewport(0, 0, w, h);
    gl.uniform2f(u.res, w, h);
    gl.uniform1f(u.density, rect.width < 700 ? 17.0 : 26.0);
  }

  resize();
  window.addEventListener('resize', resize);

  // Pointer state, smoothed — the field should glide, not snap.
  let mx = w / 2;
  let my = h / 2;
  let speed = 0;
  let time = 0;
  let fade = 1;
  let visible = true;
  let firstFrame = true;

  const io = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
    },
    { threshold: 0 },
  );
  io.observe(canvas);

  const still = reducedMotion();

  function draw() {
    gl.uniform2f(u.mouse, mx, my);
    gl.uniform1f(u.time, time);
    gl.uniform1f(u.speed, speed);
    gl.uniform1f(u.fade, fade);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    if (firstFrame) {
      firstFrame = false;
      canvas.classList.add('is-live');
    }
  }

  if (still) {
    draw();
    window.addEventListener('resize', () => {
      resize();
      draw();
    });
    return;
  }


  onTick((dt) => {
    if (!visible) return;

    // One layout read per frame, shared by the resize check and the pointer
    // projection below.
    const rect = canvas.getBoundingClientRect();
    resize(rect);

    const s = rect.width ? w / rect.width : 1;
    const targetX = (pointer.x - rect.left) * s;
    const targetY = (rect.height - (pointer.y - rect.top)) * s;

    mx = damp(mx, targetX, 0.09, dt);
    my = damp(my, targetY, 0.09, dt);
    speed = damp(speed, clamp(pointer.speed / 55, 0, 1), 0.12, dt);
    time += dt / 1000;

    // Dim the field as the hero scrolls out so section text stays legible.
    const scrolled = clamp(window.scrollY / Math.max(rect.height, 1), 0, 1);
    fade = 1 - scrolled * 0.85;

    draw();
  });
}
