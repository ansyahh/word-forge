// A small seeded random number generator: the same seed gives the same rack of
// letters, which is what makes the screenshot scenes repeatable. A plain
// linear congruential generator with a warm-up pass, written for this game.
export function createRandom(seed) {
  let state = (seed >>> 0) || 1;
  // Warm up so nearby seeds do not deal nearby racks.
  for (let i = 0; i < 16; i += 1) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
  }
  return function random() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
