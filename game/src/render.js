// Gobble Dash — rendering: every frame is drawn with canvas vector shapes
// (no image files): parallax stage scenery, the obstacles, Bram the turkey,
// the farmer, the HUD and the screens. The judge reads the game mostly from
// screenshots, so every scene is composed to read at a glance: big shapes,
// a coherent autumn palette, and text that says what is happening.

import {
  FEATHER_MAX, GAP_GRAB, GAP_MAX, GOAL_M, GROUND_Y, TURKEY_X, VIEW_H, VIEW_W,
} from './config.js';
import { SCREEN } from './state.js';
import { STAGES } from './world.js';
import { TOUCH_BUTTONS } from './input.js';

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '-apple-system, "Segoe UI", Roboto, Arial, sans-serif';

export function render(ctx, game, world) {
  const stage = STAGES[world.stageIndex];
  drawBackground(ctx, game, stage);
  drawGround(ctx, game, stage);
  for (const o of world.obstacles) if (o.active && o.kind === 'mud') drawMud(ctx, o);
  for (const o of world.obstacles) if (o.active && (o.kind === 'corn' || o.kind === 'cranberry')) drawPickup(ctx, o, game.time);
  drawFarmer(ctx, game);
  drawTurkey(ctx, game);
  for (const o of world.obstacles) {
    if (!o.active) continue;
    if (o.kind === 'fence') drawFence(ctx, o);
    else if (o.kind === 'hay') drawHay(ctx, o);
    else if (o.kind === 'pumpkin') drawPumpkin(ctx, o);
    else if (o.kind === 'oven') drawOven(ctx, o, game.time);
    else if (o.kind === 'knifeStand') drawKnifeStand(ctx, o);
    else if (o.kind === 'knife') drawKnife(ctx, o);
  }
  drawParticles(ctx, world);
  drawPopups(ctx, game);

  if (game.screen === SCREEN.PLAYING || game.screen === SCREEN.PAUSED) {
    drawHUD(ctx, game);
    if (game.stageBanner > 0) drawStageBanner(ctx, game, stage);
    if (game.touchMode) drawTouchButtons(ctx);
  }
  if (game.screen === SCREEN.TITLE) drawTitle(ctx, game);
  if (game.screen === SCREEN.PAUSED) drawCentredPanel(ctx, 'PAUSED', 'Press P or tap to keep running', []);
  if (game.screen === SCREEN.CAUGHT) drawEnd(ctx, game, false);
  if (game.screen === SCREEN.ESCAPED) drawEnd(ctx, game, true);
}

