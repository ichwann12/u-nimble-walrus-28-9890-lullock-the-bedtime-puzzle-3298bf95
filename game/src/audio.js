// The sound of the night: only WebAudio tones the app makes itself, no audio files and
// no network. A low, slow hum underlies everything, and each settled piece answers with
// one soft pentatonic chime. The volume is low from the start and fades with the light,
// so the session quiets as it dims. Nothing plays until the player first touches the
// page — browsers ask for that gesture — and the M key or the sound button silences it.

import { quietLevel } from './dimming.js';

const HUM_FREQUENCIES = [110, 164.81, 220];
const HUM_GAIN = 0.016;
const CHIME_GAIN = 0.055;
const CHIME_DECAY_SECONDS = 3.2;

/** Make the night's sound. Call `unlock()` from a user gesture before anything can play. */
export function createAudio() {
  const audio = {
    context: null,
    master: null,
    humGain: null,
    muted: false,
    started: false,
  };

  /** Build the audio graph on the player's first gesture; safe to call more than once. */
  function unlock() {
    if (audio.started) {
      if (audio.context && audio.context.state === 'suspended') audio.context.resume().catch(() => {});
      return;
    }
    try {
      const context = new (window.AudioContext || window.webkitAudioContext)();
      const master = context.createGain();
      master.gain.value = 0;
      master.connect(context.destination);
      const humGain = context.createGain();
      humGain.gain.value = HUM_GAIN;
      humGain.connect(master);
      // Three low sines, slightly detuned, through a slow swell: the room tone of the night.
      const lfo = context.createOscillator();
      lfo.frequency.value = 0.07;
      const lfoGain = context.createGain();
      lfoGain.gain.value = HUM_GAIN * 0.4;
      lfo.connect(lfoGain);
      lfoGain.connect(humGain.gain);
      lfo.start();
      for (const frequency of HUM_FREQUENCIES) {
        const voice = context.createOscillator();
        voice.type = 'sine';
        voice.frequency.value = frequency;
        voice.detune.value = (Math.random() - 0.5) * 6;
        const voiceGain = context.createGain();
        voiceGain.gain.value = 1 / HUM_FREQUENCIES.length;
        voice.connect(voiceGain);
        voiceGain.connect(humGain);
        voice.start();
      }
      audio.context = context;
      audio.master = master;
      audio.humGain = humGain;
      audio.started = true;
    } catch {
      // No audio on this browser: the night stays silent and the game plays on.
      audio.started = false;
    }
  }

  /** Ease the master volume toward the night's quiet level; call every frame. */
  function update(session) {
    if (!audio.started || !audio.context || !audio.master) return;
    const target = audio.muted ? 0 : quietLevel(session) * 0.5;
    const now = audio.context.currentTime;
    audio.master.gain.setTargetAtTime(target, now, 0.8);
  }

  /** One soft chime for a settled piece, at the piece's own pentatonic tone. */
  function chime(frequency) {
    if (!audio.started || !audio.context || !audio.master || audio.muted) return;
    try {
      const now = audio.context.currentTime;
      const voice = audio.context.createOscillator();
      voice.type = 'sine';
      voice.frequency.value = frequency;
      const voiceGain = audio.context.createGain();
      voiceGain.gain.setValueAtTime(0, now);
      voiceGain.gain.linearRampToValueAtTime(CHIME_GAIN, now + 0.03);
      voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + CHIME_DECAY_SECONDS);
      voice.connect(voiceGain);
      voiceGain.connect(audio.master);
      voice.start(now);
      voice.stop(now + CHIME_DECAY_SECONDS + 0.1);
      // A faint octave shimmer above the chime, quieter and shorter.
      const shimmer = audio.context.createOscillator();
      shimmer.type = 'sine';
      shimmer.frequency.value = frequency * 2;
      const shimmerGain = audio.context.createGain();
      shimmerGain.gain.setValueAtTime(0, now);
      shimmerGain.gain.linearRampToValueAtTime(CHIME_GAIN * 0.35, now + 0.03);
      shimmerGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);
      shimmer.connect(shimmerGain);
      shimmerGain.connect(audio.master);
      shimmer.start(now);
      shimmer.stop(now + 1.6);
    } catch {
      // A chime that cannot sound is skipped; the game plays on.
    }
  }

  /** Silence or restore the night; returns the new muted state. */
  function toggleMute() {
    audio.muted = !audio.muted;
    return audio.muted;
  }

  return { audio, unlock, update, chime, toggleMute };
}
