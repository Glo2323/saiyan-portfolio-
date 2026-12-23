// What every planet interior shares: its sky and light, and the holo-boards that show the portfolio content.
// The holo-boards are generated from the existing portfolio content, so there is one source of truth.
import * as T from '../vendor/three.min.js';
import { NOISE } from './glsl.js';

// Sky, haze and light of each planet, in the planet's own colour. `space` is the sky from high up, near the edge of space.
const THEMES = {
  about: { top: '#1479b8', horizon: '#a6f0ea', fog: '#93dcdc', space: { top: '#010a16', horizon: '#2fc4d6' }, ground: '#1a6d78', light: '#fff1d0', fill: '#b5f0ee', accent: '#5ff2e2', arrive: 'Origin Prime · Island Home World' },
  skills: { top: '#170a3c', horizon: '#a868f0', fog: '#5a2fa6', space: { top: '#04010f', horizon: '#7a35d8' }, ground: '#1b0b3a', light: '#e3ccff', fill: '#b48cf0', accent: '#c79bff', arrive: 'Tech Nexus · Crystal Circuit City' },
  projects: { top: '#1f62b8', horizon: '#a9d0f2', fog: '#a3c4e4', space: { top: '#01030b', horizon: '#3f8fe6' }, ground: '#46525c', light: '#fff3e0', fill: '#a9c8ee', accent: '#59e0ff', arrive: 'Innovation Prime · Rail-Linked Civilization' },
  learning: { top: '#1d7a72', horizon: '#dff5b0', fog: '#b4dc9c', space: { top: '#010c08', horizon: '#4fc46a' }, ground: '#2c5f31', light: '#fff3c4', fill: '#cdeeb0', accent: '#b9ff8f', arrive: 'Training Grounds · Proving Valley' },
  leadership: { top: '#a8642a', horizon: '#ffe6a8', fog: '#eec27c', space: { top: '#0f0702', horizon: '#e0a040' }, ground: '#8c5a2c', light: '#fff0cc', fill: '#ffe2a6', accent: '#ffd470', arrive: 'Leadership Core · Golden Capital' },
  career: { top: '#5c1c2c', horizon: '#ffa06a', fog: '#cf6e4e', space: { top: '#0c0206', horizon: '#d8502c' }, ground: '#6b2420', light: '#ffd2a8', fill: '#ffb08a', accent: '#ffb072', arrive: 'Career Mission · Launch Site' },
};
export const interiorTheme = (id) => THEMES[id];

// Hemisphere light, a sun whose shadow map follows the player, and the sky dome.
export function makeAtmosphere(scene, th, quality) {
  // light: one sun with a shadow map that follows the player
  scene.add(new T.HemisphereLight(th.fill, th.ground, 1.7));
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
  const skyU = { uTop: { value: vec(th.top) }, uHor: { value: vec(th.horizon) }, uFog: { value: vec(th.fog) }, uSun: { value: sunDir }, uTime: { value: 0 }, uDip: { value: 0 }, uBand: { value: 0.55 },
    uPush: { value: 0 }, uPushK: { value: 0 }, uFlareC: { value: new T.Vector3() }, uFlare: { value: 0 }, uDark: { value: 0 } }; // driven by transformations: clouds part overhead, the sky answers
  scene.userData.sky = skyU;
  const sky = new T.Mesh(new T.SphereGeometry(700, 40, 24), new T.ShaderMaterial({
    uniforms: skyU, side: T.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.)).xyww; }',
    fragmentShader: `#define OCTAVES 4
      varying vec3 vD; uniform vec3 uTop, uHor, uFog, uSun; uniform float uTime, uDip, uBand, uPush, uPushK, uFlare, uDark; uniform vec3 uFlareC; ${NOISE}
      void main(){ vec3 d = normalize(vD); d.y = (d.y + uDip) / (1. + uDip); float h = max(d.y, 0.); vec3 c = mix(uHor, uTop, pow(h, uBand)); c = mix(uFog, c, smoothstep(-.02, .16, d.y));
        vec2 p = d.xz / (d.y + .16); float far = length(p) + .001, gap = far - uPush; p -= p / far * uPushK * exp(-gap * gap * 1.4) * .7; float cl = 0.; float rim = uPushK * exp(-gap * gap * 3.) * smoothstep(.02, .3, d.y); cl = mix(cl, 1., rim * .45) * (1. - uPushK * smoothstep(.3, -.5, gap) * .9);
        c = mix(c, mix(uHor, vec3(1.), .55), cl * .5); float s = max(dot(normalize(vD), uSun), 0.); c += vec3(1.,.9,.7) * (pow(s, 420.) * 1.4 + pow(s, 9.) * .16);
        c += vec3(.8,.9,1.) * step(.9975, hash13(floor(d * 460.))) * smoothstep(.45, .1, dot(uTop, vec3(.6))) * h; c = c * (1. - uDark * .8) + uFlareC * (uFlare * (.16 + .5 * exp(-far * .9) + cl * .5) + rim * .28); gl_FragColor = vec4(c, 1.); }`,
  }));
  sky.renderOrder = 5; // at the far plane and after the solid world, so hidden sky costs nothing
  scene.add(sky);
  const sunOffset = sunDir.clone().multiplyScalar(150);
  const low = [vec(th.top), vec(th.horizon)], far = [vec(th.space.top), vec(th.space.horizon)];
  return {
    haze: skyU.uFog.value,
    // dip: how far below eye level the horizon sits (0 on flat worlds); height: where eye level is
    // high: 0..1, how far the sky has thinned from daylight to the black of space, for worlds with a space look
    update(time, pos, dip = 0, height = 0, high = 0) {
      skyU.uTop.value.copy(low[0]).lerp(far[0], high); skyU.uHor.value.copy(low[1]).lerp(far[1], high); skyU.uBand.value = 0.55 - high * 0.45;
      skyU.uTime.value = time;
      skyU.uDip.value = dip;
      sky.position.set(pos.x, height, pos.z);
      sun.target.position.copy(pos);
      sun.position.copy(pos).add(sunOffset);
    },
  };
}

