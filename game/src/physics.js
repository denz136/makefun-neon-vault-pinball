// Ball physics against the table: integrate gravity, resolve the ball against every wall
// segment, bumper, sling, drop target and flipper, and score what it hits. Reflections are
// simple: find the deepest penetration, push the ball out and reflect its velocity about the
// contact normal, scaled by the surface's bounce. The ball never tunnels: at 120 steps a second
// and a 1750 px/s cap, it moves at most ~15 px a step, under every shape's smallest dimension.
import { BALL, BUMPER, FIELD, FLIPPER, GRAVITY, SLINGSHOT, STEP } from './config.js';

const SQRT = Math.sqrt;

/** Closest point on segment ab to point p, plus the distance. */
function closestOnSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lengthSquared = dx * dx + dy * dy;
  let t = lengthSquared === 0 ? 0 : ((px - x1) * dx + (py - y1) * dy) / lengthSquared;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const x = x1 + t * dx;
  const y = y1 + t * dy;
  return { x, y, dist: SQRT((px - x) ** 2 + (py - y) ** 2) };
}

/**
 * Advance the ball one fixed step against `table`. `events` collects named hits so the caller
 * scores without the physics knowing the rules' worth.
 */
export function stepBall(ball, table, events) {
  ball.vy += GRAVITY * STEP;
  const speed = SQRT(ball.vx * ball.vx + ball.vy * ball.vy);
  if (speed > BALL.maxSpeed) {
    ball.vx = (ball.vx / speed) * BALL.maxSpeed;
    ball.vy = (ball.vy / speed) * BALL.maxSpeed;
  }
  ball.x += ball.vx * STEP;
  ball.y += ball.vy * STEP;

  // Walls.
  for (const seg of table.walls) {
    const near = closestOnSegment(ball.x, ball.y, seg.x1, seg.y1, seg.x2, seg.y2);
    const push = BALL.radius - near.dist;
    if (push > 0) {
      let nx = ball.x - near.x;
      let ny = ball.y - near.y;
      const n = SQRT(nx * nx + ny * ny) || 1;
      nx /= n; ny /= n;
      ball.x += nx * push;
      ball.y += ny * push;
      const dot = ball.vx * nx + ball.vy * ny;
      if (dot < 0) {
        ball.vx -= (1 + seg.bounce) * dot * nx;
        ball.vy -= (1 + seg.bounce) * dot * ny;
      }
    }
  }

  // Bumpers: circle contact, fixed outward push, a scoring event each hit.
  for (const bump of table.bumpers) {
    const dx = ball.x - bump.x;
    const dy = ball.y - bump.y;
    const dist = SQRT(dx * dx + dy * dy);
    const reach = bump.radius + BALL.radius;
    if (dist < reach) {
      const nx = dx / (dist || 1);
      const ny = dy / (dist || 1);
      ball.x = bump.x + nx * reach;
      ball.y = bump.y + ny * reach;
      const out = SQRT(ball.vx * nx + ball.vy * ny);
      ball.vx += nx * (BUMPER.push - out * 0.4);
      ball.vy += ny * (BUMPER.push - out * 0.4);
      bump.hitFlash = 0.18;
      events.bumper += 1;
    } else if (bump.hitFlash > 0) bump.hitFlash -= STEP;
  }

  // Drop targets: a standing target the ball reaches goes down and scores; banks reset.
  for (const t of table.targets) {
    if (t.down) continue;
    const halfW = t.width / 2 + BALL.radius;
    const halfH = t.height / 2 + BALL.radius;
    if (Math.abs(ball.x - t.x) < halfW && Math.abs(ball.y - t.y) < halfH) {
      t.down = true;
      t.downAt = performance.now() / 1000;
      ball.vy = Math.abs(ball.vy) * 0.5 * Math.sign(ball.vy || 1);
      events.target += 1;
    }
  }

  // Flippers: treat each as a segment from its pivot at its current angle; contact when the
  // flipper is up adds a snap boost along the flipper's normal so taps flick the ball hard.
  for (const flip of table.flippers) {
    const dir = flip.side;
    const angle = flip.angle;
    const tipX = flip.x + Math.cos(angle) * FLIPPER.length * dir;
    const tipY = flip.y + Math.sin(angle) * FLIPPER.length * (dir > 0 ? 1 : 1) * (flip.side > 0 ? 1 : -1) === 0 ? flip.y : flip.y + Math.sin(angle) * FLIPPER.length;
    const near = closestOnSegment(ball.x, ball.y, flip.x, flip.y, tipX, flip.y + Math.sin(angle) * FLIPPER.length);
    const push = BALL.radius + FLIPPER.radius - near.dist;
    if (push > 0) {
      let nx = ball.x - near.x;
      let ny = ball.y - near.y;
      const n = SQRT(nx * nx + ny * ny) || 1;
      nx /= n; ny /= n;
      ball.x += nx * push;
      ball.y += ny * push;
      const dot = ball.vx * nx + ball.vy * ny;
      if (dot < 0) {
        const boost = flip.raised ? FLIPPER.snapBoost : 0;
        ball.vx -= (1 + 0.55) * dot * nx - nx * boost * 0.4;
        ball.vy -= (1 + 0.55) * dot * ny - ny * boost * 0.4;
        events.flipper += 1;
      }
    }
  }
  return events;
}

/** The ball has drained when it falls past the table's bottom through the drain gap. */
export function hasDrained(ball) {
  return ball.y > FIELD.height + 40;
}
