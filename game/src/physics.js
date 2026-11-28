// Gobble Dash — the turkey's movement: a platformer feel core integrated on
// the fixed tick. Rise gravity is light, fall gravity is 1.8x, gravity halves
// again near the apex while the button is held (apex hang), releasing the
// button early cuts the jump short, and both coyote time and a jump buffer
// forgive late and early presses. The flap is a second, weaker jump bought
// with feathers.

import {
  APEX_HANG_SPEED, BUFFER_SECONDS, COYOTE_SECONDS, FEATHER_FLAP_COST,
  FEATHER_MAX, FEATHER_REGEN, GRAVITY_APEX, GRAVITY_FALL, GRAVITY_RISE,
  FLAP_VELOCITY, JUMP_VELOCITY, MAX_FALL_SPEED,
} from './config.js';

// cmd: { jumpPressed, jumpHeld, duckHeld } — edge and level input for this tick.
export function updateTurkey(game, dt, cmd) {
  const t = game.turkey;

  if (cmd.jumpPressed) t.buffer = BUFFER_SECONDS;
  else t.buffer = Math.max(0, t.buffer - dt);
  t.jumpHeld = cmd.jumpHeld;
  t.ducking = cmd.duckHeld && t.grounded;

  // The dive: pressing duck in mid-air slams the turkey back to the ground —
  // the skill move for clearing a fence and landing before the next one.
  if (cmd.duckHeld && !t.grounded && !t.dived && t.vy < 200) {
    t.vy = -MAX_FALL_SPEED * 1.25;
    t.dived = true;
    game.events.push('dive');
  }

  if (t.grounded) t.coyote = COYOTE_SECONDS;
  else t.coyote = Math.max(0, t.coyote - dt);

  // Take off: a buffered press while grounded or inside coyote time.
  if (t.buffer > 0 && (t.grounded || t.coyote > 0)) {
    t.vy = JUMP_VELOCITY;
    t.grounded = false;
    t.coyote = 0;
    t.buffer = 0;
    t.jumpCutDone = false;
    t.flapsUsed = 0;
    t.dived = false;
    game.events.push('jump');
  } else if (t.buffer > 0 && !t.grounded && t.flapsUsed === 0 && t.feathers >= FEATHER_FLAP_COST) {
    // Flap: the mid-air second jump.
    t.vy = FLAP_VELOCITY;
    t.buffer = 0;
    t.jumpCutDone = false;
    t.flapsUsed = 1;
    t.feathers -= FEATHER_FLAP_COST;
    game.events.push('flap');
  }

  if (!t.grounded) {
    // Variable height: letting go early halves the upward speed once.
    if (!t.jumpHeld && !t.jumpCutDone && t.vy > 0) {
      t.vy *= 0.45;
      t.jumpCutDone = true;
    }
    let gravity = t.vy > 0 ? GRAVITY_RISE : GRAVITY_FALL;
    if (t.jumpHeld && Math.abs(t.vy) < APEX_HANG_SPEED) gravity = GRAVITY_APEX;
    t.vy -= gravity * dt;
    if (t.vy < -MAX_FALL_SPEED) t.vy = -MAX_FALL_SPEED;
    t.y += t.vy * dt;
    // Squash and stretch follow the vertical speed (render-only juice).
    t.stretch = Math.max(-0.22, Math.min(0.3, t.vy / 4200));
    if (t.y <= 0) {
      t.landImpact = -t.vy;
      t.y = 0;
      t.vy = 0;
      t.grounded = true;
      t.dived = false;
      t.squashT = Math.min(0.22, 0.08 + t.landImpact / 9000);
      game.events.push('land');
    }
  }

  // Feathers refill slowly, and faster while running clean on the ground.
  const regen = FEATHER_REGEN * (t.grounded ? 1.6 : 1);
  t.feathers = Math.min(FEATHER_MAX, t.feathers + regen * dt);

  if (t.grounded) t.stretch *= 0.8;
  t.squashT = Math.max(0, t.squashT - dt);
  t.stumble = Math.max(0, t.stumble - dt);
  t.invulnerable = Math.max(0, t.invulnerable - dt);
  t.runPhase += dt * (t.grounded ? (t.ducking ? 4 : 11) : 2.5);
  return t;
}

// A crash the world reports: lose a heart (unless invulnerable), stumble,
// and let the farmer close in. Returns true when the hit landed.
export function hitTurkey(game) {
  const t = game.turkey;
  if (t.invulnerable > 0 || game.screen !== 'playing') return false;
  t.hearts -= 1;
  t.stumble = 0.55;
  t.invulnerable = 1.4;
  game.events.push('hit');
  return true;
}
