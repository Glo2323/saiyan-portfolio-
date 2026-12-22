// The 3D pilot, modelled on Messi: two-strand twists with a middle part, black blazer over an open white collar. Colours and form
// profiles are shared with the SVG avatar (CHARACTER_CONFIG),
// built as a small jointed rig so poses can blend between hover, flight, boost, braking and power-up.
import * as T from '../vendor/three.min.js';
import { createAura } from './aura.js';
import { formFx } from './forms.js';
import { createHair } from './hair.js';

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

const BROW = 0.033;

export function createSaiyan(config, detail = 1) {
  const root = new T.Group();      // world position + orientation
  const body = new T.Group();      // idle bob / pose offset
  root.add(body);

  const ramp = new T.DataTexture(new Uint8Array([95, 165, 225, 255]), 4, 1, T.RedFormat);
  ramp.minFilter = ramp.magFilter = T.NearestFilter;
  ramp.needsUpdate = true;
  const rim = { value: new T.Color('#eaf6ff') }, rimAmt = { value: 0.35 };
  const hair = createHair({ skin: config.skinHighlight, detail });
  // hair is shaded smoothly; skin and clothes keep the flat cartoon steps
  const soft = new T.DataTexture(new Uint8Array(Array.from({ length: 32 }, (_, i) => 70 + 185 * Math.min(1, i / 27))), 32, 1, T.RedFormat);
  soft.minFilter = soft.magFilter = T.LinearFilter;
  soft.needsUpdate = true;

  function toon(color, extra = {}, shade = null) {
    const m = new T.MeshToonMaterial({ color, gradientMap: ramp, ...extra });
    m.onBeforeCompile = (s) => {
      s.uniforms.uRim = rim;
      s.uniforms.uRimAmt = rimAmt;
      // `centroid` keeps the rim from sparkling along triangle edges
      s.vertexShader = 'centroid varying float vFacing;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvFacing = abs(dot(normalize(transformedNormal), normalize(mvPosition.xyz)));');
      s.fragmentShader = 'centroid varying float vFacing; uniform vec3 uRim; uniform float uRimAmt;\n' + s.fragmentShader.replace('#include <opaque_fragment>',
        'float rimK = pow(clamp(1. - vFacing, 0., 1.), 2.6); outgoingLight += uRim * rimK * uRimAmt;\n#include <opaque_fragment>');
      if (shade) hair[shade](s);
    };
    m.customProgramCacheKey = () => `saiyan-${shade || 'toon'}`;
    return m;
  }

  const c = config;
  const mat = {
    skin: toon(c.skinHighlight), lip: toon(c.lip, { side: T.DoubleSide }), jacket: toon(c.outfit.giHighlight, { side: T.DoubleSide }), lapel: toon(c.outfit.lapel, { side: T.DoubleSide }), shirt: toon(c.outfit.shirt, { side: T.DoubleSide }),
    pants: toon(c.outfit.pants), boot: toon(c.outfit.bootsLight), sole: toon('#3a3d44'), accent: new T.MeshBasicMaterial({ color: c.outfit.accent }), accentLight: new T.MeshBasicMaterial({ color: c.outfit.accentLight }),
    hair: toon(c.hair.base, { gradientMap: soft }, 'shadeTwists'), scalp: toon(c.hair.base, { gradientMap: soft }, 'shadeScalp'), eye: new T.MeshBasicMaterial({ color: '#f1efee' }), iris: new T.MeshBasicMaterial({ color: c.eyeColor }), pupil: new T.MeshBasicMaterial({ color: '#0c0807' }), glint: new T.MeshBasicMaterial({ color: '#ffffff' }),
    brow: toon(c.hair.shadow), lash: new T.MeshBasicMaterial({ color: '#1d110c' }), shade: toon(c.skinTone), throat: toon(c.skinHighlight, { side: T.DoubleSide }), teeth: new T.MeshBasicMaterial({ color: '#f3eee6', side: T.DoubleSide }),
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

  // torso: white shirt, collar open, under a black blazer fastened at the waist
  add(body, new T.LatheGeometry(V([[0, -0.08], [0.13, -0.06], [0.135, 0.06], [0.155, 0.25], [0.185, 0.42], [0.15, 0.53], [0.086, 0.572]]), 24), mat.shirt, 0, 0, 0, 1, 1, 0.68);
  // [radius, height, half-angle of the front opening]
  const BLAZER = [[0.196, -0.2, 0.5], [0.186, -0.12, 0.26], [0.17, -0.02, 0.07], [0.168, 0.03, 0.05], [0.172, 0.1, 0.09], [0.186, 0.24, 0.19], [0.216, 0.39, 0.27], [0.21, 0.48, 0.32], [0.158, 0.55, 0.48], [0.11, 0.59, 0.8], [0.096, 0.628, 1.05]];
  const onBlazer = (y, turn, out = 0) => { // a point on the blazer, `turn` radians round from its front edge
    let i = 0; while (i < BLAZER.length - 2 && BLAZER[i + 1][1] < y) i++;
    const [r0, y0, g0] = BLAZER[i], [r1, y1, g1] = BLAZER[i + 1], k = (y - y0) / (y1 - y0), r = r0 + (r1 - r0) * k + out, a = g0 + (g1 - g0) * k + turn;
    return [Math.sin(a) * r, y, Math.cos(a) * r * 0.72];
  };
  const sheet = (rows) => { // a surface through rows of points
    const g = new T.BufferGeometry(), n = rows[0].length, idx = [];
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n - 1; j++) { const p = i * n + j; idx.push(p, p + 1, p + n, p + 1, p + n + 1, p + n); }
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(rows.flat(2)), 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
  const around = Array.from({ length: 29 }, (_, i) => i / 28);
  add(body, sheet(BLAZER.map(([r, y, g]) => around.map((k) => { const a = g + (Math.PI * 2 - 2 * g) * k; return [Math.sin(a) * r, y, Math.cos(a) * r * 0.72]; }))), mat.jacket);
  const flip = (rows, s) => rows.map((row) => row.map(([x, y, z]) => [x * s, y, z]));
  for (const s of [-1, 1]) {
    // lapel, notch, collar
    const lapel = Array.from({ length: 9 }, (_, i) => { const k = i / 8, y = 0.035 + k * 0.385, w = 0.36 * Math.sin(Math.min(1, k * 1.05) * 1.5) ** 0.8; return [0, 0.5, 1].map((j) => onBlazer(y + j * k * 0.012, w * j, 0.007 + 0.004 * Math.sin(j * 3))); });
    const collar = Array.from({ length: 6 }, (_, i) => { const k = i / 5, y = 0.442 + k * 0.165; return [0, 0.5, 1].map((j) => onBlazer(y - j * 0.012, (0.27 + 0.25 * k) * j, 0.008)); });
    add(body, sheet(flip(lapel, s)), mat.lapel); add(body, sheet(flip(collar, s)), mat.lapel);
    // shirt collar points
    add(body, sheet(flip([[[0.012, 0.566, 0.087], [0.053, 0.643, 0.028]], [[0.05, 0.522, 0.108], [0.077, 0.6, 0.03]]], s)), mat.shirt);
    add(body, ball, mat.jacket, s * 0.186, 0.458, 0, 0.074, 0.066, 0.074);
    add(body, new T.BoxGeometry(0.055, 0.008, 0.01), mat.lapel, s * 0.112, -0.03, 0.1).rotation.y = s * 0.75; // pocket
  }
  add(body, new T.CylinderGeometry(0.06, 0.066, 0.075, 20, 1, true, 0.75, Math.PI * 2 - 1.5), mat.shirt, 0, 0.608, 0, 1, 1, 0.96);
  add(body, sheet([[[-0.02, 0.6, 0.06], [0.02, 0.6, 0.06]], [[-0.013, 0.565, 0.0905], [0.013, 0.565, 0.0905]], [[-0.001, 0.525, 0.1125], [0.001, 0.525, 0.1125]]]), mat.throat); // open collar
  for (let i = 0; i < 4; i++) add(body, ball, mat.sole, 0, 0.47 - i * 0.085, [0.124, 0.124, 0.116, 0.108][i], 0.0055, 0.0055, 0.003);
  add(body, ball, mat.lapel, 0.012, 0.012, 0.126, 0.009, 0.009, 0.005);
  add(body, new T.CapsuleGeometry(0.0055, 0.4, 3, 6), mat.accent, 0, 0.22, -0.137).rotation.x = -0.08; // energy line and emblem down the back
  add(body, new T.TorusGeometry(0.056, 0.0065, 6, 28), mat.accentLight, 0, 0.37, -0.166).rotation.x = 0.03;
  add(body, new T.CircleGeometry(0.022, 6), mat.accent, 0, 0.37, -0.172).rotation.y = Math.PI;
  add(body, ball, mat.pants, 0, -0.11, 0, 0.142, 0.1, 0.1);
  add(body, new T.CylinderGeometry(0.046, 0.056, 0.2, 16), mat.skin, 0, 0.635, 0);

  // arms
  const arms = [-1, 1].map((s) => {
    const sh = joint(body, s * 0.222, 0.462);
    add(sh, new T.CapsuleGeometry(0.053, 0.2, 5, 12), mat.jacket, 0, -0.13);
    add(sh, ball, mat.jacket, 0, -0.016, 0, 0.0545, 0.056, 0.056);
    const el = joint(sh, 0, -0.27);
    add(el, new T.CapsuleGeometry(0.047, 0.17, 5, 12), mat.jacket, 0, -0.1);
    add(el, new T.CylinderGeometry(0.05, 0.049, 0.05, 14), mat.jacket, 0, -0.2);
    add(el, new T.CylinderGeometry(0.043, 0.043, 0.03, 14), mat.shirt, 0, -0.228);
    add(el, new T.TorusGeometry(0.0495, 0.0035, 6, 20), mat.accent, 0, -0.218).rotation.x = Math.PI / 2;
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
    add(kn, new T.CylinderGeometry(0.057, 0.066, 0.12, 14), mat.pants, 0, -0.325);
    add(kn, ball, mat.boot, 0, -0.395, 0.035, 0.06, 0.042, 0.108);
    add(kn, new T.BoxGeometry(0.105, 0.018, 0.2), mat.sole, 0, -0.428, 0.033);
    add(kn, new T.BoxGeometry(0.109, 0.006, 0.204), mat.accent, 0, -0.419, 0.033);
    return { hip, kn, s };
  });

  // head
  const neck = joint(body, 0, 0.688);
  const head = joint(neck, 0, 0.13);
  add(head, faceGeometry(), mat.skin);
  // smile: lips either side of the teeth
  const lipLine = (rows) => sheet(rows.map(([y, z, w, bow]) => Array.from({ length: 13 }, (_, i) => { const k = i / 6 - 1; return [k * w, y + 0.013 * k * k - bow * Math.exp(-k * k * 22) - 0.002 * Math.cos(k * 1.5), z + 0.002 - 0.0125 * k * k]; })));
  add(head, lipLine([[-0.0705, 0.1, 0.035, 0], [-0.0815, 0.1, 0.031, 0]]), mat.teeth);
  add(head, lipLine([[-0.0605, 0.0975, 0.038, 0.0025], [-0.0665, 0.105, 0.0385, 0.0012], [-0.0725, 0.102, 0.0375, 0]]), mat.lip);
  add(head, lipLine([[-0.0795, 0.101, 0.0355, 0], [-0.087, 0.106, 0.031, 0], [-0.0955, 0.096, 0.024, 0]]), mat.lip);
  const brows = [];
  for (const s of [-1, 1]) {
    add(head, ball, mat.skin, s * 0.103, -0.012, -0.006, 0.013, 0.028, 0.02); // ear
    add(head, ball, mat.shade, s * 0.0095, -0.0415, 0.1225, 0.0048, 0.0026, 0.004); // nostril
    add(head, ball, mat.eye, s * 0.039, 0.008, 0.0875, 0.0205, 0.0126, 0.013).rotation.y = s * 0.25;
    add(head, ball, mat.iris, s * 0.0392, 0.0085, 0.097, 0.0102, 0.0108, 0.0055);
    add(head, ball, mat.pupil, s * 0.0393, 0.0085, 0.1006, 0.005, 0.0054, 0.0026);
    add(head, ball, mat.glint, s * 0.0393 + 0.0035, 0.0125, 0.1026, 0.0019);
    const lid = add(head, new T.TorusGeometry(0.0212, 0.0024, 6, 14, Math.PI * 0.86), mat.lash, s * 0.039, 0.004, 0.0945, 1, 0.8, 1); // upper lid
    lid.rotation.set(-0.12, s * 0.25, 0.22);
    const b = add(head, new T.CapsuleGeometry(0.0068, 0.04, 3, 8), mat.brow, s * 0.042, BROW, 0.0972, 0.85, 1, 0.55);
    b.rotation.set(0, s * 0.3, Math.PI / 2 - s * 0.04, 'YXZ');
    brows.push({ b, s });
  }

  // hair
  add(head, hair.scalp, mat.scalp);
  const twists = add(head, hair.geometry, mat.hair);
  twists.castShadow = false;
  twists.frustumCulled = false;
  const nape = add(head, ball, mat.scalp, 0, 0.02, -0.01, 0.1, 0.12, 0.1); // stands in for the hair in shadows
  nape.visible = false;
  let formNow = formFx('base'), preview = 0;
  const hairBase = { color: new T.Color(), glow: new T.Color(), ahead: new T.Color('#fff') };

  const aura = createAura();
  root.add(aura.group);

  const cur = JSON.parse(JSON.stringify(POSES.hover));
  let burst = 0;

  // One smooth head: long oval, soft cheekbones, narrow chin, straight nose.
  function faceGeometry() {
    const g = new T.SphereGeometry(1, 56, 44), p = g.attributes.position, bump = (x, y, cx, cy, sx, sy) => Math.exp(-(((x - cx) / sx) ** 2) - ((y - cy) / sy) ** 2);
    for (let i = 0; i < p.count; i++) {
      const nx = p.getX(i), ny = p.getY(i), nz = p.getZ(i), low = Math.max(0, -ny);
      let x = nx * 0.1 * (1 + 0.2 * bump(low, 0, 0.66, 0, 0.3, 1) - 0.1 * low ** 4), y = ny * (ny < 0 ? 0.146 : 0.139), z = nz * (nz > 0 ? 0.112 : 0.118) * (1 - 0.1 * low * low);
      if (nz > 0) {
        const ax = Math.abs(x), front = Math.min(1, nz * 1.6);
        let d = -0.007 * bump(ax, y, 0.041, 0.006, 0.02, 0.017);          // eye sockets
        d += 0.005 * bump(ax, y, 0.055, -0.03, 0.022, 0.024);            // cheekbones
        d += 0.0155 * bump(x, y, 0, -0.008, 0.0105, 0.03);               // bridge
        d += 0.0185 * bump(x, y, 0, -0.034, 0.0135, 0.0125);             // tip
        d += 0.0125 * bump(ax, y, 0.0165, -0.036, 0.0085, 0.0095);         // wings
        d += 0.006 * bump(x, y, 0, -0.078, 0.034, 0.024);                // mouth
        d += 0.009 * bump(x, y, 0, -0.125, 0.028, 0.02);                 // chin
        z += d * front;
      }
      p.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals();
    return g;
  }

  return {
    root, aura,
    burst() { burst = 1; hair.burst(); },
    // Show a form's colours arriving before the change, `k` 0..1.
    ahead(profile) { hairBase.ahead.set(profile.hair.base).lerp(new T.Color(profile.hair.highlight), 0.35); aura.tint(profile.aura.color, profile.aura.color2); },
    // Colours follow the same form profiles as the SVG avatar.
    applyForm(profile, id) {
      hairBase.color.set(profile.hair.base).lerp(new T.Color(profile.hair.highlight), 0.35);
      hairBase.glow.set(profile.hair.base).multiplyScalar(profile.aura.opacity > 0.2 ? 0.2 : 0.05);
      const fx = formFx(id);
      formNow = fx;
      hair.uniforms.uSheen.value.set(profile.hair.highlight).lerp(new T.Color('#fff'), profile.aura.opacity > 0.2 ? 0.45 : 0.6);
      hair.uniforms.uGlow.value.set(profile.aura.color);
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
      brows.forEach(({ b, s: side }) => { b.rotation.z = Math.PI / 2 - side * (0.04 + s.focus * 0.34); b.position.y = BROW - s.focus * 0.007; });

      brows.forEach(({ b }) => { b.visible = formNow.hair.brow > 0.5; });
      preview = damp(preview, s.preview || 0, dt, 0.05);
      hair.uniforms.uClimb.value = preview;
      hair.uniforms.uAhead.value.copy(hairBase.ahead);
      for (const m of [mat.hair, mat.scalp]) { m.color.copy(hairBase.color); m.emissive.copy(hairBase.glow); }

      const shake = s.still ? 0 : (s.tremble || 0) * 0.016;
      body.position.x = Math.sin(time * 71) * shake; body.position.y += Math.sin(time * 83 + 1) * shake;

      burst = Math.max(0, burst - dt * 1.1);
      const power = aura.update(dt, time, { speed: s.speed, charge: s.charge, burst, gather: s.gather || 0, arcs: s.arcs || 0, shape: s.shape, still: s.still, density: s.density == null ? 1 : s.density, gentle: s.gentle || s.still, px: s.px || 700 });
      rimAmt.value = 0.3 + Math.min(1.2, power) * 0.6;

      // hair last, once the head is where it will be drawn; it keeps time with the aura
      root.updateMatrixWorld(true);
      hair.uniforms.uEnergy.value = damp(hair.uniforms.uEnergy.value, (s.gentle || s.still ? 0.4 : 1) * Math.min(1, formNow.aura.power * 0.3 + s.charge * 0.45), dt, 0.2);
      hair.update(dt, { head, carrier: root.position, form: formNow.hair, coming: s.shape ? s.shape.hair : null, vel: s.vel, speed: s.speed, charge: s.charge, phase: aura.phase, still: s.still });
    },
  };
}
