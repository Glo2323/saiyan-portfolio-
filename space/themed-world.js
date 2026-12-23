// Builds the five themed planets from their descriptions in worlds/. Each description names its coast, districts,
// places, roads and scenery; this file turns that into a painted map, a town, a road network and moving traffic,
// and hands it to the shared round world. Everything is built in small steps, so it can happen while you fly.
import * as T from '../vendor/three.min.js';
import { R, REGION, HUB, site, route, groundDir, lineDistance, newFrame } from './innovation-layout.js';
import { coast, canvas, texture, path, inside, hash, mapGlsl } from './innovation-map.js';
import { createBatch, sweep, trackMatrix } from './innovation-kit.js';
import { kit, random } from './innovation-cities.js';
import { getMaterials, meshes, siteGround, createBoats, createRoundWorld } from './round-world.js';
import { ORIGIN } from './worlds/origin-prime.js';
import { NEXUS } from './worlds/tech-nexus.js';
import { TRAINING } from './worlds/training-grounds.js';
import { LEADERSHIP } from './worlds/leadership-core.js';
import { CAREER } from './worlds/career-mission.js';

const WORLDS = { about: ORIGIN, skills: NEXUS, learning: TRAINING, leadership: LEADERSHIP, career: CAREER };
const W = REGION, tau = Math.PI * 2;

// ---- map -----------------------------------------------------------------------------------------
// colour fades into the planet's own surface at the edge; mask: red = solid ground, green = streets.
function paintMap(def, quality) {
  const land = def.land.map((p, i) => coast(p, def.rough ?? 14, i + 1, false));
  const parks = (g) => { for (const [x, z, r] of def.parks || []) { g.beginPath(); g.arc(x, z, r, 0, tau); g.fill(); } };
  const colour = canvas(quality > 0.8 ? 2048 : quality > 0.6 ? 1024 : 768, (g) => {
    g.lineJoin = 'round';
    def.paint(g, { land, W, inside: (p, fn) => inside(g, p, fn), outline: (p) => path(g, p), hash });
    g.globalCompositeOperation = 'destination-in';
    const f = g.createRadialGradient(0, 0, W * 0.7, 0, 0, W * 0.98); f.addColorStop(0, '#000'); f.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = f; g.fillRect(-W, -W, W * 2, W * 2);
  });
  const mask = canvas(1024, (g) => {
    g.fillStyle = '#000'; g.fillRect(-W, -W, W * 2, W * 2);
    for (const p of land) {
      g.fillStyle = '#f00'; path(g, p); g.fill();
      inside(g, p, () => { g.fillStyle = '#ff0'; for (const d of def.districts) g.fillRect(d.x[0], d.z[0], d.x[1] - d.x[0], d.z[1] - d.z[0]); g.fillStyle = '#f00'; parks(g); g.strokeStyle = '#f00'; g.lineWidth = 9; path(g, p); g.stroke(); });
    }
    if (def.cut) def.cut(g); // rivers and canyons, taken out of the land again
  });
  const data = mask.g.getImageData(0, 0, 1024, 1024).data;
  const read = (x, z, ch) => { const i = Math.round((x / W + 1) * 512), j = Math.round((z / W + 1) * 512); return i < 0 || j < 0 || i > 1023 || j > 1023 ? 0 : data[(j * 1024 + i) * 4 + ch] / 255; };
  return { colour: texture(colour.c), mask: texture(mask.c), land: (x, z) => read(x, z, 0) > 0.5, city: (x, z) => read(x, z, 1) > 0.6, water: (x, z) => Math.hypot(x, z) < W * 0.72 && read(x, z, 0) < 0.1 };
}

