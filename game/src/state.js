// Gobble Dash — the run's state: one plain object every module reads and
// writes, plus its construction and reset. Screens form a small state
// machine: title -> playing <-> paused -> caught | escaped -> title again.

import {
  FEATHER_MAX, GAP_START, START_HEARTS, TURKEY_X,
} from './config.js';

export const SCREEN = {
  TITLE: 'title',
  PLAYING: 'playing',
  PAUSED: 'paused',
  CAUGHT: 'caught',
  ESCAPED: 'escaped',
};

export function createTurkey() {
  return {
    x: TURKEY_X,
    y: 0, // height above the ground, px (0 = standing on the ground)
    vy: 0,
    grounded: true,
    ducking: false,
    hidden: false,
    inMud: false,
    coyote: 0,
    buffer: 0,
    jumpHeld: false,
    jumpCutDone: true,
    flapsUsed: 0,
    runPhase: 0,
    stumble: 0,
    invulnerable: 0,
    feathers: FEATHER_MAX,
    hearts: START_HEARTS,
  };
}

export function createFarmer() {
  return {
    state: 'chase', // chase | windup | lunge | winded | search | grab
    gap: GAP_START,
    stateTime: 0,
    perceiveTime: 0,
    lungeCooldown: 3.2,
    throwCooldown: 4.5,
    seesTurkey: true,
    runPhase: 0,
    grabDone: false,
  };
}

export function createGame() {
  return {
    screen: SCREEN.TITLE,
    time: 0,
    scrollPx: 0,
    distance: 0,
    score: 0,
    corn: 0,
    dodges: 0,
    cleanTime: 0,
    best: 0,
    stageIndex: 0,
    stageBanner: 0,
    turkey: createTurkey(),
    farmer: createFarmer(),
    events: [],
    popups: [],
    muted: false,
    touchMode: false,
    ended: null,
  };
}

export function resetRun(game) {
  game.distance = 0;
  game.scrollPx = 0;
  game.score = 0;
  game.corn = 0;
  game.dodges = 0;
  game.cleanTime = 0;
  game.stageIndex = 0;
  game.stageBanner = 2.4;
  game.turkey = createTurkey();
  game.farmer = createFarmer();
  game.events.length = 0;
  game.popups.length = 0;
  game.ended = null;
}

export function setScreen(game, screen) {
  game.screen = screen;
  if (screen === SCREEN.CAUGHT) game.ended = 'caught';
  if (screen === SCREEN.ESCAPED) game.ended = 'escaped';
}

export function pushPopup(game, text, x, y, colour) {
  game.popups.push({ text, x, y, colour, life: 1.1 });
  if (game.popups.length > 6) game.popups.shift();
}
