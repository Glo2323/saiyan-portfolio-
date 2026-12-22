// The three destinations of Innovation Prime. Each builder fills a geometry batch in planet space, registers
// solid shapes, and returns the moving parts to add when you are down on the surface.
import * as T from '../vendor/three.min.js';
import { R, SITES, groundDir, groundMatrix, line, railDistance } from './innovation-layout.js';
import { createBatch, sweep, box, trackMatrix, canvasTexture, windowUv } from './innovation-kit.js';

const tau = Math.PI * 2;
export function random(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s & 0xffffff) / 0xffffff; }; }

// Tools bound to one site: coordinates are x east, z south, heights above the ground.
export function kit(key, rand, site = SITES[key], away = railDistance) {
  const batch = createBatch(), colliders = [];
  const M = (x, y, z, yaw) => groundMatrix(site, x, z, y, yaw);
  const put = (kind, geo, x, y, z, color, yaw = 0) => batch.add(kind, geo, M(x, y, z, yaw), color);
  const solid = (x, z, r, top) => colliders.push({ dir: groundDir(site, x, z), r, top });
  // A tower standing on the ground, with windows, a lit crown and optional setbacks.
  function tower(x, z, w, h, { yaw = 0, sides = 4, color, trim, steps = 1, depth = w, crown = true } = {}) {
    let y = 0, k = 1;
    for (let i = 0; i < steps; i++) {
      const part = steps === 1 ? h : i === steps - 1 ? h - y : h * (0.52 - i * 0.12), ww = w * k, dd = depth * k;
      const g = sides === 4 ? new T.BoxGeometry(ww, part, dd) : new T.CylinderGeometry(ww / 2, ww / 2, part, sides);
      put('lit', windowUv(g, sides === 4 ? ww : ww * 2.6, part, rand()), x, y + part / 2, z, color, yaw);
      y += part;
      if (crown) put('glow', sides === 4 ? new T.BoxGeometry(ww + 0.5, 0.5, dd + 0.5) : new T.CylinderGeometry(ww / 2 + 0.3, ww / 2 + 0.3, 0.5, sides), x, y - 0.8, z, trim, yaw);
      k *= 0.72;
    }
    solid(x, z, Math.max(w, depth) * (sides === 4 ? 0.62 : 0.52), h);
    return y;
  }
  return { key, site, batch, colliders, M, put, solid, tower, rand, add: batch.add, clear: (x, z) => away(groundDir(site, x, z)) };
}

// Group standing on the site, for parts that move.
export function stand(k, x, z, y = 0) { const g = new T.Group(); k.M(x, y, z).decompose(g.position, g.quaternion, g.scale); return g; }
export const basic = (color, opacity = 1) => new T.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, side: T.DoubleSide, depthWrite: opacity >= 1, blending: opacity < 1 ? T.AdditiveBlending : T.NormalBlending });

// A lit band of moving text wrapped around a tower.
export function ticker(text, color, r, h) {
  const tex = canvasTexture(2048, 96, (g, w, hh) => {
    g.fillStyle = '#050b18'; g.fillRect(0, 0, w, hh);
    g.fillStyle = color; g.fillRect(0, 0, w, 5); g.fillRect(0, hh - 5, w, 5);
    let size = 58; do g.font = `700 ${size}px Orbitron, Inter, sans-serif`; while (g.measureText(text).width > w - 40 && --size > 20);
    g.textBaseline = 'middle'; g.fillText(text, 20, hh / 2 + 3);
  }, true);
  tex.repeat.x = Math.max(1, Math.round((tau * r) / (h * 21)));
  const mesh = new T.Mesh(new T.CylinderGeometry(r, r, h, 48, 1, true), new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide }));
  return { mesh, tick: (t) => { tex.offset.x = (t * 0.02) % 1; } };
}

