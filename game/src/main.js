// Boot and the one loop: input is read every frame, the session advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The night moves between four phases: title, play, breath and goodnight.
//
// ?seed=N fixes the scattered pieces. ?shot=start|mid|late|breath (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.

import { DIAL, STEP } from './config.js';
import { createRandom } from './random.js';
import { beginSession, createSession, restartSession, stepSession, PHASE_BREATH, PHASE_GOODNIGHT, PHASE_PLAY, PHASE_TITLE } from './puzzle.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_RESTART, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const soundButton = document.getElementById('sound');
let session = createSession(createRandom(seed));
const renderer = createRenderer(canvas);
const sound = createAudio();
const input = createInput(canvas, { x: DIAL.centreX, y: DIAL.centreY });

function announce(message) {
  status.textContent = message;
}

function refreshSoundButton() {
  soundButton.textContent = sound.audio.muted ? 'sound: off' : 'sound: on';
  soundButton.setAttribute('aria-pressed', sound.audio.muted ? 'true' : 'false');
}

soundButton.addEventListener('click', () => {
  sound.unlock();
  sound.toggleMute();
  refreshSoundButton();
  announce(sound.audio.muted ? 'Sound off.' : 'Sound on.');
});

function runShot(name) {
  stageShot(name, session);
  let painted = 0;
  function paint() {
    renderer.draw(session);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let accumulator = 0;
  let last = performance.now();

  function startNight() {
    beginSession(session);
    announce('Playing. Turn the dial slowly; each piece has a home.');
  }

  function beginAgain() {
    session = restartSession(session, createRandom(seed + Math.floor(Math.random() * 100000)));
    accumulator = 0;
    announce('A new night. Turn the dial slowly; each piece has a home.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      sound.unlock();
      sound.toggleMute();
      refreshSoundButton();
    }
    if (actions & ACTION_RESTART && session.phase !== PHASE_TITLE) beginAgain();
    else if (actions & ACTION_CONFIRM && session.phase === PHASE_TITLE) startNight();
    else if (actions & ACTION_CONFIRM && session.phase === PHASE_GOODNIGHT) beginAgain();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    while (accumulator >= STEP) {
      const turn = session.phase === PHASE_PLAY ? input.turnPerSecond(STEP) : 0;
      const settled = stepSession(session, turn);
      if (settled) {
        sound.chime(settled.tone);
        announce(`${settled.name} has settled. The night grows a little darker.`);
      }
      if (session.phase === PHASE_BREATH && session.breathTime - STEP <= 0) {
        announce('The night is settled. Breathe with the circle.');
      }
      accumulator -= STEP;
    }
    sound.update(session);
    renderer.draw(session);
  }

  // Leaving the tab quiets the hum while the night waits.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) sound.update(session);
  });

  // The first touch anywhere wakes the sound; the browser asks for that gesture.
  window.addEventListener('pointerdown', () => sound.unlock(), { once: true });
  window.addEventListener('keydown', () => sound.unlock(), { once: true });

  refreshSoundButton();
  announce('Lullock. Turn the night dial, dim to sleep. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
