/**
 * Point-cloud geometry for the interactive lab.
 *
 * Every shape is sampled into exactly the same number of points, which is what
 * makes morphing between them a straight lerp of two position buffers. Shapes
 * are described declaratively as weighted "emitters" (a segment, a ring, a
 * blob) and the sampler distributes the point budget across them.
 *
 * Each shape corresponds to one capability in content.js — the lab is a 3D
 * index of what the studio builds, not decoration.
 */

/* ---------- deterministic randomness ---------- */

function rng(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- emitters ---------- */

const lerp3 = (a, b, t) => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/** Straight segment between two points. */
const seg = (a, b, w = 1) => ({ w, f: (t) => lerp3(a, b, t) });

/** Closed or open polyline through a list of points. */
const poly = (pts, closed = true, w = 1) => ({
  w,
  f: (t) => {
    const list = closed ? [...pts, pts[0]] : pts;
    const span = list.length - 1;
    const u = Math.min(t, 0.999999) * span;
    const i = Math.floor(u);
    return lerp3(list[i], list[i + 1], u - i);
  },
});

/**
 * Circle of radius r around `c`.
 * `axis` picks the plane: 'y' lies flat (xz), 'z' faces the camera (xy).
 */
const ring = (c, r, axis = 'y', w = 1) => ({
  w,
  f: (t) => {
    const a = t * Math.PI * 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (axis === 'y') return [c[0] + x, c[1], c[2] + y];
    if (axis === 'x') return [c[0], c[1] + x, c[2] + y];
    return [c[0] + x, c[1] + y, c[2]];
  },
});

/** A soft blob of points — used for nodes, which need visual mass. */
const blob = (c, r, w = 1, seed = 1) => {
  const rand = rng(seed * 9176 + 17);
  return {
    w,
    f: () => {
      // Uniform-ish inside a ball.
      const u = rand() * 2 - 1;
      const th = rand() * Math.PI * 2;
      const rr = r * Math.cbrt(rand());
      const s = Math.sqrt(1 - u * u);
      return [c[0] + rr * s * Math.cos(th), c[1] + rr * s * Math.sin(th), c[2] + rr * u];
    },
  };
};

/** Quadratic bezier — used for the arcs between cloud nodes. */
const arc = (a, b, bulge, w = 1) => {
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const len = Math.hypot(mid[0], mid[1], mid[2]) || 1;
  const ctrl = [
    mid[0] * (1 + bulge / len),
    mid[1] * (1 + bulge / len),
    mid[2] * (1 + bulge / len),
  ];
  return {
    w,
    f: (t) => {
      const it = 1 - t;
      return [
        it * it * a[0] + 2 * it * t * ctrl[0] + t * t * b[0],
        it * it * a[1] + 2 * it * t * ctrl[1] + t * t * b[1],
        it * it * a[2] + 2 * it * t * ctrl[2] + t * t * b[2],
      ];
    },
  };
};

/** Rectangle in the xy plane at depth z. */
const rect = (x0, y0, x1, y1, z, w = 1) =>
  poly(
    [
      [x0, y0, z],
      [x1, y0, z],
      [x1, y1, z],
      [x0, y1, z],
    ],
    true,
    w,
  );

/* ---------- sampler ---------- */

function build(emitters, N) {
  const out = new Float32Array(N * 3);
  const total = emitters.reduce((s, e) => s + e.w, 0);

  let i = 0;
  emitters.forEach((e, idx) => {
    const remaining = emitters.length - idx - 1;
    let count = Math.round((N * e.w) / total);
    // Always leave at least one point for each emitter still to come.
    count = Math.max(1, Math.min(count, N - i - remaining));
    for (let k = 0; k < count; k += 1, i += 1) {
      const t = count > 1 ? k / (count - 1) : 0.5;
      const p = e.f(t, k, count);
      out[i * 3] = p[0];
      out[i * 3 + 1] = p[1];
      out[i * 3 + 2] = p[2];
    }
  });

  // Any rounding shortfall is filled by repeating from the start.
  for (let k = 0; i < N; i += 1, k += 1) {
    out[i * 3] = out[(k % Math.max(i, 1)) * 3];
    out[i * 3 + 1] = out[(k % Math.max(i, 1)) * 3 + 1];
    out[i * 3 + 2] = out[(k % Math.max(i, 1)) * 3 + 2];
  }

  // Normalise on the largest single axis rather than the 3D radius. Radius
  // normalisation shrinks flat shapes (a code window's corners are far from the
  // centre while its silhouette is small), leaving them lost in the frame.
  let max = 0;
  for (let k = 0; k < N * 3; k += 1) {
    const d = Math.abs(out[k]);
    if (d > max) max = d;
  }
  const scale = max > 0 ? 1.15 / max : 1;
  for (let k = 0; k < out.length; k += 1) out[k] *= scale;

  return out;
}

/* ---------- shapes ---------- */

/** Web & mobile — a code window with a title bar and ragged lines of code. */
function codeWindow() {
  const e = [];
  const z = 0.09;

  e.push(rect(-1.1, -0.72, 1.1, 0.72, z, 3.2));
  e.push(rect(-1.1, -0.72, 1.1, 0.72, -z, 2.2));
  for (const [x, y] of [
    [-1.1, -0.72],
    [1.1, -0.72],
    [1.1, 0.72],
    [-1.1, 0.72],
  ]) {
    e.push(seg([x, y, z], [x, y, -z], 0.35));
  }

  // Title bar and its three dots.
  e.push(seg([-1.1, 0.44, z], [1.1, 0.44, z], 1.1));
  e.push(blob([-0.94, 0.58, z], 0.045, 0.4, 1));
  e.push(blob([-0.8, 0.58, z], 0.045, 0.4, 2));
  e.push(blob([-0.66, 0.58, z], 0.045, 0.4, 3));

  // Lines of code: varying indent and length reads instantly as source.
  const lines = [
    [0, 1.35], [0.22, 0.85], [0.22, 1.15], [0.44, 0.6],
    [0.44, 0.95], [0.22, 0.7], [0, 1.5], [0.22, 1.0], [0.44, 0.5],
  ];
  lines.forEach(([indent, len], i) => {
    const y = 0.26 - i * 0.115;
    const x0 = -0.95 + indent;
    e.push(seg([x0, y, z], [x0 + len, y, z], 0.85));
  });

  return e;
}

/** AI — a feed-forward network: node clusters wired layer to layer. */
function neuralNet() {
  const e = [];
  const layers = [
    { x: -0.95, n: 3 },
    { x: -0.32, n: 5 },
    { x: 0.32, n: 5 },
    { x: 0.95, n: 3 },
  ];

  const nodes = layers.map((l, li) =>
    Array.from({ length: l.n }, (_, i) => {
      const y = l.n === 1 ? 0 : (i / (l.n - 1) - 0.5) * 1.4;
      const z = Math.sin(i * 1.7 + li) * 0.18;
      return [l.x, y, z];
    }),
  );

  nodes.forEach((layer, li) => {
    layer.forEach((n, i) => e.push(blob(n, 0.062, 0.8, li * 10 + i)));
  });

  for (let li = 0; li < nodes.length - 1; li += 1) {
    for (const a of nodes[li]) {
      for (const b of nodes[li + 1]) e.push(seg(a, b, 0.42));
    }
  }

  return e;
}

/** ERP — stacked modules bolted into one system. */
function stackedBlocks() {
  const e = [];
  const levels = [-0.62, 0, 0.62];
  const half = 0.78;

  levels.forEach((y, i) => {
    const s = half - i * 0.06;
    e.push(
      poly(
        [
          [-s, y, -s],
          [s, y, -s],
          [s, y, s],
          [-s, y, s],
        ],
        true,
        2.4,
      ),
    );
    // Module divisions on each slab.
    e.push(seg([-s, y, 0], [s, y, 0], 0.8));
    e.push(seg([0, y, -s], [0, y, s], 0.8));

    if (i < levels.length - 1) {
      const ns = half - (i + 1) * 0.06;
      for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        e.push(seg([sx * s, y, sz * s], [sx * ns, levels[i + 1], sz * ns], 0.55));
      }
    }
  });

  return e;
}

