// Gobble Dash — the farmer: a finite state machine with a perception layer,
// following the perceive -> decide -> steer split. Perception refreshes at
// 8 Hz into a small blackboard (can he see the turkey? is it hidden? did it
// just stumble?); decisions read only the blackboard, never the world
// directly, and every state has separate enter/exit thresholds plus a
// minimum time in state, so the machine never flickers at a boundary.
//
// States: chase (run behind, throw knives in later stages), windup (a
// telegraphed 0.45 s crouch before the lunge), lunge (a fast dash that can
// grab), winded (hands on knees after a missed lunge — the turkey gains
// ground), search (the turkey is hidden: he stops and looks both ways),
// grab (terminal — the run ends caught).

import {
  GAP_DRIFT_CLEAN, GAP_GRAB, GAP_MAX, GAP_MUD_DRAIN, GAP_PER_STUMBLE,
} from './config.js';

const PERCEIVE_PERIOD = 0.125;
const LUNGE_MIN_GAP = 120;
const LUNGE_MAX_GAP = 300;

export function createBlackboard() {
  return { seesTurkey: true, turkeyHidden: false, turkeyStumbled: false, gap: 0 };
}

export function updateFarmer(game, dt, world) {
  const f = game.farmer;
  const t = game.turkey;
  f.stateTime += dt;
  f.runPhase += dt * (f.state === 'winded' || f.state === 'search' ? 2 : 12);

  // Perception: cheap facts, refreshed on a timer.
  f.perceiveTime -= dt;
  if (f.perceiveTime <= 0) {
    f.perceiveTime = PERCEIVE_PERIOD;
    f.seesTurkey = !t.hidden;
    if (t.stumble > 0.3) f.gap -= GAP_PER_STUMBLE * 0.55;
  }

  // Continuous pressure: clean running pushes him back, mud drags the
  // turkey toward him, and a stumble the world reported pulls him in.
  if (t.stumble <= 0 && !t.inMud && t.grounded) f.gap += GAP_DRIFT_CLEAN * dt;
  if (t.inMud) f.gap -= GAP_MUD_DRAIN * dt;

  switch (f.state) {
    case 'chase': {
      f.lungeCooldown -= dt;
      f.throwCooldown -= dt;
      if (t.hidden && f.stateTime > 0.35) changeState(f, 'search');
      else if (f.lungeCooldown <= 0 && f.gap > LUNGE_MIN_GAP && f.gap < LUNGE_MAX_GAP && !t.hidden) {
        changeState(f, 'windup');
        game.events.push('windup');
      } else if (f.throwCooldown <= 0 && world.stageIndex >= 1 && f.gap > 190 && !t.hidden) {
        f.throwCooldown = 2.6 + world.random() * 1.8;
        world.throwKnife(game);
        // In the kitchen he throws a second knife a beat later.
        if (world.stageIndex >= 2) world.secondKnifeIn = 0.38;
        game.events.push('throw');
      }
      break;
    }
    case 'windup': {
      f.gap -= 6 * dt; // he leans in, barely gaining — the tell is fair
      if (f.stateTime >= 0.45) changeState(f, 'lunge');
      break;
    }
    case 'lunge': {
      f.gap -= 265 * dt;
      if (f.gap <= GAP_GRAB + 26) {
        changeState(f, 'grab');
        game.events.push('grab');
      } else if (f.stateTime >= 0.55) {
        changeState(f, 'winded');
        game.events.push('winded');
      }
      break;
    }
    case 'winded': {
      f.gap += 95 * dt;
      if (f.stateTime >= 1.15) {
        // He recovers faster in the kitchen — the last stage is the hottest.
        f.lungeCooldown = world.stageIndex >= 2 ? 1.6 + world.random() * 1.0 : 2.4 + world.random() * 1.6;
        changeState(f, 'chase');
      }
      break;
    }
    case 'search': {
      f.gap += 52 * dt;
      if (!t.hidden && f.stateTime > 0.4) {
        changeState(f, 'chase');
        game.events.push('spotted');
      } else if (f.stateTime >= 1.6) changeState(f, 'chase');
      break;
    }
    default:
      break;
  }

  if (f.gap > GAP_MAX) f.gap = GAP_MAX;
  if (f.gap <= GAP_GRAB && f.state !== 'grab') {
    changeState(f, 'grab');
    game.events.push('grab');
  }
  return f;
}

function changeState(farmer, next) {
  farmer.state = next;
  farmer.stateTime = 0;
}
