// How each form powers up. Names, palettes and hair colours stay in app.js (CHARACTER_CONFIG.formProfiles);
// this file holds what the 3D transformation needs on top: timing, poses, aura shape, camera and world reaction.
//
// tier      0..1 strength of everything the world does in response
// time      seconds: build (gather), surge (escalate), reveal (hold on the new form), settle (camera returns)
// pose      [build, surge, release] rig poses from saiyan.js
// hair      the locs (locs.js): rise 0 draped .. 1 standing, risen length, up-sweep, thickness, mane (long back locs),
//           drift; bang 1 keeps one loc down in front; brow 0 hides the eyebrows
// aura      flame height, width, speed, detail (noise frequency), jag (edge sharpness), body (fill), swirl;
//           motes = rising particles (count, speed, size), pulse = strength of the periodic energy pulse
// cam       orbit side start and end (radians from the front), height, distance [build, surge, reveal]
// waves     shockwaves released at the moment of change
export const FORM_FX = {
  base: {
    tier: 0, time: { build: 0.25, surge: 0.35, reveal: 0.3, settle: 0.4 }, pose: ['hover', 'hover', 'hover'],
    hair: { rise: 0, len: 0.16, up: 0.3, thick: 1, mane: 0, drift: 0, brow: 1 },
    aura: { height: 1, width: 1, speed: 1, detail: 1.6, jag: 0.4, body: 0.4, swirl: 0, power: 0, motes: 0, moteSpeed: 0.6, moteSize: 0.7, pulse: 0 },
    light: 0, arcs: 0, waves: 0, shake: 0, slow: 0, calm: 1, cam: { from: 0.5, to: 0.3, high: 0.1, dist: [5, 5, 5] },
  },
  ssj: {
    tier: 0.45, time: { build: 1.25, surge: 1.25, reveal: 0.95, settle: 1 }, pose: ['charge', 'roar', 'release'],
    hair: { rise: 1, bang: 0, len: 0.2, up: 0.7, thick: 1, mane: 0, drift: 0.1, brow: 1 },
    aura: { height: 1.12, width: 1, speed: 1.5, detail: 2.1, jag: 0.62, body: 0.5, swirl: 0, power: 0.85, motes: 60, moteSpeed: 1.1, moteSize: 1, pulse: 0.5 },
    light: 1, arcs: 0, waves: 1, shake: 0.5, slow: 0.45, calm: 0, cam: { from: 0.75, to: 0.25, high: -0.16, dist: [5.4, 4.4, 3.3] },
  },
  ssj2: {
    tier: 0.62, time: { build: 1.1, surge: 1.55, reveal: 1, settle: 1 }, pose: ['charge', 'roar', 'release'],
    hair: { rise: 1, bang: 1, len: 0.27, up: 0.95, thick: 0.86, mane: 0, drift: 0.05, brow: 1 },
    aura: { height: 1.2, width: 1.02, speed: 2.3, detail: 2.9, jag: 0.95, body: 0.42, swirl: 0, power: 0.95, motes: 90, moteSpeed: 2.1, moteSize: 0.85, pulse: 0.35 },
    light: 1.15, arcs: 1, waves: 2, shake: 0.7, slow: 0.5, calm: 0, cam: { from: -0.9, to: -0.3, high: -0.2, dist: [5.2, 4.4, 3.2] },
  },
  ssj3: {
    tier: 0.9, time: { build: 1.5, surge: 2.3, reveal: 1.25, settle: 1.15 }, pose: ['charge', 'roar', 'release'],
    hair: { rise: 1, len: 0.23, up: 0.5, thick: 1.1, mane: 1, drift: 0.2, brow: 0 },
    aura: { height: 1.5, width: 1.32, speed: 2, detail: 2.3, jag: 0.85, body: 0.62, swirl: 0, power: 1.1, motes: 120, moteSpeed: 1.7, moteSize: 1.35, pulse: 1 },
    light: 1.4, arcs: 0.45, waves: 3, shake: 1, slow: 0.6, calm: 0, cam: { from: 1.15, to: 0.35, high: -0.24, dist: [6, 5.4, 4.1] },
  },
  god: {
    tier: 0.68, time: { build: 1.4, surge: 1.7, reveal: 1.15, settle: 1.1 }, pose: ['calm', 'gather', 'open'],
    hair: { rise: 0.3, len: 0.15, up: 0.35, thick: 0.72, mane: 0, drift: 0.5, brow: 1 },
    aura: { height: 1.12, width: 0.92, speed: 0.85, detail: 1.25, jag: 0.16, body: 0.72, swirl: 0.6, power: 0.85, motes: 46, moteSpeed: 0.5, moteSize: 1.1, pulse: 0.15 },
    light: 0.8, arcs: 0, waves: 1, shake: 0.18, slow: 0.4, calm: 0.7, cam: { from: -0.7, to: 0.2, high: -0.08, dist: [5.4, 4.8, 3.4] },
  },
  blue: {
    tier: 0.82, time: { build: 1.3, surge: 1.7, reveal: 1.15, settle: 1.1 }, pose: ['gather', 'charge', 'release'],
    hair: { rise: 1, len: 0.215, up: 0.85, thick: 0.95, mane: 0, drift: 0.3, brow: 1 },
    aura: { height: 1.22, width: 1, speed: 1.25, detail: 1.8, jag: 0.42, body: 0.56, swirl: 0.25, power: 0.95, motes: 100, moteSpeed: 0.95, moteSize: 1, pulse: 0.75 },
    light: 1.2, arcs: 0, waves: 2, shake: 0.5, slow: 0.55, calm: 0.35, implode: 1, cam: { from: 0.9, to: -0.2, high: -0.14, dist: [5.6, 4.6, 3.3] },
  },
  ui: {
    tier: 1, time: { build: 1.7, surge: 1.6, reveal: 1.6, settle: 1.3 }, pose: ['calm', 'calm', 'open'],
    hair: { rise: 0.9, len: 0.225, up: 0.55, thick: 0.78, mane: 0, drift: 1, brow: 1 },
    aura: { height: 1.32, width: 1.08, speed: 0.6, detail: 1.45, jag: 0.28, body: 0.34, swirl: 0.35, power: 0.9, motes: 80, moteSpeed: 0.32, moteSize: 1.2, pulse: 0.1 },
    light: 1.1, arcs: 0, waves: 2, shake: 0.12, slow: 0.7, calm: 1, haze: 1, cam: { from: -0.45, to: 0.12, high: 0.02, dist: [6, 5, 3.1] },
  },
};
export const formFx = (id) => FORM_FX[id] || FORM_FX.base;
