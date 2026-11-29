// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
// Lullock is a wind-down, so every speed here is slow on purpose: the ring turns at a
// gentle pace, pieces settle only after a calm dwell, and the light fades a little at a time.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The eight night pieces, in the order they are drawn around the dial. */
export const PIECES = [
  { id: 'crescent', name: 'crescent moon', tone: 523.25 }, // C5
  { id: 'star4', name: 'four-point star', tone: 587.33 }, // D5
  { id: 'star5', name: 'little star', tone: 659.25 }, // E5
  { id: 'cloud', name: 'cloud', tone: 783.99 }, // G5
  { id: 'drop', name: 'raindrop', tone: 880.0 }, // A5
  { id: 'planet', name: 'small planet', tone: 1046.5 }, // C6
  { id: 'comet', name: 'comet', tone: 1174.66 }, // D6
  { id: 'blossom', name: 'night blossom', tone: 1318.51 }, // E6
];

/** The dial: a ring of pieces turning around a moon that fills as the night settles. */
export const DIAL = {
  centreX: 640,
  centreY: 372,
  ringRadius: 218,
  pieceRadius: 34,
  slotRadius: 34,
  /** How close, in degrees, a piece must be to its home mark before it can settle. */
  settleToleranceDeg: 9,
  /** How long, in seconds, a piece must rest on its home mark before it settles. */
  dwellSeconds: 1.4,
  /** How near, in degrees, a piece must be for its home mark to glow a hint. */
  hintRangeDeg: 26,
  /** The fastest the ring may turn, in degrees per second, however hard it is pushed. */
  maxTurnDegPerSecond: 42,
  /** How quickly the ring eases toward the speed it is asked for. */
  easeRate: 3.2,
};

/** The dimming: each settled piece dims the scene a little more and quiets the hum. */
export const DIMMING = {
  /** Brightness left when every piece has settled (1 is the bright opening). */
  darkest: 0.42,
  /** How fast the light eases toward its target, per second. */
  easeRate: 0.45,
  /** The deepest the final dark overlay gets, as an alpha. */
  overlayMax: 0.34,
};

/** The closing breathing cue: three slow breaths, then goodnight. */
export const BREATH = {
  breaths: 3,
  inSeconds: 4,
  holdSeconds: 1,
  outSeconds: 6,
  /** Seconds of soft fade from the dial into the breathing screen. */
  fadeSeconds: 2.2,
};

/** The soft dusk palette, bright opening first, deepest night second. */
export const PALETTE = {
  skyTopBright: '#2e3560',
  skyTopDark: '#0d1024',
  skyBottomBright: '#7d6a94',
  skyBottomDark: '#232044',
  hillBright: '#3a3457',
  hillDark: '#14122b',
  ringBright: '#8f86b8',
  ringDark: '#4a4470',
  ringBandBright: '#4a4272',
  ringBandDark: '#241f45',
  slotBright: '#6d639c',
  slotDark: '#3b3468',
  pieceGlow: '#ffe9a8',
  textBright: '#f4ead6',
  textDark: '#c9bfa8',
  mutedBright: '#b9aecf',
  mutedDark: '#7d739e',
  moonBright: '#f7ecc8',
  moonDark: '#d9cba0',
  breathGlow: '#ffe6b0',
};

export const FONT = '"Georgia", "Times New Roman", serif';
export const FONT_SANS = 'system-ui, -apple-system, "Segoe UI", sans-serif';
