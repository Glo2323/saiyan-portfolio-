// The 3D pilot, modelled on Messi: two-strand twists with a middle part, dressed like Goku Black in a grey wrap tunic, red sash,
// white boots, one Potara earring and a Time Ring. Colours and form profiles are shared with the SVG avatar (CHARACTER_CONFIG).
// Built as a small jointed rig so poses can blend between hover, flight, boost, braking and power-up.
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
      if (shade === 'cloth') { // creases are drawn as crisp cartoon shadows, `fold` 0..1 is how deep the cloth is pinched
        s.vertexShader = 'attribute float fold; varying float vFold;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvFold = fold;');
        s.fragmentShader = 'varying float vFold;\n' + s.fragmentShader.replace('#include <color_fragment>',
          '#include <color_fragment>\nfloat fw = fwidth(vFold) * .8 + .01; diffuseColor.rgb *= 1. - .3 * smoothstep(.3 - fw, .3 + fw, vFold) - .22 * smoothstep(.68 - fw, .68 + fw, vFold);');
      } else if (shade) hair[shade](s);
    };
    m.customProgramCacheKey = () => `saiyan-${shade || 'toon'}`;
    return m;
  }

  const c = config;
  const mat = {
    skin: toon(c.skinHighlight), lip: toon(c.lip, { side: T.DoubleSide }), gi: toon(c.outfit.giHighlight, { side: T.DoubleSide }, 'cloth'), giEdge: toon(c.outfit.gi, { side: T.DoubleSide }), shirt: toon(c.outfit.shirt, { side: T.DoubleSide }, 'cloth'),
    sash: toon(c.outfit.sash, { side: T.DoubleSide }, 'cloth'), pants: toon(c.outfit.pants, { side: T.DoubleSide }, 'cloth'), boot: toon(c.outfit.bootsLight), bootTrim: toon(c.outfit.boots), sole: toon(c.outfit.sole), gold: toon(c.outfit.gold), potara: toon(c.outfit.potara), ring: toon(c.outfit.ring),
    hair: toon(c.hair.base, { gradientMap: soft }, 'shadeTwists'), scalp: toon(c.hair.base, { gradientMap: soft }, 'shadeScalp'), eye: new T.MeshBasicMaterial({ color: '#f1efee' }), iris: new T.MeshBasicMaterial({ color: c.eyeColor }), pupil: new T.MeshBasicMaterial({ color: '#0c0807' }), glint: new T.MeshBasicMaterial({ color: '#ffffff' }),
    brow: toon(c.hair.shadow), lash: new T.MeshBasicMaterial({ color: '#1d110c' }), shade: toon(c.skinTone), teeth: new T.MeshBasicMaterial({ color: '#f3eee6', side: T.DoubleSide }),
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

  const fine = (n) => Math.round(n * (0.55 + 0.45 * Math.min(1, detail))); // fewer points round the cloth on small devices
  const TAU = Math.PI * 2, smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const sheet = (rows) => { // a surface through rows of points [x, y, z, fold]
    const g = new T.BufferGeometry(), n = rows[0].length, idx = [], pts = rows.flat();
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n - 1; j++) { const p = i * n + j; idx.push(p, p + 1, p + n, p + 1, p + n + 1, p + n); }
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(pts.flatMap((p) => p.slice(0, 3))), 3)); g.setAttribute('fold', new T.BufferAttribute(new Float32Array(pts.map((p) => p[3] || 0)), 1)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
  // A smooth radius for any height, from a few [radius, height] points in order.
  const profile = (pts) => {
    const p = [...pts].sort((m, n) => m[1] - n[1]), slope = (i) => { const m = p[Math.max(0, i - 1)], n = p[Math.min(p.length - 1, i + 1)]; return (n[0] - m[0]) / (n[1] - m[1]); };
    return (y) => {
      let i = 0; while (i < p.length - 2 && p[i + 1][1] < y) i++;
      const h = p[i + 1][1] - p[i][1], k = Math.min(1, Math.max(0, (y - p[i][1]) / h)), k2 = k * k, k3 = k2 * k;
      return p[i][0] * (2 * k3 - 3 * k2 + 1) + slope(i) * h * (k3 - 2 * k2 + k) + p[i + 1][0] * (3 * k2 - 2 * k3) + slope(i + 1) * h * (k3 - k2);
    };
  };
  // Cloth hanging round an axis: `folds(angle, y)` pushes the surface in and out. Angle 0 is the front, positive is the pilot's left.
  const cloth = (from, to, rows, cols, r, flat, folds = () => 0, a0 = 0, a1 = TAU) => (cols = fine(cols), Array.from({ length: rows + 1 }, (_, i) => {
    const y = from + (to - from) * (i / rows);
    return Array.from({ length: cols + 1 }, (_, j) => { const a = a0 + (a1 - a0) * (j / cols), f = folds(a, y), d = r(y) + f; return [Math.sin(a) * d, y, Math.cos(a) * d * flat, -f * 100]; });
  }));

  // undershirt: black, high collar, long sleeves
  add(body, new T.LatheGeometry(V([[0, -0.08], [0.13, -0.06], [0.135, 0.06], [0.155, 0.25], [0.19, 0.42], [0.152, 0.53], [0.088, 0.578], [0.062, 0.598], [0.0575, 0.63], [0.0565, 0.664], [0.052, 0.667], [0.049, 0.655]]), 28), mat.shirt, 0, 0, 0, 1, 1, 0.7);
  add(body, new T.CylinderGeometry(0.046, 0.049, 0.125, 18), mat.skin, 0, 0.6725, 0);
  add(body, new T.CylinderGeometry(0.0555, 0.058, 0.07, 20, 1, true), mat.shirt, 0, 0.632, 0, 1, 1, 0.96);

  // sleeveless tunic, left side wrapped over the right, bloused over the sash
  const chest = profile([[0.166, 0], [0.186, 0.055], [0.185, 0.13], [0.193, 0.25], [0.219, 0.38], [0.222, 0.45], [0.196, 0.515], [0.128, 0.577], [0.09, 0.622]]);
  const pinch = (v, sharp = 3) => (1 - Math.abs(Math.sin(v))) ** sharp; // 1 along a crease, 0 between creases
  const creases = (a, y) => {
    const low = Math.exp(-Math.max(0, y - 0.03) / 0.085), arm = Math.max(0, Math.sin(Math.abs(a) > Math.PI ? TAU - Math.abs(a) : Math.abs(a))) ** 2;
    return 0.004 - 0.017 * low * pinch(a * 4.5 + Math.sin(a * 2 + 0.6) * 1.1 + y * 7, 2.4) - 0.012 * arm * Math.exp(-(((y - 0.31) / 0.075) ** 2)) * pinch(y * 15 - Math.cos(a) * 1.5, 1.6);
  };
  const onGi = (y, a, out = 0) => { const f = creases(a, y), r = chest(y) + f + out; return [Math.sin(a) * r, y, Math.cos(a) * r * 0.735, -f * 100]; };
  const V0 = 0.285, NECK = 0.622; // where the two sides cross, and where they meet the neck
  const opening = (y) => y < V0 ? 0 : 1.12 * ((y - V0) / (NECK - V0)) ** 1.25; // half the angle of the neckline
  add(body, sheet(Array.from({ length: 37 }, (_, i) => { const y = NECK * (i / 36), g = opening(y), n = fine(80); return Array.from({ length: n + 1 }, (_, j) => onGi(y, g + (TAU - 2 * g) * (j / n))); })), mat.gi);
  // the thick edge: `path(k)` gives a height and an angle on the tunic
  const edge = (path, n, w, out) => sheet(Array.from({ length: n + 1 }, (_, i) => {
    const k = i / n, [y, a] = path(k), [y0, a0] = path(Math.max(0, k - 0.02)), [y1, a1] = path(Math.min(1, k + 0.02)), r = chest(y);
    const dx = (a1 - a0) * r, dy = y1 - y0, l = Math.hypot(dx, dy) || 1;
    return [-1, -0.8, 0, 0.8, 1].map((j) => onGi(y + dx / l * w * j, a - dy / l * w * j / r, Math.abs(j) === 1 ? -0.004 : out));
  }));
  const side = (s) => (k) => { const y = NECK - 0.008 + (V0 - NECK) * k; return [y, s * opening(y)]; };
  add(body, edge(side(-1), 16, 0.0165, 0.006), mat.giEdge);
  add(body, edge((k) => { if (k < 0.55) return side(1)(k / 0.55); const q = (k - 0.55) / 0.45; return [V0 - 0.008 - (V0 - 0.03) * q, -1.02 * q ** 0.85]; }, 30, 0.0165, 0.0095), mat.giEdge);
  add(body, sheet([0.612, 0.632].map((y) => Array.from({ length: 25 }, (_, j) => { const a = 1.0 + (TAU - 2) * (j / 24), r = 0.102 - (y - 0.612) * 0.5; return [Math.sin(a) * r, y, Math.cos(a) * r * 0.8]; }))), mat.giEdge); // behind the neck

  // red sash: one wide cloth wound round the waist
  const wound = (a, y) => { const v = (y + 0.072) / 0.112; return 0.0035 - 0.0115 * pinch((v * 3 + 0.3 * Math.sin(a * 2 + 1) + 0.12 * Math.sin(a * 5)) * Math.PI, 2.2) - 0.012 * Math.abs(v * 2 - 1) ** 6; };
  add(body, sheet(cloth(-0.072, 0.04, 22, 56, () => 0.183, 0.76, wound)), mat.sash);
  const KNOT = 0.62, knotX = Math.sin(KNOT) * 0.19, knotZ = Math.cos(KNOT) * 0.19 * 0.76;
  add(body, ball, mat.sash, knotX, -0.018, knotZ + 0.004, 0.028, 0.034, 0.022).rotation.y = KNOT;
  add(body, ball, mat.sash, knotX - 0.004, -0.004, knotZ + 0.012, 0.012, 0.04, 0.016).rotation.set(0, KNOT, 0.55, 'YXZ');
  add(body, ball, mat.pants, 0, -0.115, 0, 0.15, 0.1, 0.108);

  for (const s of [-1, 1]) add(body, ball, mat.gi, s * 0.182, 0.462, 0, 0.078, 0.066, 0.078);

  // arms
  const arms = [-1, 1].map((s) => {
    const sh = joint(body, s * 0.222, 0.462);
    add(sh, new T.CapsuleGeometry(0.052, 0.2, 5, 14), mat.shirt, 0, -0.13);
    // the tunic's shoulder stands out past the arm
    add(sh, sheet(cloth(0.058, -0.066, 11, 40, profile([[0.004, 0.058], [0.044, 0.048], [0.066, 0.02], [0.077, -0.02], [0.092, -0.066]]), 1, (a, y) => -(0.058 - y) * 0.13 * pinch(a * 2.5 + 0.5, 2))), mat.gi);
    const el = joint(sh, 0, -0.27);
    add(el, sheet(cloth(0.03, -0.232, 26, 20, profile([[0.048, 0.03], [0.052, -0.02], [0.05, -0.1], [0.044, -0.18], [0.0425, -0.232]]), 1, (a, y) => 0.001 - 0.0055 * pinch(y * 42 + Math.sin(a) * 1.2, 3) * smooth(-0.09, -0.16, y) - 0.006 * pinch(y * 36 + a * 0.5, 3) * smooth(-0.07, -0.01, y))), mat.shirt);
    add(el, new T.TorusGeometry(0.0415, 0.0055, 6, 20), mat.shirt, 0, -0.23).rotation.x = Math.PI / 2;
    // hand: palm to the thigh, thumb forward, fingers curled
    add(el, ball, mat.skin, 0, -0.264, 0.002, 0.03, 0.04, 0.041);
    add(el, new T.CapsuleGeometry(0.0115, 0.032, 3, 8), mat.skin, -s * 0.02, -0.268, 0.036).rotation.set(-0.35, 0, -s * 0.35);
    for (let i = 0; i < 4; i++) {
      const z = 0.029 - i * 0.0185, long = [0.026, 0.03, 0.028, 0.021][i];
      add(el, new T.CapsuleGeometry(0.0108, long, 3, 8), mat.skin, -s * 0.002, -0.302, z).rotation.z = -s * 0.3;
      add(el, new T.CapsuleGeometry(0.0098, long * 0.8, 3, 8), mat.skin, -s * 0.018, -0.318 - long * 0.12, z).rotation.z = -s * 1.15;
    }
    if (s < 0) { // Time Ring on the right index finger
      const ring = add(el, new T.TorusGeometry(0.0122, 0.0034, 8, 20), mat.ring, 0.001, -0.299, 0.029);
      ring.rotation.set(Math.PI / 2, -0.3, 0);
    }
    return { sh, el, s };
  });

  // legs: loose black trousers gathered into white boots
  const legs = [-1, 1].map((s) => {
    const hip = joint(body, s * 0.08, -0.14);
    const loose = (a, y) => 0.002 - 0.011 * pinch(a * 2.5 + s * y * 9 + s, 2) * smooth(0, -0.12, y);
    add(hip, sheet(cloth(0.05, -0.415, 26, 56, profile([[0.05, 0.05], [0.084, 0], [0.094, -0.1], [0.096, -0.22], [0.09, -0.33], [0.078, -0.385], [0.05, -0.415]]), 1, loose)), mat.pants);
    const kn = joint(hip, 0, -0.37);
    add(kn, ball, mat.pants, 0, 0, 0, 0.087, 0.085, 0.087);
    add(kn, sheet(cloth(0.045, -0.234, 26, 56, profile([[0.06, 0.045], [0.084, 0], [0.091, -0.07], [0.098, -0.15], [0.096, -0.195], [0.077, -0.225], [0.058, -0.234]]), 1, (a, y) => 0.003 - 0.014 * pinch(a * 4 + s + Math.sin(a * 2), 2.5) * smooth(-0.06, -0.17, y) * smooth(-0.232, -0.205, y) - 0.009 * pinch(y * 38 + Math.sin(a + s) * 1.5, 3) * smooth(-0.14, -0.04, y) * smooth(0.045, 0, y))), mat.pants);
    add(kn, new T.LatheGeometry(V([[0.05, -0.41], [0.055, -0.375], [0.0525, -0.33], [0.057, -0.28], [0.0665, -0.232], [0.0705, -0.224], [0.071, -0.208], [0.067, -0.2]]), 22), mat.boot);
    add(kn, new T.TorusGeometry(0.0675, 0.0042, 6, 26), mat.bootTrim, 0, -0.2335).rotation.x = Math.PI / 2;
    add(kn, new T.CapsuleGeometry(0.0032, 0.112, 3, 6), mat.bootTrim, 0, -0.297, 0.0575).rotation.x = -0.1;
    add(kn, ball, mat.boot, 0, -0.394, 0.012, 0.057, 0.048, 0.07);
    add(kn, ball, mat.boot, 0, -0.402, 0.062, 0.055, 0.037, 0.086);
    add(kn, new T.CapsuleGeometry(0.055, 0.092, 4, 18), mat.sole, 0, -0.427, 0.042, 1.06, 1, 0.2).rotation.x = Math.PI / 2;
    return { hip, kn, s };
  });

  // Loose cloth moves with the legs, the flight and the aura: the tunic's front and back below the sash, and the ends of the sash.
  const skirt = [0, Math.PI].map((mid) => {
    const rest = cloth(-0.05, -0.262, 7, 30, profile([[0.172, -0.05], [0.187, -0.12], [0.204, -0.2], [0.214, -0.262]]), 0.76, (a, y) => (y + 0.05) * 0.13 * pinch(a * 3.5 + mid + 0.4, 2), mid - 1.46, mid + 1.46);
    const g = sheet(rest), m = add(body, g, mat.gi);
    m.frustumCulled = false;
    return { g, rest: rest.flat(), cols: rest[0].length, front: mid === 0 };
  });
  const tails = [[0.012, 0.215, 0.15], [-0.022, 0.17, -0.2]].map(([dx, long, lean], n) => {
    const rest = Array.from({ length: 9 }, (_, i) => { const k = i / 8, w = 0.013 + 0.011 * k; return [-1, 0, 1].map((j) => [knotX + dx + lean * long * k + j * w, -0.03 - long * k, knotZ + 0.012 + n * 0.006 - j * w * 0.55 + (j ? 0 : 0.005)]); });
    const g = sheet(rest), m = add(body, g, mat.sash);
    m.frustumCulled = false;
    return { g, long, n, rest: rest.flat() };
  });
  // Normals of a moving grid of cloth, straight from the neighbours of each point.
  const shadeGrid = (g, n) => {
    const p = g.attributes.position.array, o = g.attributes.normal.array, rows = p.length / 3 / n;
    for (let i = 0; i < rows; i++) for (let j = 0; j < n; j++) {
      const l = (i * n + Math.max(0, j - 1)) * 3, r = (i * n + Math.min(n - 1, j + 1)) * 3, u = (Math.max(0, i - 1) * n + j) * 3, d = (Math.min(rows - 1, i + 1) * n + j) * 3, at = (i * n + j) * 3;
      const ax = p[r] - p[l], ay = p[r + 1] - p[l + 1], az = p[r + 2] - p[l + 2], bx = p[d] - p[u], by = p[d + 1] - p[u + 1], bz = p[d + 2] - p[u + 2];
      const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, len = Math.sqrt(x * x + y * y + z * z) || 1;
      o[at] = x / len; o[at + 1] = y / len; o[at + 2] = z / len;
    }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  };
  const drift = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }, wind = new T.Vector3(), turnBack = new T.Quaternion();
  function moveCloth(dt, time, s, power) {
    // air pushes against the flight; a loose spring lets the cloth overshoot and settle
    wind.set(0, 0, 0);
    if (s.vel && !s.still) wind.copy(s.vel).applyQuaternion(root.getWorldQuaternion(turnBack).invert()).multiplyScalar(-Math.min(1, s.speed + 0.25) / Math.max(6, s.vel.length()));
    const step = Math.min(dt, 1 / 30);
    for (const k of ['x', 'y', 'z']) { drift['v' + k] += ((wind[k] - drift[k]) * 70 - drift['v' + k] * 7) * step; drift[k] += drift['v' + k] * step; }
    const live = s.still ? 0 : 1, rise = Math.min(1, power) * live, beat = s.still ? 0 : 0.5 + 0.5 * Math.sin(aura.phase * TAU);
    const [L, R] = [legs[1].hip.rotation, legs[0].hip.rotation];
    // A point of cloth below the sash is carried by the leg under it, then blown out from the waist by the wind and the aura.
    const carry = (p, i, x, y, z, front, long, loose, wave) => {
      const drop = -0.05 - y, k = Math.min(1, Math.max(0, drop / long)), at = smooth(-0.075, -0.17, y), across = smooth(-0.09, 0.09, x);
      const leg = R.x + (L.x - R.x) * across, a = (front ? Math.min(leg, 0.03) : Math.max(leg, -0.03)) * at, splay = (R.z + (L.z - R.z) * across) * at * 0.9;
      const dy = y + 0.14, y1 = dy * Math.cos(a) - z * Math.sin(a) * 0.35, z1 = dy * Math.sin(a) + z * Math.cos(a), r = Math.hypot(x, z), nx = x / r, nz = z / r;
      const blown = drift.x * nx + drift.z * nz, out = rise * (0.12 + 0.1 * beat) + Math.max(0, drift.y) * 0.45 + wave, w = blown > 0 ? 0.6 : 0.08; // it cannot be blown through the body
      const ox = (nx * out + drift.x * w) * k * loose, oz = (nz * out + drift.z * w) * k * loose, far = Math.hypot(ox, oz) || 1e-6, swing = Math.min(1.1, far), reach = drop * Math.sin(swing) / far;
      p.setXYZ(i, x - y1 * Math.sin(splay) + ox * reach, y1 * Math.cos(splay) - 0.14 + drop * (1 - Math.cos(swing)), z1 + oz * reach);
    };
    for (const { g, rest, cols, front } of skirt) {
      const p = g.attributes.position;
      for (let i = 0; i < rest.length; i++) {
        const [x, y, z] = rest[i];
        carry(p, i, x, y, z, front, 0.21, 1, Math.sin(time * (5 + s.speed * 11) + x * 17 + y * 22 + (front ? 0 : 2)) * (0.03 + 0.08 * rise + 0.12 * s.speed) * live);
      }
      shadeGrid(g, cols);
    }
    for (const { g, rest, long, n } of tails) {
      const p = g.attributes.position;
      for (let i = 0; i < rest.length; i++) {
        const [x, y, z] = rest[i], k = (-0.03 - y) / long, wave = Math.sin(time * (4.5 + s.speed * 10) - k * 4 + n * 1.7) * (0.05 + 0.14 * rise + 0.14 * s.speed) * live;
        carry(p, i, x + wave * k * 0.12, y, z, true, long, 1.7, 0.06 + wave);
      }
      shadeGrid(g, 3);
    }
  }

  // Pieces of one joint that share a material become one mesh, so the extra detail costs no extra draw calls.
  const fuse = (parent) => {
    const kinds = new Map();
    for (const m of parent.children) if (m.isMesh && m.frustumCulled) kinds.set(m.material, [...(kinds.get(m.material) || []), m]);
    for (const [material, parts] of kinds) {
      if (parts.length < 2) continue;
      const g = T.mergeGeometries(parts.map((m) => { m.updateMatrix(); parent.remove(m); const one = m.geometry.clone().applyMatrix4(m.matrix); one.deleteAttribute('uv'); if (!one.attributes.fold) one.setAttribute('fold', new T.BufferAttribute(new Float32Array(one.attributes.position.count), 1)); return one; }));
      add(parent, g, material);
    }
  };
  for (const part of [body, ...arms.flatMap((a) => [a.sh, a.el]), ...legs.flatMap((l) => [l.hip, l.kn])]) fuse(part);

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

  // one Potara earring, on the left ear
  const earring = joint(head, 0.108, -0.036, -0.002);
  add(earring, ball, mat.gold, 0, 0, 0, 0.0052);
  add(earring, new T.CylinderGeometry(0.0062, 0.0085, 0.008, 12), mat.gold, 0, -0.0085, 0);
  add(earring, ball, mat.potara, 0, -0.0245, 0, 0.0145);
  fuse(earring);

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
      moveCloth(dt, time, s, power);
      earring.rotation.set(-head.rotation.x - neck.rotation.x + drift.z * 0.5, 0, -head.rotation.z - drift.x * 0.5);

      // hair last, once the head is where it will be drawn; it keeps time with the aura
      root.updateMatrixWorld(true);
      hair.uniforms.uEnergy.value = damp(hair.uniforms.uEnergy.value, (s.gentle || s.still ? 0.4 : 1) * Math.min(1, formNow.aura.power * 0.3 + s.charge * 0.45), dt, 0.2);
      hair.update(dt, { head, carrier: root.position, form: formNow.hair, coming: s.shape ? s.shape.hair : null, vel: s.vel, speed: s.speed, charge: s.charge, phase: aura.phase, still: s.still });
    },
  };
}