// ---- town and countryside -------------------------------------------------------------------------
// Copies small objects into a few large geometries, one set per map square, so squares out of view cost nothing.
function createField() {
  const chunks = new Map(), colliders = [], dir = new T.Vector3(), q = new T.Quaternion(), turn = new T.Quaternion(), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), tone = new T.Color(), UP = new T.Vector3(0, 1, 0);
  return {
    chunks, colliders,
    add(x, z, { shape, scale = [1, 1, 1], yaw = 0, tint, r = 0, top = 0 }) {
      groundDir(HUB, x, z, dir);
      if (r) colliders.push({ dir: dir.clone(), r, top });
      q.setFromUnitVectors(HUB.n, dir).multiply(HUB.quat).multiply(turn.setFromAxisAngle(UP, yaw));
      X.set(1, 0, 0).applyQuaternion(q); Y.set(0, 1, 0).applyQuaternion(q); Z.set(0, 0, 1).applyQuaternion(q);
      tone.set(tint || '#ffffff');
      const key = `${Math.floor(x / 350)},${Math.floor(z / 350)}`;
      if (!chunks.has(key)) chunks.set(key, {});
      const kinds = chunks.get(key), [a, b, c] = scale, ox = dir.x * R, oy = dir.y * R, oz = dir.z * R;
      for (const kind in shape) {
        const out = kinds[kind] || (kinds[kind] = { position: [], normal: [], uv: [], color: [] }), P = shape[kind].attributes, p = P.position.array, n = P.normal.array, k = P.color.array, plain = kind === 'glow' || kind === 'lamp';
        for (let i = 0; i < p.length; i += 3) {
          const px = p[i] * a, py = p[i + 1] * b, pz = p[i + 2] * c, nx = n[i] / a, ny = n[i + 1] / b, nz = n[i + 2] / c, l = Math.hypot(nx, ny, nz) || 1;
          out.position.push(ox + X.x * px + Y.x * py + Z.x * pz, oy + X.y * px + Y.y * py + Z.y * pz, oz + X.z * px + Y.z * py + Z.z * pz);
          out.normal.push((X.x * nx + Y.x * ny + Z.x * nz) / l, (X.y * nx + Y.y * ny + Z.y * nz) / l, (X.z * nx + Y.z * ny + Z.z * nz) / l);
          out.color.push(plain ? k[i] : k[i] * tone.r, plain ? k[i + 1] : k[i + 1] * tone.g, plain ? k[i + 2] : k[i + 2] * tone.b);
        }
        for (const u of P.uv.array) out.uv.push(u);
      }
    },
    *geometry() {
      const out = [];
      for (const kinds of chunks.values()) {
        const g = {};
        for (const kind in kinds) { g[kind] = new T.BufferGeometry(); for (const name in kinds[kind]) g[kind].setAttribute(name, new T.BufferAttribute(new Float32Array(kinds[kind][name]), name === 'uv' ? 2 : 3)); yield; }
        out.push(g);
      }
      return out;
    },
  };
}

function* settle(def, map, sites, lines, quality) {
  const field = createField(), rand = random(2024), at = new T.Vector3(), share = quality > 0.8 ? 1 : 0.55;
  const spot = (x, z) => { groundDir(HUB, x, z, at); let gap = 1e9; for (const s of sites) gap = Math.min(gap, Math.acos(Math.min(1, s.n.dot(at))) * R - s.radius); return { gap, road: lineDistance(lines, at) }; };
  // the open lane in front of each display, so you can see it and fly up to it
  const lane = (x, z) => def.sites.some((s) => Math.abs(x - s.east) < 26 && z > s.south && z < s.south + s.radius + 90);
  const block = def.block || 23;
  for (const d of def.districts) {
    const c = Math.cos(d.angle || 0), s = Math.sin(d.angle || 0), n = Math.ceil(1500 / block);
    for (let i = -n; i < n; i++, yield) for (let j = -n; j < n; j++) for (let k = 0; k < 4; k++) {
      const u = (i + (k & 1 ? 0.7 : 0.3)) * block, v = (j + (k & 2 ? 0.7 : 0.3)) * block, x = u * c + v * s, z = -u * s + v * c;
      if (x < d.x[0] || x > d.x[1] || z < d.z[0] || z > d.z[1] || rand() > d.fill * share) continue;
      if (!map.city(x, z) || !map.city(x + 5, z + 5) || !map.city(x - 5, z - 5) || lane(x, z)) continue;
      const p = spot(x, z);
      if (p.gap < 6 || p.road < 15) continue;
      field.add(x, z, def.town({ rand, near: Math.max(0, 1 - p.gap / 170), district: d, yaw: d.angle || 0 }));
    }
  }
  const { count, reach = 930, on = 'land', make } = def.wild;
  for (let i = 0; i < count * share; i++) {
    if (i % 60 === 0) yield;
    const a = rand() * tau, r = Math.sqrt(rand()) * reach, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (map[on](x, z) !== true || map.city(x, z) || lane(x, z)) continue;
    const p = spot(x, z);
    if (p.gap < 4 || p.road < 12) continue;
    const o = make({ rand, gap: p.gap, road: p.road, r });
    if (o && o.r < Math.min(p.gap + 6, p.road)) field.add(x, z, o);
  }
  const chunks = yield* field.geometry();
  return { chunks, colliders: field.colliders };
}

