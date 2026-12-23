// Solar system: sun, orbiting planets, orbit lines, stars and nebula sky.
// Orbital elements live on each portfolio location (app.js); this module only turns them into 3D.
import * as T from '../vendor/three.min.js';
import { NOISE, FULLSCREEN_VERT } from './glsl.js';
import { MAP_GLSL, getMap, releaseMap } from './innovation-map.js';
import { createGlobeWorld } from './innovation-prime.js';

export const ORBIT_SCALE = 2;      // world units per orbit-map unit
export const SUN_RADIUS = 190;
const PLANET_SCALE = 0.95;         // planet radius per unit of location.size

// How each portfolio planet looks. `kind` selects the surface recipe in the bake shader.
export const PLANET_LOOK = {
  about: { kind: 0, atmosphere: '#5fe6ff', cloud: 0.85, tilt: 0.41, incline: 0.03, node: 0.4 },
  skills: { kind: 1, atmosphere: '#b07bff', cloud: 0.22, tilt: 0.2, incline: -0.06, node: 1.9 },
  projects: { kind: 2, atmosphere: '#49b8ff', cloud: 0.8, tilt: 0.12, incline: 0.045, node: 3.1, tech: true, world: true },
  learning: { kind: 3, atmosphere: '#9dff8a', cloud: 0.6, tilt: 0.5, incline: -0.05, node: 4.4, moon: true },
  leadership: { kind: 4, atmosphere: '#ffd27a', cloud: 0, tilt: 0.42, incline: 0.07, node: 5.3, ring: true },
  career: { kind: 5, atmosphere: '#ff8a5c', cloud: 0.18, tilt: 0.3, incline: -0.04, node: 0.9 },
};

