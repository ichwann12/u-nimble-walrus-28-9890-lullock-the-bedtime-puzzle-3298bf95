// The painting: a soft dusk sky, a ring of night pieces turning around a moon, and the
// words that carry the session from its bright opening to the breathing cue. Everything
// is drawn on one canvas in a fixed 1280x720 logical area, scaled to the window, in the
// palette dimming.js hands over for this moment of the night.

import { BREATH, DIAL, FIELD, FONT, FONT_SANS, PALETTE } from './config.js';
import { breathCircleSize, breathNumber, breathWords } from './breath.js';
import { brightness, nightPalette, overlayAlpha, skyColorAt } from './dimming.js';
import { distanceFromHome, pieceAngle, settledCount, PHASE_BREATH, PHASE_GOODNIGHT, PHASE_PLAY, PHASE_TITLE } from './puzzle.js';

export const SCREEN_TITLE = PHASE_TITLE;
export const SCREEN_PLAY = PHASE_PLAY;
export const SCREEN_BREATH = PHASE_BREATH;
export const SCREEN_GOODNIGHT = PHASE_GOODNIGHT;

const TAU = Math.PI * 2;

/** Degrees to radians. */
function radians(degrees) {
  return (degrees * Math.PI) / 180;
}

/** Where a point at `angle` degrees around the dial's centre sits, in canvas pixels. */
function dialPoint(angleDegrees, radius) {
  const angle = radians(angleDegrees);
  return {
    x: DIAL.centreX + radius * Math.cos(angle),
    y: DIAL.centreY + radius * Math.sin(angle),
  };
}

// ---- the eight night pieces, each drawn centred at (0, 0) in the given colour ----

/** A crescent moon: one disc with an offset disc cut from it, drawn in a single fill. */
function drawCrescent(ctx, size, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(0, 0, size, 0, TAU);
  ctx.arc(size * 0.55, -size * 0.25, size * 0.85, 0, TAU, true);
  ctx.fill('evenodd');
}

/** A four-point star, the sparkle kind. */
function drawStar4(ctx, size, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(size * 0.22, -size * 0.22, size, 0);
  ctx.quadraticCurveTo(size * 0.22, size * 0.22, 0, size);
  ctx.quadraticCurveTo(-size * 0.22, size * 0.22, -size, 0);
  ctx.quadraticCurveTo(-size * 0.22, -size * 0.22, 0, -size);
  ctx.fill();
}

