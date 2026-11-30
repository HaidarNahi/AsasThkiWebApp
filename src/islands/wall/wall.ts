import {
  AmbientLight, CanvasTexture, Color, DirectionalLight, DynamicDrawUsage, ExtrudeGeometry, InstancedMesh, Mesh, MeshPhysicalMaterial,
  MeshStandardMaterial, NeutralToneMapping, Object3D, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PointLight,
  RepeatWrapping, Scene, Shape, WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import cfg from './wall.json';

type Theme = 'dark' | 'light';
const POSTER_ASPECT = 2.5; // the desktop still image
const REST = { x: 15, y: 12, z: 11.5 };
const LIGHTS = {
  // `joint` is darker than in Blender, which also darkens narrow gaps by itself.
  // `sheen` stands in for the even light the glaze reflects from its surroundings.
  dark: { sun: 3.15, ambient: 0.98, ambientColor: '#DDE4F5', pool: 190, sheen: 0.011, joint: '#02050F' },
  light: { sun: 3.3, ambient: 2.85, ambientColor: '#FFFFFF', pool: 30, sheen: 0.046, joint: '#7FA352' },
} as const;

/** The same generator runs in the Blender script, so both walls have identical bricks. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function starGeometry() {
  const n = (cfg.starPath.match(/-?\d+\.?\d*/g) ?? []).map(Number);
  const s = 1.62 / 5105, px = (v: number) => (v - 6139.6) * s, py = (v: number) => -(v - 2551.6) * s;
  const shape = new Shape();
  shape.moveTo(px(n[0]!), py(n[1]!));
  for (let i = 2; i + 5 < n.length; i += 6) {
    shape.bezierCurveTo(px(n[i]!), py(n[i + 1]!), px(n[i + 2]!), py(n[i + 3]!), px(n[i + 4]!), py(n[i + 5]!));
  }
  return new ExtrudeGeometry(shape, { depth: 0.2, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 10 });
}

