// Innovation Prime's map: where each destination sits on the globe and how the railway runs between them.
// Pure layout, shared by the planet seen from space, the world you fly through, and the surface shader.
import * as T from '../vendor/three.min.js';

export const R = 320; // world radius in the units the character flies in

const V = (x, y, z) => new T.Vector3(x, y, z);
export function latLon(lat, lon) {
  const a = (lat * Math.PI) / 180, o = (lon * Math.PI) / 180;
  return V(Math.sin(o) * Math.cos(a), Math.sin(a), Math.cos(o) * Math.cos(a));
}

// One entry per project site, keyed by the facility id used in app.js. A site is built only while its facility
// is listed there, so parked sites keep their place on the map and come back with a one-word change in app.js.
export const SITES = {
  'ledger-city': site(16, -58, 104, '#ffcf6a', { x: 0, z: 84 }),
  'transfer-station': site(8, 0, 92, '#5fe9ff', { x: 0, z: 66 }),
  'automation-lab': site(12, 60, 92, '#ff8f3a', { x: 0, z: 82 }),
  'cloud-station': site(-38, -34, 44, '#9fd0ff', { x: 0, z: 26 }),
  'devops-outpost': site(-38, 34, 44, '#9dffb8', { x: 0, z: 26 }),
};
function site(lat, lon, radius, color, board) {
  const n = latLon(lat, lon), x = V(0, 1, 0).cross(n).normalize(), z = x.clone().cross(n); // x east, z south
  return { n, x, z, radius, color, board, quat: new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, n, z)) };
}

// Direction of a point (x east, z south, in units along the ground) in a site.
export function groundDir(s, x, z, out = V()) {
  const d = Math.hypot(x, z), a = d / R;
  out.copy(s.n).multiplyScalar(Math.cos(a));
  if (d) out.addScaledVector(s.x, (x / d) * Math.sin(a)).addScaledVector(s.z, (z / d) * Math.sin(a));
  return out;
}
// Matrix that stands an object upright on the ground there, h units up.
const _q = new T.Quaternion(), _d = V();
export function groundMatrix(s, x, z, h = 0, yaw = 0, out = new T.Matrix4()) {
  groundDir(s, x, z, _d);
  _q.setFromUnitVectors(s.n, _d).multiply(s.quat);
  if (yaw) _q.multiply(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw));
  return out.compose(_d.multiplyScalar(R + h), _q, V(1, 1, 1));
}

// ---- railway -------------------------------------------------------------------------------
const L = SITES['ledger-city'], H = SITES['transfer-station'], A = SITES['automation-lab'];
const at = (s, x, z, h) => ({ d: groundDir(s, x, z), h });
const geo = (lat, lon, h) => ({ d: latLon(lat, lon), h });

const ROUTES = {
  // Grand Loop: right around the globe, through all three cities.
  grand: { color: '#46e4ff', closed: true, stops: [['ledger-city', 0, 50], ['transfer-station', 0, 0], ['automation-lab', 0, 48]], points: [
    at(L, -84, 50, 9), at(L, -30, 50, 9), at(L, 30, 50, 9), at(L, 84, 50, 11), geo(8, -29, 20), at(H, -96, 0, 10), at(H, -40, 0, 8), at(H, 40, 0, 8), at(H, 96, 0, 10),
    geo(5, 31, 20), at(A, -80, 48, 11), at(A, -26, 48, 9), at(A, 26, 48, 9), at(A, 80, 48, 9), geo(-6, 105, 13), geo(-14, 140, 13), geo(-16, 178, 13), geo(-10, -142, 13), geo(-2, -106, 13),
  ] },
  // Meridian Line: pole to pole, passing over the Grand Loop at Transfer Station and again on the far side.
  meridian: { color: '#ffc861', closed: true, stops: [['transfer-station', 62, 0]], points: [
    at(H, 62, 90, 26), at(H, 62, 30, 32), at(H, 62, -30, 32), at(H, 62, -90, 26), geo(48, 14, 15), geo(72, 24, 14), geo(74, 150, 14), geo(50, 172, 14), geo(18, 176, 18), geo(-16, 180, 32), geo(-46, 182, 18), geo(-72, 170, 14), geo(-68, 40, 14), geo(-40, 16, 15),
  ] },
  // Northern Express: the direct shuttle between Ledger City and Automation Labs.
  northern: { color: '#b58cff', closed: false, stops: [], points: [
    at(L, 6, -66, 9), at(L, 34, -92, 10), geo(42, -38, 14), geo(52, -12, 24), geo(53, 13, 32), geo(50, 34, 22), geo(38, 52, 13), at(A, -30, -84, 10), at(A, -6, -62, 9),
  ] },
};

