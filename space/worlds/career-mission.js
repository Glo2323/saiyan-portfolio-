// Career Mission (Career Goals): a crimson canyon spaceport. Rockets climb from the launch field, cargo crawls along
// the maglev, and the domes of the settlement glow against the red rock.
import * as T from '../../vendor/three.min.js';
import { B, C, S, dome, ring, hoop, oct, crystal, windows, proto, plaza, caption, moving, glow, matte, mesh, around, tau } from './parts.js';

const hull = '#f1ece6', red = '#d8432e', steel = '#8a5a52', dark = '#4c3038', ember = '#ff8a4a', peach = '#ffc79a', rust = '#a1442d', cyan = '#7fd8ff';

const shell = (k = 1) => new T.LatheGeometry([[0, 0], [2.6, 0], [3.4, 5], [3.7, 14], [3.2, 24], [1.8, 31], [0, 36]].map(([x, y]) => new T.Vector2(x * k, y * k)), 20);
// the rocket from the first version of this planet, standing on its fins
function rocket(put, x, y, z, k = 1, band = red) {
  put('solid', shell(k), x, y + 3 * k, z, hull); put('solid', C(3.76 * k, 3.7 * k, 2.4 * k, 20), x, y + 18 * k, z, band); put('solid', C(3.1 * k, 3.4 * k, 1.4 * k, 20), x, y + 28 * k, z, band);
  put('glow', S(1.3 * k, 12, 8), x, y + 24 * k, z + 2.6 * k, cyan); put('solid', C(1.6 * k, 2.4 * k, 3 * k, 14), x, y + 1.6 * k, z, dark);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * tau + 0.785; put('solid', B(0.6 * k, 9 * k, 5 * k), x + Math.sin(a) * 4.8 * k, y + 5 * k, z + Math.cos(a) * 4.8 * k, band, a); }
}

const HAB = proto((put) => { put('solid', C(5, 5.6, 1.6, 14), 0, 0.8, 0, steel); put('lit', windows(C(4.6, 4.8, 3, 14), 29, 3), 0, 3, 0, hull); put('solid', dome(4.6, 0.8, 14), 0, 4.5, 0, hull); put('glow', hoop(4.8, 0.18, 22), 0, 4.5, 0, ember); put('solid', B(3, 2.6, 4), 0, 1.6, 5.6, steel); });
const BLOCK = proto((put) => { put('lit', windows(B(8, 13, 8), 8, 13), 0, 6.5, 0, '#c88468'); put('solid', B(9, 1, 9), 0, 13.2, 0, dark); put('glow', B(9.2, 0.25, 9.2), 0, 12.5, 0, ember); put('solid', B(1.2, 13, 1.2), 4.4, 6.5, 4.4, steel); put('solid', B(3.4, 1.8, 3.4), -1.4, 14.4, 0, hull); });
const HANGAR = proto((put) => { put('solid', C(5.4, 5.4, 11, 16).rotateX(Math.PI / 2).scale(1, 0.95, 1), 0, 0.4, 0, '#d9a78c'); put('lit', windows(B(7, 3.6, 0.6), 7, 3.6), 0, 1.9, 5.6, dark); put('glow', ring(5.5, 0.2, 18, Math.PI), 0, 0.4, 5.6, ember); });
const SOLAR = proto((put) => { for (let i = -1; i <= 1; i++) { put('solid', C(0.2, 0.2, 2.6, 5), 0, 1.3, i * 3.4, steel); put('solid', B(9, 0.25, 2.8).rotateX(-0.6), 0, 2.8, i * 3.4, '#33406e'); } });
const MAST = proto((put) => { put('solid', C(0.3, 1, 22, 6), 0, 11, 0, steel); for (const y of [9, 15]) put('solid', B(4, 0.3, 0.3), 0, y, 0, steel); put('beacon', S(0.8, 8, 6), 0, 22.6, 0, '#ff4a30'); });
const MESA = proto((put) => { put('solid', C(0.78, 1, 0.55, 9), 0, 0.27, 0, '#a84a31'); put('solid', C(0.74, 0.8, 0.16, 9), 0, 0.62, 0, '#c96a45'); put('solid', C(0.6, 0.72, 0.3, 9), 0, 0.85, 0, '#96402b'); });
const ROCK = proto((put) => { put('solid', new T.DodecahedronGeometry(1, 0).scale(1, 0.75, 1), 0, 0.35, 0, '#98442f'); });
const CARGO = proto((put) => { put('solid', B(3.2, 0.7, 9), 0, 0.8, 0, dark); put('solid', C(1.5, 1.5, 7.6, 12).rotateX(Math.PI / 2), 0, 2.5, 0, hull); put('solid', C(1.56, 1.56, 1.2, 12).rotateX(Math.PI / 2), 0, 2.5, 1.6, red); put('glow', B(2.6, 0.4, 0.3), 0, 1.4, -4.6, '#fff0d0'); put('glow', B(3.4, 0.16, 8), 0, 0.4, 0, ember); });
const SHUTTLE = proto((put) => { put('solid', S(1, 12, 8).scale(1.7, 1.2, 5.6), 0, 0, 0, hull); put('solid', B(9, 0.3, 3), 0, -0.2, 1.8, red); put('solid', B(0.3, 2.6, 2.4), 0, 1.7, 3.8, red); put('glow', S(0.9, 8, 6), 0, 0, 5.6, ember); put('glow', S(1, 8, 6).scale(1, 0.6, 1.4), 0, 0.7, -3, cyan); });

