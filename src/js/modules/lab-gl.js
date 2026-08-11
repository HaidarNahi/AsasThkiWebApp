/**
 * The interactive lab — a point cloud you can turn over in your hands.
 *
 * One draw call renders every point. Because all shapes carry the same point
 * count, switching between them is a lerp between two attribute buffers, so a
 * "code window" can flow into a "neural network" without any geometry swap.
 *
 * Three ways in:
 *   · drag        — orbit the object, with inertia when you let go
 *   · hover       — points near the cursor are pushed away in screen space
 *   · pick        — morph into another capability's object
 *
 * Projection and rotation both happen in the vertex shader, so there is no
 * matrix maths on the CPU and nothing to keep in sync.
 */

import { pointer } from '../lib/pointer.js';
import { onTick } from '../lib/raf.js';
import { clamp, damp, finePointer, reducedMotion } from '../lib/utils.js';
import { buildShapes, POINTS } from '../data/shapes.js';

const VERT = `
precision highp float;

attribute vec3 aFrom;
attribute vec3 aTo;
attribute float aSeed;

uniform float uMix;
uniform float uYaw;
uniform float uPitch;
uniform float uDist;
uniform float uAspect;
uniform float uTime;
uniform vec2  uMouse;   // pointer in clip space (-1..1)
uniform float uRepel;   // 0 when the pointer is away
uniform float uScale;
uniform float uSize;

varying float vDepth;
varying float vEnergy;

vec3 rotY(vec3 p, float a) {
  float c = cos(a), s = sin(a);
  return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z);
}
vec3 rotX(vec3 p, float a) {
  float c = cos(a), s = sin(a);
  return vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z);
}

void main() {
  // Ease the morph per point, staggered by seed: the cloud arrives in waves
  // rather than snapping over as one rigid body.
  float stagger = clamp((uMix * 1.45) - aSeed * 0.45, 0.0, 1.0);
  float t = stagger * stagger * (3.0 - 2.0 * stagger);
  vec3 pos = mix(aFrom, aTo, t);

  // A little life while it sits still.
  pos += 0.012 * vec3(
    sin(uTime * 0.7 + aSeed * 24.0),
    cos(uTime * 0.6 + aSeed * 31.0),
    sin(uTime * 0.5 + aSeed * 17.0)
  );

  pos = rotX(rotY(pos * uScale, uYaw), uPitch);
  pos.z -= uDist;

  float f = 2.2;
  vec4 clip = vec4(pos.x * f / uAspect, pos.y * f, pos.z * -1.0 - 0.2, -pos.z);

  // Screen-space repulsion: push points off the cursor, strongest at the centre
  // of the pointer and falling away fast.
  vec2 ndc = clip.xy / clip.w;
  vec2 d = ndc - uMouse;
  float dist = length(d * vec2(uAspect, 1.0));
  float push = uRepel * 0.42 * exp(-dist * 4.2);
  ndc += normalize(d + vec2(0.0001)) * push;
  clip.xy = ndc * clip.w;

  gl_Position = clip;

  vDepth = clamp((-pos.z - (uDist - 1.25)) / 2.5, 0.0, 1.0);
  vEnergy = clamp(push * 5.0, 0.0, 1.0);
  gl_PointSize = uSize * (1.0 + vEnergy * 1.5) / max(-pos.z, 0.4);
}
`;

const FRAG = `
precision highp float;

varying float vDepth;
varying float vEnergy;

const vec3 DEEP = vec3(0.1176, 0.2275, 0.5412);
const vec3 CYAN = vec3(0.0000, 0.6824, 1.0000);
const vec3 SOFT = vec3(0.4039, 0.8275, 1.0000);

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float r = length(c);
  if (r > 0.5) discard;

  // Soft round sprite with a brighter core.
  float alpha = smoothstep(0.5, 0.06, r);

  vec3 col = mix(CYAN, DEEP, vDepth);
  col = mix(col, SOFT, vEnergy);

  gl_FragColor = vec4(col, alpha * mix(0.95, 0.28, vDepth));
}
`;

function compile(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    console.warn('[lab] shader failed:', gl.getShaderInfoLog(sh));
    return null;
  }
  return sh;
}

