// Keyboard input. Held keys flip; the plunger charges while Space is held and fires on release.
// One-shot presses (pause) are queued as flags and taken once by the loop.

export const ACTION_PAUSE = 1;

const LEFT = new Set(['ArrowLeft', 'KeyZ', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyM', 'KeyD']);
const PLUNGER = new Set(['Space', 'Enter', 'ArrowDown']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  let left = false;
  let right = false;
  let plungerHeld = false;
  let plungerPressed = false;
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (PLUNGER.has(event.code)) {
      if (!event.repeat && !plungerHeld) plungerPressed = true;
      plungerHeld = true;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (PLUNGER.has(event.code)) plungerHeld = false;
  });
  window.addEventListener('blur', () => { left = false; right = false; plungerHeld = false; });

  // Mouse: click the left/right half of the table to flip that side; hold to charge.
  target.addEventListener('pointerdown', (event) => {
    const half = event.clientX < window.innerWidth / 2 ? 'left' : 'right';
    if (half === 'left') left = true; else right = true;
    plungerHeld = true;
    plungerPressed = true;
  });
  target.addEventListener('pointerup', () => { left = false; right = false; plungerHeld = false; });

  return {
    get left() { return left; },
    get right() { return right; },
    get plungerHeld() { return plungerHeld; },
    takePlungerPress() { const p = plungerPressed; plungerPressed = false; return p; },
    takeActions() { const a = actions; actions = 0; return a; },
  };
}
