// Memory care for phones, where the browser closes the page when it uses too much. A planet's scenery is handed to the
// graphics chip a little per frame, and the copies on the page's side are let go as soon as the chip has its own.
import * as T from '../vendor/three.min.js';

const LAYER = 7;                  // only what is being uploaded right now is on this layer
const SLICE = 25e5;               // bytes per frame
const KEEP = 4096;                // small arrays are not worth releasing, and tap picking reads the displays' corners

const materialsOf = (o) => (Array.isArray(o.material) ? o.material : [o.material]);
function texturesOf(m) {
  const out = [];
  for (const k in m) if (m[k] && m[k].isTexture) out.push(m[k]);
  if (m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k].value; if (v && v.isTexture) out.push(v); }
  return out;
}
const isCanvas = (t) => typeof HTMLCanvasElement !== 'undefined' && t.image instanceof HTMLCanvasElement;
export function releaseCanvas(t) {
  t.onUpdate = () => { t.image.width = t.image.height = 1; t.onUpdate = null; };
}
function releaseArray() { this.array = null; }

// Drop what no shader reads: flat-shaded and unlit surfaces need no normals, untextured ones no texture coordinates.
function trim(scene) {
  const needs = new Map();
  scene.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    const n = needs.get(o.geometry) || { normal: false, uv: false };
    for (const m of materialsOf(o)) {
      const own = !m.isMeshLambertMaterial && !m.isMeshBasicMaterial;
      if (own || (m.isMeshLambertMaterial && !m.flatShading)) n.normal = true;
      if (own || m.map || m.emissiveMap) n.uv = true;
    }
    needs.set(o.geometry, n);
  });
  for (const [g, n] of needs) for (const name in n) if (!n[name] && g.attributes[name]) g.deleteAttribute(name);
}

// Generator: uploads a finished scene, one slice per step. `keep(texture)` names textures that outlive the scene.
export function* uploadScene(renderer, scene, camera, keep) {
  trim(scene);
  const items = [], lights = [], seen = new Set();
  scene.traverse((o) => {
    if (o.isLight) lights.push(o);
    if (!o.material) return;
    let bytes = 0;
    const g = o.geometry;
    if (g && !seen.has(g)) {
      seen.add(g);
      if (!g.boundingSphere) g.computeBoundingSphere(); // needs the arrays, so before they go
      for (const a of [...Object.values(g.attributes), g.index]) if (a && a.array) {
        bytes += a.array.byteLength;
        if (a.array.byteLength > KEEP && !a.isInstancedBufferAttribute && a.usage !== T.DynamicDrawUsage) a.onUploadCallback = releaseArray;
      }
    }
    for (const m of materialsOf(o)) for (const t of texturesOf(m)) if (!seen.has(t)) {
      seen.add(t);
      if (!isCanvas(t)) continue;
      bytes += t.image.width * t.image.height * 5;
      if (!keep(t) && !t.userData.live) releaseCanvas(t);
    }
    items.push({ o, bytes });
  });
  yield true;
  const eye = camera.clone();
  eye.layers.set(LAYER);
  for (const l of lights) l.layers.enable(LAYER);
  const size = renderer.getDrawingBufferSize(new T.Vector2()), ratio = renderer.getPixelRatio();
  for (let i = 0; i < items.length;) {
    const batch = [];
    for (let sum = 0; i < items.length && (sum === 0 || sum + items[i].bytes < SLICE); i++) {
      const { o, bytes } = items[i];
      batch.push([o, o.visible, o.frustumCulled]);
      o.visible = true; o.frustumCulled = false; o.layers.enable(LAYER);
      sum += bytes;
    }
    // Drawn into one pixel of the screen, which the next frame paints over; the screen's own shaders get used that way.
    renderer.getDrawingBufferSize(size);
    renderer.setViewport(0, 0, 1 / ratio, 1 / ratio);
    renderer.render(scene, eye);
    renderer.setViewport(0, 0, size.x / renderer.getPixelRatio(), size.y / renderer.getPixelRatio());
    for (const [o, visible, culled] of batch) { o.visible = visible; o.frustumCulled = culled; o.layers.disable(LAYER); }
    yield true;
  }
}

// Free everything a scene holds on the graphics chip, except what `keep` names.
export function freeScene(scene, keep, extra = []) {
  scene.traverse((o) => {
    if (o.isInstancedMesh) o.dispose();
    if (o.geometry && !o.isSprite) o.geometry.dispose(); // all sprites share one built-in square
    if (o.material) for (const m of materialsOf(o)) {
      if (keep(m)) continue;
      for (const t of texturesOf(m)) if (!keep(t)) t.dispose();
      m.dispose();
    }
  });
  for (const t of extra) if (!keep(t)) t.dispose();
  scene.clear();
}
