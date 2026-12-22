// Innovation Prime: a round, rail-linked civilization with one destination per software project.
// createGlobeWorld dresses the planet seen from space; createInnovationPrime is the same world at flying height.
import * as T from '../vendor/three.min.js';
import { NOISE } from './glsl.js';
import { interiorTheme, makeAtmosphere, makeBoard } from './interiors.js';
import { R, SITES, LINES, BAYS, line, latLon, groundDir, groundMatrix, railDistance, newFrame } from './innovation-layout.js';
import { createBatch, flatten, sweep, box, trackMatrix, canvasTexture, windowTexture, windowUv, createTrains, groundSheet } from './innovation-kit.js';
import { buildSite, STREETS, random } from './innovation-cities.js';

const PRESS = 0.5;       // how far tower and track heights are pressed down on the globe seen from space
const CEILING = 190;
const ENTRY = 135;

// Geometry and trains used by both views. Built in steps so the work can be spread over idle time.
let shared = null;
function buildNext(keys, quality) {
  if (!shared) shared = { sites: [] };
  const s = shared;
  if (s.sites.length < keys.length) { const key = keys[s.sites.length]; s.sites.push(buildSite(key, Object.keys(SITES).indexOf(key))); }
  else if (!s.rail) s.rail = buildRail();
  else if (!s.land) s.land = buildCountryside(quality);
  else if (!s.trains) s.trains = createTrains(quality);
  else return false;
  return true;
}
function build(keys, quality) { while (buildNext(keys, quality)); return shared; }

// ---- railway -------------------------------------------------------------------------------
function buildRail() {
  const b = createBatch(), colliders = [];
  for (const l of LINES) {
    const end = l.length, w = l.closed ? 5 : 2.8, lanes = l.closed ? [-2.7, 2.7] : [0];
    b.add('solid', sweep(l, 0, end, [[-w, -0.2], [-w, 0.5], [-w + 0.5, 0.5], [-w + 0.5, 0], [w - 0.5, 0], [w - 0.5, 0.5], [w, 0.5], [w, -0.2], [w * 0.45, -1.8], [-w * 0.45, -1.8]]), null, '#4c5f86');
    for (const e of [-1, 1]) b.add('rail', sweep(l, 0, end, box(-0.16, 0.16, 0.3, 0.72), { offset: e * w }), null, l.color);
    for (const x of lanes) b.add('rail', sweep(l, 0, end, box(-0.3, 0.3, 0, 0.16), { offset: x }), null, '#c9f5ff');
    b.add('halo', sweep(l, 0, end, [[-w * 2, 0.1], [w * 2, 0.1]], { closed: false }), null, l.color);
    // pylons, wider apart where the great bridges carry the track
    const spans = l.name === 'grand' ? BAYS.map((d) => l.nearest(d)) : [];
    for (let s = 12; s < end - 6; s += 24) {
      const f = l.frame(s, newFrame());
      if (spans.some((c) => Math.abs(c - s) < 46) || f.h < 4) continue;
      const under = LINES.some((o) => o !== l && o.samples.some((p) => p.h < f.h - 6 && p.n.dot(f.n) > Math.cos(9 / R)));
      if (under || (l.name === 'grand' && Math.abs(s - l.stops[1]) < 56)) continue;
      b.add('solid', new T.CylinderGeometry(0.9, 1.7, f.h - 1.4, 8), trackMatrix(l, s, 0, (f.h - 1.4) / 2, true), '#5d6f90');
      b.add('solid', new T.BoxGeometry(w * 1.5, 1.2, 2), trackMatrix(l, s, 0, -2), '#7d90b2');
      b.add('glow', new T.CylinderGeometry(1.05, 1.05, 0.4, 8), trackMatrix(l, s, 0, f.h * 0.62, true), l.color);
      colliders.push({ dir: f.n.clone(), r: 2, top: f.h - 1.4 });
    }
    // suspension bridges over the bays
    for (const c of spans) {
      for (const e of [-1, 1]) {
        const s = c + e * 44;
        for (const x of [-6.6, 6.6]) {
          b.add('solid', new T.BoxGeometry(1.8, 60, 2.6), trackMatrix(l, s, x, 28, true), '#dfe8f6');
          b.add('glow', new T.BoxGeometry(0.4, 52, 0.4), trackMatrix(l, s, x + Math.sign(x) * 1, 30, true), l.color);
          colliders.push({ dir: trackPoint(l, s, x), r: 2, top: 58 });
        }
        for (const y of [27, 44, 57]) b.add('solid', new T.BoxGeometry(12, 1.6, 2), trackMatrix(l, s, 0, y, true), '#dfe8f6');
        b.add('beacon', new T.SphereGeometry(1, 8, 6), trackMatrix(l, s, 0, 60, true), '#ffffff');
      }
      for (const x of [-6.6, 6.6]) {
        const cable = (s) => { const u = Math.abs(s - c) / 44; return u <= 1 ? 3 + 34 * u * u : Math.max(0.6, 37 * (1 - (u - 1) / 0.75)); };
        b.add('glow', sweep(l, c - 77, c + 77, box(-0.2, 0.2, 0, 0.4), { offset: x * 0.86, rise: cable }), null, '#ffe9b8');
        for (let s = c - 72; s <= c + 72; s += 6) { const h = cable(s); if (h > 1.5 && Math.abs(Math.abs(s - c) - 44) > 3) b.add('solid', new T.BoxGeometry(0.16, h, 0.16), trackMatrix(l, s, x * 0.86, h / 2), '#dfe8f6'); }
      }
    }
  }
  return { geometry: b.merge(), colliders };
}
function trackPoint(l, s, x) { return new T.Vector3().setFromMatrixPosition(trackMatrix(l, s, x)).normalize(); }

