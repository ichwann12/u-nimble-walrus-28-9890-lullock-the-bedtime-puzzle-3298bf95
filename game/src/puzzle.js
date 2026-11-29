// The puzzle itself: one slow ring of night pieces turning around a moon, and the rules
// that settle them. There is no score, no timer and no fail state — a piece settles when
// the player turns the ring until it rests on its matching home mark, and each settled
// piece dims the night a little further. When the last piece settles, the session drifts
// into the breathing cue.

import { BREATH, DIAL, DIMMING, PIECES, STEP } from './config.js';
import { wrapDegrees } from './random.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_BREATH = 'breath';
export const PHASE_GOODNIGHT = 'goodnight';

/** A piece's home mark sits at this angle on the dial; pieces start turned away from home. */
const HOME_ANGLES = [0, 48, 96, 141, 189, 237, 282, 327];

/** Make a fresh session: the ring, the pieces, the light, and where the night is up to. */
export function createSession(random) {
  // Each piece starts on its own part of the ring — far from the other pieces and far
  // from its own home mark — so no two pieces ever sit on top of each other and every
  // piece needs a real turn to settle. Rejection sampling, on the seeded random, so a
  // seed always lays the same night out.
  const taken = [];
  const pieces = PIECES.map((piece, index) => {
    const ringAngle = pickStartAngle(random, HOME_ANGLES[index], taken);
    taken.push(ringAngle);
    return {
      ...piece,
      homeAngle: HOME_ANGLES[index],
      // The angle the piece sits at on the ring itself, before the ring turns.
      ringAngle,
      settled: false,
      // Seconds this piece has rested on its home mark without drifting off.
      dwell: 0,
      // A soft pulse that plays once when the piece settles.
      settlePulse: 0,
    };
  });
  const stars = [];
  for (let index = 0; index < 110; index += 1) {
    stars.push({
      x: random() * 1280,
      y: random() * 620,
      radius: 0.6 + random() * 1.5,
      phase: random() * Math.PI * 2,
      speed: 0.25 + random() * 0.5,
    });
  }
  return {
    phase: PHASE_TITLE,
    pieces,
    stars,
    // Degrees the ring has turned from its starting place.
    ringTurn: 0,
    // Degrees per second the ring is turning now; eased toward what the player asks.
    ringVelocity: 0,
    // Seconds since the session began, for the stars' slow twinkle.
    time: 0,
    // 0 is the bright opening, 1 the deepest night; eased toward the settled count.
    dim: 0,
    // Seconds spent in the breathing cue, once it begins.
    breathTime: 0,
    // Seconds of the soft fade from the dial into the breathing screen.
    breathFade: 0,
  };
}

/** Pick a starting angle for a piece: far from its home mark and from the other pieces. */
function pickStartAngle(random, homeAngle, taken) {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const angle = Math.floor(random() * 360);
    if (Math.abs(wrapDegrees(angle - homeAngle)) < 25) continue;
    let clear = true;
    for (const other of taken) {
      if (Math.abs(wrapDegrees(angle - other)) < 28) {
        clear = false;
        break;
      }
    }
    if (clear) return angle;
  }
  return wrapDegrees(homeAngle + 150);
}

/** Where a piece sits on the screen right now, in degrees around the dial's centre. */
export function pieceAngle(session, piece) {
  return wrapDegrees(piece.ringAngle + session.ringTurn);
}

/** How far, in degrees, a piece is from its home mark right now. */
export function distanceFromHome(session, piece) {
  return Math.abs(wrapDegrees(pieceAngle(session, piece) - piece.homeAngle));
}

/** How many pieces have settled into their home marks. */
export function settledCount(session) {
  let count = 0;
  for (const piece of session.pieces) if (piece.settled) count += 1;
  return count;
}

/** The piece nearest its home mark that has not settled yet, or null when all have. */
export function nearestUnsettled(session) {
  let nearest = null;
  let nearestDistance = Infinity;
  for (const piece of session.pieces) {
    if (piece.settled) continue;
    const distance = distanceFromHome(session, piece);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearest = piece;
    }
  }
  return nearest;
}

/**
 * One fixed step of the puzzle. `turn` is the turn the player asks for this step, in
 * degrees per second (positive turns the ring clockwise); it is eased and capped, so the
 * ring never hurries. Returns the piece that settled on this step, or null.
 */
export function stepSession(session, turn) {
  session.time += STEP;
  const target = Math.max(-DIAL.maxTurnDegPerSecond, Math.min(DIAL.maxTurnDegPerSecond, turn));
  session.ringVelocity += (target - session.ringVelocity) * Math.min(1, DIAL.easeRate * STEP);
  session.ringTurn = wrapDegrees(session.ringTurn + session.ringVelocity * STEP);

  // The light eases toward one step darker for every settled piece.
  const dimTarget = (settledCount(session) / session.pieces.length) * 1;
  session.dim += (dimTarget - session.dim) * Math.min(1, DIMMING.easeRate * STEP);

  let settledNow = null;
  for (const piece of session.pieces) {
    if (piece.settlePulse > 0) piece.settlePulse = Math.max(0, piece.settlePulse - STEP / 1.6);
    if (piece.settled) continue;
    if (distanceFromHome(session, piece) <= DIAL.settleToleranceDeg) {
      piece.dwell += STEP;
      if (piece.dwell >= DIAL.dwellSeconds) {
        piece.settled = true;
        piece.settlePulse = 1;
        piece.dwell = 0;
        settledNow = piece;
      }
    } else {
      piece.dwell = 0;
    }
  }

  if (session.phase === PHASE_PLAY && settledCount(session) === session.pieces.length) {
    session.phase = PHASE_BREATH;
    session.breathTime = 0;
    session.breathFade = 0;
  }
  if (session.phase === PHASE_BREATH) {
    session.breathTime += STEP;
    session.breathFade = Math.min(1, session.breathFade + STEP / BREATH.fadeSeconds);
    const total = BREATH.breaths * (BREATH.inSeconds + BREATH.holdSeconds + BREATH.outSeconds);
    if (session.breathTime >= total) session.phase = PHASE_GOODNIGHT;
  }
  return settledNow;
}

/** Begin the puzzle from the title screen. */
export function beginSession(session) {
  if (session.phase === PHASE_TITLE) session.phase = PHASE_PLAY;
}

/** Start a fresh night after goodnight, keeping the same scattered sky. */
export function restartSession(session, random) {
  const fresh = createSession(random);
  fresh.stars = session.stars;
  fresh.phase = PHASE_PLAY;
  return fresh;
}