/** A small five-point star. */
function drawStar5(ctx, size, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  for (let point = 0; point < 10; point += 1) {
    const radius = point % 2 === 0 ? size : size * 0.45;
    const angle = -Math.PI / 2 + (point * Math.PI) / 5;
    const x = radius * Math.cos(angle);
    const y = radius * Math.sin(angle);
    if (point === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

/** A soft cloud of three round puffs. */
function drawCloud(ctx, size, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(-size * 0.55, size * 0.25, size * 0.5, 0, TAU);
  ctx.arc(0, -size * 0.2, size * 0.62, 0, TAU);
  ctx.arc(size * 0.55, size * 0.25, size * 0.5, 0, TAU);
  ctx.fill();
  ctx.fillRect(-size * 1.05, size * 0.15, size * 2.1, size * 0.55);
}

/** A raindrop, round below and pointed above. */
function drawDrop(ctx, size, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(size * 0.85, size * 0.1, size * 0.55, size * 0.55);
  ctx.quadraticCurveTo(size * 0.2, size * 0.95, 0, size * 0.95);
  ctx.quadraticCurveTo(-size * 0.2, size * 0.95, -size * 0.55, size * 0.55);
  ctx.quadraticCurveTo(-size * 0.85, size * 0.1, 0, -size);
  ctx.fill();
}

/** A small ringed planet. */
function drawPlanet(ctx, size, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.62, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = colour;
  ctx.lineWidth = size * 0.16;
  ctx.beginPath();
  ctx.ellipse(0, 0, size, size * 0.3, -0.4, 0, TAU);
  ctx.stroke();
}

/** A comet: a bright head with a fading tail. */
function drawComet(ctx, size, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(size * 0.4, -size * 0.4, size * 0.42, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = colour;
  ctx.lineWidth = size * 0.22;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(size * 0.2, -size * 0.2);
  ctx.lineTo(-size * 0.85, size * 0.85);
  ctx.stroke();
}

/** A night blossom: five soft petals around a bright heart. */
function drawBlossom(ctx, size, colour) {
  ctx.fillStyle = colour;
  for (let petal = 0; petal < 5; petal += 1) {
    const angle = (petal * TAU) / 5 - Math.PI / 2;
    ctx.beginPath();
    ctx.ellipse(Math.cos(angle) * size * 0.5, Math.sin(angle) * size * 0.5, size * 0.42, size * 0.26, angle, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.pieceGlow;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.26, 0, TAU);
  ctx.fill();
}

const PIECE_DRAW = {
  crescent: drawCrescent,
  star4: drawStar4,
  star5: drawStar5,
  cloud: drawCloud,
  drop: drawDrop,
  planet: drawPlanet,
  comet: drawComet,
  blossom: drawBlossom,
};

/** Draw one piece's glyph at (x, y), at `size`, in `colour`. */
function drawPieceGlyph(ctx, id, x, y, size, colour) {
  ctx.save();
  ctx.translate(x, y);
  PIECE_DRAW[id](ctx, size, colour);
  ctx.restore();
}

// ---- the renderer ----

/** Make the renderer for one canvas; `draw(session)` paints the whole night. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.floor(canvas.clientWidth * ratio));
    canvas.height = Math.max(1, Math.floor(canvas.clientHeight * ratio));
  }
  window.addEventListener('resize', resize);
  resize();

  /** Paint one frame of the session. */
  function draw(session) {
    const palette = nightPalette(session);
    const bright = brightness(session);
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    const offsetX = (canvas.width - FIELD.width * scale) / 2;
    const offsetY = (canvas.height - FIELD.height * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);

    // The sky: a dusk gradient that falls away as the night deepens.
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    sky.addColorStop(0, palette.skyTop);
    sky.addColorStop(1, palette.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    // Stars, twinkling slowly, a little brighter as the sky darkens.
    for (const star of session.stars) {
      const twinkle = 0.5 + 0.5 * Math.sin(session.time * star.speed + star.phase);
      ctx.globalAlpha = (0.25 + 0.55 * twinkle) * (0.55 + 0.45 * session.dim);
      ctx.fillStyle = '#f2ead2';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Low hills along the bottom, for depth.
    ctx.fillStyle = palette.hill;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.height);
    ctx.lineTo(0, 648);
    ctx.bezierCurveTo(320, 606, 560, 668, 820, 636);
    ctx.bezierCurveTo(1020, 612, 1160, 656, 1280, 630);
    ctx.lineTo(1280, FIELD.height);
    ctx.closePath();
    ctx.fill();

    if (session.phase === PHASE_BREATH || session.phase === PHASE_GOODNIGHT) {
      drawBreath(session, palette, bright);
    } else {
      drawDial(session, palette, bright);
      drawWords(session, palette);
    }

    // The deepening dark, laid over everything so the light fades evenly.
    ctx.fillStyle = `rgba(6, 7, 20, ${overlayAlpha(session)})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    // A soft vignette, so the eye rests in the middle of the night.
    const vignette = ctx.createRadialGradient(640, 360, 260, 640, 360, 760);
    vignette.addColorStop(0, 'rgba(4, 5, 16, 0)');
    vignette.addColorStop(1, `rgba(4, 5, 16, ${0.22 + 0.3 * session.dim})`);
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  /** The dial, its home marks, its pieces, and the moon in the middle. */
  function drawDial(session, palette, bright) {
    const settled = settledCount(session);

    // The stationary outer ring, with a home mark etched for every piece.
    ctx.strokeStyle = palette.ring;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(DIAL.centreX, DIAL.centreY, DIAL.ringRadius + 52, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = 1;
    for (const piece of session.pieces) {
      const at = dialPoint(piece.homeAngle, DIAL.ringRadius);
      const near = !piece.settled && distanceFromHome(session, piece) <= DIAL.hintRangeDeg;
      ctx.globalAlpha = piece.settled ? 0.95 : near ? 0.9 : 0.38;
      drawPieceGlyph(ctx, piece.id, at.x, at.y, DIAL.slotRadius * 0.62, palette.slot);
      if (near) {
        ctx.globalAlpha = 0.5 + 0.3 * Math.sin(session.time * 2);
        ctx.strokeStyle = PALETTE.pieceGlow;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(at.x, at.y, DIAL.slotRadius + 8, 0, TAU);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    // The turning band the pieces ride on.
    ctx.strokeStyle = palette.ringBand;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(DIAL.centreX, DIAL.centreY, DIAL.ringRadius, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = palette.ring;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(DIAL.centreX, DIAL.centreY, DIAL.ringRadius - 12, 0, TAU);
    ctx.arc(DIAL.centreX, DIAL.centreY, DIAL.ringRadius + 12, 0, TAU);
    ctx.stroke();

    // The moon in the middle, filling a little more with every settled piece.
    const moonRadius = 74;
    const progress = settled / session.pieces.length;
    ctx.globalAlpha = 0.35 + 0.65 * progress;
    ctx.fillStyle = palette.moon;
    ctx.beginPath();
    ctx.arc(DIAL.centreX, DIAL.centreY, moonRadius, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
    // The shadow that carves the crescent shrinks away as the moon fills. It is painted
    // in the sky's own colour at the moon's height, so it reads as night, not a second moon.
    ctx.fillStyle = skyColorAt(session, DIAL.centreY / FIELD.height);
    ctx.globalAlpha = 0.85 * (1 - progress);
    ctx.beginPath();
    ctx.arc(DIAL.centreX + moonRadius * 0.85 * (1 - progress), DIAL.centreY - moonRadius * 0.2, moonRadius * 0.92, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;

    // The pieces: settled ones rest glowing on their home marks; the rest ride the ring.
    for (const piece of session.pieces) {
      const angle = piece.settled ? piece.homeAngle : pieceAngle(session, piece);
      const at = dialPoint(angle, DIAL.ringRadius);
      const glow = piece.settled ? 0.9 : 0.75 + 0.25 * bright;
      if (piece.settlePulse > 0) {
        ctx.globalAlpha = piece.settlePulse * 0.55;
        ctx.strokeStyle = PALETTE.pieceGlow;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(at.x, at.y, DIAL.pieceRadius + 14 + (1 - piece.settlePulse) * 26, 0, TAU);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.globalAlpha = glow;
      drawPieceGlyph(ctx, piece.id, at.x, at.y, DIAL.pieceRadius * 0.66, piece.settled ? PALETTE.pieceGlow : '#efe3c2');
      ctx.globalAlpha = 1;
      // The dwell ring: a thin arc that fills while a piece rests on its home mark.
      if (!piece.settled && piece.dwell > 0) {
        ctx.strokeStyle = PALETTE.pieceGlow;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(at.x, at.y, DIAL.pieceRadius + 10, -Math.PI / 2, -Math.PI / 2 + (piece.dwell / DIAL.dwellSeconds) * TAU);
        ctx.stroke();
      }
    }
  }

  /** The words on the title and play screens. */
  function drawWords(session, palette) {
    ctx.textAlign = 'center';
    ctx.fillStyle = palette.text;
    if (session.phase === PHASE_TITLE) {
      ctx.font = `600 68px ${FONT}`;
      ctx.fillText('Lullock', 640, 108);
      ctx.font = `italic 24px ${FONT}`;
      ctx.fillStyle = palette.muted;
      ctx.fillText('turn the night dial · dim to sleep', 640, 146);
      ctx.font = `19px ${FONT_SANS}`;
      ctx.fillStyle = palette.text;
      ctx.fillText('Drag the ring, or use ← →. Rest a piece on its matching mark and it settles.', 640, 668);
      ctx.fillStyle = palette.muted;
      ctx.fillText('Click or press Space to begin', 640, 696);
    } else {
      ctx.font = `600 30px ${FONT}`;
      ctx.fillStyle = palette.text;
      ctx.fillText('Lullock', 640, 52);
      // Eight small dots along the bottom: one lit for each settled piece, no numbers.
      const settled = settledCount(session);
      for (let index = 0; index < session.pieces.length; index += 1) {
        const x = 640 + (index - 3.5) * 26;
        ctx.globalAlpha = index < settled ? 0.95 : 0.3;
        ctx.fillStyle = index < settled ? PALETTE.pieceGlow : palette.muted;
        ctx.beginPath();
        ctx.arc(x, 690, 5, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      const nearest = session.pieces.find((piece) => !piece.settled && distanceFromHome(session, piece) <= DIAL.hintRangeDeg);
      ctx.font = `italic 19px ${FONT}`;
      ctx.fillStyle = palette.muted;
      ctx.fillText(
        nearest ? 'hold it there… it is finding its home' : 'turn the dial slowly — each piece has a home',
        640,
        660,
      );
    }
  }

  /** The breathing cue, and the goodnight that follows it. */
  function drawBreath(session, palette, bright) {
    const fade = session.breathFade;
    ctx.globalAlpha = fade;
    const size = breathCircleSize(session.breathTime);
    const radius = 84 + 132 * size;
    // The breathing circle: a warm glow that grows with the inhale and shrinks with the exhale.
    const glow = ctx.createRadialGradient(DIAL.centreX, DIAL.centreY, 0, DIAL.centreX, DIAL.centreY, radius * 1.5);
    glow.addColorStop(0, 'rgba(255, 230, 176, 0.5)');
    glow.addColorStop(0.6, 'rgba(255, 230, 176, 0.16)');
    glow.addColorStop(1, 'rgba(255, 230, 176, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(DIAL.centreX, DIAL.centreY, radius * 1.5, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = PALETTE.breathGlow;
    ctx.globalAlpha = fade * (0.55 + 0.4 * size);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(DIAL.centreX, DIAL.centreY, radius, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = fade;

    ctx.textAlign = 'center';
    if (session.phase === PHASE_BREATH) {
      ctx.font = `italic 34px ${FONT}`;
      ctx.fillStyle = palette.text;
      ctx.fillText(breathWords(session.breathTime), DIAL.centreX, DIAL.centreY + 8);
      ctx.font = `17px ${FONT_SANS}`;
      ctx.fillStyle = palette.muted;
      ctx.fillText(`breath ${breathNumber(session.breathTime)} of ${BREATH.breaths}`, DIAL.centreX, DIAL.centreY + radius + 52);
      ctx.fillText('the night is settled — follow the circle', DIAL.centreX, 668);
    } else {
      ctx.font = `600 64px ${FONT}`;
      ctx.fillStyle = palette.text;
      ctx.fillText('Goodnight', DIAL.centreX, DIAL.centreY - 8);
      ctx.font = `italic 23px ${FONT}`;
      ctx.fillStyle = palette.muted;
      ctx.fillText('the night is settled — sleep well', DIAL.centreX, DIAL.centreY + 40);
      ctx.font = `18px ${FONT_SANS}`;
      ctx.fillText('press Space or click to turn the dial again', DIAL.centreX, 668);
    }
    ctx.globalAlpha = 1;
  }

  return { draw, resize };
}
