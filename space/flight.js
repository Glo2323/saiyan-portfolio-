// Third-person flight model and chase camera. Shared by space and planet interiors.
import * as T from '../vendor/three.min.js';

export const damp = (c, t, dt, s) => c + (t - c) * (1 - Math.exp(-dt / Math.max(1e-4, s)));
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const dirFrom = (yaw, pitch, out) => out.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
const UP = new T.Vector3(0, 1, 0);
export const MAX_PITCH = 1.5; // just short of straight up, where yaw would lose meaning

export const SPACE_TUNING = { cruise: 120, boost: 430, hover: 75, turn: 1.45 };
export const INTERIOR_TUNING = { cruise: 30, boost: 74, hover: 26, turn: 1.7 };

export function createFlight() {
  const f = {
    pos: new T.Vector3(), vel: new T.Vector3(), dir: new T.Vector3(0, 0, 1),
    aimYaw: 0, aimPitch: 0, yaw: 0, speed: 0, lift: 0, bank: 0, lean: 0, turnRate: 0, accel: 0,
    speedN: 0, boostN: 0, braking: 0, thrust: 0, quat: new T.Quaternion(),
    look: { yaw: 0, pitch: 0, held: false, rest: 0 },
  };
  const want = new T.Vector3(), side = new T.Vector3(), y = new T.Vector3(), z = new T.Vector3(), m = new T.Matrix4(), q = new T.Quaternion();

  f.face = (dir) => {
    f.dir.copy(dir).normalize();
    f.aimYaw = f.yaw = Math.atan2(f.dir.x, f.dir.z);
    f.aimPitch = Math.asin(clamp(f.dir.y, -1, 1));
    f.look.yaw = f.look.pitch = 0;
  };

  // input: { thrust 0..1, brake 0..1, turn -1..1 (right +), climb -1..1, boost }
  // env:   { tuning, limit } limit caps speed near surfaces so planets keep their sense of scale
  f.step = (dt, input, env) => {
    const t = env.tuning;
    f.turnRate = damp(f.turnRate, input.turn * t.turn, dt, 0.14);
    f.aimYaw = wrapAngle(f.aimYaw - f.turnRate * dt);
    f.thrust = damp(f.thrust, input.thrust, dt, 0.1);

    // Climb and descend always move straight up or down, hovering or flying, and never tilt the view.
    const reach = (t.hover + f.speed * 0.35) * (input.boost && input.thrust < 0.05 ? 1.7 : 1);
    f.lift = damp(f.lift, input.climb * Math.min(reach, env.limit), dt, input.climb ? 0.1 : 0.16);

    let target = input.thrust > 0.05 ? (input.boost ? t.boost : t.cruise) * input.thrust : 0;
    if (env.warp) target = env.warp;
    target = Math.min(target, env.limit);
    const before = f.speed;
    const rate = input.brake > 0.1 ? 0.22 : target > f.speed ? (input.boost || env.warp ? 0.55 : 0.42) : f.speed > env.limit ? 0.16 : 0.55;
    f.speed = damp(f.speed, input.brake > 0.1 ? 0 : target, dt, rate);
    if (env.warp) f.speed = Math.min(f.speed, env.warp); // autopilot braking must not lag behind the distance left
    if (f.speed < 0.05) f.speed = 0;
    f.accel = damp(f.accel, (f.speed - before) / Math.max(dt, 1e-4) / t.boost, dt, 0.12);
    f.braking = damp(f.braking, input.brake > 0.1 && f.speed > 3 ? 1 : clamp(-f.accel * 1.3, 0, 0.7), dt, 0.12);

    // Travel direction eases toward the aim, so turns are arcs instead of snaps.
    const oldYaw = Math.atan2(f.dir.x, f.dir.z);
    if (f.thrust > 0.05 || env.warp || f.speed > 2) {
      dirFrom(f.aimYaw, f.aimPitch, want);
      const k = 1 - Math.exp(-dt * (env.warp ? 5 : input.boost ? 5 : 7));
      const angle = f.dir.angleTo(want);
      if (angle > 1e-4) {
        side.crossVectors(f.dir, want);
        if (side.lengthSq() < 1e-8) side.copy(UP); else side.normalize();
        f.dir.applyAxisAngle(side, angle * k).normalize();
      }
    }
    const newYaw = Math.atan2(f.dir.x, f.dir.z);
    const yawRate = wrapAngle(newYaw - oldYaw) / Math.max(dt, 1e-4);
    f.yaw = newYaw;

    f.vel.copy(f.dir).multiplyScalar(f.speed);
    f.vel.y += f.lift;
    f.pos.addScaledVector(f.vel, dt);

    f.speedN = damp(f.speedN, clamp(f.speed / t.cruise, 0, 1), dt, 0.12);
    f.boostN = damp(f.boostN, clamp((f.speed - t.cruise) / (t.boost - t.cruise), 0, 1), dt, 0.16);
    f.bank = damp(f.bank, clamp(-yawRate * 0.62, -0.85, 0.85) * (0.35 + 0.65 * f.speedN), dt, 0.16);
    f.lean = damp(f.lean, clamp(f.speedN * 0.56 + f.boostN * 0.2 - f.braking * 0.5, -0.18, 1), dt, 0.16);

    // Body frame: upright and facing travel when hovering, head-first along the path at speed.
    side.crossVectors(UP, f.dir).normalize();
    y.crossVectors(f.dir, side).normalize();
    z.copy(f.dir);
    const a = f.lean * Math.PI / 2 * 0.94, upright = 1 - clamp(f.speedN * 1.4, 0, 1);
    if (upright > 0) { z.y *= 1 - upright; z.normalize(); y.lerp(UP, upright).normalize(); }
    want.copy(y).multiplyScalar(Math.cos(a)).addScaledVector(z, Math.sin(a));
    z.multiplyScalar(Math.cos(a)).addScaledVector(y, -Math.sin(a));
    m.makeBasis(side, want, z);
    q.setFromRotationMatrix(m);
    f.quat.setFromAxisAngle(f.dir, f.bank).multiply(q);
  };
  return f;
}

