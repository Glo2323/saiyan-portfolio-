// Innovation Prime: a round, rail-linked civilization with one destination per software project.
// Seen from space it is a natural planet; the cities appear once you enter, the way they do on Earth.
// createGlobeWorld prepares the planet in space; createInnovationPrime is the world you come out above.
import * as T from '../vendor/three.min.js';
import { NOISE } from './glsl.js';
import { interiorTheme, makeAtmosphere, makeBoard } from './interiors.js';
import { R, SITES, LINES, line, latLon, groundDir, groundMatrix, railDistance, newFrame } from './innovation-layout.js';
import { MAP_GLSL, DISTRICTS, BLOCK, districtAt, getMap } from './innovation-map.js';
import { createBatch, splitRegions, createBlocks, sweep, box, trackMatrix, canvasTexture, windowTexture, windowUv, createTrains, groundSheet } from './innovation-kit.js';
import { buildSite, STREETS, random } from './innovation-cities.js';

const CEILING = 1050;     // climbing past this returns to space
const ENTRY = 780;       // where you come out above the region
const CLOUDS = 300;      // height of the cloud layer

// Geometry and trains, built in steps so the work can be spread over idle time.
let shared = null;
function buildNext(keys, quality) {
  if (!shared) shared = { sites: [] };
  const s = shared;
  if (s.sites.length < keys.length) { const key = keys[s.sites.length]; s.sites.push(buildSite(key, Object.keys(SITES).indexOf(key))); }
  else if (!s.map) s.map = getMap(quality);
  else if (!s.rail) slice(s, 'rail', buildRail);
  else if (!s.land) s.land = buildLand(quality);
  else if (!s.sprawl) slice(s, 'sprawl', () => buildSprawl(quality));
  else if (!s.trains) s.trains = createTrains(quality);
  else return false;
  return true;
}
// Run a long job (a generator) for a few milliseconds at a time, so building never holds up a frame.
function slice(s, name, start) {
  const job = s.job || (s.job = start()), until = performance.now() + 8;
  for (let r = job.next(); ; r = job.next()) {
    if (r.done) { s[name] = r.value; s.job = null; return; }
    if (performance.now() > until) return;
  }
}
function build(keys, quality) { while (buildNext(keys, quality)); return shared; }

// ---- railway -------------------------------------------------------------------------------
function* buildRail() {
  const b = createBatch(), colliders = [];
  for (const l of LINES) {
    const end = l.length, w = l.closed ? 5 : 2.8, lanes = l.closed ? [-2.7, 2.7] : [0];
    b.add('solid', sweep(l, 0, end, [[-w, -0.2], [-w, 0.5], [-w + 0.5, 0.5], [-w + 0.5, 0], [w - 0.5, 0], [w - 0.5, 0.5], [w, 0.5], [w, -0.2], [w * 0.45, -1.8], [-w * 0.45, -1.8]]), null, '#4c5f86');
    for (const e of [-1, 1]) b.add('rail', sweep(l, 0, end, box(-0.16, 0.16, 0.3, 0.72), { offset: e * w }), null, l.color);
    for (const x of lanes) b.add('rail', sweep(l, 0, end, box(-0.3, 0.3, 0, 0.16), { offset: x }), null, '#c9f5ff');
    yield;
    b.add('halo', sweep(l, 0, end, [[-w * 2, 0.1], [w * 2, 0.1]], { closed: false }), null, l.color);
    // pylons, wider apart where the great bridges carry the track
    const spans = l.bridges.map((d) => l.nearest(d));
    for (let s = 12; s < end - 6; s += Math.abs(s - l.stops[0]) < 1500 || s > end - 700 ? 26 : 52) {
      const f = l.frame(s, newFrame());
      if (spans.some((c) => Math.abs(c - s) < 60) || f.h < 4) continue;
      const under = LINES.some((o) => o !== l && o.samples.some((p, i) => i % 2 === 0 && p.h < f.h - 6 && p.n.dot(f.n) > Math.cos(9 / R)));
      if (under || (l.name === 'grand' && Math.abs(s - l.stops[1]) < 56)) continue;
      b.add('solid', new T.CylinderGeometry(0.9, 1.7, f.h - 1.4, 8), trackMatrix(l, s, 0, (f.h - 1.4) / 2, true), '#5d6f90');
      b.add('solid', new T.BoxGeometry(w * 1.5, 1.2, 2), trackMatrix(l, s, 0, -2), '#7d90b2');
      b.add('glow', new T.CylinderGeometry(1.05, 1.05, 0.4, 8), trackMatrix(l, s, 0, f.h * 0.62, true), l.color);
      colliders.push({ dir: f.n.clone(), r: 2, top: f.h - 1.4 });
    }
    yield;
    // suspension bridges over the bays
    for (const c of spans) {
      for (const e of [-1, 1]) {
        const s = c + e * 52;
        for (const x of [-6.6, 6.6]) {
          b.add('solid', new T.BoxGeometry(1.8, 60, 2.6), trackMatrix(l, s, x, 28, true), '#dfe8f6');
          b.add('glow', new T.BoxGeometry(0.4, 52, 0.4), trackMatrix(l, s, x + Math.sign(x) * 1, 30, true), l.color);
          colliders.push({ dir: trackPoint(l, s, x), r: 2, top: 58 });
        }
        for (const y of [27, 44, 57]) b.add('solid', new T.BoxGeometry(12, 1.6, 2), trackMatrix(l, s, 0, y, true), '#dfe8f6');
        b.add('beacon', new T.SphereGeometry(1, 8, 6), trackMatrix(l, s, 0, 60, true), '#ffffff');
      }
      for (const x of [-6.6, 6.6]) {
        const cable = (s) => { const u = Math.abs(s - c) / 52; return u <= 1 ? 3 + 34 * u * u : Math.max(0.6, 37 * (1 - (u - 1) / 0.75)); };
        b.add('glow', sweep(l, c - 91, c + 91, box(-0.2, 0.2, 0, 0.4), { offset: x * 0.86, rise: cable }), null, '#ffe9b8');
        for (let s = c - 84; s <= c + 84; s += 6) { const h = cable(s); if (h > 1.5 && Math.abs(Math.abs(s - c) - 52) > 3) b.add('solid', new T.BoxGeometry(0.16, h, 0.16), trackMatrix(l, s, x * 0.86, h / 2), '#dfe8f6'); }
      }
    }
  }
  yield;
  const geometry = b.merge();
  for (const k in geometry) { yield; geometry[k] = splitRegions(geometry[k]); }
  return { geometry, colliders };
}
function trackPoint(l, s, x) { return new T.Vector3().setFromMatrixPosition(trackMatrix(l, s, x)).normalize(); }