const SURFACE = /* glsl */`
#define OCTAVES 6
varying vec2 vUv;
uniform float uKind;
uniform float uEmissive;
${NOISE}
vec3 dirFromUv(vec2 uv){
  float phi = uv.x * 6.2831853, theta = (1. - uv.y) * 3.14159265;
  return vec3(-cos(phi) * sin(theta), cos(theta), sin(phi) * sin(theta));
}
vec2 cells(vec3 p){
  vec3 i = floor(p), f = fract(p); float a = 9., b = 9.;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 g = vec3(float(x), float(y), float(z)); vec3 d = g + hash33(i + g) - f; float l = dot(d, d);
    if (l < a) { b = a; a = l; } else if (l < b) b = l;
  }
  return sqrt(vec2(a, b));
}
uniform sampler2D uRegion;
${MAP_GLSL}
void main(){
  vec3 p = dirFromUv(vUv); float lat = abs(p.y);
  vec3 col = vec3(0.), em = vec3(0.); float h = .5;
  float warp = fbm(p * 3. + 11.);
  if (uKind < .5) {                       // ocean world
    float n = fbm(p * 2.1 + warp * .9 + 3.);
    float land = smoothstep(.505, .525, n);
    vec3 sea = mix(vec3(.015,.13,.27), vec3(.07,.55,.62), smoothstep(.36, .51, n));
    vec3 soil = mix(vec3(.13,.42,.24), vec3(.55,.55,.33), smoothstep(.53, .66, n + warp * .1));
    soil = mix(soil, vec3(.78,.74,.66), smoothstep(.66, .74, n));
    col = mix(sea, soil, land);
    col = mix(col, vec3(.93,.98,1.), smoothstep(.83, .9, lat + warp * .12));
    h = land * (n - .5) * 3. + .1;
    em = vec3(1.,.78,.45) * land * smoothstep(.74, .8, noise3(p * 46.)) * step(.5, noise3(p * 7.));
  } else if (uKind < 1.5) {               // crystal circuit world
    vec2 c = cells(p * 5.5 + warp * .5), d = cells(p * 15.);
    float n = fbm(p * 3.4 + warp);
    col = mix(vec3(.11,.045,.25), vec3(.45,.24,.82), smoothstep(.3, .72, n));
    col = mix(col, vec3(.82,.66,1.), smoothstep(.45, .0, c.x) * .38);
    float edge = smoothstep(.06, .0, c.y - c.x), fine = smoothstep(.05, .0, d.y - d.x);
    col *= 1. - edge * .55; h = n * .6 + c.x * .5 - edge * .25;
    em = vec3(.35,.95,1.) * edge * .95 + vec3(.95,.45,1.) * fine * .42 * smoothstep(.45, .6, n);
  } else if (uKind < 2.5) {               // metropolis world
    // An Earth-like world. From up here cities are too small to see, just as on Earth; the coast around them
    // comes from innovation-map.js, so it is the same coast you find after entering.
    float n = fbm(p * 2.2 + warp * .8 + 9.), dry = fbm(p * 3.1 + 40.), land = smoothstep(.485, .495, n);
    vec2 m = ipMap(p); vec3 home = abs(m.x) < 1040. && abs(m.y) < 1040. ? texture2D(uRegion, ipUv(m)).rgb : vec3(0.);
    float local = smoothstep(1020., 760., length(m)), shore = smoothstep(.7, .95, home.r);
    land = mix(land, shore, local); n = mix(n, mix(.44, .52 + (n - .5) * .3, shore), local); dry = mix(dry, dry * .8, local);
    col = mix(vec3(.02,.09,.24), vec3(.06,.27,.42), smoothstep(.36, .49, n));
    vec3 soil = mix(vec3(.16,.27,.12), vec3(.3,.38,.17), smoothstep(.35, .6, dry));
    soil = mix(soil, vec3(.66,.56,.37), smoothstep(.52, .64, dry) * smoothstep(.75, .3, lat));
    soil = mix(soil, vec3(.46,.4,.33), smoothstep(.58, .68, n));
    soil *= .78 + .44 * fbm(p * 26.);
    col = mix(col, soil, land);
    col = mix(col, vec3(.93,.97,1.), smoothstep(.86, .92, lat + (warp - .5) * .3));
    h = land * (.35 + (n - .48) * 2.4 + fbm(p * 18.) * .12);
  } else if (uKind < 3.5) {               // jungle proving ground
    float n = fbm(p * 3. + warp * 1.1 + 21.), r = abs(fbm(p * 4.2 + warp + 5.) - .47);
    col = mix(vec3(.07,.24,.1), vec3(.38,.6,.24), smoothstep(.32, .68, n));
    col = mix(col, vec3(.72,.69,.42), smoothstep(.62, .76, n));
    float river = smoothstep(.02, .006, r);
    float crater = 0.; vec2 c = cells(p * 3.3);
    crater = smoothstep(.3, .26, c.x) - smoothstep(.24, .18, c.x);
    col = mix(col, vec3(.52,.5,.36), crater * .5); col = mix(col, vec3(.1,.5,.5), river);
    h = n * 1.2 + crater * .3 - river * .3;
  } else if (uKind < 4.5) {               // golden gas giant
    float swirl = fbm(p * vec3(3., 7., 3.) + 2.) - .5;
    float y = p.y + swirl * .13;
    float band = .5 + .5 * sin(y * 27. + sin(y * 9.) * 2.2);
    col = mix(vec3(.56,.31,.13), vec3(.98,.82,.52), band);
    col = mix(col, vec3(.82,.5,.23), smoothstep(.35, .7, fbm(vec3(p.x * 2., y * 16., p.z * 2.))) * .6);
    vec3 s = normalize(vec3(.75,-.32,.58)); float e = length((p - s) * vec3(1., 1.9, 1.));
    col = mix(col, vec3(.9,.36,.2) + .16 * sin(e * 60.), smoothstep(.26, .16, e));
    h = band * .12;
  } else {                                // crimson frontier
    float n = fbm(p * 2.7 + warp * .8 + 31.), k = abs(fbm(p * 3.1 + 14. + warp * .4) - .48);
    col = mix(vec3(.3,.08,.07), vec3(.82,.37,.2), smoothstep(.3, .7, n));
    col = mix(col, vec3(.95,.68,.45), smoothstep(.62, .78, n));
    float canyon = smoothstep(.035, .0, k); col *= 1. - canyon * .6;
    col = mix(col, vec3(1.,.93,.88), smoothstep(.9, .95, lat + warp * .06));
    h = n * 1.3 - canyon * .6;
    vec3 s = normalize(vec3(-.5,.25,.83)); float e = length(p - s);
    float rings = smoothstep(.012, .004, abs(mod(e, .085) - .042)) * step(e, .36);
    em = vec3(1.,.62,.3) * rings; em += vec3(1.,.35,.12) * canyon * .35;
  }
  gl_FragColor = uEmissive > .5 ? vec4(em, 1.) : vec4(col, clamp(h, 0., 1.));
}`;

