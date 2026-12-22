// Makes any scene react to a transformation without knowing what is in it. Every built-in material is given a small
// shader extension that reads one shared set of uniforms: aura light, energy wavefronts, glowing ground cracks and dimming.
// Optional hint per material, `material.userData.surge`:
//   'lamp' flickers · 'rail' pulses along its length · 'loose' rattles · 'machine' shakes slightly · 'leaf' bends away
// `userData.surgeSkip` leaves a material alone. `userData.surgeWater` names a shader float (0..1) that keeps cracks off water.
import * as T from '../vendor/three.min.js';

export const WAVES = 4;
export const surge = {
  uSgOn: { value: 0 }, uSgTime: { value: 0 }, uSgO: { value: new T.Vector3() }, uSgC: { value: new T.Color('#ffd84f') },
  uSgR: { value: [0, 0, 0, 0] }, uSgA: { value: [0, 0, 0, 0] }, uSgLight: { value: 0 }, uSgReach: { value: 10 },
  uSgCharge: { value: 0 }, uSgCrack: { value: 0 }, uSgCrackR: { value: 1 }, uSgDim: { value: 0 }, uSgThin: { value: 1 },
};
const KIND = { lamp: 1, rail: 2, loose: 3, machine: 4, leaf: 5 };

const VERT_HEAD = `uniform float uSgOn, uSgTime, uSgCharge; uniform vec3 uSgO; uniform float uSgR[4]; uniform float uSgA[4]; varying vec3 vSg;
`;
const VERT = `
  { mat3 sgM = mat3(modelMatrix); vec4 sgP = vec4(transformed, 1.);
  #ifdef USE_INSTANCING
    sgM = sgM * mat3(instanceMatrix); sgP = instanceMatrix * sgP;
  #endif
  vSg = (modelMatrix * sgP).xyz;
  #if SG_KIND > 2
  if (uSgOn > .5) {
    vec3 d = vSg - uSgO; float l = length(d) + .01, hit = uSgCharge * smoothstep(46., 6., l) * .55;
    for (int i = 0; i < 4; i++) { float b = uSgR[i] - l; hit += uSgA[i] * smoothstep(-3., 2., b) * exp(-max(b, 0.) * .045); }
    hit = min(hit, 1.4); vec3 o = vec3(0.);
    #if SG_KIND == 5
      o = (vec3(d.x, 0., d.z) / l * 1.5 + vec3(sin(uSgTime * 19. + vSg.x), cos(uSgTime * 23. + vSg.z), sin(uSgTime * 17. + vSg.y)) * .22) * hit * smoothstep(1., 9., vSg.y - uSgO.y + 8.);
    #else
      float sgAmp = SG_KIND == 3 ? .22 : .07;
      o = vec3(sin(uSgTime * 61. + floor(vSg.x) * 3.1), abs(sin(uSgTime * 47. + floor(vSg.z) * 1.7)), sin(uSgTime * 53. + floor(vSg.x + vSg.z))) * hit * sgAmp;
    #endif
    transformed += (o * sgM) / max(vec3(dot(sgM[0], sgM[0]), dot(sgM[1], sgM[1]), dot(sgM[2], sgM[2])), vec3(1e-6)); vSg += o;
  }
  #endif
  }
`;
const FRAG_HEAD = `uniform float uSgOn, uSgTime, uSgLight, uSgReach, uSgCharge, uSgCrack, uSgCrackR, uSgDim, uSgThin; uniform vec3 uSgO, uSgC; uniform float uSgR[4]; uniform float uSgA[4]; varying vec3 vSg;
vec2 sgHash(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float sgCracks(vec2 p){ vec2 i = floor(p), f = fract(p); float a = 9., b = 9.;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) { vec2 g = vec2(float(x), float(y)); vec2 d = g + sgHash(i + g) - f; float l = dot(d, d); if (l < a) { b = a; a = l; } else if (l < b) b = l; }
  return sqrt(b) - sqrt(a); }
`;
const FRAG = `
  if (uSgOn > .5) {
    vec3 sgD = vSg - uSgO; float sgL = length(sgD); vec3 sgN = normalize(cross(dFdx(vSg), dFdy(vSg)));
    sgN *= sign(dot(sgN, cameraPosition - vSg) + 1e-5);
    float sgFace = .3 + .7 * max(dot(sgN, -sgD / max(sgL, .01)), 0.);
    vec3 sgBase = diffuseColor.rgb * .8 + .12;
    float sgFall = uSgLight / (1. + pow(sgL / uSgReach, 2.) * 6.) * smoothstep(uSgReach * 5., uSgReach, sgL);
    vec3 sgAdd = sgBase * uSgC * sgFall * sgFace;
    float sgFront = 0., sgAfter = 0.;
    for (int i = 0; i < 4; i++) { float b = uSgR[i] - sgL; sgFront += uSgA[i] * exp(-b * b * .035 * uSgThin * uSgThin); sgAfter += uSgA[i] * step(0., b) * exp(-max(b, 0.) * .05 * uSgThin); }
    sgAdd += uSgC * (sgFront * .8 + sgAfter * .14) * (sgFace * .5 + .5) + sgBase * uSgC * sgAfter * .8;
    #ifdef USE_EMISSIVEMAP
      sgAdd += texture2D(emissiveMap, vEmissiveMapUv).rgb * mix(uSgC, vec3(1.), .35) * (sgFront * 1.6 + sgAfter * .8);
    #endif
    float sgFlat = Math_SMOOTH(.72, .95, sgN.y) * smoothstep(9., 3., abs(sgD.y)) * (1. - SG_WATER);
    if (uSgCrack > .01 && sgFlat > .01) {
      vec2 sgQ = vSg.xz + vec2(sin(vSg.z * .9) + .5 * sin(vSg.x * 2.3 + vSg.z), sin(vSg.x * .8 + 2.) + .5 * sin(vSg.z * 2.6 - vSg.x)) * .55; float r = length(sgD.xz), c = sgCracks(sgQ * .3), f = sgCracks(sgQ * .85 + 7.);
      float mask = smoothstep(uSgCrackR, uSgCrackR * .35, r + c * 2.5);
      float run = .65 + .35 * sin(r * 1.4 - uSgTime * 9.);
      sgAdd += uSgC * sgFlat * uSgCrack * mask * run * (smoothstep(.075, .0, c) * 1.5 + smoothstep(.05, .0, f) * .5 + smoothstep(.3, .0, c) * .16);
    }
    #if SG_KIND == 1
      float sgT = floor(uSgTime * 17.); vec2 sgCell = floor(vSg.xz * .08); float sgCut = fract(sin(dot(vec3(sgCell, sgT), vec3(12.9, 78.2, 37.7))) * 43758.5);
      float sgNear = clamp(uSgCharge * smoothstep(150., 20., sgL) + sgAfter, 0., 1.); outgoingLight *= 1. - sgNear * step(.5, sgCut) * .85; sgAdd += uSgC * sgFront * 1.4;
    #elif SG_KIND == 2
      sgAdd += mix(uSgC, vec3(1.), .3) * (pow(.5 + .5 * sin(sgL * .16 - uSgTime * 11.), 8.) * min(uSgCharge + sgAfter, 1.) * .9 + sgFront * 1.6);
    #endif
    outgoingLight += sgAdd;
  }
`.replace('Math_SMOOTH', 'smoothstep');

