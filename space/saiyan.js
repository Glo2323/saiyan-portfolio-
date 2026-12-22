// The 3D Saiyan: same outfit, skin, curly hair and form profiles as the SVG avatar (CHARACTER_CONFIG),
// built as a small jointed rig so poses can blend between hover, flight, boost, braking and power-up.
import * as T from '../vendor/three.min.js';
import { createAura } from './aura.js';
import { formFx } from './forms.js';

const damp = (c, t, dt, s) => c + (t - c) * (1 - Math.exp(-dt / s));

// Joint angles: arms/legs [left, right]. Limbs hang down -Y, model faces +Z, negative x swings forward.
const POSES = {
  hover: { shX: [-0.12, -0.12], shZ: [0.34, 0.34], el: [-0.55, -0.55], hip: [-0.05, -0.55], hipZ: [0.07, 0.05], kn: [0.18, 1.05], head: 0 },
  fly: { shX: [0.28, 0.28], shZ: [0.24, 0.24], el: [-0.12, -0.12], hip: [0.08, -0.12], hipZ: [0.04, 0.04], kn: [0.1, 0.42], head: -0.45 },
  boost: { shX: [0.35, -2.95], shZ: [0.18, 0.06], el: [-0.1, -0.06], hip: [0.05, 0.02], hipZ: [0.03, 0.03], kn: [0.05, 0.14], head: -0.6 },
  brake: { shX: [-0.75, -0.75], shZ: [0.75, 0.75], el: [-0.5, -0.5], hip: [-0.6, -0.25], hipZ: [0.12, 0.12], kn: [0.75, 0.45], head: 0.1 },
  charge: { shX: [-0.1, -0.1], shZ: [0.62, 0.62], el: [-1.45, -1.45], hip: [-0.2, -0.2], hipZ: [0.24, 0.24], kn: [0.45, 0.45], head: 0.12 },
  // transformation stances
  roar: { shX: [0.32, 0.32], shZ: [0.78, 0.78], el: [-1.15, -1.15], hip: [-0.24, -0.24], hipZ: [0.34, 0.34], kn: [0.55, 0.55], head: -0.42 },
  release: { shX: [0.38, 0.38], shZ: [0.62, 0.62], el: [-0.42, -0.42], hip: [-0.04, -0.12], hipZ: [0.26, 0.26], kn: [0.14, 0.24], head: -0.08 },
  gather: { shX: [-0.62, -0.62], shZ: [-0.04, -0.04], el: [-1.5, -1.5], hip: [-0.1, -0.35], hipZ: [0.06, 0.06], kn: [0.2, 0.7], head: 0.3 },
  calm: { shX: [0.06, 0.06], shZ: [0.2, 0.2], el: [-0.16, -0.16], hip: [0, -0.16], hipZ: [0.05, 0.05], kn: [0.06, 0.34], head: 0.22 },
  open: { shX: [0.12, 0.12], shZ: [0.62, 0.62], el: [-0.24, -0.24], hip: [0.04, -0.3], hipZ: [0.06, 0.06], kn: [0.08, 0.62], head: -0.12 },
};

