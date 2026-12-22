// Tech Nexus (Skills): a violet metropolis laid out like a circuit board. Districts sit on chip plates between glowing
// channels, data packets race along the highways, and crystal grows wherever nothing is built.
import * as T from '../../vendor/three.min.js';
import { ticker, stand } from '../innovation-cities.js';
import { B, C, S, ring, hoop, oct, crystal, windows, proto, plaza, caption, moving, glow, matte, mesh, around, tau } from './parts.js';

const violet = '#b07bff', lilac = '#d9c2ff', cyan = '#66e6ff', pink = '#ff7ae0', plum = '#4a2a86', night = '#2a1556', slate = '#6b52a8';

const RACK = proto((put) => { put('lit', windows(B(8, 14, 8), 8, 14), 0, 7, 0, slate); put('solid', B(8.8, 0.8, 8.8), 0, 14.2, 0, plum); put('glow', B(9, 0.22, 9), 0, 13.6, 0, cyan); for (const x of [-4.2, 4.2]) put('glow', B(0.22, 13, 0.6), x, 7, 4.1, violet); });
const SPIRE = proto((put) => { put('lit', windows(C(3.6, 4.6, 16, 6), 26, 16), 0, 8, 0, plum); put('solid', crystal(3.7, 9, 6), 0, 20.5, 0, violet); put('glow', C(3.9, 3.9, 0.4, 6), 0, 16, 0, pink); });
const CHIP = proto((put) => { put('solid', B(9, 2.2, 9), 0, 1.1, 0, night); put('solid', B(6, 1, 6), 0, 2.7, 0, slate); put('glow', B(6.3, 0.2, 6.3), 0, 2.3, 0, cyan); for (let i = -1; i <= 1; i++) { put('solid', B(11, 0.5, 0.8), 0, 0.5, i * 3, lilac); put('solid', B(0.8, 0.5, 11), i * 3, 0.5, 0, lilac); } put('solid', crystal(1.6, 5, 6), 0, 5.6, 0, violet); });
const SHARD = proto((put) => { put('solid', crystal(1, 5, 6), 0, 2.5, 0, '#a873ff'); put('solid', crystal(0.6, 3.2, 6).rotateZ(-0.4), 0.9, 1.4, 0.2, '#8a55e6'); put('solid', crystal(0.5, 2.6, 6).rotateZ(0.5), -0.9, 1.1, -0.3, '#c79bff'); });
const COURIER = proto((put) => { put('solid', oct(1).scale(1.4, 0.8, 3), 0, 1.6, 0, lilac); put('glow', B(0.5, 0.4, 5), 0, 1.7, 0, cyan); put('glow', B(3, 0.24, 0.6), 0, 1.6, 1.8, pink); });

// chip plates: rectangles with cut corners
const plate = (x, z, w, h) => { const c = 26; return [[x - w + c, z - h], [x + w - c, z - h], [x + w, z - h + c], [x + w, z + h - c], [x + w - c, z + h], [x - w + c, z + h], [x - w, z + h - c], [x - w, z - h + c]]; };
const PLATES = [[0, 40, 196, 190], [-430, 70, 190, 176], [430, 70, 190, 176], [-300, -330, 214, 160], [30, -350, 76, 130], [315, -330, 176, 160], [0, 400, 150, 96], [-420, 410, 200, 110], [420, 410, 200, 110], [-760, -160, 92, 330], [760, -160, 92, 330], [0, -640, 420, 96], [-740, 330, 80, 120], [740, 330, 80, 120]];
const streets = (r, spokes) => plaza(r, { base: 'rgba(52,28,104,1)', road: '#1a0d3a', mark: '#a98bff', light: cyan, spokes, extra(g, lights) {
  // circuit traces running out from the middle
  g.strokeStyle = lights ? '#c45bff' : '#3f2380'; g.lineWidth = lights ? 0.6 : 1.6;
  for (let i = 0; i < 28; i++) { const a = (i / 28) * tau, x = Math.round(Math.sin(a) * r * 0.36 / 4) * 4, z = Math.round(Math.cos(a) * r * 0.36 / 4) * 4, e = r * (0.6 + (i % 3) * 0.12), X = Math.sin(a) * e, Z = Math.cos(a) * e, d = Math.min(Math.abs(X - x), Math.abs(Z - z)); g.beginPath(); g.moveTo(x, z); g.lineTo(x + Math.sign(X - x) * d, z + Math.sign(Z - z) * d); g.lineTo(X, Z); g.stroke(); g.beginPath(); g.arc(X, Z, 1.2, 0, tau); g.stroke(); }
} });

