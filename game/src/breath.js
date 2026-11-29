// The closing breathing cue: three slow breaths, then goodnight. Each breath is a slow
// inhale, a short hold, and a longer exhale, and the circle on screen grows and shrinks
// with it. The cue is pure timing — render.js asks this file how far through the breath
// the night is, and what the words should say — so the cue stays steady whatever the
// display's frame rate.

import { BREATH } from './config.js';

const BREATH_SECONDS = BREATH.inSeconds + BREATH.holdSeconds + BREATH.outSeconds;

/** Which breath the session is on (1-based), from the seconds spent breathing. */
export function breathNumber(breathTime) {
  return Math.min(BREATH.breaths, Math.floor(breathTime / BREATH_SECONDS) + 1);
}

/** Where the current breath is: 'in', 'hold' or 'out', and how far through that part. */
export function breathPhase(breathTime) {
  const within = breathTime % BREATH_SECONDS;
  if (within < BREATH.inSeconds) return { part: 'in', progress: within / BREATH.inSeconds };
  if (within < BREATH.inSeconds + BREATH.holdSeconds) {
    return { part: 'hold', progress: (within - BREATH.inSeconds) / BREATH.holdSeconds };
  }
  return {
    part: 'out',
    progress: (within - BREATH.inSeconds - BREATH.holdSeconds) / BREATH.outSeconds,
  };
}

/** The words the screen shows for this moment of the breath. */
export function breathWords(breathTime) {
  const { part } = breathPhase(breathTime);
  if (part === 'in') return 'breathe in…';
  if (part === 'hold') return 'hold…';
  return 'breathe out…';
}

/**
 * How big the breathing circle is, from 0 (smallest, breath out) to 1 (fullest, breath
 * in). The rise is eased so the circle never jumps, and it rests full through the hold.
 */
export function breathCircleSize(breathTime) {
  const { part, progress } = breathPhase(breathTime);
  if (part === 'in') {
    const eased = progress * progress * (3 - 2 * progress);
    return 0.32 + 0.68 * eased;
  }
  if (part === 'hold') return 1;
  const eased = progress * progress * (3 - 2 * progress);
  return 1 - 0.68 * eased;
}

/** True once the three breaths are done and the night is ready to say goodnight. */
export function breathDone(breathTime) {
  return breathTime >= BREATH.breaths * BREATH_SECONDS;
}