// ---- roads ------------------------------------------------------------------------------------------
function* network(def, lines, map) {
  const b = createBatch(), colliders = [], up = new T.Vector3(), f = newFrame();
  for (const l of lines) {
    const o = def.roads[l.name], w = o.width;
    if (o.deck) {
      b.add('solid', sweep(l, 0, l.length, [[-w, 0], [w, 0], [w, -0.5], [w * 0.4, -1.8], [-w * 0.4, -1.8], [-w, -0.5]]), null, o.deck);
      for (const e of [-1, 1]) { b.add('rail', sweep(l, 0, l.length, [[-0.18, 0], [-0.18, 0.7], [0.18, 0.7], [0.18, 0]], { offset: e * w }), null, l.color); yield; }
      if (o.stripe) b.add('rail', sweep(l, 0, l.length, [[-o.stripe, 0.06], [o.stripe, 0.06]], { closed: false }), null, o.stripeColor || l.color);
      b.add('halo', sweep(l, 0, l.length, [[-w * 1.8, 0.1], [w * 1.8, 0.1]], { closed: false }), null, l.color);
      yield;
    }
    const put = (kind, geo, s, x, y, color, ground = false) => b.add(kind, geo, trackMatrix(l, s, x, y, ground), color);
    const solid = (s, x, r, top) => { up.setFromMatrixPosition(trackMatrix(l, s, x)).normalize(); colliders.push({ dir: up.clone(), r, top }); };
    for (let s = o.every / 2, i = 0; s < l.length - 2; s += o.every, i++) {
      l.frame(s, f);
      const x = f.n.dot(HUB.x), z = f.n.dot(HUB.z), k = Math.acos(Math.min(1, f.n.dot(HUB.n))) * R / (Math.hypot(x, z) || 1);
      o.post({ put, solid, s, i, h: f.h, water: !map.land(x * k, z * k) });
      if (i % 12 === 0) yield;
    }
  }
  return { geometry: b.merge(), colliders };
}

// Vehicles that run along the roads at a steady pace, drawn as one mesh per material. The shapes belong to the world's
// description and are needed again on the next visit, so each world draws its own copy.
function createMovers(list, lines, quality) {
  const M = getMaterials(), group = new T.Group(), f = newFrame(), m = new T.Matrix4(), z = new T.Vector3(), x = new T.Vector3(), p = new T.Vector3();
  const sets = list.map((o) => {
    const l = lines.find((q) => q.name === o.road), count = Math.max(2, Math.round(o.count * (quality > 0.8 ? 1 : 0.6)));
    const parts = Object.entries(o.shape).map(([kind, geo]) => { const i = new T.InstancedMesh(geo.clone(), M[kind], count); i.frustumCulled = false; i.castShadow = kind === 'solid' && quality > 0.8; group.add(i); return i; });
    return { ...o, l, count, parts };
  });
  return {
    group,
    update(time) {
      for (const o of sets) {
        for (let i = 0; i < o.count; i++) {
          const dir = o.lanes && i % 2 ? -1 : 1, room = o.l.closed ? o.l.length : o.l.length - 1;
          let s = ((i + (i % 3) * 0.12) / o.count) * room + time * o.speed * dir;
          s = ((s % room) + room) % room;
          o.l.frame(s, f);
          z.copy(f.t).multiplyScalar(-dir); x.crossVectors(f.n, z);
          m.makeBasis(x, f.n, z).setPosition(p.copy(f.n).multiplyScalar(R + f.h + (o.up || 0) + (o.bob ? Math.sin(time * 1.3 + i * 2) * o.bob : 0)).addScaledVector(f.side, (o.lanes || 0) * dir));
          for (const q of o.parts) q.setMatrixAt(i, m);
        }
        for (const q of o.parts) q.instanceMatrix.needsUpdate = true;
      }
    },
  };
}

