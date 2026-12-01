// Scoring: every drop pays, a perfect drop pays by the combo, and risk pays extra.
// A perfect streak climbs x2, x3, then x5; one sloppy drop resets it to nothing.
// The score never hides how it was earned: each gain carries its own label.

import { SCORE } from './config.js';

/** A fresh scoreboard. */
export function createScore() {
  return {
    score: 0,
    perfectStreak: 0,
    bestCombo: 0,
    drops: 0,
    perfects: 0,
    maxHeight: 0,
    lastGain: null,
  };
}

/** The multiplier a perfect drop pays right now, by the streak after this drop. */
export function comboMultiplier(streak) {
  if (streak <= 0) return 1;
  const index = Math.min(streak - 1, SCORE.comboSteps.length - 1);
  return SCORE.comboSteps[index];
}

/**
 * Score a landed box. `quality` is 'perfect' or 'plain'; `risky` is true when the
 * drop was released at an extreme swing. Returns the gain { points, label }.
 */
export function scoreDrop(score, quality, risky) {
  score.drops += 1;
  let points;
  let label;
  if (quality === 'perfect') {
    score.perfectStreak += 1;
    score.perfects += 1;
    if (score.perfectStreak > score.bestCombo) score.bestCombo = score.perfectStreak;
    const mult = comboMultiplier(score.perfectStreak);
    points = SCORE.dropPoints * mult;
    label = `PERFECT DROP x${mult}  +${points}`;
  } else {
    score.perfectStreak = 0;
    points = SCORE.dropPoints;
    label = `+${points}`;
  }
  if (risky) {
    points += SCORE.riskyBonus;
    label += `  RISKY +${SCORE.riskyBonus}`;
  }
  score.score += points;
  score.lastGain = { points, label, at: performance.now() };
  return { points, label };
}

/** The wave-clear bonus when a ship sails away full. */
export function scoreWaveClear(score) {
  score.score += SCORE.waveBonus;
  score.lastGain = { points: SCORE.waveBonus, label: `KAPAL PENUH! +${SCORE.waveBonus}`, at: performance.now() };
  return SCORE.waveBonus;
}

/** Track the tallest tower reached, in boxes. */
export function scoreNoteHeight(score, height) {
  if (height > score.maxHeight) score.maxHeight = height;
}

/** Reset the run's score, keeping nothing but a fresh board. */
export function scoreReset(score) {
  score.score = 0;
  score.perfectStreak = 0;
  score.bestCombo = 0;
  score.drops = 0;
  score.perfects = 0;
  score.maxHeight = 0;
  score.lastGain = null;
}