// Settlements along the lines, the port, and the beacon in the harbor.
function buildLand(quality) {
  const b = createBatch(), rand = random(777), colliders = [], map = getMap(quality), hub = SITES['transfer-station'], d = new T.Vector3();
  const put = (kind, geo, x, y, z, color, yaw = 0) => b.add(kind, geo, groundMatrix(hub, x, z, y, yaw), color);
  const solid = (x, z, r, top) => colliders.push({ dir: groundDir(hub, x, z), r, top });
  const trims = ['#59e0ff', '#ffc861', '#8dffcf'];
  for (let i = 0; i < (quality > 0.8 ? 420 : 200); i++) {
    const x = (rand() * 2 - 1) * 880, z = (rand() * 2 - 1) * 880, w = 5 + rand() * 6, h = 4 + rand() * rand() * 12;
    if (!map.land(x, z) || districtAt(x, z) || railDistance(groundDir(hub, x, z, d)) < 14) continue;
    if (rand() < 0.25) put('solid', new T.SphereGeometry(w * 0.9, 12, 6, 0, 6.283, 0, 1.571), x, 0, z, '#dfe7f0');
    else { put('lit', windowUv(new T.BoxGeometry(w, h, w * 1.3), w, h, rand()), x, h / 2, z, '#b9b4a8', rand()); put('glow', new T.BoxGeometry(w * 0.5, 0.3, w * 0.7), x, h, z, trims[(rand() * 3) | 0], 0); }
    solid(x, z, w * 0.8, h);
  }
  // far side: relay towers beside the lines, so the long stretches have landmarks
  const f = newFrame();
  for (const l of LINES) if (l.closed) for (let s = 1800; s < l.length - 1500; s += 420) {
    l.frame(s, f);
    b.add('solid', new T.CylinderGeometry(0.8, 3, 46, 8), trackMatrix(l, s, 22, 23, true), '#dfe8f6');
    b.add('glow', new T.TorusGeometry(5, 0.4, 6, 28).rotateX(1.571), trackMatrix(l, s, 22, 40, true), l.color);
    colliders.push({ dir: trackPoint(l, s, 22), r: 3, top: 46 });
  }
  // warehouses and cranes on the piers
  for (const [x, z, w, h, a] of map.piers) {
    if (w < 20 || h < 8) continue;
    put('solid', new T.BoxGeometry(w * 0.72, 3.4, h * 0.6), x, 1.7, z, rand() < 0.5 ? '#c4c6c8' : '#8fa0ae', -a);
    if (w > 40) { put('solid', new T.BoxGeometry(1, 15, 1), x + 12, 7.5, z + 5, '#e08a3a', -a); put('solid', new T.BoxGeometry(17, 1, 1), x + 14, 15, z + 5, '#e08a3a', -a); }
  }
  // Beacon Island: a star-shaped base, a tall pedestal and a lit orb
  const bx = -130, bz = 455;
  for (let i = 0; i < 2; i++) put('solid', new T.CylinderGeometry(17, 19, 3, 4), bx, 1.5, bz, '#b9ab90', i * 0.785);
  put('solid', new T.CylinderGeometry(6, 8, 14, 8), bx, 10, bz, '#cfc4ac'); put('solid', new T.CylinderGeometry(1.4, 3.6, 26, 8), bx, 30, bz, '#6fb7a2');
  put('glow', new T.IcosahedronGeometry(3.4, 1), bx, 46, bz, '#ffe08a'); put('glow', new T.TorusGeometry(6, 0.35, 6, 32).rotateX(1.4), bx, 46, bz, '#ffc861');
  solid(bx, bz, 8, 50);
  return { geometry: b.merge(), colliders };
}