/** Soft unevenness in the glaze, so highlights look like ceramic and not plastic. */
function glazeBump() {
  const size = 256, c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  if (!g) return null;
  const rand = mulberry32(7);
  g.fillStyle = '#808080'; g.fillRect(0, 0, size, size);
  for (let i = 0; i < 260; i++) {
    const x = rand() * size, y = rand() * size, r = 8 + rand() * 26, v = rand() > 0.5 ? 255 : 0;
    for (const [dx, dy] of [[0, 0], [size, 0], [-size, 0], [0, size], [0, -size]] as const) {
      const grad = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      grad.addColorStop(0, `rgba(${v},${v},${v},.10)`); grad.addColorStop(1, `rgba(${v},${v},${v},0)`);
      g.fillStyle = grad; g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
    }
  }
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

export function mount(host: HTMLElement) {
  const root = document.documentElement;
  const theme = (): Theme => (root.dataset.theme === 'light' ? 'light' : 'dark');
  const rtl = host.dataset.lang === 'ar';
  const side = rtl ? 1 : -1;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const context = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true });
  if (!context) return;
  const renderer = new WebGLRenderer({ canvas, context, antialias: true });
  let ratio = Math.min(devicePixelRatio, 1.75);
  renderer.setPixelRatio(ratio);
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new Scene();
  const camera = new PerspectiveCamera(40, 1, 20, 70);
  const D = cfg.camera.distance, tilt = (cfg.camera.tiltDeg * Math.PI) / 180;
  camera.position.set(0, -D * Math.sin(tilt), D * Math.cos(tilt));
  camera.rotation.set(tilt, 0, 0);

  /* Bricks */
  const word = cfg.word, ww = word[0]!.length, wh = word.length;
  const star = { x: cfg.frames.desktop.star.x * side, y: cfg.frames.desktop.star.y };
  type Brick = { x: number; y: number; base: number; rx: number; ry: number; on: boolean; pick: number; push: number; z: number };
  const bricks: Brick[] = [];
  const rand = mulberry32(cfg.seed);
  for (let row = 0; row < cfg.rows; row++) {
    for (let col = 0; col < cfg.cols; col++) {
      const a = rand(), b = rand(), c = rand(), d = rand();
      const x = col - (cfg.cols - 1) / 2, y = (cfg.rows - 1) / 2 - row;
      if ((Math.abs(x - star.x) < 1 && Math.abs(y - star.y) < 1) || Math.abs(x) > 21 || Math.abs(y) > 10) continue;
      const on = word[(wh - 1) / 2 - y]?.[x + (ww - 1) / 2] === '#';
      const base = (on ? cfg.raise : 0) + (a - 0.5) * 2 * cfg.jitter;
      bricks.push({ x, y, base, rx: (b - 0.5) * 2 * cfg.tilt, ry: (c - 0.5) * 2 * cfg.tilt, on, pick: d, push: 0, z: base });
    }
  }
  const bump = glazeBump();
  const glaze = new MeshPhysicalMaterial({ roughness: 0.44, clearcoat: 0.5, clearcoatRoughness: 0.34, bumpMap: bump, bumpScale: 0.5 });
  const box = new RoundedBoxGeometry(1, 1, 1, 2, cfg.bevel);
  const mesh = new InstancedMesh(box, glaze, bricks.length);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const dummy = new Object3D();
  const place = (i: number) => {
    const k = bricks[i]!;
    dummy.position.set(k.x, k.y, k.z);
    dummy.rotation.set(k.rx, k.ry, 0);
    dummy.scale.set(cfg.size, cfg.size, 1);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  };
  bricks.forEach((_, i) => place(i));
  const tileMat = new MeshPhysicalMaterial({ roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.34 });
  const tile = new Mesh(box, tileMat);
  tile.scale.set(1 + cfg.size, 1 + cfg.size, 1); tile.position.set(star.x, star.y, 0); tile.receiveShadow = true;
  const starMat = new MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.3 });
  const starMesh = new Mesh(starGeometry(), starMat);
  starMesh.position.set(star.x, star.y, 0.48); starMesh.castShadow = true;
  const jointMat = new MeshStandardMaterial({ roughness: 0.95 });
  const joint = new Mesh(new PlaneGeometry(90, 50), jointMat);
  joint.position.z = 0.18; joint.receiveShadow = true;
  for (const m of [glaze, tileMat, starMat]) m.emissive.set('#F4F7FF');
  scene.add(mesh, tile, starMesh, joint);

  /* Light */
  const sun = new DirectionalLight('#FFF8E8');
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 1024);
  Object.assign(sun.shadow.camera, { left: -23, right: 23, top: 12, bottom: -12, near: 1, far: 60 });
  sun.shadow.radius = 3; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  const ambient = new AmbientLight();
  const pool = new PointLight('#FFF8E6', 0, 0, 2);
  scene.add(sun, sun.target, ambient, pool);

  /* Theme colours, blended over 300 ms when the theme changes */
  const letterOrWall = (t: Theme, k: Brick) => {
    const set = cfg.themes[t][k.on ? 'letter' : 'wall'];
    return set[Math.min(Math.floor(k.pick * set.length), set.length - 1)]!;
  };
  let from = theme(), to = from, mix = 1;
  const ca = new Color(), cb = new Color();
  const blend = (a: string, b: string, t: number) => ca.set(a).lerp(cb.set(b), t);
  const paint = () => {
    const A = cfg.themes[from], B = cfg.themes[to], la = LIGHTS[from], lb = LIGHTS[to], l = (x: number, y: number) => x + (y - x) * mix;
    bricks.forEach((k, i) => mesh.setColorAt(i, blend(letterOrWall(from, k), letterOrWall(to, k), mix)));
    mesh.instanceColor!.needsUpdate = true;
    tileMat.color.copy(blend(A.wall[1]!, B.wall[1]!, mix));
    starMat.color.copy(blend(A.star, B.star, mix));
    jointMat.color.copy(blend(la.joint, lb.joint, mix));
    sun.intensity = l(la.sun, lb.sun); pool.intensity = l(la.pool, lb.pool); ambient.intensity = l(la.ambient, lb.ambient);
    ambient.color.copy(blend(la.ambientColor, lb.ambientColor, mix));
    for (const m of [glaze, tileMat, starMat]) m.emissiveIntensity = l(la.sheen, lb.sheen);
  };
  paint();

  /* Motion state. Nothing is drawn unless something is changing. */
  const rest = { sx: REST.x * side, sy: REST.y, px: 9 * side, py: 8, pz: 13 };
  const now = { ...rest }, goal = { ...rest };
  const pointer = { x: 0, y: 0, inside: false };
  let frame = 0, last = 0, visible = true, dead = false, wave = -1, sweep = -1, halfH = 8;
  const samples: number[] = [];

  const step = (time: number) => {
    frame = 0;
    if (dead) return;
    const elapsed = last ? time - last : 16;
    const dt = Math.min(elapsed, 50) / 1000;
    if (last && elapsed < 200) samples.push(elapsed);
    last = time;
    let busy = false;

    if (mix < 1) { mix = Math.min(1, mix + dt / 0.3); if (mix === 1) from = to; paint(); busy = true; }
    if (sweep >= 0) {
      sweep += dt;
      const p = Math.min(sweep / 0.9, 1), e = 1 - (1 - p) ** 3;
      goal.sx = rest.sx * (-1 + 2 * e); goal.px = rest.px * (-1 + 2 * e);
      if (p === 1) sweep = -1;
      busy = true;
    }
    const follow = 1 - Math.exp(-dt * (pointer.inside || sweep >= 0 ? 9 : 5));
    for (const key of Object.keys(now) as (keyof typeof now)[]) {
      const d = goal[key] - now[key];
      if (Math.abs(d) > 0.004) { now[key] += d * follow; busy = true; } else now[key] = goal[key];
    }
    if (wave >= 0) { wave += dt; busy = true; if (wave > 1.6) wave = -1; }
    const ease = 1 - Math.exp(-dt * 14);
    let moved = false;
    bricks.forEach((k, i) => {
      let target = 0;
      if (pointer.inside) {
        const d2 = (k.x - pointer.x) ** 2 + (k.y - pointer.y) ** 2;
        if (d2 < 9) target = 0.18 * Math.exp(-d2 / 2.4);
      }
      if (Math.abs(target - k.push) > 0.0008) { k.push += (target - k.push) * ease; busy = true; } else k.push = target;
      let z = k.base + k.push;
      if (wave >= 0 && k.on) {
        // Letter bricks dip and step forward again, column by column, in reading order.
        const t = (wave - (10 - k.x) * 0.045) / 0.55;
        if (t > 0 && t < 1) z -= Math.sin(t * Math.PI) ** 2 * cfg.raise * 0.95;
      }
      if (Math.abs(z - k.z) > 0.0004) { k.z = z; place(i); moved = true; }
    });
    if (moved) mesh.instanceMatrix.needsUpdate = true;
    render();

    // If frames are slow, draw fewer pixels. If that isn't enough, go back to the still image.
    if (samples.length >= 30) {
      const median = samples.splice(0).sort((a, b) => a - b)[15]!;
      if (median > 24) { if (ratio > 1) { ratio = 1; renderer.setPixelRatio(1); resize(); } else { destroy(); return; } }
    }
    if (busy) wake(); else last = 0;
  };
  const wake = () => { if (!frame && visible && !dead && !document.hidden) frame = requestAnimationFrame(step); };
  const render = () => {
    sun.position.set(now.sx, now.sy, REST.z);
    pool.position.set(now.px, now.py, now.pz);
    renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
  };
  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    const aspect = w / h;
    const across = cfg.frames.desktop.bricksAcross * Math.min(1, aspect / POSTER_ASPECT);
    halfH = across / aspect / 2;
    camera.aspect = aspect;
    camera.fov = (2 * Math.atan(halfH / D) * 180) / Math.PI;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    render();
  };

  const onMove = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    const r = host.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1, ny = 1 - ((e.clientY - r.top) / r.height) * 2;
    pointer.x = nx * halfH * camera.aspect; pointer.y = ny * halfH; pointer.inside = true;
    sweep = -1;
    Object.assign(goal, { sx: nx * 22, sy: 5 + ny * 11, px: pointer.x, py: pointer.y + 1.5, pz: 8.5 });
    wake();
  };
  const onLeave = () => { pointer.inside = false; Object.assign(goal, rest); wake(); };
  const onVisible = () => { last = 0; wake(); };
  const onLost = (e: Event) => { e.preventDefault(); destroy(); };
  const themeWatch = new MutationObserver(() => {
    if (root.dataset.motion === 'reduce') { destroy(); return; }
    if (theme() !== to) { from = mix < 1 ? from : to; to = theme(); mix = 0; wake(); }
  });
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const onReduced = () => { if (reduced.matches) destroy(); };
  const ro = new ResizeObserver(resize);
  const io = new IntersectionObserver((entries) => { visible = entries[0]?.isIntersecting ?? true; last = 0; wake(); });

  function destroy() {
    if (dead) return;
    dead = true;
    cancelAnimationFrame(frame);
    ro.disconnect(); io.disconnect(); themeWatch.disconnect();
    host.removeEventListener('pointermove', onMove); host.removeEventListener('pointerleave', onLeave);
    document.removeEventListener('visibilitychange', onVisible);
    reduced.removeEventListener('change', onReduced);
    canvas.remove();
    for (const g of [box, starMesh.geometry, joint.geometry]) g.dispose();
    for (const m of [glaze, tileMat, starMat, jointMat]) m.dispose();
    bump?.dispose(); mesh.dispose(); renderer.dispose();
  }

  host.append(canvas);
  host.addEventListener('pointermove', onMove);
  host.addEventListener('pointerleave', onLeave);
  document.addEventListener('visibilitychange', onVisible);
  canvas.addEventListener('webglcontextlost', onLost);
  reduced.addEventListener('change', onReduced);
  themeWatch.observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-motion'] });
  resize();
  ro.observe(host); io.observe(host);
  requestAnimationFrame(() => {
    if (dead) return;
    canvas.dataset.ready = '';
    let seen = false;
    try { seen = sessionStorage.getItem('at:wall') === '1'; sessionStorage.setItem('at:wall', '1'); } catch { /* play it */ }
    if (!seen) setTimeout(() => { if (!dead && !pointer.inside) { sweep = 0; } wave = 0; wake(); }, 350);
  });
}
