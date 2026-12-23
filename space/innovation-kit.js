// Building blocks for Innovation Prime: geometry batching, track sweeps, window and street textures, trains.
import * as T from '../vendor/three.min.js';
import { R, LINES, newFrame } from './innovation-layout.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const _c = new T.Color();

// Collects many small shapes into one mesh per material, so a whole city costs a handful of draw calls.
export function createBatch() {
  const kinds = {};
  return {
    add(kind, geo, matrix, color = '#ffffff') {
      const g = geo.index ? geo.toNonIndexed() : geo.clone();
      if (matrix) g.applyMatrix4(matrix);
      const n = g.attributes.position.count, col = new Float32Array(n * 3);
      _c.set(color);
      for (let i = 0; i < n; i++) col.set([_c.r, _c.g, _c.b], i * 3);
      g.setAttribute('color', new T.BufferAttribute(col, 3));
      if (!g.attributes.uv) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2), 2));
      (kinds[kind] = kinds[kind] || []).push(g);
    },
    // Returns { kind: geometry }. Release the pieces once merged.
    merge() {
      const out = {};
      for (const k in kinds) { out[k] = T.mergeGeometries(kinds[k]); kinds[k].forEach((g) => g.dispose()); }
      return out;
    },
  };
}

// Cut a planet-wide geometry (unindexed triangles) into 24 regions, so those out of view or below the horizon can be
// skipped. Each region notes its direction from the planet's centre and how wide an angle it covers.
export function splitRegions(geo) {
  const p = geo.attributes.position.array, cells = new Map(), c = new T.Vector3(), d = new T.Vector3();
  for (let i = 0; i < p.length; i += 9) {
    const x = p[i] + p[i + 3] + p[i + 6], y = p[i + 1] + p[i + 4] + p[i + 7], z = p[i + 2] + p[i + 5] + p[i + 8], ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z);
    const face = ax > ay && ax > az ? 0 : ay > az ? 1 : 2, key = face * 8 + (x > 0 ? 1 : 0) + (y > 0 ? 2 : 0) + (z > 0 ? 4 : 0);
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(i / 9);
  }
  const out = [];
  for (const tris of cells.values()) {
    const g = new T.BufferGeometry();
    for (const name in geo.attributes) {
      const { array, itemSize } = geo.attributes[name], n = itemSize * 3, a = new Float32Array(tris.length * n);
      tris.forEach((t, k) => { for (let e = 0; e < n; e++) a[k * n + e] = array[t * n + e]; });
      g.setAttribute(name, new T.BufferAttribute(a, itemSize));
    }
    const q = g.attributes.position.array, dir = new T.Vector3();
    for (let i = 0; i < q.length; i += 9) dir.add(c.fromArray(q, i).normalize());
    dir.normalize();
    let low = 1;
    for (let i = 0; i < q.length; i += 3) low = Math.min(low, d.fromArray(q, i).normalize().dot(dir));
    g.userData.region = { dir, wide: Math.acos(Math.max(-1, low)) };
    out.push(g);
  }
  geo.dispose();
  return out;
}

// Extrude a cross-section along a railway line from distance a to b, following the curve of the planet.
// profile: [lateral, height above track] points; offset and rise shift it along the way.
const F0 = newFrame();
export function sweep(line, a, b, profile, { closed = true, step = line.step, offset = 0, rise = 0, tile = 40 } = {}) {
  const n = Math.max(1, Math.round((b - a) / step)), m = profile.length, rings = [], pos = [], uv = [];
  for (let i = 0; i <= n; i++) {
    const s = a + ((b - a) * i) / n, f = line.frame(s, F0);
    const o = typeof offset === 'function' ? offset(s) : offset, y = typeof rise === 'function' ? rise(s) : rise;
    rings.push(profile.map(([x, h]) => f.n.clone().multiplyScalar(R + f.h + h + y).addScaledVector(f.side, x + o)));
  }
  const edges = closed ? m : m - 1;
  for (let i = 0; i < n; i++) for (let j = 0; j < edges; j++) {
    const k = (j + 1) % m, p = [rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j]];
    const s0 = (a + ((b - a) * i) / n) / tile, s1 = (a + ((b - a) * (i + 1)) / n) / tile, v0 = j / edges, v1 = (j + 1) / edges;
    for (const q of [0, 1, 2, 0, 2, 3]) { pos.push(p[q].x, p[q].y, p[q].z); uv.push(q > 1 ? s1 : s0, q === 1 || q === 2 ? v1 : v0); }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2));
  g.computeVertexNormals();
  return g;
}
export const box = (x0, x1, y0, y1) => [[x0, y0], [x0, y1], [x1, y1], [x1, y0]];

