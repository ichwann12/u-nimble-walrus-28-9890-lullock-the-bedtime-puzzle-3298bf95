# Lullock — turn the night dial, dim to sleep

[![Lullock bounty](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![Lullock rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/ichwann12/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard)
[![Lullock reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/ichwann12/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

Lullock is a bedtime puzzle that dims you to sleep. One slow session, no score, no
timer, no fail state: turn a ring of soft moon and star pieces until each one rests
on its matching home mark. Every settled piece dims the dusk a little more and
quiets the low hum a little further, and when the last piece settles the night
closes on a short breathing cue — three slow breaths with a gently swelling
circle — then a soft goodnight.

## How to play

Serve `game/` with any static server and open `index.html` in desktop Chrome.
No install, no network, no build step:

```sh
node serve.ts
# open http://localhost:8080
```

- **Drag the ring** with the mouse (or a finger), use **← →** to turn it slowly,
  or scroll the wheel. The ring never hurries.
- Rest a piece on its matching mark and **hold it there** — a thin ring fills
  around it, and it settles with a soft chime.
- **Space** begins, and begins again after goodnight. **M** silences the hum,
  or use the sound button in the corner.

## How it is built

Plain static files under `game/`, no library, no audio files: the hum and the
chimes are WebAudio tones made in code, and every piece is drawn on canvas.
The source is split by job, one file each:

- `game/src/config.js` — tuning numbers and the dusk palette
- `game/src/random.js` — the seeded random source for the scattered night
- `game/src/puzzle.js` — the ring, the pieces, and the settling rules
- `game/src/dimming.js` — how the light and the quiet fade as pieces settle
- `game/src/audio.js` — the low hum and the soft settling chimes (WebAudio)
- `game/src/breath.js` — the closing breathing cue, three slow breaths
- `game/src/input.js` — dragging, arrow keys, wheel, and the few other keys
- `game/src/render.js` — the canvas painting: sky, dial, moon, breath circle
- `game/src/shots.js` — the deterministic screenshot scenes (`?shot=…`)
- `game/src/main.js` — boot and the one loop

`main.ts` hands the entry in: it copies `game/` and `screenshots/` to the
output directory and writes `dossier.json` with the vendored make.fun library.

## Screenshots

Four renders of the app's own code, in `screenshots/`, staged with
`?shot=start|mid|late|breath` (see `shots.json`): the bright opening, the
night half settled, the deep dim, and the breathing cue.