const BUILD = {
  // Financial capital: a ring-and-avenue plan rising to a gold-lit central district.
  'ledger-city'(k) {
    const { put, solid, tower, rand, clear, site } = k, gold = '#ffcf6a', teal = '#4ff0d0', stone = '#c9d6ea', navy = '#33507e';
    // The Ledger: twin slabs joined by lit horizontal lines, like the rows of an account book
    for (const s of [-1, 1]) { put('lit', windowUv(new T.BoxGeometry(9, 104, 14), 14, 104, rand()), s * 8.5, 52, 0, '#4a689c'); put('glow', new T.BoxGeometry(0.6, 106, 0.6), s * 13.2, 53, 7.2, gold); put('glow', new T.BoxGeometry(0.6, 106, 0.6), s * 13.2, 53, -7.2, gold); }
    for (let i = 0; i < 12; i++) put('glow', new T.BoxGeometry(8.4, 0.7, 11), 0, 14 + i * 7.6, 0, i % 3 === 2 ? gold : teal);
    put('solid', new T.BoxGeometry(27, 3, 16), 0, 105, 0, stone);
    put('solid', new T.CylinderGeometry(0.3, 1.4, 20, 6), 0, 116, 0, stone);
    put('solid', new T.CylinderGeometry(19, 21, 3, 32), 0, 1.5, 0, stone);
    solid(0, 0, 16, 107);
    // Reserve Bank: colonnade and stepped roof
    const bx = -32, bz = 12;
    put('solid', new T.BoxGeometry(25, 2.4, 19), bx, 1.2, bz, stone);
    put('lit', windowUv(new T.BoxGeometry(18, 14, 12), 18, 14, 0.2), bx, 9, bz, navy);
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) put('solid', new T.CylinderGeometry(0.85, 1, 13, 8), bx - 10.5 + i * 3.5, 8.9, bz + s * 8, '#f2ead6');
    put('solid', new T.BoxGeometry(25, 2, 19), bx, 16.4, bz, stone);
    put('solid', new T.CylinderGeometry(0.01, 14, 7, 4, 1).rotateY(Math.PI / 4).scale(1.25, 1, 0.94), bx, 20.9, bz, '#e9c777');
    put('glow', new T.BoxGeometry(25.4, 0.5, 19.4), bx, 17.6, bz, gold);
    solid(bx, bz, 14, 24);
    // The Vault: a drum with a great circular door
    const vx = 33, vz = 12;
    put('solid', new T.CylinderGeometry(13, 14, 22, 28), vx, 11, vz, '#8fa3c4');
    for (const y of [5, 11, 17]) put('glow', new T.TorusGeometry(13.6, 0.3, 5, 40).rotateX(Math.PI / 2), vx, y, vz, gold);
    put('solid', new T.CylinderGeometry(8, 8, 3, 28).rotateX(Math.PI / 2), vx, 11, vz + 13, '#d8c08a');
    put('glow', new T.TorusGeometry(8, 0.45, 6, 36), vx, 11, vz + 14.6, gold);
    for (let i = 0; i < 6; i++) put('solid', new T.BoxGeometry(1, 13, 1).rotateZ((i / 6) * Math.PI), vx, 11, vz + 14.8, '#7f8faf');
    put('solid', new T.SphereGeometry(12.6, 24, 8, 0, tau, 0, Math.PI / 2).scale(1, 0.5, 1), vx, 22, vz, '#e9c777');
    solid(vx, vz, 14.5, 27);
    // Exchange towers complete the financial district skyline
    const inner = [[-22, -26, 13, 82, 8], [23, -27, 13, 88, 4], [0, -31, 14, 70, 6], [-40, -14, 12, 64, 4], [41, -13, 12, 68, 8]];
    for (const [x, z, w, h, sides] of inner) { tower(x, z, w, h, { sides, steps: 3, color: '#4d6fa8', trim: gold }); put('solid', new T.CylinderGeometry(0.15, 0.6, 14, 5), x, h + 7, z, stone); put('glow', new T.OctahedronGeometry(1), x, h + 14, z, gold); }
    // Surrounding business and residential districts, lower toward the edge
    for (const [r, n, hi] of [[62, 24, 44], [76, 30, 31], [90, 36, 20]]) for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * tau, x = Math.sin(a) * r, z = Math.cos(a) * r, w = 8 + rand() * 4.5;
      if (i % (n / 6) === 0 || clear(x, z) < w * 0.75 + 7 || (z > 52 && Math.abs(x) < 25)) continue; // avenues, railway, arrival plaza
      const h = hi * (0.55 + rand() * 0.75);
      tower(x, z, w, h, { yaw: a, sides: rand() < 0.7 ? 4 : 8, steps: h > 30 ? 2 : 1, color: rand() < 0.5 ? '#3d5c92' : '#54709c', trim: rand() < 0.6 ? gold : teal });
    }
    // Avenue lamps
    for (let i = 0; i < 6; i++) for (let r = 24; r < 98; r += 12) { const a = (i / 6) * tau, x = Math.sin(a) * r + Math.cos(a) * 3.6, z = Math.cos(a) * r - Math.sin(a) * 3.6; if (clear(x, z) > 8) { put('solid', new T.CylinderGeometry(0.12, 0.16, 4.4, 4), x, 2.2, z, '#6d7f9e'); put('lamp', new T.SphereGeometry(0.42, 6, 4), x, 4.6, z, '#fff0c4'); } }
    return (add, animate) => {
      const coin = stand(k, 0, 0, 136);
      const face = canvasTexture(256, 256, (g) => { g.fillStyle = '#6b4a10'; g.beginPath(); g.arc(128, 128, 128, 0, tau); g.fill(); g.strokeStyle = '#ffe3a0'; g.lineWidth = 12; g.beginPath(); g.arc(128, 128, 112, 0, tau); g.stroke(); g.fillStyle = '#fff0c4'; g.font = '700 170px Orbitron, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', 128, 138); });
      const disc = new T.Mesh(new T.CylinderGeometry(8, 8, 1, 40).rotateX(Math.PI / 2), basic(gold)), faces = [0, 1].map((i) => { const m = new T.Mesh(new T.CircleGeometry(7.9, 40), new T.MeshBasicMaterial({ map: face, transparent: true })); m.rotation.y = i * Math.PI; m.position.z = i ? -0.52 : 0.52; return m; });
      coin.add(disc, ...faces);
      add(coin);
      const up = coin.quaternion.clone(), spin = new T.Quaternion(), Y = new T.Vector3(0, 1, 0);
      animate((t) => coin.quaternion.copy(up).multiply(spin.setFromAxisAngle(Y, t * 0.7)));
      const band = stand(k, 0, 0, 30), tk = ticker('DEPOSITS  ·  PAYMENTS  ·  VENDOR SEARCH  ·  DATE RANGE  ·  MONTHLY REPORTS  ·  YEARLY REPORTS  ·  ', gold, 17.5, 4.6);
      band.add(tk.mesh); add(band); animate(tk.tick);
    };
  },

  // Rail hub: a vaulted train hall on the Grand Loop, a domed concourse, and the Meridian Line crossing overhead.
  'transfer-station'(k) {
    const { put, solid, tower, rand, add, clear } = k, cyan = '#5fe9ff', white = '#e6eef8', steel = '#6f86a8';
    const L = line('grand'), s0 = L.stops[1], P = line('meridian'), p0 = P.stops[0];
    const throat = (s) => { const u = Math.min(1, Math.max(0, (92 - Math.abs(s - s0)) / 34)); return u * u * (3 - 2 * u); };
    // sidings that leave the main line, run through the hall and rejoin it
    for (const side of [-1, 1]) {
      const o = (s) => side * (2.7 + throat(s) * 12.6);
      add('solid', sweep(L, s0 - 92, s0 + 92, box(-1.9, 1.9, -1.3, 0), { offset: o }), null, '#3a4b69');
      add('glow', sweep(L, s0 - 92, s0 + 92, box(-0.35, 0.35, 0, 0.35), { offset: o }), null, '#bdf6ff');
      // platforms: an island beside the main line and a wide outer one
      add('solid', sweep(L, s0 - 46, s0 + 46, box(-2.4, 2.4, -8, 0.9), { offset: side * 9.1 }), null, white);
      add('solid', sweep(L, s0 - 46, s0 + 46, box(-3.6, 3.6, -8, 0.9), { offset: side * 21.6 }), null, white);
      for (const e of [side * 6.8, side * 11.4, side * 18.1]) add('glow', sweep(L, s0 - 46, s0 + 46, box(-0.14, 0.14, 0.88, 1.1), { offset: e }), null, '#ffd36e');
      for (let i = -5; i <= 5; i++) {
        const s = s0 + i * 8;
        add('solid', new T.BoxGeometry(0.4, 4.6, 0.4), trackMatrix(L, s, side * 9.1, 3.2), steel);
        add('solid', new T.BoxGeometry(4.6, 0.3, 6.4), trackMatrix(L, s, side * 9.1, 5.6), '#3b5b88');
        add('glow', new T.BoxGeometry(3.4, 0.16, 4.6), trackMatrix(L, s, side * 9.1, 5.36), '#fff3d2');
        if (i % 2 === 0) add('solid', new T.BoxGeometry(3, 0.7, 1), trackMatrix(L, s, side * 21.6, 1.3), '#4a6a97');
        if (i % 3 === 0) { add('solid', new T.BoxGeometry(3.6, 1.8, 0.3), trackMatrix(L, s + 3, side * 21.6, 4.4), '#0c1830'); add('glow', new T.BoxGeometry(3, 0.24, 0.34), trackMatrix(L, s + 3, side * 21.6, 4.8), cyan); add('glow', new T.BoxGeometry(2.2, 0.2, 0.34), trackMatrix(L, s + 3, side * 21.6, 4.2), '#ffd36e'); }
      }
    }
    // the hall: arched ribs under an energy canopy
    const arch = (n, w, h) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI - (i / n) * Math.PI; return [Math.cos(a) * w, Math.sin(a) * h - 2]; });
    for (let i = -6; i <= 6; i++) add('solid', new T.TorusGeometry(26.5, i % 6 ? 0.6 : 1.3, 6, 30, Math.PI).scale(1, 0.86, 1), trackMatrix(L, s0 + i * 8, 0, -2), i % 6 ? '#b9c9e0' : white);
    for (const e of [-1, 1]) add('glow', new T.TorusGeometry(27.6, 0.5, 6, 40, Math.PI).scale(1, 0.86, 1), trackMatrix(L, s0 + e * 49.6, 0, -2), cyan);
    add('glass', sweep(L, s0 - 48, s0 + 48, arch(18, 26.2, 22.4), { closed: false, step: 8 }), null, '#8fdcff');
    for (const x of [-16, 0, 16]) add('glow', sweep(L, s0 - 48, s0 + 48, box(-0.25, 0.25, 0, 0.4), { offset: x, rise: Math.sqrt(1 - (x / 26.5) ** 2) * 22.8 - 2.6 }), null, '#d6f7ff');
    // central terminal north of the tracks, joined to the hall
    put('lit', windowUv(new T.CylinderGeometry(22, 23, 13, 40), 150, 13, 0.3), 0, 6.5, -58, '#5678a8');
    put('solid', new T.CylinderGeometry(24, 24, 1.4, 40), 0, 13.6, -58, white);
    put('glow', new T.TorusGeometry(24.2, 0.35, 6, 64).rotateX(Math.PI / 2), 0, 13.6, -58, cyan);
    put('glass', new T.SphereGeometry(20, 32, 12, 0, tau, 0, Math.PI / 2).scale(1, 0.62, 1), 0, 14, -58, '#a8ecff');
    for (let i = 0; i < 8; i++) put('solid', new T.TorusGeometry(20, 0.35, 5, 24, Math.PI).scale(1, 0.62, 1).rotateY((i / 8) * Math.PI), 0, 14, -58, white);
    put('lit', windowUv(new T.BoxGeometry(17, 9, 14), 17, 9, 0.7), 0, 4.5, -31, '#5678a8');
    put('solid', new T.CylinderGeometry(1.4, 3.6, 74, 10), 0, 45, -58, white);
    put('lit', windowUv(new T.CylinderGeometry(6.4, 4, 6, 20), 40, 6, 0.1), 0, 74, -58, '#5678a8');
    put('glow', new T.CylinderGeometry(6.8, 6.8, 0.6, 24), 0, 77.4, -58, cyan);
    put('solid', new T.CylinderGeometry(0.1, 0.8, 16, 6), 0, 86, -58, white);
    solid(0, -58, 24.5, 15); solid(0, -58, 20, 25); solid(0, -58, 6.8, 80);
    // side terminals
    for (const [x, z] of [[-52, -46], [34, -60], [-58, 40], [30, 46]]) { tower(x, z, 18, 11, { depth: 13, color: '#4f719f', trim: cyan }); put('solid', new T.BoxGeometry(20, 0.8, 15), x, 11.4, z, white); }
    for (const [x, z, h] of [[-74, -30, 30], [-34, -78, 38], [36, -82, 34], [-76, 58, 24], [82, 52, 26], [84, -52, 32]]) if (clear(x, z) > 14) tower(x, z, 10, h, { sides: 8, steps: 2, color: '#4a6a97', trim: cyan });
    // Meridian platforms, high above the crossing, with lift towers down to the hall
    for (const e of [-1, 1]) {
      add('solid', sweep(P, p0 - 24, p0 + 24, box(-1.9, 1.9, -0.8, 0.9), { offset: e * 7.4 }), null, white);
      add('glow', sweep(P, p0 - 24, p0 + 24, box(-0.14, 0.14, 0.88, 1.1), { offset: e * 5.8 }), null, '#ffd36e');
      add('solid', sweep(P, p0 - 20, p0 + 20, box(-2.6, 2.6, 5.4, 5.8), { offset: e * 7.4 }), null, '#ffc861');
      for (const q of [-18, 18]) { const m = trackMatrix(P, p0 + q, e * 9.6, 18, true); add('lit', windowUv(new T.CylinderGeometry(1.9, 1.9, 38, 10), 14, 38, 0.4), m, '#5678a8'); const d = new T.Vector3().setFromMatrixPosition(m).normalize(); k.colliders.push({ dir: d, r: 2.2, top: 37 }); }
    }
    // freight yard: file containers waiting for transfer
    const file = ['#2f6fb0', '#2b8f9c', '#4a5fb8', '#c08a3a'];
    for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) { const n = 1 + ((rand() * 3) | 0); for (let y = 0; y < n; y++) { const x = -40 + i * 6.4, z = 40 + j * 6, c = file[(rand() * 4) | 0]; if (x > -14 && z > 44) continue; put('loose', new T.BoxGeometry(5.6, 2.7, 4), x, 1.5 + y * 2.9, z, c); put('glow', new T.BoxGeometry(3.4, 0.3, 4.1), x, 1.9 + y * 2.9, z, '#a9f3ff'); } }
    for (const x of [-46, -10]) for (const z of [36, 58]) put('solid', new T.BoxGeometry(0.9, 15, 0.9), x, 7.5, z, '#ffc861');
    for (const z of [36, 58]) put('solid', new T.BoxGeometry(37, 1.1, 1.1), -28, 15.2, z, '#ffc861');
    return (addTo, animate) => {
      const halo = stand(k, 0, -58, 62), rings = [[13, 0], [16.5, 7], [11, -8]].map(([r, y], i) => { const m = new T.Mesh(new T.TorusGeometry(r, 0.42, 6, 64), basic(i === 1 ? '#ffc861' : cyan)); m.position.y = y; m.rotation.x = Math.PI / 2; halo.add(m); return m; });
      addTo(halo);
      animate((t) => rings.forEach((m, i) => { m.rotation.x = Math.PI / 2 + Math.sin(t * 0.5 + i * 2) * 0.16; m.rotation.y = Math.cos(t * 0.4 + i) * 0.16; }));
      const board = stand(k, 0, -58, 20.5), tk = ticker('DEPARTURES  ·  PLATFORM 1 LEDGER CITY  ·  PLATFORM 2 AUTOMATION LABS  ·  FILE TRANSFER IN SERVICE  ·  ', '#8ff2ff', 24.6, 4.2);
      board.children.length = 0; tk.mesh.position.y = -3.4; board.add(tk.mesh); addTo(board); animate(tk.tick);
      const gantry = stand(k, -28, 47, 14), box1 = new T.Mesh(new T.BoxGeometry(5.6, 2.7, 4), new T.MeshLambertMaterial({ color: '#2f6fb0' })), beam = new T.Mesh(new T.BoxGeometry(2, 1, 23), new T.MeshLambertMaterial({ color: '#ffc861' })), rope = new T.Mesh(new T.BoxGeometry(0.15, 1, 0.15), basic('#d8e6f8'));
      gantry.add(beam, box1, rope); addTo(gantry);
      animate((t) => { const x = Math.sin(t * 0.25) * 15, d = 5 + Math.sin(t * 0.5) * 1.6; beam.position.x = box1.position.x = rope.position.x = x; box1.position.y = -d; rope.scale.y = d; rope.position.y = -d / 2; });
    };
  },

  // A city still being built: open steel, scaffolding, cranes, half-laid roads and robots at work.
  'automation-lab'(k) {
    const { put, solid, tower, rand, clear } = k, orange = '#ff9a3c', violet = '#a98bff', steel = '#c96f2c', concrete = '#8a90a0';
    const cranes = [], sparksAt = [];
    const bar = (kind, x, y, z, w, h, d, c) => put(kind, new T.BoxGeometry(w, h, d), x, y, z, c);
    const LOTS = [[-26, -16, 13, 58, 0.45], [26, -18, 14, 66, 0.55], [0, -44, 13, 50, 1], [-50, -34, 12, 40, 0.3], [52, -36, 12, 44, 0.6], [-52, 6, 13, 34, 1], [54, 6, 12, 38, 0.35], [-30, 20, 11, 26, 0], [30, 20, 11, 28, 0.5], [-26, -74, 12, 32, 0.4], [28, -74, 12, 34, 1], [-74, -8, 11, 24, 0.2], [76, -12, 11, 26, 0.45], [-62, -62, 11, 22, 0], [64, -62, 11, 24, 0], [-40, 74, 11, 18, 0.3], [42, 74, 11, 20, 0]];
    LOTS.forEach(([x, z, w, h, done], i) => {
      if (clear(x, z) < w * 0.75 + 7) return;
      bar('solid', x, 0.4, z, w + 6, 0.8, w + 6, '#5b6070');
      const y0 = Math.round((h * done) / 4) * 4;
      if (done >= 1) { tower(x, z, w, h, { steps: 2, color: '#6a5f96', trim: violet }); return; } // the few finished blocks
      if (y0) put('lit', windowUv(new T.BoxGeometry(w, y0, w), w, y0, rand()), x, y0 / 2, z, '#6a5f96');
      // open frame above, thinning out toward the top
      const top = done ? h : 8;
      for (let y = y0; y <= top; y += 4) {
        if (y > y0) for (const s of [-1, 1]) { bar('solid', x, y, z + (s * w) / 2, w, 0.45, 0.45, steel); bar('solid', x + (s * w) / 2, y, z, 0.45, 0.45, w, steel); }
        if (y < top - 8 && y > y0) bar('solid', x, y, z, w * 0.96, 0.4, w * 0.96, concrete);
      }
      for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { if (!a && !b) continue; const t = top - (rand() < 0.4 ? 4 : 0) + 2; bar('solid', x + (a * w) / 2, y0 + (t - y0) / 2, z + (b * w) / 2, 0.55, t - y0, 0.55, steel); }
      solid(x, z, w * 0.62, top);
      put('beacon', new T.SphereGeometry(0.8, 8, 6), x + w / 2, top + 3, z + w / 2, '#ff4a30');
      if (!done) return;
      // scaffolding around the level being worked on
      const s0 = Math.max(0, y0 - 8), s1 = Math.min(top, y0 + 10), o = w / 2 + 1.5;
      for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        for (let q = -2; q <= 2; q++) { const u = (q / 2) * o; bar('machine', x + ax * o + az * u, (s0 + s1) / 2, z + az * o + ax * u, 0.2, s1 - s0, 0.2, '#ffd36e'); }
        for (let y = s0 + 3; y <= s1; y += 3) { bar('machine', x + ax * o, y, z + az * o, az ? o * 2 : 0.18, 0.18, ax ? o * 2 : 0.18, '#ffd36e'); bar('machine', x + ax * (o - 0.7), y - 0.2, z + az * (o - 0.7), az ? o * 2 : 1.2, 0.12, ax ? o * 2 : 1.2, '#7c6a4e'); }
      }
      sparksAt.push([x + o, s1, z]);
      if (i % 2 === 0 || i === 1) cranes.push([x + w / 2 + 5.5, z - w / 2 - 5.5, h + 14, i]);
    });
    cranes.push([12, -26, 62, 3], [-14, 14, 44, 8]);
    for (const [x, z, h] of cranes) {
      for (const a of [-1, 1]) for (const b of [-1, 1]) bar('machine', x + a * 0.9, h / 2, z + b * 0.9, 0.3, h, 0.3, orange);
      for (let y = 3; y < h; y += 4) { bar('machine', x, y, z, 2, 0.24, 2, orange); }
      bar('solid', x, 0.6, z, 5, 1.2, 5, concrete);
      bar('machine', x, h + 1, z, 2.6, 2.4, 2.6, '#f4f0e6');
      put('beacon', new T.SphereGeometry(0.7, 8, 6), x, h + 5.4, z, '#ff4a30');
      solid(x, z, 1.7, h + 2);
    }
    const jib = createBatch(), I = new T.Matrix4(), J = (w, h, d, x, y, z, c, kind = 'solid') => jib.add(kind, new T.BoxGeometry(w, h, d), I.clone().makeTranslation(x, y, z), c);
    J(24, 0.5, 0.5, 11, 2.6, 0.7, orange); J(24, 0.5, 0.5, 11, 2.6, -0.7, orange); J(24, 0.4, 0.4, 11, 4, 0, orange); J(9, 0.9, 1.6, -5, 2.6, 0, orange); J(3, 3, 2.4, -9, 2, 0, concrete); J(0.12, 12, 0.12, 18, -3.6, 0, '#e8edf5'); J(5, 0.7, 0.7, 18, -10, 0, steel); J(1.4, 0.4, 1.8, 18, 2.2, 0, '#fff2c8', 'glow');
    for (let i = 0; i < 8; i++) J(0.25, 1.6, 1.4, 1 + i * 3, 3.3, 0, orange);
    const jibs = jib.merge();
    for (const [x, z, h, i] of cranes) k.batch.add('jib', jibs.solid, k.M(x, h, z, i * 1.7), orange);
    // AI core: a half-panelled sphere on a ring of supports, the first thing finished and still being clad
    const shell = new T.IcosahedronGeometry(13, 2), sp = shell.attributes.position, keep = [];
    for (let i = 0; i < sp.count; i += 3) if (sp.getY(i) + sp.getY(i + 1) + sp.getY(i + 2) < 6 + (rand() - 0.5) * 16) for (let j = 0; j < 9; j++) keep.push(sp.array[i * 3 + j]);
    const clad = new T.BufferGeometry();
    clad.setAttribute('position', new T.BufferAttribute(new Float32Array(keep), 3));
    clad.computeVertexNormals();
    put('solid', clad, 0, 21, 0, '#dcd9ee');
    put('solid', new T.CylinderGeometry(17, 18, 2, 6), 0, 1, 0, '#5b6070');
    for (let i = 0; i < 6; i++) { const a = (i / 6) * tau; bar('solid', Math.cos(a) * 12, 8, Math.sin(a) * 12, 1.4, 15, 1.4, '#6a5f96'); }
    put('glow', new T.TorusGeometry(14.6, 0.4, 6, 48).rotateX(Math.PI / 2), 0, 21, 0, violet);
    solid(0, 0, 14.5, 35);
    // site clutter: material stacks, cabins, barriers and lamps
    for (let i = 0; i < 70; i++) {
      const a = rand() * tau, r = 22 + rand() * 66, x = Math.sin(a) * r, z = Math.cos(a) * r, t = rand();
      if (clear(x, z) < 9 || (z > 58 && Math.abs(x) < 22) || LOTS.some((l) => Math.hypot(l[0] - x, l[1] - z) < l[2])) continue;
      if (t < 0.4) for (let y = 0; y < 3; y++) bar('loose', x, 0.4 + y * 0.8, z, 6 - y, 0.6, 0.7 + y * 0.2, y % 2 ? steel : concrete);
      else if (t < 0.6) { bar('loose', x, 1.5, z, 5, 3, 2.6, '#e8e4da'); bar('glow', x, 1.8, z, 3.4, 0.7, 2.7, '#ffe6b0'); }
      else if (t < 0.85) for (let q = 0; q < 3; q++) bar(q % 2 ? 'solid' : 'glow', x + q * 2, 0.8, z, 1.8, 0.7, 0.3, q % 2 ? '#f4f0e6' : orange);
      else { bar('solid', x, 4, z, 0.3, 8, 0.3, concrete); bar('lamp', x, 8, z, 2.4, 0.8, 0.6, '#fff3d2'); }
    }
    // a second line that is not finished: bare deck, then only pylons waiting for it
    const L = line('grand'), a0 = L.stops[2];
    k.batch.add('solid', sweep(L, a0 + 20, a0 + 66, box(-2.2, 2.2, -1.2, 0), { offset: (s) => 14 + Math.max(0, s - a0 - 20) * 0.12 }), null, '#6a5f58');
    for (let s = a0 + 24; s < a0 + 92; s += 11) k.batch.add('solid', new T.BoxGeometry(1.6, 7.6, 1.6), trackMatrix(L, s, 14 + (s - a0 - 20) * 0.12, 3.8, true), concrete);
    return (add, animate) => {
      const machine = { surge: 'machine' }, solidM = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, userData: machine }), glowM = new T.MeshBasicMaterial({ vertexColors: true });
      for (const [x, z, h, i] of cranes) {
        const g = stand(k, x, z, h), arm = new T.Group(), a = new T.Mesh(jibs.solid, solidM); a.castShadow = true;
        arm.add(a, new T.Mesh(jibs.glow, glowM)); g.add(arm); add(g);
        animate((t) => { arm.rotation.y = i * 1.7 + Math.sin(t * 0.13 + i * 2) * 1.1; });
      }
      const core = stand(k, 0, 0, 21), wire = new T.Mesh(shell, new T.MeshBasicMaterial({ color: violet, wireframe: true, transparent: true, opacity: 0.5 })), heart = new T.Mesh(new T.IcosahedronGeometry(6, 1), basic('#e6dcff')), glow = new T.Mesh(new T.SphereGeometry(9, 20, 12), basic(violet, 0.3));
      core.add(wire, heart, glow); add(core);
      animate((t) => { heart.rotation.y = t * 0.5; const p = 1 + Math.sin(t * 1.8) * 0.08; heart.scale.setScalar(p); glow.scale.setScalar(p * p); });
      // assembly robots
      for (const [i, [x, z]] of [[-15, 24], [16, 25], [0, -25]].entries()) {
        const base = stand(k, x, z), turn = new T.Group(), up = new T.Group(), fore = new T.Group(), B = (w, h, d, y, c, par) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshLambertMaterial({ color: c, userData: machine })); m.position.y = y; m.castShadow = true; par.add(m); return m; };
        B(5, 1.6, 5, 0.8, concrete, base); B(3, 3, 3, 3, '#f4f0e6', turn); up.position.y = 4.4; B(1.6, 9, 1.8, 4.5, orange, up); fore.position.y = 9; B(1.3, 7.4, 1.3, 3.7, '#f4f0e6', fore); B(2, 0.8, 2, 7.6, '#3b3f4c', fore);
        const spark = new T.Mesh(new T.OctahedronGeometry(0.7), basic('#dff4ff')); spark.position.y = 8.6; fore.add(spark);
        up.add(fore); turn.add(up); base.add(turn); add(base);
        animate((t) => { const q = t * 0.6 + i * 2.1; turn.rotation.y = Math.sin(q * 0.7) * 1.6; up.rotation.x = 0.35 + Math.sin(q) * 0.3; fore.rotation.x = 1.5 + Math.sin(q * 1.3) * 0.4; spark.visible = Math.sin(t * 31 + i) + Math.sin(t * 47) > 0.9; });
      }
      // construction drones carrying beams between the towers
      const n = 14, drone = createBatch();
      drone.add('body', new T.BoxGeometry(1.6, 0.5, 1.6), I.clone().makeTranslation(0, 0, 0), '#f4f0e6'); drone.add('body', new T.BoxGeometry(5, 0.4, 0.4), I.clone().makeTranslation(0, -2, 0), steel);
      for (const s of [-1, 1]) drone.add('body', new T.BoxGeometry(0.1, 2, 0.1), I.clone().makeTranslation(s, -1, 0), '#dfe6f0');
      const fleet = new T.InstancedMesh(drone.merge().body, new T.MeshLambertMaterial({ vertexColors: true, emissive: '#40342a' }), n), o = new T.Object3D(), m = new T.Matrix4();
      fleet.frustumCulled = false; add(fleet);
      animate((t) => { for (let i = 0; i < n; i++) { const a = t * (0.1 + (i % 4) * 0.03) * (i % 2 ? 1 : -1) + i * 2.4, r = 30 + (i % 5) * 10; groundMatrix(k.site, Math.cos(a) * r, Math.sin(a) * r * 0.8 - 14, 34 + (i % 6) * 8 + Math.sin(t + i) * 1.5, -a, m); fleet.setMatrixAt(i, m); } fleet.instanceMatrix.needsUpdate = true; });
    };
  },
};