export function createChaseCamera(camera) {
  const c = {
    zoom: 1, dist: 8, yaw: 0, pitch: 0, roll: 0, fov: 58, lag: new T.Vector3(), clear: 1, dir: new T.Vector3(0, 0, 1), cine: 0, shoulder: 0, hover: true,
  };
  const target = new T.Vector3(), at = new T.Vector3(), dir = new T.Vector3(), up = new T.Vector3(), right = new T.Vector3(), want = new T.Vector3();

  // Turn the character to a new heading while the camera keeps its exact place behind it.
  c.reframe = (f, yaw, pitch) => {
    const dy = wrapAngle(c.yaw - f.aimYaw), dp = c.pitch - f.aimPitch;
    f.face(dirFrom(yaw, pitch, dir));
    c.yaw = f.aimYaw + dy; c.pitch = f.aimPitch + dp; c.lag.set(0, 0, 0);
  };
  c.snap = (f) => { c.yaw = f.aimYaw; c.pitch = f.aimPitch; c.lag.set(0, 0, 0); c.roll = 0; c.clear = 1; };

  // obstruct(from, dir, dist) returns the free distance behind the character.
  c.update = (dt, f, obstruct, { still = false, cine = 0, shoulder = 0, soft = false, ground = Infinity } = {}) => {
    const L = f.look;
    if (L.held) L.rest = 0; else {
      // Setting off from a hover flies where you are looking, instead of swinging the view back.
      if (f.thrust > 0.05 && c.hover && (L.yaw || L.pitch)) {
        const pitch = clamp(f.aimPitch + L.pitch, -MAX_PITCH, MAX_PITCH);
        f.aimYaw = wrapAngle(f.aimYaw + L.yaw); c.yaw += L.yaw; c.pitch += pitch - f.aimPitch; f.aimPitch = pitch;
        L.yaw = L.pitch = 0;
      }
      L.rest += dt;
      const back = f.speed > 4 && L.rest > 0.9 ? 0.7 : 1e9; // hold the view a moment, then ease back behind the flight
      f.look.yaw = damp(f.look.yaw, 0, dt, back);
      f.look.pitch = damp(f.look.pitch, 0, dt, back);
    }
    c.hover = f.speed < 4;
    c.yaw += wrapAngle(f.aimYaw - c.yaw) * (1 - Math.exp(-dt / 0.055));
    c.pitch = damp(c.pitch, f.aimPitch, dt, 0.055);
    c.shoulder = damp(c.shoulder, shoulder, dt, 0.5);
    c.cine = damp(c.cine, cine, dt, 0.7);
    const yaw = c.yaw + f.look.yaw, pitch = clamp(c.pitch + f.look.pitch, -MAX_PITCH, MAX_PITCH);
    dirFrom(yaw, pitch, dir);
    c.dir.copy(dir);
    right.crossVectors(dir, UP).normalize();
    up.crossVectors(right, dir).normalize();

    // Trailing: hang back under acceleration, close in when slowing, drift outward in turns.
    const fx = still ? 0.25 : 1;
    want.copy(f.dir).multiplyScalar(-clamp(f.accel * 4, -1, 2) * fx).addScaledVector(right, clamp(f.bank, -1, 1) * -0.9 * fx);
    c.lag.x = damp(c.lag.x, want.x, dt, 0.28); c.lag.y = damp(c.lag.y, want.y, dt, 0.28); c.lag.z = damp(c.lag.z, want.z, dt, 0.28);

    let dist = (6.2 + f.speedN * 0.5 + f.boostN * 0.5 * fx + c.cine * 3.4) * c.zoom;
    // Looking up near the ground: move in as the camera reaches the floor, so the view keeps turning freely.
    dist *= 1 - 0.5 * clamp((Math.sin(pitch) * dist - ground) / dist, 0, 1);
    c.dist = damp(c.dist, dist, dt, 0.25);
    target.copy(f.pos).addScaledVector(up, (1.05 + f.speedN * 0.25) * Math.min(1, c.dist / 6.4)).addScaledVector(right, c.shoulder);
    camera.position.copy(target).addScaledVector(dir, -c.dist).add(c.lag).addScaledVector(up, f.speedN * 1.5 * c.zoom);

    // Camera collision: planets are smooth spheres, so clamp exactly. Indoors (soft), pillars and walls
    // cut in abruptly, so glide in quickly instead of snapping. Either way, ease back out when clear.
    at.copy(camera.position).sub(target);
    const len = at.length();
    at.divideScalar(len || 1);
    const free = clamp(obstruct(target, at, len) / (len || 1), 0.16, 1);
    c.clear = free < c.clear ? damp(c.clear, free, dt, soft ? 0.09 : 0.03) : damp(c.clear, free, dt, 0.45);
    camera.position.copy(target).addScaledVector(at, len * (soft ? c.clear : Math.min(c.clear, free + 0.02)));

    c.roll = damp(c.roll, f.bank * 0.24 * fx, dt, 0.24);
    c.fov = damp(c.fov, 58 + f.speedN * 3 + f.boostN * 15 * fx, dt, 0.3);
    at.copy(target).addScaledVector(dir, 14);
    camera.up.copy(up).applyAxisAngle(dir, c.roll);
    camera.lookAt(at);
    if (Math.abs(camera.fov - c.fov) > 0.01) { camera.fov = c.fov; camera.updateProjectionMatrix(); }
  };
  return c;
}