// The built-up land around the three centres: blocks of plain buildings on the same street grid the ground draws.
function* buildSprawl(quality) {
  const map = getMap(quality), hub = SITES['transfer-station'], rand = random(2024), chunks = new Map(), colliders = [];
  const at = new T.Vector3(), up = new T.Vector3(), x = new T.Vector3(), z = new T.Vector3(), q = new T.Quaternion(), centres = ['ledger-city', 'transfer-station', 'automation-lab'].map((k) => SITES[k]);
  const tones = ['#b8b2a6', '#a39c92', '#c9c5bc', '#8f8a86', '#a88f7c', '#9aa6b2', '#7f8ea0'], raw = ['#c08a58', '#9a938c', '#b3a596'];
  for (const d of DISTRICTS) {
    const c = Math.cos(d.angle), s = Math.sin(d.angle), n = Math.ceil(1500 / BLOCK);
    for (let i = -n; i < n; i++, yield) for (let j = -n; j < n; j++) for (let k = 0; k < 4; k++) {
      if (quality < 0.8 && k === 3) continue;
      const u = (i + 0.5) * BLOCK + (k & 1 ? 4.6 : -4.6), v = (j + 0.5) * BLOCK + (k & 2 ? 4.6 : -4.6), mx = u * c + v * s, mz = -u * s + v * c;
      if (mx < d.x[0] || mx > d.x[1] || mz < d.z[0] || mz > d.z[1]) continue;
      if (rand() > d.fill || !map.city(mx, mz) || !map.city(mx + 5, mz + 5) || !map.city(mx - 5, mz - 5)) continue;
      groundDir(hub, mx, mz, at);
      let near = 1e9, core = null;
      for (const e of centres) { const g = Math.acos(Math.min(1, e.n.dot(at))) * R; if (g < near) { near = g; core = e; } }
      if (near < core.radius + 5 || railDistance(at) < 14) continue;
      const rise = Math.max(0, 1 - (near - core.radius) / 170), w = 6.4 + rand() * 2.4, dp = 6.4 + rand() * 2.4, h = (4 + rand() * 7 + rise * rise * rand() * 34) * d.tall * (rand() < 0.03 ? 2 : 1);
      up.copy(at); q.setFromUnitVectors(hub.n, up);
      x.copy(hub.x).multiplyScalar(c).addScaledVector(hub.z, -s).applyQuaternion(q);
      z.copy(hub.x).multiplyScalar(s).addScaledVector(hub.z, c).applyQuaternion(q);
      const key = `${Math.floor(mx / 260)},${Math.floor(mz / 260)}`, pal = d.raw ? raw : tones;
      if (!chunks.has(key)) chunks.set(key, createBlocks());
      colliders.push({ dir: at.clone(), r: Math.max(w, dp) * 0.62, top: h });
      chunks.get(key).add(at.multiplyScalar(R), x, up, z, w, h, dp, pal[(rand() * pal.length) | 0], rand());
    }
  }
  const out = [];
  for (const b of chunks.values()) { out.push(b.geometry()); yield; }
  return { chunks: out, colliders };
}

