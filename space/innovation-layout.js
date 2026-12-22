// Innovation Prime's map: where each destination sits on the globe and how the railway runs between them.
// Pure layout, shared by the planet seen from space, the world you fly through, and the surface shader.
import * as T from '../vendor/three.min.js';

export const R = 1600;      // world radius in the units the character flies in
export const REGION = 1050; // half-width of the mapped home region around Transfer Station (innovation-map.js)

const V = (x, y, z) => new T.Vector3(x, y, z);
export function latLon(lat, lon) {
  const a = (lat * Math.PI) / 180, o = (lon * Math.PI) / 180;
  return V(Math.sin(o) * Math.cos(a), Math.sin(a), Math.cos(o) * Math.cos(a));
}

// One entry per project site, keyed by the facility id used in app.js. A site is built only while its facility
// is listed there, so parked sites keep their place on the map and come back with a one-word change in app.js.
export const HUB = basis(latLon(8, 0));
export const SITES = {
  'ledger-city': site(-458, 60, 104, '#ffcf6a', { x: 0, z: 84 }),
  'transfer-station': site(0, 0, 92, '#5fe9ff', { x: 0, z: 66 }),
  'automation-lab': site(452, 10, 92, '#ff8f3a', { x: 0, z: 82 }),
  'cloud-station': site(-60, -690, 44, '#9fd0ff', { x: 0, z: 26 }),
  'devops-outpost': site(480, -560, 44, '#9dffb8', { x: 0, z: 26 }),
};
function basis(n) {
  const x = V(0, 1, 0).cross(n).normalize(), z = x.clone().cross(n); // x east, z south
  return { n, x, z, quat: new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, n, z)) };
}
// Placed by map position: units east and south of Transfer Station.
export function site(east, south, radius, color, board) { return { ...basis(groundDir(HUB, east, south)), radius, color, board }; }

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
  // Grand Loop: right around the globe, through all three cities. bridges: where it spans the rivers, in map units.
  grand: { color: '#46e4ff', closed: true, stops: [['ledger-city', 0, 50], ['transfer-station', 0, 0], ['automation-lab', 0, 48]], bridges: [[-645, 96], [-270, 58], [272, 36]], points: [
    at(L, -84, 50, 11), at(L, -30, 50, 9), at(L, 30, 50, 9), at(L, 84, 50, 11), at(H, -270, 58, 21), at(H, -96, 0, 10), at(H, -40, 0, 8), at(H, 40, 0, 8), at(H, 96, 0, 10),
    at(H, 272, 36, 21), at(A, -80, 48, 11), at(A, -26, 48, 9), at(A, 26, 48, 9), at(A, 80, 48, 9), at(H, 700, 40, 11), geo(3, 48, 12), geo(-4, 85, 13), geo(-10, 120, 13), geo(-14, 150, 13), geo(-16, 180, 13), geo(-12, -150, 13), geo(-6, -115, 13), geo(1, -78, 13), geo(4, -46, 13), at(H, -790, 108, 15), at(H, -645, 96, 21),
  ] },
  // Meridian Line: pole to pole, passing over the Grand Loop at Transfer Station and again on the far side.
  meridian: { color: '#ffc861', closed: true, stops: [['transfer-station', 62, 0]], bridges: [], points: [
    at(H, 62, 90, 26), at(H, 62, 30, 32), at(H, 62, -30, 32), at(H, 62, -90, 26), at(H, 100, -420, 14), geo(40, 6, 14), geo(66, 14, 14), geo(84, 60, 14), geo(66, 160, 14), geo(40, 172, 14), geo(10, 176, 18), geo(-16, 180, 32), geo(-42, 182, 18), geo(-70, 176, 14), geo(-84, 80, 14), geo(-66, 18, 14), geo(-46, 12, 14), at(H, 260, 830, 14), at(H, 150, 420, 24),
  ] },
  // Northern Express: the direct shuttle between Ledger City and Automation Labs.
  northern: { color: '#b58cff', closed: false, stops: [], bridges: [[-272, -214], [272, -224]], points: [
    at(L, 6, -66, 9), at(L, 40, -130, 11), at(H, -272, -214, 21), at(H, -130, -250, 20), at(H, 80, -262, 33), at(H, 170, -250, 24), at(H, 272, -224, 21), at(H, 380, -170, 13), at(A, -20, -84, 10), at(A, -6, -62, 9),
  ] },
};

const STEP = 4;
export function route(name, def, sites = SITES) {
  const P = def.points, n = P.length, raw = [];
  const get = (i) => (def.closed ? P[(i + n) % n] : P[Math.max(0, Math.min(n - 1, i))]);
  // Centripetal spline: long country stretches next to short city ones must not overshoot at the joints.
  const mix = (p, q, a, b, t) => p.clone().multiplyScalar((b - t) / (b - a)).addScaledVector(q, (t - a) / (b - a));
  for (let i = 0; i < (def.closed ? n : n - 1); i++) {
    const [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)], knot = (p, q) => Math.sqrt(p.d.distanceTo(q.d)) || 0.05;
    const t1 = knot(a, b), t2 = t1 + knot(b, c), t3 = t2 + knot(c, d);
    const parts = Math.max(8, Math.ceil((b.d.angleTo(c.d) * R) / 2));
    for (let k = 0; k < parts; k++) {
      const u = k / parts, t = t1 + (t2 - t1) * u, e = u * u * (3 - 2 * u);
      const a1 = mix(a.d, b.d, 0, t1, t), a2 = mix(b.d, c.d, t1, t2, t), a3 = mix(c.d, d.d, t2, t3, t);
      raw.push({ d: mix(mix(a1, a2, 0, t2, t), mix(a2, a3, t1, t3, t), t1, t2, t).normalize(), h: b.h + (c.h - b.h) * e });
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
  const r = { name, bridges: (def.bridges || []).map(([x, z]) => groundDir(H, x, z)), color: def.color, closed: def.closed, length, step, samples: S };
  r.nearest = (dir) => { let best = 0, bd = -2; for (let i = 0; i < N; i++) { const k = S[i].n.dot(dir); if (k > bd) { bd = k; best = i; } } return best * step; };
  r.stops = def.closed ? (def.stops || []).map(([id, x, z]) => r.nearest(groundDir(sites[id], x, z))).sort((a, b) => a - b) : [8, length - 8];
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

// Distance along the ground from a direction to the closest railway line.
export const railDistance = (dir) => lineDistance(LINES, dir);
export function lineDistance(lines, dir) {
  let k = -1;
  for (const l of lines) for (let i = 0; i < l.samples.length; i += 2) k = Math.max(k, l.samples[i].n.dot(dir));
  return Math.acos(Math.min(1, k)) * R;
}