const W = 1050;
const canyons = (g) => {
  g.beginPath(); g.moveTo(-1050, -210); g.bezierCurveTo(-820, -160, -640, -250, -520, -150); g.bezierCurveTo(-400, -60, -160, -210, 20, -160); g.bezierCurveTo(210, -100, 420, -190, 560, -110); g.bezierCurveTo(700, -30, 860, -150, 1050, -90); g.stroke();
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 205, -150); g.bezierCurveTo(s * 170, 20, s * 250, 130, s * 205, 290); g.bezierCurveTo(s * 160, 460, s * 330, 640, s * 260, 1050); g.stroke(); }
};
const streets = (r, spokes) => plaza(r, { base: 'rgba(120,66,58,1)', road: '#5a3a3e', mark: '#ffc79a', light: '#ff9a52', spokes, extra(g, lights) { if (lights) return; g.fillStyle = 'rgba(255,190,140,.12)'; for (let i = 0; i < 40; i++) { const a = i * 2.4, q = Math.sqrt(i / 40) * r * 0.85; g.fillRect(Math.sin(a) * q, Math.cos(a) * q, 9, 7); } } });

export const CAREER = {
  rough: 0,
  land: [[[-W, -W], [W, -W], [W, W], [-W, W]]],
  parks: [[-90, -40, 16], [95, 200, 20]],
  paint(g, { hash }) {
    g.fillStyle = '#a54a32'; g.fillRect(-W, -W, W * 2, W * 2);
    for (let k = 0; k < 1800; k++) { const x = (hash(k * 1.31) * 2 - 1) * W, z = (hash(k * 2.17) * 2 - 1) * W, s = 16 + hash(k * 5.3) * 60; g.fillStyle = ['rgba(210,120,76,.32)', 'rgba(110,40,34,.35)', 'rgba(232,152,104,.22)', 'rgba(140,56,40,.35)'][k % 4]; g.beginPath(); g.ellipse(x, z, s, s * 0.45, hash(k) * 3, 0, tau); g.fill(); }
    for (let k = 0; k < 34; k++) { const x = (hash(k * 9.1) * 2 - 1) * 900, z = (hash(k * 3.3) * 2 - 1) * 900, s = 10 + hash(k) * 34; g.fillStyle = 'rgba(92,32,30,.55)'; g.beginPath(); g.arc(x, z, s, 0, tau); g.fill(); g.strokeStyle = 'rgba(226,140,96,.6)'; g.lineWidth = 4; g.beginPath(); g.arc(x - 1.5, z - 1.5, s, 0, tau); g.stroke(); }
    g.lineCap = 'round'; for (const [w, c] of [[74, 'rgba(214,122,78,.5)'], [58, '#7c2f26'], [46, '#54201f'], [32, '#351316']]) { g.strokeStyle = c; g.lineWidth = w; canyons(g); }
  },
  cut(g) { g.strokeStyle = '#000'; g.lineCap = 'round'; g.lineWidth = 44; canyons(g); },
  districts: [{ x: [-600, -240], z: [-90, 270], fill: 0.5, angle: 0.16 }, { x: [-170, 170], z: [-120, 260], fill: 0.56 }, { x: [240, 600], z: [-90, 270], fill: 0.5, angle: -0.16 }, { x: [110, 470], z: [-480, -200], fill: 0.4, angle: 0.3 }, { x: [-470, -110], z: [-490, -200], fill: 0.3, angle: -0.2 }],
  block: 26,
  ground: { road: 'vec3(.34, .2, .2)', lane: '.22', code: `float deep = (1. - smoothstep(.1, .55, k.r)) * c.a, vein = noise3(vec3(m * .045, uTime * .12)) * .65 + noise3(vec3(m * .14, 7. + uTime * .2)) * .35;
        ipGlow += deep * vec3(1., .3, .08) * smoothstep(.5, .72, vein) * .95;` },
  clouds: { lit: '#ffdcc0', shade: '#c4705a', amount: 0.6 },
  town({ rand, near, yaw }) {
    const t = rand(), turn = yaw + ((rand() * 4) | 0) * 1.5708, s = 0.9 + rand() * 0.25, tint = ['#ffffff', '#ffe0cc', '#ffcdb0', '#f4e6e0'][(rand() * 4) | 0];
    if (t < 0.34) return { shape: HAB, yaw: turn, scale: [s, s, s], r: 6, top: 8.4 * s, tint };
    if (t < 0.48) return { shape: SOLAR, yaw: yaw, scale: [s, s, s], r: 5.6, top: 5 };
    if (t < 0.64) return { shape: HANGAR, yaw: turn, scale: [s, s, s], r: 6.4, top: 5.8 * s, tint };
    if (t < 0.7) return { shape: MAST, scale: [1, 1 + near * 0.6, 1], r: 1.4, top: 23 * (1 + near * 0.6) };
    const h = 0.6 + rand() * 0.6 + near * near * (0.5 + rand() * 1.1); return { shape: BLOCK, yaw: turn, scale: [s, h, s], r: 6, top: 15.4 * h, tint };
  },
  wild: { count: 1500, reach: 950, make({ rand, gap }) {
    const t = rand();
    if (t < 0.15 && gap > 45) { const w = 14 + rand() * 30, h = 26 + rand() * 62 + Math.min(50, gap * 0.1); return { shape: MESA, yaw: rand() * 6, scale: [w, h, w * (0.8 + rand() * 0.5)], r: w * 1.05, top: h, tint: ['#ffffff', '#ffd8c0', '#e8c0b0'][(rand() * 3) | 0] }; }
    const b = 1 + rand() * rand() * 8; return { shape: ROCK, yaw: rand() * 6, scale: [b, b, b], r: b, top: b };
  } },
  routes: {
    maglev: { color: ember, closed: true, points: [[-430, 14, 11], [-300, -14, 14], [-205, -20, 20], [-100, -14, 13], [0, -4, 11], [100, -14, 13], [205, -20, 20], [300, -14, 14], [430, 14, 11], [580, -30, 14], [600, -150, 21], [520, -330, 14], [390, -400, 12], [290, -398, 11], [130, -420, 12], [-60, -430, 13], [-280, -436, 12], [-460, -400, 13], [-590, -250, 21], [-590, -80, 14]] },
    lane: { color: peach, closed: true, points: [[0, 240, 112], [330, 210, 122], [610, 0, 130], [520, -400, 140], [100, -560, 150], [-380, -560, 150], [-640, -250, 140], [-560, 120, 124], [-300, 230, 116]] },
  },
  roads: {
    maglev: { width: 3.4, deck: '#6a474c', stripe: 0.4, stripeColor: '#ffe0c0', every: 24, post({ put, solid, s, i, h, water }) {
      if (water) { for (const x of [-3, 3]) put('solid', B(1.2, h + 9, 1.6), s, x, (h + 9) / 2, hull, true); put('solid', B(8, 1.2, 1.8), s, 0, 9, red); put('beacon', S(0.8, 8, 6), s, 3, 10.4, '#ff4a30'); }
      else { put('solid', C(1, 1.9, h - 1.6, 6), s, 0, (h - 1.6) / 2, steel, true); put('solid', B(6, 1, 2), s, 0, -2, steel); }
      solid(s, 0, water ? 4 : 2, h); if (i % 2) for (const x of [-3.6, 3.6]) put('lamp', S(0.4, 6, 5), s, x, 1.2, '#ffd2a0');
    } },
    lane: { width: 0, every: 1e4, post() {} },
  },
  movers: [{ road: 'maglev', shape: CARGO, count: 36, speed: 30, lanes: 1.7, up: 0.1 }, { road: 'lane', shape: SHUTTLE, count: 9, speed: 34, bob: 1.4 }],
  sites: [
    { // Target Role: the flagship on its pad, with target rings climbing into the sky
      east: 0, south: 66, radius: 94, color: ember, sign: 158, streets: streets(94, 6),
      build(k) {
        const { put, solid, clear, rand } = k;
        put('solid', C(31, 35, 4, 10), 0, 2, 0, dark); put('glow', C(31.4, 31.4, 0.4, 10), 0, 4, 0, ember); solid(0, 0, 33, 4); rocket(put, 0, 4, 0, 2.3); solid(0, 0, 11, 90);
        put('machine', B(6, 92, 6), -24, 46, 0, steel); for (let y = 8; y < 92; y += 7) { put('machine', B(6.8, 0.7, 6.8), -24, y, 0, red); } for (const y of [34, 58, 78]) { put('machine', B(15, 1.6, 2.6), -14.6, y, 0, steel); put('glow', B(15, 0.3, 2.8), -14.6, y - 0.8, 0, ember); } put('beacon', S(1.2, 10, 8), -24, 95, 0, '#ff4a30'); solid(-24, 0, 4.6, 94);
        for (const x of [24, 18]) for (const z of [-20, 20]) if (x === 24) { put('solid', C(2.6, 2.6, 13, 12), x, 10.5, z, hull); put('solid', dome(2.6, 1, 12), x, 17, z, red); solid(x, z, 3, 20); }
        // mission control: a fan of tiered consoles facing the pad
        for (let i = 0; i < 3; i++) put('lit', windows(new T.CylinderGeometry(70 - i * 5, 70 - i * 5, 7, 24, 1, true, 2.3, 1.68), 120, 7, rand()), 0, 3.5 + i * 7, 6, i % 2 ? '#c88468' : hull); put('solid', new T.TorusGeometry(58, 1.2, 6, 30, 1.68).rotateX(Math.PI / 2).rotateY(0.73), 0, 21.5, 6, dark); for (let i = -3; i <= 3; i++) { const a = Math.PI + i * 0.24; solid(Math.sin(a) * 65, 6 + Math.cos(a) * 65, 8, 22); }
        around(9, 66, (x, z, a, i) => { if (clear(x, z) < 13 || z < -26 || (z > 34 && Math.abs(x) < 28)) return; const h = 22 + (i % 3) * 12; put('lit', windows(C(5.6, 7, h, 10), 42, h, rand()), x, h / 2, z, i % 2 ? hull : '#c88468'); put('solid', C(8, 6, 3, 10), x, h + 1, z, dark); put('glow', hoop(8, 0.3, 26), x, h + 1.6, z, ember); put('solid', C(0.1, 0.4, 9, 5), x, h + 7, z, steel); solid(x, z, 7.4, h + 3); });
        return (add, animate) => {
          [106, 122, 140].forEach((y, i) => { const r = moving(k, add, 0, 0, y, mesh(hoop(13 + i * 5, 0.6, 64), glow(i % 2 ? '#fff1d8' : ember)), mesh(hoop(8 + i * 3, 0.25, 48), glow(peach, 0.6))); animate((t) => { r.rotation.x = Math.sin(t * 0.4 + i) * 0.1; r.scale.setScalar(1 + Math.sin(t * 1.4 - i * 0.7) * 0.05); }); });
          const steam = Array.from({ length: 10 }, () => mesh(new T.IcosahedronGeometry(3, 1), new T.MeshBasicMaterial({ color: '#ffe4d0', transparent: true, opacity: 0.3, depthWrite: false }))); moving(k, add, 0, 0, 5, ...steam);
          animate((t) => steam.forEach((m, i) => { const u = (t * 0.16 + i / 10) % 1, a = i * 2.4; m.position.set(Math.sin(a) * (8 + u * 22), u * 9, Math.cos(a) * (8 + u * 22)); m.scale.setScalar(0.5 + u * 1.8); m.material.opacity = 0.34 * (1 - u) * Math.min(1, u * 6); }));
        };
      },
    },
    { // Focus Areas: an engineering yard with one named bay for each area
      east: -430, south: 82, radius: 90, color: cyan, sign: 82, streets: streets(90, 6),
      build(k, st) {
        const { put, solid, clear } = k, areas = st.lines.join(' ').replace(/\.$/, '').split(/,\s*(?:and\s+)?/), n = areas.length, spots = [];
        put('solid', C(16, 18, 3, 6), 0, 1.5, 0, dark); put('lit', windows(C(7, 9, 34, 6), 46, 34), 0, 19, 0, '#c88468'); put('solid', C(14, 9, 6, 6), 0, 39, 0, hull); put('glow', C(14.4, 14.4, 0.5, 6), 0, 42, 0, cyan); solid(0, 0, 13, 44);
        around(n, 50, (x, z, a, i) => {
          if (clear(x, z) < 13) { x *= 1.24; z *= 1.24; }
          put('solid', C(11, 11, 20, 20).rotateX(Math.PI / 2).scale(1, 0.95, 1), x, 0.5, z, i % 2 ? '#d9a78c' : hull, a); put('lit', windows(B(15, 7, 0.8), 15, 7), x + Math.sin(a) * 10.2, 3.6, z + Math.cos(a) * 10.2, dark, a); put('glow', ring(11.2, 0.4, 28, Math.PI), x + Math.sin(a) * 10.2, 0.5, z + Math.cos(a) * 10.2, i % 2 ? ember : cyan, a); for (const s of [-1, 1]) put('solid', ring(11.3, 0.5, 24, Math.PI), x + Math.sin(a) * 5 * s, 0.5, z + Math.cos(a) * 5 * s, red, a);
          solid(x, z, 11.6, 11.4); spots.push([x, z]);
        }, Math.PI / n);
        return (add, animate) => {
          areas.forEach((text, i) => { const [x, z] = spots[i]; caption(k, add, text[0].toUpperCase() + text.slice(1), x, 18, z, i % 2 ? ember : cyan, 25); });
          const dish = mesh(new T.SphereGeometry(9, 24, 8, 0, tau, 0, 1.05).rotateX(Math.PI).translate(0, 9, 0).rotateX(0.85), matte(hull, { side: T.DoubleSide })), g = moving(k, add, 0, 0, 43, dish, mesh(S(0.9, 8, 6).translate(0, 7, 0).rotateX(0.85), glow(ember)), mesh(C(0.8, 1.6, 4, 8), matte(steel))); animate((t) => { g.rotation.y = t * 0.35; });
          const arms = [0, 1, 2].map((i) => { const a = i * 2.1 + 0.5, turn = new T.Group(), up = new T.Group(), m = matte(ember, { userData: { surge: 'machine' } }); turn.add(mesh(B(3, 3, 3), matte(hull), 0, 1.5, 0), up); up.position.y = 3; up.add(mesh(B(1.4, 10, 1.4), m, 0, 5, 0), mesh(B(1.1, 1.1, 8), m, 0, 9.6, 3.6), mesh(oct(0.8), glow('#dff4ff'), 0, 9.6, 8)); moving(k, add, Math.sin(a) * 27, Math.cos(a) * 27, 0, turn); return [turn, up]; });
          animate((t) => arms.forEach(([turn, up], i) => { turn.rotation.y = Math.sin(t * 0.5 + i * 2) * 1.8; up.rotation.x = 0.2 + Math.sin(t * 0.8 + i) * 0.35; }));
        };
      },
    },
    { // Next Milestone: the next ship, still being assembled
      east: 430, south: 82, radius: 90, color: '#ffd36e', sign: 104, streets: streets(90, 6),
      build(k) {
        const { put, solid, clear, rand } = k;
        put('solid', C(27, 30, 3, 8), 0, 1.5, 0, dark); solid(0, 0, 29, 3); put('solid', C(8.4, 6, 12, 22), 0, 11, 0, hull); put('solid', C(8.7, 8.7, 4, 22), 0, 19, 0, red); put('lit', windows(C(8.5, 8.4, 14, 22), 52, 14), 0, 28, 0, hull); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; put('solid', B(1.3, 17, 10), Math.sin(a) * 10.5, 11, Math.cos(a) * 10.5, red, a); }
        for (let y = 38; y <= 66; y += 5.6) { const r = 8.5 - ((y - 38) / 28) ** 2 * 4.4; put('solid', hoop(r, 0.4, 26), 0, y, 0, steel); } for (let i = 0; i < 8; i++) { const a = (i / 8) * tau; put('solid', B(0.5, 28, 0.5), Math.sin(a) * 7.4, 50, Math.cos(a) * 7.4, steel, a); } solid(0, 0, 11, 68); // open ribs where the hull is not closed yet
        for (const [x, z] of [[-18, -14], [18, -14], [-18, 14], [18, 14]]) { put('machine', B(1.2, 60, 1.2), x, 30, z, '#ffd36e'); solid(x, z, 1.4, 60); } for (let y = 9; y <= 57; y += 12) { for (const z of [-14, 14]) put('machine', B(36, 0.7, 1), 0, y, z, '#ffd36e'); for (const x of [-18, 18]) put('machine', B(1, 0.7, 28), x, y, 0, '#ffd36e'); }
        for (const [x, z, h] of [[-36, -10, 74], [37, 14, 66]]) { for (const a of [-1.2, 1.2]) for (const b of [-1.2, 1.2]) put('machine', B(0.5, h, 0.5), x + a, h / 2, z + b, ember); for (let y = 4; y < h; y += 5) put('machine', B(2.8, 0.4, 2.8), x, y, z, ember); put('beacon', S(0.9, 8, 6), x, h + 6, z, '#ff4a30'); solid(x, z, 2.2, h + 3); }
        around(10, 68, (x, z, a, i) => { if (clear(x, z) < 12 || (z > 32 && Math.abs(x) < 28)) return; if (i % 2) { put('solid', C(4.6, 4.6, 12, 16), x, 6, z, hull); put('solid', dome(4.6, 0.8, 14), x, 12, z, red); solid(x, z, 5, 16); } else { const h = 16 + rand() * 12; put('lit', windows(B(11, h, 11), 11, h, rand()), x, h / 2, z, '#c88468', a); put('solid', B(12, 1, 12), x, h, z, dark, a); solid(x, z, 7.6, h + 1); } });
        for (let i = 0; i < 26; i++) { const a = 0.8 + rand() * 4.7, r = 34 + rand() * 18, x = Math.sin(a) * r, z = Math.cos(a) * r; if (clear(x, z) > 8) for (let y = 0; y < 1 + (i % 3); y++) put('loose', B(4.4, 2, 2.6), x, 1 + y * 2.1, z, [red, hull, '#ffd36e', steel][i % 4], a); }
        return (add, animate) => {
          for (const [x, z, h, i] of [[-36, -10, 74, 0], [37, 14, 66, 1]]) { const m = matte(ember, { userData: { surge: 'machine' } }), load = mesh(hoop(5, 0.5, 20), matte(steel), 0, -14, 30), rope = mesh(B(0.2, 14, 0.2), glow('#ffe4d0'), 0, -7, 30), g = moving(k, add, x, z, h + 2, mesh(B(1.4, 1.4, 42), m, 0, 0, 12), mesh(B(3, 3, 5), matte(dark), 0, -0.6, -9), rope, load); animate((t) => { g.rotation.y = (i ? 3.9 : 0.9) + Math.sin(t * 0.16 + i * 2) * 0.8; }); }
          const n = 16, sparks = Array.from({ length: n }, () => mesh(oct(0.5), glow('#fff0c0'))); moving(k, add, 0, 0, 40, ...sparks); animate((t) => sparks.forEach((m, i) => { const u = (t * 1.3 + i / n) % 1, a = Math.floor(t * 0.5 + i / n) * 2.3 + (i % 3) * 0.3; m.position.set(Math.sin(a) * (8 + u * 5), -u * u * 16 + (i % 4), Math.cos(a) * (8 + u * 5)); m.scale.setScalar(1 - u); }));
        };
      },
    },
    { // Connect: a field of dishes talking to the rest of the galaxy
      east: 290, south: -325, radius: 84, color: '#9fe8ff', sign: 96, streets: streets(84, 5),
      build(k) {
        const { put, solid, clear } = k;
        put('solid', C(20, 23, 4, 12), 0, 2, 0, dark); put('lit', windows(C(13, 15, 12, 12), 88, 12), 0, 10, 0, hull); put('solid', C(4, 9, 14, 12), 0, 23, 0, steel); solid(0, 0, 18, 30); solid(0, 0, 12, 60); put('glow', hoop(15.4, 0.4, 40), 0, 16, 0, cyan);
        around(6, 52, (x, z, a, i) => { if (clear(x, z) < 14 || (z > 38 && Math.abs(x) < 24)) return; put('solid', C(1.6, 3.2, 11, 8), x, 5.5, z, steel); const tilt = 0.8; put('solid', new T.SphereGeometry(10, 22, 7, 0, tau, 0, 1.02).rotateX(Math.PI).translate(0, 10, 0).rotateX(tilt), x, 11.5, z, i % 2 ? hull : '#ffd9c0', a); put('solid', C(0.2, 0.2, 7, 5).translate(0, 4, 0).rotateX(tilt), x, 11.5, z, red, a); put('glow', S(1, 8, 6).translate(0, 7.8, 0).rotateX(tilt), x, 11.5, z, cyan, a); solid(x, z, 8.4, 20); }, 0.5);
        return (add, animate) => {
          const g = moving(k, add, 0, 0, 30, mesh(new T.SphereGeometry(22, 32, 10, 0, tau, 0, 1).rotateX(Math.PI).translate(0, 22, 0).rotateX(0.7), matte(hull, { side: T.DoubleSide })), mesh(S(1.8, 10, 8).translate(0, 17, 0).rotateX(0.7), glow(cyan)), mesh(C(0.4, 0.4, 16, 6).translate(0, 8, 0).rotateX(0.7), matte(red)));
          const waves = Array.from({ length: 4 }, () => mesh(ring(4, 0.3, 40), glow(cyan, 0.7))); const beam = new T.Group(); beam.rotation.x = 0.7; beam.add(...waves); g.add(beam);
          animate((t) => { g.rotation.y = Math.sin(t * 0.14) * 1.1; waves.forEach((m, i) => { const u = (t * 0.3 + i / 4) % 1; m.rotation.x = Math.PI / 2; m.position.y = 18 + u * 48; m.scale.setScalar(0.7 + u * 2.6); m.material.opacity = 0.7 * (1 - u); }); });
        };
      },
    },
  ],
  extras: [
    { // The launch field: ships leave from here every few seconds
      east: -290, south: -335, radius: 92, color: ember, streets: streets(92, 4),
      build(k) {
        const { put, solid, clear } = k, pads = [[-34, 8], [34, 8], [0, 48]];
        for (const [x, z] of pads) { put('solid', C(14, 16, 2.6, 8), x, 1.3, z, dark); put('glow', hoop(12, 0.3, 40), x, 2.8, z, ember); put('machine', B(2.4, 40, 2.4), x + 11, 20, z, steel); for (let y = 6; y < 40; y += 6) put('machine', B(3, 0.5, 3), x + 11, y, z, red); put('beacon', S(0.9, 8, 6), x + 11, 41.4, z, '#ff4a30'); solid(x + 11, z, 2.4, 41); solid(x, z, 15, 2.6); }
        put('lit', windows(B(44, 34, 20), 44, 34), 0, 17, -44, '#c88468'); put('solid', B(46, 2, 22), 0, 35, -44, dark); put('solid', B(13, 26, 1), 0, 13, -33.6, hull); put('glow', B(46.4, 0.4, 22.4), 0, 33.8, -44, ember); solid(-12, -44, 13, 36); solid(12, -44, 13, 36);
        for (const x of [-60, 60]) if (clear(x, -30) > 12) { put('solid', S(8, 20, 14), x, 11, -30, hull); put('solid', C(6, 7, 5, 12), x, 2.5, -30, steel); solid(x, -30, 8.4, 19); }
        return (add, animate) => {
          const parts = proto((p) => rocket(p, 0, 0, 0, 1)), ships = pads.map(([x, z], i) => {
            const ship = new T.Group(); ship.add(new T.Mesh(parts.solid, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true })), new T.Mesh(parts.glow, new T.MeshBasicMaterial({ vertexColors: true })));
            const flame = mesh(C(1.8, 0.1, 16, 12).translate(0, -8, 0), glow('#ffb347', 0.85)), core = mesh(C(1, 0.05, 9, 10).translate(0, -4.5, 0), glow('#fff4d0')), puffs = Array.from({ length: 16 }, () => mesh(new T.IcosahedronGeometry(3, 1), new T.MeshLambertMaterial({ color: '#ffe0cc', emissive: '#6a3020', transparent: true, depthWrite: false })));
            ship.add(flame, core); moving(k, add, x, z, 2.6, ship, ...puffs); return { ship, flame, core, puffs, i, count: -1, born: puffs.map(() => ({ y: 0, u: 9, a: 0 })) };
          });
          animate((t, dt) => { for (const s of ships) {
            const u = (t + s.i * 11) % 33, up = Math.max(0, u - 9), y = up * up * 1.9, lit = u > 7 && y < 900; // stands, ignites at 7 s, lifts off at 9 s; the next one rises onto the pad after it is gone
            s.ship.position.y = u < 4 ? -38 * (1 - u / 4) ** 2 : y; s.ship.visible = y < 900; s.flame.visible = s.core.visible = lit; const f = 0.8 + Math.sin(t * 40) * 0.12 + Math.min(1, up / 3); s.flame.scale.set(1 + up * 0.03, f, 1 + up * 0.03); s.core.scale.y = f;
            s.puffs.forEach((m, j) => { const b = s.born[j]; b.u += dt * 0.32; if (b.u > 1 && lit && y < 190 && Math.random() < 0.3) { b.u = 0; b.y = y; b.a = Math.random() * tau; } m.visible = b.u <= 1; if (!m.visible) return; const wide = b.y < 12 ? 24 : 5; m.position.set(Math.sin(b.a) * (2 + b.u * wide), Math.max(1, b.y - 6) + b.u * 4, Math.cos(b.a) * (2 + b.u * wide)); m.scale.setScalar(0.7 + b.u * 2.6); m.material.opacity = 0.75 * (1 - b.u); });
          } });
        };
      },
    },
  ],
};
