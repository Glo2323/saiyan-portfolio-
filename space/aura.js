// The Saiyan aura: a flame sheet that always faces the camera, a flowing shell for depth, rising motes and arcs.
// Everything animates on the GPU; the CPU only eases a few uniforms between forms.
import * as T from '../vendor/three.min.js';
import { beatAt } from './hair.js';
import { NOISE } from './glsl.js';

const damp = (c, t, dt, s) => c + (t - c) * (1 - Math.exp(-dt / s));
export const MOTES = 130;

// Jagged lightning drawn as camera-facing ribbons, so arcs keep their width at any distance.
export function createBolts(count, seg) {
  const quads = count * seg, a = new Float32Array(quads * 12), b = new Float32Array(quads * 12), k = new Float32Array(quads * 8), idx = [];
  for (let i = 0; i < quads; i++) {
    k.set([-1, 0, 1, 0, -1, 1, 1, 1], i * 8);
    idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2);
  }
  const geo = new T.BufferGeometry();
  const pa = new T.BufferAttribute(a, 3).setUsage(T.DynamicDrawUsage), pb = new T.BufferAttribute(b, 3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position', pa);
  geo.setAttribute('tip', pb);
  geo.setAttribute('corner', new T.BufferAttribute(k, 2));
  geo.setIndex(idx);
  const u = { uColor: { value: new T.Color('#bfe9ff') }, uWidth: { value: 0.02 }, uPower: { value: 1 } };
  const mesh = new T.Mesh(geo, new T.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
    vertexShader: `attribute vec3 tip; attribute vec2 corner; uniform float uWidth; varying float vX;
      void main(){ vX = corner.x; vec4 p = modelViewMatrix * vec4(position, 1.), q = modelViewMatrix * vec4(tip, 1.); vec2 d = q.xy - p.xy; float l = length(d);
      vec2 n = l > 1e-5 ? vec2(-d.y, d.x) / l : vec2(0.); vec4 v = mix(p, q, corner.y); v.xy += n * corner.x * uWidth * step(1e-5, l); gl_Position = projectionMatrix * v; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uPower; varying float vX;
      void main(){ float c = 1. - abs(vX); gl_FragColor = vec4((uColor * c * .8 + vec3(1.) * smoothstep(.55, .95, c)) * uPower, 1.); }`,
  }));
  mesh.frustumCulled = false;
  mesh.visible = false;
  const p = [0, 0, 0], q = [0, 0, 0];
  return {
    mesh, uniforms: u, count,
    // Path from one point to another; `jag` is the sideways wander per segment.
    set(i, x0, y0, z0, x1, y1, z1, jag) {
      p[0] = x0; p[1] = y0; p[2] = z0;
      for (let s = 0; s < seg; s++) {
        const t = (s + 1) / seg, w = s === seg - 1 ? 0 : jag;
        q[0] = x0 + (x1 - x0) * t + (Math.random() - 0.5) * w; q[1] = y0 + (y1 - y0) * t + (Math.random() - 0.5) * w; q[2] = z0 + (z1 - z0) * t + (Math.random() - 0.5) * w;
        const o = (i * seg + s) * 12;
        for (let c = 0; c < 4; c++) { a.set(p, o + c * 3); b.set(q, o + c * 3); }
        p[0] = q[0]; p[1] = q[1]; p[2] = q[2];
      }
    },
    hide(i) { a.fill(0, i * seg * 12, (i + 1) * seg * 12); b.fill(0, i * seg * 12, (i + 1) * seg * 12); },
    commit() { pa.needsUpdate = pb.needsUpdate = true; },
  };
}

