// Messi's two-strand twists, simulated. Each twist is a short chain of points with weight, spring and inertia, so it
// swings when the character turns, streams in flight and bounces on the beat of the aura. A form never swaps the
// hair: it gives the same twists another shape to reach for (hanging, flame, floating, mane) and another rhythm.
//   simulation   CPU, head space, fixed small steps -> one small float texture
//   drawing      one mesh; the vertex shader sweeps a two-strand rope along each chain, the fragment shader adds strands
import * as T from '../vendor/three.min.js';

const N = 12, H = 1 / 120, RAD = Math.PI / 180, TAU = Math.PI * 2;
const HEAD = { x: 0.107, y: 0.141, z: 0.121, up: 0.006 };
const RADIUS = 0.0132;      // half the width of a twist
const SPACING = 0.0225;      // how close two twists lie beside each other
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const damp = (c, t, dt, s) => c + (t - c) * (1 - Math.exp(-dt / s));
const hash = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

// One beat of the aura, from its phase in cycles: a quick rise and a slow fall.
export const beatAt = (phase) => { const f = phase - Math.floor(phase); return f < 0.16 ? smooth(0, 0.16, f) : Math.exp(-(f - 0.16) * 4); };

// ---- layout: the parting grid -----------------------------------------------------------------
// `lat` is the angle away from the middle part, `turn` runs from the forehead (0) over the top (90) to the neck (180).
const ROWS = [{ from: 0, to: 21, boxes: 7 }, { from: 21, to: 42, boxes: 7 }, { from: 42, to: 62, boxes: 6 }, { from: 62, to: 86, boxes: 5 }];
const direction = (lat, turn, s) => new T.Vector3(s * Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.sin(turn * RAD), Math.cos(lat * RAD) * Math.cos(turn * RAD));
const polarOf = (d) => Math.acos(clamp(d.y, -1, 1)) / RAD, azimuthOf = (d) => Math.atan2(Math.abs(d.x), d.z) / RAD;
// How far down the hair grows, by direction: high over the forehead, past the temples, low at the neck.
const hairline = (az) => mix(mix(40, 84, smooth(26, 70, az)), 128, smooth(98, 145, az));
const onScalp = (d, off = 0) => new T.Vector3(d.x * (HEAD.x + off), d.y * (HEAD.y + off) + HEAD.up, d.z * (HEAD.z + off));
for (const r of ROWS) {
  const lat = (r.from + r.to) / 2, inside = [];
  for (let t = 0; t < 230; t++) { const d = direction(lat, t, 1); if (polarOf(d) < hairline(azimuthOf(d))) inside.push(t); }
  r.start = inside[0]; r.end = inside[inside.length - 1];
}

function layout() {
  const list = [];
  const add = (lat, turn, s, extra) => {
    const dir = direction(lat, turn, s), id = list.length;
    list.push({ id, dir, side: s, lat, turn, root: onScalp(dir), seed: hash(id + 1), delay: hash(id + 40), size: 0.92 + hash(id + 80) * 0.16, ...extra });
  };
  for (const s of [-1, 1]) ROWS.forEach((r, row) => {
    for (let i = 0; i < r.boxes; i++) add(mix(r.from, r.to, row ? 0.55 : 0.34) + (hash(i + row * 9 + s) - 0.5) * 4, mix(r.start, r.end, (i + 0.5) / r.boxes) + (hash(i * 3 + row + s) - 0.5) * 4, s, { row, box: i, len: 0.2 + hash(i * 7 + row * 5 + s * 3) * 0.045 - [0, 0.012, 0.03, 0.055][row] + (row === 0 && i === 0 ? 0.012 : 0), extra: false });
  });
  const main = list.length;
  // more of the same at the back, grown only by Super Saiyan 3
  for (const s of [-1, 1]) for (let i = 0; i < 13; i++) add(8 + hash(i + 200) * 62, 100 + (i / 12) * 92, s, { row: 1, box: 9, len: 0.22 + hash(i + 300) * 0.06, extra: true });
  return { list, main };
}

// ---- shapes a form can ask for ----------------------------------------------------------------
const UP = new T.Vector3(0, 1, 0);
const push = (p, pad) => { // keep a point outside the head
  const x = p.x / (HEAD.x + pad), y = (p.y - HEAD.up) / (HEAD.y + pad), z = p.z / (HEAD.z + pad), l = Math.hypot(x, y, z);
  if (l < 1 && l > 1e-4) { p.x /= l; p.y = (p.y - HEAD.up) / l + HEAD.up; p.z /= l; }
};
const lengths = (pts, seg) => { for (let i = 1; i < N; i++) { const d = pts[i].clone().sub(pts[i - 1]); pts[i].copy(pts[i - 1]).addScaledVector(d, seg / (d.length() || 1)); } };
// Twists take up room: spread the ones that would lie inside each other.
function separate(all, wide, rounds, taper = 0) {
  const d = new T.Vector3();
  for (let r = 0; r < rounds; r++) for (let i = 2; i < N; i++) { const gap = wide * (1 - taper * (i / (N - 1)) ** 2); for (let a = 0; a < all.length; a++) for (let b = a + 1; b < all.length; b++) {
    d.copy(all[a][i]).sub(all[b][i]); const l = d.length();
    if (l < gap && l > 1e-5) { d.multiplyScalar(((gap - l) / l) * 0.35); all[a][i].add(d); all[b][i].sub(d); }
  } }
}

