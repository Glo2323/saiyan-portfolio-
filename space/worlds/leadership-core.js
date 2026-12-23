// Leadership Core (Leadership Experience): a golden royal capital. Canals of liquid gold ring the crown citadel, banners
// line the processional way, and each job Messie led in has its own monument.
import * as T from '../../vendor/three.min.js';
import { ticker, stand } from '../innovation-cities.js';
import { B, C, S, dome, ring, hoop, oct, windows, proto, plaza, moving, glow, matte, mesh, around, tau } from './parts.js';

const ivory = '#fbeecb', sand = '#e6c68a', gold = '#ffcf56', bronze = '#b8783a', umber = '#7d4e26', amber = '#ffb347', royal = '#a3222f', navy = '#26407e';

const HOUSE = proto((put) => { put('lit', windows(B(8, 7, 8), 8, 7), 0, 3.5, 0, ivory); put('solid', B(9, 0.8, 9), 0, 7.3, 0, sand); put('solid', dome(3.4, 0.95, 12), 0, 7.6, 0, gold); put('solid', C(0.05, 0.25, 2.4, 5), 0, 11.8, 0, bronze); });
const MANOR = proto((put) => { put('lit', windows(B(9.4, 12, 7.4), 9.4, 12), 0, 6, 0, sand); for (const x of [-3.6, -1.2, 1.2, 3.6]) put('solid', C(0.45, 0.5, 10, 6), x, 5, 4.4, ivory); put('solid', B(10.6, 1, 10), 0, 10.6, 0.6, ivory); put('solid', C(0.2, 7.2, 3.6, 4).rotateY(Math.PI / 4), 0, 13.8, 0, bronze); put('glow', B(10.8, 0.25, 10.2), 0, 10, 0.6, amber); });
const MINARET = proto((put) => { put('lit', windows(C(3, 3.8, 20, 10), 21, 20), 0, 10, 0, ivory); put('solid', C(4, 3.2, 1.6, 10), 0, 20.6, 0, gold); put('solid', C(2.4, 2.6, 4, 10), 0, 23, 0, sand); put('solid', dome(2.9, 1.5, 12), 0, 25, 0, gold); put('glow', hoop(4, 0.2, 18), 0, 21.6, 0, amber); });
const CYPRESS = proto((put) => { put('solid', C(0.3, 0.4, 2, 5), 0, 1, 0, umber); put('leaf', new T.IcosahedronGeometry(1.7, 0).scale(1, 3.2, 1), 0, 6.4, 0, '#7f9a3c'); });
const OLIVE = proto((put) => { put('solid', C(0.4, 0.7, 4, 5), 0, 2, 0, umber); put('leaf', new T.IcosahedronGeometry(2.8, 0).scale(1.2, 0.8, 1.2), 0, 5.4, 0, '#b8a63e'); });
const BOULDER = proto((put) => { put('solid', new T.DodecahedronGeometry(1, 0).scale(1, 0.7, 1), 0, 0.3, 0, '#c08a45'); });
const BARGE = proto((put) => { put('solid', S(1, 12, 6).scale(2.4, 0.9, 6.4), 0, 0, 0, gold); put('solid', B(3.2, 0.5, 8), 0, 0.8, 0, ivory); put('solid', C(0.2, 0.2, 6, 5), 0, 3.6, 0, bronze); put('leaf', B(0.16, 4.2, 5), 0, 4.6, 0.6, royal); put('glow', B(2.2, 0.3, 0.4), 0, 0, 6.2, amber); put('glow', B(3.4, 0.2, 8.4), 0, -0.6, 0, amber); });

const streets = (r, spokes) => plaza(r, { base: 'rgba(232,202,142,1)', road: '#c79a56', mark: '#fff1c4', light: '#ffc861', spokes, extra(g, lights) { if (lights) return; g.strokeStyle = 'rgba(150,104,52,.35)'; g.lineWidth = 0.4; for (let i = 0; i < 24; i++) { const a = (i / 24) * tau; g.beginPath(); g.moveTo(Math.sin(a) * r * 0.32, Math.cos(a) * r * 0.32); g.lineTo(Math.sin(a) * r * 0.85, Math.cos(a) * r * 0.85); g.stroke(); } } });
const W = 1050;
const canals = (g) => { g.beginPath(); g.arc(0, -330, 168, 0, tau); g.stroke(); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 118, -210); g.bezierCurveTo(s * 215, -90, s * 205, 120, s * 215, 330); g.bezierCurveTo(s * 220, 520, s * 420, 640, s * 520, 1050); g.stroke(); g.beginPath(); g.moveTo(s * 166, -350); g.bezierCurveTo(s * 420, -420, s * 640, -250, s * 1050, -330); g.stroke(); } };