export function patchMaterial(m) {
  if (!m || m.userData.surged || m.userData.surgeSkip) return;
  if (!(m.isMeshLambertMaterial || m.isMeshBasicMaterial || m.isMeshStandardMaterial || m.isMeshPhongMaterial || m.isLineBasicMaterial)) return;
  if (m.isMeshBasicMaterial && m.map && !m.userData.surge) return; // holo-boards and labels must stay readable
  m.userData.surged = true;
  const kind = KIND[m.userData.surge] || 0, water = m.userData.surgeWater || '0.', prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey.call(m);
  m.onBeforeCompile = function (s, r) {
    if (prev) prev.call(this, s, r);
    Object.assign(s.uniforms, surge);
    s.vertexShader = `#define SG_KIND ${kind}\n${VERT_HEAD}${s.vertexShader.replace('#include <project_vertex>', `${VERT}\n#include <project_vertex>`)}`;
    s.fragmentShader = `#define SG_KIND ${kind}\n#define SG_WATER ${water}\n${FRAG_HEAD}${s.fragmentShader
      .replace('#include <opaque_fragment>', `${FRAG}\n#include <opaque_fragment>`)
      .replace(/#include <fog_fragment>/, '#include <fog_fragment>\n  if (uSgOn > .5) gl_FragColor.rgb *= 1. - uSgDim;')}`;
  };
  m.customProgramCacheKey = () => `${prevKey}|surge${kind}${water}`;
  m.needsUpdate = true;
}

export function patchScene(scene) {
  scene.traverse((o) => { if (o.material) for (const m of Array.isArray(o.material) ? o.material : [o.material]) patchMaterial(m); });
}
