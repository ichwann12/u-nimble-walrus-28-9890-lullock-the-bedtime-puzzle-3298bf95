// The dimming: how the night darkens and quiets as pieces settle. The session's dim
// level (0 at the bright opening, 1 at the deepest night) eases toward its target in
// puzzle.js; this file turns that level into colours and a quiet level, so the change is
// always smooth and never jumps. The palette stays readable as it darkens: the text and
// the pieces keep a warm glow while the sky falls away behind them.

import { DIMMING, PALETTE } from './config.js';

/** Parse a #rrggbb or rgb(r, g, b) colour into its red, green and blue parts. */
function parseColor(colour) {
  if (colour.startsWith('#')) {
    return [
      Number.parseInt(colour.slice(1, 3), 16),
      Number.parseInt(colour.slice(3, 5), 16),
      Number.parseInt(colour.slice(5, 7), 16),
    ];
  }
  const match = colour.match(/rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/);
  if (!match) return [0, 0, 0];
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

/** Blend two colours: `amount` 0 gives `bright`, 1 gives `dark`. */
export function blendHex(bright, dark, amount) {
  const from = parseColor(bright);
  const to = parseColor(dark);
  const mixed = from.map((value, index) => Math.round(value + (to[index] - value) * amount));
  return `rgb(${mixed[0]}, ${mixed[1]}, ${mixed[2]})`;
}

/** The sky's colour at a height down the screen (`fraction` 0 at the top, 1 at the bottom). */
export function skyColorAt(session, fraction) {
  const dim = session.dim;
  const top = blendHex(PALETTE.skyTopBright, PALETTE.skyTopDark, dim);
  const bottom = blendHex(PALETTE.skyBottomBright, PALETTE.skyBottomDark, dim);
  return blendHex(top, bottom, fraction);
}

/** How bright the scene is right now: 1 at the opening, DIMMING.darkest at the deepest night. */
export function brightness(session) {
  return 1 - (1 - DIMMING.darkest) * session.dim;
}

/** How strong the final dark overlay is right now, as an alpha from 0 to DIMMING.overlayMax. */
export function overlayAlpha(session) {
  return DIMMING.overlayMax * session.dim;
}

/** How loud the night should be right now: 1 at the opening, fading to a whisper. */
export function quietLevel(session) {
  return 1 - 0.82 * session.dim;
}

/** The sky, hill, ring and text colours for this moment of the night. */
export function nightPalette(session) {
  const dim = session.dim;
  return {
    skyTop: blendHex(PALETTE.skyTopBright, PALETTE.skyTopDark, dim),
    skyBottom: blendHex(PALETTE.skyBottomBright, PALETTE.skyBottomDark, dim),
    hill: blendHex(PALETTE.hillBright, PALETTE.hillDark, dim),
    ring: blendHex(PALETTE.ringBright, PALETTE.ringDark, dim),
    ringBand: blendHex(PALETTE.ringBandBright, PALETTE.ringBandDark, dim),
    slot: blendHex(PALETTE.slotBright, PALETTE.slotDark, dim),
    text: blendHex(PALETTE.textBright, PALETTE.textDark, dim),
    muted: blendHex(PALETTE.mutedBright, PALETTE.mutedDark, dim),
    moon: blendHex(PALETTE.moonBright, PALETTE.moonDark, dim),
  };
}
