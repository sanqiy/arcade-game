// Neon Courier — the moving things: the courier, the traffic drones and
// the bonus pickups. Factories make them, steppers move them, and one
// small helper answers "are these two circles touching?"
import { TUNE } from './settings.js';

export function makePlayer(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    r: TUNE.radius,
    face: -Math.PI / 2,
    dashT: 0,
    dashCd: 0,
    dashX: 0,
    dashY: -1,
    invulnerable: 0,
    trail: [],
  };
}

export function makeDrone(lane, dir, speed, x, rng) {
  return {
    x,
    baseY: lane.y,
    y: lane.y,
    dir,
    speed,
    r: TUNE.droneRadius,
    phase: rng() * Math.PI * 2,
    t: 0,
  };
}

export function makeBonus(kind, spot, ttl) {
  return { kind, x: spot.x, y: spot.y, r: 14, ttl, maxTtl: ttl, bob: 0 };
}

export function touching(a, b, slack = 0) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const r = a.r + b.r + slack;
  return dx * dx + dy * dy < r * r;
}

// Steering: accelerate along the input axis, bleed speed with damping,
// and run a dash burst when the engine hands one in.
export function stepPlayer(p, ix, iy, dashDir, dt) {
  p.vx += ix * TUNE.accel * dt;
  p.vy += iy * TUNE.accel * dt;
  const damp = Math.exp(-TUNE.damping * dt);
  p.vx *= damp;
  p.vy *= damp;
  const speed = Math.hypot(p.vx, p.vy);
  if (speed > TUNE.maxSpeed) {
    p.vx = (p.vx / speed) * TUNE.maxSpeed;
    p.vy = (p.vy / speed) * TUNE.maxSpeed;
  }
  if (dashDir && p.dashCd <= 0) {
    p.dashT = TUNE.dashTime;
    p.dashCd = TUNE.dashCooldown;
    p.dashX = dashDir.x;
    p.dashY = dashDir.y;
  }
  if (p.dashT > 0) {
    p.dashT -= dt;
    p.vx = p.dashX * TUNE.dashSpeed;
    p.vy = p.dashY * TUNE.dashSpeed;
  }
  p.dashCd = Math.max(0, p.dashCd - dt);
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  if (Math.hypot(p.vx, p.vy) > 20) p.face = Math.atan2(p.vy, p.vx);
  p.invulnerable = Math.max(0, p.invulnerable - dt);
  p.trail.unshift({ x: p.x, y: p.y });
  if (p.trail.length > 14) p.trail.pop();
}

// Drones cruise their lane and wrap around the screen edge, bobbing
// gently up and down so their path is readable but never straight.
export function stepDrone(d, dt, width) {
  d.t += dt;
  d.x += d.dir * d.speed * dt;
  const margin = 40;
  if (d.dir > 0 && d.x > width + margin) d.x = -margin;
  if (d.dir < 0 && d.x < -margin) d.x = width + margin;
  d.y = d.baseY + Math.sin(d.t * 1.6 + d.phase) * 7;
}

export function clampToPlay(p, play) {
  p.x = Math.min(play.right, Math.max(play.left, p.x));
  p.y = Math.min(play.bottom, Math.max(play.top, p.y));
}
