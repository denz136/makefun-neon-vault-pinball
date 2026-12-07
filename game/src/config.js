// Neon Vault Pinball: every tuning number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule depends on screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 120 updates a second whatever the display's rate. */
export const STEP = 1 / 120;

/** Gravity pulls the ball down the table, in logical pixels per second^2. */
export const GRAVITY = 620;

/** One ball is 26 logical pixels across; the physics resolves it against every wall and target. */
export const BALL = { radius: 13, maxSpeed: 1750, restSpeed: 22 };

/** The drain gap at the bottom centre, between the two inlanes' outer walls. */
export const DRAIN = { width: 240, depth: 26 };

export const FLIPPER = {
  length: 118,
  radius: 11,
  restAngle: 0.42,
  raisedAngle: -0.86,
  angularSpeed: 15.5,
  snapBoost: 190,
};

export const LAUNCH = { power: 1180, laneX: 1160 };

export const BUMPER = { push: 560, points: 150, radius: 26 };

export const SLINGSHOT = { push: 470, points: 25 };

/** Drop targets: three banks of three. All nine down lights the vault for a 5000 bonus. */
export const TARGET = { points: 300, resetSeconds: 12, bankBonus: 1200, vaultBonus: 5000 };

/** Spinner in the left orbit: each pass spins up points; the ramp lights the multiplier. */
export const SPINNER = { pointsPerTick: 40, ticksPerPass: 14 };

export const RAMP = { points: 800, passesForMultiplier: 3 };

export const BALLS_PER_GAME = 3;

export const PALETTE = {
  backdrop: '#0a0c14',
  table: '#141a2c',
  wall: '#3d4d7a',
  wallGlow: '#6f8cff',
  ball: '#e8ecff',
  flipper: '#ff7a45',
  bumper: '#ff4f7e',
  bumperRing: '#ffd166',
  sling: '#40e0d0',
  target: '#ffd166',
  targetDown: '#5a5f78',
  ramp: '#8f6fff',
  drain: '#0a0c14',
  text: '#eef1f5',
  muted: '#8b93a3',
  panel: '#1a2138',
  neon: '#25f4ee',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'neon-vault-pinball.best';
