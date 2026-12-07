// Drawing only: the world's state and the current screen in, pixels out. The 1280x720 table
// is scaled to fit the window and centred. Neon outlines, glow via shadowBlur, cached HUD text.
import { BALL, BUMPER, FIELD, FLIPPER, FONT, PALETTE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) { value = next; text = prefix + next; }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  const scoreLabel = cachedLabel('SCORE ');
  const multLabel = cachedLabel('x');
  const ballsLabel = cachedLabel('BALLS ');
  const finalLabel = cachedLabel('SCORE ');
  const bestLabel = cachedLabel('BEST ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view.x = (canvas.width - FIELD.width * view.scale) / 2;
    view.y = (canvas.height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align = 'left', glow = 0) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.shadowBlur = glow;
    context.shadowColor = color;
    context.fillText(value, x, y);
    context.shadowBlur = 0;
  }

  function line(x1, y1, x2, y2, color, width = 4, glow = 6) {
    context.strokeStyle = color;
    context.lineWidth = width;
    context.shadowBlur = glow;
    context.shadowColor = color;
    context.beginPath();
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
    context.stroke();
    context.shadowBlur = 0;
  }

  function circle(x, y, radius, fill, ring, glow = 10) {
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    if (fill) { context.fillStyle = fill; context.fill(); }
    if (ring) {
      context.strokeStyle = ring;
      context.lineWidth = 5;
      context.shadowBlur = glow;
      context.shadowColor = ring;
      context.stroke();
      context.shadowBlur = 0;
    }
  }

  function drawTable(world) {
    const { table, ball, state } = world;
    // Table floor with a subtle vignette gradient.
    const grad = context.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, '#141a2c');
    grad.addColorStop(1, '#0d1120');
    context.fillStyle = grad;
    context.fillRect(0, 0, FIELD.width, FIELD.height);

    // Walls as neon lines.
    for (const seg of table.walls) line(seg.x1, seg.y1, seg.x2, seg.y2, PALETTE.wall, 5, 4);

    // Bumpers, pulsing when struck.
    for (const bump of table.bumpers) {
      const flash = bump.hitFlash > 0 ? bump.hitFlash / 0.18 : 0;
      const radius = bump.radius + flash * 6;
      circle(bump.x, bump.y, radius, PALETTE.bumper, PALETTE.bumperRing, 14 + flash * 20);
      text(String(BUMPER.points), bump.x, bump.y + 5, 13, PALETTE.text, 'center');
    }

    // Drop targets.
    for (const t of table.targets) {
      context.fillStyle = t.down ? PALETTE.targetDown : PALETTE.target;
      context.fillRect(t.x - t.width / 2, t.y - t.height / 2, t.width, t.height);
      if (!t.down) {
        context.strokeStyle = PALETTE.text;
        context.lineWidth = 1.5;
        context.strokeRect(t.x - t.width / 2, t.y - t.height / 2, t.width, t.height);
      }
    }

    // Spinner.
    const spin = table.spinner;
    circle(spin.x, spin.y, 26, null, PALETTE.neon, 12);
    line(spin.x - 20, spin.y, spin.x + 20, spin.y, PALETTE.neon, 3, 8);

    // Flippers.
    for (const flip of table.flippers) {
      const tipX = flip.x + Math.cos(flip.angle) * FLIPPER.length;
      const tipY = flip.y + Math.sin(flip.angle) * FLIPPER.length;
      line(flip.x, flip.y, tipX, tipY, PALETTE.flipper, FLIPPER.radius * 2, 8);
      circle(flip.x, flip.y, FLIPPER.radius, PALETTE.flipper);
    }

    // Vault: glows when lit.
    if (state.vaultLit) text('VAULT LIT', 640, 300, 26, PALETTE.neon, 'center', 18);

    // The ball.
    if (ball.live) circle(ball.x, ball.y, BALL.radius, PALETTE.ball, null, 0);

    // HUD.
    text(scoreLabel(state.score), 90, 640, 24, PALETTE.text, 'left', 6);
    text(multLabel(state.multiplier), 640, 52, 24, PALETTE.neon, 'center', 10);
    text(ballsLabel(state.ballsLeft), 1190, 640, 20, PALETTE.muted, 'right');
  }

  function panel(lines, title) {
    context.fillStyle = 'rgba(13,17,32,0.92)';
    context.fillRect(340, 150, 600, 120 + lines.length * 40);
    context.strokeStyle = PALETTE.neon;
    context.lineWidth = 2;
    context.shadowBlur = 12;
    context.shadowColor = PALETTE.neon;
    context.strokeRect(340, 150, 600, 120 + lines.length * 40);
    context.shadowBlur = 0;
    text(title, 640, 210, 40, PALETTE.neon, 'center', 16);
    lines.forEach((l, index) => text(l, 640, 260 + index * 40, 20, PALETTE.text, 'center'));
  }

  function draw(world, screen, best) {
    resize();
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawTable(world);
    if (screen === SCREEN_TITLE) {
      panel(['A neon vault waits behind nine drop targets.', 'Left flipper: Z or Left Arrow.  Right: M or Right Arrow.', 'Hold Space to charge the plunger, release to launch.', 'Press Space to play'], 'NEON VAULT PINBALL');
    } else if (screen === SCREEN_OVER) {
      panel(['Press Space to play again'], `GAME OVER  —  ${state_of(world)}`);
    } else if (screen === SCREEN_PAUSED) {
      panel(['Press P to resume'], 'PAUSED');
    }
  }
  function state_of(world) { return String(world.state.score); }
  return { draw, view };
}
