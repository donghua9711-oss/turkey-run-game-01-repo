// Gobble Dash — the shell: canvas setup, the fixed-timestep loop, wiring
// input actions to screens, and translating the modules' event queue into
// sound and end-of-run transitions. The simulation modules never touch the
// DOM; everything browser-shaped lives here and in input/render.

import { SCREEN, createGame, resetRun, setScreen, pushPopup } from './state.js';
import { createWorld, updateWorld, burst } from './world.js';
import { updateTurkey } from './physics.js';
import { updateFarmer } from './farmer.js';
import { render, UI_BUTTONS } from './render.js';
import { createInput } from './input.js';
import { ensureAudio, setMuted, sfx } from './audio.js';
import { parseShot, stageScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const game = createGame();
try {
  game.best = Number(window.localStorage.getItem('gobbleDashBest') || 0) || 0;
} catch {
  game.best = 0;
}
const shot = parseShot();
const world = createWorld(shot ? shot.seed * 7919 + 13 : (Date.now() % 100000) + 1);
if (shot) stageScene(game, world, shot.name);

function saveBest() {
  if (game.score > game.best) {
    game.best = Math.floor(game.score);
    try {
      window.localStorage.setItem('gobbleDashBest', String(game.best));
    } catch { /* private mode: the best score simply lasts the session */ }
  }
}

function startRun() {
  resetRun(game);
  world.obstacles.forEach((o) => { o.active = false; });
  world.particles.forEach((p) => { p.active = false; });
  world.finished = false;
  world.stageIndex = 0;
  world.spawnIn = 620;
  setScreen(game, SCREEN.PLAYING);
  sfx.gobble();
  announce('Run started. Reach the Pardon Podium at 1000 metres.');
}

function endRun(escaped) {
  saveBest();
  if (escaped) {
    setScreen(game, SCREEN.ESCAPED);
    sfx.escaped();
    announce('Pardoned! Bram escaped Thanksgiving.');
  } else {
    setScreen(game, SCREEN.CAUGHT);
    sfx.caught();
    announce('Caught! The farmer got his bird.');
  }
}

function insideRect(p, r) {
  return p && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

const actions = {
  press(kind, point) {
    if (kind === 'gesture') {
      ensureAudio(game);
      return;
    }
    ensureAudio(game);
    if (kind === 'mute') {
      setMuted(game, !game.muted);
      return;
    }
    if (kind === 'pause') {
      if (game.screen === SCREEN.PLAYING) setScreen(game, SCREEN.PAUSED);
      else if (game.screen === SCREEN.PAUSED) setScreen(game, SCREEN.PLAYING);
      return;
    }
    if (kind === 'tap' && point) {
      // The drawn buttons are real buttons: a tap on one is unambiguous.
      if (game.screen === SCREEN.TITLE && insideRect(point, UI_BUTTONS.start)) { startRun(); return; }
      if ((game.screen === SCREEN.CAUGHT || game.screen === SCREEN.ESCAPED) && insideRect(point, UI_BUTTONS.again)) { startRun(); return; }
      if (game.screen === SCREEN.PAUSED && insideRect(point, UI_BUTTONS.resume)) { setScreen(game, SCREEN.PLAYING); return; }
    }
    if (kind === 'start' || kind === 'jump' || kind === 'tap') {
      if (game.screen === SCREEN.TITLE) startRun();
      else if (game.screen === SCREEN.CAUGHT || game.screen === SCREEN.ESCAPED) startRun();
      else if (game.screen === SCREEN.PAUSED && kind !== 'jump') setScreen(game, SCREEN.PLAYING);
    }
  },
};
const input = createInput(canvas, game, actions);

function announce(text) {
  if (status) status.textContent = text;
}

function handleEvents() {
  for (const e of game.events) {
    switch (e) {
      case 'jump': sfx.jump(); break;
      case 'flap':
        sfx.flap();
        burst(world, game.turkey.x - 16, 560 - game.turkey.y, '#f3f0e6', 6, 130, 60);
        break;
      case 'land':
        sfx.land();
        burst(world, game.turkey.x - 6, 616, '#d9c9a8', game.turkey.landImpact > 800 ? 7 : 3, 150, 60);
        break;
      case 'dive': sfx.dive(); break;
      case 'cleaverwarn': sfx.warn(); break;
      case 'cleaverfall': sfx.cleaverfall(); break;
      case 'hit':
        sfx.hit();
        game.shake = 0.55;
        game.hitStop = 0.05;
        pushPopup(game, 'OUCH!', game.turkey.x - 16, 250, '#ffb3a0');
        break;
      case 'wriggle':
        pushPopup(game, 'WRIGGLED FREE!', game.turkey.x - 60, 210, '#ffe9a8');
        break;
      case 'corn': sfx.corn(); break;
      case 'cranberry': sfx.cranberry(); break;
      case 'windup': sfx.windup(); break;
      case 'throw': sfx.throwKnife(); break;
      case 'winded': sfx.winded(); break;
      case 'spotted':
        sfx.spotted();
        pushPopup(game, 'SPOTTED!', game.turkey.x - 30, 210, '#ff9d8a');
        break;
      case 'stage': sfx.stage(); break;
      case 'escaped': endRun(true); break;
      case 'grab': endRun(false); break;
      default: break;
    }
  }
  game.events.length = 0;
}

const STEP = 1 / 120;
let accumulator = 0;
let lastQuarter = 0;
let lastStamp = performance.now();

function tick(dt) {
  game.time += dt;
  if (game.screen === SCREEN.TITLE) {
    // A gentle idle: the world drifts and the turkey trots in place,
    // flanking the title card (Bram right, the farmer left).
    game.turkey.x = 1085;
    game.farmer.gap = 905;
    game.scrollPx = (game.scrollPx || 0) + 42 * dt;
    game.turkey.runPhase += dt * 9;
    game.farmer.runPhase += dt * 9;
    return;
  }
  if (game.screen !== SCREEN.PLAYING) return;

  // Hit-stop: a hard hit freezes the simulation for a beat (render-only
  // juice — input and timers resume exactly where they left off).
  if (game.hitStop > 0) {
    game.hitStop -= dt;
    game.shake = Math.max(0, game.shake - dt * 1.4);
    return;
  }
  game.shake = Math.max(0, game.shake - dt * 1.5);

  const cmd = input.read();
  if (game.startTimer > 0) {
    // "On your marks…": the turkey may hop in place, the world waits.
    game.startTimer -= dt;
    updateTurkey(game, dt, cmd);
    handleEvents();
    return;
  }
  updateTurkey(game, dt, cmd);
  updateWorld(game, world, dt);
  updateFarmer(game, dt, world);
  handleEvents();

  for (const p of game.popups) {
    p.life -= dt;
    p.y -= 34 * dt;
  }
  game.popups = game.popups.filter((p) => p.life > 0);

  if (game.turkey.hearts <= 0 && game.screen === SCREEN.PLAYING) endRun(false);
  const quarter = Math.floor(game.distance / 250);
  if (quarter !== lastQuarter) {
    lastQuarter = quarter;
    if (game.distance > 10) {
      announce(`${Math.floor(game.distance)} metres. The farmer is ${Math.round(game.farmer.gap)} pixels behind.`);
    }
  }
}

function frame(now) {
  let elapsed = (now - lastStamp) / 1000;
  lastStamp = now;
  if (elapsed > 0.12) elapsed = 0.12;
  accumulator += elapsed;
  if (!shot) {
    while (accumulator >= STEP) {
      tick(STEP);
      accumulator -= STEP;
    }
  }
  render(ctx, game, world);
  requestAnimationFrame(frame);
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  canvas.style.width = `${Math.floor(1280 * scale)}px`;
  canvas.style.height = `${Math.floor(720 * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();
requestAnimationFrame(frame);
