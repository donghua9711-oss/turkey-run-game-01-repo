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
  GAP_DRIFT_CLEAN, GAP_GRAB, GAP_MAX, GAP_MUD_DRAIN,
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
  f.hopT = Math.max(0, f.hopT - dt);
  f.duckT = Math.max(0, f.duckT - dt);

  // He is a man, not a ghost: the world's obstacles are in HIS way too.
  // He hops the solid ones and ducks under the low branch, just like Bram.
  if (world) {
    const farmerX = t.x - f.gap;
    for (const o of world.obstacles) {
      if (!o.active || o.hopped) continue;
      if (o.x + (o.w || 40) < farmerX + 30) {
        o.hopped = true;
        if (o.kind === 'branch') f.duckT = 0.42;
        else if (o.kind === 'fence' || o.kind === 'hay' || o.kind === 'pumpkin'
          || o.kind === 'oven' || o.kind === 'knifeStand' || o.kind === 'mud') f.hopT = 0.38;
      }
    }
  }

  // Perception: cheap facts, refreshed on a timer. (The stumble's gap cost
  // is charged ONCE by the world at the moment of the hit — charging it per
  // perception tick again was a balance bug the audit caught: one fence
  // cost ~140 px of gap and no run could survive it.)
  f.perceiveTime -= dt;
  if (f.perceiveTime <= 0) {
    f.perceiveTime = PERCEIVE_PERIOD;
    f.seesTurkey = !t.hidden;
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
      f.gap -= 240 * dt;
      if (f.gap <= GAP_GRAB + 26) {
        // The grab connects only on a grounded, visible, unprotected
        // turkey. Airborne (jump the "!" — that is the counter-play) or
        // hidden, he snatches air and skids past into his winded state.
        if (!t.grounded || t.hidden || t.invulnerable > 0) {
          changeState(f, 'winded');
          game.events.push('winded');
        } else {
          connectGrab(game, f);
        }
      } else if (f.stateTime >= 0.55) {
        changeState(f, 'winded');
        game.events.push('winded');
      }
      break;
    }
    case 'winded': {
      f.gap += 115 * dt;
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
    // Pressure alone never ends a run mid-air: he waits under a jumping
    // turkey, and a grounded catch goes through the same wriggle-free
    // rules as a lunge (a heart, not an instant dinner).
    if (!t.grounded || t.hidden || t.invulnerable > 0) f.gap = GAP_GRAB;
    else connectGrab(game, f);
  }
  return f;
}

// His hands close on the turkey. With hearts left, Bram wriggles free —
// it costs a heart and a stumble, and the farmer needs a breather. With
// none left, the grab is final.
function connectGrab(game, f) {
  const t = game.turkey;
  t.hearts -= 1;
  t.stumble = 0.55;
  t.invulnerable = 1.4;
  game.events.push('hit');
  if (t.hearts <= 0) {
    changeState(f, 'grab');
    game.events.push('grab');
  } else {
    f.gap = 235;
    changeState(f, 'winded');
    game.events.push('wriggle');
  }
}

function changeState(farmer, next) {
  farmer.state = next;
  farmer.stateTime = 0;
}
