// Neon Courier — the game itself: states, parcels, scoring, waves,
// collisions and bonuses. Rendering lives in draw.js, input in
// controls.js; this file only decides what happens.
import { PLAY, TUNE, VIEW } from './settings.js';
import { buildCity } from './map.js';
import {
  clampToPlay,
  makeBonus,
  makeDrone,
  makePlayer,
  stepDrone,
  stepPlayer,
  touching,
} from './actors.js';
import { makeRng, rngPick, rngPickExcept, rngRange } from './rng.js';

export class Game {
  constructor(sfx) {
    this.sfx = sfx;
    this.city = buildCity();
    this.rng = makeRng((Date.now() % 2147483647) || 1);
    this.state = 'title';
    this.score = 0;
    this.best = 0;
    try {
      this.best = Number(localStorage.getItem('neon-courier-best') || 0) || 0;
    } catch {
      this.best = 0;
    }
    this.lives = TUNE.hullsStart;
    this.wave = 1;
    this.delivered = 0;
    this.combo = 1;
    this.bestCombo = 1;
    this.lastDeliveryAt = -999;
    this.elapsed = 0;
    this.player = makePlayer(VIEW.width / 2, (PLAY.top + PLAY.bottom) / 2);
    this.drones = [];
    this.parcel = null;
    this.bonus = null;
    this.particles = [];
    this.shake = 0;
    this.flash = null;
    this.newBest = false;
    this.starTimer = 8;
    this.wrenchTimer = 20;
    this.lastTickSecond = -1;
    this.lastColourIndex = -1;
    this.muted = false;
    this.spawnDrones();
  }

  // --- derived tuning -------------------------------------------------

  parcelTime() {
    return Math.max(
      TUNE.parcelMinTime,
      TUNE.parcelBaseTime - (this.wave - 1) * TUNE.parcelTimePerWave,
    );
  }

  droneCount() {
    return Math.min(
      TUNE.droneMaxCount,
      TUNE.droneBaseCount + (this.wave - 1) * TUNE.dronePerWave,
    );
  }

  comboMultiplier() {
    return Math.min(1 + (this.combo - 1) * TUNE.comboStep, TUNE.comboMax);
  }

  // --- setup ----------------------------------------------------------

  spawnDrones() {
    this.drones = [];
    const count = this.droneCount();
    for (let i = 0; i < count; i++) {
      const lane = this.city.lanes[i % this.city.lanes.length];
      const speed =
        TUNE.droneBaseSpeed + (this.wave - 1) * TUNE.droneSpeedPerWave + rngRange(this.rng, 0, 18);
      const x = rngRange(this.rng, 60, VIEW.width - 60);
      this.drones.push(makeDrone(lane, lane.dir, speed, x, this.rng));
    }
  }

  spawnParcel() {
    const picked = rngPickExcept(this.rng, this.city.pads, this.lastColourIndex);
    this.lastColourIndex = picked.index;
    const total = this.parcelTime();
    this.parcel = {
      colour: picked.item.colour,
      pad: picked.item,
      dest: this.city.doors[picked.index],
      timeLeft: total,
      total,
      pickedUp: false,
    };
    this.lastTickSecond = -1;
  }

  start() {
    this.score = 0;
    this.lives = TUNE.hullsStart;
    this.wave = 1;
    this.delivered = 0;
    this.combo = 1;
    this.bestCombo = 1;
    this.lastDeliveryAt = -999;
    this.elapsed = 0;
    this.particles = [];
    this.bonus = null;
    this.flash = null;
    this.newBest = false;
    this.starTimer = 8;
    this.wrenchTimer = 20;
    this.player = makePlayer(VIEW.width / 2, (PLAY.top + PLAY.bottom) / 2);
    this.spawnDrones();
    this.spawnParcel();
    this.state = 'playing';
    this.sfx.start();
  }

  // --- events ---------------------------------------------------------