// ---- building in steps ----------------------------------------------------------------------------------
function* construct(id, stations, quality) {
  const def = WORLDS[id], map = paintMap(def, quality);
  yield;
  // Places are matched to the page's sections in order. A section added later gets one of the spare plots.
  const plots = stations.map((st, i) => def.sites[i] || { east: -560 + (i - def.sites.length) * 160, south: 330, radius: 40, color: def.sites[0].color });
  plots.push(...(def.extras || [])); // landmarks without a display of their own
  const sites = plots.map((p) => site(p.east, p.south, p.radius, p.color, p.board || { x: 0, z: p.radius - 14 }));
  const named = Object.fromEntries(sites.map((s, i) => [i, s])), lines = Object.entries(def.routes).map(([name, r]) => route(name, { ...r, points: r.points.map(([x, z, h]) => ({ d: groundDir(HUB, x, z), h })) }, named));
  yield;
  const built = [];
  for (let i = 0; i < sites.length; i++) {
    const k = kit(`${id}-${i}`, random(4243 + i * 977), sites[i], (dir) => lineDistance(lines, dir));
    const live = plots[i].build ? plots[i].build(k, stations[i]) : null;
    built.push({ site: sites[i], plot: plots[i], geometry: k.batch.merge(), colliders: k.colliders, live });
    yield;
  }
  const roads = yield* network(def, lines, map);
  const town = yield* settle(def, map, sites, lines, quality);
  return { def, map, sites, lines, built, roads, town };
}
const jobs = new Map();
export const releaseWorld = (id) => jobs.delete(id); // the next visit builds it again
// Run a planet's building work for a few milliseconds. Returns false once it is ready.
export function buildStep(id, stations, quality, budget = 8) {
  let job = jobs.get(id);
  if (!job) jobs.set(id, job = { run: construct(id, stations(), quality) });
  if (job.data) return false;
  const until = performance.now() + budget;
  do { const r = job.run.next(); if (r.done) { job.data = r.value; return false; } } while (performance.now() < until);
  return true;
}

export function createThemedWorld(id, stations, quality, planetUniforms) {
  while (buildStep(id, () => stations, quality, 1e9));
  const { def, map, sites, lines, built, roads, town } = jobs.get(id).data;
  return createRoundWorld({
    id, stations, quality, planetUniforms, map, arrival: def.arrival || [40, 860],
    places: stations.map((station, index) => ({ station, index, site: sites[index], signHeight: built[index].plot.sign })),
    ground: { glsl: mapGlsl(def.districts.map((d) => ({ angle: 0, ...d }))), block: def.block, ...def.ground }, clouds: def.clouds,
    colliders: [...roads.colliders, ...town.colliders, ...built.flatMap((b) => b.colliders)],
    decks: lines.filter((l) => def.roads[l.name].deck).map((line) => ({ line, half: def.roads[line.name].width + 0.6 })),
    fill({ world, animate, shadows }) {
      for (const b of built) {
        meshes(world, b.geometry, id, { shadows });
        if (b.plot.streets) world.add(siteGround(b.site, b.plot.streets, quality));
        if (b.live) b.live((o) => world.add(o), animate);
      }
      meshes(world, roads.geometry, id, { shadows });
      for (const g of town.chunks) meshes(world, g, id, { shadows });
      if (def.movers) { const m = createMovers(def.movers, lines, quality); world.add(m.group); animate(m.update); }
      if (def.boats) { const b = createBoats(map, quality > 0.8 ? def.boats : def.boats >> 1, (r) => ({ x: (r() - 0.5) * 1300, z: (r() - 0.5) * 1300, a: r() * tau, l: 110 + r() * 240 })); world.add(b.group); animate(b.update); }
      if (def.scenery) def.scenery({ world, animate, lines, quality, sites });
    },
  });
}
