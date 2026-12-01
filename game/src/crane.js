// The gantry crane: a pendulum that carries one container on a cable. The swing is a
// driven sine, so its period never changes — the player learns the rhythm, and the
// only thing that grows with the wave is how far it swings. Dropping is one call:
// release() turns the swinging box into a falling one, keeping the swing's speed.

import { CONTAINER, CRANE, FIELD } from './config.js';

/** The crane's swing amplitude for this wave, in radians. */
export function craneAmplitude(wave) {
  return Math.min(
    CRANE.baseAmplitude + (wave - 1) * CRANE.amplitudePerWave,
    CRANE.maxAmplitude,
  );
}

/** The swing angle at this moment in the game, in radians (0 = hanging straight down). */
export function craneAngleAt(time, wave) {
  return craneAmplitude(wave) * Math.sin((time / CRANE.period) * Math.PI * 2);
}

/** The swing's angular speed at this moment, radians per second. */
export function craneAngleSpeedAt(time, wave) {
  return (
    craneAmplitude(wave) *
    ((Math.PI * 2) / CRANE.period) *
    Math.cos((time / CRANE.period) * Math.PI * 2)
  );
}

/** Where the hanging container's centre is at this moment. */
export function craneBoxCentre(time, wave) {
  const angle = craneAngleAt(time, wave);
  return {
    x: CRANE.pivotX + Math.sin(angle) * CRANE.cableLength,
    y: CRANE.pivotY + Math.cos(angle) * CRANE.cableLength,
    angle,
  };
}

/** A fresh falling container released from the crane at this moment. */
export function releaseBox(time, wave, rng, colourIndex) {
  const centre = craneBoxCentre(time, wave);
  const angleSpeed = craneAngleSpeedAt(time, wave);
  return {
    x: centre.x,
    y: centre.y,
    vx: angleSpeed * CRANE.cableLength * Math.cos(centre.angle),
    vy: 0,
    angle: centre.angle,
    spin: 0,
    colourIndex,
    number: makeBoxNumber(rng),
    state: 'falling',
  };
}

/** A stencil number for a fresh box, e.g. "DM-042". */
export function makeBoxNumber(rng) {
  const prefixes = ['DM', 'KM', 'SB', 'PL', 'CT', 'MV'];
  const prefix = prefixes[Math.floor(rng.next() * prefixes.length)];
  return `${prefix}-${String(Math.floor(rng.next() * 900) + 100)}`;
}

/**
 * Advance a falling box one fixed step. Wind pushes it sideways; gravity pulls it
 * down. Returns nothing — the caller checks landing against the tower and the sea.
 */
export function stepFallingBox(box, dt, windAccel) {
  box.vx += windAccel * dt;
  box.vy += CONTAINER.gravity * dt;
  box.x += box.vx * dt;
  box.y += box.vy * dt;
  box.angle += box.spin * dt;
}

/** Where a box released now would land, if the wind held steady: the autopilot's aim.
 * `landY` is the y of the surface it would land on (the tower top, or the deck). */
export function predictLandingX(time, wave, windAccel, landY = FIELD.deckY) {
  const centre = craneBoxCentre(time, wave);
  const vx0 = craneAngleSpeedAt(time, wave) * CRANE.cableLength * Math.cos(centre.angle);
  const fallHeight = landY - centre.y;
  const fallTime = Math.sqrt((2 * Math.max(0, fallHeight)) / CONTAINER.gravity);
  return centre.x + vx0 * fallTime + 0.5 * windAccel * fallTime * fallTime;
}