const CLOUD_DECK = /* glsl */`
#define OCTAVES 5
varying vec2 vUv; ${NOISE}
float puff(vec3 p){ float big = noise3(p * .0042 + 3.); return smoothstep(.55, .76, fbm(p * .013) * .72 + big * .42); }
void main(){ float phi = vUv.x * 6.2831853, th = (1. - vUv.y) * 3.14159265; vec3 p = vec3(-cos(phi) * sin(th), cos(th), sin(phi) * sin(th)) * 1900.;
  gl_FragColor = vec4(puff(p), puff(p + vec3(9., 5., 7.)), 0., 1.); }`;

const PLANET_VERT = /* glsl */`
varying vec2 vUv; varying vec3 vN; varying vec3 vE; varying vec3 vW;
void main(){
  vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  vE = mat3(modelMatrix) * cross(vec3(0,1,0), normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const PLANET_FRAG = /* glsl */`
uniform sampler2D uMap, uGlow, uCloud; uniform vec2 uTexel; uniform vec3 uAtmo, uCenter, uRingN; uniform float uAmbient, uCloudAmt, uCloudShift, uRing, uRadius;
varying vec2 vUv; varying vec3 vN; varying vec3 vE; varying vec3 vW;
float ringShade(vec3 w, vec3 l){
  float d = dot(l, uRingN); if (abs(d) < .001) return 1.;
  float t = dot(uCenter - w, uRingN) / d; if (t < 0.) return 1.;
  float r = length(w + l * t - uCenter) / uRadius;
  return 1. - .6 * smoothstep(1.35, 1.42, r) * smoothstep(2.32, 2.2, r) * (.65 + .35 * sin(r * 42.));
}
void main(){
  vec4 s = texture2D(uMap, vUv);
  vec3 n = normalize(vN), e = normalize(vE + vec3(1e-5, 0., 0.)), t = cross(n, e);
  float hx = texture2D(uMap, vUv + vec2(uTexel.x, 0.)).a - s.a, hy = texture2D(uMap, vUv + vec2(0., uTexel.y)).a - s.a;
  vec3 bn = normalize(n - (e * hx + t * hy) * 2.6);
  vec3 l = normalize(-vW), v = normalize(cameraPosition - vW);
  float day = dot(n, l), lit = smoothstep(-.12, .9, dot(bn, l) + .06);
  float shade = uRing > .5 ? ringShade(vW, l) : 1.;
  float cl = texture2D(uCloud, vUv + vec2(uCloudShift, 0.)).r * uCloudAmt;
  float cs = texture2D(uCloud, vUv + vec2(uCloudShift - .004, .003)).r * uCloudAmt;
  vec3 sun = vec3(1.18, 1.08, .96);
  vec3 col = s.rgb * (sun * lit * shade * (1. - cs * .4) + vec3(.035, .05, .085) + uAmbient);
  float night = smoothstep(.22, -.12, day);
  col += texture2D(uGlow, vUv).rgb * (.18 + night * 1.05) * (1. - cl * .7);
  col = mix(col, vec3(1.) * (smoothstep(-.1, .75, day) * 1.05 * shade + .04), cl);
  float rim = pow(1. - max(dot(n, v), 0.), 2.6);
  col += uAtmo * rim * (smoothstep(-.35, .5, day) * .95 + .05);
  col = mix(col, col * vec3(1.15, .8, .62), smoothstep(.28, .0, abs(day)) * .5);
  gl_FragColor = vec4(col, 1.);
}`;

const ATMO_VERT = /* glsl */`
varying vec3 vN; varying vec3 vW;
void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const ATMO_FRAG = /* glsl */`
uniform vec3 uColor; uniform float uBoost; varying vec3 vN; varying vec3 vW;
void main(){
  vec3 n = normalize(vN), v = normalize(cameraPosition - vW), l = normalize(-vW);
  float d = max(-dot(n, v), 0.);
  float a = pow(smoothstep(.0, .62, d), 2.4) * (smoothstep(-.4, .5, dot(n, l)) * .9 + .1);
  gl_FragColor = vec4(uColor * a * uBoost, a);
}`;

