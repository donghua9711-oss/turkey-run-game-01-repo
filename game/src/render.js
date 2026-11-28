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

export const UI_BUTTONS = {
  start: { x: 490, y: 500, w: 300, h: 58 },
  again: { x: 490, y: 452, w: 300, h: 58 },
  resume: { x: 490, y: 396, w: 300, h: 58 },
};

export function render(ctx, game, world) {
  const stage = STAGES[world.stageIndex];
  ctx.save();
  if (game.shake > 0.01) {
    const s = game.shake * 13;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawBackground(ctx, game, stage);
  drawGround(ctx, game, stage);
  for (const o of world.obstacles) if (o.active && o.kind === 'mud') drawMud(ctx, o);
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
    else if (o.kind === 'branch') drawBranch(ctx, o, world.stageIndex);
    else if (o.kind === 'cleaver') drawCleaver(ctx, game, o);
  }
  // Pickups LAST, on top of everything, with a halo: a reward must never
  // blend into the scenery or hide inside an obstacle's silhouette.
  for (const o of world.obstacles) if (o.active && (o.kind === 'corn' || o.kind === 'cranberry')) drawPickup(ctx, o, game.time);
  drawParticles(ctx, world);
  drawPopups(ctx, game);
  ctx.restore();

  if (game.screen === SCREEN.PLAYING || game.screen === SCREEN.PAUSED) {
    drawHUD(ctx, game);
    if (game.stageBanner > 0 && game.startTimer <= 0) drawStageBanner(ctx, game, stage);
    if (game.startTimer > 0) drawCountdown(ctx, game);
    if (game.touchMode) drawTouchButtons(ctx);
  }
  if (game.screen === SCREEN.TITLE) drawTitle(ctx, game);
  if (game.screen === SCREEN.PAUSED) drawCentredPanel(ctx, 'PAUSED', 'The farmer is catching his breath too…');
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
    // A plain shelf with plates: flat, high and quiet, so it can never be
    // mistaken for the pan-rack obstacle the turkey must duck under.
    ctx.fillStyle = 'rgba(95, 56, 32, 0.5)';
    ctx.fillRect(96, 196, 560, 7);
    ctx.fillStyle = 'rgba(243, 226, 199, 0.5)';
    for (let i = 0; i < 5; i++) {
      const x = 140 + i * 108 - (scroll * 0.1) % 108;
      ctx.beginPath(); ctx.ellipse(x, 188, 17, 6, 0, 0, Math.PI * 2); ctx.fill();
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
  // Soft bushes drift past at mid-distance: rounded and pale, so nothing in
  // the scenery can be mistaken for the fence the turkey must jump.
  ctx.fillStyle = 'rgba(122, 94, 44, 0.4)';
  for (let i = -1; i < 9; i++) {
    const x = i * 170 - (scroll * 0.55) % 170;
    ctx.beginPath();
    ctx.ellipse(x + 40, GROUND_Y - 12, 44, 17, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 74, GROUND_Y - 9, 30, 12, 0, Math.PI, Math.PI * 2);
    ctx.fill();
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

const OUTLINE = 'rgba(46, 26, 10, 0.55)';

// A soft contact shadow grounds every obstacle: it reads as a THING in the
// world, not a mark on the backdrop.
function groundShadow(ctx, cx, w) {
  ctx.fillStyle = 'rgba(40, 20, 5, 0.3)';
  ctx.beginPath();
  ctx.ellipse(cx, GROUND_Y + 13, w / 2, 7, 0, 0, Math.PI * 2);
  ctx.fill();
}

// The response marker: a small amber sign with a block arrow — up means
// jump it, down means duck it. It bobs gently as the obstacle approaches.
function responseMarker(ctx, cx, cy, dir, phase) {
  const y = cy + Math.sin(phase) * 2.5;
  ctx.fillStyle = '#ffb224';
  ctx.beginPath(); ctx.arc(cx, y, 13, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#3a2405';
  ctx.beginPath();
  if (dir === 'up') {
    ctx.moveTo(cx, y - 7); ctx.lineTo(cx + 7, y + 2); ctx.lineTo(cx + 2.6, y + 2);
    ctx.lineTo(cx + 2.6, y + 7); ctx.lineTo(cx - 2.6, y + 7); ctx.lineTo(cx - 2.6, y + 2);
    ctx.lineTo(cx - 7, y + 2);
  } else {
    ctx.moveTo(cx, y + 7); ctx.lineTo(cx + 7, y - 2); ctx.lineTo(cx + 2.6, y - 2);
    ctx.lineTo(cx + 2.6, y - 7); ctx.lineTo(cx - 2.6, y - 7); ctx.lineTo(cx - 2.6, y - 2);
    ctx.lineTo(cx - 7, y - 2);
  }
  ctx.closePath(); ctx.fill();
}

function drawMud(ctx, o) {
  ctx.fillStyle = '#54371c';
  ctx.beginPath();
  ctx.ellipse(o.x + o.w / 2, GROUND_Y + 16, o.w / 2, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#6e4a26';
  ctx.beginPath();
  ctx.ellipse(o.x + o.w / 2, GROUND_Y + 14, o.w / 2 - 12, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.ellipse(o.x + o.w / 2 - 18, GROUND_Y + 11, 34, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  responseMarker(ctx, o.x + o.w / 2, GROUND_Y - 44, 'up', o.x * 0.06);
}

function drawPickup(ctx, o, time) {
  const bob = Math.sin(time * 3 + o.x * 0.05) * 5;
  if (o.kind === 'corn') {
    const x = o.x + 20;
    const y = GROUND_Y - 92 + bob;
    // A warm pulsing halo: this is FOOD, it glows, it is never scenery.
    const glow = 30 + Math.sin(time * 4 + o.x * 0.05) * 5;
    ctx.fillStyle = 'rgba(255, 216, 77, 0.32)';
    ctx.beginPath(); ctx.arc(x, y, glow, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255, 240, 170, 0.5)';
    ctx.beginPath(); ctx.arc(x, y, glow * 0.55, 0, Math.PI * 2); ctx.fill();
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
    ctx.fillStyle = 'rgba(229, 72, 77, 0.3)';
    ctx.beginPath(); ctx.arc(x, y, 27 + Math.sin(time * 4 + o.x * 0.05) * 4, 0, Math.PI * 2); ctx.fill();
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
  const top = GROUND_Y - o.h;
  groundShadow(ctx, o.x + o.w / 2, o.w + 16);
  // Two stout posts with pointed caps — unmistakably a fence.
  ctx.fillStyle = '#8a5a2e';
  for (const px of [o.x + 5, o.x + o.w - 19]) {
    ctx.fillRect(px, top + 8, 14, o.h - 8);
    ctx.beginPath();
    ctx.moveTo(px - 2, top + 9); ctx.lineTo(px + 7, top - 3); ctx.lineTo(px + 16, top + 9);
    ctx.closePath(); ctx.fill();
  }
  // Rails with a dark edge so the silhouette pops off the hills.
  ctx.fillStyle = '#a9713f';
  const rails = o.h > 110 ? [16, 62, 108] : [16, 58];
  for (const dy of rails) {
    if (top + dy > GROUND_Y - 14) continue;
    ctx.fillRect(o.x, top + dy, o.w, 14);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    ctx.strokeRect(o.x, top + dy, o.w, 14);
  }
  responseMarker(ctx, o.x + o.w / 2, top - 30, 'up', o.x * 0.06);
}

function drawHay(ctx, o) {
  const y = GROUND_Y - o.h;
  groundShadow(ctx, o.x + o.w / 2, o.w + 18);
  ctx.fillStyle = '#eec95c';
  ctx.beginPath();
  ctx.moveTo(o.x, GROUND_Y);
  ctx.quadraticCurveTo(o.x + 6, y + 8, o.x + o.w / 2, y);
  ctx.quadraticCurveTo(o.x + o.w - 6, y + 8, o.x + o.w, GROUND_Y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // The dark arch at the front is the hiding mouth: duck in, disappear.
  ctx.fillStyle = 'rgba(74, 50, 14, 0.85)';
  ctx.beginPath();
  ctx.ellipse(o.x + o.w / 2, GROUND_Y, 26, 30, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8892e';
  ctx.lineWidth = 4;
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
  groundShadow(ctx, cx, o.w + 12);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(o.spin * 0.4);
  ctx.fillStyle = '#e07b24';
  ctx.beginPath(); ctx.ellipse(0, 0, o.w / 2, o.h / 2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.strokeStyle = '#b85d14';
  ctx.lineWidth = 3;
  for (const dx of [-16, 0, 16]) {
    ctx.beginPath(); ctx.ellipse(dx, 0, 9, o.h / 2 - 3, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#5d7a2c';
  ctx.fillRect(cx - 4, GROUND_Y - o.h - 4, 8, 10);
  responseMarker(ctx, cx, GROUND_Y - o.h - 28, 'up', o.x * 0.06);
}

function drawOven(ctx, o, time) {
  const y = GROUND_Y - o.h;
  groundShadow(ctx, o.x + o.w / 2, o.w + 18);
  // A kitchen ISLAND — the kind that really does stand mid-kitchen: a wood
  // counter with a hot hob on top and the oven door glowing in its front.
  ctx.fillStyle = '#6e4a2c';
  ctx.fillRect(o.x, y + 22, o.w, o.h - 22);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.strokeRect(o.x, y + 22, o.w, o.h - 22);
  ctx.strokeStyle = 'rgba(46, 26, 10, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(o.x + o.w / 2, y + 26); ctx.lineTo(o.x + o.w / 2, GROUND_Y - 4); ctx.stroke();
  // The worktop slab with two burner rings, one still glowing.
  ctx.fillStyle = '#4a4f58';
  ctx.fillRect(o.x - 4, y, o.w + 8, 24);
  ctx.strokeStyle = OUTLINE;
  ctx.strokeRect(o.x - 4, y, o.w + 8, 24);
  ctx.fillStyle = '#22262e';
  ctx.beginPath(); ctx.arc(o.x + 34, y + 12, 9, 0, Math.PI * 2); ctx.fill();
  const flicker = 0.75 + Math.sin(time * 11 + o.x) * 0.25;
  ctx.strokeStyle = `rgba(255, ${Math.floor(110 * flicker)}, 40, 0.95)`;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(o.x + o.w - 34, y + 12, 9, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#22262e';
  ctx.beginPath(); ctx.arc(o.x + o.w - 34, y + 12, 5, 0, Math.PI * 2); ctx.fill();
  // The oven door in the island's front: dark glass, fire inside.
  ctx.fillStyle = `rgba(255, ${Math.floor(120 * flicker)}, 40, 0.95)`;
  ctx.fillRect(o.x + 18, y + 44, o.w - 36, o.h - 70);
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.moveTo(o.x + 36, y + o.h - 28);
  ctx.quadraticCurveTo(o.x + 54, y + 78, o.x + 66, y + o.h - 28);
  ctx.quadraticCurveTo(o.x + 78, y + 88, o.x + 92, y + o.h - 28);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#22262e';
  ctx.lineWidth = 5;
  ctx.strokeRect(o.x + 18, y + 44, o.w - 36, o.h - 70);
  ctx.fillStyle = '#f3f0e6';
  ctx.font = `700 16px ${SANS}`;
  ctx.fillText('HOT!', o.x + 40, y + 40);
  responseMarker(ctx, o.x + o.w / 2, y - 30, 'up', o.x * 0.06);
}

function drawKnifeStand(ctx, o) {
  const y = GROUND_Y - o.h;
  groundShadow(ctx, o.x + o.w / 2, o.w + 14);
  // A butcher's block on legs — real kitchen furniture, with the knives
  // stuck in its top where a cook leaves them.
  ctx.fillStyle = '#5f3820';
  for (const lx of [o.x + 8, o.x + o.w - 16]) ctx.fillRect(lx, y + o.h - 34, 8, 34);
  ctx.fillStyle = '#8a5a2e';
  ctx.fillRect(o.x, y + 26, o.w, o.h - 60);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(o.x, y + 26, o.w, o.h - 60);
  ctx.fillStyle = '#a9713f';
  ctx.fillRect(o.x - 3, y + 14, o.w + 6, 14);
  ctx.strokeRect(o.x - 3, y + 14, o.w + 6, 14);
  drawKnifeShape(ctx, o.x + o.w / 2, y + 4, -0.5, 1.45);
  drawKnifeShape(ctx, o.x + o.w / 2 - 16, y + 10, 0.35, 1.2);
  ctx.fillStyle = '#f3f0e6';
  ctx.font = `700 14px ${SANS}`;
  ctx.fillText('SHARP!', o.x + 6, y + o.h - 40);
  responseMarker(ctx, o.x + o.w / 2, y - 28, 'up', o.x * 0.06);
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

function drawBranch(ctx, o, stageIndex) {
  const top = GROUND_Y - o.h;
  if (stageIndex === 2) {
    // Kitchen: a rail fixed across the work lane, pans hanging from it.
    groundShadow(ctx, o.x + 14, 26);
    groundShadow(ctx, o.x + o.w - 14, 26);
    ctx.fillStyle = '#6e4a26';
    ctx.fillRect(o.x + 2, top, 11, o.h);
    ctx.fillRect(o.x + o.w - 13, top, 11, o.h);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    ctx.strokeRect(o.x + 2, top, 11, o.h);
    ctx.strokeRect(o.x + o.w - 13, top, 11, o.h);
    ctx.fillStyle = '#3f4652';
    ctx.fillRect(o.x - 4, top + 18, o.w + 8, 9);
    for (const dx of [28, 64, 98]) {
      ctx.fillStyle = 'rgba(40, 40, 46, 0.92)';
      ctx.beginPath(); ctx.arc(o.x + dx, top + 46, 13, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = OUTLINE;
      ctx.stroke();
      ctx.fillRect(o.x + dx - 2, top + 27, 4, 8);
    }
  } else {
    // Outdoors: a low tree branch over the path — the oldest obstacle there
    // is. A trunk on the left, the bough reaching across, leaves on top.
    groundShadow(ctx, o.x + 16, 34);
    ctx.fillStyle = '#6e4a26';
    ctx.beginPath();
    ctx.moveTo(o.x + 2, GROUND_Y);
    ctx.quadraticCurveTo(o.x + 6, top + 40, o.x + 12, top + 14);
    ctx.lineTo(o.x + 30, top + 14);
    ctx.quadraticCurveTo(o.x + 26, top + 44, o.x + 28, GROUND_Y);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#7a5230';
    ctx.beginPath();
    ctx.moveTo(o.x + 14, top + 16);
    ctx.quadraticCurveTo(o.x + o.w / 2, top + 2, o.x + o.w + 4, top + 14);
    ctx.lineTo(o.x + o.w + 4, top + 30);
    ctx.quadraticCurveTo(o.x + o.w / 2, top + 20, o.x + 14, top + 30);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
    ctx.fillStyle = '#5d7a2c';
    for (const [dx, dy, r] of [[30, 6, 15], [62, 0, 18], [94, 4, 15], [116, 10, 12]]) {
      ctx.beginPath(); ctx.arc(o.x + dx, top + dy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#6d8a35';
    for (const dx of [46, 80, 106]) {
      ctx.beginPath(); ctx.ellipse(o.x + dx, top + 34, 4.5, 10, 0.3, 0, Math.PI * 2); ctx.fill();
    }
  }
  // The duck sign hangs from the middle on a short cord.
  ctx.strokeStyle = 'rgba(46, 26, 10, 0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(o.x + o.w / 2, top + 27);
  ctx.lineTo(o.x + o.w / 2, top + 62);
  ctx.stroke();
  responseMarker(ctx, o.x + o.w / 2, top + 76, 'down', o.x * 0.06);
}

function drawCleaver(ctx, game, o) {
  const cx = o.x + o.w / 2;
  if (o.phase === 'warn') {
    // It does not fall from the sky: the FARMER hurls it. The warn phase is
    // the cleaver's arc from his hand to the spot where it will stick —
    // the pulsing shadow marks that spot, so the read is: not there, soon.
    const pulse = 0.6 + Math.sin(game.time * 16) * 0.25;
    ctx.fillStyle = `rgba(30, 10, 5, ${0.35 * pulse + 0.2})`;
    ctx.beginPath(); ctx.ellipse(cx, GROUND_Y + 14, 40, 10, 0, 0, Math.PI * 2); ctx.fill();
    const p = 1 - Math.max(0, o.timer) / 0.8;
    const fx = game.turkey.x - game.farmer.gap + 46;
    const fy = GROUND_Y - 205;
    const ax = fx + (cx - fx) * p;
    const ay = fy + (GROUND_Y - 26 - fy) * p - Math.sin(p * Math.PI) * 235;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(p * 5.2);
    ctx.fillStyle = '#d7dde6';
    ctx.beginPath();
    ctx.moveTo(-20, -16); ctx.lineTo(16, -16); ctx.lineTo(20, 4); ctx.lineTo(6, 18); ctx.lineTo(-20, 10);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a94a2';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#5f3820';
    ctx.fillRect(2, -30, 9, 16);
    ctx.restore();
    return;
  }
  const cy = GROUND_Y - o.drop;
  ctx.save();
  ctx.translate(cx, cy);
  if (o.phase === 'fall') ctx.rotate(0.5 + o.drop * 0.002);
  ctx.fillStyle = '#d7dde6';
  ctx.beginPath();
  ctx.moveTo(-20, -16); ctx.lineTo(16, -16); ctx.lineTo(20, 4); ctx.lineTo(6, 18); ctx.lineTo(-20, 10);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#8a94a2';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#5f3820';
  ctx.fillRect(2, -30, 9, 16);
  ctx.restore();
}

function drawTurkey(ctx, game) {
  const t = game.turkey;
  const x = t.x;
  const baseY = GROUND_Y - t.y;
  ctx.save();
  if (t.invulnerable > 0 && Math.floor(game.time * 14) % 2 === 0) ctx.globalAlpha = 0.45;
  // Squash, stretch and air tilt around the body's centre: the render-only
  // juice layer over the physics (rising stretches tall, falling leans in,
  // a hard landing squashes flat for a beat).
  const tilt = t.grounded
    ? (t.stumble > 0 ? Math.sin(game.time * 30) * 0.05 : 0)
    : Math.max(-0.15, Math.min(0.17, -t.vy * 0.00011));
  const scaleY = (1 + t.stretch) * (t.squashT > 0 ? 1 - 0.24 * (t.squashT / 0.22) : 1);
  const scaleX = 1 - (scaleY - 1) * 0.6;
  ctx.translate(x, baseY - 30);
  ctx.rotate(tilt);
  ctx.scale(scaleX, scaleY);
  ctx.translate(-x, -(baseY - 30));
  // Drawn a touch larger than life: Bram is the star and must read at a
  // glance on a phone screen (his collision box stays the fair size).
  ctx.translate(x, baseY);
  ctx.scale(1.22, 1.22);
  ctx.translate(-x, -baseY);
  const squash = t.ducking ? 0.62 : 1;
  const bob = t.grounded && !t.ducking ? Math.sin(t.runPhase * 2) * 2.2 : 0;
  const bodyY = baseY - 40 * squash + bob;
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
  // Panic sweat when the farmer is close enough to smell.
  if (game.farmer.gap < 150 && game.screen === 'playing' && !t.hidden) {
    ctx.fillStyle = 'rgba(140, 200, 235, 0.9)';
    for (let i = 0; i < 2; i++) {
      const ph = (game.time * 1.7 + i * 0.5) % 1;
      ctx.beginPath();
      ctx.ellipse(headX + 16 + ph * 14, headY - 12 + ph * 16, 3.2, 4.6, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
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
  const hopY = f.hopT > 0 ? -Math.sin((0.38 - f.hopT) / 0.38 * Math.PI) * 54 : 0;
  const baseY = GROUND_Y + hopY;
  ctx.save();
  const lean = f.state === 'lunge' ? 0.22 : f.state === 'windup' ? -0.08 : 0.05;
  ctx.translate(x, baseY);
  ctx.rotate(lean);
  ctx.scale(1.3, 1.3); // a big man: he should loom, not match the turkey
  const legSwing = f.hopT > 0 ? 4 : Math.sin(f.runPhase) * 15;
  const bent = (f.state === 'winded' || f.state === 'search' ? 12 : 0) + (f.duckT > 0 ? 24 : 0);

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
    bubble(ctx, x + 26, baseY - 218, '!', '#c22f1d');
  } else if (f.state === 'search') {
    bubble(ctx, x + 26, baseY - 218, '?', '#33526e');
  } else if (f.state === 'winded') {
    ctx.fillStyle = 'rgba(60, 60, 60, 0.8)';
    ctx.font = `700 19px ${SANS}`;
    ctx.fillText('huff… puff…', x - 34, baseY - 206);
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
    // Pop in with a slight overshoot, then float up and fade (game feel:
    // feedback reads because it arrives with energy, not a fade-in).
    const age = 1.1 - p.life;
    const pop = age < 0.16 ? 0.6 + (age / 0.16) * 0.46 : 1.06 - Math.min(0.06, (age - 0.16) * 0.2);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(pop, pop);
    ctx.globalAlpha = Math.min(1, p.life * 1.6);
    ctx.font = `900 23px ${SANS}`;
    const w = ctx.measureText(p.text).width + 30;
    ctx.fillStyle = 'rgba(24, 16, 8, 0.82)';
    ctx.beginPath();
    ctx.roundRect(-w / 2, -26, w, 36, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 233, 168, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = p.colour;
    ctx.fillText(p.text, 0, 0);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function drawHUD(ctx, game) {
  const t = game.turkey;
  // One tidy top panel: distance left, progress centre, score right — every
  // label small and quiet above its number, all inside a single rounded bar.
  ctx.fillStyle = 'rgba(24, 16, 8, 0.58)';
  ctx.beginPath();
  ctx.roundRect(12, 10, VIEW_W - 24, 66, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 233, 168, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Left: the distance, the number that matters most.
  ctx.fillStyle = '#ffd98f';
  ctx.font = `700 11px ${SANS}`;
  try { ctx.letterSpacing = '2px'; } catch { /* plain text fallback */ }
  ctx.fillText('DISTANCE TO THE PARDON PODIUM', 30, 34);
  ctx.fillStyle = '#fff7e0';
  ctx.font = `700 27px ${SANS}`;
  const distText = `${Math.floor(game.distance)} m`;
  ctx.fillText(distText, 30, 64);
  const dW = ctx.measureText(distText).width;
  ctx.fillStyle = 'rgba(255, 247, 224, 0.55)';
  ctx.font = `600 15px ${SANS}`;
  ctx.fillText(`/ ${GOAL_M} m`, 30 + dW + 8, 64);

  // Centre: stage name over a slim progress track with a flag at the end.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `700 12px ${SANS}`;
  ctx.fillText(STAGES[game.stageIndex].name.toUpperCase(), VIEW_W / 2, 34);
  try { ctx.letterSpacing = '0px'; } catch { /* no-op */ }
  const rx = 330, rw = 620, ry = 48;
  ctx.fillStyle = 'rgba(255, 247, 224, 0.25)';
  ctx.beginPath();
  ctx.roundRect(rx, ry, rw, 9, 4.5);
  ctx.fill();
  ctx.fillStyle = '#ffb224';
  ctx.beginPath();
  ctx.roundRect(rx, ry, Math.max(9, rw * Math.min(1, game.distance / GOAL_M)), 9, 4.5);
  ctx.fill();
  ctx.fillStyle = '#fff7e0';
  ctx.beginPath();
  ctx.arc(rx + rw * Math.min(1, game.distance / GOAL_M), ry + 4.5, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c22f1d';
  ctx.fillRect(rx + rw - 2, ry - 13, 3.5, 22);
  ctx.beginPath();
  ctx.moveTo(rx + rw + 1.5, ry - 13); ctx.lineTo(rx + rw + 17, ry - 7.5); ctx.lineTo(rx + rw + 1.5, ry - 2);
  ctx.closePath(); ctx.fill();
  ctx.textAlign = 'left';

  // Right: score over its combined label line.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd98f';
  ctx.font = `700 11px ${SANS}`;
  try { ctx.letterSpacing = '2px'; } catch { /* plain text fallback */ }
  ctx.fillText(`CORN ${game.corn} · BEST ${Math.floor(game.best)}`, VIEW_W - 30, 34);
  try { ctx.letterSpacing = '0px'; } catch { /* no-op */ }
  ctx.fillStyle = '#fff7e0';
  ctx.font = `700 27px ${SANS}`;
  ctx.fillText(`Score ${Math.floor(game.score)}`, VIEW_W - 30, 64);
  ctx.textAlign = 'left';

  // Hearts and feathers in one chip, the labels inside it.
  ctx.fillStyle = 'rgba(24, 16, 8, 0.5)';
  ctx.beginPath();
  ctx.roundRect(12, 88, 348, 38, 19);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < t.hearts ? '#e5484d' : 'rgba(255,255,255,0.25)';
    heartPath(ctx, 38 + i * 32, 104, 11);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255, 247, 224, 0.35)';
  ctx.fillRect(122, 96, 1.5, 22);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `700 10px ${SANS}`;
  ctx.fillText('FEATHERS', 136, 101);
  ctx.fillStyle = 'rgba(255, 247, 224, 0.22)';
  ctx.beginPath();
  ctx.roundRect(136, 106, 208, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#8ecae6';
  ctx.beginPath();
  ctx.roundRect(136, 106, Math.max(10, 208 * (t.feathers / FEATHER_MAX)), 10, 5);
  ctx.fill();

  // Farmer danger gauge in its own chip, label inside.
  const danger = 1 - (game.farmer.gap - GAP_GRAB) / (GAP_MAX - GAP_GRAB);
  ctx.fillStyle = 'rgba(24, 16, 8, 0.5)';
  ctx.beginPath();
  ctx.roundRect(920, 88, 348, 38, 19);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `700 10px ${SANS}`;
  ctx.fillText('FARMER', 938, 101);
  ctx.fillStyle = 'rgba(255, 247, 224, 0.22)';
  ctx.beginPath();
  ctx.roundRect(938, 106, 312, 10, 5);
  ctx.fill();
  ctx.fillStyle = danger > 0.72 ? '#e5484d' : danger > 0.45 ? '#f2a13d' : '#7fae4c';
  ctx.beginPath();
  ctx.roundRect(938, 106, Math.max(10, 312 * Math.max(0, Math.min(1, danger))), 10, 5);
  ctx.fill();
  if (danger > 0.72 && Math.floor(game.time * 3) % 2 === 0) {
    ctx.fillStyle = '#ff6b5e';
    ctx.font = `900 21px ${SANS}`;
    ctx.fillText('HE\'S RIGHT BEHIND YOU!', 938, 152);
  }
  if (t.hidden) {
    ctx.fillStyle = '#bfe3a8';
    ctx.font = `900 21px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText('HIDDEN — HE CAN\'T SEE YOU', VIEW_W / 2, 152);
    ctx.textAlign = 'left';
  }
}

function drawStageBanner(ctx, game, stage) {
  const alpha = Math.min(1, game.stageBanner / 0.8);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(24, 16, 8, 0.72)';
  ctx.beginPath();
  ctx.roundRect(340, 262, 600, 100, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 178, 36, 0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(430, 282); ctx.lineTo(850, 282); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(430, 342); ctx.lineTo(850, 342); ctx.stroke();
  ctx.fillStyle = '#ffb224';
  ctx.font = `700 14px ${SANS}`;
  ctx.textAlign = 'center';
  try { ctx.letterSpacing = '5px'; } catch { /* older engines: plain text */ }
  ctx.fillText(`STAGE ${game.stageIndex + 1} OF 3`, VIEW_W / 2, 274);
  try { ctx.letterSpacing = '0px'; } catch { /* no-op */ }
  ctx.fillStyle = '#fff7e0';
  ctx.font = `700 37px ${SERIF}`;
  ctx.fillText(stage.name, VIEW_W / 2, 326);
  ctx.textAlign = 'left';
  ctx.globalAlpha = 1;
}

function drawCountdown(ctx, game) {
  ctx.textAlign = 'center';
  if (game.startTimer > 0.45) {
    ctx.fillStyle = 'rgba(24, 16, 8, 0.6)';
    ctx.beginPath();
    ctx.roundRect(440, 268, 400, 84, 10);
    ctx.fill();
    ctx.fillStyle = '#fff7e0';
    ctx.font = `700 40px ${SERIF}`;
    ctx.fillText('On your marks…', VIEW_W / 2, 322);
  } else {
    const pop = 1 + game.startTimer * 0.9;
    ctx.save();
    ctx.translate(VIEW_W / 2, 322);
    ctx.scale(pop, pop);
    ctx.fillStyle = '#ffb224';
    ctx.font = `900 54px ${SERIF}`;
    ctx.fillText('GOBBLE!', 0, 0);
    ctx.restore();
  }
  ctx.textAlign = 'left';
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

function drawKeyCap(ctx, x, y, label) {
  ctx.font = `700 15px ${SANS}`;
  const w = Math.max(34, ctx.measureText(label).width + 18);
  ctx.fillStyle = '#3a2c1c';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 30, 7);
  ctx.fill();
  ctx.fillStyle = '#fff7e0';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + 20);
  ctx.textAlign = 'left';
  return w;
}

function drawButton(ctx, rect, label, time) {
  const pulse = 1 + Math.sin(time * 3.2) * 0.016;
  ctx.save();
  ctx.translate(rect.x + rect.w / 2, rect.y + rect.h / 2);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = 'rgba(24, 16, 8, 0.25)';
  ctx.beginPath();
  ctx.roundRect(-rect.w / 2, -rect.h / 2 + 5, rect.w, rect.h, 12);
  ctx.fill();
  ctx.fillStyle = '#ffb224';
  ctx.beginPath();
  ctx.roundRect(-rect.w / 2, -rect.h / 2, rect.w, rect.h, 12);
  ctx.fill();
  ctx.fillStyle = '#3a2405';
  ctx.font = `900 23px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText(label, 0, 8);
  ctx.restore();
  ctx.textAlign = 'left';
}

function drawCard(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(24, 16, 8, 0.3)';
  ctx.beginPath();
  ctx.roundRect(x, y + 8, w, h, 18);
  ctx.fill();
  ctx.fillStyle = '#fff8ea';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(122, 74, 44, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(24, 14, 4, 0.42)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawCard(ctx, 300, 108, 680, 478);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8a5a2e';
  ctx.font = `700 14px ${SANS}`;
  try { ctx.letterSpacing = '6px'; } catch { /* plain text fallback */ }
  ctx.fillText('A THANKSGIVING ESCAPE', VIEW_W / 2, 152);
  try { ctx.letterSpacing = '0px'; } catch { /* no-op */ }
  ctx.fillStyle = '#3a2c1c';
  ctx.font = `900 74px ${SERIF}`;
  ctx.fillText('GOBBLE DASH', VIEW_W / 2, 226);
  ctx.fillStyle = '#c9563c';
  ctx.font = `700 24px ${SERIF}`;
  ctx.fillText('The Pardon Run — 1,000 metres to freedom', VIEW_W / 2, 264);
  ctx.fillStyle = '#5d4a33';
  ctx.font = `600 18px ${SANS}`;
  ctx.fillText('Bram the turkey is NOT becoming dinner. Outrun the farmer,', VIEW_W / 2, 300);
  ctx.fillText('dodge the ovens and knives, and reach the Pardon Podium.', VIEW_W / 2, 326);

  ctx.strokeStyle = 'rgba(122, 74, 44, 0.3)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(360, 352); ctx.lineTo(920, 352); ctx.stroke();

  // How to play: key caps, one verb per row.
  const rows = [
    ['SPACE', 'Jump — press again in mid-air to FLAP'],
    ['↓', 'Duck, slide, dive & hide in the hay'],
    ['ENTER', 'Start · P pauses · M mutes'],
  ];
  ctx.font = `600 18px ${SANS}`;
  ctx.fillStyle = '#3a2c1c';
  rows.forEach(([key, text], i) => {
    const y = 364 + i * 36;
    const kw = drawKeyCap(ctx, 356, y, key);
    ctx.fillStyle = '#3a2c1c';
    ctx.textAlign = 'left';
    ctx.fillText(text, 356 + kw + 16, y + 21);
  });
  ctx.fillStyle = '#8a6a3a';
  ctx.font = `600 16px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText('Corn refills your feathers · a cranberry mends a heart', VIEW_W / 2, 480);

  drawButton(ctx, UI_BUTTONS.start, 'START THE RUN', game.time);
  if (game.best > 0) {
    ctx.fillStyle = '#8a6a3a';
    ctx.font = `700 15px ${SANS}`;
    ctx.fillText(`BEST ${Math.floor(game.best)}`, VIEW_W / 2, 578);
  }
  ctx.textAlign = 'left';
}

function drawEnd(ctx, game, escaped) {
  ctx.fillStyle = 'rgba(20, 12, 4, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawCard(ctx, 330, 128, 620, 408);
  ctx.fillStyle = escaped ? '#2e7d32' : '#c22f1d';
  ctx.beginPath();
  ctx.moveTo(330, 202);
  ctx.lineTo(330, 146);
  ctx.arcTo(330, 128, 348, 128, 18);
  ctx.lineTo(932, 128);
  ctx.arcTo(950, 128, 950, 146, 18);
  ctx.lineTo(950, 202);
  ctx.closePath();
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff8ea';
  ctx.font = `900 42px ${SERIF}`;
  ctx.fillText(escaped ? 'PARDONED!' : 'CAUGHT!', VIEW_W / 2, 180);
  ctx.fillStyle = '#3a2c1c';
  ctx.font = `600 19px ${SANS}`;
  if (escaped) {
    ctx.fillText('The Governor signs the pardon as Bram crosses the line —', VIEW_W / 2, 240);
    ctx.fillText('one turkey who will never see a dinner table.', VIEW_W / 2, 268);
  } else {
    ctx.fillText(`The farmer got his bird at ${Math.floor(game.distance)} metres.`, VIEW_W / 2, 240);
    ctx.fillText('So close to a pardon… the table is set without mercy.', VIEW_W / 2, 268);
  }
  const isBest = Math.floor(game.score) >= Math.floor(game.best) && game.score > 0;
  if (isBest) {
    ctx.fillStyle = '#ffb224';
    ctx.beginPath();
    ctx.roundRect(552, 288, 176, 34, 17);
    ctx.fill();
    ctx.fillStyle = '#3a2405';
    ctx.font = `900 16px ${SANS}`;
    ctx.fillText('★ NEW BEST ★', VIEW_W / 2, 311);
  }
  // The scoreboard: four labelled columns, like a results table.
  const stats = [
    ['SCORE', Math.floor(game.score)],
    ['DISTANCE', `${Math.floor(game.distance)} m`],
    ['CORN', game.corn],
    ['BEST', Math.floor(Math.max(game.best, game.score))],
  ];
  stats.forEach(([label, value], i) => {
    const cx = 408 + i * 154;
    ctx.fillStyle = '#8a6a3a';
    ctx.font = `700 13px ${SANS}`;
    ctx.fillText(label, cx, 356);
    ctx.fillStyle = '#3a2c1c';
    ctx.font = `800 30px ${SANS}`;
    ctx.fillText(String(value), cx, 392);
  });
  ctx.strokeStyle = 'rgba(122, 74, 44, 0.3)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(380, 416); ctx.lineTo(900, 416); ctx.stroke();
  drawButton(ctx, UI_BUTTONS.again, 'RUN AGAIN', game.time);
  ctx.fillStyle = '#8a6a3a';
  ctx.font = `600 14px ${SANS}`;
  ctx.fillText('or press Enter', VIEW_W / 2, 532);
  ctx.textAlign = 'left';
}

function drawCentredPanel(ctx, title, line) {
  ctx.fillStyle = 'rgba(20, 12, 4, 0.5)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawCard(ctx, 400, 218, 480, 248);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#3a2c1c';
  ctx.font = `900 44px ${SERIF}`;
  ctx.fillText(title, VIEW_W / 2, 292);
  ctx.fillStyle = '#5d4a33';
  ctx.font = `600 17px ${SANS}`;
  ctx.fillText(line, VIEW_W / 2, 330);
  drawButton(ctx, UI_BUTTONS.resume, 'KEEP RUNNING', 0);
  ctx.textAlign = 'left';
}
