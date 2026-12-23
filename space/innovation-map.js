// The home region of Innovation Prime as a map: coastlines, rivers, harbor, parks and built-up land around the
// three cities. One painting feeds the planet seen from space, the ground you fly over, and building placement.
// Map coordinates are units along the ground from Transfer Station: x east, z south.
import * as T from '../vendor/three.min.js';
import { R, HUB, REGION } from './innovation-layout.js';

const tau = Math.PI * 2;
export const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

// Subdivide an outline and nudge the points, so straight strokes become natural shores.
export function coast(points, rough, seed, meander = true) {
  let p = points;
  for (let pass = 0, amp = rough; pass < 5; pass++, amp *= 0.55) {
    const out = [];
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, k = (hash(seed + i * 3.7 + pass * 91.3) - 0.5) * 2 * Math.min(amp, l * 0.22);
      out.push(a, [(a[0] + b[0]) / 2 - (dz / l) * k, (a[1] + b[1]) / 2 + (dx / l) * k]);
    });
    p = out;
  }
  if (!meander) return p;
  // north and south of the centres the rivers and shores meander instead of running straight
  return p.map(([x, z]) => { const k = Math.min(1, Math.max(0, (Math.abs(z + 20) - 230) / 260)); return [x + k * (46 * Math.sin(z / 118 + 0.6) + 22 * Math.sin(z / 51 + x / 400)), z + k * 14 * Math.sin(x / 63)]; });
}
const W = REGION;
const LAND = [
  coast([[-W, -W], [-760, -W], [-735, -620], [-705, -300], [-700, 40], [-712, 210], [-770, 290], [-880, 330], [-W, 360]], 26, 1), // west shore
  coast([[-600, -W], [-352, -W], [-330, -560], [-326, -200], [-332, 40], [-345, 150], [-400, 208], [-470, 222], [-540, 190], [-582, 110], [-590, -200], [-606, -600]], 14, 2), // Ledger island
  coast([[-215, -W], [215, -W], [228, -500], [212, -160], [214, 60], [170, 190], [60, 236], [-90, 240], [-180, 180], [-212, 40], [-218, -300]], 16, 3), // Transfer Station's shore
  coast([[330, -W], [W, -W], [W, 420], [860, 360], [700, 250], [560, 230], [430, 214], [344, 130], [326, -40], [332, -400]], 20, 4), // Automation Labs and the eastern country
  coast([[-W, 520], [-800, 500], [-640, 470], [-520, 520], [-470, 640], [-520, 760], [-420, W], [-W, W]], 20, 5), // the port
  coast([[60, W], [190, 830], [420, 760], [640, 640], [820, 600], [W, 560], [W, W]], 40, 6), // southern hills
  coast([[-190, 420], [-120, 402], [-68, 440], [-84, 500], [-160, 512], [-204, 470]], 8, 7), // Beacon Island
  coast([[240, -720], [300, -690], [306, -610], [262, -570], [236, -640]], 8, 8), // river island
];
// Built-up districts, how densely they are filled, and the angle of their street grid.
export const DISTRICTS = [
  { x: [-660, -290], z: [-820, 226], angle: 0.12, fill: 0.97, tall: 1.25 },
  { x: [-285, 280], z: [-560, 244], angle: 0, fill: 0.9, tall: 0.8 },
  { x: [285, 640], z: [-330, 226], angle: -0.1, fill: 0.34, tall: 0.7, raw: true },
  { x: [-W, -664], z: [-420, 250], angle: 0.12, fill: 0.72, tall: 0.55 },
  { x: [-900, -470], z: [470, 760], angle: 0, fill: 0.62, tall: 0.45, port: true },
];
const PARKS = [[-500, -330, 72, 190, 0.12], [40, -330, 90, 60, 0], [-90, -470, 70, 46, 0], [560, -170, 60, 44, -0.1], [-830, -120, 60, 80, 0.12]];
const PIERS = []; // [x, z, length, width, angle]
for (let z = -520; z < 130; z += 26) { PIERS.push([-604, z, 30, 9, 0]); if (hash(z) > 0.4) PIERS.push([-318, z + 9, 20, 7, 0]); }
for (let i = 0; i < 9; i++) PIERS.push([-470 + i * 1.5, 548 + i * 23, 46, 13, 0.15]);
for (let i = 0; i < 6; i++) PIERS.push([-150 + i * 40, 250, 9, 26, 0]);

