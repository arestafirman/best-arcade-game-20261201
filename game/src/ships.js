// Ships: one per wave. A ship drifts slowly at its mooring and rocks a little harder
// each wave, so the deck the player aims at never sits still. A full ship sails away
// to the right and the next one steams in from the left; the tower goes with it.

import { FIELD, SHIP } from './config.js';

const SHIP_NAMES = [
  'SENJA RAYA',
  'KALA JINGGA',
  'PELITA LAUT',
  'BARA SENJA',
  'OMBAK EMAS',
  'CANDRA KIRANA',
  'SRI TANJUNG',
  'NUSA INDAH',
];

/** A ship moored at the dock for this wave. */
export function createShip(rng, wave) {
  const drift = Math.min(SHIP.driftPerWave * (wave - 1), SHIP.maxDrift);
  return {
    name: SHIP_NAMES[(wave - 1) % SHIP_NAMES.length],
    wave,
    baseX: FIELD.width / 2,
    x: FIELD.width / 2,
    drift,
    driftPhase: rng.range(0, Math.PI * 2),
    rock: 0.008 + wave * 0.002,
    state: 'arriving',
    stateT: 0,
    sailFromX: FIELD.width / 2,
  };
}

/** Advance the ship one fixed step: drift at mooring, sail away, or steam in. */
export function stepShip(ship, dt, time) {
  ship.stateT += dt;
  if (ship.state === 'docked') {
    ship.x =
      ship.baseX + Math.sin(time * SHIP.driftSpeed + ship.driftPhase) * ship.drift;
  } else if (ship.state === 'sailing') {
    const t = Math.min(1, ship.stateT / SHIP.sailSeconds);
    const eased = t * t * (3 - 2 * t);
    ship.x = ship.sailFromX + eased * 980;
  } else if (ship.state === 'arriving') {
    const t = Math.min(1, ship.stateT / SHIP.arriveSeconds);
    const eased = 1 - (1 - t) * (1 - t);
    ship.x = -SHIP.hullWidth / 2 + eased * (ship.baseX + SHIP.hullWidth / 2);
    if (t >= 1) {
      ship.state = 'docked';
      ship.stateT = 0;
    }
  }
}

/** Send this ship sailing away with whatever tower stands on it. */
export function shipSailAway(ship) {
  ship.state = 'sailing';
  ship.stateT = 0;
  ship.sailFromX = ship.x;
}

/** The deck centre the tower stands on, right now. */
export function shipDeckCentreX(ship) {
  return ship.x;
}

/** The ship's roll right now, in radians — drawn, never felt in the physics. */
export function shipRoll(ship, time) {
  if (ship.state !== 'docked') return 0;
  return Math.sin(time * 0.9 + ship.driftPhase) * ship.rock;
}

/** True once a sailing ship is far enough off-screen to be replaced. */
export function shipIsGone(ship) {
  return ship.state === 'sailing' && ship.stateT >= SHIP.sailSeconds;
}
