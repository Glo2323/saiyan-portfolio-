// Shapes, plazas and small helpers shared by the themed planets.
import * as T from '../../vendor/three.min.js';
import { canvasTexture, createBatch, windowUv } from '../innovation-kit.js';
import { fade, circle, line2, stand } from '../innovation-cities.js';
import { hash } from '../innovation-map.js';

export const tau = Math.PI * 2;
export const B = (w, h, d) => new T.BoxGeometry(w, h, d);
export const C = (top, bottom, h, n = 12) => new T.CylinderGeometry(top, bottom, h, n);
export const S = (r, a = 16, b = 10) => new T.SphereGeometry(r, a, b);
export const dome = (r, flat = 1, n = 20) => new T.SphereGeometry(r, n, 8, 0, tau, 0, Math.PI / 2).scale(1, flat, 1);
export const ring = (r, t, n = 40, arc = tau) => new T.TorusGeometry(r, t, 6, n, arc);          // standing upright
export const hoop = (r, t, n = 40) => ring(r, t, n).rotateX(Math.PI / 2);                         // lying flat
export const crystal = (r, h, n = 6) => new T.CylinderGeometry(0.02, r, h, n);
export const oct = (r) => new T.OctahedronGeometry(r);
export const windows = (geo, w, h, shift = 0.3) => windowUv(geo, w, h, shift);

// A reusable object made of a few shapes, described once and copied many times: { kind: geometry }.
export function proto(draw) {
  const b = createBatch(), m = new T.Matrix4();
  draw((kind, geo, x, y, z, color, yaw = 0) => b.add(kind, geo, m.makeRotationY(yaw).setPosition(x, y, z), color));
  return b.merge();
}

// An outline around (x, z): `lobes` makes bays and headlands before coast() roughens it.
export function blob(x, z, rx, rz, seed, lobes = 0.16, n = 18) {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * tau, k = 1 + (hash(seed + i * 1.7) - 0.5) * 2 * lobes + Math.sin(a * 3 + seed) * lobes * 0.6;
    return [x + Math.cos(a) * rx * k, z + Math.sin(a) * rz * k];
  });
}

// The paved ground of a site: a round plaza with ring roads, avenues and a landing circle in front of the display.
export function plaza(r, { base, road, mark, light, rings = [0.3, 0.62, 0.9], spokes = 6, extra }) {
  return (g, lights) => {
    if (lights) { g.fillStyle = '#000'; g.fillRect(-r, -r, r * 2, r * 2); } else fade(g, r, base, 0.82);
    const lay = (w, c) => { g.strokeStyle = c; g.lineWidth = w; for (const k of rings) circle(g, r * k); for (let i = 0; i < spokes; i++) { const a = (i / spokes) * tau; line2(g, Math.sin(a) * r * rings[0], Math.cos(a) * r * rings[0], Math.sin(a) * r * 0.9, Math.cos(a) * r * 0.9); } };
    if (!lights) { lay(5, road); lay(0.45, mark); g.fillStyle = road; g.beginPath(); g.arc(0, r - 14, 13, 0, tau); g.fill(); }
    else { g.setLineDash([1.6, 2.6]); lay(0.6, light); g.setLineDash([]); g.strokeStyle = light; g.lineWidth = 0.7; circle(g, 12.5, 0, r - 14); circle(g, r * rings[0] - 3); }
    if (extra) extra(g, lights);
  };
}

// A floating caption. Always faces the visitor.
export function label(text, color, width = 22) {
  const tex = canvasTexture(768, 128, (g) => {
    let size = 64; g.textAlign = 'center'; g.textBaseline = 'middle';
    do g.font = `700 ${size}px Orbitron, Inter, sans-serif`; while (g.measureText(text).width > 700 && --size > 22);
    g.fillStyle = 'rgba(4,10,24,.72)'; const w = Math.min(760, g.measureText(text).width + 56); g.beginPath(); g.roundRect(384 - w / 2, 14, w, 100, 24); g.fill();
    g.strokeStyle = color; g.lineWidth = 4; g.stroke(); g.fillStyle = '#fff'; g.fillText(text, 384, 67);
  });
  const s = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  s.scale.set(width, width / 6, 1); s.renderOrder = 4;
  return s;
}
export function caption(k, add, text, x, y, z, color, width) { const g = stand(k, x, z, y); g.add(label(text, color, width)); add(g); }

// Turn or bob a mesh standing on the site, added in the live step of a builder.
export function moving(k, add, x, z, y, ...meshes) { const g = stand(k, x, z, y), inner = new T.Group(); if (meshes.length) inner.add(...meshes); g.add(inner); add(g); return inner; }
export const glow = (color, opacity = 1) => new T.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, side: T.DoubleSide, depthWrite: opacity >= 1, blending: opacity < 1 ? T.AdditiveBlending : T.NormalBlending });
export const matte = (color, extra) => new T.MeshLambertMaterial({ color, flatShading: true, ...extra });
export const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); return m; };
export const around = (n, r, fn, turn = 0) => { for (let i = 0; i < n; i++) { const a = (i / n) * tau + turn; fn(Math.sin(a) * r, Math.cos(a) * r, a, i); } };