export const LEADERSHIP = {
  rough: 0,
  land: [[[-W, -W], [W, -W], [W, W], [-W, W]]],
  parks: [[-300, 200, 26], [300, 200, 26], [0, 300, 40]],
  paint(g, { hash }) {
    g.fillStyle = '#d9ab62'; g.fillRect(-W, -W, W * 2, W * 2);
    for (let k = 0; k < 1500; k++) { const x = (hash(k * 1.31) * 2 - 1) * W, z = (hash(k * 2.17) * 2 - 1) * W, s = 18 + hash(k * 5.3) * 70; g.fillStyle = ['rgba(240,206,140,.35)', 'rgba(184,126,64,.3)', 'rgba(250,224,164,.3)', 'rgba(160,150,70,.22)'][k % 4]; g.beginPath(); g.ellipse(x, z, s, s * 0.32, 0.25, 0, tau); g.fill(); }
    g.strokeStyle = 'rgba(160,108,54,.3)'; g.lineWidth = 2; for (let k = 0; k < 60; k++) { const z = -W + k * 36; g.beginPath(); g.moveTo(-W, z); for (let x = -W; x <= W; x += 70) g.lineTo(x, z + Math.sin(x / 90 + k) * 14); g.stroke(); } // dunes
    for (const [w, c] of [[52, '#fbeecb'], [44, '#a8682c'], [34, '#f2b13c']]) { g.strokeStyle = c; g.lineWidth = w; canals(g); }
  },
  cut(g) { g.strokeStyle = '#000'; g.lineWidth = 34; canals(g); },
  districts: [{ x: [-590, -240], z: [-150, 270], fill: 0.62, angle: 0.12 }, { x: [-190, 190], z: [-120, 270], fill: 0.62 }, { x: [240, 590], z: [-150, 270], fill: 0.62, angle: -0.12 }, { x: [-470, -190], z: [-330, -170], fill: 0.45, angle: 0.4 }, { x: [190, 470], z: [-330, -170], fill: 0.45, angle: -0.4 }],
  block: 24,
  ground: { road: 'vec3(.7, .5, .27)', lane: '.12', code: `float open = (1. - smoothstep(.3, .6, k.r)) * c.a, flow = noise3(vec3(m * .05, uTime * .3)) * .6 + noise3(vec3(m * .16 - uTime * .4, 5.)) * .4;
        base = mix(base, mix(vec3(.72, .4, .1), vec3(1., .82, .38), flow), open); ipGlow += open * vec3(1., .62, .18) * (.12 + .5 * smoothstep(.55, .8, flow));` },
  clouds: { lit: '#fff2d2', shade: '#e0b878', amount: 0.72 },
  town({ rand, near, yaw }) {
    const t = rand(), turn = yaw + ((rand() * 4) | 0) * 1.5708, s = 0.9 + rand() * 0.25, tint = ['#ffffff', '#ffe9c8', '#ffd9a0', '#fff6e4'][(rand() * 4) | 0];
    if (t < 0.12) return { shape: rand() < 0.6 ? CYPRESS : OLIVE, scale: [1, 1, 1], r: 1.4, top: 10 };
    const h = 0.8 + rand() * 0.45 + near * near * (0.4 + rand() * 0.9);
    return t < 0.5 ? { shape: HOUSE, yaw: turn, scale: [s, h, s], r: 6, top: 12 * h, tint } : t < 0.84 ? { shape: MANOR, yaw: turn, scale: [s, h, s], r: 6.8, top: 15.6 * h, tint } : { shape: MINARET, yaw: turn, scale: [s, h * 1.1, s], r: 4.2, top: 32 * h, tint };
  },
  wild: { count: 2200, make({ rand }) { const t = rand(), s = 0.8 + rand() * 0.7, b = 2 + rand() * rand() * 14; return t < 0.4 ? { shape: CYPRESS, scale: [s, s * 1.2, s], r: 1.5, top: 12 * s } : t < 0.72 ? { shape: OLIVE, yaw: t * 9, scale: [s, s, s], r: 2, top: 7 * s } : { shape: BOULDER, yaw: t * 40, scale: [b, b, b], r: b, top: b }; } },
  routes: {
    way: { color: '#ffc861', closed: true, points: [[-430, 18, 11], [-300, -10, 12], [-205, -14, 19], [-110, -4, 12], [0, 12, 11], [110, -4, 12], [205, -14, 19], [300, -10, 12], [430, 18, 11], [580, -40, 12], [600, -190, 12], [470, -300, 13], [360, -390, 21], [170, -470, 21], [0, -510, 19], [-170, -470, 21], [-360, -390, 21], [-470, -300, 13], [-600, -190, 12], [-580, -40, 12]] },
    sky: { color: gold, closed: true, points: [[0, 210, 104], [260, 190, 118], [520, 120, 112], [540, -160, 120], [300, -400, 126], [0, -470, 132], [-300, -400, 126], [-540, -160, 120], [-520, 120, 112], [-260, 190, 118]] },
  },
  roads: {
    way: { width: 5.4, deck: '#f3dfb0', stripe: 1.5, stripeColor: '#c2334a', every: 20, post({ put, solid, s, i, h, water }) {
      if (water) { put('solid', B(9, h, 3), s, 0, h / 2, sand, true); } else { for (const x of [-4.2, 4.2]) put('solid', B(1.6, h - 0.8, 1.6), s, x, (h - 0.8) / 2, sand, true); put('solid', ring(3.4, 0.7, 14, Math.PI).rotateY(Math.PI / 2), s, 0, h - 5, bronze, true); }
      solid(s, 0, 4.6, h);
      for (const x of [-5.2, 5.2]) { put('solid', C(0.18, 0.24, 7, 6), s, x, 3.5, bronze); if (i % 2) put('lamp', S(0.6, 8, 6), s, x, 7.4, '#ffe2a0'); else put('leaf', B(0.12, 4.4, 2), s, x, 4.8, i % 4 ? navy : royal); }
    } },
    sky: { width: 0, every: 1e4, post() {} },
  },
  movers: [{ road: 'sky', shape: BARGE, count: 13, speed: 17, bob: 1.6 }, { road: 'way', shape: proto((put) => { put('solid', B(2.2, 1.4, 4.6), 0, 1.1, 0, ivory); put('solid', B(2.4, 0.3, 4.8), 0, 2, 0, gold); put('glow', B(1.8, 0.5, 0.3), 0, 1, -2.4, amber); }), count: 26, speed: 19, lanes: 3.3, up: 0.2 }],
  sites: [
    { // AMC: a grand picture palace with a screen under the open sky
      east: -430, south: 82, radius: 92, color: '#ff9f8a', sign: 100, streets: streets(92, 6),
      build(k) {
        const { put, solid, clear, rand } = k;
        put('solid', C(36, 38, 3, 40), 0, 1.5, 0, sand); put('lit', windows(B(46, 26, 24), 46, 26), 0, 16, -14, '#e8c98f'); put('solid', B(49, 2, 27), 0, 29.8, -14, ivory); solid(-14, -14, 14, 40); solid(14, -14, 14, 40); solid(0, -14, 14, 62);
        for (let i = 0; i < 4; i++) put('solid', B(28 - i * 6, 7, 18 - i * 3), 0, 34 + i * 7, -14, i % 2 ? gold : royal); put('solid', C(0.2, 1, 12, 6), 0, 67, -14, bronze);
        for (const x of [-1, 1]) for (let i = 0; i < 3; i++) { put('solid', B(3, 30 + i * 9, 5), x * (12 + i * 5), 18 + i * 4.5 - i * 4, 0, i % 2 ? gold : ivory); put('glow', B(0.6, 26 + i * 9, 0.5), x * (12 + i * 5), 17 + i * 2, 2.8, i % 2 ? '#ff6a5a' : amber); }
        put('solid', B(40, 5, 12), 0, 12, 6, royal); put('glow', B(40.6, 0.5, 12.6), 0, 14.6, 6, '#ffe2a0'); put('glow', B(40.6, 0.5, 12.6), 0, 9.4, 6, '#ffe2a0');
        for (let i = 0; i < 26; i++) put('lamp', S(0.42, 6, 5), -19.4 + i * 1.55, 9, 12.4, '#fff0c4'); // marquee bulbs
        for (const x of [-52, 52]) { if (clear(x, -20) < 9) continue; put('solid', C(9, 11, 5, 24), x, 2.5, -22, sand); for (const y of [9, 17, 25]) { put('solid', C(9, 9, 4.6, 28), x, y, -22, y === 17 ? '#3a3340' : '#544a58'); put('solid', C(10.4, 10.4, 0.8, 28), x, y + 2.8, -22, gold); put('solid', C(10.4, 10.4, 0.8, 28), x, y - 2.8, -22, gold); } solid(x, -22, 11, 30); }
        around(12, 70, (x, z, a, i) => { if (clear(x, z) < 12 || (z > 30 && Math.abs(x) < 28)) return; const h = 15 + rand() * 16; put('lit', windows(C(5.4, 6, h, 10), 36, h, rand()), x, h / 2, z, i % 2 ? ivory : sand); put('solid', dome(6, 0.9, 14), x, h, z, i % 3 ? gold : royal); solid(x, z, 6.4, h + 6); });
        return (add, animate) => {
          const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'), tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.userData.live = true;
          const draw = (t) => { const f = g.createLinearGradient(0, 0, 512, 256); f.addColorStop(0, '#2a0f2e'); f.addColorStop(1, '#7a2e1e'); g.fillStyle = f; g.fillRect(0, 0, 512, 256); g.fillStyle = 'rgba(255,214,120,.9)'; g.beginPath(); g.arc(256, 128, 64, 0, tau); g.fill(); g.fillStyle = '#4a1a20'; g.beginPath(); g.moveTo(256, 128); g.arc(256, 128, 64, -Math.PI / 2, -Math.PI / 2 + ((t % 1) * tau)); g.fill(); g.strokeStyle = '#fff0c8'; g.lineWidth = 5; g.beginPath(); g.arc(256, 128, 76, 0, tau); g.stroke(); g.beginPath(); g.moveTo(256, 20); g.lineTo(256, 236); g.moveTo(90, 128); g.lineTo(422, 128); g.stroke(); g.fillStyle = '#fff'; g.font = '700 84px Orbitron, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(5 - (Math.floor(t) % 5)), 256, 134); tex.needsUpdate = true; };
          draw(0); const screen = moving(k, add, 0, 0, 46, mesh(new T.CylinderGeometry(60, 60, 24, 24, 1, true, -0.42, 0.84), new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide, fog: false }), 0, 0, -44)); screen.position.y = 0; let last = -1; // film leader counting down
          animate((t) => { const q = Math.floor(t * 6); if (q !== last) { last = q; draw(q / 6); } });
          for (const x of [-52, 52]) { const beam = mesh(C(7, 0.8, 90, 14).translate(0, 45, 0), glow('#ffe9b8', 0.09)), h = moving(k, add, x, -22, 30, beam); animate((t) => { h.rotation.z = Math.sin(t * 0.3 + x) * 0.45; h.rotation.x = 0.3 + Math.cos(t * 0.23 + x) * 0.3; }); }
          const band = stand(k, 0, 6, 12), tk = ticker('NOW SHOWING  ·  SHIFT OPERATIONS  ·  STAFF LEADERSHIP  ·  GUEST SERVICE  ·  SCHEDULING  ·  INVENTORY  ·  ', '#ffd98a', 1, 3.4); // text from the job's own bullet points
          const sign = mesh(new T.PlaneGeometry(39, 3.4), tk.mesh.material, 0, 0, 6.1); tk.mesh.material.map.repeat.x = 0.55; band.add(sign); add(band); animate(tk.tick);
        };
      },
    },
    { // Take 5: a wash tunnel with turning brushes, arcs of water and cars on the conveyor
      east: 0, south: 92, radius: 92, color: '#8fe9ff', sign: 84, streets: streets(92, 6),
      build(k) {
        const { put, solid, clear, rand } = k;
        put('solid', B(78, 1.6, 26), 0, 0.8, -4, sand); put('solid', B(76, 0.3, 7), 0, 1.8, -4, '#4a3a34'); for (const z of [-7.8, -0.2]) put('glow', B(76, 0.3, 0.4), 0, 2, z, '#8fe9ff');
        for (let i = -4; i <= 4; i++) { put('solid', ring(11, i % 4 ? 0.8 : 1.5, 26, Math.PI).rotateY(Math.PI / 2), i * 8, 1.6, -4, i % 2 ? gold : ivory); if (i < 4) put('glass', C(10.6, 10.6, 8, 24, 1).rotateZ(Math.PI / 2), i * 8 + 4, 1.6, -4, i % 2 ? '#8fe9ff' : '#ffe2a0'); }
        for (const x of [-37, 37]) { put('glow', ring(12.4, 0.5, 30, Math.PI).rotateY(Math.PI / 2), x, 1.6, -4, '#8fe9ff'); for (const z of [-17, 9]) { put('lit', windows(C(4, 5, 34, 12), 28, 34, rand()), x, 17, z, ivory); put('solid', dome(4.8, 1, 14), x, 34, z, gold); put('solid', C(0.1, 0.3, 6, 5), x, 41, z, bronze); solid(x, z, 5.2, 40); } }
        for (let x = -30; x <= 30; x += 10) solid(x, -4, 11, 13);
        for (let i = 0; i < 5; i++) { put('solid', B(8, 6, 7), -32 + i * 16, 3, -34, i % 2 ? ivory : sand); put('leaf', B(9, 0.5, 5), -32 + i * 16, 6.4, -28.6, i % 2 ? royal : navy); solid(-32 + i * 16, -34, 6, 7); }
        around(12, 72, (x, z, a, i) => { if (clear(x, z) < 12 || (z > 30 && Math.abs(x) < 28)) return; const h = 14 + rand() * 18; put('lit', windows(B(10, h, 10), 10, h, rand()), x, h / 2, z, i % 2 ? ivory : sand, a); put('solid', C(0.3, 8, 5, 4).rotateY(Math.PI / 4), x, h + 2.5, z, i % 2 ? gold : bronze, a); solid(x, z, 7, h + 4); });
        return (add, animate) => {
          const brush = (c, x, z) => { const g = new T.Group(); g.add(mesh(C(1.9, 1.9, 7, 14), matte(c), 0, 0, 0)); for (let i = 0; i < 6; i++) { const f = mesh(B(4.8, 6.6, 0.5), matte(i % 2 ? c : '#ffffff')); f.rotation.y = (i / 6) * Math.PI; g.add(f); } const h = moving(k, add, x, z, 5.6, g); animate((t) => { g.rotation.y = t * 5 * (z > -4 ? 1 : -1); }); return h; };
          for (const [i, x] of [-20, 0, 20].entries()) { brush(['#2f7fd6', '#d9443a', '#2f9c6a'][i], x, 2.4); brush(['#2f7fd6', '#d9443a', '#2f9c6a'][i], x, -10.4); }
          const paint = ['#d8372f', '#2d63c8', '#f0f0ee', '#e2a52c', '#3a9a6a', '#444a58'], cars = paint.map((c, i) => moving(k, add, 0, -4, 2, mesh(B(8, 1.9, 4), matte(c), 0, 1.5, 0), mesh(B(4.4, 1.6, 3.5), matte('#bfe6f5'), -0.3, 3.1, 0), ...[[-2.6, -2], [2.6, -2], [-2.6, 2], [2.6, 2]].map(([x, z]) => mesh(C(0.9, 0.9, 0.7, 12).rotateX(Math.PI / 2), matte('#26222a'), x, 0.8, z))));
          animate((t) => cars.forEach((c, i) => { c.position.x = ((t * 5 + i * 22) % 132) - 66; }));
          const n = 90, drops = new T.InstancedMesh(S(0.42, 5, 4), glow('#dff8ff', 0.8), n), o = new T.Object3D(), water = moving(k, add, 0, 0, 2, drops); drops.frustumCulled = false; water.position.y = 0;
          animate((t) => { for (let i = 0; i < n; i++) { const u = (t * 0.7 + i * 0.137) % 1, side = i % 2 ? 1 : -1, x = Math.round(((i * 7) % 9) - 4) * 9; o.position.set(x, 13 * 4 * u * (1 - u) + 11 * (1 - u * 0.6), -4 + side * (11 + u * 15)); o.scale.setScalar(0.6 + (i % 4) * 0.25); o.updateMatrix(); drops.setMatrixAt(i, o.matrix); } drops.instanceMatrix.needsUpdate = true; });
        };
      },
    },
    { // Kroger: a great market hall with checkout lanes and full stalls
      east: 430, south: 82, radius: 92, color: '#a8e07a', sign: 86, streets: streets(92, 8),
      build(k) {
        const { put, solid, clear, rand } = k, fruit = ['#e2553d', '#f2b33a', '#7fbf4a', '#e88a34', '#b8456a'];
        put('solid', B(66, 2, 40), 0, 1, -10, sand); solid(-20, -10, 18, 28); solid(0, -10, 19, 34); solid(20, -10, 18, 28);
        for (let i = -4; i <= 4; i++) put('solid', ring(19, i % 4 ? 0.9 : 1.7, 28, Math.PI).rotateY(Math.PI / 2).scale(1, 1.25, 1), i * 8, 2, -10, i % 2 ? ivory : gold);
        put('glass', C(18.4, 18.4, 64, 30, 1).rotateZ(Math.PI / 2).scale(1, 1.25, 1), 0, 2, -10, '#ffe9b0'); put('lit', windows(B(62, 12, 30), 62, 12), 0, 8, -10, ivory); put('solid', B(64, 1, 32), 0, 14.4, -10, bronze); put('glow', B(64.4, 0.3, 32.4), 0, 13.8, -10, amber);
        for (let i = -3; i <= 3; i++) { put('solid', B(3, 2, 9), i * 8, 1.4, 17, ivory); put('solid', B(3.2, 0.3, 9.2), i * 8, 2.5, 17, '#4a3a34'); put('solid', C(0.16, 0.16, 6, 5), i * 8 + 1.7, 4, 14, bronze); put('lamp', B(2, 1.4, 0.8), i * 8 + 1.7, 7.4, 14, i % 2 ? '#a8ff8a' : '#ffe2a0'); } // lanes with their lights on
        around(16, 50, (x, z, a, i) => { if (clear(x, z) < 9 || (z > 20 && Math.abs(x) < 27) || (Math.abs(x) < 40 && z > -34 && z < 14)) return; put('solid', B(8, 1.8, 5), x, 1.2, z, umber, a); put('leaf', C(0.4, 5.6, 2.6, 4).rotateY(Math.PI / 4), x, 7.4, z, fruit[i % 5], a); for (const s of [-1, 1]) put('solid', B(0.4, 6, 0.4), x + Math.cos(a) * 3.4 * s, 3.4, z - Math.sin(a) * 3.4 * s, bronze, a); for (let j = 0; j < 9; j++) put('loose', S(0.75, 6, 5), x + Math.cos(a) * ((j % 5) - 2) * 1.5, 2.5 + (j > 4 ? 0.9 : 0), z - Math.sin(a) * ((j % 5) - 2) * 1.5, fruit[(i + (j >> 2)) % 5]); solid(x, z, 5, 8.6); });
        around(12, 74, (x, z, a, i) => { if (clear(x, z) < 12 || (z > 30 && Math.abs(x) < 28)) return; const h = 13 + rand() * 16; put('lit', windows(B(11, h, 9), 11, h, rand()), x, h / 2, z, i % 2 ? sand : ivory, a); put('solid', dome(4.6, 0.9, 12), x, h, z, i % 2 ? gold : '#8fa84a', a); solid(x, z, 7.4, h + 4); });
        return (add, animate) => {
          const basket = new T.Group(), m = matte(gold, { emissive: '#6a3f00' }); basket.add(mesh(C(8, 5.6, 7, 18, 1), m), mesh(hoop(8.2, 0.5, 32), glow('#fff0c4'), 0, 3.5, 0), mesh(ring(7.4, 0.5, 26, Math.PI), m, 0, 3.4, 0)); fruit.forEach((c, i) => basket.add(mesh(new T.IcosahedronGeometry(2.6, 1), matte(c, { emissive: c, emissiveIntensity: 0.2 }), Math.sin(i * 1.26) * 4, 4.6 + (i % 2), Math.cos(i * 1.26) * 4)));
          const g = moving(k, add, 0, -10, 42, basket); animate((t) => { basket.rotation.y = t * 0.4; g.position.y = Math.sin(t * 0.8); });
          const goods = fruit.concat(fruit).map((c, i) => moving(k, add, 0, 17, 3.2, mesh(B(1.6, 1.4, 1.6), matte(c)))); animate((t) => goods.forEach((c, i) => c.position.set(((i % 7) - 3) * 8, 0, 4 - ((t * 1.6 + i * 1.7) % 8))));
        };
      },
    },
  ],
  extras: [
    { // The Crown Citadel: the colonnade, dais and crown from the first version of this planet, as the heart of the capital
      east: 0, south: -330, radius: 118, color: gold, streets: streets(118, 8),
      build(k) {
        const { put, solid } = k;
        [[44, 0], [36, 4], [28, 8]].forEach(([r, y]) => { put('solid', C(r, r + 1.4, 4, 44), 0, y + 2, 0, y % 8 ? sand : ivory); put('glow', hoop(r + 0.2, 0.3, 64), 0, y + 4, 0, amber); solid(0, 0, r + 1, y + 4); });
        around(22, 96, (x, z, a) => { put('solid', C(2, 2.4, 34, 12), x, 17, z, ivory); put('solid', B(6, 2, 6), x, 1, z, sand, a); put('solid', B(6, 2.2, 6), x, 35, z, sand, a); solid(x, z, 3.2, 38); }, 0.14);
        put('solid', hoop(96, 2.2, 88), 0, 37.5, 0, gold); put('glow', hoop(96, 0.5, 88), 0, 40, 0, amber);
        put('lit', windows(C(16, 18, 30, 20), 105, 30), 0, 27, 0, '#f2d79c'); put('solid', C(19.6, 19.6, 2, 24), 0, 42.6, 0, gold); put('solid', dome(17, 1, 28), 0, 43.6, 0, gold); solid(0, 0, 19, 62);
        around(4, 58, (x, z) => { put('lit', windows(C(6, 7, 54, 14), 42, 54), x, 27, z, ivory); put('solid', C(8, 6.6, 2.6, 14), x, 55, z, gold); put('solid', C(0.1, 6.6, 15, 14), x, 63.6, z, bronze); put('glow', hoop(7.8, 0.3, 30), x, 56.6, z, amber); solid(x, z, 7.6, 70); }, 0.785);
        return (add, animate) => {
          const m = matte(gold, { emissive: '#8a5200' }), crown = moving(k, add, 0, 0, 78, mesh(hoop(12, 2.1, 48), m)); for (let i = 0; i < 8; i++) { const a = (i / 8) * tau; crown.add(mesh(C(0.05, 2.6, 12, 4), m, Math.cos(a) * 12, 6.6, Math.sin(a) * 12), mesh(oct(1.5), glow('#fff3c0'), Math.cos(a) * 12, 13.6, Math.sin(a) * 12)); }
          animate((t) => { crown.rotation.y = t * 0.3; crown.position.y = Math.sin(t * 0.8) * 1.6; });
          const ray = mesh(C(3, 11, 190, 20).translate(0, 95, 0), glow('#ffd98a', 0.1)); moving(k, add, 0, 0, 60, ray);
          around(8, 84, (x, z, a, i) => { const flag = mesh(new T.PlaneGeometry(6, 14, 6, 1), matte(i % 2 ? royal : navy, { side: T.DoubleSide }), 3.2, 4, 0), g = moving(k, add, x, z, 13, mesh(C(0.3, 0.3, 26, 6), matte(umber)), flag); animate((t) => { g.rotation.y = Math.sin(t * 1.1 + i) * 0.35; }); }, 0.39);
        };
      },
    },
  ],
};
