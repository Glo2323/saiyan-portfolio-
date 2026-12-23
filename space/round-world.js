// The shared base of every planet you can enter: a round world that turns under the character, with its ground, cloud
// layer, sky, displays, place names and solid shapes. Innovation Prime (innovation-prime.js) and the five themed
// planets (themed-world.js) hand it a painted map and their own scenery.
import * as T from '../vendor/three.min.js';
import { NOISE } from './glsl.js';
import { interiorTheme, makeAtmosphere, makeBoard } from './interiors.js';
import { R, HUB, groundDir, groundMatrix, newFrame } from './innovation-layout.js';
import { createBatch, canvasTexture, windowTexture, groundSheet } from './innovation-kit.js';
import { random } from './innovation-cities.js';

const CEILING = 1050;     // climbing past this returns to space
const ENTRY = 780;       // where you come out above the region
const HOVER = 21;        // height at which a flight to a display ends
const CLOUDS = 300;      // height of the cloud layer

// ---- materials -----------------------------------------------------------------------------
const WINDOWS = {
  'ledger-city': [['#ffd98a', '#ffe9b8', '#7ff5dc'], 0.62], 'transfer-station': [['#8fe9ff', '#ffffff', '#ffe6b0'], 0.7],
  'automation-lab': [['#c7b3ff', '#ffb066'], 0.34], sprawl: [['#ffe2a8', '#fff4d6', '#a8d8ff'], 0.3],
  about: [['#bdf8ff', '#fff0c8', '#7fe9e0'], 0.45], skills: [['#66e6ff', '#d59bff', '#ff8df0'], 0.6], learning: [['#ffe9a0', '#d8ffb0'], 0.4],
  leadership: [['#ffd98a', '#fff3cf', '#ffb866'], 0.5], career: [['#ffb072', '#ffe2c0', '#ff7a4a'], 0.5], default: [['#8fe9ff', '#ffd98a'], 0.5],
};
let materials = null;
export function getMaterials() {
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
    leaf: new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, userData: { surge: 'leaf' } }),
    machine: new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, userData: { surge: 'machine' } }),
    lamp: new T.MeshBasicMaterial({ vertexColors: true, fog: false, userData: { surge: 'lamp' } }),
    rail: new T.MeshBasicMaterial({ vertexColors: true, fog: false, userData: { surge: 'rail' } }),
    beacon: new T.MeshBasicMaterial({ vertexColors: true, transparent: true, fog: false }),
    glass: new T.MeshBasicMaterial({ ...add, opacity: 0.16 }),
    halo: new T.MeshBasicMaterial({ ...add, map: pulse, opacity: 0.5, fog: false, userData: { surge: 'rail' } }),
    line: new T.MeshBasicMaterial({ ...add, map: halo, opacity: 0.3, fog: false }),
    // materials every planet shares, and their textures: these stay when a planet is freed
    owns: (x) => shared.has(x) || Object.values(lit).some((m) => m === x || m.emissiveMap === x),
    lit: (key) => lit[key] || (lit[key] = new T.MeshLambertMaterial({ vertexColors: true, emissive: '#ffffff', emissiveIntensity: 1.15, emissiveMap: windowTexture(rand, ...(WINDOWS[key] || WINDOWS.default)) })),
    animate(t) { materials.beacon.opacity = 0.35 + 0.65 * Math.max(0, Math.sin(t * 3)); pulse.offset.x = -(t * 0.55) % 1; },
  };
  const shared = new Set([halo, pulse, ...Object.values(materials)]);
  return materials;
}
export function meshes(parent, geometry, key, { shadows, skip = [] } = {}) {
  const M = getMaterials();
  for (const kind in geometry) {
    if (skip.includes(kind)) continue;
    const mat = kind === 'lit' ? M.lit(key) : kind === 'jib' ? M.solid : M[kind];
    for (const g of [].concat(geometry[kind])) {
      const mesh = new T.Mesh(g, mat);
      if (shadows && ['solid', 'lit', 'loose', 'machine', 'leaf'].includes(kind)) mesh.castShadow = mesh.receiveShadow = true;
      if (mat.transparent) mesh.renderOrder = 2;
      parent.add(mesh);
    }
  }
}
export function siteGround(site, paint, quality) {
  const c = groundSheet(site, paint, 0.25, quality), m = new T.Mesh(c.geometry, c.material);
  m.receiveShadow = true;
  m.renderOrder = 1; // before other see-through layers
  return m;
}
export function nameSign(s, title) {
  const tex = canvasTexture(1024, 160, (g) => {
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 92px Orbitron, Inter, sans-serif';
    g.shadowColor = s.color; g.shadowBlur = 26; g.fillStyle = s.color; g.fillText(title, 512, 78, 980);
    g.shadowBlur = 0; g.fillStyle = '#ffffff'; g.fillText(title, 512, 78, 980);
  });
  const sprite = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  sprite.renderOrder = 4;
  return sprite;
}