// Small settlements strung along the lines, so the land between cities is lived in.
function buildCountryside(quality) {
  const b = createBatch(), rand = random(777), colliders = [], n = quality > 0.8 ? 260 : 130, d = new T.Vector3(), q = new T.Quaternion(), Y = new T.Vector3(0, 1, 0), f = newFrame();
  const inCity = (dir, pad) => Object.values(SITES).some((s) => Math.acos(Math.min(1, s.n.dot(dir))) * R < s.radius + pad);
  const trims = ['#59e0ff', '#ffc861', '#8dffcf'];
  for (let i = 0; i < n; i++) {
    const l = LINES[(rand() * 2.4) | 0], hamlet = Math.floor(rand() * 26) * (l.length / 26) + rand() * 22;
    l.frame(hamlet, f);
    const off = (rand() < 0.5 ? -1 : 1) * (13 + rand() * 30);
    d.copy(f.n).multiplyScalar(R).addScaledVector(f.side, off).normalize();
    if (inCity(d, 4) || BAYS.some((c) => c.dot(d) > 0.982) || railDistance(d) < 11) continue;
    const m = (y) => new T.Matrix4().compose(d.clone().multiplyScalar(R + y), q.setFromUnitVectors(Y, d), new T.Vector3(1, 1, 1));
    const w = 3 + rand() * 4, h = 3 + rand() * rand() * 15, trim = trims[(rand() * 3) | 0];
    if (rand() < 0.3) { b.add('solid', new T.SphereGeometry(w * 0.9, 12, 6, 0, 6.283, 0, 1.571), m(0), '#a9bdd8'); b.add('glow', new T.TorusGeometry(w * 0.92, 0.16, 4, 20).rotateX(1.571), m(0.5), trim); }
    else { b.add('lit', windowUv(new T.BoxGeometry(w, h, w), w, h, rand()), m(h / 2), '#46658f'); b.add('glow', new T.BoxGeometry(w + 0.3, 0.3, w + 0.3), m(h), trim); }
    colliders.push({ dir: d.clone(), r: w * 0.7, top: h });
  }
  return { geometry: b.merge(), colliders };
}