export function createSaiyan(config) {
  const root = new T.Group();      // world position + orientation
  const body = new T.Group();      // idle bob / pose offset
  root.add(body);

  const ramp = new T.DataTexture(new Uint8Array([95, 165, 225, 255]), 4, 1, T.RedFormat);
  ramp.minFilter = ramp.magFilter = T.NearestFilter;
  ramp.needsUpdate = true;
  const rim = { value: new T.Color('#eaf6ff') }, rimAmt = { value: 0.35 };
  const hairU = { uLift: { value: 0 }, uFlow: { value: 0 }, uTime: { value: 0 } };

  function toon(color, extra = {}, hair = false) {
    const m = new T.MeshToonMaterial({ color, gradientMap: ramp, ...extra });
    m.onBeforeCompile = (s) => {
      s.uniforms.uRim = rim;
      s.uniforms.uRimAmt = rimAmt;
      s.fragmentShader = 'uniform vec3 uRim; uniform float uRimAmt;\n' + s.fragmentShader.replace('#include <opaque_fragment>',
        'float rimK = pow(1. - max(dot(normalize(normal), normalize(vViewPosition)), 0.), 2.6); outgoingLight += uRim * rimK * uRimAmt;\n#include <opaque_fragment>');
      if (hair === 'lock') {
        Object.assign(s.uniforms, hairU, lockU);
        s.vertexShader = `attribute vec3 curl, outward; attribute vec4 lk; attribute float mane; uniform float uLift, uFlow, uTime, uLen, uUp, uThick, uMane, uDrift;
          vec3 strandAt(float t, vec3 dir, float len){
            vec3 p = curl + dir * len * t;
            if (mane > .5) p = curl + outward * vec3(.07, 0., .07) * sin(min(t * 2.2, 1.57)) * step(.001, len) + vec3(outward.x * .1, -len, -.16 * len) * t * (.55 + .45 * t) + vec3(0., .05, -.05) * sin(t * 3.14) * step(.001, len);
            float w = uTime * mix(5.5, 1.5, uDrift) + lk.w * 6.28 + t * 4.;
            p += vec3(sin(w), 0., cos(w * .8)) * t * t * (.008 + uDrift * .035 + uLift * .006) * step(.001, len) * (1. + mane * 1.6);
            p += vec3(0., -1.15, -.18) * uFlow * len * t * t * (mane > .5 ? .35 : .95); return p; }
` + s.vertexShader.replace('#include <beginnormal_vertex>', `
          float lkT = lk.z, crown = smoothstep(-.35, .55, outward.y);
          float lkLen = mane > .5 ? uMane * (.5 + .34 * lk.w) : uLen * (.6 + .75 * lk.w) * (.5 + .5 * crown) * (1. + uLift * .25);
          vec3 lkDir = normalize(mix(outward, vec3(outward.x * .75, 1., outward.z * .6 - .2), uUp * (.4 + .6 * crown)));
          vec3 lkP = strandAt(lkT, lkDir, lkLen), lkF = normalize(strandAt(lkT + .06, lkDir, lkLen) - strandAt(lkT - .06, lkDir, lkLen) + lkDir * 1e-4);
          vec3 lkA = normalize(cross(lkF, vec3(.31, .17, .93))), lkB = cross(lkF, lkA); vec3 lkN = lkA * lk.x + lkB * lk.y;
          float lkR = (mane > .5 ? .04 : .05 * (.75 + .5 * lk.w)) * uThick * pow(max(1. - lkT, 0.), mane > .5 ? .6 : .85) * (1. + .13 * sin(lkT * 24. + lk.w * 9. + atan(lk.y, lk.x))) * smoothstep(0., .03, lkLen);
          vec3 objectNormal = normalize(lkN + lkF * .25);`).replace('#include <begin_vertex>', 'vec3 transformed = lkP + lkN * lkR;');
      } else if (hair) {
        Object.assign(s.uniforms, hairU);
        s.vertexShader = 'attribute vec3 curl; uniform float uLift, uFlow, uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `
          vec3 transformed = position; vec3 local = position - curl;
          float top = smoothstep(-.02, .16, curl.y);
          transformed = curl + local * (1. + vec3(-.12, .75, -.12) * uLift * top);
          transformed.y += uLift * top * (.05 + curl.y * .75);
          transformed.xz += curl.xz * uLift * .12;
          transformed.y -= uFlow * .06 * top; transformed.z -= uFlow * (.05 + top * .05);
          transformed.x += sin(uTime * 5. + curl.y * 20.) * .004 * (uFlow + uLift);`);
      }
    };
    m.customProgramCacheKey = () => (hair ? `saiyan-hair-${hair}` : 'saiyan-toon');
    return m;
  }

  const c = config;
  const mat = {
    skin: toon(c.skinHighlight), jacket: toon(c.outfit.giHighlight), jacketDark: toon(c.outfit.gi), tee: toon('#232a35'), pants: toon('#20262f'),
    boot: toon('#465368'), white: toon('#eef2f8'), accent: new T.MeshBasicMaterial({ color: c.outfit.accent }), accentLight: new T.MeshBasicMaterial({ color: c.outfit.accentLight }),
    hair: toon(c.hair.base, {}, true), eye: new T.MeshBasicMaterial({ color: '#f4f5f8' }), iris: new T.MeshBasicMaterial({ color: c.eyeColor }), brow: toon(c.hair.shadow), mouth: new T.MeshBasicMaterial({ color: '#4b2415' }),
  };
  const add = (parent, geo, material, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) => {
    const m = new T.Mesh(geo, material);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.castShadow = true;
    parent.add(m);
    return m;
  };
  const ball = new T.SphereGeometry(1, 16, 12);
  const joint = (parent, x, y, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  const V = (pts) => pts.map(([x, y]) => new T.Vector2(x, y));

  // torso: dark tee under an open explorer jacket
  add(body, new T.LatheGeometry(V([[0, -0.08], [0.13, -0.06], [0.135, 0.06], [0.155, 0.25], [0.185, 0.42], [0.15, 0.53], [0.055, 0.58]]), 20), mat.tee, 0, 0, 0, 1, 1, 0.68);
  const gap = 0.62;
  const jacket = add(body, new T.LatheGeometry(V([[0.178, -0.13], [0.168, -0.02], [0.163, 0.08], [0.182, 0.24], [0.222, 0.4], [0.212, 0.49], [0.15, 0.555], [0.09, 0.59], [0.085, 0.64]]), 26, gap / 2, Math.PI * 2 - gap), mat.jacket, 0, 0, 0, 1, 1, 0.72);
  mat.jacket.side = T.DoubleSide;
  const seam = new T.CapsuleGeometry(0.0065, 0.5, 3, 6);
  add(body, seam, mat.accent, 0, 0.24, -0.137).rotation.x = -0.08; // spine piping
  add(body, new T.TorusGeometry(0.056, 0.0075, 6, 28), mat.accentLight, 0, 0.37, -0.166).rotation.x = 0.03;
  add(body, new T.CircleGeometry(0.024, 6), mat.accent, 0, 0.37, -0.172).rotation.y = Math.PI;
  for (const s of [-1, 1]) {
    add(body, new T.CapsuleGeometry(0.0055, 0.42, 3, 6), mat.accent, s * 0.062, 0.2, 0.128).rotation.x = 0.06;
    add(body, ball, mat.jacket, s * 0.205, 0.465, 0, 0.074, 0.066, 0.074);
  }
  add(body, new T.TorusGeometry(0.128, 0.022, 8, 24), mat.jacketDark, 0, -0.055, 0, 1, 0.72, 1.2).rotation.x = Math.PI / 2;
  add(body, new T.BoxGeometry(0.055, 0.04, 0.02), mat.accentLight, 0, -0.055, 0.108);
  add(body, ball, mat.pants, 0, -0.11, 0, 0.142, 0.1, 0.105);
  add(body, new T.CylinderGeometry(0.048, 0.055, 0.13, 12), mat.skin, 0, 0.61, 0);

  // arms
  const arms = [-1, 1].map((s) => {
    const sh = joint(body, s * 0.222, 0.462);
    add(sh, new T.CapsuleGeometry(0.056, 0.2, 5, 12), mat.jacket, 0, -0.13);
    add(sh, new T.CapsuleGeometry(0.005, 0.16, 3, 6), mat.accent, s * 0.057, -0.13);
    const el = joint(sh, 0, -0.27);
    add(el, new T.CapsuleGeometry(0.047, 0.17, 5, 12), mat.jacket, 0, -0.1);
    add(el, new T.CylinderGeometry(0.052, 0.05, 0.045, 14), mat.jacketDark, 0, -0.205);
    add(el, new T.TorusGeometry(0.052, 0.006, 6, 18), mat.accent, 0, -0.21).rotation.x = Math.PI / 2;
    add(el, ball, mat.skin, 0, -0.272, 0.004, 0.044, 0.052, 0.05);
    add(el, ball, mat.skin, -s * 0.03, -0.265, 0.032, 0.016, 0.032, 0.018);
    return { sh, el, s };
  });

  // legs
  const legs = [-1, 1].map((s) => {
    const hip = joint(body, s * 0.076, -0.14);
    add(hip, new T.CapsuleGeometry(0.075, 0.27, 5, 12), mat.pants, 0, -0.17);
    const kn = joint(hip, 0, -0.37);
    add(kn, new T.CapsuleGeometry(0.058, 0.27, 5, 12), mat.pants, 0, -0.17);
    add(kn, new T.CapsuleGeometry(0.0045, 0.24, 3, 6), mat.accent, s * 0.058, -0.17);
    add(kn, new T.CylinderGeometry(0.058, 0.062, 0.08, 14), mat.boot, 0, -0.34);
    add(kn, ball, mat.boot, 0, -0.395, 0.035, 0.06, 0.042, 0.108);
    add(kn, new T.BoxGeometry(0.105, 0.018, 0.2), mat.white, 0, -0.428, 0.033);
    add(kn, new T.BoxGeometry(0.109, 0.006, 0.204), mat.accent, 0, -0.419, 0.033);
    return { hip, kn, s };
  });

  // head
  const neck = joint(body, 0, 0.66);
  const head = joint(neck, 0, 0.13);
  add(head, ball, mat.skin, 0, 0, 0, 0.108, 0.138, 0.118);
  add(head, ball, mat.skin, 0, -0.07, 0.022, 0.078, 0.072, 0.088);
  add(head, ball, mat.skin, 0, -0.022, 0.119, 0.014, 0.022, 0.016);
  add(head, new T.CapsuleGeometry(0.0045, 0.032, 3, 6), mat.mouth, 0, -0.078, 0.107).rotation.z = Math.PI / 2;
  const brows = [];
  for (const s of [-1, 1]) {
    add(head, ball, mat.skin, s * 0.108, -0.01, -0.004, 0.016, 0.03, 0.022);
    add(head, ball, mat.eye, s * 0.041, 0.006, 0.098, 0.023, 0.014, 0.012);
    add(head, ball, mat.iris, s * 0.04, 0.006, 0.106, 0.0115, 0.012, 0.007);
    const b = add(head, new T.CapsuleGeometry(0.0058, 0.036, 3, 6), mat.brow, s * 0.042, 0.034, 0.108);
    b.rotation.z = Math.PI / 2 - s * 0.12;
    brows.push({ b, s });
  }

  // hair: dense curls over the scalp, one merged mesh; form energy lifts them in the vertex shader
  const curls = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 230; i++) {
    const y = 1 - (i / 229) * 1.55, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * golden;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const hairline = z > 0.35 ? 0.5 : z > -0.1 ? 0.12 : -0.42;
    if (y < hairline) continue;
    const size = 0.026 + rnd() * 0.017, k = 1.07 + rnd() * 0.12;
    const p = new T.Vector3(x * 0.116 * k, y * 0.14 * k + 0.008, z * 0.126 * k - 0.006);
    const g = new T.IcosahedronGeometry(size, 1);
    g.scale(1, 0.9 + rnd() * 0.35, 1);
    g.translate(p.x, p.y, p.z);
    const n = g.attributes.position.count, at = new Float32Array(n * 3);
    for (let j = 0; j < n; j++) at.set([p.x, p.y, p.z], j * 3);
    g.setAttribute('curl', new T.BufferAttribute(at, 3));
    curls.push(g);
  }
  add(head, T.mergeGeometries(curls), mat.hair);

  // locks: energised strands that grow out of the same curls, so each form reshapes the hairstyle instead of replacing it.
  // The mane locks stay hidden except for Super Saiyan 3.
  const lockU = { uLen: { value: 0 }, uUp: { value: 0.3 }, uThick: { value: 1 }, uMane: { value: 0 }, uDrift: { value: 0 } };
  const locks = add(head, lockGeometry(), toon(c.hair.base, {}, 'lock'));
  locks.castShadow = false;
  locks.frustumCulled = false;
  locks.visible = false;
  let hairFx = formFx('base').hair, preview = 0;
  const hairBase = { color: new T.Color(), glow: new T.Color(), ahead: new T.Color('#fff') };

  const aura = createAura();
  root.add(aura.group);

  const cur = JSON.parse(JSON.stringify(POSES.hover));
  let burst = 0;

  function lockGeometry() {
    const RINGS = 6, SIDES = 6, pos = [], rootAt = [], outward = [], lk = [], mane = [], idx = [];
    const strand = (x, y, z, isMane) => {
      const start = lk.length / 4, r = rnd(), at = [x * 0.112, y * 0.135 + 0.008, z * 0.122 - 0.006];
      for (let i = 0; i <= RINGS; i++) for (let j = 0; j < SIDES; j++) {
        const a = (j / SIDES) * Math.PI * 2;
        pos.push(...at); rootAt.push(...at); outward.push(x, y, z); lk.push(Math.cos(a), Math.sin(a), i / RINGS, r); mane.push(isMane ? 1 : 0);
        if (i < RINGS) { const p = start + i * SIDES + j, q = start + i * SIDES + ((j + 1) % SIDES); idx.push(p, q, p + SIDES, q, q + SIDES, p + SIDES); }
      }
    };
    for (let i = 0; i < 52; i++) {
      const y = 0.99 - (i / 51) * 1.3, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * golden + 0.4, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (y < (z > 0.35 ? 0.55 : z > -0.1 ? 0.2 : -0.3)) continue;
      strand(x, y, z, false);
    }
    for (let i = 0; i < 54; i++) { const a = Math.PI * (1.02 + 0.96 * rnd()), y = 0.55 - rnd() * 1.0, r = Math.sqrt(1 - y * y); strand(Math.cos(a) * r, y, Math.sin(a) * r, true); }
    const g = new T.BufferGeometry(), attr = (name, data, n) => g.setAttribute(name, new T.BufferAttribute(new Float32Array(data), n));
    attr('position', pos, 3); attr('normal', outward, 3); attr('curl', rootAt, 3); attr('outward', outward, 3); attr('lk', lk, 4); attr('mane', mane, 1);
    g.setIndex(idx);
    return g;
  }

  return {
    root, aura,
    burst() { burst = 1; },
    // Show a form's colours arriving before the change, `k` 0..1.
    ahead(profile) { hairBase.ahead.set(profile.hair.base).lerp(new T.Color(profile.hair.highlight), 0.35); aura.tint(profile.aura.color, profile.aura.color2); },
    // Colours follow the same form profiles as the SVG avatar.
    applyForm(profile, id) {
      hairBase.color.set(profile.hair.base).lerp(new T.Color(profile.hair.highlight), 0.35);
      hairBase.glow.set(profile.hair.base).multiplyScalar(profile.aura.opacity > 0.2 ? 0.2 : 0.05);
      const fx = formFx(id);
      hairFx = fx.hair;
      aura.applyForm(profile, fx);
      mat.brow.color.set(profile.hair.shadow);
      mat.iris.color.set(profile.eye);
      rim.value.set(profile.aura.color);
    },
    // weights: { hover, fly, boost, brake, charge }, avatar: smoothed values from the existing avatar system
    update(dt, time, weights, s) {
      const total = Object.values(weights).reduce((a, b) => a + b, 0) || 1;
      const rate = 0.13;
      const mix = (key, i) => { let v = 0; for (const n in weights) { const p = POSES[n][key]; v += (i == null ? p : p[i]) * weights[n]; } return v / total; };
      for (const key of ['shX', 'shZ', 'el', 'hip', 'hipZ', 'kn']) for (const i of [0, 1]) cur[key][i] = damp(cur[key][i], mix(key, i), dt, rate);
      cur.head = damp(cur.head, mix('head'), dt, rate);
      const idle = s.still ? 0 : 1 - Math.min(1, s.speed * 1.5);
      const w = Math.sin(time * 1.7), w2 = Math.sin(time * 1.1 + 1);
      arms.forEach((a, i) => {
        a.sh.rotation.set(cur.shX[i] + w * 0.05 * idle, 0, a.s * (cur.shZ[i] + w2 * 0.05 * idle) + s.bank * 0.25);
        a.el.rotation.x = cur.el[i];
      });
      legs.forEach((l, i) => {
        l.hip.rotation.set(cur.hip[i] + w2 * 0.05 * idle + (1 - idle) * Math.sin(time * 6 + i * 2) * 0.02, 0, l.s * cur.hipZ[i] + s.bank * 0.12);
        l.kn.rotation.x = cur.kn[i] - w * 0.06 * idle;
      });
      neck.rotation.set(cur.head * 0.5, s.look * 0.5 + s.turn * 0.3, 0);
      head.rotation.set(cur.head * 0.5, s.look * 0.5, -s.bank * 0.2);
      body.position.y = 0.02 + w * 0.045 * idle;
      brows.forEach(({ b, s: side }) => { b.rotation.z = Math.PI / 2 - side * (0.12 + s.focus * 0.32); b.position.y = 0.034 - s.focus * 0.008; });

      hairU.uTime.value = time;
      hairU.uLift.value = s.hairLift;
      hairU.uFlow.value = s.hairFlow;

      // form hair: strands ease in and out, and flash the coming colour during the build-up
      const H = hairFx, k = lockU;
      for (const [u, v] of [[k.uLen, H.len], [k.uUp, H.up], [k.uThick, H.thick], [k.uMane, H.mane * 0.92], [k.uDrift, H.drift]]) u.value = damp(u.value, v, dt, 0.16);
      locks.visible = k.uLen.value > 0.004 || k.uMane.value > 0.01;
      brows.forEach(({ b }) => { b.visible = H.brow > 0.5; });
      preview = damp(preview, s.preview || 0, dt, 0.05);
      for (const m of [mat.hair, locks.material]) { m.color.copy(hairBase.color).lerp(hairBase.ahead, preview); m.emissive.copy(hairBase.glow).lerp(hairBase.ahead, preview * 0.7); }

      const shake = s.still ? 0 : (s.tremble || 0) * 0.016;
      body.position.x = Math.sin(time * 71) * shake; body.position.y += Math.sin(time * 83 + 1) * shake;

      burst = Math.max(0, burst - dt * 1.1);
      const power = aura.update(dt, time, { speed: s.speed, charge: s.charge, burst, gather: s.gather || 0, arcs: s.arcs || 0, shape: s.shape, still: s.still, density: s.density == null ? 1 : s.density, gentle: s.gentle || s.still, px: s.px || 700 });
      rimAmt.value = 0.3 + Math.min(1.2, power) * 0.6;
    },
  };
}
