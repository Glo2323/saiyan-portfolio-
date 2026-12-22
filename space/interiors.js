// Planet interiors: one explorable environment per portfolio planet.
// The holo-boards are generated from the existing portfolio content, so there is one source of truth.
import * as T from '../vendor/three.min.js';
import { NOISE } from './glsl.js';

export const BOUNDS = 205, CEILING = 120;

const THEMES = {
  about: { top: '#0d4f7c', horizon: '#9fe8e4', fog: '#7fcfd2', ground: ['#2f8f63', '#d9cd9b', '#1a6d78'], light: '#fff1d0', accent: '#5ff2e2', amp: 13, sea: true, arrive: 'Origin Prime · Home World' },
  skills: { top: '#0e0524', horizon: '#8f4de0', fog: '#46208a', ground: ['#3d1d74', '#6b3cc0', '#1b0b3a'], light: '#e3ccff', accent: '#c79bff', amp: 9, arrive: 'Tech Nexus · Crystal Circuitry' },
  projects: { top: '#030819', horizon: '#1f6fd8', fog: '#0f3678', ground: ['#1c3566', '#2b5296', '#122650'], light: '#a9d6ff', accent: '#59e0ff', amp: 0, arrive: 'Innovation Prime · Project City' },
  learning: { top: '#1d6a72', horizon: '#dff0a6', fog: '#a7cf8e', ground: ['#4b8f3e', '#a3a35a', '#2c5f31'], light: '#fff3c4', accent: '#b9ff8f', amp: 17, arrive: 'Training Grounds · Proving Valley' },
  leadership: { top: '#5b2a12', horizon: '#ffdc93', fog: '#e0a55a', ground: ['#c08a45', '#e6bd74', '#8c5a2c'], light: '#fff0cc', accent: '#ffd470', amp: 7, arrive: 'Leadership Core · Golden Citadel' },
  career: { top: '#2b0a1f', horizon: '#ff8f5a', fog: '#b34c38', ground: ['#a1442d', '#d2774a', '#6b2420'], light: '#ffd2a8', accent: '#ffb072', amp: 14, arrive: 'Career Mission · Launch Site' },
};
export const interiorTheme = (id) => THEMES[id];

function rng(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s & 0xffffff) / 0xffffff; }; }
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z); let fx = x - xi, fz = z - zi;
  fx = fx * fx * (3 - 2 * fx); fz = fz * fz * (3 - 2 * fz);
  return (hash(xi, zi) * (1 - fx) + hash(xi + 1, zi) * fx) * (1 - fz) + (hash(xi, zi + 1) * (1 - fx) + hash(xi + 1, zi + 1) * fx) * fz;
}
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / ((b - a) || 1e-6))); return t * t * (3 - 2 * t); };

