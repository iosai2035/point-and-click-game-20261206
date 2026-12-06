// Renderer for "The Lighthouse Keeper's Last Light".
//
// Everything on screen is painted in code — no images, no fonts loaded
// from anywhere: gradient skies, a storm sea, the lighthouse lens, the
// cottage fire, the cliff path. Mara and Elias are drawn as readable
// silhouettes (cloak, hood, lantern) so the eye finds them at a glance.
// Hotspots always show a small glowing marker so nobody pixel-hunts; the
// hovered one gets its name in a label by the cursor.

import { DIALOGUE, LAYOUT, PALETTE, VERBS, VIEW } from './config.js';
import { ITEMS, SCENES, SCENE_CLIFF, SCENE_COTTAGE, SCENE_LAMP } from './world.js';
import { score } from './puzzles.js';

const FLOOR_Y = 370;

// ---- helpers ---------------------------------------------------------------

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function glow(ctx, x, y, radius, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 2, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

// ---- the character ----------------------------------------------------------

/** Mara: a small hooded figure in a yellow oilskin cloak, lantern in hand. */
function drawMara(ctx, x, y, facing, walking, t) {
  const bob = walking ? Math.sin(t * 12) * 3 : Math.sin(t * 2) * 1.2;
  const legSwing = walking ? Math.sin(t * 12) * 7 : 0;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(facing, 1);
  // cloak
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.moveTo(-14, 0);
  ctx.quadraticCurveTo(-18, -34, -9, -52);
  ctx.quadraticCurveTo(0, -60, 9, -52);
  ctx.quadraticCurveTo(18, -34, 14, 0);
  ctx.closePath();
  ctx.fill();
  // hood
  ctx.fillStyle = '#b9822e';
  ctx.beginPath();
  ctx.arc(0, -54, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4d9a0';
  ctx.beginPath();
  ctx.arc(4, -54, 6, 0, Math.PI * 2);
  ctx.fill();
  // legs
  ctx.strokeStyle = '#3a2a18';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-5, -2);
  ctx.lineTo(-5 + legSwing, 0);
  ctx.moveTo(5, -2);
  ctx.lineTo(5 - legSwing, 0);
  ctx.stroke();
  // lantern, held out
  glow(ctx, 22, -30, 26, PALETTE.lampGlow, 0.7);
  ctx.strokeStyle = '#2b2013';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(10, -38);
  ctx.lineTo(20, -32);
  ctx.stroke();
  ctx.fillStyle = '#3a2a18';
  ctx.fillRect(17, -34, 10, 12);
  ctx.fillStyle = PALETTE.lampCore;
  ctx.fillRect(19, -32, 6, 8);
  ctx.restore();
}

/** Elias: a tall old keeper in a grey shawl, white beard, leaning on a stick. */
function drawElias(ctx, x, y, t) {
  const sway = Math.sin(t * 0.8) * 1.5;
  ctx.save();
  ctx.translate(x + sway, y);
  ctx.fillStyle = '#5d6b7a';
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  ctx.quadraticCurveTo(-24, -60, -12, -86);
  ctx.quadraticCurveTo(0, -96, 12, -86);
  ctx.quadraticCurveTo(24, -60, 20, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8dcc8';
  ctx.beginPath();
  ctx.arc(0, -92, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4f4f4';
  ctx.beginPath();
  ctx.moveTo(-8, -84);
  ctx.quadraticCurveTo(0, -66, 8, -84);
  ctx.quadraticCurveTo(0, -78, -8, -84);
  ctx.fill();
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(18, -70);
  ctx.lineTo(26, 0);
  ctx.stroke();
  ctx.restore();
}

// ---- scenes -----------------------------------------------------------------

function drawSkySea(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, 340);
  sky.addColorStop(0, PALETTE.nightSkyTop);
  sky.addColorStop(1, PALETTE.nightSkyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, 340);
  // moon behind cloud
  glow(ctx, 1080, 90, 90, PALETTE.moon, 0.5);
  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath();
  ctx.arc(1080, 90, 26, 0, Math.PI * 2);
  ctx.fill();
  // drifting storm clouds
  ctx.fillStyle = PALETTE.stormCloud;
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 340 + t * 12) % 1500) - 120;
    ctx.beginPath();
    ctx.ellipse(cx, 60 + i * 34, 130, 26, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // the sea
  const sea = ctx.createLinearGradient(0, 340, 0, 560);
  sea.addColorStop(0, PALETTE.seaLight);
  sea.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = sea;
  ctx.fillRect(0, 340, VIEW.width, 220);
  ctx.strokeStyle = 'rgba(180,200,235,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i += 1) {
    const wy = 360 + i * 32;
    ctx.beginPath();
    for (let x = 0; x <= VIEW.width; x += 16) {
      const y = wy + Math.sin(x * 0.02 + t * 2 + i * 1.7) * 5;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

/** The ship, small on the horizon, crawling toward the rocks. */
function drawShip(ctx, state, t, baseY = 400) {
  const progress = 1 - state.shipTimeLeft / 420;
  const x = 1080 + progress * 60;
  const y = baseY + Math.sin(t * 1.5) * 3;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#1c2436';
  ctx.beginPath();
  ctx.moveTo(-46, 0);
  ctx.lineTo(46, 0);
  ctx.lineTo(34, 16);
  ctx.lineTo(-34, 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-8, -26, 6, 26);
  ctx.fillStyle = PALETTE.lampGlow;
  ctx.beginPath();
  ctx.arc(-20, -8, 3, 0, Math.PI * 2);
  ctx.arc(14, -8, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLampRoom(ctx, state, t) {
  drawSkySea(ctx, t);
  // lighthouse tower walls and floor
  ctx.fillStyle = PALETTE.stoneDark;
  ctx.fillRect(0, 0, 90, 560);
  ctx.fillRect(1190, 0, 90, 560);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let y = 70; y < 380; y += 90) {
    ctx.fillRect(0, y, 90, 4);
    ctx.fillRect(1190, y, 90, 4);
  }
  ctx.fillStyle = '#2c3038';
  ctx.fillRect(0, FLOOR_Y, VIEW.width, 190);
  // the stairway down to the cottage (left): a dark arched doorway
  ctx.fillStyle = '#14100c';
  ctx.beginPath();
  ctx.moveTo(48, 370);
  ctx.lineTo(48, 310);
  ctx.quadraticCurveTo(108, 272, 168, 310);
  ctx.lineTo(168, 370);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8a6d2f';
  ctx.lineWidth = 4;
  ctx.stroke();
  // the great lens: brass frame, glass prisms, the beam when lit
  const cx = 640;
  const cy = 200;
  if (state.flags.lampLit) {
    const beam = ctx.createLinearGradient(cx, cy, 1280, cy - 60);
    beam.addColorStop(0, 'rgba(255,217,138,0.55)');
    beam.addColorStop(1, 'rgba(255,217,138,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 40);
    ctx.lineTo(1280, cy - 140);
    ctx.lineTo(1280, cy + 40);
    ctx.lineTo(cx, cy + 40);
    ctx.closePath();
    ctx.fill();
    glow(ctx, cx, cy, 260, PALETTE.lampGlow, 0.8);
  }
  ctx.fillStyle = '#8a6d2f';
  ctx.fillRect(cx - 110, cy - 130, 220, 16);
  ctx.fillRect(cx - 110, cy + 114, 220, 16);
  ctx.fillRect(cx - 118, cy - 130, 14, 260);
  ctx.fillRect(cx + 104, cy - 130, 14, 260);
  const glass = ctx.createLinearGradient(cx - 100, cy, cx + 100, cy);
  glass.addColorStop(0, state.flags.lampLit ? '#fff3c4' : '#5f7ea6');
  glass.addColorStop(0.5, state.flags.lampLit ? '#ffe9a8' : '#3d5a80');
  glass.addColorStop(1, state.flags.lampLit ? '#fff3c4' : '#5f7ea6');
  ctx.fillStyle = glass;
  ctx.fillRect(cx - 104, cy - 114, 208, 228);
  // a diagonal sheen so the dark glass reads as prisms, not a flat wall
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.beginPath();
  ctx.moveTo(cx - 104, cy + 114);
  ctx.lineTo(cx - 20, cy - 114);
  ctx.lineTo(cx + 30, cy - 114);
  ctx.lineTo(cx - 54, cy + 114);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,50,0.5)';
  for (let i = 1; i < 6; i += 1) {
    ctx.beginPath();
    ctx.moveTo(cx - 104 + i * 34, cy - 114);
    ctx.lineTo(cx - 104 + i * 34, cy + 114);
    ctx.stroke();
  }
  // wick and flame
  ctx.fillStyle = '#2b2013';
  ctx.fillRect(cx - 8, cy + 114, 16, 26);
  if (state.flags.lampLit) {
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 96, 10, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.lampCore;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 100, 5, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // the sea window (left) with the ship beyond it, small on the horizon
  ctx.fillStyle = '#8a6d2f';
  ctx.fillRect(120, 80, 220, 220);
  ctx.fillStyle = '#0e1a30';
  ctx.fillRect(132, 92, 196, 196);
  ctx.save();
  ctx.beginPath();
  ctx.rect(132, 92, 196, 196);
  ctx.clip();
  ctx.fillStyle = '#1c2436';
  ctx.beginPath();
  ctx.moveTo(170, 248);
  ctx.lineTo(270, 248);
  ctx.lineTo(258, 264);
  ctx.lineTo(182, 264);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(214, 220, 5, 28);
  ctx.fillStyle = PALETTE.lampGlow;
  ctx.beginPath();
  ctx.arc(196, 238, 3, 0, Math.PI * 2);
  ctx.arc(240, 238, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(180,200,235,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(132, 278);
  ctx.quadraticCurveTo(230, 270, 328, 280);
  ctx.stroke();
  ctx.restore();
  // the logbook on its stand (right)
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(930, 340, 130, 12);
  ctx.fillRect(985, 352, 12, 24);
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath();
  ctx.moveTo(940, 340);
  ctx.lineTo(1060, 340);
  ctx.lineTo(1050, 316);
  ctx.lineTo(950, 316);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8a7a5c';
  ctx.beginPath();
  ctx.moveTo(1000, 318);
  ctx.lineTo(1000, 338);
  ctx.stroke();
}

function drawCottage(ctx, state, t) {
  // warm interior: plaster walls, wood floor, fireplace glow
  const wall = ctx.createLinearGradient(0, 0, 0, 560);
  wall.addColorStop(0, '#3d2f22');
  wall.addColorStop(1, PALETTE.cottageWall);
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, VIEW.width, 560);
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(0, FLOOR_Y, VIEW.width, 190);
  for (let x = 0; x < VIEW.width; x += 90) {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(x, FLOOR_Y, 3, 190);
  }
  // the doorway out to the cliff path (left) and the stairway up (right)
  ctx.fillStyle = '#14100c';
  ctx.beginPath();
  ctx.moveTo(48, 370);
  ctx.lineTo(48, 310);
  ctx.quadraticCurveTo(108, 272, 168, 310);
  ctx.lineTo(168, 370);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8a6d2f';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = PALETTE.woodDark;
  for (let i = 0; i < 4; i += 1) {
    ctx.fillRect(1110 + i * 8, 268 - i * 12, 120 - i * 8, 10);
  }
  // fireplace (left) with a low fire
  ctx.fillStyle = PALETTE.stoneDark;
  ctx.fillRect(200, 220, 220, 150);
  ctx.fillStyle = '#14100c';
  ctx.beginPath();
  ctx.arc(310, 340, 62, Math.PI, 0);
  ctx.fill();
  const flame = 26 + Math.sin(t * 6) * 6;
  ctx.fillStyle = '#e2701d';
  ctx.beginPath();
  ctx.ellipse(310, 352, flame * 0.7, flame, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.ellipse(310, 358, flame * 0.35, flame * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  glow(ctx, 310, 330, 180, '#ff9a3c', 0.35);
  // kettle on the hob
  ctx.fillStyle = '#2e2e33';
  ctx.beginPath();
  ctx.arc(310, 310, 26, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(284, 306, 52, 8);
  if (state.flags.kettleBoiled) {
    ctx.strokeStyle = 'rgba(240,240,255,0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(310, 292);
    ctx.quadraticCurveTo(300, 262, 312, 238);
    ctx.moveTo(322, 292);
    ctx.quadraticCurveTo(332, 264, 322, 242);
    ctx.stroke();
  }
  // portrait of the first keeper
  ctx.fillStyle = '#8a6d2f';
  ctx.fillRect(120, 110, 130, 150);
  ctx.fillStyle = '#22314f';
  ctx.fillRect(130, 120, 110, 130);
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.arc(185, 165, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5d6b7a';
  ctx.fillRect(160, 190, 50, 55);
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(212, 185, 10, 16);
  // dresser with the drawer (right)
  ctx.fillStyle = PALETTE.woodLight;
  ctx.fillRect(890, 260, 190, 110);
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(900, 272, 170, 40);
  ctx.fillRect(900, 318, 170, 40);
  ctx.fillStyle = '#d8b25c';
  ctx.beginPath();
  ctx.arc(985, 292, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(985, 338, 7, 0, Math.PI * 2);
  ctx.fill();
  // oil can hanging by the door
  ctx.fillStyle = '#3a3f4a';
  ctx.fillRect(1150, 300, 34, 44);
  ctx.fillStyle = '#6b7280';
  ctx.beginPath();
  ctx.moveTo(1184, 310);
  ctx.lineTo(1210, 292);
  ctx.lineTo(1210, 300);
  ctx.lineTo(1184, 318);
  ctx.closePath();
  ctx.fill();
  // Elias by the fire
  drawElias(ctx, 645, 370, t);
  // rug
  ctx.fillStyle = '#7c2f26';
  ctx.beginPath();
  ctx.ellipse(640, 382, 190, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d8b25c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(640, 382, 160, 8, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawCliff(ctx, state, t) {
  drawSkySea(ctx, t);
  // the doorway back to the cottage (left)
  ctx.fillStyle = '#14100c';
  ctx.beginPath();
  ctx.moveTo(48, 370);
  ctx.lineTo(48, 310);
  ctx.quadraticCurveTo(108, 272, 168, 310);
  ctx.lineTo(168, 370);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8a6d2f';
  ctx.lineWidth = 4;
  ctx.stroke();
  // headland and path (the floor line is 370; below it the dialogue box sits)
  ctx.fillStyle = '#2c2f38';
  ctx.beginPath();
  ctx.moveTo(0, 560);
  ctx.lineTo(0, 330);
  ctx.quadraticCurveTo(300, 300, 560, 340);
  ctx.quadraticCurveTo(900, 380, 1280, 330);
  ctx.lineTo(1280, 560);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4a4034';
  ctx.beginPath();
  ctx.moveTo(0, 560);
  ctx.quadraticCurveTo(400, 380, 800, 395);
  ctx.quadraticCurveTo(1100, 405, 1280, 380);
  ctx.lineTo(1280, 560);
  ctx.closePath();
  ctx.fill();
  // the lighthouse behind, on its rock (left)
  ctx.fillStyle = '#8a8f98';
  ctx.beginPath();
  ctx.moveTo(90, 340);
  ctx.lineTo(110, 150);
  ctx.lineTo(170, 150);
  ctx.lineTo(190, 340);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7c2f26';
  ctx.fillRect(104, 140, 72, 26);
  ctx.fillStyle = state.flags.lampLit ? PALETTE.lampCore : '#3d5a80';
  ctx.fillRect(116, 146, 48, 14);
  if (state.flags.lampLit) glow(ctx, 140, 153, 90, PALETTE.lampGlow, 0.8);
  // boathouse (right) with the oil barrel
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(860, 230, 220, 140);
  ctx.fillStyle = PALETTE.roofRed;
  ctx.beginPath();
  ctx.moveTo(840, 230);
  ctx.lineTo(970, 160);
  ctx.lineTo(1100, 230);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#14100c';
  ctx.fillRect(920, 300, 100, 70);
  // barrel in front of the boathouse
  ctx.fillStyle = '#5d4630';
  ctx.beginPath();
  ctx.ellipse(965, 340, 42, 36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(923, 312, 84, 12);
  ctx.fillRect(923, 356, 84, 12);
  ctx.strokeStyle = '#2b2013';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(965, 306, 42, 10, 0, 0, Math.PI * 2);
  ctx.stroke();
  // rowboat, hauled up
  ctx.fillStyle = '#6b4a2f';
  ctx.beginPath();
  ctx.moveTo(480, 350);
  ctx.quadraticCurveTo(610, 322, 740, 350);
  ctx.lineTo(720, 368);
  ctx.quadraticCurveTo(610, 382, 500, 368);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a6d2f';
  ctx.fillRect(520, 342, 180, 7);
  // driftwood pile
  ctx.strokeStyle = '#c9b18a';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(190, 360);
  ctx.lineTo(330, 344);
  ctx.moveTo(210, 372);
  ctx.lineTo(340, 364);
  ctx.moveTo(240, 344);
  ctx.lineTo(300, 372);
  ctx.stroke();
  if (!state.flags.tookRope) {
    ctx.strokeStyle = '#8a6d2f';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(290, 356, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(290, 356, 8, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawShip(ctx, state, t, 352);
}

// ---- hotspots, UI -----------------------------------------------------------

function drawHotspotMarkers(ctx, state, hover, t) {
  const scene = SCENES[state.scene];
  const pulse = 0.55 + Math.sin(t * 3) * 0.25;
  for (const spot of scene.hotspots) {
    const cx = spot.x + spot.w / 2;
    const cy = spot.y + spot.h / 2;
    const isHover = hover && hover.id === spot.id;
    glow(ctx, cx, cy, isHover ? 54 : 40, PALETTE.hotspotGlow, isHover ? 0.85 : pulse * 0.5);
    ctx.fillStyle = isHover ? '#fff3c4' : PALETTE.lampGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, isHover ? 9 : 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2b2013';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  for (const exit of scene.exits) {
    const cx = exit.x + exit.w / 2;
    const cy = exit.y + exit.h / 2;
    const isHover = hover && hover.id === `exit-${exit.to}`;
    ctx.fillStyle = isHover ? '#fff3c4' : 'rgba(255,217,138,0.8)';
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy);
    ctx.lineTo(cx + 14, cy);
    ctx.lineTo(cx, cy + (exit.to === SCENE_LAMP ? -16 : 16));
    ctx.closePath();
    ctx.fill();
  }
}

function drawCursorLabel(ctx, hover, mouse) {
  if (!hover || !mouse) return;
  ctx.font = 'bold 17px Georgia, serif';
  const w = ctx.measureText(hover.label).width + 22;
  let x = mouse.x + 18;
  let y = mouse.y - 14;
  if (x + w > VIEW.width - 8) x = mouse.x - w - 14;
  if (y < 8) y = mouse.y + 22;
  ctx.fillStyle = 'rgba(16,24,43,0.92)';
  roundRect(ctx, x, y, w, 30, 7);
  ctx.fill();
  ctx.strokeStyle = PALETTE.dialogueBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.textBaseline = 'middle';
  ctx.fillText(hover.label, x + 11, y + 16);
}

function drawVerbBar(ctx, state) {
  ctx.fillStyle = '#0d1322';
  ctx.fillRect(0, LAYOUT.verbBarTop, VIEW.width, LAYOUT.verbBarBottom - LAYOUT.verbBarTop);
  ctx.fillStyle = '#d8b25c';
  ctx.fillRect(0, LAYOUT.verbBarTop, VIEW.width, 2);
  ctx.font = 'bold 19px Georgia, serif';
  ctx.textBaseline = 'middle';
  // Fixed-width verb buttons (110 px each) so the hit test in input.js
  // matches what is drawn, whatever the label lengths are.
  let x = 24;
  for (const verb of VERBS) {
    const active = state.verb === verb.id;
    const w = 110;
    ctx.fillStyle = active ? PALETTE.verbActive : '#1a2440';
    roundRect(ctx, x, LAYOUT.verbBarTop + 10, w, 36, 8);
    ctx.fill();
    if (!active) {
      ctx.strokeStyle = '#3a4a6e';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.fillStyle = active ? '#1a1408' : PALETTE.verbIdle;
    ctx.textAlign = 'center';
    ctx.fillText(verb.label, x + w / 2, LAYOUT.verbBarTop + 29);
    ctx.textAlign = 'left';
    x += w + 10;
  }
  // hint button + ship timer
  ctx.fillStyle = '#1a2440';
  roundRect(ctx, 560, LAYOUT.verbBarTop + 10, 92, 36, 8);
  ctx.fill();
  ctx.strokeStyle = '#3a4a6e';
  ctx.stroke();
  ctx.fillStyle = PALETTE.verbIdle;
  ctx.fillText('Hint (H)', 575, LAYOUT.verbBarTop + 29);
  const mins = Math.floor(state.shipTimeLeft / 60);
  const secs = Math.floor(state.shipTimeLeft % 60);
  const danger = state.shipTimeLeft < 90;
  ctx.fillStyle = danger ? '#ff8a7a' : PALETTE.textDim;
  ctx.font = '17px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(
    state.flags.lampLit ? 'The ship is safe — the light burns' : `Ship reaches the rocks in ${mins}:${String(secs).padStart(2, '0')}`,
    VIEW.width - 24,
    LAYOUT.verbBarTop + 29,
  );
  ctx.textAlign = 'left';
}

function drawInventory(ctx, state, mouse) {
  ctx.fillStyle = '#0a0f1c';
  ctx.fillRect(0, LAYOUT.inventoryTop, VIEW.width, LAYOUT.inventoryBottom - LAYOUT.inventoryTop);
  ctx.fillStyle = '#d8b25c';
  ctx.fillRect(0, LAYOUT.inventoryTop, VIEW.width, 2);
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.textBaseline = 'middle';
  ctx.fillText('INVENTORY', 24, LAYOUT.inventoryTop + 18);
  ctx.font = '15px Georgia, serif';
  ctx.fillText(`Score ${score(state)}`, 24, LAYOUT.inventoryTop + 74);
  state.inventory.forEach((id, i) => {
    const x = LAYOUT.inventoryStartX + 170 + i * (LAYOUT.inventorySlot + 8);
    const y = LAYOUT.inventoryTop + 10;
    const selected = state.selectedItem === id;
    ctx.fillStyle = selected ? '#3a2f10' : '#1a2440';
    roundRect(ctx, x, y, LAYOUT.inventorySlot, 84, 9);
    ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.dialogueBorder : '#3a4a6e';
    ctx.lineWidth = selected ? 2.5 : 1.5;
    ctx.stroke();
    drawItemIcon(ctx, ITEMS[id].icon, x + LAYOUT.inventorySlot / 2, y + 30);
    ctx.fillStyle = selected ? PALETTE.verbActive : PALETTE.text;
    ctx.font = '13px Georgia, serif';
    ctx.textAlign = 'center';
    const name = ITEMS[id].name;
    ctx.fillText(name.length > 14 ? `${name.slice(0, 13)}…` : name, x + LAYOUT.inventorySlot / 2, y + 66);
    ctx.textAlign = 'left';
  });
  // selected-item hint
  if (state.selectedItem) {
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = 'italic 15px Georgia, serif';
    ctx.fillText(`Using ${ITEMS[state.selectedItem].name} — click something to use it on, or click it again to put it away.`, 24, LAYOUT.inventoryBottom - 12);
  }
}

function drawItemIcon(ctx, icon, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineWidth = 2.5;
  switch (icon) {
    case 'lantern':
      ctx.strokeStyle = '#2b2013';
      ctx.fillStyle = PALETTE.lampCore;
      ctx.fillRect(-8, -10, 16, 20);
      ctx.strokeRect(-8, -10, 16, 20);
      ctx.beginPath();
      ctx.moveTo(-6, -10);
      ctx.quadraticCurveTo(0, -18, 6, -10);
      ctx.stroke();
      break;
    case 'key':
      ctx.strokeStyle = '#d8b25c';
      ctx.beginPath();
      ctx.arc(-4, 0, 7, 0, Math.PI * 2);
      ctx.moveTo(3, 0);
      ctx.lineTo(14, 0);
      ctx.moveTo(10, 0);
      ctx.lineTo(10, 6);
      ctx.moveTo(14, 0);
      ctx.lineTo(14, 6);
      ctx.stroke();
      break;
    case 'matches':
      ctx.fillStyle = '#7c2f26';
      ctx.fillRect(-12, -8, 24, 16);
      ctx.fillStyle = '#e8dcc0';
      ctx.fillRect(-9, -5, 18, 10);
      ctx.strokeStyle = '#d8b25c';
      ctx.beginPath();
      ctx.moveTo(-9, 0);
      ctx.lineTo(9, 0);
      ctx.stroke();
      break;
    case 'oilcan':
      ctx.fillStyle = '#6b7280';
      ctx.fillRect(-12, -6, 24, 18);
      ctx.beginPath();
      ctx.moveTo(12, -2);
      ctx.lineTo(18, -10);
      ctx.lineTo(18, -4);
      ctx.lineTo(12, 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#3a3f4a';
      ctx.beginPath();
      ctx.arc(0, -6, 5, Math.PI, 0);
      ctx.stroke();
      break;
    case 'rope':
      ctx.strokeStyle = '#c9a06a';
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.stroke();
      break;
    default:
      ctx.fillStyle = '#888';
      ctx.fillRect(-8, -8, 16, 16);
  }
  ctx.restore();
}

function drawDialogue(ctx, state) {
  if (!state.dialogue) return;
  const { x, y, width, height } = DIALOGUE;
  ctx.fillStyle = 'rgba(16,24,43,0.94)';
  roundRect(ctx, x, y, width, height, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.dialogueBorder;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.dialogueBorder;
  ctx.font = 'bold 18px Georgia, serif';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(state.dialogue.speaker, x + 22, y + 34);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '20px Georgia, serif';
  const lines = wrapText(ctx, state.dialogue.text, width - 44);
  lines.slice(0, 4).forEach((line, i) => {
    ctx.fillText(line, x + 22, y + 66 + i * 26);
  });
}

function drawMessage(ctx, state) {
  if (!state.message) return;
  ctx.font = 'italic 19px Georgia, serif';
  const w = ctx.measureText(state.message).width + 30;
  ctx.fillStyle = 'rgba(10,15,28,0.88)';
  roundRect(ctx, (VIEW.width - w) / 2, 24, w, 38, 9);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.message, VIEW.width / 2, 44);
  ctx.textAlign = 'left';
}

function drawTitle(ctx, state, t) {
  ctx.fillStyle = 'rgba(8,12,24,0.55)';
  ctx.fillRect(0, 0, VIEW.width, LAYOUT.sceneBottom);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.lampGlow;
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText('The Lighthouse Keeper\'s', VIEW.width / 2, 150);
  ctx.fillText('Last Light', VIEW.width / 2, 214);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText('A point-and-click adventure in one stormy night', VIEW.width / 2, 262);
  ctx.font = '19px Georgia, serif';
  ctx.fillText('Click anywhere to begin — then Look, Talk, Take and Use your way to the light.', VIEW.width / 2, 310);
  const pulse = 0.6 + Math.sin(t * 3) * 0.4;
  ctx.globalAlpha = pulse;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('— click to begin —', VIEW.width / 2, 360);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function drawWin(ctx, state) {
  ctx.fillStyle = 'rgba(8,12,24,0.72)';
  ctx.fillRect(0, 0, VIEW.width, LAYOUT.sceneBottom);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.lampGlow;
  ctx.font = 'bold 46px Georgia, serif';
  ctx.fillText('The Light Burns Again', VIEW.width / 2, 190);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '21px Georgia, serif';
  const lines = wrapText(ctx, 'The beam swings out across the black water, and the ship turns safe toward the open sea. Mara, keeper of the light.', 900);
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 250 + i * 30));
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillStyle = PALETTE.verbActive;
  ctx.fillText(`Score ${score(state)}  ·  Time ${Math.floor(state.elapsed / 60)}:${String(Math.floor(state.elapsed % 60)).padStart(2, '0')}`, VIEW.width / 2, 350);
  ctx.font = '18px Georgia, serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('Press R to play again, or keep wandering the lighthouse.', VIEW.width / 2, 400);
  ctx.textAlign = 'left';
}

// ---- the entry point ---------------------------------------------------------

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;

  function draw(state, screen, hover, mouse, t) {
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    if (state.scene === SCENE_LAMP) drawLampRoom(ctx, state, t);
    else if (state.scene === SCENE_COTTAGE) drawCottage(ctx, state, t);
    else if (state.scene === SCENE_CLIFF) drawCliff(ctx, state, t);

    // Markers are painted after the dialogue box so every hotspot stays
    // visible even where the box overlaps the scene.
    drawMara(ctx, state.mara.x, state.mara.y, state.mara.facing, state.mara.walking, t);
    drawVerbBar(ctx, state);
    drawInventory(ctx, state, mouse);
    drawDialogue(ctx, state);
    drawMessage(ctx, state);
    drawHotspotMarkers(ctx, state, hover, t);
    drawCursorLabel(ctx, hover, mouse);
    if (screen === 'title') drawTitle(ctx, state, t);
    if (screen === 'win') drawWin(ctx, state);
  }

  return { draw };
}
