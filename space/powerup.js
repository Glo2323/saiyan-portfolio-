// Transformation director. One timeline drives the pose, camera, aura, environment, sound and screen effects:
//   build -> surge -> change (the form switches here) -> reveal -> settle
// The same effects answer the charge-up button (`hand`): the aura builds while it is held and bursts when it is let go.
// The engine asks it for a few numbers each frame; everything it adds to the world is pooled, temporary and hidden at rest.
import * as T from '../vendor/three.min.js';
import { NOISE, FULLSCREEN_VERT } from './glsl.js';
import { createBolts } from './aura.js';
import { surge, WAVES } from './surge.js';
import { formFx, chargeFx } from './forms.js';
import { damp, clamp, wrapAngle } from './flight.js';

const smooth = (a, b, v) => { const t = clamp((v - a) / ((b - a) || 1e-6), 0, 1); return t * t * (3 - 2 * t); };
const SPREAD = 0.75;                                     // shockwaves slow down as they grow: radius = speed * t^SPREAD
const additive = { transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide };

export function createPowerup({ renderer, camera, flight, saiyan, solar, quality, settings, audio, on, obstruct }) {
  // ---- quality -----------------------------------------------------------------------------
  let strained = false; // set when frames run long, until the page is reloaded or the setting changes
  const rich = () => (settings.quality === 'high' ? true : settings.quality === 'low' ? false : quality > 0.8 && !strained);

  // ---- shockwaves --------------------------------------------------------------------------
  const waves = Array.from({ length: WAVES }, () => ({ t: -1, speed: 0, amp: 0, life: 1, shell: false }));
  let slot = 0;
  function wave(speed, amp, life, shell) {
    Object.assign(waves[slot], { t: 0, speed, amp, life, shell });
    slot = (slot + 1) % WAVES;
  }
  const radius = (w) => w.speed * Math.pow(Math.max(w.t, 0), SPREAD);
  const fade = (w) => (w.t < 0 ? 0 : w.amp * Math.pow(clamp(1 - w.t / w.life, 0, 1), 1.4));

  const group = new T.Group(); // world-space effects, mounted into whichever scene the character is in
  const color = { a: new T.Color('#fff'), b: new T.Color('#fff') };
  const shared = { uA: { value: color.a }, uB: { value: color.b }, uTime: { value: 0 } };

  // spherical wavefronts
  const sphere = new T.SphereGeometry(1, 48, 32);
  const shells = Array.from({ length: 3 }, () => {
    const m = new T.Mesh(sphere, new T.ShaderMaterial({
      ...additive, uniforms: { ...shared, uK: { value: 0 } },
      vertexShader: 'varying vec3 vN, vV, vP; void main(){ vP = position; vec4 v = modelViewMatrix * vec4(position, 1.); vV = -v.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * v; }',
      fragmentShader: `${NOISE.replace('OCTAVES', '3')} uniform vec3 uA, uB; uniform float uK, uTime; varying vec3 vN, vV, vP;
        void main(){ float r = 1. - abs(dot(normalize(vN), normalize(vV))); float n = fbm(vP * 7. + uTime * .5); float e = pow(r, 5.) * (.55 + n) + pow(r, 18.) * .8;
          gl_FragColor = vec4(mix(uA, uB, pow(r, 9.)) * e * uK, 1.); }`,
    }));
    m.visible = false; m.frustumCulled = false;
    group.add(m);
    return m;
  });

  // flat energy figure under or around the character: every form draws its own
  const figure = new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new T.ShaderMaterial({
    ...additive, uniforms: { ...shared, uK: { value: 0 }, uDraw: { value: 0 }, uIn: { value: 0 }, uCalm: { value: 0 }, uFlow: { value: 0 } },
    vertexShader: 'varying vec2 vP; varying float vSide; void main(){ vP = position.xz; vec4 w = modelMatrix * vec4(position, 1.); vSide = smoothstep(.015, .16, abs(normalize(cameraPosition - w.xyz).y)); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `${NOISE.replace('OCTAVES', '3')} uniform vec3 uA, uB; uniform float uK, uTime, uDraw, uIn, uCalm, uFlow; varying vec2 vP; varying float vSide;
      void main(){ float r = length(vP), a = atan(vP.y, vP.x); float dir = uIn > .5 ? 1. : -1.;
        float w = fract(r * 2.6 + dir * uFlow); float line = pow(1. - abs(w * 2. - 1.), mix(5., 16., uCalm)) * (1. - uCalm * .45);
        float n = fbm(vec3(vP * 5., uTime * .8)); float tongues = smoothstep(.42, .8, fbm(vec3(cos(a) * 2.6, sin(a) * 2.6, r * 3. + dir * uFlow * 2.))) * (1. - uCalm * .7);
        float k = (line * mix(.35 + n, 1., uCalm) + tongues * .6) * smoothstep(1., .35, r) * smoothstep(.03, .16, r) + exp(-r * r * 26.) * .55;
        gl_FragColor = vec4(mix(uA, uB, line * .6) * k * uK * vSide * smoothstep(uDraw + .06, uDraw - .06, r), 1.); }`,
  }));
  figure.visible = false; figure.frustumCulled = false;
  group.add(figure);

  // column of light at the moment of change
  const beam = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 32, 1, true).translate(0, 0.5, 0), new T.ShaderMaterial({
    ...additive, uniforms: { ...shared, uK: { value: 0 }, uFlow: { value: 0 } },
    vertexShader: 'varying vec3 vP, vN, vV; void main(){ vP = position; vec4 v = modelViewMatrix * vec4(position, 1.); vV = -v.xyz; vN = normalMatrix * vec3(normal.x, 0., normal.z); gl_Position = projectionMatrix * v; }',
    fragmentShader: `${NOISE.replace('OCTAVES', '3')} uniform vec3 uA, uB; uniform float uK, uFlow; varying vec3 vP, vN, vV;
      void main(){ float c = abs(dot(normalize(vN), normalize(vec3(vV.x, 0., vV.z) + 1e-4))); float n = fbm(vec3(vP.xz * 3.2, vP.y * 5. - uFlow));
        float k = pow(c, 1.6) * (.25 + smoothstep(.35, .75, n)) * pow(1. - vP.y, 1.5) * smoothstep(0., .015, vP.y); gl_FragColor = vec4(mix(uA, uB, pow(c, 4.)) * k * uK, 1.); }`,
  }));
  beam.visible = false; beam.frustumCulled = false;
  group.add(beam);

  // energy drawn in from, then thrown out into, open space (also used in the air over a planet)
  const GN = quality > 0.8 ? 420 : 200;
  const gGeo = new T.BufferGeometry(), gs = new Float32Array(GN * 4), gd = new Float32Array(GN * 3);
  for (let i = 0; i < GN; i++) {
    const u = Math.random() * 2 - 1, a = Math.random() * 6.283, s = Math.sqrt(1 - u * u);
    gd.set([Math.cos(a) * s, u, Math.sin(a) * s], i * 3);
    gs.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
  }
  gGeo.setAttribute('position', new T.BufferAttribute(gd, 3));
  gGeo.setAttribute('seed', new T.BufferAttribute(gs, 4));
  const gU = { ...shared, uIn: { value: 0 }, uFlow: { value: 0 }, uOut: { value: -1 }, uReach: { value: 20 }, uPx: { value: 600 }, uAmt: { value: 1 } };
  const stream = new T.Points(gGeo, new T.ShaderMaterial({
    ...additive, uniforms: gU,
    vertexShader: `attribute vec4 seed; uniform vec3 uA, uB; uniform float uIn, uFlow, uOut, uReach, uPx, uAmt; varying vec3 vC;
      void main(){ float t = fract(seed.x + uFlow * (.5 + seed.y)); vec3 p; float k, a = t * 1.8;
        if (uOut < 0.) { p = position * (.7 + pow(1. - t, 1.6) * uReach * (.35 + seed.z * .4)); p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz; k = smoothstep(0., .3, t) * smoothstep(1., .85, t) * uIn; }
        else { float o = 1. - exp(-uOut * (1.2 + seed.y * 1.6)); p = position * (1. + o * uReach * (.5 + seed.z * 1.6)); k = exp(-uOut * (.9 + seed.w)) * 1.5; }
        vC = mix(uA, uB, seed.w) * k * uAmt; vec4 v = modelViewMatrix * vec4(p, 1.); gl_PointSize = clamp(uPx * .085 * (.35 + seed.z) / max(-v.z, .1), 1.2, 40.); gl_Position = projectionMatrix * v; }`,
    fragmentShader: 'varying vec3 vC; void main(){ float r = length(gl_PointCoord - .5) * 2.; float k = smoothstep(1., 0., r); gl_FragColor = vec4(vC * (k * k + smoothstep(.35, 0., r)), 1.); }',
  }));
  stream.visible = false; stream.frustumCulled = false;
  group.add(stream);

  // sky-to-ground strikes for the electrical forms
  const bolts = createBolts(6, 24);
  bolts.uniforms.uColor.value.set('#9fd4ff');
  let boltClock = 0;
  group.add(bolts.mesh);

  // ---- surface-only effects (never shown in open space) --------------------------------------
  const ground = new T.Group();
  group.add(ground);
  const DN = quality > 0.8 ? 900 : 380, REACH = 95;
  const dGeo = new T.BufferGeometry(), dPos = new T.BufferAttribute(new Float32Array(DN * 3), 3).setUsage(T.DynamicDrawUsage), dSeed = new Float32Array(DN * 3);
  for (let i = 0; i < DN * 3; i++) dSeed[i] = Math.random();
  dGeo.setAttribute('position', dPos);
  dGeo.setAttribute('seed', new T.BufferAttribute(dSeed, 3));
  const dU = { ...shared, uDust: { value: new T.Color('#998877') }, uCharge: { value: 0 }, uT: { value: -1 }, uV: { value: 60 }, uK: { value: 0 }, uLit: { value: 0 }, uPx: { value: 600 }, uFlow: { value: 0 } };
  const dust = new T.Points(dGeo, new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: dU,
    vertexShader: `attribute vec3 seed; uniform float uCharge, uT, uV, uK, uPx, uFlow, uLit; uniform vec3 uDust, uA; varying vec4 vC;
      void main(){ vec3 p = position; float d = length(p.xz) + .01; vec2 o = p.xz / d; float k = 0., size = 1.;
        float t = fract(seed.x + uFlow * (.3 + seed.y * .5)), close = smoothstep(17., 5., d) * uCharge;          // rising while energy gathers
        float hit = uT < 0. ? -1. : uT - pow(d / uV, ${(1 / SPREAD).toFixed(4)});                                 // seconds since the front passed
        if (hit > 0.) { float go = 1. - exp(-hit * 2.2); p.xz += o * go * (7. + seed.y * 13.) * uK; p.y += (go * (1.5 + seed.x * 6.) - hit * .5) * uK + .4; k = smoothstep(0., .12, hit) * exp(-hit * 1.25) * uK * smoothstep(${REACH}., 40., d); size = 1.2 + go * 2.6; }
        else { p.xz += o * t * 3.; p.y += .2 + t * t * (3. + seed.y * 6.); k = close * smoothstep(0., .2, t) * smoothstep(1., .5, t); size = .6 + t * 1.3; }
        vec4 v = modelViewMatrix * vec4(p, 1.); float lit = uLit / (1. + d * d * .006); vC = vec4(uDust * .8 + uA * (.14 + lit * .5), k * (.3 + seed.z * .4));
        gl_PointSize = k < .004 ? 0. : clamp(uPx * 1.5 * size * (.5 + seed.y) / max(-v.z, .1), 2., ${quality > 0.8 ? 260 : 120}.); gl_Position = projectionMatrix * v; }`,
    fragmentShader: 'varying vec4 vC; void main(){ vec2 q = gl_PointCoord - .5; float r = length(q) * 2.; gl_FragColor = vec4(vC.rgb, vC.a * pow(max(1. - r, 0.), 1.5)); }',
  }));
  dust.frustumCulled = false;
  dust.renderOrder = 3;
  ground.add(dust);

  const RN = quality > 0.8 ? 72 : 34, rockMat = new T.MeshLambertMaterial({ color: '#8a8078', flatShading: true });
  const rocks = new T.InstancedMesh(new T.DodecahedronGeometry(1, 0), rockMat, RN), rock = [];
  rocks.frustumCulled = false;
  ground.add(rocks);
  for (let i = 0; i < RN; i++) rock.push({ x: 0, y: 0, z: 0, base: 0, vx: 0, vy: 0, vz: 0, size: 0, delay: 0, high: 0, spin: Math.random() * 6, live: 0 });
  const o3 = new T.Object3D();

  // ---- atmosphere ripple on a planet seen from space -----------------------------------------
  const ripple = new T.Mesh(sphere, new T.ShaderMaterial({
    ...additive, side: 0, uniforms: { ...shared, uDir: { value: new T.Vector3(0, 0, 1) }, uAng: { value: 0 }, uK: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `${NOISE.replace('OCTAVES', '3')} uniform vec3 uA, uB, uDir; uniform float uAng, uK, uTime; varying vec3 vP;
      void main(){ float a = acos(clamp(dot(vP, uDir), -1., 1.)), n = fbm(vP * 9. + uTime * .3), b = uAng - a; float front = exp(-b * b * 190.), second = exp(-pow(b - .24, 2.) * 260.) * .45;
        float after = step(0., b) * exp(-b * 3.4) * (.12 + n * .34); gl_FragColor = vec4(mix(uA, uB, front) * (front * (.5 + n) + second + after) * uK, 1.); }`,
  }));
  ripple.visible = false;
  solar.scene.add(ripple);
  const rip = { t: -1, k: 0, planet: null };

  // ---- screen pass: ripples, heat haze, focus, flash ------------------------------------------
  const post = { u: { uMap: { value: null }, uC: { value: new T.Vector2(0.5, 0.5) }, uAspect: { value: 1 }, uTime: { value: 0 }, uR: { value: 0 }, uRing: { value: 0 }, uHaze: { value: 0 }, uHazeR: { value: 0.3 }, uSplit: { value: 0 }, uZoom: { value: 0 }, uVig: { value: 0 }, uFlash: { value: 0 }, uTint: { value: color.a } } };
  const passMat = (warp) => new T.ShaderMaterial({
    uniforms: post.u, transparent: !warp, depthTest: false, depthWrite: false, vertexShader: FULLSCREEN_VERT,
    fragmentShader: `uniform sampler2D uMap; uniform vec2 uC; uniform vec3 uTint; uniform float uAspect, uTime, uR, uRing, uHaze, uHazeR, uSplit, uZoom, uVig, uFlash; varying vec2 vUv; ${NOISE.replace('OCTAVES', '3')}
      void main(){ vec2 d = (vUv - uC) * vec2(uAspect, 1.); float r = length(d) + 1e-4; vec2 n = d / r / vec2(uAspect, 1.); float vig = smoothstep(.18, 1.05, r) * uVig;
      ${warp ? `vec2 uv = vUv; float b = (r - uR) / .075; uv -= n * exp(-b * b) * b * uRing * .06;
        float hz = uHaze * exp(-pow(r / uHazeR, 2.) * 1.3); vec3 q = vec3(d * 13. - vec2(0., uTime * 2.4), uTime * .9); uv += (vec2(noise3(q), noise3(q + 9.)) - .5) * hz * .022;
        vec2 s = n * (uSplit * .009 * smoothstep(.05, .7, r)); vec3 c = vec3(texture2D(uMap, uv + s).r, texture2D(uMap, uv).g, texture2D(uMap, uv - s).b);
        if (uZoom > .01) { vec3 z = vec3(0.); for (int i = 1; i <= 5; i++) z += texture2D(uMap, uv - n * r * uZoom * .028 * float(i)).rgb; c = mix(c, z / 5., .65 * smoothstep(.08, .5, r)); }
        c += uTint * uRing * (exp(-b * b * 1.6) * .42 + smoothstep(0., -2.5, b) * exp(b * .5) * .14);
        c = mix(c, c * mix(vec3(.12), uTint * .3, .35), vig); c += (uTint * .55 + .45) * uFlash * (.45 + .75 * exp(-r * r * 5.)); gl_FragColor = vec4(c, 1.);`
      : `vec3 c = (uTint * .55 + .45) * uFlash * (.45 + .75 * exp(-r * r * 5.)); float a = clamp(max(vig * .72, uFlash), 0., 1.); gl_FragColor = vec4(mix(uTint * .05, c, clamp(uFlash * 3., 0., 1.)), a);`} }`,
  });
  const passes = { warp: passMat(true), flat: passMat(false) };
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), passes.flat);
  quad.frustumCulled = false;
  const postScene = new T.Scene(), postCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  postScene.add(quad);
  let grab = null;
  function grabFrame() {
    const w = renderer.domElement.width, h = renderer.domElement.height;
    if (!grab || grab.image.width !== w || grab.image.height !== h) {
      if (grab) grab.dispose();
      grab = new T.CanvasTexture({ width: w, height: h });
      grab.isCanvasTexture = false; grab.isFramebufferTexture = true;
      grab.generateMipmaps = false; grab.minFilter = grab.magFilter = T.LinearFilter;
      post.u.uMap.value = grab;
    }
    renderer.copyFramebufferToTexture(grab);
  }

  // ---- state ---------------------------------------------------------------------------------
  let p = null;                       // the running sequence, or null
  let interior = null, place = null;  // where the character is; `place` remembers what the ground effects were seeded for
  let fxNow = { ...formFx('base'), id: 'base' }, nowColors = ['#ffffff', '#ffffff'];
  const E = { charge: 0, tier: 0, near: 0, crack: 0, dim: 0, blast: -1, flash: 0, ring: -1, ringK: 0, shake: 0, beam: 0, push: 0, zoom: 0, figure: 0, glow: 0, calm: 0, implode: 0, active: 0, origin: new T.Vector3(), camW: 0, dist: 5, lift: 0, hum: 0 };
  const cam = { side: 1, off: false };
  // Charging by hand. level 0..1; after: seconds since it was let go; grip 0..1 how much the body holds the power-up pose.
  const hand = { on: false, level: 0, after: 9, grip: 0, shot: 0, turn: 0, framed: false, full: false, pulse: 0, echo: 0, out: 0, fx: chargeFx('base') };
  // The opening shot: the visitor meets the character face to face, then the camera swings behind for the flight.
  const hello = { on: false, k: 0, t: 0, until: 0, yaw: 0, fast: false, fx: { cam: { from: 0.62, to: 0.24, high: 0.03, dist: [2.7, 2.4, 2.4] } } };
  const view = { az: 0, high: 0, up: 0.22 }; // where the staged camera is now, so one shot flows into the next
  const building = () => (p ? (p.changed ? null : p.fx) : hand.on ? hand.fx : null); // what is gathering energy now
  const poses = {};
  const v = new T.Vector3(), w = new T.Vector3(), q = new T.Quaternion(), m = new T.Matrix4(), eye = new T.Vector3(), look = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
  const rnd = (a, b) => a + Math.random() * (b - a);

  // How strongly the ground is involved: 1 standing on it, 0 beyond about 45 units up, always 0 in space.
  const groundY = (x, z) => (interior.radius ? Math.sqrt(Math.max(0, interior.radius ** 2 - x * x - z * z)) - interior.radius : interior.floorAt(x, z));
  function nearness() { return interior ? 1 - smooth(6, 45, flight.pos.y - groundY(flight.pos.x, flight.pos.z)) : 0; }

  // 0 near the ground, 1 at cloud height: up there the wave over the land below is wider and faster, so it can be seen.
  function aloft() { return interior ? smooth(45, 600, flight.pos.y - groundY(flight.pos.x, flight.pos.z)) : 0; }

  // `again`: on the same spot as the last blast, whose dust is still in the air; only the stones start over.
  function seedGround(tier, again = false) {
    if (again) { seedRocks(tier); return; }
    const ox = flight.pos.x, oz = flight.pos.z;
    E.origin.set(ox, groundY(ox, oz), oz);
    place = interior;
    ground.position.copy(E.origin);
    const a = dPos.array;
    for (let i = 0; i < DN; i++) {
      const close = i < DN * 0.3, an = Math.random() * 6.283, r = close ? 1 + Math.sqrt(Math.random()) * 15 : 8 + Math.sqrt(Math.random()) * (REACH - 8);
      const x = Math.cos(an) * r, z = Math.sin(an) * r;
      a[i * 3] = x; a[i * 3 + 1] = groundY(ox + x, oz + z) - E.origin.y; a[i * 3 + 2] = z;
    }
    dPos.needsUpdate = true;
    const th = interior.theme;
    dU.uDust.value.set(th.ground).lerp(v2c.set(th.horizon), 0.4).lerp(v2c.set('#d8cdb8'), 0.4);
    rockMat.color.set(th.ground).lerp(v2c.set('#9a9088'), 0.35);
    seedRocks(tier);
  }
  function seedRocks(tier) {
    rock.forEach((k, i) => {
      const an = Math.random() * 6.283, r = 1.8 + Math.random() * 11;
      k.x = Math.cos(an) * r; k.z = Math.sin(an) * r; k.base = groundY(E.origin.x + k.x, E.origin.z + k.z) - E.origin.y; k.y = k.base;
      k.size = (0.05 + Math.random() ** 3 * 0.27) * (0.7 + tier * 0.6); k.delay = Math.random() * 0.55 + r * 0.02; k.high = (0.8 + Math.random() * 4.2) * (0.5 + tier);
      k.vx = k.vy = k.vz = 0; k.live = i < RN * (0.4 + tier * 0.6) ? 1 : 0; k.flung = false;
    });
  }
  const v2c = new T.Color();

  function setColors(a, b) { color.a.set(a); color.b.set(b); }

  // The blast: one place where the form's strength becomes waves, light, shake and flash.
  function release(fx, k = 1) {
    const tier = fx.tier, inSpace = !interior, speed = (inSpace ? 70 : 46) + tier * (inSpace ? 130 : 62);
    E.blast = 0; E.ring = 0; E.ringK = (0.45 + tier * 0.8) * (fx.calm > 0.6 ? 0.7 : 1) * k;
    E.flash = settings.flash ? (0.34 + tier * 0.4) * k : 0;
    E.shake = Math.max(E.shake, fx.shake * k); E.beam = (0.35 + tier * 0.75) * k; E.zoom = (0.4 + tier * 0.6) * k; E.glow = k;
    dU.uV.value = speed;
    wave(speed * (interior ? 1 + aloft() * 2.2 : 1), (0.55 + tier * 0.6) * k, 2.2 + tier * 1.9, true);
    if (p) p.extra = fx.waves - 1;
    if (tier > 0.4 && interior) E.push = 0.01;
    if (inSpace) {
      let best = null, bd = Infinity;
      for (const pl of solar.planets) { const d = pl.pos.distanceTo(flight.pos) / pl.radius; if (d < bd) { bd = d; best = pl; } }
      if (bd < 7) { rip.t = 0; rip.planet = best; rip.k = (0.35 + tier * 0.85) * smooth(7, 2.5, bd) * k; }
    }
    for (const r of rock) if (r.live) { const d = Math.hypot(r.x, r.z) || 1, f = rnd(9, 22) * (0.5 + tier) * k; r.vx = (r.x / d) * f; r.vz = (r.z / d) * f; r.vy = rnd(3, 11) * (0.5 + tier * 0.7) * k; r.flung = true; }
  }

  // ---- charging by hand ------------------------------------------------------------------------
  const CHARGE = 3.2; // seconds from nothing to full
  function take(steady) {
    const h = hand, fx = h.fx = chargeFx(fxNow.id);
    const near = place === interior && E.active > 0 && Math.hypot(flight.pos.x - E.origin.x, flight.pos.z - E.origin.z) < 5;
    Object.assign(h, { on: true, after: 0, pulse: 0.2, echo: 0, full: false });
    if (hello.k > 0) { Object.assign(h, { turn: 1, framed: true, shot: hello.k }); cam.off = false; hello.on = false; hello.k = 0; }
    else if (E.camW === 0) Object.assign(h, { turn: 0, framed: false });
    E.tier = fx.tier; E.calm = fx.calm; E.implode = 0;
    E.near = nearness();
    setColors(...nowColors);
    if (interior) seedGround(fx.tier, near); else E.origin.copy(flight.pos);
    audio.gather(fxNow.id, { ground: E.near, tier: fx.tier });
  }
  // `quiet`: the character is needed elsewhere, so the energy fades instead of bursting.
  function letGo(quiet) {
    const h = hand, k = smooth(0.1, 1, h.level);
    Object.assign(h, { on: false, after: quiet ? 9 : 0, full: false, out: 0 });
    if (quiet || h.level < 0.12) { audio.letGo(0); on('ease', fxNow.id); return; }
    h.out = k;
    release(h.fx, 0.25 + k * 0.75);
    h.echo = k > 0.8 ? 0.34 : 0;
    saiyan.burst(0.3 + k * 0.7);
    audio.letGo(k, { ground: E.near, tier: h.fx.tier });
    on('unleash', fxNow.id);
  }
  function handle(dt, want, steady, able) {
    const h = hand;
    if (h.on && (p || !want || !able)) letGo(!!p || !able);
    else if (!h.on && want && able && !p) take(steady);
    if (!steady) h.framed = false;
    else if (h.on && !h.framed) { if (E.camW === 0) frameShot(h.fx.cam); h.framed = true; }
    if (h.on) {
      h.level = Math.min(1, h.level + dt / CHARGE);
      // leaving the spot leaves its cracks and stones behind; stopping somewhere new wakes the ground there
      if (interior && E.near < 0.05 && steady && flight.speed < 2 && strayed() > 14) seedGround(h.fx.tier);
      if (!h.full && h.level === 1) { h.full = true; on('full', fxNow.id); }
      // pulses run outwards, faster and stronger as the level climbs
      if (h.level > 0.2 && (h.pulse -= dt) <= 0) {
        h.pulse = (0.85 - h.level * 0.45) * (1 + h.fx.calm * 0.7);
        wave((interior ? 24 : 38) * (0.7 + h.fx.tier), 0.1 + h.level * 0.3 * h.fx.tier, 0.95, !interior);
        E.shake = Math.max(E.shake, h.fx.shake * 0.28 * h.level);
      }
      audio.strength(h.level);
    } else {
      h.after += dt;
      h.level = damp(h.level, 0, dt, h.out ? 0.28 : 0.5);
      if (h.level < 0.004) h.level = 0;
      if (h.echo > 0 && (h.echo -= dt) <= 0) wave(dU.uV.value * 0.8 * (interior ? 1 + aloft() * 2.2 : 1), 0.4 + h.fx.tier * 0.35, 2 + h.fx.tier * 1.4, true);
    }
    const braced = !p && steady && (h.on || h.after < 0.35 + h.out * 0.5);
    h.grip = damp(h.grip, braced ? 1 : 0, dt, braced ? 0.12 : 0.22);
    // the camera comes round to the front only for a real charge, stays for the blast, then returns
    const shot = settings.cinema && steady && !p && !cam.off && (h.on || h.after < 0.5 + h.out * 0.9);
    h.shot = shot ? (h.on ? Math.max(h.shot, smooth(0.1, 0.55, h.level)) : h.shot) : damp(h.shot, 0, dt, 0.3);
    if (hello.k > 0) meeting(dt, steady);
  }
  function meeting(dt, steady) {
    const o = hello;
    o.t += dt;
    const touched = !steady || p || Math.abs(wrapAngle(flight.aimYaw - o.yaw)) > 0.02;
    if (o.on && (touched || o.t > o.until)) { o.on = false; o.fast = touched; }
    if (o.on) return;
    o.k = Math.max(0, o.k - dt / (o.fast ? 0.7 : 1.9));
    if (!settings.cinema) o.k = E.camW = 0; // a cut instead of a sweep when motion is reduced
  }
  const strayed = () => Math.hypot(flight.pos.x - E.origin.x, flight.pos.z - E.origin.z);

  const api = {
    group,
    get running() { return !!p; },
    // Movement is handed over during build, surge and the first beat of the reveal.
    get locked() { return !!p && p.cinema && !p.free; },
    get stage() { return p ? (p.t < p.fx.time.build ? 'build' : p.t < p.moment ? 'surge' : p.t < p.moment + p.fx.time.reveal ? 'reveal' : 'settle') : 'idle'; },
    get progress() { return p ? clamp(p.t / p.total, 0, 1) : 0; },
    get changed() { return !!p && p.changed; },
    get charging() { return hand.on; },
    get gathered() { return hand.level; }, // 0..1, what the charge-up button shows
    get target() { return p ? p.id : null; },
    get slow() { return p && p.cinema && p.t >= p.moment && settings.cinema ? 1 - p.fx.slow * (1 - smooth(0.12, 0.75, p.t - p.moment)) : 1; },
    // 0..1 while the character should hold the power-up pose
    hold: 0, poses, lift: 0, fx: () => fxNow, env: E, rich,

    // free: running along with the camera left alone (autopilot, planet entry, overview)
    start(id, profile, { free = false } = {}) {
      const carry = p && !p.changed ? Math.min(p.t / p.moment, 0.5) : hand.on ? hand.level * 0.5 : 0; // energy already gathered counts
      if (p && p.changed) finish();
      const fx = formFx(id), cinema = settings.cinema && !free && fx.tier > 0;
      const pace = cinema || fx.tier === 0 ? 1 : 0.5;
      const time = {}; for (const k in fx.time) time[k] = fx.time[k] * pace;
      const moment = time.build + time.surge;
      p = { id, profile, fx: { ...fx, time }, cinema, free: !cinema, changed: false, t: carry * moment, moment, total: moment + time.reveal + time.settle, pulse: 0, extra: 0, gone: 0 };
      E.tier = fx.tier; E.calm = fx.calm; E.implode = fx.implode || 0;
      E.near = nearness();
      setColors(profile.aura.color, profile.aura.color2);
      if (interior) seedGround(fx.tier); else E.origin.copy(flight.pos);
      p.open = cinema ? hello.k : 0; hello.on = false; hello.k = 0; // the opening shot flows straight into this one
      if (cinema) frameShot(p.fx.cam);
      if (fx.tier > 0) audio.charge(id, moment - p.t, { ground: E.near, tier: fx.tier }); else audio.powerDown();
      on('start', id);
    },
    // Before the change this returns to the previous form; afterwards it only hands back control.
    cancel() {
      if (!p) return false;
      if (p.changed) { p.free = true; p.t = Math.max(p.t, p.moment + p.fx.time.reveal); return true; }
      const id = p.id;
      p = null;
      audio.cancel();
      setColors(...nowColors);
      on('cancel', id);
      return true;
    },
    // Another action needs the character now (travel, leaving a planet): complete the change at once.
    settleNow() { if (!p) return; if (!p.changed) { p.t = p.moment; change(); } finish(); },
    pulse(profile) { setColors(profile.aura.color, profile.aura.color2); wave(28, 0.35, 1.1, true); E.glow = Math.max(E.glow, 0.5); if (interior) E.origin.set(flight.pos.x, groundY(flight.pos.x, flight.pos.z), flight.pos.z); else E.origin.copy(flight.pos); audio.pulse(); },
    settled(id, profile) { fxNow = { ...formFx(id), id }; nowColors = [profile.aura.color, profile.aura.color2]; if (!p) setColors(...nowColors); },
    // Shaders for everything above, made ready before the first transformation instead of during it.
    compile: () => { quad.material = passes.flat; return renderer.compileAsync(postScene, postCam); },
    // Start on the character's face and stay there for `seconds`; calling it again while it lasts changes how long.
    meet(seconds, first = false) {
      if (first) Object.assign(hello, { on: true, k: 1, t: 0, yaw: flight.aimYaw });
      if (hello.on) hello.until = hello.t + seconds;
    },
    strain() { strained = true; },
    unstrain() { strained = false; },

    enter(it) { interior = it; if (place !== it) clear(); },
    // On a round world the ground moves instead of the character, so effects left behind move with it.
    shift(d) { if (E.active > 0) { E.origin.add(d); ground.position.copy(E.origin); } },

    /* Once per frame, before flight. dt is real time; the caller scales world time by `slow`.
       input.charge: the charge-up button is held; steady: hovering under the visitor's own control; able: charging is possible at all */
    advance(dt, input, steady, able) {
      shared.uTime.value += dt;
      handle(dt, !!input.charge, steady, able);
      if (p) {
        const before = p.t;
        p.t += dt;
        if (before < p.fx.time.build && p.t >= p.fx.time.build) on('surge', p.id);
        if (!p.changed && p.t >= p.moment) { change(); }
        if (p.changed) {
          const wants = input.thrust > 0.1 || input.brake > 0.1 || Math.abs(input.climb) > 0.1 || Math.abs(input.turn) > 0.1;
          if (!p.free && (p.t > p.moment + p.fx.time.reveal || (wants && p.t > p.moment + 0.4))) { p.free = true; p.t = Math.max(p.t, p.moment + p.fx.time.reveal); on('control', p.id); }
          if (p.extra > 0 && p.t > p.moment + 0.42 * (p.fx.waves - p.extra)) { p.extra--; wave(dU.uV.value * 0.85 * (interior ? 1 + aloft() * 2.2 : 1), 0.5 + p.fx.tier * 0.4, 2 + p.fx.tier * 1.6, true); E.shake = Math.max(E.shake, p.fx.shake * 0.7); if (settings.flash) E.flash = Math.max(E.flash, 0.16); }
          if (p.t >= p.total) finish();
        }
      }
      const fx = p ? p.fx : null, going = p && !p.changed;
      const build = going ? smooth(0, fx.time.build, p.t) : 0, rise = going ? smooth(fx.time.build * 0.8, p.moment, p.t) : 0;
      // forms that implode go quiet and dark just before the change
      const hush = going && (fx.implode || fx.calm > 0.9) ? smooth(p.moment - 0.42, p.moment - 0.05, p.t) : 0;
      const charge = (build * 0.35 + rise * 0.65) * (1 - hush * 0.75);
      const own = !p && hand.on ? hand : null, peak = own ? smooth(0.35, 1, own.level) : 0; // charging by hand
      E.charge = going ? charge : own ? damp(E.charge, own.level, dt, 0.08) : damp(E.charge, 0, dt, 0.22);
      E.rise = rise;
      if (going || own) { E.active = 1; if (!interior) E.origin.copy(flight.pos); }
      E.near = damp(E.near, interior ? nearness() * (own ? 1 - smooth(4, 14, strayed()) : 1) : 0, dt, 0.4);

      // energy pulses while the surge climbs
      if (going && fx.tier > 0 && p.t > fx.time.build && (p.pulse -= dt) <= 0) {
        p.pulse = (0.52 - rise * 0.24) * (1 + fx.calm * 0.7);
        wave((interior ? 24 : 38) * (0.7 + fx.tier), 0.16 + rise * 0.3 * fx.tier, 0.95, !interior);
        E.shake = Math.max(E.shake, fx.shake * 0.3 * rise);
      }
      let live = 0;
      for (const x of waves) { if (x.t < 0) continue; x.t += dt; if (x.t >= x.life) x.t = -1; else live = 1; }

      // decays
      E.crack = going && interior ? smooth(0.12, 0.9, charge) * fx.tier * E.near : own && interior ? damp(E.crack, peak * own.fx.tier * E.near, dt, 0.2) : damp(E.crack, 0, dt, 1.1);
      E.dim = damp(E.dim, going ? (0.16 + fx.tier * 0.34) * rise + hush * 0.22 : own ? (0.12 + own.fx.tier * 0.22) * peak : 0, dt, going || own ? 0.2 : 0.9);
      E.glow = Math.max(0, E.glow - dt * 0.42);
      E.beam = Math.max(0, E.beam - dt * 0.75);
      E.zoom = Math.max(0, E.zoom - dt * 1.7);
      E.flash = Math.max(0, E.flash - dt * (1.3 + E.flash * 2));
      E.shake = damp(E.shake, going ? fx.shake * rise * 0.55 * (1 - hush) : own ? own.fx.shake * peak * 0.3 : 0, dt, going && fx.shake * rise * 0.55 > E.shake ? 0.15 : 0.42);
      E.figure = going ? charge : damp(E.figure, own ? own.level * 0.85 : 0, dt, own ? 0.1 : 0.35);
      if (E.blast >= 0) { E.blast += dt; if (E.blast > 5.5) E.blast = -1; }
      if (E.ring >= 0) { E.ring += dt; if (E.ring > 1.5) E.ring = -1; }
      if (E.push > 0) { E.push += dt; if (E.push > 9) E.push = 0; }
      if (rip.t >= 0) { rip.t += dt; if (rip.t > 6) rip.t = -1; }
      E.active = p || live || E.blast >= 0 || E.crack > 0.01 || E.glow > 0 || E.charge > 0.01 ? 1 : 0;

      // pose weights: the character is held while energy builds, then released into the form's stance
      const hold = p ? (p.changed ? 1 - smooth(p.moment + fx.time.reveal * 0.7, p.moment + fx.time.reveal + 0.35, p.t) : smooth(0, 0.35, p.t + 0.02)) : 0;
      api.hold = p && p.cinema ? hold : hold * 0.6;
      for (const k in poses) poses[k] = 0;
      if (!p && hand.grip > 0.01) {
        const [a, b, c] = hand.fx.pose, to = smooth(0.5, 0.85, hand.level);
        api.hold = hand.grip;
        if (hand.on) { poses[a] = (1 - to) * hand.grip; poses[b] = (poses[b] || 0) + to * hand.grip; } else poses[hand.out ? c : a] = hand.grip;
      }
      if (p) {
        const [a, b, c] = fx.pose, to = going ? smooth(fx.time.build * 0.85, fx.time.build + 0.35, p.t) : 1;
        if (going) { poses[a] = (poses[a] || 0) + (1 - to) * api.hold; poses[b] = (poses[b] || 0) + to * api.hold; } else poses[c] = api.hold;
      }
      api.lift = damp(api.lift, p && p.cinema && hold > 0.5 && fx.tier > 0 ? 0.55 + fx.tier * 0.5 : own && hand.grip > 0.5 ? (0.3 + own.fx.tier * 0.4) * own.level : 0, dt, going || own ? 0.7 : 0.5);
      audio.follow();
    },

    // What the aura and rig should show this frame.
    look(lightning) {
      const going = p && !p.changed, own = !p && hand.level > 0 ? hand : null;
      return {
        charge: E.charge * (0.5 + E.tier * 0.8), gather: going ? 0.45 * (1 - (E.rise || 0)) : own && own.on ? 0.4 * (1 - smooth(0.1, 0.6, own.level)) : 0, shape: going && p.t > p.fx.time.build * 0.4 ? p.fx : own && own.level > 0.03 ? own.fx : null,
        swell: own ? own.level : 0, greet: hello.k, glance: hello.k > 0 ? view.az * 0.8 * smooth(0.5, 1, hello.k) : 0, // a smile and eye contact in the opening shot
        preview: going ? smooth(0.25, 1, E.charge) * (settings.flash ? 0.55 + 0.45 * Math.sin(shared.uTime.value * (13 + E.charge * 16)) : 0.6) : 0,
        arcs: Math.max(lightning, going ? p.fx.arcs * smooth(0.3, 0.9, E.charge) * 1.5 : 0, p && p.changed ? p.fx.arcs * 1.3 : 0, own ? smooth(0.55, 1, own.level) * own.fx.arcs : 0),
        tremble: going ? E.charge * p.fx.shake * settings.shake : own && own.on ? own.level * own.fx.shake * settings.shake * 0.7 : 0, density: rich() ? 1 : 0.5, gentle: !settings.flash,
      };
    },

    /* After the chase camera has placed the camera: blend toward the cinematic shot. */
    shoot(dt) {
      const want = p && p.cinema && !cam.off ? (p.changed ? 1 - smooth(p.moment + p.fx.time.reveal, p.total, p.t) : Math.max(p.open, smooth(0, Math.min(1.1, p.moment * 0.7), p.t))) : 0;
      const own = !p && hand.shot > 0.002 ? hand : null;
      const open = !p && !own && hello.k > 0 ? hello : null, before = E.camW;
      if (own || open) cam.last = own || open;
      E.camW = p ? want : own ? own.shot : open ? smooth(0, 1, open.k) : damp(E.camW, 0, dt, 0.25);
      if (E.camW < 0.002) E.camW = 0;
      const k = settings.shake * (p && !p.cinema ? 0.6 : 1) * E.shake;
      if (E.camW > 0) {
        const fx = p ? p.fx : own ? own.fx : fxNow, c = (p || cam.last).fx.cam, t = p ? p.t : 1e3, mo = p ? p.moment : 0;
        if (p) cam.last = p;
        const turn = open ? smooth(0, 7, open.t) : own ? (own.turn = damp(own.turn, own.on ? smooth(0, 1, own.level) : 1, dt, 0.3)) : smooth(0, mo, t), after = open ? 0 : own ? (own.on ? 0 : own.after) : t - mo;
        const ease = before > 0.02 ? 1 - Math.exp(-dt / 0.13) : 1, to = cam.side * (c.from + (c.to - c.from) * turn - 0.16 * smooth(0, 1.6, after));
        view.az += wrapAngle(to - view.az) * ease;
        view.up += ((cam.last === hello ? 0.74 : 0.22) - view.up) * ease;
        look.copy(flight.pos); look.y += api.lift + view.up;
        const az = flight.yaw + view.az;
        const wide = p && p.changed ? Math.exp(-after * 5.5) * (0.6 + fx.tier * 1.6) : own && !own.on ? Math.exp(-after * 4) * (0.4 + fx.tier) * own.out : 0; // the blast throws the camera back for a beat
        const dist = (own || open ? c.dist[0] + (c.dist[1] - c.dist[0]) * turn : t < fx.time.build ? c.dist[0] + (c.dist[1] - c.dist[0]) * smooth(0, fx.time.build, t) : t < mo ? c.dist[1] + Math.sin(turn * 3.14) * 0.3 + fx.tier * 0.9 * smooth(fx.time.build, mo, t) : c.dist[2] + 0.35 * smooth(0, 1.6, after)) + wide;
        view.high += (c.high + 0.12 * smooth(0, 0.8, after) - view.high) * ease;
        const high = view.high;
        // chase camera in polar form around the character, so blending swings around instead of cutting through
        v.copy(camera.position).sub(look);
        const r0 = v.length() || 1, el0 = Math.asin(clamp(v.y / r0, -1, 1)), az0 = Math.atan2(v.x, v.z), b = E.camW;
        const azb = az0 + wrapAngle(az - az0) * b, elb = el0 + (high - el0) * b; let r = r0 + (dist - r0) * b;
        eye.set(Math.sin(azb) * Math.cos(elb), Math.sin(elb), Math.cos(azb) * Math.cos(elb));
        const free = obstruct(look, eye, r);
        E.dist = free < r ? damp(Math.min(E.dist, r), Math.max(free * 0.94, 1.7), dt, 0.06) : damp(E.dist, r, dt, 0.18);
        r = b > 0.98 || free < r ? E.dist + (r - E.dist) * (1 - b) : r;
        camera.position.copy(look).addScaledVector(eye, Math.max(Math.min(r, Math.max(free, 1.7)), 1.7));
        if (interior) camera.position.y = Math.max(camera.position.y, groundY(camera.position.x, camera.position.z) + 0.35);
        m.lookAt(camera.position, look, UP);
        q.setFromRotationMatrix(m);
        camera.quaternion.slerp(q, smooth(0, 0.55, b));
        const push = p && p.changed ? -7 * Math.exp(-after * 2.2) : open ? -45 : -6 * turn;
        camera.fov += (50 + push * 0.4 - camera.fov) * b;
        camera.updateProjectionMatrix();
      } else E.dist = camera.position.distanceTo(flight.pos);
      if (k > 0.004) {
        const s = shared.uTime.value * 34, a = k * 0.11 * Math.min(1.6, camera.position.distanceTo(flight.pos) / 5);
        v.set(Math.sin(s) + Math.sin(s * 1.73 + 1), Math.sin(s * 1.31 + 2) + Math.sin(s * 2.1), 0).multiplyScalar(a * 0.5).applyQuaternion(camera.quaternion);
        camera.position.add(v);
        camera.quaternion.multiply(q.setFromAxisAngle(w.set(0, 0, 1), Math.sin(s * 0.9 + 0.7) * k * 0.012));
      }
    },

    /* Push the state into the world: shared surface uniforms, meshes, sky. */
    paint(dt, auraPower, hidden) {
      const px = renderer.domElement.height, lit = fxNow.light, fx = p ? p.fx : fxNow, good = rich();
      const body = v.copy(flight.pos); body.y += api.lift;
      // aura light on nearby surfaces
      const work = building(), steady = (work ? Math.max(lit, E.charge * work.light) : lit) * clamp(auraPower, 0, 1.6);
      surge.uSgOn.value = interior && !hidden && (steady > 0.01 || E.active) ? 1 : 0;
      surge.uSgTime.value = shared.uTime.value;
      surge.uSgO.value.copy(E.active ? E.origin : body); if (interior && !E.active) surge.uSgO.value.y = Math.max(groundY(body.x, body.z), body.y - 6);
      surge.uSgC.value.copy(color.a);
      surge.uSgLight.value = steady * 0.55 + E.charge * E.tier * 1.1 + E.glow * (0.7 + E.tier * 1.5);
      surge.uSgReach.value = 7 + E.charge * (8 + E.tier * 16) + E.glow * (14 + E.tier * 50);
      surge.uSgCharge.value = E.charge * (0.45 + E.tier * 0.75);
      surge.uSgCrack.value = E.crack * (settings.flash ? 1 : 0.6); surge.uSgCrackR.value = 3 + E.tier * 15 * smooth(0, 1, Math.max(E.charge, E.blast >= 0 ? 1 : 0)) + (E.blast >= 0 ? E.tier * 9 * smooth(0, 0.5, E.blast) : 0);
      surge.uSgDim.value = E.dim; surge.uSgThin.value = 1 / (1 + aloft() * 7);
      for (let i = 0; i < WAVES; i++) { surge.uSgR.value[i] = waves[i].t < 0 ? 0 : radius(waves[i]); surge.uSgA.value[i] = fade(waves[i]) * (settings.flash ? 1 : 0.55); }

      group.visible = !hidden;
      // wavefronts you can see in the air
      let n = 0;
      for (const x of waves) {
        if (x.t < 0 || !x.shell || n >= shells.length) continue;
        const s = shells[n++], r = radius(x);
        s.visible = true; s.position.copy(interior ? E.origin : body); if (interior) s.position.y = body.y - Math.min(4, r * 0.1);
        s.scale.setScalar(Math.max(r, 0.01)); s.material.uniforms.uK.value = fade(x) * (interior ? 0.55 : 0.95) * smooth(0, 4, r);
      }
      for (; n < shells.length; n++) shells[n].visible = false;

      figure.visible = E.figure > 0.01;
      if (figure.visible) {
        const u = figure.material.uniforms, grounded = interior && E.near > 0.5;
        figure.position.copy(body); figure.position.y = grounded ? groundY(body.x, body.z) + 0.14 : body.y - 1.15;
        figure.scale.setScalar(3.2 + E.tier * 5.5); u.uK.value = E.figure * (0.42 + E.tier * 0.4); u.uDraw.value = smooth(0, 0.8, E.figure) * 1.1; u.uIn.value = E.implode || E.calm > 0.9 ? 1 : 0; u.uCalm.value = E.calm; u.uFlow.value += dt * (0.5 + E.charge * 1.5) * (1 - E.calm * 0.55);
      }
      beam.visible = E.beam > 0.01;
      if (beam.visible) { const g = 1 + (1 - Math.min(1, E.beam)) * 1.4; beam.position.copy(body); beam.position.y -= interior ? 1.6 : 30; beam.scale.set(g, interior ? 170 : 60, g); beam.material.uniforms.uK.value = E.beam * (0.55 - E.calm * 0.27) * (settings.flash ? 1 : 0.5); beam.material.uniforms.uFlow.value += dt * 9; }

      const since = E.blast;
      stream.visible = (E.charge > 0.02 && work && work.tier > 0) || (since >= 0 && since < 2.6 && E.tier > 0);
      if (stream.visible) {
        stream.position.copy(body); gU.uIn.value = Math.min(1, E.charge * 1.6); gU.uOut.value = work ? -1 : since; gU.uFlow.value += dt * (0.45 + E.charge * 1.1); gU.uPx.value = px;
        gU.uReach.value = work ? (interior ? 9 : 18) * (0.7 + E.tier) : (interior ? 12 : 34) * (0.6 + E.tier); gU.uAmt.value = interior ? 0.75 : 1.15; gGeo.setDrawRange(0, good ? GN : GN >> 1);
      }

      const storm = p ? p.fx.arcs * (p.changed ? 1 - smooth(0.4, 1.3, p.t - p.moment) : smooth(0.35, 0.8, E.charge)) : 0;
      bolts.mesh.visible = storm > 0.05 && boltClock < 0.12;
      if (storm > 0.05 && (boltClock -= dt) <= 0) {
        boltClock = settings.flash ? rnd(0.05, 0.28 - storm * 0.1) : 0.7;
        for (let i = 0; i < bolts.count; i++) {
          if (Math.random() > storm * 0.42) { bolts.hide(i); continue; }
          const a = Math.random() * 6.28, r = rnd(5, 26), x = body.x + Math.cos(a) * r, z = body.z + Math.sin(a) * r;
          if (interior && body.y - groundY(x, z) < 130) bolts.set(i, x + rnd(-14, 14), body.y + 70, z + rnd(-14, 14), x, groundY(x, z), z, 4.2);
          else bolts.set(i, body.x, body.y, body.z, x, body.y + rnd(-14, 14), z, 2.2);
        }
        bolts.commit();
        bolts.uniforms.uPower.value = settings.flash ? 1 : 0.4; bolts.uniforms.uWidth.value = interior ? 0.14 : 0.1;
      }

      // surface effects: only with ground close by
      ground.visible = !!interior && place === interior && E.near > 0.03 && E.active > 0 && E.tier > 0;
      if (ground.visible) {
        dU.uCharge.value = work ? E.charge * (0.5 + E.tier * 0.6) * E.near : 0; dU.uT.value = since; dU.uK.value = (0.6 + E.tier * 0.7) * E.near; dU.uLit.value = E.charge + E.glow; dU.uPx.value = px; dU.uFlow.value += dt * 0.9;
        dGeo.setDrawRange(0, good ? DN : DN >> 1);
        moveRocks(dt);
      }

      // sky: clouds part, light answers
      const sky = interior && interior.scene.userData.sky;
      if (sky) {
        const big = smooth(0.4, 0.75, E.tier);
        sky.uPush.value = E.push > 0 ? Math.min(6, E.push * (1.1 + E.tier)) : 0; sky.uPushK.value = E.push > 0 ? big * (1 - smooth(5.5, 9, E.push)) : 0;
        sky.uFlareC.value.set(color.a.r, color.a.g, color.a.b); sky.uFlare.value = (E.charge * (p ? 0.35 : 0.2) + E.glow * 0.75) * (0.25 + E.tier * 0.75) * (settings.flash ? 1 : 0.5); sky.uDark.value = E.dim;
      }
      ripple.visible = rip.t >= 0 && !interior;
      if (ripple.visible) { const u = ripple.material.uniforms; ripple.position.copy(rip.planet.pos); ripple.scale.setScalar(rip.planet.radius * 1.035); u.uDir.value.copy(flight.pos).sub(rip.planet.pos).normalize(); u.uAng.value = rip.t * 0.5; u.uK.value = rip.k * (1 - smooth(3, 6, rip.t)); }
    },

    /* After the scene is on screen. */
    screen(aspect, hidden) {
      const u = post.u, haze = Math.max(E.charge * 0.9 * E.tier, fxNow.haze && !p ? 0.28 : 0, E.glow * 0.5 * E.tier), vig = E.dim * 1.15 * (p ? 1 : 0.7);
      if (hidden || (haze < 0.01 && vig < 0.01 && E.flash < 0.004 && E.ring < 0)) return false;
      const warp = rich();
      if (!warp && vig < 0.01 && E.flash < 0.004) return false;
      v.copy(flight.pos).project(camera);
      if (v.z < 1) u.uC.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5);
      const far = Math.max(1.5, camera.position.distanceTo(flight.pos));
      u.uAspect.value = aspect; u.uTime.value = shared.uTime.value; u.uHaze.value = haze; u.uHazeR.value = clamp(2.1 / far, 0.16, 0.75);
      u.uR.value = E.ring >= 0 ? E.ring * 1.35 : 0; u.uRing.value = E.ring >= 0 ? E.ringK * (1 - smooth(0.5, 1.5, E.ring)) * smooth(0, 0.06, E.ring) : 0;
      u.uSplit.value = settings.flash ? E.zoom * 0.8 + E.charge * E.tier * 0.25 : 0; u.uZoom.value = E.zoom * settings.shake; u.uVig.value = Math.min(1, vig * 1.5); u.uFlash.value = E.flash;
      if (warp) grabFrame();
      quad.material = warp ? passes.warp : passes.flat;
      renderer.autoClear = false;
      renderer.render(postScene, postCam);
      return true;
    },
  };

  // Pick the side with room for the camera; with no room on either side, stay with the chase camera.
  function frameShot(c) {
    const room = [1, -1].map((s) => {
      look.copy(flight.pos); look.y += 0.4;
      let least = 9;
      for (const a of [c.from, (c.from + c.to) / 2, c.to]) { const az = flight.yaw + s * a; eye.set(Math.sin(az), 0, Math.cos(az)); least = Math.min(least, obstruct(look, eye, 7)); }
      return least;
    });
    cam.side = room[1] > room[0] + 1 ? -1 : 1;
    cam.off = Math.max(...room) < 2.4;
  }
  function change() {
    p.changed = true;
    on('change', p.id);
    if (p.fx.tier > 0) { release(p.fx); audio.burst(p.id, { ground: E.near, tier: p.fx.tier }); saiyan.burst(); }
    audio.hum(p.id);
  }
  function finish() { if (!p) return; const id = p.id; cam.last = p; p = null; on('done', id); }
  function clear() { // leaving a world: drop anything still in flight
    for (const x of waves) x.t = -1;
    Object.assign(E, { blast: -1, push: 0, crack: 0, glow: 0, ring: -1, beam: 0 });
    place = null;
  }
  function moveRocks(dt) {
    let any = false;
    const work = building(), lift = work ? E.charge : 0;
    for (let i = 0; i < RN; i++) {
      const k = rock[i];
      if (k.live > 0) {
        any = true;
        if (k.flung) { k.vy -= 21 * dt; k.x += k.vx * dt; k.y += k.vy * dt; k.z += k.vz * dt; if (k.y < k.base) { k.y = k.base; k.vx *= 0.3; k.vz *= 0.3; k.vy = 0; k.live = Math.max(0, k.live - dt * 1.6); } }
        else { const up = smooth(k.delay * 0.7, k.delay * 0.7 + 0.45, lift) * k.high * E.near, bob = Math.sin(shared.uTime.value * 2.4 + i) * 0.12 * Math.min(1, up); k.y = damp(k.y, k.base + up + bob - (up < 0.01 ? k.size : 0), dt, 0.18); if (!work && !p) k.live = Math.max(0, k.live - dt * 2); }
        k.spin += dt * (0.8 + lift * 3);
      }
      const clear = smooth(1.2, 5, v.set(k.x, k.y, k.z).add(ground.position).distanceTo(camera.position)); // never in the lens
      o3.position.set(k.x, k.y, k.z); o3.rotation.set(k.spin, i + k.spin * 0.6, 0); const s = Math.max(k.live > 0 ? k.size * k.live * clear : 0, 1e-4); o3.scale.set(s, s * (0.6 + (i % 5) * 0.12), s * (0.75 + (i % 3) * 0.2));
      o3.updateMatrix(); rocks.setMatrixAt(i, o3.matrix);
    }
    rocks.visible = any;
    rocks.instanceMatrix.needsUpdate = true;
  }
  return api;
}
