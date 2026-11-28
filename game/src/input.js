// Gobble Dash — input: keyboard, mouse and touch folded into one command
// object the physics reads each tick: { jumpPressed, jumpHeld, duckHeld },
// plus a small queue of one-shot actions (start, pause, mute) for the shell.
// Touch players get two big on-screen buttons (drawn by the renderer);
// their hit areas are defined here so both sides agree on the geometry.

export const TOUCH_BUTTONS = {
  jump: { x: 1090, y: 556, w: 160, h: 128, label: 'JUMP' },
  duck: { x: 30, y: 556, w: 160, h: 128, label: 'DUCK' },
};

export function createInput(canvas, game, actions) {
  const cmd = { jumpPressed: false, jumpHeld: false, duckHeld: false };
  const held = { jump: false, duck: false };
  let jumpQueued = false;

  const queueJump = () => { jumpQueued = true; held.jump = true; };
  const releaseJump = () => { held.jump = false; };

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    ensureGesture();
    switch (e.code) {
      case 'Space':
      case 'ArrowUp':
      case 'KeyW':
        queueJump();
        actions.press('jump');
        e.preventDefault();
        break;
      case 'ArrowDown':
      case 'KeyS':
        held.duck = true;
        e.preventDefault();
        break;
      case 'Enter':
        actions.press('start');
        break;
      case 'KeyP':
      case 'Escape':
        actions.press('pause');
        break;
      case 'KeyM':
        actions.press('mute');
        break;
      default:
        break;
    }
  });
  window.addEventListener('keyup', (e) => {
    switch (e.code) {
      case 'Space':
      case 'ArrowUp':
      case 'KeyW':
        releaseJump();
        break;
      case 'ArrowDown':
      case 'KeyS':
        held.duck = false;
        break;
      default:
        break;
    }
  });

  let audioReady = false;
  function ensureGesture() {
    if (!audioReady) {
      audioReady = true;
      actions.press('gesture');
    }
  }

  const toGamePoint = (clientX, clientY) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * 1280,
      y: ((clientY - rect.top) / rect.height) * 720,
    };
  };

  const pointers = new Map();
  canvas.addEventListener('pointerdown', (e) => {
    ensureGesture();
    game.touchMode = game.touchMode || e.pointerType === 'touch';
    const p = toGamePoint(e.clientX, e.clientY);
    pointers.set(e.pointerId, p);
    if (game.screen === 'playing' && game.touchMode) {
      if (inside(p, TOUCH_BUTTONS.jump)) { queueJump(); return; }
      if (inside(p, TOUCH_BUTTONS.duck)) { held.duck = true; return; }
    }
    actions.press('tap', p);
    if (game.screen === 'playing') queueJump();
  });
  const endPointer = (e) => {
    const p = pointers.get(e.pointerId);
    pointers.delete(e.pointerId);
    if (!p) return;
    if (inside(p, TOUCH_BUTTONS.jump)) releaseJump();
    if (inside(p, TOUCH_BUTTONS.duck)) held.duck = false;
  };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  return {
    // Called once per tick by the shell; jumpPressed is an edge that the
    // physics consumes through its own buffer, so it is reported once.
    read() {
      cmd.jumpPressed = jumpQueued;
      jumpQueued = false;
      cmd.jumpHeld = held.jump;
      cmd.duckHeld = held.duck;
      return cmd;
    },
  };
}

function inside(p, r) {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}