// ---- materials -----------------------------------------------------------------------------
const WINDOWS = {
  'ledger-city': [['#ffd98a', '#ffe9b8', '#7ff5dc'], 0.62], 'transfer-station': [['#8fe9ff', '#ffffff', '#ffe6b0'], 0.7],
  'automation-lab': [['#c7b3ff', '#ffb066'], 0.34], sprawl: [['#ffe2a8', '#fff4d6', '#a8d8ff'], 0.3], default: [['#8fe9ff', '#ffd98a'], 0.5],
};
let materials = null;
function getMaterials() {
  if (materials) return materials;
  const halo = canvasTexture(4, 64, (g) => { for (let y = 0; y < 64; y++) { const k = 1 - Math.abs(y - 31.5) / 32; g.fillStyle = `rgb(${Array(3).fill(Math.round(255 * k * k)).join()})`; g.fillRect(0, y, 4, 1); } }, true);
  const pulse = canvasTexture(256, 64, (g) => { for (let x = 0; x < 256; x++) for (let y = 0; y < 64; y += 2) { const k = 1 - Math.abs(y - 31) / 32, p = Math.max(0, 1 - Math.abs(x - 40) / 34); g.fillStyle = `rgb(${Array(3).fill(Math.round(255 * k * k * (0.35 + p))).join()})`; g.fillRect(x, y, 1, 2); } }, true);
  const lit = {}, rand = random(31);
  const add = { vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending };
  materials = {
    solid: new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide }),
    glow: new T.MeshBasicMaterial({ vertexColors: true, fog: false }),
    // userData.surge says how a material reacts when a transformation's energy wave passes over it
    loose: new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, userData: { surge: 'loose' } }),
    machine: new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, userData: { surge: 'machine' } }),
    lamp: new T.MeshBasicMaterial({ vertexColors: true, fog: false, userData: { surge: 'lamp' } }),
    rail: new T.MeshBasicMaterial({ vertexColors: true, fog: false, userData: { surge: 'rail' } }),
    beacon: new T.MeshBasicMaterial({ vertexColors: true, transparent: true, fog: false }),
    glass: new T.MeshBasicMaterial({ ...add, opacity: 0.16 }),
    halo: new T.MeshBasicMaterial({ ...add, map: pulse, opacity: 0.5, fog: false, userData: { surge: 'rail' } }),
    line: new T.MeshBasicMaterial({ ...add, map: halo, opacity: 0.3, fog: false }),
    lit: (key) => lit[key] || (lit[key] = new T.MeshLambertMaterial({ vertexColors: true, emissive: '#ffffff', emissiveIntensity: 1.15, emissiveMap: windowTexture(rand, ...(WINDOWS[key] || WINDOWS.default)) })),
    animate(t) { materials.beacon.opacity = 0.35 + 0.65 * Math.max(0, Math.sin(t * 3)); pulse.offset.x = -(t * 0.55) % 1; },
  };
  return materials;
}
function meshes(parent, geometry, key, { shadows, skip = [] } = {}) {
  const M = getMaterials();
  for (const kind in geometry) {
    if (skip.includes(kind)) continue;
    const mat = kind === 'lit' ? M.lit(key) : kind === 'jib' ? M.solid : M[kind];
    for (const g of [].concat(geometry[kind])) {
      const mesh = new T.Mesh(g, mat);
      if (shadows && ['solid', 'lit', 'loose', 'machine'].includes(kind)) mesh.castShadow = mesh.receiveShadow = true;
      if (mat.transparent) mesh.renderOrder = 2;
      parent.add(mesh);
    }
  }
}
function cityGround(key) {
  const c = groundSheet(SITES[key], STREETS[key] || STREETS.default, 0.25), m = new T.Mesh(c.geometry, c.material);
  m.receiveShadow = true;
  m.renderOrder = 1; // before other see-through layers
  return m;
}
function nameSign(key, title) {
  const s = SITES[key];
  const tex = canvasTexture(1024, 160, (g) => {
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 92px Orbitron, Inter, sans-serif';
    g.shadowColor = s.color; g.shadowBlur = 26; g.fillStyle = s.color; g.fillText(title, 512, 78, 980);
    g.shadowBlur = 0; g.fillStyle = '#ffffff'; g.fillText(title, 512, 78, 980);
  });
  const sprite = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  sprite.renderOrder = 4;
  return sprite;
}

// ---- the planet seen from space ---------------------------------------------------------------
// Land, sea and clouds only. The railway shows as hair-thin threads of light; no city can be made out from orbit.
export function createGlobeWorld({ surface, tilt, pos, quality, stations }) {
  const M = getMaterials(), root = new T.Group(), v = new T.Vector3(), q = new T.Quaternion();
  root.scale.setScalar(1 / R); // the surface mesh is a unit sphere scaled to the planet's radius
  surface.add(root);
  for (const l of LINES) {
    const b = createBatch(), level = (s) => 7 - l.frame(s, frame).h, frame = newFrame();
    b.add('line', sweep(l, 0, l.length, [[-9, 0], [9, 0]], { closed: false, step: 24, rise: level }), null, l.color);
    root.add(new T.Mesh(b.merge().line, M.line));
  }
  const hub = SITES['transfer-station'].n, keys = stations().map((s) => s.key).filter((k) => SITES[k]);
  return {
    buildStep: () => buildNext(keys, quality), // one slice of building work; false once everything is ready
    // Turn the home region toward an approaching visitor while the planet is still a distant disc.
    turnHub(from, dt) {
      v.copy(from).sub(pos).applyQuaternion(tilt.getWorldQuaternion(q).invert());
      const want = Math.atan2(v.x, v.z) - Math.atan2(hub.x, hub.z), d = want - surface.rotation.y;
      surface.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt / 0.35));
    },
    update(time) { M.animate(time); },
  };
}

