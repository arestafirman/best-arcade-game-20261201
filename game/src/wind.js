// Wind: the push that bends every falling container sideways. Each wave sets a base
// speed in knots; a slow gust breathes on top of it, so the arrow the player reads is
// the truth, not a decoration — the same number drives the physics.

import { WIND } from './config.js';

/** The wind for a wave: base knots that grow with the wave, plus a gust phase. */
export function createWind(rng, wave) {
  const base = Math.min(
    WIND.firstWaveKnots + (wave - 1) * WIND.baseKnotsPerWave,
    WIND.maxKnots,
  );
  return {
    wave,
    baseKnots: base,
    gustPhase: rng.range(0, Math.PI * 2),
    direction: rng.next() < 0.5 ? -1 : 1,
  };
}

/** Knots right now, base plus the slow gust at this moment in the game. */
export function windKnotsNow(wind, time) {
  const gust = Math.sin((time / WIND.gustPeriod) * Math.PI * 2 + wind.gustPhase) * WIND.gustKnots;
  return Math.max(0, wind.baseKnots + gust);
}

/** Sideways acceleration on a falling box, px/s^2, at this moment in the game. */
export function windAccelNow(wind, time) {
  return wind.direction * windKnotsNow(wind, time) * WIND.accelPerKnot;
}

/** The arrow the HUD draws: 'left', 'right' or 'calm'. */
export function windArrow(wind, time) {
  if (windKnotsNow(wind, time) < 1) return 'calm';
  return wind.direction < 0 ? 'left' : 'right';
}

/** The whole knots number the HUD prints, rounded. */
export function windKnotsRounded(wind, time) {
  return Math.round(windKnotsNow(wind, time));
}