// Boats crossing open water, each drawing a white wake. pick(rand) proposes a crossing: x, z, heading a and length l.
export function createBoats(map, count, pick) {
  const hub = HUB, group = new T.Group(), rand = random(55), routes = [];
  for (let i = 0; i < 4000 && routes.length < count; i++) {
    const { x, z, a, l } = pick(rand);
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
// cfg: { id, stations, places, quality, planetUniforms, map, ground, clouds, colliders, decks, arrival, fill }
//   places    one entry per display: { station, index, site, signHeight }
//   ground    { glsl, code, sea, block, road, lane }: the map functions and per-pixel detail of this planet's surface
//   decks     [{ line, half }]: elevated tracks and bridges, solid from above and below
//   fill      adds the planet's own scenery to the turning group: fill({ world, animate, shadows, M })
export function createRoundWorld({ id, stations, places, quality, planetUniforms, map, ground: look, clouds: deckLook = {}, colliders, decks = [], arrival, farSide = false, fill }) {
  const th = interiorTheme(id), scene = new T.Scene(), M = getMaterials();
  scene.fog = new T.FogExp2(th.fog, 0.0007);
  const air = makeAtmosphere(scene, th, quality);
  const world = new T.Group(); // the planet, turning under the character; its centre sits R below the ground
  world.position.y = -R;
  scene.add(world);

  const animated = [], animate = (fn) => animated.push(fn), shadows = quality > 0.8;

  // Ground: the planet's own map far away, the painted region near the cities, and streets, blocks and grain added
  // per pixel, so it stays sharp from cloud height down to the pavement.
  const ground = new T.MeshLambertMaterial({ map: planetUniforms.uMap.value, userData: { surgeWater: 'ipSea' } });
  ground.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uRegion: { value: map.colour }, uMask: { value: map.mask }, uTime: tide });
    s.vertexShader = 'varying vec3 vP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
    s.fragmentShader = `#define OCTAVES 1\nvarying vec3 vP; uniform sampler2D uRegion, uMask; uniform float uTime; float ipSea; vec3 ipGlow; ${NOISE} ${look.glsl}\n` + s.fragmentShader.replace('#include <map_fragment>', `
      vec3 dir = normalize(vP), base = texture2D(map, vMapUv).rgb; float away = length(vViewPosition);
      ipSea = ${look.sea || '0.'}; ipGlow = vec3(0.);
      vec2 m = ipMap(dir), uvM = ipUv(m); vec2 gx = dFdx(uvM), gy = dFdy(uvM);
      if (abs(m.x) < 1040. && abs(m.y) < 1040.) {
        vec4 c = textureGrad(uRegion, uvM, gx, gy); vec3 k = textureGrad(uMask, uvM, gx, gy).rgb;
        base = mix(base, c.rgb, c.a); ipSea = mix(ipSea, 1. - smoothstep(.35, .65, k.r), c.a);
        // the street grid, on the same spacing and angle as the buildings
        float a = ipAngle(m), ca = cos(a), sa = sin(a); vec2 b = vec2(m.x * ca - m.y * sa, m.x * sa + m.y * ca) / ${(look.block || 23).toFixed(1)}, cell = floor(b), f = abs(fract(b) - .5);
        float px = max(fwidth(b.x), fwidth(b.y)), edge = max(f.x, f.y), town = smoothstep(.5, .8, k.g) * (1. - ipSea);
        float road = smoothstep(.385 - px, .385 + px, edge), avenue = step(.5, 1. - step(.5, mod(cell.x, 5.)));
        float lane = smoothstep(.485 - px, .49, edge) * step(.5, fract((f.x > f.y ? b.y : b.x) * 4.)) * smoothstep(.06, .01, px);
        vec3 lot = base * (.74 + .5 * hash13(vec3(cell, 4.)));
        base = mix(base, mix(lot, ${look.road || 'vec3(.2, .21, .24)'}, road * .85) + lane * ${look.lane || '.4'}, town);
        ${look.code || ''}
      }
      ${look.far || ''}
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
      outgoingLight += ipGlow;
      #include <opaque_fragment>`);
  };
  ground.customProgramCacheKey = () => `round-${id}`; // each planet compiles its own surface
  const tide = { value: 0 };
  const globe = new T.Mesh(new T.SphereGeometry(R, quality > 0.8 ? 256 : 160, quality > 0.8 ? 160 : 100), ground);
  globe.receiveShadow = true;
  globe.renderOrder = 1; // after the buildings, which hide much of it
  world.add(globe);

  // clouds: a drifting layer you come down through; it thins out right around the camera
  const { uPush, uPushK, uFlareC, uFlare } = scene.userData.sky; // a strong transformation parts the clouds around the character
  const tint = (c) => { const k = new T.Color(); k.setStyle(c, ''); return new T.Vector3(k.r, k.g, k.b); };
  const cloudU = { uLit: { value: tint(deckLook.lit || '#ffffff') }, uShade: { value: tint(deckLook.shade || '#a8bddb') }, uAmount: { value: deckLook.amount ?? 0.94 }, uDeck: planetUniforms.uDeck, uHaze: { value: new T.Vector3() }, uPush, uPushK, uFlareC, uFlare };
  const clouds = new T.Mesh(new T.SphereGeometry(R + CLOUDS, 128, 80), new T.ShaderMaterial({
    uniforms: cloudU, transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: 'varying vec3 vP, vW; varying vec2 vUv; void main(){ vP = position; vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vP, vW; varying vec2 vUv; uniform sampler2D uDeck; uniform vec3 uHaze, uFlareC, uLit, uShade; uniform float uAmount, uPush, uPushK, uFlare; ${NOISE.split('float fbm')[0]} ${look.glsl}
      void main(){ vec2 k = texture2D(uDeck, vUv).rg; if (k.r < .01) discard;
        float away = length(vW - cameraPosition), d = away < 900. ? clamp(k.r + (noise3(vP * .11) - .5) * .34 * (1. - k.r), 0., 1.) : k.r;
        float clear = .22 + .78 * smoothstep(330., 760., length(ipMap(normalize(vP)) - vec2(0., 40.))); // keep the view of the cities open
        vec3 c = mix(uLit, uShade, clamp(k.g * .55 + (1. - d) * .1, 0., 1.));
        float gap = length(vW.xz - cameraPosition.xz) / 260. - uPush, open = 1. - uPushK * smoothstep(.3, -.5, gap) * .92, rim = uPushK * exp(-gap * gap * 5.);
        c = mix(uHaze, c + uFlareC * (uFlare * .35 + rim * .5), exp(-away * .00055)); gl_FragColor = vec4(c, min(1., d * (1. + rim * .6)) * open * uAmount * clear * smoothstep(20., 150., away)); }`,
  }));
  clouds.renderOrder = 3;
  world.add(clouds);

  fill({ world, animate, shadows, M });

  // displays and place names
  const up = new T.Vector3(0, 1, 0), v = new T.Vector3(), w = new T.Vector3(), q = new T.Quaternion(), qi = new T.Quaternion(), n = new T.Vector3(), prev = new T.Vector3();
  const signs = [];
  const boards = places.map(({ station: st, index, site: s, signHeight = 116 }, i) => {
    const b = makeBoard(st, th, i, s.color, quality);
    groundMatrix(s, s.board.x, s.board.z).decompose(b.group.position, b.group.quaternion, b.group.scale);
    b.group.quaternion.normalize();
    world.add(b.group);
    b.home = groundDir(s, s.board.x, s.board.z).multiplyScalar(R + 16.5);
    b.back = b.group.quaternion.clone().invert();
    b.center = new T.Vector3();
    b.index = index;
    b.site = s;
    b.panel.userData.board = i;
    colliders.push({ dir: groundDir(s, s.board.x, s.board.z), r: 5.6, top: 1.6 });
    const sign = nameSign(s, st.title);
    sign.position.copy(s.n).multiplyScalar(R + signHeight);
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
    // Without them, come in from the south with every place ahead. Planets whose far side is empty always do that.
    arrive(normal, forward) {
      const free = normal && farSide, top = free ? normal.clone() : groundDir(HUB, ...arrival), ahead = free ? forward.clone() : HUB.n.clone();
      ahead.addScaledVector(top, -ahead.dot(top));
      if (ahead.lengthSq() < 0.02) ahead.copy(HUB.n).addScaledVector(top, -HUB.n.dot(top));
      hover(top, ahead);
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
      for (const { line: l, half } of decks) {
        const s = l.nearest(n), f = l.frame(s, frame);
        v.copy(n).multiplyScalar(R + p.y).addScaledVector(f.n, -(R + p.y));
        const across = Math.abs(v.dot(f.side)), along = Math.abs(v.dot(f.t)), dy = p.y - f.h;
        if (across > half || along > 5 || dy > 1.5 || dy < -3.2) continue;
        p.y = dy > -0.9 ? f.h + 1.5 : f.h - 3.2;
      }
    },
    near(pos) {
      let best = null, bd = 64;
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
      M.animate(time);
      qi.copy(world.quaternion).invert();
      v.copy(pos).setY(pos.y + R).applyQuaternion(qi);
      for (const fn of animated) fn(time, dt, v); // v: the character, in planet space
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
  function hover(top, ahead) {
    ahead.addScaledVector(top, -ahead.dot(top)).normalize();
    const m = new T.Matrix4().makeBasis(v.crossVectors(top, ahead.clone().negate()), top, ahead.clone().negate());
    world.quaternion.setFromRotationMatrix(m).invert();
    refresh(0);
  }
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
  // A flight path from where the character is now to a spot in front of display `i`: over the skyline, around to the
  // display's open side, then down to it. Points are { dir, h } in planet space, with `at` the distance flown so far.
  api.pathTo = (i, y, away = 38) => {
    const s = boards[i].site, out = Math.sign(s.board.z) || 1, start = local2(s, api.normal(n)), stop = { x: s.board.x, z: 0 };
    // stand back as far as the plaza allows, clear of the buildings around it
    const open = (z) => { const at = groundDir(s, s.board.x, z); return colliders.every((c) => c.top < 14 || c.dir.angleTo(at) * R > c.r + 3); };
    stop.z = s.board.z + out * ([away, 50, 44, 38, 34, 30, 26, 22, 18].find((d) => d <= away && open(s.board.z + out * d)) || 18);
    const far = Math.hypot(stop.x - start.x, stop.z - start.z), lead = Math.min(260, 40 + far * 0.45), top = Math.min(Math.max(y, 60 + Math.min(1, far / 300) * 70), 90 + far * 0.8);
    const P = [[start.x, y, start.z], [start.x + (stop.x - start.x) * 0.3, top, start.z + (stop.z - start.z) * 0.3], [stop.x, 28 + lead * 0.4, stop.z + out * lead], [stop.x, HOVER, stop.z]];
    const count = Math.max(24, Math.min(160, Math.round(far / 9))), pts = [];
    for (let k = 0; k <= count; k++) {
      const u = k / count, a = (1 - u) ** 3, b = 3 * u * (1 - u) ** 2, c = 3 * u * u * (1 - u), d = u ** 3, at = (j) => P[0][j] * a + P[1][j] * b + P[2][j] * c + P[3][j] * d;
      pts.push({ dir: groundDir(s, at(0), at(2)), h: at(1), at: 0 });
    }
    // Lift the path over anything solid below it, then ease the climb and descent on either side of each obstacle.
    const reach = Math.cos(40 / R);
    const end = pts[count].dir;
    for (const p of pts) {
      const margin = p.dir.angleTo(end) * R < 24 ? 2.5 : 7;
      for (const c of colliders) { const k = c.dir.dot(p.dir); if (k > reach && Math.acos(Math.min(1, k)) * R < c.r + margin) p.h = Math.max(p.h, c.top + 7); }
      for (const { line: l } of decks) { const f = l.frame(l.nearest(p.dir), frame); if (Math.acos(Math.min(1, f.n.dot(p.dir))) * R < 16) p.h = Math.max(p.h, f.h + 9); }
    }
    const step = (a, b) => a.dir.angleTo(b.dir) * R * 1.1;
    for (let k = 1; k < pts.length; k++) pts[k].h = Math.max(pts[k].h, pts[k - 1].h - step(pts[k], pts[k - 1]));
    for (let k = pts.length - 2; k > 0; k--) pts[k].h = Math.max(pts[k].h, pts[k + 1].h - step(pts[k], pts[k + 1]));
    for (let k = 1; k < pts.length; k++) pts[k].at = pts[k - 1].at + Math.hypot(pts[k].dir.angleTo(pts[k - 1].dir) * R, pts[k].h - pts[k - 1].h);
    return pts;
  };
  // Where a point { dir, h } of the planet is right now, in the character's frame.
  api.place = (dir, h, out) => { out.copy(dir).multiplyScalar(R + h).applyQuaternion(world.quaternion); out.y -= R; return out; };
  function local2(s, dir) { const x = dir.dot(s.x), z = dir.dot(s.z), a = Math.acos(Math.max(-1, Math.min(1, dir.dot(s.n)))) * R, l = Math.hypot(x, z) || 1; return { x: (x / l) * a, z: (z / l) * a }; }
  // face(i, x, z, hx, hz): hover over a point of display i's site, looking toward another one (for tests and screenshots)
  api.world = world;
  api.textures = [map.colour, map.mask]; // read by the ground shader
  api.debug = { world, colliders, face(i, x, z, hx, hz) { const s = boards[i].site, a = groundDir(s, x, z); w.copy(groundDir(s, hx, hz)).sub(a); hover(a, w.clone()); } };
  refresh(0);
  return api;
}