// Take the kinks out of a set of guides, roots and direction of growth kept.
function relax(all, rounds) {
  for (let r = 0; r < rounds; r++) for (const p of all) for (let i = 2; i < N; i++) {
    if (i < N - 1) for (const k of ['x', 'y', 'z']) p[i][k] += ((p[i - 1][k] + p[i + 1][k]) / 2 - p[i][k]) * 0.5;
    else for (const k of ['x', 'y', 'z']) p[i][k] += (p[i - 1][k] * 2 - p[i - 2][k] - p[i][k]) * 0.3;
  }
}

// Hanging: let gravity do it once, with the hair combed to either side of the part.
function hanging(list) {
  const all = list.map((t) => {
    // comb: away from the part and down, close to the scalp
    const seg = t.len / (N - 1), front = t.row === 0 && t.box === 0, comb = new T.Vector3(t.side * (front ? 0.6 : mix(1, -0.12 + t.row * 0.06, smooth(95, 150, t.turn))), -0.15, t.dir.z * (t.dir.z > 0 ? 0.35 : 0.8));
    const out = comb.addScaledVector(t.dir, -comb.dot(t.dir)).normalize().addScaledVector(t.dir, front ? 1.8 : [1.3, 0.75, 0.33, 0.33][t.row]).normalize();
    return Array.from({ length: N }, (_, i) => t.root.clone().addScaledVector(out, seg * i));
  });
  for (let k = 0; k < 150; k++) {
    all.forEach((pts, n) => {
      const t = list[n], seg = t.len / (N - 1), pad = 0.0115 + (3 - t.row) * 0.0062, front = t.row === 0 && t.box === 0;
      for (let i = 2; i < N; i++) {
        const p = pts[i];
        p.y -= 0.0021;
        if (p.z > 0.02) { p.x += t.side * (Math.abs(p.x) < (front ? 0.079 : 0.08 + t.box * 0.016) ? 0.0022 : 0); if (!front) p.z -= 0.0007; }
        p.x += (pts[i - 1].x * 2 - pts[i - 2].x - p.x) * 0.06; p.y += (pts[i - 1].y * 2 - pts[i - 2].y - p.y) * 0.06; p.z += (pts[i - 1].z * 2 - pts[i - 2].z - p.z) * 0.06;
        push(p, pad);
      }
      lengths(pts, seg);
    });
    if (k % 6 === 5) separate(all, SPACING, 1);
  }
  all.forEach((pts, n) => lengths(pts, list[n].len / (N - 1)));
  return all;
}

// Flame: twists gather into locks that sweep up and back and curve at the ends.
//   at = where on the head, to = which way it leaves, bend = where it curls, len = relative length
const LOCKS = [
  { at: [0.04, 1, 0.02], to: [0.1, 1, 0.16], bend: [0.16, 0, -0.85], len: 1.28, sides: [1] }, // the tall one over the part
  { at: [0.34, 0.78, 0.54], to: [0.5, 1, 0.44], bend: [-0.62, 0, -1.05], len: 1.02 },
  { at: [0.6, 0.8, -0.05], to: [0.62, 0.9, 0.04], bend: [-0.5, 0.2, -0.6], len: 1.12 },
  { at: [0.92, 0.38, 0.12], to: [1, 0.5, 0.2], bend: [-0.75, 0.85, -0.45], len: 0.94 },
  { at: [0.8, 0.36, -0.48], to: [0.9, 0.56, -0.45], bend: [-0.5, 0.8, -0.3], len: 1.04 },
  { at: [0.28, 0.74, -0.62], to: [0.3, 0.85, -0.6], bend: [-0.14, 0.4, -0.3], len: 1.2 },
  { at: [0.42, 0.02, -0.9], to: [0.55, 0.05, -0.9], bend: [-0.1, 0.95, 0.05], len: 0.94 },
].flatMap((l) => (l.sides || [-1, 1]).map((s) => ({ side: l.sides ? 0 : s, at: new T.Vector3(l.at[0] * s, l.at[1], l.at[2]).normalize(), to: new T.Vector3(l.to[0] * s, l.to[1], l.to[2]).normalize(), bend: new T.Vector3(l.bend[0] * s, l.bend[1], l.bend[2]), len: l.len * (s > 0 ? 1.05 : 0.97) }))).map((l, id) => ({ ...l, id }));
function assignLocks(list) { for (const t of list) t.lock = LOCKS.filter((l) => !l.side || l.side === t.side).reduce((a, b) => (b.at.dot(t.dir) > a.at.dot(t.dir) ? b : a)); }

