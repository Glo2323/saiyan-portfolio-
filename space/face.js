// The pilot's face, sculpted to look like Messi. Everything is measured in widths of the face (W) from the point between the
// eyes, so the proportions can be read against a portrait: wide-set almond eyes, soft straight brows, a rounded nose, a broad
// smile and a gently tapering jaw. The head is one surface with painted shading; eyes, lids, brows and mouth are separate so
// they can blink, look around, frown and shout.
import * as T from '../vendor/three.min.js';

const W = 0.1925, EYE_Y = 0.0085, EYE_Z = 0.083, TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const mix = (a, b, k) => a + (b - a) * k;
const damp = (c, t, dt, s) => c + (t - c) * (1 - Math.exp(-dt / s));
const at = (x, y, z) => [x * W, EYE_Y + y * W, EYE_Z + z * W];

// A smooth curve through [position, value] pairs in rising order.
function curve(p) {
  const slope = (i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); };
  return (x) => {
    let i = 0; while (i < p.length - 2 && p[i + 1][0] < x) i++;
    const h = p[i + 1][0] - p[i][0], k = clamp((x - p[i][0]) / h), k2 = k * k, k3 = k2 * k;
    return p[i][1] * (2 * k3 - 3 * k2 + 1) + slope(i) * h * (k3 - 2 * k2 + k) + p[i + 1][1] * (3 * k2 - 2 * k3) + slope(i + 1) * h * (k3 - k2);
  };
}

// ---- the head: a cross-section for every height ------------------------------------------------
const halfWidth = curve([[-0.8, 0.07], [-0.79, 0.135], [-0.768, 0.21], [-0.735, 0.272], [-0.695, 0.326], [-0.64, 0.374], [-0.57, 0.415], [-0.47, 0.455], [-0.35, 0.485], [-0.23, 0.503], [-0.12, 0.507], [0, 0.507], [0.12, 0.5], [0.25, 0.482], [0.38, 0.446], [0.5, 0.385], [0.6, 0.29], [0.67, 0.19], [0.705, 0.1], [0.719, 0]]);
const widest = curve([[-0.8, 0.02], [-0.765, 0], [-0.735, -0.04], [-0.695, -0.09], [-0.64, -0.16], [-0.57, -0.245], [-0.47, -0.326], [-0.35, -0.385], [-0.12, -0.42], [0.1, -0.42], [0.4, -0.43], [0.719, -0.5]]);   // how far forward that width lies
const front = curve([[-0.8, 0.075], [-0.785, 0.108], [-0.765, 0.13], [-0.725, 0.15], [-0.67, 0.147], [-0.618, 0.14], [-0.57, 0.15], [-0.5, 0.158], [-0.43, 0.168], [-0.33, 0.172], [-0.25, 0.14], [-0.15, 0.115], [-0.05, 0.11], [0.03, 0.12], [0.1, 0.138], [0.18, 0.147], [0.28, 0.122], [0.38, 0.08], [0.5, 0.0], [0.6, -0.11], [0.67, -0.24], [0.705, -0.36], [0.719, -0.5]]);
const back = curve([[-0.8, 0.0], [-0.735, -0.1], [-0.64, -0.3], [-0.5, -0.62], [-0.35, -0.86], [-0.2, -0.98], [0, -1.04], [0.2, -1.05], [0.4, -0.98], [0.55, -0.85], [0.65, -0.71], [0.705, -0.6], [0.719, -0.5]]);