const STEP = 3;
function route(name, def) {
  const P = def.points, n = P.length, raw = [];
  const get = (i) => (def.closed ? P[(i + n) % n] : P[Math.max(0, Math.min(n - 1, i))]);
  const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < (def.closed ? n : n - 1); i++) {
    const [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)];
    const parts = Math.max(8, Math.ceil(b.d.angleTo(c.d) * R));
    for (let k = 0; k < parts; k++) {
      const t = k / parts, e = t * t * (3 - 2 * t);
      raw.push({ d: V(cr(a.d.x, b.d.x, c.d.x, d.d.x, t), cr(a.d.y, b.d.y, c.d.y, d.d.y, t), cr(a.d.z, b.d.z, c.d.z, d.d.z, t)).normalize(), h: b.h + (c.h - b.h) * e });
    }
  }
  raw.push(def.closed ? raw[0] : P[n - 1]);
  // resample evenly along the ground, so distance along the line is simply index * step
  const cum = [0];
  for (let i = 1; i < raw.length; i++) cum.push(cum[i - 1] + raw[i].d.angleTo(raw[i - 1].d) * R);
  const length = cum[cum.length - 1], count = Math.round(length / STEP), step = length / count, S = [];
  for (let i = 0, j = 0; i < (def.closed ? count : count + 1); i++) {
    const s = Math.min(i * step, length);
    while (j < cum.length - 2 && cum[j + 1] < s) j++;
    const t = (s - cum[j]) / (cum[j + 1] - cum[j] || 1);
    S.push({ n: raw[j].d.clone().lerp(raw[j + 1].d, t).normalize(), h: raw[j].h + (raw[j + 1].h - raw[j].h) * t });
  }
  const N = S.length;
  S.forEach((p, i) => {
    const a = def.closed ? S[(i + N - 1) % N] : S[Math.max(0, i - 1)], b = def.closed ? S[(i + 1) % N] : S[Math.min(N - 1, i + 1)];
    p.t = b.n.clone().sub(a.n).addScaledVector(p.n, -b.n.clone().sub(a.n).dot(p.n)).normalize();
    p.side = p.t.clone().cross(p.n); // right-hand side when facing along the line
  });
  const r = { name, color: def.color, closed: def.closed, length, step, samples: S };
  r.nearest = (dir) => { let best = 0, bd = -2; for (let i = 0; i < N; i++) { const k = S[i].n.dot(dir); if (k > bd) { bd = k; best = i; } } return best * step; };
  r.stops = def.closed ? def.stops.map(([id, x, z]) => r.nearest(groundDir(SITES[id], x, z))).sort((a, b) => a - b) : [8, length - 8];
  // Smooth frame at distance s: ground normal, direction, side and track height.
  r.frame = (s, out) => {
    let u = s / step;
    u = def.closed ? ((u % N) + N) % N : Math.max(0, Math.min(N - 1.001, u));
    const i = Math.floor(u), t = u - i, a = S[i], b = S[(i + 1) % N];
    out.n.copy(a.n).lerp(b.n, t).normalize();
    out.t.copy(a.t).lerp(b.t, t).addScaledVector(out.n, -out.t.dot(out.n)).normalize();
    out.side.copy(out.t).cross(out.n);
    out.h = a.h + (b.h - a.h) * t;
    return out;
  };
  return r;
}
export const newFrame = () => ({ n: V(), t: V(), side: V(), h: 0 });
export const LINES = Object.entries(ROUTES).map(([name, def]) => route(name, def));
export const line = (name) => LINES.find((l) => l.name === name);

// The two great bridges cross these bays, which the surface shader fills with water.
export const BAYS = [geo(8, -29).d, geo(5, 31).d];
export const BAY_RADIUS = 0.16; // radians

// Distance along the ground from a direction to the closest railway line.
export function railDistance(dir) {
  let k = -1;
  for (const l of LINES) for (const p of l.samples) k = Math.max(k, p.n.dot(dir));
  return Math.acos(Math.min(1, k)) * R;
}

// GLSL: city(p) is how built-up a point is, water(p) marks the bays, rail glow is real geometry.
const g = (v) => `vec3(${v.toArray().map((n) => n.toFixed(5)).join(',')})`;
export const LAYOUT_GLSL = /* glsl */`
float ipCity(vec3 p){ float c = 0.;
  ${['ledger-city', 'transfer-station', 'automation-lab'].map((id) => `c = max(c, smoothstep(${(SITES[id].radius * 1.35 / R).toFixed(4)}, ${(SITES[id].radius * 0.8 / R).toFixed(4)}, acos(clamp(dot(p, ${g(SITES[id].n)}), -1., 1.))));`).join('\n  ')}
  return c; }
float ipBay(vec3 p){ return max(${BAYS.map((b) => `smoothstep(${(BAY_RADIUS * 1.15).toFixed(3)}, ${(BAY_RADIUS * 0.92).toFixed(3)}, acos(clamp(dot(p, ${g(b)}), -1., 1.)) + (warp - .5) * .12)`).join(', ')}); }
`;
