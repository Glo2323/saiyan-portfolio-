import { MAX_PITCH } from './flight.js';

// Flight input: keyboard, mouse and touch, merged into one state object per frame.
const KEYS = {
  KeyW: 'fwd', ArrowUp: 'fwd', KeyS: 'brake', ArrowDown: 'brake', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  Space: 'up', KeyC: 'down', KeyQ: 'down', ShiftLeft: 'boost', ShiftRight: 'boost',
};
const ACTIONS = { KeyE: 'interact', Enter: 'interact', KeyX: 'leave', KeyH: 'help' };

export function createControls({ surface, engine, isBlocked, isOverview, onAction, onTap }) {
  const held = new Set();
  const touch = { x: 0, y: 0, up: false, down: false, boost: false };
  const out = { thrust: 0, brake: 0, turn: 0, climb: 0, boost: false };

  const editable = (el) => el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || isBlocked() || editable(e.target)) return;
    const control = e.target.closest && e.target.closest('button, a, [tabindex]');
    const inPanel = e.target.closest && e.target.closest('.info-panel, .nav-panel');
    // Focused buttons keep Space/Enter, and focused panels keep arrow-key scrolling.
    if ((e.code === 'Space' || e.code === 'Enter') && control) return;
    if (e.code.startsWith('Arrow') && inPanel) return;
    if (ACTIONS[e.code]) { if (!e.repeat) onAction(ACTIONS[e.code]); return; }
    const k = KEYS[e.code];
    if (!k || isOverview()) return;
    held.add(k);
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => { if (KEYS[e.code]) held.delete(KEYS[e.code]); });
  const release = () => { held.clear(); Object.assign(touch, { x: 0, y: 0, up: false, down: false, boost: false }); };
  window.addEventListener('blur', release);
  document.addEventListener('visibilitychange', release);

  // A mouse click leaves focus on the button, where Space would press it again instead of climbing.
  document.addEventListener('click', (e) => {
    const b = e.detail > 0 && !isBlocked() && e.target.closest && e.target.closest('button');
    if (b && b === document.activeElement) b.blur();
  });

  // Drag steers the flight path; right-drag (or any drag on autopilot) looks around without steering.
  const f = engine.flight;
  let drag = null;
  const fingers = new Map();
  let pinch = 0;
  const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  surface.addEventListener('contextmenu', (e) => e.preventDefault());
  surface.addEventListener('pointerdown', (e) => {
    if (isBlocked()) return;
    if (e.pointerType === 'touch') {
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (fingers.size === 2) { pinch = spread(); if (drag) drag.moved = true; }
    }
    if (drag) return;
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: false, look: e.button === 2 };
    try { surface.setPointerCapture(e.pointerId); } catch (_) {}
  });
  surface.addEventListener('pointermove', (e) => {
    if (fingers.has(e.pointerId)) {
      Object.assign(fingers.get(e.pointerId), { x: e.clientX, y: e.clientY });
      if (fingers.size === 2) {
        const now = spread();
        zoom(pinch / Math.max(now, 1));
        pinch = now;
        if (drag) { drag.x = fingers.get(drag.id)?.x ?? drag.x; drag.y = fingers.get(drag.id)?.y ?? drag.y; }
        return;
      }
    }
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 5) return;
    const first = !drag.moved;
    drag.moved = true;
    drag.x = e.clientX; drag.y = e.clientY;
    if (first) return; // the drag threshold itself must not jolt the view
    if (isOverview()) { engine.panOverview(dx, dy); return; }
    const k = e.pointerType === 'mouse' ? 0.0052 : 0.0072;
    if (drag.look || engine.state.auto || engine.state.tour || engine.busy) {
      f.look.held = true;
      f.look.yaw -= dx * k;
      f.look.pitch = Math.max(-MAX_PITCH - f.aimPitch, Math.min(MAX_PITCH - f.aimPitch, f.look.pitch - dy * k));
    } else {
      f.aimYaw -= dx * k;
      f.aimPitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, f.aimPitch - dy * k));
    }
  });
  const zoom = (factor, x, y) => {
    if (isOverview()) engine.zoomOverview(factor, x, y);
    else engine.chase.zoom = Math.max(0.65, Math.min(2.4, engine.chase.zoom * factor));
  };
  const end = (e) => {
    fingers.delete(e.pointerId);
    if (!drag || drag.id !== e.pointerId) return;
    const tap = !drag.moved && !drag.look && performance.now() - drag.t < 450 && e.type === 'pointerup';
    drag = null;
    f.look.held = false;
    if (tap) { const r = surface.getBoundingClientRect(); onTap(e.clientX - r.left, e.clientY - r.top); }
  };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) surface.addEventListener(t, end);
  surface.addEventListener('wheel', (e) => {
    e.preventDefault();
    const r = surface.getBoundingClientRect();
    zoom(Math.exp(e.deltaY * 0.0011), e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });
  surface.addEventListener('dblclick', () => { if (isOverview()) engine.resetOverview(); });

  // touch stick and buttons
  const stick = document.getElementById('flightStick');
  const knob = stick && stick.firstElementChild;
  if (stick) {
    let id = null;
    const move = (e) => {
      const r = stick.getBoundingClientRect(), R = r.width / 2;
      let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R;
      const l = Math.hypot(x, y);
      if (l > 1) { x /= l; y /= l; }
      touch.x = Math.abs(x) < 0.12 ? 0 : x; touch.y = Math.abs(y) < 0.12 ? 0 : y;
      knob.style.transform = `translate(${x * R * 0.55}px, ${y * R * 0.55}px)`;
    };
    const stop = (e) => { if (e.pointerId !== id) return; id = null; touch.x = touch.y = 0; knob.style.transform = ''; };
    stick.addEventListener('pointerdown', (e) => { id = e.pointerId; stick.setPointerCapture(id); move(e); e.preventDefault(); });
    stick.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) stick.addEventListener(t, stop);
  }
  document.querySelectorAll('[data-hold]').forEach((b) => {
    const key = b.dataset.hold;
    b.addEventListener('pointerdown', (e) => { touch[key] = true; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (_) {} e.preventDefault(); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { touch[key] = false; b.classList.remove('on'); });
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    b.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false }); // iPhones: no text loupe on a long press
  });

  return {
    release,
    read() {
      const h = (k) => (held.has(k) ? 1 : 0);
      out.thrust = Math.max(h('fwd'), Math.max(0, -touch.y), touch.boost ? 1 : 0);
      out.brake = Math.max(h('brake'), touch.y > 0.45 ? touch.y : 0);
      out.turn = Math.max(-1, Math.min(1, h('right') - h('left') + touch.x));
      out.climb = Math.max(-1, Math.min(1, h('up') - h('down') + (touch.up ? 1 : 0) - (touch.down ? 1 : 0)));
      out.boost = !!h('boost') || touch.boost;
      return out;
    },
  };
}