// What the front of the face adds to that cross-section: [x, y, depth], left and right alike.
const SCULPT = [
  [0, 0.28, 0.12], [0.13, 0.28, 0.107], [0.25, 0.28, 0.072], [0.345, 0.26, 0.012], [0.42, 0.22, -0.06], [0.47, 0.13, -0.2],
  [0, 0.18, 0.148], [0.13, 0.185, 0.143], [0.24, 0.19, 0.12], [0.34, 0.185, 0.07], [0.43, 0.14, -0.02],            // brow bone
  [0, 0.1, 0.144], [0, 0.02, 0.146], [0.055, 0.02, 0.112], [0.11, 0.07, 0.082], [0.1, -0.015, 0.05], [0.2, 0.09, 0.062], [0.31, 0.09, 0.03], // bridge and sockets
  [0.41, 0, -0.055], [0.43, -0.075, -0.062], [0.35, -0.1, 0.03], [0.27, -0.105, 0.052], [0.2, -0.095, 0.058], [0.15, -0.08, 0.072],
  [0.465, -0.2, -0.09], [0.385, -0.215, 0.044], [0.28, -0.17, 0.084], [0.195, -0.15, 0.09],                        // cheeks
  [0.32, -0.29, 0.094], [0.22, -0.28, 0.104], [0.45, -0.31, -0.09], [0.41, -0.33, 0.0], [0.355, -0.37, 0.05], [0.265, -0.36, 0.092],
  [0.44, -0.4, -0.115], [0.4, -0.45, -0.07], [0.35, -0.5, -0.01], [0.27, -0.47, 0.05], [0.36, -0.58, -0.09], [0.29, -0.58, 0.004],
  [0, -0.33, 0.2], [0.09, -0.33, 0.185], [0.17, -0.34, 0.135], [0.235, -0.61, 0.045], [0.13, -0.61, 0.112], [0, -0.625, 0.138], [0, -0.7, 0.152], [0.1, -0.71, 0.138], [0.18, -0.69, 0.088], [0, -0.765, 0.13],
];
const bump = (x, y, cx, cy, sx, sy) => Math.exp(-(((x - cx) / sx) ** 2) - ((y - cy) / sy) ** 2);
const sectionZ = (x, y) => { const w = Math.max(halfWidth(y), 1e-4), c = widest(y), k = clamp(Math.abs(x) / w); return c + (front(y) - c) * Math.sqrt(1 - k * k); };
const relief = (() => { // fits the points above with one smooth surface
  const n = SCULPT.length, near = (d2) => Math.exp(-d2 / 0.022) + 0.55 * Math.exp(-d2 / 0.09);
  const K = (p, x, y) => near((p[0] - x) ** 2 + (p[1] - y) ** 2) + near((p[0] + x) ** 2 + (p[1] - y) ** 2);
  const A = SCULPT.map((p, i) => [...SCULPT.map((q, j) => K(q, p[0], p[1]) + (i === j ? 0.02 : 0)), p[2] - sectionZ(p[0], p[1])]);
  for (let i = 0; i < n; i++) {
    let m = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[m][i])) m = r;
    [A[i], A[m]] = [A[m], A[i]];
    for (let r = 0; r < n; r++) if (r !== i) { const f = A[r][i] / A[i][i]; if (f) for (let c = i; c <= n; c++) A[r][c] -= f * A[i][c]; }
  }
  const w = A.map((r, i) => r[n] / r[i]);
  return (x, y) => { let d = 0; for (let i = 0; i < n; i++) d += w[i] * K(SCULPT[i], x, y); return d * smooth(0.5, 0.43, Math.abs(x)) * smooth(0.42, 0.3, y); };
})();
function nose(x, y) {
  const a = Math.abs(x), k = smooth(0.06, -0.2, y), under = smooth(-0.305, -0.272, y);
  let d = mix(0.02, 0.15, k) * Math.exp(-((a / mix(0.05, 0.072, k)) ** 2)) * under * smooth(0.12, 0.0, y);     // bridge
  d += 0.055 * bump(x, y, 0, -0.24, 0.088, 0.056) * under;                                                      // round tip
  d += 0.088 * bump(a, y, 0.1, -0.243, 0.044, 0.044) * smooth(-0.305, -0.272, y);                              // wings
  d -= 0.026 * bump(a, y, 0.172, -0.232, 0.02, 0.05);                                                           // the crease beside them
  return d;
}
// Depth of the finished face at a point, without the mouth and eyes.
export const faceZ = (x, y) => sectionZ(x, y) + relief(x, y) + nose(x, y);