export function createAura() {
  const group = new T.Group();
  const u = {
    uTime: { value: 0 }, uA: { value: new T.Color('#fff') }, uB: { value: new T.Color('#fff') }, uPower: { value: 0.1 }, uDir: { value: 1 }, uSize: { value: new T.Vector2(1, 1) },
    uFlow: { value: 0 }, uDetail: { value: 1.6 }, uJag: { value: 0.4 }, uBody: { value: 0.4 }, uSwirl: { value: 0 }, uGrow: { value: 1 },
  };
  const NOISE3 = `#define OCTAVES 3\n${NOISE}`;

  // 1. flame sheet: turns around the body's long axis to face the camera, tongues lick upward (or back, in flight)
  const sheetGeo = new T.PlaneGeometry(2, 1, 1, 1);
  const sheet = new T.Mesh(sheetGeo, new T.ShaderMaterial({
    // part glow, part paint: it covers a little of what is behind, so gold stays gold over a green field
    uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide, premultipliedAlpha: true,
    vertexShader: `uniform vec2 uSize; uniform float uDir, uGrow; varying vec2 vP; varying float vFace;
      void main(){
        vec4 o = modelMatrix * vec4(0., 0., 0., 1.); vec3 axis = normalize((modelMatrix * vec4(0., 1., 0., 0.)).xyz); vec3 eye = normalize(cameraPosition - o.xyz);
        vec3 side = cross(axis, eye); float l = length(side); vFace = smoothstep(.22, .75, l); side = l > 1e-4 ? side / l : vec3(1., 0., 0.);
        vP = vec2(position.x * 1.35, (position.y + .5) * 1.25 - .12);
        float up = (vP.y * 2.9 * uSize.y - .98) * uDir;
        vec3 w = o.xyz + side * vP.x * .98 * uSize.x * uGrow + axis * up * uGrow - eye * .3;
        gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    fragmentShader: `${NOISE3}
      uniform float uTime, uPower, uFlow, uDetail, uJag, uBody, uSwirl; uniform vec3 uA, uB; varying vec2 vP; varying float vFace;
      void main(){
        float y = vP.y, t = uFlow;
        float sway = (noise3(vec3(y * 1.6 - t * .8, uTime * .35, 3.)) - .5) * .5 * y + sin(y * 5. - t * 2.2) * .12 * uSwirl * y;
        float x = vP.x + sway;
        float slow = fbm(vec3(x * uDetail, y * uDetail * .55 - t, uTime * .22));
        float fine = noise3(vec3(x * uDetail * 3.2, y * uDetail * 1.5 - t * 1.9, 7. + uTime * .4));
        float ridge = 1. - abs(fine * 2. - 1.);
        float tongue = pow(noise3(vec3(x * (2.4 + uDetail * 1.6), y * 2.1 - t * 1.35, 21.)), 1.4);                      // licks peeling off the edge
        float shape = .74 * pow(clamp(y * 3.2 + .28, 0., 1.), .5) * pow(clamp(1.05 - y, 0., 1.), .62) + .02;   // teardrop, pointed on top
        float edge = abs(x) - shape - (slow - .47) * (.75 + y * 1.1) - (tongue - .4) * (.16 + uJag * .34) * (.3 + y) - (ridge - .5) * uJag * .16;
        float inside = smoothstep(.05, -.16, edge);
        float rim = exp(-pow((edge + .06) / (.06 + .05 * (1. - uJag)), 2.));
        rim *= .25 + .75 * smoothstep(-.02, .42, y);
        float glow = exp(-max(edge, 0.) * 5.) * .26;
        float streak = smoothstep(.42, .78, slow * .62 + ridge * .5 * (.35 + uJag * .65));
        float hollow = smoothstep(.05, .75, length(vec2(x * 1.5, (y - .36) * 1.5)));                             // keep the character readable
        float k = rim * (.3 + ridge * .5 + tongue * .45) + inside * (streak * .95 + .2) * uBody * mix(.22, 1., hollow) + glow;
        float ends = smoothstep(-.12, .02, y) * smoothstep(1.13, .9, y) * smoothstep(1.33, 1.02, abs(vP.x));
        vec3 c = mix(uA * mix(uA, vec3(1.), .4), uB, clamp(rim * ridge * .85 + streak * inside * .35, 0., 1.));
        float a = k * ends * uPower * vFace; gl_FragColor = vec4(c * a, min(a * .5, .72)); }`,
  }));
  sheet.frustumCulled = false;
  sheet.renderOrder = 1;

  // 2. shell: energy running over a volume, which carries the look when the camera is straight behind in flight
  const shell = new T.Mesh(new T.SphereGeometry(1, 36, 26), new T.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    vertexShader: `${NOISE3}
      uniform float uFlow, uDir, uPower, uJag, uSwirl; varying vec3 vN, vV, vP;
      void main(){ vec3 p = position; float along = p.y * uDir, tail = smoothstep(-.3, 1., along);
        float a = uSwirl * (along * 1.8 - uFlow * .6); p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz;
        float f = fbm(vec3(p.x * 3., p.y * 2. - uFlow * 1.6 * uDir, p.z * 3.));
        p.xz *= (1. - tail * .55) * (1. + (f - .45) * (.3 + uJag * .5)); p.y += uDir * tail * (.12 + f * .75 * (.4 + min(uPower, 1.2)));
        vP = position; vec4 v = modelViewMatrix * vec4(p, 1.); vV = -v.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * v; }`,
    fragmentShader: `${NOISE3}
      uniform float uFlow, uPower, uDir, uDetail; uniform vec3 uA, uB; varying vec3 vN, vV, vP;
      void main(){ float r = 1. - abs(dot(normalize(vN), normalize(vV))); vec2 ring = normalize(vP.xz + 1e-4);
        float f = smoothstep(.36, .74, fbm(vec3(ring * (2. + uDetail * 1.3), vP.y * 1.5 - uFlow * 1.7 * uDir)));
        float e = pow(r, 1.25) * smoothstep(1., .45, r) * f * 1.5; float tip = (1. - smoothstep(.1, .95, vP.y * uDir) * .95) * smoothstep(-.97, -.55, vP.y * uDir);
        gl_FragColor = vec4(mix(uA, uB, pow(r, 5.) * f) * e * tip * uPower * .62, 1.); }`,
  }));
  shell.frustumCulled = false;

  // 3. motes: looping particles that climb around the body, or stream behind it at speed
  const seed = new Float32Array(MOTES * 4);
  for (let i = 0; i < MOTES * 4; i++) seed[i] = Math.random();
  const mGeo = new T.BufferGeometry();
  mGeo.setAttribute('position', new T.BufferAttribute(new Float32Array(MOTES * 3), 3));
  mGeo.setAttribute('seed', new T.BufferAttribute(seed, 4));
  const mu = { uTime: { value: 0 }, uRise: { value: 0 }, uA: u.uA, uB: u.uB, uPower: { value: 0 }, uDir: u.uDir, uPx: { value: 600 }, uSizeK: { value: 1 }, uGather: { value: 0 }, uSwirl: u.uSwirl, uReach: { value: 1 } };
  const motes = new T.Points(mGeo, new T.ShaderMaterial({
    uniforms: mu, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute vec4 seed; uniform float uTime, uRise, uDir, uPx, uSizeK, uGather, uSwirl, uPower, uReach; varying vec3 vC; uniform vec3 uA, uB;
      void main(){ float t = fract(seed.x + uRise * (.55 + seed.y * .9)); float a = seed.z * 6.283 + t * (1.2 + uSwirl * 5.) * (seed.w > .5 ? 1. : -1.);
        float r = (.34 + seed.w * .62) * uReach * (1. - t * .35); vec3 p = vec3(cos(a) * r, (t * 2.9 * uReach - 1.15) * uDir, sin(a) * r);
        vec3 far = normalize(vec3(cos(seed.z * 6.283), seed.y * 2. - 1., sin(seed.z * 6.283))) * (1. - t) * 5.; p = mix(p, far, uGather);
        vec4 v = modelViewMatrix * vec4(p, 1.); float fade = smoothstep(0., .12, t) * smoothstep(1., .55, t); vC = mix(uA, uB, seed.y) * fade * uPower;
        gl_PointSize = clamp(uPx * .055 * uSizeK * (.45 + seed.w) / max(-v.z, .1), 1., 42.); gl_Position = projectionMatrix * v; }`,
    fragmentShader: 'varying vec3 vC; void main(){ vec2 d = gl_PointCoord - .5; float r = length(d) * 2.; float k = smoothstep(1., .0, r); gl_FragColor = vec4(vC * (k * k * .8 + smoothstep(.4, .05, r) * .7), 1.); }',
  }));
  motes.frustumCulled = false;

  // 4. electrical arcs over the body
  const arcs = createBolts(9, 8);
  arcs.uniforms.uWidth.value = 0.013;
  arcs.uniforms.uColor.value.set('#8fd0ff');
  let arcClock = 0;
  group.add(sheet, shell, motes, arcs.mesh);

  const cur = { height: 1, width: 1, speed: 1, power: 0, motes: 0, moteSpeed: 0.6, moteSize: 0.7, pulse: 0, beat: 0.5 };
  let fx = null, power = 0.05, grow = 0.7, pulseClock = 0;
  const strike = (amount) => {
    for (let i = 0; i < arcs.count; i++) {
      if (Math.random() > amount * 0.62) { arcs.hide(i); continue; }
      const a = Math.random() * 6.28, y = Math.random() * 1.7 - 0.95, r = 0.3 + Math.random() * 0.18, b = a + (Math.random() - 0.5) * 1.9, out = 0.35 + Math.random() * 0.4 * amount;
      arcs.set(i, Math.cos(a) * r, y, Math.sin(a) * r * 0.8, Math.cos(b) * out, y + (Math.random() - 0.35) * 0.95, Math.sin(b) * out, 0.17);
    }
    arcs.commit();
  };

  return {
    group, uniforms: u,
    get power() { return power; },
    get phase() { return pulseClock; }, // the beat, in cycles; the hair bounces to it
    // Colours and shape for a form. The shape eases in, so one aura flows into the next.
    applyForm(profile, formFx) { fx = formFx; u.uA.value.set(profile.aura.color); u.uB.value.set(profile.aura.color2); },
    // Colour the build-up in the colour of the form being reached for.
    tint(color, color2) { u.uA.value.set(color); u.uB.value.set(color2); },
    /* s: speed 0..1, charge 0..1+, burst 0..1, gather 0..1, arcs 0..1, still, opacity, px (drawing height), shape (form whose aura is building), swell 0..1 (charged by hand: a bigger aura) */
    update(dt, time, s) {
      const a = (s.shape || fx).aura, k = s.still ? 0.35 : 1;
      for (const key in cur) cur[key] = damp(cur[key], a[key], dt, 0.35);
      for (const [key, un] of [['detail', u.uDetail], ['jag', u.uJag], ['body', u.uBody], ['swirl', u.uSwirl]]) un.value = damp(un.value, a[key], dt, 0.35);
      pulseClock += dt * cur.beat * (1 + s.charge * 0.7);
      const beat = s.still ? 0 : beatAt(pulseClock) * cur.pulse * (s.gentle ? 0.4 : 1);
      const want = cur.power * (0.82 + s.speed * 0.2) + s.speed * 0.2 + s.charge * 0.75 + s.burst * 0.9 + beat * 0.3;
      power = damp(power, want, dt, 0.1);
      grow = damp(grow, 0.86 + s.speed * 0.06 + s.charge * 0.3 + s.burst * 0.55 + beat * 0.07 + (s.swell || 0) * 0.4, dt, 0.09);
      u.uTime.value = time * k;
      u.uFlow.value += dt * k * cur.speed * (1.1 + s.charge * 0.9 + s.speed * 0.8);
      u.uPower.value = Math.min(power, a.height > 1.3 ? 1.15 : 1.35); // tall auras stay readable at full blast
      u.uGrow.value = grow;
      u.uDir.value = damp(u.uDir.value, s.speed > 0.25 ? -1 : 1, dt, 0.12);
      u.uSize.value.set(cur.width, cur.height);
      sheet.visible = shell.visible = power > 0.015;
      shell.scale.set(0.56 * cur.width * grow, 1.16 * (0.4 + cur.height * 0.6) * (0.7 + grow * 0.3), 0.5 * cur.width * grow);

      const n = Math.min(MOTES, Math.round((cur.motes + s.charge * 70) * s.density));
      motes.visible = n > 2;
      mGeo.setDrawRange(0, n);
      mu.uTime.value = time;
      mu.uRise.value += dt * k * (cur.moteSpeed * 0.75 + s.charge * 1.1 + s.speed);
      mu.uPower.value = 0.8 + s.charge * 0.5;
      mu.uSizeK.value = cur.moteSize;
      mu.uGather.value = s.gather;
      mu.uReach.value = 0.5 + cur.height * 0.5;
      mu.uPx.value = s.px;

      arcs.mesh.visible = s.arcs > 0.02;
      if (arcs.mesh.visible && (arcClock -= dt) <= 0) { arcClock = s.gentle ? 0.4 : 0.045 + Math.random() * 0.08; strike(s.arcs); arcs.uniforms.uPower.value = s.gentle ? 0.45 : 1; }
      return power;
    },
  };
}