  burst(x, y, colour, n, speed = 160) {
    for (let i = 0; i < n; i++) {
      const a = this.rng() * Math.PI * 2;
      const v = speed * (0.4 + this.rng() * 0.8);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        ttl: 0.5 + this.rng() * 0.4,
        maxTtl: 0.9,
        colour,
        size: 2 + this.rng() * 3,
      });
    }
  }

  addFlash(text, colour = '#ffffff') {
    this.flash = { text, colour, ttl: 1.6 };
  }

  pickupParcel() {
    this.parcel.pickedUp = true;
    this.sfx.pickup();
    this.burst(this.parcel.pad.x, this.parcel.pad.y, this.parcel.colour.main, 14);
    this.addFlash(`PICKED UP — DELIVER TO ${this.parcel.colour.name}`, this.parcel.colour.main);
  }

  deliverParcel() {
    const p = this.parcel;
    // A delivery inside the combo window extends the combo, else it restarts.
    if (this.elapsed - this.lastDeliveryAt <= TUNE.comboWindow) {
      this.combo += 1;
    } else {
      this.combo = 1;
    }
    const mult = this.comboMultiplier();
    this.bestCombo = Math.max(this.bestCombo, mult);
    const base = TUNE.scoreBase + TUNE.scorePerSecondLeft * Math.ceil(p.timeLeft);
    const points = Math.round(base * mult);
    this.score += points;
    this.delivered += 1;
    this.lastDeliveryAt = this.elapsed;
    this.sfx.deliver(this.combo);
    this.burst(p.dest.x, p.dest.y, p.colour.main, 22, 220);
    this.addFlash(`+${points} DELIVERED`, p.colour.main);
    if (this.delivered % TUNE.deliveriesPerWave === 0) {
      this.wave += 1;
      this.spawnDrones();
      this.addFlash(`WAVE ${this.wave} — TRAFFIC HEAVIER`, '#ffffff');
    }
    this.spawnParcel();
  }

  expireParcel() {
    this.sfx.late();
    this.combo = 1;
    this.addFlash('TOO LATE — PARCEL LOST', '#ff4d6d');
    this.spawnParcel();
  }

  loseHull(drone) {
    this.lives -= 1;
    this.sfx.hit();
    this.shake = 12;
    this.player.invulnerable = TUNE.invulnerableTime;
    // Knock the courier away from the drone that hit it.
    const dx = this.player.x - drone.x;
    const dy = this.player.y - drone.y;
    const d = Math.hypot(dx, dy) || 1;
    this.player.vx = (dx / d) * 320;
    this.player.vy = (dy / d) * 320;
    this.burst(this.player.x, this.player.y, '#ff4d6d', 20, 240);
    this.addFlash('HULL DOWN!', '#ff4d6d');
    if (this.lives <= 0) this.gameOver();
  }

  gameOver() {
    this.state = 'gameover';
    this.newBest = this.score > this.best;
    if (this.newBest) {
      this.best = this.score;
      try {
        localStorage.setItem('neon-courier-best', String(this.best));
      } catch {
        // Private mode or blocked storage: best score just lives for the run.
      }
    }
    this.burst(this.player.x, this.player.y, '#38bdf8', 30, 260);
    this.sfx.gameover();
  }

  spawnBonus(kind) {
    const spots = this.city.bonusSpots.filter(
      (s) => Math.hypot(s.x - this.player.x, s.y - this.player.y) > 140,
    );
    const spot = spots.length ? rngPick(this.rng, spots) : rngPick(this.rng, this.city.bonusSpots);
    this.bonus = makeBonus(kind, spot, TUNE.bonusLife);
  }

  collectBonus() {
    const b = this.bonus;
    if (!b) return;
    if (b.kind === 'star') {
      this.score += TUNE.starPoints;
      this.sfx.star();
      this.addFlash(`+${TUNE.starPoints} STAR!`, '#fbbf24');
      this.burst(b.x, b.y, '#fbbf24', 18, 200);
    } else {
      this.lives = Math.min(TUNE.hullsMax, this.lives + 1);
      this.sfx.wrench();
      this.addFlash('+1 HULL', '#38bdf8');
      this.burst(b.x, b.y, '#38bdf8', 18, 200);
    }
    this.bonus = null;
  }

  // --- per-frame ------------------------------------------------------

  tick(dt, controls) {
    const actions = controls.takeActions();
    for (const a of actions) {
      if (a === 'KeyM') {
        this.muted = this.sfx.toggleMute();
      }
    }

    if (this.state === 'title') {
      for (const a of actions) {
        if (a === 'Enter' || a === 'Click') this.start();
      }
      for (const d of this.drones) stepDrone(d, dt, VIEW.width);
      return;
    }

    if (this.state === 'paused') {
      for (const a of actions) {
        if (a === 'KeyP' || a === 'Enter') this.state = 'playing';
      }
      return;
    }

    if (this.state === 'gameover') {
      for (const a of actions) {
        if (a === 'Enter' || a === 'KeyR' || a === 'Click') this.start();
      }
      this.updateParticles(dt);
      return;
    }

    // Playing.
    for (const a of actions) {
      if (a === 'KeyP') {
        this.state = 'paused';
        return;
      }
      if (a === 'KeyR') {
        this.start();
        return;
      }
    }

    this.elapsed += dt;
    const axis = controls.axis();
    let dashDir = null;
    if (controls.consumeDash()) {
      const ptr = controls.pointer;
      const pdx = ptr.x - this.player.x;
      const pdy = ptr.y - this.player.y;
      if (ptr.inside && Math.hypot(pdx, pdy) > 48) {
        const d = Math.hypot(pdx, pdy);
        dashDir = { x: pdx / d, y: pdy / d };
      } else if (axis.x || axis.y) {
        dashDir = { x: axis.x, y: axis.y };
      } else {
        dashDir = { x: Math.cos(this.player.face), y: Math.sin(this.player.face) };
      }
      this.sfx.dash();
    }
    stepPlayer(this.player, axis.x, axis.y, dashDir, dt);
    clampToPlay(this.player, PLAY);

    for (const d of this.drones) stepDrone(d, dt, VIEW.width);

    // Combo decays when the window since the last delivery runs out.
    if (this.combo > 1 && this.elapsed - this.lastDeliveryAt > TUNE.comboWindow) {
      this.combo = 1;
    }

    // Parcel timer.
    if (this.parcel) {
      this.parcel.timeLeft -= dt;
      const sec = Math.ceil(this.parcel.timeLeft);
      if (this.parcel.timeLeft <= 5.5 && sec !== this.lastTickSecond && sec > 0) {
        this.lastTickSecond = sec;
        this.sfx.tick();
      }
      if (this.parcel.timeLeft <= 0) {
        this.expireParcel();
      } else if (!this.parcel.pickedUp && touching(this.player, this.parcel.pad, 4)) {
        this.pickupParcel();
      } else if (this.parcel.pickedUp && touching(this.player, this.parcel.dest, 6)) {
        this.deliverParcel();
      }
    }

    // Bonus spawns and pickups.
    this.starTimer -= dt;
    this.wrenchTimer -= dt;
    if (!this.bonus && this.starTimer <= 0) {
      this.spawnBonus('star');
      this.starTimer = TUNE.starEverySec * (0.8 + this.rng() * 0.4);
    }
    if (!this.bonus && this.wrenchTimer <= 0) {
      this.spawnBonus('wrench');
      this.wrenchTimer = TUNE.wrenchEverySec * (0.8 + this.rng() * 0.4);
    }
    if (this.bonus) {
      this.bonus.ttl -= dt;
      this.bonus.bob += dt;
      if (this.bonus.ttl <= 0) {
        this.bonus = null;
      } else if (touching(this.player, this.bonus, 2)) {
        this.collectBonus();
      }
    }

    // Drone collisions cost one hull.
    if (this.player.invulnerable <= 0) {
      for (const d of this.drones) {
        if (touching(this.player, d, -2)) {
          this.loseHull(d);
          break;
        }
      }
    }

    this.updateParticles(dt);
    this.shake = Math.max(0, this.shake - dt * 26);
    if (this.flash) {
      this.flash.ttl -= dt;
      if (this.flash.ttl <= 0) this.flash = null;
    }
    this.sfx.music(dt, true);
  }

  updateParticles(dt) {
    for (const pt of this.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.exp(-2.4 * dt);
      pt.vy *= Math.exp(-2.4 * dt);
      pt.ttl -= dt;
    }
    this.particles = this.particles.filter((pt) => pt.ttl > 0);
  }
}
