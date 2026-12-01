// The screenshot scenes behind ?shot=cover|perfect|topple|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot (drop when the predicted landing point is over the tower), so the
// frame is what a short game really looks like and the same seed always gives the
// same frame. The end scene builds its game-over state directly, because no honest
// autopilot loses three cranes on schedule.

import { CONTAINER, FIELD, SCORE, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWind, windAccelNow, windKnotsRounded } from './wind.js';
import { craneAngleAt, predictLandingX, releaseBox, stepFallingBox } from './crane.js';
import { createTower, towerAimX, towerHeight, towerLandWindow, towerSeatBox, towerTopY } from './tower.js';
import { createShip, shipDeckCentreX, stepShip } from './ships.js';
import { createScore, scoreDrop, scoreNoteHeight, scoreWaveClear } from './score.js';
import { SCREEN_OVER, SCREEN_PLAY } from './render.js';

const COVER_SECONDS = 90;
const PERFECT_SECONDS = 60;
const TOPPLE_SECONDS = 60;

/** Put the world in a wave with a docked ship and an empty tower, ready to play. */
function resetForShot(world, rng, wave, windDirection) {
  world.time = 0;
  world.wave = wave;
  world.wind = createWind(rng, wave);
  if (windDirection) world.wind.direction = windDirection;
  world.ship = createShip(rng, wave);
  world.ship.state = 'docked';
  world.ship.stateT = 0;
  world.tower = createTower(shipDeckCentreX(world.ship));
  world.score = createScore();
  world.lives = 3;
  world.falling = null;
  world.debris = [];
  world.particles = [];
  world.banner = null;
  world.bannerT = 0;
  world.reason = null;
  world.reasonT = 0;
  world.shipLeaving = false;
  world.best = 1250;
  world.nextColour = rng.int(0, 7);
  world.nextNumber = 'DM-100';
}

/** One autopilot step: drop when the box would land within the perfect window. */
function autopilotDrop(world, rng) {
  if (world.falling) return;
  if (world.ship.state !== 'docked') return;
  const landY = towerTopY(world.tower);
  const predicted = predictLandingX(world.time, world.wave, windAccelNow(world.wind, world.time), landY);
  const aimX = towerAimX(world.tower);
  if (Math.abs(predicted - aimX) < 7) {
    world.falling = releaseBox(world.time, world.wave, rng, world.nextColour);
    world.falling.risky = Math.abs(craneAngleAt(world.time, world.wave)) > 0.45;
    world.nextColour = rng.int(0, 7);
  }
}

/** Step the falling box and seat it, exactly as the live game does. */
function stepShotFalling(world, dt) {
  if (!world.falling) return;
  const box = world.falling;
  stepFallingBox(box, dt, windAccelNow(world.wind, world.time));
  const topY = towerTopY(world.tower);
  if (box.y + CONTAINER.height / 2 >= topY && box.vy > 0) {
    const aimX = towerAimX(world.tower);
    const offset = box.x - aimX;
    const abs = Math.abs(offset);
    if (abs <= towerLandWindow(world.tower)) {
      const quality = abs <= CONTAINER.perfectWindow ? 'perfect' : 'plain';
      const gain = scoreDrop(world.score, quality, box.risky);
      towerSeatBox(world.tower, box, offset);
      scoreNoteHeight(world.score, towerHeight(world.tower));
      if (quality === 'perfect') {
        world.banner = gain.label;
        world.bannerColor = '#7dff9a';
        world.bannerT = 2;
      }
    } else {
      world.lives -= 1;
      world.score.perfectStreak = 0;
      world.reason = offset > 0 ? 'TERLALU KANAN' : 'TERLALU KIRI';
      world.reasonT = 2;
    }
    world.falling = null;
  } else if (box.y - CONTAINER.height / 2 > FIELD.seaY) {
    world.lives -= 1;
    world.score.perfectStreak = 0;
    world.falling = null;
  }
}

/** Advance the shot world one fixed step: clock, ship, falling box, timers. */
function stepShotWorld(world, dt) {
  world.time += dt;
  const prevShipX = world.ship.x;
  stepShip(world.ship, dt, world.time);
  const shipDx = world.ship.x - prevShipX;
  if (shipDx !== 0) {
    for (const box of world.tower.boxes) box.x += shipDx;
    world.tower.deckCentreX = shipDeckCentreX(world.ship);
  }
  stepShotFalling(world, dt);
  if (world.bannerT > 0) world.bannerT -= dt;
  if (world.reasonT > 0) world.reasonT -= dt;
}

