// Gobble Dash — screenshot staging. The rules require screenshots that are
// real renders of the game's own code; these scenes simply place the game
// into exact, deterministic states (the same states a player reaches) so
// the maker's screenshots are reproducible: ?shot=title|play|kitchen|end.

export function parseShot() {
  const params = new URLSearchParams(window.location.search);
  const name = params.get('shot');
  return name ? { name, seed: Number(params.get('seed') || 1) } : null;
}

function place(world, kind, x, extra = {}) {
  const o = world.obstacles.find((it) => !it.active);
  if (!o) return;
  Object.assign(o, {
    active: true, kind, x, y: 0, vx: 0, spin: 0, passed: false, rustle: 0,
    w: { fence: 92, hay: 104, oven: 128, pumpkin: 62, corn: 40, knife: 54, branch: 128, cleaver: 44 }[kind] || 60,
    h: { fence: 96, hay: 74, oven: 168, pumpkin: 56, corn: 52, knife: 16, branch: 118, cleaver: 52 }[kind] || 60,
  }, extra);
}

export function stageScene(game, world, name) {
  game.time = 0.4;
  if (name === 'title') {
    game.screen = 'title';
    // Flank the card: Bram trots on the right, the farmer waits on the left.
    game.turkey.x = 1085;
    game.farmer.gap = 905;
    game.turkey.runPhase = 2.2;
    game.farmer.runPhase = 5;
    return;
  }
  if (name === 'play') {
    game.screen = 'playing';
    game.distance = 182;
    game.scrollPx = 182 * 24;
    game.score = 1240;
    game.corn = 6;
    game.turkey.y = 128;
    game.turkey.grounded = false;
    game.turkey.feathers = 78;
    game.farmer.gap = 208;
    place(world, 'fence', 585);
    place(world, 'corn', 700);
    place(world, 'corn', 762);
    place(world, 'corn', 824);
    place(world, 'hay', 985);
    place(world, 'branch', 1140);
    return;
  }
  if (name === 'kitchen') {
    game.screen = 'playing';
    game.distance = 838;
    game.scrollPx = 838 * 24;
    game.score = 5210;
    game.corn = 14;
    game.stageIndex = 2;
    world.stageIndex = 2;
    game.turkey.ducking = true;
    game.turkey.hearts = 2;
    game.turkey.feathers = 45;
    game.farmer.gap = 168;
    game.farmer.state = 'windup';
    place(world, 'oven', 716);
    place(world, 'knife', 520, { y: 118, vy: 60 });
    place(world, 'cleaver', 596, { phase: 'warn', timer: 0.5, drop: 470 });
    place(world, 'corn', 985);
    return;
  }
  // end: the pardon, granted.
  game.screen = 'escaped';
  game.distance = 1000;
  game.scrollPx = 1000 * 24;
  game.score = 8640;
  game.corn = 23;
  game.best = 8640;
  game.stageIndex = 2;
  world.stageIndex = 2;
}