// A holographic display on a landing pad. turn() keeps it facing the visitor and lights it up when near.
export function makeBoard(st, th, index, color = th.accent, quality = 1) {
  const group = new T.Group(), glow = (opacity) => new T.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, blending: opacity < 1 ? T.AdditiveBlending : T.NormalBlending, side: T.DoubleSide, fog: opacity >= 1 });
  const pad = new T.Mesh(new T.CylinderGeometry(5.4, 6.4, 1.2, 24), new T.MeshLambertMaterial({ color: '#1b2740', flatShading: true }));
  pad.position.y = 0.6;
  pad.receiveShadow = true;
  const ring = new T.Mesh(new T.TorusGeometry(5, 0.14, 6, 48), glow(1));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 1.3;
  const beam = new T.Mesh(new T.CylinderGeometry(9.5, 3.8, 8, 32, 1, true), glow(0.09));
  beam.position.y = 5.2;
  const face = new T.Group();
  face.position.y = 16.5;
  const w = 27, h = w * 0.62;
  const panel = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: drawBoard(st, color, quality > 0.8 ? 1 : 0.75), transparent: true, fog: false }));
  const back = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: '#0b1730', transparent: true, opacity: 0.85 }));
  back.rotation.y = Math.PI;
  back.position.z = -0.05;
  const hw = w / 2 + 0.35, hh = h / 2 + 0.35;
  const frame = new T.LineLoop(new T.BufferGeometry(), new T.LineBasicMaterial({ color, transparent: true, opacity: 0.5 }));
  frame.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array([-hw, -hh, 0, hw, -hh, 0, hw, hh, 0, -hw, hh, 0]), 3));
  face.add(panel, back, frame);
  group.add(pad, ring, beam, face);
  panel.userData.board = index;
  let heat = 0;
  return {
    index, station: st, group, face, frame, panel,
    turn(yaw, dt, time, active) {
      const d = Math.atan2(Math.sin(yaw - face.rotation.y), Math.cos(yaw - face.rotation.y));
      face.rotation.y += d * (1 - Math.exp(-dt / 0.7));
      heat += ((active ? 1 : 0) - heat) * (1 - Math.exp(-dt / 0.15));
      frame.material.opacity = 0.45 + heat * 0.55;
      face.scale.setScalar(1 + heat * 0.05);
      face.position.y = 16.5 + Math.sin(time * 0.9 + index * 1.3) * 0.3;
    },
  };
}

function vec(c) { const n = parseInt(c.slice(1), 16); return new T.Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); }

function drawBoard(st, color, scale) {
  const W = 1024, H = 635, c = document.createElement('canvas');
  c.width = Math.round(W * scale); c.height = Math.round(H * scale);
  const g = c.getContext('2d');
  g.scale(c.width / W, c.height / H);
  g.fillStyle = 'rgba(6,14,32,.9)';
  g.fillRect(0, 0, W, H);
  g.fillStyle = color;
  g.globalAlpha = 0.14; g.fillRect(0, 0, W, 158); g.globalAlpha = 1;
  g.fillRect(0, 0, 14, H);
  const fit = (text, font, size, max) => { do { g.font = font.replace('$', size); } while (g.measureText(text).width > max && --size > 20); };
  g.fillStyle = color;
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
      if (first && indent) { g.fillStyle = color; g.fillRect(50, y - 17, 12, 12); g.fillStyle = '#d7e7fb'; }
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
  g.fillStyle = color;
  g.font = '600 24px Orbitron, Inter, sans-serif';
  g.fillText('FLY CLOSER TO OPEN  ›', 48, H - 30);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

