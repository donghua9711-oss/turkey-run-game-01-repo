// Gobble Dash — the world: three stages as data, a pattern-based spawner
// over pre-allocated obstacle and particle pools, and all collision rules.
// Obstacles live in screen space and scroll left at the stage speed; their
// patterns (clusters with fair gaps, sized against the jump's reach) are
// chosen with a seeded random so screenshot scenes are reproducible.

import {
  GAP_PER_CORN, GAP_PER_DODGE, GAP_PER_STUMBLE, GOAL_M, PX_PER_M,
  SCORE_CORN, SCORE_CRANBERRY, SCORE_DODGE, SCORE_ESCAPE_BONUS,
  TURKEY_H, VIEW_W,
} from './config.js';
import { hitTurkey } from './physics.js';
import { pushPopup } from './state.js';

export const STAGES = [
  {
    name: 'Maple Farmyard', until: 350, speed: 305, gapMin: 430, gapVar: 260,
    kinds: ['fence', 'hay', 'mud', 'corn'],
    sky: ['#f7c873', '#f9e3ae'], hill: '#d9905f', ground: '#a9713f', groundDark: '#8d5a30',
  },
  {
    name: 'Pumpkin Patch', until: 700, speed: 350, gapMin: 400, gapVar: 230,
    kinds: ['fence', 'hay', 'mud', 'pumpkin', 'corn', 'corn', 'cranberry'],
    sky: ['#f2a65e', '#f7cf9a'], hill: '#c97a45', ground: '#9c6234', groundDark: '#7f4e27',
  },
  {
    name: 'The Kitchen', until: 1001, speed: 398, gapMin: 375, gapVar: 210,
    kinds: ['oven', 'fence', 'hay', 'pumpkin', 'corn', 'knifeStand', 'cranberry'],
    sky: ['#8a5a44', '#c98d64'], hill: '#6e4634', ground: '#7a4a2c', groundDark: '#5f3820',
  },
];

const OBSTACLE_SIZE = {
  fence: { w: 92, h: 96 },
  hay: { w: 104, h: 74 },
  mud: { w: 190, h: 0 },
  pumpkin: { w: 62, h: 56 },
  oven: { w: 128, h: 168 },
  knifeStand: { w: 70, h: 118 },
  corn: { w: 40, h: 52 },
  cranberry: { w: 44, h: 44 },
  knife: { w: 54, h: 16 },
};

function makePool(n, factory) {
  const pool = [];
  for (let i = 0; i < n; i++) pool.push(factory());
  return pool;
}

export function createWorld(seed) {
  return {
    stageIndex: 0,
    obstacles: makePool(40, () => ({ active: false, kind: 'fence', x: 0, y: 0, vx: 0, spin: 0, passed: false, rustle: 0 })),
    particles: makePool(90, () => ({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 3, colour: '#fff', gravity: 0 })),
    spawnIn: 620,
    finished: false,
    rngState: seed >>> 0 || 1,
    random() {
      // xorshift32 — deterministic for staged screenshot scenes.
      this.rngState ^= this.rngState << 13;
      this.rngState ^= this.rngState >>> 17;
      this.rngState ^= this.rngState << 5;
      return (this.rngState >>> 0) / 4294967296;
    },
    throwKnife(game) {
      const o = this.obstacles.find((k) => !k.active);
      if (!o) return;
      const fromX = game.turkey.x - game.farmer.gap + 30;
      o.active = true;
      o.kind = 'knife';
      o.x = fromX;
      o.y = 118; // height above the ground; arcs up, then falls
      o.vx = 165;
      o.vy = 250;
      o.spin = 0;
      o.passed = false;
    },
  };
}

export function stageFor(distance) {
  for (let i = 0; i < STAGES.length; i++) if (distance < STAGES[i].until) return i;
  return STAGES.length - 1;
}

export function scrollSpeed(world, game) {
  const stage = STAGES[world.stageIndex];
  let speed = stage.speed + Math.min(60, game.distance * 0.05);
  if (game.turkey.inMud) speed *= 0.55;
  if (game.turkey.hidden) speed *= 0.6;
  if (game.turkey.stumble > 0) speed *= 0.45;
  return speed;
}

function spawnPattern(world, stage) {
  const kind = stage.kinds[Math.floor(world.random() * stage.kinds.length)];
  const place = (k, dx) => {
    const o = world.obstacles.find((it) => !it.active);
    if (!o) return;
    const size = OBSTACLE_SIZE[k];
    o.active = true;
    o.kind = k;
    o.x = VIEW_W + 90 + dx;
    o.y = 0;
    o.vx = k === 'pumpkin' ? 120 + world.random() * 60 : 0;
    o.spin = 0;
    o.passed = false;
    o.rustle = 0;
    o.w = size.w;
    o.h = size.h;
  };
  // Patterns are small fair clusters: a hazard, sometimes a reward above or
  // behind it — the player always has a jump, a duck or a hide available.
  const roll = world.random();
  if (kind === 'corn' && roll < 0.6) {
    place('corn', 0); place('corn', 64); place('corn', 128);
  } else if (kind === 'fence' && roll < 0.35) {
    place('fence', 0); place('corn', 26);
  } else if (kind === 'hay' && roll < 0.4) {
    place('hay', 0); place('fence', 320);
  } else {
    place(kind, 0);
  }
}