function flame(list, form) {
  const all = list.map((t) => {
    const l = t.lock, curve = new T.Vector3(Math.cos(l.id * 2.4), 0, Math.sin(l.id * 2.4)), centre = onScalp(l.at), off = t.root.clone().sub(centre), L = t.len * form.len * l.len, to = l.to.clone().lerp(UP, form.up * 0.45).normalize();
    return Array.from({ length: N }, (_, i) => {
      // out of the scalp, then together: wide at the root, full in the middle, one curved tip
      const s = i / (N - 1), leave = Math.exp(-s * 5), part = 1 - 0.3 * smooth(0, 0.35, s) - 0.6 * smooth(0.25, 1, s);
      return centre.clone().addScaledVector(off, part).addScaledVector(to, L * s).addScaledVector(l.bend, L * s * s * (0.8 - form.up * 0.4)).addScaledVector(t.dir, L * 0.4 * s * leave)
        .addScaledVector(curve, L * (0.42 - form.up * 0.22) * s * Math.sin(s * 5.2 + l.id * 1.3)); // an S along the lock, never a straight spike
    });
  });
  separate(all, SPACING * 0.9 * form.thick, 8, 0.86);
  relax(all, 10);
  all.forEach((pts, n) => { for (let i = 1; i < N; i++) push(pts[i], 0.014 * form.thick); lengths(pts, (list[n].len * form.len * list[n].lock.len) / (N - 1)); });
  return all;
}

// Floating: the hanging shape with the weight taken off it; the ends drift up and out.
function floating(list, form, rest) {
  return list.map((t, n) => {
    const pts = rest[n].map((p, i) => { const s = i / (N - 1), o = new T.Vector3(p.x, 0, p.z).normalize(); return p.clone().addScaledVector(o, 0.012 * s + 0.045 * s * s).addScaledVector(UP, 0.016 * s + 0.055 * s ** 3); });
    lengths(pts, (t.len * form.len) / (N - 1));
    return pts;
  });
}

// Mane: up off the forehead, over the crown and all the way down the back.
const maneLength = (turn) => 0.72 + 0.4 * smooth(60, 170, turn);
function mane(list, form) {
  const d = new T.Vector3(), all = list.map((t) => {
    const seg = (t.len * form.len * maneLength(t.turn)) / (N - 1), pts = [t.root.clone()], fan = (t.lat / 86) * t.side;
    for (let i = 1; i < N; i++) {
      const s = i / (N - 1), over = Math.exp(-s * 6) * (1.85 - 0.75 * smooth(90, 180, t.turn)), q = pts[i - 1], wave = s * 7.5 + t.lock.id * 1.7;
      d.set((fan * (0.2 + 0.14 * s) - q.x) * 3 + fan * 0.45 * over + 0.5 * Math.sin(wave) * s, over * 1.9 - (1 - over) * 0.95, Math.max(-1.1, (-0.2 - 0.05 * Math.sin(s * 3) - q.z) * 7) + 0.35 * Math.cos(wave) * s).addScaledVector(t.dir, over * 0.7).normalize();
      const p = q.clone().addScaledVector(d, seg);
      push(p, 0.03); body(p, 0.03);
      pts.push(p);
    }
    return pts;
  });
  separate(all, SPACING * 1.1, 8, 0.5);
  relax(all, 3);
  all.forEach((pts, n) => { for (let i = 1; i < N; i++) { push(pts[i], 0.02); body(pts[i], 0.03); } lengths(pts, (list[n].len * form.len * maneLength(list[n].turn)) / (N - 1)); });
  return all;
}
const body = (p, pad) => { // shoulders and back
  const x = p.x / (0.2 + pad), y = (p.y + 0.5) / (0.32 + pad), z = p.z / (0.145 + pad), l = Math.hypot(x, y, z);
  if (l < 1 && l > 1e-4) { p.x /= l; p.y = (p.y + 0.5) / l - 0.5; p.z /= l; }
};

// ---- geometry ---------------------------------------------------------------------------------
function ropes(list, rings, sides) {
  const lk = [], idx = [];
  for (const t of list) {
    const start = lk.length / 4;
    for (let i = 0; i <= rings; i++) for (let j = 0; j < sides; j++) {
      const a = (j / sides) * TAU, p = start + i * sides + j, q = start + i * sides + ((j + 1) % sides);
      lk.push(Math.cos(a), Math.sin(a), i / rings, t.id);
      if (i < rings) idx.push(p, q, p + sides, q, q + sides, p + sides);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array((lk.length / 4) * 3), 3));
  g.setAttribute('normal', new T.BufferAttribute(new Float32Array((lk.length / 4) * 3), 3));
  g.setAttribute('lk', new T.BufferAttribute(new Float32Array(lk), 4));
  g.setIndex(idx);
  return g;
}