// Boats crossing the harbor and rivers, each drawing a white wake.
function createBoats(map, quality) {
  const hub = SITES['transfer-station'], group = new T.Group(), rand = random(55), routes = [];
  for (let i = 0; i < 4000 && routes.length < (quality > 0.8 ? 34 : 16); i++) {
    const river = rand() < 0.4, x = river ? [-652, -270, 272][(rand() * 3) | 0] + (rand() - 0.5) * 50 : (rand() - 0.5) * 1100, z = river ? -600 + rand() * 700 : 270 + rand() * 450;
    const a = river ? (rand() < 0.5 ? 0 : Math.PI) + (rand() - 0.5) * 0.1 : rand() * 6.283, l = river ? 260 : 120 + rand() * 260;
    let ok = true;
    for (let k = -1.1; k <= 1.1 && ok; k += 0.1) for (const e of [-14, 14]) if (!map.water(x + Math.sin(a) * k * l / 2 + Math.cos(a) * e, z + Math.cos(a) * k * l / 2 - Math.sin(a) * e)) ok = false;
    if (ok) routes.push({ x, z, a, l, v: 7 + rand() * 9, s: rand() * l, k: 0.7 + rand() * 1.1 });
  }
  const b = createBatch(), I = new T.Matrix4();
  b.add('hull', new T.BoxGeometry(2.6, 1.6, 9).translate(0, 0.6, 0), I, '#f2f5f8'); b.add('hull', new T.CylinderGeometry(0.1, 1.84, 4, 4).rotateY(0.785).rotateX(1.571).scale(1, 0.62, 1).translate(0, 0.6, 6.4), I, '#f2f5f8'); b.add('hull', new T.BoxGeometry(1.8, 1.5, 4).translate(0, 2, -1), I, '#5b7f9e');
  const wake = canvasTexture(64, 256, (g) => {
    for (let y = 0; y < 256; y += 2) { const k = y / 256, w = 5 + k * 24; g.fillStyle = `rgba(255,255,255,${(0.9 * (1 - k) ** 1.4).toFixed(3)})`; g.fillRect(32 - w, y, 2 + k * 3, 2); g.fillRect(30 + w - k * 3, y, 2 + k * 3, 2); g.fillStyle = `rgba(255,255,255,${(0.6 * (1 - k) ** 2.4).toFixed(3)})`; g.fillRect(32 - 4 - k * 6, y, 8 + k * 12, 2); }
  });
  const hulls = new T.InstancedMesh(b.merge().hull, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }), routes.length);
  const trails = new T.InstancedMesh(new T.PlaneGeometry(8, 52).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(0, 0.35, -24), new T.MeshBasicMaterial({ map: wake, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 }), routes.length);
  hulls.frustumCulled = trails.frustumCulled = false;
  trails.renderOrder = 1;
  group.add(hulls, trails);
  const m = new T.Matrix4(), k = new T.Matrix4();
  return {
    group,
    update(time) {
      routes.forEach((r, i) => {
        // out along the route and back again, turning on the spot at each end while the wake fades to nothing
        const lap = (r.s + time * r.v) % (r.l * 2), back = lap > r.l, d = back ? r.l * 2 - lap : lap, ease = Math.min(1, Math.min(d, r.l - d) / 24);
        const p = d - r.l / 2;
        groundMatrix(hub, r.x + Math.sin(r.a) * p, r.z + Math.cos(r.a) * p, 0, r.a + (back ? Math.PI : 0), m);
        hulls.setMatrixAt(i, m.multiply(k.makeScale(r.k, r.k, r.k)));
        trails.setMatrixAt(i, m.multiply(k.makeScale(1, 1, Math.max(0.02, ease))));
      });
      hulls.instanceMatrix.needsUpdate = trails.instanceMatrix.needsUpdate = true;
    },
  };
}

