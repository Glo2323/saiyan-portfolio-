// Training Grounds (Learning Journey): a green proving valley. Temple schools stand among jungle and rock pillars, a
// river runs between them, and a course of rings hangs over it all, lighting up as you fly through.
import * as T from '../../vendor/three.min.js';
import { trackMatrix } from '../innovation-kit.js';
import { B, C, S, ring, hoop, oct, windows, proto, plaza, caption, moving, glow, matte, mesh, around, tau } from './parts.js';

const stone = '#cfc6a4', rock = '#a8935f', jade = '#2f8f5a', moss = '#4f9a45', timber = '#8a5a34', cream = '#f3edd2', lime = '#b9ff8f', gold = '#ffe27a', red = '#d9573a';

// A curved temple roof: a wide low pyramid with a lip, `w` across.
const roof = (put, w, y, color, k = 1, x = 0, z = 0) => { put('solid', C(w * 0.2, w * 0.74, w * 0.3 * k, 4).rotateY(Math.PI / 4), x, y + w * 0.15 * k, z, color); put('solid', C(w * 0.74, w * 0.78, 0.5, 4).rotateY(Math.PI / 4), x, y, z, gold); };
function pagoda(put, x, z, w, floors, color = jade, shift = 0.2) {
  let y = 0;
  for (let i = 0; i < floors; i++) { const k = 1 - i * 0.16, h = w * 0.42; put('lit', windows(B(w * k, h, w * k), w * k, h, shift + i * 0.2), x, y + h / 2, z, cream); for (const a of [-1, 1]) for (const b of [-1, 1]) put('solid', B(0.7, h, 0.7), x + a * w * k * 0.52, y + h / 2, z + b * w * k * 0.52, red); y += h; roof(put, w * k * 1.18, y, color, 1, x, z); y += w * k * 0.24; }
  put('solid', C(0.1, 0.5, 6, 6), x, y + 4, z, gold); put('glow', oct(0.9), x, y + 7.6, z, lime);
  return y + 8;
}

const TREE = proto((put) => { put('solid', C(0.4, 0.8, 7, 5), 0, 3.5, 0, '#6e4a32'); put('leaf', new T.IcosahedronGeometry(4, 0), 0, 9, 0, '#3f8f3c'); put('leaf', new T.IcosahedronGeometry(2.8, 0), 2.4, 7.4, 1, '#57ab45'); });
const TALL = proto((put) => { put('solid', C(0.5, 1, 12, 5), 0, 6, 0, '#6a4b30'); put('leaf', C(1.2, 5.4, 4, 7), 0, 11.6, 0, '#2f7d3a'); put('leaf', C(0.6, 3.8, 4, 7), 0, 14.6, 0, '#46964a'); });
const BAMBOO = proto((put) => { for (let i = 0; i < 4; i++) { const a = i * 1.7, x = Math.sin(a) * 1.2, z = Math.cos(a) * 1.2, h = 9 + i * 1.4; put('leaf', C(0.18, 0.24, h, 5), x, h / 2, z, '#9ccc55'); put('leaf', new T.IcosahedronGeometry(1.1, 0).scale(1, 1.8, 1), x, h, z, '#7dbb4a'); } });
const PILLAR = proto((put) => { put('solid', C(0.8, 1, 1, 7), 0, 0.5, 0, rock); put('leaf', new T.IcosahedronGeometry(0.86, 1).scale(1, 0.12, 1), 0, 1, 0, moss); });
const DOJO = proto((put) => { put('solid', B(10, 0.9, 9), 0, 0.45, 0, stone); put('lit', windows(B(7.6, 4.4, 6.6), 7.6, 4.4), 0, 3, 0, cream); roof(put, 9.6, 5.3, jade); });
const TOWER = proto((put) => { pagoda(put, 0, 0, 7.4, 3); });
const LANTERN = proto((put) => { put('solid', B(1.5, 0.3, 1.5), 0, 2.2, 0, red); put('glow', C(0.7, 0.9, 1.5, 8), 0, 1.3, 0, '#ffd98a'); put('solid', B(1.2, 0.25, 1.2), 0, 0.4, 0, red); });
const ORB = proto((put) => { put('glow', S(1.5, 12, 8), 0, 0, 0, lime); put('glow', hoop(2.6, 0.16, 20), 0, 0, 0, gold); });

