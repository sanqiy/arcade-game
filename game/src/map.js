// Neon Courier — the city: pickup pads, delivery doors, drone lanes and
// the intersections where bonuses appear. Every position is computed from
// VIEW / PLAY in settings.js, so the whole layout comes from one place.
import { COLOURS, PLAY, VIEW } from './settings.js';

export function buildCity() {
  const cx = VIEW.width / 2;
  const cy = (PLAY.top + PLAY.bottom) / 2;

  // Four corner pads. Pad i and door i share colour i.
  const pads = [
    { colour: COLOURS[0], x: PLAY.left + 64, y: PLAY.top + 52, r: 30 },
    { colour: COLOURS[1], x: PLAY.right - 64, y: PLAY.top + 52, r: 30 },
    { colour: COLOURS[2], x: PLAY.left + 64, y: PLAY.bottom - 52, r: 30 },
    { colour: COLOURS[3], x: PLAY.right - 64, y: PLAY.bottom - 52, r: 30 },
  ];

  // Four doors, one on each edge, colour-matched to the pads.
  const doors = [
    { colour: COLOURS[0], x: cx, y: PLAY.top + 42, r: 28 },
    { colour: COLOURS[1], x: PLAY.right - 26, y: cy, r: 28 },
    { colour: COLOURS[2], x: cx, y: PLAY.bottom - 26, r: 28 },
    { colour: COLOURS[3], x: PLAY.left + 26, y: cy, r: 28 },
  ];

  // Horizontal traffic lanes. Drones run along them, alternating direction.
  const lanes = [176, 256, 336, 416, 496].map((y, i) => ({
    y,
    dir: i % 2 === 0 ? 1 : -1,
  }));

  // Street intersections where star / wrench bonuses can appear.
  const bonusSpots = [];
  for (const x of [240, 480, 720]) {
    for (const y of [216, 296, 376, 456]) bonusSpots.push({ x, y });
  }

  return { pads, doors, lanes, bonusSpots };
}