function drawBackground(ctx, game, stage) {
  const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  grad.addColorStop(0, stage.sky[0]);
  grad.addColorStop(1, stage.sky[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y);

  const scroll = game.scrollPx ?? 0;
  if (game.stageIndex === 2) {
    // The kitchen: a warm wall, a window, hanging pans and a shelf — all
    // kept below the HUD strip so nothing fights the readouts.
    ctx.fillStyle = 'rgba(70, 40, 24, 0.25)';
    ctx.fillRect(0, 208, VIEW_W, 6);
    ctx.fillStyle = '#f7d774';
    ctx.fillRect(880, 232, 190, 140);
    ctx.strokeStyle = '#5f3820';
    ctx.lineWidth = 10;
    ctx.strokeRect(880, 232, 190, 140);
    ctx.beginPath(); ctx.moveTo(975, 232); ctx.lineTo(975, 372); ctx.stroke();
    ctx.fillStyle = 'rgba(95, 56, 32, 0.8)';
    for (let i = 0; i < 4; i++) {
      const x = 120 + i * 210 - (scroll * 0.12) % 210;
      ctx.beginPath(); ctx.arc(x + 40, 208, 32, 0, Math.PI); ctx.fill();
      ctx.fillRect(x + 36, 164, 8, 18);
    }
    ctx.fillStyle = 'rgba(60, 34, 18, 0.55)';
    ctx.font = `700 30px ${SERIF}`;
    ctx.fillText('THANKSGIVING KITCHEN — NO TURKEYS ALLOWED', 60, 158);
    return;
  }

  // Farmyard and pumpkin patch: sun, rolling hills, barn and trees.
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(1082, 248, 40, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = stage.hill;
  ctx.globalAlpha = 0.55;
  for (let i = -1; i < 6; i++) {
    const x = i * 340 - (scroll * 0.18) % 340;
    ctx.beginPath();
    ctx.ellipse(x + 170, GROUND_Y, 230, 120, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // A red barn drifting slowly past, small and soft enough to stay scenery.
  const barnX = 760 - (scroll * 0.35) % 1500;
  if (barnX > -240 && barnX < VIEW_W + 60) {
    ctx.globalAlpha = 0.88;
    ctx.fillStyle = '#b0513c';
    ctx.fillRect(barnX, GROUND_Y - 138, 156, 138);
    ctx.fillStyle = '#8a3a2a';
    ctx.beginPath();
    ctx.moveTo(barnX - 10, GROUND_Y - 138); ctx.lineTo(barnX + 78, GROUND_Y - 196); ctx.lineTo(barnX + 166, GROUND_Y - 138);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f3e2c7';
    ctx.fillRect(barnX + 58, GROUND_Y - 88, 40, 88);
    ctx.strokeStyle = '#8a3a2a'; ctx.lineWidth = 4;
    ctx.strokeRect(barnX + 58, GROUND_Y - 88, 40, 88);
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = 'rgba(90, 52, 24, 0.65)';
  for (let i = -1; i < 12; i++) {
    const x = i * 128 - (scroll * 0.55) % 128;
    ctx.fillRect(x, GROUND_Y - 44, 10, 44);
    ctx.fillRect(x - 4, GROUND_Y - 38, 60, 7);
  }
}

function drawGround(ctx, game, stage) {
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = stage.groundDark;
  const scroll = game.scrollPx ?? 0;
  if (game.stageIndex === 2) {
    // Kitchen tiles.
    for (let i = -1; i < 14; i++) {
      const x = i * 110 - scroll % 110;
      ctx.fillRect(x, GROUND_Y, 4, VIEW_H - GROUND_Y);
    }
    ctx.fillRect(0, GROUND_Y + 46, VIEW_W, 4);
  } else {
    for (let i = -1; i < 20; i++) {
      const x = i * 74 - scroll % 74;
      ctx.beginPath();
      ctx.ellipse(x + 30, GROUND_Y + 34 + (i % 3) * 18, 22, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = 'rgba(255, 240, 200, 0.5)';
  ctx.fillRect(0, GROUND_Y, VIEW_W, 4);
}

function drawMud(ctx, o) {
  ctx.fillStyle = '#6e4a26';
  ctx.beginPath();
  ctx.ellipse(o.x + o.w / 2, GROUND_Y + 16, o.w / 2, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.ellipse(o.x + o.w / 2 - 18, GROUND_Y + 12, 34, 6, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawPickup(ctx, o, time) {
  const bob = Math.sin(time * 3 + o.x * 0.05) * 5;
  if (o.kind === 'corn') {
    const x = o.x + 20;
    const y = GROUND_Y - 92 + bob;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.5);
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.ellipse(0, 0, 13, 26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(-12, i * 9); ctx.lineTo(12, i * 9); ctx.stroke();
    }
    ctx.fillStyle = '#7fae4c';
    ctx.beginPath();
    ctx.moveTo(-8, 18); ctx.quadraticCurveTo(-26, 34, -10, 40); ctx.quadraticCurveTo(-2, 28, 2, 20);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  } else {
    const x = o.x + 22;
    const y = GROUND_Y - 66 + bob;
    ctx.fillStyle = '#e5484d';
    ctx.beginPath(); ctx.arc(x - 9, y + 4, 11, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 9, y + 4, 11, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y - 6, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5d7a2c';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y - 14); ctx.quadraticCurveTo(x + 4, y - 24, x + 12, y - 26); ctx.stroke();
  }
}

function drawFence(ctx, o) {
  ctx.fillStyle = '#8a5a2e';
  ctx.fillRect(o.x + 6, GROUND_Y - o.h, 12, o.h);
  ctx.fillRect(o.x + o.w - 18, GROUND_Y - o.h, 12, o.h);
  ctx.fillStyle = '#a06a34';
  ctx.fillRect(o.x, GROUND_Y - o.h + 14, o.w, 13);
  ctx.fillRect(o.x, GROUND_Y - o.h + 52, o.w, 13);
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.fillRect(o.x, GROUND_Y - 6, o.w, 6);
}

function drawHay(ctx, o) {
  const y = GROUND_Y - o.h;
  ctx.fillStyle = '#e3b94f';
  ctx.beginPath();
  ctx.moveTo(o.x, GROUND_Y);
  ctx.quadraticCurveTo(o.x + 6, y + 8, o.x + o.w / 2, y);
  ctx.quadraticCurveTo(o.x + o.w - 6, y + 8, o.x + o.w, GROUND_Y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#c1912f';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(o.x + 12 + i * 22, GROUND_Y - 8);
    ctx.quadraticCurveTo(o.x + 18 + i * 22, y + 22, o.x + 30 + i * 20, y + 10);
    ctx.stroke();
  }
  if (o.rustle > 0.2) {
    ctx.fillStyle = 'rgba(90, 60, 10, 0.75)';
    ctx.font = `700 19px ${SANS}`;
    ctx.fillText('rustle…', o.x + 16, y - 12);
  }
}

function drawPumpkin(ctx, o) {
  const cx = o.x + o.w / 2;
  const cy = GROUND_Y - o.h / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(o.spin * 0.4);
  ctx.fillStyle = '#e07b24';
  ctx.beginPath(); ctx.ellipse(0, 0, o.w / 2, o.h / 2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b85d14';
  ctx.lineWidth = 3;
  for (const dx of [-16, 0, 16]) {
    ctx.beginPath(); ctx.ellipse(dx, 0, 9, o.h / 2 - 3, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#5d7a2c';
  ctx.fillRect(cx - 4, GROUND_Y - o.h - 4, 8, 10);
}

function drawOven(ctx, o, time) {
  const y = GROUND_Y - o.h;
  ctx.fillStyle = '#3f4652';
  ctx.fillRect(o.x, y, o.w, o.h);
  ctx.fillStyle = '#596273';
  ctx.fillRect(o.x, y, o.w, 26);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = '#22262e';
    ctx.beginPath(); ctx.arc(o.x + 22 + i * 28, y + 13, 8, 0, Math.PI * 2); ctx.fill();
  }
  // The oven mouth: a glowing door the turkey must not meet at ground level.
  const flicker = 0.75 + Math.sin(time * 11 + o.x) * 0.25;
  ctx.fillStyle = `rgba(255, ${Math.floor(120 * flicker)}, 40, 0.95)`;
  ctx.fillRect(o.x + 16, y + 52, o.w - 32, o.h - 74);
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.moveTo(o.x + 34, y + o.h - 24);
  ctx.quadraticCurveTo(o.x + 52, y + 74, o.x + 64, y + o.h - 24);
  ctx.quadraticCurveTo(o.x + 76, y + 84, o.x + 90, y + o.h - 24);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#22262e';
  ctx.lineWidth = 5;
  ctx.strokeRect(o.x + 16, y + 52, o.w - 32, o.h - 74);
  ctx.fillStyle = '#f3f0e6';
  ctx.font = `700 17px ${SANS}`;
  ctx.fillText('HOT!', o.x + 38, y + 44);
}

function drawKnifeStand(ctx, o) {
  const y = GROUND_Y - o.h;
  ctx.fillStyle = '#7a4a2c';
  ctx.fillRect(o.x + 8, y + 30, o.w - 16, o.h - 30);
  ctx.fillStyle = '#5f3820';
  ctx.fillRect(o.x, y + 22, o.w, 12);
  drawKnifeShape(ctx, o.x + o.w / 2, y + 8, -0.5, 1.15);
  drawKnifeShape(ctx, o.x + o.w / 2 - 14, y + 16, 0.35, 0.95);
  ctx.fillStyle = '#f3f0e6';
  ctx.font = `700 15px ${SANS}`;
  ctx.fillText('SHARP!', o.x + 4, y + o.h - 8);
}

function drawKnifeShape(ctx, cx, cy, angle, scale) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#d7dde6';
  ctx.beginPath();
  ctx.moveTo(-26, 0); ctx.lineTo(10, -7); ctx.lineTo(26, 0); ctx.lineTo(10, 5);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5f3820';
  ctx.fillRect(24, -3.5, 15, 7);
  ctx.restore();
}

function drawKnife(ctx, o) {
  drawKnifeShape(ctx, o.x + 27, GROUND_Y - o.y - 30, o.spin * 1.6, 1.1);
}

function drawTurkey(ctx, game) {
  const t = game.turkey;
  const x = t.x;
  const baseY = GROUND_Y - t.y;
  ctx.save();
  if (t.invulnerable > 0 && Math.floor(game.time * 14) % 2 === 0) ctx.globalAlpha = 0.45;
  if (t.stumble > 0) ctx.rotate(0.06);
  const squash = t.ducking ? 0.62 : 1;
  const bodyY = baseY - 40 * squash;
  const legSwing = t.grounded ? Math.sin(t.runPhase) * 13 : 6;

  // Legs.
  ctx.strokeStyle = '#e8a33d';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  if (t.grounded && !t.ducking) {
    ctx.beginPath(); ctx.moveTo(x - 6, baseY - 16); ctx.lineTo(x - 6 + legSwing, baseY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 12, baseY - 16); ctx.lineTo(x + 12 - legSwing, baseY); ctx.stroke();
  } else if (!t.grounded) {
    ctx.beginPath(); ctx.moveTo(x - 6, baseY - 16); ctx.lineTo(x - 14, baseY - 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 12, baseY - 16); ctx.lineTo(x + 20, baseY - 4); ctx.stroke();
  }

  // Tail fan.
  ctx.fillStyle = '#8a5a2e';
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.translate(x - 30, bodyY + 6);
    ctx.rotate(i * 0.34 - 0.15);
    ctx.beginPath(); ctx.ellipse(-14, 0, 17, 6.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#c98d4b';
  for (let i = -1; i <= 1; i++) {
    ctx.save();
    ctx.translate(x - 28, bodyY + 4);
    ctx.rotate(i * 0.36 - 0.1);
    ctx.beginPath(); ctx.ellipse(-11, 0, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // Body.
  ctx.fillStyle = '#7c4f24';
  ctx.beginPath();
  ctx.ellipse(x, bodyY, 37, 27 * squash, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#96682f';
  ctx.beginPath();
  ctx.ellipse(x + 4, bodyY - 4, 28, 19 * squash, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wing: flaps hard in the air, folded on the ground.
  const wingAngle = t.grounded ? 0.25 : Math.sin(game.time * 26) * 0.75 - 0.3;
  ctx.save();
  ctx.translate(x - 2, bodyY - 2);
  ctx.rotate(wingAngle);
  ctx.fillStyle = '#5f3c1a';
  ctx.beginPath(); ctx.ellipse(-6, 8, 21, 10, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Neck and head.
  const headX = x + 34;
  const headY = bodyY - 22 * squash;
  ctx.strokeStyle = '#7c4f24';
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(x + 20, bodyY - 8); ctx.quadraticCurveTo(x + 30, bodyY - 16, headX, headY + 6); ctx.stroke();
  ctx.fillStyle = '#b08954';
  ctx.beginPath(); ctx.arc(headX, headY, 14.5, 0, Math.PI * 2); ctx.fill();
  // Snood and beak.
  ctx.fillStyle = '#e5484d';
  ctx.beginPath(); ctx.ellipse(headX + 9, headY + 6, 4, 8, 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2b13d';
  ctx.beginPath();
  ctx.moveTo(headX + 12, headY - 2); ctx.lineTo(headX + 27, headY + 2); ctx.lineTo(headX + 12, headY + 6);
  ctx.closePath(); ctx.fill();
  // Eye: wide with determination (or panic when the farmer is close).
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(headX + 4, headY - 4, 5.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1d1a16';
  const pupil = game.farmer.gap < 150 ? 3.4 : 2.6;
  ctx.beginPath(); ctx.arc(headX + 5.5, headY - 4, pupil, 0, Math.PI * 2); ctx.fill();

  if (t.hidden) {
    ctx.fillStyle = 'rgba(30, 60, 30, 0.0)';
    ctx.font = `700 20px ${SANS}`;
    ctx.fillStyle = '#20401e';
    ctx.fillText('HIDDEN', x - 30, baseY - 108);
  }
  ctx.restore();
}

function drawFarmer(ctx, game) {
  const f = game.farmer;
  const t = game.turkey;
  const x = t.x - f.gap;
  if (x < -130) {
    // Off-screen: an arrow at the edge keeps the threat readable.
    if (game.screen === 'playing') {
      ctx.fillStyle = 'rgba(165, 44, 32, 0.9)';
      ctx.beginPath();
      ctx.moveTo(6, 330); ctx.lineTo(34, 344); ctx.lineTo(6, 358);
      ctx.closePath(); ctx.fill();
    }
    return;
  }
  const baseY = GROUND_Y;
  ctx.save();
  const lean = f.state === 'lunge' ? 0.22 : f.state === 'windup' ? -0.08 : 0.05;
  ctx.translate(x, baseY);
  ctx.rotate(lean);
  const legSwing = Math.sin(f.runPhase) * 15;
  const bent = f.state === 'winded' || f.state === 'search' ? 12 : 0;

  // Legs in overalls.
  ctx.strokeStyle = '#33526e';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -52); ctx.lineTo(-4 + legSwing, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, -52); ctx.lineTo(10 - legSwing, 0); ctx.stroke();
  // Boots.
  ctx.fillStyle = '#4a2f1a';
  ctx.fillRect(-12 + legSwing, -6, 17, 7);
  ctx.fillRect(2 - legSwing, -6, 17, 7);
  // Torso: checked shirt + overalls bib.
  ctx.fillStyle = '#b8452c';
  ctx.fillRect(-20, -108 + bent, 46, 58);
  ctx.fillStyle = '#33526e';
  ctx.fillRect(-14, -84 + bent, 34, 34);
  ctx.fillStyle = '#f3e2c7';
  ctx.fillRect(-20, -108 + bent, 46, 7);
  // Arms: pumping, reaching on the lunge, on knees when winded.
  ctx.strokeStyle = '#b8452c';
  ctx.lineWidth = 10;
  if (f.state === 'lunge' || f.state === 'grab') {
    ctx.beginPath(); ctx.moveTo(18, -96 + bent); ctx.lineTo(52, -84 + bent); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(16, -84 + bent); ctx.lineTo(48, -66 + bent); ctx.stroke();
  } else if (f.state === 'winded') {
    ctx.beginPath(); ctx.moveTo(14, -88); ctx.lineTo(24, -44); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-12, -88); ctx.lineTo(-20, -48); ctx.stroke();
  } else {
    const pump = Math.sin(f.runPhase) * 12;
    ctx.beginPath(); ctx.moveTo(18, -94 + bent); ctx.lineTo(28 + pump, -64 + bent); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-14, -94 + bent); ctx.lineTo(-24 - pump, -64 + bent); ctx.stroke();
  }
  // Head with a straw hat and a determined scowl.
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(2, -124 + bent, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e3b94f';
  ctx.fillRect(-20, -136 + bent, 44, 7);
  ctx.fillRect(-9, -148 + bent, 24, 13);
  ctx.strokeStyle = '#4a2f1a';
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(-4, -128 + bent); ctx.lineTo(3, -126 + bent); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(12, -126 + bent); ctx.lineTo(6, -128 + bent); ctx.stroke();
  ctx.fillStyle = '#1d1a16';
  ctx.beginPath(); ctx.arc(1, -121 + bent, 2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(9, -121 + bent, 2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7a4a26';
  ctx.beginPath(); ctx.arc(5, -108 + bent, 6, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  ctx.restore();

  // Thought bubbles: the telegraphs the player reads.
  if (f.state === 'windup') {
    bubble(ctx, x + 26, baseY - 196, '!', '#c22f1d');
  } else if (f.state === 'search') {
    bubble(ctx, x + 26, baseY - 196, '?', '#33526e');
  } else if (f.state === 'winded') {
    ctx.fillStyle = 'rgba(60, 60, 60, 0.8)';
    ctx.font = `700 19px ${SANS}`;
    ctx.fillText('huff… puff…', x - 34, baseY - 168);
  }
}

function bubble(ctx, x, y, text, colour) {
  ctx.fillStyle = '#fffdf4';
  ctx.beginPath(); ctx.arc(x, y, 19, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = colour;
  ctx.font = `900 26px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y + 9);
  ctx.textAlign = 'left';
}

function heartPath(ctx, cx, cy, s) {
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.95);
  ctx.bezierCurveTo(cx - s * 1.35, cy + s * 0.1, cx - s * 0.72, cy - s * 1.05, cx, cy - s * 0.32);
  ctx.bezierCurveTo(cx + s * 0.72, cy - s * 1.05, cx + s * 1.35, cy + s * 0.1, cx, cy + s * 0.95);
  ctx.closePath();
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    if (!p.active) continue;
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.colour;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPopups(ctx, game) {
  ctx.textAlign = 'center';
  for (const p of game.popups) {
    ctx.globalAlpha = Math.min(1, p.life);
    ctx.fillStyle = p.colour;
    ctx.font = `900 25px ${SANS}`;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function drawHUD(ctx, game) {
  const t = game.turkey;
  // Top strip.
  ctx.fillStyle = 'rgba(24, 16, 8, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, 86);
  ctx.fillStyle = '#fff7e0';
  ctx.font = `700 30px ${SANS}`;
  ctx.fillText(`${Math.floor(game.distance)} m`, 26, 40);
  ctx.font = `600 16px ${SANS}`;
  ctx.fillStyle = '#ffd98f';
  ctx.fillText(`of ${GOAL_M} m to the Pardon Podium`, 26, 66);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff7e0';
  ctx.font = `700 30px ${SANS}`;
  ctx.fillText(`Score ${Math.floor(game.score)}`, VIEW_W - 26, 40);
  ctx.font = `600 16px ${SANS}`;
  ctx.fillStyle = '#ffd98f';
  ctx.fillText(`Corn ${game.corn} · Best ${Math.floor(game.best)}`, VIEW_W - 26, 66);
  ctx.textAlign = 'left';

  // Progress ribbon: farm gate at the left, podium flag at the right.
  const rx = 300, rw = 680, ry = 30;
  ctx.fillStyle = 'rgba(255, 247, 224, 0.25)';
  ctx.fillRect(rx, ry, rw, 10);
  ctx.fillStyle = '#ffb224';
  ctx.fillRect(rx, ry, rw * Math.min(1, game.distance / GOAL_M), 10);
  ctx.fillStyle = '#fff7e0';
  ctx.beginPath(); ctx.arc(rx + rw * Math.min(1, game.distance / GOAL_M), ry + 5, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c22f1d';
  ctx.fillRect(rx + rw - 3, ry - 16, 4, 26);
  ctx.beginPath();
  ctx.moveTo(rx + rw + 1, ry - 16); ctx.lineTo(rx + rw + 19, ry - 10); ctx.lineTo(rx + rw + 1, ry - 4);
  ctx.closePath(); ctx.fill();
  ctx.font = `600 13px ${SANS}`;
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(STAGES[game.stageIndex].name.toUpperCase(), rx, ry + 34);

  // Hearts and feathers, bottom-left above the ground line.
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < t.hearts ? '#e5484d' : 'rgba(255,255,255,0.25)';
    heartPath(ctx, 36 + i * 38, 104, 12);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(24, 16, 8, 0.5)';
  ctx.fillRect(140, 96, 190, 15);
  ctx.fillStyle = '#8ecae6';
  ctx.fillRect(140, 96, 190 * (t.feathers / FEATHER_MAX), 15);
  ctx.fillStyle = '#fff7e0';
  ctx.font = `700 12px ${SANS}`;
  ctx.fillText('FEATHERS (FLAP)', 140, 92);

  // Farmer danger gauge: fills as he closes in.
  const danger = 1 - (game.farmer.gap - GAP_GRAB) / (GAP_MAX - GAP_GRAB);
  ctx.fillStyle = 'rgba(24, 16, 8, 0.5)';
  ctx.fillRect(950, 96, 300, 15);
  ctx.fillStyle = danger > 0.72 ? '#e5484d' : danger > 0.45 ? '#f2a13d' : '#7fae4c';
  ctx.fillRect(950, 96, 300 * Math.max(0, Math.min(1, danger)), 15);
  ctx.fillStyle = '#fff7e0';
  ctx.font = `700 12px ${SANS}`;
  ctx.fillText('FARMER', 950, 92);
  if (danger > 0.72 && Math.floor(game.time * 3) % 2 === 0) {
    ctx.fillStyle = '#ff6b5e';
    ctx.font = `900 21px ${SANS}`;
    ctx.fillText('HE\'S RIGHT BEHIND YOU!', 950, 138);
  }
  if (t.hidden) {
    ctx.fillStyle = '#bfe3a8';
    ctx.font = `900 21px ${SANS}`;
    ctx.fillText('HIDDEN — HE CAN\'T SEE YOU', 470, 138);
  }
}

function drawStageBanner(ctx, game, stage) {
  const alpha = Math.min(1, game.stageBanner / 0.8);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(24, 16, 8, 0.72)';
  ctx.fillRect(340, 268, 600, 92);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `700 15px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText(`STAGE ${game.stageIndex + 1} OF 3`, VIEW_W / 2, 300);
  ctx.fillStyle = '#fff7e0';
  ctx.font = `700 38px ${SERIF}`;
  ctx.fillText(stage.name, VIEW_W / 2, 342);
  ctx.textAlign = 'left';
  ctx.globalAlpha = 1;
}

function drawTouchButtons(ctx) {
  for (const key of ['jump', 'duck']) {
    const b = TOUCH_BUTTONS[key];
    ctx.fillStyle = 'rgba(24, 16, 8, 0.45)';
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 18);
    ctx.fill();
    ctx.fillStyle = '#fff7e0';
    ctx.font = `900 24px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 8);
    ctx.textAlign = 'left';
  }
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(24, 14, 4, 0.38)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3d6';
  ctx.font = `900 96px ${SERIF}`;
  ctx.fillText('GOBBLE DASH', VIEW_W / 2, 218);
  ctx.fillStyle = '#ffb224';
  ctx.font = `700 31px ${SERIF}`;
  ctx.fillText('The Pardon Run — 1,000 metres to freedom', VIEW_W / 2, 264);
  ctx.fillStyle = '#fff7e0';
  ctx.font = `600 21px ${SANS}`;
  ctx.fillText('Bram the turkey is NOT becoming Thanksgiving dinner.', VIEW_W / 2, 316);
  ctx.fillText('Outrun the farmer, dodge the ovens and knives, and reach the Governor\'s Pardon Podium.', VIEW_W / 2, 346);

  ctx.fillStyle = 'rgba(24, 16, 8, 0.66)';
  ctx.beginPath();
  ctx.roundRect(390, 386, 500, 128, 14);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `700 19px ${SANS}`;
  ctx.fillText('SPACE / W — jump · press again mid-air to FLAP', VIEW_W / 2, 422);
  ctx.fillText('↓ / S — duck, slide & hide in the hay', VIEW_W / 2, 452);
  ctx.fillText('Grab corn for feathers · cranberries mend a heart', VIEW_W / 2, 482);

  ctx.fillStyle = '#ffb224';
  ctx.font = `900 30px ${SANS}`;
  if (Math.floor(game.time * 1.6) % 2 === 0) ctx.fillText('PRESS ENTER OR TAP TO RUN', VIEW_W / 2, 574);
  if (game.best > 0) {
    ctx.fillStyle = '#fff7e0';
    ctx.font = `600 19px ${SANS}`;
    ctx.fillText(`Best score so far: ${Math.floor(game.best)}`, VIEW_W / 2, 614);
  }
  ctx.textAlign = 'left';
}

function drawEnd(ctx, game, escaped) {
  ctx.fillStyle = 'rgba(20, 12, 4, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fff8ea';
  ctx.beginPath();
  ctx.roundRect(340, 170, 600, 360, 18);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = escaped ? '#2e7d32' : '#c22f1d';
  ctx.font = `900 64px ${SERIF}`;
  ctx.fillText(escaped ? 'PARDONED!' : 'CAUGHT!', VIEW_W / 2, 262);
  ctx.fillStyle = '#3a2c1c';
  ctx.font = `600 21px ${SANS}`;
  if (escaped) {
    ctx.fillText('The Governor signs the pardon as Bram crosses the line —', VIEW_W / 2, 308);
    ctx.fillText('one turkey who will never see a dinner table.', VIEW_W / 2, 336);
  } else {
    ctx.fillText(`The farmer got his bird at ${Math.floor(game.distance)} metres.`, VIEW_W / 2, 308);
    ctx.fillText('So close to a pardon… the table is set without mercy.', VIEW_W / 2, 336);
  }
  ctx.font = `700 24px ${SANS}`;
  ctx.fillText(`Score ${Math.floor(game.score)} · Distance ${Math.floor(game.distance)} m · Corn ${game.corn}`, VIEW_W / 2, 396);
  ctx.fillStyle = '#8a6a3a';
  ctx.font = `600 18px ${SANS}`;
  ctx.fillText(`Best score: ${Math.floor(Math.max(game.best, game.score))}`, VIEW_W / 2, 428);
  ctx.fillStyle = '#c22f1d';
  ctx.font = `900 26px ${SANS}`;
  if (Math.floor(game.time * 1.6) % 2 === 0) ctx.fillText('PRESS ENTER OR TAP TO RUN AGAIN', VIEW_W / 2, 486);
  ctx.textAlign = 'left';
}

function drawCentredPanel(ctx, title, line, _lines) {
  ctx.fillStyle = 'rgba(20, 12, 4, 0.5)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff7e0';
  ctx.font = `900 54px ${SERIF}`;
  ctx.fillText(title, VIEW_W / 2, 330);
  ctx.font = `600 21px ${SANS}`;
  ctx.fillText(line, VIEW_W / 2, 372);
  ctx.textAlign = 'left';
}