// Matrix of a point beside a line: x across, y up, z along the track.
export function trackMatrix(line, s, across = 0, up = 0, fromGround = false, out = new T.Matrix4()) {
  const f = line.frame(s, F0);
  out.makeBasis(f.side, f.n, f.t.clone().negate());
  return out.setPosition(f.n.clone().multiplyScalar(R + (fromGround ? 0 : f.h) + up).addScaledVector(f.side, across));
}

export function canvasTexture(w, h, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}

// Lit windows. One tile covers 14 x 44 units of wall; the bottom-left texel stays dark for roofs.
export function windowTexture(rand, colors, density) {
  return canvasTexture(128, 256, (g) => {
    g.fillStyle = '#04070f'; g.fillRect(0, 0, 128, 256);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) {
      if (rand() > density || (y === 15 && x === 0)) continue;
      g.fillStyle = colors[(rand() * colors.length) | 0];
      g.globalAlpha = 0.35 + rand() * 0.65;
      g.fillRect(x * 16 + 3, y * 16 + 4, 10, 8);
    }
  }, true);
}
// Map a wall-sized UV onto a tower so windows keep one size on every building.
export function windowUv(geo, w, h, shift = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo, uv = g.attributes.uv, nrm = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    if (Math.abs(nrm.getY(i)) > 0.6) uv.setXY(i, 0.02, 0.01);
    else uv.setXY(i, Math.round((w / 14) * 8) / 8 * uv.getX(i) + Math.round(shift * 8) / 8, Math.round((h / 44) * 16) / 16 * uv.getY(i) + 1 / 16 * Math.round(shift * 64));
  }
  return g;
}

// ---- trains --------------------------------------------------------------------------------
const CAR = 13.4;
function carGeometry(nose) {
  const body = createBatch(), m = (x, y, z) => new T.Matrix4().makeTranslation(x, y, z);
  const hull = new T.CylinderGeometry(2.05, 2.05, nose ? 9 : 12.6, 10).rotateX(Math.PI / 2);
  hull.scale(1, 1.02, 1);
  body.add('body', hull, m(0, 2.5, nose ? 1.8 : 0), '#dfe9f5');
  body.add('body', new T.BoxGeometry(3.6, 0.8, nose ? 10 : 12), m(0, 0.6, nose ? 1.2 : 0), '#27344d');
  if (nose) {
    body.add('body', new T.CylinderGeometry(0.5, 2.05, 5.4, 10).rotateX(-Math.PI / 2).translate(0, -0.25, 0), m(0, 2.5, -5.4), '#dfe9f5');
    body.add('glow', new T.BoxGeometry(1.7, 0.42, 0.5), m(0, 1.5, -8), '#ffffff');
    body.add('glow', new T.BoxGeometry(2.5, 0.8, 2), m(0, 3.45, -4.6), '#9fefff');
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < (nose ? 4 : 6); i++) body.add('glow', new T.BoxGeometry(0.16, 0.85, 1.3), m(s * 2.02, 2.95, (nose ? -0.9 : -5) + i * 2), '#ffe6b0');
    body.add('glow', new T.BoxGeometry(0.2, 0.2, nose ? 9 : 12.4), m(s * 2, 1.35, nose ? 1.8 : 0), '#54eaff');
  }
  return body.merge();
}

