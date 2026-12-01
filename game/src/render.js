// The renderer: every pixel is drawn in code — sunset sky, city silhouette, animated
// sea, the ship and its tower, the swinging crane, the HUD and the banners. No images,
// no fonts to fetch, nothing but the canvas.

import { CONTAINER, CONTAINER_COLORS, CRANE, FIELD, FONT, PALETTE, SHIP } from './config.js';
import { craneBoxCentre } from './crane.js';
import { shipDeckCentreX, shipRoll } from './ships.js';
import { towerTopY } from './tower.js';
import { windArrow, windKnotsRounded } from './wind.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** The canvas and its 2D context, sized to the logical field. */
export function createRenderer(canvas) {
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  const ctx = canvas.getContext('2d');
  return { canvas, ctx };
}

function text(ctx, str, x, y, size, weight, color, align = 'left') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = 'rgba(20, 8, 30, 0.85)';
  ctx.fillText(str, x + 2, y + 2);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** One shipping container, corrugated, numbered, tilted if the stack leans. */
export function drawContainer(ctx, cx, cy, colourIndex, number, tilt = 0) {
  const w = CONTAINER.width;
  const h = CONTAINER.height;
  const colour = CONTAINER_COLORS[colourIndex % CONTAINER_COLORS.length];
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tilt);
  roundRect(ctx, -w / 2, -h / 2, w, h, 4);
  ctx.fillStyle = colour;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Corrugation ribs.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = -w / 2 + 12; x < w / 2 - 6; x += 12) {
    ctx.moveTo(x, -h / 2 + 4);
    ctx.lineTo(x, h / 2 - 4);
  }
  ctx.stroke();
  // Top highlight and bottom shade.
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(-w / 2 + 2, -h / 2 + 2, w - 4, 5);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(-w / 2 + 2, h / 2 - 7, w - 4, 5);
  // Stencil number.
  ctx.font = `700 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillText(number, 1, 1);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(number, 0, 0);
  ctx.restore();
}

/** The sunset sky, low sun, drifting clouds and a gull or two. */
function drawSky(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.seaY);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.45, PALETTE.skyMid);
  g.addColorStop(0.75, PALETTE.skyLow);
  g.addColorStop(1, PALETTE.horizon);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.seaY + 2);
  // Sun glow and disc, low over the harbour.
  const sunX = 1010;
  const sunY = 468;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  glow.addColorStop(0, PALETTE.sunGlow);
  glow.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 190, sunY - 190, 380, 380);
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 46, 0, Math.PI * 2);
  ctx.fill();
  // Clouds drift with the game clock.
  ctx.fillStyle = 'rgba(255, 205, 180, 0.28)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((world.time * 6 + i * 340) % 1500) - 110;
    const cy = 90 + i * 46;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 90, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 55, cy + 6, 62, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Gulls: two strokes each, crossing the sky.
  ctx.strokeStyle = 'rgba(30, 12, 40, 0.85)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i += 1) {
    const gx = ((world.time * (14 + i * 5) + i * 420) % 1400) - 60;
    const gy = 130 + i * 55 + Math.sin(world.time * 1.3 + i * 2) * 8;
    const flap = Math.sin(world.time * 6 + i * 3) * 4;
    ctx.beginPath();
    ctx.moveTo(gx - 12, gy);
    ctx.quadraticCurveTo(gx - 5, gy - 6 - flap, gx, gy);
    ctx.quadraticCurveTo(gx + 5, gy - 6 - flap, gx + 12, gy);
    ctx.stroke();
  }
}

/** The far shore: city blocks with lit windows and distant crane silhouettes. */
function drawCity(ctx, world) {
  ctx.fillStyle = PALETTE.city;
  const blocks = [
    [0, 470, 90, 130], [86, 500, 70, 100], [152, 440, 110, 160], [258, 505, 64, 95],
    [318, 460, 96, 140], [410, 510, 58, 90], [464, 480, 120, 120], [580, 520, 70, 80],
    [646, 490, 88, 110], [730, 515, 60, 85], [786, 470, 104, 130], [886, 505, 66, 95],
    [948, 460, 92, 140], [1036, 500, 74, 100], [1106, 480, 96, 120], [1198, 510, 82, 90],
  ];
  for (const [x, y, w, h] of blocks) {
    ctx.fillRect(x, y, w, FIELD.seaY - y);
  }
  // Lit windows, seeded by block so they never flicker.
  ctx.fillStyle = PALETTE.cityWindow;
  for (let b = 0; b < blocks.length; b += 1) {
    const [x, y, w, h] = blocks[b];
    for (let wy = y + 12; wy < FIELD.seaY - 12; wy += 22) {
      for (let wx = x + 10; wx < x + w - 10; wx += 18) {
        if ((b * 7 + wx + wy) % 5 === 0) ctx.fillRect(wx, wy, 6, 8);
      }
    }
  }
  // Distant gantry cranes, thin silhouettes against the sunset.
  ctx.strokeStyle = PALETTE.city;
  ctx.lineWidth = 7;
  for (const [cx, top] of [[180, 380], [700, 400], [1150, 385]]) {
    ctx.beginPath();
    ctx.moveTo(cx - 34, FIELD.seaY);
    ctx.lineTo(cx - 26, top);
    ctx.moveTo(cx + 34, FIELD.seaY);
    ctx.lineTo(cx + 26, top);
    ctx.moveTo(cx - 60, top + 26);
    ctx.lineTo(cx + 70, top + 26);
    ctx.moveTo(cx - 26, top);
    ctx.lineTo(cx + 26, top);
    ctx.moveTo(cx + 26, top + 26);
    ctx.lineTo(cx + 70, top + 2);
    ctx.stroke();
  }
}

/** The sea: deep water, moving wave lines and foam where the hull sits. */
function drawSea(ctx, world) {
  const g = ctx.createLinearGradient(0, FIELD.seaY, 0, FIELD.height);
  g.addColorStop(0, PALETTE.sea);
  g.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, FIELD.seaY, FIELD.width, FIELD.height - FIELD.seaY);
  // Sun glitter on the water.
  ctx.fillStyle = 'rgba(255, 210, 122, 0.20)';
  for (let i = 0; i < 14; i += 1) {
    const gx = 930 + ((i * 53 + Math.sin(world.time + i) * 8) % 260) - 60;
    const gy = FIELD.seaY + 12 + i * 8;
    ctx.fillRect(gx, gy, 34 - i, 3);
  }
  // Wave lines rolling left.
  ctx.strokeStyle = PALETTE.seaLight;
  ctx.lineWidth = 2;
  for (let row = 0; row < 4; row += 1) {
    const y = FIELD.seaY + 18 + row * 26;
    ctx.beginPath();
    for (let x = 0; x <= FIELD.width; x += 16) {
      const yy = y + Math.sin(x * 0.02 + world.time * 1.6 + row * 1.7) * 3;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
}

/** The ship: hull, red waterline, deck, name, and the tower standing on it. */
function drawShip(ctx, world) {
  const ship = world.ship;
  const roll = shipRoll(ship, world.time);
  const cx = ship.x;
  const deckY = FIELD.deckY;
  ctx.save();
  ctx.translate(cx, deckY + 4);
  ctx.rotate(roll);
  ctx.translate(-cx, -(deckY + 4));
  // Hull.
  ctx.fillStyle = PALETTE.hull;
  ctx.beginPath();
  ctx.moveTo(cx - SHIP.hullWidth / 2, deckY);
  ctx.lineTo(cx + SHIP.hullWidth / 2, deckY);
  ctx.lineTo(cx + SHIP.hullWidth / 2 - 26, deckY + SHIP.hullHeight);
  ctx.lineTo(cx - SHIP.hullWidth / 2 + 46, deckY + SHIP.hullHeight);
  ctx.closePath();
  ctx.fill();
  // Red waterline and bow stripe.
  ctx.fillStyle = PALETTE.hullRed;
  ctx.fillRect(cx - SHIP.hullWidth / 2 + 30, deckY + SHIP.hullHeight - 22, SHIP.hullWidth - 76, 14);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = `700 20px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(ship.name, cx, deckY + 34);
  // Deck.
  ctx.fillStyle = PALETTE.deck;
  ctx.fillRect(cx - SHIP.hullWidth / 2, deckY - 8, SHIP.hullWidth, 10);
  // The tower.
  for (const box of world.tower.boxes) {
    drawContainer(ctx, box.x, box.y, box.colourIndex, box.number, box.tilt);
  }
  // Mooring bollards at the deck ends.
  ctx.fillStyle = '#101018';
  ctx.fillRect(cx - SHIP.hullWidth / 2 + 8, deckY - 22, 10, 14);
  ctx.fillRect(cx + SHIP.hullWidth / 2 - 18, deckY - 22, 10, 14);
  ctx.restore();
  // Foam where the hull meets the water.
  ctx.fillStyle = PALETTE.foam;
  const foamY = FIELD.seaY + 6 + Math.sin(world.time * 2) * 2;
  for (let i = 0; i < 8; i += 1) {
    const fx = cx - SHIP.hullWidth / 2 + 30 + i * 62 + Math.sin(world.time * 1.4 + i * 2) * 5;
    ctx.beginPath();
    ctx.ellipse(fx, foamY + (i % 2) * 8, 16, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The gantry crane's steel: beam and legs down to the quay, drawn behind the ship. */
function drawCraneStructure(ctx) {
  const px = CRANE.pivotX;
  // Legs splay from the beam down to the quay, either side of the ship.
  ctx.strokeStyle = PALETTE.craneDark;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(px - 170, 52);
  ctx.lineTo(px - 200, FIELD.seaY);
  ctx.moveTo(px + 170, 52);
  ctx.lineTo(px + 200, FIELD.seaY);
  ctx.stroke();
  // Cross braces on the legs.
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(px - 176, 200);
  ctx.lineTo(px - 190, 320);
  ctx.moveTo(px + 176, 200);
  ctx.lineTo(px + 190, 320);
  ctx.moveTo(px - 184, 380);
  ctx.lineTo(px - 195, 500);
  ctx.moveTo(px + 184, 380);
  ctx.lineTo(px + 195, 500);
  ctx.stroke();
  // Beam across the top, with its yellow edge.
  ctx.strokeStyle = PALETTE.craneDark;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(px - 190, 52);
  ctx.lineTo(px + 190, 52);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.craneYellow;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(px - 190, 52);
  ctx.lineTo(px + 190, 52);
  ctx.stroke();
  // Operator cabin under the beam.
  ctx.fillStyle = PALETTE.craneDark;
  ctx.fillRect(px + 96, 58, 44, 34);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(px + 102, 64, 32, 16);
}

/** The trolley, cable and hanging box — drawn over the ship, under the HUD. */
function drawCraneArm(ctx, world) {
  const px = CRANE.pivotX;
  const py = CRANE.pivotY;
  const centre = craneBoxCentre(world.time, world.wave);
  // Trolley under the beam.
  ctx.fillStyle = PALETTE.craneYellow;
  ctx.fillRect(px - 16, py - 14, 32, 20);
  // Cable from the trolley to the hanging box.
  ctx.strokeStyle = PALETTE.cable;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(centre.x, centre.y - CONTAINER.height / 2);
  ctx.stroke();
  // The hanging box, unless one is already falling.
  if (!world.falling) {
    drawContainer(ctx, centre.x, centre.y, world.nextColour, world.nextNumber, centre.angle * 0.25);
  }
}

/** A falling box, or topple debris tumbling toward the sea. */
function drawFalling(ctx, world) {
  if (world.falling) {
    const b = world.falling;
    drawContainer(ctx, b.x, b.y, b.colourIndex, b.number, b.angle * 0.4);
  }
  for (const d of world.debris) {
    drawContainer(ctx, d.x, d.y, d.colourIndex, d.number, d.angle);
  }
}

/** Splash droplets, dust puffs and perfect sparks. */
function drawParticles(ctx, world) {
  for (const p of world.particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    if (p.kind === 'splash') {
      ctx.fillStyle = `rgba(190, 227, 242, ${alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'dust') {
      ctx.fillStyle = `rgba(232, 213, 180, ${alpha * 0.7})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1 + (1 - alpha) * 1.5), 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = `rgba(255, 210, 122, ${alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** One small gantry-crane life icon; grey and crossed when spent. */
function drawCraneLife(ctx, x, y, alive) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = alive ? PALETTE.craneYellow : '#5a5470';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-12, 12);
  ctx.lineTo(-8, -10);
  ctx.moveTo(12, 12);
  ctx.lineTo(8, -10);
  ctx.moveTo(-14, -10);
  ctx.lineTo(14, -10);
  ctx.stroke();
  ctx.fillStyle = alive ? PALETTE.craneYellow : '#5a5470';
  ctx.fillRect(-3, -10, 6, 8);
  if (!alive) {
    ctx.strokeStyle = PALETTE.danger;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-14, -14);
    ctx.lineTo(14, 14);
    ctx.moveTo(14, -14);
    ctx.lineTo(-14, 14);
    ctx.stroke();
  }
  ctx.restore();
}

/** The HUD: big score, wave and wind in the middle, crane lives at the right. */
function drawHud(ctx, world) {
  // Score, big at the top left.
  text(ctx, 'SKOR', 28, 40, 20, 700, PALETTE.muted);
  text(ctx, String(world.score.score), 28, 88, 52, 800, PALETTE.text);
  // Combo flame under the score while a streak runs.
  if (world.score.perfectStreak >= 2) {
    text(ctx, `PERFECT x${world.score.perfectStreak}`, 28, 118, 20, 800, PALETTE.good);
  }
  // Wave in the middle.
  text(ctx, `KAPAL #${world.wave} — ${world.ship.name}`, FIELD.width / 2, 40, 22, 800, PALETTE.text, 'center');
  const arrow = windArrow(world.wind, world.time);
  const knots = windKnotsRounded(world.wind, world.time);
  const arrowChar = arrow === 'left' ? '◀' : arrow === 'right' ? '▶' : '·';
  const windLabel = arrow === 'calm' ? 'ANGIN TENANG' : `ANGIN ${arrowChar} ${knots} kn`;
  text(ctx, windLabel, FIELD.width / 2, 70, 20, 700, knots >= 12 ? '#ffd27a' : PALETTE.muted, 'center');
  // Crane lives at the top right.
  text(ctx, 'CRANE', FIELD.width - 148, 40, 20, 700, PALETTE.muted);
  for (let i = 0; i < 3; i += 1) {
    drawCraneLife(ctx, FIELD.width - 118 + i * 42, 66, i < world.lives);
  }
  // Best score, small, under the lives.
  text(ctx, `TERBAIK ${world.best}`, FIELD.width - 28, 118, 18, 700, PALETTE.muted, 'right');
}

/** The centre banner: a gain, a perfect, or the reason a box was lost. */
function drawBanners(ctx, world) {
  if (world.banner && world.bannerT > 0) {
    const alpha = Math.min(1, world.bannerT / 0.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    const y = 250 - (1 - alpha) * 12;
    text(ctx, world.banner, FIELD.width / 2, y, 46, 800, world.bannerColor || PALETTE.text, 'center');
    ctx.restore();
  }
  if (world.reason && world.reasonT > 0) {
    const alpha = Math.min(1, world.reasonT / 0.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(20, 8, 30, 0.75)';
    roundRect(ctx, FIELD.width / 2 - 260, 158, 520, 44, 8);
    ctx.fill();
    ctx.font = `800 22px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.danger;
    ctx.fillText(world.reason, FIELD.width / 2, 181);
    ctx.restore();
  }
}

/** The title screen: name, one rule, and the key to start. */
function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(24, 10, 44, 0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, 'DOCKMASTER', FIELD.width / 2, 210, 84, 800, PALETTE.text, 'center');
  text(ctx, 'Menara Kontainer Pelabuhan Senja', FIELD.width / 2, 258, 28, 700, '#ffd27a', 'center');
  text(ctx, 'SPASI / KLIK — jatuhkan kontainer dari crane yang berayun', FIELD.width / 2, 330, 24, 700, PALETTE.text, 'center');
  text(ctx, 'Tumpuk setinggi mungkin di atas kapal. Jangan sampai jatuh ke laut.', FIELD.width / 2, 364, 22, 400, PALETTE.muted, 'center');
  text(ctx, 'PERFECT di tengah = kombo x2 / x3 / x5  ·  Drop di ayunan ekstrem = RISKY +50', FIELD.width / 2, 396, 20, 700, PALETTE.good, 'center');
  if (world.best > 0) {
    text(ctx, `SKOR TERBAIK: ${world.best}`, FIELD.width / 2, 452, 22, 800, PALETTE.text, 'center');
  }
  const blink = Math.sin(world.time * 4) > -0.2;
  if (blink) {
    text(ctx, '▶  TEKAN SPASI UNTUK MULAI  ◀', FIELD.width / 2, 520, 26, 800, '#ffd27a', 'center');
  }
}

/** The pause veil. */
function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(24, 10, 44, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, 'JEDA', FIELD.width / 2, 340, 64, 800, PALETTE.text, 'center');
  text(ctx, 'SPASI — lanjut   ·   R — mulai dari awal', FIELD.width / 2, 392, 22, 700, PALETTE.muted, 'center');
}

/** The game-over panel: the ship sails, the numbers stay. */
function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(24, 10, 44, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const panelW = 640;
  const panelH = 380;
  const px = (FIELD.width - panelW) / 2;
  const py = 150;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, px, py, panelW, panelH, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, 'GAME OVER', FIELD.width / 2, py + 66, 54, 800, PALETTE.danger, 'center');
  text(ctx, 'Kapal berlayar membawa menaramu.', FIELD.width / 2, py + 104, 20, 400, PALETTE.muted, 'center');
  text(ctx, 'SKOR AKHIR', FIELD.width / 2, py + 158, 20, 700, PALETTE.muted, 'center');
  text(ctx, String(world.score.score), FIELD.width / 2, py + 222, 72, 800, PALETTE.text, 'center');
  const metres = (world.score.maxHeight * 2.6).toFixed(1);
  text(ctx, `TINGGI MENARA  ${world.score.maxHeight} KONTAINER  ·  ${metres} m`, FIELD.width / 2, py + 268, 22, 700, '#ffd27a', 'center');
  text(ctx, `PERFECT ${world.score.perfects}  ·  KOMBO TERBAIK x${world.score.bestCombo}  ·  TERBAIK ${world.best}`, FIELD.width / 2, py + 302, 20, 700, PALETTE.muted, 'center');
  const blink = Math.sin(world.time * 4) > -0.2;
  if (blink) {
    text(ctx, 'TEKAN R / KLIK — MAIN LAGI', FIELD.width / 2, py + 348, 22, 800, PALETTE.text, 'center');
  }
}

/** Paint one frame: the harbour, then the screen on top of it. */
export function drawWorld(renderer, world, screen) {
  const ctx = renderer.ctx;
  drawSky(ctx, world);
  drawCity(ctx, world);
  drawSea(ctx, world);
  drawCraneStructure(ctx);
  drawShip(ctx, world);
  drawCraneArm(ctx, world);
  drawFalling(ctx, world);
  drawParticles(ctx, world);
  if (screen === SCREEN_TITLE) {
    drawHud(ctx, world);
    drawTitle(ctx, world);
  } else if (screen === SCREEN_PLAY) {
    drawHud(ctx, world);
    drawBanners(ctx, world);
  } else if (screen === SCREEN_PAUSED) {
    drawHud(ctx, world);
    drawPaused(ctx);
  } else if (screen === SCREEN_OVER) {
    drawHud(ctx, world);
    drawGameOver(ctx, world);
  }
}