// ---- painted shading: multiplies the skin colour ------------------------------------------------
function paint(x, y, z, out) {
  const a = Math.abs(x), low = smooth(-0.55, -0.8, y) * 0.3;
  let v = 1 + 0.1 * bump(x, y, 0, 0.32, 0.26, 0.16) + 0.07 * bump(x, y, 0, -0.05, 0.035, 0.12) + 0.16 * bump(x, y, 0, -0.215, 0.038, 0.034) + 0.08 * bump(a, y, 0.31, -0.19, 0.1, 0.07) + 0.05 * bump(x, y, 0, -0.71, 0.1, 0.045);
  v -= 0.24 * smooth(0.36, 0.52, a) + low;                                                                       // sides and under the jaw
  v -= 0.15 * bump(a, y, 0.13, 0.05, 0.05, 0.06) + 0.13 * bump(a, y, 0.26, 0.085, 0.12, 0.035) + 0.12 * bump(a, y, 0.25, -0.075, 0.1, 0.02); // sockets
  v -= 0.09 * bump(a, y, 0.095, -0.1, 0.035, 0.09) + 0.13 * bump(a, y, 0.058, -0.245, 0.016, 0.035) + 0.26 * bump(a, y, 0.176 - 0.35 * (y + 0.235) ** 2 * 8, -0.232, 0.017, 0.048) + 0.32 * bump(x, y, 0, -0.312, 0.13, 0.024); // beside and under the nose
  v -= 0.1 * bump(x, y, 0, -0.34, 0.018, 0.03);                                                                  // groove above the lip
  const fold = 0.2 + (y < -0.22 ? (-0.22 - y) * 0.52 : 0); v -= 0.11 * Math.exp(-(((a - fold) / 0.024) ** 2)) * smooth(-0.22, -0.3, y) * smooth(-0.5, -0.4, y); // smile lines
  v -= 0.1 * bump(a, y, 0.262, -0.45, 0.032, 0.035) + 0.26 * bump(x, y, 0, -0.622, 0.13, 0.022) + 0.07 * bump(a, y, 0.39, -0.42, 0.08, 0.1);
  v = mix(1, v, smooth(0.5, 0.4, y));                                                                            // meets the scalp without an edge
  const warm = 0.05 * bump(a, y, 0.31, -0.24, 0.14, 0.1) + 0.04 * bump(x, y, 0, -0.23, 0.1, 0.06), dark = clamp(1 - v);
  out.push(clamp(v + warm, 0.2, 1.3), clamp(v - dark * 0.1, 0.18, 1.3), clamp(v - dark * 0.16, 0.16, 1.3));
}

// Mouth outlines, from the middle (0) to a corner (1).
const OUTER_UP = curve([[0, -0.384], [0.28, -0.374], [0.55, -0.39], [0.78, -0.417], [1, -0.447]]), INNER_UP = curve([[0, -0.428], [0.35, -0.426], [0.7, -0.434], [0.9, -0.443], [1, -0.449]]);
const INNER_LOW = curve([[0, -0.506], [0.35, -0.499], [0.65, -0.48], [0.85, -0.461], [1, -0.451]]), OUTER_LOW = curve([[0, -0.586], [0.3, -0.576], [0.55, -0.546], [0.78, -0.498], [1, -0.453]]);

