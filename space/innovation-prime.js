// Innovation Prime: a round, rail-linked civilization with one destination per software project.
// Seen from space it is a natural planet; the cities appear once you enter, the way they do on Earth.
// createGlobeWorld prepares the planet in space; createInnovationPrime is the world you come out above.
import * as T from '../vendor/three.min.js';
import { R, SITES, LINES, groundDir, groundMatrix, railDistance, newFrame } from './innovation-layout.js';
import { MAP_GLSL, DISTRICTS, BLOCK, districtAt, getMap, releaseMap } from './innovation-map.js';
import { createBatch, splitRegions, createBlocks, sweep, box, trackMatrix, windowUv, createTrains } from './innovation-kit.js';
import { buildSite, STREETS, random } from './innovation-cities.js';
import { getMaterials, meshes, siteGround, createBoats, createRoundWorld } from './round-world.js';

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
export function releasePrime() { shared = null; releaseMap(); }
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

// ---- the world you fly through -----------------------------------------------------------------
export function createInnovationPrime(id, stations, quality, planetUniforms) {
  const map = getMap(quality), placed = stations.filter((s) => SITES[s.key]), data = build(placed.map((s) => s.key), quality);
  return createRoundWorld({
    id, stations, quality, planetUniforms, map, farSide: true, arrival: [60, 860],
    places: placed.map((st) => ({ station: st, index: stations.indexOf(st), site: SITES[st.key], signHeight: st.key === 'ledger-city' ? 166 : 116 })),
    ground: { glsl: MAP_GLSL, sea: 'smoothstep(.04, .12, base.b - base.r - .02) * step(base.g, .5)', block: BLOCK },
    colliders: [...data.rail.colliders, ...data.land.colliders, ...data.sprawl.colliders, ...data.sites.flatMap((s) => s.colliders)],
    decks: LINES.map((l) => ({ line: l, half: l.closed ? 5.6 : 3.4 })),
    fill({ world, animate, shadows, M }) {
      for (const s of data.sites) {
        meshes(world, s.geometry, s.key, { shadows, skip: ['jib'] });
        world.add(siteGround(SITES[s.key], STREETS[s.key] || STREETS.default, quality));
        if (s.live) s.live((o) => world.add(o), animate);
      }
      meshes(world, data.rail.geometry, 'rail', { shadows });
      meshes(world, data.land.geometry, 'default', { shadows });
      for (const g of data.sprawl.chunks) { const m = new T.Mesh(g, M.lit('sprawl')); m.castShadow = m.receiveShadow = shadows; world.add(m); }
      const trains = data.trains.view(shadows);
      world.add(trains);
      animate((t, dt) => { data.trains.step(dt); trains.userData.place(); });
      // boats on the rivers and in the harbor
      const boats = createBoats(map, quality > 0.8 ? 34 : 16, (rand) => {
        const river = rand() < 0.4, x = river ? [-652, -270, 272][(rand() * 3) | 0] + (rand() - 0.5) * 50 : (rand() - 0.5) * 1100, z = river ? -600 + rand() * 700 : 270 + rand() * 450;
        return { x, z, a: river ? (rand() < 0.5 ? 0 : Math.PI) + (rand() - 0.5) * 0.1 : rand() * 6.283, l: river ? 260 : 120 + rand() * 260 };
      });
      world.add(boats.group);
      animate(boats.update);
    },
  });
}
