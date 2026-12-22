// Flight effects: energy ribbon, sparks, speed dust and the cloud veil used for atmospheric entry.
import * as T from '../vendor/three.min.js';
import { NOISE, FULLSCREEN_VERT } from './glsl.js';

export function createTrail() {
  const N = 44;
  const pos = new Float32Array(N * 2 * 3), prev = new Float32Array(N * 2 * 3), info = new Float32Array(N * 2 * 2), idx = [];
  for (let i = 0; i < N; i++) {
    info.set([i / (N - 1), -1, i / (N - 1), 1], i * 4);
    if (i < N - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const geo = new T.BufferGeometry();
  const aPos = new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage), aPrev = new T.BufferAttribute(prev, 3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position', aPos);
  geo.setAttribute('ahead', aPrev);
  geo.setAttribute('info', new T.BufferAttribute(info, 2));
  geo.setIndex(idx);
  const u = { uA: { value: new T.Color('#9fdcff') }, uB: { value: new T.Color('#fff') }, uPower: { value: 0 }, uWidth: { value: 0.3 } };
  const mesh = new T.Mesh(geo, new T.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
    vertexShader: `attribute vec3 ahead; attribute vec2 info; uniform float uWidth; varying vec2 vI;
      void main(){ vI = info; vec3 d = ahead - position; vec3 t = length(d) > 1e-4 ? normalize(d) : vec3(0., 0., 1.);
      vec3 s = normalize(cross(t, cameraPosition - position) + vec3(1e-5)); vec3 p = position + s * info.y * uWidth * (1. - info.x * .55);
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: `uniform vec3 uA, uB; uniform float uPower; varying vec2 vI;
      void main(){ float c = 1. - abs(vI.y); float f = pow(1. - vI.x, 1.6) * smoothstep(0., .06, vI.x);
      gl_FragColor = vec4(mix(uA, uB, c * c) * pow(c, 1.6) * f * uPower, 1.); }`,
  }));
  mesh.frustumCulled = false;
  const pts = Array.from({ length: N }, () => new T.Vector3());
  let clock = 0;
  return {
    mesh, uniforms: u,
    reset(p) { pts.forEach((q) => q.copy(p)); },
    shift(d) { pts.forEach((q) => q.add(d)); },
    update(dt, p, power) {
      clock += dt;
      if (clock > 0.016) { clock %= 0.016; const last = pts.pop(); last.copy(p); pts.unshift(last); } else pts[0].copy(p);
      u.uPower.value += (power - u.uPower.value) * (1 - Math.exp(-dt / 0.18));
      mesh.visible = u.uPower.value > 0.01;
      if (!mesh.visible) return;
      for (let i = 0; i < N; i++) {
        const q = pts[i], a = pts[Math.max(0, i - 1)], b = i ? q : pts[1];
        for (let k = 0; k < 2; k++) {
          const o = (i * 2 + k) * 3;
          pos[o] = q.x; pos[o + 1] = q.y; pos[o + 2] = q.z;
          prev[o] = q.x + a.x - b.x; prev[o + 1] = q.y + a.y - b.y; prev[o + 2] = q.z + a.z - b.z;
        }
      }
      aPos.needsUpdate = aPrev.needsUpdate = true;
    },
  };
}

export function createSparks(glow) {
  const N = 360;
  const data = { pos: new Float32Array(N * 3), vel: new Float32Array(N * 3), life: new Float32Array(N * 2).fill(-99), col: new Float32Array(N * 3) };
  const geo = new T.BufferGeometry();
  const attr = {
    position: new T.BufferAttribute(data.pos, 3), vel: new T.BufferAttribute(data.vel, 3), life: new T.BufferAttribute(data.life, 2), col: new T.BufferAttribute(data.col, 3),
  };
  for (const k in attr) geo.setAttribute(k, attr[k].setUsage(T.DynamicDrawUsage));
  const u = { uTime: { value: 0 }, uPx: { value: 400 }, uShift: { value: new T.Vector3() }, uMap: { value: glow } };
  const mesh = new T.Points(geo, new T.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute vec3 vel, col; attribute vec2 life; uniform float uTime, uPx; uniform vec3 uShift; varying vec4 vC;
      void main(){ float t = (uTime - life.x) / life.y; float on = step(0., t) * step(t, 1.); vec3 p = position + uShift + vel * (1. - exp(-t * life.y * 2.2)) / 2.2;
      vec4 v = viewMatrix * vec4(p, 1.); vC = vec4(col, on * (1. - t)); gl_PointSize = on * clamp(uPx * .16 / max(-v.z, .1), 1., 60.); gl_Position = projectionMatrix * v; }`,
    fragmentShader: 'uniform sampler2D uMap; varying vec4 vC; void main(){ gl_FragColor = vec4(vC.rgb * texture2D(uMap, gl_PointCoord).a * vC.a, 1.); }',
  }));
  mesh.frustumCulled = false;
  let head = 0, time = 0;
  const c = new T.Color();
  return {
    mesh,
    shift(d) { u.uShift.value.add(d); }, // moves live sparks with the ground of a round world
    emit(p, count, colors, { spread = 0.3, speed = 1, vel = null, life = 0.8 } = {}) {
      for (let i = 0; i < count; i++) {
        const s = u.uShift.value, o = head * 3, r = () => (Math.random() - 0.5) * 2;
        data.pos.set([p.x - s.x + r() * spread, p.y - s.y + r() * spread, p.z - s.z + r() * spread], o);
        data.vel.set([r() * speed + (vel ? vel.x : 0), r() * speed + (vel ? vel.y : 0), r() * speed + (vel ? vel.z : 0)], o);
        data.life.set([time, life * (0.6 + Math.random() * 0.8)], head * 2);
        c.setStyle(colors[(Math.random() * colors.length) | 0], '');
        data.col.set([c.r, c.g, c.b], o);
        head = (head + 1) % N;
      }
      if (count) for (const k in attr) attr[k].needsUpdate = true;
    },
    update(now, px) { time = now; u.uTime.value = now; u.uPx.value = px; },
  };
}

