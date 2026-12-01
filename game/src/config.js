// DOCKMASTER — every tuning number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends
// on the screen size. One rule: press SPACE (or click) to drop the container swinging
// from the crane — stack it on the ship, never in the sea.

export const FIELD = { width: 1280, height: 720, seaY: 600, deckY: 556 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const LIVES = 3;

/** One container: the box the crane carries and the tower is built from. */
export const CONTAINER = {
  width: 112,
  height: 46,
  /** Pixels a dropped box may sit off-centre and still count as a perfect drop. */
  perfectWindow: 26,
  /** Pixels off-centre a box may sit and still land on the box below it. The box
   * tips once its centre passes the edge of what it lands on. */
  landWindowTower: 52,
  /** The same, for the first box: the whole deck is its support, so the window is
   * the deck's half width less a small margin. */
  landWindowDeck: 220,
  /** Fall acceleration, px/s^2. */
  gravity: 1500,
};

/** The swinging crane: a pendulum driven by a sine, so the swing is readable and fair. */
export const CRANE = {
  pivotX: 640,
  pivotY: 80,
  cableLength: 178,
  /** Swing period in seconds; the amplitude grows with the wave (see crane.js). */
  period: 2.6,
  baseAmplitude: 0.3,
  amplitudePerWave: 0.035,
  maxAmplitude: 0.58,
  /** A drop counts as RISKY when the swing angle is past this (radians) at release. */
  riskyAngle: 0.45,
};

/** Wind: knots per wave, plus a slow gust that breathes in and out. */
export const WIND = {
  baseKnotsPerWave: 2,
  firstWaveKnots: 2,
  maxKnots: 18,
  /** Pixels of sideways push per knot, per second squared, on a falling box. */
  accelPerKnot: 7,
  gustKnots: 3,
  gustPeriod: 7,
};

/** One ship (one wave): how many boxes fill it before it sails away. */
export const SHIP = {
  capacity: 8,
  hullWidth: 560,
  hullHeight: 92,
  /** How far the ship drifts sideways from its mooring, in pixels, per wave. */
  driftPerWave: 7,
  maxDrift: 46,
  /** How fast the ship drifts, radians per second. */
  driftSpeed: 0.35,
  /** Sail-away and arrival times, seconds. */
  sailSeconds: 2.4,
  arriveSeconds: 1.8,
};

/** Scoring: a plain drop pays 10; a perfect drop pays 10 x the combo step. */
export const SCORE = {
  dropPoints: 10,
  /** Combo step by perfect streak: streak 1 -> x2, 2 -> x3, 3 or more -> x5. */
  comboSteps: [2, 3, 5],
  riskyBonus: 50,
  waveBonus: 200,
  /** Real-world height of one stacked container, metres, for the game-over panel. */
  metresPerContainer: 2.6,
};

/** Tower stability: the mean offset of the stack from the deck centre that topples it. */
export const TOWER = {
  toppleMeanOffset: 34,
  minStackToTopple: 4,
};

export const PALETTE = {
  skyTop: '#241145',
  skyMid: '#7b2d8b',
  skyLow: '#e8635c',
  horizon: '#f7a54a',
  sun: '#ffd27a',
  sunGlow: 'rgba(255, 190, 90, 0.35)',
  city: '#1c1030',
  cityWindow: '#ffd27a',
  craneDark: '#241a33',
  craneYellow: '#f2b234',
  seaDeep: '#16324f',
  sea: '#1d4a6e',
  seaLight: '#3f7ba6',
  foam: '#bfe3f2',
  hull: '#232833',
  hullRed: '#8e2f2f',
  deck: '#3a4152',
  cable: '#d8dee8',
  text: '#ffffff',
  textDark: '#1c1030',
  muted: '#e8d5e8',
  danger: '#ff5a4e',
  good: '#7dff9a',
  panel: 'rgba(20, 10, 40, 0.82)',
  panelEdge: '#f2b234',
};

export const CONTAINER_COLORS = [
  '#e2483d', // dock red
  '#2f7fe0', // harbour blue
  '#37a35a', // crane green
  '#f2b234', // sunset yellow
  '#e07020', // rust orange
  '#8e44ad', // dusk purple
  '#17a2b8', // sea teal
  '#d6336c', // signal pink
];

/** Container stencil prefixes: every box carries a readable number. */
export const CONTAINER_PREFIXES = ['DM', 'KM', 'SB', 'PL', 'CT', 'MV'];

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'dockmaster.best';