export const path = (g, p) => { g.beginPath(); p.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.closePath(); };
export const inside = (g, p, fn) => { g.save(); path(g, p); g.clip(); fn(); g.restore(); };
const parks = (g) => { for (const [x, z, w, h, a] of PARKS) { g.save(); g.translate(x, z); g.rotate(-a); g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 8); g.fill(); g.restore(); } };
const piers = (g) => { for (const [x, z, w, h, a] of PIERS) { g.save(); g.translate(x, z); g.rotate(a); g.fillRect(-w / 2, -h / 2, w, h); g.restore(); } };
export function canvas(size, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d', { willReadFrequently: size <= 1024 });
  g.translate(size / 2, size / 2); g.scale(size / (2 * W), size / (2 * W));
  draw(g);
  return { c, g };
}
export function texture(c) {
  const t = new T.CanvasTexture(c);
  t.anisotropy = 8;
  t.flipY = false;
  return t;
}

let map = null;
// Phones let the map go when it is not in use; the next getMap() paints it again.
export function releaseMap() { if (map) { map.mask.dispose(); if (map.painted) map.painted.dispose(); map = null; } }
export function getMap(quality = 1) {
  if (map) return map;
  // colour, in plain display values; alpha fades into the planet's own map toward the edge
  const paint = () => canvas(quality > 0.8 ? 4096 : quality > 0.6 ? 2048 : 1024, (g) => {
    g.fillStyle = '#12385c'; g.fillRect(-W, -W, W * 2, W * 2);
    g.lineJoin = 'round';
    for (const [w, c] of [[46, 'rgba(24,78,108,.35)'], [22, 'rgba(38,104,126,.4)'], [8, 'rgba(84,140,146,.6)']]) { g.strokeStyle = c; g.lineWidth = w; for (const p of LAND) { path(g, p); g.stroke(); } }
    LAND.forEach((p, i) => inside(g, p, () => {
      g.fillStyle = i === 5 ? '#4b6a3a' : '#577245'; g.fillRect(-W, -W, W * 2, W * 2);
      // country: fields, woods and lanes
      for (let k = 0; k < 900; k++) {
        const x = (hash(k * 1.31 + i * 77) * 2 - 1) * W, z = (hash(k * 2.17 + i * 31) * 2 - 1) * W, s = 12 + hash(k * 5.3) * 46;
        g.fillStyle = ['rgba(118,128,74,.5)', 'rgba(56,86,48,.6)', 'rgba(140,134,88,.4)', 'rgba(74,104,58,.6)', 'rgba(44,72,44,.6)'][k % 5];
        g.save(); g.translate(x, z); g.rotate(hash(k * 7.7) * 0.7); if (k % 3) g.fillRect(-s / 2, -s / 3, s, s * 0.66); else { g.beginPath(); g.ellipse(0, 0, s * 0.8, s * 0.5, 0, 0, tau); g.fill(); } g.restore();
      }
      g.strokeStyle = 'rgba(168,164,142,.55)'; g.lineWidth = 2;
      for (let k = 0; k < 26; k++) { const x = (hash(k * 9.1 + i) * 2 - 1) * W, z = (hash(k * 3.3 + i) * 2 - 1) * W; g.beginPath(); g.moveTo(x, z); g.bezierCurveTo(x + 160, z + 90, x - 80, z + 260, x + 200, z + 420); g.stroke(); }
      // built-up land
      for (const d of DISTRICTS) {
        g.fillStyle = d.raw ? 'rgba(134,112,88,.94)' : d.port ? '#85878a' : '#8b8a86';
        g.save(); g.filter = 'blur(6px)'; g.beginPath(); g.roundRect(d.x[0], d.z[0], d.x[1] - d.x[0], d.z[1] - d.z[0], 40); g.fill(); g.restore();
        if (d.raw) for (let k = 0; k < 160; k++) { g.fillStyle = k % 2 ? 'rgba(164,130,92,.35)' : 'rgba(88,76,68,.35)'; g.beginPath(); g.ellipse(d.x[0] + hash(k * 4.1) * 320, d.z[0] + hash(k * 6.7) * 556, 5 + hash(k) * 18, 3 + hash(k + 9) * 9, k, 0, tau); g.fill(); }
      }
      g.fillStyle = '#4d7a3f'; parks(g);
      g.strokeStyle = 'rgba(196,186,156,.7)'; g.lineWidth = 5; path(g, p); g.stroke();
    }));
    g.fillStyle = '#2b5f74'; for (const [x, z, w, h] of [[-505, -360, 26, 40], [44, -326, 34, 18]]) { g.beginPath(); g.ellipse(x, z, w / 2, h / 2, 0.1, 0, tau); g.fill(); } // park lakes
    g.fillStyle = '#4d7a3f'; for (let k = 0; k < 420; k++) { const p = PARKS[k % PARKS.length]; g.fillStyle = k % 2 ? 'rgba(40,74,40,.8)' : 'rgba(92,132,70,.6)'; g.beginPath(); g.arc(p[0] + (hash(k * 1.7) - 0.5) * p[2] * 0.86, p[1] + (hash(k * 2.9) - 0.5) * p[3] * 0.9, 1.5 + hash(k) * 3, 0, tau); g.fill(); }
    g.fillStyle = '#9b9a94'; piers(g);
    g.globalCompositeOperation = 'destination-in';
    const f = g.createRadialGradient(0, 0, W * 0.72, 0, 0, W * 0.98); f.addColorStop(0, '#000'); f.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = f; g.fillRect(-W, -W, W * 2, W * 2);
  });
  // mask: red land, green streets and buildings
  const mask = canvas(1024, (g) => {
    g.fillStyle = '#000'; g.fillRect(-W, -W, W * 2, W * 2);
    for (const p of LAND) { g.fillStyle = '#f00'; path(g, p); g.fill(); inside(g, p, () => { g.fillStyle = '#ff0'; for (const d of DISTRICTS) g.fillRect(d.x[0], d.z[0], d.x[1] - d.x[0], d.z[1] - d.z[0]); g.fillStyle = '#f00'; parks(g); g.strokeStyle = '#f00'; g.lineWidth = 7; path(g, p); g.stroke(); }); }
    g.fillStyle = '#9f00ff'; piers(g); // part red: solid ground, yet not coast when seen from space
  });
  const data = mask.g.getImageData(0, 0, 1024, 1024).data;
  const read = (x, z, ch) => { const i = Math.round((x / W + 1) * 512), j = Math.round((z / W + 1) * 512); return i < 0 || j < 0 || i > 1023 || j > 1023 ? 0 : data[(j * 1024 + i) * 4 + ch] / 255; };
  map = {
    get colour() { return this.painted || (this.painted = texture(paint().c)); }, // only needed on the planet itself
    painted: null, mask: texture(mask.c), piers: PIERS,
    land: (x, z) => read(x, z, 0) > 0.5, city: (x, z) => read(x, z, 1) > 0.6, water: (x, z) => Math.hypot(x, z) < W * 0.72 && read(x, z, 0) < 0.1,
  };
  if (quality > 0.8) map.colour; // computers paint it up front
  return map;
}
export const districtAt = (x, z) => DISTRICTS.find((d) => x > d.x[0] && x < d.x[1] && z > d.z[0] && z < d.z[1]);
export const BLOCK = 23; // street spacing

// GLSL: ipMap(p) turns a direction on the planet into map coordinates; ipUv(m) into texture coordinates.
const H = HUB, g = (v) => `vec3(${v.toArray().map((n) => n.toFixed(6)).join(',')})`;
export const mapGlsl = (districts) => /* glsl */`
vec2 ipMap(vec3 p){ if (dot(p, ${g(H.n)}) < .2) return vec2(1e5); vec2 q = vec2(dot(p, ${g(H.x)}), dot(p, ${g(H.z)})); float r = length(q); return r < 1e-6 ? vec2(0.) : q / r * asin(min(r, 1.)) * ${R.toFixed(1)}; }
vec2 ipUv(vec2 m){ return m / ${(2 * W).toFixed(1)} + .5; }
float ipAngle(vec2 m){ return ${districts.map((d) => `(m.x > ${d.x[0].toFixed(1)} && m.x < ${d.x[1].toFixed(1)} && m.y > ${d.z[0].toFixed(1)} && m.y < ${d.z[1].toFixed(1)}) ? ${d.angle.toFixed(3)} : `).join('')}0.; }
`;
export const MAP_GLSL = mapGlsl(DISTRICTS);
