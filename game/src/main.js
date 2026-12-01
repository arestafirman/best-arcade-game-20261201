// DOCKMASTER — boot and the one loop: input is read every frame, the world advances
// in fixed 1/60 s steps, and the renderer paints what is there. The game moves between
// four screens: title, play, paused and game over.
//
// One rule: SPACE or click drops the container swinging from the crane. Stack it on
// the ship; a box in the sea costs a crane. Three cranes, then the ship sails away.
//
// ?seed=N fixes the wind, colours and ship names. ?shot=cover|perfect|topple|end
// (with &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.

import { BEST_KEY, CONTAINER, CRANE, FIELD, SCORE, SHIP, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWind, windAccelNow, windKnotsRounded } from './wind.js';
import { craneAngleAt, releaseBox, stepFallingBox } from './crane.js';
import {
  createTower,
  towerAimX,
  towerHeight,
  towerIsToppling,
  towerLandWindow,
  towerSeatBox,
  towerTopY,
  towerTopple,
} from './tower.js';
import { createShip, shipDeckCentreX, shipIsGone, shipSailAway, stepShip } from './ships.js';
import { createScore, scoreDrop, scoreNoteHeight, scoreReset, scoreWaveClear } from './score.js';
import {
  audioClick,
  audioEnsure,
  audioHorn,
  audioPerfect,
  audioSplash,
  audioThud,
  audioTopple,
  createAudio,
} from './audio.js';
import { createRenderer, drawWorld, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const rng = createRandom(seed);
const renderer = createRenderer(canvas);
const audio = createAudio();

/** The whole run: one object the loop, the renderer and the shot stager share. */
function createWorld() {
  const world = {
    time: 0,
    wave: 1,
    wind: createWind(rng, 1),
    ship: createShip(rng, 1),
    tower: createTower(FIELD.width / 2),
    score: createScore(),
    lives: 3,
    falling: null,
    debris: [],
    particles: [],
    banner: null,
    bannerT: 0,
    bannerColor: null,
    reason: null,
    reasonT: 0,
    best: readBest(),
    screen: SCREEN_TITLE,
    nextColour: 0,
    nextNumber: 'DM-100',
    shipLeaving: false,
    overT: 0,
  };
  world.nextColour = rng.int(0, 7);
  world.nextNumber = nextBoxNumber();
  return world;
}

function nextBoxNumber() {
  const prefixes = ['DM', 'KM', 'SB', 'PL', 'CT', 'MV'];
  return `${prefixes[Math.floor(rng.next() * prefixes.length)]}-${String(Math.floor(rng.next() * 900) + 100)}`;
}

const world = createWorld();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

/** A burst of splash droplets where a box hit the sea. */
function addSplash(x, y, big) {
  const count = big ? 26 : 16;
  for (let i = 0; i < count; i += 1) {
    world.particles.push({
      kind: 'splash',
      x: x + (rng.next() - 0.5) * 60,
      y,
      vx: (rng.next() - 0.5) * 260,
      vy: -rng.next() * 320 - 60,
      size: 2 + rng.next() * 4,
      life: 0.7,
      maxLife: 0.7,
    });
  }
}

/** A puff of dust where a box seated, and sparks when it was perfect. */
function addLandingDust(x, y, perfect) {
  for (let i = 0; i < (perfect ? 14 : 8); i += 1) {
    world.particles.push({
      kind: perfect ? 'spark' : 'dust',
      x: x + (rng.next() - 0.5) * 90,
      y: y - CONTAINER.height / 2 + rng.next() * 8,
      vx: (rng.next() - 0.5) * 60,
      vy: -rng.next() * 40,
      size: perfect ? 2 + rng.next() * 3 : 3 + rng.next() * 5,
      life: 0.6,
      maxLife: 0.6,
    });
  }
}

function stepParticles(dt) {
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const p = world.particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      world.particles.splice(i, 1);
      continue;
    }
    p.vy += (p.kind === 'splash' ? 900 : 60) * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
}

function showBanner(text, color, seconds = 1.6) {
  world.banner = text;
  world.bannerColor = color;
  world.bannerT = seconds;
}

function showReason(text) {
  world.reason = text;
  world.reasonT = 2.4;
}

