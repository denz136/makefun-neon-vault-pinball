// Boot and the one loop: input every frame, the world advances in fixed 1/120 s steps, the
// renderer paints. Screens: title, play, paused, game over.
//
// ?shot=title|play|end (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_OVER } from './world.js';
import { ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const world = createWorld(createRandom(seed));
const input = createInput(canvas);
const renderer = createRenderer(canvas);

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; }
}
function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch { /* private mode */ }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene === 'title' ? SCREEN_TITLE : SCREEN_PLAY, world.state.score);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let drainPause = 0;

  function startGame() {
    world.reset();
    screen = SCREEN_PLAY;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;

    if (input.takeActions() & ACTION_PAUSE && screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
    else if (input.takePlungerPress() && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();

    if (screen === SCREEN_PLAY || screen === SCREEN_TITLE) {
      world.setFlippers(screen === SCREEN_PLAY && input.left, screen === SCREEN_PLAY && input.right);
      world.setPlunger(input.plungerHeld);
      if (input.takePlungerPress()) world.launch();
      if (drainPause > 0) { drainPause -= accumulator; }
      else {
        while (accumulator >= STEP && (screen === SCREEN_PLAY || screen === SCREEN_TITLE)) {
          const events = world.step();
          accumulator -= STEP;
          if (events.includes(EVENT_OVER)) {
            screen = SCREEN_OVER;
            if (world.state.score > best) { best = world.state.score; saveBest(best); }
            break;
          }
          if (events.some((name) => name === 'drain')) drainPause = 0.6;
        }
      }
    } else accumulator = 0;

    renderer.draw(world, screen, best);
  }

  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
