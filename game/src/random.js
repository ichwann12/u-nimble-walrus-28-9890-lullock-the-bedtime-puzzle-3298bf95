// A tiny seeded random source, so a screenshot seed always lays the night out the same way.
// Mulberry32: small, deterministic, and good enough for scattering stars and pieces.

/** Make a random function that returns numbers in [0, 1) from the given integer seed. */
export function createRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  return function random() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Shuffle a copy of an array in place with the given random source. */
export function shuffle(random, items) {
  const shuffled = items.slice();
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    const held = shuffled[index];
    shuffled[index] = shuffled[other];
    shuffled[other] = held;
  }
  return shuffled;
}

/** Wrap an angle in degrees to the range (-180, 180]. */
export function wrapDegrees(degrees) {
  let wrapped = degrees % 360;
  if (wrapped > 180) wrapped -= 360;
  if (wrapped <= -180) wrapped += 360;
  return wrapped;
}
