// The tower: the stack of containers standing on the ship's deck. Each box remembers
// how far off-centre it landed; the mean offset is the tower's lean, and a lean past
// the limit topples the top of the stack into the sea. The tower never lies: the
// height the game-over panel prints is this stack, counted.

import { CONTAINER, FIELD, TOWER } from './config.js';

/** An empty tower standing on a deck centred at `deckCentreX`. */
export function createTower(deckCentreX) {
  return { deckCentreX, boxes: [] };
}

/** The y of the top of the tower (the deck when it is empty). */
export function towerTopY(tower) {
  return FIELD.deckY - tower.boxes.length * CONTAINER.height;
}

/** The x the next box should aim for: the top box's centre, or the deck centre. */
export function towerAimX(tower) {
  const top = tower.boxes[tower.boxes.length - 1];
  return top ? top.x : tower.deckCentreX;
}

/** The tower's height in boxes. */
export function towerHeight(tower) {
  return tower.boxes.length;
}

/** How far off-centre a box may land and still stay: the deck's window for the
 * first box, the box-below window once the tower has started. */
export function towerLandWindow(tower) {
  return tower.boxes.length === 0 ? CONTAINER.landWindowDeck : CONTAINER.landWindowTower;
}

/** The tower's lean: the signed mean step between stacked boxes, in pixels. A box
 * on the wide deck does not count — only the steps above it lean the tower. */
export function towerLean(tower) {
  const n = tower.boxes.length;
  if (n < 2) return 0;
  let sum = 0;
  for (let i = 1; i < n; i += 1) sum += tower.boxes[i].x - tower.boxes[i - 1].x;
  return sum / (n - 1);
}

/** The tower's wobble: the mean absolute step between stacked boxes. A zigzag
 * stack is as unstable as one leaning one way. */
export function towerWobble(tower) {
  const n = tower.boxes.length;
  if (n < 2) return 0;
  let sum = 0;
  for (let i = 1; i < n; i += 1) sum += Math.abs(tower.boxes[i].x - tower.boxes[i - 1].x);
  return sum / (n - 1);
}

/** True when the wobble is past the limit and the stack is tall enough to fall. */
export function towerIsToppling(tower) {
  return (
    tower.boxes.length >= TOWER.minStackToTopple &&
    towerWobble(tower) > TOWER.toppleMeanOffset
  );
}

/** Seat a landed box on the tower, keeping its landing offset and a slight tilt. */
export function towerSeatBox(tower, box, offset) {
  tower.boxes.push({
    x: box.x,
    y: towerTopY(tower) - CONTAINER.height / 2,
    tilt: Math.max(-0.06, Math.min(0.06, offset * 0.0012)),
    colourIndex: box.colourIndex,
    number: box.number,
  });
}

/**
 * Topple the tower: the top three boxes (or all but one) come off as debris the
 * renderer drops into the sea. Returns the debris boxes.
 */
export function towerTopple(tower) {
  const count = Math.min(3, tower.boxes.length - 1);
  const debris = [];
  for (let i = 0; i < count; i += 1) {
    const box = tower.boxes.pop();
    debris.push({
      x: box.x,
      y: box.y,
      vx: (towerLean(tower) >= 0 ? 1 : -1) * (90 + i * 40),
      vy: -60 - i * 30,
      angle: box.tilt,
      spin: (towerLean(tower) >= 0 ? 1 : -1) * (0.9 + i * 0.4),
      colourIndex: box.colourIndex,
      number: box.number,
      state: 'debris',
    });
  }
  return debris;
}

/** The tower's height in metres, for the game-over panel. */
export function towerMetres(tower, metresPerContainer) {
  return (tower.boxes.length * metresPerContainer).toFixed(1);
}