// Dust streaks wrap around the camera on the GPU, so they cost nothing on the CPU.
export function createSpeedDust(quality) {
  const n = quality > 0.8 ? 520 : 260;
  const seed = new Float32Array(n * 6), end = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const s = [Math.random(), Math.random(), Math.random()];
    seed.set([...s, ...s], i * 6);
    end[i * 2 + 1] = 1;
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(seed, 3));
  geo.setAttribute('end', new T.BufferAttribute(end, 1));
  const u = { uVel: { value: new T.Vector3() }, uShift: { value: new T.Vector3() }, uBox: { value: 160 }, uAmt: { value: 0 }, uColor: { value: new T.Color('#bfe4ff') } };
  const mesh = new T.LineSegments(geo, new T.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute float end; uniform vec3 uVel, uShift; uniform float uBox, uAmt; varying float vA;
      void main(){ vec3 r = mod(position * uBox * 3. + uShift - cameraPosition, uBox) - uBox * .5; float d = length(r) / (uBox * .5);
      vA = (1. - end * .9) * uAmt * smoothstep(1., .55, d) * smoothstep(.04, .16, d); vec3 p = cameraPosition + r - uVel * end;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: 'uniform vec3 uColor; varying float vA; void main(){ gl_FragColor = vec4(uColor * vA, 1.); }',
  }));
  mesh.frustumCulled = false;
  return {
    mesh, uniforms: u,
    shift(d) { u.uShift.value.add(d); },
    update(vel, speedN, box) {
      u.uBox.value = box;
      u.uVel.value.copy(vel).multiplyScalar(0.035).clampLength(0.12, box * 0.16);
      u.uAmt.value = 0.1 + Math.min(1, speedN) * 0.6;
    },
  };
}

// Full-screen cloud tunnel. Opaque at the midpoint of an entry or exit, which is when the scenes swap.
export function createVeil() {
  const u = { uTime: { value: 0 }, uOpacity: { value: 0 }, uHeat: { value: 0 }, uFlow: { value: 1 }, uAspect: { value: 1 }, uA: { value: new T.Vector3(1, 1, 1) }, uB: { value: new T.Vector3() } };
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    uniforms: u, transparent: true, depthTest: false, depthWrite: false, vertexShader: FULLSCREEN_VERT,
    fragmentShader: `#define OCTAVES 4
      varying vec2 vUv; uniform float uTime, uOpacity, uHeat, uFlow, uAspect; uniform vec3 uA, uB; ${NOISE}
      void main(){ vec2 p = (vUv - .5) * vec2(uAspect, 1.); float r = length(p) + .02; vec2 d = p / r;
        float n = fbm(vec3(d * 2.1, log(r) * 1.3 - uTime * uFlow)); float m = fbm(vec3(d * 5., log(r) * 2.4 - uTime * uFlow * 1.7 + 9.));
        float k = n * .65 + m * .45; float cover = smoothstep(1. - uOpacity * 1.35, 1.25 - uOpacity * 1.25, k + r * .35);
        vec3 c = mix(uB, uA, smoothstep(.25, .75, k)); c = mix(c, vec3(1.), smoothstep(.55, .9, k) * .45 + exp(-r * 4.) * .25);
        c = mix(c, vec3(1.,.55,.2), uHeat * smoothstep(.2, .9, r) * .75);
        gl_FragColor = vec4(c, max(cover, smoothstep(.72, 1., uOpacity)) * min(1., uOpacity * 2.)); }`,
  }));
  mesh.frustumCulled = false;
  const scene = new T.Scene();
  scene.add(mesh);
  return { scene, camera: new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), uniforms: u };
}
