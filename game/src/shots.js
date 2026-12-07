// The screenshot scenes behind ?shot=title|play|end. Each one stages the real world into a
// named situation with the real rules, then the main loop paints twice and sets __shotReady.
export function stageShot(name, world) {
  world.reset();
  if (name === 'title') return 'title';
  if (name === 'play') {
    // A mid-ball scene: launched, bouncing among bumpers, two targets down, 2x multiplier.
    const { ball, state, table } = world;
    ball.launching = false;
    ball.x = 560; ball.y = 380;
    ball.vx = 420; ball.vy = -260;
    state.score = 12850;
    state.multiplier = 2;
    table.targets[3].down = true;
    table.targets[4].down = true;
    table.bumpers[1].hitFlash = 0.12;
    return 'play';
  }
  // end: the vault lit, one ball left, high score.
  const { state, table } = world;
  state.score = 48200;
  state.multiplier = 3;
  state.ballsLeft = 1;
  state.vaultLit = true;
  for (const t of table.targets) if (t.bank === 2) t.down = true;
  return 'play';
}