// The scalp under the twists, cut along the hairline. Its map holds the parting grid and the hair combed into each twist.
function scalp() {
  const pos = [], uv = [], idx = [], A = 96, P = 16;
  for (let i = 0; i <= A; i++) for (let j = 0; j <= P; j++) {
    const a = (i / A) * 360, az = a > 180 ? 360 - a : a, s = a > 180 ? -1 : 1, polar = (j / P) * (hairline(az) + 2), sp = Math.sin(polar * RAD);
    const v = onScalp(new T.Vector3(s * sp * Math.sin(az * RAD), Math.cos(polar * RAD), sp * Math.cos(az * RAD)), 0.0042 * (1 - (j / P) ** 6));
    pos.push(v.x, v.y, v.z);
    uv.push(0.5 + (polar / 280) * Math.sin(az * RAD) * s, 0.5 + (polar / 280) * Math.cos(az * RAD));
    if (i < A && j < P) { const p = i * (P + 1) + j; idx.push(p, p + 1, p + P + 1, p + 1, p + P + 2, p + P + 1); }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('suv', new T.BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
function scalpMap(list, main, size) {
  const px = new Uint8Array(size * size * 4), at = new Map();
  for (let i = 0; i < main; i++) { const t = list[i]; at.set(`${t.side}${t.row}${t.box}`, t); }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + 0.5) / size - 0.5, v = (y + 0.5) / size - 0.5, polar = Math.hypot(u, v) * 280, o = (y * size + x) * 4;
    px[o + 3] = 255;
    if (polar > 136) continue;
    const az = Math.atan2(Math.abs(u), v), s = u < 0 ? -1 : 1, sp = Math.sin(polar * RAD), dx = sp * Math.sin(az), dy = Math.cos(polar * RAD), dz = sp * Math.cos(az);
    const lat = Math.asin(clamp(dx)) / RAD; let turn = Math.atan2(dy, dz) / RAD; if (turn < -60) turn += 360;
    const row = Math.max(0, ROWS.findIndex((r) => lat < r.to)), r = ROWS[lat >= 86 ? 3 : row], w = (r.end - r.start) / r.boxes, box = clamp(Math.floor((turn - r.start) / w), 0, r.boxes - 1), c = Math.cos(lat * RAD);
    const t = at.get(`${s}${ROWS.indexOf(r)}${box}`), ex = (turn - r.start - box * w) * c, across = Math.min(box > 0 ? ex : 99, box < r.boxes - 1 ? w * c - ex : 99), along = Math.min(lat - r.from + (r.from ? 0 : -1.1), r.to < 80 ? r.to - lat : 99);
    const ang = Math.atan2((turn - t.turn) * c, lat - t.lat), near = Math.hypot((turn - t.turn) * c, lat - t.lat);
    const fibre = 0.5 + 0.28 * Math.sin(ang * 47 + t.seed * 40 + near * 0.12 + 1.4 * Math.sin(ang * 5 + t.seed * 20)) + 0.22 * Math.sin(ang * 113 + t.seed * 90 - near * 0.2);
    const edge = Math.min(across, along, (hairline(az / RAD) - polar) * 0.55) + (fibre - 0.5) * 1.5;
    px[o] = 255 * smooth(0.25, 1.7, edge) * (0.72 + 0.28 * smooth(0.25, 0.6, fibre + smooth(10, 3, near)));  // hair, or skin showing in the parting
    px[o + 1] = 255 * clamp(0.38 + fibre * 0.62);                // strands
    px[o + 2] = 255 * smooth(9, 2, near);                        // where they gather into the twist
  }
  const m = new T.DataTexture(px, size, size);
  m.minFilter = T.LinearMipmapLinearFilter; m.magFilter = T.LinearFilter; m.generateMipmaps = true; m.anisotropy = 4;
  m.needsUpdate = true;
  return m;
}

const u = (value) => ({ value });
export function createHair({ skin, detail = 1 }) {
  const { list, main } = layout(), count = list.length, rich = detail > 0.8;
  assignLocks(list);
  const rest = hanging(list), rings = rich ? 64 : 40, sides = 8;
  const geometry = ropes(list, rings, sides), perTwist = rings * sides * 6;

  const data = new Float32Array(N * 2 * count * 4), nodes = new T.DataTexture(data, N * 2, count, 1023 /* RGBA */, 1015 /* float */);
  nodes.minFilter = nodes.magFilter = T.NearestFilter;
  const uniforms = { uNodes: u(nodes), uThick: u(1), uTurns: u(7.4), uTip: u(0), uAhead: u(new T.Color('#fff')), uClimb: u(0), uSheen: u(new T.Color('#fff')), uGlow: u(new T.Color('#fff')), uPhase: u(0), uEnergy: u(0), uSkin: u(new T.Color(skin)), uScalp: u(scalpMap(list, main, rich ? 512 : 256)) };

  // ---- simulation ------------------------------------------------------------------------------
  const flat = (all) => { const a = new Float32Array(count * N * 3); all.forEach((pts, n) => pts.forEach((p, i) => a.set([p.x, p.y, p.z], (n * N + i) * 3))); return a; };
  const hang = flat(rest), pos = hang.slice(), old = hang.slice(), want = hang.slice(), goal = hang.slice();
  const ref = list.map((t) => new T.Vector3(0.3, 0.1, 0.95).addScaledVector(t.dir, -t.dir.dot(new T.Vector3(0.3, 0.1, 0.95))).normalize());
  const shapes = new Map(); // guides per form, built when first needed
  function shapeFor(form) {
    if (!shapes.has(form)) shapes.set(form, form.shape === 'flame' ? flat(flame(list, form)) : form.shape === 'mane' ? flat(mane(list, form)) : form.shape === 'float' ? flat(floating(list, form, rest)) : hang);
    return shapes.get(form);
  }
  const now = { rise: 0, len: 1, thick: 1, sway: 0.004, rate: 1.4, bounce: 0, droop: 0, snap: 0, wind: 0, tip: 0 };
  const inv = new T.Matrix4(), rel = new T.Matrix4(), last = new T.Matrix4(), move = new T.Matrix4(), q = new T.Quaternion(), down = new T.Vector3(), wind = new T.Vector3(), jolt = new T.Vector3(), lastVel = new T.Vector3(), v = new T.Vector3(), f = new T.Vector3(), n3 = new T.Vector3();
  let ready = false, clock = 0, left = 0, kick = 0, growing = false;

  const api = {
    uniforms, geometry, scalp: scalp(), nodes: pos, count: main,
    burst(k = 1) { kick = Math.max(kick, k); },
    // Build a form's shape ahead of time, so reaching it never costs a frame.
    prepare(form) { shapeFor(form); },
    /* head: the head object (world matrix up to date) · carrier: where the body is · form: the shape to hold · coming: the form being built up to, if any
       vel: world velocity · speed 0..1 · charge 0..1 · phase: the aura's beat in cycles · still: reduced motion */
    update(dt, { head, carrier, form, coming, vel, speed, charge, phase, still }) {
      const aim = coming && !form.rise ? coming : form, guide = shapeFor(aim);
      const ease = (key, value, s) => { now[key] = damp(now[key], value, dt, s); };
      const surge = coming ? clamp(charge * 1.15) : clamp(charge * 0.5), calm = still ? 0 : 1;
      // while power builds, every beat throws the hair a little higher and it falls back again
      ease('rise', form.rise + (1 - form.rise) * surge * (0.16 + 0.8 * (still ? 0.4 : beatAt(phase))), form.rise ? 0.1 : 0.07);
      ease('len', form.len, form.len > now.len ? 0.3 : 0.18); ease('thick', form.thick, 0.2);
      for (const key of ['sway', 'rate', 'bounce', 'droop', 'snap']) ease(key, coming && key !== 'droop' ? mix(form[key], coming[key], surge) : form[key], 0.25);
      ease('wind', clamp(speed), 0.14); ease('tip', form.tip * now.rise, 0.2);
      clock += dt * now.rate * calm;
      const w = now.wind, blend = 1 - Math.exp(-dt / 0.12);
      for (let i = 0; i < goal.length; i++) goal[i] += (guide[i] - goal[i]) * blend;

      // the head's own movement: twists stay behind, then swing after it
      inv.copy(head.matrixWorld).invert();
      q.setFromRotationMatrix(inv);
      down.set(0, -1, 0).applyQuaternion(q);
      if (vel) { jolt.copy(vel).sub(lastVel).multiplyScalar(-1 / Math.max(dt, 1e-3)); lastVel.copy(vel); const l = jolt.length(); if (l > 26) jolt.multiplyScalar(26 / l); jolt.applyQuaternion(q); wind.copy(vel); if (wind.lengthSq() > 1e-4) wind.normalize().multiplyScalar(-1).applyQuaternion(q); }
      // the pose is measured against the body, so steady flight leaves the hair alone and only turns, bobs and jolts move it
      rel.copy(head.matrixWorld).setPosition(f.setFromMatrixPosition(head.matrixWorld).sub(carrier));
      if (ready) {
        move.copy(rel).invert().multiply(last);
        const e = move.elements, jump = Math.hypot(e[12], e[13], e[14]);
        if (jump < 0.4 && e[0] + e[5] + e[10] > 1.2) for (const a of [pos, old]) for (let i = 0; i < a.length; i += 3) {
          if (i % (N * 3) === 0) continue; // roots stay in the scalp
          const x = a[i], y = a[i + 1], z = a[i + 2], c = 0.85;
          a[i] += (e[0] * x + e[4] * y + e[8] * z + e[12] - x) * c; a[i + 1] += (e[1] * x + e[5] * y + e[9] * z + e[13] - y) * c; a[i + 2] += (e[2] * x + e[6] * y + e[10] * z + e[14] - z) * c;
        }
      }
      last.copy(rel);

      // where each point wants to be this frame: shape + travelling wave + the aura's bounce
      const active = growing || aim.shape === 'mane' ? count : main, bang = coming ? 2 : form.bang, power = 1 + charge * 0.7;
      growing = aim.shape === 'mane' || now.len > 1.9;
      for (let t = 0; t < active; t++) {
        const tw = list[t], front = tw.row === 0 && tw.box === 0 && (tw.side > 0 ? bang > 0 : bang > 1);
        const k = front ? now.rise * 0.16 : smooth(0, 1, now.rise * 1.4 - tw.delay * 0.4), id = tw.lock.id;
        for (let i = 1; i < N; i++) {
          const o = (t * N + i) * 3, s = i / (N - 1), b = still ? 0.35 : beatAt(phase - s * 0.17 - (id % 5) * 0.045 - tw.seed * 0.05);
          const ph = clock - s * 3.4 + id * 1.9 + tw.seed * 0.5, amp = now.sway * (0.15 + 0.85 * s ** 1.3) * (0.7 + power * 0.3) * (1 - w * 0.6);
          let x = mix(hang[o], goal[o], k), y = mix(hang[o + 1], goal[o + 1], k), z = mix(hang[o + 2], goal[o + 2], k);
          const out = Math.hypot(x, z) + 1e-4, lift = (front ? 0.45 : k) * power * s * tw.len * now.len;
          x += amp * (Math.sin(ph) + 0.3 * Math.sin(ph * 2.3 + tw.seed * 2)); z += amp * (Math.cos(ph * 0.83 + id) + 0.28 * Math.sin(ph * 1.9 + tw.seed * 2)); y += amp * 0.5 * Math.sin(ph * 1.31 + id * 2.1);
          y += now.bounce * lift * (b * 1.5 - 0.5);                                     // up on the beat, down between beats
          const open = now.droop * lift * s * (0.42 - b); x += (x / out) * open; z += (z / out) * open;   // and it spreads as it falls
          if (now.snap > 0.01) { const j = now.snap * 0.012 * s * calm; x += j * Math.sin(clock * 9.1 + t * 2.3); y += j * Math.sin(clock * 11.7 + t * 4.1); }
          want[o] = x; want[o + 1] = y; want[o + 2] = z;
        }
      }

      left = Math.min(left + dt, 0.06);
      const soft = 1 / Math.max(1, now.len * 0.62), heavy = 9 * (1 - now.rise * 0.85);
      while (left >= H) { left -= H; step(active, w, soft, heavy, still, clock, phase); }
      kick = Math.max(0, kick - dt * 3.2);
      ready = true;
      write(active);

      uniforms.uThick.value = now.thick; uniforms.uTip.value = now.tip;
      uniforms.uTurns.value = 7.4 * now.len ** 0.6;
      uniforms.uPhase.value = still ? 0.1 : phase;
      geometry.setDrawRange(0, perTwist * active);
    },
  };

  function step(active, w, soft, heavy, still, time, phase) {
    for (let t = 0; t < active; t++) {
      const tw = list[t], seg = (tw.len * now.len * segScale(tw) * (1 + now.bounce * 0.55 * (still ? 0 : beatAt(phase - (tw.lock.id % 5) * 0.045) - 0.35))) / (N - 1), a = t * N * 3;
      for (let i = 1; i < N; i++) {
        const o = a + i * 3, s = i / (N - 1), k = (i === 1 ? 2600 : mix(760, 130, s ** 0.55)) * soft * (1 - 0.72 * w * s), c = Math.exp(-H * (still ? 26 : mix(12, 3.1, s) + w * 2.5));
        const fl = w * 9 * s * Math.sin(time * 6 + phase * 9 - s * 5 + t * 1.7) * (still ? 0 : 1), g = heavy * s, blow = kick * 52 * s;
        for (let j = 0; j < 3; j++) {
          const p = pos[o + j], axis = j === 0 ? down.x : j === 1 ? down.y + 1 : down.z;
          let acc = k * (want[o + j] - p) + axis * g + (j === 0 ? jolt.x : j === 1 ? jolt.y : jolt.z) * s * 1.1 + (j === 0 ? wind.x : j === 1 ? wind.y : wind.z) * w * (10 + 30 * s);
          if (blow > 0) acc += blow * (tw.lock.to.getComponent(j) * 1.1 + (j === 1 ? 0.35 : 0)); // each lock is thrown as one
          if (fl) acc += fl * (j === 0 ? 0.9 : j === 2 ? Math.cos(t) : 0.25);
          pos[o + j] = p + (p - old[o + j]) * c + acc * H * H;
          old[o + j] = p;
        }
      }
      // keep the length, and stay outside the head and shoulders
      for (let i = 1; i < N; i++) {
        const o = a + i * 3; let x = pos[o] - pos[o - 3], y = pos[o + 1] - pos[o - 2], z = pos[o + 2] - pos[o - 1]; const l = seg / (Math.hypot(x, y, z) || 1);
        x = pos[o - 3] + x * l; y = pos[o - 2] + y * l; z = pos[o - 1] + z * l;
        if (i > 1) {
          const pad = 0.01 + (3 - tw.row) * 0.0055, ex = x / (HEAD.x + pad), ey = (y - HEAD.up) / (HEAD.y + pad), ez = z / (HEAD.z + pad), e = ex * ex + ey * ey + ez * ez;
          if (e < 1 && e > 1e-6) { const r = 1 / Math.sqrt(e); x *= r; y = (y - HEAD.up) * r + HEAD.up; z *= r; }
          if (now.len > 1.6) { v.set(x, y, z); body(v, 0.022); x = v.x; y = v.y; z = v.z; }
        }
        pos[o] = x; pos[o + 1] = y; pos[o + 2] = z;
      }
    }
  }
  const segScale = (tw) => mix(1, now.len > 1.9 ? maneLength(tw.turn) : tw.lock.len, clamp(now.rise));

  // Points and a frame that does not spin along the chain, for the vertex shader.
  function write(active) {
    for (let t = 0; t < active; t++) {
      n3.copy(ref[t]);
      for (let i = 0; i < N; i++) {
        const o = (t * N + i) * 3, d = (t * N + i) * 8, a = i < N - 1 ? o + 3 : o, b = i > 0 ? o - 3 : o;
        f.set(pos[a] - pos[b], pos[a + 1] - pos[b + 1], pos[a + 2] - pos[b + 2]).normalize();
        n3.addScaledVector(f, -n3.dot(f)).normalize();
        data[d] = pos[o]; data[d + 1] = pos[o + 1]; data[d + 2] = pos[o + 2]; data[d + 3] = list[t].seed;
        data[d + 4] = n3.x; data[d + 5] = n3.y; data[d + 6] = n3.z; data[d + 7] = list[t].size;
      }
    }
    nodes.needsUpdate = true;
  }
  write(count);
  geometry.setDrawRange(0, perTwist * main);

  // ---- shading ---------------------------------------------------------------------------------
  const LOBE = 0.375, STRAND = 0.625; // the two strands: centre offset and radius, as parts of the twist's radius
  api.shadeTwists = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = `attribute vec4 lk; varying vec4 vTw; varying vec3 vE1, vE2, vAx; varying float vSeed;
      uniform highp sampler2D uNodes; uniform float uThick, uTurns, uTip;
      vec4 node(int i, int k){ return texelFetch(uNodes, ivec2(clamp(i, 0, ${N - 1}) * 2 + k, int(lk.w + .5)), 0); }
` + s.vertexShader.replace('#include <beginnormal_vertex>', `
        float t = lk.z, curl = .9, tc = min(t, curl), at = tc * ${(N - 1).toFixed(1)}; int i0 = min(int(at), ${N - 2}); float k = at - float(i0);
        vec4 a1 = node(i0, 0); vec3 a0 = node(i0 - 1, 0).xyz, a2 = node(i0 + 1, 0).xyz, a3 = node(i0 + 2, 0).xyz;
        if (i0 == 0) a0 = a1.xyz * 2. - a2;
        vec3 c1 = (a2 - a0) * .5, c2 = a0 - 2.5 * a1.xyz + 2. * a2 - .5 * a3, c3 = (a3 - a0) * .5 + 1.5 * (a1.xyz - a2);
        vec3 P = a1.xyz + k * (c1 + k * (c2 + k * c3)), F = normalize(c1 + k * (2. * c2 + 3. * k * c3) + vec3(1e-6)); vec4 n0 = node(i0, 1);
        vec3 A = mix(n0.xyz, node(i0 + 1, 1).xyz, k); A = normalize(A - F * dot(A, F)); vec3 B = cross(F, A);
        float seg = length(a2 - a1.xyz), R = ${RADIUS} * uThick * n0.w;
        // the ends are curled over into a small knot
        if (t > curl) { float ph = (t - curl) / (1. - curl) * mix(4.7, .7, uTip), cr = R * (mix(.5, 1.3, uTip) + .3 * a1.w), ca = a1.w * 6.283; vec3 D = A * cos(ca) + B * sin(ca), S = cross(F, D); P += cr * (F * sin(ph) + D * (1. - cos(ph))); vec3 F2 = F * cos(ph) + D * sin(ph), D2 = D * cos(ph) - F * sin(ph); A = D2 * cos(ca) - S * sin(ca); F = F2; B = cross(F, A); }
        float turn = (tc + (t - tc) * .7) * uTurns * 6.2832 + a1.w * 6.2832, thin = mix(mix(1., .7, smoothstep(.55, 1., t)), 1. - .62 * smoothstep(.35, 1., t), uTip) * sqrt(max(1. - pow(max(t - .9, 0.) * 10., 3.), 0.)) * (1. + .55 * pow(max(1. - t * 11., 0.), 2.)) * sqrt(max(1. - pow(max(1. - t * 20., 0.), 3.), 0.));
        R *= thin * (.96 + .07 * sin(t * 23. + a1.w * 40.));
        vec3 e1 = A * cos(turn) + B * sin(turn), e2 = B * cos(turn) - A * sin(turn);
        float rr = ${LOBE} * abs(lk.x) + sqrt(${(STRAND * STRAND).toFixed(5)} - ${(LOBE * LOBE).toFixed(5)} * lk.y * lk.y);
        vec3 objectNormal = normalize(e1 * lk.x + e2 * lk.y);
        vTw = vec4(lk.xy * rr, t, uTurns * 6.2832 * ${LOBE} * R / max(seg * ${(N - 1).toFixed(1)}, .01)); vSeed = a1.w;
        vE1 = normalMatrix * e1; vE2 = normalMatrix * e2; vAx = normalMatrix * F;`)
      .replace('#include <begin_vertex>', 'vec3 transformed = P + objectNormal * rr * R;');
    s.fragmentShader = `varying vec4 vTw; varying vec3 vE1, vE2, vAx; varying float vSeed; uniform vec3 uAhead, uSheen, uGlow; uniform float uClimb, uPhase, uEnergy, uTurns; vec3 hairT, hairN; float hairF, hairG, hairFar;
      float hairNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec4 h = fract(sin(vec4(dot(i, vec2(12.99, 78.23)), dot(i + vec2(1., 0.), vec2(12.99, 78.23)), dot(i + vec2(0., 1.), vec2(12.99, 78.23)), dot(i + 1., vec2(12.99, 78.23)))) * 43758.5); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        // which of the two strands this is, and where on it
        float side = vTw.x < 0. ? -1. : 1.; vec2 q = vec2(vTw.x - side * ${LOBE}, vTw.y); vec3 E1 = normalize(vE1), E2 = normalize(vE2), Ax = normalize(vAx);
        hairT = normalize(Ax + E2 * side * vTw.w); hairN = E1 * q.x + E2 * q.y; hairN = normalize(hairN - hairT * dot(hairN, hairT));
        float round = atan(q.y, q.x * side), fine = hairNoise(vec2(round * 9. + side * 7. + vSeed * 50., vTw.z * 22. + side * 3.)), finer = hairNoise(vec2(round * 21. + vSeed * 90., vTw.z * 40.));
        // from far away the strands are finer than a pixel: settle on their average instead of sparkling
        hairFar = smoothstep(.22, 1.1, length(vec2(dFdx(vTw.z), dFdy(vTw.z))) * uTurns * 2.);
        hairF = mix(fine * .6 + finer * .4, .5, hairFar);
        hairG = mix(smoothstep(.02, .5, abs(vTw.x)), .74, hairFar);                      // dark in the groove between the strands
        hairN = normalize(hairN + normalize(cross(hairT, hairN)) * (hairF - .5) * .7);
        hairN = normalize(mix(hairN, normalize(E1 * vTw.x + E2 * vTw.y), hairFar)); hairT = normalize(mix(hairT, Ax, hairFar));
        float climb = smoothstep(0., .3, uClimb * 1.35 - vTw.z + (hairF - .5) * .25);
        diffuseColor.rgb = mix(diffuseColor.rgb, uAhead, climb) * mix(.2, 1., hairG) * (.62 + .62 * hairF) * mix(.6, 1.06, smoothstep(0., .22, vTw.z)) * (.88 + .24 * vSeed);`)
      .replace('#include <normal_fragment_maps>', 'normal = hairN;')
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance = mix(totalEmissiveRadiance, uAhead * .42, climb) * mix(.35, 1., hairG) * (.7 + .5 * hairF);
        // each beat of the aura runs through the hair from root to tip
        float bf = fract(uPhase - vTw.z * .4 - vSeed * .08), beat = bf < .16 ? bf / .16 : exp(-(bf - .16) * 5.); totalEmissiveRadiance += uGlow * uEnergy * beat * (.25 + .75 * hairG) * (.5 + .7 * hairF);`)
      .replace('uRim * rimK * uRimAmt', 'uRim * rimK * uRimAmt * mix(.5, .06, hairFar)')
      .replace('#include <opaque_fragment>', `
        #if NUM_DIR_LIGHTS > 0
        { vec3 hV = normalize(vViewPosition), hH = normalize(directionalLights[0].direction + hV); float th = dot(hairT, hH + hairN * (hairF - .5) * .35), sh = sqrt(max(1. - th * th, 0.)), face = smoothstep(-.1, .5, dot(hairN, hV)) * smoothstep(-.25, .35, dot(hairN, directionalLights[0].direction));
          outgoingLight += uSheen * directionalLights[0].color * (pow(sh, 90.) * .32 * (1. - hairFar) + pow(sh, 18.) * .05 * (1. - hairFar * .7)) * face * hairG * (.35 + .9 * hairF); }
        #endif
        #include <opaque_fragment>`);
  };
  api.shadeScalp = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = 'attribute vec2 suv; varying vec2 vSuv;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSuv = suv;');
    s.fragmentShader = 'varying vec2 vSuv; uniform sampler2D uScalp; uniform vec3 uSkin, uAhead; uniform float uClimb;\n' + s.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 sm = texture2D(uScalp, vSuv).rgb; float grown = smoothstep(0., .3, uClimb * 1.35); float shaded = mix(1., .42, smoothstep(24., 78., length(vSuv - .5) * 280. - 30. * max(vSuv.y - .5, 0.) * 4.)); diffuseColor.rgb = mix(uSkin * (.8 + .25 * sm.g) * shaded, mix(diffuseColor.rgb, uAhead, grown) * (.35 + .75 * sm.g) * mix(1., .55, sm.b), sm.r);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = mix(totalEmissiveRadiance, uAhead * .3, grown) * sm.r * sm.g;');
  };
  return api;
}