/** Cloud & DevOps — distributed nodes on a sphere, linked by arcs. */
function cloudMesh() {
  const e = [];
  const R = 1.0;
  const COUNT = 14;
  const golden = Math.PI * (3 - Math.sqrt(5));

  const pts = Array.from({ length: COUNT }, (_, i) => {
    const y = 1 - (i / (COUNT - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const th = golden * i;
    return [Math.cos(th) * r * R, y * R, Math.sin(th) * r * R];
  });

  pts.forEach((p, i) => e.push(blob(p, 0.07, 1.4, i + 5)));

  // Wire each node to its two nearest neighbours — a mesh, not a hairball.
  pts.forEach((p, i) => {
    const near = pts
      .map((q, j) => ({ j, d: Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) }))
      .filter((o) => o.j !== i)
      .sort((a, b) => a.d - b.d)
      .slice(0, 2);
    for (const o of near) e.push(arc(p, pts[o.j], 0.12, 0.5));
  });

  // Latitude rings give the cloud a readable silhouette.
  e.push(ring([0, 0, 0], R, 'y', 1.2));
  e.push(ring([0, 0, 0], R * 0.86, 'z', 1.0));
  e.push(ring([0, 0, 0], R * 0.86, 'x', 1.0));

  return e;
}

/** Data — the classic stacked-cylinder database. */
function database() {
  const e = [];
  const R = 0.72;
  const levels = [-0.62, -0.1, 0.42];

  levels.forEach((y, i) => {
    e.push(ring([0, y, 0], R, 'y', 2.2));
    e.push(ring([0, y + 0.34, 0], R, 'y', i === levels.length - 1 ? 2.2 : 1.2));
    for (let k = 0; k < 10; k += 1) {
      const a = (k / 10) * Math.PI * 2;
      const x = Math.cos(a) * R;
      const z = Math.sin(a) * R;
      e.push(seg([x, y, z], [x, y + 0.34, z], 0.42));
    }
  });

  return e;
}

/** Security — a layered shield with a check. */
function shield() {
  const outline = (s) => [
    [0, 1.02 * s, 0],
    [0.72 * s, 0.62 * s, 0],
    [0.64 * s, -0.28 * s, 0],
    [0, -1.02 * s, 0],
    [-0.64 * s, -0.28 * s, 0],
    [-0.72 * s, 0.62 * s, 0],
  ];

  const e = [poly(outline(1), true, 3.4), poly(outline(0.72), true, 2.2)];

  // Give it a little thickness so rotation reads as a solid object.
  const back = outline(1).map((p) => [p[0], p[1], -0.16]);
  e.push(poly(back, true, 1.6));
  outline(1).forEach((p, i) => e.push(seg(p, back[i], 0.3)));

  e.push(
    poly(
      [
        [-0.3, 0.06, 0.02],
        [-0.06, -0.22, 0.02],
        [0.36, 0.34, 0.02],
      ],
      false,
      1.8,
    ),
  );

  return e;
}

/* ---------- public API ---------- */

/** Ordered to match the capability ids in content.js. */
export const SHAPES = [
  { id: 'web', build: codeWindow },
  { id: 'ai', build: neuralNet },
  { id: 'erp', build: stackedBlocks },
  { id: 'cloud', build: cloudMesh },
  { id: 'data', build: database },
  { id: 'security', build: shield },
];

export const POINTS = 4096;

/** Sample every shape once, up front — ~50 kB per buffer, built in one pass. */
export function buildShapes(n = POINTS) {
  return SHAPES.map((s) => ({ id: s.id, positions: build(s.build(), n) }));
}
