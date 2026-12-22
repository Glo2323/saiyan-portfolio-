// Middle-parted locs. Every strand has two shapes: draped (falls from the part, frames the face, ends at the jaw)
// and risen (stands up out of the same root). A form only says how far the locs rise and how long and thick they
// become, so all forms are the same head of hair. Shaping happens in the vertex shader; it is one mesh.
import * as T from '../vendor/three.min.js';

const RINGS = 15, SIDES = 7, RAD = Math.PI / 180;
const HEAD = { x: 0.107, y: 0.141, z: 0.121, up: 0.006 };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

// Point over the scalp: `polar` from the top of the head, `az` from the front, both in degrees, `s` the side.
function over(polar, az, s, off) {
  const p = polar * RAD, a = az * RAD;
  return new T.Vector3(s * Math.sin(p) * Math.sin(a) * (HEAD.x + off), Math.cos(p) * (HEAD.y + off) + HEAD.up, Math.sin(p) * Math.cos(a) * (HEAD.z + off));
}
// How far down the hair grows: high over the forehead, past the temples, low at the neck.
const hairline = (az) => mix(mix(47, 84, smooth(28, 74, az)), 116, smooth(95, 135, az));

function drape(polar, az, s, rnd) {
  const pts = [], off = 0.007 + 0.015 * (1 - clamp(polar / 90, 0, 1)) + rnd() * 0.004, side = 62 + az * 0.655, start = Math.min(polar, 92);
  for (let i = 0; i <= 14; i++) { const k = i / 14; pts.push(over(mix(polar, Math.max(90, polar), k), mix(az, side, smooth(0, 0.8, k)), s, off * smooth(0, 0.3, k) + 0.002)); }
  // from the widest point it hangs; the ends are uneven, the way locs are
  const last = pts[pts.length - 1], tip = mix(-0.105, -0.135, smooth(70, 150, side)) + (rnd() - 0.5) * 0.085, sway = (rnd() - 0.3) * 0.034;
  for (let i = 1; i <= 8; i++) { const k = i / 8; pts.push(new T.Vector3(last.x * (1 - 0.04 * k) + s * sway * k ** 3, mix(last.y, Math.min(tip, last.y - 0.04), k), last.z * (1 - 0.05 * k) + sway * 0.5 * k)); }
  // even spacing along the strand
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const out = [], total = len[len.length - 1];
  for (let i = 0, j = 1; i <= RINGS; i++) {
    const want = (i / RINGS) * total;
    while (j < pts.length - 1 && len[j] < want) j++;
    out.push(pts[j - 1].clone().lerp(pts[j], clamp((want - len[j - 1]) / (len[j] - len[j - 1] || 1), 0, 1)));
  }
  return start && out;
}

function build() {
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const at = { position: [], normal: [], root: [], outward: [], rest: [], along: [], lk: [], info: [] }, idx = [];
  const tan = new T.Vector3();
  const strand = (polar, az, s, mane, bang = 0) => {
    const start = at.lk.length / 4, r = rnd(), delay = rnd(), o = over(polar, az, s, 0), n = o.clone().setY(o.y - HEAD.up).divide(new T.Vector3(HEAD.x, HEAD.y, HEAD.z)).normalize(), path = drape(polar, az, s, rnd);
    for (let i = 0; i <= RINGS; i++) {
      tan.copy(path[Math.min(RINGS, i + 1)]).sub(path[Math.max(0, i - 1)]).normalize();
      for (let j = 0; j < SIDES; j++) {
        const a = (j / SIDES) * Math.PI * 2, p = start + i * SIDES + j, q = start + i * SIDES + ((j + 1) % SIDES);
        at.position.push(o.x, o.y, o.z); at.root.push(o.x, o.y, o.z); at.normal.push(n.x, n.y, n.z); at.outward.push(n.x, n.y, n.z);
        at.rest.push(path[i].x, path[i].y, path[i].z); at.along.push(tan.x, tan.y, tan.z);
        at.lk.push(Math.cos(a), Math.sin(a), i / RINGS, r); at.info.push(mane ? 1 : 0, delay, bang);
        if (i < RINGS) idx.push(p, q, p + SIDES, q, q + SIDES, p + SIDES);
      }
    }
  };
  for (const s of [-1, 1]) {
    // along the part, front to crown
    for (let i = 0; i < 5; i++) strand(mix(45, 8, i / 4), mix(9, 34, i / 4), s, false, i === 0 && s > 0 ? 1 : 0);
    for (let i = 0; i < 6; i++) strand(mix(10, 60, i / 5), mix(100, 176, Math.sqrt(i / 5)), s, false);
    // rows below it
    for (const [polar, from, to, n] of [[26, 40, 150, 5], [42, 26, 172, 9], [60, 44, 174, 10], [79, 62, 174, 9], [100, 118, 172, 5]])
      for (let i = 0; i < n; i++) { const az = mix(from, to, i / (n - 1)) + (rnd() - 0.5) * 6; strand(Math.min(polar + (rnd() - 0.5) * 6, hairline(az) - 2), az, s, false); }
    // long locs down the back, only for Super Saiyan 3
    for (let i = 0; i < 24; i++) strand(mix(50, 112, rnd()), mix(92, 178, rnd()), s, true);
  }
  const g = new T.BufferGeometry();
  for (const k in at) g.setAttribute(k, new T.BufferAttribute(new Float32Array(at[k]), k === 'lk' ? 4 : 3));
  g.setIndex(idx);
  return g;
}

