// The game's rules and state, with no drawing and no browser in it: the ball, the table, the
// score, the multiplier, the vault, the balls left, and the launch. step() advances one fixed
// step and returns named events, so the caller reacts without the world knowing about screens.
import { BALLS_PER_GAME, DRAIN, FIELD, LAUNCH, RAMP, SPINNER, STEP, TARGET } from './config.js';
import { createTable } from './table.js';
import { hasDrained, stepBall } from './physics.js';

export const EVENT_DRAIN = 'drain';
export const EVENT_VAULT = 'vault';
export const EVENT_BANK = 'bank';
export const EVENT_RAMP = 'ramp';
export const EVENT_OVER = 'over';

export function createWorld(random) {
  const table = createTable();
  const ball = { x: 0, y: 0, vx: 0, vy: 0, live: false, launching: false };
  const state = {
    score: 0, multiplier: 1, ballsLeft: BALLS_PER_GAME - 1,
    bankTimer: 0, vaultLit: false, rampPasses: 0,
    bankCount: [0, 0, 0],
    leftFlipper: false, rightFlipper: false,
    plunger: 0, plungerHeld: false,
    elapsed: 0,
  };
  const events = { bumper: 0, target: 0, flipper: 0, names: [] };

  function reset() {
    state.score = 0;
    state.multiplier = 1;
    state.ballsLeft = BALLS_PER_GAME - 1;
    state.vaultLit = false;
    state.rampPasses = 0;
    state.bankCount = [0, 0, 0];
    state.elapsed = 0;
    for (const t of table.targets) { t.down = false; t.downAt = 0; }
    newBall();
  }

  function newBall() {
    ball.x = LAUNCH.laneX;
    ball.y = FIELD.height - 40;
    ball.vx = 0;
    ball.vy = 0;
    ball.live = true;
    ball.launching = true;
    state.plunger = 0;
    state.plungerHeld = false;
  }

  /** Flippers set by input; angle follows a held/release curve. */
  function setFlippers(left, right) {
    state.leftFlipper = left;
    state.rightFlipper = right;
  }

  function launch() {
    if (!ball.launching) return;
    ball.launching = false;
    ball.vy = -LAUNCH.power;
    ball.vx = -90;
  }

  function score(points) {
    state.score += points * state.multiplier;
  }

  /** One fixed step of the world. Returns an array of event names that happened. */
  function step() {
    events.names.length = 0;
    events.bumper = 0; events.target = 0; events.flipper = 0;
    state.elapsed += STEP;

    // Plunger: hold to charge, release to fire.
    if (ball.launching) {
      if (state.plungerHeld) state.plunger = Math.min(1, state.plunger + STEP * 1.6);
      if (!state.plungerHeld && state.plunger > 0) {
        ball.vy = -LAUNCH.power * (0.45 + 0.55 * state.plunger);
        ball.vx = -90;
        ball.launching = false;
        state.plunger = 0;
      }
    } else if (ball.live) {
      stepBall(ball, table, events);
      if (events.bumper > 0) score(BUMPER_POINTS);
      if (events.target > 0) {
        score(TARGET.points);
        const bank = table.targets.find((t) => !t.down)?.bank;
        const done = countBanks();
        if (done > 0) {
          events.names.push(EVENT_BANK);
          score(TARGET.bankBonus);
          if (state.bankCount[2] === 3 && !state.vaultLit) {
            state.vaultLit = true;
            events.names.push(EVENT_VAULT);
          }
        }
      }
      // Spinner: the ball near the orbit adds ticks and points.
      const dx = ball.x - table.spinner.x;
      const dy = ball.y - table.spinner.y;
      if (dx * dx + dy * dy < 90 * 90 && Math.abs(ball.vy) > 140) {
        table.spinner.ticks += 1;
        if (table.spinner.ticks >= SPINNER.ticksPerPass) {
          table.spinner.ticks = 0;
          score(SPINNER.pointsPerTick * SPINNER.ticksPerPass);
        }
      }
      // Ramp pass: crossing the upper corridor lights/increments the multiplier.
      if (ball.y < 140 && ball.vx > 60) {
        state.rampPasses += 1;
        if (state.rampPasses >= RAMP.passesForMultiplier) {
          state.rampPasses = 0;
          state.multiplier = Math.min(5, state.multiplier + 1);
          events.names.push(EVENT_RAMP);
          score(RAMP.points);
        }
      }
      // Drained ball.
      if (hasDrained(ball)) {
        events.names.push(EVENT_DRAIN);
        ball.live = false;
        if (state.ballsLeft > 0) {
          state.ballsLeft -= 1;
          state.multiplier = 1;
          setTimeoutLike(() => newBall(), 0.6);
        } else {
          events.names.push(EVENT_OVER);
        }
      }
    }
    // Flipper angles move toward held or rest.
    for (const flip of table.flippers) {
      const held = flip.side < 0 ? state.leftFlipper : state.rightFlipper;
      flip.raised = held;
      const want = held ? -0.86 : 0.42;
      flip.angle += Math.sign(want - flip.angle) * Math.min(Math.abs(want - flip.angle), 15.5 * STEP);
    }
    // Drop targets come back up after a while.
    state.bankTimer += STEP;
    if (state.bankTimer > TARGET.resetSeconds) {
      state.bankTimer = 0;
      for (const t of table.targets) if (t.down) { t.down = false; break; }
    }
    return events.names;
  }

  function countBanks() {
    for (let bank = 0; bank < 3; bank += 1) {
      const down = table.targets.filter((t) => t.bank === bank && t.down).length;
      if (down === 3) {
        state.bankCount[bank] += 1;
        for (const t of table.targets) if (t.bank === bank) t.down = false;
        return bank + 1;
      }
    }
    return 0;
  }

  // A tiny timer that runs inside step() rather than the browser's clock, so replays hold.
  const timers = [];
  function setTimeoutLike(fn, seconds) { timers.push({ fn, at: state.elapsed + seconds }); }
  function runTimers() {
    for (let index = timers.length - 1; index >= 0; index -= 1) {
      if (state.elapsed >= timers[index].at) { timers[index].fn(); timers.splice(index, 1); }
    }
  }
  const realStep = step;
  function stepWithTimers() {
    const names = realStep();
    runTimers();
    return names;
  }

  return { state, table, ball, reset, newBall, launch, setFlippers, setPlunger: (held) => { state.plungerHeld = held; }, step: stepWithTimers };
}

const BUMPER_POINTS = 150;