const river = (g) => { g.beginPath(); g.moveTo(-150, -1050); g.bezierCurveTo(-210, -760, 180, -640, 60, -470); g.bezierCurveTo(-60, -330, -90, -220, -20, -70); g.bezierCurveTo(50, 80, 40, 180, -30, 300); g.bezierCurveTo(-110, 450, 170, 560, 90, 760); g.bezierCurveTo(40, 880, 0, 960, 30, 1050); };
const lakes = (g) => { g.beginPath(); g.ellipse(-20, 330, 110, 56, 0.3, 0, tau); g.ellipse(440, -330, 60, 40, 0.2, 0, tau); g.fill(); };
const streets = (r, spokes) => plaza(r, { base: 'rgba(176,164,116,1)', road: '#cdbf90', mark: '#fff6d0', light: '#9be86a', rings: [0.34, 0.9], spokes });
const W = 1050;

export const TRAINING = {
  rough: 0,
  land: [[[-W, -W], [W, -W], [W, W], [-W, W]]],
  parks: [[-300, 210, 34], [330, 230, 38], [-120, -170, 26]],
  paint(g, { hash }) {
    g.fillStyle = '#4a8a3c'; g.fillRect(-W, -W, W * 2, W * 2);
    for (let k = 0; k < 2600; k++) { const x = (hash(k * 1.31) * 2 - 1) * W, z = (hash(k * 2.17) * 2 - 1) * W, s = 12 + hash(k * 5.3) * 46; g.fillStyle = ['rgba(46,108,48,.5)', 'rgba(122,166,72,.4)', 'rgba(38,92,46,.5)', 'rgba(168,180,92,.28)', 'rgba(80,146,64,.45)'][k % 5]; g.beginPath(); g.ellipse(x, z, s, s * 0.6, k, 0, tau); g.fill(); }
    for (let k = 0; k < 26; k++) { const x = (hash(k * 9.1) * 2 - 1) * 900, z = (hash(k * 3.3) * 2 - 1) * 900, s = 14 + hash(k) * 24; g.strokeStyle = 'rgba(200,186,122,.6)'; g.lineWidth = 7; g.beginPath(); g.arc(x, z, s, 0, tau); g.stroke(); g.fillStyle = 'rgba(150,140,84,.5)'; g.fill(); } // old craters
    g.lineCap = 'round';
    for (const [w, c] of [[92, 'rgba(206,196,132,.35)'], [68, '#d6cb92'], [54, '#2f9c94'], [34, '#1b7f8c'], [14, '#24919a']]) { g.strokeStyle = g.fillStyle = c; g.lineWidth = w; river(g); g.stroke(); if (w > 20) { g.save(); lakes(g); g.lineWidth = w - 50 > 0 ? w - 50 : 1; g.stroke(); g.restore(); } }
  },
  cut(g) { g.strokeStyle = g.fillStyle = '#000'; g.lineCap = 'round'; g.lineWidth = 54; river(g); g.stroke(); lakes(g); },
  districts: [{ x: [-470, -110], z: [-190, 220], fill: 0.42, angle: 0.2 }, { x: [110, 480], z: [-180, 230], fill: 0.42, angle: -0.2 }, { x: [-150, 190], z: [-470, -250], fill: 0.24 }],
  block: 27,
  ground: { road: 'vec3(.74, .66, .42)', lane: '.1' },
  clouds: { lit: '#fbfff0', shade: '#b8d6ae', amount: 0.86 },
  town({ rand, near, yaw }) {
    const t = rand(), turn = yaw + ((rand() * 4) | 0) * 1.5708, s = 0.85 + rand() * 0.35, tint = ['#ffffff', '#fff0d0', '#e6ffd8'][(rand() * 3) | 0];
    if (t < 0.34) return { shape: t < 0.2 ? TREE : BAMBOO, yaw: rand() * 6, scale: [s, s, s], r: 1.2, top: 9 };
    return t < 0.8 - near * 0.2 ? { shape: DOJO, yaw: turn, scale: [s, s, s], r: 6.6, top: 8.6 * s, tint } : { shape: TOWER, yaw: turn, scale: [s, s * (1 + near * 0.5), s], r: 5, top: 20 * s * (1 + near * 0.5), tint };
  },
  wild: { count: 5600, reach: 960, make({ rand, gap }) {
    const t = rand(), s = 0.8 + rand() * 0.8;
    if (t < 0.035 && gap > 40) { const w = 9 + rand() * 17, h = 34 + rand() * rand() * 130 + Math.min(60, gap * 0.12); return { shape: PILLAR, yaw: rand() * 6, scale: [w, h, w], r: w, top: h + 2, tint: ['#ffffff', '#ffe8c0', '#e4e0c8'][(rand() * 3) | 0] }; }
    return { shape: t < 0.55 ? TREE : t < 0.86 ? TALL : BAMBOO, yaw: rand() * 6.28, scale: [s, s * (0.9 + rand() * 0.4), s], r: 1.4, top: 12 * s };
  } },
  routes: {
    path: { color: gold, closed: true, points: [[-260, -72, 9], [-120, -96, 13], [-10, -104, 18], [100, -96, 13], [270, -66, 9], [420, -90, 11], [440, -230, 13], [320, -330, 13], [180, -390, 11], [10, -432, 9], [-190, -390, 13], [-360, -300, 13], [-450, -160, 11], [-390, -80, 11]] },
    course: { color: lime, closed: true, points: [[0, 230, 78], [170, 180, 96], [300, 150, 124], [470, 20, 104], [400, -190, 122], [200, -260, 92], [30, -250, 128], [-170, -230, 98], [-380, -190, 126], [-470, 20, 100], [-300, 150, 120], [-150, 190, 92]] },
  },
  roads: {
    path: { width: 3.6, deck: '#b89a66', every: 17, post({ put, solid, s, i, h, water }) { for (const x of [-3.4, 3.4]) { put('solid', B(0.5, 3.4, 0.5), s, x, 1.6, red); if (i % 2 === 0) put('lamp', C(0.45, 0.6, 1, 6), s, x, 3.9, '#ffd98a'); } if (!water && h > 3) { put('solid', B(5.6, h - 1, 1.4), s, 0, (h - 1) / 2, stone, true); solid(s, 0, 3, h); } } },
    course: { width: 0, every: 74, post({ put, s, i }) { put('glow', oct(0.7), s, 0, 10.6, i % 2 ? gold : lime); } },
  },
  movers: [{ road: 'path', shape: LANTERN, count: 34, speed: 9, lanes: 1.7, up: 0.6, bob: 0.25 }, { road: 'course', shape: ORB, count: 9, speed: 46 }],
  scenery({ world, animate, lines }) {
    // the rings themselves: each one flares when you fly through it
    const l = lines.find((q) => q.name === 'course'), m = new T.Matrix4(), local = new T.Vector3(), rings = [];
    for (let s = 37, i = 0; s < l.length - 2; s += 74, i++) {
      const c = i % 2 ? gold : lime, g = mesh(new T.TorusGeometry(9, 0.55, 8, 48), new T.MeshBasicMaterial({ color: c, fog: false })), disc = mesh(new T.CircleGeometry(8.4, 32), glow(c, 0.05));
      trackMatrix(l, s, 0, 0, false, m).decompose(g.position, g.quaternion, g.scale); disc.renderOrder = 2; g.add(disc); world.add(g);
      rings.push({ g, disc, i, flare: 0, side: 0 });
    }
    animate((t, dt, at) => { for (const r of rings) {
      if (r.g.position.distanceToSquared(at) < 900) { r.g.worldToLocal(world.localToWorld(local.copy(at))); const side = Math.sign(local.z); if (r.side && side && side !== r.side && Math.hypot(local.x, local.y) < 9.5) r.flare = 1; r.side = side; } else r.side = 0;
      r.flare = Math.max(0, r.flare - dt * 0.7); r.g.scale.setScalar(1 + Math.sin(t * 1.6 + r.i) * 0.03 + r.flare * 0.4); r.disc.material.opacity = 0.05 + r.flare * 0.6;
    } });
  },
  sites: [
    { // Year Up United: the academy, a great stepped temple school
      east: -265, south: 10, radius: 98, color: lime, sign: 108, streets: streets(98, 4),
      build(k) {
        const { put, solid, clear } = k;
        [[62, 0], [52, 3], [42, 6]].forEach(([w, y]) => { put('solid', B(w, 3, w * 0.8), 0, y + 1.5, -6, stone); put('solid', B(w + 0.8, 0.5, w * 0.8 + 0.8), 0, y + 3, -6, rock); }); solid(0, -6, 32, 9);
        for (let i = 0; i < 9; i++) put('solid', B(12, 1, 1.6), 0, 0.5 + i, 28 - i * 1.7, cream);
        const at = (kind, geo, x, y, z, c, a) => put(kind, geo, x, y + 9, z, c, a); solid(0, -6, 17, pagoda(at, 0, -6, 29, 4) + 9);
        for (const x of [-1, 1]) { solid(x * 25, 8, 6, pagoda(at, x * 25, 8, 8, 2, '#2b7f86') + 9); put('solid', B(1.6, 15, 1.6), x * 9, 7.5, 44, red); put('solid', C(1.2, 1.6, 7, 8), x * 17, 3.5, 40, stone); put('lamp', S(1.5, 10, 8), x * 17, 8.4, 40, '#ffd98a'); solid(x * 9, 44, 1.4, 17); }
        put('solid', B(27, 1.6, 2.2), 0, 15.6, 44, red); put('solid', B(22, 1.1, 1.6), 0, 12.6, 44, red); put('solid', B(30, 0.7, 3), 0, 16.8, 44, jade); // gate
        around(8, 74, (x, z, a, i) => { if (clear(x, z) < 12 || (z > 44 && Math.abs(x) < 26)) return; solid(x, z, 8, pagoda(put, x, z, 11, 1 + (i % 3), i % 2 ? jade : '#2b7f86', i * 0.13)); }, 0.39);
        for (const x of [-46, 46]) { put('solid', B(22, 0.6, 26), x, 0.5, 14, '#dccf9c'); for (let i = 0; i < 6; i++) { const px = x - 7 + (i % 3) * 7, pz = 7 + ((i / 3) | 0) * 13; put('loose', C(0.6, 0.6, 5, 7), px, 3, pz, timber); put('loose', B(3.6, 0.6, 0.6), px, 4, pz, timber); put('loose', S(0.9, 8, 6), px, 6, pz, gold); } } // training dummies
        return (add, animate) => {
          const star = moving(k, add, 0, -6, 84, mesh(oct(4), glow(lime)), mesh(hoop(8, 0.3), glow(gold)), mesh(ring(11, 0.2), glow(lime, 0.6)));
          animate((t) => { star.rotation.y = t * 0.5; star.position.y = Math.sin(t) * 1.4; star.children[2].rotation.x = t * 0.5; });
          for (let i = 0; i < 6; i++) { const flag = mesh(new T.PlaneGeometry(4, 13), matte(i % 2 ? '#2f8f5a' : '#d9a83a', { side: T.DoubleSide })), x = (i % 2 ? 1 : -1) * 30, z = 24 - i * 9; const g = moving(k, add, x, z, 15, mesh(C(0.25, 0.3, 24, 6), matte(timber), 0, -4, 0), flag); flag.position.set(2.4, 1, 0); animate((t) => { g.rotation.y = Math.sin(t * 1.1 + i) * 0.35; }); }
        };
      },
    },
    { // Coursework: a ring of dojos around the sparring stage, one for each subject
      east: 275, south: 20, radius: 98, color: gold, sign: 78, streets: streets(98, 5),
      build(k, st) {
        const { put, solid } = k, n = st.lines.length, spots = [];
        put('solid', C(24, 26, 3, 8), 0, 1.5, 0, stone); put('solid', C(17, 17, 0.4, 32), 0, 3.2, 0, '#e8dcae'); put('glow', hoop(17.4, 0.25, 48), 0, 3.4, 0, lime); solid(0, 0, 25, 3.4); // the training stage from the first version
        around(8, 23, (x, z) => { put('solid', B(2.4, 11, 2.4), x, 6, z, rock); put('lamp', S(1, 8, 6), x, 12.4, z, '#ffd98a'); solid(x, z, 1.9, 12); }, 0.39);
        around(n, 56, (x, z, a, i) => { const at = (kind, geo, px, y, pz, c, b = 0) => put(kind, geo, x + px * Math.cos(a) + pz * Math.sin(a), y + 2, z - px * Math.sin(a) + pz * Math.cos(a), c, a + b); put('solid', B(24, 2, 22), x, 1, z, stone, a); const top = pagoda(at, 0, 0, 15, 2 + (i % 2), [jade, '#2b7f86', '#b8862f', jade, '#8a4f9a'][i % 5], i * 0.2); solid(x, z, 11.5, top); spots.push([x, z, top]); }, Math.PI / n);
        return (add, animate) => {
          st.lines.forEach((text, i) => { const [x, z, y] = spots[i]; caption(k, add, text.replace(/ \(.*/, ''), x, y + 7, z, i % 2 ? gold : lime, 26); });
          const spar = [0, 1].map((i) => moving(k, add, 0, 0, 9, mesh(S(1.4, 14, 10), glow(i ? '#ffd36e' : '#8fe9ff')), mesh(S(2.2, 14, 10), glow(i ? '#ffb347' : '#5fc8ff', 0.3))));
          const flash = moving(k, add, 0, 0, 9, mesh(hoop(3, 0.3, 32), glow('#ffffff', 0.8)));
          animate((t) => { const u = (t * 0.45) % 1, d = 12 * Math.abs(Math.cos(u * Math.PI)), a = Math.floor(t * 0.45) * 1.9 + u; spar.forEach((g, i) => g.position.set(Math.sin(a) * d * (i ? 1 : -1), Math.sin(u * 9) * 2, Math.cos(a) * d * (i ? 1 : -1))); const h = Math.max(0, 1 - Math.abs(u - 0.62) / 0.12 * (u > 0.5 ? 1 : 9)); flash.scale.setScalar(1 + (1 - h) * 4); flash.children[0].material.opacity = h * 0.8; });
        };
      },
    },
  ],
  extras: [
    { // The Grand Arena, across the river's head
      east: 10, south: -350, radius: 78, color: gold, streets: streets(78, 8),
      build(k) {
        const { put, solid, clear } = k;
        put('solid', C(30, 31, 1.6, 40), 0, 0.8, 0, '#e8dcae'); put('glow', hoop(30, 0.3, 64), 0, 1.7, 0, gold);
        for (let j = 0; j < 4; j++) around(26, 36 + j * 5, (x, z, a) => { if (clear(x, z) < 8 || Math.abs(Math.sin(a)) < 0.22 && z > 0) return; put('solid', B(9 + j * 1.2, 4 + j * 4, 5), x, 2 + j * 2, z, j % 2 ? stone : rock, a); if (j === 3) { solid(x, z, 5, 17); put('solid', B(1, 9, 1), x, 20, z, red, a); put('lamp', oct(0.9), x, 25.4, z, gold); } });
        return (add, animate) => { const orb = moving(k, add, 0, 0, 24, mesh(new T.IcosahedronGeometry(5, 1), glow('#dfffc8')), mesh(S(7.5, 20, 14), glow(lime, 0.22)), mesh(hoop(12, 0.3, 56), glow(gold))); animate((t) => { orb.rotation.y = t * 0.4; orb.position.y = Math.sin(t * 0.9) * 2; orb.children[2].rotation.x = Math.sin(t * 0.4) * 0.6; }); };
      },
    },
    { // The Falls: a high plateau with water pouring off its edge
      east: 480, south: -390, radius: 70, color: '#8fe9ff',
      build(k) {
        const { put, solid } = k;
        [[0, 0, 40, 74], [-34, 16, 24, 52], [30, 22, 26, 44], [-20, -30, 26, 60]].forEach(([x, z, r, h]) => { put('solid', C(r * 0.84, r, h, 9), x, h / 2, z, rock); put('leaf', new T.IcosahedronGeometry(r * 0.88, 1).scale(1, 0.1, 1), x, h, z, moss); solid(x, z, r * 0.95, h + 3); for (let i = 0; i < 7; i++) { const a = i * 0.9; put('solid', C(0.4, 0.7, 6, 5), x + Math.sin(a) * r * 0.55, h + 4, z + Math.cos(a) * r * 0.55, timber); put('leaf', new T.IcosahedronGeometry(3.6, 0), x + Math.sin(a) * r * 0.55, h + 9, z + Math.cos(a) * r * 0.55, i % 2 ? jade : moss); } });
        return (add, animate) => {
          const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d');
          for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(255,255,255,${0.1 + (i % 7) * 0.07})`; g.fillRect((i * 37) % 128, (i * 91) % 256, 2 + (i % 3), 18 + (i % 5) * 12); }
          const tex = new T.CanvasTexture(c); tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(3, 1);
          const fall = mesh(new T.CylinderGeometry(41.5, 45, 74, 24, 1, true, -0.95, 0.75), new T.MeshBasicMaterial({ map: tex, color: '#c8f6ff', transparent: true, opacity: 0.85, side: T.DoubleSide, depthWrite: false }), 0, 37, 0), pool = mesh(new T.CircleGeometry(20, 28).rotateX(-Math.PI / 2), glow('#bff4ff', 0.4), -26, 0.8, 42);
          moving(k, add, 0, 0, 0, fall, pool); animate((t) => { tex.offset.y = (t * 0.55) % 1; pool.scale.setScalar(1 + Math.sin(t * 2) * 0.03); });
        };
      },
    },
  ],
};