export function initLabGL(canvas, { onChange } = {}) {
  if (!canvas) return null;

  const gl =
    canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: false }) ||
    canvas.getContext('experimental-webgl');
  if (!gl) {
    canvas.closest('.lab')?.classList.add('is-unsupported');
    return null;
  }

  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return null;

  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn('[lab] link failed:', gl.getProgramInfoLog(prog));
    return null;
  }
  gl.useProgram(prog);

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE); // additive: overlapping points glow
  gl.disable(gl.DEPTH_TEST);

  /* ---------------- geometry ---------------- */

  const shapes = buildShapes(POINTS);
  const current = new Float32Array(POINTS * 3);
  current.set(shapes[0].positions);

  const seeds = new Float32Array(POINTS);
  for (let i = 0; i < POINTS; i += 1) seeds[i] = i / POINTS;

  const makeBuf = (data, name, size) => {
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    const loc = gl.getAttribLocation(prog, name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    return buf;
  };

  const fromBuf = makeBuf(shapes[0].positions, 'aFrom', 3);
  const toBuf = makeBuf(shapes[0].positions, 'aTo', 3);
  makeBuf(seeds, 'aSeed', 1);

  const u = Object.fromEntries(
    ['uMix', 'uYaw', 'uPitch', 'uDist', 'uAspect', 'uTime', 'uMouse', 'uRepel', 'uScale', 'uSize'].map(
      (n) => [n, gl.getUniformLocation(prog, n)],
    ),
  );

  /* ---------------- state ---------------- */

  let index = 0;
  let fromIndex = 0;
  let mix = 1;
  let morphing = false;

  let yaw = 0.5;
  let pitch = -0.24;
  let yawVel = 0;
  let pitchVel = 0;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;

  let repel = 0;
  let hovering = false;
  let mouseNdc = [2, 2]; // off-screen until the pointer arrives
  let time = 0;
  let scale = 0.0;
  let visible = false;
  let w = 0;
  let h = 0;

  const still = reducedMotion();

  function resize(rect = canvas.getBoundingClientRect()) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const nw = Math.max(1, Math.floor(rect.width * dpr));
    const nh = Math.max(1, Math.floor(rect.height * dpr));
    if (nw === w && nh === h) return dpr;
    w = nw;
    h = nh;
    canvas.width = w;
    canvas.height = h;
    gl.viewport(0, 0, w, h);
    return dpr;
  }

  /* ---------------- interaction ---------------- */

  canvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    yawVel = 0;
    pitchVel = 0;
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('is-dragging');
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    yaw += dx * 0.008;
    pitch = clamp(pitch + dy * 0.006, -1.2, 1.2);
    yawVel = dx * 0.008;
    pitchVel = dy * 0.006;
  });

  const endDrag = (e) => {
    if (!dragging) return;
    dragging = false;
    canvas.classList.remove('is-dragging');
    if (e?.pointerId != null && canvas.hasPointerCapture?.(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  canvas.addEventListener('pointerenter', () => {
    hovering = true;
  });
  canvas.addEventListener('pointerleave', () => {
    hovering = false;
  });

  /* ---------------- morphing ---------------- */

  function show(next, { instant = false } = {}) {
    if (next === index && mix === 1) return;

    // Freeze whatever is on screen right now as the new starting pose, so
    // interrupting a morph never snaps.
    if (morphing) {
      const t = mix * mix * (3 - 2 * mix);
      const a = shapes[fromIndex].positions;
      const b = shapes[index].positions;
      for (let i = 0; i < current.length; i += 1) current[i] = a[i] + (b[i] - a[i]) * t;
    } else {
      current.set(shapes[index].positions);
    }

    fromIndex = index;
    index = next;

    gl.bindBuffer(gl.ARRAY_BUFFER, fromBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, current);
    gl.bindBuffer(gl.ARRAY_BUFFER, toBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, shapes[next].positions);

    mix = instant || still ? 1 : 0;
    morphing = mix < 1;
    onChange?.(shapes[next].id, next);
  }

  /* ---------------- render ---------------- */

  function draw(dpr) {
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.uniform1f(u.uMix, mix);
    gl.uniform1f(u.uYaw, yaw);
    gl.uniform1f(u.uPitch, pitch);
    gl.uniform1f(u.uDist, 3.3);
    gl.uniform1f(u.uAspect, w / h);
    gl.uniform1f(u.uTime, time);
    gl.uniform2f(u.uMouse, mouseNdc[0], mouseNdc[1]);
    gl.uniform1f(u.uRepel, repel);
    gl.uniform1f(u.uScale, scale);
    gl.uniform1f(u.uSize, 12.0 * dpr);

    gl.drawArrays(gl.POINTS, 0, POINTS);
  }

  const io = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
    },
    { threshold: 0.05 },
  );
  io.observe(canvas);

  onTick((dt) => {
    if (!visible) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = resize(rect);

    time += dt / 1000;

    // Grow in the first time it comes on screen.
    scale = damp(scale, 1, 0.06, dt);

    if (morphing) {
      mix = Math.min(1, mix + dt / (still ? 1 : 520));
      if (mix >= 1) morphing = false;
    }

    if (!dragging && !still) {
      // Inertia, then a slow idle turn.
      yaw += yawVel;
      pitch = clamp(pitch + pitchVel, -1.2, 1.2);
      yawVel *= 0.94;
      pitchVel *= 0.94;
      if (Math.abs(yawVel) < 0.0006) yaw += dt * 0.00016;
    }

    const wantRepel = hovering && !dragging && finePointer() && !still ? 1 : 0;
    repel = damp(repel, wantRepel, 0.1, dt);

    if (rect.width) {
      mouseNdc = [
        ((pointer.x - rect.left) / rect.width) * 2 - 1,
        -(((pointer.y - rect.top) / rect.height) * 2 - 1),
      ];
    }

    draw(dpr);
  });

  // First paint even if the tick has not run yet.
  resize();
  onChange?.(shapes[0].id, 0);

  return {
    show,
    next: () => show((index + 1) % shapes.length),
    /** Re-emit the current selection so labels pick up a language change. */
    refreshLabels: () => onChange?.(shapes[index].id, index),
    get index() {
      return index;
    },
    count: shapes.length,
    points: POINTS,
  };
}