/** Play the autopilot forward until the tower reaches `target` boxes or time runs out. */
function playUntilTower(world, rng, target, seconds) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    autopilotDrop(world, rng);
    stepShotWorld(world, STEP);
    if (towerHeight(world.tower) >= target) break;
    if (world.lives <= 0) break;
  }
}

/** The cover: mid-play, wave 3, a nine-box tower, the crane mid-swing, HUD complete. */
function stageCover(world, rng) {
  resetForShot(world, rng, 3, 1);
  playUntilTower(world, rng, 9, COVER_SECONDS);
  // A fresh box on the crane, mid-swing, so the frame is alive, not settled.
  world.falling = null;
  world.banner = null;
  world.reason = null;
  return { screen: SCREEN_PLAY };
}

/**
 * The perfect moment: wave 5, hard wind, a seven-box tower, and the frame frozen
 * just as a fifth perfect in a row seats — PERFECT x5 and RISKY both on screen.
 */
function stagePerfect(world, rng) {
  resetForShot(world, rng, 5, 1);
  playUntilTower(world, rng, 7, PERFECT_SECONDS);
  // Force the streak into its showcase: a fifth perfect in a row, at an extreme
  // swing, so the banner carries both PERFECT x5 and RISKY.
  world.score.perfectStreak = 4;
  const gain = scoreDrop(world.score, 'perfect', true);
  world.banner = `${gain.label}`;
  world.bannerColor = '#7dff9a';
  world.bannerT = 2;
  // Seat one more box by hand so the tower shows the fresh perfect on top.
  const top = world.tower.boxes[world.tower.boxes.length - 1];
  if (top) {
    towerSeatBox(world.tower, { x: top.x, colourIndex: world.nextColour, number: 'DM-777' }, 0);
    scoreNoteHeight(world.score, towerHeight(world.tower));
  }
  return { screen: SCREEN_PLAY };
}

/** The topple: a leaning six-box tower, a box tipping off the edge, splash below. */
function stageTopple(world, rng) {
  resetForShot(world, rng, 2, -1);
  playUntilTower(world, rng, 6, TOPPLE_SECONDS);
  // Lean the tower hard to the right by hand: the honest autopilot stacks too well.
  const boxes = world.tower.boxes;
  for (let i = 0; i < boxes.length; i += 1) {
    boxes[i].x += i * 7;
    boxes[i].tilt = 0.05;
  }
  // A box tipping off the right edge, halfway to the sea.
  const top = boxes[boxes.length - 1];
  const tipX = top ? top.x + 70 : FIELD.width / 2 + 120;
  world.debris = [{
    x: tipX,
    y: towerTopY(world.tower) - 90,
    vx: 150,
    vy: 60,
    angle: 0.7,
    spin: 1.8,
    colourIndex: 0,
    number: 'KM-214',
    state: 'debris',
  }];
  world.lives = 2;
  world.score.perfectStreak = 0;
  const knots = windKnotsRounded(world.wind, world.time);
  world.reason = `TERLALU KANAN — ANGIN ${knots} kn`;
  world.reasonT = 2;
  world.banner = null;
  return { screen: SCREEN_PLAY };
}

/** The end: the ship sailing away, the panel with the final score and the tower. */
function stageEnd(world, rng) {
  resetForShot(world, rng, 4, 1);
  // Nine boxes: the tallest tower that still fits the frame whole.
  playUntilTower(world, rng, 9, COVER_SECONDS);
  // A full ship sails: score the wave, then sail forward in real steps so the
  // tower rides along, and freeze mid-sail.
  scoreWaveClear(world.score);
  world.score.score = 1250;
  world.score.perfects = 9;
  world.score.bestCombo = 5;
  world.score.perfectStreak = 0;
  world.lives = 0;
  world.ship.state = 'sailing';
  world.ship.stateT = 0;
  world.ship.sailFromX = world.ship.x;
  for (let i = 0; i < Math.floor(0.9 / STEP); i += 1) {
    stepShotWorld(world, STEP);
  }
  world.best = 1250;
  world.banner = null;
  world.reason = null;
  return { screen: SCREEN_OVER };
}

/**
 * Set `world` to the named scene (cover, perfect, topple or end; any other name is
 * cover) and return the screen to draw over it.
 */
export function stageShot(name, world, rng) {
  const random = rng ?? createRandom(1);
  if (name === 'perfect') return stagePerfect(world, random);
  if (name === 'topple') return stageTopple(world, random);
  if (name === 'end') return stageEnd(world, random);
  return stageCover(world, random);
}