export const NEXUS = {
  rough: 0,
  land: PLATES.map((p) => plate(...p)),
  parks: [[-120, 150, 22], [120, 150, 22], [-520, -20, 22], [520, -20, 22]],
  paint(g, { land, W, inside, outline, hash }) {
    g.fillStyle = '#2b1170'; g.fillRect(-W, -W, W * 2, W * 2);
    for (const [w, c] of [[44, 'rgba(96,54,200,.4)'], [16, 'rgba(120,92,240,.5)']]) { g.strokeStyle = c; g.lineWidth = w; for (const p of land) { outline(p); g.stroke(); } }
    land.forEach((p, i) => inside(p, () => {
      g.fillStyle = '#5a3799'; g.fillRect(-W, -W, W * 2, W * 2);
      for (let k = 0; k < 420; k++) { const x = (hash(k * 1.31 + i * 7) * 2 - 1) * 860, z = (hash(k * 2.17 + i * 3) * 2 - 1) * 760, s = 10 + hash(k * 5.3) * 44; g.fillStyle = ['rgba(126,82,206,.35)', 'rgba(52,28,104,.45)', 'rgba(160,120,232,.22)'][k % 3]; g.fillRect(x, z, s, s * 0.5); }
      g.strokeStyle = '#c3a2ff'; g.lineWidth = 9; outline(p); g.stroke(); g.strokeStyle = '#3d2380'; g.lineWidth = 4; outline(p); g.stroke();
    }));
  },
  block: 25,
  districts: PLATES.slice(0, 9).map(([x, z, w, h], i) => ({ x: [x - w + 10, x + w - 10], z: [z - h + 10, z + h - 10], fill: i < 6 ? 0.74 : 0.42 })),
  // channels glow and flow; streets carry traces of light
  ground: {
    road: 'vec3(.1, .05, .22)', lane: '0.',
    code: `float open = (1. - smoothstep(.3, .6, k.r)) * c.a; float flow = noise3(vec3(m * .02, uTime * .25)) * .6 + noise3(vec3(m * .06 + uTime * vec2(.3, .1), 3.)) * .4;
        ipGlow += open * mix(vec3(.18, .06, .62), vec3(.25, .75, 1.), smoothstep(.52, .82, flow)) * .5;
        float trace = smoothstep(.47 - px, .47 + px * .5, edge) * town; ipGlow += trace * mix(vec3(.2, .75, 1.), vec3(.85, .3, 1.), step(.5, hash13(vec3(cell, 9.)))) * (.45 + .55 * step(.86, fract((f.x > f.y ? b.y : b.x) * .5 - uTime * .3 + hash13(vec3(cell.x, cell.y, 2.))))) * smoothstep(.09, .02, px);`,
  },
  clouds: { lit: '#e6d2ff', shade: '#8a66cc', amount: 0.62 },
  town({ rand, near, yaw }) {
    const t = rand(), s = 0.85 + rand() * 0.3, turn = yaw + ((rand() * 4) | 0) * 1.5708, tint = ['#ffffff', '#e0d0ff', '#c7f0ff', '#ffd6f4'][(rand() * 4) | 0];
    if (t < 0.24) return { shape: CHIP, yaw: turn, scale: [s, s, s], r: 6, top: 8 * s, tint };
    const h = 0.55 + rand() * 0.6 + near * near * (0.5 + rand() * 1.6);
    return t < 0.68 ? { shape: RACK, yaw: turn, scale: [s, h, s], r: 5.6, top: 14.6 * h, tint } : { shape: SPIRE, yaw: turn, scale: [s, h, s], r: 5, top: 25 * h, tint };
  },
  wild: { count: 2600, make({ rand, gap }) { const s = 1.4 + rand() * 2.4 + (gap > 150 && rand() < 0.16 ? 5 : 0); return { shape: SHARD, yaw: rand() * 6.28, scale: [s, s * (0.9 + rand() * 1.1), s], r: s * 1.4, top: s * 5, tint: ['#ffffff', '#b8f2ff', '#ffc4f2'][(rand() * 3) | 0] }; } },
  routes: {
    bus: { color: cyan, closed: true, points: [[-430, 14, 11], [-215, -8, 17], [0, -20, 12], [215, -8, 17], [430, 14, 11], [590, -40, 14], [640, -190, 18], [520, -390, 14], [315, -396, 12], [170, -420, 16], [30, -414, 12], [-110, -420, 16], [-300, -396, 12], [-520, -390, 14], [-640, -190, 18], [-590, -40, 14]] },
    link: { color: pink, closed: true, points: [[-250, -150, 30], [0, -170, 34], [250, -150, 30], [330, 40, 32], [250, 250, 27], [0, 300, 24], [-250, 250, 27], [-330, 40, 32]] },
  },
  roads: {
    bus: { width: 4.4, deck: '#3a2270', stripe: 0.5, stripeColor: '#c9f5ff', every: 27, post({ put, solid, s, i, h }) { put('solid', C(1, 1.6, h, 6), s, 0, h / 2, plum, true); put('glow', C(1.35, 1.35, 0.5, 6), s, 0, h * 0.55, i % 2 ? pink : cyan, true); solid(s, 0, 2, h); } },
    link: { width: 2.2, deck: '#4a2a86', stripe: 0.3, stripeColor: '#ffd0f6', every: 44, post({ put, solid, s, h }) { put('solid', C(0.6, 1.8, h, 6), s, 0, h / 2, slate, true); put('glow', oct(1.6), s, 0, 4, pink); solid(s, 0, 2, h); } },
  },
  movers: [{ road: 'bus', shape: COURIER, count: 44, speed: 74, lanes: 2.2 }, { road: 'link', shape: COURIER, count: 20, speed: 96, up: 0.2 }],
  sites: [
    { // Software Development: the processor at the centre of the board, with the crystal core from the first version
      east: 0, south: 40, radius: 96, color: violet, sign: 136, streets: streets(96, 8),
      build(k, st) {
        const { put, solid, clear, rand } = k;
        put('solid', B(62, 4, 62), 0, 2, 0, night); put('solid', B(48, 4, 48), 0, 6, 0, plum); put('glow', B(48.6, 0.4, 48.6), 0, 8, 0, cyan);
        for (let i = -7; i <= 7; i++) for (const e of [-1, 1]) { put('solid', B(1.6, 1, 7), i * 4, 1.4, e * 34, lilac); put('solid', B(7, 1, 1.6), e * 34, 1.4, i * 4, lilac); }
        for (const x of [-17, 17]) for (const z of [-17, 17]) { put('lit', windows(B(9, 58, 9), 9, 58, rand()), x, 37, z, slate); put('solid', crystal(6.2, 14, 4).rotateY(Math.PI / 4), x, 73, z, violet); for (const y of [22, 40, 58]) put('glow', B(9.6, 0.5, 9.6), x, y, z, y === 40 ? pink : cyan); solid(x, z, 6, 78); }
        solid(0, 0, 33, 8.4);
        around(12, 66, (x, z, a, i) => { if (clear(x, z) < 13 || (z > 44 && Math.abs(x) < 24)) return; const h = 24 + ((i * 7) % 5) * 7; put('lit', windows(C(5, 6, h, 6), 32, h, rand()), x, h / 2, z, i % 2 ? plum : slate, a); put('solid', crystal(5.2, 11, 6), x, h + 5.5, z, i % 2 ? '#c79bff' : '#7fd8ff', a); put('glow', C(5.4, 5.4, 0.5, 6), x, h, z, i % 2 ? pink : cyan, a); solid(x, z, 6.4, h + 8); });
        return (add, animate) => {
          const heart = mesh(new T.IcosahedronGeometry(9, 0), matte('#cfa8ff', { emissive: '#7a3ff0' })), rings = [13, 16.5, 20].map((r, i) => mesh(ring(r, 0.3, 72), glow(i % 2 ? cyan : violet))), core = moving(k, add, 0, 0, 58, heart, ...rings);
          animate((t) => { heart.rotation.y = t * 0.4; rings.forEach((m, i) => { m.rotation.x = i * 0.9 + t * (0.25 + i * 0.1); m.rotation.y = t * 0.2 * (i + 1); }); core.position.y = Math.sin(t * 0.8) * 1.4; });
          const band = stand(k, 0, 0, 14), tk = ticker(`${st.lines.join('  ·  ')}  ·  `.toUpperCase(), cyan, 36, 4.4); band.add(tk.mesh); add(band); animate(tk.tick);
        };
      },
    },
    { // Data & Reporting: a skyline that is a chart
      east: -430, south: 70, radius: 88, color: cyan, sign: 104, streets: streets(88, 6),
      build(k, st) {
        const { put, solid, rand } = k, n = st.lines.length, tones = [cyan, violet, pink, '#8affd8', '#ffd36e'], tall = [34, 50, 42, 66, 78], tip = [];
        put('solid', B(82, 3, 22), 0, 1.5, 4, night); put('glow', B(82.6, 0.3, 22.6), 0, 3, 4, cyan);
        for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 15, h = tall[i % 5]; put('lit', windows(B(10, h, 10), 10, h, rand()), x, 3 + h / 2, 4, slate); put('glow', B(10.6, 1, 10.6), x, 3 + h, 4, tones[i % 5]); put('glow', B(0.6, h, 0.6), x + 5, 3 + h / 2, 9.2, tones[i % 5]); solid(x, 4, 6, h + 4); tip.push([x, h + 11]); }
        for (let i = 1; i < n; i++) { const [x0, y0] = tip[i - 1], [x1, y1] = tip[i], l = Math.hypot(x1 - x0, y1 - y0); put('glow', B(l, 0.7, 0.7).rotateZ(Math.atan2(y1 - y0, x1 - x0)), (x0 + x1) / 2, (y0 + y1) / 2, 4, '#fff3c0'); }
        for (const [x, y] of tip) put('glow', oct(2), x, y, 4, '#ffffff');
        return (add, animate) => {
          const pie = new T.Group(); let a = 0; [0.38, 0.27, 0.2, 0.15].forEach((p, i) => { const m = mesh(new T.CylinderGeometry(13, 13, 2.4, 28, 1, false, a, p * tau - 0.05), matte(tones[i], { emissive: tones[i], emissiveIntensity: 0.4, side: T.DoubleSide })); m.position.set(Math.sin(a + p * tau / 2) * 0.9, 0, Math.cos(a + p * tau / 2) * 0.9); pie.add(m); a += p * tau; });
          pie.rotation.x = 1.15; const g = moving(k, add, -58, 26, 27, pie); animate((t) => { pie.rotation.y = t * 0.25; g.position.y = Math.sin(t * 0.7); });
          st.lines.forEach((text, i) => caption(k, add, text, tip[i][0], tip[i][1] + 7 + (i % 2) * 5, 4, tones[i % 5], 17));
        };
      },
    },
    { // Technical Foundations: a stepped base carrying meshed gears
      east: 430, south: 70, radius: 88, color: '#ffd36e', sign: 100, streets: streets(88, 6),
      build(k, st) {
        const { put, solid, rand, clear } = k;
        [[56, 0], [46, 5], [36, 10], [26, 15]].forEach(([w, y], i) => { put(i % 2 ? 'solid' : 'lit', i % 2 ? B(w, 5, w) : windows(B(w, 5, w), w, 5, rand()), 0, y + 2.5, 0, i % 2 ? plum : slate, 0); put('glow', B(w + 0.5, 0.35, w + 0.5), 0, y + 5, 0, i % 2 ? pink : cyan); solid(0, 0, w * 0.62, y + 5); });
        around(8, 62, (x, z, a, i) => { if (clear(x, z) < 13 || (z > 44 && Math.abs(x) < 24)) return; const h = 18 + (i % 3) * 9; put('lit', windows(B(11, h, 11), 11, h, rand()), x, h / 2, z, slate, a); put('solid', B(12.4, 1.4, 12.4), x, h, z, lilac, a); put('glow', B(12.6, 0.3, 12.6), x, h - 0.9, z, '#ffd36e', a); solid(x, z, 7.6, h + 1); });
        const gear = (r, teeth, color) => { const g = new T.Group(), m = matte(color, { emissive: '#3a1c70' }); g.add(mesh(ring(r, r * 0.17, 40), m)); for (let i = 0; i < teeth; i++) { const a = (i / teeth) * tau, t = mesh(B(r * 0.24, r * 0.26, r * 0.3), m, Math.cos(a) * r * 1.24, Math.sin(a) * r * 1.24); t.rotation.z = a; g.add(t); } for (let i = 0; i < 3; i++) { const s = mesh(B(r * 2, r * 0.13, r * 0.13), m); s.rotation.z = (i / 3) * Math.PI; g.add(s); } g.add(mesh(oct(r * 0.26), glow('#ffd36e'))); return g; };
        return (add, animate) => {
          const G = [[-9, 36, 11, 12, '#c79bff', 1], [11.6, 43, 7, 8, '#ffd36e', -1.5], [6, 61, 8.4, 10, '#7fd8ff', 1.3]].map(([x, y, r, n, c, v]) => { const g = gear(r, n, c); const h = moving(k, add, 0, 0, 0, g); g.position.set(x, y, 0); return [g, v, h]; });
          animate((t) => { for (const [g, v] of G) g.rotation.z = t * 0.35 * v; });
          st.lines.forEach((text, i) => { const a = -1.15 + (i / Math.max(1, st.lines.length - 1)) * 2.3; caption(k, add, text, Math.sin(a) * 36, 25 + (i % 2) * 6, Math.cos(a) * 30, i % 2 ? '#ffd36e' : cyan, 20); });
        };
      },
    },
    { // Professional Skills: one hub, with a pod for every skill, all linked
      east: -300, south: -325, radius: 86, color: pink, sign: 88, streets: streets(86, 5),
      build(k, st) {
        const { put, solid } = k, n = st.lines.length, spots = [];
        put('solid', C(13, 16, 4, 30), 0, 2, 0, night); put('lit', windows(C(8, 10, 26, 20), 56, 26), 0, 17, 0, slate); put('solid', S(13, 24, 16), 0, 38, 0, violet); put('glow', hoop(14.4, 0.5, 48), 0, 38, 0, pink); solid(0, 0, 13.4, 52);
        around(n, 42, (x, z, a, i) => {
          const y = 20 + (i % 2) * 7; spots.push([x, y, z]);
          put('solid', C(1.4, 2.6, y, 8), x, y / 2, z, slate); put('solid', S(7.2, 18, 12), x, y, z, i % 2 ? '#8a6bd6' : '#a988ee'); put('glow', hoop(8, 0.32, 32), x, y, z, i % 2 ? cyan : pink); solid(x, z, 7.6, y + 8);
          const l = 23, dy = 38 - y; put('glow', B(0.7, 0.7, Math.hypot(l, dy) + 6).rotateX(Math.atan2(-dy, -l)), x * 0.6, (y + 38) / 2, z * 0.6, cyan, a);
        }, 0.63);
        return (add, animate) => {
          st.lines.forEach((text, i) => { const [x, y, z] = spots[i]; caption(k, add, text, x, y + 13, z, i % 2 ? cyan : pink, 21); });
          const orbit = moving(k, add, 0, 0, 38, ...Array.from({ length: 10 }, (_, i) => mesh(oct(1.2), glow(i % 2 ? cyan : '#ffffff'), Math.sin((i / 10) * tau) * 21, 0, Math.cos((i / 10) * tau) * 21)), mesh(hoop(21, 0.16, 64), glow(pink, 0.6)));
          animate((t) => { orbit.rotation.y = t * 0.4; orbit.rotation.z = Math.sin(t * 0.3) * 0.2; });
        };
      },
    },
    { // Languages: one broadcast spire per language, in conversation
      east: 30, south: -350, radius: 66, color: '#8affd8', sign: 104, streets: streets(66, 4),
      build(k, st) {
        const { put, solid } = k, tones = [cyan, pink, '#ffd36e', '#8affd8'], n = st.lines.length, spots = st.lines.map((_, i) => (i - (n - 1) / 2) * 34);
        spots.forEach((x, i) => { put('solid', C(9, 11, 3, 8), x, 1.5, 0, night); put('lit', windows(C(3.6, 7, 50, 8), 34, 50, i * 0.3), x, 28, 0, i % 2 ? '#7a5cc4' : slate); put('solid', crystal(3.8, 14, 8), x, 60, 0, i % 2 ? '#ffb0ec' : '#9fe8ff'); for (const y of [16, 30, 44]) put('glow', hoop(7.6 - y * 0.06, 0.3, 24), x, y, 0, tones[i % 4]); solid(x, 0, 7.4, 62); });
        return (add, animate) => {
          spots.forEach((x, i) => { const g = stand(k, x, 0, 38), tk = ticker(`${st.lines[i].toUpperCase()}  ·  `.repeat(4), tones[i % 4], 9.4, 4.6); g.add(tk.mesh); add(g); animate((t) => tk.tick(i % 2 ? t : -t)); caption(k, add, st.lines[i], x, 73, 0, tones[i % 4], 20); });
          const bits = Array.from({ length: 12 }, (_, i) => mesh(oct(0.8), glow(tones[i % 2]))); moving(k, add, 0, 0, 52, ...bits);
          animate((t) => bits.forEach((m, i) => { let u = (t * 0.22 + i / 12) % 1; if (i % 2) u = 1 - u; m.position.set(spots[0] + (spots[n - 1] - spots[0]) * u, Math.sin(u * Math.PI) * 13, 0); }));
        };
      },
    },
    { // Current Training: crystals still growing, one for each area of growth
      east: 315, south: -325, radius: 86, color: '#9fe8ff', sign: 90, streets: streets(86, 6),
      build(k, st) {
        const { put, solid, clear } = k, spots = [];
        put('solid', C(34, 37, 3, 12), 0, 1.5, 0, night); put('glow', C(34.6, 34.6, 0.4, 12), 0, 3, 0, cyan);
        around(st.lines.length, 23, (x, z, a, i) => { put('solid', C(6.4, 7.6, 3, 6), x, 4.4, z, plum); put('glow', C(6.8, 6.8, 0.3, 6), x, 6, z, i % 2 ? pink : cyan); spots.push([x, z]); solid(x, z, 5.4, 34); for (const b of [-1, 1]) put('machine', C(0.25, 0.25, 34, 5), x + Math.cos(a) * 6.8 * b, 20, z - Math.sin(a) * 6.8 * b, lilac); put('machine', B(14, 0.5, 0.5), x, 36, z, lilac, a); }, 0.63);
        around(7, 62, (x, z, a, i) => { if (clear(x, z) < 12 || (z > 40 && Math.abs(x) < 24)) return; put('solid', B(9, 5, 9), x, 2.5, z, slate, a); put('solid', crystal(3.4, 10, 6), x, 10, z, '#9fe8ff', a); solid(x, z, 6, 14); });
        return (add, animate) => {
          st.lines.forEach((text, i) => { const [x, z] = spots[i], c = i % 2 ? '#d59bff' : '#8fe6ff', body = mesh(crystal(4.6, 28, 6).translate(0, 14, 0), matte(c, { emissive: c, emissiveIntensity: 0.3 })); moving(k, add, x, z, 6, body); const band = moving(k, add, x, z, 6, mesh(hoop(6.4, 0.24, 24), glow(cyan)));
            animate((t) => { const u = 0.5 + 0.5 * Math.sin(t * 0.35 + i * 1.3); body.scale.set(0.8 + u * 0.2, 0.45 + u * 0.55, 0.8 + u * 0.2); band.position.y = ((t * 5 + i * 6) % 30); });
            caption(k, add, text, x, 43 + (i % 2) * 5, z, c, 25); });
        };
      },
    },
  ],
};