export function createInterior(id, stations, index, quality) {
  const th = THEMES[id];
  const rand = rng(1234 + index * 991);
  const scene = new T.Scene();
  scene.fog = new T.FogExp2(th.fog, 0.0044);
  const colliders = [];
  const animated = [];
  const lambert = (color, extra) => new T.MeshLambertMaterial({ color, flatShading: true, ...extra });
  const glowMat = (color, opacity = 1) => new T.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, blending: opacity < 1 ? T.AdditiveBlending : T.NormalBlending, side: T.DoubleSide, fog: opacity >= 1 });

  // light: one sun with a shadow map that follows the player
  scene.add(new T.HemisphereLight(th.horizon, th.ground[2], 1.7));
  const sun = new T.DirectionalLight(th.light, 2.6);
  const sunDir = new T.Vector3(0.45, 0.75, 0.35).normalize();
  if (quality > 0.8) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 1, far: 320 });
    sun.shadow.bias = -0.0008;
    sun.shadow.normalBias = 0.6;
  }
  scene.add(sun, sun.target);

  // sky dome
  const skyU = { uTop: { value: vec(th.top) }, uHor: { value: vec(th.horizon) }, uFog: { value: vec(th.fog) }, uSun: { value: sunDir }, uTime: { value: 0 } };
  const sky = new T.Mesh(new T.SphereGeometry(700, 40, 24), new T.ShaderMaterial({
    uniforms: skyU, side: T.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `#define OCTAVES 4
      varying vec3 vD; uniform vec3 uTop, uHor, uFog, uSun; uniform float uTime; ${NOISE}
      void main(){ vec3 d = normalize(vD); float h = max(d.y, 0.); vec3 c = mix(uHor, uTop, pow(h, .55)); c = mix(uFog, c, smoothstep(-.02, .16, d.y));
        vec2 p = d.xz / (d.y + .16); float n = fbm(vec3(p * 1.4 + uTime * .006, 2.)); float cl = smoothstep(.48, .78, n) * smoothstep(.03, .3, d.y);
        c = mix(c, mix(uHor, vec3(1.), .55), cl * .5); float s = max(dot(d, uSun), 0.); c += vec3(1.,.9,.7) * (pow(s, 420.) * 1.4 + pow(s, 9.) * .16);
        c += vec3(.8,.9,1.) * step(.9975, hash13(floor(d * 190.))) * smoothstep(.45, .1, dot(uTop, vec3(.6))) * h; gl_FragColor = vec4(c, 1.); }`,
  }));
  sky.renderOrder = -5;
  scene.add(sky);

  // terrain, flattened around the central plaza
  const heightAt = (x, z) => {
    if (!th.amp) return 0;
    const r = Math.hypot(x, z);
    const n = vnoise(x * 0.018 + 40 + index * 9, z * 0.018 + 17) * 0.65 + vnoise(x * 0.05 + 9, z * 0.05 + index * 5) * 0.35;
    const flat = smooth(62, 135, r);
    let h = (n - 0.42) * th.amp * 2 * flat + smooth(165, 235, r) * th.amp * 2.6 * (0.4 + n);
    if (th.sea) h = 1.5 + (n - 0.5) * 6 * smooth(30, 90, r) - smooth(70, 135, r) * 9 + smooth(180, 235, r) * 34 * n;
    return h;
  };
  const seg = quality > 0.8 ? 110 : 72;
  const ground = new T.PlaneGeometry(560, 560, seg, seg);
  ground.rotateX(-Math.PI / 2);
  const gp = ground.attributes.position, gc = new Float32Array(gp.count * 3);
  const cA = new T.Color(th.ground[0]), cB = new T.Color(th.ground[1]), cC = new T.Color(th.ground[2]), tmp = new T.Color();
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i), z = gp.getZ(i), h = heightAt(x, z);
    gp.setY(i, h);
    const n = vnoise(x * 0.09, z * 0.09);
    if (th.sea) tmp.copy(cB).lerp(cA, smooth(1.2, 3.4, h + n)); else tmp.copy(cC).lerp(cA, smooth(0.1, 0.55, n)).lerp(cB, th.amp ? smooth(th.amp * 0.4, th.amp * 1.7, h) : 0);
    gc.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  ground.setAttribute('color', new T.BufferAttribute(gc, 3));
  ground.computeVertexNormals();
  const groundMesh = new T.Mesh(ground, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  groundMesh.receiveShadow = true;
  scene.add(groundMesh);
  if (th.sea) {
    const sea = new T.Mesh(new T.PlaneGeometry(700, 700), new T.MeshLambertMaterial({ color: '#1ba6b0', emissive: '#0b5a66', transparent: true, opacity: 0.86 }));
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -1.6;
    animated.push((t) => { sea.position.y = -1.6 + Math.sin(t * 0.7) * 0.25; });
    scene.add(sea);
  }
  const floorAt = (x, z) => Math.max(heightAt(x, z), th.sea ? -1.4 : -1e9);

  const put = (geo, mat, x, y, z, parent = scene) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const solid = (x, z, r, top) => colliders.push({ x, z, r, top });
  // Scatter instances in a ring, keeping the arrival corridor (+Z) and the boards clear.
  function scatter(geo, mat, count, rMin, rMax, place) {
    const mesh = new T.InstancedMesh(geo, mat, count);
    const o = new T.Object3D();
    for (let i = 0; i < count; i++) {
      let x, z, tries = 0;
      do { const a = rand() * Math.PI * 2, r = rMin + rand() * (rMax - rMin); x = Math.cos(a) * r; z = Math.sin(a) * r; } while (z > 0 && Math.abs(x) < 24 && tries++ < 20);
      o.position.set(x, heightAt(x, z), z);
      o.rotation.set(0, rand() * 6.28, 0);
      o.scale.setScalar(1);
      place(o, i, mesh, x, z);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    }
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    scene.add(mesh);
    return mesh;
  }
  const accent = glowMat(th.accent), accentSoft = glowMat(th.accent, 0.35);

  // plaza rings shared by every world
  for (const [r, w] of [[26, 0.5], [44, 0.25]]) {
    const m = new T.Mesh(new T.RingGeometry(r, r + w, 80), accentSoft);
    m.rotation.x = -Math.PI / 2;
    m.position.y = heightAt(r, 0) + 0.7 + (th.sea ? 0.8 : 0);
    scene.add(m);
  }

  BUILD[id]({ scene, th, put, scatter, solid, heightAt, lambert, glowMat, accent, accentSoft, rand, animated, quality });

  // holo boards
  const boards = stations.map((st, i) => {
    const n = stations.length;
    const spread = Math.min(1.25, 0.27 * (n - 1));
    const a = n === 1 ? 0 : -spread + (i / (n - 1)) * spread * 2;
    const x = Math.sin(a) * 84, z = 26 - Math.cos(a) * 84;
    const base = Math.max(heightAt(x, z), th.sea ? 0 : -99);
    const group = new T.Group();
    group.position.set(x, base, z);
    const pad = put(new T.CylinderGeometry(5.4, 6.4, 1.2, 24), lambert('#1b2740'), 0, 0.6, 0, group);
    pad.castShadow = false;
    const ring = new T.Mesh(new T.TorusGeometry(5, 0.14, 6, 48), accent);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.3;
    const beam = new T.Mesh(new T.CylinderGeometry(9.5, 3.8, 8, 32, 1, true), glowMat(th.accent, 0.09));
    beam.position.y = 5.2;
    const face = new T.Group();
    face.position.y = 16.5;
    const tex = drawBoard(st, th);
    const w = 27, h = w * 0.62;
    const panel = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, transparent: true, fog: false }));
    const back = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: '#0b1730', transparent: true, opacity: 0.85 }));
    back.rotation.y = Math.PI;
    back.position.z = -0.05;
    const hw = w / 2 + 0.35, hh = h / 2 + 0.35;
    const frame = new T.LineLoop(new T.BufferGeometry(), new T.LineBasicMaterial({ color: th.accent, transparent: true, opacity: 0.5 }));
    frame.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array([-hw, -hh, 0, hw, -hh, 0, hw, hh, 0, -hw, hh, 0]), 3));
    face.add(panel, back, frame);
    group.add(ring, beam, face);
    scene.add(group);
    solid(x, z, 5.6, base + 1.6);
    face.rotation.y = Math.atan2(-x, 120 - z);
    panel.userData.board = i;
    return { index: i, station: st, x, z, center: new T.Vector3(x, base + 16.5, z), face, frame, panel, heat: 0 };
  });

  const sunOffset = sunDir.clone().multiplyScalar(150);
  return {
    id, theme: th, scene, boards, colliders, floorAt, name: th.arrive,
    near(pos) {
      let best = null, bd = 34;
      for (const b of boards) { const d = b.center.distanceTo(pos); if (d < bd) { bd = d; best = b; } }
      return best;
    },
    update(dt, time, pos, near) {
      skyU.uTime.value = time;
      sky.position.set(pos.x, 0, pos.z);
      sun.target.position.copy(pos);
      sun.position.copy(pos).add(sunOffset);
      for (const fn of animated) fn(time, dt);
      for (const b of boards) {
        const yaw = Math.atan2(pos.x - b.x, pos.z - b.z);
        const d = Math.atan2(Math.sin(yaw - b.face.rotation.y), Math.cos(yaw - b.face.rotation.y));
        b.face.rotation.y += d * (1 - Math.exp(-dt / 0.7));
        b.heat += ((b === near ? 1 : 0) - b.heat) * (1 - Math.exp(-dt / 0.15));
        b.frame.material.opacity = 0.45 + b.heat * 0.55;
        b.face.scale.setScalar(1 + b.heat * 0.05);
        b.face.position.y = 16.5 + Math.sin(time * 0.9 + b.index * 1.3) * 0.3;
      }
    },
  };
}

