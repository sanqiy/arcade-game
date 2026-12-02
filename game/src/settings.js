// Neon Courier — every tuning number and colour lives here, so the rest
// of the game reads balance from one place and never hard-codes it.
export const VIEW = { width: 960, height: 600 };
export const HUD_HEIGHT = 64;

// The drivable street area, inside the HUD strip and the window edge.
export const PLAY = {
  left: 28,
  top: HUD_HEIGHT + 14,
  right: VIEW.width - 28,
  bottom: VIEW.height - 26,
};

// Four parcel colours. A pad and a door share one colour: pick the parcel
// up at its pad, drop it at the door of the same colour.
export const COLOURS = [
  { key: 'rose', name: 'ROSE', main: '#ff4d6d', soft: '#ff8fa3', dark: '#8f1030' },
  { key: 'sky', name: 'SKY', main: '#38bdf8', soft: '#7dd3fc', dark: '#0b4a6e' },
  { key: 'lime', name: 'LIME', main: '#a3e635', soft: '#d9f99d', dark: '#3f6212' },
  { key: 'gold', name: 'GOLD', main: '#fbbf24', soft: '#fde68a', dark: '#7c4a03' },
];

export const TUNE = {
  // Courier hover-craft.
  accel: 1500,
  maxSpeed: 268,
  damping: 5.2, // exponential velocity decay per second
  radius: 13,
  dashSpeed: 780,
  dashTime: 0.16,
  dashCooldown: 0.9,
  // Hulls (lives).
  hullsStart: 3,
  hullsMax: 5,
  invulnerableTime: 2.0,
  // Parcels and waves.
  parcelBaseTime: 22,
  parcelTimePerWave: 1.6,
  parcelMinTime: 9,
  deliveriesPerWave: 3,
  comboWindow: 8, // seconds between deliveries to keep the combo alive
  comboStep: 0.5, // +50% per combo step
  comboMax: 5, // x5 ceiling on the multiplier
  scoreBase: 100,
  scorePerSecondLeft: 5,
  starPoints: 250,
  // Drones.
  droneBaseCount: 2,
  dronePerWave: 1,
  droneMaxCount: 8,
  droneBaseSpeed: 72,
  droneSpeedPerWave: 13,
  droneRadius: 15,
  // Bonuses.
  starEverySec: 13, // average gap between star spawns
  wrenchEverySec: 26, // average gap between wrench spawns
  bonusLife: 9, // seconds a bonus stays on the street
};