export function burst(world, x, y, colour, count, spread, up) {
  for (let i = 0; i < count; i++) {
    const p = world.particles.find((it) => !it.active);
    if (!p) return;
    p.active = true;
    p.x = x; p.y = y;
    p.vx = (world.random() - 0.5) * spread;
    p.vy = -world.random() * up;
    p.maxLife = 0.45 + world.random() * 0.5;
    p.life = p.maxLife;
    p.size = 2.5 + world.random() * 4;
    p.colour = colour;
    p.gravity = 620;
  }
}

export function updateWorld(game, world, dt) {
  const t = game.turkey;
  const speed = scrollSpeed(world, game);
  game.distance += (speed * dt) / PX_PER_M;
  game.score += (speed * dt * 2) / PX_PER_M;

  const nextStage = stageFor(game.distance);
  game.scrollPx = game.distance * PX_PER_M;
  if (nextStage !== world.stageIndex) {
    world.stageIndex = nextStage;
    game.stageIndex = nextStage;
    game.stageBanner = 2.4;
    game.events.push('stage');
  }
  game.stageBanner = Math.max(0, game.stageBanner - dt);

  // Spawning: count down in pixels so spacing is fair at any speed.
  world.spawnIn -= speed * dt;
  if (world.spawnIn <= 0 && game.distance < GOAL_M - 30) {
    const stage = STAGES[world.stageIndex];
    spawnPattern(world, stage);
    world.spawnIn = stage.gapMin + world.random() * stage.gapVar;
  }

  t.hidden = false;
  t.inMud = false;
  const turkeyBox = { x: t.x - 26, w: 54, top: t.y + 8, h: TURKEY_H - 10 };

  for (const o of world.obstacles) {
    if (!o.active) continue;
    o.x -= (speed + o.vx) * dt;
    o.spin += dt * 9;
    if (o.kind === 'knife') {
      o.x += o.vx * dt;
      o.vy -= 760 * dt;
      o.y += o.vy * dt;
      if (o.y < 2 || o.x > VIEW_W + 80) o.active = false;
    }
    if (o.x < -240) { o.active = false; continue; }

    const overlapX = o.x < turkeyBox.x + turkeyBox.w && o.x + (o.w || 40) > turkeyBox.x;
    if (!overlapX) {
      // A hazard fully behind the turkey without a hit counts as a dodge.
      if (!o.passed && o.x + (o.w || 40) < turkeyBox.x && isHazard(o.kind)) {
        o.passed = true;
        game.dodges += 1;
        game.score += SCORE_DODGE;
        game.farmer.gap += GAP_PER_DODGE;
        if (game.dodges % 5 === 0) pushPopup(game, 'CLEAN RUN!', t.x - 40, 250, '#ffe9a8');
      }
      continue;
    }

    if (o.kind === 'corn' || o.kind === 'cranberry') {
      const pickupHeight = o.kind === 'corn' ? 96 : 60;
      if (t.y < pickupHeight + 46) {
        o.active = false;
        if (o.kind === 'corn') {
          game.corn += 1;
          game.score += SCORE_CORN;
          t.feathers = Math.min(100, t.feathers + 22);
          game.farmer.gap += GAP_PER_CORN;
          burst(world, o.x + 20, 470 - t.y, '#ffd94d', 7, 150, 190);
          game.events.push('corn');
        } else {
          game.score += SCORE_CRANBERRY;
          t.hearts = Math.min(3, t.hearts + 1);
          burst(world, o.x + 22, 500 - t.y, '#e5484d', 9, 170, 210);
          pushPopup(game, '+1 HEART', t.x - 30, 240, '#ff9d9d');
          game.events.push('cranberry');
        }
      }
      continue;
    }

    if (o.kind === 'hay') {
      o.rustle = 1;
      if (t.ducking && t.grounded) t.hidden = true;
      continue;
    }

    if (o.kind === 'mud') {
      if (t.grounded) {
        t.inMud = true;
        if (world.random() < dt * 14) burst(world, t.x + 20, 606, '#6e4a26', 2, 90, 120);
      }
      continue;
    }

    // Solid hazards and the thrown knife: a hit unless the turkey's feet
    // clear the obstacle's top (or, for the knife, it ducks underneath).
    if (o.kind === 'knife') {
      // The knife flies at standing-body height: duck under it or hop it.
      const bodyTop = t.ducking && t.grounded ? 38 : TURKEY_H;
      if (o.y > t.y - 8 && o.y < t.y + bodyTop + 8) {
        o.active = false;
        if (hitTurkey(game)) burst(world, t.x, 500 - t.y, '#f3f0e6', 10, 240, 260);
      }
      continue;
    }

    const clearance = o.kind === 'oven' ? o.h - 6 : o.h - 2;
    if (t.y < clearance) {
      o.active = false;
      if (hitTurkey(game)) {
        game.farmer.gap -= GAP_PER_STUMBLE * 0.4;
        burst(world, t.x + 10, 540 - t.y, '#f3f0e6', 12, 280, 300);
        pushPopup(game, 'OUCH!', t.x - 16, 250, '#ffb3a0');
      }
    }
  }

  for (const p of world.particles) {
    if (!p.active) continue;
    p.life -= dt;
    if (p.life <= 0) { p.active = false; continue; }
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  for (const o of world.obstacles) o.rustle = Math.max(0, o.rustle - dt * 2);

  if (game.distance >= GOAL_M && !world.finished) {
    world.finished = true;
    game.score += SCORE_ESCAPE_BONUS;
    game.events.push('escaped');
  }
  return world;
}

function isHazard(kind) {
  return kind === 'fence' || kind === 'pumpkin' || kind === 'oven' || kind === 'knifeStand';
}