// The scalp under the locs, cut along the hairline, and the part drawn on it.
function scalp() {
  const pos = [], idx = [], A = 72, P = 12;
  for (let i = 0; i <= A; i++) for (let j = 0; j <= P; j++) {
    const az = (i / A) * 360, s = az > 180 ? -1 : 1, v = over((j / P) * hairline(az > 180 ? 360 - az : az), az > 180 ? 360 - az : az, s, 0.004 * (1 - (j / P) ** 6));
    pos.push(v.x, v.y, v.z);
    if (i < A && j < P) { const p = i * (P + 1) + j; idx.push(p, p + 1, p + P + 1, p + 1, p + P + 2, p + P + 1); }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
function part() {
  const pos = [], idx = [], N = 14;
  for (let i = 0; i <= N; i++) {
    const k = i / N, polar = mix(48, -8, k), w = 0.0042 * (1 - k * 0.6), v = over(Math.abs(polar), polar < 0 ? 180 : 0, 1, 0.0062);
    pos.push(-w, v.y, v.z, w, v.y, v.z);
    if (i < N) { const p = i * 2; idx.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const u = (value) => ({ value });
export function createLocs() {
  const uniforms = { uLift: u(0), uFlow: u(0), uTime: u(0), uTurn: u(0), uRise: u(0), uLen: u(0.16), uUp: u(0.3), uThick: u(1), uMane: u(0), uDrift: u(0), uBang: u(0) };
  return {
    uniforms, locs: build(), scalp: scalp(), part: part(),
    // Added to a toon material's shader.
    shade(s) {
      Object.assign(s.uniforms, uniforms);
      s.vertexShader = `attribute vec3 root, outward, rest, along, info; attribute vec4 lk; varying vec3 vLoc;
        uniform float uLift, uFlow, uTime, uTurn, uRise, uLen, uUp, uThick, uMane, uDrift, uBang;
        vec3 locRisen(float t, vec3 dir, float len){
          vec3 p = root + dir * len * t;
          if (info.x > .5) p = root + outward * vec3(.045, 0., .07) * sin(min(t * 2.2, 1.57)) * step(.001, len) + vec3(outward.x * .05, -len, -.16 * len) * t * (.55 + .45 * t) + vec3(0., .05, -.05) * sin(t * 3.14) * step(.001, len);
          float w = uTime * mix(5.5, 1.5, uDrift) + lk.w * 6.28 + t * 4.;
          p += vec3(sin(w), 0., cos(w * .8)) * t * t * (.008 + uDrift * .035 + uLift * .006) * step(.001, len) * (1. + info.x * 1.6);
          return p + vec3(0., -1.15, -.18) * uFlow * len * t * t * (info.x > .5 ? .35 : .95); }
` + s.vertexShader.replace('#include <beginnormal_vertex>', `
          float lkT = lk.z, crown = smoothstep(-.35, .55, outward.y);
          float lkLen = info.x > .5 ? uMane * (.5 + .34 * lk.w) : uLen * (.6 + .75 * lk.w) * (.5 + .5 * crown) * (1. + uLift * .25);
          vec3 lkDir = normalize(mix(outward, vec3(outward.x * .75, 1., outward.z * .6 - .2), uUp * (.4 + .6 * crown)));
          // the locs leave the head one after another; the front one can stay down
          float lkK = info.x > .5 ? 1. : smoothstep(0., 1., (uRise + uLift * .3) * 1.5 - info.y * .5) * (1. - info.z * uBang);
          vec3 lkUp = locRisen(lkT, lkDir, lkLen);
          float hang = smoothstep(.35, 1., lkT), sw = uTime * (1.6 + uFlow * 7.) + lk.w * 6.28;
          vec3 lkRest = rest + vec3(sin(sw) * .004 - uTurn * .05, 0., cos(sw * .83) * .004) * hang * (1. + uFlow * 1.6) + vec3(rest.x * -.12, -.035, -.03) * uFlow * hang;
          vec3 lkP = mix(lkRest, lkUp, lkK) + vec3(outward.x, .15, outward.z) * sin(lkK * 3.1416) * lkT * .06;
          vec3 lkF = normalize(mix(along, normalize(locRisen(lkT + .06, lkDir, lkLen) - locRisen(lkT - .06, lkDir, lkLen) + lkDir * 1e-4), lkK) + vec3(1e-4));
          vec3 lkA = normalize(cross(lkF, vec3(.31, .17, .93))), lkB = cross(lkF, lkA), lkN = lkA * lk.x + lkB * lk.y;
          float lkHeld = .0145 * (.86 + .3 * lk.w) * sqrt(1. - pow(lkT, 9.) * .88) * mix(.8, 1., smoothstep(0., .25, lkT));
          float lkFree = (info.x > .5 ? .027 : .0285 * (.8 + .4 * lk.w)) * uThick * pow(max(1. - lkT, 0.), .36) * smoothstep(0., .03, lkLen);
          float lkR = mix(lkHeld, lkFree, lkK) * (1. + .07 * sin(lkT * 34. + lk.w * 9. + atan(lk.y, lk.x) * 2.));
          vLoc = vec3(lk.xy, lkT * (info.x > .5 ? 60. : mix(54., 34., lkK)) + lk.w * 9.);
          vec3 objectNormal = normalize(lkN + lkF * .25 * lkK);`).replace('#include <begin_vertex>', 'vec3 transformed = lkP + lkN * lkR;');
      s.fragmentShader = 'varying vec3 vLoc;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb *= .5 + .62 * smoothstep(-.8, .4, sin(vLoc.z + atan(vLoc.y, vLoc.x) * 2.)); // the twist`);
    },
  };
}