// Trains keep their own distance along a line, ease in and out of stops, and hold back behind the one ahead.
export function createTrains(quality) {
  const trains = [];
  const plan = quality > 0.8 ? { grand: 14, meridian: 8 } : { grand: 8, meridian: 4 };
  for (const l of LINES) {
    if (!l.closed) { trains.push({ line: l, lane: 0, dir: 1, s: l.length * 0.4, v: 0, dwell: 0, left: 0, cars: 4 }); continue; }
    const n = plan[l.name];
    for (let i = 0; i < n; i++) trains.push({ line: l, lane: i % 2 ? -2.7 : 2.7, dir: i % 2 ? -1 : 1, s: ((Math.floor(i / 2) + (i % 2) * 0.35) / Math.ceil(n / 2)) * l.length + 20, v: 0, dwell: 0, left: 0, cars: 5 });
  }
  const TOP = 58, ACC = 9;
  const gap = (t, to) => { const L = t.line.length, d = (to - t.s) * t.dir; return t.line.closed ? ((d % L) + L) % L : d; };
  // `left` is the distance still to run to the next stop. A stop just departed from is a full lap away.
  function pickStop(t) {
    if (!t.line.closed) { t.left = t.dir > 0 ? t.line.length - 34 - t.s : t.s - 34; return; }
    t.left = Math.min(...t.line.stops.map((s) => { const d = gap(t, s); return d < 1 || d > t.line.length - 1 ? t.line.length : d; }));
  }
  trains.forEach(pickStop);
  function step(dt) {
    for (const t of trains) {
      if (t.dwell > 0) {
        t.dwell -= dt;
        if (t.dwell <= 0) { if (!t.line.closed) t.dir *= -1; pickStop(t); }
        continue;
      }
      let room = Infinity;
      for (const o of trains) if (o !== t && o.line === t.line && o.lane === t.lane && t.line.closed) room = Math.min(room, gap(t, o.s) - o.cars * CAR - 30);
      const want = Math.min(TOP, Math.sqrt(2 * ACC * 0.8 * Math.max(0, Math.min(t.left, room))) + (room > 1 ? 0.25 : 0));
      t.v = want > t.v ? Math.min(want, t.v + ACC * dt) : want;
      const move = Math.min(t.v * dt, t.left);
      t.s += move * t.dir;
      t.left -= move;
      if (t.line.closed) t.s = ((t.s % t.line.length) + t.line.length) % t.line.length;
      if (t.left < 0.05) { t.v = 0; t.dwell = 5; }
    }
  }
  const cars = trains.reduce((n, t) => n + t.cars, 0), noses = trains.length * 2;
  const mid = carGeometry(false), end = carGeometry(true), f = newFrame(), m = new T.Matrix4(), z = V(), p = V();
  function view(shadows) {
    const group = new T.Group();
    const body = new T.MeshLambertMaterial({ vertexColors: true }), glow = new T.MeshBasicMaterial({ vertexColors: true });
    const make = (geo, mat, n) => { const i = new T.InstancedMesh(geo, mat, n); i.frustumCulled = false; group.add(i); return i; };
    const M = [make(mid.body, body, cars - noses), make(mid.glow, glow, cars - noses)], E = [make(end.body, body, noses), make(end.glow, glow, noses)];
    if (shadows) M[0].castShadow = E[0].castShadow = true;
    group.userData.place = () => {
      let a = 0, b = 0;
      for (const t of trains) for (let i = 0; i < t.cars; i++) {
        const back = i === t.cars - 1;
        t.line.frame(t.s + ((t.cars - 1) / 2 - i) * CAR * t.dir, f);
        z.copy(f.t).multiplyScalar(-t.dir * (back ? -1 : 1)); // the nose of the last car points backwards
        p.crossVectors(f.n, z);
        m.makeBasis(p, f.n, z);
        m.setPosition(p.copy(f.n).multiplyScalar(R + f.h + 0.9).addScaledVector(f.side, t.lane));
        if (i === 0 || back) { E[0].setMatrixAt(b, m); E[1].setMatrixAt(b++, m); } else { M[0].setMatrixAt(a, m); M[1].setMatrixAt(a++, m); }
      }
      for (const i of [...M, ...E]) i.instanceMatrix.needsUpdate = true;
    };
    group.userData.place();
    return group;
  }
  return { trains, step, view };
}