const SUN_FRAG = /* glsl */`
#define OCTAVES 4
uniform float uTime; varying vec3 vN; varying vec3 vW; ${NOISE}
void main(){
  vec3 n = normalize(vN), v = normalize(cameraPosition - vW);
  float f = fbm(n * 5. + vec3(0., uTime * .05, uTime * .03));
  float g = fbm(n * 13. + f * 2.4 - uTime * .06);
  float m = max(dot(n, v), 0.);
  vec3 c = mix(vec3(.97,.42,.09), vec3(1.,.77,.3), smoothstep(.22, .66, g));
  c = mix(c, vec3(1.,.98,.86), smoothstep(.5, .8, f * .55 + g * .6));
  c += vec3(1.,.55,.2) * pow(1. - m, 2.2) * .8;
  gl_FragColor = vec4(c * (.82 + .3 * m), 1.);
}`;

const SKY_FRAG = /* glsl */`
#define OCTAVES 5
varying vec2 vUv; ${NOISE}
void main(){
  float phi = vUv.x * 6.2831853, th = (1. - vUv.y) * 3.14159265;
  vec3 p = vec3(-cos(phi) * sin(th), cos(th), sin(phi) * sin(th));
  float w = fbm(p * 1.7 + 4.);
  float a = smoothstep(.45, .85, fbm(p * 2.3 + w * 1.6)), b = smoothstep(.48, .86, fbm(p * 1.9 - w * 1.4 + 9.));
  float belt = exp(-pow(dot(p, normalize(vec3(.3, .9, -.25))) * 3.1, 2.));
  float dust = fbm(p * 6. + w * 2.);
  vec3 c = vec3(.006, .011, .03);
  c += vec3(.03,.095,.25) * a * .7 + vec3(.17,.045,.23) * b * .5 + vec3(.1,.1,.17) * belt * dust * dust * 1.1;
  gl_FragColor = vec4(c * mix(.45, 1., smoothstep(.05, .3, max(c.r, c.b))), 1.);
}`;

const baked = []; // every painted texture, so they can be painted again after the graphics context was lost
function bake(renderer, frag, uniforms, w, h, mips = true) {
  const rt = new T.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: mips, minFilter: mips ? T.LinearMipmapLinearFilter : T.LinearFilter, magFilter: T.LinearFilter });
  rt.texture.wrapS = T.RepeatWrapping;
  rt.texture.anisotropy = 4;
  const draw = () => paint(renderer, rt, frag, uniforms);
  baked.push(draw);
  draw();
  return rt.texture;
}
function paint(renderer, rt, frag, uniforms) {
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ vertexShader: FULLSCREEN_VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, blending: 0 }));
  quad.frustumCulled = false;
  const scene = new T.Scene();
  scene.add(quad);
  const prev = renderer.getRenderTarget();
  renderer.setRenderTarget(rt);
  renderer.render(scene, new T.OrthographicCamera(-1, 1, 1, -1, 0, 1));
  renderer.setRenderTarget(prev);
  quad.geometry.dispose();
  quad.material.dispose();
}

