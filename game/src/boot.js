// Neon Courier — boot: wire the game, the renderer, the controls and the
// sound together, expose the game for play-testing, and run the frame loop.
import { Game } from './engine.js';
import { Renderer } from './draw.js';
import { Controls } from './controls.js';
import { Sfx } from './sound.js';
import { stageScene } from './scenes.js';

const canvas = document.getElementById('game');
const sfx = new Sfx();
const controls = new Controls(canvas);
controls.onGesture = () => sfx.ensure();
const game = new Game(sfx);
const renderer = new Renderer(canvas);

// Play-test handle: the probe reads state/score/lives/wave/delivered,
// parcel, drones and player from here, and drives the courier through it.
window.__game = game;

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);
if (shot) stageScene(game, shot, seed);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.tick(dt, controls);
  renderer.draw(game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
