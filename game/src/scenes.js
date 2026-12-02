// Neon Courier — staged scenes for the entry screenshots. A URL such as
// ?shot=play&seed=1 builds one fixed, readable moment of the game so the
// screenshots show it at its best. Staging only sets state; the game
// keeps running from there, so every shot is a real render of the code.
import { makeRng } from './rng.js';
import { makeBonus, makeDrone } from './actors.js';
import { TUNE, VIEW } from './settings.js';

function placeDrones(game, count, rng) {
  game.drones = [];
  for (let i = 0; i < count; i++) {
    const lane = game.city.lanes[i % game.city.lanes.length];
    const speed = TUNE.droneBaseSpeed + (game.wave - 1) * TUNE.droneSpeedPerWave;
    const x = 120 + ((i * 173 + 60) % (VIEW.width - 240));
    game.drones.push(makeDrone(lane, lane.dir, speed, x, rng));
  }
}

export function stageScene(game, kind, seed = 1) {
  const rng = makeRng(seed * 7919 + 13);

  if (kind === 'title') {
    game.state = 'title';
    game.best = 4860;
    game.score = 0;
    return;
  }

  if (kind === 'gameover') {
    game.state = 'gameover';
    game.score = 4860;
    game.best = 4860;
    game.newBest = true;
    game.wave = 4;
    game.delivered = 13;
    game.bestCombo = 5;
    game.lives = 0;
    game.player.x = VIEW.width / 2;
    game.player.y = 340;
    return;
  }

  // A live mid-game moment: start a run from the seeded RNG, then pin
  // the numbers the shot is meant to show.
  game.rng = makeRng(seed * 7919 + 13);
  game.start();

  if (kind === 'play') {
    game.wave = 3;
    game.score = 2450;
    game.lives = 3;
    game.delivered = 6;
    game.combo = 2;
    game.bestCombo = 1.5;
    game.lastDeliveryAt = game.elapsed - 3;
    game.parcel.timeLeft = 13;
    game.parcel.total = 20;
    game.parcel.pickedUp = false;
    game.player.x = 480;
    game.player.y = 400;
    game.player.invulnerable = 5;
    placeDrones(game, 3, rng);
    return;
  }

  if (kind === 'rush') {
    game.wave = 5;
    game.score = 7310;
    game.lives = 2;
    game.delivered = 12;
    game.combo = 3;
    game.bestCombo = 2;
    game.lastDeliveryAt = game.elapsed - 2;
    game.parcel.timeLeft = 7;
    game.parcel.total = 16;
    game.parcel.pickedUp = true;
    game.player.x = 300;
    game.player.y = 220;
    game.player.invulnerable = 5;
    game.bonus = makeBonus('star', { x: 620, y: 300 }, TUNE.bonusLife);
    placeDrones(game, 6, rng);
    return;
  }
}