/** Drop the swinging box. The release angle decides the RISKY bonus. */
function dropBox() {
  if (world.falling) return;
  if (world.ship.state !== 'docked') return;
  const angle = craneAngleAt(world.time, world.wave);
  world.falling = releaseBox(world.time, world.wave, rng, world.nextColour);
  world.falling.risky = Math.abs(angle) > CRANE.riskyAngle;
  world.nextColour = rng.int(0, 7);
  world.nextNumber = nextBoxNumber();
  audioClick(audio);
}

/** A box was lost to the sea: splash, a reason, and one crane fewer. A tipping box
 * splashes when it hits the water, not here, so `splashNow` stays false for it. */
function loseBox(box, why, splashNow = true) {
  const knots = windKnotsRounded(world.wind, world.time);
  showReason(`${why} — ANGIN ${knots} kn`);
  if (splashNow) addSplash(box.x, FIELD.seaY + 4, true);
  audioSplash(audio);
  world.score.perfectStreak = 0;
  world.falling = null;
  world.lives -= 1;
  if (world.lives <= 0) endGame();
}

/** Resolve a falling box that reached the tower top or the deck. */
function landBox(box) {
  const aimX = towerAimX(world.tower);
  const offset = box.x - aimX;
  const abs = Math.abs(offset);
  if (abs <= CONTAINER.perfectWindow) {
    const gain = scoreDrop(world.score, 'perfect', box.risky);
    towerSeatBox(world.tower, box, offset);
    addLandingDust(box.x, towerTopY(world.tower), true);
    showBanner(gain.label, '#7dff9a');
    audioPerfect(audio);
    audioThud(audio);
  } else if (abs <= towerLandWindow(world.tower)) {
    const gain = scoreDrop(world.score, 'plain', box.risky);
    towerSeatBox(world.tower, box, offset);
    addLandingDust(box.x, towerTopY(world.tower), false);
    showBanner(gain.label, '#ffffff');
    audioThud(audio);
  } else {
    // Off the tower: it tips away and falls to the sea.
    box.state = 'tipping';
    box.spin = (offset > 0 ? 1 : -1) * 1.6;
    box.vy = -40;
    world.debris.push(box);
    world.falling = null;
    loseBox(box, offset > 0 ? 'TERLALU KANAN' : 'TERLALU KIRI', false);
    return;
  }
  scoreNoteHeight(world.score, towerHeight(world.tower));
  world.falling = null;
  if (towerIsToppling(world.tower)) {
    const debris = towerTopple(world.tower);
    world.debris.push(...debris);
    showReason('MENARA GOYAH — ROBOH!');
    audioTopple(audio);
    world.score.perfectStreak = 0;
    world.lives -= 1;
    if (world.lives <= 0) endGame();
    return;
  }
  if (towerHeight(world.tower) >= SHIP.capacity) {
    shipSailAway(world.ship);
    scoreWaveClear(world.score);
    showBanner(`KAPAL #${world.wave} PENUH! +${SCORE.waveBonus}`, '#ffd27a', 2.2);
    audioHorn(audio);
    world.shipLeaving = true;
  }
}

/** One fixed step of play: ship, falling box, debris, particles, timers. */
function stepPlay(dt) {
  world.time += dt;
  const prevShipX = world.ship.x;
  stepShip(world.ship, dt, world.time);
  const shipDx = world.ship.x - prevShipX;
  if (shipDx !== 0) {
    for (const box of world.tower.boxes) box.x += shipDx;
    world.tower.deckCentreX = shipDeckCentreX(world.ship);
  }
  if (world.shipLeaving && shipIsGone(world.ship)) {
    world.shipLeaving = false;
    world.wave += 1;
    world.wind = createWind(rng, world.wave);
    world.ship = createShip(rng, world.wave);
    world.tower = createTower(FIELD.width / 2);
    world.debris = [];
  }
  if (world.falling) {
    const box = world.falling;
    stepFallingBox(box, dt, windAccelNow(world.wind, world.time));
    const topY = towerTopY(world.tower);
    if (box.y + CONTAINER.height / 2 >= topY && box.vy > 0) {
      landBox(box);
    } else if (box.y - CONTAINER.height / 2 > FIELD.seaY) {
      loseBox(box, box.x < towerAimX(world.tower) ? 'TERLALU KIRI' : 'TERLALU KANAN');
    }
  }
  for (let i = world.debris.length - 1; i >= 0; i -= 1) {
    const d = world.debris[i];
    stepFallingBox(d, dt, windAccelNow(world.wind, world.time));
    if (d.y > FIELD.seaY + 6) {
      addSplash(d.x, FIELD.seaY + 4, false);
      world.debris.splice(i, 1);
    }
  }
  stepParticles(dt);
  if (world.bannerT > 0) world.bannerT -= dt;
  if (world.reasonT > 0) world.reasonT -= dt;
}