// ---- materials -----------------------------------------------------------------------------
const WINDOWS = {
  'ledger-city': [['#ffd98a', '#ffe9b8', '#7ff5dc'], 0.62], 'transfer-station': [['#8fe9ff', '#ffffff', '#ffe6b0'], 0.7],
  'automation-lab': [['#c7b3ff', '#ffb066'], 0.34], default: [['#8fe9ff', '#ffd98a'], 0.5],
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
    line: new T.MeshBasicMaterial({ ...add, map: halo, opacity: 1, fog: false }),
    lit: (key) => lit[key] || (lit[key] = new T.MeshLambertMaterial({ vertexColors: true, emissive: '#ffffff', emissiveIntensity: 1.15, emissiveMap: windowTexture(rand, ...(WINDOWS[key] || WINDOWS.default)) })),
    animate(t) { materials.beacon.opacity = 0.35 + 0.65 * Math.max(0, Math.sin(t * 3)); pulse.offset.x = -(t * 0.55) % 1; },
  };
  return materials;
}
function meshes(parent, geometry, key, { press, shadows, skip = [] } = {}) {
  const M = getMaterials();
  for (const kind in geometry) {
    if (skip.includes(kind)) continue;
    const mat = kind === 'lit' ? M.lit(key) : kind === 'jib' ? M.solid : M[kind];
    const mesh = new T.Mesh(press ? flatten(geometry[kind], press) : geometry[kind], mat);
    if (shadows && ['solid', 'lit', 'loose', 'machine'].includes(kind)) mesh.castShadow = mesh.receiveShadow = true;
    if (mat.transparent) mesh.renderOrder = 2;
    parent.add(mesh);
  }
}
const sheets = {};
function cityGround(key, lift) {
  const s = SITES[key], c = sheets[key] || (sheets[key] = groundSheet(s, STREETS[key] || STREETS.default, 0.25));
  const m = new T.Mesh(lift ? flatten(c.geometry, lift) : c.geometry, c.material);
  m.receiveShadow = true;
  m.renderOrder = 1;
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
// Lives in the planet's own rotating frame. Detail arrives in steps as you close in: glowing lines and city
// lights first, then towers, stations and bridges, then moving trains.
export function createGlobeWorld({ surface, tilt, pos, radius, glow, quality, stations }) {
  const root = new T.Group();
  root.scale.setScalar(1 / R); // the surface mesh is a unit sphere scaled to the planet's radius
  surface.add(root);
  const M = getMaterials(), far = new T.Group(), near = new T.Group(), signs = [];
  root.add(far);
  for (const l of LINES) {
    const b = createBatch(), w = l.closed ? 5.5 : 4.5;
    b.add('line', sweep(l, 0, l.length, [[-w, 0], [w, 0]], { closed: false, step: l.step * 2 }), null, l.color);
    b.add('core', sweep(l, 0, l.length, box(-1.3, 1.3, 0.8, 1.2), { step: l.step * 2 }), null, l.color);
    const g = b.merge();
    far.add(new T.Mesh(flatten(g.line, PRESS), M.line), new T.Mesh(flatten(g.core, PRESS), M.glow));
  }
  let trains = null, keys = null, world = null;
  const lights = [];
  function siteKeys() { return stations().map((s) => s.key).filter((k) => SITES[k]); }
  function setup() {
    keys = siteKeys();
    for (const st of stations()) {
      const s = SITES[st.key];
      if (!s) continue;
      const g = new T.Sprite(new T.SpriteMaterial({ map: glow, color: s.color, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false }));
      g.position.copy(s.n).multiplyScalar(R + 14); g.scale.setScalar(s.radius * 2.3);
      far.add(g); lights.push(g);
      const sign = nameSign(st.key, st.title);
      sign.position.copy(s.n).multiplyScalar(R + 78); sign.scale.set(120, 18.75, 1);
      root.add(sign); signs.push(sign);
    }
  }
  setup();
  let dressed = 0;
  function dressNext() {
    if (world) return false;
    if (dressed < shared.sites.length) { const s = shared.sites[dressed++]; meshes(near, s.geometry, s.key, { press: PRESS, skip: ['glass'] }); near.add(cityGround(s.key, PRESS)); return true; }
    meshes(near, shared.rail.geometry, 'rail', { press: PRESS, skip: ['halo'] });
    meshes(near, shared.land.geometry, 'default', { press: PRESS });
    trains = shared.trains.view(PRESS, 1.5);
    near.add(trains);
    root.add(near);
    world = shared;
    return true;
  }
  const buildStep = () => buildNext(keys, quality) || dressNext();
  const hub = SITES['transfer-station'].n, q = new T.Quaternion(), v = new T.Vector3();
  return {
    buildStep, // one slice of building work; false once everything is ready
    // Turn the station side toward an approaching visitor while the planet is still a distant disc.
    turnHub(from, dt) {
      v.copy(from).sub(pos).applyQuaternion(tilt.getWorldQuaternion(q).invert());
      const want = Math.atan2(v.x, v.z) - Math.atan2(hub.x, hub.z), d = want - surface.rotation.y;
      surface.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt / 0.35));
    },
    update(dt, time, camera) {
      const k = camera.position.distanceTo(pos) / (radius * surface.parent.parent.scale.x);
      if (k < 9 && !world) while (buildStep());
      near.visible = !!world && k < 9;
      M.animate(time);
      const fade = Math.min(1, Math.max(0, (k - 1.6) / 3));
      lights.forEach((l) => { l.material.opacity = 0.16 + fade * 0.42; });
      // signs show from mid range and only on the side facing you
      v.copy(camera.position).sub(pos).normalize().applyQuaternion(surface.getWorldQuaternion(q).invert());
      signs.forEach((s, i) => { const facing = SITES[keys[i]].n.dot(v); s.material.opacity = Math.min(1, Math.max(0, (facing - 0.3) * 4)) * Math.min(1, Math.max(0, (7 - k) / 2)); s.visible = s.material.opacity > 0.01; });
      if (near.visible && k < 6) { world.trains.step(dt); trains.userData.place(); }
    },
  };
}