// A curved ground sheet for a city, painted on canvas: roads, plazas, building plots.
export function groundSheet(site, paint, lift, quality = 1) {
  const S = quality > 0.8 ? 1024 : 512, k = S / (site.radius * 2);
  const make = (lights) => canvasTexture(S, S, (g) => { g.translate(S / 2, S / 2); g.scale(k, k); paint(g, lights); });
  const rings = 8, seg = 56, pos = [], uv = [], idx = [], d = V(), q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), V(0, 1, 0));
  q.copy(site.quat);
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= seg; j++) {
    const r = (i / rings) * site.radius, a = (j / seg) * Math.PI * 2, x = Math.cos(a) * r, zz = Math.sin(a) * r;
    d.set(x ? (x / r) * Math.sin(r / R) : 0, Math.cos(r / R), r ? (zz / r) * Math.sin(r / R) : 0).applyQuaternion(q).multiplyScalar(R + lift);
    pos.push(d.x, d.y, d.z);
    uv.push(0.5 + x / (site.radius * 2), 0.5 - zz / (site.radius * 2));
    if (i < rings && j < seg) { const a0 = i * (seg + 1) + j, b0 = a0 + seg + 1; idx.push(a0, a0 + 1, b0, b0, a0 + 1, b0 + 1); }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const material = new T.MeshLambertMaterial({ map: make(false), emissive: '#ffffff', emissiveMap: make(true), transparent: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  return { geometry: g, material };
}

// Thousands of plain city buildings written straight into one geometry. add() takes the ground point, its three axes
// (all unit vectors) and the building's width, height and depth. Floors have no face.
const FACES = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0]];
export function createBlocks() {
  const pos = [], nrm = [], uv = [], col = [];
  return {
    get count() { return pos.length / 90; },
    add(at, x, y, z, w, h, d, color, shift) {
      _c.set(color);
      for (const [fx, fy, fz] of FACES) {
        // corners run counter-clockwise seen from outside; walls get window coordinates, the roof a plain texel
        const q = fy ? [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]] : fx ? [[fx, 0, fx], [fx, 0, -fx], [fx, 1, -fx], [fx, 1, fx]] : [[-fz, 0, fz], [fz, 0, fz], [fz, 1, fz], [-fz, 1, fz]];
        const side = Math.max(1, Math.round(((fx ? d : w) / 14) * 8)) / 8, tall = Math.max(1, Math.round((h / 44) * 16)) / 16, s = Math.round(shift * 8) / 8, v = Math.round(shift * 13) / 16;
        const t = fy ? Array(4).fill([0.02, 0.01]) : [[s, v], [s + side, v], [s + side, v + tall], [s, v + tall]];
        for (const i of [0, 1, 2, 0, 2, 3]) {
          const a = (q[i][0] * w) / 2, b = q[i][1] * h, c = (q[i][2] * d) / 2;
          pos.push(at.x + x.x * a + y.x * b + z.x * c, at.y + x.y * a + y.y * b + z.y * c, at.z + x.z * a + y.z * b + z.z * c);
          nrm.push(x.x * fx + y.x * fy + z.x * fz, x.y * fx + y.y * fy + z.y * fz, x.z * fx + y.z * fy + z.z * fz);
          uv.push(t[i][0], t[i][1]);
          const k = fy ? 1.25 : 1;
          col.push(_c.r * k, _c.g * k, _c.b * k);
        }
      }
    },
    geometry() {
      const g = new T.BufferGeometry();
      for (const [name, a, n] of [['position', pos, 3], ['normal', nrm, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(name, new T.BufferAttribute(new Float32Array(a), n));
      return g;
    },
  };
}