function startGame() {
  const best = world.best;
  const fresh = createWorld();
  fresh.best = best;
  Object.assign(world, fresh);
  world.screen = SCREEN_PLAY;
  announce(`Bermain. Kapal #1, 3 crane.`);
}

function endGame() {
  world.screen = SCREEN_OVER;
  world.overT = 0;
  if (world.score.score > world.best) {
    world.best = world.score.score;
    saveBest(world.best);
  }
  shipSailAway(world.ship);
  announce(`Game over. Skor ${world.score.score}. Terbaik ${world.best}.`);
}

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, world, rng);
  world.screen = scene.screen;
  let painted = 0;
  function paint() {
    drawWorld(renderer, world, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  // A demo tower behind the title, so the first frame is already a harbour.
  const demo = createWorld();
  demo.screen = SCREEN_TITLE;
  demo.ship.state = 'docked';
  demo.tower = createTower(FIELD.width / 2);
  for (let i = 0; i < 5; i += 1) {
    demo.tower.boxes.push({
      x: FIELD.width / 2 + (rng.next() - 0.5) * 24,
      y: FIELD.deckY - (i + 0.5) * CONTAINER.height,
      tilt: (rng.next() - 0.5) * 0.04,
      colourIndex: rng.int(0, 7),
      number: nextBoxNumber(),
    });
  }
  Object.assign(world, demo);
  world.screen = SCREEN_TITLE;

  function handleKey(event) {
    if (event.repeat) return;
    const key = event.key;
    if (key === ' ' || key === 'Enter') {
      event.preventDefault();
      if (screen === SCREEN_TITLE) {
        audioEnsure(audio);
        startGame();
        screen = SCREEN_PLAY;
      } else if (screen === SCREEN_PLAY) {
        dropBox();
      } else if (screen === SCREEN_OVER) {
        startGame();
        screen = SCREEN_PLAY;
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
      }
    } else if (key === 'r' || key === 'R') {
      if (screen !== SCREEN_TITLE) {
        startGame();
        screen = SCREEN_PLAY;
      }
    } else if (key === 'p' || key === 'P' || key === 'Escape') {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Jeda.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
      }
    } else if (key === 'm' || key === 'M') {
      audio.muted = !audio.muted;
      announce(audio.muted ? 'Suara mati.' : 'Suara hidup.');
    }
  }

  function handlePointer() {
    if (screen === SCREEN_TITLE) {
      audioEnsure(audio);
      startGame();
      screen = SCREEN_PLAY;
    } else if (screen === SCREEN_PLAY) {
      dropBox();
    } else if (screen === SCREEN_OVER) {
      startGame();
      screen = SCREEN_PLAY;
    } else if (screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
    }
  }

  document.addEventListener('keydown', handleKey);
  canvas.addEventListener('pointerdown', handlePointer);

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    if (screen === SCREEN_TITLE) {
      world.time += accumulator;
      accumulator = 0;
      stepShip(world.ship, 0, world.time);
    } else if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        stepPlay(STEP);
        accumulator -= STEP;
      }
      if (world.screen === SCREEN_OVER) screen = SCREEN_OVER;
    } else if (screen === SCREEN_OVER) {
      world.time += accumulator;
      accumulator = 0;
      world.overT += 0.016;
      const prevShipX = world.ship.x;
      stepShip(world.ship, 0.016, world.time);
      const shipDx = world.ship.x - prevShipX;
      for (const box of world.tower.boxes) box.x += shipDx;
      stepParticles(0.016);
    } else {
      accumulator = 0;
    }
    world.screen = screen;
    drawWorld(renderer, world, screen);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Jeda.');
    }
  });

  announce('Dockmaster. Tekan Spasi atau klik untuk mulai.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