// ---- the world you fly through -----------------------------------------------------------------
export function createInnovationPrime(id, stations, index, quality, planetUniforms) {
  const th = interiorTheme(id), scene = new T.Scene(), M = getMaterials();
  scene.fog = new T.FogExp2(th.fog, 0.0021);
  const air = makeAtmosphere(scene, th, quality);
  const world = new T.Group(); // the planet, turning under the character; its centre sits R below the ground
  world.position.y = -R;
  scene.add(world);

  const placed = stations.filter((s) => SITES[s.key]), keys = placed.map((s) => s.key), data = build(keys, quality);
  const animated = [], animate = (fn) => animated.push(fn), shadows = quality > 0.8;

  // ground: the same baked map as the planet in space, with fine panel detail added up close
  const ground = new T.MeshLambertMaterial({ map: planetUniforms.uMap.value, emissive: '#ffffff', emissiveMap: planetUniforms.uGlow.value, emissiveIntensity: 0.14 });
  ground.onBeforeCompile = (s) => {
    s.vertexShader = 'varying vec3 vP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
    s.fragmentShader = `#define OCTAVES 3\nvarying vec3 vP; ${NOISE}\n` + s.fragmentShader.replace('#include <map_fragment>', `
      vec3 base = pow(texture2D(map, vMapUv).rgb, vec3(2.));
      float near = smoothstep(260., 20., length(vViewPosition)), sea = smoothstep(.03, .1, base.b - base.r * 1.6);
      float n = fbm(vP * .09), m = noise3(vP * .9);
      base *= mix(1., .72 + n * .7 + (m - .5) * .35 * near, 1. - sea * .6);
      diffuseColor.rgb = base;`);
  };
  const globe = new T.Mesh(new T.SphereGeometry(R, quality > 0.8 ? 160 : 96, quality > 0.8 ? 100 : 60), ground);
  globe.receiveShadow = true;
  world.add(globe);

  const colliders = [...data.rail.colliders, ...data.land.colliders];
  for (const s of data.sites) {
    meshes(world, s.geometry, s.key, { shadows, skip: ['jib'] });
    world.add(cityGround(s.key));
    if (s.live) s.live((o) => world.add(o), animate);
    colliders.push(...s.colliders);
  }
  meshes(world, data.rail.geometry, 'rail', { shadows });
  meshes(world, data.land.geometry, 'default', { shadows });
  const trains = data.trains.view(1, 1, shadows);
  world.add(trains);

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
    sign.scale.set(96, 15, 1);
    sign.position.copy(s.n).multiplyScalar(R + (st.key === 'ledger-city' ? 158 : 112));
    world.add(sign);
    signs.push({ sprite: sign, s });
    return b;
  });

  const local = []; // colliders near the character, in the character's flat frame
  const api = {
    id, theme: th, scene, boards, colliders: local, name: th.arrive, ceiling: CEILING, entryHeight: ENTRY,
    floorAt: () => 0, radius: R,
    normal: (out) => out.copy(up).applyQuaternion(qi.copy(world.quaternion).invert()),

    // Turn the planet so the visitor comes in over `normal`, still heading along `forward` (both in planet space).
    // Without them, come in from the south with Transfer Station ahead and the other two cities on the horizon.
    arrive(normal, forward) {
      const top = normal ? normal.clone() : latLon(-22, 2);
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
      air.update(time, pos, Math.sqrt(1 - (R / (R + pos.y)) ** 2), pos.y);
      scene.fog.density = 0.0026 - Math.min(1, pos.y / CEILING) * 0.0012;
      M.animate(time);
      data.trains.step(dt);
      trains.userData.place();
      for (const fn of animated) fn(time, dt);
      qi.copy(world.quaternion).invert();
      v.copy(pos).setY(pos.y + R).applyQuaternion(qi);
      for (const b of boards) {
        w.copy(v).sub(b.group.position).applyQuaternion(b.back);
        b.turn(Math.atan2(w.x, w.z), dt, time, b === near);
      }
      for (const { sprite, s } of signs) { const d = Math.acos(Math.min(1, s.n.dot(w.copy(v).normalize()))) * R; sprite.material.opacity = Math.min(1, Math.max(0, (d - 70) / 60)); sprite.visible = sprite.material.opacity > 0.01; }
    },
  };
  const frame = newFrame();
  function refresh(y) {
    world.updateMatrixWorld();
    local.length = 0;
    api.normal(n);
    const reach = Math.cos(48 / R);
    for (const c of colliders) {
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