export function createFace({ config: c, toon, soft, detail = 1 }) {
  const group = new T.Group(), fine = (n) => Math.round(n * (0.65 + 0.35 * Math.min(1, detail)));
  const mesh = (parent, geo, material, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, material); m.position.set(x, y, z); parent.add(m); return m; };
  const grid = (rows, { color, uv, closed } = {}) => {
    const g = new T.BufferGeometry(), n = rows[0].length, idx = [];
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n - 1; j++) { const p = i * n + j; idx.push(p, p + 1, p + n, p + 1, p + n + 1, p + n); }
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(rows.flat(2)), 3));
    if (color) g.setAttribute('color', new T.BufferAttribute(new Float32Array(color), 3));
    if (uv) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(rows.flatMap((r, i) => r.flatMap((_, j) => [j / (n - 1), i / (rows.length - 1)]))), 2));
    g.setIndex(idx); g.computeVertexNormals();
    if (closed) { const N = g.attributes.normal; for (let i = 0; i < rows.length; i++) { const p = i * n, q = p + n - 1, x = N.getX(p) + N.getX(q), y = N.getY(p) + N.getY(q), z = N.getZ(p) + N.getZ(q), l = Math.hypot(x, y, z) || 1; N.setXYZ(p, x / l, y / l, z / l); N.setXYZ(q, x / l, y / l, z / l); } }
    return g;
  };
  const picture = (w, h, draw) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return t; };

  const mat = {
    skin: toon(c.skinHighlight, { gradientMap: soft, vertexColors: true }, 'skin'), lid: toon(c.skinHighlight, { gradientMap: soft, vertexColors: true, side: T.DoubleSide }, 'skin'),
    lip: toon('#ffffff', { gradientMap: soft, vertexColors: true, side: T.DoubleSide }, 'skin'), inner: new T.MeshBasicMaterial({ color: '#2a0f10', side: T.DoubleSide }),
    lash: new T.MeshBasicMaterial({ color: '#160c09' }), glint: new T.MeshBasicMaterial({ color: '#ffffff' }), nostril: new T.MeshBasicMaterial({ color: '#2b1610' }),
  };

  // ---- head --------------------------------------------------------------------------------------
  // rows are closest together between the brows and the chin, columns at the front
  const ROWS = fine(104), COLS = fine(112), rows = [], color = [], around = [];
  const heights = (() => { // spend rows where the features are
    const weight = (y) => 0.4 + 1.3 * smooth(-0.68, -0.6, y) * smooth(0.3, 0.12, y) + 1.2 * smooth(-0.7, -0.79, y) + 0.8 * smooth(0.6, 0.71, y), out = [0.719]; let sum = 0; const M = 900, acc = [0];
    for (let i = 0; i < M; i++) acc.push(sum += weight(0.719 - (i + 0.5) / M * 1.519));
    for (let r = 1; r < ROWS; r++) { const want = (r / ROWS) * sum; let i = 0; while (acc[i + 1] < want) i++; out.push(0.719 - ((i + (want - acc[i]) / (acc[i + 1] - acc[i])) / M) * 1.519); }
    return [...out, -0.8];
  })();
  const ring = (y, scale = 1, lift = 0) => rows.push(Array.from({ length: COLS + 1 }, (_, j) => {
    const u = 1 - (j / COLS) * 2, t = u * 0.45 + u * u * u * 0.55, a = t * Math.PI, w = halfWidth(y), mid = widest(y); // a = 0 is the middle of the face
    let x = Math.sin(a) * w, z = Math.cos(a) >= 0 ? sectionZ(x, y) + relief(x, y) + nose(x, y) : mid + (mid - back(y)) * Math.cos(a);
    const b = Math.abs(x);
    if (Math.cos(a) >= 0) {
      z -= 0.05 * Math.exp(-(((b - 0.262) / 0.12) ** 4) - ((y - 0.005) / 0.062) ** 4);                          // room for the eyes
      if (scale === 1 && b < 0.25 && y < -0.35 && y > -0.74) around.push([(rows.length * (COLS + 1) + j) * 3 + 2, b, y, z]); // the mouth makes its own room
    }
    if (Math.cos(a) >= 0) paint(x, y, z, color); else { const v = 0.64 - 0.3 * smooth(-0.45, -0.8, y); color.push(v, v * 0.96, v * 0.94); }
    x *= scale; z = mix(mix(-0.2, mid, 0.4), z, scale);
    return at(x, y + lift, z);
  }));
  heights.forEach((y) => ring(y));
  for (const [scale, lift] of [[0.86, -0.004], [0.62, 0.004], [0.3, 0.03], [0.02, 0.05]]) ring(-0.8, scale, lift); // under the chin
  const skull = mesh(group, grid(rows, { color, closed: true }), mat.skin), head = skull.geometry.attributes.position;
  skull.castShadow = true;

  // ---- nostrils and ears -------------------------------------------------------------------------
  const ball = new T.SphereGeometry(1, 14, 10), put = new T.Object3D();
  // a copy of a shape, moved into place, so that alike pieces can be drawn as one
  const placed = (geo, [x, y, z], [sx, sy, sz] = [1, 1, 1], [rx, ry, rz] = [0, 0, 0]) => { put.position.set(x, y, z); put.scale.set(sx, sy, sz); put.rotation.set(rx, ry, rz); put.updateMatrix(); return geo.clone().applyMatrix4(put.matrix); };
  const nostrils = [], ears = [];
  for (const s of [-1, 1]) {
    nostrils.push(placed(ball, at(s * 0.062, -0.29, 0.222), [0.0062, 0.0026, 0.0052], [0.5, 0, s * 0.3]));
    // ear: a shallow dish with a rolled rim and a lobe
    const er = [], ec = [];
    for (let i = 0; i <= 11; i++) er.push(Array.from({ length: 25 }, (_, j) => {
      const r = i / 11, t = (j / 24) * TAU, low = smooth(0.2, 1, -Math.sin(t)), wide = 0.105 * (1 - 0.32 * low), tall = 0.17;
      const rim = Math.exp(-(((r - 0.86) / 0.1) ** 2)) * (1 - 0.75 * low), fold = Math.exp(-(((r - 0.56) / 0.1) ** 2)) * 0.55 * smooth(-0.6, 0.4, Math.cos(t - 2.6)), dish = Math.exp(-((r / 0.36) ** 2));
      const h = 0.03 + 0.03 * rim + 0.022 * fold - 0.035 * dish - 0.05 * smooth(0.92, 1, r), v = 0.86 + 0.1 * rim - 0.4 * dish - 0.2 * Math.exp(-(((r - 0.71) / 0.05) ** 2)) * (1 - low);
      ec.push(v, v * 0.96, v * 0.93);
      return [s * h * W, Math.sin(t) * tall * r * W, Math.cos(t) * wide * r * W * (1 + 0.15 * Math.sin(t))];
    }));
    ears.push(placed(grid(er, { color: ec }), at(s * 0.497, -0.13, -0.5), [1, 1, 1], [-0.12, s * -0.2, 0]));
  }
  mesh(group, T.mergeGeometries(nostrils), mat.nostril);
  mesh(group, T.mergeGeometries(ears), mat.lid).castShadow = true;

  // ---- eyes --------------------------------------------------------------------------------------
  const R = 0.0222, FLAT = 0.62;
  const irisMap = picture(128, 128, (g, w) => {
    const h = w / 2; g.fillStyle = '#5a5a5a'; g.fillRect(0, 0, w, w);
    const d = g.createRadialGradient(h, h, h * 0.2, h, h, h); d.addColorStop(0, '#d8d8d8'); d.addColorStop(0.55, '#ffffff'); d.addColorStop(0.8, '#a8a8a8'); d.addColorStop(0.95, '#2c2c2c'); d.addColorStop(1, '#1a1a1a'); g.fillStyle = d; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 90; i++) { const a = (i / 90) * TAU + Math.sin(i * 7) * 0.03, r0 = h * (0.36 + 0.08 * Math.sin(i * 3.1)), r1 = h * (0.68 + 0.14 * Math.sin(i * 5.7)); g.strokeStyle = i % 3 ? 'rgba(0,0,0,.16)' : 'rgba(255,255,255,.4)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(h + Math.cos(a) * r0, h + Math.sin(a) * r0); g.lineTo(h + Math.cos(a) * r1, h + Math.sin(a) * r1); g.stroke(); }
    const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, 'rgba(0,0,0,.6)'); s.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h); // shadow of the lid
    g.fillStyle = '#050303'; g.beginPath(); g.arc(h, h, h * 0.4, 0, TAU); g.fill();
  });
  const iris = new T.MeshBasicMaterial({ color: c.eyeColor, map: irisMap, side: T.DoubleSide });
  const white = new T.MeshBasicMaterial({ color: '#e4dcd6', vertexColors: true, side: T.DoubleSide });
  // part of a sphere between two angles about the line through the corners of the eye; 0 looks forward, positive is up
  const shell = (r, from, to, n, shade) => { const color = []; const g = grid(Array.from({ length: n + 1 }, (_, i) => Array.from({ length: 25 }, (_, j) => { const f = mix(from, to, i / n), b = (j / 24) * Math.PI; shade(i / n, b, color); return [r * Math.cos(b), r * Math.sin(b) * Math.sin(f), r * Math.sin(b) * Math.cos(f)]; })), { color }); return g; };
  const eyes = [-1, 1].map((s) => {
    const eye = new T.Group(); eye.position.set(...at(s * 0.262, 0.004, 0)); eye.position.z = EYE_Z + 0.047 * W - R * FLAT; eye.rotation.set(0, s * 0.3, s * 0.05); eye.scale.z = FLAT; group.add(eye);
    mesh(eye, shell(R, -1.4, 1.4, 14, (k, b, o) => { const e = Math.sin(b), v = 1 - 0.5 * smooth(0.48, 0.68, k) - 0.45 * (1 - e) - 0.12 * smooth(0.45, 0.3, k); o.push(v, v * (0.93 + 0.07 * e), v * (0.9 + 0.1 * e)); }), white);
    const look = new T.Group(); eye.add(look);
    const disc = []; for (let i = 0; i <= 5; i++) disc.push(Array.from({ length: 25 }, (_, j) => { const p = (i / 5) * 0.47, t = (j / 24) * TAU, r = R * 1.012; return [r * Math.sin(p) * Math.cos(t), r * Math.sin(p) * Math.sin(t), r * Math.cos(p)]; }));
    const dg = grid(disc); dg.setAttribute('uv', new T.BufferAttribute(new Float32Array(disc.flatMap((r, i) => r.flatMap((_, j) => { const q = i / 10, t = (j / 24) * TAU; return [0.5 + Math.cos(t) * q, 0.5 + Math.sin(t) * q]; }))), 2));
    mesh(look, dg, iris);
    mesh(look, T.mergeGeometries([placed(ball, [-0.0026, 0.0036, R], [0.0017, 0.0017, 0.0012]), placed(ball, [0.003, -0.0042, R * 0.985], [0.0008, 0.0008, 0.0006])]), mat.glint);
    // lids turn about the corners of the eye; the upper one carries the lashes
    const up = new T.Group(), low = new T.Group(); eye.add(up, low);
    const skin = (edge) => (k, b, o) => { const v = edge + 0.2 * smooth(0.02, 0.3, k); o.push(v, v * 0.95, v * 0.92); };
    mesh(up, shell(R * 1.075, 0, 1.75, 12, skin(0.62)), mat.lid);     const rim = (r0, r1, v) => grid([r0, r1].map((r) => Array.from({ length: 25 }, (_, j) => { const b = (j / 24) * Math.PI; return [r * Math.cos(b), 0, r * Math.sin(b)]; })), { color: Array.from({ length: 50 }, () => [v, v * 0.88, v * 0.84]).flat() });
    mesh(low, T.mergeGeometries([shell(R * 1.06, 0, -1.6, 10, skin(0.72)), rim(R, R * 1.062, 0.5)]), mat.lid);
    const lash = Array.from({ length: 3 }, (_, i) => Array.from({ length: 25 }, (_, j) => { const b = (j / 24) * Math.PI, out = s > 0 ? 1 - b / Math.PI : b / Math.PI, thick = Math.sin(b) ** 0.6 * mix(0.55, 0.85, out), r = R * (1.02 + 0.075 * (i === 1 ? 1 : 0.55 * i)), y = [-0.0008, -0.0004, 0.0019][i] * thick; return [r * Math.cos(b), y, r * Math.sin(b)]; }));
    mesh(up, grid(lash), mat.lash).material.side = T.DoubleSide;
    return { eye, look, up, low, s };
  });

  // ---- brows: short hairs drawn once, tinted by the form -------------------------------------------
  const browMap = picture(256, 64, (g, w, h) => {
    g.lineCap = 'round'; g.filter = 'blur(5px)';
    for (let i = 0; i < 40; i++) { const u = i / 39; g.fillStyle = `rgba(255,255,255,${0.28 * smooth(0, 0.3, u) * smooth(1, 0.85, u)})`; g.beginPath(); g.ellipse(14 + u * (w - 34), mix(0.52, 0.5, u) * h, 11, mix(0.27, 0.13, smooth(0.35, 1, u)) * h, 0, 0, TAU); g.fill(); }
    g.filter = 'none';
    for (let i = 0; i < 700; i++) {
      const r = (n) => { const v = Math.sin(i * n + 3.7) * 43758.5; return v - Math.floor(v); }, u = r(12.9) ** 0.92, v = r(78.2), top = mix(0.16, 0.36, smooth(0.6, 1, u)), low = mix(0.9, 0.62, smooth(0.1, 1, u));
      const x = 8 + u * (w - 22), y = mix(top, low, v) * h, lean = mix(-1.15, -0.05, smooth(0, 0.55, u)) + mix(-0.25, 0.35, v < 0.5 ? 1 : 0), l = mix(9, 15, r(3.3));
      g.strokeStyle = `rgba(255,255,255,${mix(0.12, 0.62, smooth(0, 0.35, u)) * mix(0.5, 1, r(9.1)) * smooth(1.02, 0.9, u)})`; g.lineWidth = mix(1.4, 2.5, r(5.5)); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(lean) * l * 0.6, y + Math.sin(lean) * l * 0.6, x + Math.cos(lean * 0.6) * l, y + Math.sin(lean * 0.6) * l); g.stroke();
    }
  });
  const brow = toon(c.hair.shadow, { gradientMap: soft, map: browMap, transparent: true, depthWrite: false, side: T.DoubleSide });
  const browLine = curve([[0, 0.14], [0.25, 0.155], [0.6, 0.168], [0.82, 0.164], [1, 0.143]]);
  const brows = [-1, 1].map((s) => {
    const cx = 0.27, cy = 0.16, cz = faceZ(cx, cy), b = new T.Group(); b.position.set(...at(s * cx, cy, cz)); group.add(b);
    const rows = Array.from({ length: 5 }, (_, i) => Array.from({ length: 19 }, (_, j) => { const u = j / 18, x = mix(0.088, 0.452, u), t = mix(0.1, 0.066, u ** 1.6), y = browLine(u) + (i / 4 - 0.5) * t, z = faceZ(x, y) + 0.012 + 0.006 * Math.sin((i / 4) * Math.PI); return [s * (x - cx) * W, (y - cy) * W, (z - cz) * W]; }));
    const g = grid(rows); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(rows.flatMap((r, i) => r.flatMap((_, j) => [j / 18, i / 4]))), 2));
    const m = mesh(b, g, brow); m.renderOrder = 1;
    return { b, s, y: b.position.y };
  });

  // ---- mouth: shaped by how wide it smiles and how far it opens --------------------------------------
  const U = 33, teethMap = picture(256, 48, (g, w, h) => {
    const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#d8cdc6'); d.addColorStop(0.35, '#fbf8f3'); d.addColorStop(1, '#efe9e2'); g.fillStyle = d; g.fillRect(0, 0, w, h);
    const edges = [0, 17, 30, 25, 24, 22, 20]; let x = 0; for (const e of edges) { x += e; for (const s of [-1, 1]) { g.strokeStyle = 'rgba(120,96,86,.2)'; g.lineWidth = 2; g.beginPath(); g.moveTo(w / 2 + s * x, 0); g.lineTo(w / 2 + s * (x - 1), h); g.stroke(); } }
    for (const s of [0, 1]) { const q = g.createLinearGradient(s ? w : 0, 0, s ? w - 88 : 88, 0); q.addColorStop(0, 'rgba(50,22,20,.85)'); q.addColorStop(1, 'rgba(50,22,20,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); }
  });
  const blank = (n) => Array.from({ length: n }, () => Array.from({ length: U }, () => [0, 0, 0]));
  const UP = new T.Color(c.skinTone).lerp(new T.Color(c.lip), 0.35), LOW = new T.Color(c.lip).lerp(new T.Color('#c47f78'), 0.35), lipColor = (n, up) => { const o = [], k = new T.Color(); for (let i = 0; i < n; i++) for (let j = 0; j < U; j++) { const v = i / (n - 1), u = Math.abs(j / (U - 1) * 2 - 1); k.copy(up ? UP : LOW).multiplyScalar((up ? mix(0.9, 0.86, v) + 0.22 * Math.exp(-(((v - 0.35) / 0.2) ** 2)) : mix(0.72, 1.0, v) + 0.22 * Math.exp(-(((v - 0.6) / 0.18) ** 2)) * (1 - u * u)) * mix(1, 0.5, smooth(0.5, 1, u))); o.push(k.r, k.g, k.b); } return o; };
  const NL = 8, parts = {
    inner: { n: 2, m: mesh(group, grid(blank(2)), mat.inner) }, teeth: { n: 3, m: mesh(group, grid(blank(3), { uv: true }), new T.MeshBasicMaterial({ map: teethMap, side: T.DoubleSide })) }, under: { n: 3, m: mesh(group, grid(blank(3), { uv: true }), new T.MeshBasicMaterial({ map: teethMap, color: '#d9d2cc', side: T.DoubleSide })) },
    up: { n: NL, m: mesh(group, grid(blank(NL), { color: lipColor(NL, true) }), mat.lip) }, low: { n: NL, m: mesh(group, grid(blank(NL), { color: lipColor(NL, false) }), mat.lip) },
  };
  for (const k in parts) parts[k].m.frustumCulled = false;
  let shape = [NaN, NaN];
  function mouth(smile, open) { // smile 1 is the portrait's, above that the corners lift; open 0..1 is a shout
    if (Math.abs(smile - shape[0]) + Math.abs(open - shape[1]) < 0.004) return;
    shape = [smile, open];
    const lift = (u) => Math.max(0, smile - 1) * 0.13 * u * u, wide = mix(0.172, 0.24, Math.min(1.12, smile)) * (1 - 0.1 * open), drop = open * 0.115, set = (part, i, j, x, y, z) => part.m.geometry.attributes.position.setXYZ(i * U + j, ...at(x, y, z));
    for (const [i, b, y, z] of around) { // the skin steps back behind the lips
      const u = b / wide, s = 1 - u * u; let deep = 0;
      if (u < 1) deep = 0.09 * smooth(0, 0.035, OUTER_UP(u) + lift(u) + open * 0.012 * s - y) * smooth(0, 0.035, y - OUTER_LOW(u) - lift(u) + drop * s * 0.92);
      head.array[i] = EYE_Z + (z - deep) * W;
    }
    head.needsUpdate = true;
    const surface = (x, y) => faceZ(x, clamp(y, -0.7, -0.33));
    for (let j = 0; j < U; j++) {
      const q = (j / (U - 1)) * 2 - 1, u = Math.abs(q), x = q * wide, sad = Math.max(0, 1 - smile), corner = -0.449 - sad * 0.012 + lift(u), bow = (y) => y - sad * 0.012 * (1 - 2 * u * u) + lift(u);
      const oy = bow(OUTER_UP(u)) + open * 0.012 * (1 - u * u), iy = bow(INNER_UP(u)) + open * 0.02 * (1 - u ** 3), ly = bow(INNER_LOW(u)) - drop * (1 - u ** 3), by = bow(OUTER_LOW(u)) - drop * (1 - u * u) * 0.92;
      const full = 1 - u ** 4, zo = surface(x, oy) + 0.004, zb = surface(x, by + drop * (1 - u * u) * 0.9) + 0.004 - open * 0.03 * (1 - u * u), zc = mix(0.17, 0.055, u ** 2.2) + (surface(x, corner) - 0.055) * smooth(0.6, 1, u);
      for (let i = 0; i < NL; i++) {
        const v = i / (NL - 1);
        set(parts.up, i, j, x, mix(oy, iy, v), mix(zo, zc + 0.014, v) + (0.034 * full + 0.004) * Math.sin(Math.min(1, v * 1.08) * Math.PI * 0.86) - 0.014 * smooth(0.85, 1, v));
        set(parts.low, i, j, x, mix(ly, by, v), mix(zc + 0.008 - open * 0.02, zb, v) + (0.042 * full + 0.004) * Math.sin(Math.min(1, 0.1 + v * 0.95) * Math.PI) - 0.012 * smooth(0.15, 0, v));
      }
      const back = zc - 0.02 - 0.03 * u * u;
      set(parts.inner, 0, j, x, iy + 0.012, back - 0.02); set(parts.inner, 1, j, x, ly - 0.012, back - 0.02);
      const tooth = Math.min(iy + 0.01, -0.42), edge = Math.max(ly - 0.006, -0.502 + 0.03 * u * u);
      for (let i = 0; i < 3; i++) { set(parts.teeth, i, j, x * 0.96, mix(edge, tooth, i / 2), back + 0.006); set(parts.under, i, j, x * 0.8, Math.min(mix(ly - 0.012, ly + 0.05 * open, i / 2), edge), back + 0.001); }
    }
    for (const k in parts) { const g = parts[k].m.geometry; g.attributes.position.needsUpdate = true; if (g.index) g.computeVertexNormals(); }
  }

  // ---- life --------------------------------------------------------------------------------------
  let blink = 0, wait = 2.4, gazeWait = 1.5, smile = 1, open = 0, squint = 0;
  const gaze = { x: 0, y: 0, tx: 0, ty: 0 };
  mouth(1, 0);
  return {
    group, iris, brow,
    /* focus 0..1 pulls the brows down · shout 0..1 opens the mouth · grit 0..1 sets the teeth · greet 0..1 a warmer smile · still: reduced motion */
    update(dt, { focus = 0, shout = 0, grit = 0, greet = 0, browShown = true, still = false }) {
      const rnd = Math.random;
      if (!still && (wait -= dt) <= 0) { blink = 1; wait = rnd() < 0.18 ? 0.22 : 2.2 + rnd() * 3.8; }
      blink = Math.max(0, blink - dt / 0.17);
      if ((gazeWait -= dt) <= 0) { gazeWait = 0.9 + rnd() * 2.8; const off = rnd() < 0.55 ? 0 : 1; gaze.tx = still ? 0 : (rnd() - 0.5) * 0.24 * off; gaze.ty = still ? 0 : (rnd() - 0.5) * 0.12 * off; }
      gaze.x = damp(gaze.x, gaze.tx * (1 - focus), dt, 0.045); gaze.y = damp(gaze.y, gaze.ty * (1 - focus), dt, 0.045);
      squint = damp(squint, Math.max(focus * 0.55, grit * 0.5, greet * 0.18) - shout * 0.35, dt, 0.12);
      const shut = still ? 0 : Math.sin(Math.min(1, blink) * Math.PI) ** 0.7;
      for (const e of eyes) {
        e.look.rotation.set(-gaze.y, gaze.x - e.s * 0.2, 0, 'YXZ');
        e.up.rotation.x = -mix(mix(0.41, 0.23, clamp(squint)) + 0.12 * clamp(-squint), -0.17, shut); e.low.rotation.x = mix(0.24, 0.12, clamp(squint));
      }
      for (const { b, s, y } of brows) { b.visible = browShown; b.rotation.z = s * (focus * 0.3 + shout * 0.12 - greet * 0.07); b.position.y = y - (focus * 0.028 + grit * 0.01 - greet * 0.016) * W; }
      smile = damp(smile, clamp(1 + greet * 0.3 - focus * 0.45 - grit * 0.35 - shout * 0.35, 0.2, 1.3), dt, 0.14); open = damp(open, shout, dt, 0.09);
      mouth(smile, open);
    },
  };
}
