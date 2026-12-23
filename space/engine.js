// 3D space engine: owns the renderer, the solar system, flight, planet entry/exit and the overview camera.
// Portfolio content, forms, the scouter and panels stay in app.js, which drives this through the returned API.
import * as T from '../vendor/three.min.js';
import { createSolarSystem, SUN_RADIUS } from './solar-system.js';
import { createSaiyan } from './saiyan.js';
import { createTrail, createSparks, createSpeedDust, createVeil } from './effects.js';
import { createFlight, createChaseCamera, SPACE_TUNING, INTERIOR_TUNING, damp, clamp, wrapAngle } from './flight.js';
import { interiorTheme } from './interiors.js';
import { createInnovationPrime, releasePrime } from './innovation-prime.js';
import { createThemedWorld, buildStep, releaseWorld } from './themed-world.js';
import { createPowerup } from './powerup.js';
import { createAudio } from './audio.js';
import { patchScene } from './surge.js';
import { getMaterials } from './round-world.js';
import { uploadScene, freeScene } from './upload.js';

const ENTER_AT = 1.16;      // planet radii: atmosphere entry, always
const DIVE_FROM = 1.42;     // planet radii: entry when heading in fast
const DIVE_TO = 1.045;      // planet radii: the dive never goes deeper than this
const APPROACH_AT = 2.8;    // planet radii: approach zone
const WARP = 1150;         // autopilot between planets
const TOUR_MAX = 420;      // autopilot between places on a planet: always gentler than the flight between planets
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export function createSpace({ canvas, locations, characterConfig, getStations, still, on, settings, quality = 1 }) {
  const lite = quality < 0.8; // phones and tablets, see device.js
  const renderer = new T.WebGLRenderer({ canvas, antialias: quality > 0.6, powerPreference: 'high-performance' });
  let maxRatio = Math.min(window.devicePixelRatio || 1, quality > 0.8 ? 2 : quality > 0.6 ? 1.5 : 1.1);
  let ratio = maxRatio;
  renderer.shadowMap.enabled = quality > 0.8;
  renderer.shadowMap.type = T.PCFShadowMap;

  const camera = new T.PerspectiveCamera(58, 1, 0.3, 60000);
  const solar = createSolarSystem(renderer, locations, { quality, getStations });
  const saiyan = createSaiyan(characterConfig, quality);
  const flight = createFlight();
  const chase = createChaseCamera(camera);
  const trail = createTrail();
  const sparks = createSparks(solar.glow);
  const dust = createSpeedDust(quality);
  const veil = createVeil();

  // sunlight for the character and moon, plus a soft fill so the dark clothes read against space
  const sunLight = new T.PointLight('#fff0d8', 2.4, 0, 0);
  const fill = new T.DirectionalLight('#bcd4ff', 1.1);
  solar.scene.add(sunLight, new T.HemisphereLight('#8fb4ff', '#1a2140', 1.1), fill, fill.target);

  const route = new T.Line(new T.BufferGeometry(), new T.LineBasicMaterial({ color: '#ffd36e', transparent: true, opacity: 0.4, depthWrite: false }));
  route.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(6), 3).setUsage(T.DynamicDrawUsage));
  route.frustumCulled = false;
  solar.scene.add(route);

  const interiors = new Map();
  const S = {
    phase: 'space',          // space | entering | inside | exiting
    t: 0, planet: null, interior: null, auto: null, tour: null, near: null, board: null, blocked: null,
    ov: 0, ovTarget: 0, ovCam: { x: 0, z: 0, h: 4000 }, ovFree: false, next: null, palette: ['#fff'],
    veil: 0, w: 1, h: 1, offX: 0, offY: 0, offTX: 0, offTY: 0, arriving: 0, time: 0, target: null, warned: false,
  };
  const v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), q1 = new T.Quaternion(), m1 = new T.Matrix4();
  const noInput = { thrust: 0, brake: 0, turn: 0, climb: 0, boost: false };
  const drive = { ...noInput }, held = { ...noInput };

  const audio = createAudio(settings);
  const power = createPowerup({ renderer, camera, flight, saiyan, solar, quality, settings, audio, on: on.power, obstruct: (from, dir, dist) => (S.interior ? interiorObstruct : spaceObstruct)(from, dir, dist) });

  function mount(scene) { scene.add(saiyan.root, trail.mesh, sparks.mesh, dust.mesh, power.group); }
  mount(solar.scene);

  // ---- planets on phones -------------------------------------------------------------------
  // Six finished planets need far more memory than a phone's browser allows, so there is one at a time: it is built and
  // uploaded in small steps while you approach, and the one before it is freed first.
  const keep = (x) => getMaterials().owns(x) || solar.planets.some((p) => Object.values(p.uniforms).some((u) => u.value === x));
  let loading = null;
  function drop(id) {
    const it = interiors.get(id);
    if (it) { freeScene(it.scene, keep, it.textures); interiors.delete(id); }
    if (solar.byId(id).world) releasePrime(); else releaseWorld(id);
  }
  function request(id) {
    if (interiors.has(id) || (loading && loading.id === id)) return;
    if (loading) { const old = loading; loading = null; old.run.return(); drop(old.id); }
    for (const [other, it] of interiors) if (it !== S.interior) drop(other);
    loading = { id, run: load(id) };
  }
  function* load(id) {
    const p = solar.byId(id), stations = () => getStations(id);
    while (p.world ? p.world.buildStep() : buildStep(id, stations, quality, 4)) yield;
    yield;
    const it = (p.world ? createInnovationPrime : createThemedWorld)(id, stations(), quality, p.uniforms);
    let ready = false, compiled = Promise.resolve();
    const done = () => { ready = true; };
    try {
      patchScene(it.scene);
      yield true;
      // the character and the transformation effects too, under this planet's light
      const waits = [], seen = new Set(), todo = [];
      for (const root of [it.scene, saiyan.root, power.group]) root.traverse((o) => { if (o.material && !seen.has(o.material)) { seen.add(o.material); todo.push(o); } });
      for (const o of todo) { waits.push(renderer.compileAsync(o, camera, it.scene)); compiled = Promise.all(waits).then(done, done); ready = false; yield true; } // one a frame
      while (!ready) yield true;
      yield* uploadScene(renderer, it.scene, camera, keep);
      interiors.set(id, it);
    } finally { if (interiors.get(id) !== it) compiled.then(() => freeScene(it.scene, keep, it.textures)); } // the visitor turned elsewhere
  }
  function pump(budget) {
    const until = performance.now() + budget;
    // a step that answers true wants the next one to wait for the next frame
    do { const step = loading.run.next(); if (step.done) { loading = null; return; } if (step.value) return; } while (performance.now() < until);
  }
  // Get every shader outside the planets ready early, so the first move or transformation does not stall on one.
  function warmUp() {
    for (const ready of [renderer.compileAsync(solar.scene, camera), renderer.compileAsync(veil.scene, veil.camera), power.compile()]) ready.catch(() => {});
  }

  function prepare(id) {
    if (lite) { request(id); return interiors.get(id); }
    if (!interiors.has(id)) {
      const p = solar.byId(id), make = p.world ? createInnovationPrime : createThemedWorld;
      const it = make(id, getStations(id), quality, p.uniforms);
      interiors.set(id, it);
      patchScene(it.scene);
      const compiled = renderer.compileAsync ? renderer.compileAsync(it.scene, camera).catch(() => {}) : Promise.resolve();
      compiled.then(() => warm(it));
    }
    return interiors.get(id);
  }

  // Upload an interior's textures and geometry before it is needed, so the first frame inside does not stall.
  const tiny = new T.WebGLRenderTarget(4, 4);
  function warm(it) {
    if (S.interior === it) return;
    const culled = [];
    it.scene.traverse((o) => { if (o.frustumCulled) { o.frustumCulled = false; culled.push(o); } });
    renderer.setRenderTarget(tiny);
    renderer.render(it.scene, camera);
    renderer.setRenderTarget(null);
    for (const o of culled) o.frustumCulled = true;
  }

  // ---- placement -------------------------------------------------------------------------
  // Lit side of a planet, off to one side so the sun is not straight behind it.
  function outward(p, out) {
    v1.copy(p.pos).setY(0).normalize();
    v2.set(-v1.z, 0, v1.x);
    return out.copy(v1).multiplyScalar(-0.55).addScaledVector(v2, 0.85).setY(0.14).normalize();
  }
  function placeNear(id, radii, facePlanet) {
    const p = solar.byId(id);
    outward(p, v3);
    flight.pos.copy(p.pos).addScaledVector(v3, p.radius * radii);
    if (facePlanet) v3.multiplyScalar(-1).setY(-0.03);
    flight.face(v3.normalize());
    flight.speed = 0;
    flight.lift = 0;
    chase.snap(flight);
    trail.reset(flight.pos);
    S.near = p;
  }

  // ---- entry / exit ----------------------------------------------------------------------
  function beginEntry(p) {
    S.phase = 'entering';
    S.t = 0;
    S.planet = p;
    prepare(p.id);
    // Plan the dive: a curve of distance over time that starts at the current closing speed and never stops.
    const from = p.pos.distanceTo(flight.pos), to = p.radius * DIVE_TO, gap = Math.max(from - to, 1);
    const time = still() ? 0.45 : clamp((gap * 1.9) / Math.max(flight.speed, 1), 0.65, 0.9);
    S.dive = { from, to, time, v0: clamp(flight.speed, (gap / time) * 0.8, (gap / time) * 2), v1: (gap / time) * 0.65, byAuto: !!S.auto };
    const look = p.look.atmosphere, th = interiorTheme(p.id);
    setVeilColors(look, th.horizon);
    sparks.emit(flight.pos, 40, [look, '#ffd2a0', '#ffffff'], { spread: 1, speed: 14, life: 1.2 });
    on.entering(p.id);
  }
  function enterInterior() {
    const it = S.interior = prepare(S.planet.id);
    S.phase = 'inside';
    S.arriving = 2.4;
    S.auto = null;
    mount(it.scene);
    power.enter(it);
    {
      // Come out of the clouds above the ground seen from space (Innovation Prime), or facing every place at once.
      const back = S.planet.surface.getWorldQuaternion(q1).invert();
      it.arrive(S.dive.byAuto ? null : v1.copy(flight.pos).sub(S.planet.pos).normalize().applyQuaternion(back), v2.copy(flight.dir).applyQuaternion(back));
      flight.pos.set(0, it.entryHeight, 0);
    }
    chase.reframe(flight, Math.PI, -0.8);
    flight.speed = 56;
    flight.lift = 0;
    chase.zoom = clamp(chase.zoom, 0.7, 1.8);
    if (S.resume) {
      it.world.quaternion.copy(S.resume.turned);
      flight.pos.copy(S.resume.pos);
      chase.reframe(flight, S.resume.yaw, -0.1);
      flight.speed = S.arriving = 0;
      S.resume = null;
      trail.reset(flight.pos);
      return;
    }
    trail.reset(flight.pos);
    on.entered(S.planet.id);
  }
  function beginExit() {
    if (S.phase !== 'inside') return;
    cancelTour();
    power.settleNow();
    S.phase = 'exiting';
    S.t = 0;
    S.board = null;
    const th = interiorTheme(S.planet.id);
    setVeilColors(th.horizon, S.planet.look.atmosphere);
    on.leaving(S.planet.id);
  }
  function returnToSpace() {
    const p = S.planet;
    mount(solar.scene);
    power.enter(null);
    const it = S.interior;
    it.normal(v3).applyQuaternion(p.surface.getWorldQuaternion(q1)); // leave above the same ground
    flight.pos.copy(p.pos).addScaledVector(v3, p.radius * 1.85);
    chase.reframe(flight, Math.atan2(v3.x, v3.z), Math.asin(clamp(v3.y, -0.95, 0.95)));
    flight.lift = 0;
    trail.reset(flight.pos);
    S.near = p;
    flight.speed = 90;
    S.phase = 'space';
    S.interior = null;
    S.planet = null;
    S.blocked = p.id;        // no re-entry until the player has flown clear
    on.left(p.id);
    if (S.next) { const id = S.next; S.next = null; startAuto(id, 0.35); }
  }
  function setVeilColors(a, b) {
    const c = new T.Color();
    c.setStyle(a, ''); veil.uniforms.uA.value.set(c.r, c.g, c.b).lerp(v1.set(1, 1, 1), 0.35);
    c.setStyle(b, ''); veil.uniforms.uB.value.set(c.r, c.g, c.b).multiplyScalar(0.6);
  }

  // ---- autopilot -------------------------------------------------------------------------
  function startAuto(id, charge = 0.85) {
    power.settleNow();
    S.auto = { id, phase: 'charge', t: 0, charge, power: 0 };
    saiyan.burst();
    prepare(id);
    on.autopilot('charge', id);
  }
  function cancelAuto() {
    if (!S.auto) return;
    const id = S.auto.id;
    S.auto = null;
    on.autopilot('cancel', id);
  }
  // ---- autopilot on a planet: fly to one of its places --------------------------------------
  function startTour(index) {
    const it = S.interior, i = it.boards.findIndex((b) => b.index === index);
    if (i < 0) return false;
    power.settleNow();
    const path = it.pathTo(i, flight.pos.y, camera.aspect < 0.9 ? 58 : 38), length = path[path.length - 1].at;
    S.arriving = 0;
    S.tour = { i, index, id: S.planet.id, path, length, at: 0, seg: 0, t: 0, phase: 'fly', top: clamp(length / 5.5, 45, TOUR_MAX) };
    flight.look.yaw = flight.look.pitch = 0;
    saiyan.burst();
    on.tour('start', S.planet.id, index);
    return true;
  }
  function cancelTour(done = false) {
    const t = S.tour;
    if (!t) return;
    S.tour = null;
    on.tour(done ? 'arrive' : 'cancel', t.id, t.index);
  }
  // The point a given distance along the path, in the character's frame.
  function alongTour(t, d, out) {
    const P = t.path;
    let k = t.seg;
    while (k < P.length - 2 && P[k + 1].at < d) k++;
    const a = P[k], b = P[k + 1], u = clamp((d - a.at) / (b.at - a.at || 1), 0, 1);
    return S.interior.place(v1.copy(a.dir).lerp(b.dir, u).normalize(), a.h + (b.h - a.h) * u, out);
  }
  function stepTour(dt, input) {
    const t = S.tour;
    t.t += dt;
    const manual = input.thrust > 0.2 || input.brake > 0.2 || Math.abs(input.climb) > 0.2 || Math.abs(input.turn) > 0.3;
    if (manual && t.t > 0.25) { cancelTour(); return input; }
    Object.assign(drive, noInput);
    if (t.phase === 'fly') {
      const left = t.length - t.at, want = Math.min(t.top, 40 + t.t * t.top * 0.9, left * 1.15 + 3);
      t.warp = want;
      // progress is the closest point of the path, so the braking distance is always the real one
      let best = Infinity, near = t.at;
      for (let d = t.at; d <= Math.min(t.length, t.at + 14); d += 0.5) { const gap = alongTour(t, d, heading).distanceToSquared(flight.pos); if (gap < best) { best = gap; near = d; } }
      t.at = near;
      while (t.seg < t.path.length - 2 && t.path[t.seg + 1].at < t.at) t.seg++;
      alongTour(t, Math.min(t.length, t.at + Math.max(5, flight.speed * 0.3)), heading).sub(flight.pos);
      if (left < 1.6 || t.t > 40) { t.phase = 'settle'; t.t = 0.3; t.warp = 0; }
      else {
        if (left > 5) turnTo(heading.normalize(), dt, 0.16);
        drive.thrust = 1; drive.boost = t.top > 90 && left > 60;
      }
    } else {
      // hover in front of the display and turn to face it
      drive.brake = 1;
      heading.copy(S.interior.boards[t.i].center).sub(flight.pos).normalize();
      turnTo(heading, dt, 0.25);
      if (t.t > 1.3) cancelTour(true);
    }
    return drive;
  }
  function turnTo(dir, dt, ease) {
    const k = 1 - Math.exp(-dt / ease);
    flight.aimYaw = wrapAngle(flight.aimYaw + wrapAngle(Math.atan2(dir.x, dir.z) - flight.aimYaw) * k);
    flight.aimPitch += (Math.asin(clamp(dir.y, -1, 1)) - flight.aimPitch) * k;
  }

  // Direction to a moving target that bends around the sun and any planet in the way.
  function steer(target, out) {
    out.copy(target.pos).sub(flight.pos);
    const dist = out.length();
    out.divideScalar(dist);
    let bestAlong = Infinity;
    const probe = v2.copy(out);
    const avoid = (c, r) => {
      v1.copy(c).sub(flight.pos);
      const along = v1.dot(probe);
      if (along < -r * 0.2 || along > dist || along > bestAlong) return;
      v3.copy(probe).multiplyScalar(along).sub(v1);
      const off = v3.length();
      if (off > r) return;
      if (off < 1) v3.set(0, 1, 0); else v3.divideScalar(off);
      bestAlong = along;
      out.copy(c).addScaledVector(v3, r * 1.12).sub(flight.pos).normalize();
    };
    avoid(ORIGIN, SUN_RADIUS * 1.9);
    for (const p of solar.planets) if (p !== target) avoid(p.pos, p.radius * (p.look.ring ? 2.6 : 1.9));
    return dist;
  }
  const ORIGIN = new T.Vector3();
  const heading = new T.Vector3();

  // ---- obstruction tests for the camera ---------------------------------------------------
  function spaceObstruct(from, dir, dist) {
    let free = dist;
    const test = (c, r) => {
      v1.copy(from).sub(c);
      const b = v1.dot(dir), k = v1.lengthSq() - r * r;
      if (k < 0) return;
      const d = b * b - k;
      if (d <= 0 || b > 0) return;
      free = Math.min(free, -b - Math.sqrt(d));
    };
    test(ORIGIN, SUN_RADIUS * 1.04);
    for (const p of solar.planets) test(p.pos, p.radius * 1.02 + 1);
    return free;
  }
  function interiorObstruct(from, dir, dist) {
    const it = S.interior;
    for (let i = 1; i <= 10; i++) {
      const d = (i / 10) * dist;
      v1.copy(from).addScaledVector(dir, d);
      let hit = false;
      for (const c of it.colliders) if (v1.y < c.top + 0.5 && Math.hypot(v1.x - c.x, v1.z - c.z) < c.r + 0.5) { hit = true; break; }
      if (hit) return ((i - 1) / 10) * dist;
    }
    return dist;
  }

  // ---- per-phase simulation ---------------------------------------------------------------
  function stepSpace(dt, input) {
    let near = null, surf = Infinity;
    for (const p of solar.planets) {
      const d = p.pos.distanceTo(flight.pos) - p.radius;
      if (d < surf) { surf = d; near = p; }
    }
    const radii = 1 + surf / near.radius;
    v1.copy(near.pos).sub(flight.pos).normalize();
    const closing = v1.dot(flight.dir);
    let warp = 0, use = input;

    if (S.auto) {
      const a = S.auto;
      a.t += dt;
      const manual = input.thrust > 0.2 || input.brake > 0.2 || Math.abs(input.climb) > 0.2 || Math.abs(input.turn) > 0.3;
      if (manual && a.t > 0.25) { cancelAuto(); } else {
        use = drive;
        Object.assign(drive, noInput);
        const target = solar.byId(a.id);
        const dist = steer(target, heading);
        const yaw = Math.atan2(heading.x, heading.z), pitch = Math.asin(clamp(heading.y, -1, 1));
        const k = 1 - Math.exp(-dt / (a.phase === 'charge' ? 0.3 : 0.2));
        flight.aimYaw = wrapAngle(flight.aimYaw + wrapAngle(yaw - flight.aimYaw) * k);
        flight.aimPitch += (pitch - flight.aimPitch) * k;
        if (a.phase === 'charge') {
          a.power = smooth(0, a.charge, a.t);
          flight.speed = damp(flight.speed, 0, dt, 0.25);
          if (a.t >= a.charge) { a.phase = 'cruise'; a.t = 0; saiyan.burst(); sparks.emit(flight.pos, 36, S.palette, { spread: 0.6, speed: 16, life: 0.9 }); on.autopilot('cruise', a.id); }
        } else {
          a.power = 0;
          const gap = dist - target.radius;
          warp = clamp(gap * 1.5 + 60, 60, WARP);
          if (target.world && dist > target.radius * 6) target.world.turnHub(flight.pos, dt);
          drive.boost = true;
          drive.thrust = 1;
          if (a.phase === 'cruise' && dist < target.radius * APPROACH_AT * 1.6) { a.phase = 'approach'; a.t = 0; on.autopilot('approach', a.id); }
        }
      }
    }

    const limit = warp ? WARP : closing > 0 ? Math.max(26, surf * 0.9 + 22) : surf * 2 + 120;
    flight.step(dt, use, { tuning: SPACE_TUNING, limit, warp });

    // near a planet, share its orbital motion so it does not slide away mid-approach
    const carry = smooth(5, 2.6, radii);
    if (carry > 0) { v2.copy(near.delta).multiplyScalar(carry * (dt / S.frameDt)); flight.pos.add(v2); trail.shift(v2); }

    // sun corona pushes back
    const sd = flight.pos.length(), lim = SUN_RADIUS * 1.45;
    if (sd < lim) flight.pos.multiplyScalar(lim / Math.max(sd, 1));
    // outer edge of the system
    if (sd > 5200) flight.pos.multiplyScalar(1 - (1 - 5200 / sd) * (1 - Math.exp(-dt * 2)));

    const d = near.pos.distanceTo(flight.pos) / near.radius;
    S.near = d < APPROACH_AT ? near : null;
    S.nearRadii = d;
    if (S.blocked && solar.byId(S.blocked).pos.distanceTo(flight.pos) > solar.byId(S.blocked).radius * 1.6) S.blocked = null;
    if (S.near && !S.blocked && !(lite && S.auto)) prepare(near.id);
    const wanted = !S.auto || S.auto.id === near.id;
    const diving = d < DIVE_FROM && closing > 0.6 && (d - DIVE_TO) * near.radius < flight.speed * 0.8;
    if (d < ENTER_AT || (diving && wanted && S.blocked !== near.id)) {
      if (S.blocked !== near.id && wanted && S.ovTarget === 0) beginEntry(near);
      else flight.pos.sub(near.pos).setLength(near.radius * ENTER_AT).add(near.pos);
    }
  }

  function stepInside(dt, input) {
    const it = S.interior;
    let use = input;
    if (S.tour) use = stepTour(dt, input);
    else if (S.arriving > 0) {
      S.arriving -= dt;
      const busy = input.thrust || input.brake || input.climb || input.turn;
      if (busy) S.arriving = 0; else {
        use = Object.assign(drive, noInput, { thrust: smooth(0, 1.2, S.arriving) * 0.95 });
        flight.aimPitch = damp(flight.aimPitch, flight.pos.y > it.glide ? -0.42 : -0.92, dt, 0.5);
      }
    }
    const pace = it.tuning(INTERIOR_TUNING, flight.pos.y), warp = S.tour ? S.tour.warp : 0;
    flight.step(dt, use, { tuning: pace, limit: warp || pace.boost, warp });
    const p = flight.pos;
    it.collide(p);
    for (let pass = 0; pass < 2; pass++) for (const c of it.colliders) {
      const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), r = c.r + 0.8;
      if (d >= r || p.y > c.top + 1) continue;
      if (p.y > c.top - 1.6) p.y = c.top + 1;
      else { const k = r / (d || 1); p.x = c.x + (d ? dx * k : r); p.z = c.z + dz * k; flight.speed *= Math.exp(-dt * 2); }
    }
    const floor = it.floorAt(p.x, p.z) + 1.25;
    // Skim along the ground without touching the view, so looking down at it never fights the player.
    if (p.y < floor) { p.y = floor; if (flight.dir.y < 0) { flight.dir.y *= 0.2; flight.dir.normalize(); } if (flight.lift < 0) flight.lift = 0; }
    roll(it);
    if (p.y > it.ceiling) beginExit();
    S.board = it.near(p);
  }

  // On a round world the ground turns under the character; effects already in the air move with it.
  function roll(it) {
    it.travel(flight.pos, v2);
    trail.shift(v2); sparks.shift(v2); dust.shift(v2); power.shift(v2);
  }

  function stepTransition(dt) {
    S.t += dt;
    const quick = still();
    if (S.phase === 'entering') {
      // Keep flying: the body dives at the planet while clouds close in. Distance and cloud cover share one
      // clock, so the scene swaps while the character is still moving and still above the surface.
      const p = S.planet, D = S.dive, u = clamp(S.t / D.time, 0, 1), w = 1 - u;
      heading.copy(p.pos).sub(flight.pos).normalize();
      const k = 1 - Math.exp(-dt / 0.35);
      flight.aimYaw = wrapAngle(flight.aimYaw + wrapAngle(Math.atan2(heading.x, heading.z) - flight.aimYaw) * k);
      flight.aimPitch += (Math.asin(clamp(heading.y, -1, 1)) - flight.aimPitch) * k;
      const gap = D.from - D.to, a = D.v0 * D.time, b = D.v1 * D.time; // cubic with end speeds v0 and v1
      flight.speed = (w * w * a + u * u * b + 2 * u * w * (3 * gap - a - b)) / D.time;
      flight.step(dt, Object.assign(drive, noInput, { thrust: 1 }), { tuning: SPACE_TUNING, limit: flight.speed, warp: flight.speed });
      flight.speedN = Math.max(flight.speedN, 0.85); // hold the flight pose through the clouds
      flight.pos.add(v2.copy(p.delta).multiplyScalar(dt / S.frameDt));
      const at = D.from - (w * w * u * a + 3 * w * u * u * (gap - b / 3) + u * u * u * gap);
      flight.pos.sub(p.pos).setLength(Math.max(at, D.to)).add(p.pos);
      S.veil = Math.max(S.veil, smooth(0, 0.8, u));
      if (u >= 1) { if (lite && !prepare(p.id)) S.veil = 1; else enterInterior(); } // still building: stay in the clouds
    } else {
      const end = quick ? 0.45 : 1.15;
      flight.aimPitch = damp(flight.aimPitch, 1.05, dt, 0.35);
      const pace = S.interior.tuning(INTERIOR_TUNING, flight.pos.y);
      flight.step(dt, Object.assign(drive, noInput, { thrust: 1, boost: true }), { tuning: pace, limit: pace.boost });
      roll(S.interior);
      S.veil = smooth(0, end * 0.85, S.t);
      if (S.t >= end) returnToSpace();
    }
  }

  // ---- overview camera ---------------------------------------------------------------------
  function overviewFit() {
    const asp = S.w / S.h, tan = Math.tan((45 * Math.PI) / 360);
    const free = clamp(1 - Math.abs(S.offTX) * 2 / S.w, 0.45, 1);
    const h = Math.max(4000 / (tan * asp * free), 3700 / tan);
    return { x: 0, z: h * 0.075, h };
  }
  function overviewPose(pos, quat) {
    const { x, z, h } = S.ovCam;
    pos.set(x, h * 0.86, z + h * 0.51);
    m1.lookAt(pos, v1.set(x, 0, z), v2.set(0, 1, 0));
    quat.setFromRotationMatrix(m1);
  }

  const api = {
    lite, renderer, power, audio, state: S, flight, solar, chase, camera,
    get insideId() { return S.phase === 'inside' || S.phase === 'exiting' ? S.planet.id : null; },
    get busy() { return S.phase === 'entering' || S.phase === 'exiting'; },

    resize() {
      const r = canvas.parentElement.getBoundingClientRect();
      const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
      if (w === S.w && h === S.h && renderer.getPixelRatio() === ratio) return; // phones report a resize for every scroll bar
      S.w = w; S.h = h;
      renderer.setPixelRatio(ratio);
      renderer.setSize(S.w, S.h, false);
      camera.aspect = S.w / S.h;
      camera.updateProjectionMatrix();
      if (!S.ovFree) Object.assign(S.ovCam, overviewFit());
    },
    // Centre the action in the part of the screen that panels leave free.
    setFocus(cx, cy) { S.offTX = S.w / 2 - cx; S.offTY = S.h / 2 - cy; if (!S.ovFree) Object.assign(S.ovCam, overviewFit()); },

    start(id) {
      solar.track(); placeNear(id, 2.55, true);
      warmUp();
      if (lite) return; // planets are built one by one on approach
      // Build the worlds in small steps, the largest first, while the visitor settles in, so flying there never hitches.
      const idle = window.requestIdleCallback || ((fn) => window.setTimeout(fn, 60));
      const p = solar.planets.find((q) => q.world), rest = solar.planets.filter((q) => !q.world);
      const more = () => { while (rest.length && !buildStep(rest[0].id, () => getStations(rest[0].id), quality)) rest.shift(); if (rest.length) idle(more, { timeout: 1500 }); };
      const next = () => { if (p.world.buildStep()) idle(next, { timeout: 1500 }); else { prepare(p.id); idle(more, { timeout: 1500 }); } };
      window.setTimeout(() => idle(next, { timeout: 1500 }), 1200);
    },
    applyForm(profile, id) {
      saiyan.applyForm(profile, id);
      power.settled(id, profile);
      S.palette = profile.colors;
      trail.uniforms.uA.value.set(profile.aura.color);
      trail.uniforms.uB.value.set(profile.aura.color2);
    },
    // Begin a transformation. Hands-on flight pauses for it; autopilot, planet entry and the overview do not.
    transform(id, profile) {
      const free = !!S.auto || !!S.tour || api.busy || S.ov > 0 || S.ovTarget === 1;
      if (S.arriving > 0) S.arriving = 0;
      power.start(id, profile, { free });
      if (power.fx() && id !== 'base') saiyan.ahead(profile);
    },
    burst(colors) { saiyan.burst(); sparks.emit(flight.pos, 30, colors, { spread: 0.5, speed: 7, life: 1 }); },

    travelTo(id) {
      if (api.busy) return false;
      if (S.phase === 'inside') { if (S.planet.id === id) return false; S.next = id; beginExit(); return true; }
      startAuto(id);
      return true;
    },
    cancelAuto,
    // Fly to a place on the planet you are in; `index` is its section on the page.
    flyTo(index) { return S.phase === 'inside' && S.ovTarget === 0 && startTour(index); },
    cancelTour: () => cancelTour(),
    leave() { beginExit(); },
    enterNear() { if (S.phase === 'space' && S.near && !S.auto) { S.blocked = null; startAuto(S.near.id, 0.1); } },

    setOverview(open) { S.ovTarget = open ? 1 : 0; if (open) { S.ovFree = false; Object.assign(S.ovCam, overviewFit()); } },
    resetOverview() { S.ovFree = false; Object.assign(S.ovCam, overviewFit()); },
    panOverview(dx, dy) {
      const k = (2 * S.ovCam.h * Math.tan((45 * Math.PI) / 360)) / S.h;
      S.ovFree = true;
      S.ovCam.x = clamp(S.ovCam.x - dx * k, -3600, 3600);
      S.ovCam.z = clamp(S.ovCam.z - (dy * k) / 0.86, -3600, 3600);
    },
    zoomOverview(factor, px = S.w / 2, py = S.h / 2) {
      const h = clamp(S.ovCam.h * factor, 900, Math.max(12000, overviewFit().h * 1.3)), real = h / S.ovCam.h;
      const k = (2 * S.ovCam.h * Math.tan((45 * Math.PI) / 360)) / S.h;
      S.ovFree = true;
      S.ovCam.x += (px - S.w / 2 + S.offX) * k * (1 - real);
      S.ovCam.z += ((py - S.h / 2 + S.offY) * k * (1 - real)) / 0.86;
      S.ovCam.h = h;
    },

    // Screen position of a world point; returns false when behind the camera.
    project(p, out) {
      v1.copy(p).applyMatrix4(camera.matrixWorldInverse);
      out.z = -v1.z;
      v1.applyMatrix4(camera.projectionMatrix);
      out.x = (v1.x * 0.5 + 0.5) * S.w; out.y = (0.5 - v1.y * 0.5) * S.h;
      return out.z > 0;
    },
    // Tap picking: planets in space, holo-boards inside.
    pick(px, py) {
      const ray = new T.Raycaster();
      ray.setFromCamera(new T.Vector2((px / S.w) * 2 - 1, 1 - (py / S.h) * 2), camera);
      if (S.interior && S.ov < 0.5) {
        const hit = ray.intersectObjects(S.interior.boards.map((b) => b.panel))[0];
        return hit ? { board: S.interior.boards[hit.object.userData.board] } : null;
      }
      let best = null, bd = Infinity;
      for (const p of solar.planets) {
        const r = p.radius * p.group.scale.x * (S.ov > 0.5 ? 1.8 : 1.05);
        if (ray.ray.distanceSqToPoint(p.pos) < r * r) { const d = p.pos.distanceTo(camera.position); if (d < bd) { bd = d; best = p; } }
      }
      return best ? { planet: best.id } : null;
    },

    // The browser took the graphics context away and has now given it back: paint and build again, and stay where we are.
    recover() {
      if (S.tour) cancelTour();
      power.settleNow();
      solar.repaint();
      warmUp();
      if (!lite) return; // computers keep a copy of everything, so the rest returns by itself
      ratio = maxRatio = Math.max(0.6, ratio * 0.8);
      if (S.phase === 'exiting') returnToSpace();
      const it = S.interior, p = S.planet;
      if (it) {
        // wait in the clouds while the planet is rebuilt, then carry on from the same spot
        S.resume = { turned: it.world.quaternion.clone(), pos: flight.pos.clone(), yaw: flight.yaw };
        mount(solar.scene);
        power.enter(null);
        S.interior = S.board = null;
        S.phase = 'entering';
        S.t = S.veil = 1;
        S.dive = { from: p.radius * DIVE_TO, to: p.radius * DIVE_TO, time: 0.01, v0: 0, v1: 0, byAuto: true };
        flight.pos.copy(p.pos).addScaledVector(outward(p, v3), p.radius * DIVE_TO);
        setVeilColors(p.look.atmosphere, interiorTheme(p.id).horizon);
      }
      if (loading) { const old = loading; loading = null; old.run.return(); drop(old.id); }
      for (const id of [...interiors.keys()]) drop(id);
      api.resize();
    },

    update(rawDt, input, avatar) {
      if (loading) pump(S.phase === 'entering' && S.veil > 0.95 ? 22 : 5);
      const real = Math.min(rawDt, 0.1);
      // the charge-up button works wherever the character can be seen; hands-on, they stop and hover for it unless you keep flying
      const seen = !api.busy && S.ov === 0 && S.ovTarget === 0, idle = input.thrust < 0.1 && !input.boost && Math.abs(input.climb) < 0.1;
      if (input.charge && S.arriving > 0) S.arriving = 0;
      const steady = seen && idle && !S.auto && !S.tour;
      power.advance(real, input, steady, seen);
      const dt = real * power.slow; // a beat of slow motion as the form changes
      if (power.locked) input = Object.assign(held, noInput, { brake: flight.speed > 0.5 ? 1 : 0 });
      else if (power.charging && steady && flight.speed > 0.5) input = Object.assign(held, noInput, { turn: input.turn, brake: 1 });
      S.frameDt = Math.max(dt, 1e-4);
      S.time += dt;
      const calm = still();
      solar.track();

      // Fixed upper bound per step keeps flight identical at 30, 60 or 144 fps.
      const steps = Math.max(1, Math.ceil(dt / 0.025));
      const frozen = S.ov > 0.02 || S.ovTarget === 1;
      if (!frozen) for (let i = 0; i < steps; i++) {
        const h = dt / steps;
        if (S.phase === 'space') stepSpace(h, input);
        else if (S.phase === 'inside') stepInside(h, input);
        else stepTransition(h);
      } else if (S.phase === 'space' && S.near) flight.pos.add(S.near.delta);

      if (!frozen && (S.phase === 'space' || S.phase === 'inside')) {
        const haze = S.phase === 'space' && S.near ? smooth(1.5, ENTER_AT, S.nearRadii) * 0.24 : 0;
        if (haze > 0 && S.veil < 0.3) setVeilColors(S.near.look.atmosphere, S.near.look.atmosphere);
        S.veil = damp(S.veil, haze, dt, calm ? 0.2 : 0.5);
      }

      // overview blend; from inside a planet the scene swaps behind the veil
      const ovBefore = S.ov;
      if (S.ov !== S.ovTarget) {
        S.ov = clamp(S.ov + Math.sign(S.ovTarget - S.ov) * dt / (calm ? 0.35 : 1.25), 0, 1);
        if (S.ov === S.ovTarget) on.overview(S.ovTarget === 1);
      }
      const inScene = S.interior && S.phase !== 'space' && S.ov < 0.5;
      const scene = inScene ? S.interior.scene : solar.scene;
      let veilNow = S.veil;
      if (S.interior && S.ov > 0 && S.ov < 1) { if (ovBefore === 0) setVeilColors(S.interior.theme.horizon, S.planet.look.atmosphere); veilNow = Math.max(veilNow, smooth(0, 0.42, 0.5 - Math.abs(S.ov - 0.5))); }

      // character
      const charge = S.auto && S.auto.phase === 'charge' ? S.auto.power : 0;
      const slow01 = clamp(flight.braking, 0, 1) * (1 - charge), sN = flight.speedN, bN = flight.boostN;
      saiyan.root.position.copy(flight.pos);
      saiyan.root.position.y += power.lift;
      saiyan.root.quaternion.copy(flight.quat);
      const show = power.look(avatar.arcs), hold = power.hold, rest = 1 - hold;
      const pose = { ...power.poses, hover: (1 - sN) * (1 - charge) * rest, fly: sN * (1 - bN) * (1 - slow01) * rest, boost: bN * (1 - slow01) * rest, brake: slow01 * 0.9 * rest };
      pose.charge = (pose.charge || 0) + charge * rest;
      saiyan.update(dt, S.time, pose, {
        ...avatar, ...show, vel: flight.vel, px: renderer.domElement.height, still: calm, speed: Math.max(sN * 0.55, bN), charge: Math.max(charge, show.charge), bank: flight.bank, turn: clamp(-flight.turnRate * 0.4, -0.5, 0.5),
        look: clamp(wrapAngle(flight.aimYaw - flight.yaw) + show.glance, -0.9, 0.9) * (1 - sN), focus: Math.max(charge, sN * 0.6, hold),
      });

      chase.update(dt, flight, S.interior ? interiorObstruct : spaceObstruct, { still: calm, soft: !!S.interior, ground: S.interior ? flight.pos.y - S.interior.floorAt(flight.pos.x, flight.pos.z) : Infinity, shoulder: S.phase === 'inside' && S.board && !S.tour ? 2.7 * Math.min(1, camera.aspect / 1.3) ** 2 * (1 - flight.speedN) : 0, cine: S.phase === 'space' && S.near ? smooth(2.6, 1.4, S.nearRadii) : 0 });
      if (S.interior) camera.position.y = Math.max(camera.position.y, S.interior.floorAt(camera.position.x, camera.position.z) + 0.6);
      if (S.ov === 0) power.shoot(real);
      saiyan.root.visible = S.ov < 0.6 && camera.position.distanceTo(flight.pos) > 1.5;

      if (S.ov > 0) {
        const e = smooth(0, 1, S.ov);
        overviewPose(v3, q1);
        if (S.interior) { if (S.ov >= 0.5) { camera.position.copy(v3); camera.quaternion.copy(q1); } }
        else { camera.position.lerp(v3, e); camera.quaternion.slerp(q1, e); }
        camera.fov = S.interior ? (S.ov >= 0.5 ? 45 : chase.fov) : chase.fov + (45 - chase.fov) * e;
        if (S.ov === 1) chase.snap(flight);
      }
      const big = 1 + smooth(0.3, 1, S.ov) * 0.9;
      for (const p of solar.planets) {
        if (p.group.scale.x !== big) { p.group.scale.setScalar(big); p.uniforms.uAmbient.value = (big - 1) * 0.55; p.uniforms.uRadius.value = p.radius * big; }
        const hot = p.id === S.target || (S.near && S.near.id === p.id);
        p.orbit.material.opacity = damp(p.orbit.material.opacity, (hot ? 0.42 : 0.13) + S.ov * 0.16, dt, 0.2);
      }

      // screen focus offset
      S.offX = damp(S.offX, S.offTX, dt, 0.28); S.offY = damp(S.offY, S.offTY, dt, 0.28);
      camera.setViewOffset(S.w, S.h, S.offX, S.offY, S.w, S.h);
      camera.updateMatrixWorld();

      // effects
      const speedy = Math.max(bN, sN * 0.35);
      trail.uniforms.uWidth.value = 0.2 + bN * 0.32;
      v1.set(0, S.phase === 'inside' ? -0.55 : -0.6, 0).applyQuaternion(flight.quat).add(flight.pos);
      trail.update(dt, v1, S.ov > 0.5 ? 0 : speedy * 0.9);
      sparks.update(S.time, renderer.domElement.height);
      if (!calm && speedy > 0.3 && !frozen) {
        S.sparkDebt = (S.sparkDebt || 0) + dt * (14 + bN * 60);
        const n = Math.min(6, S.sparkDebt | 0);
        S.sparkDebt -= n;
        sparks.emit(v1, n, S.phase === 'entering' ? ['#ffb070', '#ffffff'] : S.palette, { spread: 0.25, speed: 1.5, vel: v2.copy(flight.vel).multiplyScalar(0.72), life: 0.7 });
      }
      if (charge > 0 && !calm) sparks.emit(v2.copy(flight.pos), 1, S.palette, { spread: 1.6, speed: 0.6, life: 0.5 });
      dust.mesh.visible = S.ov < 0.5 && !(calm && speedy < 0.1);
      dust.update(flight.vel, calm ? speedy * 0.3 : Math.max(bN, sN * 0.4), S.interior ? 90 : 170);

      power.paint(dt, saiyan.aura.power, S.ov > 0.5);

      // scene-specific updates
      if (inScene) S.interior.update(dt, S.time, flight.pos, S.board);
      else {
        solar.animate(calm ? 0 : dt, S.time, camera, ratio);
        fill.position.copy(camera.position);
        fill.target.position.copy(flight.pos);
        const tgt = S.target && solar.byId(S.target);
        route.visible = !!tgt && (S.ov > 0.4 || !!S.auto) && S.phase === 'space';
        if (route.visible) {
          const a = route.geometry.attributes.position;
          a.setXYZ(0, flight.pos.x, flight.pos.y, flight.pos.z); a.setXYZ(1, tgt.pos.x, tgt.pos.y, tgt.pos.z);
          a.needsUpdate = true;
          route.material.opacity = 0.1 + S.ov * 0.5;
        }
      }

      renderer.autoClear = true;
      if (!lite || veilNow < 0.999) renderer.render(scene, camera); // nothing shows through full cloud
      else renderer.clear();
      power.screen(S.w / S.h, S.ov > 0);
      if (veilNow > 0.004) {
        const u = veil.uniforms;
        u.uTime.value += dt * (calm ? 0.05 : 0.5 + (api.busy ? 1.1 : 0));
        u.uOpacity.value = veilNow;
        
        u.uHeat.value = damp(u.uHeat.value, S.phase === 'entering' && !calm ? 1 - smooth(0.5, 1.2, S.t) : 0, dt, 0.2);
        u.uAspect.value = S.w / S.h;
        renderer.autoClear = false;
        renderer.render(veil.scene, veil.camera);
      }
      adapt(rawDt);
    },
  };

  // Drop resolution when frames run long, and recover when there is headroom. Judged over windows of a second or so.
  // Some phones hold every page at 30 frames a second to save power; drawing less does not help there, so when two cuts
  // in a row bring nothing, give the sharpness back and leave it alone.
  const pace = { sum: 0, n: 0, calm: 0, raises: 0, trial: null, capped: 0 };
  function adapt(dt) {
    if (dt > 0.2 || document.hidden || loading) return;
    pace.sum += dt; pace.n++;
    if (pace.sum < 1.2) return;
    const mean = pace.sum / pace.n, t = pace.trial;
    pace.sum = pace.n = 0;
    const set = (v) => { ratio = v; api.resize(); };
    if (t && mean > t.before * 0.93) {
      if (++t.wasted >= 2) { pace.trial = null; pace.capped = mean; set(t.from); return; }
    } else pace.trial = null;
    if (mean < 0.024) pace.capped = 0;
    if (mean > 0.024) {
      pace.calm = 0;
      if (pace.capped && mean < pace.capped * 1.25) return;
      pace.capped = 0;
      if (ratio > 0.6) { pace.trial = { from: ratio, wasted: 0, ...pace.trial, before: mean }; set(Math.max(0.6, ratio * 0.8)); power.strain(); }
    } else if ((pace.calm += 1.2) > 12 && ratio < maxRatio && pace.raises < 3) { pace.raises++; pace.calm = 0; set(Math.min(maxRatio, ratio * 1.15)); }
  }
  api.resize();
  return api;
}
