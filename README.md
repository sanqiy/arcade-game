# arcade-game

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/sanqiy/arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/sanqiy/arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**Neon Courier** — a top-down arcade delivery dash. You are a hover courier in a neon city: pick up colour-matched parcels at the corner pads, deliver them to the door of the same colour before the timer ring runs out, and dodge the traffic drones patrolling the street lanes. Every three deliveries the wave rises — more and faster drones, shorter timers. Chain quick deliveries for a combo multiplier, grab stars (+250) and wrenches (+1 hull), and dash through gaps with Space or a click. Three hulls, one shift, no brakes.

## Run it

```sh
python3 -m http.server 8932 --directory game
# open http://localhost:8932/ in a desktop browser
```

Controls: WASD / arrow keys to fly, Space or click to dash, P to pause, M to mute, R to restart. No network, no assets to download — all art is drawn on canvas and all sound is synthesised with WebAudio.

## Files

- `game/index.html` — the page, one canvas, one module script
- `game/src/settings.js` — tuning numbers and the neon palette
- `game/src/rng.js` — seeded RNG for reproducible scenes
- `game/src/sound.js` — synthesised SFX and the bass loop
- `game/src/map.js` — the city: pads, doors, lanes, bonus spots
- `game/src/actors.js` — courier, drones, bonuses and their movement
- `game/src/engine.js` — states, parcels, scoring, waves, collisions
- `game/src/draw.js` — all canvas rendering and the HUD
- `game/src/controls.js` — keyboard and mouse input
- `game/src/scenes.js` — staged `?shot=` scenes for the screenshots
- `game/src/boot.js` — wiring and the frame loop
- `main.ts` — hand-in program (copies game + screenshots, writes dossier.json)

---

<sub>Entered on [make.fun](https://make.fun/?ref=sanqi&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
