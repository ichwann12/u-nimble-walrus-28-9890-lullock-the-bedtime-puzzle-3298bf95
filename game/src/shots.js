// The screenshot scenes behind ?shot=start|mid|late|breath. Each one plays the real
// rules forward from a fresh session for a fixed number of steps, steered by a simple
// autopilot — turn the ring toward the nearest unsettled piece's home, rest there until
// it settles, then turn to the next — so every frame is what a real session looks like
// and the same seed always gives the same frame.

import { BREATH, DIAL, STEP } from './config.js';
import { distanceFromHome, nearestUnsettled, settledCount, stepSession, PHASE_BREATH } from './puzzle.js';
import { wrapDegrees } from './random.js';

/** The autopilot's turn: toward the nearest piece's home, then hold still to let it settle. */
function autopilotTurn(session) {
  const piece = nearestUnsettled(session);
  if (!piece) return 0;
  const distance = distanceFromHome(session, piece);
  if (distance <= DIAL.settleToleranceDeg) return 0;
  // The ring turn that brings this piece home, as a gentle speed toward it.
  const homeTurn = wrapDegrees(piece.homeAngle - piece.ringAngle - session.ringTurn);
  const speed = Math.max(10, Math.min(DIAL.maxTurnDegPerSecond, Math.abs(homeTurn) * 1.5));
  return homeTurn > 0 ? speed : -speed;
}

/** Play the session forward until `count` pieces have settled, then let the light catch up. */
function settlePieces(session, count, letLightCatchUp = true) {
  const limit = 60 * 240;
  for (let step = 0; step < limit && settledCount(session) < count; step += 1) {
    stepSession(session, autopilotTurn(session));
  }
  if (!letLightCatchUp) return;
  // Let the dimming ease all the way to its target, so the frame shows the true light.
  for (let step = 0; step < 60 * 12; step += 1) stepSession(session, 0);
}

/** Play the breathing cue forward until the first breath is halfway through its inhale. */
function settleIntoBreath(session) {
  // No light catch-up here: the breath's own first two seconds ease the dim the rest
  // of the way, and the catch-up would have run the cue past its first inhale.
  settlePieces(session, session.pieces.length, false);
  const inhaleTarget = BREATH.inSeconds / 2;
  for (let step = 0; step < 60 * 60 && session.phase === PHASE_BREATH && session.breathTime < inhaleTarget; step += 1) {
    stepSession(session, 0);
  }
}

/**
 * Set `session` to the named scene (start, mid, late or breath; any other name is start)
 * and return the phase to draw over it.
 */
export function stageShot(name, session) {
  if (name === 'mid') {
    session.phase = 'play';
    settlePieces(session, 4);
    return session.phase;
  }
  if (name === 'late') {
    session.phase = 'play';
    settlePieces(session, 7);
    return session.phase;
  }
  if (name === 'breath') {
    session.phase = 'play';
    settleIntoBreath(session);
    return session.phase;
  }
  // start: the bright opening, a few seconds in so the stars have begun to twinkle.
  for (let step = 0; step < 5 / STEP; step += 1) stepSession(session, 0);
  return session.phase;
}