export function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.22, 'rgba(255,255,255,.55)');
  r.addColorStop(0.5, 'rgba(255,255,255,.16)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(c);
}

// Position on an inclined ellipse with the sun at one focus.
const _axis = new T.Vector3();
export function orbitPoint(loc, angle, out) {
  const e = loc.orbitE || 0;
  const r = (loc.orbitA * (1 - e * e)) / (1 + e * Math.cos(angle - (loc.periapsis || 0))) * ORBIT_SCALE;
  const look = PLANET_LOOK[loc.id];
  out.set(Math.cos(angle) * r, 0, Math.sin(angle) * r);
  return out.applyAxisAngle(_axis.set(Math.cos(look.node), 0, Math.sin(look.node)), look.incline);
}

export function createSolarSystem(renderer, locations, { quality = 1, getStations } = {}) {
  const scene = new T.Scene();
  const texW = quality > 0.8 ? 2048 : quality > 0.6 ? 1024 : 512;
  const glow = glowTexture();

  // sky
  const sky = new T.Mesh(new T.SphereGeometry(36000, 48, 24), new T.MeshBasicMaterial({ map: bake(renderer, SKY_FRAG, {}, texW, texW / 2), side: T.BackSide, depthWrite: false, fog: false }));
  sky.renderOrder = -10;
  scene.add(sky);

  // stars (positions on a shell that follows the camera, twinkle on the GPU)
  const count = quality > 0.8 ? 2600 : 1400;
  const pos = new Float32Array(count * 3), info = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    pos.set([Math.cos(a) * s * 32000, u * 32000, Math.sin(a) * s * 32000], i * 3);
    info.set([Math.pow(Math.random(), 5) * 2.6 + 0.9, Math.random() * 6.28, Math.random()], i * 3);
  }
  const starGeo = new T.BufferGeometry();
  starGeo.setAttribute('position', new T.BufferAttribute(pos, 3));
  starGeo.setAttribute('info', new T.BufferAttribute(info, 3));
  const starMat = new T.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uPx: { value: 1 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute vec3 info; uniform float uTime, uPx; varying vec3 vC;
      void main(){ float tw = .72 + .28 * sin(uTime * (.4 + info.z) + info.y);
      vC = mix(vec3(.62,.78,1.), vec3(1.,.88,.72), info.z) * tw; gl_PointSize = info.x * uPx * 1.35;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: 'varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vC * smoothstep(1., .1, d), 1.); }',
  });
  const stars = new T.Points(starGeo, starMat);
  stars.frustumCulled = false;
  stars.renderOrder = -9;
  scene.add(stars);

  // sun
  const sunMat = new T.ShaderMaterial({ uniforms: { uTime: { value: 0 } }, vertexShader: ATMO_VERT, fragmentShader: SUN_FRAG });
  scene.add(new T.Mesh(new T.SphereGeometry(SUN_RADIUS, 48, 32), sunMat));
  const coronaColors = [['#ffd890', 5.2, 0.85], ['#ff8a35', 10, 0.42], ['#ffbf70', 22, 0.14]];
  for (const [color, size, opacity] of coronaColors) {
    const s = new T.Sprite(new T.SpriteMaterial({ map: glow, color, opacity, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
    s.scale.setScalar(SUN_RADIUS * size);
    scene.add(s);
  }

  const cloudTex = bake(renderer, `#define OCTAVES 6
    varying vec2 vUv; ${NOISE}
    void main(){ float phi = vUv.x * 6.2831853, th = (1. - vUv.y) * 3.14159265; vec3 p = vec3(-cos(phi)*sin(th), cos(th), sin(phi)*sin(th));
    float w = fbm(p * vec3(2., 3.5, 2.)); float c = fbm(p * vec3(3., 6., 3.) + w * 2.2); gl_FragColor = vec4(vec3(smoothstep(.5, .72, c)), 1.); }`, {}, 1024, 512);

  const sphere = new T.SphereGeometry(1, quality > 0.8 ? 96 : 64, quality > 0.8 ? 64 : 40);
  const shell = new T.SphereGeometry(1, 48, 32);
  const region = { value: getMap(quality).mask }, deck = bake(renderer, CLOUD_DECK, {}, texW, texW / 2);
  const planets = locations.map((loc, index) => {
    const look = PLANET_LOOK[loc.id];
    const radius = loc.size * PLANET_SCALE;
    const uniforms = {
      uMap: { value: bake(renderer, SURFACE, { uKind: { value: look.kind }, uEmissive: { value: 0 }, uRegion: region }, texW, texW / 2) },
      uGlow: { value: bake(renderer, SURFACE, { uKind: { value: look.kind }, uEmissive: { value: 1 }, uRegion: region }, texW, texW / 2) },
      uAmbient: { value: 0 }, uCloud: { value: cloudTex }, uCloudAmt: { value: look.cloud }, uCloudShift: { value: index * 0.17 },
      uTexel: { value: new T.Vector2(1.5 / texW, 3 / texW) }, uAtmo: { value: new T.Vector3(...hex(look.atmosphere)) },
      uCenter: { value: new T.Vector3() }, uRingN: { value: new T.Vector3(0, 1, 0) }, uRing: { value: look.ring ? 1 : 0 }, uRadius: { value: radius },
    };
    // cloud cover (red) and its self-shadow (green) for flying above and below; see round-world.js
    uniforms.uDeck = { value: deck };
    const group = new T.Group();
    const tilt = new T.Group();
    tilt.rotation.z = look.tilt;
    group.add(tilt);
    const surface = new T.Mesh(sphere, new T.ShaderMaterial({ uniforms, vertexShader: PLANET_VERT, fragmentShader: PLANET_FRAG }));
    surface.scale.setScalar(radius);
    surface.rotation.y = index * 1.3;
    tilt.add(surface);

    const atmoUniforms = { uColor: { value: uniforms.uAtmo.value }, uBoost: { value: 1 } };
    const atmo = new T.Mesh(shell, new T.ShaderMaterial({ uniforms: atmoUniforms, vertexShader: ATMO_VERT, fragmentShader: ATMO_FRAG, side: T.BackSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    atmo.scale.setScalar(radius * 1.14);
    group.add(atmo);

    const spinners = [];
    if (look.ring) tilt.add(makeRing(radius, uniforms));
    if (look.tech) spinners.push(...makeTech(tilt, radius));
    const world = look.world ? createGlobeWorld({ surface, tilt, pos: group.position, quality, stations: () => getStations(loc.id) }) : null;
    if (look.moon) spinners.push(makeMoon(group, radius));
    scene.add(group);

    // orbit path, sampled from the same function that moves the planet
    const pts = [];
    const v = new T.Vector3();
    for (let i = 0; i < 256; i++) { orbitPoint(loc, (i / 256) * Math.PI * 2, v); pts.push(v.x, v.y, v.z); }
    const og = new T.BufferGeometry();
    og.setAttribute('position', new T.BufferAttribute(new Float32Array(pts), 3));
    const orbit = new T.LineLoop(og, new T.LineBasicMaterial({ color: look.atmosphere, transparent: true, opacity: 0.16, depthWrite: false }));
    orbit.frustumCulled = false;
    scene.add(orbit);

    const planet = { id: loc.id, loc, look, radius, group, surface, orbit, uniforms, atmo: atmoUniforms, spinners, world, ringMesh: tilt, pos: group.position, delta: new T.Vector3(), spin: (Math.PI * 2) / (loc.rotDuration * 3), ready: false };
    if (look.ring) uniforms.uRingN.value.set(0, 1, 0).applyEuler(tilt.rotation);
    return planet;
  });

  if (quality < 0.8) releaseMap();

  const next = new T.Vector3();
  return {
    repaint() {
      region.value = getMap(quality).mask;
      baked.forEach((draw) => draw());
    },
    scene, planets, glow,
    byId: (id) => planets.find((p) => p.id === id),
    // Positions come from each location's current orbital angle, so they never drift from the scouter.
    track() {
      for (const p of planets) {
        orbitPoint(p.loc, p.loc.angle, next);
        p.delta.copy(next).sub(p.ready ? p.pos : next);
        p.ready = true;
        p.pos.copy(next);
        p.uniforms.uCenter.value.copy(next);
      }
    },
    animate(dt, time, camera, px) {
      for (const p of planets) {
        p.surface.rotation.y += p.spin * dt;
        p.uniforms.uCloudShift.value += dt * 0.0012;
        for (const s of p.spinners) s.obj.rotation[s.axis] += s.rate * dt;
        if (p.world) p.world.update(time);
      }
      sunMat.uniforms.uTime.value = time;
      starMat.uniforms.uTime.value = time;
      starMat.uniforms.uPx.value = px;
      sky.position.copy(camera.position);
      stars.position.copy(camera.position);
    },
  };
}

function hex(c) { const n = parseInt(c.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; }

function makeRing(radius, planetUniforms) {
  const mesh = new T.Mesh(new T.RingGeometry(radius * 1.38, radius * 2.28, 128, 1), new T.ShaderMaterial({
    uniforms: { uCenter: planetUniforms.uCenter, uRadius: planetUniforms.uRadius }, side: T.DoubleSide, transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform vec3 uCenter; uniform float uRadius; varying vec3 vW;
      void main(){ vec3 d = vW - uCenter; float r = length(d) / uRadius; vec3 l = normalize(-uCenter);
        float k = .5 + .28 * sin(r * 42.) + .2 * sin(r * 117. + 1.); k *= 1. - .9 * smoothstep(.025, .0, abs(r - 1.84));
        float a = smoothstep(1.38, 1.44, r) * smoothstep(2.28, 2.16, r) * (.28 + .5 * k);
        float along = dot(d, l); float off = length(d - l * along) / uRadius; float sh = along < 0. ? smoothstep(.96, 1.03, off) : 1.;
        gl_FragColor = vec4(mix(vec3(.62,.42,.22), vec3(1.,.88,.62), k) * (.1 + .95 * sh), a); }`,
  }));
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

function makeTech(parent, radius) {
  const out = [];
  const ringMat = new T.MeshBasicMaterial({ color: '#55dcff', transparent: true, opacity: 0.2, blending: T.AdditiveBlending, depthWrite: false });
  [[1.42, 0.35, 0.05], [1.58, -0.5, -0.035]].forEach(([k, tilt, rate]) => {
    const holder = new T.Group();
    holder.rotation.x = tilt;
    const spin = new T.Group();
    holder.add(spin);
    spin.add(new T.Mesh(rotX(new T.TorusGeometry(radius * k, 0.45, 6, 160)), ringMat));
    const sat = new T.OctahedronGeometry(3.4);
    const mat = new T.MeshBasicMaterial({ color: '#d5f6ff' });
    for (let i = 0; i < 3; i++) {
      const m = new T.Mesh(sat, mat);
      const a = (i / 3) * Math.PI * 2;
      m.position.set(Math.cos(a) * radius * k, 0, Math.sin(a) * radius * k);
      spin.add(m);
    }
    parent.add(holder);
    out.push({ obj: spin, axis: 'y', rate });
  });
  return out;
}

function rotX(g) { g.rotateX(Math.PI / 2); return g; }

function makeMoon(parent, radius) {
  const pivot = new T.Group();
  pivot.rotation.x = 0.25;
  const moon = new T.Mesh(new T.IcosahedronGeometry(radius * 0.13, 3), new T.MeshLambertMaterial({ color: '#b9b4a4' }));
  const p = moon.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 1 + 0.05 * Math.sin(p.getX(i) * 1.1) * Math.sin(p.getY(i) * 1.7 + p.getZ(i)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
  moon.geometry.computeVertexNormals();
  moon.position.x = radius * 2.1;
  pivot.add(moon);
  parent.add(pivot);
  return { obj: pivot, axis: 'y', rate: 0.06 };
}