function vec(c) { const n = parseInt(c.slice(1), 16); return new T.Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); }

function drawBoard(st, th) {
  const W = 1024, H = 635, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(6,14,32,.9)';
  g.fillRect(0, 0, W, H);
  g.fillStyle = th.accent;
  g.globalAlpha = 0.14; g.fillRect(0, 0, W, 158); g.globalAlpha = 1;
  g.fillRect(0, 0, 14, H);
  const fit = (text, font, size, max) => { do { g.font = font.replace('$', size); } while (g.measureText(text).width > max && --size > 20); };
  g.fillStyle = th.accent;
  g.font = '600 27px Orbitron, Inter, sans-serif';
  g.fillText((st.kicker || '').toUpperCase(), 48, 54);
  g.fillStyle = '#f4faff';
  fit(st.title, '700 $px Orbitron, Inter, sans-serif', 56, W - 96);
  g.fillText(st.title, 48, 124);
  let y = 212;
  if (st.sub) { g.fillStyle = '#ffd98a'; fit(st.sub, '600 $px Inter, sans-serif', 34, W - 96); g.fillText(st.sub, 48, y); y += 56; }
  g.fillStyle = '#d7e7fb';
  g.font = '500 34px Inter, sans-serif';
  const bottom = H - 84;
  for (const line of st.lines) {
    const indent = st.bullets ? 34 : 0;
    const words = line.split(/\s+/);
    let row = '';
    let first = true;
    const flush = (last) => {
      if (y > bottom) return;
      const cut = y + 45 > bottom && !last;
      if (first && indent) { g.fillStyle = th.accent; g.fillRect(50, y - 17, 12, 12); g.fillStyle = '#d7e7fb'; }
      g.fillText(cut ? row.trim() + '…' : row, 48 + indent, y);
      first = false; y += 45;
    };
    for (const word of words) {
      if (g.measureText(row + word).width > W - 110 - indent && row) { flush(false); row = ''; }
      row += word + ' ';
    }
    flush(true);
    y += st.bullets ? 3 : 12;
  }
  g.fillStyle = th.accent;
  g.font = '600 24px Orbitron, Inter, sans-serif';
  g.fillText('FLY CLOSER TO OPEN  ›', 48, H - 30);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---- set pieces ---------------------------------------------------------------------------
const BUILD = {
  // Island home world: trees, a glass home dome and floating stones.
  about({ put, scatter, solid, heightAt, lambert, glowMat, th, animated, scene }) {
    const place = (lift, s0, s1) => (o, i) => { const s = s0 + ((i * 37) % 100) / 100 * s1; o.position.y += lift * s; o.scale.setScalar(s); if (o.position.y - lift * s < -1) o.scale.setScalar(0.001); };
    const trunks = T.mergeGeometries([new T.CylinderGeometry(0.35, 0.6, 7, 6).toNonIndexed()]);
    trunks.translate(0, 3.5, 0);
    const crown = T.mergeGeometries([new T.IcosahedronGeometry(3.1, 0).translate(0, 8.4, 0), new T.IcosahedronGeometry(2.3, 0).translate(1.9, 7, 0.8), new T.IcosahedronGeometry(2, 0).translate(-1.6, 7.2, -1)]);
    const spots = [];
    scatter(trunks, lambert('#6e4a32'), 70, 48, 92, (o, i) => { place(0, 0.7, 0.8)(o, i); spots.push(o.clone()); if (o.scale.x > 0.1) solid(o.position.x, o.position.z, 0.9, o.position.y + 10 * o.scale.x); });
    let k = 0;
    scatter(crown, lambert('#3fae6b'), 70, 48, 92, (o) => { const s = spots[k++]; o.position.copy(s.position); o.rotation.copy(s.rotation); o.scale.copy(s.scale); });
    const dome = put(new T.SphereGeometry(13, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshLambertMaterial({ color: '#c9fbff', transparent: true, opacity: 0.34, side: T.DoubleSide }), 0, heightAt(0, 0), 0);
    dome.castShadow = false;
    put(new T.CylinderGeometry(14, 14.6, 1.4, 40), lambert('#e8eef2'), 0, heightAt(0, 0) + 0.5, 0);
    put(new T.CylinderGeometry(5, 5.4, 5, 8), lambert('#d8e2ea'), 0, heightAt(0, 0) + 3.4, 0);
    put(new T.ConeGeometry(6.4, 3.4, 8), lambert('#2b8fa8'), 0, heightAt(0, 0) + 7.5, 0);
    solid(0, 0, 13.6, heightAt(0, 0) + 12);
    const core = put(new T.OctahedronGeometry(1.8), glowMat(th.accent), 0, heightAt(0, 0) + 18, 0);
    animated.push((t) => { core.rotation.y = t * 0.6; core.position.y = heightAt(0, 0) + 18 + Math.sin(t) * 0.6; });
    const isle = new T.IcosahedronGeometry(6, 1);
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + 0.5, m = put(isle, lambert(i % 2 ? '#7fae7a' : '#8b8f86'), Math.cos(a) * 125, 34 + (i * 13) % 30, Math.sin(a) * 125);
      m.scale.set(1.4, 0.55, 1.2);
      animated.push((t) => { m.position.y += Math.sin(t * 0.5 + i) * 0.006; });
    }
  },
  // Crystal spires joined by glowing circuit traces.
  skills({ scatter, solid, lambert, glowMat, th, animated, put, scene, rand }) {
    const spire = new T.CylinderGeometry(0, 1, 1, 6).toNonIndexed();
    spire.translate(0, 0.5, 0);
    const mat = lambert('#9a5df0', { emissive: '#4a1f96' });
    scatter(spire, mat, 130, 96, 200, (o, i, mesh, x, z) => {
      const h = 10 + rand() * 42, r = 2.2 + rand() * 4.4;
      o.scale.set(r, h, r); o.rotation.set((rand() - 0.5) * 0.4, rand() * 6, (rand() - 0.5) * 0.4); o.position.y -= 1;
      solid(x, z, r * 0.75, o.position.y + h * 0.8);
    });
    const pts = [];
    for (let i = 0; i < 90; i++) {
      let x = Math.round((rand() - 0.5) * 22) * 6, z = Math.round((rand() - 0.5) * 22) * 6;
      for (let s = 0; s < 4; s++) { const nx = x + (s % 2 ? 0 : (rand() < 0.5 ? -12 : 12)), nz = z + (s % 2 ? (rand() < 0.5 ? -12 : 12) : 0); if (Math.hypot(nx, nz) < 62 && Math.hypot(x, z) < 62) pts.push(x, 0.35, z, nx, 0.35, nz); x = nx; z = nz; }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(pts), 3));
    scene.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: '#66e6ff', transparent: true, opacity: 0.65 })));
    const core = new T.Group();
    core.position.y = 17;
    scene.add(core);
    put(new T.IcosahedronGeometry(5, 0), lambert('#cfa8ff', { emissive: '#7a3ff0' }), 0, 0, 0, core);
    [8, 10.5, 13].forEach((r, i) => {
      const m = new T.Mesh(new T.TorusGeometry(r, 0.16, 6, 72), glowMat(i % 2 ? '#66e6ff' : th.accent));
      m.rotation.set(i * 0.9, i * 0.5, 0);
      core.add(m);
      animated.push((t) => { m.rotation.x = i * 0.9 + t * (0.25 + i * 0.1); m.rotation.y = t * 0.2 * (i + 1); });
    });
    animated.push((t) => { core.children[0].rotation.y = t * 0.3; });
    solid(0, 0, 6, 23);
  },
  // Night city: instanced towers with lit windows, plus sites still under construction.
  projects({ scatter, solid, lambert, th, glowMat, put, scene, animated, rand }) {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#050b18'; g.fillRect(0, 0, 64, 128);
    for (let y = 4; y < 128; y += 8) for (let x = 4; x < 64; x += 8) { if (rand() < 0.5) continue; g.fillStyle = rand() < 0.65 ? '#7fd9ff' : '#ffc979'; g.globalAlpha = 0.35 + rand() * 0.65; g.fillRect(x, y, 4, 5); }
    const windows = new T.CanvasTexture(c);
    windows.colorSpace = T.SRGBColorSpace;
    const box = new T.BoxGeometry(1, 1, 1);
    box.translate(0, 0.5, 0);
    const mat = new T.MeshLambertMaterial({ color: '#3c5c92', emissive: '#ffffff', emissiveMap: windows, emissiveIntensity: 0.9 });
    const lots = new Set();
    scatter(box, mat, 170, 100, 205, (o, i, mesh, x, z) => {
      const w = 7 + rand() * 9, h = 14 + rand() * rand() * 95;
      o.position.set(Math.round(x / 18) * 18, 0, Math.round(z / 18) * 18); o.rotation.y = 0; o.scale.set(w, h, w);
      const lot = `${o.position.x},${o.position.z}`;
      if (lots.has(lot)) { o.scale.setScalar(0.001); return; } // one tower per lot
      lots.add(lot);
      solid(o.position.x, o.position.z, w * 0.56, h);
    });
    const grid = [];
    for (let i = -11; i <= 11; i++) { const p = i * 18 + 9; grid.push(p, 0.15, -200, p, 0.15, 200, -200, 0.15, p, 200, 0.15, p); }
    const lines = new T.BufferGeometry();
    lines.setAttribute('position', new T.BufferAttribute(new Float32Array(grid), 3));
    scene.add(new T.LineSegments(lines, new T.LineBasicMaterial({ color: '#2fa8ff', transparent: true, opacity: 0.55 })));
    put(new T.CylinderGeometry(7, 11, 5, 8), lambert('#1c3869'), 0, 2.5, 0);
    const spire = put(new T.CylinderGeometry(0.6, 3.6, 46, 8), lambert('#5d86c4', { emissive: '#12386e' }), 0, 28, 0);
    solid(0, 0, 9, 6); solid(0, 0, 3.6, 51);
    [18, 30, 42].forEach((y, i) => { const r = new T.Mesh(new T.TorusGeometry(9 - i * 2, 0.22, 6, 56), glowMat(th.accent)); r.position.y = y; r.rotation.x = Math.PI / 2; scene.add(r); animated.push((t) => { r.position.y = y + Math.sin(t * 0.8 + i) * 1.6; }); });
    // sky traffic
    const cars = new T.InstancedMesh(new T.BoxGeometry(2.6, 0.5, 0.8), new T.MeshBasicMaterial({ color: '#ffd9a0' }), 48);
    cars.frustumCulled = false;
    scene.add(cars);
    const o = new T.Object3D();
    animated.push((t) => {
      for (let i = 0; i < 48; i++) { const lane = i % 4, r = 92 + lane * 9, a = (i / 48) * 6.283 * 4 + t * (lane % 2 ? 0.11 : -0.09); o.position.set(Math.cos(a) * r, 24 + lane * 9, Math.sin(a) * r); o.rotation.y = -a + Math.PI / 2; o.updateMatrix(); cars.setMatrixAt(i, o.matrix); }
      cars.instanceMatrix.needsUpdate = true;
    });
    // construction cranes behind the future sites
    for (let i = 0; i < 3; i++) {
      const x = 42 + i * 22, z = -72 + i * 26;
      put(new T.BoxGeometry(1.2, 40, 1.2), lambert('#e09a3a'), x + 16, 20, z - 12);
      const arm = put(new T.BoxGeometry(26, 1, 1), lambert('#e09a3a'), x + 16, 39, z - 12);
      solid(x + 16, z - 12, 1.6, 41);
      animated.push((t) => { arm.rotation.y = Math.sin(t * 0.15 + i * 2) * 0.9; });
    }
  },
  // Valley of rock pillars with a course of training rings to fly through.
  learning({ scatter, solid, lambert, glowMat, th, put, scene, animated, rand, heightAt }) {
    const pillar = new T.CylinderGeometry(0.72, 1, 1, 7, 4).toNonIndexed();
    pillar.translate(0, 0.5, 0);
    const pillars = [];
    scatter(pillar, lambert('#b39b6d'), 46, 92, 195, (o, i, mesh, x, z) => { const h = 24 + rand() * 58, r = 5 + rand() * 7; o.scale.set(r, h, r); o.position.y -= 4; solid(x, z, r * 0.95, o.position.y + h); pillars.push([o.position.x, o.position.y + h, o.position.z, r]); });
    let k = 0;
    scatter(new T.IcosahedronGeometry(1, 1), lambert('#4f9a45'), 46, 92, 195, (o) => { const p = pillars[k++]; o.position.set(p[0], p[1], p[2]); o.scale.set(p[3] * 1.05, 3.2, p[3] * 1.05); });
    for (let i = 0; i < 9; i++) {
      const a = -0.6 + i * 0.52, r = 66 + Math.sin(i * 1.7) * 10;
      const ring = new T.Mesh(new T.TorusGeometry(7, 0.42, 8, 48), glowMat(i % 2 ? '#ffe27a' : th.accent));
      ring.position.set(Math.sin(a) * r * -1, 30 + Math.sin(i * 1.1) * 10, Math.cos(a) * r);
      ring.rotation.y = -a + Math.PI / 2;
      scene.add(ring);
      animated.push((t) => { ring.scale.setScalar(1 + Math.sin(t * 1.6 + i) * 0.03); });
    }
    put(new T.CylinderGeometry(24, 26, 2, 8), lambert('#cfc6a4'), 0, 1, 0);
    solid(0, 0, 25, 2);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + 0.39; put(new T.BoxGeometry(2.4, 9, 2.4), lambert('#a99a72'), Math.cos(a) * 24, 5, Math.sin(a) * 24); solid(Math.cos(a) * 24, Math.sin(a) * 24, 1.9, 9.5); }
  },
  // Golden citadel: a colonnade, a stepped dais and banners.
  leadership({ put, scatter, solid, lambert, glowMat, th, scene, animated, rand }) {
    const column = T.mergeGeometries([new T.CylinderGeometry(2, 2.4, 34, 12).translate(0, 17, 0), new T.BoxGeometry(6, 2, 6).translate(0, 1, 0), new T.BoxGeometry(6, 2.2, 6).translate(0, 35, 0)]);
    const n = 22, mesh = new T.InstancedMesh(column, lambert('#f0d9a4'), n), o = new T.Object3D();
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + 0.14, r = 116; o.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); o.rotation.y = a; o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); solid(o.position.x, o.position.z, 3.2, 36); }
    mesh.castShadow = true;
    mesh.computeBoundingSphere();
    scene.add(mesh);
    const top = put(new T.TorusGeometry(116, 2.2, 6, 88), lambert('#e4bd70'), 0, 37.5, 0);
    top.rotation.x = Math.PI / 2;
    [[24, 0], [18, 2], [12, 4]].forEach(([r, y]) => { put(new T.CylinderGeometry(r, r + 0.8, 2, 40), lambert('#e9cf94'), 0, y + 1, 0); solid(0, 0, r + 0.6, y + 2); });
    const crown = new T.Group();
    crown.position.y = 17;
    scene.add(crown);
    const gold = lambert('#ffcf56', { emissive: '#8a5200' });
    const band = put(new T.TorusGeometry(5, 0.9, 8, 40), gold, 0, 0, 0, crown);
    band.rotation.x = Math.PI / 2;
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; put(new T.ConeGeometry(1.1, 5, 4), gold, Math.cos(a) * 5, 2.8, Math.sin(a) * 5, crown); put(new T.OctahedronGeometry(0.6), glowMat('#fff3c0'), Math.cos(a) * 5, 5.7, Math.sin(a) * 5, crown); }
    animated.push((t) => { crown.rotation.y = t * 0.3; crown.position.y = 17 + Math.sin(t * 0.8) * 0.8; });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.283 + 0.39, x = Math.sin(a) * 100, z = Math.cos(a) * 100;
      put(new T.CylinderGeometry(0.3, 0.3, 26, 6), lambert('#8a5a2a'), x, 13, z);
      const flag = put(new T.PlaneGeometry(6, 14, 6, 1), new T.MeshLambertMaterial({ color: i % 2 ? '#a3222f' : '#1f3f86', side: T.DoubleSide }), x + 3, 18, z);
      animated.push((t) => { flag.rotation.y = Math.sin(t * 1.1 + i) * 0.35; });
    }
    scatter(new T.DodecahedronGeometry(1, 0), lambert('#b9803f'), 60, 135, 200, (p) => { const s = 3 + rand() * 9; p.scale.set(s, s * 0.7, s); });
  },
  // Desert launch site: rocket, gantry and target rings climbing into the sky.
  career({ put, scatter, solid, lambert, glowMat, th, scene, animated, rand, glow }) {
    put(new T.CylinderGeometry(20, 23, 3, 10), lambert('#5a4a52'), 0, 1.5, 0);
    solid(0, 0, 22, 3);
    const rocket = new T.Group();
    rocket.position.y = 3;
    scene.add(rocket);
    const shell = new T.LatheGeometry([[0, 0], [2.6, 0], [3.4, 5], [3.7, 14], [3.2, 24], [1.8, 31], [0, 36]].map(([x, y]) => new T.Vector2(x, y)), 24);
    put(shell, new T.MeshLambertMaterial({ color: '#f1ece6' }), 0, 3, 0, rocket);
    put(new T.CylinderGeometry(3.76, 3.7, 2.4, 24), lambert('#d8432e'), 0, 18, 0, rocket);
    const port = put(new T.SphereGeometry(1.3, 16, 12), glowMat('#7fd8ff'), 0, 24, 2.7, rocket);
    port.scale.z = 0.5;
    for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.283 + 0.785; const fin = put(new T.BoxGeometry(0.5, 8, 5), lambert('#d8432e'), Math.cos(a) * 4.6, 5, Math.sin(a) * 4.6, rocket); fin.rotation.y = -a + Math.PI / 2; }
    solid(0, 0, 5, 42);
    put(new T.BoxGeometry(3, 44, 3), lambert('#7a4a42'), -12, 22, 0);
    solid(-12, 0, 2.4, 44);
    [14, 28, 38].forEach((y) => put(new T.BoxGeometry(7, 1, 1.6), lambert('#7a4a42'), -7.5, y, 0));
    [50, 62, 74, 86].forEach((y, i) => {
      const r = new T.Mesh(new T.TorusGeometry(9 + i * 3.4, 0.4, 8, 64), glowMat(i % 2 ? '#fff1d8' : th.accent));
      r.position.y = y; r.rotation.x = Math.PI / 2;
      scene.add(r);
      animated.push((t) => { r.rotation.y = Math.sin(t * 0.4 + i) * 0.12; r.scale.setScalar(1 + Math.sin(t * 1.4 - i * 0.7) * 0.04); });
    });
    const mesa = new T.CylinderGeometry(0.8, 1, 1, 8, 3).toNonIndexed();
    mesa.translate(0, 0.5, 0);
    scatter(mesa, lambert('#b04f34'), 34, 110, 205, (o, i, m, x, z) => { const h = 16 + rand() * 40, r = 8 + rand() * 14; o.scale.set(r, h, r); o.position.y -= 5; solid(x, z, r, o.position.y + h); });
    scatter(new T.DodecahedronGeometry(1, 0), lambert('#8f3c2a'), 60, 50, 190, (o) => { const s = 0.8 + rand() * 2.6; o.scale.setScalar(s); });
  },
};