// A parked site brought back without its own builder still gets a simple lit outpost.
function outpost(k) {
  for (let i = 0; i < 6; i++) { const a = (i / 6) * tau + 0.5; k.tower(Math.sin(a) * 26, Math.cos(a) * 26 - 8, 8, 12 + k.rand() * 14, { sides: 8, color: '#4a6a97', trim: k.site.color }); }
}

export function buildSite(key, index) {
  const k = kit(key, random(4243 + index * 977)), live = (BUILD[key] || outpost)(k);
  return { key, site: k.site, geometry: k.batch.merge(), colliders: k.colliders, live };
}

// ---- street plans, painted on each city's ground sheet ---------------------------------------
export const line2 = (g, x0, y0, x1, y1) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
export const circle = (g, r, x = 0, y = 0) => { g.beginPath(); g.arc(x, y, r, 0, tau); g.stroke(); };
export const fade = (g, r, color, inner = 0.8) => { const f = g.createRadialGradient(0, 0, r * inner, 0, 0, r); f.addColorStop(0, color); f.addColorStop(1, color.replace(/[\d.]+\)$/, '0)')); g.fillStyle = f; g.fillRect(-r, -r, r * 2, r * 2); };
export const STREETS = {
  'ledger-city'(g, lights) {
    const R0 = 104;
    if (!lights) fade(g, R0, 'rgba(38,58,96,1)', 0.88); else { g.fillStyle = '#000'; g.fillRect(-R0, -R0, R0 * 2, R0 * 2); }
    if (!lights) for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(38,112,96,.9)'; for (const r of [55, 69, 83]) { const a = ((i + 0.5) / 6) * tau; g.beginPath(); g.arc(Math.sin(a) * r, Math.cos(a) * r, 4.5, 0, tau); g.fill(); } }
    const roads = (w, c) => { g.strokeStyle = c; g.lineWidth = w; for (const r of [24, 50, 69, 83, 97]) circle(g, r); for (let i = 0; i < 6; i++) { const a = (i / 6) * tau; line2(g, Math.sin(a) * 20, Math.cos(a) * 20, Math.sin(a) * 97, Math.cos(a) * 97); } };
    if (!lights) { roads(6, '#141d33'); g.setLineDash([2, 2]); roads(0.4, '#cfe0ff'); g.setLineDash([]); g.fillStyle = '#8d9bb8'; g.beginPath(); g.arc(0, 84, 15, 0, tau); g.fill(); }
    else { roads(6.4, '#6b4a14'); roads(5.2, '#070a12'); g.setLineDash([1.4, 2.6]); roads(0.7, '#ffd98a'); g.setLineDash([]); g.strokeStyle = '#4ff0d0'; g.lineWidth = 0.6; circle(g, 15, 0, 84); circle(g, 21); }
  },
  'transfer-station'(g, lights) {
    const R0 = 92;
    if (!lights) { fade(g, R0, 'rgba(58,78,112,1)', 0.86); g.fillStyle = '#8fa2c0'; g.fillRect(-52, -80, 104, 122); g.fillStyle = '#7488aa'; g.beginPath(); g.arc(0, 60, 24, 0, tau); g.fill(); g.strokeStyle = '#5a6d8e'; g.lineWidth = 0.35; for (let i = -52; i <= 52; i += 5.2) { line2(g, i, -80, i, 42); } for (let j = -80; j <= 42; j += 6.1) line2(g, -52, j, 52, j); }
    else { g.fillStyle = '#000'; g.fillRect(-R0, -R0, R0 * 2, R0 * 2); }
    g.strokeStyle = lights ? '#35cfe8' : '#182440'; g.lineWidth = lights ? 0.7 : 5;
    circle(g, 78); line2(g, 0, 42, 0, 86); line2(g, -78, 50, 78, 50); line2(g, -78, -44, -52, -44);
    if (lights) { circle(g, 24, 0, 60); circle(g, 17, 0, 60); circle(g, 27, 0, -58); g.strokeStyle = '#ffc861'; for (let i = -40; i <= 40; i += 10) line2(g, i, 30, i, 40); }
  },
  'automation-lab'(g, lights) {
    const R0 = 92, rand = random(99);
    if (!lights) {
      fade(g, R0, 'rgba(92,74,66,1)', 0.84);
      for (let i = 0; i < 260; i++) { const a = rand() * tau, r = Math.sqrt(rand()) * 84; g.fillStyle = rand() < 0.5 ? 'rgba(128,96,72,.35)' : 'rgba(52,46,54,.35)'; g.beginPath(); g.ellipse(Math.cos(a) * r, Math.sin(a) * r, 2 + rand() * 7, 1 + rand() * 4, rand() * 3, 0, tau); g.fill(); }
      g.strokeStyle = 'rgba(40,34,38,.6)'; g.lineWidth = 0.7; for (let i = 0; i < 12; i++) { const x = (rand() - 0.5) * 120; g.beginPath(); g.moveTo(x, -80); g.bezierCurveTo(x + 30, -20, x - 30, 20, x + 10, 80); g.stroke(); }
    } else { g.fillStyle = '#000'; g.fillRect(-R0, -R0, R0 * 2, R0 * 2); }
    // finished stretches are paved and lit, the rest is only marked out
    const done = [[0, 14, 0, 88], [-66, -28, 40, -28], [-40, -84, -40, 30], [40, -28, 40, 34], [-66, 34, 12, 34]], open = [[40, -28, 88, -28], [40, -84, 40, -28], [12, 34, 86, 34], [-88, 34, -66, 34], [-88, -60, 88, -60]];
    if (!lights) { g.strokeStyle = '#23252f'; g.lineWidth = 5.5; for (const l of done) line2(g, ...l); g.strokeStyle = '#6d5a4d'; for (const l of open) line2(g, ...l); g.setLineDash([2, 2]); g.strokeStyle = '#f4d58c'; g.lineWidth = 0.4; for (const l of done) line2(g, ...l); g.setLineDash([]); g.fillStyle = '#9a93ac'; g.beginPath(); g.arc(0, 82, 9.6, 0, tau); g.fill(); }
    else {
      g.lineWidth = 0.7; g.strokeStyle = '#a98bff'; for (const l of done) for (const s of [-3, 3]) { const v = l[0] === l[2]; line2(g, l[0] + (v ? s : 0), l[1] + (v ? 0 : s), l[2] + (v ? s : 0), l[3] + (v ? 0 : s)); }
      g.setLineDash([1.2, 4.2]); g.lineWidth = 1.1; g.strokeStyle = '#ff9a3c'; for (const l of open) line2(g, ...l); g.setLineDash([]);
    }
  },
};
STREETS.default = (g, lights) => { if (!lights) fade(g, 44, 'rgba(58,78,112,1)', 0.8); else { g.fillStyle = '#000'; g.fillRect(-44, -44, 88, 88); g.strokeStyle = '#4aa8ff'; g.lineWidth = 0.7; circle(g, 34); circle(g, 14); } };
