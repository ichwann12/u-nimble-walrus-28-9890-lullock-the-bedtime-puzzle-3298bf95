// The player's hands: dragging the ring with the mouse (or a finger), the arrow keys,
// the wheel, and the few keys that start, pause the sound, or begin again. Dragging
// turns the ring by the angle around the dial's centre, so the ring follows the hand;
// the puzzle eases that motion, so a quick flick still turns slowly.

import { DIAL } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_MUTE = 2;
export const ACTION_RESTART = 4;

/** Make the input for one canvas. `centre` is the dial's centre in canvas pixels. */
export function createInput(canvas, centre) {
  let actions = 0;
  let keyTurn = 0;
  let dragging = false;
  let lastPointerAngle = 0;
  let dragTurn = 0;
  let wheelTurn = 0;

  /** The pointer's angle around the dial's centre, in degrees, from a mouse event. */
  function pointerAngle(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (event.clientX - rect.left) * scaleX - centre.x;
    const y = (event.clientY - rect.top) * scaleY - centre.y;
    return (Math.atan2(y, x) * 180) / Math.PI;
  }

  /** The smallest signed turn, in degrees, from one angle to another. */
  function angleDelta(from, to) {
    let delta = to - from;
    if (delta > 180) delta -= 360;
    if (delta <= -180) delta += 360;
    return delta;
  }

  canvas.addEventListener('pointerdown', (event) => {
    dragging = true;
    lastPointerAngle = pointerAngle(event);
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const angle = pointerAngle(event);
    dragTurn += angleDelta(lastPointerAngle, angle);
    lastPointerAngle = angle;
  });
  function endDrag() {
    dragging = false;
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    wheelTurn += event.deltaY > 0 ? 6 : -6;
  }, { passive: false });

  window.addEventListener('keydown', (event) => {
    if (event.repeat && event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    if (event.key === 'ArrowLeft') keyTurn = -DIAL.maxTurnDegPerSecond;
    else if (event.key === 'ArrowRight') keyTurn = DIAL.maxTurnDegPerSecond;
    else if (event.key === ' ' || event.key === 'Enter') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (event.key === 'm' || event.key === 'M') actions |= ACTION_MUTE;
    else if (event.key === 'r' || event.key === 'R') actions |= ACTION_RESTART;
  });
  window.addEventListener('keyup', (event) => {
    if (event.key === 'ArrowLeft' && keyTurn < 0) keyTurn = 0;
    if (event.key === 'ArrowRight' && keyTurn > 0) keyTurn = 0;
  });

  /** The turn the player asks for this frame, in degrees per second. */
  function turnPerSecond(step) {
    let turn = keyTurn;
    if (dragTurn !== 0) {
      // A drag is a position, not a speed: ask for the dragged angle over this step.
      turn += dragTurn / step;
      dragTurn = 0;
    }
    if (wheelTurn !== 0) {
      turn += wheelTurn / step;
      wheelTurn = 0;
    }
    return turn;
  }

  /** The actions pressed since the last call, then cleared. */
  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }

  return { turnPerSecond, takeActions };
}
