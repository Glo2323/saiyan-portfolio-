// Origin Prime (About Me): the home world. White villas and turquoise domes on a warm island chain, joined by sea bridges.
import * as T from '../../vendor/three.min.js';
import { B, C, S, dome, ring, hoop, oct, crystal, windows, proto, blob, plaza, caption, moving, glow, matte, mesh, around, tau } from './parts.js';

const white = '#f3f7f6', sand = '#e8d9b0', teal = '#1fb5b0', deep = '#127f8e', aqua = '#5ff2e2', wood = '#8a6242', leaf = '#3fae6b', warm = '#ffd98a';

const PALM = proto((put) => {
  for (let i = 0; i < 4; i++) put('solid', C(0.32, 0.42, 2.3, 5), i * i * 0.13, 1.1 + i * 2.1, 0, wood);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * tau; put('leaf', new T.ConeGeometry(0.75, 5.4, 4).scale(1, 1, 0.28).rotateZ(1.95).translate(2.5, -0.5, 0).rotateY(a), 1.3, 9.1, 0, i % 2 ? leaf : '#57c47e'); }
});
const BUSH = proto((put) => { put('leaf', new T.IcosahedronGeometry(1.8, 0), 0, 1, 0, leaf); put('leaf', new T.IcosahedronGeometry(1.2, 0), 1.7, 0.7, 0.6, '#59b86a'); });
const TREE = proto((put) => { put('solid', C(0.35, 0.6, 5, 5), 0, 2.5, 0, wood); put('leaf', new T.IcosahedronGeometry(3.1, 0), 0, 6.8, 0, leaf); put('leaf', new T.IcosahedronGeometry(2.2, 0), 1.9, 5.6, 0.8, '#4dbb78'); });
const VILLA = proto((put) => { put('lit', windows(B(8, 6, 7), 8, 6), 0, 3, 0, white); put('solid', B(8.8, 0.5, 7.8), 0, 6.2, 0, sand); put('solid', dome(2.7, 0.9, 12), 0, 6.4, 0, teal); put('solid', B(3, 3.4, 4), 5, 1.7, 1, white); put('glow', B(8.9, 0.22, 7.9), 0, 5.8, 0, aqua); });
const HALL = proto((put) => { put('lit', windows(C(4.4, 4.7, 11, 12), 28, 11), 0, 5.5, 0, white); put('solid', dome(4.7, 0.85, 14), 0, 11, 0, deep); put('solid', C(0.08, 0.3, 4, 5), 0, 16.6, 0, sand); put('glow', hoop(4.8, 0.18, 20), 0, 11, 0, aqua); });
const TERRACE = proto((put) => { put('lit', windows(B(9, 5, 9), 9, 5), 0, 2.5, 0, white); put('lit', windows(B(6.4, 4.4, 6.4), 6.4, 4.4, 0.6), -0.8, 7.1, -0.8, '#e2f2f0'); put('solid', B(9.6, 0.4, 9.6), 0, 5.1, 0, teal); put('solid', B(7, 0.4, 7), -0.8, 9.4, -0.8, teal); put('leaf', new T.IcosahedronGeometry(1, 0), 3.4, 5.9, 3.4, leaf); });
const GLIDER = proto((put) => { put('solid', S(1, 10, 6).scale(1.5, 1.2, 4.4), 0, 1.7, 0, white); put('glow', S(1, 8, 5).scale(1.05, 0.7, 2.2), 0, 2.5, -1.1, '#9ff6ff'); put('solid', B(5.6, 0.2, 1.5), 0, 1.6, 0.8, teal); put('glow', B(1.2, 0.35, 0.3), 0, 1.6, 4.3, warm); });

const streets = (r, spokes = 6) => plaza(r, { base: 'rgba(222,206,166,1)', road: '#c9b58a', mark: '#fff8e2', light: '#45e8dc', spokes });