// ---- the world you fly through -----------------------------------------------------------------
export function createInnovationPrime(id, stations, index, quality, planetUniforms) {
  const th = interiorTheme(id), scene = new T.Scene(), M = getMaterials();
  scene.fog = new T.FogExp2(th.fog, 0.0007);
  const map = getMap(quality);
  const air = makeAtmosphere(scene, th, quality);
  const world = new T.Group(); // the planet, turning under the character; its centre sits R below the ground
  world.position.y = -R;
  scene.add(world);

  const placed = stations.filter((s) => SITES[s.key]), keys = placed.map((s) => s.key), data = build(keys, quality);
  const animated = [], animate = (fn) => animated.push(fn), shadows = quality > 0.8;

  // Ground: the planet's own map far away, the painted region near the cities, and streets, blocks and grain added
  // per pixel, so it stays sharp from cloud height down to the pavement.
  const ground = new T.MeshLambertMaterial({ map: planetUniforms.uMap.value, userData: { surgeWater: 'ipSea' } });
  ground.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uRegion: { value: map.colour }, uMask: { value: map.mask }, uTime: tide });
    s.vertexShader = 'varying vec3 vP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
    s.fragmentShader = `#define OCTAVES 1\nvarying vec3 vP; uniform sampler2D uRegion, uMask; uniform float uTime; float ipSea; ${NOISE} ${MAP_GLSL}\n` + s.fragmentShader.replace('#include <map_fragment>', `
      vec3 dir = normalize(vP), base = texture2D(map, vMapUv).rgb; float away = length(vViewPosition);
      ipSea = smoothstep(.04, .12, base.b - base.r - .02) * step(base.g, .5);
      vec2 m = ipMap(dir), uvM = ipUv(m); vec2 gx = dFdx(uvM), gy = dFdy(uvM);
      if (abs(m.x) < 1040. && abs(m.y) < 1040.) {
        vec4 c = textureGrad(uRegion, uvM, gx, gy); vec3 k = textureGrad(uMask, uvM, gx, gy).rgb;
        base = mix(base, c.rgb, c.a); ipSea = mix(ipSea, 1. - smoothstep(.35, .65, k.r), c.a);
        // the street grid, on the same spacing and angle as the buildings
        float a = ipAngle(m), ca = cos(a), sa = sin(a); vec2 b = vec2(m.x * ca - m.y * sa, m.x * sa + m.y * ca) / ${BLOCK.toFixed(1)}, cell = floor(b), f = abs(fract(b) - .5);
        float px = max(fwidth(b.x), fwidth(b.y)), edge = max(f.x, f.y), town = smoothstep(.5, .8, k.g) * (1. - ipSea);
        float road = smoothstep(.385 - px, .385 + px, edge), avenue = step(.5, 1. - step(.5, mod(cell.x, 5.)));
        float lane = smoothstep(.485 - px, .49, edge) * step(.5, fract((f.x > f.y ? b.y : b.x) * 4.)) * smoothstep(.06, .01, px);
        vec3 lot = base * (.74 + .5 * hash13(vec3(cell, 4.)));
        base = mix(base, mix(lot, vec3(.2, .21, .24), road * .85) + lane * .4, town);
      }
      float n = noise3(dir * 260.) * .55 + noise3(dir * 570.) * .3 + .08, g = away < 220. ? noise3(vP * .55) : .5;
      base *= mix(.78 + n * .42 + (g - .5) * .3 * smoothstep(220., 20., away), 1., ipSea);
      diffuseColor.rgb = pow(base, vec3(2.2)) * 1.25;`).replace('#include <opaque_fragment>', `
      #if NUM_DIR_LIGHTS > 0
      if (ipSea > .02) {
      vec3 ripple = (vec3(noise3(vP * .16 + uTime * .5), noise3(vP * .16 + 40. - uTime * .4), noise3(vP * .16 + 90.)) - .5) * .16;
      float glint = max(dot(normalize(normal + ripple), normalize(directionalLights[0].direction + normalize(vViewPosition))), 0.);
      outgoingLight += ipSea * (vec3(1., .95, .85) * pow(glint, 160.) * .7 + vec3(.16, .3, .42) * pow(1. - max(dot(normal, normalize(vViewPosition)), 0.), 4.));
      }
      #endif
      #include <opaque_fragment>`);
  };
  const tide = { value: 0 };
  const globe = new T.Mesh(new T.SphereGeometry(R, quality > 0.8 ? 256 : 160, quality > 0.8 ? 160 : 100), ground);
  globe.receiveShadow = true;
  globe.renderOrder = 1; // after the buildings, which hide much of it
  world.add(globe);

  // clouds: a drifting layer you come down through; it thins out right around the camera
  const { uPush, uPushK, uFlareC, uFlare } = scene.userData.sky; // a strong transformation parts the clouds around the character
  const cloudU = { uDeck: planetUniforms.uDeck, uHaze: { value: new T.Vector3() }, uPush, uPushK, uFlareC, uFlare };
  const clouds = new T.Mesh(new T.SphereGeometry(R + CLOUDS, 128, 80), new T.ShaderMaterial({
    uniforms: cloudU, transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: 'varying vec3 vP, vW; varying vec2 vUv; void main(){ vP = position; vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vP, vW; varying vec2 vUv; uniform sampler2D uDeck; uniform vec3 uHaze, uFlareC; uniform float uPush, uPushK, uFlare; ${NOISE.split('float fbm')[0]} ${MAP_GLSL}
      void main(){ vec2 k = texture2D(uDeck, vUv).rg; if (k.r < .01) discard;
        float away = length(vW - cameraPosition), d = away < 900. ? clamp(k.r + (noise3(vP * .11) - .5) * .34 * (1. - k.r), 0., 1.) : k.r;
        float clear = .22 + .78 * smoothstep(330., 760., length(ipMap(normalize(vP)) - vec2(0., 40.))); // keep the view of the cities open
        vec3 c = mix(vec3(1.), vec3(.66,.74,.86), clamp(k.g * .55 + (1. - d) * .1, 0., 1.));
        float gap = length(vW.xz - cameraPosition.xz) / 260. - uPush, open = 1. - uPushK * smoothstep(.3, -.5, gap) * .92, rim = uPushK * exp(-gap * gap * 5.);
        c = mix(uHaze, c + uFlareC * (uFlare * .35 + rim * .5), exp(-away * .00055)); gl_FragColor = vec4(c, min(1., d * (1. + rim * .6)) * open * .94 * clear * smoothstep(20., 150., away)); }`,
  }));
  clouds.renderOrder = 3;
  world.add(clouds);

  const colliders = [...data.rail.colliders, ...data.land.colliders, ...data.sprawl.colliders];
  for (const s of data.sites) {
    meshes(world, s.geometry, s.key, { shadows, skip: ['jib'] });
    world.add(cityGround(s.key));
    if (s.live) s.live((o) => world.add(o), animate);
    colliders.push(...s.colliders);
  }
  meshes(world, data.rail.geometry, 'rail', { shadows });
  meshes(world, data.land.geometry, 'default', { shadows });
  for (const g of data.sprawl.chunks) { const m = new T.Mesh(g, M.lit('sprawl')); m.castShadow = m.receiveShadow = shadows; world.add(m); }
  const trains = data.trains.view(shadows);
  world.add(trains);
  const boats = createBoats(map, quality);
  world.add(boats.group);

  // project displays and city names
  const up = new T.Vector3(0, 1, 0), v = new T.Vector3(), w = new T.Vector3(), q = new T.Quaternion(), qi = new T.Quaternion(), n = new T.Vector3(), prev = new T.Vector3();
  const signs = [];
  const boards = placed.map((st, i) => {
    const s = SITES[st.key], b = makeBoard(st, th, i, s.color);
    groundMatrix(s, s.board.x, s.board.z).decompose(b.group.position, b.group.quaternion, b.group.scale);
    b.group.quaternion.normalize();
    world.add(b.group);
    b.home = groundDir(s, s.board.x, s.board.z).multiplyScalar(R + 16.5);
    b.back = b.group.quaternion.clone().invert();
    b.center = new T.Vector3();
    b.index = stations.indexOf(st);
    b.panel.userData.board = i;
    colliders.push({ dir: groundDir(s, s.board.x, s.board.z), r: 5.6, top: 1.6 });
    const sign = nameSign(st.key, st.title);
        sign.position.copy(s.n).multiplyScalar(R + (st.key === 'ledger-city' ? 166 : 116));
    world.add(sign);
    signs.push({ sprite: sign, s });
    return b;
  });

  const regions = world.children.filter((o) => o.geometry && o.geometry.userData.region);
  const local = []; // colliders near the character, in the character's flat frame
  const api = {
    id, radius: R, theme: th, scene, boards, colliders: local, name: th.arrive, ceiling: CEILING, entryHeight: ENTRY,
    floorAt: () => 0,
    glide: ENTRY - 60, // on arrival, stay high enough to take in the whole region
    // The higher you are, the faster you cover ground, so the drop from cloud height to street level stays quick.
    tuning(base, y) { const k = 1 + Math.min(1, Math.max(0, y - 12) / 560) * 6; pace.cruise = base.cruise * k; pace.boost = base.boost * k; pace.hover = base.hover * k; pace.turn = base.turn; return pace; },
    normal: (out) => out.copy(up).applyQuaternion(qi.copy(world.quaternion).invert()),

    // Turn the planet so the visitor comes in over `normal`, still heading along `forward` (both in planet space).
    // Without them, come in over the harbor from the south, with all three cities ahead.
    arrive(normal, forward) {
      const top = normal ? normal.clone() : groundDir(SITES['transfer-station'], 60, 860);
      const ahead = normal ? forward.clone() : SITES['transfer-station'].n.clone();
      ahead.addScaledVector(top, -ahead.dot(top));
      if (ahead.lengthSq() < 0.02) ahead.copy(SITES['transfer-station'].n).addScaledVector(top, -SITES['transfer-station'].n.dot(top));
      ahead.normalize();
      const m = new T.Matrix4().makeBasis(v.crossVectors(top, ahead.clone().negate()), top, ahead.clone().negate());
      world.quaternion.setFromRotationMatrix(m).invert();
      refresh(ENTRY);
    },
    // The character has moved p.x, p.z sideways: turn the planet by that much instead. `shift` is how the ground moved.
    travel(p, shift) {
      const d = Math.hypot(p.x, p.z);
      shift.set(-p.x, 0, -p.z);
      if (d > 1e-5) {
        w.set(-p.z / d, 0, p.x / d);
        world.quaternion.premultiply(q.setFromAxisAngle(w, d / (R + p.y))).normalize();
        p.x = p.z = 0;
      }
      refresh(p.y);
    },
    // Elevated track is solid from above and below.
    collide(p) {
      api.normal(n);
      for (const l of LINES) {
        const s = l.nearest(n), f = l.frame(s, frame);
        v.copy(n).multiplyScalar(R + p.y).addScaledVector(f.n, -(R + p.y));
        const across = Math.abs(v.dot(f.side)), along = Math.abs(v.dot(f.t)), dy = p.y - f.h;
        if (across > (l.closed ? 5.6 : 3.4) || along > 5 || dy > 1.5 || dy < -3.2) continue;
        p.y = dy > -0.9 ? f.h + 1.5 : f.h - 3.2;
      }
    },
    near(pos) {
      let best = null, bd = 46;
      for (const b of boards) { const d = b.center.distanceTo(pos); if (d < bd) { bd = d; best = b; } }
      return best;
    },
    update(dt, time, pos, near) {
      // the horizon drops as you climb, so the sky opens up below eye level
      const high = Math.min(1, pos.y / 620);
      air.update(time, pos, Math.sqrt(1 - (R / (R + pos.y)) ** 2), pos.y, high);
      scene.fog.density = 0.00075 - high * 0.0005;
      cloudU.uHaze.value.copy(air.haze);
      tide.value = time;
      clouds.rotation.y = time * 0.0009;
      boats.update(time);
      M.animate(time);
      data.trains.step(dt);
      trains.userData.place();
      for (const fn of animated) fn(time, dt);
      qi.copy(world.quaternion).invert();
      v.copy(pos).setY(pos.y + R).applyQuaternion(qi);
      // skip the parts of the railway that are below the horizon
      const sight = Math.acos(R / (R + pos.y + 60)) + Math.acos(R / (R + 80)), at = v.length();
      for (const m of regions) { const g = m.geometry.userData.region; m.visible = Math.acos(Math.max(-1, Math.min(1, g.dir.dot(v) / at))) < sight + g.wide; }
      for (const b of boards) {
        w.copy(v).sub(b.group.position).applyQuaternion(b.back);
        b.turn(Math.atan2(w.x, w.z), dt, time, b === near);
      }
      for (const { sprite, s } of signs) { const d = Math.acos(Math.min(1, s.n.dot(w.copy(v).normalize()))) * R; const size = Math.min(110, Math.max(34, Math.hypot(d, pos.y) * 0.19)); sprite.scale.set(size, size * 0.156, 1); sprite.material.opacity = Math.min(1, Math.max(0, (d + pos.y - 80) / 60)) * Math.min(1, Math.max(0, (1500 - d) / 300)); sprite.visible = sprite.material.opacity > 0.01; }
    },
  };
  const frame = newFrame(), pace = {}, close = [], closeAt = new T.Vector3();
  function refresh(y) {
    world.updateMatrixWorld();
    local.length = 0;
    api.normal(n);
    // shortlist what is within reach, and redo the list only after moving some way
    if (closeAt.distanceTo(n) > 40 / R) { closeAt.copy(n); close.length = 0; const wide = Math.cos(92 / R); for (const c of colliders) if (c.dir.dot(n) > wide) close.push(c); }
    const reach = Math.cos(48 / R);
    for (const c of close) {
      const k = c.dir.dot(n);
      if (k < reach) continue;
      v.copy(c.dir).applyQuaternion(world.quaternion);
      const g = Math.acos(Math.min(1, k)) * (R + y), h = Math.hypot(v.x, v.z) || 1;
      local.push({ x: (v.x / h) * g, z: (v.z / h) * g, r: c.r, top: c.top });
    }
    for (const b of boards) b.center.copy(b.home).applyQuaternion(world.quaternion).y -= R;
  }
  api.debug = { world, SITES, LINES, line, trains: data.trains.trains, faceSite(key, x, z, hx, hz) { const s = SITES[key]; api.arrive(groundDir(s, x, z), groundDir(s, hx, hz).sub(groundDir(s, x, z))); } };
  refresh(0);
  return api;
}
