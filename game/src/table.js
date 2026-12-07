// The table's geometry: walls as segments, the outer arcs, bumpers, slingshots, drop-target
// banks, the left orbit with its spinner, the upper ramp, the lanes and the drain. Every shape
// here is plain data the physics and the renderer both read.
import { BUMPER, DRAIN, FIELD, FLIPPER, LAUNCH, RAMP, SLINGSHOT, TARGET } from './config.js';

/**
 * A wall segment from (x1,y1) to (x2,y2). Collisions reflect the ball about the segment normal
 * with restitution `bounce`.
 */
export function wall(x1, y1, x2, y2, bounce = 0.72) {
  return { kind: 'wall', x1, y1, x2, y2, bounce };
}

/** A circular bumper that pushes the ball away and scores on every hit. */
export function bumper(x, y, radius = BUMPER.radius) {
  return { kind: 'bumper', x, y, radius, hitFlash: 0 };
}

/** A triangular slingshot above an inlane: kicks the ball away and scores small. */
export function sling(x, y, x2, y2) {
  return { kind: 'sling', x1: x, y1: y, x2, y2, hitFlash: 0 };
}

/** A rectangular drop target standing on the table; `bank` and `index` place it in a bank. */
export function target(x, y, bank, index) {
  return { kind: 'target', x, y, width: 46, height: 14, bank, index, down: false, downAt: 0 };
}

export function createTable() {
  const W = FIELD.width;
  const H = FIELD.height;
  const walls = [];

  // Outer table borders: a funnel of arcs approximated by segments, down to the drain gap.
  const leftX = 180;
  const rightX = W - 60;
  const top = 40;
  const playBottom = H - 120;

  // Left wall down to the lower-left inlane guide.
  walls.push(wall(70, top, 70, H - 250));
  walls.push(wall(70, H - 250, 150, playBottom)); // inlane guide into the left flipper
  walls.push(wall(150, playBottom, 640 - DRAIN.width / 2, playBottom));
  // Right wall: plunger lane guide, then down to the lower-right inlane.
  walls.push(wall(rightX - 40, top, rightX - 40, H - 210));
  walls.push(wall(rightX - 40, H - 210, 640 + DRAIN.width / 2, playBottom));
  // Top arc: a coarse circle of segments across the top of the table.
  const arcCentre = { x: 640, y: 200 };
  const arcRadius = 560;
  const steps = 22;
  for (let index = 0; index < steps; index += 1) {
    const a0 = Math.PI * (1 + index / steps);
    const a1 = Math.PI * (1 + (index + 1) / steps);
    walls.push(wall(arcCentre.x + Math.cos(a0) * 560, 230 + Math.sin(a0) * 190, arcCentre.x + Math.cos(a1) * 560, 230 + Math.sin(a1) * 190));
  }
  // The shooter lane's inner divider, from the bottom right up to the top arc.
  walls.push(wall(rightX - 40, playBottom, LAUNCH.laneX - 46, 120));
  // One-way gate at the top of the shooter lane: the ball enters the table, the lane cannot be re-entered.
  walls.push(wall(rightX - 40, 120, rightX - 40, 150));

  // Centre drain posts, and the outlane/inlane guides.
  walls.push(wall(70, playBottom, 520 - DRAIN.width / 2, playBottom + 10));
  walls.push(wall(760 + DRAIN.width / 2, playBottom + 10, rightX - 40, playBottom));

  // Slingshots, triangles above each flipper.
  const slings = [sling(430, 540, 500, 600), sling(850, 540, 780, 600)];

  // Bumpers: three in the upper third, one lower mid-table.
  const bumpers = [
    bumper(480, 260),
    bumper(660, 200),
    bumper(760, 320),
    bumper(560, 430, 30),
  ];

  // Drop-target banks: upper-left, mid-right, lower-centre vault bank.
  const targets = [];
  for (let index = 0; index < 3; index += 1) targets.push(target(210 + index * 60, 150, 0, index));
  for (let index = 0; index < 3; index += 1) targets.push(target(900 + index * 58, 210, 1, index));
  for (let index = 0; index < 3; index += 1) targets.push(target(560 + index * 58, 330, 2, index));

  // Left orbit: the ball travels up the left lane past the spinner, around the top arc and down.
  const orbit = { x: 190, y: 120, radius: 30 };

  // The upper ramp: an arc the ball takes when it enters with enough speed; it exits to the
  // right inlane and counts a pass toward the multiplier.
  const ramp = {
    entry: { x: 150, y: 130 },
    exit: { x: 1080, y: 170 },
    radius: 12,
  };

  // Flippers: pivot points and their current angle (0 = rest).
  const flippers = [
    { x: 500, y: playBottom + 40, side: -1, angle: FLIPPER.restAngle, held: false },
    { x: 780, y: playBottom + 40, side: 1, held: false, held2: false },
  ];
  // Fix the mirrored pivot the straight way.
  flippers[1].x = 640 + (640 - 500);

  return { walls, bumpers, slings: [], targets, orbit, ramp, flippers, spinner: { x: 240, y: 190, angle: 0, ticks: 0 } };
}