export const ORIGIN = {
  rough: 11,
  land: [
    blob(0, 30, 232, 190, 1), blob(-450, 120, 178, 156, 2), blob(452, 126, 178, 156, 3), blob(-320, -320, 176, 146, 4), blob(332, -316, 178, 148, 5),
    blob(20, 420, 62, 40, 6), blob(-250, 430, 44, 58, 7), blob(300, 420, 70, 36, 8), blob(-690, -120, 60, 90, 9), blob(710, -90, 60, 84, 10), blob(10, -560, 120, 50, 11), blob(-620, 420, 80, 50, 12), blob(640, 430, 64, 70, 13), blob(-90, -300, 32, 26, 14), blob(120, -210, 26, 20, 15), blob(-640, -520, 110, 80, 16), blob(640, -540, 120, 70, 17),
  ],
  parks: [[-110, 120, 34], [130, 110, 30], [-540, 60, 30], [545, 70, 30]],
  paint(g, { land, W, inside, outline, hash }) {
    g.fillStyle = '#0d6f92'; g.fillRect(-W, -W, W * 2, W * 2);
    for (const [w, c] of [[120, 'rgba(24,146,164,.35)'], [74, 'rgba(38,178,180,.45)'], [40, 'rgba(84,214,200,.5)'], [18, 'rgba(160,238,216,.55)']]) { g.strokeStyle = c; g.lineWidth = w; for (const p of land) { outline(p); g.stroke(); } }
    land.forEach((p, i) => inside(p, () => {
      g.fillStyle = '#4c9a58'; g.fillRect(-W, -W, W * 2, W * 2);
      for (let k = 0; k < 900; k++) { const x = (hash(k * 1.31 + i * 7) * 2 - 1) * 800, z = (hash(k * 2.17 + i * 3) * 2 - 1) * 700, s = 8 + hash(k * 5.3) * 30; g.fillStyle = ['rgba(120,176,92,.5)', 'rgba(46,122,72,.55)', 'rgba(170,190,110,.35)', 'rgba(58,140,84,.5)'][k % 4]; g.beginPath(); g.ellipse(x, z, s, s * 0.6, k, 0, tau); g.fill(); }
      for (const [w, c] of [[34, 'rgba(226,210,160,.55)'], [20, '#ecdcae']]) { g.strokeStyle = c; g.lineWidth = w; outline(p); g.stroke(); }
    }));
  },
  districts: [{ x: [-232, 232], z: [-150, 215], fill: 0.62, angle: 0.1 }, { x: [-620, -285], z: [-20, 270], fill: 0.55, angle: 0.35 }, { x: [285, 620], z: [-20, 280], fill: 0.55, angle: -0.3 }, { x: [-490, -150], z: [-460, -180], fill: 0.5, angle: -0.2 }, { x: [160, 505], z: [-460, -175], fill: 0.5, angle: 0.25 }],
  ground: { sea: 'smoothstep(.04, .12, base.b - base.r - .02) * step(base.g, .75)', road: 'vec3(.86, .77, .58)', lane: '.12' },
  clouds: { shade: '#a9d6de' },
  town({ rand, near, yaw }) {
    const t = rand(), turn = yaw + ((rand() * 4) | 0) * 1.5708, s = 0.9 + rand() * 0.25;
    if (t < 0.22) return { shape: rand() < 0.7 ? PALM : TREE, yaw: rand() * 6, scale: [s, s, s], r: 1, top: 9 };
    if (t < 0.3 + near * 0.3) { const h = 0.8 + near * near * (0.6 + rand() * 1.4); return { shape: HALL, yaw: turn, scale: [s, h, s], r: 5.4, top: 15 * h, tint: '#ffffff' }; }
    const h = 0.85 + rand() * 0.4 + near * 0.5;
    return t < 0.65 ? { shape: TERRACE, yaw: turn, scale: [s, h, s], r: 6, top: 10 * h, tint: rand() < 0.2 ? '#ffe9d2' : '#ffffff' } : { shape: VILLA, yaw: turn, scale: [s, h, s], r: 6, top: 9 * h, tint: rand() < 0.2 ? '#fff0c8' : '#ffffff' };
  },
  wild: { count: 5200, make({ rand }) { const t = rand(), s = 0.8 + rand() * 0.8; return { shape: t < 0.55 ? PALM : t < 0.8 ? TREE : BUSH, yaw: rand() * 6.28, scale: [s, s * (0.8 + rand() * 0.4), s], r: 1.2, top: t < 0.8 ? 8 * s : 2 }; } },
  routes: { bridge: { color: aqua, closed: true, points: [[-450, 52, 10], [-335, 40, 12], [-245, 4, 17], [-120, -44, 11], [0, -52, 10], [120, -42, 11], [245, 8, 17], [335, 46, 12], [452, 58, 10], [585, -6, 13], [628, -170, 17], [545, -345, 13], [430, -386, 10], [332, -390, 10], [205, -384, 13], [15, -420, 19], [-180, -392, 13], [-320, -392, 10], [-430, -386, 10], [-555, -335, 14], [-622, -160, 17], [-580, -6, 13]] } },
  roads: {
    bridge: { width: 5, deck: '#eef4f2', stripe: 0.35, stripeColor: '#bdfcf2', every: 24, post({ put, solid, s, i, h, water }) {
      if (water) for (const x of [-3.6, 3.6]) put('solid', C(1, 1.5, h, 8), s, x, h / 2, white, true); else if (h > 4) put('solid', B(6.4, h - 1, 1.6), s, 0, (h - 1) / 2, '#dfe9e6', true);
      solid(s, 0, 4.2, h);
      if (water && i % 2 === 0) { put('solid', ring(9.4, 0.7, 28, Math.PI).scale(1, 1.5, 1), s, 0, -1.5, i % 4 ? white : teal); put('glow', oct(0.9), s, 0, 14, warm); }
      else for (const x of [-4.8, 4.8]) { put('solid', C(0.12, 0.16, 3.6, 5), s, x, 2, deep); put('lamp', S(0.45, 6, 5), s, x, 4, '#fff0c4'); }
    } },
  },
  movers: [{ road: 'bridge', shape: GLIDER, count: 34, speed: 26, lanes: 2.4, up: 0.2 }],
  boats: 30,
  sites: [
    { // About Me: the glass home dome from the first version of this planet, now the heart of the capital
      east: 0, south: 30, radius: 96, color: aqua, sign: 96, streets: streets(96),
      build(k) {
        const { put, solid, clear, rand } = k;
        put('solid', C(35, 37, 2.4, 48), 0, 1.2, 0, white); put('solid', C(29, 31, 1.2, 40), 0, 2.9, 0, '#63b873');
        put('glass', dome(30, 1, 36), 0, 3, 0, '#9ff4ff'); put('glow', hoop(30.4, 0.35, 64), 0, 3.4, 0, aqua);
        for (let i = 0; i < 6; i++) put('solid', ring(30, 0.34, 32, Math.PI).rotateY((i / 6) * Math.PI), 0, 3, 0, white);
        put('lit', windows(C(8, 8.8, 9, 8), 52, 9), 0, 8, 0, '#d8e8ea'); put('solid', crystal(11, 6, 8), 0, 15.5, 0, '#2b8fa8'); put('solid', B(3, 5, 1), 0, 5.6, 8.6, wood);
        around(9, 20, (x, z, a, i) => { put('solid', C(0.4, 0.7, 5, 5), x, 5.6, z, wood); put('leaf', new T.IcosahedronGeometry(3 + (i % 3) * 0.5, 0), x, 10, z, i % 2 ? leaf : '#59c481'); });
        solid(0, 0, 32, 33);
        around(10, 62, (x, z, a, i) => { if (clear(x, z) < 15 || (z > 40 && Math.abs(x) < 24)) return; const h = 26 + (i % 3) * 13; put('lit', windows(C(5, 6, h, 14), 34, h, rand()), x, h / 2, z, i % 2 ? white : '#d3ecec'); put('solid', dome(5.6, 0.9, 14), x, h, z, i % 2 ? teal : deep); put('glow', hoop(5.7, 0.25, 24), x, h, z, aqua); put('solid', C(0.1, 0.35, 7, 5), x, h + 8, z, sand); solid(x, z, 6.4, h + 6); });
        return (add, animate) => {
          const core = moving(k, add, 0, 0, 44, mesh(oct(4.4), glow(aqua)), mesh(hoop(8, 0.22), glow('#ffffff')), mesh(ring(10, 0.18), glow(aqua, 0.6)));
          animate((t) => { core.rotation.y = t * 0.5; core.position.y = Math.sin(t) * 1.2; core.children[2].rotation.x = t * 0.4; });
          for (let i = 0; i < 7; i++) { // the floating stones
            const a = i * 0.9 + 0.5, isle = moving(k, add, Math.cos(a) * 120, Math.sin(a) * 105 - 10, 62 + (i * 13) % 34, mesh(new T.IcosahedronGeometry(7, 1).scale(1.4, 0.5, 1.2), matte(i % 2 ? '#7fae7a' : '#8b8f86')), mesh(crystal(5, 12, 7).rotateX(Math.PI), matte('#8b7f70'), 0, -6, 0), mesh(new T.IcosahedronGeometry(3, 0), matte(leaf, { userData: { surge: 'leaf' } }), 1, 5, 0));
            animate((t) => { isle.position.y = Math.sin(t * 0.5 + i) * 2.4; isle.rotation.y = t * 0.05 * (i % 2 ? 1 : -1); });
          }
        };
      },
    },
    { // Current Mission: a lighthouse with one beam of light for each goal
      east: -450, south: 120, radius: 84, color: '#ffd98a', sign: 124, streets: streets(84, 5),
      build(k, st) {
        const { put, solid, clear } = k;
        put('solid', C(20, 24, 5, 10), 0, 2.5, 0, sand); put('solid', C(14, 17, 5, 10), 0, 7, 0, white);
        for (let i = 0; i < 6; i++) { const r = 9 - i * 0.75; put(i % 2 ? 'solid' : 'lit', i % 2 ? C(r - 0.7, r, 11, 18) : windows(C(r - 0.7, r, 11, 18), 44, 11), 0, 15 + i * 11, 0, i % 2 ? teal : white); }
        put('solid', C(8, 5, 2.4, 18), 0, 77, 0, white); put('glass', C(5, 5, 9, 16), 0, 82.6, 0, '#fff0b8'); put('glow', S(2.8, 14, 10), 0, 82.6, 0, warm); put('solid', crystal(6.6, 6, 16), 0, 90, 0, deep);
        solid(0, 0, 18, 10); solid(0, 0, 9.4, 92);
        around(st.lines.length, 52, (x, z, a) => { if (clear(x, z) < 10) return; put('solid', C(3.4, 4.2, 2.6, 8), x, 1.3, z, white); put('solid', C(0.5, 0.9, 9, 6), x, 7, z, sand); put('glow', oct(1.9), x, 13.4, z, warm); solid(x, z, 3.6, 13); }, 0.62);
        return (add, animate) => {
          const lamp = moving(k, add, 0, 0, 82.6);
          st.lines.forEach((_, i) => { const beam = mesh(C(10, 1.1, 130, 14).translate(0, 65, 0).rotateX(Math.PI / 2), glow('#ffe9a8', 0.085)); beam.rotation.y = (i / st.lines.length) * tau; lamp.add(beam); });
          animate((t) => { lamp.rotation.y = t * 0.22; });
        };
      },
    },
    { // Core Values: an open temple with one crystal per value, each carrying its name
      east: -320, south: -318, radius: 82, color: '#7ff5dc', sign: 74, streets: streets(82, 5),
      build(k, st) {
        const { put, solid } = k, tones = ['#5ff2e2', '#ffd36e', '#ff9d7a', '#7fb8ff', '#9dff9a'];
        [[31, 0], [26, 1.6], [21, 3.2]].forEach(([r, y]) => put('solid', C(r, r + 0.8, 1.6, 40), 0, y + 0.8, 0, white)); solid(0, 0, 31, 4);
        around(12, 24, (x, z) => { put('solid', C(1, 1.2, 17, 10), x, 11, z, white); put('solid', B(3.2, 1.2, 3.2), x, 20, z, sand); solid(x, z, 1.4, 21); });
        put('solid', hoop(24, 1.5, 48), 0, 21.5, 0, white); put('glow', hoop(24, 0.35, 48), 0, 23.2, 0, aqua); put('glass', dome(23, 0.6, 28), 0, 22, 0, '#8df6ea');
        const spots = [];
        around(st.lines.length, 13, (x, z, a, i) => { put('solid', C(2, 2.6, 2.4, 6), x, 6, z, sand); put('solid', crystal(1.8, 9, 6), x, 11.5, z, tones[i % 5]); put('solid', crystal(1.8, 3, 6).rotateX(Math.PI), x, 5.6, z, tones[i % 5]); put('glow', hoop(2.4, 0.16, 18), x, 7.6, z, tones[i % 5]); spots.push([Math.sin(a) * 38, Math.cos(a) * 38, tones[i % 5]]); }, 0.62);
        return (add, animate) => {
          st.lines.forEach((text, i) => { const [x, z, c] = spots[i], g = moving(k, add, x, z, 30, mesh(oct(2.2), matte(c, { emissive: c, emissiveIntensity: 0.35 }))); animate((t) => { g.rotation.y = t + i; g.position.y = Math.sin(t * 0.9 + i) * 0.8; }); caption(k, add, text, x, 36, z, c, 24); });
        };
      },
    },
    { // Explorer Profile: an observatory watching the galaxy
      east: 332, south: -314, radius: 82, color: '#8fd6ff', sign: 92, streets: streets(82, 4),
      build(k, st) {
        const { put, solid, clear } = k;
        put('solid', C(26, 28, 4, 32), 0, 2, 0, white); put('lit', windows(C(20, 21, 16, 32), 120, 16), 0, 12, 0, '#dcebea'); put('solid', C(22.4, 22.4, 1.6, 32), 0, 20.6, 0, teal); put('glow', hoop(22.6, 0.3, 56), 0, 20.6, 0, aqua); solid(0, 0, 25, 42);
        around(st.lines.length, 50, (x, z, a, i) => { if (clear(x, z) < 14) return; const h = 20 + i * 4; put('lit', windows(C(6, 6.6, h, 16), 40, h), x, h / 2, z, white); put('solid', dome(6.6, 0.95, 16), x, h, z, i % 2 ? teal : deep); put('glow', hoop(6.7, 0.2, 24), x, h, z, aqua); solid(x, z, 7, h + 6); }, 0.8);
        return (add, animate) => {
          const head = moving(k, add, 0, 0, 21, mesh(new T.SphereGeometry(19.6, 28, 10, 0.24, tau - 0.48, 0, Math.PI / 2), matte('#e9f3f2', { side: T.DoubleSide })), mesh(C(3.6, 4.6, 30, 16).rotateX(Math.PI / 2), matte('#2f6f86'), 0, 0, 0), mesh(ring(3.7, 0.4, 24), glow('#bdf6ff'), 0, 0, 0));
          const tube = new T.Group(); const [, barrel, lens] = head.children; tube.add(barrel, lens); tube.rotation.x = -0.75; tube.position.set(0, 13, 0); tube.children[0].position.z = 9; tube.children[1].position.z = 24; head.add(tube); head.rotation.y = 0.4;
          animate((t) => { head.rotation.y = 0.4 + Math.sin(t * 0.12) * 0.9; tube.rotation.x = -0.75 + Math.sin(t * 0.17) * 0.18; });
          const globe = moving(k, add, 0, 0, 62, mesh(new T.IcosahedronGeometry(7, 2), new T.MeshBasicMaterial({ color: '#7fe9ff', wireframe: true, transparent: true, opacity: 0.55 })), mesh(S(4.6, 20, 14), matte('#1d86a8', { emissive: '#0c4d66' })), mesh(hoop(11, 0.2, 60), glow(warm)));
          animate((t) => { globe.rotation.y = t * 0.3; globe.children[2].rotation.x = 0.4; });
        };
      },
    },
    { // Connect: the signal harbor, sending rings of light into the sky
      east: 452, south: 126, radius: 84, color: '#8effe0', sign: 112, streets: streets(84, 6),
      build(k) {
        const { put, solid, clear } = k;
        put('solid', C(17, 20, 6, 24), 0, 3, 0, white); put('lit', windows(C(12, 13, 9, 24), 76, 9), 0, 10.5, 0, '#dcebea'); put('solid', C(1.6, 5, 60, 12), 0, 42, 0, white); solid(0, 0, 19, 8); solid(0, 0, 5, 72);
        for (const y of [30, 44, 58]) put('glow', hoop(6.4 - y * 0.05, 0.3, 28), 0, y, 0, aqua);
        around(3, 13, (x, z) => { put('solid', C(0.5, 0.5, 44, 6), x * 0.55, 24, z * 0.55, teal); });
        around(5, 48, (x, z, a, i) => { if (clear(x, z) < 15) return; put('solid', C(2, 3.4, 8, 8), x, 4, z, white); const out = new T.SphereGeometry(8, 20, 7, 0, tau, 0, 1.05).rotateX(Math.PI).translate(0, 8, 0).rotateX(0.75); put('solid', out, x, 9, z, i % 2 ? white : '#cfeee9', a); put('glow', S(0.9, 8, 6).translate(0, 5.8, 0).rotateX(0.75), x, 9.6, z, warm, a); solid(x, z, 7, 15); }, 0.5);
        return (add, animate) => {
          const rings = Array.from({ length: 4 }, () => mesh(hoop(6, 0.32, 48), glow(aqua, 0.7))), top = moving(k, add, 0, 0, 73, mesh(S(2.4, 14, 10), glow('#ffffff')), ...rings);
          animate((t) => rings.forEach((r, i) => { const u = (t * 0.28 + i / 4) % 1; r.position.y = u * 34; r.scale.setScalar(0.4 + u * 3.2); r.material.opacity = 0.75 * (1 - u); }));
          top.children[0].position.y = 0;
        };
      },
    },
  ],
};
